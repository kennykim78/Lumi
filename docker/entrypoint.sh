#!/bin/sh
# LUMI 웹 컨테이너 진입점.
# api/config.local.php 가 없으면 DB_* 환경변수로 개발용 설정을 생성한다.
# (로컬 Docker 전용 — 실제 시크릿 아님. 호스트의 config.local.php 는 gitignore.)
set -e

CONFIG="/var/www/html/api/config.local.php"

if [ ! -f "$CONFIG" ]; then
  cat > "$CONFIG" <<PHP
<?php
return [
    'host'    => '${DB_HOST:-db}',
    'port'    => ${DB_PORT:-3306},
    'dbname'  => '${DB_NAME:-lumi}',
    'user'    => '${DB_USER:-lumi}',
    'pass'    => '${DB_PASS:-lumi}',
    'charset' => 'utf8mb4',
];
PHP
  echo "lumi: generated dev api/config.local.php (host=${DB_HOST:-db})"
fi

exec "$@"
