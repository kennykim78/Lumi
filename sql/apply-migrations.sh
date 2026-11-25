#!/bin/sh
# LUMI — 서버측 멱등 마이그레이션 러너 (로컬 배포 tools/deploy.sh 가 SSH 로 호출).
#
# 왜 셸인가: Cafe24 배포 서버엔 php CLI 가 없고(웹만 Apache 로 실행) rsync 도 없다.
# mysql 은 있다(/usr/bin/mysql). 그래서 배포 잡이 tar 로 파일을 올린 뒤, 이 스크립트를
# SSH 로 실행해 sql/migrate.sql(멱등 · ADD COLUMN IF NOT EXISTS)을 적용한다.
#
# DB 접속정보는 서버의 config.local.php 에서 읽는다(CI 에 DB 비번을 두지 않는다).
# 멱등이라 매 배포 재실행해도 no-op(안전). 파괴적 변경 없음(migrate.sql 은 컬럼추가 전용 ·
# 로컬 tools/sql-shared-db-lint.mjs 가 싣기 전에 기계로 막는다).
#
# ★migrate 전에 덤프 백업(설계 정본 = 판정 0378 §5 · 구현 0389 B183):
#   순서 = (로컬: precheck → 싣기 →) 덤프 → 덤프 크기 > 0 · 덤프 안 표 수 = 인자 수 → mysql < migrate.sql.
#   덤프가 실패하거나 확인이 틀리면 migrate 를 **돌리지 않고** exit ≠ 0 (fail-closed · 백업 없는 파괴 가능 구간 0).
#   대상 = 인자로 받은 표 이름 그대로 = 로컬 린트의 연아 집합(deploy.sh 가 넘긴다).
#     ⛔여기서 목록을 다시 만들지 않는다(SHOW TABLES 0) · 인자 0 이면 중단 · 이름 글자는 [A-Za-z0-9_] 만.
#   저장 = ~/lumi_backup/<UTC 시각>-<짧은 해시>.sql.gz · docroot(~/www) 밖 · 폴더 700 · 파일 600 · 최근 7 개만.
#     짧은 해시 = 환경 변수 LUMI_BACKUP_REV(서버엔 git 이 없다 → deploy.sh 가 로컬 HEAD 를 넘긴다).
#   덤프 옵션 = --single-transaction --skip-lock-tables --no-tablespaces --default-character-set=utf8mb4
#     (공유 계정에 PROCESS · LOCK 권한이 없을 수 있다 — 미확인 · 첫 실행이 잰다).
#
# 비번: config 에서 읽어 umask 077 + noclobber(set -C)로 새로 만든(서버에 mktemp 없음 · 2026-11-25 실측) [client] 옵션 파일에만 쓴다(셸 내장 printf 로 — 외부 명령 인자 0).
#   mysqldump · mysql **둘 다** --defaults-extra-file=<그 파일>(첫 옵션이어야 한다) · 비번 인자 0 · trap 으로 지운다.
#   (옛 주석 「비번은 인자로만 전달(로그 미노출)」 은 거짓이었다 — 명령 인자는 같은 서버의 ps 에 보인다.)
#
# POSIX sh 만 쓴다(bash 전용 문법 0 · dash 로도 돈다).
#
# 사용: LUMI_BACKUP_REV=<짧은 해시> sh <lumi>/sql/apply-migrations.sh <표 이름…>
# 종료: 0 덤프 + 적용 끝 · 1 config · 인자 · 위치 문제 · 2 필요한 명령 없음 · 3 덤프 실패 · 4 덤프 확인 실패
#       · 그 밖 = mysql 이 낸 값(migrate 실패 — 백업은 이미 있다)
set -eu

# 이 스크립트 위치(~/www/lumi/sql/) 기준 lumi 루트 해석.
# Cafe24 서버 셸엔 dirname 이 PATH 에 없다 → POSIX 파라미터 확장으로 스크립트 디렉터리 해석.
SCRIPT_DIR="${0%/*}"
[ "$SCRIPT_DIR" = "$0" ] && SCRIPT_DIR="."
DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
SQL="$DIR/sql/migrate.sql"

# config 후보(db.php lumi_config_path() 와 동일 순서 · 동일 이유):
#   1) ~/lumi_config  = docroot 밖 → ~/www 로테이션에도 살아남음(2026-07-14 장애 재발 방지)
#   2) api/          = 레거시(docroot 안 · 로테이션 시 유실)
CFG=""
for c in "$DIR/../../lumi_config/config.local.php" "$DIR/api/config.local.php"; do
  [ -f "$c" ] && { CFG="$c"; break; }
done
[ -n "$CFG" ] || { echo "config.local.php not found (~/lumi_config or $DIR/api)" >&2; exit 1; }
[ -f "$SQL" ] || { echo "migrate.sql not found: $SQL" >&2; exit 1; }

# 필요한 명령 — 하나라도 없으면 아무것도 안 한다(덤프 없이 migrate 0).
for cmd in mysql mysqldump gzip date grep sed chmod mkdir rm; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "✗ 필요한 명령이 없다: $cmd — 덤프 못 함 · migrate 안 함" >&2; exit 2; }
done

