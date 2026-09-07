/**
 * **신강약 채점 잠금**(2026-09-06 · 지시 `0188` 조건 2 · spec-v2 05장 §1·§6).
 *
 * 자 넷:
 *   W1 ★**손검산 12** — `_workspace/0188/hand-12.md` 에 **코드보다 먼저** 적힌 값(바깥 앵커).
 *      ⚠️1차 출처가 아니다 — **규칙의 손 적용**이다(05장 §7-3). 그래도 「구현이 자기를 채점한 것」은 아니다.
 *   W2 **수는 한 곳에서만** 나온다(`WEIGHTS`·`BANDS`) — §8 이 한 곳을 바꾸게.
 *   W3 **시주 없음** = 자리를 분모에서 뺀다 · ⛔재정규화 0 · 문턱만 내린다(§6).
 *   W4 ★**월지 후보 둘**(§6)이 실제로 도는가 — 안 도는 코드는 잠긴 것이 아니다.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 「이 수가 옳은가」(수는 전부 초안 · §7 측정 뒤 감독이 정한다) ·
 *   용신(다음 파일) · 표현층(없다) · 1차 출처(이 층엔 없다 — 그래서 손검산이 자다).
 *
 * ⚠️엔진 파일이라 코드에 한글을 안 쓴다(불변 #1).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sajuProfile } from './saju.js';
import { strengthOf, monthBranchCandidates, WEIGHTS, BANDS, SCALE } from './strength.js';

/**
 * `_workspace/0192/hand-12-v2.1.md` 표 그대로 — [생일, 생시, 점수, 밴드] · **채점표 v2.1 · k=0.5 · S=90/71**.
 * ★**점수는 한 자리도 안 바뀌었다**(0194 는 `BANDS` 만 건드렸다) — 바뀐 것은 **밴드 3 / 12** 뿐이고
 *   전부 `balanced → weak`(42.96 · 41.11 · 40.22 가 새 문턱 43.3 아래로 내려갔다).
 *   ⚠️그래서 이 표가 이번 이동의 **자**다: 점수 칸이 하나라도 움직였으면 「문턱만 바꿨다」가 거짓이다.
 * ★손검산을 **코드 수정 전에** 적었고, 이번엔 **감독 손검산 4 와도 4/4 일치**했다
 *   (감독이 `0191 §A` 가 잡은 script 한 줄을 고친 뒤 · 50.6 · 41.1 · 81.0 · 40.2).
 * ⚠️옛 판들을 지우지 않고 남긴다 — 무엇이 언제 움직였는지는 두 판을 다 봐야 보인다:
 *   v1 가점(`0188`) 14/23/25/38/43/15/50/43/2/14/19/42 · v2(`0190` S=78/62)
 *   41.94/46.15/50.64/73.39/66.67/39.74/85.48/70.77/28.55/38.72/49.35/66.67.
 */
const HAND12 = [
  ['1950-01-20', undefined, 42.9577, 'weak'],       // ← 문턱 이동(0194): balanced → weak
  ['1964-09-07', 23, 46.6667, 'balanced'],
  ['1975-01-01', 6, 50.5556, 'balanced'],
  ['1980-06-15', undefined, 70.4225, 'strong'],
  ['1985-12-25', 12, 64.4444, 'strong'],
  ['1992-12-31', 7, 41.1111, 'weak'],               // ← 문턱 이동(0194)
  ['1999-03-03', undefined, 80.9859, 'strong'],
  ['2003-08-08', 18, 68.0000, 'strong'],
  ['2010-10-10', undefined, 31.2676, 'weak'],
  ['2016-02-04', 3, 40.2222, 'weak'],               // ← 문턱 이동(0194)
  ['2024-07-07', undefined, 49.4366, 'balanced'],
  ['2030-02-18', 0, 64.4444, 'strong'],
];

const at = (birth, hour) => {
  const [y, m, d] = birth.split('-').map(Number);
  return strengthOf(sajuProfile(birth, hour), { y, m, d, hour });
};

