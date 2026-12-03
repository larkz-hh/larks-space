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

function localPathFor(url) {
  const u = new URL(url);
  const ext = path.extname(u.pathname) || '.bin';
  const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 8);
  const slug = path
    .basename(u.pathname, ext)
    .replace(/[^A-Za-z0-9._-]/g, '')
    .slice(0, 40) || 'asset';
  return { routePath: `libs/${slug}.${hash}${ext}`, cacheFile: `${hash}${ext}` };
}

async function download(url) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  const { routePath, cacheFile } = localPathFor(url);
  const cached = path.join(CACHE_DIR, cacheFile);
  if (fs.existsSync(cached)) return { routePath, buffer: fs.readFileSync(cached) };

  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buffer = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(cached, buffer);
  return { routePath, buffer };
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
    if (done.has(url)) return '/' + done.get(url).routePath;
    try {
      const { routePath, buffer } = await download(url);
      const isCss = routePath.endsWith('.css');
      const text = isCss ? buffer.toString('utf8') : null;
      route.set(routePath, buffer);
      done.set(url, { routePath, buffer });
      vendored += 1;

      if (isCss && depth < MAX_DEPTH) {
        const nested = [...new Set(text.match(REMOTE) || [])];
        let css = text;
        for (const inner of nested) {
          const local = await vendor(inner, depth + 1);
          css = css.split(inner).join(local);
        }
        if (css !== text) route.set(routePath, css);
      }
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
