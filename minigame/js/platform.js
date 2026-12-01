// 微信小游戏平台适配：存储、画布、音频、震动、网络
const config = require('./config.js');
const ZC = (window.ZC = window.ZC || {});
ZC.platform = 'wx';
ZC.config = { api: config.api || '' };
// 第一次 wx.createCanvas() 创建的是上屏画布，必须最先调用
ZC.screen = wx.createCanvas();
ZC.makeCanvas = (w, h) => { const c = wx.createCanvas(); c.width = w; c.height = h; return c; };
ZC.storage = {
  get: (k) => { try { const v = wx.getStorageSync(k); return v === '' || v === undefined ? null : v; } catch (e) { return null; } },
  set: (k, v) => wx.setStorageSync(k, v),
  clear: () => wx.clearStorageSync(),
};
if (wx.createWebAudioContext) ZC.createAudioContext = () => wx.createWebAudioContext();
ZC.vibrateImpl = (ms) => {
  if (ms >= 150) wx.vibrateLong({});
  else wx.vibrateShort({ type: ms >= 60 ? 'heavy' : 'light' });
};
ZC.http = (method, url, body) => new Promise((resolve) => {
  wx.request({
    url, method, data: body || undefined,
    header: { 'content-type': 'application/json' },
    success: (r) => resolve({ ok: r.statusCode >= 200 && r.statusCode < 300, status: r.statusCode, data: r.data }),
    fail: (e) => resolve({ ok: false, status: 0, data: { error: (e && e.errMsg) || '网络错误' } }),
  });
});
// 微信登录：返回 wx.login 的临时 code，由服务端换取 openid
ZC.wxLogin = () => new Promise((resolve, reject) => {
  wx.login({
    timeout: 8000,
    success: (r) => (r.code ? resolve(r.code) : reject(new Error('微信登录失败'))),
    fail: (e) => reject(new Error((e && e.errMsg) || '微信登录失败')),
  });
});
