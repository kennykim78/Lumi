<?php
/**
 * LUMI — 방 TTL 정리 (B1).
 * 두 경로로 사용:
 *   1) cron 으로 직접 실행(`php cron/cleanup.php`) → 만료 방 일괄 삭제.
 *   2) room.php 가 include 하여 접근 시 lazy cleanup 호출(프라이버시 즉시성).
 * Cafe24 공유호스팅 cron 제약 대비 — lazy 가 1차, cron 은 백업.
 * members 는 FK ON DELETE CASCADE 로 함께 삭제(저장사람·신고는 방과 무관).
 */

declare(strict_types=1);

require_once __DIR__ . '/../api/db.php';

/**
 * 만료된 방(expires_at < NOW)을 삭제. members 는 CASCADE 로 동반 삭제.
 * @return int 삭제된 방 수.
 */
function cleanup_expired_rooms(): int
{
    $stmt = q('DELETE FROM rooms WHERE expires_at < NOW()');
    return $stmt->rowCount();
}

// cron 으로 직접 실행될 때만 동작(include 시에는 함수 정의만).
if (PHP_SAPI === 'cli' && isset($argv) && realpath($argv[0]) === realpath(__FILE__)) {
    $deleted = cleanup_expired_rooms();
    fwrite(STDOUT, "lumi cleanup: removed {$deleted} expired room(s)\n");
}
