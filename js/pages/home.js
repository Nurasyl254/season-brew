/* ==========================================================================
   Season Brew — главная страница
   Живое окно, строка «что сейчас за окном», кофе дня с обратным отсчётом,
   сезонная коллекция и чашка-витрина конструктора.
   ========================================================================== */
(function () {
  'use strict';
  var SB = window.SB;
  var $ = SB.$;

  /* ---------------- Живое окно ---------------- */
  var sceneEl = $('[data-scene]');
  if (sceneEl) SB.scene.mount(sceneEl, { parallaxArea: $('.hero') });
  var hint = $('[data-open-settings]');
  if (hint) hint.addEventListener('click', function (e) { e.stopPropagation(); SB.openSettings(); });

  /* ---------------- Что сейчас за окном ---------------- */
  function renderNow() {
    var el = $('[data-now]');
    if (!el) return;
    var st = SB.season.state();
    var text = 'За окном ' + st.seasonName.toLowerCase() + ', ' + st.timeName.toLowerCase() + '. ';
    if (st.holiday) text += 'В кофейне праздник: ' + st.holidayName + '.';
    else {
      var nh = SB.season.nextHoliday();
      text += 'Следующий праздник — ' + nh.name + ', ' + (nh.days === 0 ? 'сегодня' : 'через ' + nh.days + ' ' + SB.fmt.plural(nh.days, ['день', 'дня', 'дней'])) + '.';
    }
    el.innerHTML = SB.icon('clock') + '<span>' + SB.fmt.esc(text) + '</span>';
  }

  /* ---------------- Кофе дня ---------------- */
  var dailyDrink = null;
  function renderDaily() {
    var daily = SB.coffeeOfDay();
    dailyDrink = daily.drink;
    $('[data-daily-name]').textContent = '«' + daily.drink.name + '»';
    $('[data-daily-desc]').textContent = daily.drink.desc;
    $('[data-daily-old]').textContent = SB.fmt.price(daily.drink.price);
    $('[data-daily-price]').textContent = SB.fmt.price(daily.price);
    $('[data-daily-cup]').innerHTML = SB.cup.svg(daily.drink, { static: true, labels: false, label: 'Кофе дня: ' + daily.drink.name });
  }
  function tickCountdown() {
    var el = $('[data-daily-countdown]');
    if (!el) return;
    var now = new Date();
    var left = Math.max(0, Math.floor((SB.coffeeOfDay(now).until - now) / 1000));
    var h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s = left % 60;
    el.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    if (left === 0) renderDaily();
  }
  var addDaily = $('[data-daily-add]');
  if (addDaily) addDaily.addEventListener('click', function () { if (dailyDrink) SB.cart.add(dailyDrink, { from: addDaily }); });

  /* ---------------- Сезонная коллекция ---------------- */
  var grid = $('[data-collection]');
  function renderCollection() {
    var st = SB.season.state();
    var S = SB.season.SEASONS[st.season];
    var list = SB.data.drinks.filter(function (d) { return d.season === st.season; });
    $('[data-collection-title]').textContent = S.adj + ' коллекция';
    $('[data-collection-lead]').textContent = 'Четыре напитка, которые варим только ' + S.loc + '. Наведите на чашку, чтобы заглянуть внутрь.';
    grid.innerHTML = list.map(function (d, i) { return SB.drinkCard(d, { pour: true, delay: i * 160 }); }).join('');
    SB.cup.pourOnScroll(grid);
  }
  if (grid) SB.bindDrinkCards(grid);

  /* ---------------- Чашка-витрина конструктора ---------------- */
  var combos = [
    { name: 'Латте с карамелью', vessel: 'mug', temp: 'hot', layers: [['espresso', 22], ['caramel', 6], ['milk', 50], ['foam', 22]], top: ['rosetta'], mug: 'custom' },
    { name: 'Айс-латте с мятой', vessel: 'glass', temp: 'cold', layers: [['mint', 8], ['milk-oat', 56], ['espresso', 30]], top: ['ice'] },
    { name: 'Раф на кокосовом', vessel: 'mug', temp: 'hot', layers: [['espresso', 20], ['milk-coconut', 56], ['cream', 24]], top: ['cream', 'shavings'], mug: 'custom' },
    { name: 'Крепкий американо', vessel: 'mug', temp: 'hot', layers: [['espresso', 40], ['water-hot', 50], ['crema', 10]], top: [], mug: 'custom' },
    { name: 'Мокко с маршмеллоу', vessel: 'mug', temp: 'warm', layers: [['chocolate', 18], ['espresso', 24], ['milk-soy', 36], ['foam', 22]], top: ['marshmallow'], mug: 'custom' }
  ];
  var craftBox = $('[data-craft-cup]');
  var craftCup, craftIndex = 0;
  if (craftBox) {
    var holder = document.createElement('div');
    holder.style.display = 'contents';
    craftBox.insertBefore(holder, craftBox.firstChild);
    craftCup = SB.cup.live(holder, combos[0]);
    setInterval(function () {
      if (document.hidden || SB.reducedMotion()) return;
      var r = craftBox.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      craftIndex = (craftIndex + 1) % combos.length;
      craftCup.update(combos[craftIndex]);
      $('[data-craft-note]').textContent = combos[craftIndex].name;
    }, 2800);
  }

  /* ---------------- Мини-штампы ---------------- */
  var mini = $('[data-mini-stamps]');
  if (mini && SB.passport) {
    mini.innerHTML = ['first', 'owl', 'alchemist'].map(function (id) {
      return '<div class="stamp__seal">' + SB.passport.stampSvg(id) + '</div>';
    }).join('');
  }

  /* ---------------- Запуск ---------------- */
  renderNow();
  renderDaily();
  tickCountdown();
  if (grid) renderCollection();
  setInterval(tickCountdown, 1000);
  setInterval(renderNow, 60000);

  SB.on('change', function (d) {
    renderNow();
    renderDaily();
    if (!d.prev || d.prev.season !== d.state.season) renderCollection();
  });
})();
