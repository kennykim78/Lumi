#!/bin/sh
# LUMI — 프로덕션 백엔드 스모크(읽기 위주 · 무해). deploy.sh 말미와 CI 헬스체크가 **같은 스크립트**를 쓴다.
#
# 왜 필요한가(2026-07-14 장애): 서버 ~/www 가 로테이션되며 api/config.local.php 가 유실 →
#   전 API 가 500(방 생성·저장·리포트 전면 중단)인데 **아무도 몰랐다**. 프론트(Vercel)는 멀쩡히
#   떠 있어 겉보기 정상이었기 때문. 배포 직후와 주기적으로 실제 200 을 확인한다.
#
# 사용: sh tools/smoke.sh [BASE_URL]
#   BASE_URL 기본값 = https://wemeetshop.mycafe24.com/lumi   (인자 > env LUMI_SMOKE_BASE > 이 기본값 — 0366 SM: 목 백엔드 `npm run dev` 를 상대로 돌릴 때)
#   LUMI_SMOKE_PAIR=1 sh tools/smoke.sh [BASE_URL]   → 검사 4(두 사람 방 칸)까지 돈다. 없거나 비면 검사 4 는 「생략」 한 줄(curl 0) · 1 이 아닌 값은 ✗ 「값 모름」(모르면 터진다).
#   ⚠️ health(.github/workflows/health.yml)는 env 없이 부른다 = 검사 1~3 만 친다 — 두 사람 방 칸은 health 가 안 본다(배포 확인 K8 이 LUMI_SMOKE_PAIR=1 로 친다).
# 종료코드: 0 = 전부 통과, 1 = 하나라도 실패(호출부가 배포 중단/알림에 사용)
set -eu

BASE="${1:-${LUMI_SMOKE_BASE:-https://wemeetshop.mycafe24.com/lumi}}"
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
#    ★헤더 **이름**은 대소문자를 안 가린다(RFC 9110 — HTTP/2 는 이름을 소문자로 보낸다. 글자 그대로 대면 h2 서버의 정상 ACAO 가 「없음」으로 읽힌다).
#      그래서 매칭용 소문자 사본(hdr_l · origin_l)으로 대조한다 — **사람에게 보이는 pass 문구와 실패 때 찍는 줄은 원본**. Origin 값도 같은 사본으로 비교(호스트는 대소문자 무관).
#      ⚠️ 이 줄 말고 헤더 이름을 글자로 대는 자리는 이 스크립트에 없다(검사 2·4 는 JSON 몸 — 아래 has/lacks — 이고 몸 대조는 대소문자를 그대로 둔다).
hdr_l=$(printf '%s' "$hdr" | tr 'A-Z' 'a-z')
origin_l=$(printf '%s' "$ORIGIN" | tr 'A-Z' 'a-z')
#    ★(190) 값 대조는 **전체 값 같음**이다(부분 글자 ✗): ACAO 줄의 값을 떼어(앞뒤 공백 · CR 제거) 소문자 Origin 과 통째로 비교한다 —
#      `https://<우리 호스트>.vercel.app.evil.example` 처럼 기대 Origin 뒤에 글자가 붙은 값은 「다른 Origin」 이다(호스트는 대소문자 무관 → 소문자 사본끼리).
#    ★(190) ⓕ 프리플라이트 **상태 코드**도 본다: 2xx 가 아니면 브라우저는 응답을 안 쓴다 → ✗ + 상태.
#      ⚠️ 이 검사가 보는 것은 상태 줄 · ACAO 값 한 줄뿐이다(실제 fetch · 프리플라이트 캐시 · 쿠키는 안 본다).
acao_v=$(printf '%s\n' "$hdr_l" | sed -n 's/^access-control-allow-origin:[[:space:]]*//p' | sed -n '1s/[[:space:]]*$//p')
pre_st=$(printf '%s\n' "$hdr" | sed -n '1s/^HTTP\/[0-9.]*[[:space:]]*\([0-9]*\).*/\1/p')
CORS_OK=0
case "$hdr_l" in
  *"access-control-allow-origin"*)
    if [ "$acao_v" = "$origin_l" ]; then pass "CORS preflight → ACAO ($ORIGIN)"; CORS_OK=1
    else fail "CORS ACAO 가 다른 Origin 을 돌려준다 — 화이트리스트 확인"; fi ;;
  *)  fail "CORS ACAO 없음 — 브라우저에서 **전 api 가 차단**된다(서버 config 의 cors_allowed_origins 확인)" ;;
