// ⚠️ 自动生成：请修改 js/net.js 后运行 npm run sync:minigame
// 在线排行榜客户端（平台无关，HTTP 由 ZC.http 提供）
(function () {
  const ZC = window.ZC;
  const S = () => ZC.store.data;
  const base = () => (ZC.config && typeof ZC.config.api === 'string' ? ZC.config.api.replace(/\/$/, '') : '');

  function enabled() {
    if (!ZC.http) return false;
    if (base()) return true;
    return typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
  }
  async function call(method, path, body) {
    if (!enabled()) throw new Error('offline');
    const r = await ZC.http(method, base() + path, body);
    if (!r.ok) throw new Error((r.data && r.data.error) || 'HTTP ' + r.status);
    return r.data;
  }
  const defaultName = () => '侦探' + (1000 + Math.floor(Math.random() * 9000));

  let registering = null;
  async function ensurePlayer() {
    const p = S().player;
    if (p.id && p.token) return p;
    if (!registering) {
      registering = call('POST', '/api/register', { name: p.name || defaultName() })
        .then((d) => { Object.assign(S().player, { id: d.id, token: d.token, name: d.name }); ZC.store.save(); return S().player; })
        .finally(() => { registering = null; });
    }
    return registering;
  }

  // 提交当前进度（基于状态，重复提交是幂等的）
  let timer = null;
  function submit() {
    if (!enabled()) return;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const p = await ensurePlayer();
        const d = S(), today = ZC.todayStr();
        await call('POST', '/api/score', {
          id: p.id, token: p.token,
          level: d.level, stars: ZC.meta.totalStars(), found: d.stats.found,
          daily: d.dailyBest[today] ? { date: today, time: d.dailyBest[today] } : null,
        });
      } catch (e) {}
    }, 300);
  }

  async function board(type) {
    let p = null;
    try { p = await ensurePlayer(); } catch (e) {}
    let q = '/api/leaderboard?board=' + type + '&date=' + ZC.todayStr() + '&limit=50';
    if (p) q += '&id=' + encodeURIComponent(p.id);
    return call('GET', q);
  }

  async function rename(name) {
    const p = await ensurePlayer();
    const d = await call('POST', '/api/name', { id: p.id, token: p.token, name });
    p.name = d.name; ZC.store.save();
    return d.name;
  }

  ZC.net = { enabled, submit, board, rename, ensurePlayer };
})();
