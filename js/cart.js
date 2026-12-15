/* ==========================================================================
   Season Brew — корзина и «кофе дня»
   Хранит заказ в localStorage, считает итог со скидкой,
   показывает счётчик в шапке и анимирует добавление.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var KEY = 'cart';

  /* ---------------- Кофе дня: один напиток на сутки для всех ---------------- */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  SB.coffeeOfDay = function (date) {
    date = date || new Date();
    var st = SB.season.state();
    var pool = SB.data.drinks.filter(function (d) { return d.season === st.season || d.season === 'classic'; });
    var key = date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate() + ':' + st.season;
    var drink = pool[hash(key) % pool.length];
    var until = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    return { drink: drink, discount: 0.15, until: until, price: Math.round(drink.price * 0.85 / 10) * 10 };
  };

  /* Можно ли заказать напиток сейчас */
  SB.isAvailable = function (drink) {
    if (!drink) return false;
    if (drink.season === 'classic' || drink.season === 'secret' || drink.season === 'custom') return true;
    return drink.season === SB.season.state().season;
  };

  /* ---------------- Хранилище ---------------- */
  function load() { var v = SB.store.get(KEY, []); return Array.isArray(v) ? v : []; }
  function save(items) { SB.store.set(KEY, items); updateBadges(); }

  function unitPrice(item) {
    var daily = SB.coffeeOfDay();
    if (item.id === daily.drink.id) return daily.price;
    return item.price;
  }

  var cart = {
    items: load,
    count: function () { return load().reduce(function (s, i) { return s + i.qty; }, 0); },
    unitPrice: unitPrice,
    subtotal: function () { return load().reduce(function (s, i) { return s + i.price * i.qty; }, 0); },
    total: function () { return load().reduce(function (s, i) { return s + unitPrice(i) * i.qty; }, 0); },
    add: function (item, opts) {
      opts = opts || {};
      var items = load();
      var key = item.key || item.id;
      var found = null;
      items.forEach(function (i) { if (i.key === key) found = i; });
      if (found) found.qty = Math.min(found.qty + 1, 20);
      else items.push({ key: key, id: item.id, name: item.name, desc: item.desc || '', price: item.price, qty: 1, spec: item.spec || null, season: item.season || '', random: !!item.random });
      save(items);
      if (opts.from) fly(opts.from);
      SB.emit('cart', { type: 'add', item: item });
      if (!opts.silent) {
        var loop = item.id === 'x8';
        SB.toast({
          iconHtml: SB.icon(loop ? 'reset' : 'cup'),
          title: loop ? 'Бесконечный цикл в заказе' : 'В заказе: ' + item.name,
          text: loop ? 'Он уже снова хочет в корзину.' : SB.fmt.price(unitPrice({ id: item.id, price: item.price })),
          action: loop ? { label: 'Ещё один?', onClick: function () { cart.add(item); } } : { label: 'К заказу', onClick: function () { window.location.href = 'cart.html'; } }
        });
      }
    },
    setQty: function (key, qty) {
      var items = load();
      items.forEach(function (i) { if (i.key === key) i.qty = Math.max(1, Math.min(20, qty)); });
      save(items);
      SB.emit('cart', { type: 'qty', key: key });
    },
    remove: function (key) {
      var items = load();
      var removed = null;
      items = items.filter(function (i) { if (i.key === key) { removed = i; return false; } return true; });
      save(items);
      SB.emit('cart', { type: 'remove', item: removed });
      return removed;
    },
    clear: function () { save([]); SB.emit('cart', { type: 'clear' }); }
  };
  SB.cart = cart;

  /* ---------------- Счётчик в шапке ---------------- */
  function updateBadges(bump) {
    var n = cart.count();
    SB.$$('[data-cart-count]').forEach(function (b) {
      b.textContent = n > 0 ? String(n) : '';
      b.setAttribute('data-zero', n > 0 ? 'false' : 'true');
      if (bump) { b.classList.remove('is-bump'); void b.offsetWidth; b.classList.add('is-bump'); }
    });
    SB.$$('[data-cart-link]').forEach(function (a) {
      a.setAttribute('aria-label', n > 0 ? 'Заказ: ' + n + ' ' + SB.fmt.plural(n, ['напиток', 'напитка', 'напитков']) : 'Заказ пуст');
    });
  }

  /* ---------------- Полёт чашки к корзине ---------------- */
  function fly(fromEl) {
    var target = SB.$('[data-cart-link]');
    if (!target || !fromEl || SB.reducedMotion()) { updateBadges(true); return; }
    var a = fromEl.getBoundingClientRect();
    var b = target.getBoundingClientRect();
    var dot = document.createElement('div');
    dot.className = 'fly-cup';
    dot.innerHTML = SB.icon('cup');
    var sx = a.left + a.width / 2 - 22, sy = a.top + a.height / 2 - 22;
    dot.style.left = sx + 'px';
    dot.style.top = sy + 'px';
    dot.style.setProperty('--fly-x', (b.left + b.width / 2 - 22 - sx) + 'px');
    dot.style.setProperty('--fly-y', (b.top + b.height / 2 - 22 - sy) + 'px');
    document.body.appendChild(dot);
    setTimeout(function () { dot.remove(); updateBadges(true); }, 760);
  }

  function init() { updateBadges(false); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.addEventListener('storage', function (e) { if (e.key === 'sb:cart') updateBadges(false); });
})();
