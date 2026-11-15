/**
 * **집계 카드 잠금**(2026-08-24 · 지시 `0082` 조건 2ⓓ · 정본 `14c`·`14g`·`14c-2`).
 *
 * ★**컴프의 문장은 값에서 만들어진다** — 「다섯 중 셋이 자정을 넘겨요」는 고정 문안이 아니었다.
 *   여기서 잠그는 것은 **그 자리를 낼지 말지**와 **낼 때 어떤 값이 나오는지**다.
 *
 * ⚠️ **불변 #1** — `engine/` 은 로케일 무관이라 **코드에 한글 문자열을 두지 않는다.**
 *   ★**테스트 이름도 문자열이다** — `board.selection.test.js` 가 영어를 쓰는 이유가 그것이고,
 *   나는 첫 판에 한글로 썼다가 `edit-guard` 에 막혔다(설명은 주석에, 이름·메시지는 영어로).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateVerdict, aggregateCard, topElementTally, MIN_EITHER_SIDE,
  TRAITS, TRAIT_TEMPLATE, unbuildableTraits, activeTraits,
} from './aggregate.js';
import { generateBoard } from './board.js';

/** 발주가 지목한 세 자리(조건 2ⓓ) — 3/5 통과 · 4/5 대체 · 1/5 대체. */
test('A1 the three cases the order names: 3/5 shows, 4/5 and 1/5 fall back', () => {
  const shown = (n, total) => aggregateCard({ traitKey: 'wood', n }, total).shown;
  assert.equal(shown(3, 5), true, '3 of 5: both sides >= 2, so the card is shown');
  assert.equal(shown(4, 5), false, '4 of 5: the remaining 1 would be pointed at');
  assert.equal(shown(1, 5), false, '1 of 5: too few, that one is pointed at');
});

/* ★여집합도 지목이다 — 디자인 회신의 「2~3」은 전체=5의 특수해라 4명 판의 3/4 를 통과시킨다.
 *   일반해 `min(N, 전체−N) >= 2` 가 막는다(감독 정정 · `0066 §1`). */
test('A2 the complement side points too — 3 of 4 must not show', () => {
  const v = aggregateVerdict(3, 4);
  assert.equal(v.ok, false);
  assert.equal(v.code, 'reverse_pointing', 'the complement side is the one being pointed at');
  assert.equal(v.complement, 1);
  // 「해당이 적다」와 「나머지가 적다」는 다른 사실이라 코드를 갈라 낸다.
  assert.equal(aggregateVerdict(1, 5).code, 'pointing');
});

/* 3명 이하 판은 어떤 N 으로도 못 낸다 — `min` 이 절대 2 를 못 넘는다. */
test('A3 rooms of 3 or fewer can never show it, for any N', () => {
  for (const total of [0, 1, 2, 3]) {
    for (let n = 0; n <= total; n += 1) {
      assert.equal(aggregateVerdict(n, total).ok, false,
        `total=${total} n=${n}: min side can never reach ${MIN_EITHER_SIDE}`);
    }
  }
  // 4명 판부터 통과하는 자리가 생긴다 — 경계가 실재하는지 같이 본다.
  assert.equal(aggregateVerdict(2, 4).ok, true);
});

/* ★모르면 지어내지 않는다 — 성향이 없으면 폴백을 만들지 않고 안 낸다. */
test('A4 no trait, no card — never invent a fallback', () => {
  assert.equal(aggregateCard({ traitKey: '', n: 3 }, 5).code, 'no_trait');
  assert.equal(aggregateCard(null, 5).code, 'no_trait');
  assert.equal(aggregateCard({ traitKey: 'wood', n: 2.5 }, 5).shown, false);
  assert.equal(aggregateCard({ traitKey: 'wood', n: 9 }, 5).code, 'out_of_range');
});

