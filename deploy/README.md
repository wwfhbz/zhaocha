# 云服务器部署指南

一条命令把「网页版 + 排行榜服务」部署到云服务器，并自动配置 Nginx、HTTPS 证书、开机自启、每日备份。

```
 玩家浏览器 / 微信小游戏
          │ HTTPS 443
          ▼
 ┌──────────────── Nginx ────────────────┐
 │  静态文件（网页版） ← /opt/zhaocha       │
 │  /api/*  → 反向代理 + 限流              │
 └───────────────────┬───────────────────┘
                     ▼ 127.0.0.1:8080（不对外暴露）
            Node.js 排行榜服务（systemd 守护）
                     │
            /var/lib/zhaocha/db.json  ──每日备份──▶ /var/backups/zhaocha/
```

## 一、准备工作

1. **购买云服务器**：阿里云 ECS / 腾讯云 CVM / 轻量应用服务器均可，1 核 1G 足够起步。
   系统选 **Ubuntu 22.04/24.04**（推荐）、Debian 12、Alibaba Cloud Linux 3、Rocky/AlmaLinux 9 之一。
2. **安全组放行端口**：在云服务商控制台的「安全组 / 防火墙」规则里放行 **TCP 80** 和 **TCP 443**（入方向）。
3. **域名**（微信小游戏必须要有）：
   - 在域名服务商处添加一条 **A 记录**，例如 `game.example.com` → 服务器公网 IP。
   - ⚠️ **服务器在中国大陆时，域名必须先完成 ICP 备案**，否则 80/443 端口会被云服务商拦截，证书也申请不下来。
     暂时没有备案的话，可以先选中国香港或海外地域的服务器。

## 二、一键部署

用 SSH 登录服务器，然后执行：

```bash
# 1. 下载代码
sudo apt-get install -y git || sudo dnf install -y git
git clone https://github.com/wwfhbz/zhaocha.git
cd zhaocha

# 2a. 有域名（推荐）：自动申请 Let's Encrypt 证书并启用 HTTPS
sudo DOMAIN=game.example.com EMAIL=you@example.com bash deploy/install.sh

# 2b. 暂时没有域名：先用 IP + HTTP 部署网页版（小游戏还不能连）
sudo bash deploy/install.sh
```

> 服务器访问 GitHub 很慢时：可以在本地下载代码压缩包，用 `scp` 上传到服务器解压后再执行第 2 步，脚本会直接使用本地代码。

脚本会依次完成：

| 步骤 | 内容 |
| --- | --- |
| 安装软件 | Nginx、git、curl、certbot；Node.js 20（官方源访问不了时自动改用国内 npmmirror 镜像，并校验 SHA256） |
| 部署代码 | 复制到 `/opt/zhaocha`（root 所有、服务进程只读） |
| 后台服务 | 创建专用系统用户 `zhaocha`，安装 systemd 服务 `zhaocha`（开机自启、崩溃自动重启、只允许写数据目录） |
| Nginx | 静态文件由 Nginx 直接提供（开启 gzip）；`/api/` 反向代理并限流；屏蔽源码、配置等目录；HTTP 自动跳转 HTTPS；开启 HSTS 和 HTTP/2 |
| HTTPS | Let's Encrypt 证书，自动续期，续期后自动重载 Nginx |
| 防火墙 | 系统里启用了 ufw / firewalld 时自动放行 80/443 |
| 备份 | 每天 04:17 自动备份排行榜数据，保留 30 天 |

部署完成后屏幕上会显示访问地址和小游戏需要填写的服务器地址。脚本**可以重复执行**：比如先用 IP 部署，等域名备案、解析好之后再带上 `DOMAIN=` 执行一次即可升级到 HTTPS，数据不会丢失。

### 可选参数

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DOMAIN` | 空 | 域名；留空则以 IP + HTTP 方式部署 |
| `EMAIL` | 空 | 证书到期提醒邮箱（有 `DOMAIN` 时必填） |
| `PORT` | 8080 | Node 服务端口（只监听 127.0.0.1） |
| `BRANCH` | main | 部署的分支 |
| `NODE_MIRROR` | auto | `official` / `npmmirror`：强制指定 Node.js 下载源 |
| `SKIP_SSL` | 0 | 设为 1：有域名但暂不申请证书（例如解析还没生效） |

## 三、接入微信小游戏

1. **开启微信登录与内容安全检测**：在公众平台「开发管理 → 开发设置」找到 AppID 和 AppSecret，写入服务器配置后重启服务：
   ```bash
   sudo nano /etc/zhaocha.env          # 填写（去掉行首的 #）：WX_APPID=wx…  和  WX_SECRET=…
   sudo systemctl restart zhaocha
   curl https://game.example.com/api/health   # 返回 "wx":true 表示已启用
   ```
   - AppSecret 相当于小游戏的密码，只能放在服务器上，**不要**写进小游戏代码或提交到 git；`/etc/zhaocha.env` 的权限已设为仅 root 可读。
   - 如果在公众平台开启了「IP 白名单」，需要把服务器公网 IP 加进去，否则获取 access_token 会失败（昵称修改会提示「内容安全检测暂时不可用」）。
   - 启用后，排行榜上的自定义昵称都经过微信内容安全检测；网页版玩家在此模式下只显示默认昵称。
2. 修改 `minigame/js/config.js`：
   ```js
   module.exports = { api: 'https://game.example.com' };
   ```
3. 登录[微信公众平台](https://mp.weixin.qq.com/) → 开发管理 → 开发设置 → **服务器域名** → 「request 合法域名」中添加 `https://game.example.com`。
4. 在微信开发者工具中重新编译、预览。

