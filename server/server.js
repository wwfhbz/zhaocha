#!/usr/bin/env node
// 找茬大冒险 · 排行榜服务（零依赖 Node.js）
// - REST API：注册玩家、提交成绩、查询排行榜、修改昵称
// - 配置 WX_APPID / WX_SECRET 后支持微信登录，并对昵称做微信内容安全检测
// - 同时托管网页版游戏静态文件，一条命令即可上线
// - 数据保存在 JSON 文件中（原子写入），适合中小规模；量大时可替换为数据库
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const WX = require('./wechat.js');

const PORT = +process.env.PORT || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
const STATIC_DIR = path.resolve(process.env.STATIC_DIR || path.join(__dirname, '..'));
const CORS = process.env.CORS_ORIGINS || '*';
const TZ_OFFSET_MIN = +(process.env.TZ_OFFSET_MIN || 480); // 每日榜按北京时间切日
const TRUST_PROXY = process.env.TRUST_PROXY === '1';

// ---------- 存储 ----------
fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
let db = { secret: '', players: {}, daily: {}, wxmap: {} };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))); } catch (e) { /* 首次启动 */ }
db.wxmap = db.wxmap || {};
const SECRET = process.env.SECRET || db.secret || (db.secret = crypto.randomBytes(32).toString('hex'));
let dirty = true;
function flush() {
  if (!dirty) return;
  dirty = false;
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DATA_FILE);
}
const flushTimer = setInterval(() => { try { flush(); } catch (e) { console.error('save failed', e); dirty = true; } }, 2000);
flushTimer.unref();
function markDirty() { dirty = true; invalidate(); }

// ---------- 工具 ----------
const sign = (id) => crypto.createHmac('sha256', SECRET).update(id).digest('hex').slice(0, 32);
function verify(id, token) {
  if (typeof id !== 'string' || typeof token !== 'string' || !db.players[id]) return false;
  const a = Buffer.from(sign(id)), b = Buffer.from(token);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function today(offsetDays) {
  const d = new Date(Date.now() + TZ_OFFSET_MIN * 60000 + (offsetDays || 0) * 86400000);
  return d.toISOString().slice(0, 10);
}
const BANNED = ['管理员', '官方', 'admin'];
function cleanName(s) {
  if (typeof s !== 'string') return null;
  s = s.normalize('NFC').replace(/[^\p{L}\p{N}_\- ]/gu, '').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  s = [...s].slice(0, 12).join('');
  if (BANNED.some((b) => s.toLowerCase().includes(b))) return null;
  return s;
}
// 系统生成的默认昵称（按 id 固定），以及对外展示的昵称：
// 开启微信模式后，没有通过微信内容安全检测的自定义昵称一律以默认昵称展示
const defaultName = (id) => '侦探' + (1000 + (parseInt(crypto.createHash('sha256').update(id).digest('hex').slice(0, 8), 16) % 9000));
const isDefaultName = (n) => /^侦探\d{4}$/.test(n);
const displayName = (id) => {
  const p = db.players[id];
  return WX.enabled && !p.nameChecked && !isDefaultName(p.name) ? defaultName(id) : p.name;
};
function newPlayer(name) {
  const id = crypto.randomBytes(12).toString('base64url');
  const now = Date.now();
  name = name || defaultName(id);
  db.players[id] = { name, nameChecked: isDefaultName(name), level: 1, cleared: 0, stars: 0, found: 0, created: now, updated: now, reachedAt: now };
  return id;
}
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);

// ---------- 限流（每 IP 令牌桶）----------
const buckets = new Map();
function allow(ip, cost, cap, perSec) {
  const now = Date.now();
  let b = buckets.get(ip);
  if (!b) { b = { t: now, tokens: cap }; buckets.set(ip, b); }
  b.tokens = Math.min(cap, b.tokens + ((now - b.t) / 1000) * perSec);
  b.t = now;
  if (b.tokens < cost) return false;
  b.tokens -= cost;
  return true;
}
setInterval(() => { const cut = Date.now() - 600000; for (const [k, b] of buckets) if (b.t < cut) buckets.delete(k); }, 60000).unref();