test('W1 ★the hand-scored twelve — written before the code existed', () => {
  for (const [birth, hour, score, band] of HAND12) {
    const s = at(birth, hour);
    // score 는 실수다 — 소수 넷째 자리까지 맞으면 같은 값으로 본다(부동소수 꼬리 회피).
    assert.ok(Math.abs(s.score - score) < 5e-4, `${birth} @${hour} score ${s.score} != ${score}`);
    assert.equal(s.band, band, `${birth} @${hour} band`);
  }
  // 손검산이 세 밴드를 다 덮는지 — 한 밴드만 있으면 밴드 경계를 안 본 것이다.
  const bands = new Set(HAND12.map((h) => h[3]));
  assert.deepEqual([...bands].sort(), ['balanced', 'strong', 'weak']);
});

test('W2 ★every number comes from WEIGHTS/BANDS/SCALE — one place to change (05 §8)', () => {
  assert.deepEqual(Object.keys(WEIGHTS).sort(),
    ['dayBranch', 'gen', 'hourBranch', 'hourStem', 'k', 'monthBranch', 'monthStem', 'root', 'yearBranch', 'yearStem']);
  // 05장 §1-a′ 표를 값으로 — 표가 바뀌면 여기가 먼저 운다.
  assert.equal(WEIGHTS.monthBranch, 30);
  assert.equal(WEIGHTS.dayBranch, 14);
  assert.equal(WEIGHTS.hourBranch, 10);
  assert.equal(WEIGHTS.yearBranch, 6);
  assert.equal(WEIGHTS.monthStem, 8);
  assert.equal(WEIGHTS.hourStem, 6);
  assert.equal(WEIGHTS.yearStem, 4);
  assert.equal(WEIGHTS.root, 3);
  assert.equal(WEIGHTS.gen, 0.6);
  // ★k 는 **측정으로 고른 값**이다(0190 조건 1 · 432,094). 바꾸려면 근거표가 있어야 한다(§8).
  assert.equal(WEIGHTS.k, 0.5);
  /* ★문턱은 **인구 분위수**로 옮겼다(`0194` · 05장 §8 둘째 이동) — 432,094 명식의 30/70 분위.
   * ⚠️런타임 재계산이 아니라 **코드 상수**여야 한다(다시 재면 어제와 밴드가 달라진다 = 결정론 파괴). */
  assert.deepEqual({ ...BANDS }, { strong: 60.8, balanced: 43.3 });
  assert.ok(Object.isFrozen(BANDS));
  /* ★S = Σw **+ 통근 상한**(3 × 지지 수) — 따로 박은 수가 아니라 파생값이어야 한다.
   * ⚠️v2 는 통근을 분모 밖에 뒀고 그래서 `score` 최고가 100.5 였다(`0191 §3-다`) ⇒ v2.1 이 넣었다. */
  const sumAll = WEIGHTS.monthBranch + WEIGHTS.dayBranch + WEIGHTS.hourBranch + WEIGHTS.yearBranch
    + WEIGHTS.monthStem + WEIGHTS.hourStem + WEIGHTS.yearStem;
  assert.equal(SCALE.withHour, sumAll + WEIGHTS.root * 4, 'four branches can root');
  assert.equal(SCALE.noHour, sumAll - WEIGHTS.hourBranch - WEIGHTS.hourStem + WEIGHTS.root * 3);
  assert.equal(SCALE.withHour, 90);
  assert.equal(SCALE.noHour, 71);
  // ★score 는 raw 를 S 로 정규화한 값이어야 한다 — 어디선가 상수가 새로 더해지면 여기서 갈린다.
  for (const [birth, hour] of HAND12) {
    const s = at(birth, hour);
    const raw = s.parts.reduce((a, p) => a + p.pts, 0) + s.rooted.length * WEIGHTS.root;
    assert.ok(Math.abs(s.raw - raw) < 1e-9, `${birth}: raw must equal parts + rooting`);
    assert.ok(Math.abs(s.score - (50 + (50 * raw) / s.scale)) < 1e-9, `${birth}: score = 50 + 50*raw/S`);
  }
});

test('W2b ★the suppressing slots carry a NEGATIVE sign — that is the whole v2 change', () => {
  /* v1 은 抑을 0 으로 뒀고, 그래서 「抑이 많은 명식」과 「아무것도 없는 명식」이 같은 점수였다
   * (측정 `0189`: 밴드 4 : 18 : 78). 부호가 실제로 붙어 있는지 **값으로** 든다. */
  const s = at('2010-10-10', undefined);
  const sup = s.parts.filter((p) => p.kind === 'suppress');
  assert.ok(sup.length > 0, 'this chart must have suppressing slots');
  for (const p of sup) {
    assert.ok(p.pts < 0, `${p.slot} must be negative, got ${p.pts}`);
    assert.ok(Math.abs(p.pts + WEIGHTS.k * WEIGHTS[p.slot]) < 1e-9, `${p.slot} must be exactly -k*w`);
  }
  // 50 = 중화 — raw 가 0 이면 정확히 50 이다(축의 뜻이 값에 박혀 있는지).
  assert.equal(50 + (50 * 0) / SCALE.withHour, 50);
});

