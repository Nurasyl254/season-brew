/* ==========================================================================
   Season Brew — карточки напитков
   Общая разметка карточки для главной и меню + обработка кнопок:
   «В заказ», «В избранное», «Состав» (прозрачная чашка).
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});

  function dots(label, value) {
    var s = '<div><dt>' + label + '</dt><dd><span class="dots" role="img" aria-label="' + value + ' из 5">';
    for (var i = 1; i <= 5; i++) s += '<i' + (i <= value ? ' class="on"' : '') + '></i>';
    return s + '</span></dd></div>';
  }

  function composition(d) {
    var names = (d.layers || []).slice().reverse().map(function (l) { return (SB.cup.LAYERS[l[0]] || { name: l[0] }).name.toLowerCase(); });
    return names.length ? names.join(', ') : 'пусто';
  }

  SB.favs = {
    get: function () { var v = SB.store.get('favs', []); return Array.isArray(v) ? v : []; },
    has: function (id) { return this.get().indexOf(id) !== -1; },
    toggle: function (id) {
      var f = this.get();
      var i = f.indexOf(id);
      if (i === -1) f.push(id); else f.splice(i, 1);
      SB.store.set('favs', f);
      return i === -1;
    }
  };

  SB.drinkCard = function (d, opts) {
    opts = opts || {};
    var esc = SB.fmt.esc;
    var daily = SB.coffeeOfDay();
    var isDaily = daily.drink.id === d.id;
    var available = SB.isAvailable(d);
    var fav = SB.favs.has(d.id);
    var price = isDaily ? daily.price : d.price;
    var season = SB.season.SEASONS[d.season];
    var deg = d.deg + ' °C';
    var html = '<article class="drink-card' + (available ? '' : ' is-sleeping') + '" data-id="' + d.id + '" style="--tint:' + d.tint + '">' +
      '<div class="drink-card__visual" tabindex="0" role="group" aria-label="' + esc(d.name) + '. Состав сверху вниз: ' + esc(composition(d)) + '">' +
      (isDaily ? '<span class="tag tag--day">Кофе дня −15%</span>' : '') +
      (!available ? '<span class="tag tag--sleep">В сезонной спячке</span>' : '') +
      '<button type="button" class="fav-btn" data-fav aria-pressed="' + fav + '" aria-label="Избранное: ' + esc(d.name) + '">' + SB.icon('heart') + '</button>' +
      SB.cup.svg(d, { empty: !!opts.pour, delay: opts.delay || 0, label: d.name }) +
      '<button type="button" class="clear-btn" data-clear aria-pressed="false">Состав</button>' +
      '</div>' +
      '<h3 class="drink-card__name">' + esc(d.name) + '</h3>' +
      '<p class="drink-card__desc">' + esc(d.desc) + '</p>' +
      '<dl class="drink-card__stats">' + dots('Крепость', d.stats[0]) + dots('Сладость', d.stats[1]) +
      '<div><dt>Подаём</dt><dd>' + deg + ', ' + d.ml + ' мл</dd></div></dl>' +
      '<div class="drink-card__foot"><p class="price">' + (isDaily ? '<span class="price__old">' + SB.fmt.price(d.price) + '</span>' : '') + SB.fmt.price(price) + '</p>' +
      (available
        ? '<button type="button" class="btn btn--small" data-add aria-label="Добавить в заказ: ' + esc(d.name) + '">' + SB.icon('plus') + 'В заказ</button>'
        : '<button type="button" class="btn btn--small btn--ghost" disabled>Вернётся ' + (season ? season.loc : 'позже') + '</button>') +
      '</div></article>';
    return html;
  };

  /* Делегирование событий для контейнера с карточками */
  SB.bindDrinkCards = function (container) {
    container.addEventListener('click', function (e) {
      var card = e.target.closest('.drink-card');
      if (!card) return;
      var d = SB.data.byId(card.getAttribute('data-id'));
      var add = e.target.closest('[data-add]');
      var fav = e.target.closest('[data-fav]');
      var clear = e.target.closest('[data-clear]');
      if (add) { SB.cart.add(d, { from: add }); return; }
      if (fav) {
        var on = SB.favs.toggle(d.id);
        fav.setAttribute('aria-pressed', String(on));
        fav.classList.remove('is-pop'); void fav.offsetWidth; fav.classList.add('is-pop');
        SB.emit('favs', { id: d.id, on: on });
        return;
      }
      var visual = e.target.closest('.drink-card__visual');
      if (clear || visual) {
        var cup = card.querySelector('.cup');
        var btn = card.querySelector('[data-clear]');
        var isOn = cup.classList.toggle('is-clear');
        btn.setAttribute('aria-pressed', String(isOn));
      }
    });
  };
})();
