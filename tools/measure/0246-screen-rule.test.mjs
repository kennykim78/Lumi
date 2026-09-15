/**
 * `0246` 조건 1 의 잠금 — ★**장이 칸을 고치면 규칙표가 따라왔나**를 든다.
 *
 * ⚠️보는 것: §2-b 「슬롯 있나」 ↔ 규칙 판정이 **같은 말을 하나** · 다리가 **행을 다 덮나** ·
 *    다리가 **수·파일 검산**을 받나 · 1-c 가 **세 조각을 따로** 내나 · 1-d 분모가 **닫히나** · 1-e 등재가 **살아 있나**.
 *    안 보는 것: 규칙이 **옳은가**(⛔감독 도장) · 다리가 옳은가(⛔목록 — 검산 받는 행만 믿는다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from './0198-cell-map.mjs';
import { screenRows } from './0234-step-material.mjs';
import {
  agreement, hasSlotOf, rowOf, parenFiles, cellCount, slotByVerdict, SCREEN_BRIDGE,
  CHEM_FIAT_NOTE, noRowNoSlot, curiousShapeOrSlot, denominators, diffRules,
} from './0246-screen-rule.mjs';

test('S1 ★★1-b §2-b 「슬롯 있나」 ↔ 규칙 판정 — 어긋난 자리 0 · 다리가 행을 다 덮는다 · 검산이 맞는다', () => {
  const a = agreement();
  assert.ok(a.rowsScanned >= 5, `§2-b 행이 ${a.rowsScanned} 뿐이다 — 장을 못 읽고 있다`);
  assert.ok(a.pairs.length >= 5, `다리로 이은 쌍이 ${a.pairs.length} 뿐이다`);
  assert.deepEqual(a.mismatches.map((m) => m.id + ' ' + m.verdict + ' <-> ' + (m.has ? 'yes' : 'no')), [],
    '★§2-b 칸과 규칙표가 어긋났다 — 장을 고쳤으면 규칙도 같이 연다(README §8-b 10 ②)');
  assert.deepEqual(a.uncoveredRows, [], '★§2-b 에 다리가 없는 행이 생겼다 — 행을 읽고 다리를 이어라');
  assert.deepEqual(a.sumBad.map((s) => s.screen + ' ' + s.want + '!=' + s.got), [], '★다리로 모은 셀 수가 장의 셀 칸과 다르다');
  assert.deepEqual(a.filesBad.map((s) => s.screen), [], '★다리로 모은 파일이 행 이름 괄호와 다르다');
  /* ★검산이 **공허하지 않다** — 수로 견준 행 · 파일로 견준 행이 둘 다 0 이 아니다. */
  assert.ok(a.sums.filter((s) => s.sumOk === true).length >= 3, '★셀 수로 견준 행이 거의 없다 — 다리 검산이 얇다');
  assert.ok(a.sums.some((s) => s.filesOk === true), '★파일로 견준 행이 0');
  for (const id of Object.keys(SCREEN_BRIDGE)) assert.ok(RULES.some((r) => r.id === id), `다리가 허공을 가리킨다 — ${id}`);
});

test('S2 ★★뮤테이션 — 장이 칸을 뒤집으면 **자가 먼저 운다** · 행이 생기면 운다 · 모르면 던진다', () => {
  const sr = screenRows();
  /* ① §2-b 의 리포트 칸을 ⛔ 로 되돌리면 `d-report` 가 어긋나야 한다(`0244` 수리가 안 따라온 그 꼴). */
  const flipped = sr.map((r) => (String(r.screen).includes('최종 리포트') ? { ...r, has: '⛔' } : r));
  assert.deepEqual(agreement(flipped).mismatches.map((m) => m.id), ['d-report']);
  /* ② 행이 새로 생기면 다리가 없다고 운다. */
  const added = [...sr, { screen: '새 화면', cells: '64', has: '⛔', disposal: '폐기' }];
  assert.deepEqual(agreement(added).uncoveredRows, ['새 화면']);
  /* ③ 셀 칸이 다리 합과 다르면 검산이 운다. */
  const skew = sr.map((r) => (String(r.screen).includes('시간대') ? { ...r, cells: '121' } : r));
  assert.equal(agreement(skew).sumBad.length, 1);
  /* ④ ★★**괄호 안의 ⛔ 는 칸 값이 아니라 주석이다**(2026-09-15 · `0248` 조건 1-b 실측).
   *   감독이 「그 사람, 궁금해」 칸을 「★✅**있다 — `{signal0}`**(⛔**면**은 아니다 …)」로 고치자
   *   첫 판 `hasSlotOf` 는 ✅·⛔ 둘 다 보고 **「못 읽었다」로 터졌다** — 빨개지긴 했지만 **어긋남이 아니라 파서 실패로** 울었다.
   *   ⇒ 괄호를 벗긴 뒤 **남은 표시 하나**를 읽는다. 괄호 **밖에** 둘 다 있으면 여전히 **던진다**. */
  assert.equal(hasSlotOf('★✅**있다 — `{signal0}`**(⛔**면**은 아니다 · 2026-09-15 감독 `0248`)'), true);
  assert.equal(hasSlotOf('⛔(면 아님)'), false);
  assert.equal(hasSlotOf('★✅**있다 — `{r_*}` 슬롯 12 · 갈래 36**(§2-d)'), true);
  assert.throws(() => hasSlotOf('✅ 있다 ⛔ 없다'), /못 읽었다/);
  assert.throws(() => hasSlotOf('(✅ 괄호 안에만)'), /못 읽었다/);
  /* ⑤ 모르면 터진다. */
  assert.throws(() => hasSlotOf('✅ ⛔'), /못 읽었다/);
  assert.throws(() => hasSlotOf('있다'), /못 읽었다/);
  assert.throws(() => rowOf('없는 화면', sr), /걸린다/);
  assert.throws(() => slotByVerdict('X'), /잣대 밖/);
  assert.deepEqual(parenFiles('오늘(fortune · actions)'), ['actions', 'fortune']);
  assert.equal(parenFiles('★**최종 리포트**(⚠️Kenny 09-07)'), null);
  assert.equal(cellCount('**795**'), 795);
  assert.equal(cellCount('—'), null);
});

