/**
 * **07장 §4-1-3 잠금 — 흐름 걸음의 「오늘」**(2026-10-02 · 판정 `0334 §2-1` · §3 C1ⓑ · 60 일 창 `0334 §9-2`).
 *
 * 규칙(장 글자 그대로): 흐름 걸음 밴드 = `directional.bToA.band` 를 오늘 합 `s` 로 한 단 옮긴 값.
 *   `s` = `current.a.band` · `current.b.band` 의 favor 단계 합(hard −2 · caution −1 · neutral 0 · smooth +1 · good +2) ·
 *   `s ≥ +2` → 한 단 위 · `s ≤ −2` → 한 단 아래 · 그 밖 그대로 · 5 단 끝에서 멈춘다 ·
 *   `current` 한쪽이 `null` 이면 그쪽은 합에 안 넣는다 · `bToA` 가 `null` 이면 서지 않는다(`current` 로 세우지 않는다).
 *
 * 자 넷:
 *   F1 ★**독립 재계산과 같다** — 대조기는 엔진 코드를 안 빌린다(밴드 차례·단계 값·문턱을 이 파일이 따로 적는다).
 *      `bToA` 가 있는 판 전부에서 `relation.flowStep` = 재계산 · 없는 판 전부에서 `null` · 절대수로 센다.
 *   F2 ★**날마다 움직인다** — 같은 두 사람의 30 일에서 `to` 가 바뀐 짝이 있다(죽은 축이 아니다) ·
 *      그리고 `current` 를 뺀 규칙(`to = from`)과 **다른 판이 있다**(안 다르면 F1 이 「옮김 0」을 잠근다).
 *   F3 ★**freeze** — `flowStep` 을 걷어 낸 `judgePair` 출력 전부(두 사람 트레이스 · 관계 · 타로 · 합류)와
 *      궁합 덱 시드(`pairDeckId`·`deckOrder`)가 **HEAD(`62677ff`) 와 바이트 동일**(sha256 · 판 수 절대수).
 *      digest 는 HEAD 워크트리에서 같은 격자로 뜬 값이다(`_workspace/0334/c1b/freeze-head.stdout`).
 *   F4 새 키는 **끝에 하나** — 옛 키 차례 그대로 + `flowStep` · 트레이스 키 넷(`from`·`s`·`step`·`to`).
 *
 * ⚠️★**이 자가 못 보는 것**: 이 규칙이 「맞는가」(1 차 출처 없음 · 분포는 `0334 §9-2` 측정이 봤다) ·
 *   화면이 이 필드를 읽는가(`web/v2CoupleFlowToday.test.js` 몫) · 보드(09장 30 행 · 이번 범위 밖).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1) — 주석만.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { judgePair } from './judge.js';
import * as RJ from './relation-judgment.js';
import { sajuProfile } from './saju.js';
import { deckOrder, pairDeckId } from './tarot2/spread.js';

const { relationJudgment } = RJ;
const judgePairNatal = (birth, hour) => sajuProfile(birth, hour);

/* ── 대조기(엔진 코드를 안 빌린다) ── */
const ORDER = ['hard', 'caution', 'neutral', 'smooth', 'good'];
const STAGE = new Map([['hard', -2], ['caution', -1], ['neutral', 0], ['smooth', 1], ['good', 2]]);
function expectFlow(bToA, cur) {
  if (bToA === null) return null;
  let s = 0;
  for (const side of [cur.a, cur.b]) {
    if (side === null) continue;
    if (!STAGE.has(side.band)) throw new Error(`unknown band ${side.band}`);
    s += STAGE.get(side.band);
  }
  const step = s >= 2 ? 1 : (s <= -2 ? -1 : 0);
  const at = ORDER.indexOf(bToA.band);
  if (at < 0) throw new Error(`unknown band ${bToA.band}`);
  const to = ORDER[Math.min(ORDER.length - 1, Math.max(0, at + step))];
  return { from: bToA.band, s, step, to };
}

/* ── 격자(결정론 · 난수 0) ── */
const SELVES = [
  { birth: '1960-01-01', hour: 0 }, { birth: '1966-07-19', hour: 7 }, { birth: '1972-02-04' },
  { birth: '1978-11-30', hour: 14 }, { birth: '1984-05-12', hour: 21 }, { birth: '1990-05-17', hour: 10 },
  { birth: '1996-09-09' }, { birth: '2004-12-24', hour: 23 },
];
const PARTNERS = [
  { birth: '1961-03-18', hour: 3 }, { birth: '1967-08-08' }, { birth: '1973-10-10', hour: 11 },
  { birth: '1985-12-24' }, { birth: '1988-02-29', hour: 5 }, { birth: '1992-12-31', hour: 7 },
  { birth: '1999-06-01', hour: 18 }, { birth: '2008-04-15' },
];
/** F1·F1-b add one uncertain-strength person on each side (07 §4-1-2 null samples · web/v2CoupleNull.test.js) —
 *  self 1960-01-06 -> current.a null with bToA present · partner 1960-07-07 -> bToA null with current.a present.
 *  The freeze grid (F3) keeps SELVES x PARTNERS as measured at HEAD. */