// ---------- 排行榜（带缓存的排序结果）----------
let cache = {};
function invalidate() { cache = {}; }
function sorted(board, date) {
  const key = board + ':' + (date || '');
  if (cache[key]) return cache[key];
  let rows;
  if (board === 'daily') {
    const day = db.daily[date] || {};
    rows = Object.keys(day).filter((id) => db.players[id]).map((id) => ({ id, value: day[id].time, at: day[id].at }));
    rows.sort((a, b) => a.value - b.value || a.at - b.at);
  } else {
    const field = board === 'stars' ? 'stars' : 'cleared';
    rows = Object.entries(db.players).filter(([, p]) => p[field] > 0).map(([id, p]) => ({ id, value: p[field], tie: board === 'stars' ? p.cleared : p.stars, at: p.reachedAt }));
    rows.sort((a, b) => b.value - a.value || b.tie - a.tie || a.at - b.at);
  }
  const index = new Map(rows.map((r, i) => [r.id, i]));
  cache[key] = { rows, index };
  return cache[key];
}

// ---------- 业务 ----------
const api = {
  'GET /api/health': () => [200, { ok: true, players: Object.keys(db.players).length, today: today(), wx: WX.enabled }],

  'POST /api/register': (body, ip) => {
    if (!allow('reg:' + ip, 1, 30, 30 / 3600)) return [429, { error: '注册过于频繁，请稍后再试' }];
    const id = newPlayer(cleanName(body.name));
    markDirty();
    return [200, { id, token: sign(id), name: displayName(id) }];
  },

  // 微信登录：用 wx.login 的 code 换 openid，同一个微信号在任何设备上都对应同一名玩家
  // 首次登录时若带上本机原有的匿名身份（id + token），则把它绑定到该微信号，保留已有成绩
  'POST /api/wx/login': async (body, ip) => {
    if (!WX.enabled) return [501, { error: '服务器未配置微信登录' }];
    if (!allow('wx:' + ip, 1, 60, 60 / 3600)) return [429, { error: '登录过于频繁，请稍后再试' }];
    if (typeof body.code !== 'string' || !/^[\w-]{1,128}$/.test(body.code)) return [400, { error: '缺少登录凭证' }];
    let openid;
    try { ({ openid } = await WX.code2session(body.code)); }
    catch (e) { return e.kind === 'auth' ? [400, { error: e.message }] : [502, { error: e.message }]; }
    let id = db.wxmap[openid], restored = false;
    if (id && db.players[id]) {
      restored = id !== body.id;
    } else if (verify(body.id, body.token) && !db.players[body.id].openid) {
      id = body.id;
    } else {
      id = newPlayer(null);
    }
    const p = db.players[id];
    p.openid = openid;
    db.wxmap[openid] = id;
    markDirty();
    return [200, { id, token: sign(id), name: displayName(id), restored, progress: { level: p.level, stars: p.stars, found: p.found } }];
  },

  'POST /api/name': async (body) => {
    if (!verify(body.id, body.token)) return [401, { error: '身份校验失败' }];
    const name = cleanName(body.name);
    if (!name) return [400, { error: '昵称不合法' }];
    if (!allow('name:' + body.id, 1, 10, 10 / 3600)) return [429, { error: '修改过于频繁，请稍后再试' }];
    const p = db.players[body.id];
    let checked = isDefaultName(name);
    if (WX.enabled && !checked) {
      // 微信要求公开展示的用户文字须经过内容安全检测；检测接口需要 openid
      if (!p.openid) return [403, { error: '请在微信小游戏中修改昵称' }];
      try {
        const r = await WX.checkText(name, p.openid);
        if (!r.pass) return [400, { error: '昵称包含不适宜的内容，请换一个' }];
        checked = true;
      } catch (e) {
        console.error('msg_sec_check', e.message);
        return [503, { error: '内容安全检测暂时不可用，请稍后再试' }];
      }
    }
    p.name = name;
    p.nameChecked = checked;
    markDirty();
    return [200, { name: displayName(body.id) }];
  },

  // 提交当前进度：只接受递增，并按经过时间做合理性限制，防止明显作弊
  'POST /api/score': (body) => {
    if (!verify(body.id, body.token)) return [401, { error: '身份校验失败' }];
    const p = db.players[body.id];
    const now = Date.now();
    const secs = Math.max(0, (now - p.updated) / 1000);
    const res = { accepted: {} };

    const level = int(body.level, 1, 1000000);
    if (level && level > p.level) {
      const maxGain = 3 + Math.floor(secs / 10); // 每关至少约 10 秒
      const nl = Math.min(level, p.level + maxGain);
      if (nl < level) res.clamped = true;
      p.level = nl; p.cleared = nl - 1; p.reachedAt = now;
    }
    const stars = int(body.stars, 0, 3000000);
    if (stars !== null && stars > p.stars) {
      const ns = Math.min(stars, p.cleared * 3, p.stars + 9 + Math.floor(secs / 3));
      if (ns < stars) res.clamped = true;
      p.stars = Math.max(p.stars, ns);
    }
    const found = int(body.found, 0, 100000000);
    if (found !== null && found > p.found) p.found = Math.min(found, p.found + 30 + Math.floor(secs));

    if (body.daily && typeof body.daily === 'object') {
      const date = body.daily.date, time = int(body.daily.time, 7, 3600);
      if (time && [today(-1), today(), today(1)].includes(date)) {
        const day = (db.daily[date] = db.daily[date] || {});
        if (!day[body.id] || time < day[body.id].time) day[body.id] = { time, at: now };
        res.accepted.daily = day[body.id].time;
      }
    }
    p.updated = now;
    // 只保留最近 7 天的每日榜
    const keep = new Set([...Array(7)].map((_, i) => today(-i)).concat(today(1)));
    for (const d of Object.keys(db.daily)) if (!keep.has(d)) delete db.daily[d];
    markDirty();
    Object.assign(res.accepted, { level: p.level, stars: p.stars, found: p.found });
    return [200, res];
  },

  'GET /api/leaderboard': (q) => {
    const board = ['level', 'stars', 'daily'].includes(q.get('board')) ? q.get('board') : 'level';
    const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get('date') || '') ? q.get('date') : today();
    const limit = Math.min(100, Math.max(1, +q.get('limit') || 50));
    const { rows, index } = sorted(board, board === 'daily' ? date : '');
    const shape = (r, i) => ({ rank: i + 1, id: r.id, name: displayName(r.id), value: r.value });
    const top = rows.slice(0, limit).map(shape);
    let me = null;
    const id = q.get('id');
    if (id && db.players[id]) {
      const i = index.get(id);
      me = i === undefined ? { rank: null, value: null } : shape(rows[i], i);
    }
    return [200, { board, date: board === 'daily' ? date : undefined, total: rows.length, top, me }];
  },
};

