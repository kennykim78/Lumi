/**
 * `0246` 조건 4-b·4-c 의 잠금 — ★**절반짜리 자가 죽지 않았고, 못 보는 꼴을 들고 있다** · README 10번을 **읽었다**.
 *
 * ⚠️보는 것: 두 절이면 **문고** 한 절이면 **안 문다** · 분모가 **얇지 않다** · 후보가 **0 이 아니다**(0 이면 잣대가 죽었다) ·
 *    ★「못 보는 꼴」이 **산출에** 찍힌다 · `README §8-b` 10번이 **하나** 있고 두 반쪽(같은 것을 말하는 절 · 읽는 자)을 말한다.
 *    안 보는 것: 후보가 **정말 반박인가**(⛔판정 금지 — 감독이 읽는다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slotNames, scanChapter, scanAll, selfTest, BLIND, report, ruleTen } from './0246-slot-sections.mjs';

test('L1 ★잣대가 살아 있다 — 두 절이면 문고, 한 절이면 안 문다(합성 장)', () => {
  const st = selfTest();
  assert.equal(st.bitesTwo, true, '★두 절에 나온 이름을 못 문다 — 이 자의 0 은 잣대가 아니다');
  assert.equal(st.silentOne, true, '★한 절에만 나온 이름을 문다 — 너무 넓다');
  /* ★절 앞(머리)도 절이다 — 머리와 첫 절에 나오면 후보다. */
  const head = scanChapter(['`{x}` 머리', '## 1. 첫 절', '`{x}` 본문'].join('\n'), ['{x}']);
  assert.deepEqual(head.cands.map((c) => c.sections), [['(머리)', '1. 첫 절']]);
  /* ★`###` 도 절이다. */
  const sub = scanChapter(['## 1. 큰 절', '`{x}`', '### 1-a. 작은 절', '`{x}`'].join('\n'), ['{x}']);
  assert.equal(sub.cands.length, 1);
});

test('L2 ★분모가 얇지 않다 — 이름은 **장에서** 읽고, 후보 0 은 「잣대가 죽었다」다', () => {
  const names = slotNames();
  assert.ok(names.includes('{signal0}') && names.includes('{r_final}'), '★§2·§2-d 둘 다에서 이름을 읽지 않는다');
  assert.ok(names.includes('{q_couple1}') && names.includes('{q_couple1..4}'), '★펼친 이름과 펼치기 전 토큰을 둘 다 들지 않는다');
  const s = scanAll(names);
  assert.ok(s.files > 10, `훑은 장이 ${s.files} 뿐이다`);
  assert.ok(s.namesSeen > 20, `장에 나온 이름이 ${s.namesSeen} 뿐이다 — 이 수가 얇다`);
  assert.ok(s.cands.length > 0, '★후보가 0 — 감독 예상 절: 「0 이면 잣대가 죽었다」');
  for (const c of s.cands) assert.ok(c.sections.length >= 2, `한 절짜리가 후보로 들었다 — ${c.file} ${c.slot}`);
});

test('L3 ★★「이 잣대가 못 보는 꼴」이 산출에 찍힌다 — 산문끼리의 반박', () => {
  assert.ok(BLIND.some((b) => b.includes('산문끼리')), '★못 보는 꼴 목록에 「산문끼리의 반박」이 없다');
  const md = report({ files: 1, names: 1, namesSeen: 1, namesNeverSeen: [], hits: 1, cands: [] }, { bitesTwo: true, silentOne: true });
  assert.match(md, /못 보는 꼴/);
  assert.match(md, /산문끼리/);
});

test('L4 ★4-b `README §8-b` 10번 — **하나** 있고 두 반쪽을 말한다(⛔믿지 않고 읽는다)', () => {
  const r = ruleTen();
  assert.equal(r.count, 1, `★§8-b 10번이 ${r.count} 개다`);
  assert.equal(r.saysBoth, true, '★10번이 「같은 것을 말하는 절」과 「읽는 자」 둘 다를 말하지 않는다');
  /* ★번호가 이어진다 — 10번이 **떨어진 곳**에 있으면 다른 절의 10번을 읽은 것이다. */
  assert.deepEqual(r.numbers, r.numbers.map((_, i) => i + 1), `★§8-b 번호가 1 부터 이어지지 않는다 — ${r.numbers.join(',')}`);
  /* ★뮤테이션 — 10번이 없는 §8-b 는 0 을 낸다. */
  const fake = ['### 8-b. 제약', '1. 하나', '2. 둘', '### 8-c. 다음', '10. 다른 절의 10'].join('\n');
  assert.equal(ruleTen(fake).count, 0, '★다른 절의 10번까지 읽는다 — 절 경계가 죽었다');
  assert.throws(() => ruleTen('## 없음'), /8-b/);
});
