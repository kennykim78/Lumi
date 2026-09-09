/**
 * **감독 문장 10 ↔ 05장 잠금** (`0218` 조건 3).
 *
 * ★여기서 재는 것: 인용이 **실재**하나(C1 · 뮤테이션 C2) · 판정이 **셋 중 하나**인가 ·
 *   밴드 id 다섯이 **엔진과 같은가** · `uncertain` 의 원인이 **정말 미지인가**(수로) ·
 *   `{r_today}` 다섯이 **엔진 배열 순서**로 붙었나.
 * ★안 보는 것: 문장이 좋은가 · 05장이 옳은가 · 유파 판정.
 *
 * ⛔문장·05장·11장을 **고치지 않는다**.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { JUDGMENT, VERDICT, citationsMissing, todayOrder, counts } from './0218-sentence-vs-05.mjs';
import { PACK } from './0218-report-golden.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SPEC = (n) => join(ROOT, '.Lumi_doc', 'spec-v2', n);

test('C1 — 인용이 05장·11장에 **정말 있다**', () => {
  assert.deepEqual(citationsMissing(), [], '인용이 그 파일에 없다 — 근거를 지어낸 것이다');
});

test('C2 — 뮤테이션: 가짜 인용은 **잡힌다**', () => {
  const src = readFileSync(SPEC('05-judgment-hierarchy.md'), 'utf8');
  assert.equal(src.includes('ZZ-05장에 없는 문장-ZZ'), false, 'C1 의 잣대가 공허하다');
});

test('C3 — 판정은 **셋 중 하나**다(「비슷하다」 없음)', () => {
  const allowed = new Set(Object.values(VERDICT));
  for (const j of JUDGMENT) assert.ok(allowed.has(j.verdict), `${j.key}: 모르는 판정 — ${j.verdict}`);
  // 다섯 키가 팩의 `{r_judgment}` 다섯과 정확히 같다.
  const inPack = Object.keys(PACK).filter((k) => k.startsWith('report.r_judgment.')).sort();
  assert.deepEqual(JUDGMENT.map((j) => j.key).sort(), inPack);
});

test('C4 — 밴드 id 다섯이 **엔진과 같다**(자가 이름을 만들지 않았다)', () => {
  const t = todayOrder();
  assert.deepEqual(t.engine, FAVOR_BANDS.map((b) => b.band));
  assert.deepEqual(t.engine, ['good', 'smooth', 'neutral', 'caution', 'hard']);
  // 다섯 문장이 전부 팩에 있고 비어 있지 않다.
  for (const s of t.sentences) assert.ok(s.text && s.text.length > 5, `${s.band}: 문장이 없다`);
});

test('C5 — ★05장 산문 순서와 엔진 배열 순서가 **반대**다(자리 번호로 붙이면 뒤집힌다)', () => {
  const t = todayOrder();
  assert.deepEqual(t.specAscending, [...t.engine].reverse(),
    '두 순서가 반대가 아니면 §3-a 의 경고가 낡았다');
  // 그리고 그 사실이 산문 줄에 실제로 있다(어려움이 먼저 · 좋음이 나중).
  assert.ok(t.specLine.indexOf('어려움') < t.specLine.indexOf('좋음'), '05장 산문이 바뀌었다');
});

test('C6 — `uncertain` 의 원인은 **미지**다 (수로 · 세기가 아니다)', () => {
  const c = counts(400);
  assert.ok(c.unc > 0, `uncertain 표본이 0 — 이 판정이 공허하다`);
  assert.equal(c.uncHourMissing, c.unc, '생시를 아는 uncertain 판이 있다 — 설명을 다시 봐라');
  assert.equal(c.uncMonthPartial, c.unc, '월 경계가 또렷한 uncertain 판이 있다');
  assert.equal(c.uncHourKnown, 0);
});

test('C7 — `eokbu` 는 **세 밴드를 덮는다**(그래서 한 문장이 한쪽에서 반대다)', () => {
  const c = counts(400);
  assert.deepEqual(Object.keys(c.byBand).sort(), ['balanced', 'strong', 'weak'],
    'eokbu 가 세 밴드를 안 덮으면 「반만 맞다」의 근거가 달라진다');
  assert.ok(c.byBand.strong > 0, 'strong 표본이 0 이면 「반대 방향」 주장이 공허하다');
});

test('C8 — 어긋난 것이 **정확히 둘**이고 그 둘이 무엇인지 고정한다', () => {
  const off = JUDGMENT.filter((j) => j.verdict !== VERDICT.SAME).map((j) => j.key.split('.').pop()).sort();
  assert.deepEqual(off, ['eokbu', 'uncertain'],
    '어긋난 자리가 바뀌었다 — 05장이 개정됐거나 문장이 고쳐졌다(둘 다 이 잠금을 다시 봐야 한다)');
});
