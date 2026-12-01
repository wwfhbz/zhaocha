// 小游戏主程序：首页、对局、弹窗、触摸输入（纯 Canvas 绘制，逻辑复用 core/）
const ZC = window.ZC;
const UI = require('./kit.js');
const SH = require('./share.js');
const { K, OL, box, text, stext, wrap, ellipsize, hit, findHit, button, iconButton, pill, toggle, bar, icon, measure } = UI;
const S = () => ZC.store.data;
const M = () => ZC.meta;

// ---------- 画布与屏幕信息 ----------
const sys = wx.getSystemInfoSync();
const W = sys.windowWidth, H = sys.windowHeight;
const dpr = Math.min(sys.pixelRatio || 2, 3);
const canvas = ZC.screen;
canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
const ctx = canvas.getContext('2d');
Object.assign(K, { ctx, W, H, dpr });
const safeTop = (sys.safeArea && sys.safeArea.top) || sys.statusBarHeight || 20;
const safeBottom = sys.safeArea ? Math.max(0, H - sys.safeArea.bottom) : 0;
let menuRect = null;
try { menuRect = wx.getMenuButtonBoundingClientRect(); } catch (e) {}
const TOP = menuRect && menuRect.bottom ? menuRect.bottom + 10 : safeTop + 48;
const BOTTOM = H - safeBottom - 10;

function toast(s) { wx.showToast({ title: s, icon: 'none', duration: 1800 }); }

// ---------- 背景（缓存）----------
let bgCanvas = null;
function drawBg() {
  if (!bgCanvas) {
    bgCanvas = ZC.makeCanvas(Math.round(W * dpr), Math.round(H * dpr));
    const c = bgCanvas.getContext('2d');
    c.scale(dpr, dpr);
    c.fillStyle = '#fff4dc'; c.fillRect(0, 0, W, H);
    for (let y = 0; y < H + 80; y += 80) for (let x = 0; x < W + 80; x += 80) {
      c.fillStyle = 'rgba(214,170,120,.16)'; c.beginPath(); c.arc(x + 20, y + 20, 7, 0, 7); c.fill();
      c.fillStyle = 'rgba(214,170,120,.12)'; c.beginPath(); c.arc(x + 60, y + 64, 5, 0, 7); c.fill();
    }
  }
  ctx.drawImage(bgCanvas, 0, 0, W, H);
}

// ================= 首页 =================
let screen = 'home';
let newPieceAt = 0, newPieceIdx = -1;
const puzzleCache = {};
function puzzleImage(chapter, unlocked, w, h) {
  const key = chapter + ':' + unlocked + ':' + Math.round(w);
  if (puzzleCache[key]) return puzzleCache[key];
  const c = ZC.makeCanvas(Math.round(w * dpr), Math.round(h * dpr));
  const x = c.getContext('2d');
  x.scale(dpr, dpr);
  ZC.puzzle.draw(x, 0, 0, w, h, chapter, unlocked, dpr);
  puzzleCache[key] = c;
  return c;
}

function drawHome() {
  const d = S(), info = ZC.levelInfo(d.level), b = M().badges();
  let y = TOP;
  // 顶栏
  iconButton('gear', 30, y + 20, 40, '', showSettings);
  const pw = Math.min(110, (W - 80) * 0.36), mw = Math.min(76, (W - 80) * 0.24), ph = 30;
  pill(76, y + 5, pw, ph, 'coin', String(d.coins));
  pill(76 + pw + 24, y + 5, mw, ph, 'hint', String(d.hints), { size: 15 });
  pill(76 + pw + mw + 48, y + 5, mw, ph, 'time', String(d.times), { size: 15 });
  y += 50;
  // 标题
  const ls = Math.min(40, W / 9.5);
  ctx.save(); ctx.translate(W / 2, y + ls * 0.7); ctx.rotate(-0.03);
  const w1 = measure('找茬', ls), w2 = measure('大冒险', ls);
  text('找茬', -(w1 + w2) / 2 + w1 / 2, 4, { size: ls, color: OL, stroke: OL, sw: ls / 4 });
  text('大冒险', (w1 + w2) / 2 - w2 / 2 + 4, 8, { size: ls, color: OL, stroke: OL, sw: ls / 4 });
  text('找茬', -(w1 + w2) / 2 + w1 / 2, 0, { size: ls, color: '#ffd43b', stroke: OL, sw: ls / 4.5 });
  text('大冒险', (w1 + w2) / 2 - w2 / 2 + 4, 4, { size: ls, color: '#ff8fab', stroke: OL, sw: ls / 4.5 });
  ctx.restore();
  y += ls * 1.5 + 8;
  // 功能图标
  const acts = [['tasks', '每日任务', showTasks, b.tasks], ['sign', '每日签到', showSign, b.sign], ['shop', '商店', showShop], ['trophy', '成就', showAch], ['share', '分享', () => share('level')]];
  const iw = W / acts.length, is = Math.min(46, iw * 0.6);
  acts.forEach(([n, l, f, dot], i) => iconButton(n, iw * i + iw / 2, y + is / 2, is, l, () => { ZC.audio.sfx('tap'); f(); }, { dot, labelSize: 12 }));
  y += is + 22;

  // 底部按钮布局（自下而上）
  const dailyH = 46, dailyY = BOTTOM - dailyH - 6;
  const playH = Math.min(68, H * 0.085), playY = dailyY - 18 - playH;
  // 拼图卡片
  const avail = playY - 24 - y;
  let cw = W - 32, pw2 = cw - 24, phh = pw2 / 1.5;
  const need = phh + 70;
  if (need > avail) { phh = Math.max(80, avail - 70); pw2 = phh * 1.5; cw = pw2 + 24; }
  const cx = (W - cw) / 2, ch = phh + 70;
  box(cx, y + 6, cw, ch, 20, '#d9a86a');
  box(cx, y, cw, ch, 20, '#ffe8b8', OL, 3);
  text('第 ' + (info.chapter + 1) + ' 章 · ' + ZC.THEMES[info.theme].name, cx + 14, y + 20, { align: 'left', size: 15 });
  text(info.piece + ' / ' + ZC.LEVELS_PER_CHAPTER, cx + cw - 14, y + 20, { align: 'right', size: 13, color: '#8a5a3c' });
  const px = cx + 12, py = y + 36;
  box(px - 3, py - 3, pw2 + 6, phh + 6, 12, '#fff', OL, 2);
  ctx.save(); UI.rr(px, py, pw2, phh, 10); ctx.clip();
  ctx.drawImage(puzzleImage(info.chapter, info.piece, pw2, phh), px, py, pw2, phh);
  // 新碎片高光
  const age = K.now - newPieceAt;
  if (newPieceIdx >= 0 && age < 1400) {
    const pc = ZC.puzzle.pieceCenter(info.chapter, newPieceIdx);
    if (pc) {
      const p = age / 1400, r = pw2 * 0.18 * (0.3 + p * 1.4);
      const g = ctx.createRadialGradient(px + pc[0] * pw2, py + pc[1] * phh, 0, px + pc[0] * pw2, py + pc[1] * phh, r);
      g.addColorStop(0, 'rgba(255,255,255,' + (1 - p) + ')'); g.addColorStop(0.5, 'rgba(255,236,153,' + 0.6 * (1 - p) + ')'); g.addColorStop(1, 'rgba(255,236,153,0)');
      ctx.fillStyle = g; ctx.fillRect(px, py, pw2, phh);
    }
  }
  ctx.restore();
  bar(cx + 12, py + phh + 12, cw - 24, 10, info.piece / ZC.LEVELS_PER_CHAPTER);

  // 开始按钮
  const sideW = 70, bw = Math.min(240, W - sideW * 2 - 24);
  const breathe = 1 + 0.03 * Math.sin(K.now / 320);
  iconButton('rank', 12 + sideW / 2, playY + playH / 2, 48, '排行榜', () => { ZC.audio.sfx('tap'); showRank(); });
  iconButton('album', W - 12 - sideW / 2, playY + playH / 2, 48, '图鉴', () => { ZC.audio.sfx('tap'); showAlbum(); });
  ctx.save(); ctx.translate(W / 2, playY + playH / 2); ctx.scale(breathe, breathe); ctx.translate(-W / 2, -(playY + playH / 2));
  button((W - bw) / 2, playY, bw, playH, '第 ' + d.level + ' 关', () => playLevel(S().level), { style: 'green', size: Math.min(28, playH * 0.42) });
  ctx.restore();
  const dw = 230;
  button((W - dw) / 2, dailyY, dw, dailyH, '每日挑战', playDaily, { style: 'purple', icon: 'calendar', size: 17, sub: d.daily.challenge ? '今日已完成 · 可冲击排行榜' : '7 处不同 · 奖励 100 金币' });
}

