// ⚠️ 自动生成：请修改 js/scene.js 后运行 npm run sync:minigame
// 关卡生成：程序化场景 + 自动挑选“不同之处”，每一关都由种子决定，可无限生成
(function () {
  const ZC = window.ZC;
  const { T, THEMES, makeRng, otherColor, deepClone, hashStr } = ZC;

  const LEVELS_PER_CHAPTER = 24;

  function levelInfo(level) {
    const chapter = Math.floor((level - 1) / LEVELS_PER_CHAPTER);
    const theme = chapter % THEMES.length;
    const diffs = level <= 2 ? 3 : level <= 5 ? 4 : level <= 12 ? 5 : level <= 30 ? 6 : 7;
    const time = 45 + diffs * 25 - Math.min(30, Math.floor(level / 6) * 3);
    return { level, chapter, theme, piece: (level - 1) % LEVELS_PER_CHAPTER, diffs, time, hard: Math.min(1, (level - 1) / 40) };
  }

  function genObjects(rng, themeIdx, extra) {
    const th = THEMES[themeIdx];
    const objs = [];
    let id = 0;
    const fits = (x, y, rad) => objs.every((o) => {
      const d = Math.hypot(o.x - x, o.y - y);
      return d > (rad + T[o.type].r * o.s) * 0.82;
    });
    const mk = (type, x, y, s, zone) => {
      const def = T[type];
      const o = { id: id++, type, x, y, s, zone, rot: 0, flip: def.asym ? rng.chance(0.5) : false, v: def.variants ? rng.int(0, def.variants - 1) : 0, d: {} };
      o.c1 = rng.pick(def.c1 || ['white']);
      if (def.c2) o.c2 = rng.pick(def.c2);
      if (def.c3) o.c3 = rng.pick(def.c3);
      (def.details || []).forEach((k) => (o.d[k] = rng.chance(0.5)));
      if (def.rotOK) o.rot = rng.range(-0.35, 0.35);
      if (type === 'building') o.win = rng.int(0, 0xffffff);
      return o;
    };
    (th.fixed || []).forEach((f) => {
      const def = T[f.type];
      const o = mk(f.type, rng.pick(f.x), f.y, rng.range(def.s[0], def.s[1]), f.zone);
      o.d.rays = true;
      objs.push(o);
    });
    th.zones.forEach((z, zi) => {
      const n = rng.int(z.n[0], z.n[1]) + Math.min(3, extra);
      for (let i = 0; i < n; i++) {
        for (let tries = 0; tries < 40; tries++) {
          const type = rng.weighted(z.types);
          const def = T[type];
          let s = rng.range(def.s[0], def.s[1]);
          let yb = rng.range(z.y0, z.y1);
          if (z.persp) s *= 0.72 + 0.42 * ((yb - z.y0) / Math.max(1, z.y1 - z.y0));
          const rad = def.r * s;
          const x = rng.range(z.x0 + rad * 0.7, z.x1 - rad * 0.7);
          const y = z.stand ? yb - (def.bot || def.r) * s : yb;
          if (y - rad < -10 || (!z.stand && y + rad > 400)) continue;
          if (!fits(x, y, rad)) continue;
          const o = mk(type, x, y, s, zi);
          o.layer = zi;
          objs.push(o);
          break;
        }
      }
    });
    objs.forEach((o) => { if (o.layer === undefined) o.layer = -1; });
    objs.sort((a, b) => a.layer - b.layer || (a.y + (T[a.type].bot || 0) * a.s) - (b.y + (T[b.type].bot || 0) * b.s));
    return objs;
  }

  // 可用的差异类型
  function modsFor(o, hard) {
    const def = T[o.type];
    const big = def.r * o.s;
    const m = { remove: 3, color: 3, scale: 1.8 };
    if (def.c1 && def.c1.length < 2 && o.c1 === 'white' && o.type !== 'cloud') delete m.color;
    if (def.asym) m.flip = 0.6 + hard * 1.6;
    if (def.rotOK) m.rot = 0.5 + hard * 1.2;
    const dk = (def.details || []).filter((k) => !def.dOK || !def.dOK[k] || def.dOK[k](o));
    if (dk.length && big >= 14) m.detail = 1.5 + hard * 2.5;
    if (def.variants > 1 && big >= 14) m.variant = 0.8 + hard * 1.5;
    if (def.c2 && big >= 16) m.color2 = 0.6 + hard * 1.2;
    if (hard > 0.3) { m.remove *= 0.75; m.color *= 0.85; }
    return m;
  }

  function applyMod(rng, oA, oB, mod, hard) {
    const def = T[oB.type];
    switch (mod) {
      case 'remove':
        if (rng.chance(0.5)) oB.hidden = true; else oA.hidden = true;
        return '物件消失';
      case 'color':
        oB.c1 = otherColor(rng, oB.c1, hard > 0.5 ? 2 : 3);
        return '颜色不同';
      case 'color2':
        oB.c2 = rng.pick(def.c2.filter((k) => k !== oB.c2));
        return '局部颜色';
      case 'scale':
        oB.s *= rng.chance(0.5) ? 1.4 - hard * 0.1 : 0.66 + hard * 0.06;
        return '大小不同';
      case 'flip':
        oB.flip = !oB.flip;
        return '方向相反';
      case 'rot':
        oB.rot += (rng.chance(0.5) ? 1 : -1) * rng.range(0.7, 1.1);
        return '角度不同';
      case 'detail': {
        const dk = (def.details || []).filter((k) => !def.dOK || !def.dOK[k] || def.dOK[k](oB));
        const k = rng.pick(dk);
        oB.d[k] = !oB.d[k];
        return '细节不同';
      }
      case 'variant': {
        let v = oB.v;
        while (v === oB.v) v = rng.int(0, def.variants - 1);
        oB.v = v;
        return '形状不同';
      }
    }
    return '';
  }

  // 生成一关：返回场景、A/B 两份物件、差异列表
  function buildLevel(seed, themeIdx, nDiffs, hard) {
    const rng = makeRng(seed);
    const th = THEMES[themeIdx];
    const extra = Math.floor(hard * 4);
    const objs = genObjects(rng, themeIdx, extra);
    const bg = th.bgParams(rng);
    const A = objs;
    const B = deepClone(objs);
    const diffs = [];
    const cand = rng.shuffle(A.map((o, i) => i)).filter((i) => {
      const o = A[i];
      const rad = T[o.type].r * o.s;
      return rad >= 9 && o.x > 14 && o.x < 586 && o.y > 14 && o.y < 392;
    });
    for (const i of cand) {
      if (diffs.length >= nDiffs) break;
      const o = A[i];
      const rad = T[o.type].r * o.s;
      if (diffs.some((d) => Math.hypot(d.x - o.x, d.y - o.y) < d.r + rad + 6)) continue;
      // 被前面的大物件严重遮挡的不选
      const occluded = A.some((p, j) => j > i && Math.hypot(p.x - o.x, p.y - o.y) < T[p.type].r * p.s * 0.75);
      if (occluded) continue;
      const mod = rng.weighted(modsFor(o, hard));
      const label = applyMod(rng, A[i], B[i], mod, hard);
      let r = Math.max(26, rad * (mod === 'scale' ? Math.max(1, B[i].s / o.s) : 1) * 1.05);
      if (o.type === 'kite' || o.type === 'balloon') r = Math.max(r, 30);
      diffs.push({ x: o.x, y: o.y, r: Math.min(r, 70), idx: i, mod, label, found: false });
    }
    return { theme: themeIdx, bg, A, B, objs: A, diffs };
  }

  function makeLevel(level) {
    const info = levelInfo(level);
    let seed = hashStr('lv-' + level);
    let lv = buildLevel(seed, info.theme, info.diffs, info.hard);
    // 极少数情况下差异数量不足，换种子重试
    let k = 0;
    while (lv.diffs.length < info.diffs && k < 10) { seed = hashStr('lv-' + level + '-' + ++k); lv = buildLevel(seed, info.theme, info.diffs, info.hard); }
    return Object.assign(lv, { info });
  }

  function makeDaily(dateStr) {
    const h = hashStr('daily-' + dateStr);
    const theme = h % THEMES.length;
    let lv = buildLevel(h, theme, 7, 0.75);
    let k = 0;
    while (lv.diffs.length < 7 && k < 10) lv = buildLevel(hashStr('daily-' + dateStr + ++k), theme, 7, 0.75);
    return Object.assign(lv, { info: { level: 0, daily: true, theme, diffs: lv.diffs.length, time: 180, hard: 0.75 } });
  }

  // 拼图插图：每章一幅
  function chapterScene(chapter) {
    const theme = chapter % THEMES.length;
    const rng = makeRng(hashStr('chapter-' + chapter));
    return { theme, bg: THEMES[theme].bgParams(rng), objs: genObjects(rng, theme, 1) };
  }

  Object.assign(ZC, { levelInfo, makeLevel, makeDaily, chapterScene, LEVELS_PER_CHAPTER });
})();
