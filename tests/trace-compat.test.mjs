/**
 * **하위호환 골든** — 옛 트레이스를 오늘 엔진이 읽어도 관계가 같은 값이다 (`0210` 조건 1 · 12장).
 *
 * 픽스처 `tests/fixtures/derived/traces-golden-pre-0196.json` 은 **`golden-pre-0196` 워크트리에서**
 * 만들었다(그때의 `judgeToday`). 오늘 엔진으로 만들면 오늘 구조가 나와서 **하위호환을 원리적으로 못 잰다.**
 * 이유·절차: `tests/fixtures/REASON-0210.md`.
 *
 * ⚠️★**이 파일이 `engine/` 밖에 있는 이유**: `0210` 게이트가 `engine/` 을 어댑터 한 파일로 묶었다.
 *
 * ★안 보는 것: 관계 **값이 옳은지**(07장이 봤다) · 트레이스가 옳은지(그 회차가 봤다) ·
 *   문구(골든이 문구를 안 본다 · 12장 §6).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeToday, judgePair } from '../engine/judge.js';
import { personFromTrace, relationFromTraces, pairScore } from '../engine/relation-judgment.js';
import { rows, pairsOf, audit } from '../tools/measure/0210-trace-compat.mjs';

test('C1 — the fixture really is the OLD shape (otherwise this proves nothing)', () => {
  assert.equal(rows.length, 200);
  const t = rows[0].trace;
  assert.deepEqual(Object.keys(t), ['input', 'calendar', 'natal', 'judgment', 'flow', 'today']);
  // fields added after golden-pre-0196 must be ABSENT — that absence is the whole point
  assert.equal('tarot' in t, false, '`tarot` (0206) must not be in a pre-0196 trace');
  assert.equal('final' in t, false, '`final` (0206) must not be in a pre-0196 trace');
  assert.equal('current' in t.flow.daeun, false, '`flow.daeun.current` (0196) must be absent');
  assert.equal('currentReason' in t.flow.daeun, false, '`flow.daeun.currentReason` (0196) must be absent');
  // and today's engine really does add them, so the two shapes differ
  const now = judgeToday({ birth: rows[0].input.birth, hour: rows[0].input.hour, when: rows[0].input.when });
  assert.ok('currentReason' in now.flow.daeun, 'today must add currentReason — else the fixture is not old');
});

test('C2 — 1000 pairs: old traces and fresh traces give byte-identical relation + score', () => {
  const a = audit();
  assert.equal(a.pairs, 1000);
  assert.deepEqual(a.mismatch, [], 'an old stored trace must still yield the same relation');
  assert.deepEqual(a.threw, [], 'missing fields must not throw — the adapter never reads them');
  // the adapter itself: reading a trace == recomputing the natal chart from birth
  assert.deepEqual(a.adapterMismatch, [], 'personFromTrace must equal what judgePair recomputes');
  /* ⚠️판정불가는 **분모에서 빼지 않았다** — `null === null` 도 비교다. 그 수만 따로 든다.
   *   0 이면 「미정이 없는 표본」이라 이 축을 못 본 것이므로 **0 이 아니어야** 한다. */
  assert.ok(a.excluded > 0 && a.excluded < 200, `용신 미정 쌍 ${a.excluded} — 표본이 그 갈래를 훑어야 한다`);
});

test('C3 — the adapter reads three places and nothing else', () => {
  const t = structuredClone(rows[0].trace);
  const base = JSON.stringify(personFromTrace(t));
  // scribbling on the layers it must not read changes nothing
  t.flow = { nonsense: true };
  t.today = { nonsense: true };
  t.input = { nonsense: true };
  t.tarot = { nonsense: true };
  assert.equal(JSON.stringify(personFromTrace(t)), base, 'flow/today/input/tarot must not reach the adapter');
  // ... and removing what it does read throws rather than falling back
  const noDay = structuredClone(rows[0].trace);
  delete noDay.calendar.pillars.day;
  assert.throws(() => personFromTrace(noDay), /pillars\.day/);
  const noCounts = structuredClone(rows[0].trace);
  delete noCounts.natal.elements;
  assert.throws(() => personFromTrace(noCounts), /counts/);
  assert.throws(() => personFromTrace(null), TypeError);
});

test('C4 — 3-pillar traces are read as 3 pillars, not padded to 4', () => {
  const noHour = rows.find((r) => r.input.hour === undefined);
  const withHour = rows.find((r) => r.input.hour !== undefined);
  assert.ok(noHour && withHour, 'the fixture must carry both');
  assert.equal(personFromTrace(noHour.trace).natal.pillarCount, 3);
  assert.equal(personFromTrace(withHour.trace).natal.pillarCount, 4);
  // and that count is what natalSupport divides by
  const rel = relationFromTraces(noHour.trace, withHour.trace, { date: '2026-03-03' });
  if (rel.natal.aToB) assert.equal(rel.natal.aToB.total, 8, 'aToB counts B (4 pillars) -> 8');
  if (rel.natal.bToA) assert.equal(rel.natal.bToA.total, 6, 'bToA counts A (3 pillars) -> 6');
});

test('C5 — an uncertain band keeps null, it is not filled with 0', () => {
  const none = rows.find((r) => r.trace.judgment.yongshin === null);
  assert.ok(none, 'the fixture must carry an uncertain-band person');
  assert.equal(personFromTrace(none.trace).judgment, null);
  const other = rows.find((r) => r.trace.judgment.yongshin !== null);
  const rel = relationFromTraces(none.trace, other.trace, { date: '2026-03-03' });
  assert.equal(rel.natal.aToB, null);
  assert.equal(rel.directional.aToB, null);
  assert.equal(pairScore(rel), null, 'no score when a side has no yongshin (null, not 0)');
});

test('C6 — the pair selection is deterministic and never pairs someone with themselves', () => {
  const p1 = pairsOf();
  const p2 = pairsOf();
  assert.deepEqual(p1, p2);
  assert.equal(p1.length, 1000);
  for (const [a, b] of p1) assert.notEqual(a, b);
  assert.equal(new Set(p1.map((x) => x.join('x'))).size >= 199, true, 'the sweep must cover many distinct pairs');
});

test('C7 — a mutated old trace really does move the answer (else C2 proves nothing)', () => {
  const a = structuredClone(rows[0].trace);
  const b = rows[1].trace;
  const before = JSON.stringify(relationFromTraces(a, b, { date: '2026-03-03' }));
  // move one day-pillar branch — directional favor must follow
  a.calendar.pillars.day.branch = (a.calendar.pillars.day.branch + 6) % 12;
  const after = JSON.stringify(relationFromTraces(a, b, { date: '2026-03-03' }));
  assert.notEqual(after, before, 'the adapter must actually feed calendar.pillars.day into the answer');
});

test('C8 — judgePair on the fixture inputs equals the trace path (sanity, spelled out)', () => {
  const [ia, ib] = [3, 17];
  const direct = judgePair(
    { birth: rows[ia].input.birth, hour: rows[ia].input.hour, gender: rows[ia].input.gender },
    { birth: rows[ib].input.birth, hour: rows[ib].input.hour, gender: rows[ib].input.gender },
    '2026-03-03', 'friend',
  ).relation;
  const viaTrace = relationFromTraces(rows[ia].trace, rows[ib].trace, { date: '2026-03-03', context: 'friend' });
  assert.deepEqual(viaTrace, direct);
});