// ================= 对局 =================
let R = null, current = null, picCanv = [null, null], picRect = [], shakeAt = [0, 0], tutorial = false;
function playLevel(n) { current = { type: 'level', level: n }; startRound(ZC.makeLevel(n)); }
function playDaily() { current = { type: 'daily' }; startRound(ZC.makeDaily(ZC.todayStr())); }
function restart() { if (current.type === 'daily') playDaily(); else playLevel(current.level); }
function goHome() { modals.length = 0; R = null; screen = 'home'; }

function startRound(lv) {
  lastShare = { kind: 'level', r: null };
  ZC.audio.unlock(); ZC.audio.startMusic();
  modals.length = 0;
  R = new ZC.Round(lv, {
    onFound() { tutorial = false; if (!S().tutorial && lv.info.level === 1) { S().tutorial = true; ZC.store.save(); } },
    onWrong(which) { shakeAt[which] = K.now; },
    onWin: showWin,
    onFail: (reason) => showFail(reason),
  });
  tutorial = !S().tutorial && lv.info.level === 1;
  screen = 'play';
  layoutPlay();
}
function layoutPlay() {
  const top = TOP + 50 + 34, bottom = BOTTOM - 84, gap = 8;
  const availH = bottom - top;
  const pw = Math.floor(Math.min(W - 16, ((availH - gap) / 2) * 1.5)), ph = Math.floor(pw / 1.5);
  const y0 = top + (availH - (ph * 2 + gap)) / 2, x0 = (W - pw) / 2;
  picRect = [{ x: x0, y: y0, w: pw, h: ph }, { x: x0, y: y0 + ph + gap, w: pw, h: ph }];
  for (let i = 0; i < 2; i++) picCanv[i] = ZC.makeCanvas(Math.round(pw * dpr), Math.round(ph * dpr));
  R.setViewport(pw, ph);
  R.clampView();
}

