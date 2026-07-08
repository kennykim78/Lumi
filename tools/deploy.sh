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

echo "→ uploading via tar over SSH"
$SSH "mkdir -p $DEPLOY_DIR"
tar czf - -C ._deploy . | $SSH "tar xzf - -C $DEPLOY_DIR"

echo "→ applying DB migrations (idempotent)"
$SSH "sh $DEPLOY_DIR/sql/apply-migrations.sh"

rm -rf ._deploy
echo "✓ deploy done → https://$SSH_HOST/lumi/"
