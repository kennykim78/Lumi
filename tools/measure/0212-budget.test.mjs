/**
 * 문구 예산표 ↔ 팩 뼈대 잠금 (`0212` 조건 1·2).
 *
 * ★여기서 재는 것: **예산표의 자리 수와 뼈대의 키 수가 같은가** · 값이 **전부 빈 문자열**인가 ·
 *   축 사전이 **엔진 상수에서** 오는가 · 읽을 수 없는 축을 **지어내지 않았는가**.
 * ★안 보는 것: 예산이 **맞는 수인가**(그건 09장이 조건을 얼마나 적었느냐의 함수다) · 문장 품질.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { budget, keysOf, AXES, facesOf, faceCount, axesOf } from './0212-copy-budget.mjs';
import { buildSkeleton, DIR } from './0212-pack-skeleton.mjs';

test('P1 — the budget and the skeleton agree by construction, and keys are unique', () => {
  const b = budget(6).totals;
  const { keys } = keysOf(6);
  assert.equal(keys.length, b.step + b.rep + b.tarotB + b.tarotC,
    '예산표의 「써야 하는 것」과 뼈대 키 수가 다르면 한쪽이 깨진 것이다');
  assert.equal(new Set(keys).size, keys.length, '키가 겹친다');
});

test('P2 — every skeleton value is the empty string (no placeholder sentences)', () => {
  const { files } = buildSkeleton();
  let n = 0;
  for (const f of files) {
    if (!f.path.endsWith('.json')) continue;
    const obj = JSON.parse(f.body);
    for (const [k, v] of Object.entries(obj)) {
      assert.equal(v, '', `${k} 에 값이 들어 있다 — 뼈대는 이름만이다`);
      n += 1;
    }
  }
  assert.ok(n > 300, `키 ${n} — 파싱이 비면 위 단언이 공허하다`);
});

test('P3 — what is on disk equals what the generator makes', { skip: !existsSync(DIR) && '뼈대 미생성' }, () => {
  for (const f of buildSkeleton().files) {
    const p = join(DIR, f.path);
    assert.ok(existsSync(p), `없다: ${f.path} — \`node tools/measure/0212-pack-skeleton.mjs\``);
    assert.equal(readFileSync(p, 'utf8'), f.body, `낡았다: ${f.path}`);
  }
});

test('P4 — axis numbers come from engine constants, not from a typed-in number', () => {
  assert.equal(AXES['today.favor.band'].n, FAVOR_BANDS.length);
  assert.deepEqual(AXES['today.favor.band'].values, FAVOR_BANDS.map((x) => x.band));
  // every entry carries its source
  for (const [k, v] of Object.entries(AXES)) {
    assert.ok(v.why && v.why.length > 5, `${k}: 수의 근거가 없다`);
    assert.ok(Number.isInteger(v.n) && v.n >= 0, `${k}: n 이 정수가 아니다`);
    if (v.values) assert.equal(v.values.length, v.n, `${k}: 이름 수와 n 이 다르다`);
  }
});

test('P5 — the longest key wins, so a nested field is not counted twice', () => {
  /* ⚠️실측 사고: `today.favor.band` 가 `today.favor` 도 물어 `{signal0}` 이 5×5×4×4 = 2,000 이 됐다. */
  /* ⚠️수가 아니라 **무엇을 물었는지**로 든다 — 「2」는 어느 둘인지 말하지 않고,
   *   `count-locks` 가 「훑은 결과를 절대수로 잠갔다」로 물기도 한다(실측). */
  const hits = axesOf('`today.favor.band` + `judgment.strength.band`');
  assert.deepEqual(hits.map((h) => h.key), ['judgment.strength.band', 'today.favor.band'],
    '긴 키가 먼저 물고, 짧은 키(`today.favor`)는 가려져야 한다');
  assert.equal(hits.reduce((n, h) => n * h.n, 1), FAVOR_BANDS.length * 4);
  // a bare 합류 must NOT be read as 08 ch. §7 agree (that word also appears in the 궁합 rows)
  const pairCell = '`relation.natal.aToB` · `relation.directional.aToB` · 합류 · 합류 문단';
  assert.deepEqual(axesOf(pairCell).map((h) => h.key), ['relation.directional'],
    '궁합 행의 「합류」를 08장 §7 agree 로 읽으면 안 된다');
  assert.equal(axesOf('`today` + `tarot` 합류').some((h) => h.key === '`tarot` 합류'), true);
});

test('P6 — faces are read from the chapter column, and the parenthesised group counts as four', () => {
  assert.deepEqual(facesOf('today'), ['today']);
  assert.deepEqual(facesOf('couple(friend·lover·work)'), ['couple', 'friend', 'lover', 'work']);
  assert.equal(faceCount('couple(friend·lover·work)'), 4, '선언이 「궁합 계열 넷」이라고 말한다');
  assert.equal(faceCount('today · couple(상대 보기)'), 5);
  assert.equal(faceCount('all', 6), 6);
  assert.equal(faceCount('all', 3), 3, '`all` 의 알갱이는 부르는 쪽이 정한다 — 두 값을 다 낸다');
  assert.equal(faceCount(''), 0);
});

test('P7 — unreadable axes make no keys, and that count is reported (never invented)', () => {
  const { unknownSlots, positional, keys } = keysOf(6);
  assert.ok(unknownSlots > 0, '★`?` 가 0 이면 이 축을 못 본 것이다 — 09장이 조건을 다 적지 않았다');
  // a `?` slot must not appear in any key
  const unreadable = ['boardPair', 'p1', 'daeun', 'revealed', 'pillar_y'];
  for (const s of unreadable) {
    assert.equal(keys.some((k) => k.startsWith(`step.${s}.`)), false, `${s} 는 조건을 모르는데 키가 생겼다`);
  }
  assert.ok(positional >= 0);
  // and a readable one must
  assert.ok(keys.some((k) => k.startsWith('step.signal0.')));
});
