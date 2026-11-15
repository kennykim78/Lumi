/**
 * ★★**선정 축 잠금** — 「누가 뽑히나」를 값으로 단언한다(지시 0072 조건 2).
 *
 * ★**바꿔서 아무것도 안 울면, 안전한 게 아니라 잣대가 없는 것이다**(`0072 §1`).
 *   `0071` 실측: 선정 규칙을 통째로 갈아도 **깨지는 잠금 0** 인데 **300판 중 230판(76.7%)이 달라진다.**
 *   기존 `board.test.js` 가 잠근 것은 **자기일관성**(팩 A vs B · 엔진 vs 자기)이지 **값이 아니었다** —
 *   멤버 id 를 절대값으로 박은 단언은 48개 중 **하나**(1인 방 `seatingPlan`)뿐이었다.
 *
 * ⇒ **이 파일이 그 공백을 메운다.** 다섯 kind 의 선정을 **독립 계산으로 재현**해 단언한다.
 *   ★**엔진 코드를 베끼지 않는다** — `pairs` 에서 **정의대로** 다시 구해 비교한다.
 *   (엔진 구현을 복사해 오면 「같은 코드로 같은 답」이라 **아무것도 안 잠근다**.)
 *
 * ⚠️ **불변 #1** — `engine/` 은 국가·로케일 무관이라 **코드(문자열 포함)에 한글을 두지 않는다.**
 *   설명은 주석에, 단언 메시지는 영어로. (edit-guard 가 이 규칙으로 이 파일을 한 번 되돌렸다.)
 *
 * ⚠️ **이 잠금이 안 보는 것**:
 *   · **문구**(어느 템플릿이 뽑히나)는 안 본다 — 그건 `golden-lint` 축이고, ★그쪽은 **선정을 원리적으로 못 본다**
 *     (`chemistry.json` 을 `(kind,tone,situation)` 으로 묶어 **셀 텍스트**만 읽는다). **두 축이 서로를 못 덮는다.**
 *   · **분포의 공정성**(같은 사람이 반복해 뽑히나)은 안 본다 — 한 판만 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateBoard } from './board.js';
import { allPairs } from './relationship.js';
import { peopleFromRaw } from './person.js';

/* 픽스처: 팩은 다섯 kind 전부 보유(템플릿 없으면 카드가 skip 되어 잠금이 비어 버린다). */
const pack = () => ({
  chemistry: [
    { id: 'c_best', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
    { id: 'c_seat', kind: 'seating', tone: 'positive', template: 'seat {A} {B}' },
    { id: 'c_pay', kind: 'whoPays', tone: 'positive', template: 'pay {A} {B}' },
    { id: 'c_mvp', kind: 'mvp', tone: 'positive', template: 'mvp {A}' },
    { id: 'c_game', kind: 'game', tone: 'positive', template: 'game {A}' },
    { id: 'c_leader', kind: 'leader', tone: 'positive', template: 'leader {A}' },
    { id: 'c_villain', kind: 'villain', tone: 'spicy', template: 'villain {A} {B}' },
    { id: 'c_mood', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' },
    { id: 'c_break', kind: 'breaker', tone: 'positive', template: 'break {A}' },
  ],
});

const room = (n, id = 'r-sel') => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});

