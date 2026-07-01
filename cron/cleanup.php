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

/**
 * 미완료 리포트 주문 정리 (M2 · PDPL 데이터 최소화).
 *   pending/failed/canceled 이면서 24시간 지난 주문 삭제. paid 는 보존(회계 정책 별도).
 *   → 미결제 pair_key/주문 잔존 최소화. idx_status_created 로 스캔.
 * @return int 삭제된 주문 수.
 */
function cleanup_stale_reports(): int
{
    $stmt = q(
        "DELETE FROM reports
         WHERE status IN ('pending','failed','canceled')
           AND created_at < NOW() - INTERVAL 24 HOUR"
    );
    return $stmt->rowCount();
}

// cron 으로 직접 실행될 때만 동작(include 시에는 함수 정의만).
if (PHP_SAPI === 'cli' && isset($argv) && realpath($argv[0]) === realpath(__FILE__)) {
    $rooms   = cleanup_expired_rooms();
    $reports = cleanup_stale_reports();
    fwrite(STDOUT, "lumi cleanup: removed {$rooms} expired room(s), {$reports} stale report(s)\n");
}