/* 성향 집계 — 최다 오행과 인원. 동률은 **키 순서**로 갈라 멤버 배열 순서와 무관하게 만든다. */
test('A5 tally picks the most common element; ties resolve by key, not member order', () => {
  const t1 = topElementTally([{ element: 'wood' }, { element: 'wood' }, { element: 'fire' }]);
  assert.deepEqual(t1, { traitKey: 'wood', n: 2, sole: true });
  const tie = [{ element: 'wood' }, { element: 'fire' }];
  assert.deepEqual(topElementTally(tie), topElementTally([...tie].reverse()));
  assert.equal(topElementTally(tie).traitKey, 'fire', 'ties resolve by key order, not member order');
  assert.equal(topElementTally(tie).sole, false, 'a tie at the top is not sole');
  assert.deepEqual(topElementTally([{}, {}]), { traitKey: '', n: 0, sole: false });
  assert.deepEqual(topElementTally([]), { traitKey: '', n: 0, sole: false });
});

const room = (n, id) => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});
const pack = () => ({ chemistry: [{ id: 'b', kind: 'bestMatch', tone: 'positive', template: 'b {A} {B}' }] });

/* ★배선이 실제로 사는지 — 보드가 그 값을 들고 나오고, 규칙과 같은 답인지. */
test('A6 the board carries the slot and agrees with the rule on the same numbers', () => {
  const b = generateBoard(room(6, 'r-agg-6'), pack(), { closeFriends: true });
  assert.ok(b.aggregate, 'the board must carry the aggregate slot');
  assert.equal(b.aggregate.total, 6);
  assert.equal(typeof b.aggregate.shown, 'boolean');
  assert.equal(aggregateCard({ traitKey: b.aggregate.traitKey, n: b.aggregate.n }, 6).shown,
    b.aggregate.shown, 'the board verdict must match the rule applied to the same numbers');
});

/* 2인 방은 못 낸다 — 그 자리를 **빈 자리 카드**가 지킨다(`14c-2` · 같은 사건의 두 얼굴). */
test('A7 a two-person room can never satisfy the rule', () => {
  const b = generateBoard(room(2, 'r-agg-2'), pack(), { closeFriends: true });
  assert.equal(b.aggregate.shown, false, 'a 2-person room can never satisfy the rule');
});

/**
 * A7b — ★★**도달의 바닥을 구조로 잠근다**(2026-08-26 · 지시 `0096` 조건 2ⓒ).
 *
 * `min(N, total-N) >= 2` 는 `total <= 3` 에서 **어떤 N 으로도** 못 넘는다.
 * ⇒ 페어 방(`rooms.kind = pair`, 상한 2)에서 이 카드는 **구조적으로 never** 다 —
 *   ★그건 결함이 아니라 **설계**이고, 그 자리를 `14c-2` 가 지킨다.
 *   ⚠️ 이 사실을 안 적으면 다음 사람이 「2인 방에서 안 뜬다」를 **버그로 고치려 든다.**
 *
 * ★실측 참고(무작위 생일 300판/인원 · `_workspace/0097/aggregate-reach.mjs`):
 *   2인 0% · 3인 0% · 4인 59.7% · 5인 91.0% · 6인 99.3% · 8인 100%.
 *   ⚠️ 그 비율은 **표본 통계**라 여기서 잠그지 않는다 — 잠그는 것은 **0% 바닥**뿐이다.
 */
test('A7b structural floor — no room of 3 or fewer can ever show the aggregate card', () => {
  for (let total = 0; total <= 3; total += 1) {
    for (let n = 0; n <= total; n += 1) {
      assert.equal(aggregateCard({ traitKey: 'fire', n }, total).shown, false,
        `total ${total} / n ${n}: a room this small must never show it`);
    }
  }
  // 대조군 — 4인부터는 넘을 수 있다(바닥이 「전부 never」가 아니라는 증거).
  assert.equal(aggregateCard({ traitKey: 'fire', n: 2 }, 4).shown, true);
});

test('A8 determinism — the same room gives the same tally across 100 runs', () => {
  const r = room(6, 'r-agg-det');
  const first = JSON.stringify(generateBoard(r, pack(), { closeFriends: true }).aggregate);
  for (let i = 0; i < 100; i += 1) {
    assert.equal(JSON.stringify(generateBoard(r, pack(), { closeFriends: true }).aggregate), first,
      `run ${i}: the aggregate drifted`);
  }
});

