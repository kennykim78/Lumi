/**
 * `0248` 조건 4-c 의 잠금 — ★**등재 둘이 살아 있고, 내려갈 조건이 값으로 선다**.
 *
 * ⚠️보는 것: ① 로더가 `relationship` 을 **가져가고 빈 배열**을 넘긴다(바뀌면 운다 — 내려라) ·
 *    ② 옛 판 넷의 `d-report` 가 **D** 다(바뀌면 운다) · 규칙 블록 읽기가 **모르면 던진다**(뮤테이션).
 *    안 보는 것: 그 둘을 **고쳐야 하나**(⛔감독 자리).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure, verdictIn, NOTES, OLD_CELLMAPS } from './0248-notes.mjs';

test('N1 ★등재 ① — 로더가 `relationship` 을 가져가고 **빈 배열**을 넘긴다(바뀌면 등재를 내려라)', async () => {
  const m = await measure();
  assert.equal(m.loader.ran, true, '로더를 못 돌렸다');
  assert.equal(m.loader.live, true,
    '★★로더가 바뀌었다 — `relationship` 을 안 가져가거나 셀을 넘긴다 ⇒ 등재 「옛 relationship 로더」를 내려라');
  assert.ok(NOTES.loader.retireWhen.includes('내린다'), '★내려갈 조건이 없다');
});

test('N2 ★등재 ② — 옛 판 넷의 `d-report` 는 D 다 · v1 만 B(바뀌면 등재를 다시 읽어라)', async () => {
  const m = await measure();
  assert.equal(m.oldCellMaps.rows.length, OLD_CELLMAPS.length);
  assert.ok(m.oldCellMaps.rows.every((r) => r.exists), '★옛 판 파일이 없어졌다 — 등재 「옛 판 cell-map 넷」을 내려라');
  assert.equal(m.oldCellMaps.stillD, OLD_CELLMAPS.length, '★옛 판의 `d-report` 가 D 가 아니게 됐다 — 등재를 다시 읽어라');
  assert.equal(m.oldCellMaps.v1, 'B', '★v1 의 `d-report` 가 B 가 아니다 — `0246` 수리가 되돌아갔다');
  assert.ok(NOTES.oldCellMaps.retireWhen.includes('내린다'));
});

test('N3 ★규칙 블록 읽기 — 블록 안의 verdict 만 · **모르면 던진다**(뮤테이션)', () => {
  const src = [
    "  { id: 'a-x', when: (c) => true,",
    "    verdict: 'A' },",
    "  { id: 'd-report', when: (c) => c.file === 'report',",
    "    slot: null, verdict: 'D',",
    "  { id: 'd-next', verdict: 'B' },",
  ].join('\n');
  assert.equal(verdictIn(src, 'd-report'), 'D');
  assert.equal(verdictIn(src, 'a-x'), 'A');
  /* ★블록에 verdict 가 없으면 **다음 규칙의 것을 빌려 오지 않는다**. */
  assert.throws(() => verdictIn("  { id: 'd-report', slot: null },\n  { id: 'd-next', verdict: 'B' },", 'd-report'), /verdict/);
  assert.throws(() => verdictIn(src, 'no-such'), /못 찾았다/);
});
