// 排行榜服务测试：node --test server/test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const os = require('os');
const fs = require('fs');
const path = require('path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zc-'));
process.env.DATA_FILE = path.join(tmp, 'db.json');
const { server, flush } = require('./server.js');
let base;

test.before(() => new Promise((r) => server.listen(0, '127.0.0.1', () => { base = 'http://127.0.0.1:' + server.address().port; r(); })));
test.after(() => { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); });

const post = (p, b) => fetch(base + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, body: await r.json() }));
const get = (p) => fetch(base + p).then(async (r) => ({ status: r.status, body: await r.json() }));
const today = () => new Date(Date.now() + 480 * 60000).toISOString().slice(0, 10);

test('register + rename + name sanitising', async () => {
  const r = await post('/api/register', { name: '  小明<script>  ' });
  assert.equal(r.status, 200);
  assert.equal(r.body.name, '小明script');
  assert.ok(r.body.id && r.body.token);
  const bad = await post('/api/name', { id: r.body.id, token: 'x'.repeat(32), name: 'hack' });
  assert.equal(bad.status, 401);
  const ok = await post('/api/name', { id: r.body.id, token: r.body.token, name: '超级侦探超级侦探超级侦探超长' });
  assert.equal(ok.body.name, '超级侦探超级侦探超级侦探');
  assert.equal((await post('/api/name', { id: r.body.id, token: r.body.token, name: '!!!' })).status, 400);
});

test('score submission is monotonic and rate-limited by elapsed time', async () => {
  const { body: p } = await post('/api/register', { name: 'A' });
  const r1 = await post('/api/score', { id: p.id, token: p.token, level: 500, stars: 9999, found: 5 });
  assert.equal(r1.body.accepted.level, 4); // 新玩家最多 +3 关
  assert.ok(r1.body.clamped);
  assert.ok(r1.body.accepted.stars <= 9);
  const r2 = await post('/api/score', { id: p.id, token: p.token, level: 2 });
  assert.equal(r2.body.accepted.level, 4); // 不会倒退
});

test('leaderboard ordering, me rank, daily board', async () => {
  const a = (await post('/api/register', { name: '甲' })).body;
  const b = (await post('/api/register', { name: '乙' })).body;
  await post('/api/score', { id: a.id, token: a.token, level: 3, stars: 6, daily: { date: today(), time: 50 } });
  await post('/api/score', { id: b.id, token: b.token, level: 4, stars: 3, daily: { date: today(), time: 30 } });
  await post('/api/score', { id: b.id, token: b.token, daily: { date: today(), time: 99 } }); // 更慢的成绩不覆盖
  await post('/api/score', { id: b.id, token: b.token, daily: { date: '2001-01-01', time: 10 } }); // 非法日期被忽略
  await post('/api/score', { id: a.id, token: a.token, daily: { date: today(), time: 2 } }); // 低于 7 秒被拒绝

  const lv = (await get('/api/leaderboard?board=level&id=' + a.id)).body;
  const ia = lv.top.findIndex((r) => r.id === a.id), ib = lv.top.findIndex((r) => r.id === b.id);
  assert.ok(ib < ia, 'higher level ranks first');
  assert.equal(lv.me.id, a.id);

  const dy = (await get('/api/leaderboard?board=daily&date=' + today())).body;
  assert.deepEqual(dy.top.map((r) => [r.name, r.value]), [['乙', 30], ['甲', 50]]);
  const old = (await get('/api/leaderboard?board=daily&date=2001-01-01')).body;
  assert.equal(old.total, 0);
});

test('bad input is rejected', async () => {
  assert.equal((await post('/api/score', { id: 'nope', token: 'nope' })).status, 401);
  const r = await fetch(base + '/api/score', { method: 'POST', body: '{oops' });
  assert.equal(r.status, 400);
  const big = await fetch(base + '/api/register', { method: 'POST', body: JSON.stringify({ name: 'x'.repeat(10000) }) }).catch(() => ({ status: 413 }));
  assert.equal(big.status, 413);
  assert.equal((await get('/api/nothing')).status, 404);
});

test('serves the web game but not server files', async () => {
  const r = await fetch(base + '/');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /找茬大冒险/);
  assert.equal((await fetch(base + '/server/server.js')).status, 404);
  assert.equal((await fetch(base + '/%2e%2e/%2e%2e/etc/passwd')).status !== 200, true);
  assert.equal((await fetch(base + '/.git/config')).status, 404);
});

test('data persists to disk', () => {
  flush();
  const saved = JSON.parse(fs.readFileSync(process.env.DATA_FILE, 'utf8'));
  assert.ok(Object.keys(saved.players).length >= 4);
});
