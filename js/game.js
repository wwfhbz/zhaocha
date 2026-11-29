// 网页版对局界面：双画布布局、指针/双指/滚轮输入、HUD、新手引导（核心逻辑在 round.js）
(function () {
  const ZC = window.ZC;
  const { $ } = ZC;
  const S = () => ZC.store.data;

  let R = null, cvs = [], ctxs = [], dpr = 1, cssW = 0, cssH = 0, raf = 0, lastT = 0, timerShown = -1;

  // ---------- 布局 ----------
  function layout() {
    const box = $('#g-pics');
    if (!box || !R) return;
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
    R.setViewport(cssW, cssH);
    R.clampView();
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (!R) return;
    const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0;
    lastT = t;
    if (R.update(dt)) {
      for (let i = 0; i < 2; i++) {
        const c = ctxs[i];
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, cvs[i].width, cvs[i].height);
        R.render(c, i, 0, 0, dpr);
      }
    }
    const ts = Math.ceil(R.timeLeft);
    if (ts !== timerShown) { timerShown = ts; updateHud(); }
  }

  // ---------- HUD ----------
  function bump(e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  function updateHud() {
    if (!R) return;
    $('#g-hearts').textContent = R.hearts;
    $('#g-time').textContent = Math.ceil(R.timeLeft) + 's';
    $('#g-time').parentElement.classList.toggle('warn', R.timeLeft <= 15 && R.running);
    $('#t-hint b').textContent = S().hints > 0 ? S().hints : '+';
    $('#t-time b').textContent = S().times > 0 ? S().times : '+';
    const n = R.lv.diffs.filter((d) => d.found).length;
    [...$('#g-slots').children].forEach((s, i) => s.classList.toggle('on', i < n));
  }
  function buildSlots() {
    const box = $('#g-slots');
    box.innerHTML = '';
    R.lv.diffs.forEach(() => { const s = document.createElement('i'); s.className = 'slot'; box.appendChild(s); });
  }

  // ---------- 输入 ----------
  function bindInput(cv, which) {
    const pts = new Map();
    let pinch = null, drag = null;
    const rel = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ZC.audio.unlock();
      try { cv.setPointerCapture(e.pointerId); } catch (er) {}
      const p = rel(e);
      pts.set(e.pointerId, p);
      if (pts.size === 1) drag = { sx: p[0], sy: p[1], lx: p[0], ly: p[1], t: performance.now(), moved: false };
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = { d0: Math.hypot(a[0] - b[0], a[1] - b[1]), z0: R.view.z };
        drag = null;
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !R) return;
      const p = rel(e);
      pts.set(e.pointerId, p);
      if (pinch && pts.size >= 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        R.zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (pinch.z0 * d) / Math.max(20, pinch.d0));
      } else if (drag) {
        if (Math.hypot(p[0] - drag.sx, p[1] - drag.sy) > 8) drag.moved = true;
        if (drag.moved) R.pan(p[0] - drag.lx, p[1] - drag.ly);
        drag.lx = p[0]; drag.ly = p[1];
      }
    });
    const end = (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pinch) { if (pts.size < 2) pinch = null; drag = null; return; }
      if (R && drag && !drag.moved && performance.now() - drag.t < 600 && e.type === 'pointerup') R.tap(which, drag.sx, drag.sy);
      drag = null;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (!R) return;
      const p = rel(e);
      R.zoomAt(p[0], p[1], R.view.z * Math.exp(-e.deltaY * 0.0018));
    }, { passive: false });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------- 新手引导 ----------
  function positionTutorial() {
    const tut = $('#g-tut');
    if (!tut || tut.hidden || !R) return;
    const d = R.lv.diffs.find((x) => !x.found);
    if (!d) return;
    const [sx, sy] = R.toScreen(d.x, d.y);
    const pr = cvs[1].parentElement.getBoundingClientRect(), br = $('#g-pics').getBoundingClientRect();
    tut.style.left = pr.left - br.left + sx + 'px';
    tut.style.top = pr.top - br.top + sy + 'px';
    tut.classList.toggle('up', sy > cssH * 0.45);
  }

  // ---------- 流程 ----------
  function start(lv) {
    R = new ZC.Round(lv, {
      onHud: updateHud,
      onView() {
        const zb = $('#t-zoom span'); if (zb) zb.textContent = R.view.z > 1.05 ? '×' + R.view.z.toFixed(1) : '放大';
        positionTutorial();
      },
      onFound() {
        if (!$('#g-tut').hidden) { $('#g-tut').hidden = true; S().tutorial = true; ZC.store.save(); }
      },
      onWrong(which) { const p = cvs[which].parentElement; p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); bump($('#g-hearts').parentElement); },
      onWin: (r) => ZC.ui.showWin(r),
      onFail: (reason) => ZC.ui.showFail(reason, () => R.revive(reason)),
    });
    $('#g-level').textContent = lv.info.daily ? '每日挑战' : '第 ' + lv.info.level + ' 关';
    $('#g-theme').textContent = ZC.THEMES[lv.info.theme].name;
    buildSlots();
    ZC.ui.show('game');
    $('#g-tut').hidden = S().tutorial || lv.info.level !== 1;
    requestAnimationFrame(() => { layout(); positionTutorial(); });
    timerShown = -1; lastT = 0; updateHud();
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; R = null; }
  function pause() { if (R) R.paused = true; }
  function resume() { if (R && !R.failing) { R.paused = false; lastT = 0; } }

  function useHint() {
    if (!R) return;
    if (R.useHint() === 'need') ZC.ui.needItem('hints', () => { updateHud(); R.useHint(); }, pause, resume);
  }
  function useTime() {
    if (!R) return;
    const r = R.useTime();
    if (r === 'need') ZC.ui.needItem('times', () => { updateHud(); useTime(); }, pause, resume);
    else if (r === 'ok') { bump($('#g-time').parentElement); ZC.ui.toast('时间 +60 秒'); }
  }

  function init() {
    cvs = [$('#cvA'), $('#cvB')];
    ctxs = cvs.map((c) => c.getContext('2d'));
    cvs.forEach(bindInput);
    window.addEventListener('resize', () => { if (R) layout(); });
    $('#t-hint').onclick = useHint;
    $('#t-time').onclick = useTime;
    $('#t-zoom').onclick = () => { if (R) { ZC.audio.sfx('tap'); R.cycleZoom(); } };
    $('#g-back').onclick = () => { ZC.audio.sfx('tap'); pause(); ZC.ui.showPause(); };
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && R && R.running && !R.paused) { pause(); ZC.ui.showPause(); }
    });
  }

  ZC.game = { init, start, stop, pause, resume, revealAll: () => R && R.revealAll(), get round() { return R; } };
})();
