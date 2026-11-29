// ⚠️ 自动生成：请修改 js/puzzle.js 后运行 npm run sync:minigame
// 章节拼图：锯齿拼图块绘制（平台无关，需要 ZC.makeCanvas）
(function () {
  const ZC = window.ZC;
  const COLS = 6, ROWS = 4;
  const cache = {};

  function layout(chapter) {
    const rng = ZC.makeRng(ZC.hashStr('pz' + chapter));
    const hs = [], vs = [];
    for (let j = 0; j < ROWS; j++) { hs.push([]); vs.push([]); for (let i = 0; i < COLS; i++) { hs[j].push(rng.chance(0.5) ? 1 : -1); vs[j].push(rng.chance(0.5) ? 1 : -1); } }
    const order = rng.shuffle([...Array(COLS * ROWS).keys()]);
    return { hs, vs, order };
  }
  function sceneImage(chapter, pw, ph) {
    const key = chapter + '-' + pw + 'x' + ph;
    if (cache[key]) return cache[key];
    const c = ZC.makeCanvas(pw, ph);
    const x = c.getContext('2d');
    x.scale(pw / 600, ph / 400);
    ZC.drawScene(x, ZC.chapterScene(chapter));
    cache[key] = c;
    return c;
  }
  function edgeTo(c, x1, y1, x2, y2, sgn) {
    if (!sgn) { c.lineTo(x2, y2); return; }
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const nx = -uy * sgn, ny = ux * sgn, s = Math.min(L, 60);
    const P = (a, b) => [x1 + ux * a * L + nx * b * s, y1 + uy * a * L + ny * b * s];
    const p1 = P(0.36, 0), a = P(0.42, 0.04), b = P(0.3, 0.26), m = P(0.5, 0.27), d = P(0.7, 0.26), e = P(0.58, 0.04), f = P(0.64, 0);
    c.lineTo(p1[0], p1[1]);
    c.bezierCurveTo(a[0], a[1], b[0], b[1], m[0], m[1]);
    c.bezierCurveTo(d[0], d[1], e[0], e[1], f[0], f[1]);
    c.lineTo(x2, y2);
  }
  function piecePath(c, x0, y0, i, j, cw, ch, L) {
    const x = x0 + i * cw, y = y0 + j * ch;
    c.beginPath(); c.moveTo(x, y);
    edgeTo(c, x, y, x + cw, y, j > 0 ? L.hs[j - 1][i] : 0);
    edgeTo(c, x + cw, y, x + cw, y + ch, i < COLS - 1 ? -L.vs[j][i] : 0);
    edgeTo(c, x + cw, y + ch, x, y + ch, j < ROWS - 1 ? -L.hs[j][i] : 0);
    edgeTo(c, x, y + ch, x, y, i > 0 ? L.vs[j][i - 1] : 0);
    c.closePath();
  }
  // 在 (x0,y0,w,h) 区域绘制拼图；pxScale 为像素密度（用于图片清晰度）
  function draw(c, x0, y0, w, h, chapter, unlocked, pxScale) {
    const L = layout(chapter);
    const img = sceneImage(chapter, Math.round(w * (pxScale || 1)), Math.round(h * (pxScale || 1)));
    const open = new Set(L.order.slice(0, unlocked));
    const cw = w / COLS, ch = h / ROWS;
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const k = j * COLS + i;
      piecePath(c, x0, y0, i, j, cw, ch, L);
      if (open.has(k)) {
        c.save(); c.clip(); c.drawImage(img, x0, y0, w, h); c.restore();
        c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
      } else {
        c.fillStyle = (i + j) % 2 ? '#f2c9a0' : '#d9a37a'; c.fill();
        c.lineWidth = 1.2; c.strokeStyle = 'rgba(120,70,40,.35)'; c.stroke();
      }
    }
  }
  // 第 n 块解锁的碎片中心（0~1 比例）
  function pieceCenter(chapter, n) {
    const k = layout(chapter).order[n];
    if (k === undefined) return null;
    return [((k % COLS) + 0.5) / COLS, (Math.floor(k / COLS) + 0.5) / ROWS];
  }

  ZC.puzzle = { draw, pieceCenter, sceneImage };
})();
