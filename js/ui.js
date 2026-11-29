// 界面：首页、弹窗、拼图、商店、签到、任务、成就、图鉴
(function () {
  const ZC = window.ZC;
  const { $, el, TAU } = ZC;
  const S = () => ZC.store.data;
  const OL = '#4a2f23';

  // ---------- 图标（内联 SVG）----------
  const sv = (body, vb) => '<svg viewBox="' + (vb || '0 0 48 48') + '" aria-hidden="true">' + body + '</svg>';
  const st = 'stroke="' + OL + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const ICON = {
    gear: sv('<g ' + st + ' fill="#fff4e6">' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => '<rect x="20" y="3" width="8" height="10" rx="2" transform="rotate(' + a + ' 24 24)"/>').join('') + '<circle cx="24" cy="24" r="15"/></g><circle cx="24" cy="24" r="6" fill="#e7c9a9" ' + st + '/>'),
    coin: sv('<circle cx="24" cy="24" r="20" fill="#ffd43b" ' + st + '/><circle cx="24" cy="24" r="14" fill="#fcc419" stroke="#e8a317" stroke-width="2"/><path d="M24 14l3 7 7 .5-5.5 4.5 2 7-6.5-4-6.5 4 2-7L14 21.5l7-.5z" fill="#fff3bf" stroke="#e8a317" stroke-width="1.5" stroke-linejoin="round"/>'),
    hint: sv('<path d="M30 30l11 11" ' + st + ' stroke-width="9"/><path d="M30 30l11 11" stroke="#c08457" stroke-width="5" stroke-linecap="round"/><circle cx="20" cy="20" r="14" fill="#a5d8ff" stroke="#fcc419" stroke-width="5"/><circle cx="20" cy="20" r="16.5" fill="none" ' + st + ' stroke-width="2"/><path d="M13 16a8 8 0 0 1 6-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'),
    time: sv('<rect x="20" y="3" width="8" height="7" rx="2" fill="#fcc419" ' + st + '/><circle cx="24" cy="27" r="17" fill="#fcc419" ' + st + '/><circle cx="24" cy="27" r="12.5" fill="#fff8e7"/><path d="M24 27l5-7" stroke="#ff6b6b" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="27" r="2.2" fill="' + OL + '"/>'),
    heart: sv('<path d="M24 41S6 30 6 17.5C6 11 11 7 16 7c4 0 6.5 2.5 8 5 1.5-2.5 4-5 8-5 5 0 10 4 10 10.5C42 30 24 41 24 41z" fill="#ff4d4f" ' + st + '/><ellipse cx="15" cy="16" rx="4" ry="3" fill="#fff" opacity=".6" transform="rotate(-30 15 16)"/>'),
    tasks: sv('<rect x="8" y="8" width="32" height="36" rx="4" fill="#fff8e7" ' + st + '/><rect x="16" y="4" width="16" height="9" rx="3" fill="#74c0fc" ' + st + '/><path d="M14 22l3 3 5-6M14 33l3 3 5-6" stroke="#40c057" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 23h8M26 34h8" ' + st + '/>'),
    sign: sv('<rect x="6" y="9" width="36" height="33" rx="5" fill="#fff8e7" ' + st + '/><path d="M6 14a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v5H6z" fill="#ff6b6b" ' + st + '/><path d="M15 5v8M33 5v8" ' + st + '/><path d="M18 26h12l-6 12" stroke="#ff6b6b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'),
    shop: sv('<rect x="8" y="20" width="32" height="22" rx="2" fill="#fff8e7" ' + st + '/><rect x="19" y="28" width="10" height="14" fill="#74c0fc" ' + st + '/><path d="M5 20l4-12h30l4 12z" fill="#ff8787" ' + st + '/><path d="M5 20c0 4 7 4 7 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 8 4 8 0 0 4 7 4 7 0" fill="#ff8787" ' + st + '/><path d="M17 8l-2 12M31 8l2 12" stroke="#fff" stroke-width="3"/>'),
    share: sv('<path d="M5 23L43 7 33 41l-9-12z" fill="#fff8e7" ' + st + '/><path d="M24 29l19-22-25 18z" fill="#dee2e6" ' + st + '/><path d="M24 29l-2 10 6-6" fill="#ced4da" ' + st + '/>'),
    trophy: sv('<path d="M14 6h20v12a10 10 0 0 1-20 0z" fill="#ffd43b" ' + st + '/><path d="M14 10H7c0 8 4 11 8 11M34 10h7c0 8-4 11-8 11" fill="none" ' + st + '/><path d="M24 28v7" ' + st + '/><rect x="15" y="35" width="18" height="7" rx="2" fill="#c08457" ' + st + '/><path d="M24 10l1.8 3.6 4 .5-3 2.7.8 4-3.6-2-3.6 2 .8-4-3-2.7 4-.5z" fill="#fff3bf"/>'),
    album: sv('<path d="M6 10c6-3 12-3 18 1v31c-6-4-12-4-18-1z" fill="#ffc9c9" ' + st + '/><path d="M42 10c-6-3-12-3-18 1v31c6-4 12-4 18-1z" fill="#a5d8ff" ' + st + '/><path d="M11 17c3-1 6-1 8 0M11 23c3-1 6-1 8 0M29 17c3-1 6-1 8 0M29 23c3-1 6-1 8 0" stroke="' + OL + '" stroke-width="2" fill="none" stroke-linecap="round"/>'),
    back: sv('<path d="M20 8L6 21l14 13v-8c10 0 17 3 22 12 0-14-8-22-22-23z" fill="#fff8e7" ' + st + '/>'),
    zoom: sv('<rect x="5" y="5" width="38" height="38" rx="10" fill="#69db7c" ' + st + '/><path d="M24 14v20M14 24h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>'),
    close: sv('<circle cx="24" cy="24" r="20" fill="#ff6b6b" ' + st + '/><path d="M16 16l16 16M32 16L16 32" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/>'),
    star: sv('<path d="M24 4l6 12.5 13.5 2-10 9.5 2.5 13.5L24 35l-12 6.5 2.5-13.5-10-9.5 13.5-2z" fill="#ffd43b" ' + st + '/>'),
    starOff: sv('<path d="M24 4l6 12.5 13.5 2-10 9.5 2.5 13.5L24 35l-12 6.5 2.5-13.5-10-9.5 13.5-2z" fill="#e9dcc9" ' + st + '/>'),
    lock: sv('<path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" ' + st + ' stroke-width="4"/><rect x="9" y="20" width="30" height="23" rx="5" fill="#fcc419" ' + st + '/><circle cx="24" cy="30" r="3" fill="' + OL + '"/><path d="M24 31v5" ' + st + '/>'),
    gift: sv('<rect x="7" y="18" width="34" height="24" rx="3" fill="#ff8787" ' + st + '/><rect x="4" y="12" width="40" height="9" rx="3" fill="#ffa8a8" ' + st + '/><path d="M24 12v30" stroke="#ffd43b" stroke-width="6"/><path d="M24 12c-4-8-14-8-11-2 2 3 11 2 11 2zm0 0c4-8 14-8 11-2-2 3-11 2-11 2z" fill="#ffd43b" ' + st + '/>'),
    calendarStar: sv('<path d="M24 6l5 10 11 1.5-8 7.5 2 11-10-5.5L14 36l2-11-8-7.5L19 16z" fill="#b197fc" ' + st + '/>'),
    music: sv('<path d="M8 18h8l10-9v30l-10-9H8z" fill="#ffd8a8" ' + st + '/><path d="M32 16c3 3 3 13 0 16M37 11c6 6 6 20 0 26" fill="none" ' + st + '/>'),
    note: sv('<path d="M18 36V10l20-4v26" fill="none" ' + st + ' stroke-width="4"/><ellipse cx="13" cy="36" rx="6" ry="5" fill="#ffd8a8" ' + st + '/><ellipse cx="33" cy="32" rx="6" ry="5" fill="#ffd8a8" ' + st + '/>'),
    vib: sv('<rect x="14" y="8" width="20" height="32" rx="5" fill="#ffd8a8" ' + st + ' transform="rotate(-12 24 24)"/><path d="M7 18c-2 4-2 8 0 12M41 18c2 4 2 8 0 12" fill="none" ' + st + '/>'),
    calendar: sv('<rect x="6" y="9" width="36" height="33" rx="5" fill="#fff8e7" ' + st + '/><path d="M6 14a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v5H6z" fill="#b197fc" ' + st + '/><path d="M24 23l2.4 4.8 5.3.8-3.9 3.7.9 5.2-4.7-2.5-4.7 2.5.9-5.2-3.9-3.7 5.3-.8z" fill="#ffd43b" stroke="' + OL + '" stroke-width="2" stroke-linejoin="round"/>'),
  };

  // ---------- 屏幕切换 ----------
  function show(id) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === id));
    if (id === 'home') refreshHome();
  }

  // ---------- 提示条 ----------
  function toast(msg) {
    const t = el('<div class="toast">' + msg + '</div>');
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 1800);
    setTimeout(() => t.remove(), 2300);
  }

  // ---------- 弹窗 ----------
  const stack = [];
  function modal(opts) {
    const ov = el('<div class="overlay"><div class="modal ' + (opts.cls || '') + '"><div class="ribbon"><span>' + opts.title + '</span></div>' +
      (opts.closable === false ? '' : '<button class="m-close" aria-label="关闭">' + ICON.close + '</button>') +
      '<div class="m-body"></div></div></div>');
    const body = ov.querySelector('.m-body');
    if (typeof opts.body === 'string') body.innerHTML = opts.body; else if (opts.body) body.appendChild(opts.body);
    $('#modals').appendChild(ov);
    requestAnimationFrame(() => ov.classList.add('in'));
    const api = {
      el: ov, body,
      close() {
        if (api.closed) return; api.closed = true;
        ov.classList.remove('in'); ov.classList.add('out');
        setTimeout(() => ov.remove(), 220);
        const i = stack.indexOf(api); if (i >= 0) stack.splice(i, 1);
        opts.onClose && opts.onClose();
      },
    };
    const cb = ov.querySelector('.m-close');
    if (cb) cb.onclick = () => { ZC.audio.sfx('tap'); api.close(); };
    ov.addEventListener('pointerdown', (e) => { if (e.target === ov && opts.closable !== false) api.close(); });
    stack.push(api);
    ZC.audio.sfx('tap');
    return api;
  }
  function closeAll() { stack.slice().forEach((m) => m.close()); }

  function confirmBox(title, text, okText, onOk) {
    const m = modal({ title, cls: 'small', body: '<p class="m-text">' + text + '</p><div class="m-btns"><button class="btn ghost" data-x="no">取消</button><button class="btn" data-x="ok">' + okText + '</button></div>' });
    m.body.querySelector('[data-x=no]').onclick = () => m.close();
    m.body.querySelector('[data-x=ok]').onclick = () => { m.close(); onOk(); };
    return m;
  }

  // ---------- 计数刷新 ----------
  function refreshCounters() {
    const d = S();
    document.querySelectorAll('[data-count]').forEach((e) => {
      const k = e.dataset.count;
      if (e.textContent !== String(d[k])) { e.textContent = d[k]; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
    });
  }
  function addRewards(r, silent) {
    const d = S();
    if (r.coins) d.coins += r.coins;
    if (r.hints) d.hints += r.hints;
    if (r.times) d.times += r.times;
    ZC.store.save();
    refreshCounters();
    if (!silent) ZC.audio.sfx('coin');
  }
  function rewardHtml(r) {
    const parts = [];
    if (r.coins) parts.push('<span class="rw">' + ICON.coin + '×' + r.coins + '</span>');
    if (r.hints) parts.push('<span class="rw">' + ICON.hint + '×' + r.hints + '</span>');
    if (r.times) parts.push('<span class="rw">' + ICON.time + '×' + r.times + '</span>');
    return parts.join('');
  }

  // ---------- 首页 ----------
  function refreshHome() {
    ZC.store.rollDaily();
    const d = S();
    const info = ZC.levelInfo(d.level);
    $('#h-play b').textContent = '第 ' + d.level + ' 关';
    $('#h-chapter').textContent = '第 ' + (info.chapter + 1) + ' 章 · ' + ZC.THEMES[info.theme].name;
    $('#h-prog').textContent = info.piece + ' / ' + ZC.LEVELS_PER_CHAPTER;
    $('#h-prog-bar').style.width = (info.piece / ZC.LEVELS_PER_CHAPTER) * 100 + '%';
    refreshCounters();
    $('[data-act=sign] .dot').hidden = d.sign.last === ZC.todayStr();
    $('[data-act=tasks] .dot').hidden = !TASKS.some((t) => taskDone(t) && !d.daily.claimed.includes(t.id)) && !(allClaimed() && !d.daily.bonus);
    $('[data-act=daily] small').textContent = d.daily.challenge ? '今日已完成 · 可再次挑战' : '7 处不同 · 奖励 100 金币';
    drawPuzzle($('#h-puzzle'), info.chapter, info.piece, ZC._newPiece ? info.piece - 1 : -1);
    ZC._newPiece = false;
  }

  // ---------- 拼图 ----------
  const sceneCache = {};
  function sceneCanvas(chapter, w, h) {
    const key = chapter + '-' + w + 'x' + h;
    if (sceneCache[key]) return sceneCache[key];
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    x.scale(w / 600, h / 400);
    ZC.drawScene(x, ZC.chapterScene(chapter));
    sceneCache[key] = c;
    return c;
  }
  function edgeTo(c, x1, y1, x2, y2, sgn) {
    if (!sgn) { c.lineTo(x2, y2); return; }
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    const nx = -uy * sgn, ny = ux * sgn, s = Math.min(L, 60);
    const P = (a, b) => [x1 + ux * a * L + nx * b * s, y1 + uy * a * L + ny * b * s];
    c.lineTo(...P(0.36, 0));
    c.bezierCurveTo(...P(0.42, 0.04), ...P(0.3, 0.26), ...P(0.5, 0.27));
    c.bezierCurveTo(...P(0.7, 0.26), ...P(0.58, 0.04), ...P(0.64, 0));
    c.lineTo(x2, y2);
  }
  function piecePath(c, i, j, cols, rows, cw, ch, hs, vs) {
    const x = i * cw, y = j * ch;
    c.beginPath(); c.moveTo(x, y);
    edgeTo(c, x, y, x + cw, y, j > 0 ? hs[j - 1][i] : 0);
    edgeTo(c, x + cw, y, x + cw, y + ch, i < cols - 1 ? -vs[j][i] : 0);
    edgeTo(c, x + cw, y + ch, x, y + ch, j < rows - 1 ? -hs[j][i] : 0);
    edgeTo(c, x, y + ch, x, y, i > 0 ? vs[j][i - 1] : 0);
    c.closePath();
  }
  function drawPuzzle(cv, chapter, unlocked, highlight) {
    const cols = 6, rows = 4;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth || 300, h = Math.round(w / 1.5);
    cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cw = w / cols, ch = h / rows;
    const rng = ZC.makeRng(ZC.hashStr('pz' + chapter));
    const hs = [], vs = [];
    for (let j = 0; j < rows; j++) { hs.push([]); vs.push([]); for (let i = 0; i < cols; i++) { hs[j].push(rng.chance(0.5) ? 1 : -1); vs[j].push(rng.chance(0.5) ? 1 : -1); } }
    const img = sceneCanvas(chapter, Math.round(w * dpr), Math.round(h * dpr));
    c.clearRect(0, 0, w, h);
    // 解锁顺序：伪随机打乱，让拼图逐步“揭开”
    const order = rng.shuffle([...Array(cols * rows).keys()]);
    const isOpen = new Set(order.slice(0, unlocked));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      piecePath(c, i, j, cols, rows, cw, ch, hs, vs);
      if (isOpen.has(k)) {
        c.save(); c.clip(); c.drawImage(img, 0, 0, w, h); c.restore();
        c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
      } else {
        c.fillStyle = (i + j) % 2 ? '#f2c9a0' : '#d9a37a'; c.fill();
        c.lineWidth = 1.2; c.strokeStyle = 'rgba(120,70,40,.35)'; c.stroke();
      }
    }
    if (highlight >= 0 && order[highlight] !== undefined) {
      const k = order[highlight], i = k % cols, j = Math.floor(k / cols);
      cv.parentElement.style.setProperty('--hx', ((i + 0.5) / cols) * 100 + '%');
      cv.parentElement.style.setProperty('--hy', ((j + 0.5) / rows) * 100 + '%');
      cv.parentElement.classList.remove('glow'); void cv.parentElement.offsetWidth; cv.parentElement.classList.add('glow');
      setTimeout(() => ZC.audio.sfx('star'), 300);
    }
  }

  // ---------- 设置 ----------
  function settingsBody(inGame) {
    const d = S().settings;
    const row = (k, icon, name) => '<div class="set-row"><i>' + icon + '</i><span>' + name + '</span><button class="switch ' + (d[k] ? 'on' : '') + '" data-k="' + k + '" aria-label="' + name + '"><b></b></button></div>';
    return '<div class="set-list">' + row('music', ICON.music, '音乐') + row('sfx', ICON.note, '音效') + row('vib', ICON.vib, '震动') + '</div>' +
      (inGame
        ? '<div class="m-col"><button class="btn ghost" data-x="restart">重新开始</button><button class="btn ghost" data-x="home">返回首页</button><button class="btn" data-x="go">继续游戏</button></div>'
        : '<div class="m-col"><button class="btn ghost" data-x="how">玩法说明</button><button class="btn ghost danger" data-x="reset">重置进度</button></div>');
  }
  function bindSettings(m) {
    m.body.querySelectorAll('.switch').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.k, s = S().settings;
        s[k] = !s[k]; b.classList.toggle('on', s[k]); ZC.store.save();
        if (k === 'music') { if (s.music) ZC.audio.startMusic(); else ZC.audio.stopMusic(); }
        if (k === 'vib' && s.vib) ZC.audio.vibrate(40);
        ZC.audio.sfx('tap');
      };
    });
  }
  function showSettings() {
    const m = modal({ title: '设置', body: settingsBody(false) });
    bindSettings(m);
    m.body.querySelector('[data-x=how]').onclick = () => { m.close(); showHow(); };
    m.body.querySelector('[data-x=reset]').onclick = () => confirmBox('重置进度', '所有关卡进度、金币与道具都将清空，确定吗？', '确定重置', () => {
      try { localStorage.clear(); } catch (e) {}
      location.reload();
    });
  }
  function showHow() {
    modal({ title: '玩法说明', body: '<ul class="how">' +
      '<li>上下两幅图有若干处不同，<b>点击任意一幅图中的不同之处</b>即可。</li>' +
      '<li>点错会扣 1 颗<b>爱心</b>，爱心用完或时间耗尽则挑战失败。</li>' +
      '<li><b>双指捏合 / 鼠标滚轮</b>可放大，两幅图会同步缩放和拖动。</li>' +
      '<li>5 秒内连续找到不同可触发<b>连击</b>，获得额外金币。</li>' +
      '<li>每通过一关解锁一块<b>拼图碎片</b>，集齐 24 块完成一幅图鉴。</li>' +
      '<li>每一关都由程序生成，关卡<b>无限</b>，难度逐步提升。</li></ul>' });
  }
  function showPause() {
    const m = modal({ title: '暂停', body: settingsBody(true), onClose: () => { if (!m.leaving) ZC.game.resume(); } });
    bindSettings(m);
    m.body.querySelector('[data-x=go]').onclick = () => m.close();
    m.body.querySelector('[data-x=home]').onclick = () => { m.leaving = true; m.close(); goHome(); };
    m.body.querySelector('[data-x=restart]').onclick = () => { m.leaving = true; m.close(); restart(); };
  }

  // ---------- 关卡流程 ----------
  let current = null; // {type:'level'|'daily', level}
  function playLevel(n) {
    current = { type: 'level', level: n };
    ZC.game.start(ZC.makeLevel(n));
    ZC.audio.startMusic();
  }
  function playDaily() {
    current = { type: 'daily' };
    ZC.game.start(ZC.makeDaily(ZC.todayStr()));
    ZC.audio.startMusic();
  }
  function restart() { if (current.type === 'daily') playDaily(); else playLevel(current.level); }
  function goHome() { closeAll(); ZC.game.stop(); show('home'); }

  function showWin(r) {
    const stars = [0, 1, 2].map((i) => '<i class="wstar' + (i < r.stars ? ' on' : '') + '" style="animation-delay:' + (0.25 + i * 0.22) + 's">' + (i < r.stars ? ICON.star : ICON.starOff) + '</i>').join('');
    const info = r.info;
    let extra = '';
    if (r.newPiece) extra = '<div class="win-piece">拼图碎片 +1 <small>(' + (info.piece + 1) + '/' + ZC.LEVELS_PER_CHAPTER + ')</small></div>';
    if (r.chapterDone) extra = '<div class="win-piece big">🎉 第 ' + (info.chapter + 1) + ' 章「' + ZC.THEMES[info.theme].name + '」拼图完成！</div>';
    const m = modal({
      title: info.daily ? '挑战成功' : '过关啦', closable: false, cls: 'win',
      body: '<div class="wstars">' + stars + '</div>' +
        '<div class="win-stats"><div><b>' + r.used + 's</b><span>用时</span></div><div><b>' + r.mistakes + '</b><span>失误</span></div><div><b>×' + r.combo + '</b><span>最高连击</span></div></div>' +
        '<div class="win-coins">' + ICON.coin + '<b>+' + r.coins + '</b></div>' + extra +
        '<div class="m-btns"><button class="btn ghost" data-x="home">首页</button>' +
        (info.daily ? '<button class="btn" data-x="again">再玩一次</button>' : '<button class="btn" data-x="next">下一关</button>') + '</div>',
    });
    [0, 1, 2].forEach((i) => { if (i < r.stars) setTimeout(() => ZC.audio.sfx('star'), 450 + i * 220); });
    ZC._newPiece = r.newPiece;
    refreshCounters();
    const nx = m.body.querySelector('[data-x=next]');
    if (nx) nx.onclick = () => { m.close(); ZC._newPiece = false; playLevel(info.level + 1); };
    const ag = m.body.querySelector('[data-x=again]');
    if (ag) ag.onclick = () => { m.close(); playDaily(); };
    m.body.querySelector('[data-x=home]').onclick = () => { m.close(); goHome(); };
  }

  function showFail(reason, revive) {
    const d = S();
    const isTime = reason === 'time';
    const can = d.times > 0 || d.coins >= 100;
    const costTxt = d.times > 0 ? '消耗 1 个加时' : '花费 100 金币';
    const m = modal({
      title: isTime ? '时间到了' : '机会用完了', closable: false, cls: 'small',
      body: '<p class="m-text">' + (isTime ? '差一点就找全了！' : '点错次数太多啦，仔细看看吧~') + '</p>' +
        '<div class="m-col">' + (can ? '<button class="btn" data-x="rev">' + (isTime ? '继续挑战 +60 秒' : '继续挑战 +3 爱心') + '<small>' + costTxt + '</small></button>' : '') +
        '<button class="btn ghost" data-x="restart">重新开始</button><button class="btn ghost" data-x="home">返回首页</button></div>',
    });
    const rv = m.body.querySelector('[data-x=rev]');
    if (rv) rv.onclick = () => {
      if (d.times > 0) d.times--; else d.coins -= 100;
      ZC.store.save(); m.close(); revive();
    };
    m.body.querySelector('[data-x=restart]').onclick = () => { m.close(); restart(); };
    m.body.querySelector('[data-x=home]').onclick = () => { m.close(); goHome(); };
  }

  // 道具不足时直接购买
  const PRICES = { hints: 120, times: 100 };
  function needItem(kind, after, pause, resume) {
    pause();
    const name = kind === 'hints' ? '提示' : '加时';
    const price = PRICES[kind];
    const m = modal({
      title: name + '不足', cls: 'small', onClose: () => resume(),
      body: '<div class="need-icon">' + ICON[kind === 'hints' ? 'hint' : 'time'] + '</div><p class="m-text">花费 <b>' + price + '</b> 金币购买 1 个' + name + '？<br><small>当前金币：' + S().coins + '</small></p>' +
        '<div class="m-btns"><button class="btn ghost" data-x="no">算了</button><button class="btn" data-x="buy">' + ICON.coin + price + '</button></div>',
    });
    m.body.querySelector('[data-x=no]').onclick = () => m.close();
    m.body.querySelector('[data-x=buy]').onclick = () => {
      if (S().coins < price) { toast('金币不足，去完成每日任务吧'); return; }
      S().coins -= price; S()[kind]++; ZC.store.save();
      m.close(); setTimeout(after, 30);
    };
  }

  // ---------- 商店 ----------
  const SHOP = [
    { k: 'hints', n: 1, price: 120, name: '提示' },
    { k: 'times', n: 1, price: 100, name: '加时' },
    { k: 'hints', n: 5, price: 500, name: '提示礼包', tag: '省100' },
    { k: 'times', n: 5, price: 400, name: '加时礼包', tag: '省100' },
  ];
  function showShop() {
    const body = '<div class="shop-coins">' + ICON.coin + '<b data-count="coins">' + S().coins + '</b></div><div class="shop">' +
      SHOP.map((it, i) => '<div class="shop-item">' + (it.tag ? '<em>' + it.tag + '</em>' : '') + '<div class="si-icon">' + ICON[it.k === 'hints' ? 'hint' : 'time'] + '<b>×' + it.n + '</b></div><div class="si-name">' + it.name + '</div><button class="btn sm" data-i="' + i + '">' + ICON.coin + it.price + '</button></div>').join('') +
      '</div><p class="m-tip">完成每日任务、签到和关卡都能获得金币。本游戏无广告、无内购。</p>';
    const m = modal({ title: '商店', body });
    m.body.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
      const it = SHOP[+b.dataset.i];
      if (S().coins < it.price) { toast('金币不足'); ZC.audio.sfx('wrong'); return; }
      S().coins -= it.price; S()[it.k] += it.n; ZC.store.save();
      ZC.audio.sfx('coin'); refreshCounters(); toast('购买成功：' + it.name + ' ×' + it.n);
    }));
  }

  // ---------- 签到 ----------
  const SIGN = [{ coins: 100 }, { hints: 1 }, { times: 1 }, { coins: 150 }, { hints: 2 }, { times: 2 }, { coins: 300, hints: 2, times: 2 }];
  function showSign() {
    const d = S(), today = ZC.todayStr();
    const signed = d.sign.last === today;
    const idx = signed ? (d.sign.count - 1) % 7 : d.sign.count % 7;
    const cards = SIGN.map((r, i) => {
      const done = i < idx || (signed && i === idx);
      const cur = i === idx && !signed;
      return '<div class="sg' + (i === 6 ? ' wide' : '') + (done ? ' done' : '') + (cur ? ' cur' : '') + '"><div class="sg-h">第' + '一二三四五六七'[i] + '天</div><div class="sg-r">' + rewardHtml(r) + '</div>' + (done ? '<i class="sg-ok">✓</i>' : '') + '</div>';
    }).join('');
    const m = modal({ title: '每日签到', cls: 'sign', body: '<div class="sg-grid">' + cards + '</div><p class="m-tip">已累计签到 <b>' + d.sign.count + '</b> 天，7 天一轮循环</p><div class="m-btns"><button class="btn" data-x="go" ' + (signed ? 'disabled' : '') + '>' + (signed ? '今日已签到' : '签到领取') + '</button></div>' });
    const b = m.body.querySelector('[data-x=go]');
    b.onclick = () => {
      if (S().sign.last === today) return;
      d.sign.last = today; d.sign.count++;
      addRewards(SIGN[idx]);
      toast('签到成功！');
      m.close(); refreshHome(); checkAch();
    };
  }

  // ---------- 每日任务 ----------
  const TASKS = [
    { id: 'l3', text: '通关 3 个关卡', key: 'levels', goal: 3, r: { coins: 50 } },
    { id: 'l8', text: '通关 8 个关卡', key: 'levels', goal: 8, r: { coins: 120 } },
    { id: 'f30', text: '找到 30 处不同', key: 'found', goal: 30, r: { coins: 60 } },
    { id: 'p3', text: '获得 3 次三星评价', key: 'perfect', goal: 3, r: { coins: 80 } },
    { id: 'dc', text: '完成每日挑战', key: 'challenge', goal: 1, r: { coins: 100 } },
  ];
  const BONUS = { coins: 200, hints: 2, times: 2 };
  const taskVal = (t) => +S().daily[t.key] || 0;
  const taskDone = (t) => taskVal(t) >= t.goal;
  const allClaimed = () => TASKS.every((t) => S().daily.claimed.includes(t.id));
  function showTasks() {
    ZC.store.rollDaily();
    const d = S().daily;
    const rows = TASKS.map((t) => {
      const v = Math.min(taskVal(t), t.goal), cl = d.claimed.includes(t.id), dn = taskDone(t);
      return '<div class="task"><div class="tk-l"><div class="tk-t">' + t.text + '</div><div class="bar"><i style="width:' + (v / t.goal) * 100 + '%"></i><span>' + v + '/' + t.goal + '</span></div></div>' +
        '<div class="tk-r">' + rewardHtml(t.r) + '<button class="btn sm" data-t="' + t.id + '" ' + (!dn || cl ? 'disabled' : '') + '>' + (cl ? '已领取' : dn ? '领取' : '未完成') + '</button></div></div>';
    }).join('');
    const n = d.claimed.length;
    const bonus = '<div class="task bonus"><div class="tk-l"><div class="tk-t">' + ICON.gift + ' 全部完成宝箱</div><div class="bar"><i style="width:' + (n / TASKS.length) * 100 + '%"></i><span>' + n + '/' + TASKS.length + '</span></div></div>' +
      '<div class="tk-r">' + rewardHtml(BONUS) + '<button class="btn sm" data-t="bonus" ' + (!allClaimed() || d.bonus ? 'disabled' : '') + '>' + (d.bonus ? '已领取' : '领取') + '</button></div></div>';
    const m = modal({ title: '每日任务', cls: 'tasks', body: rows + bonus + '<p class="m-tip">任务每天 0 点刷新</p>' });
    m.body.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.t;
      if (id === 'bonus') { if (d.bonus || !allClaimed()) return; d.bonus = true; addRewards(BONUS); }
      else { const t = TASKS.find((x) => x.id === id); if (!taskDone(t) || d.claimed.includes(id)) return; d.claimed.push(id); addRewards(t.r); }
      ZC.store.save(); m.close(); showTasks(); refreshHome();
    }));
  }

  // ---------- 成就 ----------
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
  function checkAch() {
    const d = S();
    ACH.forEach((a) => {
      if (!d.ach[a.id] && a.val(d) >= a.goal) {
        d.ach[a.id] = Date.now();
        d.coins += a.r;
        setTimeout(() => { toast('🏆 成就达成「' + a.name + '」 +' + a.r + ' 金币'); ZC.audio.sfx('coin'); refreshCounters(); }, 900);
      }
    });
    ZC.store.save();
  }
  function showAch() {
    const d = S();
    const totalStars = Object.values(d.stars).reduce((a, b) => a + b, 0);
    const stats = [
      ['已通关', d.stats.cleared], ['累计星星', totalStars], ['找到不同', d.stats.found],
      ['最高连击', '×' + d.stats.bestCombo], ['最快通关', d.stats.fastest ? d.stats.fastest + 's' : '-'], ['每日挑战', d.stats.dailyDone],
    ];
    const list = ACH.map((a) => {
      const v = Math.min(a.val(d), a.goal), ok = !!d.ach[a.id];
      return '<div class="ach' + (ok ? ' ok' : '') + '"><i>' + (ok ? ICON.trophy : ICON.lock) + '</i><div class="ach-m"><b>' + a.name + '</b><span>' + a.desc + '</span><div class="bar thin"><i style="width:' + (v / a.goal) * 100 + '%"></i></div></div><em>' + ICON.coin + a.r + '</em></div>';
    }).join('');
    modal({ title: '我的成就', cls: 'achv', body: '<div class="stats">' + stats.map(([k, v]) => '<div><b>' + v + '</b><span>' + k + '</span></div>').join('') + '</div><div class="ach-list">' + list + '</div>' });
  }

  // ---------- 图鉴 / 选关 ----------
  function showAlbum() {
    const d = S();
    const curCh = ZC.levelInfo(d.level).chapter;
    const n = curCh + 2;
    let html = '<div class="album">';
    for (let ch = 0; ch < n; ch++) {
      const th = ZC.THEMES[ch % ZC.THEMES.length];
      const done = ch < curCh, cur = ch === curCh, locked = ch > curCh;
      html += '<div class="alb' + (locked ? ' locked' : '') + '" data-ch="' + ch + '"><canvas></canvas><div class="alb-n">第' + (ch + 1) + '章 · ' + (locked ? '???' : th.name) + '</div>' +
        (done ? '<em class="alb-ok">已完成</em>' : cur ? '<em>' + ZC.levelInfo(d.level).piece + '/24</em>' : '<em>' + ICON.lock + '</em>') + '</div>';
    }
    html += '</div>';
    const m = modal({ title: '拼图图鉴', cls: 'album-m', body: html });
    requestAnimationFrame(() => m.body.querySelectorAll('.alb').forEach((a) => {
      const ch = +a.dataset.ch;
      const cv = a.querySelector('canvas');
      if (ch > curCh) { cv.style.height = Math.round(cv.clientWidth / 1.5) + 'px'; return; }
      drawPuzzle(cv, ch, ch < curCh ? 24 : ZC.levelInfo(d.level).piece, -1);
      a.onclick = () => showChapter(ch);
    }));
  }
  function showChapter(ch) {
    const d = S();
    let html = '<div class="lv-grid">';
    for (let i = 1; i <= ZC.LEVELS_PER_CHAPTER; i++) {
      const lv = ch * ZC.LEVELS_PER_CHAPTER + i;
      const open = lv <= d.level, stars = d.stars[lv] || 0;
      html += '<button class="lv' + (open ? '' : ' locked') + (lv === d.level ? ' cur' : '') + '" data-lv="' + lv + '" ' + (open ? '' : 'disabled') + '><b>' + lv + '</b><span>' + (open ? '★★★'.slice(0, stars) + '<s>' + '★★★'.slice(stars) + '</s>' : '🔒') + '</span></button>';
    }
    html += '</div>';
    const m = modal({ title: '第' + (ch + 1) + '章 · ' + ZC.THEMES[ch % ZC.THEMES.length].name, cls: 'chapter-m', body: html });
    m.body.querySelectorAll('[data-lv]').forEach((b) => (b.onclick = () => { closeAll(); playLevel(+b.dataset.lv); }));
  }

  // ---------- 分享 ----------
  async function share() {
    const d = S();
    const text = '我在《找茬大冒险》已经闯到第 ' + d.level + ' 关，找到了 ' + d.stats.found + ' 处不同，你能超过我吗？';
    const url = location.href.split('#')[0];
    let ok = false;
    try {
      if (navigator.share) { await navigator.share({ title: '找茬大冒险', text, url }); ok = true; }
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text + ' ' + url); toast('分享文案已复制到剪贴板'); ok = true; }
    } catch (e) {}
    if (!ok) toast('复制链接分享给好友吧');
    if (ok && d.daily.shared !== true) { d.daily.shared = true; addRewards({ coins: 30 }); toast('首次分享奖励 +30 金币'); }
  }

  function init() {
    document.querySelectorAll('[data-icon]').forEach((e) => (e.innerHTML = ICON[e.dataset.icon] + e.innerHTML));
    const acts = { tasks: showTasks, sign: showSign, shop: showShop, share, ach: showAch, album: showAlbum, daily: playDaily };
    document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => { ZC.audio.sfx('tap'); acts[b.dataset.act](); }));
    $('#h-set').onclick = showSettings;
    $('#h-play').onclick = () => { ZC.audio.unlock(); playLevel(S().level); };
    window.addEventListener('resize', () => { if ($('#home').classList.contains('active')) refreshHome(); });
  }

  ZC.ui = { init, show, toast, modal, refreshHome, showWin, showFail, showPause, needItem, checkAch, playLevel, ICON };
})();