esac
case "$pre_st" in
  2??) pass "프리플라이트 상태 $pre_st (2xx)" ;;
  *)   fail "프리플라이트 상태 ${pre_st:-?} — 2xx 가 아니면 브라우저가 막는다(CORS 응답을 못 쓴다)"; CORS_OK=0 ;;
esac
#    CORS 가 실패했으면 다음 가설을 위해 응답 헤더를 **걸러서** 찍는다: 상태 줄 · access-control-* · vary 만(set-cookie 등은 안 찍는다 — health 로그는 GitHub 에 남는다).
if [ "$CORS_OK" = "0" ]; then
  printf '%s\n' "$hdr" | grep -i -E '^(HTTP/|access-control-|vary:)' | sed 's/^/      /' || true
fi

# ★(2026-10-01 지웠다 · `0332 §3` B5 · OPEN-1 §6-b2) 여기 있던 4번째 줄 — 「정본이 배포됐나 = 임시
#   CORS 파일을 지울 때가 됐나」 안내 — 는 그 mv 가 K-006 으로 이미 끝나서(`api/config_path.php`
#   가 이제 상시 배포돼 있다) 조건이 **영구히 참**이 돼 「지울 때다」를 매번 무조건 찍고 있었다
#   (`KENNY.md` K-006 실측 · 10-01 확인). 할 일이 끝난 안내라 지웠다 — 스모크는 이제 3 줄.

