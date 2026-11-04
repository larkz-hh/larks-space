(function () {
  'use strict'

  if (window.__rhReady) return
  window.__rhReady = true

  var KEY = 'larkzhh_reading_history'
  var MAX = 20
  var RESUME_PARAM = 'resume'
  var scrollTimer = null
  var restoring = false

  function read() {
    try {
      var raw = localStorage.getItem(KEY)
      var arr = raw ? JSON.parse(raw) : []
      return Array.isArray(arr) ? arr.filter(function (x) { return x && x.url && x.title }) : []
    } catch (e) {
      return []
    }
  }

  function write(list) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)))
    } catch (e) {}
  }

  function scrollRatio() {
    var doc = document.documentElement
    var max = doc.scrollHeight - window.innerHeight
    if (max <= 0) return 0
    return Math.min(1, Math.max(0, window.scrollY / max))
  }

  function currentPost() {
    var h1 = document.querySelector('.post-title')
    if (!h1) return null
    var title = (h1.textContent || '').trim()
    if (!title) return null
    return { url: location.pathname, title: title }
  }

  function upsert(url, title, scroll) {
    var list = read()
    var idx = -1
    for (var i = 0; i < list.length; i++) {
      if (list[i].url === url) { idx = i; break }
    }
    var item = idx >= 0 ? list[idx] : { url: url, title: title, scroll: 0, time: 0 }
    item.title = title
    item.time = Date.now()
    if (typeof scroll === 'number') item.scroll = scroll
    if (idx < 0) list.push(item)
    list.sort(function (a, b) { return b.time - a.time })
    write(list)
  }

  function saveScroll() {
    var post = currentPost()
    if (!post) return
    upsert(post.url, post.title, scrollRatio())
  }

  function bindScroll() {
    if (window.__rhScrollBound) return
    window.__rhScrollBound = true
    window.addEventListener('scroll', function () {
      if (restoring || scrollTimer) return
      scrollTimer = setTimeout(function () {
        scrollTimer = null
        saveScroll()
      }, 600)
    }, { passive: true })
    window.addEventListener('pagehide', saveScroll)
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') saveScroll()
    })
  }

  function tryResume() {
    if (new URLSearchParams(location.search).get(RESUME_PARAM) !== '1') return
    var post = currentPost()
    if (!post) return
    var item = read().filter(function (x) { return x.url === post.url })[0]
    if (!item || !item.scroll || item.scroll < 0.02) return

    restoring = true
    var ratio = item.scroll
    setTimeout(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight
      window.scrollTo(0, Math.round(ratio * Math.max(0, max)))
      setTimeout(function () { restoring = false }, 500)
    }, 400)

    if (window.history && history.replaceState) {
      try { history.replaceState(null, '', location.pathname) } catch (e) {}
    }
  }

  function ago(t) {
    var d = Date.now() - t
    if (d < 60000) return '刚刚'
    if (d < 3600000) return Math.floor(d / 60000) + ' 分钟前'
    if (d < 86400000) return Math.floor(d / 3600000) + ' 小时前'
    if (d < 604800000) return Math.floor(d / 86400000) + ' 天前'
    var dt = new Date(t)
    return (dt.getMonth() + 1) + ' 月 ' + dt.getDate() + ' 日'
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  var PAGE_SIZE = 3
  var rhPage = 0

  function renderHome() {
    var host = document.getElementById('recent-posts')
    if (!host) return

    var old = document.getElementById('rh-card')
    if (old) old.parentNode.removeChild(old)

    var all = read()
    if (!all.length) return

    var totalPages = Math.ceil(all.length / PAGE_SIZE)
    if (rhPage > totalPages - 1) rhPage = totalPages - 1
    if (rhPage < 0) rhPage = 0

    var card = document.createElement('section')
    card.id = 'rh-card'
    card.className = 'rh-card'

    function paint() {
      var pageItems = all.slice(rhPage * PAGE_SIZE, rhPage * PAGE_SIZE + PAGE_SIZE)
      var html = '<div class="rh-head"><span>最近阅读</span>' +
        '<button type="button" class="rh-clear">清空</button></div>' +
        '<ul class="rh-list">'
      pageItems.forEach(function (it) {
        html += '<li><a href="' + it.url + '?' + RESUME_PARAM + '=1">' +
          '<span class="rh-title">' + esc(it.title) + '</span>' +
          '<span class="rh-time">' + ago(it.time) + '</span>' +
          '</a></li>'
      })
      html += '</ul>'
      if (totalPages > 1) {
        html += '<div class="rh-pager">' +
          '<button type="button" class="rh-prev"' + (rhPage === 0 ? ' disabled' : '') + '>上一页</button>' +
          '<span class="rh-page">' + (rhPage + 1) + ' / ' + totalPages + '</span>' +
          '<button type="button" class="rh-next"' + (rhPage >= totalPages - 1 ? ' disabled' : '') + '>下一页</button>' +
          '</div>'
      }
      card.innerHTML = html

      card.querySelector('.rh-clear').addEventListener('click', function () {
        try { localStorage.removeItem(KEY) } catch (e) {}
        card.parentNode.removeChild(card)
      })
      var prev = card.querySelector('.rh-prev')
      var next = card.querySelector('.rh-next')
      if (prev) prev.addEventListener('click', function () {
        if (rhPage > 0) { rhPage--; paint() }
      })
      if (next) next.addEventListener('click', function () {
        if (rhPage < totalPages - 1) { rhPage++; paint() }
      })
    }

    paint()

    var anchor = host.querySelector('#categoryBar')
    if (anchor) {
      host.insertBefore(card, anchor.nextSibling)
    } else {
      host.insertBefore(card, host.firstChild)
    }
  }

  function init() {
    var post = currentPost()
    if (post) {
      tryResume()
      upsert(post.url, post.title)
      bindScroll()
    } else {
      renderHome()
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
  document.addEventListener('pjax:complete', init)
})()
