/* ==========================================================================
   Season Brew — страница меню
   Поиск по названию и ингредиентам, фильтры (коллекция, температура,
   крепость, цена), сортировка, избранное и кнопка «Удиви меня».
   ========================================================================== */
(function () {
  'use strict';
  var SB = window.SB;
  var $ = SB.$, $$ = SB.$$;

  var grid = $('[data-grid]');
  var empty = $('[data-empty]');
  var countEl = $('[data-count]');
  var noteEl = $('[data-season-note]');
  var chipsBox = $('[data-collections]');
  var search = $('[data-search]');
  var temp = $('[data-temp]');
  var strength = $('[data-strength]');
  var price = $('[data-price]');
  var priceOut = $('[data-price-out]');
  var sort = $('[data-sort]');
  var PRICE_MAX = Number(price.max);

  var state = { collection: 'all', q: '', temp: 'all', strength: 'all', price: PRICE_MAX, sort: 'default' };

  /* Можно открыть меню с готовым фильтром: menu.html?c=classic или ?q=мята */
  try {
    var params = new URLSearchParams(window.location.search);
    if (params.get('c')) state.collection = params.get('c');
    if (params.get('q')) { state.q = params.get('q'); search.value = state.q; }
  } catch (e) { /* ignore */ }

  /* ---------------- Чипы коллекций ---------------- */
  function renderChips() {
    var st = SB.season.state();
    var S = SB.season.SEASONS;
    var items = [['all', 'Все напитки'], ['now', 'Сейчас: ' + S[st.season].name.toLowerCase()], ['classic', 'Классика']];
    SB.season.SEASON_ORDER.forEach(function (id) { if (id !== st.season) items.push([id, S[id].name]); });
    items.push(['favs', 'Избранное']);
    if (state.collection === st.season) state.collection = 'now';
    chipsBox.innerHTML = items.map(function (it) {
      var icon = it[0] === 'favs' ? SB.icon('heart') : S[it[0]] ? SB.icon(S[it[0]].icon) : '';
      return '<label class="chip"><input type="radio" name="collection" value="' + it[0] + '"' + (state.collection === it[0] ? ' checked' : '') + '><span>' + icon + it[1] + '</span></label>';
    }).join('');
  }

  /* ---------------- Отбор и сортировка ---------------- */
  function matches(d) {
    var st = SB.season.state();
    var c = state.collection;
    if (c === 'now' && d.season !== st.season) return false;
    if (c === 'classic' && d.season !== 'classic') return false;
    if (SB.season.SEASONS[c] && d.season !== c) return false;
    if (c === 'favs' && !SB.favs.has(d.id)) return false;
    if (state.temp === 'hot' && d.temp === 'cold') return false;
    if (state.temp === 'cold' && d.temp !== 'cold') return false;
    var s = d.stats[0];
    if (state.strength === 'soft' && s > 2) return false;
    if (state.strength === 'mid' && s !== 3) return false;
    if (state.strength === 'strong' && s < 4) return false;
    var daily = SB.coffeeOfDay();
    var p = daily.drink.id === d.id ? daily.price : d.price;
    if (p > state.price) return false;
    if (state.q) {
      var hay = (d.name + ' ' + d.desc + ' ' + (d.words || '') + ' ' + d.layers.map(function (l) { return (SB.cup.LAYERS[l[0]] || {}).name || ''; }).join(' ')).toLowerCase();
      var words = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) === -1) return false;
    }
    return true;
  }

  function rank(d) {
    var st = SB.season.state();
    if (d.season === st.season) return 0;
    if (d.season === 'classic') return 1;
    var order = SB.season.SEASON_ORDER;
    var diff = (order.indexOf(d.season) - order.indexOf(st.season) + 4) % 4;
    return 1 + diff;
  }

  function sorted(list) {
    var by = {
      'default': function (a, b) { return rank(a) - rank(b); },
      'price-asc': function (a, b) { return a.price - b.price; },
      'price-desc': function (a, b) { return b.price - a.price; },
      'strength': function (a, b) { return b.stats[0] - a.stats[0] || rank(a) - rank(b); }
    }[state.sort];
    return list.slice().sort(by);
  }

  /* ---------------- Отрисовка ---------------- */
  var firstRender = true;
  function render() {
    var list = sorted(SB.data.drinks.filter(matches));
    var st = SB.season.state();
    grid.innerHTML = list.map(function (d, i) { return SB.drinkCard(d, { pour: firstRender, delay: (i % 4) * 120 }); }).join('');
    if (firstRender) SB.cup.pourOnScroll(grid);
    else if (!SB.reducedMotion()) { grid.classList.remove('is-turning'); void grid.offsetWidth; grid.classList.add('is-turning'); }
    firstRender = false;

    empty.hidden = list.length > 0;
    grid.hidden = list.length === 0;
    countEl.textContent = list.length ? 'Нашлось ' + list.length + ' ' + SB.fmt.plural(list.length, ['напиток', 'напитка', 'напитков']) : 'Ничего не нашлось';

    var S = SB.season.SEASONS[state.collection];
    noteEl.textContent = S && state.collection !== st.season ? 'Эта коллекция вернётся ' + S.loc + '. Или смените погоду в шапке сайта.' : '';

    var dirty = state.collection !== 'all' || state.q || state.temp !== 'all' || state.strength !== 'all' || state.price < PRICE_MAX || state.sort !== 'default';
    $$('[data-reset]').forEach(function (b) { if (b.closest('.toolbar')) b.hidden = !dirty; });
  }

  function updatePriceLabel() {
    var v = Number(price.value);
    priceOut.textContent = v >= PRICE_MAX ? 'Любая цена' : 'До ' + SB.fmt.price(v);
    price.style.setProperty('--fill', ((v - price.min) / (price.max - price.min) * 100).toFixed(1) + '%');
  }

  /* ---------------- События ---------------- */
  chipsBox.addEventListener('change', function (e) {
    state.collection = e.target.value;
    if (SB.season.SEASONS[state.collection]) SB.emit('archive-open');
    render();
  });
  var typing;
  search.addEventListener('input', function () {
    clearTimeout(typing);
    typing = setTimeout(function () { state.q = search.value.trim(); render(); }, 180);
  });
  temp.addEventListener('change', function () { state.temp = temp.value; render(); });
  strength.addEventListener('change', function () { state.strength = strength.value; render(); });
  price.addEventListener('input', function () { state.price = Number(price.value); updatePriceLabel(); render(); });
  sort.addEventListener('change', function () { state.sort = sort.value; render(); });
  $$('[data-reset]').forEach(function (b) {
    b.addEventListener('click', function () {
      state = { collection: 'all', q: '', temp: 'all', strength: 'all', price: PRICE_MAX, sort: 'default' };
      search.value = ''; temp.value = 'all'; strength.value = 'all'; price.value = PRICE_MAX; sort.value = 'default';
      updatePriceLabel(); renderChips(); render();
    });
  });
  SB.on('favs', function () { if (state.collection === 'favs') render(); });

  /* «Удиви меня»: бариста выбирает напиток сам и сразу кладёт его в заказ */
  $('[data-surprise]').addEventListener('click', function (e) {
    var pool = SB.data.drinks.filter(SB.isAvailable);
    var d = pool[Math.floor(Math.random() * pool.length)];
    var item = {};
    for (var k in d) item[k] = d[k];
    item.key = 'rand:' + d.id;
    item.random = true;
    SB.cart.add(item, { from: e.currentTarget, silent: true });
    SB.toast({ icon: 'shuffle', title: 'Бариста выбрал: ' + d.name, text: d.desc + '. Уже в заказе.', action: { label: 'К заказу', onClick: function () { window.location.href = 'cart.html'; } } });
    if (SB.barista) SB.barista.say(SB.data.lines.random[0]);
    var card = grid.querySelector('[data-id="' + d.id + '"]');
    if (card) {
      card.classList.add('is-highlight');
      card.scrollIntoView({ behavior: SB.reducedMotion() ? 'auto' : 'smooth', block: 'center' });
      setTimeout(function () { card.classList.remove('is-highlight'); }, 2600);
    }
  });

  SB.bindDrinkCards(grid);

  SB.on('change', function (d) {
    if (!d.prev || d.prev.season !== d.state.season) renderChips();
    render();
  });

  renderChips();
  updatePriceLabel();
  render();
})();
