/* ==========================================================================
   Season Brew — сезонные частицы на Canvas
   Снег, лепестки, светлячки, солнечные блики, листья, дождь,
   сердечки, конфетти и летучие мыши — в зависимости от сезона.
   ========================================================================== */
(function () {
  'use strict';
  var SB = (window.SB = window.SB || {});
  var TAU = Math.PI * 2;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* Какие частицы показывать для текущего состояния */
  function kindsFor(state) {
    if (!state) return [];
    switch (state.holiday) {
      case 'newyear': return ['snow'];
      case 'valentine': return ['hearts', 'snowLight'];
      case 'nauryz': return ['petals'];
      case 'birthday': return ['confetti'];
      case 'halloween': return ['leaves', 'bats'];
    }
    switch (state.season) {
      case 'winter': return ['snow'];
      case 'spring': return ['petals'];
      case 'summer': return state.time === 'night' || state.time === 'evening' ? ['fireflies'] : ['sparkles'];
      case 'autumn': return ['leaves', 'rain'];
    }
    return [];
  }

  /* Плотность: сколько пикселей площади на одну частицу */
  var AREA = { snow: 7000, snowLight: 30000, petals: 20000, fireflies: 26000, sparkles: 24000, leaves: 24000, rain: 3500, hearts: 26000, confetti: 9000, bats: 160000 };

  var PETAL_COLORS = ['#f7b6c8', '#f9d0dc', '#ffffff', '#f3a5bd'];
  var LEAF_COLORS = ['#e2742a', '#c9472a', '#e8a33a', '#a8551f', '#d9902b'];
  var CONFETTI = ['#7a5ae0', '#ffd25e', '#e0447a', '#1f9a9a', '#ef7d1a'];

  function make(kind, w, h, initial) {
    var p = { kind: kind, x: rand(0, w), y: initial ? rand(0, h) : rand(-h * 0.1, -10), life: 0 };
    switch (kind) {
      case 'snow':
      case 'snowLight':
        p.r = rand(1, 3.4); p.vy = rand(0.35, 1.1) * (p.r / 2.4); p.phase = rand(0, TAU); p.a = rand(0.55, 0.95); break;
      case 'petals':
        p.rx = rand(3.5, 6.5); p.ry = p.rx * rand(0.5, 0.7); p.vy = rand(0.4, 0.9); p.rot = rand(0, TAU); p.spin = rand(-0.03, 0.03);
        p.phase = rand(0, TAU); p.color = pick(PETAL_COLORS); break;
      case 'leaves':
        p.s = rand(6, 11); p.vy = rand(0.6, 1.3); p.rot = rand(0, TAU); p.spin = rand(-0.04, 0.04); p.phase = rand(0, TAU);
        p.color = pick(LEAF_COLORS); break;
      case 'rain':
        p.len = rand(10, 20); p.vy = rand(8, 13); p.vx = -1.6; p.a = rand(0.25, 0.5); p.y = rand(-h, h); break;
      case 'fireflies':
        p.y = rand(h * 0.25, h); p.vx = rand(-0.3, 0.3); p.vy = rand(-0.25, 0.25); p.phase = rand(0, TAU); p.r = rand(1.5, 2.8); break;
      case 'sparkles':
        p.y = rand(0, h); p.s = rand(2, 4.5); p.phase = rand(0, TAU); p.vy = rand(-0.15, -0.05); break;
      case 'hearts':
        p.s = rand(5, 9); p.vy = rand(0.35, 0.8); p.phase = rand(0, TAU); p.color = pick(['#e0517a', '#f58fb0', '#ffffff']); break;
      case 'confetti':
        p.wd = rand(4, 8); p.ht = rand(2, 4); p.vy = rand(0.8, 1.8); p.rot = rand(0, TAU); p.spin = rand(-0.1, 0.1); p.phase = rand(0, TAU);
        p.color = pick(CONFETTI); break;
      case 'bats':
        p.x = initial ? rand(0, w) : -30; p.y = rand(h * 0.1, h * 0.5); p.vx = rand(0.8, 1.6); p.phase = rand(0, TAU); p.s = rand(8, 13); break;
    }
    return p;
  }

  function draw(ctx, p, t, w, h) {
    switch (p.kind) {
      case 'snow':
      case 'snowLight':
        p.y += p.vy; p.x += Math.sin(t / 1200 + p.phase) * 0.35;
        ctx.globalAlpha = p.a; ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
        return p.y < h + 10;
      case 'petals':
        p.y += p.vy; p.x += Math.sin(t / 900 + p.phase) * 0.8 + 0.25; p.rot += p.spin;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.abs(Math.cos(t / 700 + p.phase)) * 0.7 + 0.3);
        ctx.globalAlpha = 0.9; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, TAU); ctx.fill(); ctx.restore();
        return p.y < h + 12 && p.x < w + 20;
      case 'leaves':
        p.y += p.vy; p.x += Math.sin(t / 1000 + p.phase) * 1.1 - 0.2; p.rot += p.spin;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(t / 600 + p.phase), 1);
        ctx.globalAlpha = 0.95; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(0, -p.s); ctx.quadraticCurveTo(p.s * 0.9, 0, 0, p.s); ctx.quadraticCurveTo(-p.s * 0.9, 0, 0, -p.s); ctx.fill();
        ctx.strokeStyle = 'rgba(80,30,10,.45)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -p.s * 0.8); ctx.lineTo(0, p.s * 1.15); ctx.stroke();
        ctx.restore();
        return p.y < h + 14;
      case 'rain':
        p.y += p.vy; p.x += p.vx;
        ctx.globalAlpha = p.a; ctx.strokeStyle = '#d6e4ef'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.vx * 2, p.y + p.len); ctx.stroke();
        return p.y < h + 20;
      case 'fireflies':
        p.x += p.vx + Math.sin(t / 1500 + p.phase) * 0.3; p.y += p.vy + Math.cos(t / 1700 + p.phase) * 0.25;
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        if (p.y < h * 0.15) p.vy = Math.abs(p.vy); if (p.y > h) p.vy = -Math.abs(p.vy);
        var glow = (Math.sin(t / 500 + p.phase) + 1) / 2;
        ctx.globalAlpha = 0.25 + glow * 0.75;
        var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, 'rgba(255,240,150,1)'); g.addColorStop(0.3, 'rgba(255,220,90,.6)'); g.addColorStop(1, 'rgba(255,220,90,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 5, 0, TAU); ctx.fill();
        return true;
      case 'sparkles':
        p.y += p.vy;
        var tw = Math.max(0, Math.sin(t / 700 + p.phase));
        ctx.globalAlpha = tw * 0.85; ctx.fillStyle = '#fff7d6';
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4 * tw);
        ctx.beginPath(); ctx.moveTo(0, -p.s * 2); ctx.lineTo(p.s * 0.45, 0); ctx.lineTo(0, p.s * 2); ctx.lineTo(-p.s * 0.45, 0); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-p.s * 2, 0); ctx.lineTo(0, p.s * 0.45); ctx.lineTo(p.s * 2, 0); ctx.lineTo(0, -p.s * 0.45); ctx.closePath(); ctx.fill();
        ctx.restore();
        if (p.y < -10) p.y = h + 10;
        return true;
      case 'hearts':
        p.y += p.vy; p.x += Math.sin(t / 900 + p.phase) * 0.6;
        ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.s / 10, p.s / 10);
        ctx.globalAlpha = 0.85; ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-10, -1, -6, -9, 0, -4); ctx.bezierCurveTo(6, -9, 10, -1, 0, 6); ctx.fill();
        ctx.restore();
        return p.y < h + 12;
      case 'confetti':
        p.y += p.vy; p.x += Math.sin(t / 600 + p.phase) * 0.8; p.rot += p.spin;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(Math.cos(t / 300 + p.phase), 1);
        ctx.globalAlpha = 0.95; ctx.fillStyle = p.color; ctx.fillRect(-p.wd / 2, -p.ht / 2, p.wd, p.ht); ctx.restore();
        return p.y < h + 10;
      case 'bats':
        p.x += p.vx; p.y += Math.sin(t / 400 + p.phase) * 0.6;
        var f = Math.sin(t / 90 + p.phase);
        ctx.save(); ctx.translate(p.x, p.y); ctx.globalAlpha = 0.85; ctx.fillStyle = '#2a1838';
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-p.s * 0.6, -p.s * f, -p.s * 1.4, -p.s * 0.2 * f); ctx.quadraticCurveTo(-p.s * 0.7, p.s * 0.2, 0, p.s * 0.3);
        ctx.quadraticCurveTo(p.s * 0.7, p.s * 0.2, p.s * 1.4, -p.s * 0.2 * f); ctx.quadraticCurveTo(p.s * 0.6, -p.s * f, 0, 0); ctx.fill();
        ctx.restore();
        return p.x < w + 40;
    }
    return false;
  }

  /* ---------------- Система частиц ---------------- */
  function Particles(canvas, opts) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.opts = opts || {};
    this.density = this.opts.density || 1;
    this.items = [];
    this.kinds = [];
    this.running = false;
    this.visible = true;
    this.w = 0; this.h = 0;
    this._loop = this.loop.bind(this);
    this.resize();
    var self = this;
    if ('ResizeObserver' in window) {
      this.ro = new ResizeObserver(function () { self.resize(); });
      this.ro.observe(canvas);
    } else {
      window.addEventListener('resize', function () { self.resize(); });
    }
    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(function (en) { self.visible = en[0].isIntersecting; if (self.visible) self.start(); });
      this.io.observe(canvas);
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) self.start(); });
  }

  Particles.prototype.resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, rect.width); this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.fill(true);
  };

  Particles.prototype.target = function (kind) {
    return Math.max(2, Math.round((this.w * this.h) / AREA[kind] * this.density));
  };

  Particles.prototype.fill = function (initial) {
    var self = this;
    var next = [];
    this.kinds.forEach(function (k) {
      var have = self.items.filter(function (p) { return p.kind === k; });
      var need = self.target(k);
      for (var i = 0; i < need; i++) next.push(have[i] || make(k, self.w, self.h, initial));
    });
    this.items = next;
  };

  Particles.prototype.setKinds = function (kinds) {
    this.kinds = kinds || [];
    this.items = [];
    this.fill(true);
    if (!this.kinds.length) { this.clear(); this.stop(); } else this.start();
  };

  Particles.prototype.clear = function () { this.ctx.clearRect(0, 0, this.w, this.h); };

  Particles.prototype.start = function () {
    if (this.running || !this.kinds.length || this.disabled) return;
    this.running = true;
    requestAnimationFrame(this._loop);
  };

  Particles.prototype.stop = function () { this.running = false; };

  Particles.prototype.loop = function (t) {
    if (!this.running) return;
    if (document.hidden || !this.visible) { this.running = false; return; }
    var ctx = this.ctx, w = this.w, h = this.h;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (this.opts.clip) this.opts.clip(ctx, w, h);
    for (var i = 0; i < this.items.length; i++) {
      var p = this.items[i];
      if (!draw(ctx, p, t, w, h)) this.items[i] = make(p.kind, w, h, false);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    requestAnimationFrame(this._loop);
  };

  Particles.prototype.setDisabled = function (off) {
    this.disabled = !!off;
    if (off) { this.stop(); this.clear(); } else this.start();
  };

  SB.Particles = Particles;
  SB.particleKinds = kindsFor;
})();
