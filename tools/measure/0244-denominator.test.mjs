/**
 * `0244` 의 잠금 — ★**재기만 한 회차**라 잠금이 드는 것은 「무엇을 안 했나」와 「분모를 적었나」다.
 *
 * ⚠️보는 것: 통이 **갈려 있나** · 합이 **닫히나** · **못 본 축을 적었나** · **뺀 것을 셌나**.
 *    안 보는 것: 규칙이 **옳은가**(⛔감독) · 첫 통이 **맞는가**(⛔감독) · 배선(⛔안 지었다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { RULES, rows, unmatched } from './0198-cell-map.mjs';
import { table, evidenceOf, slotsOf, overlap, report } from './0244-rule-table.mjs';
import { perFile, clusters, realDenominator, notBuildScreens, NOT_BUILD_RULES } from './0244-bucket-census.mjs';
import { gap, cardName, CARDNAME_NOTE } from './0244-tarot-gap.mjs';
import { readers, contradictions, selfTest, dsBundle, packCheck } from './0244-stale-check.mjs';
import { screenSplit } from './0242-wiring-denominator.mjs';
import { keysOf, reportNames } from './0214-copy-budget.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

test('C1 ★★규칙표를 **베끼지 않고 수입한다** — 그리고 수입해도 아무것도 안 쓴다', () => {
  assert.ok(RULES.length > 10, `규칙이 ${RULES.length} 뿐이다`);
  assert.equal(unmatched.length, 0, '★규칙에 안 걸린 셀이 생겼다 — 규칙표가 대상을 다 안 덮는다');
  assert.ok(rows.length > 3000, `행이 ${rows.length} 뿐이다`);
  /* ★`0244` 가 그 자를 **열었다** — 열면서 **판정 로직은 안 고쳤다**는 것을 주석이 든다. */
  const src = readFileSync(join(ROOT, 'tools/measure/0198-cell-map.mjs'), 'utf8');
  assert.match(src, /export const RULES/, '★`RULES` 가 다시 닫혔다 — 그러면 다음 회차가 베낀다');
  assert.match(src, /isMain\(import\.meta\.url\)/, '★쓰기가 `isMain` 밖으로 나왔다 — 수입만 해도 파일을 쓴다');
});

test('C2 ★1-b 셋의 합이 훑은 셀과 같다 — 그리고 **겹침을 실제로 센다**', () => {
  const ov = overlap();
  assert.equal(ov.single + ov.multi + ov.none, ov.cells, '★셋의 합이 훑은 셀과 다르다');
  assert.equal(ov.none, 0, '★어느 규칙에도 안 걸린 셀이 생겼다');
  /* ★★**겹침은 `0198` 이 원리적으로 못 보는 축**이다(그 자는 `find`). 0 이면 이 축이 공허하다. */
  assert.ok(ov.multi > 0, '★겹친 셀이 0 — `filter` 로 다시 대는 뜻이 없다(잣대가 공허하다)');
  assert.ok(ov.multiList.length > 0 && ov.multiList[0].rules.length > 1, '겹침 목록이 비었다');
});

test('C3 ★★1-c 는 **축이 둘**이다 — 축 A 만 보고 「도장 0」이라 적지 않는다', () => {
  const t = table();
  const withSlot = t.list.filter((r) => r.slot);
  assert.ok(withSlot.length > 5, `슬롯을 가리키는 규칙이 ${withSlot.length} 뿐이다`);
  /* ★축 A — 슬롯 이름이 장에 있나(잰다). */
  const inChapter = t.list.filter((r) => r.evidence.kind === '장에 있다').length;
  assert.equal(inChapter, withSlot.length, '★슬롯을 가리키는데 장에 없는 규칙이 생겼다 — 그것이 값이다');
  /* ★★축 B — **이 셀들이 그 슬롯으로 간다는 근거**는 ⛔원리적으로 못 본다.
   *   ⇒ 도장 대상은 **슬롯을 가리키는 규칙 전부**다(그 사실을 자가 적었는지 든다). */
  /* ★`0336 §3 B4`(결정 7 (A)) — 디스크의 `_workspace/0244/rule-table.md`(gitignore) 대신 **그 파일을 쓰는
   *   함수의 출력**을 직접 든다(CLI 는 report(t) 에 줄바꿈 하나를 붙여 그대로 쓴다). 깨끗한 사본에서 입력 없음으로 빨갰고,
   *   디스크 사본은 **옛 실행의 산출**이라 생성기가 바뀌어도 초록일 수 있었다 — 지금 생성기를 문다. */
  const md = report(t);
  assert.match(md, /축이 둘이다/, '★축을 안 갈랐다 — 그러면 「도장 0」이 거짓이 된다');
  assert.match(md, /원리적으로 못 본다/, '★못 보는 축을 안 적었다');
});

