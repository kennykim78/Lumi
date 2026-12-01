/**
 * 궁합 ②③④ `{interp}` 바이트 동일 잠금 — ★판정 `0332 §3` B3(09장 §2 49행 · `{signal}` 15 칸 내림).
 *
 * ★★**요구(0332 §3 B3 「Lock first」)**: 이사 전/후로 `{interp}` 의 **글자**가 달라지면 안 된다 —
 *   `{signal}` 이 내려가고 `COUPLE_INTERP` 자리가 당겨질 뿐, 같은 (걸음 · 밴드) 의 `{interp}` 문장은
 *   **바이트 그대로**여야 한다. ⇒ 두 증거를 같이 든다:
 *   ① **팩 대조** — 이사 **전** 디스크 사본(`tools/measure/fixtures/0332-step-before.json` · 이사
 *      직전 커밋에서 뜬 바이트 동일 스냅샷)의 옛 주소(55·60·65)와 **지금** 디스크의 새 주소
 *      (40·45·50 · `COUPLE_INTERP`)를 15 칸 전부 글자로 댄다.
 *   ② **DOM 대조** — `_workspace/0329/qa-signal/02-seeds.json`·`03-seeds2.json`(15/15 칸을 덮는
 *      시드)로 `coupleStepTexts()` 를 실제로 불러 ②③④ 의 `interp` 필드가 ①의 글자와 같고,
 *      `signal` 필드 자체가 **없는지**(`Object.hasOwn` 0)를 함께 잠근다.
 *
 * ★대조군은 화면을 안 거친다(상수 ⑩) — 밴드는 `judgePair` 로 다시 재고, 기대 글자는 **이사 전 고정
 *   사본**에서 옛 주소로 직접 찾는다(⛔코드 상수 `COUPLE_INTERP` 옛 값을 다시 쓰지 않는다 — 리터럴
 *   55·60·65 는 09장 §1 걸음 차례로 고정된 값이지 지도를 베낀 것이 아니다).
 */
import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { coupleStepTexts } from './screens/v2-couple-steps.js';
import { COUPLE_INTERP, COUPLE_BANDS } from './v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK_AFTER = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
/** ★이사 **직전** 디스크 바이트 그대로(`0332-chapter-pin.mjs` 의 짝 · sha256 검증은 그 파일이 든다). */
const PACK_BEFORE = JSON.parse(readFileSync(join(ROOT, 'tools/measure/fixtures/0332-step-before.json'), 'utf8'));

const SI_STEPS = Object.freeze(['tension', 'flow', 'understand']);
/** ★이사 전 `COUPLE_INTERP` 자리(09장 §1 걸음 차례 그대로 — 지도가 전에 들던 값 · `0288` 뒤 고정). */
const OLD_INTERP_START = Object.freeze({ tension: 55, flow: 60, understand: 65 });
const oldInterpKey = (step, i) => `step.signal-interp.${OLD_INTERP_START[step] + i}`;

/** 이사 전 글자 15 — 대조군(화면·지도 둘 다 안 거친다). */
const BEFORE_TEXT = Object.freeze(
  SI_STEPS.flatMap((step) => COUPLE_BANDS.map((band, i) => {
    const text = PACK_BEFORE[oldInterpKey(step, i)];
    return Object.freeze({ step, band, text });
  })),
);

test('L0 ★대조군이 공허하지 않다 — 이사 전 글자 15 개가 비어 있지 않고 서로 겹치지 않는다', () => {
  assert.equal(BEFORE_TEXT.length, 15);
  for (const x of BEFORE_TEXT) {
    assert.equal(typeof x.text, 'string', `이사 전 사본에 ${x.step}·${x.band} 글자가 없다`);
    assert.ok(x.text.length > 0, `${x.step}·${x.band} 글자가 비었다`);
  }
  assert.equal(new Set(BEFORE_TEXT.map((x) => x.text)).size, 15, '★이사 전 글자 15 개가 서로 겹친다');
});

test('L1 ★★팩 대조 — 이사 전 옛 주소(55·60·65) 글자 == 지금 `COUPLE_INTERP`(40·45·50) 글자(바이트 동일 · 15/15)', () => {
  for (const x of BEFORE_TEXT) {
    const nowKey = COUPLE_INTERP[x.step][x.band];
    const nowText = PACK_AFTER[nowKey];
    assert.equal(typeof nowText, 'string', `지금 팩에 ${nowKey} 가 없다`);
    assert.equal(nowText, afterCoupleCopy(nowKey, x.text), `★${x.step}·${x.band} — 이사 전 「${x.text}」 ≠ 지금 「${nowText}」(${nowKey})`);
  }
});

/**
 * ★15/15 칸을 덮는 시드 — `_workspace/0329/qa-signal/02-seeds.json`(ME_A · tension·flow·understand
 * 대부분) + `03-seeds2.json`(ME_B · 02 의 null 셋: flow:good·flow:hard·understand:good).
 * ⛔칸 수를 손으로 짐작하지 않는다 — 아래 L2 가 엔진 재계산으로 15/15 를 **다시** 잰다.
 */