# 4) ★두 사람 방(v2) 칸 — pair 로 만들어(hour · cal · day 를 싣고) get 에 칸 셋이 있나 · 둘째 합류 뒤 같은 코드 resolve = 409 room_full ·
#    같은 방 셋째 join 도 409 이고 몸이 resolve 와 같다 · party get 에는 세 키가 없다 (K-023 · 0366 SM).
#    ⚠️ 이 검사가 보는 것은 **JSON 몸의 글자**다(키 이름·값 문자열 — 파서 아님). 응답 키 순서·공백에 기대지 않으려 부분 글자만 본다.
#    방은 pair/party 로 만들어 TTL cron 이 정리한다(검사 1~3 과 같음). 출력 = 검사 이름 + 마지막 줄 N/N (하나 실패해도 끝까지 돈다 — set -e 우회: pc 는 if 안에서 부른다).
#    ★env LUMI_SMOKE_PAIR 가 정확히 '1' 일 때만 돈다(0366 §13-2 O1). 까닭 셋:
#      · 배포 전 프로덕은 resolve 도 칸 셋도 없다 → 기본으로 돌면 push 하는 순간부터 health 가 15분마다 빨강 = 거짓 장애(「프로덕션 백엔드 다운」 이슈).
#      · 배포 뒤에도 health 의 일은 「살아 있나」다 — 회당 방 둘 + 합류 하나는 하루 96 회라 검사 2 의 「파티 목록 오염 없음」과 어긋난다.
#      · 칸 셋 드리프트는 배포하는 그 손(K8: LUMI_SMOKE_PAIR=1 sh tools/smoke.sh)이 본다 — 드리프트가 생기는 순간은 배포뿐이다.
PC_N=0; PC_OK=0
pc() { # pc "이름" 판정함수 인자…  (판정함수가 0 을 돌려주면 통과)
  PC_NAME=$1; shift
  PC_N=$((PC_N + 1))
  if "$@"; then PC_OK=$((PC_OK + 1)); echo "  ✓ 두 사람 방 칸 · $PC_NAME"; else echo "  ✗ 두 사람 방 칸 · $PC_NAME"; FAIL=1; fi
}
has()      { case "$1" in *"$2"*) return 0 ;; *) return 1 ;; esac; }
lacks()    { b=$1; shift; for k in "$@"; do case "$b" in *"$k"*) return 1 ;; esac; done; return 0; }
nonempty() { for v in "$@"; do [ -n "$v" ] || return 1; done; return 0; }
same()     { [ "$1" = "$2" ]; }
jfield()   { printf '%s' "$1" | sed -n "s/.*\"$2\":\"\\([^\"]*\\)\".*/\\1/p"; }
post()     { curl -s -X POST -H 'Content-Type: application/json' -d "$2" "$API/room.php?action=$1" || echo ''; }
pair_checks() {
DAY=$(date +%Y-%m-%d)
CAL='lunar:1990-02-03:normal'
pc_b=$(post create "{\"kind\":\"pair\",\"birth\":\"1990-01-01\",\"nickname\":\"smoke-a\",\"hour\":7,\"cal\":\"$CAL\",\"day\":\"$DAY\"}")
PC_ROOM=$(jfield "$pc_b" roomId); PC_CODE=$(jfield "$pc_b" code)
pc "pair 만들기(hour · cal · day 실음) → roomId · code" nonempty "$PC_ROOM" "$PC_CODE"
pc_g=$(curl -s "$API/room.php?action=get&roomId=$PC_ROOM" || echo '')
pc "get 에 day" has "$pc_g" "\"day\":\"$DAY\""
pc "get 에 members[].hour" has "$pc_g" '"hour":7'
pc "get 에 members[].cal" has "$pc_g" "\"cal\":\"$CAL\""
pc_j=$(post join "{\"code\":\"$PC_CODE\",\"birth\":\"1991-02-02\",\"nickname\":\"smoke-b\",\"hour\":9,\"cal\":\"$CAL\"}")
pc "둘째 합류 → memberId" has "$pc_j" '"memberId"'
pc_r=$(post resolve "{\"code\":\"$PC_CODE\"}")
pc "둘째 합류 뒤 같은 코드 resolve → room_full" has "$pc_r" 'room_full'
pc_c=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d "{\"code\":\"$PC_CODE\"}" "$API/room.php?action=resolve" || echo 000)
pc "resolve 상태 409 (실제 $pc_c)" same "$pc_c" 409
pc_3=$(post join "{\"code\":\"$PC_CODE\",\"birth\":\"1992-03-03\",\"nickname\":\"smoke-c\"}")
pc "같은 방 셋째 join → room_full" has "$pc_3" 'room_full'
pc_3c=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Content-Type: application/json' -d "{\"code\":\"$PC_CODE\",\"birth\":\"1992-03-03\",\"nickname\":\"smoke-c\"}" "$API/room.php?action=join" || echo 000)
pc "셋째 join 상태 409 (실제 $pc_3c)" same "$pc_3c" 409
pc "셋째 join 몸 = resolve 몸" same "$pc_3" "$pc_r"
pt_b=$(post create '{"kind":"party","birth":"1990-01-01","nickname":"smoke-p"}')
PT_ROOM=$(jfield "$pt_b" roomId)
pc "party 만들기 → roomId" nonempty "$PT_ROOM"
pt_g=$(curl -s "$API/room.php?action=get&roomId=$PT_ROOM" || echo '')
pc "party get 에 day · hour · cal 0" lacks "$pt_g" '"day"' '"hour"' '"cal"'
echo "  두 사람 방 칸 $PC_OK/$PC_N"
}
case "${LUMI_SMOKE_PAIR:-}" in
  1)  pair_checks ;;
  '') echo "  · 두 사람 방 칸 생략 — LUMI_SMOKE_PAIR=1 일 때만(health 는 안 친다 · 배포 확인 K8 이 친다)" ;;
  *)  fail "LUMI_SMOKE_PAIR 값 모름: ${LUMI_SMOKE_PAIR}" ;;
esac

[ "$FAIL" = "0" ] && echo "✓ smoke OK ($BASE)" || echo "✗ smoke FAILED ($BASE)"
exit "$FAIL"
