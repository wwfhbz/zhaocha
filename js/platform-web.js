// 浏览器平台适配
(function () {
  const ZC = (window.ZC = window.ZC || {});
  ZC.platform = 'web';
  // 排行榜服务地址：留空表示与网页同源（由 server/server.js 一并提供）
  ZC.config = Object.assign({ api: '' }, window.ZC_CONFIG || {});
  ZC.makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  ZC.http = async (method, url, body) => {
    const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    let data = null;
    try { data = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, data };
  };
})();
