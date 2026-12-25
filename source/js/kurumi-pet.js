// 精灵素材来自 Xryanbb/dsh-kurumi-companion，授权参见 THIRD_PARTY_NOTICES.md
(function () {
  if (window.__kurumiPet) return;

  var CELL_W = 160;
  var CELL_H = 140;
  var HIDDEN_KEY = 'kurumi-pet-hidden';
  var POSITION_KEY = 'kurumi-pet-position';
  var SLEEP_AFTER = 45000;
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
    sleep: { file: 'sleep.webp', frames: 1, ms: 500, loop: true },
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
    drag: ['放我下来……', '别拽发带。', '要去哪里？'],
    wake: ['唔……几点了？', '再睡五分钟……', '嗯？你来了。'],
    home: ['回到地面了。', '还是这里舒服。'],
    follow: ['我会跟着你。', '别走太快。'],
    stopFollow: ['不跟了。', '那我自己待着。']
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
    clickRelX: 0.5,
    clickRelY: 0.5,
    bubbleTimer: 0,
    nextAuto: 0,
    started: false,
    hidden: false,
    lastActive: 0,
    follow: false,
    mouseX: null,
    mouseY: null,
    menuOpen: false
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
      return window.localStorage.getItem(HIDDEN_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function storeHidden(hidden) {
    try {
      window.localStorage.setItem(HIDDEN_KEY, hidden ? '1' : '0');
    } catch (e) {}
  }

  function readPosition() {
    try {
      var raw = window.localStorage.getItem(POSITION_KEY);
      if (!raw) return null;
      var value = JSON.parse(raw);
      if (value && typeof value.x === 'number' && typeof value.y === 'number') return value;
    } catch (e) {}
    return null;
  }

  function savePosition() {
    try {
      window.localStorage.setItem(POSITION_KEY, JSON.stringify({
        x: Math.round(state.x),
        y: Math.round(state.y)
      }));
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
    if (!els.pet) return;
    els.pet.style.transform = 'translate3d(' + Math.round(state.x) + 'px,' + Math.round(state.y) + 'px,0)';
    els.pet.classList.toggle('is-bubble-below', state.y < 96);
  }

  function clampPosition() {
    var b = viewportBounds();
    state.x = clamp(state.x, b.minX, b.maxX);
    state.y = clamp(state.y, b.minY, b.maxY);
    applyPos();
  }

  function markActive(time) {
    state.lastActive = time;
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
    if (els.pet) els.pet.classList.toggle('is-sleeping', name === 'sleep');
    if (name !== 'idle' && name !== 'drag') {
      state.walking = false;
      if (els.pet) els.pet.classList.remove('is-walking');
    }
    if (name === 'drag' || name === 'sleep') hideBubble();
  }

  function hideBubble() {
    window.clearTimeout(state.bubbleTimer);
    state.bubbleTimer = 0;
    if (els.bubble) els.bubble.classList.remove('is-show');
  }

  function showBubble(text) {
    if (!els.bubble || !text) return;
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

  function wake(time) {
    if (state.action !== 'sleep') return false;
    playAction('idle', time);
    state.nextAuto = time + rand(4000, 8000);
    return true;
  }

  function startWalk(time) {
    if (state.follow) return;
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

  function interact(time, relX, relY) {
    markActive(time);
    var wasSleeping = state.action === 'sleep';
    var name;
    if (typeof relX === 'number' && typeof relY === 'number') {
      if (relY < 0.42) {
        name = relX < 0.32 || relX > 0.68 ? 'hair_ribbon' : 'head_pat';
      } else {
        name = 'poke';
      }
    } else {
      name = pick(INTERACT);
      if (name === state.action) name = pick(INTERACT);
    }
    playAction(name, time);
    showBubble(pick(wasSleeping ? LINES.wake : LINES[name] || LINES.wave));
    var action = ACTIONS[name];
    state.nextAuto = time + action.frames * action.ms + rand(5000, 10000);
  }

  function autoBehavior(time) {
    if (reduced) return;
    if (document.body.classList.contains('immersive')) return;
    if (window.innerWidth <= 768) return;
    if (state.follow) return;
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

  function sleepNow(time) {
    state.walking = false;
    if (els.pet) els.pet.classList.remove('is-walking');
    playAction('sleep', time);
    state.nextAuto = time + 60000;
  }

  function updateFollow() {
    if (!state.follow || state.dragging || state.menuOpen || state.mouseX == null || state.mouseY == null) return;
    if (pointerOverPet()) return;
    var b = viewportBounds();
    var targetX = state.mouseX < window.innerWidth / 2
      ? state.mouseX + 24
      : state.mouseX - CELL_W - 24;
    var targetY = state.mouseY - CELL_H * 0.55;
    targetX = clamp(targetX, b.minX, b.maxX);
    targetY = clamp(targetY, b.minY, b.maxY);
    var dx = targetX - state.x;
    var dy = targetY - state.y;
    if (Math.abs(dx) < 0.4 && Math.abs(dy) < 0.4) return;
    state.x += dx * 0.055;
    state.y += dy * 0.055;
    applyPos();
  }

  function pointerOverPet() {
    if (!els.pet || state.mouseX == null || state.mouseY == null) return false;
    var rect = els.pet.getBoundingClientRect();
    return state.mouseX >= rect.left && state.mouseX <= rect.right &&
      state.mouseY >= rect.top && state.mouseY <= rect.bottom;
  }

  function tick(time) {
    if (!els.pet) return;
    if (state.hidden || document.body.classList.contains('immersive')) return;

    if (state.walking && !state.dragging && !state.follow) {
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

    updateFollow();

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

    if (state.action === 'idle' && !state.walking && !state.dragging && !state.menuOpen && !state.follow) {
      if (time - state.lastActive >= SLEEP_AFTER) {
        sleepNow(time);
      } else if (time >= state.nextAuto) {
        autoBehavior(time);
      }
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
    markActive(now());
    var rect = els.pet.getBoundingClientRect();
    state.clickRelX = rect.width ? (event.clientX - rect.left) / rect.width : 0.5;
    state.clickRelY = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
    state.dragging = true;
    state.pointerId = event.pointerId;
    state.dragStartX = event.clientX;
    state.dragPetX = state.x;
    state.dragStartY = event.clientY;
    state.dragPetY = state.y;
    state.dragMoved = false;
    state.walking = false;
    els.pet.classList.remove('is-walking');
  }

  function onPointerMove(event) {
    state.mouseX = event.clientX;
    state.mouseY = event.clientY;
    if (!state.dragging) return;
    if (state.pointerId !== null && event.pointerId !== state.pointerId) return;
    var dx = event.clientX - state.dragStartX;
    var dy = event.clientY - state.dragStartY;
    if (!state.dragMoved) {
      if (Math.abs(dx) <= 4 && Math.abs(dy) <= 4) return;
      state.dragMoved = true;
      if (state.follow) setFollow(false, now(), true);
      els.pet.classList.add('is-dragging');
      playAction('drag', now());
    }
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
      markActive(time);
      playAction('idle', time);
      state.nextAuto = time + rand(4000, 9000);
      showBubble(pick(LINES.drag));
      savePosition();
    } else {
      interact(time, state.clickRelX, state.clickRelY);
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
      if (state.follow) {
        state.follow = false;
        updateMenu();
      }
      closeMenu();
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

  function updateMenu() {
    var button = els.menu && els.menu.querySelector('button[data-action="follow"]');
    if (button) button.textContent = state.follow ? '停止跟随' : '跟随鼠标';
  }

  function closeMenu() {
    state.menuOpen = false;
    var menu = els.menu || document.getElementById('kurumi-pet-menu');
    if (menu) {
      menu.classList.remove('is-show');
      menu.setAttribute('aria-hidden', 'true');
    }
  }

  function ensureMenu() {
    var menu = document.getElementById('kurumi-pet-menu');
    if (!menu) {
      menu = document.createElement('div');
      menu.id = 'kurumi-pet-menu';
      menu.className = 'kurumi-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', '桌宠菜单');
      menu.setAttribute('aria-hidden', 'true');
      menu.innerHTML =
        '<button type="button" role="menuitem" data-action="head_pat">摸头</button>' +
        '<button type="button" role="menuitem" data-action="poke">戳一下</button>' +
        '<button type="button" role="menuitem" data-action="hair_ribbon">整理发带</button>' +
        '<button type="button" role="menuitem" data-action="wave">挥手</button>' +
        '<button type="button" role="menuitem" data-action="happy">开心</button>' +
        '<div class="kurumi-menu-sep" role="separator"></div>' +
        '<button type="button" role="menuitem" data-action="follow">跟随鼠标</button>' +
        '<button type="button" role="menuitem" data-action="home">回到底部</button>' +
        '<button type="button" role="menuitem" data-action="hide">隐藏桌宠</button>';
      document.body.appendChild(menu);
      menu.addEventListener('click', onMenuClick);
      menu.addEventListener('contextmenu', function (event) {
        event.preventDefault();
        event.stopPropagation();
      });
    }
    els.menu = menu;
    updateMenu();
    return menu;
  }

  function openMenu(event) {
    var menu = ensureMenu();
    if (!menu) return;
    event.preventDefault();
    var themeMenu = document.getElementById('rightMenu');
    if (themeMenu) themeMenu.style.display = 'none';
    var themeMask = document.getElementById('rightmenu-mask');
    if (themeMask) themeMask.style.display = 'none';
    var time = now();
    markActive(time);
    wake(time);
    state.walking = false;
    if (els.pet) els.pet.classList.remove('is-walking');
    state.menuOpen = true;
    updateMenu();
    menu.classList.add('is-show');
    menu.setAttribute('aria-hidden', 'false');
    var rect = menu.getBoundingClientRect();
    var left = clamp(event.clientX, 8, Math.max(8, window.innerWidth - rect.width - 8));
    var top = clamp(event.clientY, 8, Math.max(8, window.innerHeight - rect.height - 8));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function onMenuClick(event) {
    var button = event.target && event.target.closest ? event.target.closest('button[data-action]') : null;
    if (!button) return;
    event.preventDefault();
    var action = button.getAttribute('data-action');
    var time = now();
    closeMenu();
    markActive(time);
    if (action === 'follow') {
      setFollow(!state.follow, time, false);
      return;
    }
    if (action === 'home') {
      goHome(time);
      return;
    }
    if (action === 'hide') {
      setHidden(true);
      return;
    }
    playAction(action, time);
    showBubble(pick(LINES[action] || LINES.wave));
    var def = ACTIONS[action];
    state.nextAuto = time + def.frames * def.ms + rand(5000, 10000);
  }

  function setFollow(on, time, quiet) {
    state.follow = !!on;
    state.lastActive = time;
    state.walking = false;
    if (els.pet) els.pet.classList.remove('is-walking');
    if (on) {
      wake(time);
      state.nextAuto = time + 9000;
    } else {
      savePosition();
      state.nextAuto = time + rand(4000, 9000);
    }
    updateMenu();
    if (!quiet) showBubble(on ? '我会跟着你，按 Esc 或右键可以停下。' : pick(LINES.stopFollow));
  }

  function goHome(time) {
    setFollow(false, time, true);
    state.walking = false;
    if (els.pet) els.pet.classList.remove('is-walking');
    var b = bounds();
    state.x = b.max;
    state.y = window.innerHeight - CELL_H - 14;
    clampPosition();
    savePosition();
    playAction('idle', time);
    showBubble(pick(LINES.home));
    state.nextAuto = time + rand(5000, 9000);
  }

  function onContextMenu(event) {
    if (!els.pet || state.hidden) return;
    event.stopPropagation();
    openMenu(event);
  }

  function onDocPointerDown(event) {
    if (!state.menuOpen) return;
    if (els.menu && els.menu.contains(event.target)) return;
    closeMenu();
  }

  function onKeyDown(event) {
    if (event.key !== 'Escape') return;
    if (state.menuOpen) closeMenu();
    if (state.follow) setFollow(false, now(), false);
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
      '<div class="kurumi-zzz" aria-hidden="true">Zzz</div>' +
      '<button class="kurumi-close" type="button" title="隐藏桌宠" aria-label="隐藏桌宠">×</button>';
    document.body.appendChild(pet);

    els.pet = pet;
    els.sprite = pet.querySelector('.kurumi-sprite');
    els.bubble = pet.querySelector('.kurumi-bubble');
    els.close = pet.querySelector('.kurumi-close');
    els.close.addEventListener('click', onCloseClick);
    pet.addEventListener('pointerdown', onPointerDown);
    pet.addEventListener('contextmenu', onContextMenu);

    state.hidden = isHiddenStored();
    pet.classList.toggle('is-hidden', state.hidden);
    state.action = 'idle';
    state.actionStart = now();
    state.frame = -1;
    state.walking = false;
    state.dragging = false;
    state.menuOpen = false;
    state.lastActive = now();
    playAction('idle', now());
    var position = readPosition();
    if (position) {
      state.x = position.x;
      state.y = position.y;
    } else {
      var b = bounds();
      state.x = b.max;
      state.y = window.innerHeight - CELL_H - 14;
    }
    clampPosition();
    if (!state.started) {
      state.started = true;
      state.nextAuto = now() + rand(5000, 9000);
    }
  }

  function mount() {
    if (!document.body) return;
    if (els.pet && !document.body.contains(els.pet)) {
      closeMenu();
      els = {};
      state.walking = false;
      state.dragging = false;
      state.action = 'idle';
      state.frame = -1;
      state.started = false;
    }
    if (!els.pet) createPet();
    ensureToggle();
    ensureMenu();
    if (els.pet) {
      state.hidden = isHiddenStored();
      els.pet.classList.toggle('is-hidden', state.hidden);
      clampPosition();
    }
  }

  function onPjax() {
    closeMenu();
    mount();
    if (els.pet) {
      state.lastActive = now();
      state.nextAuto = now() + rand(4000, 9000);
      clampPosition();
    }
  }

  function onResize() {
    closeMenu();
    clampPosition();
    if (state.walking) {
      state.walking = false;
      if (els.pet) els.pet.classList.remove('is-walking');
      state.nextAuto = now() + rand(4000, 8000);
    }
  }

  function onScroll() {
    if (state.menuOpen) closeMenu();
  }

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('resize', onResize);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('pjax:complete', onPjax);
  window.addEventListener('pjax:end', onPjax);
  document.addEventListener('pointerdown', onDocPointerDown);
  document.addEventListener('keydown', onKeyDown);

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
