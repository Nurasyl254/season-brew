/* ==========================================================================
   Season Brew — корзина и демонстрационный заказ
   Список напитков с количеством, итог со скидкой на кофе дня,
   проверка формы, анимация приготовления, чек и кофейное предсказание.
   ========================================================================== */
(function () {
  'use strict';
  var SB = window.SB;
  var $ = SB.$, $$ = SB.$$;

  var listEl = $('[data-cart-list]');
  var emptyEl = $('[data-cart-empty]');
  var summary = $('[data-summary]');
  var form = $('[data-checkout]');
  if (!listEl) return;

  function specFor(item) {
    if (item.spec) return item.spec;
    return SB.data.byId(item.id) || { vessel: 'mug', layers: [], top: [] };
  }

  /* ---------------- Список ---------------- */
  function render() {
    var items = SB.cart.items();
    var daily = SB.coffeeOfDay();
    emptyEl.hidden = items.length > 0;
    listEl.hidden = !items.length;
    summary.hidden = !items.length;

    listEl.innerHTML = items.map(function (it) {
      var unit = SB.cart.unitPrice(it);
      var isDaily = it.id === daily.drink.id;
      return '<li class="cart-item" data-key="' + SB.fmt.esc(it.key) + '">' +
        '<div class="cart-item__cup">' + SB.cup.svg(specFor(it), { static: true, labels: false, label: it.name }) + '</div>' +
        '<div><p class="cart-item__name">' + SB.fmt.esc(it.name) + '</p>' +
        '<p class="cart-item__desc">' + SB.fmt.esc(it.random ? 'Выбор бариста. ' + it.desc : it.desc) + (isDaily ? ' Кофе дня, скидка 15%.' : '') + '</p></div>' +
        '<p class="cart-item__price">' + SB.fmt.price(unit * it.qty) + '</p>' +
        '<div class="cart-item__controls">' +
        '<div class="qty" role="group" aria-label="Количество: ' + SB.fmt.esc(it.name) + '">' +
        '<button type="button" data-minus aria-label="Убрать одну"' + (it.qty <= 1 ? ' disabled' : '') + '>' + SB.icon('minus') + '</button>' +
        '<output aria-live="polite">' + it.qty + '</output>' +
        '<button type="button" data-plus aria-label="Добавить ещё одну">' + SB.icon('plus') + '</button></div>' +
        '<button type="button" class="remove-btn" data-remove>' + SB.icon('trash') + 'Убрать</button>' +
        '</div></li>';
    }).join('');

    var subtotal = SB.cart.subtotal();
    var total = SB.cart.total();
    var count = SB.cart.count();
    var lines = '<div class="summary__line"><span>' + count + ' ' + SB.fmt.plural(count, ['напиток', 'напитка', 'напитков']) + '</span><span>' + SB.fmt.price(subtotal) + '</span></div>';
    if (subtotal > total) lines += '<div class="summary__line summary__line--discount"><span>Кофе дня, −15%</span><span>−' + SB.fmt.price(subtotal - total) + '</span></div>';
    $('[data-summary-lines]').innerHTML = lines;
    $('[data-total]').textContent = SB.fmt.price(total);
    var beans = Math.floor(total / 100);
    $('[data-beans]').textContent = 'За этот заказ в паспорт упадёт ' + beans + ' ' + SB.fmt.plural(beans, ['кофейное зерно', 'кофейных зерна', 'кофейных зёрен']);
  }

  listEl.addEventListener('click', function (e) {
    var li = e.target.closest('[data-key]');
    if (!li) return;
    var key = li.getAttribute('data-key');
    var item = SB.cart.items().filter(function (i) { return i.key === key; })[0];
    if (!item) return;
    if (e.target.closest('[data-plus]')) { SB.cart.setQty(key, item.qty + 1); render(); }
    else if (e.target.closest('[data-minus]')) { SB.cart.setQty(key, item.qty - 1); render(); }
    else if (e.target.closest('[data-remove]')) {
      li.classList.add('is-removing');
      setTimeout(function () { SB.cart.remove(key); render(); }, SB.reducedMotion() ? 0 : 280);
    }
  });

  /* ---------------- Проверка формы ---------------- */
  SB.maskPhone(form.phone);

  var CHECKS = {
    name: function () {
      var v = form.elements['name'].value.trim();
      if (!v) return 'Напишите, как к вам обращаться: имя будет на стаканчике.';
      if (v.length < 2) return 'Имя слишком короткое: нужно хотя бы две буквы.';
      if (!/^[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$/.test(v)) return 'В имени могут быть только буквы, пробел и дефис.';
      return '';
    },
    phone: function () {
      var digits = form.phone.value.replace(/\D/g, '');
      if (!digits) return 'Укажите телефон: позвоним, если что-то закончится.';
      if (digits.length !== 11) return 'В номере должно быть 11 цифр, например +7 (700) 123-45-67.';
      return '';
    },
    agree: function () { return form.agree.checked ? '' : 'Отметьте, что понимаете: заказ демонстрационный.'; }
  };

  function check(name, show) {
    var field = form.querySelector('[data-field="' + name + '"]');
    var msg = CHECKS[name]();
    if (show) {
      field.classList.toggle('is-invalid', !!msg);
      field.classList.toggle('is-valid', !msg && name !== 'agree');
      field.querySelector('.field__error span').textContent = msg;
      var input = form.elements[name];
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    return !msg;
  }

  ['name', 'phone'].forEach(function (n) {
    form.elements[n].addEventListener('blur', function (e) {
      if (e.relatedTarget && e.relatedTarget.type === 'submit') return;
      setTimeout(function () { var el = form.elements[n]; if (el && el.value) check(n, true); }, 150);
    });
    form.elements[n].addEventListener('input', function () {
      var f = form.querySelector('[data-field="' + n + '"]');
      if (f.classList.contains('is-invalid')) check(n, true);
    });
  });
  form.agree.addEventListener('change', function () { check('agree', true); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true, first = null;
    Object.keys(CHECKS).forEach(function (n) {
      var good = check(n, true);
      if (!good && !first) first = form.elements[n];
      ok = ok && good;
    });
    if (!ok) { first.focus(); return; }
    if (!SB.cart.count()) return;
    placeOrder();
  });

  /* ---------------- Приготовление заказа ---------------- */
  var dlg;
  function buildDialog() {
    dlg = document.createElement('dialog');
    dlg.className = 'dialog';
    dlg.setAttribute('aria-labelledby', 'prep-title');
    dlg.innerHTML = '<div class="dialog__head"><h2 class="dialog__title" id="prep-title">Готовим заказ</h2>' +
      '<button type="button" class="close-btn" data-close aria-label="Закрыть">' + SB.icon('close') + '</button></div>' +
      '<div class="dialog__body"><div class="prep" aria-live="polite"></div></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('[data-close]').addEventListener('click', function () { dlg.close(); });
  }

  function stepsFor(spec) {
    var kinds = (spec.layers || []).map(function (l) { return l[0]; });
    var has = function (k) { return kinds.some(function (x) { return x.indexOf(k) === 0; }); };
    var top = spec.top || [];
    var steps = ['Заказ принят'];
    if (has('espresso') || has('coldbrew') || has('americano')) steps.push('Измельчаем зёрна', 'Готовим эспрессо');
    if (has('tea')) steps.push('Завариваем чай. Тихо, чтобы никто не узнал');
    if (has('milk') || has('raf') || has('coconut')) steps.push('Взбиваем молоко');
    if (top.indexOf('ice') !== -1) steps.push('Колем лёд');
    var deco = { marshmallow: 'Украшаем маршмеллоу', cream: 'Добавляем сливки', cinnamon: 'Посыпаем корицей', shavings: 'Натираем шоколад', heart: 'Рисуем сердечко на пене', rosetta: 'Рисуем лист на пене', lavender: 'Добавляем веточку лаванды', gingerbread: 'Кладём пряник на край' };
    top.forEach(function (t) { if (deco[t] && steps.length < 7) steps.push(deco[t]); });
    steps.push('Напиток готов!');
    return steps;
  }

  function placeOrder() {
    var items = SB.cart.items();
    var total = SB.cart.total();
    var number = 'SB-' + String(Math.floor(1000 + Math.random() * 9000));
    var when = form.time.value;
    var name = form.elements['name'].value.trim();
    var first = items[0];
    var spec = specFor(first);
    var steps = stepsFor(spec);

    SB.emit('order', { items: items, total: total, number: number });
    SB.cart.clear();

    if (!dlg) buildDialog();
    var box = dlg.querySelector('.prep');
    box.innerHTML = '<div class="prep__cup"></div><ol class="prep__steps">' +
      steps.map(function (s) { return '<li class="prep__step"><i aria-hidden="true"></i><span>' + SB.fmt.esc(s) + '</span></li>'; }).join('') + '</ol>';
    dlg.querySelector('#prep-title').textContent = 'Готовим заказ ' + number;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');

    var cup = SB.cup.live(box.querySelector('.prep__cup'), spec);
    var stepEls = $$('.prep__step', box);
    var i = 0;
    var delay = SB.reducedMotion() ? 120 : 750;
    (function next() {
      if (i > 0) { stepEls[i - 1].classList.remove('is-active'); stepEls[i - 1].classList.add('is-done'); }
      if (i < stepEls.length) {
        stepEls[i].classList.add('is-active');
        i++;
        setTimeout(next, delay);
      } else {
        setTimeout(function () { showResult(box, items, total, number, when, name); }, delay);
      }
    })();
    render();
  }

  function showResult(box, items, total, number, when, name) {
    var now = new Date();
    var receipt = '<div class="receipt" role="document" aria-label="Чек заказа ' + number + '">' +
      '<p class="receipt__brand">Season Brew</p><p class="receipt__center">Павлодар, ул. Сезонная, 12</p>' +
      '<div class="receipt__sep"></div>' +
      '<div class="receipt__line"><span>Заказ</span><span>' + number + '</span></div>' +
      '<div class="receipt__line"><span>Гость</span><span>' + SB.fmt.esc(name) + '</span></div>' +
      '<div class="receipt__line"><span>Время</span><span>' + SB.fmt.time(now) + '</span></div>' +
      '<div class="receipt__line"><span>Забрать</span><span>' + SB.fmt.esc(when) + '</span></div>' +
      '<div class="receipt__sep"></div>' +
      items.map(function (it) {
        return '<div class="receipt__line"><span>' + SB.fmt.esc(it.name) + ' × ' + it.qty + '</span><span>' + SB.fmt.price(SB.cart.unitPrice(it) * it.qty) + '</span></div>';
      }).join('') +
      '<div class="receipt__sep"></div>' +
      '<div class="receipt__line receipt__total"><span>Итого</span><span>' + SB.fmt.price(total) + '</span></div>' +
      '<p class="receipt__center">Оплата: демонстрационный режим</p>' +
      '<p class="receipt__center">Спасибо, что зашли!</p></div>';
    var result = document.createElement('div');
    result.className = 'prep__result';
    result.innerHTML = receipt +
      '<div class="prep__actions"><button type="button" class="btn btn--season" data-fortune>' + SB.icon('sparkle') + 'Вытянуть предсказание</button>' +
      '<a class="btn btn--ghost" href="menu.html">Вернуться в меню</a></div>';
    box.innerHTML = '';
    box.appendChild(result);
    dlg.querySelector('#prep-title').textContent = 'Заказ ' + number + ' готов';
    result.querySelector('[data-fortune]').focus();
    result.querySelector('[data-fortune]').addEventListener('click', function (e) {
      var f = SB.data.fortunes[Math.floor(Math.random() * SB.data.fortunes.length)];
      var slip = document.createElement('p');
      slip.className = 'slip';
      slip.textContent = f;
      e.currentTarget.replaceWith(slip);
    });
  }

  /* В режиме ?figma пустую корзину показываем с примером заказа, чтобы в макете было видно её дизайн */
  if (SB.capture && !SB.cart.count()) {
    ['w1', 'w3', 'c3'].forEach(function (id) { SB.cart.add(SB.data.byId(id), { silent: true }); });
  }

  render();
  SB.on('cart', function (d) { if (d.type !== 'clear') render(); });
  SB.on('change', render);
  window.addEventListener('storage', function (e) { if (e.key === 'sb:cart') render(); });
})();
