'use strict';

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function readRoute(route, p) {
  const data = route.get(p);
  if (typeof data === 'string' || Buffer.isBuffer(data)) return Promise.resolve(data.toString());
  return new Promise((resolve, reject) => {
    const chunks = [];
    data.on('data', (c) => chunks.push(c));
    data.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    data.on('error', reject);
  });
}

hexo.extend.filter.register('after_generate', async () => {
  const posts = hexo.locals.get('posts').toArray();
  const groups = new Map();

  for (const post of posts) {
    if (!post.series) continue;
    const key = String(post.series);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(post);
  }

  let injected = 0;

  for (const [name, list] of groups) {
    if (list.length < 2) continue;
    list.sort((a, b) => (a.date ? a.date.valueOf() : 0) - (b.date ? b.date.valueOf() : 0));

    for (let i = 0; i < list.length; i++) {
      const post = list[i];
      const pagePath = post.path.replace(/^\/+/, '') + 'index.html';
      if (!hexo.route.list().includes(pagePath)) continue;

      const html = await readRoute(hexo.route, pagePath);
      if (html.includes('class="series-nav"')) continue;

      const items = list
        .map((item, idx) => {
          const href = '/' + item.path.replace(/^\/+/, '');
          const cls = idx === i ? ' class="is-current"' : '';
          return `<li${cls}><a href="${href}">${esc(item.title)}</a></li>`;
        })
        .join('');

      const prev = list[i - 1];
      const next = list[i + 1];
      const pager =
        `<div class="series-pager">` +
        (prev
          ? `<a class="series-prev" href="/${prev.path.replace(/^\/+/, '')}">← ${esc(prev.title)}</a>`
          : '<span></span>') +
        (next
          ? `<a class="series-next" href="/${next.path.replace(/^\/+/, '')}">${esc(next.title)} →</a>`
          : '<span></span>') +
        `</div>`;

      const nav =
        `<div class="series-nav"><div class="series-head">系列 · ${esc(name)}` +
        `<span class="series-count">共 ${list.length} 篇</span></div>` +
        `<ol class="series-list">${items}</ol>${pager}</div>`;

      const marker = /<\/article>/i;
      if (!marker.test(html)) continue;
      hexo.route.set(pagePath, html.replace(marker, `${nav}</article>`));
      injected += 1;
    }
  }

  if (injected) hexo.log.info(`[series] 注入 ${injected} 篇系列导航`);
});
