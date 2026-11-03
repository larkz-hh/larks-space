// Copyright (c) 2026 larkz-hh
// SPDX-License-Identifier: GPL-3.0-or-later
'use strict'

// 首页文章列表过滤：把指定的「分类」或 source/_posts 下的同名「目录」从首页列表里排除。
// 分类 / 目录名单在 _config.yml 的 index_generator.exclude_categories 里配置。
// 只影响首页（含翻页），归档、分类页、标签页、搜索结果不受影响。
const pagination = require('hexo-pagination')

function categoryChain(cat) {
  const names = []
  let cur = cat
  while (cur) {
    if (cur.name) names.push(cur.name)
    cur = cur.parent
  }
  return names
}

hexo.extend.generator.register('index', function (locals) {
  const config = this.config
  const opts = config.index_generator || {}
  const exclude = (opts.exclude_categories || []).filter(Boolean)
  const orderBy = opts.order_by || '-date'

  const isExcluded = (post) => {
    if (!exclude.length) return false

    // 1) 分类命中（含父级分类），例如 categories: [杂谈] / [杂谈, 余庆集]
    const cats = post.categories && typeof post.categories.toArray === 'function'
      ? post.categories.toArray()
      : []
    if (cats.some((cat) => categoryChain(cat).some((name) => exclude.includes(name)))) {
      return true
    }

    // 2) 源文件目录命中，例如 _posts/杂谈/xxx.md
    const src = (post.source || '').replace(/\\/g, '/')
    const matched = /^_posts\/([^/]+)\//.exec(src)
    return !!(matched && exclude.includes(matched[1]))
  }

  const base = locals.posts.sort(orderBy)
  const list = base.data.filter((post) => !isExcluded(post))

  // 与 hexo-generator-index 行为一致：置顶文章优先
  list.sort((a, b) => (b.sticky || 0) - (a.sticky || 0))

  // 主题模板里用的是 page.posts.data，所以要保持 Query 结构（data + length），不能直接传数组
  const posts = base.slice(0)
  posts.data = list
  posts.length = list.length

  const paginationDir = opts.pagination_dir || config.pagination_dir || 'page'
  const path = opts.path || ''

  return pagination(path, posts, {
    perPage: opts.per_page || config.per_page || 10,
    layout: opts.layout || ['index', 'archive'],
    format: `${paginationDir}/%d/`,
    data: {
      __index: true
    }
  })
})
