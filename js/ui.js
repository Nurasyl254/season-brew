/* ==========================================================================
   Season Brew — общий интерфейс
   Шапка и бургер-меню, панель «Погода в кофейне», анимация логотипа,
   уведомления, появление при прокрутке, частицы на странице, форматирование.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  SB.$ = $; SB.$$ = $$;

  /* ---------------- События сайта ---------------- */
  SB.emit = function (name, detail) { document.dispatchEvent(new CustomEvent('sb:' + name, { detail: detail })); };
  SB.on = function (name, fn) { document.addEventListener('sb:' + name, function (e) { fn(e.detail || {}); }); };

  /* ---------------- Форматирование ---------------- */
  SB.fmt = {
    price: function (n) { return Math.round(n).toLocaleString('ru-RU') + ' ₸'; },
    plural: function (n, forms) {
      var a = Math.abs(n) % 100, b = a % 10;
      if (a > 10 && a < 20) return forms[2];
      if (b > 1 && b < 5) return forms[1];
      if (b === 1) return forms[0];
      return forms[2];
    },
    date: function (d) { return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }); },
    time: function (d) { return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); },
    esc: function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };

  /* Маска телефона: +7 (700) 123-45-67 */
  SB.maskPhone = function (input) {
    input.addEventListener('input', function () {
      var digits = input.value.replace(/\D/g, '');
      if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
      if (digits && digits.charAt(0) !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);
      var d = digits.slice(1);
      var out = '+7';
      if (d.length) out += ' (' + d.slice(0, 3);
      if (d.length >= 3) out += ')';
      if (d.length > 3) out += ' ' + d.slice(3, 6);
      if (d.length > 6) out += '-' + d.slice(6, 8);
      if (d.length > 8) out += '-' + d.slice(8, 10);
      input.value = digits ? out : '';
    });
  };

  SB.reducedMotion = function () {
    var st = SB.season.state();
    return !!(st && st.reducedMotion);
  };

  /* ---------------- Уведомления ---------------- */
  var toastBox;
  SB.toast = function (o) {
    if (!toastBox) {
      toastBox = document.createElement('div');
      toastBox.className = 'toasts';
      toastBox.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastBox);
    }
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<div class="toast__icon">' + (o.iconHtml || SB.icon(o.icon || 'cup')) + '</div>' +
      '<div><p class="toast__title">' + SB.fmt.esc(o.title || '') + '</p>' +
      (o.text ? '<p class="toast__text">' + SB.fmt.esc(o.text) + '</p>' : '') + '</div>';
    if (o.action) {
      var b = document.createElement('button');
      b.className = 'btn btn--small btn--ghost toast__action';
      b.type = 'button';
      b.textContent = o.action.label;
      b.addEventListener('click', function () { o.action.onClick(); close(); });
      t.appendChild(b);
    }
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.removeChild(toastBox.firstChild);
    var timer = setTimeout(close, o.timeout || 4200);
    function close() {
      clearTimeout(timer);
      t.classList.add('is-leaving');
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
    }
    return close;
  };

  /* ---------------- Логотип: слово сезона ---------------- */
  function charSpans(word, animateIn) {
    return word.split('').map(function (ch, i) {
      return '<span class="season-word__char' + (animateIn ? ' is-in' : '') + '"' +
        (animateIn ? ' style="animation-delay:' + (i * 45) + 'ms"' : '') + '>' + SB.fmt.esc(ch) + '</span>';
    }).join('');
  }

  function setSeasonWord(holder, word, animate) {
    var sr = $('.sr-only', holder);
    var box = $('.season-word', holder);
    if (!box) {
      holder.innerHTML = '<span class="sr-only"></span><span class="season-word" aria-hidden="true"></span>';
      sr = $('.sr-only', holder); box = $('.season-word', holder);
    }
    if (holder.getAttribute('data-word') === word) return;
    holder.setAttribute('data-word', word);
    sr.textContent = word;
    var old = $$('.season-word__char', box);
    /* для импорта в Figma слово — обычный текст, без отдельных букв */
    if (SB.capture) { box.textContent = word; return; }
    if (!animate || !old.length || SB.reducedMotion()) { box.innerHTML = charSpans(word, false); return; }
    old.forEach(function (c, i) { c.style.animationDelay = (i * 25) + 'ms'; c.classList.add('is-out'); });
    setTimeout(function () { box.innerHTML = charSpans(word, true); }, 360 + old.length * 25);
  }

  function updateWords(animate) {
    var st = SB.season.state();
    $$('[data-season-word]').forEach(function (el) { setSeasonWord(el, st.word, animate); });
    /* длинные слова (Christmas, Halloween) делаем мельче, чтобы заголовок не наезжал на окно */
    var scale = Math.min(1, 6.4 / st.word.length).toFixed(3);
    $$('.hero__title').forEach(function (t) { t.style.setProperty('--word-scale', scale); });
  }

  /* ---------------- Кнопка сезона в шапке ---------------- */
  function seasonIcon(st) {
    if (st.holiday) return { newyear: 'gift', valentine: 'heart', nauryz: 'sun', birthday: 'gift', halloween: 'moon' }[st.holiday] || 'star';
    return SB.season.SEASONS[st.season].icon;
  }

  function updateSeasonButton() {
    var st = SB.season.state();
    $$('[data-season-button]').forEach(function (btn) {
      btn.querySelector('.icon use').setAttribute('href', '#i-' + seasonIcon(st));
      var label = btn.querySelector('.tool-btn__label');
      var text = (st.holiday ? st.holidayName : st.seasonName) + ', ' + st.timeName.toLowerCase();
      if (label) label.textContent = text;
      btn.setAttribute('aria-label', 'Погода в кофейне: ' + text + '. Изменить');
    });
  }

  /* ---------------- Панель «Погода в кофейне» ---------------- */
  var panel, panelBtn;
  var switchCount = 0;

  function chip(name, value, label, icon) {
    return '<label class="chip"><input type="radio" name="' + name + '" value="' + value + '"><span>' +
      (icon ? SB.icon(icon) : '') + label + '</span></label>';
  }

  function buildPanel() {
    var S = SB.season.SEASONS, H = SB.season.HOLIDAYS, T = SB.season.TIMES;
    var html = '<h2 class="settings__title" id="settings-title">Погода в кофейне</h2>' +
      '<p class="settings__hint">Обычно сезон, праздник и время суток берутся из календаря и часов вашего устройства. Здесь их можно поменять вручную.</p>' +
      '<fieldset class="settings__group"><legend>Сезон</legend><div class="settings__row">' +
      chip('sb-season', 'auto', 'По календарю') +
      SB.season.SEASON_ORDER.map(function (id) { return chip('sb-season', id, S[id].name, S[id].icon); }).join('') +
      '</div></fieldset>' +
      '<fieldset class="settings__group"><legend>Праздник</legend><div class="settings__row">' +
      chip('sb-holiday', 'auto', 'По календарю') + chip('sb-holiday', 'none', 'Без праздника') +
      Object.keys(H).map(function (id) { return chip('sb-holiday', id, H[id].name); }).join('') +
      '</div></fieldset>' +
      '<fieldset class="settings__group"><legend>Время суток</legend><div class="settings__row">' +
      chip('sb-time', 'auto', 'По часам') +
      Object.keys(T).map(function (id) { return chip('sb-time', id, T[id].name, T[id].icon); }).join('') +
      '</div></fieldset>' +
      '<div class="settings__toggles">' +
      '<label class="switch"><span>Снег, лепестки и листья поверх страницы</span><input type="checkbox" name="sb-particles"><span class="switch__track"></span></label>' +
      '<label class="switch"><span>Меньше анимации</span><input type="checkbox" name="sb-motion"><span class="switch__track"></span></label>' +
      '<label class="switch"><span>Бариста в углу экрана</span><input type="checkbox" name="sb-barista"><span class="switch__track"></span></label>' +
      '</div>' +
      '<div class="settings__footer"><button type="button" class="link-btn" data-settings-reset>Вернуть как в календаре</button>' +
      '<button type="button" class="btn btn--small" data-settings-close>Готово</button></div>';
    panel = document.createElement('div');
    panel.className = 'settings';
    panel.id = 'settings';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-labelledby', 'settings-title');
    panel.hidden = true;
    panel.innerHTML = html;
    $('.site-header').appendChild(panel);

    panel.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'sb-season') { SB.season.set({ season: t.value, holiday: 'auto' }); countSwitch(); }
      if (t.name === 'sb-holiday') { SB.season.set({ holiday: t.value }); countSwitch(); }
      if (t.name === 'sb-time') { SB.season.set({ time: t.value }); countSwitch(); }
      if (t.name === 'sb-particles') SB.season.set({ particles: t.checked });
      if (t.name === 'sb-motion') SB.season.set({ motion: t.checked ? 'reduced' : 'auto' });
      if (t.name === 'sb-barista') SB.season.set({ barista: t.checked });
      syncPanel();
    });
    $('[data-settings-reset]', panel).addEventListener('click', function () { SB.season.reset(); syncPanel(); });
    $('[data-settings-close]', panel).addEventListener('click', closePanel);
  }

  function countSwitch() {
    switchCount++;
    SB.emit('season-switch', { count: switchCount });
  }

  function syncPanel() {
    if (!panel) return;
    var s = SB.season.settings();
    var st = SB.season.state();
    var set = function (name, value) {
      $$('input[name="' + name + '"]', panel).forEach(function (i) { i.checked = i.value === value; });
    };
    set('sb-season', s.season);
    set('sb-holiday', s.holiday);
    set('sb-time', s.time);
    $('input[name="sb-particles"]', panel).checked = !!s.particles;
    $('input[name="sb-motion"]', panel).checked = s.motion === 'reduced';
    $('input[name="sb-barista"]', panel).checked = s.barista !== false;
    var hint = $('.settings__hint', panel);
    hint.textContent = 'Сейчас: ' + (st.holiday ? st.holidayName + ', ' : '') + st.seasonName.toLowerCase() + ', ' + st.timeName.toLowerCase() +
      '. Обычно всё это берётся из календаря и часов вашего устройства.';
  }

  function openPanel() {
    if (!panel) buildPanel();
    syncPanel();
    panel.hidden = false;
    panelBtn.setAttribute('aria-expanded', 'true');
    var first = $('input:checked', panel) || $('input', panel);
    if (first) first.focus();
    setTimeout(function () { document.addEventListener('click', outside); }, 0);
  }
  function closePanel(returnFocus) {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    panelBtn.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', outside);
    if (returnFocus !== false) panelBtn.focus();
  }
  function outside(e) {
    if (panel && !panel.contains(e.target) && !panelBtn.contains(e.target)) closePanel(false);
  }
  SB.openSettings = openPanel;

  /* ---------------- Бургер-меню ---------------- */
  function initBurger() {
    var burger = $('.burger');
    var nav = $('#site-nav');
    if (!burger || !nav) return;
    function set(open) {
      nav.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    }
    burger.addEventListener('click', function () { set(!nav.classList.contains('is-open')); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { set(false); burger.focus(); } });
    document.addEventListener('click', function (e) { if (nav.classList.contains('is-open') && !nav.contains(e.target) && !burger.contains(e.target)) set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) set(false); });
  }

  /* ---------------- Появление при прокрутке ---------------- */
  SB.reveal = function (scope) {
    var els = $$('.reveal:not(.is-visible)', scope);
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-visible'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (e) { io.observe(e); });
  };

  /* ---------------- Частицы поверх страницы ---------------- */
  var pageParticles = null;
  function updatePageParticles() {
    var st = SB.season.state();
    var want = st.particles && !st.reducedMotion;
    if (!want) { if (pageParticles) pageParticles.setDisabled(true); return; }
    if (!pageParticles) {
      var c = document.createElement('canvas');
      c.className = 'page-particles';
      c.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(c, document.body.firstChild);
      pageParticles = new SB.Particles(c, { density: 0.3 });
    }
    pageParticles.setDisabled(false);
    pageParticles.setKinds(SB.particleKinds(st));
  }

  /* ---------------- Запуск ---------------- */
  function init() {
    panelBtn = $('[data-season-button]');
    if (panelBtn) {
      panelBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (panel && !panel.hidden) closePanel(); else openPanel();
      });
    }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePanel(); });

    initBurger();
    updateWords(false);
    updateSeasonButton();
    updatePageParticles();
    SB.reveal();

    var year = $('[data-year]');
    if (year) year.textContent = new Date().getFullYear();

    SB.on('change', function (d) {
      updateWords(true);
      updateSeasonButton();
      updatePageParticles();
      syncPanel();
      if (d.reason === 'clock' && d.prev && d.prev.time !== d.state.time) {
        SB.toast({ icon: SB.season.TIMES[d.state.time].icon, title: 'За окном ' + d.state.timeName.toLowerCase(), text: 'Кофейня переключила освещение.' });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
