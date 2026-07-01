<?php
/**
 * LUMI — 사람·히스토리 저장 (스텁).
 * 사람 저장 = 결과의 부산물(선입력 강요 금지) — 클라가 공유 후 저장 요청.
 * 제3자 데이터 최소화. saved_people 테이블 사용.
 */

declare(strict_types=1);

require_once __DIR__ . '/db.php';

// B3: 공유 후 저장 제안 → saved_people append(owner_id·birth·nickname·relation).
//     모든 쿼리는 q() prepared 헬퍼 사용. 익명 owner_id.
json_out(['error' => 'not_implemented', 'message' => 'save 는 B3 에서 구현'], 501);
