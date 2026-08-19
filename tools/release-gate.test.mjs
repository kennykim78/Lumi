/**
 * 출시 게이트 — **원래 결함 7건(로케일당)을 첫 테스트 케이스로**(지시 0042 조건 2ⓕ).
 *
 * ★이 검사가 존재하는 이유: 아홉 회차 동안 게이트가 전부 `--wave R#` 였다 —
 *   **만들고 있는 것만 봤고 출시에 필요한 것은 한 번도 안 봤다.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { releaseAudit, scanBlockers, TOKEN, RELEASE_UNTIL, BLIND_SPOT, RELEASE_SCOPE_CEILING, OUT_OF_SCOPE, DOC_ROUTES } from './release-gate.mjs';

const MISSING = !existsSync('content/ko/legal.json') && 'legal 팩 부재';

test('R1 원래 결함 — `LEGAL-REVIEW` 가 로케일당 7건 · 총 14건', { skip: MISSING }, () => {
  const a = releaseAudit();
  // ★축을 적는다: **7 = 로케일당 셀 수** · **14 = 전체 셀 수**. 지시 0042 는 7 로 물었고 둘 다 맞다.
  assert.deepEqual(a.byLocale, { ko: 7, vi: 7 });
  assert.equal(a.total, 14);
  assert.deepEqual(a.locales.sort(), ['ko', 'vi']);
  // 두 종류로 갈린다 — 본문에 섞인 자리표시 ↔ 상단 검토중 배너.
  assert.equal(a.placeholder, 10);
  assert.equal(a.banner, 4);
  assert.equal(a.placeholder + a.banner, a.total, '합 항등');
});

test('R2 사용자 도달 — 두 화면 다 진입점이 있다(`13f` 가 가르쳐 준 축)', { skip: MISSING }, () => {
  const a = releaseAudit();
  assert.equal(a.unreachable, 0, '못 닿는 자리가 있으면 빈칸이 두 겹이다');
  assert.equal(a.reachable, a.total);
  for (const b of a.blockers) {
    assert.ok(b.route, `${b.key}: 라우트가 없다`);
    assert.ok(b.entries.length, `${b.key}: 진입점이 없다`);
  }
  assert.deepEqual(Object.keys(DOC_ROUTES).sort(), ['privacy', 'terms']);
});

test('R3 목록을 지어내지 않는다 — 토큰에서 **파생**한다', { skip: MISSING }, () => {
  // 손으로 적은 차단 목록이 없어야 한다: 토큰이 없으면 결과도 0.
  const all = scanBlockers();
  assert.ok(all.every((b) => b.key && b.locale));
  assert.ok(all.every((b) => b.excerpt.includes(TOKEN)), '토큰이 없는 항목이 섞이면 파생이 아니다');
  // 못 보는 것을 **적어 뒀다**(안 보는 것 ↔ 못 보는 것).
  assert.ok(BLIND_SPOT.length >= 3);
  assert.ok(BLIND_SPOT.some((s) => /토큰이 안 붙은/.test(s)));
});

test('R4 만기는 **사건 결박** — 날짜가 아니다', () => {
  assert.equal(RELEASE_UNTIL.untilKind, '사건');
  assert.match(RELEASE_UNTIL.until, /첫 배포/);
  // 날짜였으면 「없는 날짜에 건 만료」가 된다 — 그 형태를 금지한다.
  assert.ok(!/^\d{4}-\d{2}-\d{2}$/.test(RELEASE_UNTIL.until));
});

test('R5 `vi` 는 출시 범위 미정 — 차단 목록에 **안 들어간다**', { skip: MISSING }, () => {
  assert.match(OUT_OF_SCOPE.status, /넣지 않는다/);
  assert.equal(OUT_OF_SCOPE.count, 1283);
  // ★`13c⑤` 와 같은 자리다 — 두 축이 같은 것을 센다.
  assert.match(OUT_OF_SCOPE.overlapsWith, /13c⑤/);
  // 차단 목록은 legal 토큰만 — VI-TODO 는 안 섞였다.
  const a = releaseAudit();
  assert.ok(a.blockers.every((b) => !b.excerpt.includes('VI-TODO')));
});

test('R6 범위 상한이 **판정과 함께** 나온다 · 만기 축과 줄이 다르다', () => {
  // ★comp-arrival 의 LOCAL_VERIFY_CEILING 선례 — 선언 문서에만 적으면 부패해도 초록이다.
  assert.ok(RELEASE_SCOPE_CEILING.includes('범위 상한'));
  assert.ok(RELEASE_SCOPE_CEILING.includes('토큰이 지목한'), '무엇만 보는지 이름을 대야 한다');
  assert.ok(/안 셌다/.test(RELEASE_SCOPE_CEILING), '「없다」와 「안 셌다」를 갈라야 한다');
  // ⓒ 만기(언제 막나)와 범위(무엇을 보나)를 **같은 문장에 두지 않는다**.
  assert.ok(!/미배포|만기/.test(RELEASE_SCOPE_CEILING), '만기 축이 범위 문장에 섞였다');
  assert.ok(!/토큰이 지목한|범위 상한/.test(RELEASE_UNTIL.why), '범위 축이 만기 문장에 섞였다');
});

test('R7 안 보는 축은 **이미 적은 3항까지** — 지어내지 않았다', () => {
  assert.equal(BLIND_SPOT.length, 3, `지어냈거나 지웠다: ${BLIND_SPOT.length}`);
  assert.ok(BLIND_SPOT.some((s) => /토큰이 안 붙은/.test(s)));
  assert.ok(BLIND_SPOT.some((s) => /legal\.json` 밖/.test(s)));
  assert.ok(BLIND_SPOT.some((s) => /법적 필수성/.test(s)));
});
