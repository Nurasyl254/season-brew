/* ==========================================================================
   Season Brew — виртуальный бариста Бо
   Персонаж в углу экрана: здоровается, реагирует на действия посетителя
   и переодевается под сезон и праздник. Никакого ИИ — заготовленные реплики.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var L = function () { return SB.data.lines; };
  var root, bubble, textEl, hideTimer, idleTimer;
  var said = {};

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* ---------------- Наряды по сезонам ---------------- */
  function outfit(st) {
    var key = st.holiday || st.season;
    switch (key) {
      case 'winter':
        return '<path d="M33 58 C33 30 87 30 87 58 Z" fill="#4f86cf"/><rect x="31" y="52" width="58" height="10" rx="5" fill="#eaf2fb"/>' +
          '<path d="M40 44 l4 -8 M50 40 l2 -9 M62 39 l0 -9 M73 41 l-2 -9" stroke="#3d70b5" stroke-width="2.4" stroke-linecap="round"/><circle cx="60" cy="27" r="7" fill="#eaf2fb"/>' +
          '<path d="M41 94 Q60 104 79 94 L80 102 Q60 112 40 102 Z" fill="#c8323b"/><path d="M70 100 l6 26 l-9 1 l-3 -24 Z" fill="#c8323b"/>';
      case 'newyear':
        return '<path d="M32 56 C36 30 70 22 90 34 C98 40 98 48 92 52 C84 44 76 40 66 42 C78 46 86 52 88 58 Z" fill="#c8323b"/>' +
          '<rect x="30" y="52" width="60" height="11" rx="5.5" fill="#fff"/><circle cx="94" cy="54" r="6.5" fill="#fff"/>' +
          '<path d="M41 94 Q60 104 79 94 L80 102 Q60 112 40 102 Z" fill="#2f7d5b"/>';
      case 'spring':
        return '<g transform="translate(80 44)"><circle cy="-6" r="5" fill="#f5b3c8"/><circle cx="5.7" cy="-1.9" r="5" fill="#f5b3c8"/><circle cx="3.5" cy="4.9" r="5" fill="#f5b3c8"/><circle cx="-3.5" cy="4.9" r="5" fill="#f5b3c8"/><circle cx="-5.7" cy="-1.9" r="5" fill="#f5b3c8"/><circle r="3.4" fill="#f4c45a"/></g>' +
          '<path d="M86 52 q8 2 10 10 q-8 -1 -10 -10 Z" fill="#6cc996"/>';
      case 'summer':
        return '<g transform="translate(0 -2)"><rect x="40" y="38" width="17" height="11" rx="5" fill="#2b1b14"/><rect x="63" y="38" width="17" height="11" rx="5" fill="#2b1b14"/><path d="M57 42 h6" stroke="#2b1b14" stroke-width="2.4"/>' +
          '<path d="M43 41 l5 -1" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/></g>';
      case 'autumn':
        return '<path d="M30 46 C34 30 82 26 92 40 C94 46 86 48 60 46 C46 46 34 50 30 46 Z" fill="#7d2e46"/><circle cx="62" cy="31" r="3" fill="#7d2e46"/>' +
          '<path d="M41 94 Q60 104 79 94 L80 102 Q60 112 40 102 Z" fill="#e2742a"/><path d="M46 100 l-6 26 l9 1 l3 -24 Z" fill="#e2742a"/>' +
          '<path d="M43 108 h8 M42 114 h8 M41 120 h8" stroke="#b5521a" stroke-width="1.6"/>';
      case 'halloween':
        return '<path d="M22 54 Q60 44 98 54 Q60 62 22 54 Z" fill="#2a1838"/><path d="M40 52 L58 10 Q62 6 64 12 L80 52 Z" fill="#2a1838"/>' +
          '<path d="M44 46 Q60 40 76 46 L78 52 Q60 46 42 52 Z" fill="#ef7d1a"/>';
      case 'valentine':
        return '<path d="M34 48 C40 30 80 30 86 48" fill="none" stroke="#db4b77" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M60 36 c-6 -4 -10 -9 -7 -12 c2 -2 5 -1 7 2 c2 -3 5 -4 7 -2 c3 3 -1 8 -7 12 Z" fill="#db4b77"/>' +
          '<path d="M44 40 c-4 -3 -7 -6 -5 -8 c1.5 -1.5 3.5 -.7 5 1.4 c1.5 -2 3.5 -2.8 5 -1.4 c2 2 -1 5 -5 8 Z" fill="#f58fb0"/>';
      case 'nauryz':
        return '<path d="M34 50 C36 32 84 32 86 50 Z" fill="#1f9a9a"/><path d="M38 46 l4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4 4 -4 4 4" fill="none" stroke="#f0d27a" stroke-width="2"/>' +
          '<path d="M41 94 Q60 104 79 94 L80 102 Q60 112 40 102 Z" fill="#1f9a9a"/><path d="M48 99 h24" stroke="#f0d27a" stroke-width="2" stroke-dasharray="3 3"/>';
      case 'birthday':
        return '<path d="M46 40 L60 6 L74 40 Z" fill="#7a5ae0"/><path d="M50 30 L70 30 M53 22 L67 22 M56 14 L64 14" stroke="#ffd25e" stroke-width="3"/><circle cx="60" cy="6" r="5" fill="#ffd25e"/>';
    }
    return '';
  }

  function figure(st) {
    return '<svg viewBox="0 0 120 140" aria-hidden="true"><g class="barista__body">' +
      /* плечи и рубашка */
      '<path d="M10 140 C12 112 30 100 60 100 C90 100 108 112 110 140 Z" fill="#f4efe6" stroke="#2b1b14" stroke-width="2"/>' +
      /* фартук */
      '<path d="M36 106 L84 106 L92 140 L28 140 Z" fill="#22463a" stroke="#2b1b14" stroke-width="2"/>' +
      '<path d="M42 106 L48 96 M78 106 L72 96" stroke="#22463a" stroke-width="4" stroke-linecap="round"/>' +
      '<g transform="translate(60 124)" fill="none" stroke="#f4efe6" stroke-width="2" stroke-linecap="round"><path d="M-7 -4 h12 v5 a5 5 0 0 1 -5 5 h-2 a5 5 0 0 1 -5 -5 Z"/><path d="M5 -2 h2 a2.5 2.5 0 0 1 0 5 h-2"/></g>' +
      /* шея и голова */
      '<rect x="52" y="82" width="16" height="20" rx="6" fill="#d99b74"/>' +
      '<circle cx="34" cy="64" r="6" fill="#e2a982" stroke="#2b1b14" stroke-width="1.6"/><circle cx="86" cy="64" r="6" fill="#e2a982" stroke="#2b1b14" stroke-width="1.6"/>' +
      '<circle cx="60" cy="62" r="27" fill="#e2a982" stroke="#2b1b14" stroke-width="2"/>' +
      /* волосы */
      '<path d="M33 60 C30 36 46 30 60 31 C76 30 92 38 87 60 C82 50 74 44 62 46 C54 47 46 44 40 40 C38 46 36 52 33 60 Z" fill="#3b2418"/>' +
      /* лицо */
      '<path d="M46 56 q5 -3 9 0 M65 56 q5 -3 9 0" stroke="#2b1b14" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<g class="barista__eyes"><ellipse cx="51" cy="64" rx="2.8" ry="3.6" fill="#2b1b14"/><ellipse cx="69" cy="64" rx="2.8" ry="3.6" fill="#2b1b14"/></g>' +
      '<circle cx="45" cy="73" r="4.5" fill="#f08a8a" opacity=".35"/><circle cx="75" cy="73" r="4.5" fill="#f08a8a" opacity=".35"/>' +
      '<g class="barista__mouth"><path d="M53 75 q7 7 14 0" stroke="#2b1b14" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>' +
      '<g class="barista__acc">' + outfit(st) + '</g>' +
      '</g></svg>';
  }

  /* ---------------- Реплики ---------------- */
  function say(text, opts) {
    if (!root || !text || root.hidden) return;
    opts = opts || {};
    textEl.textContent = text;
    bubble.hidden = false;
    bubble.style.animation = 'none'; void bubble.offsetWidth; bubble.style.animation = '';
    root.classList.add('is-talking');
    setTimeout(function () { root.classList.remove('is-talking'); }, 1400);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, opts.timeout || Math.max(4500, text.length * 85));
  }
  function hide() { if (bubble) bubble.hidden = true; }
  function once(key, text) { if (said[key]) return; said[key] = true; say(text); }

  function resetIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () { once('idle', pick(L().idle)); }, 45000);
  }

  /* ---------------- Сборка ---------------- */
  function build() {
    root = document.createElement('div');
    root.className = 'barista';
    root.innerHTML =
      '<div class="barista__bubble" role="status" hidden><span class="barista__text"></span>' +
      '<button type="button" class="barista__close" aria-label="Скрыть реплику">' + SB.icon('close') + '</button></div>' +
      '<button type="button" class="barista__figure" aria-label="Бариста Бо. Нажмите, чтобы поговорить"></button>';
    document.body.appendChild(root);
    bubble = root.querySelector('.barista__bubble');
    textEl = root.querySelector('.barista__text');
    var fig = root.querySelector('.barista__figure');
    fig.innerHTML = figure(SB.season.state());
    fig.addEventListener('click', function () {
      var pool = L().click.slice();
      var st = SB.season.state();
      if (st.time === 'night') pool.push('Ночью кофе вкуснее. Это научный факт. Почти.');
      say(pick(pool));
      SB.emit('barista-click');
    });
    root.querySelector('.barista__close').addEventListener('click', hide);
  }

  function greet() {
    var page = document.body.getAttribute('data-page');
    var visits = SB.store.get('visits', 0);
    var line;
    if (page && L().page[page]) line = L().page[page];
    else line = visits > 1 ? pick(L().back) : pick(L().hello);
    var st = SB.season.state();
    if (st.time === 'night' && !page) line = 'Не спится? Мне тоже. Чашечку чего-нибудь?';
    say(line);
  }

  function init() {
    build();
    var delay = document.documentElement.classList.contains('is-returning') ? 900 : 2900;
    setTimeout(greet, delay);
    ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { window.addEventListener(ev, resetIdle, { passive: true }); });
    resetIdle();

    var cozyOpen = false;
    function visibility() { root.hidden = cozyOpen || !SB.season.state().barista; }
    visibility();
    SB.on('change', function (d) {
      root.querySelector('.barista__acc').innerHTML = outfit(d.state);
      visibility();
    });
    SB.on('season-switch', function (d) { if (d.count >= 5) once('spam', pick(L().seasonSpam)); });
    SB.on('cart', function (d) {
      if (d.type === 'remove') say(pick(L().remove));
      if (d.type === 'add' && d.item) {
        if (d.item.id === 'x5') say(L().tea[0]);
        else if (d.item.id === 'x7') say('Пустая кружка. Смело. Минимализм уровня «бог».');
        else if (d.item.price >= 3000) say(pick(L().expensive));
        else if (Math.random() < 0.35) say(pick(L().added));
      }
    });
    SB.on('secret-open', function () { say(L().secret[0]); });
    SB.on('order', function () {
      var st = SB.season.state();
      if (st.time === 'night') say(pick(L().nightOrder));
      else say('Заказ принят. Уже бегу к кофемашине.');
    });
    SB.on('cozy', function (d) { cozyOpen = !!d.open; visibility(); if (!d.open && !root.hidden) say('С возвращением! Отдохнули?'); });
  }

  SB.barista = { say: say, hide: hide, once: once, figure: figure, outfit: outfit };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
