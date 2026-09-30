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
#       싣기 전에 tools/deploy-precheck.sh(SSH 없음)가 싣는 경로의 커밋 안 된 변경을 막는다(0326 §3-④).
#
# 키: 기본 ~/.ssh/wemeetshop_key_20260930.pem (2026-09-30 재발급 · 옛 cafe24_hevoca.pem 만료 · edurun 과 동일).
#     LUMI_SSH_KEY 로 override 가능. ⛔키 파일은 저장소에 두지 않는다(.git/info/exclude `*.pem`).
set -eu

KEY="${LUMI_SSH_KEY:-$HOME/.ssh/wemeetshop_key_20260930.pem}"
SSH_HOST=wemeetshop.mycafe24.com
SSH_USER=wemeetshop
SSH_PORT=22
DEPLOY_DIR=www/lumi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# ── 사전검사(0326 §3-④ · SSH 없음): 싣는 경로 작업 트리 변경이 있으면 여기서 중단 · 서버판 주면 폴더별 수 ──
#   ★싣는 목록의 단일 원천 = **아래 staging 의 cp·rm·find 줄 그 자체**다 — 사전검사가 이 파일의 그 줄을 읽는다
#   (tools/deny-guard.test.mjs deploySurface 와 같은 문법). ⛔그 줄을 변수로 바꾸지 마라 — 두 파서가 다 못 읽는다.
echo "→ pre-check: 싣는 경로 작업 트리(서버판 = LUMI_SERVER_REV · 비면 목록 생략)"
sh "$ROOT/tools/deploy-precheck.sh" "${LUMI_SERVER_REV:-}"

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

# ── ★★배포는 **두 줄 세트**다 — 임시 CORS 파일을 지웠나 (2026-09-02 · 지시 0152 조건 2ⓐ) ──
# 왜: 2026-09-02 에 `api/cors.php` 의 config 경로 사본이 실제 config 를 못 찾아 CORS 가 죽었고,
#   급한 대로 서버에 **임시 파일**(`api/config.local.php` · CORS 키만)을 놓아 뚫었다.
#   정본(`api/config_path.php`)이 배포되면 그 임시는 **불필요를 넘어 위험**해진다 —
#   ★**임시가 남으면 다음 사람은 「여기가 정본」이라고 읽는다**(`_to_delete` 에서 이미 겪었다).
# ⚠️★**지우지는 않는다** — 되돌릴 수 없는 일을 배포 러너에 엮지 않는다(0104 규율).
#   ★**여기서만 볼 수 있다**: 웹으로는 `.htaccess` 가 그 이름을 **부재에도 403** 으로 막아
#   존재를 못 가른다(실측 2026-09-02: `config.local.example.php` 도 없는데 403). SSH 만 실물을 본다.
echo "→ post-deploy check: 임시 CORS 파일"
CANON_ON_SERVER=$($SSH "[ -f $DEPLOY_DIR/api/config_path.php ] && echo yes || echo no")
SHIM_ON_SERVER=$($SSH "[ -f $DEPLOY_DIR/api/config.local.php ] && echo yes || echo no")
if [ "$CANON_ON_SERVER" = "yes" ] && [ "$SHIM_ON_SERVER" = "yes" ]; then
  echo "  ⚠️  정본(api/config_path.php)이 올라갔는데 **임시 파일이 아직 있다**."
  echo "      이제 cors.php 가 스스로 ~/lumi_config 를 찾는다 — 임시는 옮겨라:"
  echo "        ssh -i $KEY $SSH_USER@$SSH_HOST 'mv ~/www/lumi/api/config.local.php ~/lumi_config/tmp-<날짜>.php'"
  echo "        sh tools/smoke.sh          # 세 줄 다 ✓ 여야 한다"
elif [ "$CANON_ON_SERVER" = "yes" ]; then
  echo "  ✓ 정본만 있다(임시 없음) — 이 항목은 끝났다. 이 블록은 지워도 된다."
else
  echo "  · 정본 미배포 — 임시 파일이 CORS 를 들고 있다(정상). 정본이 올라가면 이 자리가 알려 준다."
fi

# ── 사후 스모크: 실제 200 을 확인해야 "배포 완료"다(겉보기 정상 방지) ───────────
echo "→ smoke"
sh "$ROOT/tools/smoke.sh" "https://$SSH_HOST/lumi"

echo "✓ deploy done → https://$SSH_HOST/lumi/"
