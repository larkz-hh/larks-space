(function () {
  function init() {
    var side = document.querySelector('.site-nav-side');
    if (!side || side.dataset.bound === '1') return;
    side.dataset.bound = '1';

    var links = Array.prototype.slice.call(side.querySelectorAll('a[href^="#"]'));
    var map = [];
    links.forEach(function (a) {
      var el = document.getElementById(a.getAttribute('href').slice(1));
      if (el) map.push({ a: a, el: el });
    });
    if (!map.length || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          map.forEach(function (item) {
            item.a.classList.toggle('is-active', item.el === e.target);
          });
        });
      },
      { rootMargin: '-84px 0px -70% 0px' }
    );

    map.forEach(function (item) {
      io.observe(item.el);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  window.addEventListener('pjax:complete', init);
  window.addEventListener('pjax:end', init);
})();
