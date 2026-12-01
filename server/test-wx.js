// 微信登录与内容安全检测测试（使用本地模拟的微信接口）：node --test server/test-wx.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const os = require('os');
const fs = require('fs');
const path = require('path');

// ---------- 模拟微信服务器 ----------
const OPENIDS = { 'c-A1': 'oA', 'c-A2': 'oA', 'c-B': 'oB', 'c-C': 'oC', 'c-D': 'oD' };
const mock = { tokenCalls: 0, forceRefresh: 0, token: '', expireNext: false, down: false, checks: [] };
const wxServer = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    const b = body ? JSON.parse(body) : {};
    if (url.pathname === '/sns/jscode2session') {
      assert.equal(url.searchParams.get('appid'), 'wx-test-appid');
      assert.equal(url.searchParams.get('secret'), 'wx-test-secret');
      const openid = OPENIDS[url.searchParams.get('js_code')];
      return json(openid ? { openid, session_key: 'SECRET-SESSION-KEY' } : { errcode: 40029, errmsg: 'invalid code' });
    }
    if (url.pathname === '/cgi-bin/stable_token') {
      mock.tokenCalls++;
      if (b.force_refresh) mock.forceRefresh++;
      mock.token = 'T' + mock.tokenCalls;
      return json({ access_token: mock.token, expires_in: 7200 });
    }
    if (url.pathname === '/wxa/msg_sec_check') {
      if (mock.down) return json({ errcode: -1, errmsg: 'system error' });
      if (mock.expireNext) { mock.expireNext = false; return json({ errcode: 40001, errmsg: 'invalid credential' }); }
      assert.equal(url.searchParams.get('access_token'), mock.token);
      assert.equal(b.version, 2); assert.equal(b.scene, 1); assert.ok(b.openid);
      mock.checks.push(b);
      const suggest = b.content.includes('坏') ? 'risky' : b.content.includes('待审') ? 'review' : 'pass';
      return json({ errcode: 0, result: { suggest, label: suggest === 'pass' ? 100 : 20001 } });
    }
    res.writeHead(404); res.end();
  });
});

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zcwx-'));
let base, app;

