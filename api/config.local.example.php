<?php
/**
 * LUMI — DB 접속정보 예시 (B1).
 * 실파일은 `api/config.local.php` 로 복사해 채운다. (실파일은 .gitignore 대상 — 절대 커밋 금지)
 * Cafe24: MySQL 호스트/DB명/계정/비번을 호스팅 콘솔에서 확인.
 * Docker 개발환경: docker-compose.yml 의 db 서비스 값과 일치시킨다.
 */
return [
    'host'    => '127.0.0.1',     // Cafe24: localhost 또는 제공 호스트 / Docker: 'db'
    'port'    => 3306,
    'dbname'  => 'lumi',
    'user'    => 'lumi',
    'pass'    => 'CHANGE_ME',
    'charset' => 'utf8mb4',
    // ★ app_env: 'production'(기본·미설정 시) | 'dev'
    //   'dev' 로 설정할 때만 모의 결제(mock=1) 콜백 seam 이 열린다.
    //   실배포(Cafe24)에서는 이 키를 넣지 말 것(=production). 모의 무료해금 차단.
    // 'app_env' => 'dev',
];
