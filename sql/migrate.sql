-- LUMI — 멱등 스키마 마이그레이션 (배포 시 항상 실행 안전)
-- ─────────────────────────────────────────────────────────────────────
-- ★ 문제: schema.sql 은 `CREATE TABLE IF NOT EXISTS` 이므로, 이미 테이블이
--   존재하는 배포(Cafe24 공유 MariaDB)에서 스키마를 다시 적용해도 **새 컬럼이
--   추가되지 않는다**(IF NOT EXISTS → no-op). 그래서 기존 배포에 컬럼을 뒤에
--   추가한 변경(W7-1 rooms.kind, W4-3 saved_people.upgrade_token)이 배포 DB 에
--   반영되지 않아, room.php 의 `INSERT ... (kind) ...` 가
--   `Unknown column 'kind'`(SQLSTATE 42S22) 로 실패 → 방 만들기/혼자 시작하기
--   두 버튼이 모두 `db_error` 500 → 클라 "방을 만들지 못했어요".
--
-- ★ 해결: 이 파일은 **멱등**(idempotent)하다 — MariaDB 의
--   `ADD COLUMN IF NOT EXISTS` 로, 컬럼이 이미 있으면 조용히 건너뛴다.
--   따라서 매 배포마다 무해히 재실행해도 된다(schema.sql 다음에 항상 실행).
--   Cafe24 = MariaDB(wemeetshop) 이므로 IF NOT EXISTS 지원(10.x). 순수 MySQL
--   8.0 은 ADD COLUMN IF NOT EXISTS 미지원 — 대상이 MySQL 이면 아래 주석의
--   조건부 프로시저 대안을 쓸 것(현 배포 대상은 MariaDB).
--
-- 사용법(Cafe24 phpMyAdmin/CLI):
--   1) sql/schema.sql 실행(신규 테이블 생성 · 기존은 no-op)
--   2) sql/migrate.sql 실행(누락 컬럼 보정)  ← 이 파일
-- ─────────────────────────────────────────────────────────────────────

-- W7-1: rooms.kind — 방 종류(pair≤2 · party≤12) 상한 게이트 분기.
--   기존 행/미지정 create 는 DEFAULT 'party' → 현행 파티 회귀 0.
ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS kind VARCHAR(8) NOT NULL DEFAULT 'party' AFTER host_id;

-- W4-3: saved_people.upgrade_token — 완성 초대(크로스 디바이스 생일 업그레이드).
--   NULL = 초대 없음/이미 소진. 기존 행은 NULL 로 채워짐(회귀 0).
ALTER TABLE saved_people
  ADD COLUMN IF NOT EXISTS upgrade_token VARCHAR(64) DEFAULT NULL AFTER relation;

