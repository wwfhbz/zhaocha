#!/usr/bin/env bash
# 找茬大冒险 · 更新到最新版本（安装后可直接运行：sudo zhaocha-update）
# 流程：备份数据 → 拉取代码 → 语法检查 → 重启服务 → 健康检查，失败自动回滚
# 注意：会丢弃 /opt/zhaocha 中对代码文件的手工修改（配置请写在 /etc/zhaocha.env）
set -Eeuo pipefail
APP_DIR="${APP_DIR:-/opt/zhaocha}"
BRANCH="${BRANCH:-main}"
ENV_FILE=/etc/zhaocha.env

[[ $EUID -eq 0 ]] || { echo "请用 root 运行：sudo zhaocha-update"; exit 1; }
[[ -d "$APP_DIR/.git" ]] || { echo "$APP_DIR 不是 git 仓库，请重新运行 deploy/install.sh"; exit 1; }
PORT="$(sed -n 's/^PORT=//p' "$ENV_FILE" 2>/dev/null | tail -1)"; PORT="${PORT:-8080}"
NODE_BIN="$(command -v node)"

healthy() {
  for _ in $(seq 1 20); do
    curl -fsS -m 2 "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && return 0
    sleep 0.5
  done
  return 1
}

cd "$APP_DIR"
echo "==> 备份数据"
/usr/local/bin/zhaocha-backup || bash "$APP_DIR/deploy/backup.sh"

echo "==> 拉取 $BRANCH 最新代码"
prev="$(git rev-parse HEAD)"
git fetch -q origin "$BRANCH"
next="$(git rev-parse "origin/$BRANCH")"
if [[ "$prev" == "$next" ]]; then echo "已是最新版本（${prev:0:7}）"; exit 0; fi
git log --oneline "$prev..$next" | sed 's/^/    /'
git checkout -q -f -B "$BRANCH" "$next"
chmod -R u=rwX,go=rX "$APP_DIR"

rollback() {
  echo "!! 更新失败，回滚到 ${prev:0:7}" >&2
  git checkout -q -f -B "$BRANCH" "$prev"
  systemctl restart zhaocha
  healthy && echo "已回滚，服务正常" >&2 || echo "回滚后服务仍异常，请查看：journalctl -u zhaocha -n 50" >&2
  exit 1
}

echo "==> 检查并重启服务"
"$NODE_BIN" --check server/server.js || rollback
systemctl restart zhaocha
healthy || { journalctl -u zhaocha -n 20 --no-pager || true; rollback; }

# 同步脚本本身和 Nginx 公共配置（站点配置的结构变化请重新运行 install.sh）
install -m 755 deploy/backup.sh /usr/local/bin/zhaocha-backup
if [[ -f /etc/nginx/zhaocha-common.conf ]]; then
  cp /etc/nginx/zhaocha-common.conf /etc/nginx/zhaocha-common.conf.bak
  sed "s|__APP_DIR__|$APP_DIR|g" deploy/nginx/common.conf > /etc/nginx/zhaocha-common.conf
  if nginx -t 2>/dev/null; then systemctl reload nginx; rm -f /etc/nginx/zhaocha-common.conf.bak
  else mv /etc/nginx/zhaocha-common.conf.bak /etc/nginx/zhaocha-common.conf; echo "!! 新的 Nginx 配置校验失败，已保留旧配置" >&2; fi
fi
echo "==> 已更新到 ${next:0:7}：$(curl -fsS "http://127.0.0.1:$PORT/api/health")"
# 最后再更新自身（避免覆盖正在执行的脚本）
install -m 755 deploy/update.sh /usr/local/bin/zhaocha-update