test('C4 ★★함수 슬롯을 「슬롯 없음」으로 접지 않는다(뮤테이션 대조)', () => {
  const fn = RULES.find((r) => typeof r.slot === 'function');
  assert.ok(fn, '★함수 슬롯 규칙이 없어졌다 — 그러면 이 잠금이 공허하다');
  const s = slotsOf(fn);
  assert.equal(s.computed, true);
  assert.ok(s.list.some((x) => /^\{.+\}$/.test(x)), '★함수 슬롯에서 슬롯 이름을 못 뽑았다');
  assert.equal(evidenceOf(fn).kind, '장에 있다', '★함수 슬롯이 또 「슬롯 없음」으로 접혔다');
  /* ★반대 방향 — 진짜로 슬롯이 없는 규칙은 「슬롯 없음」이어야 한다(너무 넓지 않다). */
  const none = RULES.find((r) => !r.slot);
  assert.equal(evidenceOf(none).kind, '슬롯 없음');
});

test('C5 ★2-b 덩어리 — **하나면 통 단위로 못 나눈다**(그 판정을 값으로 든다)', () => {
  const files = perFile();
  /* ⚠️★**파일 수를 절대수로 안 잠근다**(`count-locks` 가 물었다) — 팩 파일은 **사람이 정상적으로 일하면 는다**.
   *   ⇒ **바닥만** 둔다. 22 라는 수는 **보고서가 적는 것**이지 게이트가 잠글 것이 아니다. */
  assert.ok(files.length >= 20, `옛 팩 파일이 ${files.length} — 세는 경로가 죽었는지 본다`);
  const cl = clusters(files);
  assert.ok(cl.list.length > 1, '⛔★덩어리가 하나다 — 「통 단위로 나눈다」가 불가능하다(배선 계획을 다시 짜야 한다)');
  assert.ok(cl.sharedCount > 0, '★공유 슬롯이 0 — 그러면 덩어리 나누기가 공허하다(전부 혼자 선다)');
  /* ★합이 닫힌다 — 덩어리들의 파일 합이 22. */
  assert.equal(cl.list.reduce((n, c) => n + c.fileCount, 0), files.length, '★덩어리 파일 합이 22 가 아니다');
});

test('C6 ★2-c 는 **셀 0 인 덩어리를 빼고** 고른다 — 첫 판이 `legal` 을 냈다', () => {
  const cl = clusters();
  const empty = cl.list.filter((c) => c.cells === 0);
  assert.ok(empty.length > 0, '★셀 0 인 덩어리가 없다 — 그러면 이 뺌이 공허하다');
  const cands = cl.list.filter((c) => c.cells > 0 && !c.allNotBuild);
  assert.ok(cands.length > 0, '후보 덩어리가 0');
  assert.ok(cands[0].cells > 0, '★가장 작은 후보의 셀이 0 — 배선할 것이 없는 덩어리를 골랐다');
  /* ★뺀 둘이 **다른 이유**다 — 셀 0(대상 아님) ↔ 전부 NOT BUILD. 한 통으로 뭉치지 않았다. */
  assert.notDeepEqual(empty.map((c) => c.files), cl.list.filter((c) => c.allNotBuild).map((c) => c.files));
});

