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
