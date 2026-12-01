#!/usr/bin/env bash
# =============================================================================
# 找茬大冒险 · 云服务器一键部署脚本
#
# 支持：Ubuntu 20.04+ / Debian 11+ / CentOS Stream 8+ / Rocky / AlmaLinux /
#       Alibaba Cloud Linux 3 / OpenCloudOS（x86_64 与 arm64）
#
# 用法（在服务器上以 root 运行）：
#   有域名（推荐，自动申请 HTTPS 证书）：
#     sudo DOMAIN=game.example.com EMAIL=you@example.com bash deploy/install.sh
#   没有域名（仅 HTTP + IP 访问，适合先测试网页版）：
#     sudo bash deploy/install.sh
#
# 可选环境变量：
#   REPO        代码仓库地址（默认 https://github.com/wwfhbz/zhaocha.git）
#   BRANCH      分支（默认 main）
#   SRC         使用本地代码目录而不是 git clone（默认：脚本所在仓库）
#   PORT        Node 服务端口，只监听 127.0.0.1（默认 8080）
#   NODE_MIRROR 自动 / official / npmmirror（国内服务器自动使用 npmmirror）
#   SKIP_SSL=1  有域名但暂不申请证书（例如域名还没解析好）
#
# 脚本可以重复执行：已安装的部分会跳过或更新，数据不会丢失。
# =============================================================================
set -Eeuo pipefail

DOMAIN="${DOMAIN:-}"
EMAIL="${EMAIL:-}"
REPO="${REPO:-https://github.com/wwfhbz/zhaocha.git}"
BRANCH="${BRANCH:-main}"
PORT="${PORT:-8080}"
NODE_MIRROR="${NODE_MIRROR:-auto}"
SKIP_SSL="${SKIP_SSL:-0}"
NODE_MAJOR=20

APP_USER=zhaocha
APP_DIR=/opt/zhaocha
DATA_DIR=/var/lib/zhaocha
BACKUP_DIR=/var/backups/zhaocha
ENV_FILE=/etc/zhaocha.env
NGINX_CONF_DIR=/etc/nginx
ACME_ROOT=/var/www/letsencrypt
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${SRC:-}"

c_green=$'\e[32m'; c_yellow=$'\e[33m'; c_red=$'\e[31m'; c_bold=$'\e[1m'; c_off=$'\e[0m'
step() { echo; echo "${c_bold}${c_green}==> $*${c_off}"; }
info() { echo "    $*"; }
warn() { echo "${c_yellow}[注意] $*${c_off}"; }
die()  { echo "${c_red}[错误] $*${c_off}" >&2; exit 1; }
trap 'die "第 $LINENO 行执行失败：$BASH_COMMAND"' ERR

# 用 sed 替换模板中的 __KEY__ 占位符：render 模板 输出 KEY=值 ...
render() {
  local tpl="$1" out="$2"; shift 2
  local expr=() kv key val
  for kv in "$@"; do
    key="${kv%%=*}"; val="${kv#*=}"
    val="${val//\\/\\\\}"; val="${val//|/\\|}"; val="${val//&/\\&}"
    expr+=(-e "s|__${key}__|${val}|g")
  done
  sed "${expr[@]}" "$tpl" > "$out.tmp"
  if grep -q '__[A-Z_]*__' "$out.tmp"; then rm -f "$out.tmp"; die "模板 $tpl 有未替换的占位符"; fi
  mv "$out.tmp" "$out"
}

