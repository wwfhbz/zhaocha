// 对局：双图渲染、同步缩放/拖拽、点击判定、连击、提示、计时
(function () {
  const ZC = window.ZC;
  const { $, clamp, TAU } = ZC;
  const W = 600, H = 400;
  const S = () => ZC.store.data;

  const G = {
    lv: null, running: false, paused: false,
    hearts: 5, maxHearts: 5, timeLeft: 0, timeTotal: 0, elapsed: 0,
    mistakes: 0, hintsUsed: 0, combo: 0, bestCombo: 0, lastFind: 0, comboBonus: 0,
    view: { z: 1, cx: W / 2, cy: H / 2 },
    fx: [], hint: null, lastWrong: 0,
  };
  let cvs = [], ctxs = [], dpr = 1, cssW = 0, cssH = 0, raf = 0, lastT = 0, dirty = true, timerShown = -1;

  // ---------- 布局 ----------
  function layout() {
    const box = $('#g-pics');
    if (!box || !G.lv) return;
    const bw = box.clientWidth, bh = box.clientHeight, gap = 8;
    const colW = Math.min(bw, ((bh - gap) / 2) * 1.5);
    const rowW = Math.min((bw - gap) / 2, bh * 1.5);
    const row = rowW > colW * 1.08;
    box.classList.toggle('row', row);
    cssW = Math.floor(row ? rowW : colW); cssH = Math.floor(cssW / 1.5);
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cvs.forEach((cv) => {
      cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
      cv.width = Math.round(cssW * dpr); cv.height = Math.round(cssH * dpr);
    });
    dirty = true;
    positionTutorial();
  }

  // ---------- 坐标换算 ----------
  const kScale = () => cssW / W;
  function toLogical(sx, sy) {
    const v = G.view, k = kScale() * v.z;
    return [v.cx + (sx - cssW / 2) / k, v.cy + (sy - cssH / 2) / k];
  }
  function toScreen(lx, ly) {
    const v = G.view, k = kScale() * v.z;
    return [(lx - v.cx) * k + cssW / 2, (ly - v.cy) * k + cssH / 2];
  }
  function clampView() {
    const v = G.view;
    v.z = clamp(v.z, 1, 4);
    v.cx = clamp(v.cx, W / (2 * v.z), W - W / (2 * v.z));
    v.cy = clamp(v.cy, H / (2 * v.z), H - H / (2 * v.z));
    dirty = true;
    const zb = $('#t-zoom span'); if (zb) zb.textContent = v.z > 1.05 ? '×' + v.z.toFixed(1) : '放大';
    positionTutorial();
  }
  function zoomAt(sx, sy, nz) {
    const [lx, ly] = toLogical(sx, sy);
    G.view.z = clamp(nz, 1, 4);
    const k = kScale() * G.view.z;
    G.view.cx = lx - (sx - cssW / 2) / k; G.view.cy = ly - (sy - cssH / 2) / k;
    clampView();
  }
  function animateViewTo(z, cx, cy) {
    const from = Object.assign({}, G.view), t0 = performance.now();
    G.fx.push({ kind: 'view', t0, dur: 320, step(p) {
      const e = 1 - Math.pow(1 - p, 3);
      G.view.z = from.z + (z - from.z) * e; G.view.cx = from.cx + (cx - from.cx) * e; G.view.cy = from.cy + (cy - from.cy) * e;
      clampView();
    } });
  }

  // ---------- 渲染 ----------
  function render(now) {
    const lv = G.lv;
    [lv.A, lv.B].forEach((objs, i) => {
      const c = ctxs[i];
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, cvs[i].width, cvs[i].height);
      const k = (cvs[i].width / W) * G.view.z;
      c.setTransform(k, 0, 0, k, cvs[i].width / 2 - G.view.cx * k, cvs[i].height / 2 - G.view.cy * k);
      ZC.drawScene(c, lv, objs);
      drawMarkers(c, i, now);
    });
  }
  function drawMarkers(c, which, now) {
    const z = G.view.z;
    G.lv.diffs.forEach((d) => {
      if (!d.found) return;
      const p = Math.min(1, (now - d.t) / 380);
      const sc = 1 + (1 - p) * 0.6 * Math.sin(p * Math.PI + 0.3);
      const r = d.r * sc;
      c.beginPath(); c.arc(d.x, d.y, r, 0, TAU);
      c.lineWidth = 7 / z; c.strokeStyle = 'rgba(74,47,35,.55)'; c.stroke();
      c.lineWidth = 4 / z; c.strokeStyle = d.byHint ? '#74c0fc' : '#ffd43b'; c.stroke();
    });
    if (G.hint && now < G.hint.until) {
      const d = G.hint.d, ph = (now - G.hint.t0) / 1000;
      const r = d.r * (1.15 + 0.12 * Math.sin(ph * 8));
      c.save(); c.setLineDash([10 / z, 7 / z]); c.lineDashOffset = -ph * 40 / z;
      c.beginPath(); c.arc(d.x, d.y, r, 0, TAU);
      c.lineWidth = 4 / z; c.strokeStyle = '#ffffff'; c.stroke();
      c.lineWidth = 2 / z; c.strokeStyle = '#ff922b'; c.stroke();
      c.restore();
    }
    G.fx.forEach((f) => {
      const p = (now - f.t0) / f.dur;
      if (p < 0 || p > 1) return;
      if (f.kind === 'x' && f.which === which) {
        const s = 14 / z * (1 + (1 - p) * 0.3);
        c.globalAlpha = 1 - p * p;
        c.lineCap = 'round';
        [[7 / z, 'rgba(74,47,35,.6)'], [4.5 / z, '#ff4d4f']].forEach(([lw, col]) => {
          c.beginPath(); c.moveTo(f.x - s, f.y - s); c.lineTo(f.x + s, f.y + s); c.moveTo(f.x + s, f.y - s); c.lineTo(f.x - s, f.y + s);
          c.lineWidth = lw; c.strokeStyle = col; c.stroke();
        });
        c.globalAlpha = 1;
      } else if (f.kind === 'burst') {
        c.globalAlpha = 1 - p;
        f.parts.forEach((pt) => {
          const dist = pt.v * (1 - Math.pow(1 - p, 2));
          ZC.draw.star5(c, f.x + Math.cos(pt.a) * dist, f.y + Math.sin(pt.a) * dist, pt.s / z * 1.4, pt.s / z * 0.6, pt.col, 0, pt.a);
        });
        c.globalAlpha = 1;
      }
    });
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
    lastT = now;
    if (G.running && !G.paused) {
      G.timeLeft -= dt; G.elapsed += dt;
      if (G.timeLeft <= 0) { G.timeLeft = 0; updateHud(); fail('time'); }
    }
    let anim = false;
    G.fx = G.fx.filter((f) => {
      const p = (now - f.t0) / f.dur;
      if (f.step) f.step(Math.min(1, Math.max(0, p)));
      if (p <= 1) anim = true;
      return p <= 1;
    });
    if (G.hint && now < G.hint.until) anim = true;
    if (G.lv && G.lv.diffs.some((d) => d.found && now - d.t < 420)) anim = true;
    if (G.hint && now >= G.hint.until && G.hint.until > 0) { G.hint = null; dirty = true; }
    if (dirty || anim) { render(now); dirty = false; }
    const ts = Math.ceil(G.timeLeft);
    if (ts !== timerShown) { timerShown = ts; updateHud(); }
  }

  // ---------- HUD ----------
  function updateHud() {
    $('#g-hearts').textContent = G.hearts;
    const t = $('#g-time');
    t.textContent = Math.ceil(G.timeLeft) + 's';
    t.parentElement.classList.toggle('warn', G.timeLeft <= 15 && G.running);
    $('#t-hint b').textContent = S().hints > 0 ? S().hints : '+';
    $('#t-time b').textContent = S().times > 0 ? S().times : '+';
  }
  function buildSlots() {
    const box = $('#g-slots');
    box.innerHTML = '';
    G.lv.diffs.forEach((d, i) => {
      const s = document.createElement('i');
      s.className = 'slot' + (d.found ? ' on' : '');
      s.dataset.i = i;
      box.appendChild(s);
    });
  }
  function refreshSlots() {
    const n = G.lv.diffs.filter((d) => d.found).length;
    [...$('#g-slots').children].forEach((s, i) => s.classList.toggle('on', i < n));
  }
  function popText(text, which, lx, ly, cls) {
    const pic = cvs[which].parentElement;
    const [sx, sy] = toScreen(lx, ly);
    const e = document.createElement('div');
    e.className = 'pop-text ' + (cls || '');
    e.textContent = text;
    e.style.left = sx + 'px'; e.style.top = sy + 'px';
    pic.appendChild(e);
    setTimeout(() => e.remove(), 1000);
  }

  // ---------- 判定 ----------
  function tap(which, sx, sy) {
    if (!G.running || G.paused) return;
    ZC.audio.unlock();
    const [lx, ly] = toLogical(sx, sy);
    const tol = 10 / G.view.z + 4;
    let best = null, bd = Infinity;
    G.lv.diffs.forEach((d) => {
      const dist = Math.hypot(d.x - lx, d.y - ly);
      if (dist <= d.r + tol && dist < bd) { bd = dist; best = d; }
    });
    if (best && best.found) return;
    if (best) return found(best, which);
    const now = performance.now();
    if (now - G.lastWrong < 250) return;
    G.lastWrong = now;
    wrong(which, lx, ly);
  }

  function found(d, which, byHint) {
    const now = performance.now();
    d.found = true; d.t = now; d.byHint = !!byHint;
    if (G.hint && G.hint.d === d) G.hint = null;
    ZC.audio.sfx('correct'); ZC.audio.vibrate(25);
    if (!byHint && now - G.lastFind < 5000 && G.lastFind > 0) G.combo++; else G.combo = 1;
    G.lastFind = now;
    G.bestCombo = Math.max(G.bestCombo, G.combo);
    const cols = ['#ffd43b', '#ff8787', '#74c0fc', '#69db7c', '#f783ac'];
    for (let w = 0; w < 2; w++) {
      const parts = [];
      for (let i = 0; i < 9; i++) parts.push({ a: (i / 9) * TAU + Math.random() * 0.4, v: d.r * (1.1 + Math.random() * 0.7), s: 4 + Math.random() * 3, col: cols[i % cols.length] });
      G.fx.push({ kind: 'burst', which: w, x: d.x, y: d.y, t0: now, dur: 650, parts });
    }
    if (G.combo >= 2) {
      G.comboBonus += G.combo * 2;
      popText('连击 ×' + G.combo + '!', which, d.x, d.y - d.r, 'combo');
      setTimeout(() => ZC.audio.sfx('combo'), 120);
    } else popText('+1', which, d.x, d.y - d.r);
    S().stats.found++; S().daily.found++;
    dirty = true;
    refreshSlots();
    hideTutorial(true);
    if (G.lv.diffs.every((x) => x.found)) {
      G.running = false;
      setTimeout(win, 750);
    }
  }

  function wrong(which, lx, ly) {
    G.hearts--; G.mistakes++; G.combo = 0;
    S().stats.wrong++;
    G.fx.push({ kind: 'x', which, x: lx, y: ly, t0: performance.now(), dur: 700 });
    ZC.audio.sfx('wrong'); ZC.audio.vibrate([60, 40, 60]);
    const pic = cvs[which].parentElement;
    pic.classList.remove('shake'); void pic.offsetWidth; pic.classList.add('shake');
    const hp = $('#g-hearts').parentElement;
    hp.classList.remove('bump'); void hp.offsetWidth; hp.classList.add('bump');
    updateHud(); dirty = true;
    if (G.hearts <= 0) { G.running = false; setTimeout(() => fail('hearts'), 500); }
  }

  // ---------- 道具 ----------
  function useHint() {
    if (!G.running || G.paused) return;
    const left = G.lv.diffs.filter((d) => !d.found);
    if (!left.length) return;
    if (G.hint && performance.now() < G.hint.until) return;
    if (S().hints <= 0) return ZC.ui.needItem('hints', () => { updateHud(); useHint(); }, pause, resume);
    S().hints--; G.hintsUsed++; ZC.store.save();
    const d = left[Math.floor(Math.random() * left.length)];
    const now = performance.now();
    G.hint = { d, t0: now, until: now + 5000 };
    ZC.audio.sfx('hint');
    if (G.view.z > 1.05) animateViewTo(G.view.z, d.x, d.y);
    updateHud(); dirty = true;
  }
  function useTime() {
    if (!G.running || G.paused) return;
    if (S().times <= 0) return ZC.ui.needItem('times', () => { updateHud(); useTime(); }, pause, resume);
    S().times--; ZC.store.save();
    G.timeLeft += 60; G.timeTotal += 60;
    ZC.audio.sfx('coin');
    const t = $('#g-time').parentElement; t.classList.remove('bump'); void t.offsetWidth; t.classList.add('bump');
    ZC.ui.toast('时间 +60 秒');
    updateHud();
  }
  function cycleZoom() {
    if (!G.lv) return;
    ZC.audio.sfx('tap');
    const z = G.view.z;
    const nz = z < 1.5 ? 2 : z < 2.5 ? 3 : 1;
    animateViewTo(nz, G.view.cx, G.view.cy);
  }

  // ---------- 输入（指针/双指缩放/滚轮）----------
  function bindInput(cv, which) {
    const pts = new Map();
    let pinch = null, drag = null;
    const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      const p = rel(e);
      pts.set(e.pointerId, p);
      if (pts.size === 1) drag = { sx: p[0], sy: p[1], lx: p[0], ly: p[1], t: performance.now(), moved: false };
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: G.view.z };
        drag = null;
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      const p = rel(e);
      pts.set(e.pointerId, p);
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (pinch.z0 * d) / Math.max(20, pinch.d0));
      } else if (drag) {
        const dx = p[0] - drag.lx, dy = p[1] - drag.ly;
        if (Math.hypot(p[0] - drag.sx, p[1] - drag.sy) > 8) drag.moved = true;
        if (drag.moved && G.view.z > 1.01) {
          const k = kScale() * G.view.z;
          G.view.cx -= dx / k; G.view.cy -= dy / k; clampView();
        }
        drag.lx = p[0]; drag.ly = p[1];
      }
    });
    const end = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pinch) { if (pts.size < 2) pinch = null; drag = null; return; }
      if (drag && !drag.moved && performance.now() - drag.t < 600 && e.type === 'pointerup') tap(which, drag.sx, drag.sy);
      drag = null;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = rel(e);
      zoomAt(p[0], p[1], G.view.z * Math.exp(-e.deltaY * 0.0018));
    }, { passive: false });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------- 新手引导 ----------
  function showTutorial() {
    const tut = $('#g-tut');
    if (S().tutorial || !G.lv || G.lv.info.level !== 1) { tut.hidden = true; return; }
    tut.hidden = false;
    positionTutorial();
  }
  function positionTutorial() {
    const tut = $('#g-tut');
    if (!tut || tut.hidden || !G.lv) return;
    const d = G.lv.diffs.find((x) => !x.found);
    if (!d) return;
    const [sx, sy] = toScreen(d.x, d.y);
    const pic = cvs[1].parentElement, box = $('#g-pics');
    const pr = pic.getBoundingClientRect(), br = box.getBoundingClientRect();
    tut.style.left = pr.left - br.left + sx + 'px';
    tut.style.top = pr.top - br.top + sy + 'px';
    tut.classList.toggle('up', sy > cssH * 0.45);
  }
  function hideTutorial(done) {
    const tut = $('#g-tut');
    if (tut.hidden) return;
    tut.hidden = true;
    if (done) { S().tutorial = true; ZC.store.save(); }
  }

  // ---------- 流程 ----------
  function start(lv) {
    G.lv = lv;
    G.running = true; G.paused = false;
    G.hearts = G.maxHearts = 5;
    G.timeLeft = G.timeTotal = lv.info.time; G.elapsed = 0;
    G.mistakes = 0; G.hintsUsed = 0; G.combo = 0; G.bestCombo = 0; G.lastFind = 0; G.comboBonus = 0;
    G.fx = []; G.hint = null;
    G.view = { z: 1, cx: W / 2, cy: H / 2 };
    $('#g-level').textContent = lv.info.daily ? '每日挑战' : '第 ' + lv.info.level + ' 关';
    $('#g-theme').textContent = ZC.THEMES[lv.info.theme].name;
    buildSlots();
    ZC.ui.show('game');
    requestAnimationFrame(() => { layout(); clampView(); showTutorial(); });
    timerShown = -1; updateHud();
    lastT = 0;
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function stop() { G.running = false; if (raf) cancelAnimationFrame(raf); raf = 0; G.lv = null; }
  function pause() { G.paused = true; }
  function resume() { G.paused = false; lastT = 0; }

  function win() {
    const info = G.lv.info, st = S();
    let stars = 3;
    if (G.mistakes > 2 || G.hintsUsed > 1) stars--;
    if (G.timeLeft < G.timeTotal * 0.25) stars--;
    stars = Math.max(1, stars);
    const used = Math.round(G.elapsed);
    const coins = 10 + info.diffs * 3 + stars * 5 + G.comboBonus + (info.daily ? 100 : 0);
    st.coins += coins;
    st.stats.cleared++;
    st.stats.bestCombo = Math.max(st.stats.bestCombo, G.bestCombo);
    if (!st.stats.fastest || used < st.stats.fastest) st.stats.fastest = used;
    if (stars === 3) { st.stats.perfect++; st.daily.perfect++; }
    st.daily.levels++;
    let newPiece = false, chapterDone = false;
    if (info.daily) {
      if (!st.daily.challenge) st.stats.dailyDone++;
      st.daily.challenge = true;
      const prev = st.dailyBest[ZC.todayStr()];
      if (!prev || used < prev) st.dailyBest[ZC.todayStr()] = used;
    } else {
      const key = String(info.level);
      st.stars[key] = Math.max(st.stars[key] || 0, stars);
      if (info.level === st.level) {
        st.level++;
        newPiece = true;
        if (info.piece === ZC.LEVELS_PER_CHAPTER - 1) { chapterDone = true; st.stats.puzzles++; }
      }
    }
    ZC.store.save();
    ZC.audio.sfx('win'); ZC.audio.vibrate([30, 50, 30]);
    ZC.ui.showWin({ info, stars, used, coins, combo: G.bestCombo, mistakes: G.mistakes, newPiece, chapterDone });
    ZC.ui.checkAch();
  }

  function fail(reason) {
    if (!G.lv || G.paused) return;
    G.running = false; G.paused = true;
    ZC.audio.sfx('fail'); ZC.audio.vibrate(200);
    ZC.ui.showFail(reason, (how) => {
      if (reason === 'time') { G.timeLeft = 60; G.timeTotal += 60; } else { G.hearts = 3; }
      G.running = true; resume(); updateHud();
    });
  }

  function revealAll() { // 调试/测试用
    G.lv.diffs.forEach((d) => { if (!d.found) found(d, 1); });
  }

  function init() {
    cvs = [$('#cvA'), $('#cvB')];
    ctxs = cvs.map((c) => c.getContext('2d'));
    cvs.forEach(bindInput);
    window.addEventListener('resize', () => { if (G.lv) { layout(); clampView(); } });
    $('#t-hint').onclick = useHint;
    $('#t-time').onclick = useTime;
    $('#t-zoom').onclick = cycleZoom;
    $('#g-back').onclick = () => { ZC.audio.sfx('tap'); pause(); ZC.ui.showPause(); };
    $('#g-tut').addEventListener('pointerdown', (e) => e.stopPropagation());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && G.lv && G.running && !G.paused) { pause(); ZC.ui.showPause(); }
    });
  }

  ZC.game = { init, start, stop, pause, resume, revealAll, G, get running() { return G.running; } };
})();