/** 엔진과 **같은 방식으로 정렬된 roster**(id 안정) — 엔진이 그 위에서만 돈다. */
const rosterOf = (r) => peopleFromRaw(r.members).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const tie = (a, b, d) => (d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** 페어에서 **정의대로** 파생한 지표들(엔진 코드를 베끼지 않는다). */
function metrics(r) {
  const members = rosterOf(r);
  const pairs = allPairs(members, r.id, pack());
  const sum = new Map(members.map((m) => [m.id, 0]));
  const peak = new Map(members.map((m) => [m.id, 0]));
  const own = new Map(members.map((m) => [m.id, []]));
  for (const pw of pairs) {
    for (const side of [pw.a, pw.b]) {
      sum.set(side.id, sum.get(side.id) + pw.score);
      if (pw.score > peak.get(side.id)) peak.set(side.id, pw.score);
      own.get(side.id).push(pw.score);
    }
  }
  const sorted = [...pairs].sort((x, y) => y.score - x.score
    || ([x.a.id, x.b.id].sort().join('-') < [y.a.id, y.b.id].sort().join('-') ? -1 : 1));
  const variance = (id) => {
    const xs = own.get(id);
    const mu = xs.reduce((p, q) => p + q, 0) / xs.length;
    return xs.reduce((s, x) => s + (x - mu) * (x - mu), 0) / xs.length;
  };
  return { members, pairs, sum, peak, sorted, variance };
}

const subj = (b, kind) => (b.cards.find((c) => c.kind === kind) || {}).subjectIds;

test('L1 mvp = member with the HIGHEST pair-score sum', () => {
  for (const n of [3, 5, 6, 8]) {
    const r = room(n, `r-mvp-${n}`);
    const m = metrics(r);
    const want = [...m.members].sort((a, b) => tie(a, b, m.sum.get(b.id) - m.sum.get(a.id)))[0];
    const b = generateBoard(r, pack(), { closeFriends: true });
    // 엔진은 동점에서 **처음 만난 것**을 유지한다(`>` 비교) → 값(합)으로 비교한다.
    assert.equal(m.sum.get(subj(b, 'mvp')[0]), m.sum.get(want.id), `n=${n}: mvp must be sum-max`);
  }
});

test('L2 leader = SECOND-highest sum (never the mvp)', () => {
  for (const n of [3, 5, 6, 8]) {
    const r = room(n, `r-lead-${n}`);
    const m = metrics(r);
    const ranked = [...m.members].sort((a, b) => tie(a, b, m.sum.get(b.id) - m.sum.get(a.id)));
    const b = generateBoard(r, pack(), { closeFriends: true });
    const mvpId = subj(b, 'mvp')[0];
    const leaderId = subj(b, 'leader')[0];
    assert.notEqual(leaderId, mvpId, `n=${n}: leader must differ from mvp`);
    const want = ranked[0].id === mvpId ? ranked[1] : ranked[0];
    assert.equal(leaderId, want.id, `n=${n}: leader must be sum-rank-2`);
  }
});

/* ★★**M1 — `bestMatch` 밖에서 peak 최고** (2026-08-22 · 지시 `0078` 조건 1 · 감독 판정 §1ⓐ).
 *
 * 옛 규칙은 「peak 최대」였고, 그것은 **구조적으로 `bestMatch` 페어 안에 갇혔다** —
 * 최고 페어 (a,b) 의 점수는 **a 의 peak 이자 b 의 peak** 이라 1위가 **항상 둘**이고
 * 타이브레이크가 그중 하나를 고른다. 실측 **900/300×3 전부**(동점·페어 안·앞자리 각 300/300).
 * ⇒ 정본 `3d`(케미 1위 민수·지훈 ↔ 분위기 메이커 **수진**)를 **원리적으로 못 만들었다.**
 *
 * ★**후보 축은 세우는 것이 아니라 재는 것이다**(`0078 §1` 표 신설). `M2`(변동폭 최대)는
 *   그럴듯했지만 재 보니 **70~84% 가 여전히 페어 안**이었고, `M3`(판 시드 타이브레이크)는
 *   편중만 완화하고 페어 안이 **284~297/300** 이라 정본을 못 만든다. **`M1` 만 푼다.**
 *
 * ⚠️ **엔진을 베끼지 않는다** — `pairs` 에서 정의대로 다시 구해 비교한다. */
test('L3 moodMaker = highest PEAK among members OUTSIDE the bestMatch pair (M1)', () => {
  for (const n of [3, 5, 6, 8]) {
    const r = room(n, `r-mood-${n}`);
    const m = metrics(r);
    const top = m.sorted[0];
    const outside = m.members.filter((x) => x.id !== top.a.id && x.id !== top.b.id);
    assert.ok(outside.length > 0, `n=${n}: fixture must leave candidates outside the top pair`);
    const want = [...outside].sort((a, b) => tie(a, b, m.peak.get(b.id) - m.peak.get(a.id)))[0];
    const got = subj(b0(r), 'moodMaker');
    assert.equal(got[0], want.id, `n=${n}: moodMaker must be peak-max OUTSIDE the top pair`);
    assert.ok(got[0] !== top.a.id && got[0] !== top.b.id,
      `n=${n}: moodMaker must never be a member of the bestMatch pair`);
  }
});

/** 반복되는 호출을 한 곳으로 — 픽스처가 흔들리면 여기 한 줄만 본다. */
const b0 = (r) => generateBoard(r, pack(), { closeFriends: true });

/* ★★**정본 재현**(조건 1ⓒ) — 컴프 `3d` 가 그린 **조합**이 실제로 나오는가.
 *   `3d`: 「오늘의 케미 1위 = 민수·지훈」 · 「분위기 메이커 = **수진**」 — **세 사람이 서로 다르다.**
 *   ⚠️ 이 잠금이 보는 것은 **조합의 형태**(bestMatch 2인 ∌ moodMaker)이지 **그 이름들**이 아니다.
 *     이름은 컴프의 예시이고, 우리가 재현할 수 있는 것은 **관계**다. 그 좁힘을 여기 적어 둔다. */
test('L3b comp 3d shape is reproducible — best pair and moodMaker are three distinct people', () => {
  let made = 0;
  for (let i = 0; i < 100; i += 1) {
    const r = room(5, `r-3d-${i}`);
    const b = b0(r);
    const best = subj(b, 'bestMatch');
    const mood = subj(b, 'moodMaker')[0];
    assert.equal(best.length, 2, 'bestMatch must name a pair');
    if (best[0] !== mood && best[1] !== mood) made += 1;
  }
  // ★절대수로 찍는다 — 「통과」만으로는 **예외 없이 결과가 나온 상태**와 구별되지 않는다.
  assert.equal(made, 100, 'comp 3d shape must hold in every board, not merely most');
});

/* ★★**2명 방 폴백**(조건 1ⓓ) — `bestMatch` 가 두 사람을 다 쓰면 **후보가 0** 이다.
 *   ★**폴백을 지어내지 않는다** — 카드를 **안 낸다**(후보 풀 하한 `canShowPointingCard` 와 같은 뜻).
 *   그 자리에 사용자가 보는 것이 컴프 `14c-2`(「오늘은 이 카드가 없어요」)다. */
test('L3c two-person room — no candidate outside the pair, so the card is NOT shown', () => {
  const r = room(2, 'r-mood-2');
  const b = b0(r);
  assert.equal(subj(b, 'bestMatch').length, 2, 'the pair uses both members');
  assert.equal(b.cards.find((c) => c.kind === 'moodMaker'), undefined,
    'with zero candidates the card must be absent, never a made-up fallback');
  // 다른 카드는 그대로 나온다 — 없어지는 것은 이 한 장뿐이다.
  for (const kind of ['bestMatch', 'mvp', 'breaker']) {
    assert.ok(b.cards.some((c) => c.kind === kind), `${kind} must still be present`);
  }
});

/* ★**결정론 100회**(조건 1ⓔ) — 같은 방은 같은 결과여야 한다.
 *   ⚠️ 새 픽은 `bestMatch` 에 **의존**한다(밖에서 고른다). 최고 페어가 흔들리면 이 카드도 흔들린다 —
 *   그 연쇄를 여기서 잠근다. 다섯 카드를 **한꺼번에** 본다(하나만 보면 나머지가 조용히 흔들린다). */
test('L3e determinism — 100 runs of the same room give byte-identical picks for all five cards', () => {
  const r = room(6, 'r-mood-det');
  const first = ['mvp', 'leader', 'moodMaker', 'breaker', 'villain'].map((k) => [k, subj(b0(r), k)]);
  for (let i = 0; i < 100; i += 1) {
    const b = b0(r);
    for (const [kind, want] of first) {
      assert.deepEqual(subj(b, kind), want, `run ${i}: ${kind} drifted — the pick is not deterministic`);
    }
  }
});

/* ★★**부재의 이유 둘을 가른다**(조건 1ⓓ). 「팩에 템플릿이 없다」와 「후보가 모자라다」는
 *   앞 판에서 **같은 모양**(카드가 그냥 없음)이었다. 부르는 쪽이 못 가르면 규칙에 의한 부재를
 *   콘텐츠 부재처럼 조용히 넘긴다 — 정본 `14c-2` 가 그 자리에 떠야 하는데도. */
test('L3f absence has a reason — pack-missing and no-candidates must not look alike', () => {
  // ① 후보 0(2인 방) — 규칙에 의한 부재이므로 이유가 붙는다.
  const two = generateBoard(room(2, 'r-skip-2'), pack(), { closeFriends: true });
  assert.deepEqual(two.skipped, [{ kind: 'moodMaker', reason: 'no_candidates' }],
    'a rule-caused absence must be reported with its reason');
  // ② 팩에 moodMaker 템플릿이 없다 — 콘텐츠 부재라 **이유가 붙지 않는다**.
  const noTpl = { chemistry: pack().chemistry.filter((c) => c.kind !== 'moodMaker') };
  const five = generateBoard(room(5, 'r-skip-5'), noTpl, { closeFriends: true });
  assert.equal(five.cards.find((c) => c.kind === 'moodMaker'), undefined, 'no template → no card');
  assert.deepEqual(five.skipped, [],
    'a content-caused absence must NOT be reported as a rule-caused one');
  // ③ 정상 판은 둘 다 아니다.
  assert.deepEqual(generateBoard(room(5, 'r-skip-ok'), pack(), { closeFriends: true }).skipped, []);
});

test('L3d three-person room — exactly one candidate remains, and it is chosen', () => {
  const r = room(3, 'r-mood-3');
  const m = metrics(r);
  const top = m.sorted[0];
  const only = m.members.filter((x) => x.id !== top.a.id && x.id !== top.b.id);
  assert.equal(only.length, 1, 'a 3-person room leaves exactly one outsider');
  assert.equal(subj(b0(r), 'moodMaker')[0], only[0].id, 'the sole outsider must be chosen');
});

/* ★★아래 둘이 **이번에 바뀔 자리**다. 바꾸기 전 값을 여기 박아 두고,
 *   교체 뒤 이 단언이 **울어야** 「실제로 바뀌었다」가 증명된다(`0072 §1`). */

test('L4 breaker = LOWEST-VARIANCE member (evenly matched), not sum-min', () => {
  for (const n of [3, 5, 6, 8]) {
    const r = room(n, `r-brk-${n}`);
    const m = metrics(r);
    const want = [...m.members].sort((a, b) => tie(a, b, m.variance(a.id) - m.variance(b.id)))[0];
    const b = generateBoard(r, pack(), { closeFriends: true });
    assert.equal(subj(b, 'breaker')[0], want.id, `n=${n}: breaker must be variance-min`);
  }
});

test('L5 villain = ASSIGNED pair (not the bottom-scoring pair)', () => {
  /* ★★**문구가 배역을 말하면 선정도 배정이어야 한다**(`0072 §2`).
   *   그래서 「최저」가 아님을 **직접** 단언한다 — 그게 이 교체의 요지다. */
  let notBottom = 0;
  const sizes = [3, 5, 6, 8, 10];
  for (const n of sizes) {
    const r = room(n, `r-vil-${n}`);
    const m = metrics(r);
    const b = generateBoard(r, pack(), { closeFriends: true });
    const got = subj(b, 'villain');
    assert.equal(got.length, 2, `n=${n}: villain is a pair`);
    const bottom = m.sorted[m.sorted.length - 1];
    if (![bottom.a.id, bottom.b.id].every((id) => got.includes(id))) notBottom += 1;
    // 뽑힌 둘은 **실재하는 페어**여야 한다(아무 두 사람이 아니다).
    assert.ok(m.sorted.some((pw) => [pw.a.id, pw.b.id].every((id) => got.includes(id))),
      `n=${n}: villain must be a real pair`);
  }
  assert.ok(notBottom >= 3,
    `assignment must not track the bottom pair: non-bottom ${notBottom}/${sizes.length}`);
});

test('L6 determinism — same room yields the same assignment (100x)', () => {
  const r = room(6, 'r-det');
  const first = generateBoard(r, pack(), { closeFriends: true });
  for (let i = 0; i < 100; i += 1) {
    const again = generateBoard(r, pack(), { closeFriends: true });
    assert.deepEqual(again.cards.map((c) => c.subjectIds), first.cards.map((c) => c.subjectIds));
  }
});

test('L7 member-array order does not change any selection (roster normalized)', () => {
  const base = room(6, 'r-shuf');
  const ms = base.members;
  const shuffled = { ...base, members: [ms[4], ms[0], ms[2], ms[5], ms[1], ms[3]] };
  const a = generateBoard(base, pack(), { closeFriends: true });
  const b = generateBoard(shuffled, pack(), { closeFriends: true });
  for (const kind of ['mvp', 'leader', 'moodMaker', 'breaker', 'villain']) {
    assert.deepEqual(subj(b, kind), subj(a, kind), `${kind}: must not depend on member order`);
  }
});

/* ★★**whoPays 두 번째 사람(`other`) 잠금**(0435 §5 ④ (나) · qa-F 생존 뮤턴트 — `other` 를 건드려도 아무 시험도 안 울었다).
 *   정의(구현을 베끼지 않고 **규칙을 문장에서** 다시 계산한다): 보드 시드 스트림 `rng(hashSeed('board:' + roomId))` 에서 pickTemplate 이 kind 마다 정확히 한 번씩 소비한다
 *   (이 픽스처의 팩은 kind 당 템플릿이 하나 — 풀 크기와 무관하게 한 번) — bestMatch · seating 이 앞 두 값을 쓰고, **셋째 값 = payer 인덱스 · 넷째 값 = other 인덱스**
 *   (roster = id 안정 정렬). other 가 payer 와 같으면(2인 이상) **roster 에서 payer 바로 다음 사람**(끝이면 처음).
 *   ⚠️ 이 잠금이 안 보는 것: 「stream 의 몇 번째 값을 쓰나」는 위 문장에 **묶여 있다** — 엔진이 앞 카드의 rng 소비 수를 바꾸면(예: 템플릿 선택에 값을 하나 더 씀)
 *   payer 도 같이 밀려 이 시험이 빨개진다(의도된 연결 · 그때 이 문장을 같이 고친다). 1인 방(페어 0 → whoPays 없음)은 범위 밖. */
test('L9 whoPays subjects = payer and other re-derived from the board seed stream (collision -> next roster member)', async () => {
  const { hashSeed, rng } = await import('./seed.js');
  let collisions = 0; let boards = 0;
  for (const n of [2, 3, 4, 5, 6, 8, 10]) {
    for (let i = 0; i < 60; i += 1) {
      const r = room(n, `r-pay-${n}-${i}`);
      const roster = rosterOf(r);
      const rand = rng(hashSeed(`board:${r.id}`));
      rand(); rand();   // bestMatch, seating template picks (one template per kind -> one draw each)
      const payer = roster[Math.floor(rand() * roster.length)];
      let other = roster[Math.floor(rand() * roster.length)];
      if (other.id === payer.id) { collisions += 1; other = roster[(roster.indexOf(payer) + 1) % roster.length]; }
      const got = subj(b0(r), 'whoPays');
      assert.deepEqual(got, [payer.id, other.id], `n=${n} room ${r.id}: whoPays subjects must be [payer, other] from the seed stream`);
      assert.notEqual(got[0], got[1], `n=${n} room ${r.id}: the two people must differ`);
      boards += 1;
    }
  }
  // absolute counts: the collision branch must actually be exercised (otherwise the next-member rule is unlocked)
  assert.equal(boards, 7 * 60);
  assert.ok(collisions >= 10, `collision branch exercised only ${collisions} times`);
});

test('L8 golden lint CANNOT see this axis — it reads copy, not selection', async () => {
  /* 조건 2ⓓ. `golden-lint` 는 `chemistry.json` 을 `(kind,tone,situation)` 으로 묶어 **셀 텍스트**를 본다 —
   *   **선정 규칙을 읽는 경로가 없다.** 그래서 선정을 통째로 갈아도 골든은 **0** 이 나온다(`0071` 실측).
   *   ⇒ **이 파일이 그 공백을 메우는 유일한 잠금**이라는 사실을 여기서 못 박는다. */
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, join } = await import('node:path');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const golden = readFileSync(join(root, '.claude/skills/lumi-qa/golden-lint.mjs'), 'utf8');
  assert.match(golden, /"chemistry\.json":\s*\["kind",\s*"tone",\s*"situation"\]/,
    'golden groups chemistry by copy axes only');
  assert.equal(/subjectIds|generateBoard|sumById|pairSum/.test(golden), false,
    'if golden starts reading selection, revisit this file and its header');
});
