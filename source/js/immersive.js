(function () {
  var KEY = 'immersive-mode';

  function isPost() {
    return document.body && document.body.getAttribute('data-type') === 'post';
  }

  function getState() {
    try { return window.localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }

  function setState(on) {
    try { window.localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
  }

  function apply(on) {
    if (!document.body) return;
    document.body.classList.toggle('immersive', on);
  }

  function render(btn, on) {
    btn.classList.toggle('is-active', on);
    btn.title = on ? '退出沉浸阅读' : '沉浸阅读';
    btn.innerHTML =
      '<i class="anzhiyufont ' + (on ? 'anzhiyu-icon-xmark' : 'anzhiyu-icon-book-open') + '"></i>' +
      '<span>' + (on ? '退出沉浸' : '沉浸阅读') + '</span>';
  }

  function ensureButton() {
    var btn = document.getElementById('immersive-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'immersive-btn';
      btn.type = 'button';
      btn.addEventListener('click', function () {
        var on = !document.body.classList.contains('immersive');
        apply(on);
        setState(on);
        render(btn, on);
      });
      document.body.appendChild(btn);
    }
    render(btn, document.body.classList.contains('immersive'));
    return btn;
  }

  function boot() {
    if (!isPost()) {
      apply(false);
      var old = document.getElementById('immersive-btn');
      if (old) old.parentNode.removeChild(old);
      return;
    }
    apply(getState());
    ensureButton();
  }

  window.addEventListener('pjax:complete', boot);
  window.addEventListener('pjax:end', boot);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  setInterval(boot, 1200);
})();
