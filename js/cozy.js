/* ==========================================================================
   Season Brew — уютный режим
   Всё «магазинное» исчезает: остаются окно с сезонным пейзажем, часы,
   таймер концентрации (25/5, 50/10 или своё время) и, по желанию, звук
   дождя или камина, который синтезируется прямо в браузере.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var box, scene, clockTimer, tick;
  var lastFocus = null;
  var timer = { work: 25, rest: 5, phase: 'work', left: 25 * 60, running: false, sessions: 0 };

  function pad(n) { return String(n).padStart(2, '0'); }
  function fmt(sec) { return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }

  /* ---------------- Звуки (Web Audio, без файлов) ---------------- */
  var audio = { ctx: null, nodes: [], crackle: null };
  function stopSound() {
    audio.nodes.forEach(function (n) { try { n.stop ? n.stop() : n.disconnect(); } catch (e) { /* ignore */ } });
    audio.nodes = [];
    clearInterval(audio.crackle);
  }
  function noiseBuffer(ctx, brown) {
    var len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var white = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; } else data[i] = white * 0.35;
    }
    return buf;
  }
  function playSound(kind) {
    stopSound();
    if (kind === 'none') return;
    try {
      audio.ctx = audio.ctx || new (window.AudioContext || window.webkitAudioContext)();
      var ctx = audio.ctx;
      if (ctx.state === 'suspended') ctx.resume();
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer(ctx, kind === 'fire');
      src.loop = true;
      var filter = ctx.createBiquadFilter();
      filter.type = kind === 'rain' ? 'bandpass' : 'lowpass';
      filter.frequency.value = kind === 'rain' ? 1400 : 500;
      filter.Q.value = kind === 'rain' ? 0.6 : 0.8;
      var gain = ctx.createGain();
      gain.gain.value = kind === 'rain' ? 0.5 : 0.7;
      src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
      src.start();
      audio.nodes.push(src, gain);
      if (kind === 'fire') {
        audio.crackle = setInterval(function () {
          if (Math.random() > 0.55) return;
          var o = ctx.createBufferSource();
          var b = ctx.createBuffer(1, 700, ctx.sampleRate), d = b.getChannelData(0);
          for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
          o.buffer = b;
          var g = ctx.createGain(); g.gain.value = 0.25 + Math.random() * 0.4;
          o.connect(g); g.connect(ctx.destination); o.start();
        }, 180);
      }
    } catch (e) { /* звук недоступен */ }
  }
  function chime() {
    try {
      audio.ctx = audio.ctx || new (window.AudioContext || window.webkitAudioContext)();
      var ctx = audio.ctx;
      [0, 0.28].forEach(function (delay, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = i ? 880 : 660;
        g.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
        g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + delay + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.6);
        o.connect(g); g.connect(ctx.destination);
        o.start(ctx.currentTime + delay); o.stop(ctx.currentTime + delay + 0.65);
      });
    } catch (e) { /* ignore */ }
  }

  /* ---------------- Разметка ---------------- */
  function build() {
    box = document.createElement('div');
    box.className = 'cozy';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Уютный режим');
    box.hidden = true;
    box.innerHTML =
      '<div class="cozy__scene scene"></div>' +
      '<div class="cozy__panel">' +
      '<div class="cozy__time"><p class="cozy__clock nums" aria-live="off">00:00</p><p class="cozy__date"></p></div>' +
      '<section class="cozy__timer" aria-labelledby="cozy-timer-title">' +
      '<h2 class="cozy__title" id="cozy-timer-title">Таймер концентрации</h2>' +
      '<p class="cozy__phase">Работа</p>' +
      '<p class="cozy__left nums" aria-live="polite" aria-atomic="true">25:00</p>' +
      '<div class="cozy__ring"><span></span></div>' +
      '<fieldset class="cozy__presets"><legend class="sr-only">Режим таймера</legend>' +
      '<label class="chip"><input type="radio" name="cozy-preset" value="25-5" checked><span>25 / 5</span></label>' +
      '<label class="chip"><input type="radio" name="cozy-preset" value="50-10"><span>50 / 10</span></label>' +
      '<label class="chip"><input type="radio" name="cozy-preset" value="custom"><span>Своё время</span></label></fieldset>' +
      '<div class="cozy__custom" hidden><label class="field"><span class="field__label">Работа, мин</span><input class="input" type="number" min="1" max="180" value="30" name="cozy-work"></label>' +
      '<label class="field"><span class="field__label">Отдых, мин</span><input class="input" type="number" min="1" max="60" value="5" name="cozy-rest"></label></div>' +
      '<div class="cozy__controls"><button type="button" class="btn btn--season" data-cozy-toggle>' + SB.icon('play') + '<span>Начать</span></button>' +
      '<button type="button" class="btn btn--chalk btn--icon" data-cozy-reset aria-label="Сбросить таймер">' + SB.icon('reset') + '</button></div>' +
      '<p class="cozy__sessions">Завершено сессий: <span data-cozy-sessions>0</span></p>' +
      '</section>' +
      '<fieldset class="cozy__sound"><legend>Звук</legend>' +
      '<label class="chip"><input type="radio" name="cozy-sound" value="none" checked><span>Тишина</span></label>' +
      '<label class="chip"><input type="radio" name="cozy-sound" value="rain"><span>Дождь</span></label>' +
      '<label class="chip"><input type="radio" name="cozy-sound" value="fire"><span>Камин</span></label></fieldset>' +
      '<button type="button" class="btn btn--chalk cozy__exit" data-cozy-close>Выйти из уютного режима</button>' +
      '</div>';
    document.body.appendChild(box);

    box.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'cozy-preset') {
        SB.$('.cozy__custom', box).hidden = t.value !== 'custom';
        applyPreset(t.value);
      }
      if (t.name === 'cozy-work' || t.name === 'cozy-rest') applyPreset('custom');
      if (t.name === 'cozy-sound') playSound(t.value);
    });
    SB.$('[data-cozy-toggle]', box).addEventListener('click', toggle);
    SB.$('[data-cozy-reset]', box).addEventListener('click', function () { reset(); });
    SB.$('[data-cozy-close]', box).addEventListener('click', close);
    box.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') trapFocus(e);
    });
  }

  function trapFocus(e) {
    var f = SB.$$('button, input, [tabindex]:not([tabindex="-1"])', box).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------------- Таймер ---------------- */
  function applyPreset(v) {
    if (v === '25-5') { timer.work = 25; timer.rest = 5; }
    else if (v === '50-10') { timer.work = 50; timer.rest = 10; }
    else {
      var w = parseInt(SB.$('[name="cozy-work"]', box).value, 10);
      var r = parseInt(SB.$('[name="cozy-rest"]', box).value, 10);
      timer.work = Math.min(180, Math.max(1, isNaN(w) ? 30 : w));
      timer.rest = Math.min(60, Math.max(1, isNaN(r) ? 5 : r));
    }
    reset();
  }

  function draw() {
    var total = (timer.phase === 'work' ? timer.work : timer.rest) * 60;
    SB.$('.cozy__left', box).textContent = fmt(timer.left);
    SB.$('.cozy__phase', box).textContent = timer.phase === 'work' ? 'Работа' : 'Отдых';
    SB.$('.cozy__ring span', box).style.width = ((1 - timer.left / total) * 100).toFixed(2) + '%';
    var btn = SB.$('[data-cozy-toggle]', box);
    btn.querySelector('use').setAttribute('href', timer.running ? '#i-pause' : '#i-play');
    btn.querySelector('span').textContent = timer.running ? 'Пауза' : (timer.left === total ? 'Начать' : 'Продолжить');
    SB.$('[data-cozy-sessions]', box).textContent = timer.sessions;
    box.classList.toggle('is-rest', timer.phase === 'rest');
    document.title = timer.running ? fmt(timer.left) + ' — ' + (timer.phase === 'work' ? 'работа' : 'отдых') + ' | Season Brew' : baseTitle;
  }

  function toggle() {
    timer.running = !timer.running;
    clearInterval(tick);
    if (timer.running) {
      var endAt = Date.now() + timer.left * 1000;
      tick = setInterval(function () {
        timer.left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
        if (timer.left <= 0) phaseDone();
        draw();
      }, 250);
    }
    draw();
  }

  function phaseDone() {
    clearInterval(tick);
    timer.running = false;
    chime();
    if (timer.phase === 'work') {
      timer.sessions++;
      SB.emit('focus-done');
      timer.phase = 'rest';
      timer.left = timer.rest * 60;
      SB.toast({ icon: 'cup', title: 'Сессия завершена', text: 'Время отдохнуть. Можно сделать глоток.' });
      toggle();
    } else {
      timer.phase = 'work';
      timer.left = timer.work * 60;
      SB.toast({ icon: 'timer', title: 'Перерыв закончился', text: 'Нажмите «Начать», когда будете готовы.' });
    }
  }

  function reset() {
    clearInterval(tick);
    timer.running = false;
    timer.phase = 'work';
    timer.left = timer.work * 60;
    draw();
  }

  function updateClock() {
    var now = new Date();
    SB.$('.cozy__clock', box).textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
    SB.$('.cozy__date', box).textContent = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  /* ---------------- Открытие и закрытие ---------------- */
  var baseTitle = document.title;
  function open() {
    if (!box) build();
    lastFocus = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add('is-cozy');
    if (!scene) scene = SB.scene.mount(SB.$('.cozy__scene', box), { parallax: false, cup: true, density: 1.2 });
    updateClock();
    clockTimer = setInterval(updateClock, 10000);
    draw();
    SB.$('[data-cozy-toggle]', box).focus();
    SB.emit('cozy', { open: true });
  }
  function close() {
    if (!box || box.hidden) return;
    box.hidden = true;
    document.documentElement.classList.remove('is-cozy');
    clearInterval(clockTimer);
    stopSound();
    SB.$$('[name="cozy-sound"]', box).forEach(function (i) { i.checked = i.value === 'none'; });
    document.title = baseTitle;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    SB.emit('cozy', { open: false });
  }
  SB.cozy = { open: open, close: close };

  function init() {
    baseTitle = document.title;
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cozy-open]');
      if (b) { e.preventDefault(); open(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