const SELVES_X = [...SELVES, { birth: '1960-01-06' }];
const PARTNERS_X = [...PARTNERS, { birth: '1960-07-07' }];
const DAY = 86400000;
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const daysFrom = (start, n) => Array.from({ length: n }, (_, i) => iso(Date.parse(`${start}T00:00:00Z`) + i * DAY));

test('F1 ★relation.flowStep equals an independent recomputation of 07 §4-1-3 — every board, absolute counts', (t) => {
  let stood = 0;
  let notStood = 0;
  let moved = 0;
  for (const a of SELVES_X) for (const b of PARTNERS_X) for (const when of daysFrom('2026-08-05', 30)) {
    const r = judgePair(a, b, when, null).relation;
    const want = expectFlow(r.directional.bToA, r.current);
    assert.deepEqual(r.flowStep, want, `${a.birth}x${b.birth}@${when}`);
    if (want === null) notStood += 1; else { stood += 1; if (want.to !== want.from) moved += 1; }
  }
  assert.equal(stood + notStood, SELVES_X.length * PARTNERS_X.length * 30);
  t.diagnostic(`F1 boards ${stood + notStood} · stood ${stood} · not stood ${notStood} · moved ${moved}`);
  assert.ok(stood > 0 && moved > 0, `vacuous: stood ${stood} moved ${moved}`);
  // the grid also carries boards where the step does not stand (bToA null) — otherwise the null branch is unlocked
  assert.ok(notStood > 0, `the null branch is never exercised (notStood ${notStood})`);
});

test('F1-b ★null sides — bToA null never stands; a null current side is left out of the sum (not filled)', () => {
  assert.equal(typeof RJ.flowStepOf, 'function', 'engine must export the rule (07 §4-1-3)');
  // every band x every current pair (incl. null) — the engine rule against the recomputation, 5 x 6 x 6 = 180 cells
  const sides = [null, ...ORDER.map((band) => ({ band }))];
  let cells = 0;
  for (const band of ORDER) for (const a of sides) for (const b of sides) {
    assert.deepEqual(RJ.flowStepOf({ band }, { a, b }), expectFlow({ band }, { a, b }), `${band} ${a && a.band} ${b && b.band}`);
    cells += 1;
  }
  assert.equal(cells, 180);
  for (const a of sides) for (const b of sides) assert.equal(RJ.flowStepOf(null, { a, b }), null);
  // a null side is left out: one side null, the other good (+2) -> one step up (not "averaged" with a filled 0)
  assert.deepEqual(RJ.flowStepOf({ band: 'neutral' }, { a: null, b: { band: 'good' } }), { from: 'neutral', s: 2, step: 1, to: 'smooth' });
  // ends stop, step still records the attempted move
  assert.deepEqual(RJ.flowStepOf({ band: 'good' }, { a: { band: 'good' }, b: { band: 'smooth' } }), { from: 'good', s: 3, step: 1, to: 'good' });
  assert.deepEqual(RJ.flowStepOf({ band: 'hard' }, { a: { band: 'hard' }, b: null }), { from: 'hard', s: -2, step: -1, to: 'hard' });
  // unknown band -> throws (no silent fallback)
  assert.throws(() => RJ.flowStepOf({ band: 'meh' }, { a: null, b: null }), /unknown band/);
  assert.throws(() => RJ.flowStepOf({ band: 'good' }, { a: { band: 'meh' }, b: null }), /unknown band/);
  // engine: no date -> current {a:null,b:null} -> s 0 -> unchanged
  const nod = relationJudgment(
    { natal: judgePairNatal('1990-05-17', 10), judgment: judgePair({ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }, '2026-08-05').a.judgment.yongshin },
    { natal: judgePairNatal('1985-12-24'), judgment: judgePair({ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }, '2026-08-05').b.judgment.yongshin },
    {},
  );
  assert.ok(nod.directional.bToA, 'sample must stand');
  assert.deepEqual(nod.flowStep, { from: nod.directional.bToA.band, s: 0, step: 0, to: nod.directional.bToA.band });
  // an uncertain-strength partner: bToA null -> flowStep null even though current.a exists
  let seenNullWithCurrent = 0;
  let seenCurrentNullStood = 0;
  for (const a of SELVES_X) for (const b of PARTNERS_X) {
    const r = judgePair(a, b, '2026-08-05', null).relation;
    if (r.directional.bToA === null) {
      assert.equal(r.flowStep, null);
      if (r.current.a !== null) seenNullWithCurrent += 1;
    } else if (r.current.a === null) {
      seenCurrentNullStood += 1;
      assert.deepEqual(r.flowStep, expectFlow(r.directional.bToA, r.current));
    }
  }
  assert.ok(seenCurrentNullStood > 0, 'never saw a standing step with current.a null — the left-out branch is unlocked on real data');
  assert.ok(seenNullWithCurrent > 0, 'never saw bToA null with current.a present — the "do not stand on current" branch is unlocked');
});

