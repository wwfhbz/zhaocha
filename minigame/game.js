// 找茬大冒险 · 微信小游戏入口
// 共享核心代码（core/）以 window.ZC 为命名空间，小游戏环境没有 window，这里把全局对象挂上去
if (typeof window === 'undefined') GameGlobal.window = GameGlobal;
require('./js/platform.js');
require('./js/core/util.js');
require('./js/core/draw.js');
require('./js/core/scene.js');
require('./js/core/store.js');
require('./js/core/meta.js');
require('./js/core/puzzle.js');
require('./js/core/round.js');
require('./js/core/net.js');
require('./js/core/audio.js');
require('./js/app.js').boot();