test.before(async () => {
  await new Promise((r) => wxServer.listen(0, '127.0.0.1', r));
  Object.assign(process.env, {
    DATA_FILE: path.join(tmp, 'db.json'),
    WX_APPID: 'wx-test-appid', WX_SECRET: 'wx-test-secret',
    WX_API_BASE: 'http://127.0.0.1:' + wxServer.address().port,
  });
  app = require('./server.js');
  await new Promise((r) => app.server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + app.server.address().port;
});
test.after(() => { app.server.close(); wxServer.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

const call = (p, b) => fetch(base + p, b === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })
  .then(async (r) => { const text = await r.text(); return { status: r.status, body: JSON.parse(text), text }; });

test('health reports wx enabled', async () => {
  assert.equal((await call('/api/health')).body.wx, true);
});

test('same WeChat user gets the same player on every device', async () => {
  const a = await call('/api/wx/login', { code: 'c-A1' });
  assert.equal(a.status, 200);
  assert.match(a.body.name, /^侦探\d{4}$/);
  assert.equal(a.body.restored, false);
  await call('/api/score', { id: a.body.id, token: a.body.token, level: 3, stars: 6 });
  const again = await call('/api/wx/login', { code: 'c-A2' }); // 新设备，没有本地身份
  assert.equal(again.body.id, a.body.id);
  assert.equal(again.body.token, a.body.token);
  assert.equal(again.body.restored, true);
  assert.equal(again.body.progress.level, 3);
});

test('first login binds the existing anonymous player (keeps progress)', async () => {
  const anon = (await call('/api/register', {})).body;
  await call('/api/score', { id: anon.id, token: anon.token, level: 4, stars: 9 });
  const r = await call('/api/wx/login', { code: 'c-B', id: anon.id, token: anon.token });
  assert.equal(r.body.id, anon.id);
  assert.equal(r.body.progress.level, 4);
  assert.equal(r.body.restored, false);
  // 另一台设备上的匿名身份用同一个微信号登录：回到已绑定的玩家，而不是再绑定一次
  const other = (await call('/api/register', {})).body;
  const r2 = await call('/api/wx/login', { code: 'c-B', id: other.id, token: other.token });
  assert.equal(r2.body.id, anon.id);
  assert.equal(r2.body.restored, true);
});

test('cannot hijack: wrong token is not bound, a new player is created', async () => {
  const victim = (await call('/api/register', {})).body;
  const r = await call('/api/wx/login', { code: 'c-C', id: victim.id, token: 'x'.repeat(32) });
  assert.notEqual(r.body.id, victim.id);
});

test('invalid code is rejected; openid and session_key are never exposed', async () => {
  assert.equal((await call('/api/wx/login', { code: 'bad' })).status, 400);
  assert.equal((await call('/api/wx/login', {})).status, 400);
  const r = await call('/api/wx/login', { code: 'c-A1' });
  assert.ok(!r.text.includes('oA') && !r.text.includes('SECRET-SESSION-KEY'));
  const lb = await call('/api/leaderboard?board=level&id=' + r.body.id);
  assert.ok(!lb.text.includes('"oA"') && !lb.text.includes('openid'));
  app.flush();
  assert.ok(!fs.readFileSync(process.env.DATA_FILE, 'utf8').includes('SECRET-SESSION-KEY'));
});

test('nickname passes WeChat content check before it is shown', async () => {
  const me = (await call('/api/wx/login', { code: 'c-A1' })).body;
  const ok = await call('/api/name', { id: me.id, token: me.token, name: '找茬小能手' });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.name, '找茬小能手');
  assert.equal(mock.checks.at(-1).openid, 'oA');
  const lb = (await call('/api/leaderboard?board=level&id=' + me.id)).body;
  assert.equal(lb.me.name, '找茬小能手');

  const risky = await call('/api/name', { id: me.id, token: me.token, name: '坏昵称' });
  assert.equal(risky.status, 400);
  const review = await call('/api/name', { id: me.id, token: me.token, name: '待审昵称' });
  assert.equal(review.status, 400, 'review 结果也按不通过处理');
  const still = (await call('/api/leaderboard?board=level&id=' + me.id)).body;
  assert.equal(still.me.name, '找茬小能手', '被拒绝时保留原昵称');
});

test('expired access_token is refreshed once and the check retried', async () => {
  const me = (await call('/api/wx/login', { code: 'c-A1' })).body;
  const before = mock.forceRefresh;
  mock.expireNext = true;
  const r = await call('/api/name', { id: me.id, token: me.token, name: '刷新令牌后' });
  assert.equal(r.status, 200);
  assert.equal(mock.forceRefresh, before + 1);
});

test('check service down → fail closed (503), name unchanged', async () => {
  const me = (await call('/api/wx/login', { code: 'c-D' })).body;
  mock.down = true;
  const r = await call('/api/name', { id: me.id, token: me.token, name: '服务挂了' });
  mock.down = false;
  assert.equal(r.status, 503);
  const lb = (await call('/api/leaderboard?board=level&id=' + me.id)).body;
  assert.match(lb.me.name || '', /^侦探\d{4}$|^$/);
});

test('web players without WeChat cannot set unchecked public names', async () => {
  const web = (await call('/api/register', { name: '网页自定义名' })).body;
  assert.match(web.name, /^侦探\d{4}$/, '未检测的自定义昵称以默认昵称展示');
  await call('/api/score', { id: web.id, token: web.token, level: 2 });
  const lb = (await call('/api/leaderboard?board=level&limit=100')).body;
  assert.ok(!lb.top.some((r) => r.name === '网页自定义名'));
  const r = await call('/api/name', { id: web.id, token: web.token, name: '新名字' });
  assert.equal(r.status, 403);
});

test('access_token is cached between checks', async () => {
  const me = (await call('/api/wx/login', { code: 'c-A1' })).body;
  const calls = mock.tokenCalls;
  await call('/api/name', { id: me.id, token: me.token, name: '缓存测试一' });
  await call('/api/name', { id: me.id, token: me.token, name: '缓存测试二' });
  assert.equal(mock.tokenCalls, calls);
});