const ME_A = Object.freeze({ birth: '1990-05-17', hour: 10 });
const ME_B = Object.freeze({ birth: '1970-01-14', hour: 10 });
const SAMPLES = Object.freeze([
  { me: ME_A, target: '1960-01-22' },   // tension:good · flow:caution · understand:caution
  { me: ME_A, target: '1960-01-01' },   // tension:smooth · flow:neutral · understand:neutral
  { me: ME_A, target: '1960-01-08' },   // tension:neutral · flow:smooth
  { me: ME_A, target: '1960-01-15' },   // tension:caution · understand:caution(중복 — flow:smooth 도 겹친다)
  { me: ME_A, target: '1960-03-18' },   // tension:hard · understand:hard
  { me: ME_A, target: '1960-04-15' },   // understand:smooth
  { me: ME_B, target: '1960-02-14' },   // flow:good
  { me: ME_B, target: '1960-03-07' },   // understand:good
  { me: ME_B, target: '1960-04-20' },   // flow:hard
  { me: ME_B, target: '1960-01-07' },   // ★flow:caution — 07장 §4-1-3 뒤 흐름이 오늘 합으로 옮겨 01-22 의 caution 이 neutral 로 갔다(0334 C1ⓑ)
].map(Object.freeze));
const WHEN = '2026-08-05'; // 하네스 시계와 같다(`_workspace/0329/qa-signal/` 원자료가 이 날짜로 땄다).

/**
 * ★★흐름 밴드 = 07장 §4-1-3(2026-10-02 · `0334 §3` C1ⓑ) — bToA 밴드를 두 사람의 오늘 합으로 한 단 옮긴 값.
 * ⛔엔진 필드(`relation.flowStep`)를 베끼지 않는다 — 장 글자대로 **다시 잰다**(차례·단계·문턱을 여기 따로 적는다).
 */
const FLOW_ORDER = Object.freeze(['hard', 'caution', 'neutral', 'smooth', 'good']);
const FLOW_STAGE = Object.freeze({ hard: -2, caution: -1, neutral: 0, smooth: 1, good: 2 });
function flowTodayBand(relation) {
  const from = relation.directional.bToA.band;
  let s = 0;
  for (const side of [relation.current.a, relation.current.b]) if (side) s += FLOW_STAGE[side.band];
  const at = FLOW_ORDER.indexOf(from) + (s >= 2 ? 1 : (s <= -2 ? -1 : 0));
  return FLOW_ORDER[Math.max(0, Math.min(4, at))];
}
function expectedBands(relation) {
  const d = relation.directional;
  const understand = d.aToB && d.bToA
    ? (d.aToB.value <= d.bToA.value ? d.aToB.band : d.bToA.band)
    : (d.aToB ? d.aToB.band : d.bToA.band);
  return { tension: d.aToB.band, flow: flowTodayBand(relation), understand };
}

test('L2 ★★엔진 재계산 밴드가 15/15 칸을 덮는다(시드가 흘러 표본이 줄면 던진다)', () => {
  const cells = new Set();
  for (const s of SAMPLES) {
    const { relation } = judgePair(s.me, { birth: s.target }, WHEN, null);
    assert.ok(relation.directional.aToB && relation.directional.bToA, `${s.me.birth}×${s.target}: 걸음이 안 선다`);
    const bands = expectedBands(relation);
    for (const step of SI_STEPS) cells.add(`${step}:${bands[step]}`);
  }
  const want = SI_STEPS.flatMap((s) => COUPLE_BANDS.map((b) => `${s}:${b}`));
  const missing = want.filter((c) => !cells.has(c));
  assert.deepEqual(missing, [], `★덮지 못한 칸 — ${missing.join(',')}(표본을 바꿔라)`);
  assert.equal(cells.size, 15);
});

test('L3 ★★DOM 재료(`coupleStepTexts`) — ②③④ 의 `interp` 가 이사 전 글자(L0)와 바이트 동일 · `signal` 필드 자체가 없다', () => {
  const BEFORE_BY_CELL = new Map(BEFORE_TEXT.map((x) => [`${x.step}:${x.band}`, x.text]));
  const seen = new Set();
  for (const s of SAMPLES) {
    const { relation } = judgePair(s.me, { birth: s.target }, WHEN, null);
    const rows = coupleStepTexts(PACK_AFTER, relation);
    for (const r of rows) {
      assert.equal(Object.hasOwn(r, 'signal'), false, `★${r.step} 걸음이 아직 {signal} 필드를 든다`);
      if (r.step === 'attract') { assert.equal(r.interp, null, '★끌림이 {interp} 를 골랐다'); continue; }
      const cell = `${r.step}:${r.band}`;
      const want = BEFORE_BY_CELL.get(cell);
      assert.equal(typeof want, 'string', `★대조군에 ${cell} 이 없다 — L0 범위 밖`);
      assert.equal(r.interp, afterCoupleCopy(COUPLE_INTERP[r.step][r.band], want), `★${cell} — 렌더 「${r.interp}」 ≠ 이사 전 「${want}」`);
      seen.add(cell);
    }
  }
  assert.equal(seen.size, 15, `★실제로 확인한 칸이 15 가 아니다 — ${seen.size}(${[...seen].join(',')})`);
});