function drawPlay(dt) {
  const d = S();
  if (R.update(dt)) {
    for (let i = 0; i < 2; i++) {
      const c = picCanv[i].getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, picCanv[i].width, picCanv[i].height);
      R.render(c, i, 0, 0, dpr);
    }
  }
  let y = TOP;
  iconButton('back', 28, y + 20, 38, '', () => { ZC.audio.sfx('tap'); R.paused = true; showPause(); });
  pill(66, y + 6, 74, 30, 'heart', String(R.hearts));
  const warn = R.timeLeft <= 15 && R.running;
  ctx.save();
  if (warn) { const s = 1 + 0.06 * Math.sin(K.now / 120); ctx.translate(196, y + 21); ctx.scale(s, s); ctx.translate(-196, -(y + 21)); }
  pill(160, y + 6, 84, 30, 'time', Math.ceil(R.timeLeft) + 's', { warn });
  ctx.restore();
  text(R.lv.info.daily ? '每日挑战' : '第 ' + R.lv.info.level + ' 关', W - 12, y + 14, { align: 'right', size: 17 });
  text(ZC.THEMES[R.lv.info.theme].name, W - 12, y + 32, { align: 'right', size: 11, color: '#8a5a3c', weight: 'normal' });
  y += 50;
  // 差异槽
  const n = R.lv.diffs.length, found = R.lv.diffs.filter((x) => x.found).length, sw = 30;
  for (let i = 0; i < n; i++) {
    const cx = W / 2 + (i - (n - 1) / 2) * sw;
    ZC.draw.circle(ctx, cx, y + 13, 12, i < found ? '#ffd43b' : '#c9bfb5', 2.5);
    text(i < found ? '✓' : '?', cx, y + 14, { size: 14, color: i < found ? OL : '#fff' });
  }
  // 两幅图
  for (let i = 0; i < 2; i++) {
    const r = picRect[i];
    const sa = K.now - shakeAt[i], sx = sa < 350 ? Math.sin(sa / 25) * 6 * (1 - sa / 350) : 0;
    box(r.x - 3 + sx, r.y - 3 + 4, r.w + 6, r.h + 6, 10, 'rgba(74,47,35,.25)');
    box(r.x - 3 + sx, r.y - 3, r.w + 6, r.h + 6, 10, '#fff', OL, 3);
    ctx.save(); UI.rr(r.x + sx, r.y, r.w, r.h, 8); ctx.clip();
    ctx.drawImage(picCanv[i], r.x + sx, r.y, r.w, r.h);
    ctx.restore();
    box(r.x + 6 + sx, r.y + 6, 20, 18, 6, 'rgba(74,47,35,.55)');
    text(i ? 'B' : 'A', r.x + 16 + sx, r.y + 16, { size: 12, color: '#fff' });
  }
  // 新手引导
  if (tutorial) {
    const df = R.lv.diffs.find((x) => !x.found);
    if (df) {
      const [sx, sy] = R.toScreen(df.x, df.y), r = picRect[1];
      const x = r.x + sx, yy = r.y + sy, p = (K.now % 1200) / 1200;
      ctx.globalAlpha = 1 - p;
      ctx.beginPath(); ctx.arc(x, yy, 22 + p * 18, 0, 7); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd43b'; ctx.stroke();
      ctx.globalAlpha = 1;
      const bob = Math.sin(K.now / 190) * 6;
      text('👆', x + 8 + bob, yy + 26 + bob, { size: 40 });
      const tip = '找到两幅图不同的地方，点击它！', tw = measure(tip, 14) + 24;
      const ty = yy > r.y + r.h * 0.45 ? yy - 70 : yy + 58, tx = Math.max(8, Math.min(W - tw - 8, x - tw / 2));
      box(tx, ty, tw, 32, 14, '#fffaf0', OL, 3);
      text(tip, tx + tw / 2, ty + 17, { size: 14 });
    }
  }
  // 道具栏
  const ty = BOTTOM - 70;
  iconButton('hint', W / 6, ty + 30, 50, '提示', useHint, { badge: d.hints > 0 ? d.hints : '+' });
  iconButton('time', W / 2, ty + 30, 50, '加时+60s', useTime, { badge: d.times > 0 ? d.times : '+' });
  iconButton('zoom', (W * 5) / 6, ty + 30, 50, R.view.z > 1.05 ? '×' + R.view.z.toFixed(1) : '放大', () => { ZC.audio.sfx('tap'); R.cycleZoom(); });
}

function useHint() {
  if (R.useHint() === 'need') needItem('hints', () => R.useHint());
}
function useTime() {
  const r = R.useTime();
  if (r === 'need') needItem('times', useTime);
  else if (r === 'ok') toast('时间 +60 秒');
}

// ================= 弹窗系统 =================
const modals = [];
function openModal(m) {
  m.t0 = K.now; m.scroll = 0; m.ch = m.ch || 160; m.frames = 0;
  modals.push(m);
  ZC.audio.sfx('tap');
  return m;
}
function closeModal(m) {
  const i = modals.indexOf(m);
  if (i >= 0) modals.splice(i, 1);
  m.onClose && m.onClose();
}
function drawModal(m) {
  ctx.fillStyle = 'rgba(40,28,20,.55)'; ctx.fillRect(0, 0, W, H);
  hit(0, 0, W, H, () => { if (m.closable !== false) closeModal(m); });
  const mw = Math.min(W - 28, m.width || 350), pad = 16;
  const maxH = H - TOP - 30 - safeBottom;
  const contentH = Math.min(m.ch, maxH - 58);
  const mh = contentH + 58;
  const mx = (W - mw) / 2, my = Math.max(TOP + 10, (H - mh) / 2);
  const age = Math.min(1, (K.now - m.t0) / 220), sc = 0.85 + 0.15 * (1 - Math.pow(1 - age, 3)) + Math.sin(age * Math.PI) * 0.03;
  ctx.save();
  if (m.frames === 0) ctx.globalAlpha = 0;
  ctx.translate(W / 2, my + mh / 2); ctx.scale(sc, sc); ctx.translate(-W / 2, -(my + mh / 2));
  box(mx, my + 8, mw, mh, 24, '#d9b48a');
  box(mx, my, mw, mh, 24, '#fffaf0', OL, 4);
  box(mx + 6, my + 6, mw - 12, mh - 12, 19, null, '#f3e4c8', 3);
  hit(mx, my, mw, mh, () => {}); // 吞掉面板内空白处点击
  // 内容
  const area = { x: mx + 4, y: my + 40, w: mw - 8, h: contentH };
  m.area = area;
  m.maxScroll = Math.max(0, m.ch - contentH);
  m.scroll = Math.max(0, Math.min(m.maxScroll, m.scroll));
  ctx.save(); ctx.beginPath(); ctx.rect(area.x, area.y, area.w, area.h); ctx.clip();
  K.clip = area;
  const h = m.draw(mx + pad, area.y - m.scroll, mw - pad * 2, m);
  K.clip = null;
  ctx.restore();
  m.ch = h + 6;
  if (m.maxScroll > 0) { // 滚动条
    const th = Math.max(30, (contentH * contentH) / m.ch), tyy = area.y + (m.scroll / m.maxScroll) * (contentH - th);
    box(mx + mw - 9, tyy, 4, th, 2, 'rgba(74,47,35,.3)');
  }
  // 标题飘带
  const tw = Math.max(170, measure(m.title, 22) + 70), tx = (W - tw) / 2, ty = my - 24;
  box(tx - 14, ty + 14, 30, 30, 6, '#ff922b', OL, 3.5); box(tx + tw - 16, ty + 14, 30, 30, 6, '#ff922b', OL, 3.5);
  box(tx, ty + 5, tw, 44, 15, '#e8590c');
  const g = ctx.createLinearGradient(0, ty, 0, ty + 44); g.addColorStop(0, '#ffd8a8'); g.addColorStop(1, '#ffa94d');
  box(tx, ty, tw, 44, 15, g, OL, 3.5);
  stext(m.title, W / 2, ty + 23, 22);
  if (m.closable !== false) iconButton('close', mx + mw - 6, my - 6, 42, '', () => { ZC.audio.sfx('tap'); closeModal(m); });
  ctx.restore();
  m.frames++;
}
function rewardStr(r) {
  const p = [];
  if (r.coins) p.push('金币×' + r.coins);
  if (r.hints) p.push('提示×' + r.hints);
  if (r.times) p.push('加时×' + r.times);
  return p.join(' ');
}
function rewardIcons(r, x, y, size) {
  let cx = x;
  [['coin', r.coins], ['hint', r.hints], ['time', r.times]].forEach(([n, v]) => {
    if (!v) return;
    icon(n, cx, y - size / 2, size);
    text('×' + v, cx + size + 1, y + 1, { size: size * 0.5, align: 'left' });
    cx += size + measure('×' + v, size * 0.5) + 8;
  });
  return cx - x;
}
function announceAch(list) {
  (list || []).forEach((a, i) => setTimeout(() => { toast('🏆 成就「' + a.name + '」+' + a.r + '金币'); ZC.audio.sfx('coin'); }, 1200 + i * 2000));
}

