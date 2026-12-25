// 精灵素材来自 Xryanbb/dsh-kurumi-companion，授权参见 THIRD_PARTY_NOTICES.md
(function () {
  if (window.__kurumiPet) return;

  var CELL_W = 160;
  var CELL_H = 140;
  var STORAGE_KEY = 'kurumi-pet-hidden';
  var BASE = '/img/kurumi-pet/';

  var ACTIONS = {
    idle: { file: 'idle.webp', frames: 7, ms: 260, loop: true },
    poke: { file: 'poke.webp', frames: 8, ms: 240, loop: false },
    head_pat: { file: 'head_pat.webp', frames: 9, ms: 240, loop: false },
    hair_ribbon: { file: 'hair_ribbon.webp', frames: 9, ms: 240, loop: false },
    happy: { file: 'happy.webp', frames: 9, ms: 220, loop: false },
    wave: { file: 'wave.webp', frames: 9, ms: 140, loop: false },
    thinking: { file: 'thinking.webp', frames: 9, ms: 240, loop: false },
    working: { file: 'working.webp', frames: 9, ms: 240, loop: false },
    drag: { file: 'drag.webp', frames: 1, ms: 500, loop: true }
  };

  Object.keys(ACTIONS).forEach(function (name) {
    ACTIONS[name].src = BASE + ACTIONS[name].file;
  });

  var LINES = {
    poke: ['啊啦，这么想和我玩吗？', '再戳的话，时间可要倒流了。', '被发现了呢。'],
    head_pat: ['唔……头饰会乱的。', '只许摸一下哦。', '意外地，还不错。'],
    hair_ribbon: ['发带又歪了。', '帮我整理一下？', '这样就好了。'],
    happy: ['今天心情不错。', '一起喝杯茶吧。', '难得的好天气。'],
    wave: ['你好呀。', '又见面了。', '今天也要加油。'],
    thinking: ['让我想一想。', '时间在流逝呢。', '答案藏在书页里。'],
    working: ['翻到哪一页了？', '这一段写得不错。', '再读一会儿。'],
    walk: ['散散步吧。', '去那边看看。', '夜还很长。'],
    drag: ['放我下来……', '别拽发带。', '要去哪里？']
  };

  var INTERACT = ['poke', 'head_pat', 'hair_ribbon', 'happy', 'wave'];
  var AMBIENT = ['thinking', 'working', 'happy', 'wave'];
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var els = {};
  var state = {
    x: 0,
    y: 0,
    action: 'idle',
    actionStart: 0,
    frame: -1,
    walking: false,
    walkFrom: 0,
    walkTo: 0,
    walkStart: 0,
    walkDuration: 0,
    dragging: false,
    pointerId: null,
    dragStartX: 0,
    dragPetX: 0,
    dragStartY: 0,
    dragPetY: 0,
    dragMoved: false,
    bubbleTimer: 0,
    nextAuto: 0,
    started: false
  };

  function now() {
    return performance.now();
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function isHiddenStored() {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function storeHidden(hidden) {
    try {
      window.localStorage.setItem(STORAGE_KEY, hidden ? '1' : '0');
    } catch (e) {}
  }

  function bounds() {
    var width = window.innerWidth;
    var min = 16;
    var max = width - CELL_W - 140;
    var rail = document.getElementById('pt-rail');
    if (rail) {
      var rect = rail.getBoundingClientRect();
      if (rect.width > 0 && rect.right > 12 && rect.right < width) {
        min = Math.max(min, Math.round(rect.right) + 12);
      }
    }
    var aside = document.getElementById('aside-content');
    if (aside) {
      var asideRect = aside.getBoundingClientRect();
      if (asideRect.width > 0 && asideRect.left > 0 && asideRect.left < width) {
        max = Math.min(max, Math.round(asideRect.left) - CELL_W - 12);
      }
    }
    if (max < min) max = min;
    return { min: min, max: max };
  }

  function viewportBounds() {
    return {
      minX: 8,
      maxX: Math.max(8, window.innerWidth - CELL_W - 8),
      minY: 8,
      maxY: Math.max(8, window.innerHeight - CELL_H - 8)
    };
  }

  function applyPos() {
    if (els.pet) {
      els.pet.style.transform = 'translate3d(' + Math.round(state.x) + 'px,' + Math.round(state.y) + 'px,0)';
    }
  }

  function clampPosition() {
    var b = viewportBounds();
    state.x = clamp(state.x, b.minX, b.maxX);
    state.y = clamp(state.y, b.minY, b.maxY);
    applyPos();
  }

  function setFrame(frame) {
    if (state.frame === frame) return;
    state.frame = frame;
    if (els.sprite) els.sprite.style.backgroundPosition = -frame * CELL_W + 'px 0';
  }

  function playAction(name, time) {
    var action = ACTIONS[name] || ACTIONS.idle;
    if (!els.sprite) return;
    state.action = name;
    state.actionStart = time;
    state.frame = -1;
    els.sprite.style.backgroundImage = 'url("' + action.src + '")';
    if (name !== 'idle' && name !== 'drag') {
      state.walking = false;
      if (els.pet) els.pet.classList.remove('is-walking');
    }
    if (name === 'drag') hideBubble();
  }

  function hideBubble() {
    window.clearTimeout(state.bubbleTimer);
    state.bubbleTimer = 0;
    if (els.bubble) els.bubble.classList.remove('is-show');
  }

  function showBubble(text) {
    if (!els.bubble || !text) return;
    if (els.pet) els.pet.classList.toggle('is-bubble-below', state.y < 96);
    els.bubble.textContent = text;
    els.bubble.classList.add('is-show');
    window.clearTimeout(state.bubbleTimer);
    state.bubbleTimer = window.setTimeout(function () {
      if (els.bubble) els.bubble.classList.remove('is-show');
    }, 2600);
  }

  function suggestLine(action) {
    if (Math.random() < 0.7 && LINES[action]) showBubble(pick(LINES[action]));
  }

  function startWalk(time) {
    if (state.action !== 'idle') playAction('idle', time);
    if (reduced) {
      state.nextAuto = time + rand(5000, 10000);
      return;
    }
    var b = bounds();
    var target = state.x;
    for (var i = 0; i < 6; i++) {
      var candidate = rand(b.min, b.max);
      if (Math.abs(candidate - state.x) > 80) {
        target = candidate;
        break;
      }
    }
    if (Math.abs(target - state.x) < 20) {
      state.nextAuto = time + rand(4000, 9000);
      return;
    }
    state.walking = true;
    state.walkFrom = state.x;
    state.walkTo = target;
    state.walkStart = time;
    state.walkDuration = clamp((Math.abs(target - state.x) / 85) * 1000, 1200, 4200);
    state.nextAuto = time + state.walkDuration + rand(3500, 8000);
    if (els.pet) els.pet.classList.add('is-walking');
    if (Math.random() < 0.35) showBubble(pick(LINES.walk));
  }

  function interact(time) {
    var name = pick(INTERACT);
    if (name === state.action) name = pick(INTERACT);
    playAction(name, time);
    showBubble(pick(LINES[name] || LINES.wave));
    var action = ACTIONS[name];
    state.nextAuto = time + action.frames * action.ms + rand(5000, 10000);
  }

  function autoBehavior(time) {
    if (reduced) return;
    if (document.body.classList.contains('immersive')) return;
    if (window.innerWidth <= 768) return;
    var roll = Math.random();
    if (roll < 0.55) {
      startWalk(time);
    } else if (roll < 0.82) {
      var name = pick(AMBIENT);
      playAction(name, time);
      suggestLine(name);
      var action = ACTIONS[name];
      state.nextAuto = time + action.frames * action.ms + rand(5000, 10000);
    } else {
      state.nextAuto = time + rand(5000, 11000);
    }
  }

  function tick(time) {
    if (!els.pet) return;
    if (state.hidden || document.body.classList.contains('immersive')) return;

    if (state.walking && !state.dragging) {
      var progress = (time - state.walkStart) / state.walkDuration;
      if (progress >= 1) {
        state.x = state.walkTo;
        state.walking = false;
        els.pet.classList.remove('is-walking');
        applyPos();
        state.nextAuto = time + rand(4000, 9000);
      } else {
        var eased = progress < 0.5
          ? 2 * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        state.x = state.walkFrom + (state.walkTo - state.walkFrom) * eased;
        applyPos();
      }
    }

    var action = ACTIONS[state.action] || ACTIONS.idle;
    var frame;
    if (reduced && state.action === 'idle') {
      frame = 0;
    } else if (action.loop) {
      var interval = state.action === 'idle' && state.walking ? 190 : action.ms;
      frame = Math.floor((time - state.actionStart) / interval) % action.frames;
    } else {
      frame = Math.floor((time - state.actionStart) / action.ms);
      if (frame >= action.frames) {
        playAction('idle', time);
        state.nextAuto = time + rand(4000, 9000);
        frame = 0;
      }
    }
    setFrame(frame);

    if (state.action === 'idle' && !state.walking && !state.dragging && time >= state.nextAuto) {
      autoBehavior(time);
    }
  }

  function loop(time) {
    tick(time);
    window.requestAnimationFrame(loop);
  }

  function onPointerDown(event) {
    if (!els.pet || state.hidden) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target && event.target.closest && event.target.closest('.kurumi-close')) return;
    event.preventDefault();
    state.dragging = true;
    state.pointerId = event.pointerId;
    state.dragStartX = event.clientX;
    state.dragPetX = state.x;
    state.dragStartY = event.clientY;
    state.dragPetY = state.y;
    state.dragMoved = false;
    state.walking = false;
    els.pet.classList.remove('is-walking');
    els.pet.classList.add('is-dragging');
    playAction('drag', now());
  }

  function onPointerMove(event) {
    if (!state.dragging) return;
    if (state.pointerId !== null && event.pointerId !== state.pointerId) return;
    var dx = event.clientX - state.dragStartX;
    var dy = event.clientY - state.dragStartY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) state.dragMoved = true;
    var b = viewportBounds();
    state.x = clamp(state.dragPetX + dx, b.minX, b.maxX);
    state.y = clamp(state.dragPetY + dy, b.minY, b.maxY);
    applyPos();
  }

  function onPointerUp(event) {
    if (!state.dragging) return;
    if (state.pointerId !== null && event.pointerId !== state.pointerId) return;
    state.dragging = false;
    state.pointerId = null;
    if (els.pet) els.pet.classList.remove('is-dragging');
    var time = now();
    if (state.dragMoved) {
      playAction('idle', time);
      state.nextAuto = time + rand(4000, 9000);
      showBubble(pick(LINES.drag));
    } else {
      interact(time);
    }
  }

  function onCloseClick(event) {
    event.preventDefault();
    event.stopPropagation();
    setHidden(true);
  }

  function updateToggle() {
    var button = document.getElementById('kurumi-pet-toggle');
    if (!button) return;
    var hidden = state.hidden;
    button.title = hidden ? '显示桌宠' : '隐藏桌宠';
    button.setAttribute('aria-label', button.title);
  }

  function setHidden(hidden) {
    storeHidden(hidden);
    state.hidden = hidden;
    if (els.pet) els.pet.classList.toggle('is-hidden', hidden);
    if (hidden) {
      state.walking = false;
      state.dragging = false;
      if (els.pet) {
        els.pet.classList.remove('is-walking');
        els.pet.classList.remove('is-dragging');
      }
      hideBubble();
    } else {
      state.nextAuto = now() + rand(3500, 7000);
      clampPosition();
    }
    updateToggle();
  }

  function ensureToggle() {
    var host = document.getElementById('rightside-config-hide');
    if (!host) return;
    var button = document.getElementById('kurumi-pet-toggle');
    if (!button) {
      button = document.createElement('button');
      button.id = 'kurumi-pet-toggle';
      button.type = 'button';
      button.innerHTML = '<i class="anzhiyufont anzhiyu-icon-hourglass-start"></i>';
      button.addEventListener('click', function () {
        setHidden(!state.hidden);
      });
      host.appendChild(button);
    }
    updateToggle();
  }

  function preload() {
    Object.keys(ACTIONS).forEach(function (name) {
      if (name === 'idle' || name === 'drag') return;
      var image = new Image();
      image.src = ACTIONS[name].src;
    });
  }

  function createPet() {
    var pet = document.createElement('div');
    pet.id = 'kurumi-pet';
    pet.className = 'kurumi-pet';
    pet.setAttribute('aria-label', '时崎狂三桌宠');
    pet.innerHTML =
      '<div class="kurumi-bubble" role="status" aria-live="polite"></div>' +
      '<div class="kurumi-sprite"></div>' +
      '<button class="kurumi-close" type="button" title="隐藏桌宠" aria-label="隐藏桌宠">×</button>';
    document.body.appendChild(pet);

    els.pet = pet;
    els.sprite = pet.querySelector('.kurumi-sprite');
    els.bubble = pet.querySelector('.kurumi-bubble');
    els.close = pet.querySelector('.kurumi-close');
    els.close.addEventListener('click', onCloseClick);
    pet.addEventListener('pointerdown', onPointerDown);

    state.hidden = isHiddenStored();
    pet.classList.toggle('is-hidden', state.hidden);
    state.action = 'idle';
    state.actionStart = now();
    state.frame = -1;
    state.walking = false;
    state.dragging = false;
    playAction('idle', now());
    var b = bounds();
    state.x = b.max;
    state.y = window.innerHeight - CELL_H - 14;
    alignReset();
    applyPos();
    if (!state.started) {
      state.started = true;
      state.nextAuto = now() + rand(5000, 9000);
    }
  }

  function alignReset() {
    if (!els.pet) return;
    els.pet.style.transform = '';
    applyPos();
  }

  function mount() {
    if (!document.body) return;
    if (els.pet && !document.body.contains(els.pet)) {
      els = {};
      state.walking = false;
      state.dragging = false;
      state.action = 'idle';
      state.frame = -1;
      state.started = false;
    }
    if (!els.pet) createPet();
    ensureToggle();
    if (els.pet) {
      state.hidden = isHiddenStored();
      els.pet.classList.toggle('is-hidden', state.hidden);
      clampPosition();
    }
  }

  function onPjax() {
    mount();
    if (els.pet) {
      state.nextAuto = now() + rand(4000, 9000);
      clampPosition();
    }
  }

  function onResize() {
    clampPosition();
    if (state.walking) {
      state.walking = false;
      if (els.pet) els.pet.classList.remove('is-walking');
      state.nextAuto = now() + rand(4000, 8000);
    }
  }

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', onResize);
  window.addEventListener('pjax:complete', onPjax);
  window.addEventListener('pjax:end', onPjax);

  function start() {
    mount();
    if (!document.getElementById('kurumi-pet')) return;
    if (!window.requestAnimationFrame) return;
    window.requestAnimationFrame(loop);
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(preload, { timeout: 2500 });
    } else {
      window.setTimeout(preload, 1200);
    }
    var toggle = document.getElementById('kurumi-pet-toggle');
    if (toggle) updateToggle();
  }

  window.__kurumiPet = { mount: mount };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
