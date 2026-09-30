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

# 3) ★★**브라우저가 그 200 을 쓸 수 있나** — CORS(2026-09-02 · 지시 0148 조건 1).
#    왜 생겼나: 위 두 검사는 **Origin 없이** 부른다(curl). 그래서 `Access-Control-Allow-Origin` 이
#    한 번도 안 나가는 동안에도 **15분마다 초록**이었다 — 그 사이 Vercel 프론트는 방 생성·저장·
#    리포트가 **전부** 죽어 있었고 Kenny 가 화면으로 발견했다.
#    ★**서버가 답한다 ≠ 브라우저가 쓸 수 있다.** 이 검사가 그 둘을 가른다.
#    ⚠️ 이 검사가 보는 것은 **헤더 한 줄**이다(실제 fetch·프리플라이트 캐시·쿠키는 안 본다).
ORIGIN="${LUMI_WEB_ORIGIN:-https://lumi-three-pi.vercel.app}"
hdr=$(curl -s -i -X OPTIONS -H "Origin: $ORIGIN" -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type' "$API/room.php" 2>/dev/null | tr -d '\r')
case "$hdr" in
  *"Access-Control-Allow-Origin: $ORIGIN"*) pass "CORS preflight → ACAO ($ORIGIN)" ;;
  *"Access-Control-Allow-Origin"*)          fail "CORS ACAO 가 다른 Origin 을 돌려준다 — 화이트리스트 확인" ;;
  *)  fail "CORS ACAO 없음 — 브라우저에서 **전 api 가 차단**된다(서버 config 의 cors_allowed_origins 확인)" ;;
esac

# 4) ★안내(판정 아님) — 정본이 배포됐나 = **임시 CORS 파일을 지울 때가 됐나**(0152 조건 2ⓑ).
#    ⚠️★**이 줄은 FAIL 을 만들지 않는다** — 두 상태 다 정상이다(정본 전엔 임시가 CORS 를 든다).
#    ⚠️★**임시 파일의 존재는 여기서 원리적으로 못 본다**: `.htaccess` 가 `config.local.php` 라는
#      **이름**을 막아 **부재에도 403** 이다(실측 2026-09-02 — 서버에 없는 `config.local.example.php`
#      도 403). ⇒ 이 줄이 보는 것은 **방아쇠(정본 도착)**이고, **치웠는지는 `npm run deploy` 의
#      사후 점검(SSH)만 본다.** 보는 것과 못 보는 것을 같이 적는다.
canon=$(curl -s -o /dev/null -w '%{http_code}' "$API/config_path.php" || echo 000)
if [ "$canon" != "404" ] && [ "$canon" != "000" ]; then
  echo "  ⚠ 정본(api/config_path.php)이 서버에 있다 → 임시 CORS 파일을 지울 때다:"
  echo "      ssh … 'mv ~/www/lumi/api/config.local.php ~/lumi_config/tmp-<날짜>.php'  (그 뒤 이 스모크 3줄 재확인)"
else
  echo "  · 정본 미배포(config_path.php → $canon) — 임시 CORS 파일이 헤더를 들고 있다(정상)"
fi

[ "$FAIL" = "0" ] && echo "✓ smoke OK ($BASE)" || echo "✗ smoke FAILED ($BASE)"
exit "$FAIL"
