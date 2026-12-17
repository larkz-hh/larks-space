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

  var last = -1;

  function update() {
    var btn = document.getElementById('go-up');
    if (!btn) return;
    var bar = btn.querySelector('.go-up-bar');
    if (!bar) return;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    var top = window.pageYOffset || doc.scrollTop || document.body.scrollTop || 0;
    var progress = max > 0 ? Math.min(1, Math.max(0, top / max)) : 0;
    var offset = C * (1 - progress);
    if (Math.abs(offset - last) < 0.01) return;
    last = offset;
    bar.style.setProperty('stroke-dashoffset', String(offset));
  }

  var lastTick = 0;
  function loop(ts) {
    init();
    if (!ts || ts - lastTick > 80) {
      lastTick = ts || 0;
      update();
    }
    window.requestAnimationFrame(loop);
  }

  function boot() {
    init();
    update();
  }

  window.addEventListener('scroll', update, { passive: true });
  document.addEventListener('scroll', update, { passive: true, capture: true });
  window.addEventListener('resize', update);
  window.addEventListener('pjax:complete', boot);
  window.addEventListener('pjax:end', boot);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  setInterval(boot, 1200);
  window.requestAnimationFrame(loop);
})();
