#!/bin/sh
# LUMI — 배포 **사전검사**(0326 §3-④ · SSH 없이 돈다 · 단독 실행 가능 · 서버 쓰기 0).
#
# 왜: 배포 스크립트(tools/deploy.sh)는 **작업 트리**를 싣는다(cp) — 커밋 안 된 변경이 서버로 나간다
#   (0325 감독자리 1 · `sql/migrate.sql` 미커밋이 실제로 그 상태였다). 그리고 대상 수를 폴더 이름으로 세다
#   content 26 을 놓쳤다(0326 §2-5). ⇒ 싣기 **전에** 두 가지를 코드로 한다.
#
# ★싣는 목록 = **tools/deploy.sh 의 staging 줄 그 자체**(한 원천 · 손 목록 아님):
#   `cp [-r] <항목…> ._deploy/[하위]` 의 항목 전부 · `rm -f ._deploy/<경로…>` = 실은 뒤 뺌 ·
#   `find ._deploy -name '<꼴>' -delete` = 실은 뒤 빼는 이름 꼴. (tools/deny-guard.test.mjs deploySurface 와 같은 문법)
#   ★모르면 터진다: cp 항목을 하나도 못 읽으면 exit 5(빈 목록으로 「깨끗하다」를 내지 않는다).
#
#   ① 싣는 경로에 `git status --porcelain`(추적 안 된 파일 포함)이 비어 있지 않으면 **중단**(exit 3).
#   ② 서버판(인자 또는 LUMI_SERVER_REV)이 주어지면 `서버판..HEAD` 의 싣는 목록 변경 파일을 파일·폴더별 수로 찍는다
#      (실은 뒤 빼는 것은 셈에서도 뺀다 — 서버로 안 나가니까).
#
# ⚠️안 보는 것(출력에도 적는다):
#   · .gitignore 로 가려진 파일 — porcelain 이 못 본다 · cp -r 은 싣는다 ⇒ 따로 **경고로** 센다(중단은 안 한다).
#   · 서버의 실제 상태 — 서버판은 사람이 준 값이다(이 스크립트는 서버에 안 붙는다).
#   · 지운 파일 — 목록에 `D` 로 나오지만 배포는 서버에서 **안 지운다**(tar 덮어쓰기뿐).
#
# 사용: sh tools/deploy-precheck.sh [서버판 rev]      (예: 0485dc3)
#   ①′ sql/*.sql 공유 DB 린트(tools/sql-shared-db-lint.mjs · 0377 (181)) — FAIL ≥ 1 · 못 읽음 · node 없음이면 **중단**(exit 6).
#
# 종료: 0 깨끗 · 3 싣는 경로 변경 있음 · 4 서버판을 모름 · 5 배포 스크립트의 staging 줄을 못 읽음 · 6 공유 DB 린트 실패(node 없음 포함)
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
SRC="$ROOT/tools/deploy.sh"
[ -f "$SRC" ] || { echo "✗ 배포 스크립트가 없다: $SRC" >&2; exit 5; }

# cp [-r] <항목…> ._deploy/[하위]  → 항목
PATHS=$(sed -n 's/^[[:space:]]*cp[[:space:]]\{1,\}\(-r[[:space:]]\{1,\}\)\{0,1\}\(.*[^[:space:]]\)[[:space:]]\{1,\}\._deploy\/[^[:space:]]*[[:space:]]*$/\2/p' "$SRC" | tr '\n' ' ')
# rm -f ._deploy/<경로…>  → 경로(._deploy/ 뗌)
DROP=$(sed -n 's/^[[:space:]]*rm[[:space:]]\{1,\}-f[[:space:]]\{1,\}\(.*[^[:space:]]\)[[:space:]]*$/\1/p' "$SRC" | sed 's#\._deploy/##g' | tr '\n' ' ')
# find ._deploy -name '<꼴>' -delete  → 꼴
DROP_GLOB=$(sed -n "s/^.*find[[:space:]]\{1,\}\._deploy[[:space:]]\{1,\}-name[[:space:]]\{1,\}'\([^']*\)'[[:space:]]\{1,\}-delete.*$/\1/p" "$SRC" | tr '\n' ' ')

N_PATHS=$(echo $PATHS | wc -w | tr -d ' ')
if [ "$N_PATHS" -eq 0 ]; then
  echo "✗ 배포 스크립트의 cp 줄에서 싣는 항목을 하나도 못 읽었다 — 문법이 바뀌었다(빈 목록으로 통과시키지 않는다)" >&2
  exit 5
fi
# 읽은 항목이 실제 경로여야 한다 — `$VAR` 같은 글자를 경로로 읽으면 git status 가 아무것도 못 보고 「깨끗」을 낸다
for p in $PATHS; do
  if [ ! -e "$p" ]; then
    echo "✗ cp 줄에서 읽은 항목 「$p」 이 작업 트리에 없다 — 변수·새 문법이면 이 검사가 못 본다(중단)" >&2
    exit 5
  fi
done