// ---------- 静态文件 ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const BLOCKED = /^\/(server|node_modules|\.git)(\/|$)|\/\./;
function serveStatic(req, res, pathname) {
  if (BLOCKED.test(pathname)) return send(res, 404, { error: 'not found' });
  let file = path.join(STATIC_DIR, decodeURIComponent(pathname));
  if (!file.startsWith(STATIC_DIR + path.sep) && file !== STATIC_DIR) return send(res, 403, { error: 'forbidden' });
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) { file = path.join(file, 'index.html'); }
    fs.readFile(file, (e, buf) => {
      if (e) return send(res, 404, { error: 'not found' });
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : buf);
    });
  });
}

function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  const ip = (TRUST_PROXY && (req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
  if (url.pathname.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', CORS);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (!allow(ip, 1, 120, 2)) return send(res, 429, { error: '请求过于频繁' });
    const h = api[req.method + ' ' + url.pathname];
    if (!h) return send(res, 404, { error: 'not found' });
    const run = (input) => Promise.resolve().then(() => h(input, ip))
      .then(([c, o]) => send(res, c, o))
      .catch((e) => { console.error(e); if (!res.headersSent) send(res, 500, { error: 'server error' }); });
    if (req.method === 'GET') return run(url.searchParams);
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 4096) { send(res, 413, { error: 'too large' }); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (res.writableEnded) return;
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (e) { return send(res, 400, { error: 'bad json' }); }
      if (!body || typeof body !== 'object') return send(res, 400, { error: 'bad body' });
      run(body);
    });
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'method not allowed' });
  serveStatic(req, res, url.pathname);
});

function shutdown() { try { flush(); } catch (e) {} process.exit(0); }
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

if (require.main === module) {
  server.listen(PORT, HOST, () => console.log('找茬大冒险 服务已启动: http://localhost:' + PORT + '  数据: ' + DATA_FILE + '  微信登录: ' + (WX.enabled ? '已启用' : '未配置')));
}
module.exports = { server, flush };
