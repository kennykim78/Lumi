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

test('L3 moodMaker = member with the highest single-pair PEAK', () => {
  for (const n of [3, 5, 6, 8]) {
    const r = room(n, `r-mood-${n}`);
    const m = metrics(r);
    const want = [...m.members].sort((a, b) => tie(a, b, m.peak.get(b.id) - m.peak.get(a.id)))[0];
    const b = generateBoard(r, pack(), { closeFriends: true });
    assert.equal(subj(b, 'moodMaker')[0], want.id, `n=${n}: moodMaker must be peak-max`);
  }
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
