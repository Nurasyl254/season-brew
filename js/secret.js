/* ==========================================================================
   Season Brew — секретное меню
   Открывается пятью быстрыми нажатиями на логотип или если набрать
   на клавиатуре слово brew. Сначала бариста подозрительно смотрит на вас…
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var dlg;

  function card(d) {
    return '<li class="secret-item">' +
      '<div class="secret-item__cup">' + SB.cup.svg(d, { static: true, labels: false }) + '</div>' +
      '<div class="secret-item__text"><h3 class="secret-item__name">' + SB.fmt.esc(d.name) + '</h3>' +
      '<p class="secret-item__desc">' + SB.fmt.esc(d.desc) + '</p></div>' +
      '<div class="secret-item__buy"><span class="price">' + SB.fmt.price(d.price) + '</span>' +
      '<button type="button" class="btn btn--small" data-add="' + d.id + '">' + SB.icon('plus') + 'В заказ</button></div></li>';
  }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'dialog dialog--secret';
    dlg.setAttribute('aria-labelledby', 'secret-title');
    dlg.innerHTML =
      '<div class="dialog__head"><h2 class="dialog__title" id="secret-title">Секретное меню</h2>' +
      '<button type="button" class="close-btn" data-close aria-label="Закрыть">' + SB.icon('close') + '</button></div>' +
      '<div class="dialog__body">' +
      '<div class="secret-intro"><p class="secret-intro__note">Бариста подозрительно смотрит на вас.</p>' +
      '<p class="secret-intro__line">— Так вы знаете о секретном меню?</p>' +
      '<div class="secret-intro__actions"><button type="button" class="btn btn--season" data-know>Знаю</button>' +
      '<button type="button" class="btn btn--ghost" data-close>Я просто мимо проходил</button></div></div>' +
      '<div class="secret-list" hidden><p class="muted">Только для своих. Этих напитков нет в обычном меню, и мы их не рекламируем.</p>' +
      '<ul class="secret-items">' + SB.data.secret.map(card).join('') + '</ul></div></div>';
    document.body.appendChild(dlg);

    SB.$$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { dlg.close(); }); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    SB.$('[data-know]', dlg).addEventListener('click', function () {
      SB.$('.secret-intro', dlg).hidden = true;
      var list = SB.$('.secret-list', dlg);
      list.hidden = false;
      list.style.animation = 'rise-in .45s var(--ease) both';
      SB.emit('secret-open');
    });
    dlg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (!b) return;
      var d = SB.data.byId(b.getAttribute('data-add'));
      SB.cart.add(d, { from: b });
    });
  }

  function open() {
    if (!dlg) build();
    SB.$('.secret-intro', dlg).hidden = false;
    SB.$('.secret-list', dlg).hidden = true;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  SB.openSecret = open;

  function init() {
    /* пять нажатий на логотип; одиночное нажатие по-прежнему ведёт на главную */
    SB.$$('.site-header .logo').forEach(function (logo) {
      var clicks = 0, timer;
      logo.addEventListener('click', function (e) {
        e.preventDefault();
        clicks++;
        clearTimeout(timer);
        if (clicks >= 5) { clicks = 0; open(); return; }
        timer = setTimeout(function () {
          var n = clicks; clicks = 0;
          if (n >= 1) {
            if (document.body.getAttribute('data-page') === 'home') window.scrollTo({ top: 0, behavior: SB.reducedMotion() ? 'auto' : 'smooth' });
            else window.location.href = logo.getAttribute('href');
          }
        }, 420);
      });
    });

    /* слово brew, набранное на клавиатуре */
    var typed = '';
    document.addEventListener('keydown', function (e) {
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (!e.key || e.key.length !== 1) return;
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === 'brew' || typed === 'икуц') { typed = ''; open(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
