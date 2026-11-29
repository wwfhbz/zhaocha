#!/usr/bin/env bash
# 找茬大冒险 · 备份排行榜数据（每日由 cron 自动执行，也可手动：sudo zhaocha-backup）
# 恢复方法见 deploy/README.md
set -euo pipefail
DATA_FILE="${DATA_FILE:-/var/lib/zhaocha/db.json}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/zhaocha}"
KEEP_DAYS="${KEEP_DAYS:-30}"

if [[ ! -f "$DATA_FILE" ]]; then echo "还没有数据文件 $DATA_FILE，跳过"; exit 0; fi
umask 077
install -d -m 700 "$BACKUP_DIR"
out="$BACKUP_DIR/db-$(date +%Y%m%d-%H%M%S).json.gz"
# 服务端用“写临时文件再重命名”的方式保存，直接复制即可得到完整快照
gzip -c "$DATA_FILE" > "$out.tmp"
gzip -t "$out.tmp"
mv "$out.tmp" "$out"
find "$BACKUP_DIR" -name 'db-*.json.gz' -type f -mtime +"$KEEP_DAYS" -delete
echo "$out"
