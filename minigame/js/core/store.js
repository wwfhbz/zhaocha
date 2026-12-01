// ⚠️ 自动生成：请修改 js/store.js 后运行 npm run sync:minigame
// 本地存档：金币、道具、进度、每日任务、签到、成就（平台无关，存储由 ZC.storage 提供）
(function () {
  const ZC = window.ZC;
  const KEY = 'zhaocha-save-v1';
  const storage = ZC.storage || {
    get: (k) => localStorage.getItem(k),
    set: (k, v) => localStorage.setItem(k, v),
    clear: () => localStorage.clear(),
  };
  const DEFAULT = {
    coins: 200, hints: 3, times: 3, level: 1,
    stars: {},
    settings: { music: true, sfx: true, vib: true },
    stats: { found: 0, cleared: 0, bestCombo: 0, fastest: 0, perfect: 0, dailyDone: 0, wrong: 0, puzzles: 0 },
    daily: { date: '', levels: 0, found: 0, perfect: 0, challenge: false, claimed: [], bonus: false, shared: false },
    sign: { last: '', count: 0 },
    ach: {},
    tutorial: false,
    dailyBest: {},
    player: { id: '', token: '', name: '', wx: false },
  };

  function merge(def, v) {
    if (typeof def !== 'object' || def === null || Array.isArray(def)) return v === undefined || v === null ? def : v;
    const out = {};
    Object.keys(def).forEach((k) => (out[k] = merge(def[k], v ? v[k] : undefined)));
    if (v) Object.keys(v).forEach((k) => { if (!(k in out)) out[k] = v[k]; });
    return out;
  }

  let data;
  try { data = merge(DEFAULT, JSON.parse(storage.get(KEY) || 'null')); }
  catch (e) { data = merge(DEFAULT, null); }

  function save() { try { storage.set(KEY, JSON.stringify(data)); } catch (e) {} }
  function rollDaily() {
    const t = ZC.todayStr();
    if (data.daily.date !== t) data.daily = merge(DEFAULT.daily, { date: t });
  }
  function reset() { try { storage.clear(); } catch (e) {} data = merge(DEFAULT, null); ZC.store.data = data; save(); }

  rollDaily();
  ZC.store = { data, save, rollDaily, reset };
})();
