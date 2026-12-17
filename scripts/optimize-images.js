'use strict';

// after_generate 触发时 public 尚未写盘，所有修改经 hexo.route 生效

const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const MAX_WIDTH = 1600;
const WIDTHS = [480, 800, 1200];
const JPEG_QUALITY = 80;
const PNG_QUALITY = 90;
const SKIP_NAME = /^(favicon|apple-icon|android-icon|ms-icon)/i;
const TEXT_EXT = /\.(html|css|js|xml|json)$/i;

function readRoute(route, p) {
  const data = route.get(p);
  if (typeof data === 'string' || Buffer.isBuffer(data)) return Promise.resolve(data);
  return new Promise((resolve, reject) => {
    const chunks = [];
    data.on('data', (c) => chunks.push(c));
    data.on('end', () => resolve(Buffer.concat(chunks)));
    data.on('error', reject);
  });
}

hexo.extend.filter.register('after_generate', async () => {
  const route = hexo.route;
  const list = route.list();

  // 收款码不入库，缺失时赞赏卡片空图
  for (const f of ['img/qrcode-wechat.png', 'img/qrcode-alipay.png']) {
    if (!fs.existsSync(path.join(hexo.source_dir, f))) {
      hexo.log.warn(`[optimize-images] 缺少 source/${f}，赞赏二维码无法显示`);
    }
  }

  // siteicon 与 favicon 系列必须保留 PNG
  const images = list.filter((p) => /\.(png|jpe?g)$/i.test(p));
  const map = new Map();
  const variants = new Map();
  let before = 0;
  let after = 0;
  let converted = 0;
  let failed = 0;

  for (const p of images) {
    if (p.includes('siteicon/') || p.startsWith('og/') || SKIP_NAME.test(path.basename(p))) continue;

    try {
      const buf = await readRoute(route, p);
      const isPng = /\.png$/i.test(p);
      const opts = isPng ? { quality: PNG_QUALITY } : { quality: JPEG_QUALITY, effort: 5 };
      const img = sharp(buf).rotate();
      const meta = await img.metadata();
      const mainWidth = Math.min(meta.width || MAX_WIDTH, MAX_WIDTH);
      const pipe = meta.width && meta.width > MAX_WIDTH ? img.resize({ width: MAX_WIDTH }) : img;
      const webp = await pipe.webp(opts).toBuffer();
      const target = p.replace(/\.(png|jpe?g)$/i, '.webp');

      route.set(target, webp);
      route.remove(p);
      map.set('/' + p, '/' + target);
      before += buf.length;
      after += webp.length;
      converted += 1;

      const list = [{ w: mainWidth, url: '/' + target }];
      for (const w of WIDTHS) {
        if (w >= mainWidth) continue;
        const vbuf = await sharp(buf)
          .rotate()
          .resize({ width: w })
          .webp(opts)
          .toBuffer();
        const vtarget = target.replace(/\.webp$/i, `.${w}.webp`);
        route.set(vtarget, vbuf);
        list.push({ w, url: '/' + vtarget });
      }
      list.sort((a, b) => a.w - b.w);
      variants.set('/' + target, list);
    } catch (err) {
      failed += 1;
      hexo.log.warn(`[optimize-images] ${p} 处理失败: ${err.message}`);
    }
  }

  if (!map.size) return;

  let rewritten = 0;
  for (const p of list) {
    if (!TEXT_EXT.test(p) || p.startsWith('img/')) continue;

    const raw = await readRoute(route, p);
    const original = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw;
    let text = original;
    for (const [from, to] of map) {
      if (text.includes(from)) text = text.split(from).join(to);
      const encoded = encodeURI(from);
      if (encoded !== from && text.includes(encoded)) {
        text = text.split(encoded).join(encodeURI(to));
      }
    }

    if (/\.html$/i.test(p)) {
      text = text.replace(/<img\b[^>]*>/gi, (tag) => {
        if (/\b(?:srcset|data-srcset)=/i.test(tag)) return tag;
        const m = tag.match(/\b(data-lazy-src|data-src|src)="([^"]+)"/i);
        if (!m) return tag;
        let pathname;
        try {
          pathname = decodeURIComponent(new URL(m[2], 'https://example.com').pathname);
        } catch (err) {
          return tag;
        }
        const list = variants.get(pathname);
        if (!list || list.length < 2) return tag;
        const srcset = list.map((v) => `${encodeURI(v.url)} ${v.w}w`).join(', ');
        const sizes = '(max-width: 768px) 100vw, 800px';
        const extra =
          m[1] === 'src'
            ? ` srcset="${srcset}" sizes="${sizes}"`
            : ` data-srcset="${srcset}" data-sizes="${sizes}"`;
        const end = tag.lastIndexOf('>');
        return tag.slice(0, end) + extra + tag.slice(end);
      });
    }

    if (text !== original) {
      route.set(p, text);
      rewritten += 1;
    }
  }

  const saved = before - after;
  const pct = before ? ((saved / before) * 100).toFixed(1) : '0';
  hexo.log.info(
    `[optimize-images] ${converted} 张图转 webp（失败 ${failed}），` +
      `${(before / 1024).toFixed(0)}KB -> ${(after / 1024).toFixed(0)}KB（省 ${pct}%），` +
      `改写 ${rewritten} 个文件`
  );
});