// ---------- 设置 / 暂停 ----------
function settingsRows(x, y, w) {
  const st = S().settings;
  [['music', 'music', '音乐'], ['sfx', 'note', '音效'], ['vib', 'vib', '震动']].forEach(([k, ic, name], i) => {
    const yy = y + i * 54;
    icon(ic, x + 8, yy + 4, 38);
    text(name, x + 60, yy + 23, { size: 20, align: 'left' });
    toggle(x + w - 84, yy + 5, st[k], () => {
      st[k] = !st[k]; ZC.store.save(); ZC.audio.sfx('tap');
      if (k === 'music') { if (st.music) ZC.audio.startMusic(); else ZC.audio.stopMusic(); }
      if (k === 'vib' && st.vib) ZC.audio.vibrate(40);
    });
  });
  return 54 * 3;
}
function showSettings() {
  openModal({ title: '设置', draw(x, y, w, m) {
    let h = settingsRows(x, y, w) + 16;
    const bw = 200, bx = x + (w - bw) / 2;
    button(bx, y + h, bw, 44, '玩法说明', () => { closeModal(m); showHow(); }, { style: 'ghost', size: 17 }); h += 58;
    button(bx, y + h, bw, 44, '重置进度', () => wx.showModal({
      title: '重置进度', content: '所有关卡进度、金币与道具都将清空，确定吗？', confirmText: '确定重置', confirmColor: '#e03131',
      success: (r) => { if (r.confirm) { ZC.store.reset(); modals.length = 0; toast('已重置'); } },
    }), { style: 'red', size: 17 });
    return h + 52;
  } });
}
function showHow() {
  const lines = [
    '上下两幅图有若干处不同，点击任意一幅图中的不同之处即可。',
    '点错会扣 1 颗爱心，爱心用完或时间耗尽则挑战失败。',
    '双指捏合可放大，两幅图会同步缩放和拖动。',
    '5 秒内连续找到不同可触发连击，获得额外金币。',
    '每通过一关解锁一块拼图碎片，集齐 24 块完成一幅图鉴。',
    '闯关进度、星星数和每日挑战用时会进入全服排行榜。',
  ];
  openModal({ title: '玩法说明', draw(x, y, w) {
    let h = 0;
    lines.forEach((l) => {
      ZC.draw.circle(ctx, x + 6, y + h + 11, 4, '#ffa94d', 0);
      wrap(l, w - 20, 15).forEach((s) => { text(s, x + 18, y + h + 11, { size: 15, align: 'left', weight: 'normal' }); h += 22; });
      h += 8;
    });
    return h;
  } });
}
function showPause() {
  const m = openModal({ title: '暂停', onClose() { if (!m.leaving && R && !R.failing) R.paused = false; }, draw(x, y, w) {
    let h = settingsRows(x, y, w) + 16;
    const bw = 210, bx = x + (w - bw) / 2;
    button(bx, y + h, bw, 44, '重新开始', () => { m.leaving = true; closeModal(m); restart(); }, { style: 'ghost', size: 17 }); h += 58;
    button(bx, y + h, bw, 44, '返回首页', () => { m.leaving = true; closeModal(m); goHome(); }, { style: 'ghost', size: 17 }); h += 58;
    button(bx, y + h, bw, 44, '继续游戏', () => closeModal(m), { size: 17 });
    return h + 52;
  } });
}

