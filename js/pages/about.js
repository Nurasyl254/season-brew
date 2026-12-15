/* ==========================================================================
   Season Brew — страница «О кофейне»
   Карточки сезонов, календарь коллекций и праздников, «скоро в меню»,
   бариста Бо и спрятанный под столом кот.
   ========================================================================== */
(function () {
  'use strict';
  var SB = window.SB;
  var $ = SB.$;

  var TILES = {
    winter: { months: 'Декабрь — февраль', decor: 'Снег, иней на стекле, гирлянды по ночам', outfit: 'Вязаная шапка и красный шарф', holidays: 'Новый год, День влюблённых' },
    spring: { months: 'Март — май', decor: 'Лепестки и цветущие деревья', outfit: 'Цветок за ухом', holidays: 'Наурыз' },
    summer: { months: 'Июнь — август', decor: 'Солнце, лёд и светлячки по вечерам', outfit: 'Солнечные очки', holidays: 'Без праздников, зато длинные вечера' },
    autumn: { months: 'Сентябрь — ноябрь', decor: 'Листья и дождь по стеклу', outfit: 'Берет и оранжевый шарф', holidays: 'День рождения кофейни, Хэллоуин' }
  };
  var MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  var MONTH_SEASON = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
  var BAND = { winter: '#cfe3f7', spring: '#e3d8f6', summer: '#fbe3a6', autumn: '#f6cfb0' };

  /* ---------------- Сезоны ---------------- */
  function renderSeasons() {
    var st = SB.season.state();
    $('[data-seasons]').innerHTML = SB.season.SEASON_ORDER.map(function (id) {
      var S = SB.season.SEASONS[id], t = TILES[id];
      var drinks = SB.data.drinks.filter(function (d) { return d.season === id; }).map(function (d) { return d.name; }).join(', ');
      var now = st.season === id;
      return '<article class="season-tile' + (now ? ' is-now' : '') + '" data-tile="' + id + '">' +
        (now ? '<span class="season-tile__now">Сейчас</span>' : '') +
        '<p class="season-tile__logo" aria-label="' + S.word + ' Brew"><span class="w">' + S.word + '</span><span class="b">Brew</span></p>' +
        '<p class="season-tile__dates">' + t.months + '</p>' +
        '<dl><div><dt>Коллекция</dt><dd>' + drinks + '</dd></div>' +
        '<div><dt>За окном</dt><dd>' + t.decor + '</dd></div>' +
        '<div><dt>Бариста</dt><dd>' + t.outfit + '</dd></div>' +
        '<div><dt>Праздники</dt><dd>' + t.holidays + '</dd></div></dl></article>';
    }).join('');
  }

  /* ---------------- Календарь ---------------- */
  function yearPos(month, day, year) {
    var start = new Date(year, 0, 1);
    var d = new Date(year, month - 1, day);
    var total = (new Date(year + 1, 0, 1) - start) / 86400000;
    return ((d - start) / 86400000 + 0.5) / total * 100;
  }

  function renderTimeline() {
    var now = new Date();
    var y = now.getFullYear();
    var H = SB.season.HOLIDAYS;
    var html = '<div class="timeline__track">' + MONTH_SEASON.map(function (s) { return '<span style="background:' + BAND[s] + '"></span>'; }).join('');
    var pins = Object.keys(H).map(function (id) { return { id: id, name: H[id].name, pos: yearPos(H[id].day[0], H[id].day[1], y) }; })
      .sort(function (a, b) { return a.pos - b.pos; });
    pins.forEach(function (p, i) {
      var left = Math.min(99, Math.max(1, p.pos));
      var edge = left > 90 ? ' is-end' : left < 10 ? ' is-start' : '';
      var d = H[p.id].day;
      html += '<span class="timeline__pin' + (i % 2 ? ' is-high' : '') + edge + '" style="left:' + left.toFixed(2) + '%">' +
        '<span class="timeline__label">' + SB.fmt.esc(p.name) + '</span><span class="timeline__short" aria-hidden="true">' + d[1] + ' ' + MONTHS[d[0] - 1] + '</span></span>';
    });
    var nowPos = yearPos(now.getMonth() + 1, now.getDate(), y);
    var nowEdge = nowPos > 90 ? ' is-end' : nowPos < 10 ? ' is-start' : '';
    html += '<span class="timeline__pin timeline__pin--now' + nowEdge + '" style="left:' + nowPos.toFixed(2) + '%"><span>Сегодня</span></span>';
    html += '</div><div class="timeline__months" aria-hidden="true">' + MONTHS.map(function (m) { return '<span>' + m + '</span>'; }).join('') + '</div>';
    var el = $('[data-timeline]');
    el.innerHTML = html;
    var nh = SB.season.nextHoliday(now), ns = SB.season.nextSeason(now);
    el.setAttribute('aria-label', 'Календарь года: зима, весна, лето, осень и праздники. Сегодня ' + SB.fmt.date(now) +
      '. Ближайший праздник: ' + nh.name + ', ' + SB.fmt.date(nh.date) + '. Следующий сезон: ' + ns.name.toLowerCase() + ', с ' + SB.fmt.date(ns.date) + '.');
  }

  function renderSoon() {
    var now = new Date();
    var list = SB.data.upcoming.map(function (u) {
      var date = new Date(now.getFullYear(), u.month - 1, u.day);
      if (SB.season.daysBetween(now, date) < 0) date = new Date(now.getFullYear() + 1, u.month - 1, u.day);
      return { hint: u.hint, date: date, days: SB.season.daysBetween(now, date) };
    }).sort(function (a, b) { return a.days - b.days; }).slice(0, 4);
    $('[data-soon]').innerHTML = list.map(function (u) {
      return '<li class="soon__item"><svg class="soon__cup" viewBox="0 0 56 62" aria-hidden="true"><path d="M8 18 h34 v18 a14 14 0 0 1 -14 14 h-6 a14 14 0 0 1 -14 -14 Z" fill="currentColor" opacity=".18"/>' +
        '<path d="M42 23 h3 a6 6 0 0 1 0 12 h-3" fill="none" stroke="currentColor" stroke-width="3" opacity=".3"/><text x="25" y="40" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">?</text></svg>' +
        '<p class="soon__name"><span aria-hidden="true">????????</span><span class="sr-only">Секретный напиток</span></p>' +
        '<p class="soon__hint">' + SB.fmt.esc(u.hint) + '</p>' +
        '<p class="soon__date">' + SB.icon('lock') + SB.fmt.date(u.date) + (u.days === 0 ? ', сегодня' : ', через ' + u.days + ' ' + SB.fmt.plural(u.days, ['день', 'дня', 'дней'])) + '</p></li>';
    }).join('');
  }

  /* ---------------- Бариста ---------------- */
  function renderBarista() {
    var art = $('[data-barista-art]');
    if (art && SB.barista && SB.barista.figure) art.innerHTML = SB.barista.figure(SB.season.state());
    var L = SB.data.lines;
    var quotes = [L.hello[0], L.idle[0], L.remove[0], L.tea[0], L.seasonSpam[0], L.nightOrder[0]];
    $('[data-quotes]').innerHTML = quotes.map(function (q) { return '<li>«' + SB.fmt.esc(q) + '»</li>'; }).join('');
  }

  /* ---------------- Кот под столом ---------------- */
  var cat = $('[data-hidden-cat]');
  if (cat) {
    cat.addEventListener('click', function () {
      SB.emit('cat');
      if (SB.barista) SB.barista.say('Нашли Пирожка? Он всегда прячется под этим столом.');
    });
  }

  renderSeasons();
  renderTimeline();
  renderSoon();
  renderBarista();
  SB.on('change', function () { renderSeasons(); renderBarista(); });
})();