test('F2 ★the step moves day to day for the same pair — and differs from the rule without current', (t) => {
  let pairsChanged = 0;
  let pairsStood = 0;
  let differsFromNoCurrent = 0;
  for (const a of SELVES) for (const b of PARTNERS) {
    const seen = new Set();
    let stood = false;
    for (const when of daysFrom('2026-08-05', 30)) {
      const f = judgePair(a, b, when, null).relation.flowStep;
      if (!f) continue;
      stood = true;
      seen.add(f.to);
      if (f.to !== f.from) differsFromNoCurrent += 1;
    }
    if (stood) { pairsStood += 1; if (seen.size > 1) pairsChanged += 1; }
  }
  t.diagnostic(`F2 pairs stood ${pairsStood} · changed in 30 days ${pairsChanged} · boards differing from bToA ${differsFromNoCurrent}`);
  assert.ok(pairsStood > 0);
  assert.ok(differsFromNoCurrent > 0, 'flowStep never differs from bToA — the rule is dead');
  // 0334 §9-2: 92.76% of combos change inside the window — here a smaller grid, so only "most"
  assert.ok(pairsChanged / pairsStood >= 0.8, `changed ${pairsChanged}/${pairsStood}`);
});

/* ── F3 freeze ── */
const FREEZE_DAYS = ['2026-01-02', '2026-03-03', '2026-08-05', '2026-08-06', '2026-10-02', '2027-02-04'];
const FREEZE_FACES = [null, 'work'];
/** HEAD 62677ff digest — measured in a HEAD worktree with this same grid (see header). */
const HEAD_DIGEST = 'd2760db9e95b4e721214be471d12ffdaf26044dee3d5f1d6e3fb058291e2095f';
const HEAD_BOARDS = SELVES.length * PARTNERS.length * FREEZE_DAYS.length * (FREEZE_FACES.length + 1);
const HEAD_RELATION_KEYS = ['natal', 'directional', 'current', 'why'];

/** Same serialisation as the HEAD probe: judgePair output minus relation.flowStep, plus the couple deck seed. */
export function freezeDigest() {
  const h = createHash('sha256');
  let n = 0;
  for (const a of SELVES) for (const b of PARTNERS) for (const when of FREEZE_DAYS) {
    for (const face of FREEZE_FACES) {
      const out = judgePair(a, b, when, face);
      delete out.relation.flowStep;
      h.update(JSON.stringify(out)); h.update('\n'); n += 1;
    }
    const picks = deckOrder(pairDeckId(`p:${a.birth}`, `p:${b.birth}`), when).slice(0, 2);
    const withT = judgePair(a, b, when, null, { tarot: { spread: 'pair-2', picks } });
    delete withT.relation.flowStep;
    h.update(JSON.stringify(picks)); h.update(JSON.stringify(withT)); h.update('\n'); n += 1;
  }
  return { digest: h.digest('hex'), boards: n };
}

test('F3 ★freeze — everything except the new field is byte-identical to HEAD (judgePair + couple deck seed)', () => {
  const { digest, boards } = freezeDigest();
  assert.equal(boards, HEAD_BOARDS);
  assert.equal(digest, HEAD_DIGEST, 'an existing field or seed moved');
});

test('F4 the new key is one, at the end — old key order kept · trace carries from, s, step, to', () => {
  const r = judgePair({ birth: '1990-05-17', hour: 10 }, { birth: '1985-12-24' }, '2026-08-05', null).relation;
  assert.deepEqual(Object.keys(r), [...HEAD_RELATION_KEYS, 'flowStep']);
  assert.deepEqual(Object.keys(r.flowStep), ['from', 's', 'step', 'to']);
});
