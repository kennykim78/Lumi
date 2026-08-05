/**
 * 커버리지 매트릭스 **뮤테이션 잠금**.
 *
 * 규율(문자열을 구조로 해석하는 코드 §1) — 고치기 전에 그 결함을 실제로 잡는지 보이고, 고친 뒤 0 을 보인다.
 * 이 도구가 존재하는 이유는 딱 하나다: **라이브에 새 아트보드가 와도 어느 표에도 안 나타나던 것**.
 * 그러니 그 형태(M2)를 먼저 잠근다. 나머지는 선언이 썩는 경로들이다.
 *
 * 커버리지는 **절대수로 찍는다**("통과"만 찍으면 예외 하나 없이 결과가 나온 상태와 구별이 안 된다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { matrix, counts, ART_STATUS, E_EVIDENCE_MAX } from './comp-coverage-matrix.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = readFileSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'), 'utf8');

/** 현행 등재본 = 기준선. 여기서 FAIL 이 나면 뮤테이션 결과를 해석할 수 없다. */
test('베이스라인 — 아트보드 70 · FAIL 0 · 상태 개수 절대수', () => {
  const { rows, fails } = matrix(LIVE);
  assert.equal(fails.length, 0, `기준선 FAIL: ${fails.join(' / ')}`);
  assert.equal(rows.length, 70);
  const c = counts(rows);
  assert.deepEqual(
    { 구현됨: c['구현됨'], 미이식: c['미이식'], 미구현: c['미구현'], superseded: c['superseded'], 비화면: c['비화면'] },
    { 구현됨: 32, 미이식: 15, 미구현: 21, superseded: 1, 비화면: 1 },
  );
  assert.equal(rows.filter((r) => r.status === '미등재').length, 0);
});

/** M1 — 선언을 지우면 그 아트보드가 "미등재"로 터진다(표에서 조용히 사라지지 않는다). */
test('M1 선언 제거 → 미등재 FAIL', () => {
  const mutated = ART_STATUS.filter((s) => s.art !== '13d');
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('13d') && f.includes('미등재')).length, 1, fails.join(' / '));
});

/**
 * M2 — **이번 사고의 형태.** 라이브에 새 아트보드가 prepend 됐는데 어느 표에도 없다.
 * 예전 표(미러→아트보드)는 행이 미러라 이 상황에서 **아무 신호도 내지 않았다.**
 */
test('M2 신규 아트보드 도착 → 미등재 FAIL (사고 재현)', () => {
  const injected = '<span id="16a"></span><div style="width:430px;flex:none;"><div>새 시안</div></div>' + LIVE;
  const base = matrix(LIVE);
  const { rows, fails } = matrix(injected);
  assert.equal(rows.length, base.rows.length + 1);
  assert.equal(fails.filter((f) => f.startsWith('16a') && f.includes('미등재')).length, 1, fails.join(' / '));
});

/** M3 — '미구현' 선언인데 impl 이 붙어 있다(선언 자체가 모순). */
test('M3 미구현 + impl → 선언 모순 FAIL', () => {
  const mutated = ART_STATUS.map((s) => (s.art === '13a' ? { ...s, impl: 'web/app.js' } : s));
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('13a') && f.includes('선언 모순')).length, 1, fails.join(' / '));
});

/** M4 — impl 경로가 실재하지 않는다("모르면 터진다" — 조용한 0 매치 금지). */
test('M4 impl 경로 부재 → FAIL', () => {
  const mutated = ART_STATUS.map((s) => (s.art === '9a' ? { ...s, impl: 'web/ui/feedback/없는파일.js' } : s));
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('9a') && f.includes('impl 경로 부재')).length, 1, fails.join(' / '));
});

/** M5 — 미러가 있는 아트보드를 ART_STATUS 에도 선언(두 소스가 갈린다). */
test('M5 이중 선언 → FAIL', () => {
  const mutated = [...ART_STATUS, { art: '6c', status: '미구현', impl: '', note: '중복' }];
  const { fails } = matrix(LIVE, mutated);
  assert.equal(fails.filter((f) => f.includes('6c') && f.includes('이중 선언')).length, 1, fails.join(' / '));
});

/**
 * M6 — 구현이 끝났는데 '미구현'으로 남아 있다(선언 부패).
 * `6i` 는 실제로 제품이 그리는 화면이라 증거가 상한을 넘는다.
 */
test('M6 구현된 화면을 미구현으로 선언 → 선언 부패 FAIL', () => {
  const mutated = ART_STATUS.map((s) => (s.art === '6i' ? { ...s, status: '미구현', impl: '' } : s));
  const { fails } = matrix(LIVE, mutated);
  const hit = fails.filter((f) => f.includes('6i') && f.includes('선언 부패'));
  assert.equal(hit.length, 1, fails.join(' / '));
  assert.match(hit[0], new RegExp(`상한 ${E_EVIDENCE_MAX}`));
});

/** M7 — 반대 방향. ART_MIRROR 가 가리키는 아트보드가 라이브에서 사라졌다. */
test('M7 아트보드 소실 → 반대 방향 FAIL', () => {
  const removed = LIVE.replace('<span id="6c"', '<span id="6zz"');
  const { fails } = matrix(removed);
  assert.equal(fails.filter((f) => f.includes('6c') && f.includes('라이브에 없다')).length, 1, fails.join(' / '));
});

/**
 * M8 — 증거 축의 **맹점을 명시적으로 잠근다.** 흔한 크롬 단어 충돌 때문에 미구현 아트보드도
 * 1~2건이 뜬다. 상한이 이 실측값 위에 있다는 것을 테스트로 못박아 둔다(상한을 낮추면 여기서 터진다).
 */
test('M8 미구현 21개의 증거 최대치가 상한 이하 — 자동분류 기각의 근거', () => {
  const { rows } = matrix(LIVE);
  const e = rows.filter((r) => r.status === '미구현');
  assert.equal(e.length, 21);
  const max = Math.max(...e.map((r) => r.hits));
  assert.equal(max, 2);
  assert.ok(max <= E_EVIDENCE_MAX, `실측 최대 ${max} > 상한 ${E_EVIDENCE_MAX}`);
});