// ---------- 结算 ----------
function showWin(r) {
  const info = r.info;
  lastShare = { kind: info.daily ? 'daily' : 'win', r };
  if (r.newPiece) { newPieceIdx = info.piece; newPieceAt = 0; }
  [0, 1, 2].forEach((i) => { if (i < r.stars) setTimeout(() => ZC.audio.sfx('star'), 450 + i * 220); });
  announceAch(r.ach);
  const m = openModal({ title: info.daily ? '挑战成功' : '过关啦', closable: false, draw(x, y, w) {
    const age = K.now - m.t0;
    for (let i = 0; i < 3; i++) {
      const t = Math.max(0, Math.min(1, (age - 250 - i * 220) / 450));
      if (t <= 0) continue;
      const size = i === 1 ? 70 : 56, cx = x + w / 2 + (i - 1) * 74, cy = y + 42 - (i === 1 ? 8 : 0);
      const s = 2.4 - 1.4 * (1 - Math.pow(1 - t, 3)) + Math.sin(t * Math.PI) * 0.15;
      ctx.save(); ctx.globalAlpha *= t; ctx.translate(cx, cy); ctx.scale(s, s); ctx.rotate((1 - t) * -0.7);
      icon(i < r.stars ? 'star' : 'starOff', -size / 2, -size / 2, size);
      ctx.restore();
    }
    let h = 92;
    box(x, y + h, w, 58, 14, '#fff1d6', '#e7c9a0', 2);
    [[r.used + 's', '用时'], [String(r.mistakes), '失误'], ['×' + r.combo, '最高连击']].forEach(([v, k], i) => {
      const cx = x + (w / 3) * (i + 0.5);
      text(v, cx, y + h + 22, { size: 20 }); text(k, cx, y + h + 44, { size: 12, color: '#8a5a3c', weight: 'normal' });
    });
    h += 72;
    const cw = measure('+' + r.coins, 28) + 44;
    icon('coin', x + (w - cw) / 2, y + h, 38); text('+' + r.coins, x + (w - cw) / 2 + 44, y + h + 20, { size: 28, align: 'left' });
    h += 48;
    let extra = '';
    if (r.newPiece) extra = '拼图碎片 +1（' + (info.piece + 1) + '/' + ZC.LEVELS_PER_CHAPTER + '）';
    if (r.chapterDone) extra = '🎉 第 ' + (info.chapter + 1) + ' 章拼图完成！';
    if (info.daily) extra = '今日最佳：' + S().dailyBest[ZC.todayStr()] + ' 秒';
    if (extra) { text(extra, x + w / 2, y + h + 8, { size: 15, color: '#e8590c' }); h += 26; }
    if (info.daily) { text('查看排行 ›', x + w / 2, y + h + 6, { size: 13, color: '#1c7ed6' }); hit(x + w / 2 - 50, y + h - 6, 100, 24, () => showRank('daily')); h += 22; }
    h += 6;
    button(x + 20, y + h, w - 40, 40, info.daily ? '分享成绩，邀请好友挑战' : '炫耀一下', () => share(info.daily ? 'daily' : 'win', r), { style: 'green', icon: 'share', size: 16 });
    h += 56;
    const bw = (w - 16) / 2;
    button(x, y + h, bw, 46, '首页', () => { closeModal(m); goHome(); if (r.newPiece) newPieceAt = K.now; }, { style: 'ghost' });
    if (info.daily) button(x + bw + 16, y + h, bw, 46, '再玩一次', () => { closeModal(m); playDaily(); });
    else button(x + bw + 16, y + h, bw, 46, '下一关', () => { closeModal(m); newPieceIdx = -1; playLevel(info.level + 1); });
    return h + 54;
  } });
}
function showFail(reason) {
  const isTime = reason === 'time';
  const m = openModal({ title: isTime ? '时间到了' : '机会用完了', closable: false, width: 320, draw(x, y, w) {
    text(isTime ? '差一点就找全了！' : '点错次数太多啦，仔细看看吧~', x + w / 2, y + 20, { size: 16 });
    let h = 50;
    const bw = 220, bx = x + (w - bw) / 2, cost = M().reviveCost();
    if (cost) { button(bx, y + h, bw, 54, isTime ? '继续挑战 +60 秒' : '继续挑战 +3 爱心', () => { if (M().payRevive()) { closeModal(m); R.revive(reason); } }, { sub: cost.text, size: 17 }); h += 68; }
    button(bx, y + h, bw, 44, '重新开始', () => { closeModal(m); restart(); }, { style: 'ghost', size: 17 }); h += 58;
    button(bx, y + h, bw, 44, '返回首页', () => { closeModal(m); goHome(); }, { style: 'ghost', size: 17 });
    return h + 52;
  } });
}
function needItem(kind, after) {
  R.paused = true;
  const name = kind === 'hints' ? '提示' : '加时', price = M().PRICES[kind];
  let bought = false;
  const m = openModal({ title: name + '不足', width: 320, onClose() { if (R && !R.failing) R.paused = false; if (bought) setTimeout(after, 30); }, draw(x, y, w) {
    icon(kind === 'hints' ? 'hint' : 'time', x + w / 2 - 34, y, 68);
    text('花费 ' + price + ' 金币购买 1 个' + name + '？', x + w / 2, y + 88, { size: 16 });
    text('当前金币：' + S().coins, x + w / 2, y + 112, { size: 13, color: '#8a5a3c', weight: 'normal' });
    const bw = (w - 16) / 2;
    button(x, y + 132, bw, 46, '算了', () => closeModal(m), { style: 'ghost' });
    button(x + bw + 16, y + 132, bw, 46, String(price), () => {
      if (!M().buyItem(kind)) { toast('金币不足，去完成每日任务吧'); return; }
      bought = true; closeModal(m);
    }, { icon: 'coin' });
    return 186;
  } });
}

// ---------- 商店 ----------
function showShop() {
  openModal({ title: '商店', draw(x, y, w) {
    const cw = measure(String(S().coins), 22) + 40;
    icon('coin', x + (w - cw) / 2, y, 32); text(String(S().coins), x + (w - cw) / 2 + 38, y + 17, { size: 22, align: 'left' });
    const gw = (w - 12) / 2, gh = 150;
    M().SHOP.forEach((it, i) => {
      const gx = x + (i % 2) * (gw + 12), gy = y + 46 + Math.floor(i / 2) * (gh + 14);
      box(gx, gy, gw, gh, 16, '#fff1d6', '#e3c393', 3);
      icon(it.k === 'hints' ? 'hint' : 'time', gx + gw / 2 - 30, gy + 10, 60);
      stext('×' + it.n, gx + gw / 2 + 32, gy + 62, 18);
      text(it.name, gx + gw / 2, gy + 88, { size: 15 });
      button(gx + 14, gy + 104, gw - 28, 34, String(it.price), () => {
        if (!M().buy(it)) { toast('金币不足'); ZC.audio.sfx('wrong'); return; }
        ZC.audio.sfx('coin'); toast('购买成功：' + it.name + '×' + it.n);
      }, { icon: 'coin', size: 15 });
      if (it.tag) { ctx.save(); ctx.translate(gx + gw - 8, gy + 2); ctx.rotate(0.15); box(-26, -12, 52, 22, 10, '#ff6b6b', OL, 2); text(it.tag, 0, 0, { size: 11, color: '#fff' }); ctx.restore(); }
    });
    const h = 46 + 2 * (gh + 14);
    wrap('完成每日任务、签到和关卡都能获得金币。本游戏无内购。', w, 12).forEach((l, i) => text(l, x + w / 2, y + h + 10 + i * 18, { size: 12, color: '#8a5a3c', weight: 'normal' }));
    return h + 44;
  } });
}

// ---------- 签到 ----------
function showSign() {
  const m = openModal({ title: '每日签到', draw(x, y, w) {
    const st = M().signState(), cw = (w - 16) / 3, ch = 92;
    M().SIGN.forEach((r, i) => {
      const wide = i === 6, gx = wide ? x : x + (i % 3) * (cw + 8), gy = y + Math.floor(i / 3) * (ch + 10), gw = wide ? w : cw;
      const done = i < st.idx || (st.signed && i === st.idx), cur = i === st.idx && !st.signed;
      if (done) ctx.globalAlpha = 0.6;
      box(gx, gy, gw, ch, 12, wide ? '#efe7ff' : '#fff1d6', cur ? '#51cf66' : wide ? '#c5b3f6' : '#e3c393', 3);
      box(gx + 2, gy + 2, gw - 4, 24, 10, cur ? '#b2f2bb' : wide ? '#d0bfff' : '#ffe3a3');
      text('第' + '一二三四五六七'[i] + '天', gx + gw / 2, gy + 15, { size: 13 });
      const iw = rewardIcons(r, 0, -999, 26);
      rewardIcons(r, gx + (gw - iw) / 2, gy + 56, 26);
      if (done) text('✓', gx + gw - 16, gy + ch - 18, { size: 26, color: '#40c057', stroke: OL, sw: 2 });
      ctx.globalAlpha = 1;
    });
    let h = 3 * (ch + 10);
    text('已累计签到 ' + st.count + ' 天，7 天一轮循环', x + w / 2, y + h + 8, { size: 13, color: '#8a5a3c', weight: 'normal' });
    h += 28;
    button(x + (w - 180) / 2, y + h, 180, 46, st.signed ? '今日已签到' : '签到领取', () => {
      const r = M().doSign(); if (!r) return;
      ZC.audio.sfx('coin'); toast('签到成功！' + rewardStr(r)); closeModal(m); announceAch(M().checkAch());
    }, { disabled: st.signed });
    return h + 56;
  } });
}