test('S3 ★1-e 등재 — §2-b 행도 슬롯도 없는 규칙은 `c-chem-fiat` 하나다(바뀌면 등재를 다시 읽어라)', () => {
  const none = noRowNoSlot();
  assert.deepEqual(none.map((u) => u.id), ['c-chem-fiat'],
    '★행도 슬롯도 없는 규칙이 바뀌었다 — 없어졌으면 등재를 내리고, 늘었으면 등재를 더해라');
  assert.ok(none[0].cells > 0, '★그 규칙이 먹는 셀이 0 — 등재가 공허하다');
  assert.ok(CHEM_FIAT_NOTE.retireWhen.includes('§2-b'), '★등재에 **내려갈 조건**이 없다');
  /* ★반대 방향(상수 ⑥) — 행이 없는데 슬롯은 있는 규칙도 **센다**(0 이면 「행이 없다」가 한 통으로 뭉친 것이다). */
  assert.ok(agreement().unbridged.some((u) => u.slot), '★행이 없고 슬롯이 있는 규칙이 0 — 두 통을 안 갈랐다');
});

test('S4 ★1-c 세 조각을 **따로** 낸다 — ①만으로 · ①+② · ③과 같은가', () => {
  const c = curiousShapeOrSlot();
  assert.equal(c.one.other && c.one.signal0, true, '★§2-b 처분 칸에서 「상대 보기」·`{signal0}` 를 못 읽었다 — 조각 ①이 공허하다');
  assert.equal(c.two.faceOther || c.two.noteOther, true, '★§2 `{signal0}` 행에서 「상대 보기」를 못 읽었다 — 조각 ②가 공허하다');
  assert.ok(['슬롯', '못 갈랐다'].includes(c.verdictAlone));
  assert.ok(['슬롯', '못 갈랐다'].includes(c.verdictLinked));
  /* ★뮤테이션 — 비고에서 「같은 슬롯」을 지우면 이어도 **못 갈랐다**가 나와야 한다. */
  const table2 = [
    '## 2. 슬롯',
    '',
    '| 슬롯 | 출처 필드 | 종류 | 면 | 조건 축 | 비고 |',
    '|---|---|---|---|---|---|',
    '| `{signal0}` | f | k | today · couple(상대 보기) | = **16** | 궁합 「상대 보기」는 다른 자리 |',
    '',
    '## 2-b. 반대',
    '',
    '| 화면 | 셀 | 슬롯 있나 | 처분 |',
    '|---|---|---|---|',
    '| 「그 사람, 궁금해」 | 88 | ⛔ | 「상대 보기」 = `{signal0}` 모양으로 |',
    '',
  ].join('\n');
  const m = curiousShapeOrSlot(table2);
  assert.equal(m.verdictAlone, '못 갈랐다');
  assert.equal(m.verdictLinked, '못 갈랐다');
  assert.equal(m.sectionsDisagree, false);
  const m2 = curiousShapeOrSlot(table2.replace('다른 자리', '같은 슬롯에 상대 트레이스'));
  assert.equal(m2.verdictLinked, '슬롯');
  assert.equal(m2.sectionsDisagree, true, '★이으면 슬롯인데 칸이 ⛔ 이면 두 절이 다른 말을 한다');
});

test('S5 ★★1-a·1-d `d-report` 는 B(`{r_*}`) · 분모가 **닫힌다**', () => {
  const rule = RULES.find((r) => r.id === 'd-report');
  assert.equal(rule.verdict, 'B', '★`d-report` 가 B 가 아니다 — §2-b 가 ✅ 인데 규칙이 안 따라왔다');
  assert.equal(rule.slot, '{r_*}');
  const d = denominators();
  assert.deepEqual(d.reportVerdicts, ['B']);
  assert.equal(d.replace, d.replaceNoReport + d.reportCells, '★갈아 끼울 것 = 리포트 뺀 것 + 리포트 가 안 닫힌다(겹침이 생겼다)');
  assert.ok(d.remove > d.replace, '★걷어낼 것과 갈아 끼울 것이 같다 — ⓒ·ⓓ 를 안 뺐다');
  assert.ok(d.notBuild > 0 && d.notBuildFiles.length > 0, '★NOT BUILD 를 하나도 못 뺐다');
});

test('S6 ★1-a 규칙표 차이는 **순수**하게 잰다(뮤테이션)', () => {
  const base = [{ id: 'a', verdict: 'D', when: (c) => c.file === 'x' }, { id: 'b', verdict: 'B' }];
  assert.deepEqual(diffRules(base, base), { before: 2, after: 2, changed: [], added: [], removed: [] });
  const one = [{ ...base[0], verdict: 'B' }, base[1]];
  assert.deepEqual(diffRules(base, one).changed, ['a']);
  /* ★함수 원문이 바뀌어도 잡는다 — `String(fn)` 비교가 공허하지 않다. */
  const fn = [{ ...base[0], when: (c) => c.file === 'y' }, base[1]];
  assert.deepEqual(diffRules(base, fn).changed, ['a']);
  assert.deepEqual(diffRules(base, [base[0]]).removed, ['b']);
});