/* ══ 성향 목록 (2026-08-25 · 지시 `0088` 조건 1ⓑ~ⓔ · RC15 확정) ═══════════════════ */

/** 우리가 실제로 받는 입력 이름 — `tools/input-gap.mjs INPUTS_WE_TAKE` 와 같은 어휘. */
const KNOWN_INPUTS = ['birth', 'nickname', 'code', 'relation', 'closeFriends', 'createdAt', 'element'];

/* ★**틀은 두 줄이다** — 「이 판은 (성향)」 + 「(N)이 (근거)」. RC15 확정. */
test('A10 the copy template is two lines with named slots', () => {
  assert.deepEqual(TRAIT_TEMPLATE.line1, ['trait']);
  assert.deepEqual(TRAIT_TEMPLATE.line2, ['n', 'evidence']);
  // 슬롯 이름이 성향 등재의 필드와 맞아야 한다 — 어긋나면 문장을 못 만든다.
  for (const t of TRAITS) {
    for (const slot of TRAIT_TEMPLATE.line2) {
      assert.ok(slot === 'n' ? Number.isInteger(t.n) : typeof t[slot] === 'string',
        `${t.key}: template slot "${slot}" has no value`);
    }
  }
});

/* ★★**만들 수 없는 성향이 들어오면 터진다**(조건 1ⓔ) — `0083` 의 「늦게 자는」이 그 실물이다. */
test('A11 a trait whose source is not an input we take must fail', () => {
  assert.deepEqual(unbuildableTraits(KNOWN_INPUTS), [],
    'every active trait must name an input we actually take');
  // ★뮤테이션 — 만들 수 없는 성향을 넣으면 **잡혀야** 한다(안 잡히면 이 잠금은 장식이다).
  const sleepy = [{ key: 'sleepLate', source: 'sleepTime', evidence: 'sleepTime', n: 3 }];
  assert.deepEqual(unbuildableTraits(KNOWN_INPUTS, sleepy), [{ key: 'sleepLate', source: 'sleepTime' }],
    'the trait RC15 removed must be caught if it comes back');
  // 대기 중인 것은 검사 대상이 아니다 — 아직 안 내므로.
  const pendingOnly = [{ key: 'x', source: 'nope', evidence: 'nope', n: 2, pending: 'input:nope' }];
  assert.deepEqual(unbuildableTraits(KNOWN_INPUTS, pendingOnly), [],
    'pending traits are not emitted, so they are not checked');
});

test('A12 pending traits are listed but never active — and say why they wait', () => {
  const active = activeTraits();
  const pending = TRAITS.filter((t) => t.pending);
  assert.ok(active.length >= 3, `active traits ${active.length}`);
  assert.ok(pending.length >= 3, `pending traits ${pending.length}`);
  for (const t of active) assert.equal(t.pending, undefined);
  // ★대기 이유는 둘뿐이다 — 입력이 없거나(input:) 제품 결정 대기(kenny:). 섞으면 처방이 흐려진다.
  for (const t of pending) {
    assert.match(t.pending, /^(input|kenny):/, `${t.key}: unknown pending reason ${t.pending}`);
  }
  assert.ok(pending.some((t) => t.pending === 'kenny:ageTrait'),
    'the age trait must stay listed as a Kenny decision, not silently dropped');
});

/* ★**여집합 규칙이 어느 성향에도 걸린다**(조건 1ⓓ) — 성향마다 다른 규칙을 두면 갈린다. */
test('A13 the complement rule applies to every trait alike — 3/5 shows, 4/5 falls back', () => {
  for (const t of TRAITS) {
    assert.equal(aggregateCard({ traitKey: t.key, n: 3 }, 5).shown, true, `${t.key}: 3/5 must show`);
    assert.equal(aggregateCard({ traitKey: t.key, n: 4 }, 5).shown, false, `${t.key}: 4/5 must fall back`);
    assert.equal(aggregateCard({ traitKey: t.key, n: 1 }, 5).shown, false, `${t.key}: 1/5 must fall back`);
  }
});

