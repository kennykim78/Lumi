/**
 * **용신 · favor 잠금**(2026-09-06 · 지시 `0188` 조건 3 · spec-v2 05장 §2~§6).
 *
 * 자 다섯:
 *   Y1 ★**다섯의 전단사** — `{el,hee,gi,gu,han}` 이 오행 다섯을 정확히 하나씩(발주가 건 잠금).
 *   Y2 **우선순위** 전왕 → 조후 → 억부 · `method` 는 하나만.
 *   Y3 **억부 후보와 타이브레이크**가 05장 §2 표대로.
 *   Y4 ★**모르면 안 낸다** — `band: 'uncertain'` 이면 `null`(05장 §6).
 *   Y5 **favor 5단**이 §5 표대로 · 값이 아니라 **밴드**가 계약이다.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 「이 유파가 옳은가」(제2조 — 유파는 Kenny 확정) ·
 *   수의 타당성(전부 초안 · §7 측정 뒤 감독) · 표현층(없다) · 1차 출처(이 층엔 없다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile } from './saju.js';
import { strengthOf } from './strength.js';
import {
  judge, favorOf, deriveFive, eokbuYongshin, FAVOR_BANDS, JEONWANG_STRONG_MIN, jeonwangWeakMax,
} from './yongshin.js';
import { WEIGHTS } from './strength.js';

/** 경로마다 **실제로 발동하는** 명식(픽스처를 훑어 찾았다 · `_workspace/0188/`). */
const SAMPLES = [
  ['1940-01-01', undefined],   // eokbu
  ['1940-04-28', undefined],   // jeonwang-strong  ★v2 에서 살아났다(v1 에선 도달 불가였다)
  ['1941-01-11', undefined],   // eokbu + johuConflict
  ['1940-12-07', undefined],   // johu
  ['1940-04-14', undefined],   // jeonwang-weak    ★v2.1 에서 되살아났다(v2 에선 도달 불가였다)
];

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const at = (birth, hour) => {
  const [y, m, d] = birth.split('-').map(Number);
  const natal = sajuProfile(birth, hour);
  return { natal, strength: strengthOf(natal, { y, m, d, hour }) };
};

test('Y1 ★the five are a bijection over the five elements — every element, exactly once', () => {
  // 파생 규칙 자체를 다섯 오행 전부에서 확인한다(구현을 베끼지 않고 집합으로 본다).
  for (const el of ELEMENTS) {
    const f = deriveFive(el);
    assert.deepEqual([f.el, f.hee, f.gi, f.gu, f.han].sort(), [...ELEMENTS].sort(), `derive from ${el}`);
  }
  /* 실제 명식에서도 — 어느 경로로 나오든 전단사여야 한다.
   * ⚠️★첫 판은 손검산 12 에서 표본을 골랐는데 **전부 `eokbu`** 였다(이 단언이 그걸 잡았다).
   *   ⇒ 픽스처를 훑어 **경로마다 실제로 발동하는 날**을 찾아 박았다 — 안 그러면 조후·전왕은
   *   코드에만 있고 아무 테스트도 안 지나간다. */
  const seen = new Set();
  for (const [b, h] of SAMPLES) {
    const { natal, strength } = at(b, h);
    const j = judge(natal, strength);
    if (!j) continue;
    seen.add(j.method);
    assert.deepEqual([j.el, j.hee, j.gi, j.gu, j.han].sort(), [...ELEMENTS].sort(), `${b} @${h} (${j.method})`);
  }
  assert.deepEqual([...seen].sort(), ['eokbu', 'jeonwang-strong', 'jeonwang-weak', 'johu'],
    'the sample must exercise every method — v2.1 revived jeonwang-weak, so all four fire');
});

test('Y1b ★both jeonwang rules must be ALIVE — the threshold is a function of k, not a constant', () => {
  /* ★★두 번 죽었다: v1 은 종왕(문턱 80 > 최고 78) · v2 는 종약(문턱 15 < 바닥 25).
   *   ⇒ v2.1 은 **정의를 앞에 두고 문턱을 `k` 의 함수**로 적는다. 이 잠금은 「둘 다 산다」를 든다.
   *   ⛔상수로 되돌리면(예: 15) 이 단언이 **빨개진다** — 그게 이 테스트의 일이다. */
  assert.equal(JEONWANG_STRONG_MIN, 80, 'v2.1 threshold (80 -> 85 -> 80)');
  assert.equal(typeof jeonwangWeakMax, 'function', 'the weak threshold is an expression, not a constant');
  assert.equal(jeonwangWeakMax(WEIGHTS.k), 30, 'k=0.5 -> 50-25+5');
  assert.equal(jeonwangWeakMax(0.9), 10, 'and it follows k');
  /* ★문턱이 **바닥 위**에 있는지 — 그것이 「살아 있다」의 산술 조건이다.
   *   바닥 = raw 가 −k·(자리합)일 때 = 50 − 50·k·Σw/S. S 에 통근이 들어가 v2 보다 높다. */
  const floor = 50 - (50 * WEIGHTS.k * 78) / 90;
  assert.ok(jeonwangWeakMax(WEIGHTS.k) > floor,
    `weak threshold ${jeonwangWeakMax(WEIGHTS.k)} must sit above the floor ${floor.toFixed(2)}`);
  // 그리고 **실제로 발동한다** — 표본 하나씩(측정: 종왕 0.24% · 종약 1.09% · `_workspace/0192/`).
  const strong = at('1940-04-28', undefined);
  assert.equal(judge(strong.natal, strong.strength).method, 'jeonwang-strong');
  const weak = at('1940-04-14', undefined);
  assert.equal(judge(weak.natal, weak.strength).method, 'jeonwang-weak');
});

