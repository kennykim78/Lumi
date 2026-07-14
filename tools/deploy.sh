#!/bin/sh
# LUMI — 로컬 배포(사용자 PC → Cafe24). `npm run deploy` 로 실행.
#
# 왜 로컬인가: Cafe24 는 SSH 접속 IP 를 화이트리스트한다 → GitHub-hosted 러너(해외/동적 IP)는
# 인증은 통과해도 명령 실행이 차단(exit 5)된다. 사용자 PC 는 등록된 IP 라 SSH 가 동작하므로,
# 배포는 로컬에서 실행한다. 서버 제약(rsync·php CLI 없음)에 맞춰 tar over SSH + mysql.
#
# 동작: 백엔드(api·content·cron·index.php·.htaccess) + sql/ 를 tar 로 올리고(scp 아님·삭제 없음),
#       서버에서 sql/apply-migrations.sh(멱등 mysql < migrate.sql)를 실행한다.
#       config.local.php 는 올리지 않는다(서버 것 보존).
#
# 키: 기본 ~/.ssh/cafe24_hevoca.pem (edurun 과 동일). LUMI_SSH_KEY 로 override 가능.
set -eu

KEY="${LUMI_SSH_KEY:-$HOME/.ssh/cafe24_hevoca.pem}"
SSH_HOST=wemeetshop.mycafe24.com
SSH_USER=wemeetshop
SSH_PORT=22
DEPLOY_DIR=www/lumi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

[ -f "$KEY" ] || { echo "SSH key not found: $KEY (set LUMI_SSH_KEY)" >&2; exit 1; }

echo "→ staging backend files"
rm -rf ._deploy && mkdir -p ._deploy/sql
cp -r api content cron index.php .htaccess ._deploy/
cp sql/migrate.sql sql/apply-migrations.sh ._deploy/sql/
rm -f ._deploy/api/config.local.php ._deploy/api/config.local.example.php
find ._deploy -name '*.test.*' -delete 2>/dev/null || true

SSH="ssh -i $KEY -p $SSH_PORT -o BatchMode=yes -o StrictHostKeyChecking=accept-new $SSH_USER@$SSH_HOST"

# ── 사전 체크: 서버 config 존재 확인(2026-07-14 장애 재발 방지) ───────────────
# ~/www 로테이션으로 api/config.local.php 가 사라지면 전 API 가 500 이 된다. config 없이
# 배포하면 마이그레이션도 실패하고 서비스는 죽은 채로 남으므로, **여기서 중단**한다.
# 권장 위치 = ~/lumi_config (docroot 밖 · 로테이션 무관). db.php lumi_config_path() 후보와 동일.
echo "→ pre-check: server config"
CFG_OK=$($SSH "
  if [ -f ~/lumi_config/config.local.php ]; then echo outside;
  elif [ -f $DEPLOY_DIR/api/config.local.php ]; then echo inside;
  else echo missing; fi")
case "$CFG_OK" in
  outside) echo "  ✓ ~/lumi_config/config.local.php (docroot 밖 · 권장)" ;;
  inside)  echo "  ⚠ $DEPLOY_DIR/api/config.local.php 만 있음 — ~/www 로테이션 시 유실됩니다."
           echo "    권장: ssh … 'mkdir -p ~/lumi_config && chmod 700 ~/lumi_config &&"
           echo "           cp ~/$DEPLOY_DIR/api/config.local.php ~/lumi_config/ && chmod 600 ~/lumi_config/config.local.php'" ;;
  *)       echo "  ✗ 서버에 config.local.php 가 없습니다 — 배포를 중단합니다." >&2
           echo "    복구: ~/lumi_config/config.local.php 를 만들고 DB 접속정보를 채우세요" >&2
           echo "    (api/config.local.example.php 참고 · 서버 백업에 남아 있을 수 있음)." >&2
           exit 1 ;;
esac

echo "→ uploading via tar over SSH"
$SSH "mkdir -p $DEPLOY_DIR"
tar czf - -C ._deploy . | $SSH "tar xzf - -C $DEPLOY_DIR"

echo "→ applying DB migrations (idempotent)"
$SSH "sh $DEPLOY_DIR/sql/apply-migrations.sh"

rm -rf ._deploy

# ── 사후 스모크: 실제 200 을 확인해야 "배포 완료"다(겉보기 정상 방지) ───────────
echo "→ smoke"
sh "$ROOT/tools/smoke.sh" "https://$SSH_HOST/lumi"

echo "✓ deploy done → https://$SSH_HOST/lumi/"