# 대상 표 = 인자 그대로(로컬 연아 집합). 0 이면 중단 · 이름 꼴이 아니면 중단(셸 · SQL 에 섞일 글자 0).
[ "$#" -gt 0 ] || { echo "✗ 덤프할 표 이름 인자가 0 — migrate 안 함(deploy.sh 가 연아 집합을 넘긴다)" >&2; exit 1; }
for t in "$@"; do
  case "$t" in
    ''|*[!A-Za-z0-9_]*) echo "✗ 표 이름 꼴이 아니다: 「$t」 — migrate 안 함" >&2; exit 1 ;;
  esac
done
N_TABLES=$#

REV="${LUMI_BACKUP_REV:-}"
case "$REV" in
  ''|*[!0-9a-f]*) echo "✗ LUMI_BACKUP_REV(짧은 해시)가 비었거나 16진 글자가 아니다 — migrate 안 함" >&2; exit 1 ;;
esac

# config.local.php(PHP 배열)에서 dbname/user/pass 추출(php 없이 sed 파싱).
DB=$(sed -nE "s/.*'dbname'[[:space:]]*=>[[:space:]]*'([^']*)'.*/\1/p" "$CFG")
US=$(sed -nE "s/.*'user'[[:space:]]*=>[[:space:]]*'([^']*)'.*/\1/p" "$CFG")
PW=$(sed -nE "s/.*'pass'[[:space:]]*=>[[:space:]]*'([^']*)'.*/\1/p" "$CFG")

[ -n "$DB" ] && [ -n "$US" ] || { echo "could not parse DB creds from config" >&2; exit 1; }

# 여기서부터 만드는 파일 · 폴더는 전부 본인만(600 · 700).
umask 077

# 백업 폴더 = ~/lumi_backup — docroot(lumi 루트의 부모 = ~/www) 밖이어야 한다(웹으로 내려받히지 않게).
BK="$HOME/lumi_backup"
WEBROOT="$(cd "$DIR/.." && pwd)"
case "$BK/" in
  "$WEBROOT"/*) echo "✗ 백업 폴더 $BK 가 docroot($WEBROOT) 안이다 — migrate 안 함" >&2; exit 1 ;;
esac
mkdir -p "$BK"
chmod 700 "$BK"

OPT=""
RAW=""
cleanup() {
  if [ -n "$OPT" ]; then rm -f "$OPT"; fi
  if [ -n "$RAW" ]; then rm -f "$RAW"; fi
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

# [client] 옵션 파일 — 값은 큰따옴표로 감싸고 그 안의 백슬래시 · 큰따옴표만 백슬래시로 막는다
#   (# · 공백이 든 비번도 그대로). printf 는 셸 내장이라 비번이 어떤 프로세스 인자에도 안 실린다.
optval() { printf '%s' "$1" | sed 's/[\\"]/\\&/g'; }
newfile() { ( set -C; : > "$1" ) 2>/dev/null || { echo "✗ 임시 파일을 새로 못 만든다: $1 — migrate 안 함" >&2; exit 3; }; }
newfile "$BK/.client.$$"
OPT="$BK/.client.$$"
chmod 600 "$OPT"
{
  printf '[client]\n'
  printf 'user="%s"\n' "$(optval "$US")"
  printf 'password="%s"\n' "$(optval "$PW")"
} > "$OPT"

# ── 덤프(migrate 전) ──────────────────────────────────────────────
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
GZ="$BK/$STAMP-$REV.sql.gz"
[ ! -e "$GZ" ] || { echo "✗ 같은 이름 백업이 이미 있다: $GZ — migrate 안 함" >&2; exit 3; }
newfile "$BK/.dump.$$"
RAW="$BK/.dump.$$"
if ! mysqldump --defaults-extra-file="$OPT" --single-transaction --skip-lock-tables --no-tablespaces --default-character-set=utf8mb4 "$DB" "$@" > "$RAW"; then
  echo "✗ 덤프 실패(mysqldump) — migrate 안 함" >&2
  exit 3
fi
[ -s "$RAW" ] || { echo "✗ 덤프가 0 바이트 — migrate 안 함" >&2; exit 4; }
N_DUMPED=$(grep -c '^CREATE TABLE ' "$RAW" || true)
[ "$N_DUMPED" = "$N_TABLES" ] || { echo "✗ 덤프 안 표 수 「$N_DUMPED」 ≠ 인자 수 $N_TABLES — migrate 안 함" >&2; exit 4; }
if ! gzip -c "$RAW" > "$GZ"; then
  rm -f "$GZ"
  echo "✗ gzip 실패 — migrate 안 함" >&2
  exit 3
fi
[ -s "$GZ" ] || { rm -f "$GZ"; echo "✗ 압축 결과가 0 바이트 — migrate 안 함" >&2; exit 4; }
chmod 600 "$GZ"
rm -f "$RAW"
RAW=""
echo "backup: $GZ (표 $N_TABLES)"

# 최근 7 개만 남긴다 — 이름이 UTC 시각으로 시작하므로 글자 순 = 시간 순(패턴 확장은 정렬해서 편다).
set -- "$BK"/[0-9]*-*.sql.gz
if [ -e "$1" ] && [ "$#" -gt 7 ]; then
  N_DEL=$(($# - 7))
  for f in "$@"; do
    [ "$N_DEL" -gt 0 ] || break
    rm -f "$f"
    N_DEL=$((N_DEL - 1))
  done
fi

# ── 멱등 마이그레이션 적용(백업이 있을 때만 여기 온다) ──────────────────
mysql --defaults-extra-file="$OPT" "$DB" < "$SQL"
echo "migrations applied to $DB"