/* ★★「가산이라 안전하다」를 **값으로** 잠근다 — 말로만 두면 다음에 카드 배열로 들어간다.
 *   집계가 `cards` 에 들어가면 `pickTemplate` 가 rng 를 더 쓰고 **뒤따르는 카드가 전부 밀린다.** */
test('A9 the aggregate stays OUT of the card array — seed and rng order untouched', () => {
  const r = room(6, 'r-agg-freeze');
  const b = generateBoard(r, pack(), { closeFriends: true });
  assert.equal(b.seed, generateBoard(r, pack(), { closeFriends: true }).seed);
  assert.deepEqual(b.cards.map((c) => c.kind), ['bestMatch'],
    'only the packed kind appears; aggregate is NOT a card');
  assert.equal(b.cards.some((c) => c.kind === 'aggregate'), false,
    'the aggregate must not enter the card array (it would shift rng consumption)');
});

/* ★★AGG-W ① majority — recomputed from the DEFINITION, never by calling the engine rule twice.
 *   Definition (order 0434 6-2): the card shows AND exactly one element group has the largest size
 *   AND largest size * 2 >= headcount. Everything else is false. No Korean, no rng.
 *   Cells: every composition of total (2..12) into 5 element counts (all 5-tuples summing to total). */
const FIVE = ['wood', 'fire', 'earth', 'metal', 'water'];
const compositions = (total) => {
  const out = [];
  const go = (i, left, acc) => {
    if (i === 4) { out.push([...acc, left]); return; }
    for (let x = 0; x <= left; x++) go(i + 1, left - x, [...acc, x]);
  };
  go(0, total, []);
  return out;
};
const membersOf = (counts) => counts.flatMap((c, i) => Array.from({ length: c }, () => ({ element: FIVE[i] })));
const majorityByDefinition = (counts, total) => {
  const max = Math.max(...counts);
  const groupsAtMax = counts.filter((c) => c === max).length;
  const shown = max >= 2 && total - max >= 2;
  return shown && groupsAtMax === 1 && max * 2 >= total;
};

test('A14 majority equals the definition in every composition cell (total 2..12)', () => {
  let cells = 0, trues = 0;
  for (let total = 2; total <= 12; total++) {
    for (const counts of compositions(total)) {
      const members = shuffleStable(membersOf(counts));
      const got = aggregateCard(topElementTally(members), total);
      cells += 1;
      const want = majorityByDefinition(counts, total);
      if (want) trues += 1;
      assert.equal(got.majority, want, `counts=${counts.join(',')} total=${total}`);
      assert.equal(typeof got.majority, 'boolean');
      if (!got.shown) assert.equal(got.majority, false, 'majority is false whenever the card is not shown');
    }
  }
  assert.equal(cells, 6182, 'stars and bars: sum over total 2..12 of C(total+4,4)');
  assert.ok(trues > 0, 'the true side must be exercised');
});

/* member order must not matter (same reason as A5) */
function shuffleStable(arr) { return [...arr].reverse(); }

test('A15 majority boundary cells named by hand', () => {
  const m = (counts) => aggregateCard(topElementTally(membersOf(counts)), counts.reduce((a, b) => a + b, 0)).majority;
  assert.equal(m([3, 1, 1, 0, 0]), true, '3 of 5 sole largest');
  assert.equal(m([2, 2, 1, 0, 0]), false, 'two groups tie at the largest');
  assert.equal(m([2, 1, 1, 1, 1]), false, '2 of 6 is under half');
  assert.equal(m([2, 1, 1, 1, 0]), false, '2 of 5 sole largest is under half');
  assert.equal(m([3, 1, 1, 1, 0]), true, '3 of 6 is exactly half and sole');
  assert.equal(m([4, 2, 0, 0, 0]), true, '4 of 6');
});

test('A16 majority is absent-safe: a bare tally without the sole flag never claims majority', () => {
  assert.equal(aggregateCard({ traitKey: 'wood', n: 3 }, 5).majority, false);
  assert.equal(aggregateCard(null, 5).majority, false);
});
