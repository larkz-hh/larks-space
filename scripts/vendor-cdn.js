'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CACHE_DIR = path.join(hexo.base_dir, '.vendor-cache');
const REMOTE = /https:\/\/(?:cdn\.cbd\.int|npm\.elemecdn\.com)\/[^\s"'`)<>]+/g;
const TEXT_EXT = /\.(html|css|js|xml|json)$/i;
const MAX_DEPTH = 2;
const TIMEOUT_MS = 15000;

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

function slugOf(url) {
  const u = new URL(url);
  const ext = path.extname(u.pathname) || '.bin';
  const slug = path
    .basename(u.pathname, ext)
    .replace(/[^A-Za-z0-9._-]/g, '')
    .slice(0, 40) || 'asset';
  return { slug, ext };
}

function hashName(url, content) {
  const { slug, ext } = slugOf(url);
  const digest = crypto.createHash('sha1').update(content).digest('hex').slice(0, 8);
  return `libs/${slug}.${digest}${ext}`;
}

async function fetchBuffer(url) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const cacheFile = path.join(CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex'));
  if (fs.existsSync(cacheFile)) return fs.readFileSync(cacheFile);

  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(cacheFile, buffer);
  return buffer;
}

hexo.extend.filter.register('after_generate', async () => {
  const route = hexo.route;
  const list = route.list();
  const done = new Map();
  const failedUrls = new Set();
  let vendored = 0;
  let failed = 0;
  let rewritten = 0;

  const vendor = async (url, depth) => {
    if (failedUrls.has(url)) return url;
    if (done.has(url)) return '/' + done.get(url);
    try {
      const buffer = await fetchBuffer(url);
      let content = buffer;
      let routePath;

      if (/\.css$/i.test(new URL(url).pathname) && depth < MAX_DEPTH) {
        let css = buffer.toString('utf8');
        const refs = new Map();
        for (const m of css.matchAll(/url\((['"]?)([^)'"]+)\1\)/gi)) {
          const raw = m[2].trim();
          if (!raw || raw.startsWith('data:') || raw.startsWith('/libs/')) continue;
          let abs;
          try { abs = new URL(raw, url).href; } catch { continue; }
          if (!/^https?:/i.test(abs)) continue;
          refs.set(raw, abs);
        }
        for (const [raw, abs] of refs) {
          const local = await vendor(abs, depth + 1);
          css = css.split(`url(${raw})`).join(`url(${local})`);
          css = css.split(`url('${raw}')`).join(`url('${local}')`);
          css = css.split(`url("${raw}")`).join(`url("${local}")`);
        }
        content = Buffer.from(css, 'utf8');
      }

      routePath = hashName(url, content);
      route.set(routePath, content);
      done.set(url, routePath);
      vendored += 1;
      return '/' + routePath;
    } catch (err) {
      failedUrls.add(url);
      failed += 1;
      hexo.log.warn(`[vendor-cdn] ${url} 处理失败: ${err.message}`);
      return url;
    }
  };

  for (const p of list) {
    if (!TEXT_EXT.test(p)) continue;
    const raw = await readRoute(route, p);
    const original = Buffer.isBuffer(raw) ? raw.toString('utf8') : raw;
    const found = [...new Set(original.match(REMOTE) || [])];
    if (!found.length) continue;

    let text = original;
    for (const url of found) {
      const local = await vendor(url, 0);
      text = text.split(url).join(local);
    }
    if (text !== original) {
      route.set(p, text);
      rewritten += 1;
    }
  }

  if (vendored || failed) {
    hexo.log.info(`[vendor-cdn] 本地化 ${vendored} 个资源（失败 ${failed}），改写 ${rewritten} 个文件`);
  }
});
