// Copyright (c) 2026 larkz-hh
// SPDX-License-Identifier: GPL-3.0-or-later
'use strict'

// 生成文章文件夹树 source/_posts 下的目录层级导出为 posttree.json
const path = require('path')

hexo.extend.generator.register('post_tree_json', function (locals) {
  const root = { name: '', type: 'dir', children: [], posts: [] }

  function dirNode(node, parts) {
    let cur = node
    for (const part of parts) {
      if (!part) continue
      let child = cur.children.find((c) => c.name === part)
      if (!child) {
        child = { name: part, type: 'dir', children: [], posts: [] }
        cur.children.push(child)
      }
      cur = child
    }
    return cur
  }

  const posts = locals.posts.data
    .slice()
    .sort((a, b) => a.date - b.date)
  posts.forEach((post) => {
    const src = post.source || ''
    // eg "_posts/移动端/安卓/xxx.md"
    const rel = src.replace(/^_posts[\\/]/i, '').replace(/\\/g, '/')
    const dirname = path.posix.dirname(rel)
    const file = path.posix.basename(rel, path.posix.extname(rel))
    const parts = dirname === '.' ? [] : dirname.split('/').filter(Boolean)
    const node = dirNode(root, parts)
    node.posts.push({
      title: post.title || file,
      path: post.path,
      date: post.date ? post.date.format('YYYY-MM-DD') : ''
    })
  })

  function sortNode(n) {
    n.children.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    n.posts.sort((a, b) => b.date.localeCompare(a.date))
    n.children.forEach(sortNode)
  }
  sortNode(root)

  return { path: 'posttree.json', data: JSON.stringify(root) }
})
