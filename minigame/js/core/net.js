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
  // 匿名身份：服务端生成默认昵称
  async function registerAnon() {
    const d = await call('POST', '/api/register', {});
    Object.assign(S().player, { id: d.id, token: d.token, name: d.name });
    ZC.store.save();
    return S().player;
  }

  // 微信登录（仅在平台提供 ZC.wxLogin 时使用，例如小游戏）：
  // 身份跟随微信号，换手机或清缓存后自动找回；首次登录会把本机已有的匿名成绩一并绑定
  let wxUnavailable = false, wxRetryAt = 0;
  async function wxLogin() {
    const p = S().player;
    const code = await ZC.wxLogin();
    const r = await ZC.http('POST', base() + '/api/wx/login', { code, id: p.id || undefined, token: p.token || undefined });
    if (!r.ok) { const e = new Error((r.data && r.data.error) || 'HTTP ' + r.status); e.status = r.status; throw e; }
    const d = r.data;
    Object.assign(p, { id: d.id, token: d.token, name: d.name, wx: true });
    // 云端进度比本机更新（例如换了手机）：恢复关卡进度
    if (d.progress && d.progress.level > S().level) {
      S().level = d.progress.level;
      if (ZC.onCloudRestore) ZC.onCloudRestore(d.progress.level);
    }
    ZC.store.save();
    return p;
  }

  let pending = null;
  function ensurePlayer() {
    const p = S().player;
    const wantWx = Boolean(ZC.wxLogin) && !p.wx && !wxUnavailable && Date.now() >= wxRetryAt;
    if (p.id && p.token && !wantWx) return Promise.resolve(p);
    if (!pending) {
      pending = (wantWx ? wxLogin() : registerAnon())
        .catch((e) => {
          if (!wantWx) throw e;
          if (e.status === 501) wxUnavailable = true; // 服务器未配置微信登录：改用匿名身份
          else wxRetryAt = Date.now() + 60000; // 网络等临时问题：一分钟后再试
          return p.id && p.token ? p : registerAnon();
        })
        .finally(() => { pending = null; });
    }
    return pending;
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
