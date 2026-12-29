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

/**
 * 만료된 공유 링크(6i · lumi_shares.expires_at < NOW) 삭제. TTL 7일(share.php SHARE_TTL_DAYS).
 *   ★ 테이블명 lumi_shares(NOT shares) — 공유 DB(edurun) 테이블 충돌 회피.
 *   ★ 정책: 무기한 보관 금지 — 링크는 유한 수명. share.php get 은 lazy 만료 판정(만료 행은
 *     이미 not_found)이라 여기 삭제는 저장 최소화(PDPL) 목적. idx_share_expires 로 스캔.
 *   ★ 프로덕션 Cafe24 는 php CLI/crontab 이 없어 이 경로가 안 돌 수 있다 → 실삭제 1차 책임은
 *     share.php create 가 매번 하는 lazy DELETE. 이 함수는 백업 경로.
 * @return int 삭제된 공유 수.
 */
function cleanup_expired_shares(): int
{
    $stmt = q('DELETE FROM lumi_shares WHERE expires_at < NOW()');
    return $stmt->rowCount();
}

/**
 * 마지막 저장·수정 후 1년 지난 저장한 사람 삭제. updated_at 이 빈 옛 행은 created_at 으로 센다.
 *   양쪽 비교 모두 DB 시계. save.php 의 create·list 가 요청 중에 부른다(cron 은 백업).
 * @return int 삭제된 사람 수.
 */
function cleanup_old_saved_people(): int
{
    // Unanswered invites live 30 days. Ones issued before invited_at existed start counting now.
    q('UPDATE saved_people SET invited_at = NOW() WHERE upgrade_token IS NOT NULL AND invited_at IS NULL');
    q(
        "DELETE FROM saved_people
          WHERE upgrade_token IS NOT NULL AND invited_at < NOW() - INTERVAL 30 DAY
            AND birth = '' AND nickname IS NULL"
    );
    q(
        'UPDATE saved_people SET upgrade_token = NULL, push_token = NULL
          WHERE upgrade_token IS NOT NULL AND invited_at < NOW() - INTERVAL 30 DAY'
    );

    $stmt = q(
        'DELETE FROM saved_people
          WHERE updated_at < NOW() - INTERVAL 1 YEAR
             OR (updated_at IS NULL AND created_at < NOW() - INTERVAL 1 YEAR)'
    );
    return $stmt->rowCount();
}

// cron 으로 직접 실행될 때만 동작(include 시에는 함수 정의만).
if (PHP_SAPI === 'cli' && isset($argv) && realpath($argv[0]) === realpath(__FILE__)) {
    $rooms   = cleanup_expired_rooms();
    $reports = cleanup_stale_reports();
    $shares  = cleanup_expired_shares();
    $people  = cleanup_old_saved_people();
    fwrite(STDOUT, "lumi cleanup: removed {$rooms} expired room(s), {$reports} stale report(s), {$shares} expired share(s), {$people} old saved person(s)\n");
}
