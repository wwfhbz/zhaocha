// ⚠️ 自动生成：请修改 js/draw.js 后运行 npm run sync:minigame
// 矢量绘图库：卡通描边风格的所有物件与场景背景（纯代码绘制，无图片素材）
(function () {
  const ZC = window.ZC;
  const { TAU, P, HUES, shade, alpha } = ZC;
  const OL = '#4a2f23';
  const LW = 2.4;

  // ---------- 基础图元 ----------
  function paint(c, fill, lw) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw !== 0) {
      c.lineWidth = lw || LW; c.strokeStyle = OL; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke();
    }
  }
  function circle(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, TAU); paint(c, fill, lw); }
  function ellipse(c, x, y, rx, ry, fill, lw, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); paint(c, fill, lw); }
  function rrect(c, x, y, w, h, r, fill, lw) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    paint(c, fill, lw);
  }
  function poly(c, pts, fill, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); paint(c, fill, lw);
  }
  function line(c, x1, y1, x2, y2, lw, col) {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.lineWidth = lw || LW; c.strokeStyle = col || OL; c.lineCap = 'round'; c.stroke();
  }
  // 多个圆的并集（统一外描边）
  function blob(c, circles, fill, lw) {
    lw = lw || LW;
    c.lineWidth = lw * 2; c.strokeStyle = OL;
    circles.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); });
    c.fillStyle = fill;
    circles.forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
  }
  // 粗线条带描边（珊瑚、海草等）
  function thickPath(c, pts, w, col) {
    const tr = () => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    tr(); c.lineWidth = w + LW * 2; c.strokeStyle = OL; c.stroke();
    tr(); c.lineWidth = w; c.strokeStyle = col; c.stroke();
  }
  function star5(c, x, y, R, r, fill, lw, rot) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5 + (rot || 0);
      const rr = i % 2 ? r : R;
      pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    poly(c, pts, fill, lw);
  }
  function eyes(c, x1, x2, y, r) { circle(c, x1, y, r || 1.8, OL, 0); circle(c, x2, y, r || 1.8, OL, 0); }
  function sprinkles(c, pts) {
    const cols = ['#ff6b6b', '#4dabf7', '#ffd43b', '#51cf66', '#ffffff'];
    pts.forEach(([x, y, a], i) => {
      c.save(); c.translate(x, y); c.rotate(a);
      c.fillStyle = cols[i % cols.length]; c.fillRect(-2.5, -1, 5, 2); c.restore();
    });
  }
  const col = (k) => P[k] || k;

  // ---------- 物件库 ----------
  // r: 近似半径；bot: 中心到底部距离（站立物件）；asym: 镜像可见；rotOK: 旋转可见
  // details: 可切换的细节；variants: 形态数量；c1/c2/c3: 可选颜色
  const T = {};

  // ===== 小镇 =====
  T.house = {
    r: 46, bot: 42, asym: true, s: [0.85, 1.1], c1: ['yellow', 'white', 'pink', 'orange', 'cyan'], c2: ['red', 'blue', 'brown', 'violet', 'green'], c3: ['brown', 'blue', 'red', 'green'],
    details: ['chimney', 'round', 'smoke'], dOK: { smoke: (o) => o.d.chimney },
    draw(c, o) {
      const d = o.d;
      if (d.chimney) {
        rrect(c, 18, -46, 12, 24, 2, '#b5651d');
        if (d.smoke) { circle(c, 26, -55, 5, '#e9ecef', 1.6); circle(c, 33, -65, 7, '#e9ecef', 1.6); }
      }
      rrect(c, -34, -10, 68, 52, 4, col(o.c1));
      poly(c, [-44, -6, 0, -46, 44, -6], col(o.c2));
      rrect(c, 6, 10, 18, 32, 3, col(o.c3)); circle(c, 20, 27, 1.8, OL, 0);
      rrect(c, -26, 4, 22, 18, 3, '#bde0fe'); line(c, -15, 4, -15, 22, 1.5); line(c, -26, 13, -4, 13, 1.5);
      if (d.round) circle(c, 0, -21, 7, '#bde0fe');
    },
  };
  T.tree = {
    r: 42, bot: 42, s: [0.8, 1.15], c1: ['green', 'lime', 'teal'], details: ['apples', 'hole'],
    draw(c, o) {
      rrect(c, -6, 4, 12, 38, 3, '#a0673e');
      if (o.d.hole) ellipse(c, 0, 20, 3, 4.5, OL, 0);
      blob(c, [[0, -20, 22], [-17, -6, 16], [17, -6, 16], [0, 4, 15]], col(o.c1));
      ellipse(c, -8, -26, 6, 4, 'rgba(255,255,255,.35)', 0, -0.5);
      if (o.d.apples) [[-12, -12], [8, -24], [14, 0], [-4, 2], [2, -10]].forEach(([x, y]) => circle(c, x, y, 3.4, '#ff4d4f', 1.5));
    },
  };
  T.pine = {
    r: 44, bot: 44, s: [0.8, 1.15], c1: ['green', 'teal'], details: ['star', 'balls'],
    draw(c, o) {
      rrect(c, -5, 26, 10, 18, 2, '#a0673e');
      const g = shade(col(o.c1), -0.18);
      poly(c, [-28, 30, 0, -4, 28, 30], g);
      poly(c, [-23, 12, 0, -22, 23, 12], g);
      poly(c, [-17, -6, 0, -38, 17, -6], g);
      if (o.d.balls) [[-10, 22, '#ff6b6b'], [10, 18, '#4dabf7'], [-4, 4, '#ffd43b'], [7, -10, '#f783ac']].forEach(([x, y, f]) => circle(c, x, y, 3, f, 1.3));
      if (o.d.star) star5(c, 0, -40, 8, 3.5, '#ffd43b', 1.6);
    },
  };
  T.flower = {
    r: 16, bot: 18, s: [0.8, 1.2], variants: 3, c1: ['red', 'pink', 'violet', 'orange', 'blue', 'yellow'], c2: ['yellow', 'white', 'orange'], details: ['leaf'],
    draw(c, o) {
      line(c, 0, -4, 0, 18, 3, '#2f9e44');
      if (o.d.leaf) ellipse(c, 6, 10, 6, 3, '#51cf66', 1.4, -0.5);
      const n = 5 + o.v;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        circle(c, Math.cos(a) * 7, -6 + Math.sin(a) * 7, 5, col(o.c1), 1.5);
      }
      circle(c, 0, -6, 4.5, col(o.c2), 1.5);
    },
  };
  T.bush = {
    r: 24, bot: 14, s: [0.8, 1.2], c1: ['green', 'lime', 'teal'], details: ['berries', 'flowers'],
    draw(c, o) {
      blob(c, [[-13, 3, 12], [0, -5, 15], [13, 3, 12], [0, 6, 10]], col(o.c1));
      if (o.d.berries) [[-10, 0], [-2, -10], [8, -4], [14, 6], [-14, 8]].forEach(([x, y]) => circle(c, x, y, 2.6, '#e03131', 1.2));
      if (o.d.flowers) [[-6, 2], [6, -9], [10, 6]].forEach(([x, y]) => { circle(c, x, y, 3.5, '#fff', 1.2); circle(c, x, y, 1.4, '#fab005', 0); });
    },
  };
  T.fence = {
    r: 34, bot: 18, s: [0.8, 1.1], variants: 2, c1: ['white', 'brown', 'yellow'],
    draw(c, o) {
      const n = 3 + o.v, w = 10, gap = 4, tot = n * w + (n - 1) * gap, x0 = -tot / 2;
      rrect(c, x0 - 3, -6, tot + 6, 5, 2, shade(col(o.c1), -0.1));
      rrect(c, x0 - 3, 7, tot + 6, 5, 2, shade(col(o.c1), -0.1));
      for (let i = 0; i < n; i++) {
        const x = x0 + i * (w + gap);
        poly(c, [x, 18, x, -12, x + w / 2, -19, x + w, -12, x + w, 18], col(o.c1));
      }
    },
  };
  T.cat = {
    r: 24, bot: 20, asym: true, s: [0.85, 1.15], c1: ['orange', 'gray', 'white', 'dark', 'brown'], details: ['collar', 'stripes'],
    draw(c, o) {
      const f = col(o.c1);
      c.beginPath(); c.moveTo(12, 14); c.quadraticCurveTo(30, 12, 24, -6);
      c.lineWidth = 9; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke(); c.lineWidth = 5; c.strokeStyle = f; c.stroke();
      ellipse(c, 2, 8, 15, 12, f);
      if (o.d.stripes) { line(c, 2, -3, 4, 4, 2); line(c, 9, -1, 10, 6, 2); line(c, 14, 3, 14, 9, 2); }
      ellipse(c, -6, 18, 5, 3, f, 1.6); ellipse(c, 8, 18, 5, 3, f, 1.6);
      poly(c, [-22, -14, -20, -26, -12, -18], f); poly(c, [-4, -18, 2, -27, 4, -14], f);
      circle(c, -10, -9, 11, f);
      eyes(c, -14, -5, -10, 1.8);
      poly(c, [-11, -6, -8, -6, -9.5, -4.5], '#ff8fab', 0);
      if (o.d.collar) { c.beginPath(); c.arc(-10, -9, 11, 0.6, 2.4); c.lineWidth = 3; c.strokeStyle = '#e03131'; c.stroke(); circle(c, -10, 2.5, 2.4, '#fcc419', 1.2); }
    },
  };
  T.mushroom = {
    r: 15, bot: 14, s: [0.8, 1.25], c1: ['red', 'orange', 'brown', 'violet'], details: ['dots'],
    draw(c, o) {
      rrect(c, -5, -2, 10, 16, 4, '#fff4e6');
      c.beginPath(); c.moveTo(-15, 0); c.quadraticCurveTo(-14, -17, 0, -17); c.quadraticCurveTo(14, -17, 15, 0); c.closePath();
      paint(c, col(o.c1));
      if (o.d.dots) { circle(c, -6, -8, 2.6, '#fff', 0); circle(c, 5, -11, 2.2, '#fff', 0); circle(c, 8, -4, 1.8, '#fff', 0); }
    },
  };
  T.mailbox = {
    r: 22, bot: 26, asym: true, s: [0.85, 1.1], c1: ['blue', 'red', 'green', 'violet'], details: ['flag'],
    draw(c, o) {
      rrect(c, -3, 0, 6, 26, 2, '#a0673e');
      c.beginPath(); c.moveTo(-14, 2); c.lineTo(-14, -10); c.arc(-4, -10, 10, Math.PI, 0); c.lineTo(14, 2); c.lineTo(6, 2); c.closePath();
      paint(c, col(o.c1));
      rrect(c, 6, -20, 10, 22, 3, shade(col(o.c1), -0.2));
      if (o.d.flag) { line(c, 18, -2, 18, -24, 2); poly(c, [18, -24, 28, -21, 18, -17], '#ff4d4f', 1.4); }
      else { line(c, 18, -2, 18, -10, 2); poly(c, [18, -10, 28, -10, 26, -5, 18, -5], '#ff4d4f', 1.4); }
    },
  };
  T.cloud = {
    r: 34, s: [0.8, 1.25], variants: 2, c1: ['white'],
    draw(c, o) {
      const pts = o.v ? [[-20, 4, 12], [-6, -6, 16], [12, -2, 13], [24, 6, 9], [2, 7, 12]] : [[-18, 3, 13], [0, -6, 17], [18, 3, 12], [0, 7, 12]];
      blob(c, pts, col(o.c1), 2);
    },
  };
  T.bird = {
    r: 13, asym: true, s: [0.8, 1.2], c1: ['red', 'blue', 'yellow', 'violet', 'teal'], details: ['crest'],
    draw(c, o) {
      if (o.d.crest) poly(c, [-2, -10, 2, -16, 4, -9], col(o.c1), 1.4);
      ellipse(c, 0, 0, 12, 10, col(o.c1));
      poly(c, [-12, -1, -19, 2, -12, 4], '#ffa94d', 1.4);
      ellipse(c, 4, 2, 6, 4, shade(col(o.c1), -0.2), 1.5, 0.4);
      circle(c, -6, -3, 1.6, OL, 0);
    },
  };
  T.balloon = {
    r: 22, s: [0.8, 1.2], rotOK: true, c1: ['red', 'yellow', 'blue', 'pink', 'violet', 'green'], details: ['band'],
    draw(c, o) {
      c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(-6, 22, 0, 30); c.quadraticCurveTo(5, 36, 0, 42);
      c.lineWidth = 1.4; c.strokeStyle = OL; c.stroke();
      ellipse(c, 0, -4, 14, 17, col(o.c1));
      if (o.d.band) { c.save(); c.beginPath(); c.ellipse(0, -4, 14, 17, 0, 0, TAU); c.clip(); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-15, -6, 30, 6); c.restore(); ellipse(c, 0, -4, 14, 17, null); }
      poly(c, [-3, 15, 3, 15, 0, 11], shade(col(o.c1), -0.2), 1.4);
      ellipse(c, -5, -11, 3, 5, 'rgba(255,255,255,.6)', 0, 0.4);
    },
  };
  T.kite = {
    r: 24, s: [0.8, 1.15], rotOK: true, c1: ['red', 'blue', 'orange', 'violet', 'teal'], c2: ['yellow', 'white', 'pink'], details: ['bows'],
    draw(c, o) {
      c.beginPath(); c.moveTo(0, 22); c.quadraticCurveTo(10, 32, 2, 40); c.quadraticCurveTo(-6, 48, 4, 56);
      c.lineWidth = 1.4; c.strokeStyle = OL; c.stroke();
      if (o.d.bows) [[6, 32], [0, 46]].forEach(([x, y]) => poly(c, [x - 5, y - 3, x + 5, y + 3, x + 5, y - 3, x - 5, y + 3], '#ff6b6b', 1.2));
      poly(c, [0, -22, 15, 0, 0, 22, -15, 0], col(o.c1));
      poly(c, [0, -22, 15, 0, 0, 0], col(o.c2), 1.2); poly(c, [0, 22, -15, 0, 0, 0], col(o.c2), 1.2);
    },
  };
  T.butterfly = {
    r: 12, s: [0.8, 1.2], rotOK: true, c1: ['orange', 'blue', 'pink', 'yellow', 'violet'], details: ['spots'],
    draw(c, o) {
      ellipse(c, -6, -4, 6, 7, col(o.c1), 1.5, -0.4); ellipse(c, 6, -4, 6, 7, col(o.c1), 1.5, 0.4);
      ellipse(c, -5, 5, 4, 5, col(o.c1), 1.5, 0.4); ellipse(c, 5, 5, 4, 5, col(o.c1), 1.5, -0.4);
      if (o.d.spots) { circle(c, -6, -5, 2, '#fff', 0); circle(c, 6, -5, 2, '#fff', 0); }
      ellipse(c, 0, 0, 1.8, 9, OL, 0);
      line(c, 0, -8, -4, -14, 1.2); line(c, 0, -8, 4, -14, 1.2);
    },
  };
  T.sun = {
    r: 32, s: [0.9, 1.1], c1: ['yellow', 'orange'], details: ['rays', 'glasses'],
    draw(c, o) {
      const f = col(o.c1);
      if (o.d.rays) for (let i = 0; i < 10; i++) { c.save(); c.rotate((i / 10) * TAU); poly(c, [-4, -25, 0, -34, 4, -25], f, 1.6); c.restore(); }
      circle(c, 0, 0, 22, f);
      if (o.d.glasses) { rrect(c, -14, -7, 12, 8, 3, '#343a40', 1.4); rrect(c, 2, -7, 12, 8, 3, '#343a40', 1.4); line(c, -2, -4, 2, -4, 1.6); }
      else eyes(c, -7, 7, -3, 2);
      c.beginPath(); c.arc(0, 4, 7, 0.2, Math.PI - 0.2); c.lineWidth = 2; c.strokeStyle = OL; c.stroke();
      circle(c, -12, 5, 3, 'rgba(255,120,120,.5)', 0); circle(c, 12, 5, 3, 'rgba(255,120,120,.5)', 0);
    },
  };

  // ===== 海底 =====
  T.fish = {
    r: 24, asym: true, s: [0.7, 1.2], c1: ['orange', 'yellow', 'blue', 'pink', 'red', 'violet', 'teal'], c2: ['white', 'yellow', 'blue'], details: ['stripes', 'fin'],
    draw(c, o) {
      const f = col(o.c1);
      poly(c, [14, 0, 28, -11, 26, 0, 28, 11], f);
      if (o.d.fin) poly(c, [-6, -11, 4, -20, 8, -10], shade(f, -0.15), 1.6);
      ellipse(c, 0, 0, 18, 12, f);
      if (o.d.stripes) {
        c.save(); c.beginPath(); c.ellipse(0, 0, 18, 12, 0, 0, TAU); c.clip();
        c.fillStyle = col(o.c2); c.fillRect(-4, -14, 5, 28); c.fillRect(6, -14, 4, 28); c.restore();
        ellipse(c, 0, 0, 18, 12, null);
      }
      circle(c, -9, -3, 3.6, '#fff', 1.4); circle(c, -9.6, -3, 1.6, OL, 0);
      c.beginPath(); c.arc(-15, 3, 3, -0.3, 1.2); c.lineWidth = 1.5; c.strokeStyle = OL; c.stroke();
    },
  };
  T.bubbles = {
    r: 15, s: [0.8, 1.3], variants: 2, c1: ['white'],
    draw(c, o) {
      const pts = o.v ? [[0, 8, 6], [6, -3, 4.5], [-3, -10, 3.5], [3, -17, 2.5]] : [[0, 6, 7], [-4, -6, 4.5], [2, -15, 3]];
      pts.forEach(([x, y, r]) => { circle(c, x, y, r, alpha('#e7f5ff', 0.35), 1.4); circle(c, x - r * 0.35, y - r * 0.35, r * 0.25, '#fff', 0); });
    },
  };
  T.jelly = {
    r: 22, s: [0.8, 1.2], c1: ['pink', 'violet', 'cyan', 'yellow'], details: ['spots'],
    draw(c, o) {
      const f = col(o.c1);
      [-9, -3, 3, 9].forEach((x, i) => {
        c.beginPath(); c.moveTo(x, 0);
        c.bezierCurveTo(x + 5, 8, x - 5, 14, x + (i % 2 ? 3 : -3), 22);
        c.lineWidth = 2; c.strokeStyle = shade(f, -0.3); c.stroke();
      });
      c.beginPath(); c.moveTo(-15, 2); c.bezierCurveTo(-16, -22, 16, -22, 15, 2);
      c.quadraticCurveTo(10, -2, 5, 2); c.quadraticCurveTo(0, -2, -5, 2); c.quadraticCurveTo(-10, -2, -15, 2); c.closePath();
      paint(c, f);
      if (o.d.spots) { circle(c, -6, -9, 2.4, 'rgba(255,255,255,.8)', 0); circle(c, 5, -12, 2, 'rgba(255,255,255,.8)', 0); circle(c, 7, -4, 1.6, 'rgba(255,255,255,.8)', 0); }
      eyes(c, -4, 4, -4, 1.4);
    },
  };
  T.coral = {
    r: 30, bot: 30, s: [0.8, 1.2], variants: 2, c1: ['pink', 'orange', 'red', 'violet', 'yellow'],
    draw(c, o) {
      const f = col(o.c1);
      const br = o.v
        ? [[[0, 30], [0, -2], [-12, -20]], [[0, 8], [14, -8], [16, -24]], [[0, -2], [4, -28]], [[-6, 12], [-18, 0]]]
        : [[[0, 30], [-2, 4], [-16, -14], [-18, -26]], [[-2, 4], [12, -16], [10, -28]], [[0, 16], [18, 2], [22, -8]], [[-10, -6], [-2, -22]]];
      br.forEach((p) => thickPath(c, p, 7, f));
      c.lineCap = 'round';
      br.forEach((p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.lineWidth = 7; c.strokeStyle = f; c.stroke(); });
    },
  };
  T.seaweed = {
    r: 32, bot: 34, s: [0.8, 1.2], variants: 2, c1: ['green', 'lime', 'teal'],
    draw(c, o) {
      const f = col(o.c1);
      const xs = o.v ? [-8, 0, 8] : [-5, 6];
      xs.forEach((x, i) => {
        const h = 54 + (i % 2) * 10;
        const pts = [];
        for (let k = 0; k <= 8; k++) pts.push([x + Math.sin(k * 1.1 + i) * 5, 34 - (k / 8) * h]);
        thickPath(c, pts, 6, f);
      });
    },
  };
  T.shell = {
    r: 13, bot: 11, s: [0.8, 1.2], c1: ['pink', 'yellow', 'white', 'orange'],
    draw(c, o) {
      c.beginPath(); c.moveTo(0, 11); c.lineTo(-13, -3); c.quadraticCurveTo(0, -20, 13, -3); c.closePath();
      paint(c, col(o.c1));
      [-8, -3, 3, 8].forEach((x) => line(c, 0, 9, x, -8 + Math.abs(x) * 0.5, 1.3));
      rrect(c, -4, 8, 8, 4, 2, shade(col(o.c1), -0.15), 1.3);
    },
  };
  T.starfish = {
    r: 15, bot: 12, s: [0.8, 1.2], rotOK: true, c1: ['orange', 'red', 'yellow', 'pink', 'violet'], details: ['dots'],
    draw(c, o) {
      star5(c, 0, 0, 15, 7, col(o.c1), 2, 0);
      if (o.d.dots) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; circle(c, Math.cos(a) * 8, Math.sin(a) * 8, 1.6, '#fff', 0); }
      eyes(c, -3, 3, -1, 1.3);
    },
  };
  T.crab = {
    r: 18, bot: 12, s: [0.85, 1.2], c1: ['red', 'orange', 'pink'], details: ['up'],
    draw(c, o) {
      const f = col(o.c1);
      [-1, 1].forEach((sx) => { for (let k = 0; k < 3; k++) line(c, sx * 8, 4 + k * 2.5, sx * 18, 9 + k * 3, 2.2); });
      const cy = o.d.up ? -16 : -2;
      [-1, 1].forEach((sx) => { line(c, sx * 10, 0, sx * 17, cy + 4, 2.4); circle(c, sx * 18, cy, 5, f, 1.8); poly(c, [sx * 18, cy, sx * 23, cy - 5, sx * 22, cy + 1], '#fff4e6', 0); });
      line(c, -4, -6, -5, -13, 1.8); line(c, 4, -6, 5, -13, 1.8);
      circle(c, -5, -14, 2.8, '#fff', 1.3); circle(c, 5, -14, 2.8, '#fff', 1.3);
      circle(c, -5, -14, 1.2, OL, 0); circle(c, 5, -14, 1.2, OL, 0);
      ellipse(c, 0, 2, 13, 9, f);
    },
  };
  T.chest = {
    r: 26, bot: 16, s: [0.85, 1.1], c1: ['brown', 'red', 'blue'], details: ['open'],
    draw(c, o) {
      const f = col(o.c1);
      if (o.d.open) {
        poly(c, [-20, -6, -16, -24, 16, -24, 20, -6], shade(f, -0.2));
        [[-10, -6], [-3, -9], [4, -7], [11, -6], [0, -4]].forEach(([x, y]) => circle(c, x, y, 4, '#fcc419', 1.3));
      } else {
        c.beginPath(); c.moveTo(-20, -4); c.quadraticCurveTo(0, -22, 20, -4); c.closePath(); paint(c, f);
      }
      rrect(c, -20, -4, 40, 20, 2, f);
      line(c, -20, 4, 20, 4, 2);
      rrect(c, -4, -2, 8, 9, 2, '#fcc419', 1.4);
    },
  };
  T.rock = {
    r: 20, bot: 10, s: [0.8, 1.2], c1: ['gray', 'brown', 'dark'], details: ['moss'],
    draw(c, o) {
      c.beginPath(); c.moveTo(-20, 10); c.quadraticCurveTo(-22, -8, -6, -12); c.quadraticCurveTo(12, -16, 20, 0); c.lineTo(20, 10); c.closePath();
      paint(c, col(o.c1));
      if (o.d.moss) { ellipse(c, -8, -9, 7, 3, '#69db7c', 1.2); ellipse(c, 8, -10, 5, 2.5, '#69db7c', 1.2); }
      line(c, -6, 0, 0, 4, 1.4);
    },
  };
  T.turtle = {
    r: 26, asym: true, s: [0.8, 1.15], c1: ['green', 'teal', 'lime', 'brown'], details: ['pattern'],
    draw(c, o) {
      const skin = '#8ce99a';
      ellipse(c, -12, 10, 7, 4, skin, 1.8, 0.5); ellipse(c, 12, 10, 7, 4, skin, 1.8, -0.5);
      ellipse(c, -12, -9, 8, 4, skin, 1.8, -0.5); ellipse(c, 12, -9, 6, 3.5, skin, 1.8, 0.5);
      circle(c, -24, 0, 7, skin); circle(c, -26, -2, 1.5, OL, 0);
      ellipse(c, 0, 0, 18, 13, col(o.c1));
      if (o.d.pattern) { poly(c, [-5, -6, 5, -6, 8, 2, 0, 7, -8, 2], shade(col(o.c1), -0.2), 1.4); }
    },
  };

  // ===== 温馨小屋 =====
  T.frame = {
    r: 28, s: [0.85, 1.2], variants: 2, c1: ['brown', 'yellow', 'red', 'blue', 'violet'], details: ['sun'],
    draw(c, o) {
      rrect(c, -26, -20, 52, 40, 3, col(o.c1));
      rrect(c, -20, -14, 40, 28, 1, '#d0ebff', 1.5);
      c.save(); c.beginPath(); c.rect(-20, -14, 40, 28); c.clip();
      if (o.v === 0) { poly(c, [-24, 16, -6, -6, 8, 16], '#69db7c', 1.4); poly(c, [-2, 16, 10, 0, 24, 16], '#40c057', 1.4); }
      else { line(c, 0, 14, 0, 2, 2, '#2f9e44'); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circle(c, Math.cos(a) * 5, -3 + Math.sin(a) * 5, 3.5, '#f783ac', 1.2); } circle(c, 0, -3, 2.6, '#ffd43b', 1.2); }
      if (o.d.sun) circle(c, 13, -7, 4.5, '#ffd43b', 1.3);
      c.restore();
    },
  };
  T.clock = {
    r: 22, s: [0.85, 1.2], variants: 4, c1: ['red', 'blue', 'yellow', 'green', 'brown'], details: ['bells'],
    draw(c, o) {
      if (o.d.bells) { circle(c, -12, -17, 6, col(o.c1)); circle(c, 12, -17, 6, col(o.c1)); }
      circle(c, 0, 0, 19, col(o.c1));
      circle(c, 0, 0, 14, '#fff', 1.6);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; line(c, Math.cos(a) * 11, Math.sin(a) * 11, Math.cos(a) * 13, Math.sin(a) * 13, 1.2); }
      const ha = [-Math.PI / 2, 0, Math.PI * 0.75, Math.PI * 0.3][o.v];
      line(c, 0, 0, Math.cos(ha) * 7, Math.sin(ha) * 7, 2.6);
      line(c, 0, 0, Math.cos(-Math.PI / 2 + o.v * 1.3) * 11, Math.sin(-Math.PI / 2 + o.v * 1.3) * 11, 1.6, '#e03131');
      circle(c, 0, 0, 1.8, OL, 0);
    },
  };
  T.shelf = {
    r: 42, s: [0.85, 1.1], variants: 2, c1: HUES, details: ['plant'],
    draw(c, o) {
      const n = 4 + o.v, i0 = HUES.indexOf(o.c1);
      let x = -34;
      for (let i = 0; i < n; i++) {
        const h = 26 + ((i * 7) % 10), w = 9;
        rrect(c, x, 10 - h, w, h, 1.5, P[HUES[(i0 + i * 3) % HUES.length]], 1.8);
        line(c, x + 2, 10 - h + 5, x + w - 2, 10 - h + 5, 1.2);
        x += w + 1;
      }
      if (o.d.plant) { rrect(c, 18, -2, 12, 12, 2, '#ffa94d', 1.6); ellipse(c, 21, -8, 4, 7, '#51cf66', 1.4, -0.4); ellipse(c, 28, -8, 4, 7, '#51cf66', 1.4, 0.4); }
      rrect(c, -40, 10, 80, 7, 2, '#a0673e');
    },
  };
  T.window = {
    r: 46, s: [0.95, 1.1], c1: ['red', 'blue', 'yellow', 'pink', 'green', 'violet'], details: ['curtain', 'moon'],
    draw(c, o) {
      rrect(c, -34, -32, 68, 64, 4, '#fff');
      rrect(c, -28, -26, 56, 52, 2, o.d.moon ? '#364fc7' : '#a5d8ff', 1.6);
      if (o.d.moon) { circle(c, 10, -10, 7, '#fff3bf', 1.3); } else { blob(c, [[-10, -8, 6], [-2, -10, 7], [5, -7, 5]], '#fff', 1.2); }
      line(c, 0, -26, 0, 26, 2.2); line(c, -28, 0, 28, 0, 2.2);
      if (o.d.curtain) {
        const f = col(o.c1);
        poly(c, [-38, -36, -14, -36, -24, 0, -30, 34, -38, 34], f);
        poly(c, [38, -36, 14, -36, 24, 0, 30, 34, 38, 34], f);
      }
      rrect(c, -40, 32, 80, 6, 2, '#e9ecef');
    },
  };
  T.lamp = {
    r: 40, bot: 42, s: [0.85, 1.1], c1: ['yellow', 'red', 'teal', 'pink', 'blue'], details: ['light'],
    draw(c, o) {
      if (o.d.light) { poly(c, [-14, -18, 14, -18, 34, 40, -34, 40], 'rgba(255,236,153,.45)', 0); }
      line(c, 0, -20, 0, 38, 3);
      ellipse(c, 0, 40, 13, 4, '#868e96');
      poly(c, [-10, -40, 10, -40, 18, -18, -18, -18], col(o.c1));
    },
  };
  T.plant = {
    r: 30, bot: 30, s: [0.85, 1.15], c1: ['orange', 'blue', 'white', 'pink', 'brown'], details: ['flower'],
    draw(c, o) {
      [[-12, -12, -0.7], [12, -12, 0.7], [0, -22, 0], [-6, -26, -0.3], [8, -24, 0.4]].forEach(([x, y, a]) => ellipse(c, x, y, 6, 14, '#40c057', 1.8, a));
      if (o.d.flower) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; circle(c, Math.cos(a) * 5, -36 + Math.sin(a) * 5, 4, '#ff6b6b', 1.3); } circle(c, 0, -36, 3, '#ffd43b', 1.2); }
      poly(c, [-14, 0, 14, 0, 10, 30, -10, 30], col(o.c1));
      rrect(c, -16, -4, 32, 7, 2, shade(col(o.c1), -0.12));
    },
  };
  T.chair = {
    r: 34, bot: 30, asym: true, s: [0.85, 1.1], c1: ['brown', 'red', 'blue', 'yellow', 'teal'], c2: ['pink', 'yellow', 'white', 'cyan'], details: ['cushion'],
    draw(c, o) {
      const f = col(o.c1);
      rrect(c, 10, -34, 7, 64, 2, f);
      rrect(c, -16, 4, 4, 26, 1, f); rrect(c, 4, 4, 4, 26, 1, f);
      rrect(c, -20, -2, 37, 7, 2, f);
      line(c, 10, -24, 17, -24, 1.5); line(c, 10, -12, 17, -12, 1.5);
      if (o.d.cushion) rrect(c, -18, -8, 28, 7, 3.5, col(o.c2), 1.6);
    },
  };
  T.teddy = {
    r: 22, bot: 22, s: [0.85, 1.15], c1: ['brown', 'yellow', 'pink', 'white'], details: ['bow'],
    draw(c, o) {
      const f = col(o.c1);
      circle(c, -9, 16, 6, f); circle(c, 9, 16, 6, f);
      ellipse(c, 0, 8, 12, 13, f);
      circle(c, -13, 0, 5, f); circle(c, 13, 0, 5, f);
      circle(c, -9, -18, 5, f); circle(c, 9, -18, 5, f);
      circle(c, 0, -10, 11, f);
      ellipse(c, 0, -6, 5, 3.6, '#fff4e6', 1.3); circle(c, 0, -7, 1.5, OL, 0);
      eyes(c, -4, 4, -12, 1.5);
      if (o.d.bow) poly(c, [-8, -2, 0, 1, 8, -2, 8, 4, 0, 1, -8, 4], '#e03131', 1.4);
    },
  };
  T.ball = {
    r: 13, bot: 12, s: [0.8, 1.25], rotOK: true, c1: ['red', 'blue', 'yellow', 'green', 'violet'], c2: ['white', 'yellow'],
    draw(c, o) {
      circle(c, 0, 0, 12, col(o.c1));
      c.save(); c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.clip(); c.fillStyle = col(o.c2); c.fillRect(-13, -3, 26, 6); c.restore();
      circle(c, 0, 0, 12, null);
      circle(c, -4, -5, 2.4, 'rgba(255,255,255,.7)', 0);
    },
  };
  T.gift = {
    r: 18, bot: 14, s: [0.8, 1.25], c1: ['red', 'blue', 'green', 'violet', 'pink', 'yellow'], c2: ['yellow', 'white', 'red'], details: ['bow'],
    draw(c, o) {
      rrect(c, -14, -8, 28, 22, 2, col(o.c1));
      rrect(c, -16, -12, 32, 7, 2, shade(col(o.c1), -0.12));
      c.fillStyle = col(o.c2); c.fillRect(-3, -12, 6, 26);
      line(c, -3, -12, -3, 14, 1.2); line(c, 3, -12, 3, 14, 1.2);
      if (o.d.bow) { ellipse(c, -6, -15, 6, 4, col(o.c2), 1.5, -0.4); ellipse(c, 6, -15, 6, 4, col(o.c2), 1.5, 0.4); circle(c, 0, -13, 2.6, col(o.c2), 1.4); }
    },
  };
  T.table = {
    r: 38, bot: 28, s: [0.85, 1.05], c1: ['brown', 'white', 'yellow', 'teal'], details: ['cup', 'vase'],
    draw(c, o) {
      const f = col(o.c1);
      rrect(c, -30, -6, 5, 34, 2, shade(f, -0.15)); rrect(c, 25, -6, 5, 34, 2, shade(f, -0.15));
      rrect(c, -36, -12, 72, 8, 3, f);
      if (o.d.cup) { rrect(c, -24, -24, 11, 12, 2, '#fff', 1.6); c.beginPath(); c.arc(-12, -18, 3.5, -1.4, 1.4); c.lineWidth = 1.6; c.strokeStyle = OL; c.stroke(); }
      if (o.d.vase) { ellipse(c, 14, -21, 6, 9, '#74c0fc', 1.6); circle(c, 12, -34, 3.5, '#ff6b6b', 1.3); circle(c, 18, -32, 3, '#ffd43b', 1.3); line(c, 14, -29, 13, -32, 1.4); }
    },
  };

  // ===== 星空都市 =====
  T.building = {
    r: 56, bot: 56, s: [0.85, 1.1], variants: 3, c1: ['indigo', 'violet', 'teal', 'dark', 'brown', 'blue'], c2: ['pink', 'cyan', 'yellow', 'red'], details: ['antenna', 'sign'],
    draw(c, o) {
      const f = shade(col(o.c1), -0.35);
      const h = 96 + o.v * 6;
      if (o.d.antenna) { line(c, 0, 56 - h - 14, 0, 56 - h, 2); circle(c, 0, 56 - h - 15, 2.5, '#ff6b6b', 1.2); }
      rrect(c, -26, 56 - h, 52, h, 2, f);
      const rows = Math.floor((h - 18) / 14);
      for (let r = 0; r < rows; r++) for (let k = 0; k < 3; k++) {
        const lit = ((o.win >> ((r * 3 + k) % 24)) & 1) === 1;
        rrect(c, -18 + k * 13, 56 - h + 8 + r * 14, 9, 8, 1, lit ? '#ffe066' : '#343a40', 1);
      }
      if (o.d.sign) { rrect(c, -16, 56 - h + 10, 32, 10, 3, col(o.c2), 1.6); line(c, -10, 56 - h + 15, 10, 56 - h + 15, 1.6, '#fff'); }
    },
  };
  T.car = {
    r: 30, bot: 14, asym: true, s: [0.85, 1.1], c1: ['red', 'blue', 'yellow', 'green', 'white', 'violet'], details: ['beam'],
    draw(c, o) {
      if (o.d.beam) poly(c, [-28, 0, -60, -8, -60, 12], 'rgba(255,236,153,.6)', 0);
      const f = col(o.c1);
      c.beginPath(); c.moveTo(-14, -6); c.lineTo(-8, -18); c.lineTo(10, -18); c.lineTo(18, -6); c.closePath(); paint(c, f);
      poly(c, [-6, -7, -3, -15, 2, -15, 2, -7], '#bde0fe', 1.3); poly(c, [5, -7, 5, -15, 9, -15, 13, -7], '#bde0fe', 1.3);
      rrect(c, -28, -7, 56, 16, 6, f);
      circle(c, -27, 0, 2.4, '#ffe066', 1.2);
      circle(c, -15, 9, 6, '#343a40'); circle(c, 15, 9, 6, '#343a40');
      circle(c, -15, 9, 2.2, '#adb5bd', 0); circle(c, 15, 9, 2.2, '#adb5bd', 0);
    },
  };
  T.streetlamp = {
    r: 40, bot: 48, s: [0.85, 1.05], c1: ['dark', 'green', 'indigo'], details: ['on'],
    draw(c, o) {
      if (o.d.on) circle(c, 6, -38, 18, 'rgba(255,236,153,.45)', 0);
      rrect(c, -3, -38, 6, 86, 2, col(o.c1));
      rrect(c, -8, 42, 16, 6, 2, col(o.c1));
      line(c, 0, -38, 6, -44, 3);
      poly(c, [-2, -40, 14, -40, 11, -48, 1, -48], col(o.c1));
      ellipse(c, 6, -37, 5, 3, o.d.on ? '#ffe066' : '#868e96', 1.4);
    },
  };
  T.moon = {
    r: 28, s: [0.9, 1.1], variants: 2, c1: ['yellow', 'white', 'orange'], details: ['craters', 'cap'],
    draw(c, o) {
      const f = col(o.c1);
      if (o.v) { c.beginPath(); c.arc(0, 0, 22, Math.PI * 0.35, Math.PI * 1.65); c.arc(-10, -2, 18, Math.PI * 1.55, Math.PI * 0.45, true); c.closePath(); paint(c, f); }
      else {
        circle(c, 0, 0, 22, f);
        if (o.d.craters) { circle(c, -8, -6, 4, shade(f, -0.15), 1.2); circle(c, 7, 6, 5, shade(f, -0.15), 1.2); circle(c, 9, -9, 2.5, shade(f, -0.15), 1.2); }
      }
      if (o.d.cap) { poly(c, [-14, -16, 10, -22, 22, -38], '#4dabf7', 1.6); circle(c, 22, -38, 3.5, '#fff', 1.3); }
    },
  };
  T.ufo = {
    r: 28, s: [0.8, 1.15], c1: ['gray', 'green', 'violet', 'pink'], details: ['beam'],
    draw(c, o) {
      if (o.d.beam) poly(c, [-8, 6, 8, 6, 22, 44, -22, 44], 'rgba(150,242,215,.45)', 0);
      ellipse(c, 0, -6, 11, 10, 'rgba(165,216,255,.9)');
      ellipse(c, 0, 2, 26, 8, col(o.c1));
      [-16, -6, 6, 16].forEach((x) => circle(c, x, 3, 2.2, '#ffe066', 1));
    },
  };
  T.rocket = {
    r: 26, s: [0.8, 1.15], rotOK: true, c1: ['red', 'blue', 'orange', 'violet', 'teal'], details: ['flame'],
    draw(c, o) {
      if (o.d.flame) poly(c, [-6, 18, 0, 34, 6, 18], '#ffa94d', 1.6);
      poly(c, [-9, 6, -17, 20, -9, 16], col(o.c1)); poly(c, [9, 6, 17, 20, 9, 16], col(o.c1));
      c.beginPath(); c.moveTo(-9, 18); c.lineTo(-9, -6); c.quadraticCurveTo(0, -30, 9, -6); c.lineTo(9, 18); c.closePath(); paint(c, '#f8f9fa');
      c.beginPath(); c.moveTo(-8, -10); c.quadraticCurveTo(0, -30, 8, -10); c.closePath(); paint(c, col(o.c1));
      circle(c, 0, 2, 4.5, '#74c0fc', 1.6);
    },
  };
  T.planet = {
    r: 22, s: [0.8, 1.2], rotOK: true, c1: ['orange', 'pink', 'teal', 'violet', 'yellow'], details: ['ring'],
    draw(c, o) {
      circle(c, 0, 0, 14, col(o.c1));
      line(c, -10, -4, 6, -8, 1.6, shade(col(o.c1), -0.2));
      if (o.d.ring) { c.beginPath(); c.ellipse(0, 0, 24, 6, -0.3, -0.25, Math.PI + 0.25); c.lineWidth = 3.4; c.strokeStyle = '#fff3bf'; c.stroke(); c.lineWidth = 1.2; c.strokeStyle = OL; c.stroke(); }
    },
  };
  T.star = {
    r: 11, s: [0.8, 1.3], rotOK: true, c1: ['yellow', 'pink', 'cyan', 'orange'],
    draw(c, o) { star5(c, 0, 0, 11, 5, col(o.c1), 1.8, 0); },
  };

  // ===== 甜品派对 =====
  T.cupcake = {
    r: 22, bot: 20, s: [0.8, 1.2], c1: ['pink', 'white', 'brown', 'cyan', 'violet', 'yellow'], c2: ['blue', 'pink', 'yellow', 'teal'], details: ['cherry', 'sprinkles'],
    draw(c, o) {
      poly(c, [-14, 0, 14, 0, 10, 20, -10, 20], col(o.c2));
      [-6, 0, 6].forEach((x) => line(c, x, 2, x * 0.75, 18, 1.2));
      blob(c, [[-9, -3, 8], [9, -3, 8], [0, -6, 10], [0, -14, 7]], col(o.c1), 2);
      if (o.d.sprinkles) sprinkles(c, [[-8, -6, 0.5], [5, -10, -0.6], [-2, -14, 1.2], [9, -2, 0.2], [-1, -3, -1]]);
      if (o.d.cherry) { circle(c, 0, -23, 4.5, '#e03131', 1.5); line(c, 1, -27, 5, -33, 1.4); }
    },
  };
  T.donut = {
    r: 18, bot: 10, s: [0.8, 1.2], c1: ['pink', 'brown', 'white', 'cyan', 'yellow', 'violet'], details: ['sprinkles'],
    draw(c, o) {
      ellipse(c, 0, 0, 18, 11, '#f0b874');
      c.beginPath(); c.moveTo(-16, -1);
      for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; const rr = i % 2 ? 15 : 13; c.lineTo(Math.cos(a) * 16, Math.sin(a) * 10 + (i % 2 ? 3 : 0)); }
      c.quadraticCurveTo(14, 8, 0, 8); c.quadraticCurveTo(-14, 8, -16, -1); c.closePath();
      paint(c, col(o.c1), 1.8);
      ellipse(c, 0, -1, 5, 2.8, '#f0b874', 1.6);
      if (o.d.sprinkles) sprinkles(c, [[-10, -2, 0.4], [9, -3, -0.5], [-5, 4, 1], [6, 4, 0.2], [0, -6, 1.4]]);
    },
  };
  T.icecream = {
    r: 26, bot: 28, s: [0.8, 1.15], variants: 2, c1: ['pink', 'brown', 'white', 'green', 'yellow'], c2: ['brown', 'pink', 'cyan', 'orange'], details: ['cherry'],
    draw(c, o) {
      poly(c, [-11, 0, 11, 0, 0, 28], '#f0b874');
      line(c, -6, 4, 4, 16, 1.2); line(c, 6, 4, -4, 16, 1.2);
      circle(c, 0, -6, 11, col(o.c1));
      let top = -12;
      if (o.v) { circle(c, 0, -20, 9, col(o.c2)); top = -26; }
      if (o.d.cherry) { circle(c, 0, top - 4, 4, '#e03131', 1.5); line(c, 1, top - 8, 4, top - 13, 1.3); }
    },
  };
  T.lollipop = {
    r: 26, bot: 30, s: [0.8, 1.15], rotOK: true, c1: ['red', 'pink', 'blue', 'green', 'violet', 'orange'],
    draw(c, o) {
      rrect(c, -2, 0, 4, 30, 2, '#fff');
      circle(c, 0, -10, 14, col(o.c1));
      c.beginPath();
      for (let t = 0; t < 12; t += 0.2) { const r = t * 1.05; const x = Math.cos(t) * r, y = -10 + Math.sin(t) * r; if (t === 0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.lineWidth = 2.6; c.strokeStyle = '#fff'; c.stroke();
    },
  };
  T.candy = {
    r: 13, bot: 7, s: [0.8, 1.25], rotOK: true, c1: ['red', 'yellow', 'green', 'blue', 'violet', 'orange'],
    draw(c, o) {
      poly(c, [-9, 0, -17, -6, -17, 6], shade(col(o.c1), 0.25), 1.6); poly(c, [9, 0, 17, -6, 17, 6], shade(col(o.c1), 0.25), 1.6);
      ellipse(c, 0, 0, 10, 7, col(o.c1));
      line(c, -4, -4, 3, 5, 1.6, '#fff');
    },
  };
  T.cake = {
    r: 32, bot: 22, s: [0.85, 1.1], c1: ['pink', 'white', 'brown', 'yellow', 'cyan'], c2: ['white', 'pink', 'yellow'], details: ['candle', 'berry'],
    draw(c, o) {
      rrect(c, -26, -4, 52, 26, 3, col(o.c1));
      line(c, -25, 8, 25, 8, 3, col(o.c2));
      rrect(c, -18, -22, 36, 20, 3, col(o.c1));
      c.beginPath(); c.moveTo(-18, -18);
      for (let i = 0; i <= 6; i++) c.quadraticCurveTo(-18 + i * 6 - 3, -10 + (i % 2) * 4, -18 + i * 6, -16);
      c.lineTo(18, -22); c.lineTo(-18, -22); c.closePath(); paint(c, col(o.c2), 1.6);
      if (o.d.candle) { rrect(c, -2, -36, 4, 14, 1, '#74c0fc', 1.4); ellipse(c, 0, -40, 2.5, 4, '#ffa94d', 1.2); }
      if (o.d.berry) { circle(c, -11, -25, 3.6, '#e03131', 1.3); circle(c, 11, -25, 3.6, '#e03131', 1.3); }
    },
  };
  T.macaron = {
    r: 14, bot: 10, s: [0.85, 1.25], c1: ['pink', 'green', 'yellow', 'violet', 'cyan', 'orange'],
    draw(c, o) {
      ellipse(c, 0, 4, 13, 5.5, col(o.c1));
      rrect(c, -12, -3, 24, 5, 2, '#fff8f0', 1.5);
      ellipse(c, 0, -5, 13, 6, col(o.c1));
    },
  };
  T.strawberry = {
    r: 13, bot: 12, s: [0.85, 1.25], c1: ['red', 'pink', 'orange'], details: ['seeds'],
    draw(c, o) {
      c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-16, 0, -12, -12, 0, -9); c.bezierCurveTo(12, -12, 16, 0, 0, 12); c.closePath();
      paint(c, col(o.c1));
      if (o.d.seeds) [[-5, -3], [4, -4], [0, 2], [-3, 6], [4, 4]].forEach(([x, y]) => ellipse(c, x, y, 0.9, 1.5, '#fff3bf', 0));
      poly(c, [-7, -10, -2, -8, 0, -13, 2, -8, 7, -10, 3, -6, -3, -6], '#51cf66', 1.4);
    },
  };
  T.jar = {
    r: 24, bot: 24, s: [0.85, 1.1], c1: ['red', 'blue', 'yellow', 'green', 'pink'], details: ['label'],
    draw(c, o) {
      rrect(c, -16, -14, 32, 38, 7, 'rgba(231,245,255,.75)');
      const cols = ['#ff6b6b', '#ffd43b', '#69db7c', '#4dabf7', '#f783ac'];
      [[-8, 16], [0, 18], [8, 15], [-5, 9], [4, 9], [10, 4], [-10, 3], [0, 2]].forEach(([x, y], i) => circle(c, x, y, 4, cols[i % 5], 1.2));
      if (o.d.label) rrect(c, -12, -6, 24, 9, 2, '#fff', 1.4);
      rrect(c, -14, -22, 28, 8, 3, col(o.c1));
    },
  };
  T.teapot = {
    r: 28, bot: 18, asym: true, s: [0.85, 1.1], c1: ['blue', 'pink', 'white', 'yellow', 'green', 'red'], details: ['pattern'],
    draw(c, o) {
      const f = col(o.c1);
      c.beginPath(); c.moveTo(-14, 2); c.quadraticCurveTo(-28, -4, -28, -16); c.lineWidth = 8; c.strokeStyle = OL; c.lineCap = 'round'; c.stroke(); c.lineWidth = 4; c.strokeStyle = f; c.stroke();
      c.beginPath(); c.arc(18, 0, 9, -1.3, 1.3); c.lineWidth = 7; c.strokeStyle = OL; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = f; c.stroke();
      ellipse(c, 0, 2, 18, 16, f);
      ellipse(c, 0, -14, 10, 3.5, shade(f, -0.15), 1.6); circle(c, 0, -19, 3, shade(f, -0.15), 1.5);
      if (o.d.pattern) { [[-6, 2], [6, 6], [2, -4]].forEach(([x, y]) => { circle(c, x, y, 3, '#fff', 1.1); circle(c, x, y, 1.2, '#fab005', 0); }); }
    },
  };

  // ---------- 场景主题 ----------
  // zone: x0,x1,y0,y1；stand=true 时 y 为物件底部坐标；n: 数量范围；types: 权重
  const THEMES = [
    {
      id: 'town', name: '阳光小镇',
      zones: [
        { name: 'sky', x0: 30, x1: 570, y0: 28, y1: 190, n: [6, 8], types: { cloud: 3, bird: 2.2, balloon: 2, kite: 1, butterfly: 0.8 } },
        { name: 'ground', stand: true, x0: 20, x1: 580, y0: 268, y1: 396, n: [14, 18], persp: true, types: { house: 1.6, tree: 2.5, pine: 1.8, flower: 4, bush: 2, fence: 1.2, cat: 1, mushroom: 2, mailbox: 0.8 } },
      ],
      fixed: [{ type: 'sun', x: [70, 530], y: 62, zone: 'sky' }],
      bg(c, p, rng) {
        const skies = [['#8fd3fe', '#d9f2ff'], ['#ffb38a', '#ffe8cc'], ['#a5b4fc', '#e0e7ff']];
        const sk = skies[p.sky];
        const g = c.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]);
        c.fillStyle = g; c.fillRect(0, 0, 600, 400);
        c.fillStyle = '#9bd88f'; c.beginPath(); c.moveTo(0, 250);
        for (let x = 0; x <= 600; x += 50) c.quadraticCurveTo(x + 25, 210 + ((x * 7 + p.h) % 40), x + 50, 240);
        c.lineTo(600, 400); c.lineTo(0, 400); c.fill();
        c.fillStyle = '#7cc96e'; c.fillRect(0, 258, 600, 142);
        c.fillStyle = '#6dbb5f'; c.fillRect(0, 258, 600, 3);
        c.fillStyle = '#e9c58f';
        c.beginPath(); c.moveTo(p.path - 30, 400); c.quadraticCurveTo(p.path, 320, p.path + 60, 258); c.lineTo(p.path + 80, 258); c.quadraticCurveTo(p.path + 30, 320, p.path + 50, 400); c.fill();
      },
      bgParams: (rng) => ({ sky: rng.int(0, 2), h: rng.int(0, 99), path: rng.int(150, 400) }),
    },
    {
      id: 'ocean', name: '深海探险',
      zones: [
        { name: 'water', x0: 30, x1: 570, y0: 40, y1: 250, n: [6, 9], types: { fish: 4, jelly: 1.5, bubbles: 1.5, turtle: 1 } },
        { name: 'floor', stand: true, x0: 20, x1: 580, y0: 330, y1: 396, n: [8, 11], types: { coral: 2, seaweed: 2, shell: 2, starfish: 2, crab: 1.5, chest: 0.7, rock: 1.5 } },
      ],
      fixed: [],
      bg(c, p) {
        const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, p.deep ? '#66d9e8' : '#99e9f2'); g.addColorStop(1, p.deep ? '#1c7ed6' : '#339af0');
        c.fillStyle = g; c.fillRect(0, 0, 600, 400);
        c.fillStyle = 'rgba(255,255,255,.12)';
        [p.r1, p.r1 + 160, p.r1 + 330].forEach((x) => { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 50, 0); c.lineTo(x - 40, 400); c.lineTo(x - 110, 400); c.fill(); });
        c.fillStyle = '#f4d58d'; c.beginPath(); c.moveTo(0, 330);
        for (let x = 0; x <= 600; x += 60) c.quadraticCurveTo(x + 30, 312 + ((x + p.r1) % 24), x + 60, 325);
        c.lineTo(600, 400); c.lineTo(0, 400); c.fill();
        c.fillStyle = 'rgba(160,103,62,.25)';
        for (let i = 0; i < 18; i++) c.fillRect((i * 97 + p.r1) % 600, 345 + ((i * 31) % 50), 3, 2);
      },
      bgParams: (rng) => ({ deep: rng.chance(0.5), r1: rng.int(40, 200) }),
    },
    {
      id: 'room', name: '温馨小屋',
      zones: [
        { name: 'wall', x0: 40, x1: 560, y0: 55, y1: 190, n: [4, 6], types: { window: 1.2, frame: 3, clock: 1.5, shelf: 2 } },
        { name: 'floor', stand: true, x0: 20, x1: 580, y0: 290, y1: 396, n: [7, 10], persp: true, types: { lamp: 1.3, plant: 2, chair: 1.5, teddy: 1.5, ball: 2, gift: 2, table: 1, cat: 1.5 } },
      ],
      fixed: [],
      bg(c, p) {
        const walls = ['#fff3bf', '#d3f9d8', '#e5dbff', '#d0ebff', '#ffe3e3'];
        c.fillStyle = walls[p.wall]; c.fillRect(0, 0, 600, 250);
        c.fillStyle = 'rgba(255,255,255,.45)';
        for (let x = 0; x < 600; x += 40) c.fillRect(x, 0, 16, 250);
        c.fillStyle = '#fff'; c.fillRect(0, 236, 600, 16);
        c.fillStyle = '#d9a066'; c.fillRect(0, 252, 600, 148);
        c.strokeStyle = 'rgba(120,70,30,.25)'; c.lineWidth = 2;
        for (let y = 272; y < 400; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(600, y); c.stroke(); }
        c.fillStyle = ['#ffc9c9', '#a5d8ff', '#b2f2bb'][p.rug];
        c.beginPath(); c.ellipse(p.rx, 345, 150, 34, 0, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.beginPath(); c.ellipse(p.rx, 345, 132, 26, 0, 0, TAU); c.stroke();
      },
      bgParams: (rng) => ({ wall: rng.int(0, 4), rug: rng.int(0, 2), rx: rng.int(200, 400) }),
    },
    {
      id: 'city', name: '星空都市',
      zones: [
        { name: 'sky', x0: 30, x1: 570, y0: 30, y1: 110, n: [4, 6], types: { ufo: 1, rocket: 1, planet: 1.5, star: 3 } },
        { name: 'skyline', stand: true, x0: 30, x1: 570, y0: 268, y1: 274, n: [4, 6], types: { building: 1 } },
        { name: 'walk', stand: true, x0: 20, x1: 580, y0: 290, y1: 300, n: [2, 4], types: { streetlamp: 2, tree: 1, cat: 1 } },
        { name: 'road', stand: true, x0: 40, x1: 560, y0: 340, y1: 392, n: [2, 3], types: { car: 1 } },
      ],
      fixed: [{ type: 'moon', x: [80, 520], y: 60, zone: 'sky' }],
      bg(c, p, rng) {
        const g = c.createLinearGradient(0, 0, 0, 280); g.addColorStop(0, '#1b1f4b'); g.addColorStop(1, p.dusk ? '#b45a8c' : '#5f3dc4');
        c.fillStyle = g; c.fillRect(0, 0, 600, 400);
        c.fillStyle = 'rgba(255,255,255,.8)';
        for (let i = 0; i < 40; i++) { const x = (i * 137 + p.s) % 600, y = (i * 59 + p.s) % 200; c.fillRect(x, y, 1.6, 1.6); }
        c.fillStyle = 'rgba(20,20,50,.55)';
        for (let x = 0; x < 600; x += 38) { const h = 40 + ((x * 13 + p.s) % 60); c.fillRect(x, 270 - h, 34, h); }
        c.fillStyle = '#868e96'; c.fillRect(0, 270, 600, 34);
        c.fillStyle = '#495057'; c.fillRect(0, 300, 600, 100);
        c.fillStyle = '#ffe066';
        for (let x = 10; x < 600; x += 60) c.fillRect(x, 350, 32, 4);
      },
      bgParams: (rng) => ({ dusk: rng.chance(0.5), s: rng.int(0, 999) }),
    },
    {
      id: 'sweets', name: '甜品派对',
      zones: [
        { name: 'wall', x0: 40, x1: 560, y0: 30, y1: 70, n: [2, 3], types: { balloon: 2, star: 1 } },
        { name: 'shelf', stand: true, x0: 50, x1: 550, y0: 148, y1: 150, n: [4, 5], types: { jar: 2, teapot: 1.5, cupcake: 1, macaron: 1, lollipop: 1, cake: 0.6 } },
        { name: 'table', stand: true, x0: 20, x1: 580, y0: 270, y1: 396, n: [9, 13], persp: true, types: { cupcake: 2, donut: 2, icecream: 1.5, lollipop: 1, candy: 2, cake: 1, macaron: 2, strawberry: 2, teapot: 0.5 } },
      ],
      fixed: [],
      bg(c, p) {
        const walls = ['#ffe3ec', '#d3f9d8', '#fff3bf', '#e5dbff'];
        c.fillStyle = walls[p.wall]; c.fillRect(0, 0, 600, 240);
        c.fillStyle = 'rgba(255,255,255,.6)';
        for (let y = 15; y < 240; y += 34) for (let x = (y / 34) % 2 ? 20 : 0; x < 600; x += 40) { c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); }
        c.fillStyle = '#c08457'; c.fillRect(30, 150, 540, 10);
        c.fillStyle = '#a0673e'; c.fillRect(30, 158, 540, 4);
        const cl = ['#ff8787', '#74c0fc', '#69db7c'][p.cloth];
        c.fillStyle = '#fff'; c.fillRect(0, 240, 600, 160);
        c.fillStyle = alpha(cl, 0.55);
        for (let y = 240; y < 400; y += 20) for (let x = ((y - 240) / 20) % 2 ? 20 : 0; x < 600; x += 40) c.fillRect(x, y, 20, 20);
        c.fillStyle = alpha(cl, 0.9); c.fillRect(0, 238, 600, 6);
      },
      bgParams: (rng) => ({ wall: rng.int(0, 3), cloth: rng.int(0, 2) }),
    },
  ];

  // ---------- 场景绘制 ----------
  function drawObj(c, o) {
    if (o.hidden) return;
    const def = T[o.type];
    c.save();
    c.translate(o.x, o.y);
    if (o.rot) c.rotate(o.rot);
    c.scale(o.flip ? -o.s : o.s, o.s);
    def.draw(c, o);
    c.restore();
  }
  function drawScene(c, scene, objs) {
    const th = THEMES[scene.theme];
    c.save();
    c.beginPath(); c.rect(0, 0, 600, 400); c.clip();
    th.bg(c, scene.bg);
    (objs || scene.objs).forEach((o) => drawObj(c, o));
    c.restore();
  }

  Object.assign(ZC, { T, THEMES, drawScene, drawObj, OL, draw: { circle, ellipse, rrect, poly, line, star5 } });
})();
