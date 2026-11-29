// 本地存档：金币、道具、进度、每日任务、签到、成就
(function () {
  const ZC = window.ZC;
  const KEY = 'zhaocha-save-v1';
  const DEFAULT = {
    coins: 200, hints: 3, times: 3, level: 1,
    stars: {},
    settings: { music: true, sfx: true, vib: true },
    stats: { found: 0, cleared: 0, bestCombo: 0, fastest: 0, perfect: 0, dailyDone: 0, wrong: 0, puzzles: 0 },
    daily: { date: '', levels: 0, found: 0, perfect: 0, challenge: false, claimed: [], bonus: false },
    sign: { last: '', count: 0 },
    ach: {},
    tutorial: false,
    dailyBest: {},
  };

  function merge(def, v) {
    if (typeof def !== 'object' || def === null || Array.isArray(def)) return v === undefined ? def : v;
    const out = {};
    Object.keys(def).forEach((k) => (out[k] = merge(def[k], v ? v[k] : undefined)));
    if (v) Object.keys(v).forEach((k) => { if (!(k in out)) out[k] = v[k]; });
    return out;
  }

  let data;
  try { data = merge(DEFAULT, JSON.parse(localStorage.getItem(KEY) || 'null')); }
  catch (e) { data = merge(DEFAULT, null); }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }
  function rollDaily() {
    const t = ZC.todayStr();
    if (data.daily.date !== t) data.daily = { date: t, levels: 0, found: 0, perfect: 0, challenge: false, claimed: [], bonus: false };
  }
  function reset() { data = merge(DEFAULT, null); ZC.store.data = data; save(); }

  rollDaily();
  ZC.store = { data, save, rollDaily, reset };
})();
