<?php
/**
 * LUMI — DB 접속정보 예시 (B1).
 * 실파일은 `api/config.local.php` 로 복사해 채운다. (실파일은 .gitignore 대상 — 절대 커밋 금지)
 * Cafe24: MySQL 호스트/DB명/계정/비번을 호스팅 콘솔에서 확인.
 * Docker 개발환경: docker-compose.yml 의 db 서비스 값과 일치시킨다.
 * 하이브리드(Cafe24 뉴아우토반 일반형 — 확정 배치):
 *   - 위치: 서브폴더 ~/www/lumi/ (edurun 루트 아래 공존). 접속 wemeetshop.mycafe24.com/lumi/.
 *     ※ 일반형은 도메인별 연결폴더 지정 불가 → 부가/서브도메인 독립 docroot 불가 → 서브폴더 채택.
 *   - config 위치: 이 서브폴더에선 api/ 안(~/www/lumi/api/config.local.php)에 두고
 *     Lumi 자체 .htaccess 의 <Files config.local.php> deny 로 웹 노출 차단(재귀 basename 매칭).
 *     ★ lumi_config/(../../) 폴더는 만들지 말 것 — 서브폴더면 그 경로가 edurun webroot 안이 되어 되레 노출.
 *   - DB: 일반형은 MariaDB 1개(=계정명 wemeetshop) → edurun 과 공유. Lumi 테이블
 *     (rooms·members·saved_people·reports)이 edurun 과 안 겹쳐 안전. dbname/user=wemeetshop, pass=edurun DB 비번.
 *     (별도 DB 생성이 가능하면 dbname/user=lumi 로 분리하는 게 더 깔끔 — 콘솔에서 확인.)
 */
return [
    'host'    => 'localhost',     // Cafe24: localhost / Docker: 'db'
    'port'    => 3306,
    'dbname'  => 'wemeetshop',    // Cafe24 공유 MariaDB(=계정명). 별도 DB 가능 시 'lumi'. Docker: 'lumi'
    'user'    => 'wemeetshop',    // Cafe24 공유 DB 유저(=계정명). 별도 DB 시 'lumi'. Docker: 'lumi'
    'pass'    => 'CHANGE_ME',     // Cafe24: edurun 과 동일한 계정 DB 비번
    'charset' => 'utf8mb4',
    // ★ app_env: 'production'(기본·미설정 시) | 'dev'
    //   'dev' 로 설정할 때만 모의 결제(mock=1) 콜백 seam 이 열린다.
    //   실배포(Cafe24)에서는 이 키를 넣지 말 것(=production). 모의 무료해금 차단.
    // 'app_env' => 'dev',

    // ★ migrate_token: 배포 마이그레이션 러너(api/migrate.php) 게이트.
    //   CI(GitHub Actions)의 CAFE24_MIGRATE_TOKEN Secret 과 **동일한 값**을 넣는다.
    //   충분히 긴 랜덤 문자열(예: `openssl rand -hex 24`). 미설정/빈값이면 migrate.php 는
    //   fail-closed(403) — 자동 마이그레이션이 동작하지 않는다. 유출 시 즉시 교체.
    //   migrate.php 는 이 토큰이 일치할 때만, Lumi 테이블에 컬럼추가(IF NOT EXISTS)만 실행한다.
    // 'migrate_token' => 'CHANGE_ME_LONG_RANDOM',

    // ★ poll_ms: 파티 폴링 간격(ms) 긴급 감속 밸브(T1). 미설정 시 기본 2500.
    //   room.php get 응답 nextPollMs 로 클라 폴링 주기를 서버가 제어. 범위 [1000,60000] 클램프.
    //   부하 급증 시 이 값만 올려 즉시 전체 폴링을 늦출 수 있다(재배포 불필요).
    // 'poll_ms' => 2500,

    // ★ ratelimit: DB 고정창 레이트리밋 액션별 튜닝(T2). 미설정 시 코드 기본값 사용.
    //   api/ratelimit.php 가 액션 단위로 이 배열을 읽어 [limit, window(초)] 를 오버라이드.
    //   부하/남용 상황에 따라 재배포 없이 이 값만 조정(관용: 부재·타입불량은 무시하고 기본값 폴백).
    //   기본값: report_create 5/시간, room_create 10/시간, room_join 30/시간.
    //   한도 초과 시 HTTP 429 {error:"rate_limited"}. IP 는 버킷 키로만 쓰이며 신뢰하지 않음.
    // 'ratelimit' => [
    //     'report_create' => ['limit' => 5,  'window' => 3600],
    //     'room_create'   => ['limit' => 10, 'window' => 3600],
    //     'room_join'     => ['limit' => 30, 'window' => 3600],
    // ],

    // ★ cors_allowed_origins: 하이브리드(Vercel 프론트 ↔ Cafe24 API) 화이트리스트.
    //   api/cors.php 가 baseline('https://localhost') + 이 배열을 합쳐 요청 Origin 을 검증.
    //   Vercel 프로덕션 도메인만 넣는다(프리뷰 도메인은 매 배포 URL 이 달라 화이트리스트 불가).
    //   절대 '*' 금지 — 반드시 명시 origin(프로토콜+호스트, 끝 슬래시 없음).
    // 'cors_allowed_origins' => [
    //     'https://lumi.vercel.app',
    // ],
];
