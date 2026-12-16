(function () {
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var R = 20;
  var C = 2 * Math.PI * R;

  function el(tag, attrs) {
    var node = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    return node;
  }

  function init() {
    var btn = document.getElementById('go-up');
    if (!btn || btn.querySelector('.go-up-ring')) return;

    var svg = el('svg', { class: 'go-up-ring', viewBox: '0 0 44 44', 'aria-hidden': 'true' });
    svg.appendChild(el('circle', { class: 'go-up-track', cx: 22, cy: 22, r: R }));
    var bar = el('circle', {
      class: 'go-up-bar',
      cx: 22,
      cy: 22,
      r: R,
      'stroke-dasharray': C,
      'stroke-dashoffset': C,
    });
    svg.appendChild(bar);
    btn.appendChild(svg);
  }

  function update() {
    var btn = document.getElementById('go-up');
    if (!btn) return;
    var bar = btn.querySelector('.go-up-bar');
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    bar.style.setProperty('stroke-dashoffset', String(C * (1 - progress)));
  }

  function boot() {
    init();
    update();
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  setInterval(boot, 1200);
})();
