(function () {
  function close(mask) {
    mask.classList.remove('is-show');
    setTimeout(function () {
      if (mask.parentNode) mask.parentNode.removeChild(mask);
    }, 260);
  }

  function show() {
    if (document.querySelector('.disclaimer-mask')) return;

    var mask = document.createElement('div');
    mask.className = 'disclaimer-mask';
    mask.innerHTML =
      '<div class="disclaimer-card" role="dialog" aria-modal="true" aria-label="免责声明">' +
      '<div class="disclaimer-title">免责声明</div>' +
      '<ol>' +
      '<li>本站为个人技术博客，与 LARK、飞书及字节跳动无任何关联。</li>' +
      '<li>内容为个人学习笔记，部分参考公开资料，版权归原作者所有。</li>' +
      '<li>如认为本站内容侵犯权益，请通过页面底部的<strong>联系我</strong>链接告知，将及时处理。</li>' +
      '</ol>' +
      '<div class="disclaimer-actions"><button type="button" class="disclaimer-btn">我知道了</button></div>' +
      '</div>';

    document.body.appendChild(mask);
    requestAnimationFrame(function () {
      mask.classList.add('is-show');
    });

    mask.querySelector('.disclaimer-btn').addEventListener('click', function () {
      close(mask);
    });
    mask.addEventListener('click', function (e) {
      if (e.target === mask) close(mask);
    });
  }

  function init() {
    setTimeout(show, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
