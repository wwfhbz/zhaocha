// ⚠️ 自动生成：请修改 js/util.js 后运行 npm run sync:minigame
// 通用工具：随机数、颜色、DOM 辅助
(function () {
  const ZC = (window.ZC = window.ZC || {});
  const TAU = Math.PI * 2;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function makeRng(seed) {
    const r = mulberry32(seed);
    const R = () => r();
    R.range = (a, b) => a + (b - a) * r();
    R.int = (a, b) => Math.floor(a + (b - a + 1) * r());
    R.pick = (arr) => arr[Math.floor(r() * arr.length)];
    R.chance = (p) => r() < p;
    R.weighted = (obj) => {
      const keys = Object.keys(obj); let tot = 0;
      keys.forEach((k) => (tot += obj[k]));
      let x = r() * tot;
      for (const k of keys) { x -= obj[k]; if (x <= 0) return k; }
      return keys[keys.length - 1];
    };
    R.shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      return a;
    };
    return R;
  }

  // 调色板（按色相排序，便于“明显不同”的换色）
  const P = {
    red: '#ff6b6b', orange: '#ffa94d', yellow: '#ffd43b', lime: '#a9e34b', green: '#51cf66',
    teal: '#38d9a9', cyan: '#3bc9db', blue: '#4dabf7', indigo: '#748ffc', violet: '#b197fc',
    pink: '#f783ac', brown: '#c08457', white: '#f8f9fa', gray: '#adb5bd', dark: '#5c5f66',
  };
  const HUES = ['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'blue', 'indigo', 'violet', 'pink'];

  function otherColor(rng, cur, minDist) {
    minDist = minDist || 3;
    const i = HUES.indexOf(cur);
    if (i < 0) return rng.pick(HUES.filter((h) => h !== cur));
    const opts = HUES.filter((h, j) => {
      const d = Math.abs(j - i);
      return Math.min(d, HUES.length - d) >= minDist;
    });
    return rng.pick(opts);
  }

  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, f) {
    const [r, g, b] = hexToRgb(hex);
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    const m = (c) => Math.round((t - c) * p + c);
    return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')';
  }
  function alpha(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
  }

  function todayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function daysBetween(a, b) {
    if (!a || !b) return Infinity;
    return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  }

  const $ = (sel, root) => (root || document).querySelector(sel);
  function el(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  Object.assign(ZC, { TAU, makeRng, hashStr, P, HUES, otherColor, shade, alpha, todayStr, daysBetween, $, el, deepClone, clamp });
})();