// ---------- 每日任务 ----------
function showTasks() {
  ZC.store.rollDaily();
  openModal({ title: '每日任务', draw(x, y, w) {
    const d = S().daily, rows = M().TASKS.map((t) => ({ t, v: Math.min(M().taskVal(t), t.goal), cl: d.claimed.includes(t.id), dn: M().taskDone(t) }));
    rows.push({ bonus: true, v: d.claimed.length, t: { text: '全部完成宝箱', goal: M().TASKS.length, r: M().BONUS }, cl: d.bonus, dn: M().allClaimed() });
    let h = 0;
    rows.forEach((row) => {
      const rh = 72;
      box(x, y + h, w, rh, 14, row.bonus ? '#f8ecff' : '#e3f4fb', row.bonus ? '#d8b4fe' : '#a9d6e8', 3);
      if (row.bonus) icon('gift', x + 10, y + h + 8, 24);
      text(row.t.text, x + (row.bonus ? 38 : 12), y + h + 21, { size: 15, align: 'left' });
      bar(x + 12, y + h + 40, w - 130, 18, row.v / row.t.goal, row.v + '/' + row.t.goal);
      const iw = rewardIcons(row.t.r, 0, -999, 18);
      rewardIcons(row.t.r, x + w - 56 - iw / 2, y + h + 16, 18);
      button(x + w - 96, y + h + 30, 82, 30, row.cl ? '已领取' : row.dn ? '领取' : '未完成', () => {
        if (!M().claimTask(row.bonus ? 'bonus' : row.t.id)) return;
        ZC.audio.sfx('coin'); toast('领取成功 ' + rewardStr(row.t.r));
      }, { disabled: row.cl || !row.dn, size: 14, r: 12 });
      h += rh + 10;
    });
    text('任务每天 0 点刷新', x + w / 2, y + h + 6, { size: 12, color: '#8a5a3c', weight: 'normal' });
    return h + 22;
  } });
}

// ---------- 成就 ----------
function showAch() {
  openModal({ title: '我的成就', draw(x, y, w) {
    const d = S();
    const stats = [['已通关', d.stats.cleared], ['累计星星', M().totalStars()], ['找到不同', d.stats.found], ['最高连击', '×' + d.stats.bestCombo], ['最快通关', d.stats.fastest ? d.stats.fastest + 's' : '-'], ['每日挑战', d.stats.dailyDone]];
    box(x, y, w, 104, 14, '#fff1d6');
    stats.forEach(([k, v], i) => {
      const cx = x + (w / 3) * ((i % 3) + 0.5), cy = y + 12 + Math.floor(i / 3) * 48;
      text(String(v), cx, cy + 10, { size: 18 }); text(k, cx, cy + 30, { size: 11, color: '#8a5a3c', weight: 'normal' });
    });
    let h = 116;
    M().ACH.forEach((a) => {
      const ok = !!d.ach[a.id], v = Math.min(a.val(d), a.goal);
      if (!ok) ctx.globalAlpha = 0.55;
      icon(ok ? 'trophy' : 'lock', x + 2, y + h + 6, 36);
      ctx.globalAlpha = 1;
      text(a.name, x + 46, y + h + 14, { size: 15, align: 'left' });
      text(a.desc, x + 46, y + h + 32, { size: 11, align: 'left', color: '#8a5a3c', weight: 'normal' });
      bar(x + 46, y + h + 42, w - 120, 7, v / a.goal);
      icon('coin', x + w - 58, y + h + 14, 18); text(String(a.r), x + w - 36, y + h + 23, { size: 13, align: 'left' });
      ctx.fillStyle = '#ecd9bb'; ctx.fillRect(x, y + h + 55, w, 1.5);
      h += 58;
    });
    return h;
  } });
}

