// 分享卡片：用离屏画布绘制图片，转发给好友用 5:4，分享到朋友圈用 1:1
const ZC = window.ZC;
const UI = require('./kit.js');
const { K, OL } = UI;
const S = () => ZC.store.data;

// kind: 'level'（默认/首页）| 'win'（刚通关）| 'daily'（每日挑战）
function content(kind, r) {
  const d = S();
  if (kind === 'daily' && r) return { title: '今日挑战我只用了 ' + r.used + ' 秒，你能更快吗？', big: '今日挑战 ' + r.used + ' 秒', sub: '同一张图，看谁先找全 7 处不同！', query: 'k=daily' };
  if (kind === 'win' && r) return { title: '我用 ' + r.used + ' 秒找出了第 ' + r.info.level + ' 关的全部不同，来挑战！', big: '第 ' + r.info.level + ' 关 ' + r.used + ' 秒通关', sub: '你能找出所有不同吗？', query: 'k=level' };
  return { title: '我在《找茬大冒险》闯到第 ' + d.level + ' 关，找到了 ' + d.stats.found + ' 处不同，你能超过我吗？', big: '已闯到第 ' + d.level + ' 关', sub: '累计找到 ' + d.stats.found + ' 处不同', query: 'k=level' };
}

function draw(c, w, h, kind, r) {
  const prev = K.ctx;
  K.ctx = c;
  try {
    const info = r && r.info && !r.info.daily ? r.info : ZC.levelInfo(S().level);
    const scale = 3;
    const img = ZC.puzzle.sceneImage(info.chapter, Math.round(w * scale), Math.round(w * scale / 1.5));
    // 场景铺满上半部分
    const ih = Math.min(h * 0.72, w / 1.5);
    c.drawImage(img, 0, 0, w, w / 1.5);
    const g = c.createLinearGradient(0, ih * 0.45, 0, ih);
    g.addColorStop(0, 'rgba(255,244,220,0)'); g.addColorStop(1, 'rgba(255,244,220,1)');
    c.fillStyle = g; c.fillRect(0, 0, w, ih);
    c.fillStyle = '#fff4dc'; c.fillRect(0, ih - 1, w, h - ih + 1);
    // 场景上的“找到了”标记
    const t = content(kind, r), u = w / 500;
    [[0.68, 0.36], [0.25, 0.52]].forEach(([fx, fy], i) => {
      c.beginPath(); c.arc(w * fx, ih * fy, 30 * u, 0, 7);
      c.lineWidth = 9 * u; c.strokeStyle = 'rgba(74,47,35,.55)'; c.stroke();
      c.lineWidth = 6 * u; c.strokeStyle = i ? '#74c0fc' : '#ffd43b'; c.stroke();
    });
    // 标题
    UI.box(w / 2 - 120 * u, 14 * u + 5 * u, 240 * u, 50 * u, 18 * u, '#e8590c');
    const tg = c.createLinearGradient(0, 14 * u, 0, 64 * u); tg.addColorStop(0, '#ffd8a8'); tg.addColorStop(1, '#ffa94d');
    UI.box(w / 2 - 120 * u, 14 * u, 240 * u, 50 * u, 18 * u, tg, OL, 4 * u);
    UI.stext('找茬大冒险', w / 2, 40 * u, 28 * u);
    // 成绩
    const py = h - 120 * u;
    UI.box(24 * u, py + 6 * u, w - 48 * u, 100 * u, 22 * u, '#d9a86a');
    UI.box(24 * u, py, w - 48 * u, 100 * u, 22 * u, '#fffaf0', OL, 4 * u);
    UI.icon(kind === 'daily' ? 'calendar' : 'trophy', 44 * u, py + 22 * u, 56 * u);
    UI.text(t.big, w / 2 + 30 * u, py + 38 * u, { size: Math.min(30 * u, (w - 160 * u) / (t.big.length * 0.95)), color: '#e8590c' });
    UI.text(t.sub, w / 2 + 30 * u, py + 74 * u, { size: 17 * u, weight: 'normal' });
  } finally {
    K.ctx = prev;
  }
}

const cache = {};
function image(kind, r, w, h) {
  const t = content(kind, r);
  const key = kind + '|' + t.big + '|' + t.sub + '|' + w + 'x' + h;
  if (cache[key] !== undefined) return cache[key];
  let path = '';
  try {
    const px = 2;
    const cv = ZC.makeCanvas(w * px, h * px);
    const c = cv.getContext('2d');
    c.scale(px, px);
    draw(c, w, h, kind, r);
    path = cv.toTempFilePathSync({ x: 0, y: 0, width: w * px, height: h * px, destWidth: w * px, destHeight: h * px, fileType: 'png' });
  } catch (e) {
    path = ''; // 生成失败时不带图片，微信会使用默认截图
  }
  cache[key] = path;
  return path;
}

// 转发给好友（5:4）
function appMessage(kind, r) {
  const t = content(kind, r), img = image(kind, r, 500, 400);
  const o = { title: t.title, query: 'from=share&' + t.query };
  if (img) o.imageUrl = img;
  return o;
}
// 分享到朋友圈（1:1）
function timeline(kind, r) {
  const t = content(kind, r), img = image(kind, r, 400, 400);
  const o = { title: t.title, query: 'from=timeline&' + t.query };
  if (img) o.imageUrl = img;
  return o;
}

module.exports = { appMessage, timeline, draw, content };
