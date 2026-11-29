// 小游戏 Canvas UI 工具包：绘制原语、文字、按钮、图标、点击区域
const ZC = window.ZC;
const OL = '#4a2f23';
const K = {
  ctx: null, W: 375, H: 667, dpr: 2, now: 0,
  hits: [], layer: 0, clip: null, down: null,
};

function rr(x, y, w, h, r) {
  const c = K.ctx;
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function box(x, y, w, h, r, fill, stroke, lw) {
  const c = K.ctx;
  rr(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.lineWidth = lw || 3; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
}
function font(size, weight) { return (weight || 'bold') + ' ' + Math.round(size) + 'px sans-serif'; }
function text(s, x, y, o) {
  o = o || {};
  const c = K.ctx;
  c.font = font(o.size || 16, o.weight);
  c.textAlign = o.align || 'center';
  c.textBaseline = o.base || 'middle';
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.sw || 4; c.strokeStyle = o.stroke; c.strokeText(s, x, y); }
  c.fillStyle = o.color || OL;
  c.fillText(s, x, y);
}
// 白字描边（卡通标题字）
function stext(s, x, y, size, color, align) {
  text(s, x, y, { size, color: color || '#fff', stroke: OL, sw: Math.max(3, size / 4.5), align, weight: 'bold' });
}
function measure(s, size, weight) { K.ctx.font = font(size, weight); return K.ctx.measureText(s).width; }
function wrap(s, maxW, size) {
  K.ctx.font = font(size);
  const lines = []; let cur = '';
  for (const ch of s) {
    if (ch === '\n') { lines.push(cur); cur = ''; continue; }
    if (cur && K.ctx.measureText(cur + ch).width > maxW) { lines.push(cur); cur = ch; } else cur += ch;
  }
  if (cur) lines.push(cur);
  return lines;
}
function ellipsize(s, maxW, size) {
  if (measure(s, size) <= maxW) return s;
  let t = s;
  while (t.length && measure(t + '…', size) > maxW) t = t.slice(0, -1);
  return t + '…';
}

// ---------- 点击区域 ----------
function hit(x, y, w, h, fn) {
  const key = K.layer + ':' + Math.round(x) + ',' + Math.round(y) + ',' + Math.round(w) + ',' + Math.round(h);
  if (K.clip) {
    const c = K.clip;
    const x1 = Math.max(x, c.x), y1 = Math.max(y, c.y), x2 = Math.min(x + w, c.x + c.w), y2 = Math.min(y + h, c.y + c.h);
    if (x2 <= x1 || y2 <= y1) return;
    x = x1; y = y1; w = x2 - x1; h = y2 - y1;
  }
  K.hits.push({ x, y, w, h, fn, layer: K.layer, key });
}
function findHit(x, y) {
  let top = 0;
  K.hits.forEach((h) => (top = Math.max(top, h.layer)));
  for (let i = K.hits.length - 1; i >= 0; i--) {
    const h = K.hits[i];
    if (h.layer === top && x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
function isDown(x, y, w, h) {
  return K.down && K.down.key === K.layer + ':' + Math.round(x) + ',' + Math.round(y) + ',' + Math.round(w) + ',' + Math.round(h);
}

// ---------- 按钮 ----------
const STY = {
  yellow: ['#ffe08a', '#ffc94a', '#c98a2b'],
  ghost: ['#f7f3dc', '#f2ecd0', '#d6cca0'],
  green: ['#b4f08f', '#7fd95a', '#3f9a2c'],
  purple: ['#efe7ff', '#e5dbff', '#9775fa'],
  red: ['#ffe3e3', '#ffd6d6', '#f1a5a5'],
};
function button(x, y, w, h, label, fn, o) {
  o = o || {};
  const c = K.ctx, st = STY[o.style || 'yellow'];
  const pressed = !o.disabled && isDown(x, y, w, h + 5);
  const dy = pressed ? 4 : 0, r = o.r || h / 2.2;
  if (o.disabled) c.globalAlpha = 0.55;
  box(x, y + 5, w, h, r, st[2]);
  const g = c.createLinearGradient(0, y + dy, 0, y + dy + h);
  g.addColorStop(0, st[0]); g.addColorStop(1, st[1]);
  box(x, y + dy, w, h, r, g, OL, 3);
  const size = o.size || Math.min(20, h * 0.42);
  let cx = x + w / 2;
  if (o.icon) {
    const lw = Math.max(measure(label, size), o.sub ? measure(o.sub, 11, 'normal') : 0);
    const is = o.sub ? Math.min(h - 12, size * 1.8) : size * 1.3;
    const start = x + (w - (is + 6 + lw)) / 2;
    icon(o.icon, start, y + dy + h / 2 - is / 2, is);
    cx = start + is + 6 + lw / 2;
  }
  stext(label, cx, y + dy + h / 2 - (o.sub ? 7 : 0), size);
  if (o.sub) text(o.sub, cx, y + dy + h / 2 + 12, { size: 11, color: OL, weight: 'normal' });
  c.globalAlpha = 1;
  if (!o.disabled && fn) hit(x, y, w, h + 5, fn);
}
// 带文字的图标按钮
function iconButton(name, cx, cy, size, label, fn, o) {
  o = o || {};
  const pressed = isDown(cx - size / 2 - 6, cy - size / 2, size + 12, size + 20);
  const s = pressed ? 0.9 : 1, is = size * s;
  icon(name, cx - is / 2, cy - is / 2 - (label ? 6 : 0), is);
  if (label) stext(label, cx, cy + size / 2 + 2, o.labelSize || 13);
  if (o.dot) {
    const pulse = 1 + 0.15 * Math.sin(K.now / 160);
    K.ctx.save(); K.ctx.translate(cx + size / 2 - 4, cy - size / 2 - 2); K.ctx.scale(pulse, pulse);
    ZC.draw.circle(K.ctx, 0, 0, 7, '#ff3b3b', 2); K.ctx.restore();
  }
  if (o.badge !== undefined) {
    const bx = cx + size / 2 - 8, by = cy - size / 2 - 4, t = String(o.badge), bw = Math.max(22, measure(t, 12) + 12);
    box(bx - bw / 2, by - 11, bw, 22, 11, '#ff6b6b', OL, 2.5);
    text(t, bx, by + 1, { size: 12, color: '#fff' });
  }
  if (fn) hit(cx - size / 2 - 6, cy - size / 2, size + 12, size + 20, fn);
}
// 数值胶囊（左侧带图标）
function pill(x, y, w, h, name, label, o) {
  o = o || {};
  box(x, y + 3, w, h, h / 2, 'rgba(74,47,35,.25)');
  box(x, y, w, h, h / 2, o.warn ? '#ffe3e3' : '#fffaf0', OL, 3);
  const is = h + 10;
  icon(name, x - 8, y + h / 2 - is / 2, is);
  text(label, x + (w + is - 8) / 2, y + h / 2 + 1, { size: o.size || Math.min(18, h * 0.55), color: o.warn ? '#e03131' : OL });
}
function toggle(x, y, on, fn) {
  const w = 76, h = 36;
  box(x, y, w, h, h / 2, on ? '#9be36f' : '#cbb68e', on ? '#5fb83c' : '#a08a63', 3);
  ZC.draw.circle(K.ctx, on ? x + w - 19 : x + 19, y + h / 2, 13, on ? '#46a62c' : '#8c7451', 0);
  hit(x, y, w, h, fn);
}
function bar(x, y, w, h, p, label) {
  box(x, y, w, h, h / 2, '#6d4c35', OL, 2);
  if (p > 0) {
    const g = K.ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffe066'); g.addColorStop(1, '#fab005');
    K.ctx.save(); rr(x, y, w, h, h / 2); K.ctx.clip();
    K.ctx.fillStyle = g; K.ctx.fillRect(x, y, w * Math.min(1, p), h); K.ctx.restore();
    rr(x, y, w, h, h / 2); K.ctx.lineWidth = 2; K.ctx.strokeStyle = OL; K.ctx.stroke();
  }
  if (label) text(label, x + w / 2, y + h / 2 + 1, { size: Math.min(12, h - 4), color: '#fff' });
}

// ---------- 图标（48×48 坐标系）----------
const d = () => ZC.draw;
const ICONS = {
  gear(c) {
    for (let i = 0; i < 8; i++) { c.save(); c.translate(24, 24); c.rotate((i * Math.PI) / 4); d().rrect(c, -4, -21, 8, 10, 2, '#fff4e6', 3); c.restore(); }
    d().circle(c, 24, 24, 15, '#fff4e6', 3); d().circle(c, 24, 24, 6, '#e7c9a9', 3);
  },
  coin(c) {
    d().circle(c, 24, 24, 20, '#ffd43b', 3);
    c.beginPath(); c.arc(24, 24, 14, 0, Math.PI * 2); c.fillStyle = '#fcc419'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#e8a317'; c.stroke();
    ZC.draw.star5(c, 24, 25, 10, 4.3, '#fff3bf', 0);
  },
  hint(c) {
    d().line(c, 30, 30, 41, 41, 9); d().line(c, 30, 30, 41, 41, 5, '#c08457');
    c.beginPath(); c.arc(20, 20, 14, 0, Math.PI * 2); c.fillStyle = '#a5d8ff'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#fcc419'; c.stroke();
    c.beginPath(); c.arc(20, 20, 16.5, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.arc(20, 20, 8, Math.PI * 1.05, Math.PI * 1.5); c.lineWidth = 3; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.stroke();
  },
  time(c) {
    d().rrect(c, 20, 3, 8, 7, 2, '#fcc419', 3); d().circle(c, 24, 27, 17, '#fcc419', 3);
    d().circle(c, 24, 27, 12.5, '#fff8e7', 0); d().line(c, 24, 27, 29, 20, 3.5, '#ff6b6b'); d().circle(c, 24, 27, 2.2, OL, 0);
  },
  heart(c) {
    c.beginPath(); c.moveTo(24, 41);
    c.bezierCurveTo(24, 41, 6, 30, 6, 17.5); c.bezierCurveTo(6, 11, 11, 7, 16, 7); c.bezierCurveTo(20, 7, 22.5, 9.5, 24, 12);
    c.bezierCurveTo(25.5, 9.5, 28, 7, 32, 7); c.bezierCurveTo(37, 7, 42, 11, 42, 17.5); c.bezierCurveTo(42, 30, 24, 41, 24, 41); c.closePath();
    c.fillStyle = '#ff4d4f'; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke();
    d().ellipse(c, 15, 16, 4, 3, 'rgba(255,255,255,.6)', 0, -0.5);
  },
  tasks(c) {
    d().rrect(c, 8, 8, 32, 36, 4, '#fff8e7', 3); d().rrect(c, 16, 4, 16, 9, 3, '#74c0fc', 3);
    [22, 33].forEach((y) => { c.beginPath(); c.moveTo(14, y); c.lineTo(17, y + 3); c.lineTo(22, y - 3); c.lineWidth = 3; c.strokeStyle = '#40c057'; c.lineCap = 'round'; c.stroke(); d().line(c, 26, y + 1, 34, y + 1, 3); });
  },
  sign(c) {
    d().rrect(c, 6, 9, 36, 33, 5, '#fff8e7', 3); d().rrect(c, 6, 9, 36, 10, 4, '#ff6b6b', 3);
    d().line(c, 15, 5, 15, 13, 3); d().line(c, 33, 5, 33, 13, 3);
    c.beginPath(); c.moveTo(18, 26); c.lineTo(30, 26); c.lineTo(24, 38); c.lineWidth = 4; c.strokeStyle = '#ff6b6b'; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  },
  shop(c) {
    d().rrect(c, 8, 20, 32, 22, 2, '#fff8e7', 3); d().rrect(c, 19, 28, 10, 14, 0, '#74c0fc', 3);
    d().poly(c, [5, 20, 9, 8, 39, 8, 43, 20], '#ff8787', 3);
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(8.5 + i * 7.75, 20, 3.9, 0, Math.PI); c.fillStyle = '#ff8787'; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke(); }
    d().line(c, 17, 9, 15, 19, 3, '#fff'); d().line(c, 31, 9, 33, 19, 3, '#fff');
  },
  share(c) {
    d().poly(c, [5, 23, 43, 7, 33, 41, 24, 29], '#fff8e7', 3);
    d().poly(c, [24, 29, 43, 7, 18, 25], '#dee2e6', 3);
    d().poly(c, [24, 29, 22, 39, 28, 33], '#ced4da', 3);
  },
  trophy(c) {
    c.beginPath(); c.moveTo(14, 6); c.lineTo(34, 6); c.lineTo(34, 18); c.arc(24, 18, 10, 0, Math.PI); c.closePath();
    c.fillStyle = '#ffd43b'; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.moveTo(14, 10); c.lineTo(7, 10); c.quadraticCurveTo(7, 20, 15, 21); c.moveTo(34, 10); c.lineTo(41, 10); c.quadraticCurveTo(41, 20, 33, 21); c.stroke();
    d().line(c, 24, 28, 24, 35, 3); d().rrect(c, 15, 35, 18, 7, 2, '#c08457', 3);
    ZC.draw.star5(c, 24, 15, 5, 2.2, '#fff3bf', 0);
  },
  rank(c) {
    d().rrect(c, 17, 16, 14, 26, 2, '#ffd43b', 3); d().rrect(c, 4, 24, 13, 18, 2, '#dee2e6', 3); d().rrect(c, 31, 29, 13, 13, 2, '#f0b874', 3);
    ZC.draw.star5(c, 24, 9, 6.5, 2.8, '#ff8787', 2);
    text('1', 24, 30, { size: 11, color: OL });
  },
  album(c) {
    c.beginPath(); c.moveTo(6, 10); c.quadraticCurveTo(15, 6, 24, 11); c.lineTo(24, 42); c.quadraticCurveTo(15, 37, 6, 41); c.closePath(); c.fillStyle = '#ffc9c9'; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke();
    c.beginPath(); c.moveTo(42, 10); c.quadraticCurveTo(33, 6, 24, 11); c.lineTo(24, 42); c.quadraticCurveTo(33, 37, 42, 41); c.closePath(); c.fillStyle = '#a5d8ff'; c.fill(); c.stroke();
    [17, 23].forEach((y) => { d().line(c, 11, y, 19, y, 2); d().line(c, 29, y, 37, y, 2); });
  },
  back(c) {
    c.beginPath(); c.moveTo(20, 8); c.lineTo(6, 21); c.lineTo(20, 34); c.lineTo(20, 26); c.bezierCurveTo(30, 26, 37, 29, 42, 38); c.bezierCurveTo(42, 24, 34, 16, 20, 15); c.closePath();
    c.fillStyle = '#fff8e7'; c.fill(); c.lineWidth = 3; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke();
  },
  zoom(c) { d().rrect(c, 5, 5, 38, 38, 10, '#69db7c', 3); d().line(c, 24, 14, 24, 34, 6, '#fff'); d().line(c, 14, 24, 34, 24, 6, '#fff'); },
  close(c) { d().circle(c, 24, 24, 20, '#ff6b6b', 3); d().line(c, 16, 16, 32, 32, 5.5, '#fff'); d().line(c, 32, 16, 16, 32, 5.5, '#fff'); },
  star(c) { ZC.draw.star5(c, 24, 25, 21, 9, '#ffd43b', 3); },
  starOff(c) { ZC.draw.star5(c, 24, 25, 21, 9, '#e9dcc9', 3); },
  lock(c) {
    c.beginPath(); c.arc(24, 15, 9, Math.PI, 0); c.lineTo(33, 21); c.moveTo(15, 21); c.lineTo(15, 15); c.lineWidth = 4; c.strokeStyle = OL; c.stroke();
    d().rrect(c, 9, 20, 30, 23, 5, '#fcc419', 3); d().circle(c, 24, 30, 3, OL, 0); d().line(c, 24, 31, 24, 36, 3);
  },
  gift(c) {
    d().rrect(c, 7, 18, 34, 24, 3, '#ff8787', 3); d().rrect(c, 4, 12, 40, 9, 3, '#ffa8a8', 3);
    c.fillStyle = '#ffd43b'; c.fillRect(21, 13, 6, 28);
    d().ellipse(c, 17, 9, 7, 4, '#ffd43b', 2.5, 0.3); d().ellipse(c, 31, 9, 7, 4, '#ffd43b', 2.5, -0.3);
  },
  calendar(c) {
    d().rrect(c, 6, 9, 36, 33, 5, '#fff8e7', 3); d().rrect(c, 6, 9, 36, 10, 4, '#b197fc', 3);
    ZC.draw.star5(c, 24, 31, 8, 3.4, '#ffd43b', 2);
  },
  music(c) {
    d().poly(c, [8, 18, 16, 18, 26, 9, 26, 39, 16, 30, 8, 30], '#ffd8a8', 3);
    c.beginPath(); c.arc(28, 24, 8, -0.9, 0.9); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.arc(28, 24, 14, -0.9, 0.9); c.stroke();
  },
  note(c) {
    c.beginPath(); c.moveTo(18, 36); c.lineTo(18, 10); c.lineTo(38, 6); c.lineTo(38, 32); c.lineWidth = 4; c.strokeStyle = OL; c.lineJoin = 'round'; c.stroke();
    d().ellipse(c, 13, 36, 6, 5, '#ffd8a8', 3); d().ellipse(c, 33, 32, 6, 5, '#ffd8a8', 3);
  },
  vib(c) {
    c.save(); c.translate(24, 24); c.rotate(-0.21); d().rrect(c, -10, -16, 20, 32, 5, '#ffd8a8', 3); c.restore();
    c.beginPath(); c.arc(12, 24, 8, Math.PI * 0.7, Math.PI * 1.3); c.lineWidth = 3; c.strokeStyle = OL; c.stroke();
    c.beginPath(); c.arc(36, 24, 8, -Math.PI * 0.3, Math.PI * 0.3); c.stroke();
  },
};
function icon(name, x, y, size) {
  const c = K.ctx, f = ICONS[name];
  if (!f) return;
  c.save(); c.translate(x, y); c.scale(size / 48, size / 48);
  c.lineCap = 'round'; c.lineJoin = 'round';
  f(c);
  c.restore();
}

module.exports = { K, OL, rr, box, font, text, stext, measure, wrap, ellipsize, hit, findHit, isDown, button, iconButton, pill, toggle, bar, icon };