// ---------- 排行榜 ----------
const BOARDS = [
  { k: 'level', name: '闯关榜', unit: (v) => '通关 ' + v + ' 关' },
  { k: 'stars', name: '星星榜', unit: (v) => v + ' ★' },
  { k: 'daily', name: '今日挑战', unit: (v) => v + ' 秒' },
];
function showRank(initial) {
  const st = { board: initial || 'level', data: null, err: null, loading: false, seq: 0 };
  function load(k) {
    st.board = k; st.data = null; st.err = null; st.loading = true;
    const my = ++st.seq;
    if (!ZC.net.enabled()) { st.loading = false; st.err = '未配置排行榜服务地址（minigame/js/config.js）'; return; }
    ZC.net.board(k).then((d) => { if (my === st.seq) { st.data = d; st.loading = false; } })
      .catch((e) => { if (my === st.seq) { st.err = e.message || '网络错误'; st.loading = false; } });
  }
  function rename() {
    wx.showModal({
      title: '修改昵称', editable: true, placeholderText: '1~12 个字', content: S().player.name || '',
      success: (r) => {
        if (!r.confirm || !r.content || !r.content.trim()) return;
        ZC.net.rename(r.content.trim()).then(() => { toast('昵称已更新'); load(st.board); }).catch((e) => toast('修改失败：' + e.message));
      },
    });
  }
  ZC.net.submit();
  load(st.board);
  openModal({ title: '排行榜', draw(x, y, w) {
    // 标签
    box(x, y, w, 40, 14, '#f1e2c6');
    const tw = (w - 8) / 3;
    BOARDS.forEach((b, i) => {
      const bx = x + 4 + i * tw, on = b.k === st.board;
      if (on) { box(bx, y + 4 + 3, tw, 32, 11, '#c98a2b'); box(bx, y + 4, tw, 32, 11, '#ffc94a'); stext(b.name, bx + tw / 2, y + 21, 15); }
      else text(b.name, bx + tw / 2, y + 21, { size: 15, color: '#8a5a3c' });
      hit(bx, y + 4, tw, 32, () => { if (!on) { ZC.audio.sfx('tap'); load(b.k); } });
    });
    let h = 52;
    const B = BOARDS.find((b) => b.k === st.board);
    const msg = (s) => { wrap(s, w - 20, 14).forEach((l, i) => text(l, x + w / 2, y + h + 60 + i * 22, { size: 14, color: '#8a5a3c', weight: 'normal' })); h += 140; };
    if (st.loading) msg('加载中…');
    else if (st.err) {
      msg('连接排行榜失败：' + st.err);
      button(x + (w - 120) / 2, y + h - 30, 120, 36, '重试', () => load(st.board), { size: 15 }); h += 20;
    } else if (st.data) {
      const pid = S().player.id;
      const row = (r, yy, mine) => {
        if (mine) box(x, yy, w, 42, 12, '#fff3bf');
        const n = r.rank, col = n === 1 ? '#ffd43b' : n === 2 ? '#dee2e6' : n === 3 ? '#f0b874' : '#f1e2c6';
        ZC.draw.circle(ctx, x + 22, yy + 21, 14, col, n && n <= 3 ? 2 : 0);
        text(n ? String(n) : '-', x + 22, yy + 22, { size: 13 });
        text(ellipsize(r.name, w - 150, 15), x + 44, yy + 22, { size: 15, align: 'left' });
        text(r.value != null ? B.unit(r.value) : '未上榜', x + w - 8, yy + 22, { size: 14, align: 'right', color: '#e8590c' });
      };
      if (!st.data.top.length) msg(st.board === 'daily' ? '今天还没有人完成挑战，快来抢第一！' : '还没有数据');
      st.data.top.forEach((r) => { row(r, y + h, r.id === pid); ctx.fillStyle = '#ecd9bb'; ctx.fillRect(x, y + h + 43, w, 1.5); h += 46; });
      h += 8;
      const me = st.data.me || {};
      row({ rank: me.rank, name: (S().player.name || '我'), value: me.value }, y + h, true);
      const nw = measure(ellipsize(S().player.name || '我', w - 150, 15), 15);
      box(x + 50 + nw, y + h + 11, 40, 22, 10, '#fff', '#74c0fc', 1.5);
      text('改名', x + 70 + nw, y + h + 22, { size: 12, color: '#1c7ed6' });
      hit(x + 46 + nw, y + h + 6, 48, 32, rename);
      h += 50;
      text('共 ' + st.data.total + ' 名玩家' + (st.board === 'daily' ? ' · 每日 0 点重置' : ''), x + w / 2, y + h + 4, { size: 12, color: '#8a5a3c', weight: 'normal' });
      h += 16;
    }
    return h;
  } });
}

// ---------- 图鉴 ----------
function showAlbum() {
  const d = S(), curCh = ZC.levelInfo(d.level).chapter;
  openModal({ title: '拼图图鉴', draw(x, y, w) {
    const gw = (w - 12) / 2, ih = (gw - 12) / 1.5, gh = ih + 38;
    let h = 0;
    for (let ch = 0; ch < curCh + 2; ch++) {
      const gx = x + (ch % 2) * (gw + 12), gy = y + Math.floor(ch / 2) * (gh + 12);
      const locked = ch > curCh, done = ch < curCh;
      box(gx, gy, gw, gh, 14, '#fff1d6', '#e3c393', 3);
      if (locked) { box(gx + 6, gy + 6, gw - 12, ih, 8, '#e6d3bb'); icon('lock', gx + gw / 2 - 16, gy + 6 + ih / 2 - 16, 32); }
      else {
        const pc = puzzleImage(ch, done ? 24 : ZC.levelInfo(d.level).piece, gw - 12, ih);
        ctx.save(); UI.rr(gx + 6, gy + 6, gw - 12, ih, 8); ctx.clip(); ctx.drawImage(pc, gx + 6, gy + 6, gw - 12, ih); ctx.restore();
        hit(gx, gy, gw, gh, () => showChapter(ch));
      }
      text('第' + (ch + 1) + '章 · ' + (locked ? '???' : ZC.THEMES[ch % ZC.THEMES.length].name), gx + gw / 2, gy + ih + 22, { size: 12 });
      if (!locked) {
        const tag = done ? '已完成' : ZC.levelInfo(d.level).piece + '/24', tw = measure(tag, 11) + 12;
        box(gx + gw - tw - 4, gy + 4, tw, 18, 9, done ? '#b2f2bb' : '#fff', OL, 1.5);
        text(tag, gx + gw - 4 - tw / 2, gy + 14, { size: 11 });
      }
      h = gy - y + gh;
    }
    return h;
  } });
}
function showChapter(ch) {
  openModal({ title: '第' + (ch + 1) + '章 · ' + ZC.THEMES[ch % ZC.THEMES.length].name, draw(x, y, w) {
    const d = S(), cols = 4, cw = (w - 30) / cols, chh = 56;
    for (let i = 1; i <= ZC.LEVELS_PER_CHAPTER; i++) {
      const lv = ch * ZC.LEVELS_PER_CHAPTER + i, open = lv <= d.level, stars = d.stars[lv] || 0;
      const gx = x + ((i - 1) % cols) * (cw + 10), gy = y + Math.floor((i - 1) / cols) * (chh + 10);
      if (!open) ctx.globalAlpha = 0.5;
      box(gx, gy, cw, chh, 12, lv === d.level ? '#ebfbee' : '#fff1d6', lv === d.level ? '#51cf66' : '#e3c393', 3);
      text(String(lv), gx + cw / 2, gy + 20, { size: 18 });
      text(open ? '★★★'.slice(0, stars) + '☆☆☆'.slice(stars) : '未解锁', gx + cw / 2, gy + 41, { size: 12, color: '#fab005' });
      ctx.globalAlpha = 1;
      if (open) hit(gx, gy, cw, chh, () => { modals.length = 0; playLevel(lv); });
    }
    return Math.ceil(ZC.LEVELS_PER_CHAPTER / cols) * (chh + 10);
  } });
}

// ---------- 分享 ----------
// 右上角菜单转发时，分享最近一次的成绩（刚通关）或当前进度
let lastShare = { kind: 'level', r: null };
function share(kind, r) {
  if (kind) lastShare = { kind, r: r || null };
  try { wx.shareAppMessage(SH.appMessage(lastShare.kind, lastShare.r)); } catch (e) {}
  const d = S();
  if (!d.daily.shared) { d.daily.shared = true; M().addRewards({ coins: 30 }); toast('首次分享奖励 +30 金币'); }
}

