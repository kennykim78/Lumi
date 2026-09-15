/**
 * `0248` 조건 3 의 잠금 — ★**「그릴 자리」 판정이 증명 없이 「없다」를 안 내고, 표지가 슬러그를 안 건드린다**.
 *
 * ⚠️보는 것: 한글 셀만 표지로(키·슬러그는 그대로) · 표지끼리 부분 문자열이 안 된다 · 판정 셋의 갈래 —
 *    **보였으면 서 있다 · 증명된 것만 없다 · 나머지는 못 잼** · 후보 덩어리를 **수입**한다.
 *    안 보는 것: 실제 렌더(⛔이 시험은 브라우저를 안 띄운다 — 원자료는 `_workspace/0248/seat-census.json` · CLI 가 N 회 대조).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sentinelizeHangul, markOf, verdicts, candidates, ROUTES, SEED } from './0248-seat-census.mjs';

test('C1 ★한글 셀만 표지로 — 슬러그·키·수는 그대로(엔진이 그것으로 고른다)', () => {
  const src = { kind: 'bestMatch', band: 'good', text: '서로 잘 맞아요', list: ['id-1', '두 번째'], n: 3 };
  assert.deepEqual(sentinelizeHangul(src, 'ZQ7Q'), { kind: 'bestMatch', band: 'good', text: 'ZQ7Q', list: ['id-1', 'ZQ7Q'], n: 3 });
  /* ★표지끼리 부분 문자열이 되지 않는다(1 과 12). */
  assert.equal(markOf(12).includes(markOf(1)), false);
});

test('C2 ★★판정 셋 — 보였으면 **서 있다** · 증명된 것만 **없다** · 나머지는 **못 잼**', () => {
  const cands = [
    { files: ['a'], cells: 10, slots: ['{x}'], stepKeys: 1 },
    { files: ['b'], cells: 20, slots: ['{y}'], stepKeys: 2 },
    { files: ['c'], cells: 30, slots: ['{z}'], stepKeys: 3 },
    { files: ['d'], cells: 40, slots: ['{w}'], stepKeys: 4 },
  ];
  const rows = [
    { id: 'r1', fetched: ['a', 'c'], seen: ['a'] },
    { id: 'r2', fetched: ['b'], seen: [] },
  ];
  const v = verdicts(cands, rows, new Set(['b']));
  assert.deepEqual(v.map((x) => x.verdict), ['서 있다', '없다', '못 잼', '못 잼']);
  /* ★가져갔는데 안 보인 것(c)과 한 번도 안 가져간 것(d)은 **이유가 다르다**. */
  assert.match(v[2].why, /가져간 경로/);
  assert.match(v[3].why, /안 가져갔다/);
  /* ★증명 없이는 「없다」가 안 나온다 — 죽은 목록이 비면 b 도 못 잼이다. */
  assert.equal(verdicts(cands, rows, new Set())[1].verdict, '못 잼');
});

test('C3 ★후보 덩어리를 **수입**하고 경로·시드가 비어 있지 않다', () => {
  const c = candidates();
  assert.ok(c.length >= 2, `후보 덩어리가 ${c.length} 뿐이다`);
  for (const x of c) assert.ok(x.cells > 0 && !x.allNotBuild, '★셀 0 이거나 전부 NOT BUILD 인 덩어리가 후보에 들었다');
  assert.ok(ROUTES.length >= 10, `경로가 ${ROUTES.length} 뿐이다`);
  assert.ok('lumi:anonId' in SEED, '★anonId 를 안 고정했다 — 궁합 시드가 흔들린다');
});
