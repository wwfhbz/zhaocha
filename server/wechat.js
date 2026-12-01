// 微信服务端接口：登录凭证校验、access_token 缓存、文本内容安全检测
// 配置环境变量 WX_APPID、WX_SECRET 后启用；未配置时所有功能自动关闭
'use strict';

const BASE = (process.env.WX_API_BASE || 'https://api.weixin.qq.com').replace(/\/$/, '');
const APPID = process.env.WX_APPID || '';
const SECRET = process.env.WX_SECRET || '';
const enabled = Boolean(APPID && SECRET);
const enc = encodeURIComponent;

class WxError extends Error {
  constructor(msg, code, kind) { super(msg); this.code = code; this.kind = kind; }
}

async function request(url, body) {
  let r;
  try {
    r = await fetch(url, body === undefined
      ? { signal: AbortSignal.timeout(6000) }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000) });
  } catch (e) {
    throw new WxError('无法连接微信服务器', -1, 'network');
  }
  try { return await r.json(); } catch (e) { throw new WxError('微信服务器返回异常（HTTP ' + r.status + '）', -1, 'network'); }
}

// wx.login 的 code 换取 openid（session_key 不需要，直接丢弃，不落盘）
async function code2session(code) {
  const d = await request(BASE + '/sns/jscode2session?appid=' + enc(APPID) + '&secret=' + enc(SECRET) + '&js_code=' + enc(code) + '&grant_type=authorization_code');
  if (!d.openid) {
    // 40029: code 无效；40163: code 已被使用；45011: 频率限制
    throw new WxError('微信登录失败（' + (d.errcode || '未知错误') + '）', d.errcode, d.errcode === -1 ? 'network' : 'auth');
  }
  return { openid: d.openid, unionid: d.unionid || null };
}

// 稳定版 access_token：多实例部署也不会互相顶掉；提前 5 分钟刷新
let token = null, tokenExp = 0, pending = null;
function accessToken(force) {
  if (!force && token && Date.now() < tokenExp) return Promise.resolve(token);
  if (!pending) {
    pending = request(BASE + '/cgi-bin/stable_token', { grant_type: 'client_credential', appid: APPID, secret: SECRET, force_refresh: Boolean(force) })
      .then((d) => {
        if (!d.access_token) throw new WxError('获取 access_token 失败（' + d.errcode + '）', d.errcode, 'config');
        token = d.access_token;
        tokenExp = Date.now() + Math.max(60, (d.expires_in || 7200) - 300) * 1000;
        return token;
      })
      .finally(() => { pending = null; });
  }
  return pending;
}

// 文本内容安全检测（msgSecCheck 2.0）。scene 1 = 资料（昵称、签名等）
// 返回 { pass, suggest, label }；suggest 为 pass 才放行，review / risky 一律拒绝
async function checkText(content, openid) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const t = await accessToken(attempt > 0);
    const d = await request(BASE + '/wxa/msg_sec_check?access_token=' + enc(t), { content, version: 2, scene: 1, openid });
    if ([40001, 40014, 42001].includes(d.errcode)) continue; // token 失效，强制刷新后重试一次
    if (d.errcode) throw new WxError('内容安全检测失败（' + d.errcode + '）', d.errcode, 'check');
    const suggest = (d.result && d.result.suggest) || 'review';
    return { pass: suggest === 'pass', suggest, label: d.result && d.result.label };
  }
  throw new WxError('内容安全检测失败（access_token 无效）', 40001, 'config');
}

module.exports = { enabled, code2session, checkText, WxError };
