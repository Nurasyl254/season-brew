/* ==========================================================================
   Season Brew — игровой экран загрузки
   Вместо полосы загрузки чашка наполняется кофе, появляются сезонные
   ингредиенты, а снизу меняются шуточные фразы. Иногда выпадает редкая.
   Показывается один раз за сессию.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var loader = document.getElementById('loader');
  if (!loader) return;

  var html = document.documentElement;
  if (html.classList.contains('is-returning')) { loader.remove(); return; }

  try { sessionStorage.setItem('sb:intro', '1'); } catch (e) { /* ignore */ }

  var st = SB.season.state();
  var P = SB.data.phrases;
  var pool = P.common.concat(P[st.season] || [], P[st.season] || []);
  var phraseEl = loader.querySelector('.loader__phrase');
  var used = {};
  var started = Date.now();
  var timer;

  function nextPhrase() {
    var rare = Math.random() < 0.05;
    var text;
    if (rare) text = P.rare[Math.floor(Math.random() * P.rare.length)];
    else {
      var tries = 0;
      do { text = pool[Math.floor(Math.random() * pool.length)]; tries++; } while (used[text] && tries < 10);
    }
    used[text] = true;
    phraseEl.classList.toggle('is-rare', rare);
    phraseEl.innerHTML = '<span>' + SB.fmt.esc(text) + '</span>';
  }

  /* Сезонные ингредиенты падают в чашку */
  function addIngredients() {
    var g = loader.querySelector('.loader__extra');
    if (!g) return;
    var key = st.holiday === 'halloween' ? 'autumn' : st.season;
    var shapes = {
      winter: '<rect x="52" y="40" width="16" height="13" rx="4" fill="#fff" stroke="currentColor" stroke-width="2.5"/><rect x="74" y="36" width="16" height="13" rx="4" fill="#fbe3ea" stroke="currentColor" stroke-width="2.5"/><rect x="92" y="42" width="15" height="12" rx="4" fill="#fff" stroke="currentColor" stroke-width="2.5"/>',
      spring: '<ellipse cx="60" cy="46" rx="7" ry="4" fill="#f2a3b9"/><ellipse cx="80" cy="42" rx="7" ry="4" fill="#f7c1d0" transform="rotate(30 80 42)"/><ellipse cx="98" cy="47" rx="7" ry="4" fill="#f2a3b9" transform="rotate(-20 98 47)"/>',
      summer: '<rect x="54" y="40" width="20" height="18" rx="4" fill="#e9f6fb" stroke="currentColor" stroke-width="2.5" transform="rotate(-12 64 49)"/><rect x="82" y="38" width="20" height="18" rx="4" fill="#e9f6fb" stroke="currentColor" stroke-width="2.5" transform="rotate(14 92 47)"/>',
      autumn: '<rect x="86" y="12" width="9" height="46" rx="3" fill="#9a5528" stroke="currentColor" stroke-width="2.5" transform="rotate(20 90 35)"/><circle cx="58" cy="47" r="2" fill="#8b4a24"/><circle cx="66" cy="44" r="2" fill="#8b4a24"/><circle cx="72" cy="48" r="2" fill="#8b4a24"/>'
    };
    g.innerHTML = shapes[key] || '';
    g.style.animation = 'pop-in .5s cubic-bezier(.34,1.56,.64,1) both';
  }

  function done() {
    clearInterval(timer);
    if (loader.classList.contains('is-done')) return;
    loader.classList.add('is-done');
    loader.setAttribute('aria-hidden', 'true');
    SB.emit('loaded');
    setTimeout(function () { loader.remove(); }, 650);
    window.removeEventListener('keydown', done);
  }

  nextPhrase();
  timer = setInterval(nextPhrase, 640);
  setTimeout(addIngredients, 1500);

  var minTime = SB.reducedMotion() ? 400 : 2500;
  function finish() {
    var wait = Math.max(0, minTime - (Date.now() - started));
    setTimeout(done, wait);
  }
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish);
  setTimeout(done, 4500); /* на случай медленной сети */

  loader.addEventListener('click', done);
  window.addEventListener('keydown', done);
})();
