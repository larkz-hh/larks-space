// Copyright (c) 2026 larkz-hh
// SPDX-License-Identifier: GPL-3.0-or-later
'use strict'

// 左侧目录抽屉：读取 /posttree.json，渲染文件夹树
(function () {
  var ROOT = '/'   // 站点根路径

  var tree = null

  function esc(s) {
    var d = document.createElement('div')
    d.textContent = s == null ? '' : s
    return d.innerHTML
  }

  function buildTree(node) {
    var ul = document.createElement('ul')
    ul.className = 'pt-ul'

    // 该目录下的文章
    if (node.posts) {
      node.posts.forEach(function (p) {
        var li = document.createElement('li')
        li.className = 'pt-post'
        var a = document.createElement('a')
        a.href = ROOT + p.path
        a.textContent = p.title
        li.appendChild(a)
        ul.appendChild(li)
      })
    }

    // 子文件夹
    node.children.forEach(function (c) {
      var li = document.createElement('li')
      li.className = 'pt-dir'
      var head = document.createElement('div')
      head.className = 'pt-dir-head'
      var arrow = document.createElement('span')
      arrow.className = 'pt-arrow'
      arrow.textContent = '▸'
      var name = document.createElement('span')
      name.className = 'pt-dir-name'
      name.textContent = c.name
      head.appendChild(arrow)
      head.appendChild(name)
      head.addEventListener('click', function () {
        li.classList.toggle('open')
      })
      li.appendChild(head)
      li.appendChild(buildTree(c))
      ul.appendChild(li)
    })

    return ul
  }

  function render() {
    var drawer = document.getElementById('post-tree')
    var body = drawer.querySelector('.pt-body')
    body.innerHTML = ''
    var treeEl = buildTree(tree)
    // 顶层文章平铺展示在最上面
    if (tree.posts.length) {
      tree.posts.forEach(function (p) {
        var a = document.createElement('a')
        a.className = 'pt-top-post'
        a.href = ROOT + p.path
        a.textContent = p.title
        body.appendChild(a)
      })
    }
    if (tree.children.length) body.appendChild(treeEl)
  }

  function openDrawer() {
    document.getElementById('post-tree').classList.add('open')
    document.body.classList.add('pt-open')
  }
  function closeDrawer() {
    document.getElementById('post-tree').classList.remove('open')
    document.body.classList.remove('pt-open')
  }

  function inject() {
    // 左上角按钮
    var btn = document.createElement('button')
    btn.className = 'pt-toggle-btn'
    btn.type = 'button'
    btn.setAttribute('aria-label', '目录')
    btn.innerHTML = '☰'
    btn.addEventListener('click', openDrawer)
    document.body.appendChild(btn)

    // 抽屉
    var drawer = document.createElement('aside')
    drawer.id = 'post-tree'
    drawer.innerHTML =
      '<div class="pt-head"><span class="pt-title">目录</span>' +
      '<button class="pt-close" type="button" aria-label="关闭">✕</button></div>' +
      '<div class="pt-body"></div>'
    drawer.querySelector('.pt-close').addEventListener('click', closeDrawer)
    document.body.appendChild(drawer)

    // 遮罩
    var mask = document.createElement('div')
    mask.id = 'pt-mask'
    mask.addEventListener('click', closeDrawer)
    document.body.appendChild(mask)

    fetch(ROOT + 'posttree.json')
      .then(function (r) { return r.json() })
      .then(function (j) { tree = j; render() })
      .catch(function () {})
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeDrawer()
  })

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', inject)
  } else {
    inject()
  }
})()
