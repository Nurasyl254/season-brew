/* ==========================================================================
   Season Brew — контакты
   Подсветка сегодняшнего дня в часах работы, статус «открыто/закрыто»
   и форма обратной связи с проверкой каждого поля.
   ========================================================================== */
(function () {
  'use strict';
  var SB = window.SB;
  var $ = SB.$, $$ = SB.$$;

  /* ---------------- Часы работы ---------------- */
  var HOURS = { 0: [9, 23], 1: [8, 23], 2: [8, 23], 3: [8, 23], 4: [8, 23], 5: [8, 24], 6: [9, 24] };
  function renderHours() {
    var now = new Date();
    var day = now.getDay();
    $$('[data-day]').forEach(function (tr) { tr.classList.toggle('is-today', Number(tr.getAttribute('data-day')) === day); });
    var h = now.getHours() + now.getMinutes() / 60;
    var today = HOURS[day];
    var status = $('[data-open-status]');
    if (h >= today[0] && h < today[1]) {
      status.textContent = 'Сейчас открыто, закроемся в ' + (today[1] === 24 ? '00:00' : today[1] + ':00') + '.';
    } else {
      var next = h < today[0] ? today : HOURS[(day + 1) % 7];
      status.textContent = 'Сейчас закрыто. Откроемся ' + (h < today[0] ? 'сегодня' : 'завтра') + ' в ' + next[0] + ':00.';
    }
  }
  renderHours();
  setInterval(renderHours, 60000);

  /* ---------------- Форма обратной связи ---------------- */
  var form = $('[data-feedback]');
  if (!form) return;
  var original = form.innerHTML;
  var MAX = 500;

  var CHECKS = {
    name: function () {
      var v = form.elements['name'].value.trim();
      if (!v) return 'Напишите, как к вам обращаться.';
      if (v.length < 2) return 'Имя слишком короткое: нужно хотя бы две буквы.';
      if (!/^[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$/.test(v)) return 'В имени могут быть только буквы, пробел и дефис.';
      return '';
    },
    email: function () {
      var v = form.email.value.trim();
      if (!v) return 'Укажите почту: на неё придёт ответ.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'Проверьте адрес: он должен выглядеть как name@example.com.';
      return '';
    },
    phone: function () {
      var digits = form.phone.value.replace(/\D/g, '');
      if (!digits) return '';
      if (digits.length !== 11) return 'В номере должно быть 11 цифр. Можно оставить поле пустым.';
      return '';
    },
    topic: function () { return form.topic.value ? '' : 'Выберите тему, чтобы письмо попало к нужному человеку.'; },
    message: function () {
      var v = form.message.value.trim();
      if (!v) return 'Напишите сообщение.';
      if (v.length < 10) return 'Слишком коротко: нужно хотя бы 10 символов.';
      if (v.length > MAX) return 'Слишком длинно: сократите до ' + MAX + ' символов.';
      return '';
    }
  };

  function check(name, show) {
    var msg = CHECKS[name]();
    if (show) {
      var field = form.querySelector('[data-field="' + name + '"]');
      var hasValue = !!form.elements[name].value.trim();
      field.classList.toggle('is-invalid', !!msg);
      field.classList.toggle('is-valid', !msg && hasValue);
      field.querySelector('.field__error span').textContent = msg;
      form.elements[name].setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    return !msg;
  }

  function counter() {
    var n = form.message.value.length;
    var c = $('[data-counter]', form);
    c.textContent = n + ' из ' + MAX;
    c.classList.toggle('is-over', n > MAX);
  }

  function bind() {
    SB.maskPhone(form.phone);
    Object.keys(CHECKS).forEach(function (n) {
      var el = form.elements[n];
      el.addEventListener('blur', function (e) {
        /* если фокус ушёл на кнопку отправки, проверку сделает отправка — иначе кнопка сдвинется под курсором */
        if (e.relatedTarget && e.relatedTarget.type === 'submit') return;
        setTimeout(function () { if (el.isConnected && (el.value.trim() || n === 'topic')) check(n, true); }, 150);
      });
      el.addEventListener('input', function () {
        if (form.querySelector('[data-field="' + n + '"]').classList.contains('is-invalid')) check(n, true);
        if (n === 'message') counter();
      });
      el.addEventListener('change', function () { if (n === 'topic') check(n, true); });
    });
  }
  bind();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    var ok = Object.keys(CHECKS).reduce(function (acc, n) {
      var good = check(n, true);
      if (!good && !first) first = form.elements[n];
      return acc && good;
    }, true);
    if (!ok) { first.focus(); return; }

    var name = form.elements['name'].value.trim();
    var topic = form.topic.value;
    form.innerHTML = '<div class="feedback__success" role="status">' +
      '<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M28 48 h56 v22 a22 22 0 0 1 -22 22 h-12 a22 22 0 0 1 -22 -22 Z" fill="var(--season-soft)" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M84 54 h5 a9 9 0 0 1 0 18 h-5" fill="none" stroke="currentColor" stroke-width="4"/>' +
      '<path d="M44 66 l10 10 l20 -22" fill="none" stroke="var(--season-ink)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:60;stroke-dashoffset:60;animation:draw .6s .2s ease forwards"/></svg>' +
      '<h2 class="h3">Спасибо, ' + SB.fmt.esc(name) + '!</h2>' +
      '<p class="muted">Тема: ' + SB.fmt.esc(topic) + '. В настоящей кофейне бариста ответил бы в течение дня. Сайт учебный, поэтому сообщение никуда не ушло.</p>' +
      '<button type="button" class="btn btn--ghost" data-again>Написать ещё</button></div>';
    if (SB.barista) SB.barista.say('Письмо получил! Ну, почти. Сайт-то учебный.');
    $('[data-again]', form).addEventListener('click', function () {
      form.innerHTML = original;
      bind();
      form.elements['name'].focus();
    });
  });
})();