test('W3 ★no hour = fewer rows AND a smaller S — that is the §6 answer in v2', () => {
  const withHour = at('1985-12-25', 12);
  const without = at('1985-12-25', undefined);
  assert.equal(withHour.hourMissing, false);
  assert.equal(without.hourMissing, true);
  // 시주 자리 둘이 사라진다(시간·시지) — parts 개수로 든다.
  assert.equal(withHour.parts.length, 7);
  assert.equal(without.parts.length, 5);
  assert.ok(without.parts.every((p) => !p.slot.startsWith('hour')));
  /* ★v2 의 §6 답은 **S 가 달라지는 것**이다(문턱을 두 벌로 두던 v1 과 다르다).
   *   분모에서 뺀 자리는 만점에서도 빠진다 — 모르는 것을 채우지 않으면서 0~100 축을 공유한다. */
  assert.equal(withHour.scale, SCALE.withHour);
  assert.equal(without.scale, SCALE.noHour);
  assert.ok(SCALE.noHour < SCALE.withHour);
  // 밴드 문턱은 **한 벌**이면 된다 — 정규화가 두 벌의 필요를 없앴다.
  assert.deepEqual(Object.keys({ ...BANDS }).sort(), ['balanced', 'strong']);
});

test('W4 ★the two-candidate path actually runs — a term day without an hour is ambiguous', () => {
  /* ⚠️손검산 12 는 이 경로를 **하나도 안 태운다**(전부 후보 하나) ⇒ W1 만 있으면 죽은 코드가 잠긴다.
   *   여기서 절(節) 날 + 생시 없음을 직접 태운다. */
  const c = monthBranchCandidates(2000, 2, 4, undefined);   // 입춘일
  assert.equal(c.length, 2, 'a term day spans two month branches');
  assert.deepEqual(c, [1, 2], 'chuk before the term, in after it');
  const s = at('2000-02-04', undefined);
  assert.equal(s.why.candidates, 2);
  assert.equal(s.why.scores.length, 2);
  assert.equal(s.why.bands.length, 2);

  // 생시를 주면 후보가 하나로 정해진다 — §6 이 「생시 없음」을 조건으로 다는 이유.
  assert.deepEqual(monthBranchCandidates(2000, 2, 4, 21), [1]);
  assert.deepEqual(monthBranchCandidates(2000, 2, 4, 22), [2]);
  assert.equal(at('2000-02-04', 22).why.candidates, 1);

  // ★밴드가 갈리면 `uncertain` — 실측으로 그런 날이 있다(1940-01-06: 72.39 ↔ 40.70).
  const u = at('1940-01-06', undefined);
  assert.equal(u.band, 'uncertain');
  assert.deepEqual(u.why.bands, ['strong', 'weak']);   // ← 문턱 이동(0194): 둘째가 balanced → weak
  // 밴드가 같으면 그 밴드를 그대로 쓴다(그것도 후보 둘이다).
  const same = at('1940-03-06', undefined);
  assert.equal(same.why.candidates, 2);
  assert.equal(same.band, 'balanced');
});

test('W5 the output shape is the contract (05 §1 · order 0188)', () => {
  const s = at('1992-12-31', 7);
  assert.deepEqual(Object.keys(s).sort(),
    ['band', 'hourMissing', 'method', 'parts', 'raw', 'rooted', 'scale', 'score', 'why']);
  assert.equal(s.method, 'eokbu-score');
  for (const p of s.parts) {
    assert.deepEqual(Object.keys(p).sort(), ['el', 'kind', 'pts', 'slot']);
    assert.ok(['same', 'gen', 'suppress'].includes(p.kind));
  }
  // ⛔판단은 사실 객체 밖에 있다(제1·2조) — sajuProfile 에 얹지 않았다.
  assert.equal(sajuProfile('1992-12-31', 7).strength, undefined);
});
