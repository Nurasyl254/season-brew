/* ==========================================================================
   Season Brew — живое окно кофейни
   За окном меняется мир: сезон, праздник и время суток (небо, солнце
   или луна, деревья, город, фонарь). Иногда происходят редкие события:
   проходит кот, падает звезда, пролетают птицы. Параллакс от движения мыши.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var instances = 0;

  /* ---------------- Цвета ---------------- */
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function mix(a, b, t) {
    var A = hex(a), B = hex(b);
    return '#' + [0, 1, 2].map(function (i) { return ('0' + Math.round(A[i] + (B[i] - A[i]) * t).toString(16)).slice(-2); }).join('');
  }
  function seeded(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  var DARK = { morning: 0.08, day: 0, evening: 0.3, night: 0.62 };
  var NIGHT = '#0d1630';

  function skyColors(season, time) {
    var sky = {
      morning: ['#9fc4e6', '#f6c9ab', '#fde4c2'],
      day: ['#6fb1e6', '#a8d4f2', '#e2f2fb'],
      evening: ['#3c4f8f', '#d77d7d', '#f7b56c'],
      night: ['#0a1330', '#18275a', '#2c3f73']
    }[time];
    if (season === 'winter' && time === 'day') sky = ['#8db3d9', '#c3d9ee', '#eef5fb'];
    if (season === 'autumn' && time === 'day') sky = ['#8ea3b4', '#b9c7d1', '#e3e7e6'];
    if (season === 'autumn' && time === 'morning') sky = ['#9aaab6', '#d9c0ae', '#efdcc6'];
    return sky;
  }

  var LAND = {
    winter: { far: '#d8e4ef', city: '#a6b6c7', near: '#f4f8fc', tree: '#2f5d4f', crown: ['#2f5d4f', '#3a6b5b', '#285043'], trunk: '#5b4434' },
    spring: { far: '#a9cf8f', city: '#a9b8c5', near: '#8cc472', tree: '#6aa956', crown: ['#79b862', '#8fc777', '#6aa956'], trunk: '#6b4a33' },
    summer: { far: '#76b062', city: '#9fb0bf', near: '#5ea64e', tree: '#3f8a45', crown: ['#3f8a45', '#4f9c50', '#357a3c'], trunk: '#6b4a33' },
    autumn: { far: '#c9a35d', city: '#a7aeb5', near: '#b0874e', tree: '#d9772b', crown: ['#d9772b', '#c9472a', '#e8a33a'], trunk: '#5e3f2c' }
  };

  var OPENING = 'M70 470 V250 A330 220 0 0 1 730 250 V470 Z';

  /* ---------------- Деревья ---------------- */
  function pine(x, base, h, color, snow) {
    var s = '<rect x="' + (x - 4) + '" y="' + (base - 14) + '" width="8" height="14" fill="#4b3a2c"/>';
    for (var i = 0; i < 3; i++) {
      var y = base - 10 - i * h * 0.27;
      var w = h * (0.42 - i * 0.1);
      s += '<path d="M' + (x - w) + ' ' + y + ' L' + x + ' ' + (y - h * 0.42) + ' L' + (x + w) + ' ' + y + ' Z" fill="' + color + '"/>';
      if (snow) s += '<path d="M' + (x - w * 0.55) + ' ' + (y - h * 0.18) + ' L' + x + ' ' + (y - h * 0.42) + ' L' + (x + w * 0.55) + ' ' + (y - h * 0.18) + ' Q' + x + ' ' + (y - h * 0.24) + ' ' + (x - w * 0.55) + ' ' + (y - h * 0.18) + ' Z" fill="#fbfdff"/>';
    }
    return s;
  }

  function roundTree(x, base, r, crown, trunk, extra, seed) {
    var s = '<path d="M' + (x - 5) + ' ' + base + ' L' + (x - 3) + ' ' + (base - r * 1.4) + ' L' + (x + 3) + ' ' + (base - r * 1.4) + ' L' + (x + 5) + ' ' + base + ' Z" fill="' + trunk + '"/>';
    var cy = base - r * 1.55;
    s += '<circle cx="' + (x - r * 0.55) + '" cy="' + (cy + r * 0.25) + '" r="' + (r * 0.75) + '" fill="' + crown[1] + '"/>';
    s += '<circle cx="' + (x + r * 0.55) + '" cy="' + (cy + r * 0.3) + '" r="' + (r * 0.7) + '" fill="' + crown[2] + '"/>';
    s += '<circle cx="' + x + '" cy="' + (cy - r * 0.2) + '" r="' + (r * 0.85) + '" fill="' + crown[0] + '"/>';
    if (extra) {
      for (var i = 0; i < 16; i++) {
        var a = seeded(seed + i) * Math.PI * 2, d = seeded(seed + i + 40) * r * 1.1;
        s += '<circle cx="' + (x + Math.cos(a) * d).toFixed(1) + '" cy="' + (cy + Math.sin(a) * d * 0.8).toFixed(1) + '" r="' + (2 + seeded(seed + i + 9) * 2.5).toFixed(1) + '" fill="' + extra[i % extra.length] + '"/>';
      }
    }
    return s;
  }

  function bareTree(x, base, h, color, snow) {
    var s = '<path d="M' + x + ' ' + base + ' L' + x + ' ' + (base - h) +
      ' M' + x + ' ' + (base - h * 0.45) + ' L' + (x - h * 0.28) + ' ' + (base - h * 0.78) +
      ' M' + x + ' ' + (base - h * 0.6) + ' L' + (x + h * 0.3) + ' ' + (base - h * 0.9) +
      ' M' + (x - h * 0.15) + ' ' + (base - h * 0.62) + ' L' + (x - h * 0.3) + ' ' + (base - h * 0.62) +
      ' M' + (x + h * 0.16) + ' ' + (base - h * 0.75) + ' L' + (x + h * 0.32) + ' ' + (base - h * 0.7) +
      '" stroke="' + color + '" stroke-width="5" stroke-linecap="round" fill="none"/>';
    if (snow) s += '<path d="M' + (x - h * 0.28) + ' ' + (base - h * 0.8) + ' l10 4 M' + (x + h * 0.3) + ' ' + (base - h * 0.92) + ' l-10 5" stroke="#fff" stroke-width="4" stroke-linecap="round"/>';
    return s;
  }

  /* ---------------- Мир за окном ---------------- */
  function outside(st, p) {
    var season = st.season, time = st.time;
    var dark = DARK[time];
    var land = LAND[season];
    var sky = skyColors(season, time);
    var d = function (c, extra) { return mix(c, NIGHT, Math.min(0.85, dark + (extra || 0))); };
    var s = '<defs>' +
      '<linearGradient id="' + p + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".6" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient>' +
      '<radialGradient id="' + p + 'glow"><stop offset="0" stop-color="#fff6d8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + p + 'lamp"><stop offset="0" stop-color="#ffd98a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + p + 'clip"><path d="' + OPENING + '"/></clipPath></defs>';
    s += '<g clip-path="url(#' + p + 'clip)">';
    s += '<rect x="0" y="0" width="800" height="480" fill="url(#' + p + 'sky)"/>';

    /* звёзды */
    if (time === 'night' || time === 'evening') {
      s += '<g fill="#fff">';
      for (var i = 0; i < 80; i++) {
        var sx = 70 + seeded(i) * 660, sy = 30 + seeded(i + 100) * 260;
        var r = (0.6 + seeded(i + 200) * 1.4).toFixed(1);
        s += '<circle cx="' + sx.toFixed(0) + '" cy="' + sy.toFixed(0) + '" r="' + r + '" opacity="' + (time === 'night' ? 1 : 0.4) + '" style="animation: twinkle ' + (2 + seeded(i + 300) * 4).toFixed(1) + 's ease-in-out ' + (-seeded(i + 400) * 5).toFixed(1) + 's infinite"/>';
      }
      s += '</g>';
    }

    /* солнце или луна */
    s += '<g data-depth="2">';
    if (time === 'night') {
      s += '<circle cx="600" cy="120" r="70" fill="url(#' + p + 'glow)" opacity=".5"/>' +
        '<circle cx="600" cy="120" r="30" fill="#f4f1e0"/><circle cx="614" cy="110" r="27" fill="' + sky[0] + '"/>';
    } else if (time === 'morning') {
      s += '<circle cx="230" cy="330" r="110" fill="url(#' + p + 'glow)"/><circle cx="230" cy="330" r="34" fill="#ffd98a"/>';
    } else if (time === 'evening') {
      s += '<circle cx="590" cy="350" r="130" fill="url(#' + p + 'glow)" opacity=".8"/><circle cx="590" cy="350" r="44" fill="#ff9f5c"/>';
    } else {
      s += '<circle cx="590" cy="120" r="110" fill="url(#' + p + 'glow)"/><circle cx="590" cy="120" r="34" fill="#fff3c4"/>';
    }
    s += '</g>';

    /* облака */
    var cloud = time === 'night' ? '#46557c' : time === 'evening' ? '#f3b9a6' : time === 'morning' ? '#fde9de' : '#ffffff';
    var cloudOp = time === 'night' ? 0.5 : season === 'autumn' ? 0.95 : 0.85;
    var clouds = season === 'autumn' ? [[180, 120, 1.3], [430, 90, 1.5], [640, 150, 1.2], [300, 190, 1]] : [[200, 130, 1], [470, 90, 0.8], [660, 180, 0.9]];
    s += '<g fill="' + (season === 'autumn' && time !== 'night' ? mix(cloud, '#9aa6b0', 0.45) : cloud) + '" opacity="' + cloudOp + '">';
    clouds.forEach(function (c, k) {
      s += '<g style="animation: drift ' + (38 + k * 9) + 's ease-in-out ' + (-k * 7) + 's infinite alternate"><g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + c[2] + ')">' +
        '<ellipse cx="0" cy="0" rx="46" ry="16"/><ellipse cx="-22" cy="-6" rx="24" ry="16"/><ellipse cx="14" cy="-14" rx="28" ry="20"/></g></g>';
    });
    s += '</g>';

    /* дальние холмы и город */
    s += '<g data-depth="4">';
    s += '<path d="M-40 372 C120 330 260 360 400 342 C540 322 680 352 840 330 V480 H-40 Z" fill="' + d(land.far) + '"/>';
    var bx = -30, b = 0;
    var lit = time === 'night' ? 0.55 : time === 'evening' ? 0.35 : 0;
    while (bx < 830) {
      var bw = 34 + Math.round(seeded(b + 7) * 50), bh = 40 + Math.round(seeded(b + 13) * 80);
      var top = 412 - bh;
      s += '<rect x="' + bx + '" y="' + top + '" width="' + bw + '" height="' + (bh + 20) + '" fill="' + d(land.city, 0.05) + '"/>';
      if (season === 'winter') s += '<rect x="' + bx + '" y="' + (top - 3) + '" width="' + bw + '" height="5" rx="2" fill="' + d('#ffffff') + '"/>';
      for (var wy = top + 10; wy < 400; wy += 14) {
        for (var wx = bx + 6; wx < bx + bw - 6; wx += 11) {
          var on = seeded(wx * 3 + wy) < lit;
          if (on) s += '<rect x="' + wx + '" y="' + wy + '" width="5" height="6" fill="#ffd77a"/>';
          else if (time === 'day' || time === 'morning') s += '<rect x="' + wx + '" y="' + wy + '" width="5" height="6" fill="#dfeaf3" opacity=".55"/>';
        }
      }
      bx += bw + 4 + Math.round(seeded(b + 21) * 10);
      b++;
    }
    s += '</g>';

    /* деревья, фонарь */
    s += '<g data-depth="9">';
    var trunk = d(land.trunk);
    var crown = land.crown.map(function (c) { return d(c); });
    if (season === 'winter') {
      s += pine(130, 446, 120, d(land.tree), true) + bareTree(270, 448, 110, d('#5b4434'), true) + pine(540, 446, 100, d(land.tree, 0.04), true) + pine(690, 448, 140, d(land.tree), true);
    } else if (season === 'spring') {
      var bloom = [d('#f7b6c8'), d('#ffffff'), d('#f3a5bd')];
      s += roundTree(140, 448, 44, crown, trunk, bloom, 3) + roundTree(290, 448, 34, crown, trunk, bloom, 7) + roundTree(540, 448, 40, crown, trunk, bloom, 11) + roundTree(690, 448, 50, crown, trunk, bloom, 15);
    } else if (season === 'summer') {
      s += roundTree(140, 448, 46, crown, trunk, null, 3) + roundTree(290, 448, 36, crown, trunk, null, 7) + roundTree(540, 448, 42, crown, trunk, null, 11) + roundTree(690, 448, 52, crown, trunk, null, 15);
    } else {
      var leaves = [d('#e8a33a'), d('#c9472a'), d('#f0c05a')];
      s += roundTree(140, 448, 44, crown, trunk, leaves, 3) + bareTree(290, 448, 100, trunk, false) + roundTree(540, 448, 40, [crown[1], crown[0], crown[2]], trunk, leaves, 11) + roundTree(690, 448, 50, crown, trunk, leaves, 15);
    }
    /* фонарь */
    var lampOn = time === 'evening' || time === 'night';
    s += '<g><rect x="413" y="330" width="6" height="140" fill="' + d('#2b3a35') + '"/><path d="M404 330 h24 l-4 -18 h-16 Z" fill="' + d('#2b3a35') + '"/>' +
      '<rect x="409" y="314" width="14" height="14" rx="3" fill="' + (lampOn ? '#ffe39a' : d('#d6dde0')) + '"/>';
    if (lampOn) s += '<circle cx="416" cy="322" r="60" fill="url(#' + p + 'lamp)" style="animation: glow-pulse 4s ease-in-out infinite"/>';
    s += '</g></g>';

    /* земля */
    s += '<g data-depth="14">';
    s += '<path d="M-40 440 C150 425 300 446 420 432 C560 420 700 442 840 428 V490 H-40 Z" fill="' + d(land.near) + '"/>';
    if (season === 'winter') s += '<path d="M60 452 q40 -14 80 0 M480 446 q50 -16 100 0" stroke="' + d('#dbe7f2') + '" stroke-width="6" fill="none" stroke-linecap="round"/>';
    if (season === 'spring') for (var f = 0; f < 26; f++) s += '<circle cx="' + (60 + seeded(f + 50) * 680).toFixed(0) + '" cy="' + (444 + seeded(f + 70) * 22).toFixed(0) + '" r="2.6" fill="' + d(['#ffffff', '#f7b6c8', '#f4d35e'][f % 3]) + '"/>';
    if (season === 'summer') for (var g = 0; g < 18; g++) { var gx = 70 + seeded(g + 30) * 660; s += '<path d="M' + gx.toFixed(0) + ' 458 l-3 -9 M' + gx.toFixed(0) + ' 458 l3 -10 M' + gx.toFixed(0) + ' 458 l0 -11" stroke="' + d('#3f8a45') + '" stroke-width="2" stroke-linecap="round"/>'; }
    if (season === 'autumn') s += '<ellipse cx="230" cy="458" rx="54" ry="6" fill="' + d('#93a7b6') + '" opacity=".8"/><ellipse cx="600" cy="454" rx="40" ry="5" fill="' + d('#93a7b6') + '" opacity=".8"/>';
    s += '<g class="scene__events"></g>';
    s += '</g>';
    s += '</g>';
    return s;
  }

  /* ---------------- Рама, подоконник, украшения ---------------- */
  function frame(st, p, drink) {
    var season = st.season, time = st.time, holiday = st.holiday;
    var evening = time === 'evening' || time === 'night';
    var s = '<defs><radialGradient id="' + p + 'warm"><stop offset="0" stop-color="#ffc56b" stop-opacity=".55"/><stop offset="1" stop-color="#ffc56b" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + p + 'frost" cx="0" cy="1" r="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".15"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + p + 'frost2" cx="1" cy="1" r="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".55" stop-color="#ffffff" stop-opacity=".15"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + p + 'glass"><path d="' + OPENING + '"/></clipPath></defs>';

    /* эффекты на стекле */
    s += '<g clip-path="url(#' + p + 'glass)">';
    s += '<path d="M120 470 L300 250 M170 470 L330 280 M470 470 L640 260 M520 470 L660 300" stroke="#fff" stroke-opacity=".12" stroke-width="16"/>';
    if (season === 'winter') {
      s += '<rect x="70" y="330" width="200" height="140" fill="url(#' + p + 'frost)"/><rect x="530" y="330" width="200" height="140" fill="url(#' + p + 'frost2)"/>';
      s += '<path d="M78 460 l30 -30 M92 466 l20 -46 M80 440 l40 -10 M720 460 l-30 -30 M706 466 l-20 -46" stroke="#fff" stroke-opacity=".7" stroke-width="1.5"/>';
    }
    if (season === 'autumn' && holiday !== 'halloween') {
      for (var i = 0; i < 9; i++) {
        var x = 100 + seeded(i + 3) * 600, y = 260 + seeded(i + 8) * 60;
        s += '<g style="animation: drip ' + (5 + seeded(i) * 4).toFixed(1) + 's linear ' + (-seeded(i + 1) * 8).toFixed(1) + 's infinite"><ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="3" ry="4" fill="#fff" fill-opacity=".55"/><path d="M' + x.toFixed(0) + ' ' + (y - 4).toFixed(0) + ' v-18" stroke="#fff" stroke-opacity=".25" stroke-width="2"/></g>';
      }
    }
    s += '</g>';

    /* рама */
    s += '<path d="' + OPENING + '" fill="none" stroke="#173229" stroke-width="28" stroke-linejoin="round"/>';
    s += '<path d="' + OPENING + '" fill="none" stroke="#2f5a4b" stroke-width="3" transform="translate(0 0)" stroke-linejoin="round" opacity=".9"/>';
    s += '<rect x="393" y="30" width="14" height="440" fill="#173229"/>';
    s += '<rect x="70" y="244" width="660" height="12" fill="#173229"/>';
    s += '<path d="M400 250 L633 94 M400 250 L167 94" stroke="#173229" stroke-width="9"/>';
    s += '<circle cx="400" cy="250" r="12" fill="#c8963e"/>';

    /* праздничные украшения */
    if (holiday === 'newyear' || (season === 'winter' && !holiday && time === 'night')) {
      var colors = ['#ffd25e', '#e0447a', '#5fd0cf', '#7bd389', '#ff9f5c'];
      s += '<path d="M90 268 Q245 330 400 268 Q555 330 710 268" fill="none" stroke="#1d2b26" stroke-width="2"/>';
      for (var k = 0; k < 15; k++) {
        var t = k / 14;
        var bx = 90 + 620 * t;
        var half = t < 0.5 ? t * 2 : (t - 0.5) * 2;
        var by = 268 + Math.sin(half * Math.PI) * 31;
        var c = colors[k % colors.length];
        s += '<g style="color:' + c + ';animation: bulb ' + (1.2 + (k % 3) * 0.4) + 's ease-in-out ' + (k * 0.17).toFixed(2) + 's infinite"><ellipse cx="' + bx.toFixed(0) + '" cy="' + (by + 7).toFixed(0) + '" rx="5" ry="7" fill="currentColor"/></g>';
      }
    }
    if (holiday === 'halloween') {
      s += '<g stroke="#e9e9e9" stroke-opacity=".7" fill="none" stroke-width="1.3"><path d="M84 258 L170 258 M84 258 L84 340 M84 258 L150 320 M84 258 L120 340 M84 258 L170 296"/>' +
        '<path d="M100 258 Q102 276 84 276 M120 258 Q124 294 84 296 M146 258 Q150 312 84 316"/></g>';
    }
    if (holiday === 'birthday' || holiday === 'nauryz' || holiday === 'valentine') {
      var flags = holiday === 'birthday' ? ['#7a5ae0', '#ffd25e', '#e0447a', '#1f9a9a'] : holiday === 'nauryz' ? ['#1f9a9a', '#f0d27a'] : ['#db4b77', '#f8c8d6'];
      s += '<path d="M90 262 Q400 312 710 262" fill="none" stroke="#1d2b26" stroke-width="2"/>';
      for (var q = 0; q < 12; q++) {
        var tx = 110 + q * 53;
        var ty = 262 + Math.sin((tx - 90) / 620 * Math.PI) * 25;
        if (holiday === 'valentine') s += '<path d="M' + tx + ' ' + (ty + 18) + ' c-8 -5 -12 -10 -8 -14 c3 -3 7 -1 8 2 c1 -3 5 -5 8 -2 c4 4 0 9 -8 14 Z" fill="' + flags[q % 2] + '"/>';
        else s += '<path d="M' + (tx - 11) + ' ' + ty + ' L' + (tx + 11) + ' ' + ty + ' L' + tx + ' ' + (ty + 24) + ' Z" fill="' + flags[q % flags.length] + '"/>';
      }
    }

    /* подоконник */
    s += '<rect x="34" y="468" width="732" height="22" rx="6" fill="#9b6a46"/><rect x="34" y="468" width="732" height="5" rx="2.5" fill="#b98560"/>' +
      '<rect x="44" y="490" width="712" height="12" fill="#7a5034"/>';
    if (evening) s += '<ellipse cx="300" cy="470" rx="240" ry="60" fill="url(#' + p + 'warm)"/>';

    /* горшок с сезонным растением */
    s += sillPlant(holiday || season, evening);

    /* свеча вечером */
    if (evening) {
      s += '<g><rect x="292" y="430" width="18" height="40" rx="3" fill="#fbf3e2" stroke="#2b1b14" stroke-width="2"/>' +
        '<path d="M301 430 v-6" stroke="#2b1b14" stroke-width="2"/>' +
        '<path class="scene__flame" d="M301 404 C308 414 307 424 301 426 C295 424 294 414 301 404 Z" fill="#ffc24a"/>' +
        '<circle cx="301" cy="416" r="26" fill="url(#' + p + 'warm)"/></g>';
    }

    /* кофе дня на подоконнике */
    if (drink) {
      var cup = SB.cup.svg(drink, { static: true, labels: false, label: 'Кофе дня: ' + drink.name });
      s += cup.replace('<svg ', '<svg x="520" y="352" width="116" height="128" ');
    }
    return s;
  }

  function sillPlant(key, evening) {
    var pot = '<path d="M150 470 L144 430 H196 L190 470 Z" fill="#f2efe8" stroke="#2b1b14" stroke-width="2"/><rect x="140" y="424" width="60" height="10" rx="3" fill="#e6e1d6" stroke="#2b1b14" stroke-width="2"/>';
    switch (key) {
      case 'winter':
        return pot + '<path d="M170 424 V370 M170 400 l-22 -12 M170 392 l22 -14 M170 382 l-16 -10 M170 376 l14 -10" stroke="#2f5d4f" stroke-width="5" stroke-linecap="round"/><circle cx="160" cy="396" r="4" fill="#c8323b"/><circle cx="182" cy="386" r="4" fill="#c8323b"/>';
      case 'newyear':
        return '<path d="M170 350 L198 400 H186 L204 432 H136 L154 400 H142 Z" fill="#2f5d4f" stroke="#2b1b14" stroke-width="2"/><rect x="164" y="432" width="12" height="16" fill="#6b4a33"/>' + pot.replace('M150 470 L144 430 H196 L190 470 Z', 'M150 470 L144 446 H196 L190 470 Z').replace('y="424"', 'y="440"') +
          '<path d="M170 344 l3 6 6 1 -4.5 4 1 6 -5.5 -3 -5.5 3 1 -6 -4.5 -4 6 -1 Z" fill="#ffd25e"/>' +
          '<circle cx="160" cy="388" r="3.5" fill="#ffd25e"/><circle cx="182" cy="398" r="3.5" fill="#e0447a"/><circle cx="168" cy="414" r="3.5" fill="#5fd0cf"/><circle cx="188" cy="420" r="3.5" fill="#ffd25e"/>';
      case 'spring':
      case 'nauryz':
        return pot + '<path d="M162 424 C160 400 158 390 156 376 M178 424 C180 404 184 392 188 380 M170 424 V384" stroke="#4f8a4f" stroke-width="3" fill="none"/>' +
          '<path d="M150 378 q6 -14 12 0 q-6 8 -12 0 Z" fill="#e66f93"/><path d="M182 382 q6 -14 12 0 q-6 8 -12 0 Z" fill="#f4c45a"/><path d="M164 386 q6 -14 12 0 q-6 8 -12 0 Z" fill="#b99be0"/>';
      case 'summer':
        return pot + '<path d="M170 424 V360" stroke="#4f8a4f" stroke-width="4"/><path d="M170 400 q-18 -4 -20 -16 q16 2 20 16 Z M170 392 q18 -6 22 -18 q-18 2 -22 18 Z" fill="#59b884"/>' +
          '<g transform="translate(170 352)"><circle r="16" fill="#f4c45a"/><circle r="8" fill="#6b4a33"/></g>';
      case 'autumn':
      case 'birthday':
        if (key === 'birthday') {
          return '<path d="M146 470 L150 440 H190 L194 470 Z" fill="#f6d7e0" stroke="#2b1b14" stroke-width="2"/><path d="M144 440 C144 420 196 420 196 440 Z" fill="#fff" stroke="#2b1b14" stroke-width="2"/>' +
            '<rect x="167" y="404" width="6" height="18" fill="#7a5ae0"/><path d="M170 392 C175 398 174 404 170 405 C166 404 165 398 170 392 Z" fill="#ffc24a"/>';
        }
        return '<g><ellipse cx="170" cy="448" rx="34" ry="24" fill="#e2742a" stroke="#2b1b14" stroke-width="2"/><path d="M152 448 c0 -20 6 -24 18 -24 M188 448 c0 -20 -6 -24 -18 -24" stroke="#b5521a" stroke-width="2" fill="none"/>' +
          '<path d="M170 424 c0 -10 6 -14 10 -14" stroke="#4f6b3a" stroke-width="4" fill="none" stroke-linecap="round"/></g>';
      case 'halloween':
        return '<g><ellipse cx="170" cy="446" rx="36" ry="26" fill="#ef7d1a" stroke="#2b1b14" stroke-width="2"/><path d="M170 420 c0 -10 6 -14 10 -14" stroke="#4f6b3a" stroke-width="4" fill="none" stroke-linecap="round"/>' +
          '<path d="M154 440 l8 -8 4 8 Z M178 440 l8 -8 4 8 Z M152 454 q18 12 36 0 l-6 4 -6 -4 -6 4 -6 -4 -6 4 Z" fill="' + (evening ? '#ffd77a' : '#2b1b14') + '"/></g>';
      case 'valentine':
        return '<path d="M156 470 L160 420 H180 L184 470 Z" fill="#f8c8d6" stroke="#2b1b14" stroke-width="2" opacity=".9"/><path d="M170 420 V376" stroke="#4f8a4f" stroke-width="3"/>' +
          '<path d="M170 380 c-14 -4 -16 -22 -4 -24 c4 -1 4 2 4 2 c0 0 0 -3 4 -2 c12 2 10 20 -4 24 Z" fill="#c8323b"/>';
    }
    return pot;
  }

  /* ---------------- Редкие события ---------------- */
  var CAT = '<g class="scene__cat" style="cursor:pointer"><path d="M0 0 C2 -14 16 -16 26 -14 C30 -22 34 -24 38 -22 L40 -28 L43 -21 L46 -28 L47 -19 C50 -14 48 -8 44 -6 L44 0 L40 0 L39 -5 L14 -4 L12 0 L8 0 L8 -5 C4 -4 2 -2 0 0 Z" fill="#2b1b14"/>' +
    '<path d="M2 -6 C-10 -10 -14 -24 -6 -30" fill="none" stroke="#2b1b14" stroke-width="4" stroke-linecap="round"/><circle cx="42" cy="-18" r="1.6" fill="#ffd25e"/></g>';

  function pickEvent(st) {
    var opts = ['cat'];
    if (st.time === 'night') opts.push('star', 'star');
    if (st.time === 'day' || st.time === 'morning') opts.push('birds', 'birds');
    if (st.holiday === 'newyear' && st.time === 'night') opts.push('sleigh', 'sleigh');
    return opts[Math.floor(Math.random() * opts.length)];
  }

  function playEvent(svgEl, st, kind) {
    var layer = svgEl.querySelector('.scene__events');
    if (!layer) return;
    var ns = 'http://www.w3.org/2000/svg';
    var g = document.createElementNS(ns, 'g');
    var dur;
    if (kind === 'cat') {
      dur = 15000;
      g.innerHTML = '<g style="animation: cat-walk 15s linear forwards"><g transform="translate(0 466)"><g style="animation: cat-step .5s ease-in-out infinite">' + CAT + '</g></g></g>';
      g.addEventListener('click', function () {
        SB.emit('cat');
        if (SB.barista) SB.barista.say('Это Пирожок. Он здесь главный, а я так, кофе варю.');
      });
    } else if (kind === 'star') {
      dur = 1600;
      g.innerHTML = '<g style="animation: shooting-star 1.4s ease-out forwards"><path d="M640 70 l60 -28" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><circle cx="640" cy="70" r="2.6" fill="#fff"/></g>';
    } else if (kind === 'birds') {
      dur = 11000;
      g.innerHTML = '<g style="animation: bird-fly 11s linear forwards">' + [[0, 120], [26, 108], [40, 130]].map(function (b, i) {
        return '<g transform="translate(' + b[0] + ' ' + b[1] + ')"><g style="animation: flap .5s ease-in-out ' + (i * 0.12) + 's infinite;transform-box:fill-box;transform-origin:center"><path d="M-8 0 q4 -6 8 0 q4 -6 8 0" fill="none" stroke="#2b3a35" stroke-width="2.2" stroke-linecap="round"/></g></g>';
      }).join('') + '</g>';
    } else if (kind === 'sleigh') {
      dur = 12000;
      g.innerHTML = '<g style="animation: sleigh 12s linear forwards"><g transform="translate(0 200)" fill="#1d2433"><path d="M0 0 h40 q8 0 10 -10 l4 0 q-2 16 -16 16 h-38 Z"/><path d="M60 -6 c10 -10 22 -10 28 -4 l6 -10 2 12 -10 4 c-6 6 -16 6 -26 -2 Z"/><path d="M98 -10 c10 -10 22 -10 28 -4 l6 -10 2 12 -10 4 c-6 6 -16 6 -26 -2 Z"/><path d="M50 -4 h12 M88 -8 h12" stroke="#1d2433" stroke-width="1.5"/></g></g>';
    }
    layer.appendChild(g);
    setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, dur + 300);
  }

  /* ---------------- Сцена целиком ---------------- */
  function mount(el, opts) {
    opts = opts || {};
    var id = 'sc' + (++instances) + '-';
    var outsideWrap = document.createElement('div');
    outsideWrap.className = 'scene__layer';
    var canvas = document.createElement('canvas');
    canvas.className = 'scene__particles';
    canvas.setAttribute('aria-hidden', 'true');
    var frameWrap = document.createElement('div');
    frameWrap.className = 'scene__layer scene__layer--frame';
    el.appendChild(outsideWrap);
    el.appendChild(canvas);
    el.appendChild(frameWrap);

    var particles = new SB.Particles(canvas, {
      density: opts.density || 1.5,
      clip: function (ctx, w, h) {
        var sx = w / 800, sy = h / 560;
        ctx.scale(sx, sy);
        ctx.clip(new Path2D(OPENING));
        ctx.scale(1 / sx, 1 / sy);
      }
    });

    var version = 0;
    function render(animate) {
      var st = SB.season.state();
      var daily = SB.coffeeOfDay ? SB.coffeeOfDay().drink : null;
      var label = 'За окном: ' + st.seasonName.toLowerCase() + ', ' + st.timeName.toLowerCase() + (st.holiday ? ', ' + st.holidayName : '');
      var html = '<svg class="scene__outside" viewBox="0 0 800 560" role="img" aria-label="' + label + '">' + outside(st, id + (++version)) + '</svg>';
      var old = outsideWrap.firstChild;
      var holder = document.createElement('div');
      holder.innerHTML = html;
      var next = holder.firstChild;
      if (animate && old && !SB.reducedMotion()) {
        next.style.position = 'absolute'; next.style.inset = '0';
        next.style.animation = 'scene-in 1.1s ease both';
        outsideWrap.appendChild(next);
        setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); next.style.position = ''; next.style.inset = ''; }, 1150);
      } else {
        outsideWrap.innerHTML = '';
        outsideWrap.appendChild(next);
      }
      frameWrap.innerHTML = '<svg class="scene__frame" viewBox="0 0 800 560" aria-hidden="true">' + frame(st, id + 'f' + version, opts.cup === false ? null : daily) + '</svg>';
      if (animate) frameWrap.firstChild.style.animation = 'fade-in .8s ease';
      particles.setDisabled(st.reducedMotion);
      particles.setKinds(SB.particleKinds(st));
    }
    render(false);

    /* редкие события */
    var evTimer;
    function schedule(first) {
      clearTimeout(evTimer);
      evTimer = setTimeout(function () {
        var st = SB.season.state();
        if (!document.hidden && !st.reducedMotion) {
          var svgEl = outsideWrap.querySelector('.scene__outside:last-child');
          if (svgEl) playEvent(svgEl, st, first ? 'cat' : pickEvent(st));
        }
        schedule(false);
      }, first ? 6500 : 18000 + Math.random() * 22000);
    }
    schedule(true);

    /* параллакс от мыши */
    if (opts.parallax !== false && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      var area = opts.parallaxArea || el;
      var raf = 0, px = 0, py = 0;
      area.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width - 0.5) * -2;
        py = ((e.clientY - r.top) / r.height - 0.5) * -2;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          el.style.setProperty('--px', px.toFixed(3));
          el.style.setProperty('--py', py.toFixed(3));
        });
      });
      area.addEventListener('pointerleave', function () { el.style.setProperty('--px', 0); el.style.setProperty('--py', 0); });
    }

    SB.on('change', function () { render(true); });

    return {
      el: el,
      play: function (kind) {
        var svgEl = outsideWrap.querySelector('.scene__outside:last-child');
        if (svgEl) playEvent(svgEl, SB.season.state(), kind);
      },
      refresh: function () { render(false); }
    };
  }

  SB.scene = { mount: mount };
})();