// ================= 输入 =================
const touches = {};
let gesture = null; // {mode:'tap'|'scroll'|'pic', ...}
const pt = (t) => [t.clientX !== undefined ? t.clientX : t.pageX, t.clientY !== undefined ? t.clientY : t.pageY];
function picAt(x, y) {
  for (let i = 0; i < 2; i++) { const r = picRect[i]; if (r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i; }
  return -1;
}
wx.onTouchStart((e) => {
  ZC.audio.unlock();
  (e.changedTouches || []).forEach((t) => { const [x, y] = pt(t); touches[t.identifier] = { x, y, sx: x, sy: y }; });
  const ids = Object.keys(touches);
  if (ids.length === 1) {
    const t = touches[ids[0]], top = modals[modals.length - 1];
    if (top) {
      const a = top.area;
      gesture = { mode: top.maxScroll > 0 && a && t.x >= a.x && t.x <= a.x + a.w && t.y >= a.y && t.y <= a.y + a.h ? 'scroll' : 'tap', moved: false, ly: t.y };
    } else if (screen === 'play' && R && picAt(t.x, t.y) >= 0) {
      const which = picAt(t.x, t.y);
      gesture = { mode: 'pic', which, moved: false, lx: t.x, ly: t.y, t0: Date.now() };
    } else gesture = { mode: 'tap', moved: false };
    K.down = findHit(t.x, t.y);
  } else if (ids.length === 2 && gesture && gesture.mode === 'pic') {
    const [a, b] = ids.map((i) => touches[i]), r = picRect[gesture.which];
    gesture.pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), z0: R.view.z, ox: r.x, oy: r.y };
    K.down = null;
  }
});
wx.onTouchMove((e) => {
  (e.changedTouches || []).forEach((t) => { const p = touches[t.identifier]; if (p) { const [x, y] = pt(t); p.x = x; p.y = y; } });
  const ids = Object.keys(touches);
  if (!gesture || !ids.length) return;
  const t = touches[ids[0]];
  if (Math.hypot(t.x - t.sx, t.y - t.sy) > 8) { gesture.moved = true; }
  if (gesture.mode === 'scroll' && gesture.moved) {
    const top = modals[modals.length - 1];
    if (top) top.scroll -= t.y - gesture.ly;
    gesture.ly = t.y; K.down = null;
  } else if (gesture.mode === 'pic' && R) {
    if (gesture.pinch && ids.length >= 2) {
      const [a, b] = ids.map((i) => touches[i]), pz = gesture.pinch;
      R.zoomAt((a.x + b.x) / 2 - pz.ox, (a.y + b.y) / 2 - pz.oy, (pz.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(20, pz.d0));
    } else if (gesture.moved && !gesture.pinch) {
      R.pan(t.x - gesture.lx, t.y - gesture.ly);
    }
    gesture.lx = t.x; gesture.ly = t.y;
  } else if (gesture.mode === 'tap' && gesture.moved && K.down) {
    const h = K.down;
    if (!(t.x >= h.x && t.x <= h.x + h.w && t.y >= h.y && t.y <= h.y + h.h)) K.down = null;
  }
});
function touchEnd(e, cancel) {
  let last = null;
  (e.changedTouches || []).forEach((t) => { last = touches[t.identifier]; delete touches[t.identifier]; });
  if (Object.keys(touches).length || !gesture) return;
  const g = gesture; gesture = null;
  if (cancel || !last) { K.down = null; return; }
  if (g.mode === 'pic') {
    if (!g.pinch && !g.moved && Date.now() - g.t0 < 600 && R) {
      const r = picRect[g.which];
      R.tap(g.which, last.x - r.x, last.y - r.y);
    }
  } else if (!g.moved || g.mode === 'tap') {
    const h = K.down;
    if (h && last.x >= h.x && last.x <= h.x + h.w && last.y >= h.y && last.y <= h.y + h.h) { K.down = null; h.fn && h.fn(); }
  }
  K.down = null;
}
wx.onTouchEnd((e) => touchEnd(e, false));
wx.onTouchCancel((e) => touchEnd(e, true));

// ================= 生命周期 =================
wx.onHide(() => {
  ZC.audio.suspend();
  if (screen === 'play' && R && R.running && !R.paused) { R.paused = true; showPause(); }
});
// 从好友分享的「每日挑战」卡片进入时，直接开始今天的挑战
function handleLaunchQuery(q) {
  if (q && q.k === 'daily' && screen === 'home' && !modals.length) {
    setTimeout(() => { toast('好友邀请你挑战今日关卡！'); playDaily(); }, 300);
  }
}
wx.onShow((res) => { ZC.audio.resume(); handleLaunchQuery(res && res.query); });
try {
  wx.showShareMenu({ withShareTicket: true, menus: ['shareAppMessage', 'shareTimeline'] });
  wx.onShareAppMessage(() => SH.appMessage(lastShare.kind, lastShare.r));
  if (wx.onShareTimeline) wx.onShareTimeline(() => SH.timeline(lastShare.kind, lastShare.r));
} catch (e) {}

// ================= 主循环 =================
let lastT = 0;
function frame() {
  requestAnimationFrame(frame);
  const t = Date.now();
  const dt = lastT ? Math.min(0.1, (t - lastT) / 1000) : 0;
  lastT = t; K.now = t;
  if (newPieceIdx >= 0 && newPieceAt === 0 && screen === 'home' && !modals.length) newPieceAt = t;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  K.hits = []; K.layer = 0;
  drawBg();
  if (screen === 'play' && R) drawPlay(modals.length ? 0 : dt); else drawHome();
  modals.slice().forEach((m, i) => { K.layer = i + 1; drawModal(m); });
}

function boot() {
  ZC.onCloudRestore = (lv) => toast('已恢复云端进度：第 ' + lv + ' 关');
  if (ZC.net.enabled()) ZC.net.submit(); // 启动时登录并同步成绩
  try { handleLaunchQuery(wx.getLaunchOptionsSync().query); } catch (e) {}
  requestAnimationFrame(frame);
}

module.exports = { boot, debug: { playLevel, playDaily, get round() { return R; }, showRank, showShop, showSign, showTasks, showAch, showAlbum, showSettings, modals } };
