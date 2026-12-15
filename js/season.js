/* ==========================================================================
   Season Brew — хранилище и «движок» сезонов
   Определяет сезон, праздник и время суток по календарю и часам
   (или по ручному выбору посетителя) и выставляет атрибуты на <html>.
   Подключается в <head> без defer: тема применяется до отрисовки страницы.
   ========================================================================== */
(function () {
  'use strict';

  var SB = (window.SB = window.SB || {});
  var root = document.documentElement;

  root.classList.remove('no-js');
  root.classList.add('js');

  /* ---------------- Безопасная работа с localStorage ---------------- */
  var memory = {};
  SB.store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem('sb:' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) {
        return key in memory ? memory[key] : fallback;
      }
    },
    set: function (key, value) {
      memory[key] = value;
      try { window.localStorage.setItem('sb:' + key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
    },
    remove: function (key) {
      delete memory[key];
      try { window.localStorage.removeItem('sb:' + key); } catch (e) { /* ignore */ }
    }
  };

  /* Режим для импорта в Figma и скриншотов отчёта: адрес страницы + ?figma
     (без экрана загрузки, анимаций, частиц и бариста; всё сразу видно) */
  var capture = /[?&](figma|static)(=|&|$)/.test(window.location.search);
  SB.capture = capture;
  if (capture) root.classList.add('is-capture', 'is-returning');

  /* Экран загрузки показываем один раз за сессию */
  try {
    if (window.sessionStorage.getItem('sb:intro')) root.classList.add('is-returning');
  } catch (e) { /* ignore */ }

  /* ---------------- Справочники ---------------- */
  var SEASONS = {
    winter: { id: 'winter', name: 'Зима', word: 'Winter', icon: 'snowflake', adj: 'Зимняя', loc: 'зимой', gen: 'зимы' },
    spring: { id: 'spring', name: 'Весна', word: 'Spring', icon: 'flower', adj: 'Весенняя', loc: 'весной', gen: 'весны' },
    summer: { id: 'summer', name: 'Лето', word: 'Summer', icon: 'sun', adj: 'Летняя', loc: 'летом', gen: 'лета' },
    autumn: { id: 'autumn', name: 'Осень', word: 'Autumn', icon: 'leaf', adj: 'Осенняя', loc: 'осенью', gen: 'осени' }
  };
  var SEASON_ORDER = ['winter', 'spring', 'summer', 'autumn'];
  var SEASON_STARTS = { spring: [3, 1], summer: [6, 1], autumn: [9, 1], winter: [12, 1] };

  /* Праздники: месяц и день (1-based) начала и конца оформления, главный день */
  var HOLIDAYS = {
    newyear:   { id: 'newyear', name: 'Новый год', word: 'Christmas', season: 'winter', start: [12, 20], end: [1, 7], day: [12, 31] },
    valentine: { id: 'valentine', name: 'День влюблённых', word: 'Valentine', season: 'winter', start: [2, 10], end: [2, 14], day: [2, 14] },
    nauryz:    { id: 'nauryz', name: 'Наурыз', word: 'Nauryz', season: 'spring', start: [3, 20], end: [3, 23], day: [3, 22] },
    birthday:  { id: 'birthday', name: 'День рождения кофейни', word: 'Birthday', season: 'autumn', start: [10, 1], end: [10, 1], day: [10, 1] },
    halloween: { id: 'halloween', name: 'Хэллоуин', word: 'Halloween', season: 'autumn', start: [10, 28], end: [10, 31], day: [10, 31] }
  };

  var TIMES = {
    morning: { id: 'morning', name: 'Утро', icon: 'sunrise', from: 5, to: 11 },
    day:     { id: 'day', name: 'День', icon: 'sun', from: 11, to: 17 },
    evening: { id: 'evening', name: 'Вечер', icon: 'sunset', from: 17, to: 22 },
    night:   { id: 'night', name: 'Ночь', icon: 'moon', from: 22, to: 5 }
  };

  var DEFAULTS = { season: 'auto', holiday: 'auto', time: 'auto', particles: true, motion: 'auto', barista: true };

  /* ---------------- Вычисления по дате ---------------- */
  function seasonByDate(d) {
    var m = d.getMonth(); // 0–11
    if (m === 11 || m <= 1) return 'winter';
    if (m <= 4) return 'spring';
    if (m <= 7) return 'summer';
    return 'autumn';
  }

  function timeByDate(d) {
    var h = d.getHours();
    if (h >= 5 && h < 11) return 'morning';
    if (h >= 11 && h < 17) return 'day';
    if (h >= 17 && h < 22) return 'evening';
    return 'night';
  }

  function md(d) { return (d.getMonth() + 1) * 100 + d.getDate(); }

  function holidayByDate(d) {
    var today = md(d);
    for (var id in HOLIDAYS) {
      var h = HOLIDAYS[id];
      var s = h.start[0] * 100 + h.start[1];
      var e = h.end[0] * 100 + h.end[1];
      var inside = s <= e ? (today >= s && today <= e) : (today >= s || today <= e);
      if (inside) return id;
    }
    return null;
  }

  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function daysBetween(a, b) { return Math.round((startOfDay(b) - startOfDay(a)) / 86400000); }

  /* Ближайшая дата (месяц, день) не раньше сегодняшнего дня */
  function nextOccurrence(month, day, from) {
    var y = from.getFullYear();
    var date = new Date(y, month - 1, day);
    if (startOfDay(date) < startOfDay(from)) date = new Date(y + 1, month - 1, day);
    return date;
  }

  function nextHoliday(from) {
    from = from || new Date();
    var best = null;
    for (var id in HOLIDAYS) {
      var h = HOLIDAYS[id];
      var date = nextOccurrence(h.day[0], h.day[1], from);
      var days = daysBetween(from, date);
      if (!best || days < best.days) best = { id: id, name: h.name, date: date, days: days };
    }
    return best;
  }

  function nextSeason(from) {
    from = from || new Date();
    var best = null;
    SEASON_ORDER.forEach(function (id) {
      var s = SEASON_STARTS[id];
      var date = nextOccurrence(s[0], s[1], new Date(from.getTime() + 86400000));
      var days = daysBetween(from, date);
      if (!best || days < best.days) best = { id: id, name: SEASONS[id].name, date: date, days: days };
    });
    return best;
  }

  /* ---------------- Настройки посетителя ---------------- */
  function readSettings() {
    /* в режиме ?figma вид не зависит от сохранённых настроек и часов устройства:
       по умолчанию вечер, а сезон, праздник и время можно задать в адресе,
       например ?figma&season=summer&time=day */
    var saved = capture ? {} : SB.store.get('settings', {});
    var s = {};
    for (var k in DEFAULTS) s[k] = saved && k in saved ? saved[k] : DEFAULTS[k];
    if (capture) {
      s.time = 'evening';
      ['season', 'holiday', 'time'].forEach(function (key) {
        var m = new RegExp('[?&]' + key + '=([a-z]+)').exec(window.location.search);
        if (m) s[key] = m[1];
      });
    }
    return s;
  }

  var settings = readSettings();
  var current = null;

  function resolve(now) {
    now = now || new Date();
    var holiday = null;
    if (settings.holiday === 'auto') holiday = settings.season === 'auto' ? holidayByDate(now) : null;
    else if (settings.holiday !== 'none' && HOLIDAYS[settings.holiday]) holiday = settings.holiday;

    var season = settings.season !== 'auto' && SEASONS[settings.season] ? settings.season : seasonByDate(now);
    if (holiday) season = HOLIDAYS[holiday].season;

    var time = settings.time !== 'auto' && TIMES[settings.time] ? settings.time : timeByDate(now);

    var reduceOS = false;
    try { reduceOS = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

    return {
      season: season,
      holiday: holiday,
      time: time,
      word: holiday ? HOLIDAYS[holiday].word : SEASONS[season].word,
      seasonName: SEASONS[season].name,
      holidayName: holiday ? HOLIDAYS[holiday].name : '',
      timeName: TIMES[time].name,
      isAutoSeason: settings.season === 'auto' && settings.holiday === 'auto',
      isAutoTime: settings.time === 'auto',
      reducedMotion: capture || settings.motion === 'reduced' || (settings.motion === 'auto' && reduceOS),
      particles: !!settings.particles && !capture,
      barista: settings.barista !== false && !capture
    };
  }

  function apply(state) {
    root.setAttribute('data-season', state.season);
    root.setAttribute('data-time', state.time);
    if (state.holiday) root.setAttribute('data-holiday', state.holiday);
    else root.removeAttribute('data-holiday');
    root.setAttribute('data-theme', state.time === 'night' ? 'dark' : 'light');
    root.classList.toggle('reduce-motion', settings.motion === 'reduced');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.time === 'night' ? '#0f2019' : '#eef1ea');
  }

  function same(a, b) {
    return a && b && a.season === b.season && a.holiday === b.holiday && a.time === b.time &&
      a.reducedMotion === b.reducedMotion && a.particles === b.particles && a.barista === b.barista;
  }

  function update(reason) {
    var prev = current;
    var next = resolve();
    if (same(prev, next)) return;
    current = next;
    apply(next);
    if (prev) {
      document.dispatchEvent(new CustomEvent('sb:change', { detail: { state: next, prev: prev, reason: reason || 'auto' } }));
    }
  }

  /* ---------------- Публичный интерфейс ---------------- */
  SB.season = {
    SEASONS: SEASONS,
    SEASON_ORDER: SEASON_ORDER,
    HOLIDAYS: HOLIDAYS,
    TIMES: TIMES,
    state: function () { return current; },
    settings: function () { var c = {}; for (var k in settings) c[k] = settings[k]; return c; },
    set: function (patch) {
      for (var k in patch) if (k in DEFAULTS) settings[k] = patch[k];
      if (!capture) SB.store.set('settings', settings);
      update('user');
    },
    reset: function () {
      settings = readSettings();
      for (var k in DEFAULTS) settings[k] = DEFAULTS[k];
      if (!capture) SB.store.set('settings', settings);
      update('user');
    },
    seasonByDate: seasonByDate,
    timeByDate: timeByDate,
    holidayByDate: holidayByDate,
    nextHoliday: nextHoliday,
    nextSeason: nextSeason,
    daysBetween: daysBetween
  };

  update('init');

  /* Каждую минуту проверяем, не наступил ли вечер или новый сезон */
  window.setInterval(function () { update('clock'); }, 60000);

  /* Синхронизация между вкладками */
  window.addEventListener('storage', function (e) {
    if (e.key === 'sb:settings') { settings = readSettings(); update('sync'); }
  });
})();
