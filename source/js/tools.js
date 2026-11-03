(function () {
  'use strict'

  if (window.__toolsReady) return
  window.__toolsReady = true

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
    })
  }

  function card(id, title, hint, body, actions) {
    return '<section class="tool-card" data-tool="' + id + '">' +
      '<div class="tool-head"><h3>' + esc(title) + '</h3><span>' + esc(hint) + '</span></div>' +
      body +
      (actions ? '<div class="tool-actions">' + actions + '</div>' : '') +
      '</section>'
  }

  function render(root) {
    root.innerHTML = [
      card(
        'json',
        'JSON 格式化',
        '格式化 / 压缩 / 校验',
        '<textarea class="tool-input" data-role="json-in" spellcheck="false" placeholder=\'{"hello":"world"}\'></textarea>' +
        '<pre class="tool-output" data-role="json-out" hidden></pre>',
        '<button class="tool-btn" data-act="json-beautify">格式化</button>' +
        '<button class="tool-btn" data-act="json-minify">压缩</button>' +
        '<button class="tool-btn ghost" data-act="json-clear">清空</button>'
      ),
      card(
        'base64',
        'Base64',
        '支持中文与 Emoji',
        '<textarea class="tool-input" data-role="b64-in" spellcheck="false" placeholder="输入文本或 Base64"></textarea>' +
        '<pre class="tool-output" data-role="b64-out" hidden></pre>',
        '<button class="tool-btn" data-act="b64-encode">编码</button>' +
        '<button class="tool-btn" data-act="b64-decode">解码</button>' +
        '<button class="tool-btn ghost" data-act="b64-clear">清空</button>'
      ),
      card(
        'timestamp',
        '时间戳转换',
        '秒 / 毫秒自动识别',
        '<div class="tool-row">' +
          '<input class="tool-input inline" data-role="ts-in" inputmode="numeric" placeholder="例如 1793548800">' +
          '<button class="tool-btn" data-act="ts-now">现在</button>' +
          '<button class="tool-btn" data-act="ts-convert">转换</button>' +
        '</div>' +
        '<pre class="tool-output" data-role="ts-out" hidden></pre>' +
        '<div class="tool-row">' +
          '<input class="tool-input inline" type="datetime-local" data-role="ts-date">' +
          '<button class="tool-btn" data-act="ts-from-date">转时间戳</button>' +
        '</div>' +
        '<pre class="tool-output" data-role="ts-date-out" hidden></pre>'
      ),
      card(
        'url',
        'URL 编解码',
        'encodeURIComponent',
        '<textarea class="tool-input" data-role="url-in" spellcheck="false" placeholder="https://example.com/搜索?q=你好"></textarea>' +
        '<pre class="tool-output" data-role="url-out" hidden></pre>',
        '<button class="tool-btn" data-act="url-encode">编码</button>' +
        '<button class="tool-btn" data-act="url-decode">解码</button>'
      ),
      card(
        'color',
        '颜色转换',
        'HEX / RGB / HSL',
        '<div class="tool-row">' +
          '<input class="tool-input inline" data-role="color-in" placeholder="#425AEF 或 rgb(66,90,239)">' +
          '<span class="tool-swatch" data-role="color-swatch"></span>' +
        '</div>' +
        '<pre class="tool-output" data-role="color-out" hidden></pre>'
      )
    ].join('')
  }

  function out(card, role, text) {
    var el = card.querySelector('[data-role="' + role + '"]')
    el.textContent = text
    el.hidden = false
  }

  function fail(card, role, msg) {
    var el = card.querySelector('[data-role="' + role + '"]')
    el.textContent = msg
    el.hidden = false
    card.classList.add('tool-error')
  }

  function b64encode(str) {
    var bytes = new TextEncoder().encode(str)
    var bin = ''
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
    return btoa(bin)
  }

  function b64decode(b64) {
    var bin = atob(b64.replace(/\s+/g, ''))
    var bytes = new Uint8Array(bin.length)
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return new TextDecoder().decode(bytes)
  }

  function pad(n) {
    return String(n).padStart(2, '0')
  }

  function parseColor(s) {
    s = String(s || '').trim()
    var m = s.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i)
    if (m) {
      var h = m[1]
      if (h.length === 3) h = h.split('').map(function (c) { return c + c }).join('')
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) }
    }
    m = s.match(/^rgba?\(([^)]+)\)$/i)
    if (m) {
      var p = m[1].split(',').map(function (x) { return Number(x.trim()) })
      if (p.length >= 3 && p.slice(0, 3).every(function (x) { return isFinite(x) })) {
        return { r: Math.round(p[0]), g: Math.round(p[1]), b: Math.round(p[2]) }
      }
    }
    return null
  }

  function toHex(c) {
    return '#' + [c.r, c.g, c.b].map(function (x) {
      return Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0')
    }).join('').toUpperCase()
  }

  function toHsl(c) {
    var r = c.r / 255, g = c.g / 255, b = c.b / 255
    var max = Math.max(r, g, b), min = Math.min(r, g, b)
    var h = 0, s = 0, l = (max + min) / 2
    if (max !== min) {
      var d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
      else if (max === g) h = (b - r) / d + 2
      else h = (r - g) / d + 4
      h /= 6
    }
    return 'hsl(' + Math.round(h * 360) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)'
  }

  function bind(root) {
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]')
      if (!btn) return
      var cardEl = btn.closest('.tool-card')
      var act = btn.dataset.act
      cardEl.classList.remove('tool-error')

      if (act === 'json-beautify' || act === 'json-minify') {
        var input = cardEl.querySelector('[data-role="json-in"]').value
        try {
          var obj = JSON.parse(input)
          out(cardEl, 'json-out', act === 'json-minify' ? JSON.stringify(obj) : JSON.stringify(obj, null, 2))
        } catch (err) {
          fail(cardEl, 'json-out', '解析失败：' + err.message)
        }
      } else if (act === 'json-clear') {
        cardEl.querySelector('[data-role="json-in"]').value = ''
        cardEl.querySelector('[data-role="json-out"]').hidden = true
      } else if (act === 'b64-encode') {
        try { out(cardEl, 'b64-out', b64encode(cardEl.querySelector('[data-role="b64-in"]').value)) }
        catch (err) { fail(cardEl, 'b64-out', '编码失败：' + err.message) }
      } else if (act === 'b64-decode') {
        try { out(cardEl, 'b64-out', b64decode(cardEl.querySelector('[data-role="b64-in"]').value)) }
        catch (err) { fail(cardEl, 'b64-out', '解码失败，请确认输入是合法 Base64') }
      } else if (act === 'b64-clear') {
        cardEl.querySelector('[data-role="b64-in"]').value = ''
        cardEl.querySelector('[data-role="b64-out"]').hidden = true
      } else if (act === 'ts-now') {
        cardEl.querySelector('[data-role="ts-in"]').value = String(Date.now())
        btn = cardEl.querySelector('[data-act="ts-convert"]')
        btn.click()
      } else if (act === 'ts-convert') {
        var raw = cardEl.querySelector('[data-role="ts-in"]').value.trim()
        var n = Number(raw)
        if (!raw || !isFinite(n)) { fail(cardEl, 'ts-out', '请输入合法的数字时间戳'); return }
        var ms = String(Math.trunc(n)).length <= 10 ? n * 1000 : n
        var d = new Date(ms)
        if (isNaN(d.getTime())) { fail(cardEl, 'ts-out', '时间戳超出范围'); return }
        out(cardEl, 'ts-out',
          '本地时间  ' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
          pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + '\n' +
          'ISO 8601  ' + d.toISOString() + '\n' +
          '毫秒值    ' + ms)
      } else if (act === 'ts-from-date') {
        var v = cardEl.querySelector('[data-role="ts-date"]').value
        if (!v) { fail(cardEl, 'ts-date-out', '请先选择一个日期时间'); return }
        var t = new Date(v).getTime()
        if (isNaN(t)) { fail(cardEl, 'ts-date-out', '日期格式不正确'); return }
        out(cardEl, 'ts-date-out', '秒         ' + Math.floor(t / 1000) + '\n毫秒       ' + t)
      } else if (act === 'url-encode') {
        out(cardEl, 'url-out', encodeURIComponent(cardEl.querySelector('[data-role="url-in"]').value))
      } else if (act === 'url-decode') {
        try { out(cardEl, 'url-out', decodeURIComponent(cardEl.querySelector('[data-role="url-in"]').value)) }
        catch (err) { fail(cardEl, 'url-out', '解码失败，请检查百分号编码') }
      }
    })

    root.addEventListener('input', function (e) {
      if (e.target.dataset.role !== 'color-in') return
      var cardEl = e.target.closest('.tool-card')
      var c = parseColor(e.target.value)
      var swatch = cardEl.querySelector('[data-role="color-swatch"]')
      if (!c) {
        swatch.style.background = 'transparent'
        cardEl.querySelector('[data-role="color-out"]').hidden = true
        return
      }
      swatch.style.background = toHex(c)
      out(cardEl, 'color-out',
        'HEX  ' + toHex(c) + '\nRGB  rgb(' + c.r + ', ' + c.g + ', ' + c.b + ')\nHSL  ' + toHsl(c))
    })
  }

  function onReady() {
    var root = document.getElementById('tools-root')
    if (!root || root.dataset.ready) return
    root.dataset.ready = '1'
    render(root)
    bind(root)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady)
  } else {
    onReady()
  }

  document.addEventListener('pjax:complete', function () {
    setTimeout(onReady, 0)
  })
})()