# 실은 뒤 빼는가(셈에서도 뺀다). $1 = 경로
dropped() {
  for d in $DROP; do [ "$1" = "$d" ] && return 0; done
  base="${1##*/}"
  set -f
  for g in $DROP_GLOB; do
    # shellcheck disable=SC2254
    case "$base" in $g) set +f; return 0 ;; esac
  done
  set +f
  return 1
}

echo "→ 싣는 경로 ${N_PATHS}(배포 스크립트 cp 줄에서): $PATHS"
echo "  실은 뒤 뺌: ${DROP:-(없음)}· 이름 꼴: ${DROP_GLOB:-(없음)}"

# ── ① 작업 트리 ─────────────────────────────────────────────
# shellcheck disable=SC2086
DIRTY=$(git status --porcelain --untracked-files=all -- $PATHS)
if [ -n "$DIRTY" ]; then
  N_DIRTY=$(printf '%s\n' "$DIRTY" | wc -l | tr -d ' ')
  echo "✗ 싣는 경로에 커밋 안 된 변경 ${N_DIRTY} — 배포 중단(작업 트리가 그대로 서버로 나간다)" >&2
  printf '%s\n' "$DIRTY" | sed 's/^/    /' >&2
  exit 3
fi
echo "✓ 싣는 경로 작업 트리 변경 0"

# gitignore 로 가려진 것(경고만) — 실은 뒤 빼는 것은 뺀다
# shellcheck disable=SC2086
IGN=$(git status --porcelain --ignored --untracked-files=all -- $PATHS | sed -n 's/^!! //p')
N_IGN=0
IGN_LIST=""
for f in $IGN; do
  dropped "$f" && continue
  N_IGN=$((N_IGN + 1))
  IGN_LIST="$IGN_LIST    $f
"
done
if [ "$N_IGN" -gt 0 ]; then
  echo "⚠ .gitignore 로 가려졌는데 cp 가 싣는 파일 ${N_IGN}(중단 안 함 · 확인하라):"
  printf '%s' "$IGN_LIST"
else
  echo "✓ 가려진 채 실리는 파일 0"
fi

# ── ①′ 공유 DB 린트(0377 (181) · 서버판 유무와 무관하게 늘 돈다 · 건너뛰기 0) ──────
# 왜: wemeetshop DB 하나를 연아·해보카·도란이 같이 쓴다 — sql/*.sql 에 남의 표 이름 · 연아 표 파괴 ·
#   못 읽는 구문이 있으면 싣기 전에 멈춘다(규칙 = tools/sql-shared-db-lint.mjs 머리). 서버엔 node 가 없어 여기서 돈다.
# ⛔우회 장치(환경 변수 · 플래그 · 「경고만」 모드) 없음 — 정당한 파괴가 필요하면 Kenny 결정(ORDERS §20 ③).
if ! command -v node >/dev/null 2>&1; then
  echo "✗ node 가 없다 — 공유 DB 린트를 못 돌린다(건너뛰지 않는다 · 배포 중단)" >&2
  exit 6
fi
if ! node "$ROOT/tools/sql-shared-db-lint.mjs" "$ROOT"; then
  echo "✗ 공유 DB 린트 실패 — 배포 중단(sql/ 을 고쳐라 · 정당한 파괴는 Kenny 결정)" >&2
  exit 6
fi

# ── ② 서버판..HEAD 싣는 목록 변경 ─────────────────────────────
REV="${1:-${LUMI_SERVER_REV:-}}"
if [ -z "$REV" ]; then
  echo "· 서버판 미지정 — 변경 목록 생략(인자 또는 LUMI_SERVER_REV=<rev>)"
  exit 0
fi
if ! git rev-parse --verify -q "${REV}^{commit}" >/dev/null; then
  echo "✗ 서버판 $REV 을 모른다" >&2
  exit 4
fi

echo "→ 서버판 $REV..HEAD 싣는 목록 변경(실은 뒤 빼는 것 제외)"
TAB=$(printf '\t')
# shellcheck disable=SC2086
LIST=$(git diff --name-status "$REV" HEAD -- $PATHS | while IFS="$TAB" read -r st f rest; do
  [ -n "$rest" ] && f="$rest"   # 이름 바뀜(R) = 새 이름
  dropped "$f" && continue
  echo "$st $f"
done)
if [ -n "$LIST" ]; then
  printf '%s\n' "$LIST" | sed 's/^/  /'
  TOTAL=$(printf '%s\n' "$LIST" | wc -l | tr -d ' ')
else
  TOTAL=0
fi
echo "  ── 폴더별(총 ${TOTAL}):"
for p in $PATHS; do
  top="${p%%/*}"
  n=$(printf '%s\n' "$LIST" | awk -v t="$top" 'NF { split($2, a, "/"); if (a[1] == t) c++ } END { print c + 0 }')
  echo "$top $n"
done | awk '!seen[$1]++ { printf "    %s %s\n", $1, $2 }'
N_DEL=$(printf '%s\n' "$LIST" | awk '$1 == "D"' | wc -l | tr -d ' ')
if [ "$N_DEL" -gt 0 ]; then echo "  ⚠ 그중 지운 파일 ${N_DEL} — 배포는 서버에서 안 지운다"; fi
exit 0