-- 6i: lumi_shares — 공유 코드(딥링크 /c/<code>). ★신규 테이블이므로 CREATE 로 충분(멱등).
--   ★ 이름은 반드시 `lumi_` 접두(lumi_rate_limits 와 동일): 이 DB 는 edurun 과 공유하므로
--     일반명 `shares` 는 edurun 동명 테이블과 충돌 시 CREATE IF NOT EXISTS 가 no-op 되어
--     Lumi 가 남의 테이블을 읽고 쓰게 된다(교차 데이터 노출·500).
--   이후 **컬럼 추가 시엔 위와 같이 `ADD COLUMN IF NOT EXISTS` 규칙을 반드시 따를 것**
--   (CREATE 재실행은 no-op).
--   ★ 프라이버시: 표시 4필드(name_a·name_b·score·tier)만 — birth/성별/실명/원시 id/리포트 본문/
--     축별 상세 점수/room_id 컬럼 없음. TTL 7일(무기한 보관 금지 · share.php lazy DELETE + cron).
CREATE TABLE IF NOT EXISTS lumi_shares (
  id          VARCHAR(32)       NOT NULL,
  code        VARCHAR(12)       NOT NULL,
  name_a      VARCHAR(40)       DEFAULT NULL,
  name_b      VARCHAR(40)       DEFAULT NULL,
  score       SMALLINT UNSIGNED NOT NULL,
  tier        VARCHAR(24)       NOT NULL,
  created_at  DATETIME          NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at  DATETIME          NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uniq_share_code (code),
  KEY idx_share_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 0324: rooms.opened_at — 호스트가 보드를 연 시각(게스트 자동 따라가기 · web/join.js room.openedAt).
--   NULL = 아직 안 열림 · 기존 행 NULL(회귀 0) · 칸 추가만 · AFTER 없음(프로덕 칸 순서 미측정).
ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS opened_at DATETIME DEFAULT NULL;

-- 0364 DB(0362 §10-4 · P1 §3-c): 두 사람 방(v2) — 태어난 시 · 음력 메타 · 방의 날.
--   칸 추가만 · 기존 행 NULL(회귀 0) · AFTER 없음. room.php 는 칸이 없는 DB 에서도 옛 꼴로 산다(앞뒤 호환).
--   members.hour = 0..23 · NULL = 모름/안 보냄.
--   members.cal  = NULL(양력) 또는 'lunar:YYYY-MM-DD:leap|normal|unknown'(최대 24자).
--   rooms.day    = 방의 날(호스트 기기 그날 YYYY-MM-DD) · NULL = v1 방. kind='pair' ∧ day 있음 = v2 방.
--   PII: hour · cal 은 members 행이라 방 TTL 만료 때 rooms ON DELETE CASCADE 로 같이 지워진다.
ALTER TABLE members ADD COLUMN IF NOT EXISTS hour TINYINT NULL;
ALTER TABLE members ADD COLUMN IF NOT EXISTS cal VARCHAR(24) NULL;
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS day CHAR(10) NULL;

-- 12-S(판정 0417 D3 · 설계 R3v2-design §2): 두 사람 방 「카드를 골랐다」 한 비트. 칸 추가만 · 기존 행 0(회귀 0) · 파괴 0.
--   0→1 한 방향(room.php pick 이 리터럴 1 만 쓴다) · 시각 칸 · 자동 갱신 칸 0 · 방 TTL 만료 때 CASCADE 로 행째 삭제.
ALTER TABLE members ADD COLUMN IF NOT EXISTS picked TINYINT(1) NOT NULL DEFAULT 0;

-- 저장한 사람 1년 보관: 마지막 저장·수정 시각. 칸·색인 추가만 · 기존 행 NULL(삭제 판정은 created_at 으로).
ALTER TABLE saved_people ADD COLUMN IF NOT EXISTS updated_at DATETIME DEFAULT NULL;
ALTER TABLE saved_people ADD INDEX IF NOT EXISTS idx_saved_age (updated_at, created_at);

-- 2026-12-25: 폰 여러 대 게임(api/play.php). 칸 추가만 · 기존 행 NULL. 방이 만료되면 행째 지워진다.
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS play MEDIUMTEXT NULL;
ALTER TABLE members ADD COLUMN IF NOT EXISTS play_key CHAR(64) NULL;

-- 2026-12-26: push messages (api/push.php). Columns and one table are added only, existing rows stay NULL.
--   members.push_token goes with the room, saved_people.push_token is emptied after the one message.
ALTER TABLE members ADD COLUMN IF NOT EXISTS push_token VARCHAR(512) NULL;
ALTER TABLE saved_people ADD COLUMN IF NOT EXISTS push_token VARCHAR(512) NULL;
CREATE TABLE IF NOT EXISTS lumi_push_access (
  id          TINYINT       NOT NULL,
  token       TEXT          NOT NULL,
  expires_at  DATETIME      NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2026-12-26: records on their way to a new phone (api/move.php). One table is added only.
--   data: locked twice (by the phone, then by the server), at most 10 minutes; NULL = taken, the row stays 30 days.
CREATE TABLE IF NOT EXISTS lumi_moves (
  id          CHAR(64)      NOT NULL,
  data        MEDIUMBLOB    NULL,
  expires_at  DATETIME      NOT NULL,
  PRIMARY KEY (id),
  KEY idx_move_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2026-12-29: unanswered invites are kept 30 days (api/save.php). One column is added only, existing rows stay NULL.
ALTER TABLE saved_people ADD COLUMN IF NOT EXISTS invited_at DATETIME DEFAULT NULL;
