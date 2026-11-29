// 启动
(function () {
  const ZC = window.ZC;
  ZC.ui.init();
  ZC.game.init();
  ZC.ui.show('home');
  // 首次交互后解锁音频并播放音乐
  const kick = () => { ZC.audio.unlock(); ZC.audio.startMusic(); window.removeEventListener('pointerdown', kick); };
  window.addEventListener('pointerdown', kick);
  // 离线可玩（PWA）
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
