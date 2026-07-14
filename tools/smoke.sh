#!/bin/sh
# LUMI — 프로덕션 백엔드 스모크(읽기 위주 · 무해). deploy.sh 말미와 CI 헬스체크가 **같은 스크립트**를 쓴다.
#
# 왜 필요한가(2026-07-14 장애): 서버 ~/www 가 로테이션되며 api/config.local.php 가 유실 →
#   전 API 가 500(방 생성·저장·리포트 전면 중단)인데 **아무도 몰랐다**. 프론트(Vercel)는 멀쩡히
#   떠 있어 겉보기 정상이었기 때문. 배포 직후와 주기적으로 실제 200 을 확인한다.
#
# 사용: sh tools/smoke.sh [BASE_URL]
#   BASE_URL 기본값 = https://wemeetshop.mycafe24.com/lumi
# 종료코드: 0 = 전부 통과, 1 = 하나라도 실패(호출부가 배포 중단/알림에 사용)
set -eu

BASE="${1:-https://wemeetshop.mycafe24.com/lumi}"
API="$BASE/api"
FAIL=0

pass() { echo "  ✓ $1"; }
fail() { echo "  ✗ $1"; FAIL=1; }

# 1) 콘텐츠 서빙(DB 불필요) — 여기서 죽으면 정적 배포 자체가 깨진 것.
code=$(curl -s -o /dev/null -w '%{http_code}' "$API/content.php?locale=ko&domain=fortune" || echo 000)
[ "$code" = "200" ] && pass "content.php 200" || fail "content.php → $code (expected 200)"

# 2) ★ DB 경로(config + 커넥션 + 스키마) — config 유실/스키마 드리프트를 여기서 잡는다.
#    kind=pair 로 만들어 TTL cron 이 정리(파티 목록 오염 없음). 응답에 roomId·code 가 있어야 통과.
body=$(curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"kind":"pair","birth":"1990-01-01","nickname":"smoke"}' \
  "$API/room.php?action=create" || echo '')
case "$body" in
  *'"roomId"'*'"code"'*) pass "room.php create 200 (DB·config·schema OK)" ;;
  *'config_missing'*)    fail "room.php → config_missing — ~/lumi_config/config.local.php 부재!" ;;
  *)                     fail "room.php create 실패 → ${body:-<empty>}" ;;
esac

[ "$FAIL" = "0" ] && echo "✓ smoke OK ($BASE)" || echo "✗ smoke FAILED ($BASE)"
exit "$FAIL"