test('C7 ★★2-d 「분모」도 단위가 둘이다 — 걷어낼 것 ↔ 갈아 끼울 것', () => {
  const rd = realDenominator();
  assert.ok(rd.all > rd.real, '★NOT BUILD 를 하나도 안 뺐다');
  assert.ok(rd.real > rd.withSlotReal, '★「걷어낼 것」과 「갈아 끼울 것」이 같다 — 그러면 ⓒ·ⓓ 를 안 뺀 것이다');
  assert.ok(rd.withSlotReal > 1000, `갈아 끼울 것이 ${rd.withSlotReal} 뿐이다`);
  /* ★NOT BUILD 는 **장에서 읽는다** — 손 목록이면 장이 바뀌어도 안 따라온다. */
  const ns = notBuildScreens();
  assert.ok(ns.length >= 2, `NOT BUILD 화면이 ${ns.length} — 장에서 못 읽고 있다`);
  for (const id of Object.keys(NOT_BUILD_RULES)) assert.ok(RULES.some((r) => r.id === id), `다리가 허공을 가리킨다 — ${id}`);
});

test('C8 ★★3-a 리포트 이름이 **팩에서** 온다 — 그리고 그 축이 공허해진 것을 적었다', () => {
  const rn = reportNames();
  assert.equal(rn.from, '팩');
  assert.equal(rn.keys.length, 38);   // ★36 → 38(09 §2-d 갈래 합 · `0364 §11` · r_calendar +1 · r_judgment +1)
  const keys = keysOf().filter((k) => k.startsWith('report.'));
  assert.deepEqual(keys.sort(), [...rn.keys].sort());
  /* ★자리값 이름이 하나도 안 남았다 — 절반만 고치면 `0243` 의 91 이 안 줄어든다. */
  assert.deepEqual(keys.filter((k) => /\.\d+$/.test(k) && !rn.keys.includes(k)), []);
  /* ★★**팩을 못 읽으면 자리값으로 되돌아가고, 그 사실을 `from` 이 말한다**(조용한 폴백 0). */
  assert.ok(['팩', '⛔자리값(팩을 못 읽었다)'].includes(rn.from));
});

test('C9 ★3-b 타로 격차 — **죽은 축인지 값으로** 묻는다', () => {
  /* ★★**주장이 넘어갔다**(2026-09-15 · `0246` 조건 3-a) — 감독이 「선언에서 죽은 70 을 내린다」로 판정했고
   *   `keysOf()` 가 `liveMeaningKeys` 축으로 거른다 ⇒ ★**선언에만 0**(선언 140 → 70).
   *   옛 주장(「선언에만 있던 70 이 **전부** 죽은 축」)은 ⛔지우지 않고 ★`0246-tarot-identity.test.mjs I1` 이 든다
   *   (`keysOf({ dropDead: false })` 로 옛 선언을 **다시 내서** 내린 키가 전부 죽은 축인지 본다). */
  const g = gap();
  assert.equal(g.pack, 150);
  assert.deepEqual(g.declaredOnly, [], '★선언에만 있는 타로 키가 다시 생겼다 — 죽은 축이 되살아났나');
  assert.equal(g.declaredDead.length, 0);
  assert.equal(g.declaredOther.length, 0);
  assert.equal(g.packOnly.length, g.pack - g.declared, '★팩에만 = 팩 − 선언 이 안 닫힌다');
  assert.ok(g.deadAxes.length > 0 && !g.deadAxes.includes('core'), '죽은 축 목록이 이상하다');
});

