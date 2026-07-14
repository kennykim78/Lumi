#!/bin/sh
# LUMI — 서버측 멱등 마이그레이션 러너 (SSH 배포 잡이 호출).
#
# 왜 셸인가: Cafe24 배포 서버엔 php CLI 가 없고(웹만 Apache 로 실행) rsync 도 없다.
# mysql 은 있다(/usr/bin/mysql). 그래서 배포 잡이 scp 로 파일을 올린 뒤, 이 스크립트를
# SSH 로 실행해 sql/migrate.sql(멱등 · ADD COLUMN IF NOT EXISTS)을 적용한다.
#
# DB 접속정보는 서버의 api/config.local.php 에서 읽는다(CI 에 DB 비번을 두지 않는다).
# 멱등이라 매 배포 재실행해도 no-op(안전). 파괴적 변경 없음(migrate.sql 은 컬럼추가 전용).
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

# config.local.php(PHP 배열)에서 dbname/user/pass 추출(php 없이 sed 파싱).
DB=$(sed -nE "s/.*'dbname'[[:space:]]*=>[[:space:]]*'([^']*)'.*/\1/p" "$CFG")
US=$(sed -nE "s/.*'user'[[:space:]]*=>[[:space:]]*'([^']*)'.*/\1/p" "$CFG")
PW=$(sed -nE "s/.*'pass'[[:space:]]*=>[[:space:]]*'([^']*)'.*/\1/p" "$CFG")

[ -n "$DB" ] && [ -n "$US" ] || { echo "could not parse DB creds from config" >&2; exit 1; }

# 멱등 마이그레이션 적용. 비번은 인자로만 전달(로그 미노출).
mysql -u"$US" -p"$PW" "$DB" < "$SQL"
echo "migrations applied to $DB"
