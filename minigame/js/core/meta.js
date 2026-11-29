// ⚠️ 自动生成：请修改 js/meta.js 后运行 npm run sync:minigame
// 游戏系统规则（平台无关）：商店、签到、每日任务、成就、结算
(function () {
  const ZC = window.ZC;
  const S = () => ZC.store.data;
  const save = () => ZC.store.save();

  const PRICES = { hints: 120, times: 100 };
  const SHOP = [
    { k: 'hints', n: 1, price: 120, name: '提示' },
    { k: 'times', n: 1, price: 100, name: '加时' },
    { k: 'hints', n: 5, price: 500, name: '提示礼包', tag: '省100' },
    { k: 'times', n: 5, price: 400, name: '加时礼包', tag: '省100' },
  ];
  const SIGN = [{ coins: 100 }, { hints: 1 }, { times: 1 }, { coins: 150 }, { hints: 2 }, { times: 2 }, { coins: 300, hints: 2, times: 2 }];
  const TASKS = [
    { id: 'l3', text: '通关 3 个关卡', key: 'levels', goal: 3, r: { coins: 50 } },
    { id: 'l8', text: '通关 8 个关卡', key: 'levels', goal: 8, r: { coins: 120 } },
    { id: 'f30', text: '找到 30 处不同', key: 'found', goal: 30, r: { coins: 60 } },
    { id: 'p3', text: '获得 3 次三星评价', key: 'perfect', goal: 3, r: { coins: 80 } },
    { id: 'dc', text: '完成每日挑战', key: 'challenge', goal: 1, r: { coins: 100 } },
  ];
  const BONUS = { coins: 200, hints: 2, times: 2 };
  const ACH = [
    { id: 'c1', name: '初出茅庐', desc: '通关 1 关', val: (d) => d.stats.cleared, goal: 1, r: 50 },
    { id: 'c10', name: '渐入佳境', desc: '通关 10 关', val: (d) => d.stats.cleared, goal: 10, r: 100 },
    { id: 'c50', name: '找茬达人', desc: '通关 50 关', val: (d) => d.stats.cleared, goal: 50, r: 300 },
    { id: 'c100', name: '传奇侦探', desc: '通关 100 关', val: (d) => d.stats.cleared, goal: 100, r: 600 },
    { id: 'f100', name: '火眼金睛', desc: '累计找到 100 处不同', val: (d) => d.stats.found, goal: 100, r: 100 },
    { id: 'f500', name: '明察秋毫', desc: '累计找到 500 处不同', val: (d) => d.stats.found, goal: 500, r: 300 },
    { id: 'p10', name: '完美主义', desc: '获得 10 次三星', val: (d) => d.stats.perfect, goal: 10, r: 150 },
    { id: 'cb5', name: '连击高手', desc: '单局达成 5 连击', val: (d) => d.stats.bestCombo, goal: 5, r: 100 },
    { id: 'fast', name: '闪电侦探', desc: '30 秒内通关一局', val: (d) => (d.stats.fastest && d.stats.fastest <= 30 ? 1 : 0), goal: 1, r: 150 },
    { id: 'pz1', name: '拼图收藏家', desc: '完成 1 幅拼图图鉴', val: (d) => d.stats.puzzles, goal: 1, r: 200 },
    { id: 'sg7', name: '坚持不懈', desc: '累计签到 7 天', val: (d) => d.sign.count, goal: 7, r: 200 },
    { id: 'dc3', name: '挑战者', desc: '完成 3 次每日挑战', val: (d) => d.stats.dailyDone, goal: 3, r: 150 },
  ];

  function addRewards(r) {
    const d = S();
    if (r.coins) d.coins += r.coins;
    if (r.hints) d.hints += r.hints;
    if (r.times) d.times += r.times;
    save();
  }

  // 商店
  function buy(item) {
    const d = S();
    if (d.coins < item.price) return false;
    d.coins -= item.price; d[item.k] += item.n; save();
    return true;
  }

  // 签到
  function signState() {
    const d = S(), signed = d.sign.last === ZC.todayStr();
    return { signed, idx: signed ? (d.sign.count - 1) % 7 : d.sign.count % 7, count: d.sign.count };
  }
  function doSign() {
    const st = signState();
    if (st.signed) return null;
    const d = S();
    d.sign.last = ZC.todayStr(); d.sign.count++;
    addRewards(SIGN[st.idx]);
    return SIGN[st.idx];
  }

  // 每日任务
  const taskVal = (t) => +S().daily[t.key] || 0;
  const taskDone = (t) => taskVal(t) >= t.goal;
  const allClaimed = () => TASKS.every((t) => S().daily.claimed.includes(t.id));
  function claimTask(id) {
    ZC.store.rollDaily();
    const d = S().daily;
    if (id === 'bonus') {
      if (d.bonus || !allClaimed()) return null;
      d.bonus = true; addRewards(BONUS); return BONUS;
    }
    const t = TASKS.find((x) => x.id === id);
    if (!t || !taskDone(t) || d.claimed.includes(id)) return null;
    d.claimed.push(id); addRewards(t.r); return t.r;
  }
  function badges() {
    ZC.store.rollDaily();
    const d = S();
    return {
      sign: !signState().signed,
      tasks: TASKS.some((t) => taskDone(t) && !d.daily.claimed.includes(t.id)) || (allClaimed() && !d.daily.bonus),
    };
  }

  // 成就：返回新解锁列表（金币已发放）
  function checkAch() {
    const d = S(), out = [];
    ACH.forEach((a) => {
      if (!d.ach[a.id] && a.val(d) >= a.goal) { d.ach[a.id] = Date.now(); d.coins += a.r; out.push(a); }
    });
    if (out.length) save();
    return out;
  }
  const totalStars = () => Object.values(S().stars).reduce((a, b) => a + b, 0);

  // 一局结算：更新存档并返回结果
  function computeWin(info, run) {
    const st = S();
    let stars = 3;
    if (run.mistakes > 2 || run.hintsUsed > 1) stars--;
    if (run.timeLeft < run.timeTotal * 0.25) stars--;
    stars = Math.max(1, stars);
    const used = Math.max(1, Math.round(run.elapsed));
    const coins = 10 + info.diffs * 3 + stars * 5 + run.comboBonus + (info.daily ? 100 : 0);
    st.coins += coins;
    st.stats.cleared++;
    st.stats.bestCombo = Math.max(st.stats.bestCombo, run.bestCombo);
    if (!st.stats.fastest || used < st.stats.fastest) st.stats.fastest = used;
    if (stars === 3) { st.stats.perfect++; st.daily.perfect++; }
    st.daily.levels++;
    let newPiece = false, chapterDone = false;
    if (info.daily) {
      if (!st.daily.challenge) st.stats.dailyDone++;
      st.daily.challenge = true;
      const k = ZC.todayStr(), prev = st.dailyBest[k];
      if (!prev || used < prev) st.dailyBest[k] = used;
    } else {
      const key = String(info.level);
      st.stars[key] = Math.max(st.stars[key] || 0, stars);
      if (info.level === st.level) {
        st.level++;
        newPiece = true;
        if (info.piece === ZC.LEVELS_PER_CHAPTER - 1) { chapterDone = true; st.stats.puzzles++; }
      }
    }
    save();
    const ach = checkAch();
    if (ZC.net) ZC.net.submit();
    return { info, stars, used, coins, combo: run.bestCombo, mistakes: run.mistakes, newPiece, chapterDone, ach };
  }

  // 复活
  function reviveCost() {
    const d = S();
    if (d.times > 0) return { kind: 'item', text: '消耗 1 个加时' };
    if (d.coins >= 100) return { kind: 'coins', text: '花费 100 金币' };
    return null;
  }
  function payRevive() {
    const d = S(), c = reviveCost();
    if (!c) return false;
    if (c.kind === 'item') d.times--; else d.coins -= 100;
    save(); return true;
  }
  function buyItem(kind) {
    const d = S(), price = PRICES[kind];
    if (d.coins < price) return false;
    d.coins -= price; d[kind]++; save(); return true;
  }

  ZC.meta = { PRICES, SHOP, SIGN, TASKS, BONUS, ACH, addRewards, buy, signState, doSign, taskVal, taskDone, allClaimed, claimTask, badges, checkAch, totalStars, computeWin, reviveCost, payRevive, buyItem };
})();
