-- LUMI — Cafe24 MySQL schema (B1)
-- 얇은 백엔드: 방·멤버·저장사람·신고만. 운세/궁합/보드 계산은 클라 engine JS.
-- 익명·무로그인·제3자 데이터 최소화(VN PDPL/Decree). 식별정보 최소.
-- 참조: lumi-plan-v2.md §2(Room/Person)·§1.2(B 파티 폴링)·§9 B1.

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- ── rooms: 파티 방 (TTL 만료 → cron/lazy 삭제) ──────────────────────
CREATE TABLE IF NOT EXISTS rooms (
  id          VARCHAR(32)   NOT NULL,           -- 익명 roomId (랜덤 hex)
  code        CHAR(6)       NOT NULL,           -- 6자리 합류 코드
  host_id     VARCHAR(32)   NOT NULL,           -- 호스트 멤버 id (익명)
  kind        VARCHAR(8)    NOT NULL DEFAULT 'party',   -- 'pair'|'party' (W7-1): 상한 게이트 분기(pair≤2·party≤12). 방 종류 플래그만·비즈니스 로직 없음.
  country     VARCHAR(2)    NOT NULL DEFAULT 'KR',
  locale      VARCHAR(5)    NOT NULL DEFAULT 'ko',
  close_friends TINYINT(1)  NOT NULL DEFAULT 0,        -- 친한친구 모드(매운맛/villain 게이트). 기본 off·프라이버시. 서버는 플래그만 동기화(정책 게이트는 클라).
  opened_at   DATETIME      DEFAULT NULL,       -- set once when the room is opened (same column as migrate-opened_at.sql)
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME      NOT NULL,           -- TTL: 만료 시 방·멤버 삭제
  day         CHAR(10) NULL,                    -- 0364: 방의 날(YYYY-MM-DD) · NULL = v1 방 · kind='pair' ∧ day = v2 방
  play        MEDIUMTEXT NULL,                  -- 2026-12-25: 폰 여러 대 게임의 봉인 기록(api/play.php · 규칙 없음 · 방 행과 같이 삭제)
  PRIMARY KEY (id),
  UNIQUE KEY uniq_code (code),                  -- 활성 코드 충돌 방지 + 조회 인덱스
  KEY idx_expires (expires_at)                  -- cleanup 스캔용
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 마이그레이션(W7-1): 기존 배포된 rooms 에 kind 추가 ──────────────────────
-- ★ 신규 배포는 위 CREATE 에 컬럼이 포함되므로 불필요. 그러나 이미 rooms 이
--   존재하는 기존 배포에서는 위 CREATE TABLE IF NOT EXISTS 가 no-op 이라 kind 가
--   추가되지 않는다 → room.php INSERT(kind) 가 Unknown column 으로 실패(방 만들기·
--   혼자 시작하기 둘 다 db_error). 반드시 sql/migrate.sql 을 실행해 보정할 것.
--   → sql/migrate.sql 은 멱등(ADD COLUMN IF NOT EXISTS)이라 매 배포마다 안전하게
--     재실행 가능. 이 CREATE 뒤에 항상 migrate.sql 을 실행하는 것을 배포 절차로 삼는다.

-- ── members: 방 참가자 (★익명 — 생년월일+닉네임만) ──────────────────
-- zodiac·element 는 저장하지 않는다(클라 engine 이 birth 에서 파생).
CREATE TABLE IF NOT EXISTS members (
  id          VARCHAR(32)   NOT NULL,           -- 익명 memberId
  room_id     VARCHAR(32)   NOT NULL,
  birth       VARCHAR(10)   NOT NULL,           -- YYYY-MM-DD
  nickname    VARCHAR(40)   DEFAULT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  hour        TINYINT NULL,                     -- 0364: 태어난 시 0..23 · NULL = 모름/안 보냄(방 TTL 로 같이 삭제)
  cal         VARCHAR(24) NULL,                 -- 0364: NULL = 양력 · 'lunar:YYYY-MM-DD:leap|normal|unknown'
  picked      TINYINT(1) NOT NULL DEFAULT 0,    -- 12-S: 두 사람 방 「골랐다」 한 비트(0→1 한 방향 · 시각 칸 없음 · 방 TTL 로 같이 삭제)
  play_key    CHAR(64) NULL,                    -- 2026-12-25: 폰 비밀값의 SHA-256(api/play.php · 원문 저장 안 함 · 방 TTL 로 같이 삭제)
  push_token  VARCHAR(512) NULL,                -- 2026-12-26: phone address for push (api/push.php), deleted with the room
  PRIMARY KEY (id),
  KEY idx_room (room_id),                       -- get(roomId) 로스터 조회
  CONSTRAINT fk_members_room
    FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── saved_people: 결과의 부산물로 누적된 사람 (B3/B6) ────────────────
-- 선입력 강요 금지 — 공유 후 저장. 제3자 데이터 최소화.
-- ★ 프라이버시(PDPL): 로컬(localStorage)이 진실원 — 서버는 익명 owner 스코프 백업 seam.
--   owner_id 스코프로만 CRUD. 타인 조회 API 없음. 결과/궁합 값은 서버 저장 금지(클라 계산).
--   birth 원문은 저장(궁합 재계산 위해 필요) but owner_id 스코프+비공개로 정당화 —
--   당사자 노출 경로 없음(list 는 본인 owner 것만, 제3자 식별정보 응답 미포함).
-- owner_id 는 클라 anon id('anon_<uuid>' ≈ 41자) 수용 위해 VARCHAR(64).
-- ★ id 는 클라 정본 id('p_'+uuid v4 = 38자) 수용 위해 VARCHAR(40)(A: 클라↔서버 id 통일).
--   클라(web/savedPeople.js makeId)가 발급한 'p_<uuid>' 를 PK 로 그대로 사용 →
--   클라 delete 가 같은 id 를 되보내 서버 행을 실제 삭제(PDPL 삭제권). id 누락 구클라만 gen_id 폴백.
-- relation 은 ENUM 화이트리스트(friend|partner|work|group) — DB 층 무결성.
-- uniq_owner_person: 동일 owner+nickname+birth 중복 방지(닉네임 있는 저장의 멱등 보조).
--   ★ 정본 멱등은 (owner_id, id) — PK id 로 upsert(무명 nickname NULL 도 id 로 1행 유지, B).
CREATE TABLE IF NOT EXISTS saved_people (
  id          VARCHAR(40)   NOT NULL,           -- 클라 정본 id('p_'+uuid=38자) 또는 gen_id 폴백
  owner_id    VARCHAR(64)   NOT NULL,           -- 익명 소유자(저장한 사람) — anon id 수용
  birth       VARCHAR(10)   NOT NULL,           -- YYYY-MM-DD
  nickname    VARCHAR(40)   DEFAULT NULL,
  relation    ENUM('friend','partner','work','group')
                            NOT NULL DEFAULT 'friend',
  -- ★ 완성 초대(W4-3): 생일 부재/부분인 사람을, 소유자가 "완성 링크"를 보내
  --   상대 당사자가 자기 생일을 직접 입력하면 birth 를 업그레이드(크로스 디바이스 seam).
  --   invite 시 랜덤 hex 토큰 발급·저장(≥128bit), upgrade 시 토큰 일치 → birth 만 UPDATE +
  --   토큰 NULL 무효화(단발성·재사용 차단). NULL = 초대 없음/이미 소진.
  --   ★ 프라이버시: 토큰은 응답 외 로그 금지, upgrade 응답에 birth/nickname 에코 금지.
  upgrade_token VARCHAR(64)  DEFAULT NULL,
  invited_at  DATETIME      DEFAULT NULL,          -- when the open invite was issued; unanswered ones end after 30 days
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  -- 마지막 저장·수정 시각. NULL = 이 칸이 생기기 전 행(그때는 created_at 으로 센다). 1년 지나면 삭제.
  updated_at  DATETIME      DEFAULT NULL,
  push_token  VARCHAR(512)  DEFAULT NULL,          -- 2026-12-26: phone address of the inviting owner, emptied after the one message
  PRIMARY KEY (id),
  KEY idx_owner (owner_id),                     -- list(owner) 스코프 조회
  KEY idx_saved_age (updated_at, created_at),   -- 1년 지난 행 삭제 스캔
  UNIQUE KEY uniq_owner_person (owner_id, nickname, birth)  -- 멱등: owner당 동일인 1행
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 마이그레이션(W4-3): 기존 배포된 saved_people 에 upgrade_token 추가 ──────────
-- ★ 신규 배포는 위 CREATE 에 컬럼이 포함되므로 불필요. 기존 배포는 rooms.kind 와
--   동일한 no-op 함정 → sql/migrate.sql 이 upgrade_token 도 멱등 보정한다(같이 실행).
-- (인덱스 불필요: upgrade 는 PK(id)+owner_id+token 3중 WHERE 로 단일 행만 조회 — idx 미필요.)

-- ── reports: 유료 관계 리포트 주문 (B5 · Cafe24 PG) ─────────────────
-- ★ 프라이버시: 원시 생년월일 컬럼 없음 — pair_key 는 정렬 페어의 해시(제3자 최소화).
-- 가격(amount)은 서버 정본 — create 시 서버 상수로 기록(클라 금액 무시).
-- order_id UNIQUE = 멱등·주문 위조 방지. status enum 으로 결제 수명주기 표현.
-- claim_token_hash: 익명 소유권/열람 게이트. create 시 발급한 claim_token 의
--   sha256(hex) 만 저장(원시 토큰 저장 금지). get/멱등재사용은 이 해시 대조로 소유 검증.
--   → order_id 만으론 열람 불가(order_id ≠ 열람권한). H1/H2 방어.
CREATE TABLE IF NOT EXISTS reports (
  id                VARCHAR(32)   NOT NULL,
  user_id           VARCHAR(32)   NOT NULL,            -- 익명 주문자
  order_id          VARCHAR(64)   NOT NULL,            -- 추측불가 주문번호(멱등·PG 대조 키)
  claim_token_hash  CHAR(64)      NOT NULL,            -- sha256(claim_token) — 소유/열람 게이트(원시 금지)
  pair_key          VARCHAR(64)   NOT NULL,            -- 정렬 페어 해시(원시 생년 금지)
  amount            INT UNSIGNED  NOT NULL,            -- 서버 정본 가격(정수 KRW)
  currency          CHAR(3)       NOT NULL DEFAULT 'KRW',
  status            ENUM('pending','paid','failed','canceled')
                                  NOT NULL DEFAULT 'pending',
  pg_tid            VARCHAR(64)   DEFAULT NULL,        -- PG 거래ID(콜백 시 기록)
  created_at        DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at           DATETIME      DEFAULT NULL,        -- 결제 확정 시각
  PRIMARY KEY (id),
  UNIQUE KEY uniq_order (order_id),                    -- 멱등 콜백 + 주문 위조 방지
  KEY idx_user (user_id),
  KEY idx_pair_status (pair_key, status),              -- pending 재사용(멱등 create) 조회
  KEY idx_status_created (status, created_at)          -- pending/failed TTL cleanup 스캔(M2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── lumi_shares: 공유 코드 (6i "공유 시트" · 딥링크 /c/<code>) ───────────
-- ★ 테이블명 lumi_ 접두어 **필수**(lumi_rate_limits 와 동일 이유): 이 DB(wemeetshop)는
--   edurun 과 공유한다. 일반명 `shares` 를 쓰면 edurun 에 동명 테이블이 있을 때
--   CREATE TABLE IF NOT EXISTS 가 조용히 no-op → Lumi 가 **남의 테이블에 INSERT/SELECT**
--   → 500 또는 교차 데이터 노출(과거 rooms.kind 드리프트와 동일 클래스의 사고).
-- ★ 프라이버시 계약(컴프 6i 고지문): "리포트 본문·생년월일·상세 점수는 담기지 않고,
--   상대는 표시명·점수·등급만 봐요." → 컬럼은 정확히 표시 4필드 + 코드 + TTL.
--   ★ 생년월일·생시·성별·실명·원시 id(personId/ownerId/anonId)·리포트 본문·축별 상세 점수·
--     roomId·pair_key 컬럼 **없음** — api/share.php 가 그 키들을 읽지도 않지만, 스키마 층에서도
--     저장 경로가 존재하지 않는다(방어 2중화).
-- 익명·무로그인: 소유자 컬럼 없음(수정/삭제 API 없음 — 발급 후 불변, TTL 로만 소멸).
-- code: 짧은 랜덤 코드(base32 8자 = 32^8 ≈ 1.1e12, random_bytes+rejection sampling·순차 추측 불가)
--   — UNIQUE = 충돌 방지 + 조회 인덱스. VARCHAR(12) 는 충돌 시 길이 확장(+2) 여유.
-- expires_at: 7일 TTL(무기한 보관 금지). get 은 lazy 만료 판정, share.php create 가 매번 하는
--   lazy DELETE + cron/cleanup.php 가 실삭제(프로덕션은 php CLI/crontab 부재 → lazy 가 1차).
CREATE TABLE IF NOT EXISTS lumi_shares (
  id          VARCHAR(32)      NOT NULL,          -- 익명 내부 식별자(gen_id hex24)
  code        VARCHAR(12)      NOT NULL,          -- 딥링크 코드(base32 소문자, 기본 6자)
  name_a      VARCHAR(40)      DEFAULT NULL,      -- 표시명(사용자가 이미 화면에 노출한 값) — 실명 요구 안 함
  name_b      VARCHAR(40)      DEFAULT NULL,      -- 표시명(상대) — 없으면 클라 익명 폴백
  score       SMALLINT UNSIGNED NOT NULL,         -- 종합 점수 0..100(축별 상세 점수 저장 금지)
  tier        VARCHAR(24)      NOT NULL,          -- 등급 키(engine tier7 등) — 문자열 키만
  created_at  DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME         NOT NULL,          -- TTL(7일): 만료 시 cleanup 삭제
  PRIMARY KEY (id),
  UNIQUE KEY uniq_share_code (code),              -- 코드 충돌 방지 + get(code) 단건 조회
  KEY idx_share_expires (expires_at)              -- cleanup 스캔용
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── lumi_rate_limits: DB 고정창(fixed-window) 레이트리밋 카운터 (T2) ──────
-- ★ 테이블명 lumi_ 접두어 필수: Lumi 는 Cafe24 공유 MariaDB(wemeetshop)를 edurun 과
--   공유한다. edurun 에 이미 `rate_limits`·`ip_rate_limits` 가 존재하므로, 같은 이름을
--   쓰면 CREATE TABLE IF NOT EXISTS 가 edurun 스키마(컬럼 상이)에 무해히 no-op 되어
--   Lumi 코드가 없는 컬럼을 참조 → 오작동한다. 충돌 회피 위해 lumi_rate_limits 로 격리.
-- 익명·IP 버킷 전용(PII 미저장 sha256 대신 여기선 rl_key 문자열 "ip:<ip>:<action>";
--   IP 는 레이트 버킷 키로만 쓰고 다른 어떤 신뢰에도 쓰지 않는다).
-- 고정창: window_start = floor(now/windowSec)*windowSec (epoch 초). PK(rl_key, window_start)
--   로 원자적 upsert(INSERT ... ON DUPLICATE KEY UPDATE count=count+1) — TOCTOU-safe.
-- idx_window: window_start 오래된 행 lazy cleanup(now-2*windowSec 미만) 스캔용.
CREATE TABLE IF NOT EXISTS lumi_rate_limits (
  rl_key        VARCHAR(160)  NOT NULL,           -- "ip:<ip>:<action>" (제3자 신뢰 없음, 버킷 키만)
  window_start  INT UNSIGNED  NOT NULL,           -- 고정창 시작 epoch(초) 버킷
  count         INT UNSIGNED  NOT NULL DEFAULT 0, -- 해당 창 내 요청 수
  PRIMARY KEY (rl_key, window_start),             -- 원자적 upsert 대상 + 조회 인덱스
  KEY idx_window (window_start)                    -- lazy cleanup 스캔용
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2026-12-26: Google access token of the push sender (api/push.php), one row, about one hour long. No personal data.
CREATE TABLE IF NOT EXISTS lumi_push_access (
  id          TINYINT       NOT NULL,
  token       TEXT          NOT NULL,
  expires_at  DATETIME      NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2026-12-26: records on their way to a new phone (api/move.php).
--   data: locked twice (by the phone, then by the server), at most 10 minutes; NULL = taken, the row stays 30 days.
CREATE TABLE IF NOT EXISTS lumi_moves (
  id          CHAR(64)      NOT NULL,
  data        MEDIUMBLOB    NULL,
  expires_at  DATETIME      NOT NULL,
  PRIMARY KEY (id),
  KEY idx_move_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