test('C10 ★★3-c `{cardName}` 등재 — **대조가 0 이 아니다**', () => {
  const c = cardName();
  assert.equal(c.stepRows, 0, '★`{cardName}` 에 걸음 행이 생겼다 — 그러면 이 등재를 내려라');
  /* ★대조 — 다른 슬롯은 **전부** 행이 있다. 0 이면 「행 0」이 이 슬롯만의 성질이 아니다. */
  assert.equal(c.othersWithRows, c.others, '★행이 없는 다른 슬롯이 있다 — 그러면 이 등재의 근거가 흔들린다');
  assert.ok(c.others > 10, `대조 슬롯이 ${c.others} 뿐이다`);
  assert.ok(c.cells > 100, `그 슬롯을 가리킨 옛 셀이 ${c.cells} 뿐이다`);
  assert.equal(c.tarotKeys, 150);
  assert.ok(CARDNAME_NOTE.retireWhen.includes('08장'), '★등재에 **내려갈 조건**이 없다');
});

test('C11 ★3-d N/M — **장이 말하면 수가 따라 움직인다**(꼴로 안 박는다)', () => {
  const ss = screenSplit();
  /* ★`0253` — 박아 둔 416·266 이 `{attract}` 5 → 4 에 낡았다(이 시험 제목이 금한 꼴이었다). ⇒ **관계**로 든다:
   *   N + M = 팩 · N = 화면 있는 걸음(= 09장 걸음 선언 전부) + 리포트 · M = 타로. */
  const declaredStep = keysOf().filter((k) => k.startsWith('step.')).length;
  assert.equal(ss.N + ss.M, ss.total, `★N + M 이 팩 ${ss.total} 이 아니다`);
  assert.equal(ss.reportLive, true, '★§2-b 의 리포트 칸이 ⛔없다로 돌아갔다');
  assert.equal(ss.step.withScreen, declaredStep, `★화면 있는 걸음이 선언 ${declaredStep} 이 아니다 — ${ss.step.withScreen}(§2-b 수리가 덜 됐다)`);
  assert.equal(ss.N, ss.step.withScreen + ss.report, `★N 이 걸음 + 리포트가 아니다 — ${ss.N}`);
  assert.equal(ss.M, 150);
  assert.equal(ss.tarotRow, false, '★§2-b 에 타로 행이 생겼다 — 그러면 타로가 이 표의 대상이 됐다');
});

test('C12 ★4-b 낡음 — ⛔재생성 0 · `--check` 로만 묻는다', () => {
  const rd = readers();
  assert.ok(rd.length >= 3, `§2-b 를 읽는 자가 ${rd.length} 뿐이다 — 「낡은 자 0」이 얇다`);
  assert.ok(rd.some((r) => r.generates), '★디스크 산출을 만드는 자가 0 — 그러면 낡음을 물을 것이 없다');
  assert.equal(dsBundle().mismatch, 0, '★DS 번들이 낡았다 — ⛔재생성하지 말고 적고 멈춰라');
  assert.equal(packCheck().ok, true, '★새 팩이 낡았다 — ⛔재생성하지 말고 적고 멈춰라');
});

test('C13 ★★4-c 잣대가 **죽지 않았다** — 그리고 뺀 것을 셌다', () => {
  const ct = contradictions();
  assert.ok(ct.scannedFiles > 10, `훑은 장이 ${ct.scannedFiles} 뿐이다`);
  assert.ok(ct.scannedDecls > 20, `훑은 선언이 ${ct.scannedDecls} 뿐이다 — 이 0 이 얇다`);
  assert.equal(ct.cands.length, 0, `★후보가 생겼다 — ${ct.cands.map((c) => `${c.file}:${c.slot}`).join(' · ')}`);
  /* ★★**0 을 혼자 안 읽는다** — 뺀 것 셋이 0 이 아니어야 「좁혔다」가 보인다. */
  assert.ok(ct.skippedProse > 0, '★산문 총계 줄을 한 번도 안 뺐다 — 그러면 오탐이 다시 든다');
  assert.ok(ct.skippedMention > 0, '★**언급만** 된 슬롯을 한 번도 안 뺐다(첫 판의 오탐 원인이 그것이다)');
  /* ★뮤테이션 — 일부러 어긋난 것을 만들면 걸린다. */
  assert.equal(selfTest().caught, true, '★합성 표본을 안 문다 — 이 0 은 잣대가 아니다');
});
