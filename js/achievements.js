/* ==========================================================================
   Season Brew — кофейный паспорт и достижения
   Штампы за маленькие открытия: ночной визит, секретное меню, свой рецепт…
   Прогресс хранится в localStorage этого браузера.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});

  var LIST = [
    { id: 'first', title: 'Первое знакомство', desc: 'Оформить первый заказ', icon: 'cup' },
    { id: 'alchemist', title: 'Алхимик', desc: 'Сохранить свой рецепт в конструкторе', icon: 'flask' },
    { id: 'mad', title: 'Безумный бариста', desc: 'Добавить в напиток все добавки сразу', icon: 'sparkle' },
    { id: 'owl', title: 'Полуночник', desc: 'Заглянуть в кофейню с 22:00 до 5:00', icon: 'moon' },
    { id: 'lark', title: 'Ранняя пташка', desc: 'Заглянуть рано утром, с 5:00 до 8:00', icon: 'sunrise' },
    { id: 'seasons', title: 'Времена года', desc: 'Заказать напитки всех четырёх сезонов', icon: 'leaf' },
    { id: 'sommelier', title: 'Кофейный сомелье', desc: 'Попробовать 10 разных напитков', icon: 'bean' },
    { id: 'yeti', title: 'Снежный человек', desc: 'Попробовать всё зимнее меню', icon: 'snowflake' },
    { id: 'minimalist', title: 'Минималист', desc: 'Заказать обычный эспрессо', icon: 'minus' },
    { id: 'indecisive', title: 'Неопределившийся', desc: 'Изменить состав напитка 20 раз', icon: 'reset' },
    { id: 'trust', title: 'Доверие бариста', desc: 'Заказать случайный напиток', icon: 'shuffle' },
    { id: 'regular', title: 'Постоянный посетитель', desc: 'Заходить 7 дней подряд', icon: 'calendar' },
    { id: 'nostalgia', title: 'Ностальгия', desc: 'Заглянуть в меню прошлого сезона', icon: 'clock' },
    { id: 'weatherman', title: 'Синоптик', desc: 'Сменить погоду в кофейне 5 раз за визит', icon: 'sun' },
    { id: 'cozy', title: 'Уютный вечер', desc: 'Включить уютный режим', icon: 'armchair' },
    { id: 'focus', title: 'В потоке', desc: 'Довести до конца сессию таймера', icon: 'timer' },
    { id: 'archaeologist', title: 'Археолог', desc: 'Найти секретное меню', icon: 'key', hidden: true },
    { id: 'traitor', title: 'Чайный предатель', desc: 'Заказать чай в кофейне', icon: 'tea', hidden: true },
    { id: 'catlover', title: 'Кошатник', desc: 'Найти кота, который живёт в кофейне', icon: 'cat', hidden: true },
    { id: 'collector', title: 'Коллекционер', desc: 'Собрать все остальные штампы', icon: 'star' }
  ];
  var INKS = ['#2c5c9e', '#a3242c', '#2e7d4f', '#6b3fa0', '#a54914', '#11706f'];

  function earned() { return SB.store.get('stamps', {}); }
  function stats() { return SB.store.get('stats', { drinks: [], seasons: [], beans: 0 }); }
  function saveStats(s) { SB.store.set('stats', s); }
  function byId(id) { for (var i = 0; i < LIST.length; i++) if (LIST[i].id === id) return LIST[i]; return null; }

  function seeded(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }

  /* ---------------- Штамп в SVG ---------------- */
  function stampSvg(a, idx, locked) {
    var ink = INKS[idx % INKS.length];
    var pid = 'arc-' + a.id;
    if (locked) {
      return '<svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="48" fill="none" stroke="var(--line)" stroke-width="2.5" stroke-dasharray="6 6"/>' +
        '<text x="55" y="66" text-anchor="middle" font-size="30" font-weight="800" fill="var(--text-soft)" style="font-family:Geologica,Arial,sans-serif">?</text></svg>';
    }
    return '<svg viewBox="0 0 110 110" aria-hidden="true"><g filter="url(#sb-ink)" style="color:' + ink + '">' +
      '<defs><path id="' + pid + '" d="M55 55 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0"/></defs>' +
      '<circle cx="55" cy="55" r="49" fill="none" stroke="currentColor" stroke-width="3.5"/>' +
      '<circle cx="55" cy="55" r="43" fill="none" stroke="currentColor" stroke-width="1.4"/>' +
      '<circle cx="55" cy="55" r="27" fill="currentColor" fill-opacity=".1" stroke="currentColor" stroke-width="1.4"/>' +
      '<text font-size="9.5" font-weight="700" fill="currentColor" letter-spacing=".6" style="font-family:Geologica,Arial,sans-serif"><textPath href="#' + pid + '" startOffset="50%" text-anchor="middle">' + SB.fmt.esc(a.title) + ' · Season Brew ·</textPath></text>' +
      '<svg x="39" y="39" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><use href="#i-' + a.icon + '"></use></svg>' +
      '</g></svg>';
  }

  function ensureInkFilter() {
    if (document.getElementById('sb-ink-defs')) return;
    var d = document.createElement('div');
    d.id = 'sb-ink-defs';
    d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="sb-ink" x="-10%" y="-10%" width="120%" height="120%">' +
      '<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/>' +
      '<feComponentTransfer in="n" result="mask"><feFuncA type="discrete" tableValues="0 1 1 1 1 1 1 0.6"/></feComponentTransfer>' +
      '<feComposite in="d" in2="mask" operator="in"/></filter></svg>';
    document.body.appendChild(d);
  }

  /* ---------------- Получение штампа ---------------- */
  function achieve(id) {
    var a = byId(id);
    if (!a) return;
    var e = earned();
    if (e[id]) return;
    e[id] = Date.now();
    SB.store.set('stamps', e);
    updateBadge(true);
    SB.toast({
      iconHtml: SB.icon(a.icon),
      title: 'Новый штамп: ' + a.title,
      text: a.desc,
      timeout: 5200,
      action: { label: 'Паспорт', onClick: open }
    });
    SB.emit('achieve', { id: id });
    /* Коллекционер — когда собраны все остальные */
    var all = LIST.every(function (x) { return x.id === 'collector' || e[x.id]; });
    if (all) setTimeout(function () { achieve('collector'); }, 1200);
  }

  function updateBadge(bump) {
    var n = Object.keys(earned()).length;
    SB.$$('[data-passport-count]').forEach(function (b) {
      b.textContent = n > 0 ? String(n) : '';
      b.setAttribute('data-zero', n > 0 ? 'false' : 'true');
      if (bump) { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
    });
    SB.$$('[data-passport-button]').forEach(function (b) {
      b.setAttribute('aria-label', 'Кофейный паспорт: ' + n + ' из ' + LIST.length + ' штампов');
    });
  }

  /* ---------------- Окно паспорта ---------------- */
  var dlg;
  function build() {
    ensureInkFilter();
    dlg = document.createElement('dialog');
    dlg.className = 'dialog dialog--wide';
    dlg.setAttribute('aria-labelledby', 'passport-title');
    dlg.innerHTML = '<div class="dialog__head"><div><h2 class="dialog__title" id="passport-title">Кофейный паспорт</h2>' +
      '<p class="muted small">Штампы за маленькие открытия. Некоторые спрятаны — их условия видны только после получения.</p></div>' +
      '<button type="button" class="close-btn" data-close aria-label="Закрыть паспорт">' + SB.icon('close') + '</button></div>' +
      '<div class="dialog__body"><div class="passport"></div></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  }

  function render() {
    var e = earned();
    var seen = SB.store.get('stampsSeen', {});
    var n = Object.keys(e).length;
    var s = stats();
    var html = '<div class="passport__meta"><div class="passport__progress"><strong>' + n + ' из ' + LIST.length + '</strong> ' +
      SB.fmt.plural(n, ['штамп', 'штампа', 'штампов']) + ' собрано' +
      '<div class="passport__bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + LIST.length + '" aria-valuenow="' + n + '"><span style="width:' + (n / LIST.length * 100).toFixed(1) + '%"></span></div></div>' +
      '<div class="passport__beans">' + SB.icon('bean') + ' ' + (s.beans || 0) + ' ' + SB.fmt.plural(s.beans || 0, ['кофейное зерно', 'кофейных зерна', 'кофейных зёрен']) + '</div></div>';
    html += '<ul class="stamps">';
    LIST.forEach(function (a, i) {
      var got = !!e[a.id];
      var isNew = got && !seen[a.id];
      var rot = (seeded(a.id) % 24) - 12;
      html += '<li class="stamp ' + (got ? 'is-earned' : 'is-locked') + (isNew ? ' is-new' : '') + '" style="--rot:' + rot + 'deg">' +
        '<div class="stamp__seal">' + stampSvg(a, i, !got) + '</div>' +
        '<p class="stamp__name">' + (got || !a.hidden ? SB.fmt.esc(a.title) : 'Секретный штамп') + '</p>' +
        '<p class="stamp__desc">' + (got || !a.hidden ? SB.fmt.esc(a.desc) : 'Условие откроется, когда найдёте') + '</p></li>';
    });
    html += '</ul>';
    dlg.querySelector('.passport').innerHTML = html;
    var stagger = 0;
    SB.$$('.stamp.is-new .stamp__seal', dlg).forEach(function (el) { el.style.animationDelay = (stagger++ * 160 + 200) + 'ms'; });
    SB.store.set('stampsSeen', e);
  }

  function open() {
    if (!dlg) build();
    render();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }

  /* ---------------- Учёт визитов ---------------- */
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function trackVisit() {
    var first = false;
    try { first = !sessionStorage.getItem('sb:visit'); sessionStorage.setItem('sb:visit', '1'); } catch (err) { first = true; }
    if (first) SB.store.set('visits', SB.store.get('visits', 0) + 1);

    var now = new Date();
    var days = SB.store.get('days', []);
    var today = dayKey(now);
    if (days.indexOf(today) === -1) { days.push(today); days = days.slice(-30); SB.store.set('days', days); }
    var streak = 0;
    for (var i = 0; i < 30; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      if (days.indexOf(dayKey(d)) !== -1) streak++; else break;
    }
    var h = now.getHours();
    setTimeout(function () {
      if (h >= 22 || h < 5) achieve('owl');
      if (h >= 5 && h < 8) achieve('lark');
      if (streak >= 7) achieve('regular');
    }, 3500);
  }

  /* ---------------- Подписки на события сайта ---------------- */
  function init() {
    updateBadge(false);
    SB.$$('[data-passport-button], [data-passport-open]').forEach(function (b) { b.addEventListener('click', open); });
    trackVisit();

    SB.on('order', function (d) {
      var s = stats();
      s.drinks = s.drinks || []; s.seasons = s.seasons || [];
      (d.items || []).forEach(function (it) {
        if (s.drinks.indexOf(it.id) === -1) s.drinks.push(it.id);
        var drink = SB.data.byId(it.id);
        var season = drink ? drink.season : it.season;
        if (['winter', 'spring', 'summer', 'autumn'].indexOf(season) !== -1 && s.seasons.indexOf(season) === -1) s.seasons.push(season);
        if (it.id === 'c1') achieve('minimalist');
        if (it.id === 'x5') achieve('traitor');
        if (it.random) achieve('trust');
      });
      s.beans = (s.beans || 0) + Math.floor((d.total || 0) / 100);
      saveStats(s);
      achieve('first');
      if (s.seasons.length >= 4) achieve('seasons');
      if (s.drinks.length >= 10) achieve('sommelier');
      if (['w1', 'w2', 'w3', 'w4'].every(function (id) { return s.drinks.indexOf(id) !== -1; })) achieve('yeti');
    });
    SB.on('secret-open', function () { achieve('archaeologist'); });
    SB.on('recipe-save', function () { achieve('alchemist'); });
    SB.on('constructor-change', function (d) {
      if (d.count >= 20) achieve('indecisive');
      if (d.allToppings) achieve('mad');
    });
    SB.on('season-switch', function (d) { if (d.count >= 5) achieve('weatherman'); });
    SB.on('archive-open', function () { achieve('nostalgia'); });
    SB.on('cat', function () { achieve('catlover'); });
    SB.on('cozy', function (d) { if (d.open) achieve('cozy'); });
    SB.on('focus-done', function () { achieve('focus'); });
  }

  SB.passport = {
    open: open, achieve: achieve, list: LIST, earned: earned,
    stampSvg: function (id, locked) {
      ensureInkFilter();
      var i = 0;
      for (; i < LIST.length; i++) if (LIST[i].id === id) break;
      return stampSvg(LIST[i] || LIST[0], i, !!locked);
    }
  };
  SB.achieve = achieve;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
