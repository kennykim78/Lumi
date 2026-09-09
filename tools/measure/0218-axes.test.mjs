/**
 * **축 가르기 잠금** (`0218` 조건 1-a).
 *
 * ★여기서 재는 것: 근거 **인용이 실재하나**(지어낸 근거 0) · 셀이 **하나도 안 새나** ·
 *   두 축 셈의 **항등**(합 − 셀 = 두 축 무리의 셀 수). ⛔**개수 단언 최소**(항등·목록·집합으로).
 * ★안 보는 것: 이 매핑이 **옳은가**(감독 자리) · 처분 · 문장 품질.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { WHY, BUCKETS, split, citationsMissing, cells } from './0218-discovery-axes.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

test('D1 — 근거 인용이 그 파일에 **정말 있다** (지어낸 근거 0)', () => {
  assert.deepEqual(citationsMissing(), [], '인용이 그 파일에 없다 — 근거를 지어낸 것이다');
});

test('D2 — 뮤테이션: 가짜 인용은 **잡힌다** (D1 이 공허하지 않다)', () => {
  // ⛔실제 목록을 안 건드린다 — 같은 잣대를 합성 입력에 대 본다.
  const bogus = [['web/reasonSource.js', 'ZZ-이 문장은 그 파일에 없다-ZZ']];
  const missing = bogus.filter(([f, n]) => !readFileSync(join(ROOT, f), 'utf8').includes(n));
  assert.equal(missing.length, 1, '가짜 인용을 못 물었다 — D1 의 잣대가 없는 것이다');
});

test('D3 — 셀이 하나도 안 샌다 (무리에 안 붙으면 `split` 이 터진다)', () => {
  const r = split();
  assert.equal(r.cells, cells().length, '센 셀과 원자료 셀이 다르다');
  assert.equal(r.groups.reduce((n, g) => n + g.cells, 0), r.cells, '무리 합이 셀 수와 다르다');
});

test('D4 — 두 축 셈의 **항등** — 합 − 셀 = 두 축 무리의 셀 수', () => {
  const r = split();
  const twoAxis = r.groups.filter((g) => g.axes.length === 2).reduce((n, g) => n + g.cells, 0);
  assert.equal(r.counted - r.cells, twoAxis,
    '넘은 수가 두 축 무리의 셀 수와 안 맞는다 — 어디선가 한 번 더 세거나 덜 셌다');
  assert.equal(r.overflow, twoAxis);
});

test('D5 — 축 이름은 발주가 준 넷뿐이다 (자가 지어낸 이름 0)', () => {
  const names = new Set(Object.keys(BUCKETS));
  for (const g of WHY) for (const a of g.axes) assert.ok(names.has(a), `모르는 축 이름: ${a}`);
});

test('D6 — 무리 정규식이 **겹치지 않는다** (겹치면 먼저 걸린 쪽으로 조용히 몰린다)', () => {
  const paths = cells().map((r) => String(r.shape).replace(/^discovery:/, ''));
  for (const p of paths) {
    const hit = WHY.filter((w) => w.match.test(p));
    assert.equal(hit.length, 1, `${p} 가 ${hit.length} 무리에 걸린다 — 정규식이 겹친다`);
  }
});
