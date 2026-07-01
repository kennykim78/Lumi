<?php
/**
 * LUMI — 유료 관계 리포트 + 결제 (스텁).
 * 결제 검증은 서버측·멱등(idempotent). reports 테이블 사용.
 */

declare(strict_types=1);

require_once __DIR__ . '/db.php';

// B5: Cafe24 PG(카드·네이버페이) 연동. 결제 검증 서버측·멱등.
//     주문 생성 → PG 콜백 검증 → reports.status=paid. 모든 쿼리 q() prepared.
json_out(['error' => 'not_implemented', 'message' => 'report/결제 는 B5 에서 구현'], 501);
