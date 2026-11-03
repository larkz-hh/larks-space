(function () {
  'use strict'

  if (window.__cpReady) return
  window.__cpReady = true

  var ROOT = '/'
  var posts = []
  var loading = null
  var items = []
  var active = 0
  var mask = null
  var input = null
  var list = null
  var lastOverflow = ''

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  function load() {
    if (!loading) {
      loading = fetch(ROOT + 'search.json')
        .then(function (r) { return r.ok ? r.json() : [] })
        .catch(function () { return [] })
        .then(function (arr) {
          posts = (arr || []).map(function (p) {
            return { title: p.title || '', url: p.url || '', titleLower: (p.title || '').toLowerCase() }
          }).filter(function (p) { return p.title && p.url })
          return posts
        })
    }
    return loading
  }

  function commands() {
    return [
      {
        type: 'cmd', title: '切换深浅色', hint: 'Theme',
        run: function () {
          var btn = document.querySelector('#console .darkmode_switchbutton') ||
                    document.querySelector('#sidebar .darkmode_switchbutton')
          if (btn) { btn.click(); return }
          var dark = document.documentElement.getAttribute('data-theme') === 'dark'
          if (typeof window.activateDarkMode === 'function') {
            dark ? window.activateLightMode() : window.activateDarkMode()
            if (window.saveToLocal) window.saveToLocal.set('theme', dark ? 'light' : 'dark')
          }
        }
      },
      {
        type: 'cmd', title: '随机读一篇', hint: 'Random',
        run: function () {
          if (!posts.length) return
          location.href = posts[Math.floor(Math.random() * posts.length)].url
        }
      },
      { type: 'cmd', title: '归档', hint: 'Archives', run: function () { location.href = ROOT + 'archives/' } },
      { type: 'cmd', title: '工具箱', hint: 'Tools', run: function () { location.href = ROOT + 'tools/' } },
      { type: 'cmd', title: '关于', hint: 'About', run: function () { location.href = ROOT + 'about/' } }
    ]
  }

  function score(q, s) {
    if (!q) return 0
    var qi = 0
    var sc = 0
    var last = -2
    for (var i = 0; i < s.length && qi < q.length; i++) {
      if (s.charAt(i) === q.charAt(qi)) {
        sc += (i === last + 1) ? 3 : 1
        if (i === 0) sc += 4
        last = i
        qi++
      }
    }
    return qi === q.length ? sc - s.length * 0.01 : -1
  }

  function highlight(title, q) {
    if (!q) return esc(title)
    var idx = title.toLowerCase().indexOf(q)
    if (idx < 0) return esc(title)
    return esc(title.slice(0, idx)) + '<mark>' + esc(title.slice(idx, idx + q.length)) + '</mark>' + esc(title.slice(idx + q.length))
  }

  function render(q) {
    q = (q || '').trim().toLowerCase()
    var out = []

    if (!q) {
      out = commands()
      posts.slice(0, 6).forEach(function (p) {
        out.push({ type: 'post', title: p.title, url: p.url })
      })
    } else {
      commands().forEach(function (c) {
        if (c.title.toLowerCase().indexOf(q) >= 0) out.push(c)
      })
      var matched = posts.map(function (p) {
        return { p: p, s: score(q, p.titleLower) }
      }).filter(function (x) {
        return x.s >= 0
      }).sort(function (a, b) {
        return b.s - a.s
      }).slice(0, 20).map(function (x) {
        return { type: 'post', title: x.p.title, url: x.p.url }
      })
      out = out.concat(matched)
    }

    items = out
    active = 0
    paint(q)
  }

  function paint(q) {
    if (!items.length) {
      list.innerHTML = '<div class="cp-empty">没有找到匹配项</div>'
      return
    }
    var html = ''
    var lastType = ''
    items.forEach(function (it, i) {
      if (it.type !== lastType) {
        html += '<div class="cp-group">' + (it.type === 'cmd' ? '命令' : '文章') + '</div>'
        lastType = it.type
      }
      html += '<div class="cp-item' + (i === active ? ' active' : '') + '" data-i="' + i + '">' +
        '<span class="cp-item-title">' + highlight(it.title, q) + '</span>' +
        (it.hint ? '<span class="cp-item-hint">' + esc(it.hint) + '</span>' : '') +
        '</div>'
    })
    list.innerHTML = html
    var cur = list.querySelector('.cp-item.active')
    if (cur) cur.scrollIntoView({ block: 'nearest' })
  }

  function runItem(it) {
    if (!it) return
    close()
    if (it.type === 'cmd') {
      setTimeout(function () { it.run() }, 0)
    } else {
      location.href = it.url
    }
  }

  function ensureDom() {
    if (mask && document.body.contains(mask)) return
    mask = document.createElement('div')
    mask.className = 'cp-mask'
    mask.hidden = true
    mask.innerHTML =
      '<div class="cp-panel" role="dialog" aria-modal="true" aria-label="命令面板">' +
        '<div class="cp-input-wrap">' +
          '<svg class="cp-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
            '<path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15z"/>' +
          '</svg>' +
          '<input class="cp-input" type="text" autocomplete="off" spellcheck="false" placeholder="搜索文章或输入命令…">' +
          '<kbd class="cp-kbd">ESC</kbd>' +
        '</div>' +
        '<div class="cp-list"></div>' +
        '<div class="cp-footer"><span>↑↓ 选择</span><span>Enter 打开</span><span>Esc 关闭</span></div>' +
      '</div>'
    document.body.appendChild(mask)

    input = mask.querySelector('.cp-input')
    list = mask.querySelector('.cp-list')

    input.addEventListener('input', function () { render(input.value) })
    input.addEventListener('keydown', function (e) {
      if (e.isComposing) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (items.length) { active = (active + 1) % items.length; paint(input.value.trim().toLowerCase()) }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (items.length) { active = (active - 1 + items.length) % items.length; paint(input.value.trim().toLowerCase()) }
      } else if (e.key === 'Enter') {
        e.preventDefault()
        runItem(items[active])
      } else if (e.key === 'Escape') {
        close()
      }
    })
    mask.addEventListener('mousedown', function (e) {
      if (e.target === mask) close()
    })
    list.addEventListener('mousedown', function (e) {
      var el = e.target.closest('.cp-item')
      if (!el) return
      e.preventDefault()
      runItem(items[Number(el.dataset.i)])
    })
  }

  function open() {
    ensureDom()
    if (!mask.hidden) return
    lastOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    mask.hidden = false
    input.value = ''
    input.focus()
    render('')
    load().then(function () {
      if (!mask.hidden) render(input.value)
    })
  }

  function close() {
    if (!mask || mask.hidden) return
    mask.hidden = true
    document.body.style.overflow = lastOverflow
  }

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (mask && !mask.hidden) close()
      else open()
    }
  })

  document.addEventListener('pjax:send', function () {
    close()
  })

  document.addEventListener('pjax:complete', function () {
    if (mask && !document.body.contains(mask)) {
      mask = null
      input = null
      list = null
    }
  })

  function ensureFab() {
    if (document.getElementById('cp-fab') || !document.body) return
    var fab = document.createElement('button')
    fab.id = 'cp-fab'
    fab.className = 'cp-fab'
    fab.type = 'button'
    fab.setAttribute('aria-label', '打开搜索')
    fab.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"></circle><path d="M21 21l-4.3-4.3"></path></svg>'
    fab.addEventListener('click', open)
    document.body.appendChild(fab)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureFab)
  } else {
    ensureFab()
  }

  document.addEventListener('pjax:complete', ensureFab)

  window.__openCommandPalette = open
})()