## 四、日常运维

| 操作 | 命令 |
| --- | --- |
| 查看服务状态 | `systemctl status zhaocha` |
| 查看实时日志 | `journalctl -u zhaocha -f` |
| 重启服务 | `sudo systemctl restart zhaocha` |
| **更新到最新版本** | `sudo zhaocha-update` |
| 手动备份 | `sudo zhaocha-backup` |
| 修改服务配置 | 编辑 `/etc/zhaocha.env`，然后重启服务 |
| 检查证书续期 | `sudo certbot renew --dry-run` |
| Nginx 日志 | `/var/log/nginx/access.log`、`error.log` |

**更新流程**（`zhaocha-update`）：先备份数据 → 拉取最新代码 → 语法检查 → 重启 → 健康检查。任何一步失败都会**自动回滚**到更新前的版本。

### 从备份恢复数据

```bash
ls /var/backups/zhaocha/                      # 选择要恢复的备份
sudo systemctl stop zhaocha
sudo sh -c 'gunzip -c /var/backups/zhaocha/db-20260101-041700.json.gz > /var/lib/zhaocha/db.json'
sudo chown zhaocha:zhaocha /var/lib/zhaocha/db.json && sudo chmod 600 /var/lib/zhaocha/db.json
sudo systemctl start zhaocha
```

备份只保存在本机。重要数据建议再定期下载到本地，或同步到云服务商的对象存储（OSS / COS）。

## 五、常见问题

**证书申请失败**
- 用 `ping game.example.com` 确认域名已解析到本机公网 IP（新添加的解析可能需要几分钟到几十分钟才生效）；
- 确认安全组已放行 80 端口（证书验证走 80 端口）；
- 大陆服务器确认域名已备案；
- 解决后重新执行部署命令即可。也可以先用 `SKIP_SSL=1` 部署。

**打开网页显示 502 Bad Gateway**
说明 Node 服务没在运行：用 `journalctl -u zhaocha -n 50` 查看原因，再执行 `sudo systemctl restart zhaocha`。

**排行榜提示“请求过于频繁”**
Nginx 对每个 IP 的 API 请求限制为平均每秒 10 次（允许 40 次突发），服务端还有一层每 IP 每分钟约 120 次的限制，正常游戏不会触发。
如果大量玩家共用同一个出口 IP（如校园网），可以调大 `/etc/nginx/conf.d/zhaocha.conf` 中的 `rate=` 参数，然后执行 `sudo nginx -t && sudo systemctl reload nginx`。

**小游戏提示“不在以下 request 合法域名列表中”**
在微信公众平台登记服务器域名（见第三节）。开发阶段可以在开发者工具「详情 → 本地设置」中勾选「不校验合法域名」临时调试。

**服务器没有 IPv6**
脚本会自动检测，没有 IPv6 时只监听 IPv4。

## 六、另一种方式：Docker + Caddy

已经熟悉 Docker 的话，也可以用 Caddy 自动管理 HTTPS 证书：

```bash
cd zhaocha/deploy
DOMAIN=game.example.com docker compose up -d --build
```

数据保存在 Docker 卷 `zhaocha-data` 中。国内服务器拉取 Docker Hub 镜像可能需要先配置镜像加速。
（这种方式的配置文件已通过格式校验，但没有像一键脚本那样做过完整的实机测试。）

## 文件清单

| 文件 | 说明 |
| --- | --- |
| `install.sh` | 一键部署脚本 |
| `update.sh` | 更新脚本，安装为 `/usr/local/bin/zhaocha-update` |
| `backup.sh` | 备份脚本，安装为 `/usr/local/bin/zhaocha-backup` |
| `zhaocha.service` | systemd 服务模板 |
| `nginx/zhaocha-https.conf` | HTTPS 站点模板 |
| `nginx/zhaocha-http.conf` | HTTP 站点模板（申请证书前 / 仅 IP 访问） |
| `nginx/common.conf` | 站点公共配置：静态文件、API 反向代理、限流、安全响应头 |
| `docker-compose.yml`、`Caddyfile` | Docker 部署方式 |
