'use strict';

const crypto = require('crypto');
const sharp = require('sharp');

const W = 1200;
const H = 630;
const FONT = "'Microsoft YaHei', SimHei, sans-serif";
const SITE = null;

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function widthOf(str, size) {
  let w = 0;
  for (const ch of str) w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? size : size * 0.56;
  return w;
}

function wrap(text, size, maxWidth, maxLines) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    if (widthOf(line + ch, size) > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length === maxLines) break;
    } else {
      line += ch;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const rest = text.slice(lines.join('').length);
    if (rest) lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…';
  }
  return lines;
}

function buildSvg({ title, meta, footer }) {
  const len = [...title].length;
  const size = len <= 14 ? 70 : len <= 22 ? 58 : len <= 34 ? 48 : 40;
  const lines = wrap(title, size, W - 160, 3);
  const lineHeight = Math.round(size * 1.45);
  const blockHeight = lines.length * lineHeight;
  const startY = Math.round((H - blockHeight) / 2 + size * 0.85);

  const titleTspans = lines
    .map((l, i) => `<tspan x="80" dy="${i === 0 ? 0 : lineHeight}">${esc(l)}</tspan>`)
    .join('');

  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#16171c"/>
      <stop offset="1" stop-color="#23252e"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <rect x="0" y="0" width="8" height="${H}" fill="#425AEF"/>
  <text x="80" y="150" font-family="${FONT}" font-size="30" fill="#8b93a7">${esc(meta)}</text>
  <text x="80" y="${startY}" font-family="${FONT}" font-size="${size}" fill="#f5f6fa" font-weight="bold">${titleTspans}</text>
  <rect x="80" y="${H - 150}" width="72" height="5" fill="#425AEF"/>
  <text x="80" y="${H - 90}" font-family="${FONT}" font-size="28" fill="#b9c0d0">${esc(footer)}</text>
</svg>`;
}

hexo.extend.filter.register('after_generate', async () => {
  const siteUrl = (hexo.config.url || '').replace(/\/$/, '');
  const siteTitle = hexo.config.title || '';
  const author = hexo.config.author || '';
  const posts = hexo.locals.get('posts').toArray();
  let made = 0;

  for (const post of posts) {
    const title = post.title || '未命名';
    const tags = (post.tags ? post.tags.toArray() : []).map((t) => t.name);
    const cats = (post.categories ? post.categories.toArray() : []).map((c) => c.name);
    const meta = [...new Set([...cats, ...tags])].slice(0, 3).join(' · ') || siteTitle;
    const d = post.date ? new Date(post.date) : null;
    const date = d
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      : '';
    const footer = [siteTitle, date].filter(Boolean).join('  ·  ');

    const svg = buildSvg({ title, meta, footer });
    const buffer = await sharp(Buffer.from(svg)).jpeg({ quality: 88 }).toBuffer();

    const key = post.path || title;
    const ascii = (post.slug || '').replace(/[^\w-]/g, '').replace(/^-+|-+$/g, '').slice(0, 30);
    const digest = crypto.createHash('md5').update(key).digest('hex').slice(0, 8);
    const slug = ascii.length >= 3 ? `${ascii}-${digest}` : digest;
    const routePath = `og/${slug}.jpg`;
    hexo.route.set(routePath, buffer);
    made += 1;

    const imageUrl = `${siteUrl}/${routePath}`;
    const pagePath = (post.path || '') + 'index.html';
    if (!hexo.route.list().includes(pagePath)) continue;

    const data = hexo.route.get(pagePath);
    if (!data) continue;
    const html = await new Promise((resolve, reject) => {
      const chunks = [];
      data.on('data', (c) => chunks.push(c));
      data.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      data.on('error', reject);
    });

    let out = html.replace(
      /<meta\s+property="og:image"[^>]*>/gi,
      `<meta property="og:image" content="${imageUrl}">`
    );
    if (!/<meta\s+property="og:image"/i.test(out)) {
      out = out.replace('</head>', `<meta property="og:image" content="${imageUrl}">\n</head>`);
    }
    out = out.replace(
      /<meta\s+name="twitter:image"[^>]*>/gi,
      `<meta name="twitter:image" content="${imageUrl}">`
    );
    if (!/<meta\s+name="twitter:image"/i.test(out)) {
      out = out.replace('</head>', `<meta name="twitter:image" content="${imageUrl}">\n</head>`);
    }

    if (out !== html) hexo.route.set(pagePath, out);
  }

  if (made) hexo.log.info(`[og-image] 生成 ${made} 张分享卡片`);
});
