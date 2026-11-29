# 找茬大冒险

一款「找不同」休闲游戏，包含三部分：

| 部分 | 目录 | 说明 |
| --- | --- | --- |
| 网页版 | `index.html` `js/` `css/` | 手机/电脑浏览器即玩，支持 PWA 离线 |
| 微信小游戏 | `minigame/` | 纯 Canvas 绘制，用微信开发者工具直接打开 |
| 排行榜服务 | `server/` | 零依赖 Node.js，提供排行榜 API 并托管网页版 |

两个客户端共用同一套核心代码（关卡生成、判定、经济系统、排行榜客户端），玩法与数值完全一致。

## 快速开始

```bash
npm start                 # 启动服务：http://localhost:8080 （网页版 + 排行榜 API）
npm test                  # 运行服务端测试，并检查小游戏核心代码是否已同步
```

需要 Node.js 18+，没有任何 npm 依赖。

浏览器调试小游戏（无需微信开发者工具）：启动服务后打开
`http://localhost:8080/tools/wx-sim/index.html?api=`
（`?api=` 表示排行榜连本机服务；`&full=1` 全屏；`&w=390&h=844` 指定机型尺寸）。

## 排行榜服务（server/）

- **三个榜单**：闯关榜（通关数）、星星榜（总星数）、今日挑战榜（每日挑战用时，按北京时间 0 点切换，保留 7 天）
- **玩家身份**：首次联网自动注册匿名玩家，服务端签发 HMAC 令牌，他人无法冒名提交；昵称可改（1~12 字，自动过滤特殊字符）
- **防作弊**：成绩只增不减，并按两次提交的间隔时间限制进度增量（每关至少约 10 秒）、星数不超过通关数×3、每日挑战用时不少于 7 秒且日期必须在今天前后一天内
- **防刷**：每 IP 令牌桶限流，注册单独限流，请求体最大 4KB
- **存储**：JSON 文件原子写入（`server/data/db.json`，每 2 秒落盘，退出时也会保存）

### API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 健康检查 |
| POST | `/api/register` | `{name}` → `{id, token, name}` |
| POST | `/api/name` | `{id, token, name}` 修改昵称 |
| POST | `/api/score` | `{id, token, level, stars, found, daily:{date,time}}` 提交当前进度（幂等） |
| GET | `/api/leaderboard?board=level\|stars\|daily&date=YYYY-MM-DD&id=&limit=50` | `{top:[{rank,id,name,value}], me, total}` |

### 环境变量

| 变量 | 默认 | 说明 |
| --- | --- | --- |
| `PORT` | 8080 | 端口 |
| `DATA_FILE` | `server/data/db.json` | 数据文件 |
| `SECRET` | 自动生成并保存在数据文件中 | 令牌签名密钥 |
| `CORS_ORIGINS` | `*` | 允许跨域的来源 |
| `TRUST_PROXY` | 关 | 设为 `1` 时按 `X-Forwarded-For` 识别 IP（部署在 Nginx 等反向代理后面时使用） |
| `TZ_OFFSET_MIN` | 480 | 每日榜切日时区（分钟） |

### 部署

**云服务器一键部署**（自动配置 Nginx、HTTPS 证书、开机自启、每日备份、出错自动回滚的更新命令），详见 [deploy/README.md](deploy/README.md)：

```bash
git clone https://github.com/wwfhbz/zhaocha.git && cd zhaocha
sudo DOMAIN=game.example.com EMAIL=you@example.com bash deploy/install.sh
```

也可以用 Docker：`cd deploy && DOMAIN=game.example.com docker compose up -d --build`（Caddy 自动申请证书）。

> 当前数据存储适合几万名玩家以内的规模。玩家更多时，可把 `server.js` 中的 `db` 读写替换为 Redis 有序集合（ZSET）或数据库，API 不需要变。

## 微信小游戏（minigame/）

1. 安装[微信开发者工具](https://developers.weixin.qq.com/minigame/dev/devtools/download.html)，选择「导入项目」→ 目录选 `minigame/`。
2. 把 `project.config.json` 中的 `appid` 换成你在[微信公众平台](https://mp.weixin.qq.com/)注册的小游戏 AppID（也可以先用测试号）。
3. 排行榜：在 `minigame/js/config.js` 里填写 HTTPS 服务地址，并在公众平台「开发管理 → 开发设置 → 服务器域名」里把该域名加入 **request 合法域名**。开发阶段可以在开发者工具里勾选「不校验合法域名」，用本机地址调试。
4. 预览 / 上传 → 在公众平台提交审核。

已经适配的微信能力：触摸与双指缩放、`wx.setStorageSync` 存档、`wx.createWebAudioContext` 合成音效和音乐、`wx.vibrateShort/Long` 震动、转发给好友和分享到朋友圈、切到后台自动暂停、刘海屏和右上角胶囊按钮的安全区。

> 上架提示：正式上线的小游戏需要完成软件著作权（或相关资质）、ICP 备案、隐私保护指引等平台要求，具体以微信公众平台的最新规则为准。

### 共享代码

`minigame/js/core/` 由脚本从 `js/` 复制生成，**不要直接修改**。修改共享代码后运行：

```bash
npm run sync:minigame
```

| 文件 | 内容 |
| --- | --- |
| `util.js` | 种子随机数、调色板、日期 |
| `draw.js` | 50 余种矢量物件 + 5 个场景主题 |
| `scene.js` | 程序化关卡生成与差异挑选 |
| `round.js` | 单局逻辑：计时、判定、连击、提示、同步缩放、特效、渲染 |
| `meta.js` | 商店、签到、每日任务、成就、结算规则 |
| `puzzle.js` | 章节拼图绘制 |
| `store.js` | 存档（存储方式由平台注入） |
| `net.js` | 排行榜客户端（网络请求由平台注入） |
| `audio.js` | WebAudio 合成音效与背景音乐 |

各平台各自实现：网页版是 `platform-web.js`、`game.js`、`ui.js`（DOM 界面）；小游戏是 `platform.js`、`kit.js`、`app.js`（Canvas 界面）。

## 游戏特色

- 关卡由**程序生成、数量无限**，同一关卡号永远是同一张图；难度随关卡递增
- 8 种差异类型：消失/出现、换色、局部换色、大小、镜像、旋转、细节增减、形状变化
- 双指捏合 / 滚轮 / 按钮放大，**两幅图同步缩放和拖动**
- 连击、星级评价、粒子特效、合成音效和音乐、震动反馈
- 拼图图鉴（每关一块碎片，可回顾并重玩任意关卡）、每日任务、7 日签到、商店、12 个成就、每日挑战
- **在线排行榜**：闯关榜 / 星星榜 / 今日挑战榜，可修改昵称
- 无广告、无内购
