/**
 * `0253` 조건 ② 의 잠금 — ★**`{attract}` = 용신 有無 × 희신 有無 · null 이면 걸음 안 섬**.
 *   정의대로 다시 센 값과 같고 · 틀린 꼴 넷을 **각각** 문다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTRACT_BRANCHES, attractBranch, measure, WRONG } from './0253-attract-rule.mjs';
import { attractRows } from './0253-pack-seat.mjs';

const M = measure(1000);

test('AR1 ★갈래 넷의 글자·차례가 발주 `0253 §1-ⓑ` 표와 같다', () => {
  assert.deepEqual(attractRows().map((r) => r.label), ATTRACT_BRANCHES.map((b) => b.label));
  assert.equal(new Set(ATTRACT_BRANCHES.map((b) => `${b.yong}|${b.hee}`)).size, 4, '★(용신, 희신) 조합이 넷을 다 덮지 않는다');
  for (const b of ATTRACT_BRANCHES) assert.ok(!b.id.includes(' · '), `★id 에 「 · 」가 있다 — 재료표 이름을 쪼개는 자가 오독한다: ${b.id}`);
});

test('AR2 ★있음은 **개수 > 0** 이다 — 0 과 1 사이에서만 갈린다 · null 은 null · 모르면 던진다', () => {
  const d = (yong, heeCount) => ({ count: yong + heeCount, total: 8, detail: { yong, heeCount } });
  assert.equal(attractBranch(d(1, 1)).label, '용신 있음 · 희신 있음');
  assert.equal(attractBranch(d(3, 0)).label, '용신 있음 · 희신 없음');
  assert.equal(attractBranch(d(0, 2)).label, '용신 없음 · 희신 있음');
  assert.equal(attractBranch(d(0, 0)).label, '용신 없음 · 희신 없음');
  assert.equal(attractBranch(d(4, 4)).id, attractBranch(d(1, 1)).id, '★개수가 갈래를 가르면 밴드로 접은 것이다');
  assert.equal(attractBranch(null), null);
  assert.throws(() => attractBranch({ count: 1 }), /모르는 모양/);
});

test('AR3 ★★1,000 판 — 정의대로 다시 센 값과 **전부** 같고 · 넷이 다 선다 · null 은 걸음 안 섬', () => {
  assert.equal(M.pairs, 1000);
  assert.equal(M.agree, 1000, `★다시 센 값과 갈린 판이 있다 — ${JSON.stringify(M.disagree)}`);
  for (const b of ATTRACT_BRANCHES) assert.ok(M.dist[b.id] > 0, `★갈래 「${b.label}」가 표본에서 0 — 그 문구는 안 뜬다`);
  assert.equal(Object.values(M.dist).reduce((a, n) => a + n, 0), 1000);
  assert.ok(M.dist.null > 0, '★null 판이 0 — 「걸음 안 섬」 갈래를 표본이 못 본다');
});

test('AR4 ★★틀린 꼴 넷을 **각각** 문다(0 이면 그 꼴을 못 보는 자다)', () => {
  assert.deepEqual(Object.keys(WRONG).sort(), ['bandFold', 'countFold', 'favorBand', 'swap']);
  for (const [k, v] of Object.entries(M.wrong)) assert.ok(v > 0, `★틀린 꼴 \`${k}\` 이 규칙과 한 판도 안 갈린다`);
});
