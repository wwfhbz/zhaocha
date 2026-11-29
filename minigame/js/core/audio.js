// ⚠️ 自动生成：请修改 js/audio.js 后运行 npm run sync:minigame
// 音频：WebAudio 实时合成音效与背景音乐（无需音频文件；平台可通过 ZC.createAudioContext / ZC.vibrateImpl 适配）
(function () {
  const ZC = window.ZC;
  let ctx = null, master = null, musicGain = null, musicTimer = null, nextTime = 0, step = 0;

  function ensure() {
    if (!ctx) {
      try {
        if (ZC.createAudioContext) ctx = ZC.createAudioContext();
        else {
          const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
          if (AC) ctx = new AC();
        }
      } catch (e) { ctx = null; }
      if (!ctx) return null;
      master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    }
    if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
    return ctx;
  }

  function tone(freq, t0, dur, type, vol, dest, slide) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  const SFX = {
    tap: (t) => tone(660, t, 0.07, 'triangle', 0.18),
    correct: (t) => { tone(784, t, 0.12, 'triangle', 0.3); tone(1175, t + 0.08, 0.22, 'triangle', 0.3); tone(1568, t + 0.16, 0.25, 'sine', 0.15); },
    wrong: (t) => { tone(220, t, 0.18, 'square', 0.12, null, 140); tone(180, t + 0.1, 0.2, 'square', 0.1, null, 110); },
    win: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.1, 0.35, 'triangle', 0.25)),
    fail: (t) => [392, 330, 262, 196].forEach((f, i) => tone(f, t + i * 0.14, 0.3, 'triangle', 0.22)),
    coin: (t) => { tone(988, t, 0.08, 'square', 0.1); tone(1319, t + 0.07, 0.2, 'square', 0.1); },
    combo: (t) => [880, 1109, 1319, 1760].forEach((f, i) => tone(f, t + i * 0.05, 0.12, 'sine', 0.2)),
    hint: (t) => tone(1046, t, 0.3, 'sine', 0.2, null, 1568),
    star: (t) => tone(1568, t, 0.25, 'triangle', 0.2, null, 2093),
  };

  function sfx(name) {
    if (!ZC.store || !ZC.store.data.settings.sfx) return;
    if (!ensure()) return;
    try { SFX[name] && SFX[name](ctx.currentTime + 0.01); } catch (e) {}
  }

  // 轻快的五声音阶背景音乐（循环调度）
  const MEL = [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 2, 4, 7, 9, 12, 14, 12, 9, 7, 9, 7, 4, 2, 0, 2, 4, -1];
  const BASS = [0, 0, 5, 5, 7, 7, 3, 4];
  const f = (semi) => 392 * Math.pow(2, semi / 12);
  function schedule() {
    const beat = 0.28;
    try {
      while (nextTime < ctx.currentTime + 0.6) {
        const m = MEL[step % MEL.length];
        if (m >= 0) tone(f(m), nextTime, beat * 0.9, 'triangle', 0.22, musicGain);
        if (step % 4 === 0) tone(f(BASS[(step / 4) % BASS.length] - 24), nextTime, beat * 3.6, 'sine', 0.35, musicGain);
        nextTime += beat; step++;
      }
    } catch (e) {}
  }
  function startMusic() {
    if (!ZC.store.data.settings.music) return;
    if (!ensure() || musicTimer) return;
    nextTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(schedule, 200);
  }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
  function vibrate(ms) {
    if (!ZC.store || !ZC.store.data.settings.vib) return;
    try {
      if (ZC.vibrateImpl) ZC.vibrateImpl(ms);
      else if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }
  function suspend() { if (ctx && ctx.suspend) try { ctx.suspend(); } catch (e) {} }
  function resume() { if (ctx && musicTimer && ctx.resume) try { ctx.resume(); } catch (e) {} }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => (document.hidden ? suspend() : resume()));
  }

  ZC.audio = { sfx, startMusic, stopMusic, vibrate, unlock: ensure, suspend, resume };
})();
