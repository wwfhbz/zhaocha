#!/usr/bin/env node
// 把网页版与小游戏共享的核心代码同步到 minigame/js/core/
//   node tools/sync-minigame.js          同步
//   node tools/sync-minigame.js --check  只检查是否一致（CI 用）
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const CORE = ['util', 'draw', 'scene', 'store', 'meta', 'puzzle', 'round', 'net', 'audio'];
const check = process.argv.includes('--check');
const dst = path.join(ROOT, 'minigame', 'js', 'core');
fs.mkdirSync(dst, { recursive: true });
let stale = [];
for (const n of CORE) {
  const src = fs.readFileSync(path.join(ROOT, 'js', n + '.js'), 'utf8');
  const header = '// ⚠️ 自动生成：请修改 js/' + n + '.js 后运行 npm run sync:minigame\n';
  const out = header + src;
  const file = path.join(dst, n + '.js');
  const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (cur !== out) { stale.push(n); if (!check) fs.writeFileSync(file, out); }
}
if (check && stale.length) { console.error('minigame/js/core 未同步: ' + stale.join(', ') + '，请运行 npm run sync:minigame'); process.exit(1); }
console.log(check ? 'minigame core 已同步' : stale.length ? '已同步: ' + stale.join(', ') : '无变化');
