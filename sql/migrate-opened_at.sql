-- LUMI — `rooms.opened_at` 한 필드 마이그레이션 (지시 0104 §2ⓐ · 0106 조건 1ⓐ)
-- ─────────────────────────────────────────────────────────────────────
-- ★ 무엇을 고치나 — **호스트의 개시가 방에 아무 흔적도 안 남겼다.**
--   실측(0103): 개시 전후로 `get` 응답 11 필드가 `ttl` 말고 **하나도** 안 움직였다.
--   ⇒ 게스트는 「호스트가 열었다」를 폴링으로 알 방법이 **원리적으로 없었고**, 원격 방에는
--     「열었어!」라고 말해 줄 사람이 없다. 이 한 컬럼이 그 구멍이다.
--
-- ★ 왜 파일이 따로인가 — 이 회차에 열린 것은 `sql/*opened_at*.sql` **이 이름뿐**이다
--   (`.claude/hooks/deny-guard.mjs` `ROUND_ALLOW` · 감독이 직접 넣었다).
--   ⚠️ 그래서 `sql/migrate.sql` 과 `sql/apply-migrations.sh` 는 **안 건드렸다** — 표 밖이다.
--   ⇒ **배포 경로에 아직 안 엮여 있다.** 지금은 사람이 이 파일을 직접 돌린다
--     (실서버 반영 시점은 Kenny 자리 · 0106 조건 1ⓕ). 엮는 것은 감독 판정.
--
-- ★ 멱등 — MariaDB `ADD COLUMN IF NOT EXISTS`. 매 배포 재실행해도 무해하다.
--   (Cafe24 = MariaDB 10.x. 순수 MySQL 8.0 은 미지원 — `sql/migrate.sql` 머리말의 대안 참조.)
--
-- ★ 앞뒤 호환 — **nullable · 기본값 없음.** 기존 행은 전부 `NULL`(= 아직 안 열림)이고,
--   컬럼이 없는 DB 에서도 `api/room.php` 는 안 터진다(그쪽이 결측을 견딘다 · 0106 조건 1ⓓ).
--
-- 사용법: mysql <db> < sql/migrate-opened_at.sql
-- ─────────────────────────────────────────────────────────────────────

ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS opened_at DATETIME DEFAULT NULL AFTER close_friends;