# ---------------------------------------------------------------------------
preflight() {
  step "检查环境"
  [[ $EUID -eq 0 ]] || die "请用 root 运行：sudo bash deploy/install.sh"
  [[ -r /etc/os-release ]] || die "无法识别操作系统"
  # shellcheck disable=SC1091
  . /etc/os-release
  if command -v apt-get >/dev/null; then PKG=apt
  elif command -v dnf >/dev/null; then PKG=dnf
  elif command -v yum >/dev/null; then PKG=yum
  else die "不支持的系统：$PRETTY_NAME（需要 apt / dnf / yum）"; fi
  case "$(uname -m)" in
    x86_64|amd64) ARCH=x64 ;;
    aarch64|arm64) ARCH=arm64 ;;
    *) die "不支持的 CPU 架构：$(uname -m)" ;;
  esac
  if [[ -n "$DOMAIN" ]]; then
    [[ "$DOMAIN" =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || die "DOMAIN 格式不正确：$DOMAIN"
    [[ "$SKIP_SSL" == 1 || -n "$EMAIL" ]] || die "申请 HTTPS 证书需要 EMAIL（用于证书到期提醒），例如 EMAIL=you@example.com"
  fi
  [[ "$PORT" =~ ^[0-9]+$ ]] || die "PORT 必须是数字"
  info "系统：$PRETTY_NAME（$ARCH，包管理器 $PKG）"
  info "域名：${DOMAIN:-（未设置，使用 IP + HTTP）}"
}

install_packages() {
  step "安装系统软件包（nginx、git、curl 等）"
  if [[ $PKG == apt ]]; then
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -qq
    apt-get install -y -qq nginx git curl ca-certificates xz-utils tar gzip cron >/dev/null
    if [[ -n "$DOMAIN" && "$SKIP_SSL" != 1 ]]; then apt-get install -y -qq certbot >/dev/null; fi
  else
    $PKG install -y -q nginx git curl ca-certificates xz tar gzip cronie >/dev/null
    if [[ -n "$DOMAIN" && "$SKIP_SSL" != 1 ]] && ! command -v certbot >/dev/null; then
      $PKG install -y -q certbot >/dev/null 2>&1 || { $PKG install -y -q epel-release >/dev/null 2>&1 || true; $PKG install -y -q certbot >/dev/null; }
    fi
    systemctl enable --now crond >/dev/null 2>&1 || true
  fi
  systemctl enable nginx >/dev/null 2>&1
}

install_node() {
  step "安装 Node.js ${NODE_MAJOR}"
  if command -v node >/dev/null; then
    local cur; cur="$(node -p 'process.versions.node.split(".")[0]')"
    if (( cur >= 18 )); then info "已安装 Node.js $(node -v)，跳过"; NODE_BIN="$(command -v node)"; return; fi
    warn "现有 Node.js $(node -v) 版本过低，将安装 v${NODE_MAJOR}"
  fi
  local base
  if [[ "$NODE_MIRROR" == official ]]; then base=https://nodejs.org/dist
  elif [[ "$NODE_MIRROR" == npmmirror ]]; then base=https://registry.npmmirror.com/-/binary/node
  elif curl -fsS -m 6 -o /dev/null https://nodejs.org/dist/index.json; then base=https://nodejs.org/dist
  else base=https://registry.npmmirror.com/-/binary/node; info "nodejs.org 访问较慢，改用国内镜像 npmmirror"; fi
  local tmp; tmp="$(mktemp -d)"
  curl -fsSL "$base/latest-v${NODE_MAJOR}.x/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
  local file; file="$(grep -oE "node-v[0-9.]+-linux-${ARCH}\.tar\.xz" "$tmp/SHASUMS256.txt" | head -1)"
  [[ -n "$file" ]] || die "找不到 Node.js 安装包"
  info "下载 $file"
  curl -fsSL "$base/latest-v${NODE_MAJOR}.x/$file" -o "$tmp/$file"
  (cd "$tmp" && grep " $file\$" SHASUMS256.txt | sha256sum -c --quiet -) || die "Node.js 安装包校验失败"
  rm -rf /usr/local/lib/nodejs && mkdir -p /usr/local/lib/nodejs
  tar -xJf "$tmp/$file" -C /usr/local/lib/nodejs --strip-components=1
  ln -sf /usr/local/lib/nodejs/bin/node /usr/local/bin/node
  ln -sf /usr/local/lib/nodejs/bin/npm /usr/local/bin/npm
  rm -rf "$tmp"
  NODE_BIN=/usr/local/bin/node
  info "已安装 $($NODE_BIN -v)"
}

deploy_code() {
  step "部署游戏代码到 $APP_DIR"
  if [[ -z "$SRC" && -f "$SCRIPT_DIR/../server/server.js" ]]; then SRC="$(cd "$SCRIPT_DIR/.." && pwd)"; fi
  if [[ -d "$APP_DIR/.git" ]]; then
    info "已存在 git 仓库，拉取最新代码（$BRANCH）"
    git -C "$APP_DIR" fetch -q origin "$BRANCH"
    git -C "$APP_DIR" checkout -q "$BRANCH"
    git -C "$APP_DIR" merge -q --ff-only "origin/$BRANCH"
  elif [[ -n "$SRC" && "$SRC" != "$APP_DIR" ]]; then
    info "从本地目录复制：$SRC"
    mkdir -p "$APP_DIR"
    tar -C "$SRC" --exclude=./server/data --exclude=./node_modules -cf - . | tar -C "$APP_DIR" -xf -
  elif [[ "$SRC" == "$APP_DIR" ]]; then
    info "代码已在 $APP_DIR"
  else
    info "克隆 $REPO"
    git clone -q --depth 1 -b "$BRANCH" "$REPO" "$APP_DIR"
  fi
  [[ -f "$APP_DIR/server/server.js" ]] || die "$APP_DIR 中没有找到 server/server.js"
  chown -R root:root "$APP_DIR"
  chmod -R u=rwX,go=rX "$APP_DIR"
  "$NODE_BIN" --check "$APP_DIR/server/server.js"
}

setup_service() {
  step "配置后台服务（systemd）"
  id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --no-create-home --home-dir "$DATA_DIR" --shell /usr/sbin/nologin "$APP_USER"
  install -d -m 700 -o "$APP_USER" -g "$APP_USER" "$DATA_DIR"
  install -d -m 700 "$BACKUP_DIR"
  # 迁移：如果以前用 npm start 运行过，把旧数据搬过来
  if [[ ! -f "$DATA_DIR/db.json" && -f "$APP_DIR/server/data/db.json" ]]; then
    install -m 600 -o "$APP_USER" -g "$APP_USER" "$APP_DIR/server/data/db.json" "$DATA_DIR/db.json"
    info "已迁移旧数据 server/data/db.json"
  fi
  if [[ ! -f "$ENV_FILE" ]]; then
    cat > "$ENV_FILE" <<EOF
# 找茬大冒险 服务配置（修改后执行 systemctl restart zhaocha）
PORT=$PORT
HOST=127.0.0.1
DATA_FILE=$DATA_DIR/db.json
STATIC_DIR=$APP_DIR
TRUST_PROXY=1
CORS_ORIGINS=*
TZ_OFFSET_MIN=480
# SECRET 留空时自动生成并保存在数据文件中；如需固定可在此设置（修改会使已有玩家令牌失效）
#SECRET=
# 微信小游戏：填写后启用微信登录和昵称内容安全检测（公众平台 → 开发管理 → 开发设置）
#WX_APPID=
#WX_SECRET=
EOF
    chmod 600 "$ENV_FILE"
    info "已生成 $ENV_FILE"
  else
    sed -i "s/^PORT=.*/PORT=$PORT/" "$ENV_FILE"
    info "保留已有 $ENV_FILE"
  fi
  render "$APP_DIR/deploy/zhaocha.service" /etc/systemd/system/zhaocha.service \
    APP_USER="$APP_USER" APP_DIR="$APP_DIR" DATA_DIR="$DATA_DIR" NODE="$NODE_BIN"
  systemctl daemon-reload
  systemctl enable zhaocha >/dev/null 2>&1
  systemctl restart zhaocha
  for _ in $(seq 1 20); do
    if curl -fsS -m 2 "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1; then info "服务已启动：$(curl -fsS "http://127.0.0.1:$PORT/api/health")"; return; fi
    sleep 0.5
  done
  journalctl -u zhaocha -n 30 --no-pager || true
  die "服务没有正常启动，请查看上面的日志"
}

nginx_apply() {
  # 写入站点配置并校验，失败则恢复原配置
  local mode="$1" site="$NGINX_CONF_DIR/conf.d/zhaocha.conf"
  [[ -f "$site" ]] && cp "$site" "$site.bak"
  render "$APP_DIR/deploy/nginx/common.conf" "$NGINX_CONF_DIR/zhaocha-common.conf" APP_DIR="$APP_DIR"
  if [[ "$mode" == https ]]; then
    render "$APP_DIR/deploy/nginx/zhaocha-https.conf" "$site" DOMAIN="$DOMAIN" PORT="$PORT" NGINX_CONF_DIR="$NGINX_CONF_DIR"
  elif [[ -n "$DOMAIN" ]]; then
    render "$APP_DIR/deploy/nginx/zhaocha-http.conf" "$site" SERVER_NAME="$DOMAIN" DEFAULT="" PORT="$PORT" NGINX_CONF_DIR="$NGINX_CONF_DIR"
  else
    render "$APP_DIR/deploy/nginx/zhaocha-http.conf" "$site" SERVER_NAME="_" DEFAULT="default_server" PORT="$PORT" NGINX_CONF_DIR="$NGINX_CONF_DIR"
    # 没有域名时由本站点作为默认站点，停用系统自带的默认站点
    rm -f /etc/nginx/sites-enabled/default
    if grep -qs 'default_server' "$NGINX_CONF_DIR/nginx.conf"; then
      sed -i.zhaocha-bak -E '/^\s*listen\s+(\[::\]:)?80\s+default_server/s/default_server//' "$NGINX_CONF_DIR/nginx.conf"
    fi
  fi
  # 不少云服务器默认关闭 IPv6，此时去掉 [::] 监听，否则 Nginx 无法启动
  if [[ ! -s /proc/net/if_inet6 ]]; then sed -i '/listen \[::\]/d' "$site"; fi
  if ! nginx -t 2>/tmp/zhaocha-nginx-test.log; then
    cat /tmp/zhaocha-nginx-test.log
    if [[ -f "$site.bak" ]]; then mv "$site.bak" "$site"; else rm -f "$site"; fi
    die "Nginx 配置校验失败，已恢复原配置"
  fi
  rm -f "$site.bak"
  systemctl reload nginx 2>/dev/null || systemctl restart nginx
}

setup_nginx() {
  step "配置 Nginx"
  install -d -m 755 "$ACME_ROOT"
  # RHEL 系 SELinux：允许 Nginx 反向代理到本地端口、读取网站目录
  if command -v getenforce >/dev/null && [[ "$(getenforce)" == Enforcing ]]; then
    setsebool -P httpd_can_network_connect 1 || true
    chcon -R -t httpd_sys_content_t "$APP_DIR" "$ACME_ROOT" 2>/dev/null || true
  fi
  systemctl start nginx 2>/dev/null || true
  if [[ -n "$DOMAIN" && -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]]; then
    nginx_apply https; info "已使用现有证书启用 HTTPS"
  else
    nginx_apply http; info "HTTP 站点已生效"
  fi
}

setup_ssl() {
  [[ -n "$DOMAIN" && "$SKIP_SSL" != 1 ]] || return 0
  step "申请 HTTPS 证书（Let's Encrypt）"
  if [[ -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]]; then info "证书已存在，跳过申请（会自动续期）"; else
    local ip resolved
    ip="$(curl -fsS -m 5 https://api.ipify.org 2>/dev/null || curl -fsS -m 5 https://ifconfig.me 2>/dev/null || true)"
    resolved="$(getent ahostsv4 "$DOMAIN" | awk 'NR==1{print $1}' || true)"
    if [[ -n "$ip" && -n "$resolved" && "$ip" != "$resolved" ]]; then
      warn "域名 $DOMAIN 解析到 $resolved，但本机公网 IP 是 $ip。如果用了 CDN 可以忽略，否则请先修改 DNS 解析"
    elif [[ -z "$resolved" ]]; then
      die "域名 $DOMAIN 还没有解析。请先在域名服务商处添加 A 记录指向本机公网 IP${ip:+（$ip）}，或先用 SKIP_SSL=1 部署"
    fi
    certbot certonly --webroot -w "$ACME_ROOT" -d "$DOMAIN" --email "$EMAIL" --agree-tos --non-interactive --no-eff-email \
      || die "证书申请失败。请检查：1) 域名已解析到本机；2) 云服务器安全组已放行 80 端口；3) 国内服务器的域名已完成 ICP 备案"
  fi
  install -d /etc/letsencrypt/renewal-hooks/deploy
  cat > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh <<'EOF'
#!/bin/sh
systemctl reload nginx
EOF
  chmod 755 /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
  # certbot 自带定时续期；个别系统没有时补一个
  if ! systemctl list-timers 2>/dev/null | grep -q certbot && [[ ! -f /etc/cron.d/certbot ]]; then
    echo "23 3,15 * * * root certbot renew -q" > /etc/cron.d/zhaocha-certbot
  fi
  nginx_apply https
  info "HTTPS 已启用，证书会自动续期"
}

setup_firewall() {
  step "配置防火墙"
  if command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q "Status: active"; then
    ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; info "ufw 已放行 80/443"
  elif systemctl is-active --quiet firewalld 2>/dev/null; then
    firewall-cmd -q --permanent --add-service=http --add-service=https; firewall-cmd -q --reload; info "firewalld 已放行 80/443"
  else
    info "系统防火墙未启用，跳过"
  fi
  warn "别忘了在云服务商控制台的「安全组」里放行 TCP 80 和 443 端口"
}

setup_backup() {
  step "配置每日数据备份"
  install -m 755 "$APP_DIR/deploy/backup.sh" /usr/local/bin/zhaocha-backup
  install -m 755 "$APP_DIR/deploy/update.sh" /usr/local/bin/zhaocha-update
  echo "17 4 * * * root /usr/local/bin/zhaocha-backup >/dev/null 2>&1" > /etc/cron.d/zhaocha-backup
  chmod 644 /etc/cron.d/zhaocha-backup
  info "每天 04:17 备份到 $BACKUP_DIR（保留 30 天）"
}

summary() {
  local url scheme="http" host
  if [[ -n "$DOMAIN" && -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]]; then scheme=https; fi
  host="${DOMAIN:-$(curl -fsS -m 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')}"
  url="$scheme://$host"
  step "完成 🎉"
  cat <<EOF
    网页版：      $url/
    健康检查：    $url/api/health
    服务状态：    systemctl status zhaocha     日志：journalctl -u zhaocha -f
    更新版本：    sudo zhaocha-update
    手动备份：    sudo zhaocha-backup
    配置文件：    $ENV_FILE       数据：$DATA_DIR/db.json

EOF
  if [[ $scheme == https ]]; then
    cat <<EOF
    ${c_bold}微信小游戏接入：${c_off}
      1. minigame/js/config.js 中填写：  api: '$url',
      2. 微信公众平台 → 开发管理 → 开发设置 → 服务器域名 → request 合法域名 添加：$url
EOF
  else
    warn "当前为 HTTP。微信小游戏要求 HTTPS：解析好域名后执行  sudo DOMAIN=你的域名 EMAIL=你的邮箱 bash $APP_DIR/deploy/install.sh"
  fi
}

main() {
  preflight
  install_packages
  install_node
  deploy_code
  setup_service
  setup_nginx
  setup_ssl
  setup_firewall
  setup_backup
  summary
}

main "$@"
