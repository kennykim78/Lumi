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
  country     VARCHAR(2)    NOT NULL DEFAULT 'KR',
  locale      VARCHAR(5)    NOT NULL DEFAULT 'ko',
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME      NOT NULL,           -- TTL: 만료 시 방·멤버 삭제
  PRIMARY KEY (id),
  UNIQUE KEY uniq_code (code),                  -- 활성 코드 충돌 방지 + 조회 인덱스
  KEY idx_expires (expires_at)                  -- cleanup 스캔용
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── members: 방 참가자 (★익명 — 생년월일+닉네임만) ──────────────────
-- zodiac·element 는 저장하지 않는다(클라 engine 이 birth 에서 파생).
CREATE TABLE IF NOT EXISTS members (
  id          VARCHAR(32)   NOT NULL,           -- 익명 memberId
  room_id     VARCHAR(32)   NOT NULL,
  birth       VARCHAR(10)   NOT NULL,           -- YYYY-MM-DD
  nickname    VARCHAR(40)   DEFAULT NULL,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_room (room_id),                       -- get(roomId) 로스터 조회
  CONSTRAINT fk_members_room
    FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── saved_people: 결과의 부산물로 누적된 사람 (B3) ──────────────────
-- 선입력 강요 금지 — 공유 후 저장. 제3자 데이터 최소화.
CREATE TABLE IF NOT EXISTS saved_people (
  id          VARCHAR(32)   NOT NULL,
  owner_id    VARCHAR(32)   NOT NULL,           -- 익명 소유자(저장한 사람)
  birth       VARCHAR(10)   NOT NULL,
  nickname    VARCHAR(40)   DEFAULT NULL,
  relation    VARCHAR(16)   DEFAULT NULL,       -- friend|partner|work|group
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_owner (owner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