test('Y1c ★the weak definition counts 比劫 WITHOUT the day stem — otherwise the rule is dead on arrival', () => {
  /* `sajuProfile().counts` 는 일간 자신을 포함한다 ⇒ 그대로 세면 `counts[일간 오행] ≥ 1` 이고
   * 「比劫 본기 0」이 영원히 거짓이 된다(종약이 세 번째로 죽는다). 그 해석을 값으로 못 박는다. */
  const w = at('1940-04-14', undefined);
  const dayEl = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'][w.natal.pillars.day[0]];
  assert.ok((w.natal.counts[dayEl] || 0) >= 1, 'the day stem always counts itself');
  assert.equal((w.natal.counts[dayEl] || 0) - 1, 0, 'but excluding it, no other 比劫 remains');
  assert.equal(judge(w.natal, w.strength).why.bigyeonOthers, 0);
});

test('Y2 ★priority is jeonwang -> johu -> eokbu, and only one method comes out', () => {
  const METHODS = ['eokbu', 'johu', 'jeonwang-strong', 'jeonwang-weak'];
  for (const [b, h] of [['1950-01-20', undefined], ['1985-12-25', 12], ['2003-08-08', 18], ['2024-07-07', undefined]]) {
    const { natal, strength } = at(b, h);
    const j = judge(natal, strength);
    if (!j) continue;
    assert.ok(METHODS.includes(j.method), `${b}: unknown method ${j.method}`);
    assert.equal(typeof j.method, 'string');
  }
  /* ★조후가 발동하려면 세 조건이 다 맞아야 한다 — 「극한 계절인데 그 오행이 원국에 있다」면 안 된다.
   *   1985-12-25 는 월지 子(한)인데 원국에 火 가 있는지로 갈린다 — 값으로 든다. */
  const w = at('1985-12-25', 12);
  const j = judge(w.natal, w.strength);
  assert.equal(w.natal.pillars.month[1], 0, 'month branch is ja (cold season)');
  assert.equal(w.natal.counts.fire > 0, true, 'fire is present, so the johu condition (2) fails');
  assert.notEqual(j.method, 'johu');
});

test('Y3 eokbu candidates follow 05 section 2 - strong looks outward, weak looks inward', () => {
  const strong = at('1999-03-03', undefined);           // 손검산 50 = strong
  assert.equal(strong.strength.band, 'strong');
  const e1 = eokbuYongshin(strong.natal, 'strong');
  // 일간 갑(목) → 食傷 화 · 財 토 · 官 금 (比劫·印 은 후보가 아니다)
  assert.deepEqual(e1.why.candidates.map((c) => c.el), ['fire', 'earth', 'metal']);
  const weak = at('2010-10-10', undefined);             // 손검산 2 = weak
  assert.equal(weak.strength.band, 'weak');
  const e2 = eokbuYongshin(weak.natal, 'weak');
  // 일간 계(수) → 印 금 · 比劫 수
  assert.deepEqual(e2.why.candidates.map((c) => c.el), ['metal', 'water']);
  // balanced 는 다섯을 다 보고 **가장 적은** 오행을 고른다(결핍 보충).
  const bal = at('1985-12-25', 12);
  const e3 = eokbuYongshin(bal.natal, 'balanced');
  assert.equal(e3.why.candidates.length, 5);
  const min = Math.min(...e3.why.candidates.map((c) => c.count));
  assert.equal(bal.natal.counts[e3.el], min, 'balanced picks the scarcest element');
});

test('Y4 ★an uncertain band yields no yongshin — it does not guess (05 §6)', () => {
  const u = at('1940-01-06', undefined);                // 절입일 + 생시 없음 → 밴드 갈림
  assert.equal(u.strength.band, 'uncertain');
  assert.equal(judge(u.natal, u.strength), null);
  assert.equal(favorOf(null, 0, 0), null, 'favor of nothing is nothing, not zero');
});

test('Y5 favor is five bands over −4..+4 (05 §5)', () => {
  const { natal, strength } = at('1992-12-31', 7);
  const j = judge(natal, strength);
  assert.ok(j);
  // 표의 값 — 용신 +2 · 희신 +1 · 한신 0 · 구신 −1 · 기신 −2. 두 자리 합이 −4..+4.
  const seen = new Map();
  for (let s = 0; s < 10; s++) {
    for (let b = 0; b < 12; b++) {
      const f = favorOf(j, s, b);
      assert.ok(f.value >= -4 && f.value <= 4, `value ${f.value} out of range`);
      seen.set(f.band, (seen.get(f.band) || 0) + 1);
    }
  }
  // 다섯 밴드가 전부 나오는지 — 하나라도 안 나오면 문턱이 죽은 것이다.
  assert.deepEqual([...seen.keys()].sort(), ['caution', 'good', 'hard', 'neutral', 'smooth']);
  assert.deepEqual(FAVOR_BANDS.map((b) => b.band), ['good', 'smooth', 'neutral', 'caution', 'hard']);
  // 용신 간지 자체는 최고 밴드여야 한다 — 표가 뒤집혀 있으면 여기서 운다.
  const stemOfEl = { wood: 0, fire: 2, earth: 4, metal: 6, water: 8 };
  const branchOfEl = { wood: 2, fire: 6, earth: 4, metal: 8, water: 0 };
  const best = favorOf(j, stemOfEl[j.el], branchOfEl[j.el]);
  assert.equal(best.value, 4);
  assert.equal(best.band, 'good');
  const worst = favorOf(j, stemOfEl[j.gi], branchOfEl[j.gi]);
  assert.equal(worst.value, -4);
  assert.equal(worst.band, 'hard');
});
