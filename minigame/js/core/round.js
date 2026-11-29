// ⚠️ 自动生成：请修改 js/round.js 后运行 npm run sync:minigame
// 一局游戏的核心逻辑（平台无关）：计时、判定、连击、提示、视图缩放、特效与画面渲染
(function () {
  const ZC = window.ZC;
  const { clamp, TAU } = ZC;
  const W = 600, H = 400;
  const S = () => ZC.store.data;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function Round(lv, hooks) {
    Object.assign(this, {
      lv, hooks: hooks || {},
      running: true, paused: false, ended: false,
      hearts: 5, maxHearts: 5, timeLeft: lv.info.time, timeTotal: lv.info.time, elapsed: 0,
      mistakes: 0, hintsUsed: 0, combo: 0, bestCombo: 0, lastFind: 0, comboBonus: 0,
      view: { z: 1, cx: W / 2, cy: H / 2 }, fx: [], hint: null, lastWrong: 0,
      vw: 300, vh: 200, dirty: true,
    });
  }
  const P = Round.prototype;
  const emit = (r, name, ...a) => r.hooks[name] && r.hooks[name](...a);

  // ---------- 视图 ----------
  P.setViewport = function (w, h) { this.vw = w; this.vh = h; this.dirty = true; };
  P.kz = function () { return (this.vw / W) * this.view.z; };
  P.toLogical = function (sx, sy) { const k = this.kz(); return [this.view.cx + (sx - this.vw / 2) / k, this.view.cy + (sy - this.vh / 2) / k]; };
  P.toScreen = function (lx, ly) { const k = this.kz(); return [(lx - this.view.cx) * k + this.vw / 2, (ly - this.view.cy) * k + this.vh / 2]; };
  P.clampView = function () {
    const v = this.view;
    v.z = clamp(v.z, 1, 4);
    v.cx = clamp(v.cx, W / (2 * v.z), W - W / (2 * v.z));
    v.cy = clamp(v.cy, H / (2 * v.z), H - H / (2 * v.z));
    this.dirty = true;
    emit(this, 'onView');
  };
  P.zoomAt = function (sx, sy, nz) {
    const [lx, ly] = this.toLogical(sx, sy);
    this.view.z = clamp(nz, 1, 4);
    const k = this.kz();
    this.view.cx = lx - (sx - this.vw / 2) / k; this.view.cy = ly - (sy - this.vh / 2) / k;
    this.clampView();
  };
  P.pan = function (dx, dy) {
    if (this.view.z <= 1.01) return;
    const k = this.kz();
    this.view.cx -= dx / k; this.view.cy -= dy / k; this.clampView();
  };
  P.animateViewTo = function (z, cx, cy) {
    const from = Object.assign({}, this.view), self = this;
    this.fx = this.fx.filter((f) => f.kind !== 'view');
    this.fx.push({ kind: 'view', t0: now(), dur: 320, step(p) {
      const e = 1 - Math.pow(1 - p, 3);
      self.view.z = from.z + (z - from.z) * e; self.view.cx = from.cx + (cx - from.cx) * e; self.view.cy = from.cy + (cy - from.cy) * e;
      self.clampView();
    } });
  };
  P.cycleZoom = function () {
    const z = this.view.z;
    this.animateViewTo(z < 1.5 ? 2 : z < 2.5 ? 3 : 1, this.view.cx, this.view.cy);
  };

  // ---------- 每帧更新，返回是否需要重绘 ----------
  P.update = function (dt) {
    const t = now();
    if (this.running && !this.paused) {
      this.timeLeft -= dt; this.elapsed += dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.fail('time'); }
    }
    let anim = false;
    this.fx = this.fx.filter((f) => {
      const p = (t - f.t0) / f.dur;
      if (f.step) f.step(Math.min(1, Math.max(0, p)));
      if (p <= 1) anim = true;
      return p <= 1;
    });
    if (this.hint) { if (t < this.hint.until) anim = true; else { this.hint = null; this.dirty = true; } }
    if (this.lv.diffs.some((d) => d.found && t - d.t < 420)) anim = true;
    const need = this.dirty || anim;
    this.dirty = false;
    return need;
  };

  // ---------- 判定 ----------
  P.tap = function (which, sx, sy) {
    if (!this.running || this.paused) return;
    const [lx, ly] = this.toLogical(sx, sy);
    const tol = 10 / this.view.z + 4;
    let best = null, bd = Infinity;
    this.lv.diffs.forEach((d) => {
      const dist = Math.hypot(d.x - lx, d.y - ly);
      if (dist <= d.r + tol && dist < bd) { bd = dist; best = d; }
    });
    if (best && best.found) return;
    if (best) return this.found(best, which);
    const t = now();
    if (t - this.lastWrong < 250) return;
    this.lastWrong = t;
    this.wrong(which, lx, ly);
  };

  P.found = function (d, which, byHint) {
    const t = now();
    d.found = true; d.t = t; d.byHint = !!byHint;
    if (this.hint && this.hint.d === d) this.hint = null;
    ZC.audio.sfx('correct'); ZC.audio.vibrate(25);
    if (!byHint && this.lastFind > 0 && t - this.lastFind < 5000) this.combo++; else this.combo = 1;
    this.lastFind = t;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const cols = ['#ffd43b', '#ff8787', '#74c0fc', '#69db7c', '#f783ac'];
    const parts = [];
    for (let i = 0; i < 9; i++) parts.push({ a: (i / 9) * TAU + Math.random() * 0.4, v: d.r * (1.1 + Math.random() * 0.7), s: 4 + Math.random() * 3, col: cols[i % cols.length] });
    this.fx.push({ kind: 'burst', x: d.x, y: d.y, t0: t, dur: 650, parts });
    if (this.combo >= 2) {
      this.comboBonus += this.combo * 2;
      this.fx.push({ kind: 'text', text: '连击 ×' + this.combo + '!', combo: true, x: d.x, y: d.y - d.r, t0: t, dur: 1000 });
      setTimeout(() => ZC.audio.sfx('combo'), 120);
    } else this.fx.push({ kind: 'text', text: '+1', x: d.x, y: d.y - d.r, t0: t, dur: 1000 });
    S().stats.found++; S().daily.found++;
    this.dirty = true;
    emit(this, 'onFound', d);
    emit(this, 'onHud');
    if (this.lv.diffs.every((x) => x.found)) {
      this.running = false; this.ended = true;
      setTimeout(() => {
        ZC.audio.sfx('win'); ZC.audio.vibrate(60);
        emit(this, 'onWin', ZC.meta.computeWin(this.lv.info, this));
      }, 750);
    }
  };

  P.wrong = function (which, lx, ly) {
    this.hearts--; this.mistakes++; this.combo = 0;
    S().stats.wrong++;
    this.fx.push({ kind: 'x', which, x: lx, y: ly, t0: now(), dur: 700 });
    ZC.audio.sfx('wrong'); ZC.audio.vibrate(120);
    this.dirty = true;
    emit(this, 'onWrong', which);
    emit(this, 'onHud');
    if (this.hearts <= 0) { this.running = false; setTimeout(() => this.fail('hearts'), 500); }
  };

  P.fail = function (reason) {
    if (this.ended || this.failing) return;
    this.failing = true;
    this.running = false; this.paused = true;
    ZC.audio.sfx('fail'); ZC.audio.vibrate(200);
    emit(this, 'onHud');
    emit(this, 'onFail', reason);
  };
  P.revive = function (reason) {
    if (reason === 'time') { this.timeLeft = 60; this.timeTotal += 60; } else this.hearts = 3;
    this.failing = false; this.running = true; this.paused = false;
    emit(this, 'onHud');
  };

  // ---------- 道具：返回 'ok' | 'need' | 'busy' ----------
  P.useHint = function () {
    if (!this.running || this.paused) return 'busy';
    const left = this.lv.diffs.filter((d) => !d.found);
    if (!left.length) return 'busy';
    const t = now();
    if (this.hint && t < this.hint.until) return 'busy';
    if (S().hints <= 0) return 'need';
    S().hints--; this.hintsUsed++; ZC.store.save();
    const d = left[Math.floor(Math.random() * left.length)];
    this.hint = { d, t0: t, until: t + 5000 };
    ZC.audio.sfx('hint');
    if (this.view.z > 1.05) this.animateViewTo(this.view.z, d.x, d.y);
    this.dirty = true;
    emit(this, 'onHud');
    return 'ok';
  };
  P.useTime = function () {
    if (!this.running || this.paused) return 'busy';
    if (S().times <= 0) return 'need';
    S().times--; ZC.store.save();
    this.timeLeft += 60; this.timeTotal += 60;
    ZC.audio.sfx('coin');
    emit(this, 'onHud');
    return 'ok';
  };
  P.revealAll = function () { this.lv.diffs.forEach((d) => { if (!d.found) this.found(d, 1); }); };

  // ---------- 渲染：把第 which 幅图画到 ctx 的 (ox,oy,vw,vh) 区域，dpr 为像素比 ----------
  P.render = function (c, which, ox, oy, dpr) {
    const k = this.kz();
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.beginPath(); c.rect(ox, oy, this.vw, this.vh); c.clip();
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + this.vw / 2 - this.view.cx * k), dpr * (oy + this.vh / 2 - this.view.cy * k));
    ZC.drawScene(c, this.lv, which ? this.lv.B : this.lv.A);
    this.drawMarkers(c, which, k);
    c.restore();
  };

  P.drawMarkers = function (c, which, k) {
    const z = this.view.z, t = now(), u = 1 / k; // u：1 个屏幕像素对应的逻辑单位
    this.lv.diffs.forEach((d) => {
      if (!d.found) return;
      const p = Math.min(1, (t - d.t) / 380);
      const r = d.r * (1 + (1 - p) * 0.6 * Math.sin(p * Math.PI + 0.3));
      c.beginPath(); c.arc(d.x, d.y, r, 0, TAU);
      c.lineWidth = 7 / z; c.strokeStyle = 'rgba(74,47,35,.55)'; c.stroke();
      c.lineWidth = 4 / z; c.strokeStyle = d.byHint ? '#74c0fc' : '#ffd43b'; c.stroke();
    });
    if (this.hint && t < this.hint.until) {
      const d = this.hint.d, ph = (t - this.hint.t0) / 1000;
      const r = d.r * (1.15 + 0.12 * Math.sin(ph * 8));
      c.save();
      if (c.setLineDash) { c.setLineDash([10 / z, 7 / z]); c.lineDashOffset = -ph * 40 / z; }
      c.beginPath(); c.arc(d.x, d.y, r, 0, TAU);
      c.lineWidth = 4 / z; c.strokeStyle = '#ffffff'; c.stroke();
      c.lineWidth = 2 / z; c.strokeStyle = '#ff922b'; c.stroke();
      c.restore();
    }
    this.fx.forEach((f) => {
      const p = (t - f.t0) / f.dur;
      if (p < 0 || p > 1) return;
      if (f.kind === 'x' && f.which === which) {
        const s = (14 / z) * (1 + (1 - p) * 0.3);
        c.globalAlpha = 1 - p * p; c.lineCap = 'round';
        [[7 / z, 'rgba(74,47,35,.6)'], [4.5 / z, '#ff4d4f']].forEach(([lw, col]) => {
          c.beginPath(); c.moveTo(f.x - s, f.y - s); c.lineTo(f.x + s, f.y + s); c.moveTo(f.x + s, f.y - s); c.lineTo(f.x - s, f.y + s);
          c.lineWidth = lw; c.strokeStyle = col; c.stroke();
        });
        c.globalAlpha = 1;
      } else if (f.kind === 'burst') {
        c.globalAlpha = 1 - p;
        f.parts.forEach((pt) => {
          const dist = pt.v * (1 - Math.pow(1 - p, 2));
          ZC.draw.star5(c, f.x + Math.cos(pt.a) * dist, f.y + Math.sin(pt.a) * dist, (pt.s / z) * 1.4, (pt.s / z) * 0.6, pt.col, 0, pt.a);
        });
        c.globalAlpha = 1;
      } else if (f.kind === 'text') {
        const e = p < 0.2 ? p / 0.2 : 1;
        const size = (f.combo ? 24 : 20) * u * (0.6 + 0.4 * e);
        const y = f.y - (p < 0.2 ? p * 3 : 0.6 + (p - 0.2) * 1.6) * 40 * u;
        c.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        c.font = '900 ' + size + 'px "PingFang SC","Microsoft YaHei",sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineJoin = 'round'; c.lineWidth = 5 * u; c.strokeStyle = '#4a2f23';
        c.strokeText(f.text, f.x, y);
        c.fillStyle = f.combo ? '#ffd43b' : '#ffffff'; c.fillText(f.text, f.x, y);
        c.globalAlpha = 1;
      }
    });
  };

  ZC.Round = Round;
})();
