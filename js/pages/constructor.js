/* ==========================================================================
   Season Brew — конструктор кофе
   Читает настройки формы, рассчитывает цену и характеристики,
   «переливает» слои в живой чашке, сохраняет рецепты и делится ссылкой.
   ========================================================================== */
(function () {
  'use strict';
  var SB = window.SB;
  var $ = SB.$, $$ = SB.$$;
  var form = $('[data-builder-form]');
  if (!form) return;

  var BASE = {
    espresso: { name: 'Эспрессо', cold: 'Эспрессо со льдом', price: 690, k: 1.3 },
    americano: { name: 'Американо', cold: 'Айс-американо', price: 790, k: 1.1 },
    cappuccino: { name: 'Капучино', cold: 'Холодный капучино', price: 1090, k: 1.0 },
    latte: { name: 'Латте', cold: 'Айс-латте', price: 1190, k: 0.8 }
  };
  var MILK = { none: '', milk: 'обычное молоко', 'milk-coconut': 'кокосовое молоко', 'milk-soy': 'соевое молоко', 'milk-oat': 'овсяное молоко' };
  var MILK_ON = { 'milk-coconut': ' на кокосовом', 'milk-soy': ' на соевом', 'milk-oat': ' на овсяном' };
  var SYRUP = { none: '', vanilla: 'ванильный сироп', caramel: 'карамельный сироп', nut: 'ореховый сироп' };
  var SYRUP_WITH = { vanilla: ' с ванилью', caramel: ' с карамелью', nut: ' с орехом' };
  var EXTRA = { marshmallow: 'маршмеллоу', chocolate: 'шоколад', cinnamon: 'корица', cream: 'сливки' };
  var SIZE = { S: { ml: 250, add: -150 }, M: { ml: 350, add: 0 }, L: { ml: 450, add: 250 } };
  var SHOTS = ['', 'слабый', 'средний', 'крепкий', 'очень крепкий'];

  var ADJ = ['Тихий', 'Северный', 'Сонный', 'Бархатный', 'Полуночный', 'Утренний', 'Ленивый', 'Звёздный', 'Туманный', 'Солнечный', 'Уютный', 'Дерзкий'];
  var NOUN = ['рассвет', 'ветер', 'кот', 'понедельник', 'дождь', 'маяк', 'вальс', 'бариста', 'лес', 'вечер', 'плед', 'дедлайн'];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------------- Форма → настройки ---------------- */
  function read() {
    var val = function (n) { var el = form.querySelector('[name="' + n + '"]:checked'); return el ? el.value : null; };
    return {
      base: val('base') || 'latte',
      shots: Number(form.shots.value),
      milk: val('milk') || 'milk',
      temp: val('temp') || 'hot',
      syrup: val('syrup') || 'none',
      extras: $$('[name="extra"]:checked', form).map(function (i) { return i.value; }),
      size: val('size') || 'M',
      sweet: Number(form.sweet.value),
      name: form.elements['name'].value.trim()
    };
  }

  function apply(o) {
    var set = function (n, v) { $$('[name="' + n + '"]', form).forEach(function (i) { i.checked = i.value === v; }); };
    set('base', o.base); set('milk', o.milk); set('temp', o.temp); set('syrup', o.syrup); set('size', o.size);
    form.shots.value = o.shots; form.sweet.value = o.sweet; form.elements['name'].value = o.name || '';
    $$('[name="extra"]', form).forEach(function (i) { i.checked = (o.extras || []).indexOf(i.value) !== -1; });
  }

  /* ---------------- Расчёт напитка ---------------- */
  function autoName(o) {
    var b = BASE[o.base];
    return (o.temp === 'cold' ? b.cold : b.name) + (SYRUP_WITH[o.syrup] || '') + (MILK_ON[o.milk] || '');
  }

  function compute(o) {
    var b = BASE[o.base];
    var hasMilk = o.milk !== 'none';
    var cold = o.temp === 'cold';
    var ex = function (k) { return o.extras.indexOf(k) !== -1; };

    /* слои снизу вверх */
    var layers = [];
    if (ex('chocolate')) layers.push(['chocolate', 12]);
    if (o.base === 'espresso') {
      if (cold) layers.push(['water', 20]);
      layers.push(['espresso', hasMilk ? 22 + o.shots * 6 : 36 + o.shots * 12]);
      if (o.syrup !== 'none') layers.push([o.syrup, 6]);
      if (hasMilk) layers.push([o.milk, 26]);
      layers.push([hasMilk ? 'foam' : 'crema', hasMilk ? 14 : 12]);
    } else if (o.base === 'americano') {
      if (cold) { layers.push(['water', 44]); layers.push(['espresso', 18 + o.shots * 5]); }
      else { layers.push(['espresso', 10 + o.shots * 6]); layers.push(['water-hot', hasMilk ? 40 : 54]); }
      if (o.syrup !== 'none') layers.push([o.syrup, 6]);
      if (hasMilk) layers.push([o.milk, 16]);
      if (!cold) layers.push(['crema', 8]);
    } else {
      var latte = o.base === 'latte';
      if (cold) layers.push([o.milk, latte ? 46 : 34]);
      layers.push(['espresso', (latte ? 10 : 14) + o.shots * (latte ? 4 : 5)]);
      if (o.syrup !== 'none') layers.push([o.syrup, 6]);
      if (!cold) layers.push([o.milk, latte ? 46 : 30]);
      layers.push(['foam', latte ? 16 : 28]);
    }
    if (ex('cream')) { layers.push(['cream', 14]); }
    /* доводим сумму слоёв до полной чашки */
    var sum = layers.reduce(function (acc, l) { return acc + l[1]; }, 0);
    layers = layers.map(function (l) { return [l[0], Math.round(l[1] * 97 / sum * 10) / 10]; });

    var top = [];
    if (cold) top.push('ice');
    if (ex('cream')) top.push('cream');
    if (ex('marshmallow')) top.push('marshmallow');
    if (ex('chocolate')) top.push('shavings');
    if (ex('cinnamon')) top.push('cinnamon');
    if (!top.length && !cold && (o.base === 'latte' || o.base === 'cappuccino')) top.push(o.base === 'latte' ? 'rosetta' : 'heart');

    var vessel = cold ? 'glass' : (o.base === 'espresso' && !hasMilk ? 'espresso' : 'mug');

    /* цена */
    var price = b.price + (o.shots - 1) * 150 + (MILK_ON[o.milk] ? 150 : 0) + (cold ? 100 : 0) +
      (o.syrup !== 'none' ? 120 : 0) + o.extras.length * 100 + (o.base === 'espresso' ? 0 : SIZE[o.size].add);

    /* характеристики */
    var strength = clamp(Math.round(o.shots * b.k - (o.size === 'L' && o.base !== 'espresso' ? 0.5 : 0)), 1, 5);
    var sweet = clamp(Math.round(o.sweet / 25 + (o.syrup !== 'none' ? 1 : 0) + (ex('marshmallow') ? 1 : 0) + (ex('chocolate') ? 0.7 : 0)), 0, 5);
    var bitter = clamp(Math.round(strength * 0.9 - (hasMilk ? 1 : 0) - sweet * 0.3), 0, 5);
    var rich = clamp(Math.round(1 + (hasMilk ? 1 : 0) + (o.base === 'latte' || o.base === 'cappuccino' ? 1 : 0) + (ex('cream') ? 1 : 0) + (ex('chocolate') ? 1 : 0) + (o.milk === 'milk-coconut' ? 0.5 : 0)), 1, 5);
    var deg = cold ? 5 : o.temp === 'warm' ? 55 : hasMilk ? 65 : 72;
    var ml = o.base === 'espresso' ? o.shots * 30 + (hasMilk ? 60 : 0) + (cold ? 60 : 0) : SIZE[o.size].ml;

    var title = o.name || autoName(o);
    var parts = [b.name.toLowerCase(), o.shots + ' ' + SB.fmt.plural(o.shots, ['порция', 'порции', 'порций']) + ' эспрессо'];
    if (hasMilk) parts.push(MILK[o.milk]);
    if (o.syrup !== 'none') parts.push(SYRUP[o.syrup]);
    o.extras.forEach(function (e) { parts.push(EXTRA[e]); });
    parts.push(cold ? 'со льдом' : o.temp === 'warm' ? 'тёплый' : 'горячий');
    parts.push(ml + ' мл', 'сладость ' + o.sweet + '%');

    return {
      title: title,
      desc: parts.join(', '),
      price: price,
      stats: { strength: strength, sweet: sweet, bitter: bitter, rich: rich },
      deg: deg, ml: ml,
      spec: { name: title, vessel: vessel, temp: cold ? 'cold' : o.temp, layers: layers, top: top, mug: 'custom' }
    };
  }

  /* ---------------- Отрисовка ---------------- */
  var cupBox = $('[data-builder-cup]');
  var cup = null;
  var changes = 0;
  var lastDrink = null;

  function rules(o) {
    /* для капучино и латте молоко обязательно, у эспрессо объём зависит от порций */
    var noMilk = form.querySelector('[name="milk"][value="none"]');
    var needMilk = o.base === 'latte' || o.base === 'cappuccino';
    noMilk.disabled = needMilk;
    if (needMilk && o.milk === 'none') { form.querySelector('[name="milk"][value="milk"]').checked = true; o.milk = 'milk'; }
    $$('[name="size"]', form).forEach(function (i) { i.disabled = o.base === 'espresso'; });
    return o;
  }

  function update(userChange) {
    var o = rules(read());
    var d = compute(o);
    lastDrink = { o: o, d: d };
    $('[data-out="name"]').textContent = d.title;
    $('[data-out="price"]').textContent = SB.fmt.price(d.price);
    $('[data-out="deg"]').textContent = d.deg + ' °C';
    $('[data-out="ml"]').textContent = d.ml + ' мл';
    $('[data-out="shots"]').textContent = o.shots + ', ' + SHOTS[o.shots];
    $('[data-out="sweet"]').textContent = o.sweet + '%';
    ['strength', 'sweet', 'bitter', 'rich'].forEach(function (k) {
      var bar = $('[data-meter="' + k + '"]');
      bar.style.width = (d.stats[k] / 5 * 100) + '%';
      bar.parentNode.parentNode.setAttribute('aria-label', d.stats[k] + ' из 5');
    });
    form.shots.style.setProperty('--fill', ((o.shots - 1) / 3 * 100) + '%');
    form.sweet.style.setProperty('--fill', o.sweet + '%');

    if (!cup) cup = SB.cup.live(cupBox, d.spec);
    else cup.update(d.spec);

    if (userChange) {
      changes++;
      SB.emit('constructor-change', { count: changes, allToppings: o.extras.length === 4 });
      if (SB.barista) {
        if (o.syrup !== 'none' && o.extras.length >= 3) SB.barista.once('syrup', SB.data.lines.syrup[0]);
        if (d.price >= 2500) SB.barista.once('expensive', SB.data.lines.expensive[0]);
      }
    }
  }

  form.addEventListener('input', function () { update(true); });
  form.addEventListener('change', function () { update(true); });
  form.addEventListener('submit', function (e) { e.preventDefault(); });

  /* Прозрачная чашка */
  var clearBtn = $('[data-builder-clear]');
  clearBtn.addEventListener('click', function () {
    var on = clearBtn.getAttribute('aria-pressed') !== 'true';
    clearBtn.setAttribute('aria-pressed', String(on));
    clearBtn.lastChild.textContent = on ? 'Скрыть состав' : 'Показать состав';
    cup.setClear(on);
  });

  /* Придумать название */
  $('[data-builder-idea]').addEventListener('click', function () {
    form.elements['name'].value = ADJ[Math.floor(Math.random() * ADJ.length)] + ' ' + NOUN[Math.floor(Math.random() * NOUN.length)];
    update(true);
  });

  /* Случайный рецепт */
  $('[data-builder-random]').addEventListener('click', function () {
    var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
    var o = {
      base: pick(Object.keys(BASE)), shots: 1 + Math.floor(Math.random() * 4), milk: pick(Object.keys(MILK)),
      temp: pick(['hot', 'hot', 'warm', 'cold']), syrup: pick(Object.keys(SYRUP)),
      extras: Object.keys(EXTRA).filter(function () { return Math.random() < 0.3; }),
      size: pick(['S', 'M', 'L']), sweet: Math.round(Math.random() * 10) * 10, name: ''
    };
    apply(o);
    update(true);
  });

  /* ---------------- Заказ, сохранение, ссылка ---------------- */
  function cartItem() {
    var d = lastDrink.d;
    var key = 'custom:' + JSON.stringify(lastDrink.o).split('').reduce(function (h, c) { return ((h << 5) - h + c.charCodeAt(0)) | 0; }, 0);
    return { key: key, id: 'custom', name: d.title, desc: d.desc, price: d.price, spec: d.spec, season: 'custom' };
  }

  $('[data-builder-add]').addEventListener('click', function (e) { SB.cart.add(cartItem(), { from: e.currentTarget }); });

  function loadRecipes() { var r = SB.store.get('recipes', []); return Array.isArray(r) ? r : []; }

  $('[data-builder-save]').addEventListener('click', function () {
    var list = loadRecipes();
    var d = lastDrink.d;
    list.unshift({ id: Date.now().toString(36), o: lastDrink.o, title: d.title, desc: d.desc, price: d.price, spec: d.spec });
    SB.store.set('recipes', list.slice(0, 12));
    renderRecipes(true);
    SB.toast({ icon: 'bookmark', title: 'Рецепт сохранён', text: d.title });
    SB.emit('recipe-save');
  });

  function encode(o) {
    try { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))); } catch (e) { return ''; }
  }
  function decode(s) {
    try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { return null; }
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (err) { reject(err); }
      ta.remove();
    });
  }

  $('[data-builder-copy]').addEventListener('click', function () {
    var d = lastDrink.d;
    var link = window.location.href.split('#')[0] + '#r=' + encodeURIComponent(encode(lastDrink.o));
    var text = 'Мой рецепт в Season Brew: «' + d.title + '». ' + d.desc.charAt(0).toUpperCase() + d.desc.slice(1) + '. Цена ' + SB.fmt.price(d.price) + '.\nСобрать такой же: ' + link;
    copyText(text).then(function () {
      SB.toast({ icon: 'copy', title: 'Рецепт скопирован', text: 'Отправьте его другу: по ссылке откроется этот же напиток.' });
    }, function () {
      SB.toast({ icon: 'alert', title: 'Не получилось скопировать', text: 'Браузер запретил доступ к буферу обмена.' });
    });
  });

  /* ---------------- Список рецептов ---------------- */
  var listEl = $('[data-recipes]');
  var emptyEl = $('[data-recipes-empty]');
  function renderRecipes(animateFirst) {
    var list = loadRecipes();
    emptyEl.hidden = list.length > 0;
    listEl.hidden = !list.length;
    listEl.innerHTML = list.map(function (r, i) {
      return '<li class="recipe' + (animateFirst && i === 0 ? ' reveal is-visible' : '') + '" data-recipe="' + r.id + '"' + (animateFirst && i === 0 ? ' style="animation: rise-in .45s var(--ease) both"' : '') + '>' +
        '<div class="recipe__cup">' + SB.cup.svg(r.spec, { static: true, labels: false, label: r.title }) + '</div>' +
        '<h3 class="recipe__name">' + SB.fmt.esc(r.title) + '</h3>' +
        '<p class="recipe__desc">' + SB.fmt.esc(r.desc) + '</p>' +
        '<div class="recipe__actions"><button type="button" class="btn btn--small" data-r-add>' + SB.fmt.price(r.price) + ' — в заказ</button>' +
        '<button type="button" class="btn btn--small btn--ghost" data-r-open>Открыть</button>' +
        '<button type="button" class="btn btn--small btn--ghost" data-r-del aria-label="Удалить рецепт ' + SB.fmt.esc(r.title) + '">' + SB.icon('trash') + '</button></div></li>';
    }).join('');
  }

  listEl.addEventListener('click', function (e) {
    var li = e.target.closest('[data-recipe]');
    if (!li) return;
    var list = loadRecipes();
    var r = list.filter(function (x) { return x.id === li.getAttribute('data-recipe'); })[0];
    if (!r) return;
    if (e.target.closest('[data-r-add]')) {
      SB.cart.add({ key: 'recipe:' + r.id, id: 'custom', name: r.title, desc: r.desc, price: r.price, spec: r.spec, season: 'custom' }, { from: e.target.closest('button') });
    } else if (e.target.closest('[data-r-open]')) {
      apply(r.o); update(false);
      window.scrollTo({ top: 0, behavior: SB.reducedMotion() ? 'auto' : 'smooth' });
    } else if (e.target.closest('[data-r-del]')) {
      SB.store.set('recipes', list.filter(function (x) { return x.id !== r.id; }));
      renderRecipes(false);
    }
  });

  /* ---------------- Запуск: рецепт из ссылки или по умолчанию ---------------- */
  var m = window.location.hash.match(/#r=([^&]+)/);
  if (m) {
    var o = decode(decodeURIComponent(m[1]));
    if (o && BASE[o.base]) {
      apply(o);
      setTimeout(function () { SB.toast({ icon: 'cup', title: 'Рецепт от друга', text: 'Напиток собран по присланной ссылке.' }); }, 1200);
    }
  }
  update(false);
  renderRecipes(false);
})();
