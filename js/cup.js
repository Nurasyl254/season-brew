/* ==========================================================================
   Season Brew — рисование чашек
   Строит SVG чашки из слоёв напитка: кружка, стакан или чашка для эспрессо.
   В «прозрачном» режиме видно, из чего состоит напиток.
   SB.cup.svg(spec)      — разметка SVG строкой (карточки меню, чек)
   SB.cup.live(el, spec) — «живая» чашка, которая плавно меняется (конструктор)
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var NS = 'http://www.w3.org/2000/svg';
  var uid = 0;

  /* Цвета и названия слоёв */
  var LAYERS = {
    espresso: { name: 'Эспрессо', color: '#4a2a1c', text: '#f6e7d8' },
    crema: { name: 'Крема', color: '#b07a4a', text: '#fff' },
    americano: { name: 'Вода и эспрессо', color: '#5b3624', text: '#f6e7d8' },
    'water-hot': { name: 'Горячая вода', color: '#6e4630', text: '#f6e7d8' },
    milk: { name: 'Молоко', color: '#f2e8da', text: '#4a2a1c' },
    'milk-coconut': { name: 'Кокосовое молоко', color: '#f8f5ee', text: '#4a2a1c' },
    'milk-soy': { name: 'Соевое молоко', color: '#efe3c9', text: '#4a2a1c' },
    'milk-oat': { name: 'Овсяное молоко', color: '#e9d9bd', text: '#4a2a1c' },
    foam: { name: 'Молочная пена', color: '#fffaf1', text: '#4a2a1c' },
    'foam-rose': { name: 'Розовая пена', color: '#fbe3ea', text: '#4a2a1c' },
    cream: { name: 'Сливки', color: '#fffdf7', text: '#4a2a1c' },
    chocolate: { name: 'Тёмный шоколад', color: '#3b1f14', text: '#f6e7d8' },
    whitechoc: { name: 'Белый шоколад', color: '#f3e6c9', text: '#4a2a1c' },
    vanilla: { name: 'Ванильный сироп', color: '#efd9a0', text: '#4a2a1c' },
    caramel: { name: 'Карамель', color: '#c77d2e', text: '#fff' },
    ginger: { name: 'Пряный сироп', color: '#b8692f', text: '#fff' },
    mint: { name: 'Мятный сироп', color: '#9bd8b8', text: '#1f4a36' },
    lavender: { name: 'Лавандовый сироп', color: '#b9a0e0', text: '#2f1f52' },
    'raf-lavender': { name: 'Лавандовый раф', color: '#e6dbf2', text: '#3f2a63' },
    'raf-nut': { name: 'Ореховый раф', color: '#e9d8c3', text: '#4a2a1c' },
    raf: { name: 'Раф', color: '#f1e4cf', text: '#4a2a1c' },
    rose: { name: 'Розовый сироп', color: '#f0a7bd', text: '#5a1f33' },
    honey: { name: 'Мёд', color: '#e7ae3c', text: '#4a2a1c' },
    orange: { name: 'Апельсиновый сок', color: '#f59a2e', text: '#4a2a1c' },
    tonic: { name: 'Тоник', color: '#eef6f2', text: '#35524a' },
    coconut: { name: 'Кокосовое молоко', color: '#f8f5ee', text: '#4a2a1c' },
    coldbrew: { name: 'Колд брю', color: '#3f2416', text: '#f6e7d8' },
    frappe: { name: 'Кофейный фраппе', color: '#c9a27c', text: '#3a2214' },
    nut: { name: 'Ореховый сироп', color: '#a8754b', text: '#fff' },
    pumpkin: { name: 'Тыквенное пюре', color: '#e07b2e', text: '#fff' },
    cocoa: { name: 'Какао', color: '#7a4a33', text: '#f6e7d8' },
    water: { name: 'Холодная вода', color: '#dcebef', text: '#35524a' },
    tea: { name: 'Чёрный чай', color: '#b5652a', text: '#fff' },
    'tea-light': { name: 'Чай', color: '#d08a45', text: '#fff' }
  };

  /* Формы посуды в системе координат 200×220 */
  var VESSELS = {
    mug: {
      body: 'M44 62 A56 10 0 0 0 156 62 L150 180 Q149 196 133 196 L67 196 Q51 196 50 180 Z',
      clip: 'M44 62 A56 10 0 0 1 156 62 L150 180 Q149 196 133 196 L67 196 Q51 196 50 180 Z',
      rim: [100, 62, 56, 10], yTop: 62, wTop: 56, yBot: 190, wBot: 49,
      fillTop: 63, fillBot: 196,
      handle: 'M151 86 C188 84 190 148 148 152',
      saucer: [100, 200, 84, 11], deco: [100, 136], opaque: true
    },
    glass: {
      body: 'M52 40 A48 7 0 0 0 148 40 L136 196 Q135 205 125 205 L75 205 Q65 205 64 196 Z',
      clip: 'M52 40 A48 7 0 0 1 148 40 L136 196 Q135 205 125 205 L75 205 Q65 205 64 196 Z',
      rim: [100, 40, 48, 7], yTop: 40, wTop: 48, yBot: 200, wBot: 34,
      fillTop: 60, fillBot: 205, opaque: false
    },
    espresso: {
      body: 'M64 120 A36 7 0 0 0 136 120 L129 170 Q127 184 112 184 L88 184 Q73 184 71 170 Z',
      clip: 'M64 120 A36 7 0 0 1 136 120 L129 170 Q127 184 112 184 L88 184 Q73 184 71 170 Z',
      rim: [100, 120, 36, 7], yTop: 120, wTop: 36, yBot: 180, wBot: 27,
      fillTop: 121, fillBot: 184,
      handle: 'M133 132 C154 132 154 160 128 162',
      saucer: [100, 189, 64, 9], deco: [100, 156], opaque: true
    }
  };

  /* Кружки разных коллекций */
  var MUGS = {
    winter: { body: '#7ea8dc', deco: 'snowflake', ink: '#ffffff' },
    winter2: { body: '#f4f7fb', deco: 'snowflake', ink: '#4f86cf' },
    spring: { body: '#c5b0e8', deco: 'flower', ink: '#ffffff' },
    spring2: { body: '#fbeff3', deco: 'flower', ink: '#e66f93' },
    summer: { body: '#f4c45a', deco: 'sun', ink: '#ffffff' },
    autumn: { body: '#e38c4f', deco: 'leaf', ink: '#ffffff' },
    autumn2: { body: '#f7efe6', deco: 'leaf', ink: '#c9472a' },
    classic: { body: '#f6f3ec', deco: 'bean', ink: '#4a2a1c' },
    secret: { body: '#222222', deco: 'gold', ink: '#d4a850' },
    custom: { body: '#f6f3ec', deco: 'star', ink: '#c8963e' }
  };

  function halfWidthAt(v, y) {
    var t = (y - v.yTop) / (v.yBot - v.yTop);
    t = Math.max(0, Math.min(1, t));
    return v.wTop + (v.wBot - v.wTop) * t;
  }

  /* Раскладка слоёв: снизу вверх */
  function layout(spec) {
    var v = VESSELS[spec.vessel] || VESSELS.mug;
    var span = v.fillBot - v.fillTop;
    var total = 0;
    (spec.layers || []).forEach(function (l) { total += l[1]; });
    total = Math.min(total, 100);
    var y = v.fillBot;
    var out = [];
    var scale = total > 0 ? Math.min(1, 100 / Math.max(total, 100)) : 1;
    (spec.layers || []).forEach(function (l) {
      var h = (span * l[1] / 100) * scale;
      y -= h;
      out.push({ kind: l[0], y: y, h: h, info: LAYERS[l[0]] || { name: l[0], color: '#ccc', text: '#222' } });
    });
    var surfaceY = v.fillBot - span * (total / 100);
    return { v: v, layers: out, surfaceY: surfaceY, total: total };
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------------- Украшения поверх напитка ---------------- */
  var LINE = 'class="cup__line"';

  function seeded(n) { var x = Math.sin(n * 999) * 10000; return x - Math.floor(x); }

  function topping(kind, cx, y, rx, spec) {
    var s = '';
    var i;
    switch (kind) {
      case 'marshmallow':
        [[-30, -4, '#ffffff'], [-10, -9, '#fbe3ea'], [10, -6, '#ffffff'], [28, -2, '#fbe3ea']].forEach(function (m, k) {
          s += '<rect x="' + (cx + m[0] - 8) + '" y="' + (y + m[1] - 7) + '" width="17" height="13" rx="4" fill="' + m[2] + '" ' + LINE + ' stroke-width="1.4" transform="rotate(' + (k * 17 - 20) + ' ' + (cx + m[0]) + ' ' + (y + m[1]) + ')"/>';
        });
        break;
      case 'cream':
        s += '<path d="M' + (cx - rx * 0.78) + ' ' + (y + 2) + ' C' + (cx - rx * 0.9) + ' ' + (y - 16) + ' ' + (cx - 24) + ' ' + (y - 20) + ' ' + (cx - 16) + ' ' + (y - 22) +
          ' C' + (cx - 14) + ' ' + (y - 40) + ' ' + (cx + 14) + ' ' + (y - 42) + ' ' + (cx + 12) + ' ' + (y - 24) +
          ' C' + (cx + 30) + ' ' + (y - 26) + ' ' + (cx + rx * 0.92) + ' ' + (y - 14) + ' ' + (cx + rx * 0.78) + ' ' + (y + 2) + ' Z" fill="#fffdf7" ' + LINE + ' stroke-width="1.6"/>';
        s += '<path d="M' + (cx - 4) + ' ' + (y - 40) + ' q6 -10 12 -4" fill="none" ' + LINE + ' stroke-width="1.6"/>';
        break;
      case 'cinnamon':
        for (i = 0; i < 12; i++) s += '<circle cx="' + (cx - rx * 0.6 + seeded(i + 1) * rx * 1.2).toFixed(1) + '" cy="' + (y - 3 + seeded(i + 7) * 6).toFixed(1) + '" r="1.5" fill="#8b4a24"/>';
        s += '<rect x="' + (cx + 22) + '" y="' + (y - 44) + '" width="9" height="50" rx="3" fill="#9a5528" ' + LINE + ' stroke-width="1.4" transform="rotate(22 ' + (cx + 26) + ' ' + (y - 19) + ')"/>';
        break;
      case 'shavings':
        for (i = 0; i < 9; i++) s += '<rect x="' + (cx - rx * 0.55 + seeded(i + 3) * rx * 1.1).toFixed(1) + '" y="' + (y - 6 + seeded(i + 11) * 8).toFixed(1) + '" width="6" height="2.6" rx="1" fill="#3b1f14" transform="rotate(' + Math.round(seeded(i) * 160) + ' ' + cx + ' ' + y + ')"/>';
        break;
      case 'gingerbread':
        s += '<g transform="translate(' + (cx + rx - 6) + ' ' + (y - 16) + ') rotate(18)"><circle r="15" fill="#c27a3e" ' + LINE + ' stroke-width="1.6"/>' +
          '<path d="M-9 -3 l4 -4 4 4 4 -4 4 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="-4" cy="5" r="1.8" fill="#fff"/><circle cx="4" cy="5" r="1.8" fill="#fff"/></g>';
        break;
      case 'aurora':
        for (i = 0; i < 10; i++) s += '<rect x="' + (cx - 26 + seeded(i + 5) * 52).toFixed(1) + '" y="' + (y - 36 + seeded(i + 9) * 22).toFixed(1) + '" width="7" height="2.4" rx="1.2" fill="' + (i % 2 ? '#56c79a' : '#9d7ae0') + '" transform="rotate(' + Math.round(seeded(i + 2) * 180) + ' ' + cx + ' ' + (y - 24) + ')"/>';
        break;
      case 'lavender':
        s += '<path d="M' + (cx + 8) + ' ' + y + ' Q' + (cx + 18) + ' ' + (y - 24) + ' ' + (cx + 30) + ' ' + (y - 46) + '" fill="none" stroke="#4f7a4f" stroke-width="2.2" stroke-linecap="round"/>';
        for (i = 0; i < 7; i++) s += '<ellipse cx="' + (cx + 20 + i * 1.8 + (i % 2 ? 4 : -2)) + '" cy="' + (y - 22 - i * 4) + '" rx="3.4" ry="2.4" fill="#9d7ae0"/>';
        break;
      case 'petals':
        for (i = 0; i < 5; i++) s += '<ellipse cx="' + (cx - 30 + i * 15) + '" cy="' + (y - 2 + (i % 2) * 3) + '" rx="6" ry="3.2" fill="#f2a3b9" ' + LINE + ' stroke-width=".8" transform="rotate(' + (i * 37) + ' ' + (cx - 30 + i * 15) + ' ' + (y - 2) + ')"/>';
        break;
      case 'honey':
        s += '<path d="M' + (cx - rx * 0.6) + ' ' + (y - 1) + ' l10 4 10 -5 10 5 10 -5 10 5 10 -4" fill="none" stroke="#d99a24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
        break;
      case 'caramel':
        s += '<path d="M' + (cx - 26) + ' ' + (y - 30) + ' q8 10 16 0 t16 0 t16 0" fill="none" stroke="#c77d2e" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M' + (cx - 20) + ' ' + (y - 18) + ' q8 8 16 0 t16 0" fill="none" stroke="#c77d2e" stroke-width="2.6" stroke-linecap="round"/>';
        break;
      case 'heart':
        s += '<path d="M' + cx + ' ' + (y + 4) + ' c-10 -4 -16 -9 -12 -13 c3 -3 9 -2 12 2 c3 -4 9 -5 12 -2 c4 4 -2 9 -12 13 Z" fill="#c99a6c"/>';
        break;
      case 'rosetta':
      case 'leaf':
        s += '<path d="M' + (cx - 22) + ' ' + y + ' C' + (cx - 8) + ' ' + (y - 9) + ' ' + (cx + 14) + ' ' + (y - 8) + ' ' + (cx + 24) + ' ' + y + ' C' + (cx + 12) + ' ' + (y + 6) + ' ' + (cx - 8) + ' ' + (y + 6) + ' ' + (cx - 22) + ' ' + y + ' Z" fill="#c99a6c"/>' +
          '<path d="M' + (cx - 18) + ' ' + y + ' H' + (cx + 20) + '" stroke="#fffaf1" stroke-width="1.2"/>';
        for (i = 0; i < 4; i++) s += '<path d="M' + (cx - 12 + i * 9) + ' ' + (y - 4) + ' l3 4 -3 4" fill="none" stroke="#fffaf1" stroke-width="1.1"/>';
        if (kind === 'leaf') s += '<path d="M' + (cx - rx - 4) + ' ' + (y + 40) + ' c6 -12 18 -10 22 -2 c-8 2 -14 8 -22 2 Z" fill="#e2742a" ' + LINE + ' stroke-width="1.2"/>';
        break;
      case 'ice':
      case 'ice2':
        break; // лёд рисуется внутри напитка
      case 'orange':
        s += '<g transform="translate(' + (cx + rx - 6) + ' ' + (y - 22) + ')"><path d="M-17 0 A17 17 0 0 1 17 0 Z" fill="#f59a2e" ' + LINE + ' stroke-width="1.6"/>' +
          '<path d="M-13 0 A13 13 0 0 1 13 0 Z" fill="#ffc46b"/><path d="M0 0 L-9 -9 M0 0 L0 -13 M0 0 L9 -9" stroke="#f59a2e" stroke-width="1.4"/></g>';
        break;
      case 'mint':
        s += '<path d="M' + (cx - 6) + ' ' + (y - 4) + ' c-14 -2 -22 -12 -18 -20 c10 2 18 10 18 20 Z" fill="#59b884" ' + LINE + ' stroke-width="1.2"/>' +
          '<path d="M' + (cx - 4) + ' ' + (y - 4) + ' c10 -6 22 -6 24 2 c-8 6 -18 6 -24 -2 Z" fill="#6cc996" ' + LINE + ' stroke-width="1.2"/>';
        break;
      case 'coconut':
        for (i = 0; i < 8; i++) s += '<path d="M' + (cx - 28 + seeded(i + 4) * 56).toFixed(1) + ' ' + (y - 5 + seeded(i + 8) * 6).toFixed(1) + ' l5 -2 2 4 -5 2 Z" fill="#fff" ' + LINE + ' stroke-width=".7"/>';
        break;
      case 'nuts':
        for (i = 0; i < 6; i++) s += '<ellipse cx="' + (cx - 26 + i * 10) + '" cy="' + (y - 2 + (i % 2) * 3) + '" rx="4" ry="3" fill="#a8754b" ' + LINE + ' stroke-width=".8"/>';
        break;
      case 'spice':
        for (i = 0; i < 16; i++) s += '<circle cx="' + (cx - 30 + seeded(i + 2) * 60).toFixed(1) + '" cy="' + (y - 28 + seeded(i + 6) * 22).toFixed(1) + '" r="1.3" fill="#c0621f"/>';
        break;
      case 'code404':
        s += '<text x="' + cx + '" y="' + (y + 3) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#c99a6c" transform="translate(0 ' + (y * 0.62) + ') scale(1 .38)" style="font-family:Geologica,Arial,sans-serif">404</text>';
        break;
      case 'code':
        s += '<text x="' + cx + '" y="' + (y + 3) + '" text-anchor="middle" font-size="16" font-weight="800" fill="#c99a6c" transform="translate(0 ' + (y * 0.62) + ') scale(1 .38)" style="font-family:Consolas,monospace">{ }</text>';
        break;
      case 'loop':
        s += '<path d="M' + (cx - 14) + ' ' + y + ' c0 -6 9 -6 14 0 c5 6 14 6 14 0 c0 -6 -9 -6 -14 0 c-5 6 -14 6 -14 0 Z" fill="none" stroke="#c99a6c" stroke-width="2.4"/>';
        break;
      case 'teabag':
        s += '<path d="M' + (cx + 20) + ' ' + (y + 4) + ' C' + (cx + 30) + ' ' + (y - 30) + ' ' + (cx + 52) + ' ' + (y - 34) + ' ' + (cx + 62) + ' ' + (y + 16) + '" fill="none" stroke="#e9e2d0" stroke-width="1.4"/>' +
          '<rect x="' + (cx + 54) + '" y="' + (y + 16) + '" width="18" height="22" rx="2" fill="#f6efe0" ' + LINE + ' stroke-width="1.4"/>' +
          '<text x="' + (cx + 63) + '" y="' + (y + 32) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#a3242c" style="font-family:Geologica,Arial,sans-serif">?</text>';
        break;
    }
    return s;
  }

  function iceCubes(cx, surfaceY, count) {
    var s = '';
    var spots = [[-24, 4, -14], [6, 10, 12], [26, 0, -6], [-6, 30, 20], [18, 36, -18]];
    for (var i = 0; i < count && i < spots.length; i++) {
      var p = spots[i];
      s += '<g transform="translate(' + (cx + p[0]) + ' ' + (surfaceY + p[1]) + ') rotate(' + p[2] + ')">' +
        '<rect x="-13" y="-12" width="26" height="24" rx="5" fill="#ffffff" fill-opacity=".55" stroke="#ffffff" stroke-width="1.6"/>' +
        '<path d="M-7 -6 h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>';
    }
    return s;
  }

  function decoration(kind, x, y, ink) {
    ink = ink || '#ffffff';
    var c = 'fill="none" stroke="' + ink + '" stroke-opacity=".92" stroke-width="2.6" stroke-linecap="round"';
    switch (kind) {
      case 'snowflake':
        return '<g ' + c + ' transform="translate(' + x + ' ' + y + ')"><path d="M0 -15 V15 M-13 -7.5 L13 7.5 M-13 7.5 L13 -7.5"/><path d="M-4 -11 L0 -7 L4 -11 M-4 11 L0 7 L4 11"/></g>';
      case 'flower':
        return '<g transform="translate(' + x + ' ' + y + ')" fill="' + ink + '" fill-opacity=".9"><circle cx="0" cy="-9" r="6"/><circle cx="8.5" cy="-3" r="6"/><circle cx="5.5" cy="7" r="6"/><circle cx="-5.5" cy="7" r="6"/><circle cx="-8.5" cy="-3" r="6"/><circle r="4.2" fill="#f4c45a"/></g>';
      case 'sun':
        return '<g ' + c + ' transform="translate(' + x + ' ' + y + ')"><circle r="8" fill="' + ink + '" stroke="none"/><path d="M0 -17 V-12 M0 12 V17 M-17 0 H-12 M12 0 H17 M-12 -12 L-9 -9 M9 9 L12 12 M12 -12 L9 -9 M-9 9 L-12 12"/></g>';
      case 'leaf':
        return '<g transform="translate(' + x + ' ' + y + ') rotate(-25)"><path d="M0 -16 C12 -8 12 8 0 16 C-12 8 -12 -8 0 -16 Z" fill="' + ink + '" fill-opacity=".9"/><path d="M0 -12 V18" stroke="' + (ink === '#ffffff' ? MUGS.autumn.body : '#f7efe6') + '" stroke-width="1.6"/></g>';
      case 'bean':
        return '<g transform="translate(' + x + ' ' + y + ') rotate(-30)"><ellipse rx="9" ry="13" fill="#4a2a1c"/><path d="M0 -12 C-5 -4 5 4 0 12" stroke="#f6f3ec" stroke-width="2" fill="none"/></g>';
      case 'star':
        return '<path transform="translate(' + x + ' ' + y + ')" d="M0 -14 L4 -4 L14 -4 L6 3 L9 13 L0 7 L-9 13 L-6 3 L-14 -4 L-4 -4 Z" fill="#c8963e"/>';
      case 'gold':
        return '<text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-size="18" font-weight="800" fill="#d4a850" style="font-family:Geologica,Arial,sans-serif;letter-spacing:-1px">SB</text>';
    }
    return '';
  }

  /* ---------------- Сборка SVG ---------------- */
  function svg(spec, opts) {
    opts = opts || {};
    var id = 'cupclip' + (++uid);
    var L = layout(spec);
    var v = L.v;
    var cx = 100;
    var mugKey = spec.mug || spec.season || 'classic';
    var mug = MUGS[mugKey] || MUGS.classic;
    var cls = 'cup' + (opts.clear ? ' is-clear' : '') + (opts.empty ? ' is-empty' : '') + (opts.static ? ' is-static' : '') + (opts.className ? ' ' + opts.className : '');
    var tops = spec.top || [];
    var surfaceRx = halfWidthAt(v, L.surfaceY) - 2;
    var drop = Math.round(v.fillBot - L.surfaceY + 16);
    var s = '';

    s += '<svg class="' + cls + '" viewBox="0 0 200 220" role="img" aria-label="' + esc(opts.label || spec.name || 'Чашка') + '">';
    s += '<defs><clipPath id="' + id + '"><path d="' + v.clip + '"/></clipPath></defs>';

    /* блюдце и ручка */
    if (v.saucer) s += '<ellipse cx="' + v.saucer[0] + '" cy="' + v.saucer[1] + '" rx="' + v.saucer[2] + '" ry="' + v.saucer[3] + '" fill="#fbfaf6" ' + LINE + ' stroke-width="2.4"/>';
    if (v.handle) s += '<path d="' + v.handle + '" fill="none" ' + LINE + ' stroke-width="15" stroke-linecap="round"/><path d="' + v.handle + '" fill="none" stroke="' + mug.body + '" stroke-width="10" stroke-linecap="round"/>';

    /* внутренняя стенка и напиток */
    s += '<g clip-path="url(#' + id + ')">';
    s += '<rect x="0" y="0" width="200" height="220" fill="' + (v.opaque ? '#3a2a22' : 'rgba(255,255,255,.18)') + '" opacity="' + (v.opaque ? '.28' : '1') + '"/>';
    s += '<g class="cup__liquid" style="--drop:' + drop + 'px">';
    L.layers.forEach(function (ly) {
      s += '<rect class="cup__layer" data-kind="' + ly.kind + '" x="0" y="' + ly.y.toFixed(1) + '" width="200" height="' + (ly.h + 0.6).toFixed(1) + '" fill="' + ly.info.color + '"/>';
    });
    if (L.layers.length) {
      var topColor = L.layers[L.layers.length - 1].info.color;
      s += '<ellipse class="cup__surface" cx="' + cx + '" cy="' + L.surfaceY.toFixed(1) + '" rx="' + surfaceRx.toFixed(1) + '" ry="' + (v.rim[3] * 0.85).toFixed(1) + '" fill="' + topColor + '"/>';
      s += '<ellipse cx="' + (cx - surfaceRx * 0.35).toFixed(1) + '" cy="' + (L.surfaceY - 2).toFixed(1) + '" rx="' + (surfaceRx * 0.3).toFixed(1) + '" ry="2" fill="#fff" opacity=".35"/>';
      if (tops.indexOf('ice') !== -1) s += iceCubes(cx, L.surfaceY, tops.indexOf('ice2') !== -1 ? 5 : 3);
    }
    s += '</g></g>';

    /* трубочка для холодных напитков */
    if (spec.vessel === 'glass' && L.layers.length) {
      s += '<g transform="rotate(14 120 110)"><rect x="114" y="8" width="10" height="170" rx="5" fill="#fbfcf8" ' + LINE + ' stroke-width="1.6"/>' +
        '<path d="M114 30 l10 -8 M114 52 l10 -8 M114 74 l10 -8 M114 18 l10 -8" style="stroke: var(--season, #4f86cf)" stroke-width="3"/></g>';
    }

    /* украшения */
    if (L.layers.length) {
      s += '<g class="cup__liquid cup__top" style="--drop:' + drop + 'px">';
      tops.forEach(function (t) { s += topping(t, cx, L.surfaceY, surfaceRx, spec); });
      s += '</g>';
    }

    /* корпус */
    if (v.opaque) {
      s += '<path class="cup__body" d="' + v.body + '" fill="' + mug.body + '"/>';
      s += '<g class="cup__deco">' + decoration(mug.deco, v.deco[0], v.deco[1], mug.ink) + '</g>';
      s += '<path d="' + v.body + '" fill="none" ' + LINE + ' stroke-width="2.4" stroke-linejoin="round"/>';
      s += '<path d="M' + (v.rim[0] - v.rim[2] + 10) + ' ' + (v.rim[1] + 20) + ' q-2 40 4 80" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round" class="cup__deco"/>';
    } else {
      s += '<path class="cup__glass" d="' + v.body + '" fill="#ffffff" fill-opacity=".16" ' + LINE + ' stroke-width="2.4" stroke-linejoin="round"/>';
      s += '<path d="M' + (v.rim[0] - v.rim[2] + 12) + ' ' + (v.rim[1] + 16) + ' l8 120" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>';
      if (spec.temp === 'cold') s += '<g class="cup__drops" fill="#fff" fill-opacity=".85"><ellipse cx="66" cy="70" rx="2.2" ry="3.2"/><ellipse cx="131" cy="92" rx="2" ry="3"/><ellipse cx="78" cy="118" rx="1.8" ry="2.8"/></g>';
    }
    s += '<ellipse cx="' + v.rim[0] + '" cy="' + v.rim[1] + '" rx="' + v.rim[2] + '" ry="' + v.rim[3] + '" fill="none" ' + LINE + ' stroke-width="2.4"/>';

    /* подписи слоёв (видны в «прозрачном» режиме) */
    if (opts.labels !== false && L.layers.length) {
      s += '<g class="cup__label">';
      L.layers.forEach(function (ly) {
        if (ly.h < 11) return;
        var w = halfWidthAt(v, ly.y + ly.h / 2) * 2 - 12;
        var fit = ly.info.name.length * 5.9 > w ? ' textLength="' + w.toFixed(0) + '" lengthAdjust="spacingAndGlyphs"' : '';
        s += '<text x="' + cx + '" y="' + (ly.y + ly.h / 2 + 3.8).toFixed(1) + '" text-anchor="middle" fill="' + ly.info.text + '"' + fit + '>' + esc(ly.info.name) + '</text>';
      });
      s += '</g>';
    }

    /* пар над горячими */
    if ((spec.temp === 'hot' || spec.temp === 'warm') && L.layers.length) {
      var sy = v.rim[1] - 8;
      var op = spec.temp === 'warm' ? '.45' : '.9';
      s += '<g class="steam" fill="none" style="stroke: var(--steam, #9fb3a9)" stroke-width="3" stroke-linecap="round" opacity="' + op + '">' +
        '<path d="M' + (cx - 18) + ' ' + sy + ' q-7 -9 0 -18 q7 -9 0 -18"/>' +
        '<path d="M' + cx + ' ' + (sy - 4) + ' q-7 -9 0 -18 q7 -9 0 -18"/>' +
        '<path d="M' + (cx + 18) + ' ' + sy + ' q-7 -9 0 -18 q7 -9 0 -18"/></g>';
    }

    s += '</svg>';
    if (opts.delay) s = s.replace('<svg class=', '<svg data-delay="' + opts.delay + '" class=');
    return s;
  }

  function clean(html) { return html; }

  /* ---------------- «Живая» чашка для конструктора ---------------- */
  function live(container, spec) {
    var current = null;
    function render(next, animate) {
      container.innerHTML = clean(svg(next, { empty: animate, label: next.name, className: 'cup--live' }));
      var el = container.querySelector('.cup');
      if (animate) {
        requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('is-empty'); }); });
      }
      return el;
    }
    var el = render(spec, true);
    current = spec;

    return {
      el: function () { return el; },
      update: function (next) {
        if (!current || next.vessel !== current.vessel) {
          el = render(next, true);
          current = next;
          return;
        }
        /* Плавное изменение: перерисовываем, сохраняя прозрачность, и даём слоям «перелиться» */
        var wasClear = el.classList.contains('is-clear');
        var prevLayers = {};
        el.querySelectorAll('.cup__layer').forEach(function (r) {
          prevLayers[r.getAttribute('data-kind')] = { y: r.getAttribute('y'), h: r.getAttribute('height') };
        });
        var prevSurface = el.querySelector('.cup__surface');
        var prevSurfaceY = prevSurface ? prevSurface.getAttribute('cy') : null;
        container.innerHTML = clean(svg(next, { clear: wasClear, label: next.name, className: 'cup--live' }));
        el = container.querySelector('.cup');
        el.querySelectorAll('.cup__layer').forEach(function (r) {
          var kind = r.getAttribute('data-kind');
          var to = { y: r.getAttribute('y'), h: r.getAttribute('height') };
          var from = prevLayers[kind] || { y: to.y, h: 0 };
          r.style.y = from.y + 'px'; r.style.height = from.h + 'px';
          r.getBoundingClientRect();
          r.style.transition = 'y .55s cubic-bezier(.2,.7,.2,1), height .55s cubic-bezier(.2,.7,.2,1)';
          requestAnimationFrame(function () { r.style.y = to.y + 'px'; r.style.height = to.h + 'px'; });
        });
        var surf = el.querySelector('.cup__surface');
        if (surf && prevSurfaceY) {
          var toY = surf.getAttribute('cy');
          surf.style.cy = prevSurfaceY + 'px';
          surf.getBoundingClientRect();
          surf.style.transition = 'cy .55s cubic-bezier(.2,.7,.2,1)';
          requestAnimationFrame(function () { surf.style.cy = toY + 'px'; });
        }
        var top = el.querySelector('.cup__top');
        if (top) top.style.animation = 'fade-in .5s ease';
        current = next;
      },
      setClear: function (on) { el.classList.toggle('is-clear', !!on); }
    };
  }

  SB.cup = {
    LAYERS: LAYERS,
    MUGS: MUGS,
    svg: function (spec, opts) { return clean(svg(spec, opts)); },
    live: live,
    /* Наполнение чашек, когда они появляются на экране */
    pourOnScroll: function (scope) {
      var cups = (scope || document).querySelectorAll('.cup.is-empty');
      if (!cups.length) return;
      if (!('IntersectionObserver' in window)) {
        cups.forEach(function (c) { c.classList.remove('is-empty'); });
        return;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var c = en.target;
            var delay = Number(c.getAttribute('data-delay') || 0);
            setTimeout(function () { c.classList.remove('is-empty'); }, delay);
            io.unobserve(c);
          }
        });
      }, { threshold: 0.35 });
      cups.forEach(function (c) { io.observe(c); });
    }
  };
})();
