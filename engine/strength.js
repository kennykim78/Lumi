/**
 * Yeona — 신강약(身强弱) 채점 (포터블 JS · 순수) ★L2 **판단**
 *
 * ⚠️★**이 파일은 판단이다**(헌법 제2조). 04장까지는 사실이었고 여기부터는 **유파가 정한 값**이다 —
 *   Kenny 확정(09-05): **억부 기본 + 조후·전왕 보정 · 격국·병약·통관 안 씀**. 그래서 출력에 `method` 가 붙는다.
 * ⛔**사실 객체에 얹지 않는다** — `sajuProfile` 은 04장(사실)이고 이 함수는 밖에서 부른다(제1·2조 분리).
 * ⛔텍스트 0 · rng 0.
 *
 * ── 수는 전부 05장 §1-a 표에서 온다 ──────────────────────────────────────
 *   ★**`WEIGHTS`·`BANDS` 두 상수 객체가 유일한 자리다**(05장 §8: 「수를 바꾸는 규칙」이 한 곳을 바꾸게).
 *   값을 코드에 흩뿌리면 §8 이 못 지켜진다 — 문턱 하나를 고치려고 여러 줄을 찾게 된다.
 *   ⚠️**이 회차(0188)는 수를 바꾸지 않는다** — 측정만 하고 **제안**을 보고서에 적는다(§8).
 *
 * @module engine/strength
 */
import { STEM_EL, BRANCH_EL } from './saju.js';
import { elementDirection } from './element.js';
import { isRootedIn } from './hiddenStems.js';
import { solarMonthAt } from './solarterms.js';

/**
 * ★★**채점표 v2 — 부호 있는 채점**(05장 §1-a′ · 감독 개정 `0190`).
 *
 * ⚠️**v1 은 무효다**(가점만 했다): 밴드가 **4 : 18 : 78** 로 나왔고, 「抑이 많은 명식」과
 *   「扶도 抑도 적은 명식」이 같은 낮은 점수로 뭉쳤다(측정 `0189`). 종왕 문턱 80 이 최고점 78 로
 *   도달 불가였던 것도 같은 뿌리다. ⇒ 문턱이 아니라 **표**를 고쳤다.
 *
 * 자리마다 `w` 하나 — 比劫 `+w` · 印 `+0.6w` · **抑(食傷·財·官殺) `−k·w`** · 통근 `+3`/지지.
 * `raw = Σ` · `score = 50 + 50·raw/S`(**50 = 중화**) · `S = Σw`(78 · 생시 없음 62).
 */
export const WEIGHTS = Object.freeze({
  monthBranch: 30,
  dayBranch: 14,
  hourBranch: 10,
  yearBranch: 6,
  monthStem: 8,
  hourStem: 6,
  yearStem: 4,
  root: 3,
  /** 印 배율 — 05장 §1-a′ 표의 `+0.6w`. */
  gen: 0.6,
  /**
   * ★抑 배율 `k` — **측정으로 고른 값**(`0190` 조건 1 · 후보 0.5 · 0.7 · 0.9 · 432,094 명식).
   * 고른 자: 밴드 분포가 3:4:3 에 **L1 거리로 가장 가깝고** `score` 중앙값이 **50±3** 인 값.
   * 근거표는 `tests/fixtures/REASON-0190.md`. ⛔이 상수 하나가 판단층 전체를 움직인다(§8).
   * ★실측(432,094): 0.5 → 중앙값 51.45 · L1 14.39 ✅ · 0.7 → 45.26(50±3 **밖**) · 0.9 → 38.97.
   *   ⇒ **0.5** 만 두 조건을 다 통과한다(감독 예상은 0.7 — 방향은 맞고 교차점이 달랐다).
   */
  k: 0.5,
});

/**
 * 만점 합 `S` — ★**자리 가중치 + 통근 상한**(`Σw + 3 × 지지 수` · 05장 §1-a′ `0192` 갱신).
 * ⚠️v2 는 통근을 `S` **밖**에 뒀고 그래서 `score` 최고가 **100.5** 였다(`0191 §3-다` 실측).
 *   ⇒ 통근을 분모에 넣어 `score ≤ 100` 을 회복했다. ⛔생시 없음은 여전히 **재정규화하지 않는다** —
 *   자리도 통근도 같이 빠져 `S` 가 71 이 되는 것, 그 자체가 §6 의 답이다.
 */
export const SCALE = Object.freeze({ withHour: 78 + 12, noHour: 62 + 9 });

/**
 * 밴드 문턱 — 05장 §1-a′ 초안. **v2 는 score 가 0~100 정규값이라 한 벌이면 된다**
 * (v1 은 생시 유무로 만점이 달라져 두 벌이었다 — 그 복잡함이 정규화로 사라졌다).
 *
 * ★**반개구간으로 확정됐다**(`0192` C-3): `weak: score < 문턱` · `balanced: 문턱 ≤ score < 문턱` · `strong: ≥ 문턱`.
 *   ⚠️v2 초안 문구(「balanced 39~61 · weak ≤38」)는 `score` 가 **실수**라 **38 < score < 39** 가 어느 칸에도
 *   안 들었다 — 실측 **3.08%**(`0191 §3-가`). 코드는 처음부터 문턱 비교였고, 이제 **문구가 같은 정의**로 적혔다.
 *
 * ★★**문턱을 인구 분위수로 옮겼다**(`0194` 조건 1 · 05장 §8 **둘째 이동** · 감독 판정 ①):
 *   `weak < 43.3` · `balanced 43.3 ≤ · < 60.8` · `strong ≥ 60.8` — 432,094 명식의 **30/70 분위**.
 *   ~~39 / 62~~ 는 `S = 78` 시절 초안이었고, `S` 를 90 으로 넓히자(`0192`) 같은 `raw` 가 50 쪽으로 눌려
 *   가운데가 **54%** 로 부풀었다(L1 28.13). ★**같은 정규화가 「score ≤ 100」과 「3:4:3」을 서로 당긴다** —
 *   스케일을 넓힌 대가는 **문턱이 흡수하는 것이 맞다**(`k` 는 부호 균형의 뜻이라 안 만진다).
 *   ⚠️**런타임 재계산 0** — 이 둘은 **코드 상수**다. 채점표가 바뀌면 §8 로 **다시 유도해서** 여기에 적는다
 *   (분위수를 그때그때 다시 재면 「같은 사람이 어제와 다른 밴드」가 된다 — 결정론이 깨진다).
 */
export const BANDS = Object.freeze({ strong: 60.8, balanced: 43.3 });

/** 채점하는 일곱 자리 — 순서가 `parts` 출력 순서다(결정론). 일간 자신은 **기준점이라 안 센다**. */
const SLOTS = Object.freeze([
  { slot: 'yearStem', pillar: 'year', idx: 0, kind: 'stem' },
  { slot: 'monthStem', pillar: 'month', idx: 0, kind: 'stem' },
  { slot: 'hourStem', pillar: 'hour', idx: 0, kind: 'stem' },
  { slot: 'yearBranch', pillar: 'year', idx: 1, kind: 'branch' },
  { slot: 'monthBranch', pillar: 'month', idx: 1, kind: 'branch' },
  { slot: 'dayBranch', pillar: 'day', idx: 1, kind: 'branch' },
  { slot: 'hourBranch', pillar: 'hour', idx: 1, kind: 'branch' },
]);

const bandOf = (score) => (score >= BANDS.strong ? 'strong' : score >= BANDS.balanced ? 'balanced' : 'weak');

/**
 * 한 벌의 기둥을 채점한다(월지 후보가 둘일 때 두 번 부르기 위해 갈라 뒀다).
 * @param {{year:number[],month:number[],day:number[],hour?:number[]}} pillars
 * @param {number} [k] 抑 배율 — 안 주면 `WEIGHTS.k`. ⛔**측정용 인자다**(0190 조건 1 이 셋을 잰다).
 */
function scorePillars(pillars, k = WEIGHTS.k) {
  const dayEl = STEM_EL[pillars.day[0]];
  const hasHour = Array.isArray(pillars.hour);
  const parts = [];
  let raw = 0;
  for (const s of SLOTS) {
    const p = pillars[s.pillar];
    if (!Array.isArray(p)) continue;                     // 시주 없음 — 분모(S)에서도 빠진다(§6)
    const el = s.kind === 'stem' ? STEM_EL[p[s.idx]] : BRANCH_EL[p[s.idx]];
    const dir = elementDirection(dayEl, el).key;
    /* 같음 = 比劫 · `bFeedsA`(상대가 일간을 生) = 印 · 그 밖 셋(食傷·財·官殺) = **抑**.
     * ★v1 은 抑을 0 으로 뒀다 — 그래서 「抑이 많다」와 「아무것도 없다」가 같은 점수였다. */
    const kind = dir === 'same' ? 'same' : dir === 'bFeedsA' ? 'gen' : 'suppress';
    const w = WEIGHTS[s.slot];
    const pts = kind === 'same' ? w : kind === 'gen' ? WEIGHTS.gen * w : -k * w;
    parts.push({ slot: s.slot, el, kind, pts });
    raw += pts;
  }
  const rooted = [];
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = pillars[key];
    if (!Array.isArray(p)) continue;
    if (isRootedIn(dayEl, p[1])) { rooted.push(key); raw += WEIGHTS.root; }
  }
  const S = hasHour ? SCALE.withHour : SCALE.noHour;
  const score = 50 + (50 * raw) / S;
  return { score, raw, scale: S, band: bandOf(score), parts, rooted, hourMissing: !hasHour };
}

/**
 * ★월지 후보가 둘인가 — 그 **하루 안에서** 절기월이 바뀌는가로 본다(05장 §6).
 *
 * ⚠️★**해석을 적어 둔다**(05장 §6 이 두 가지로 읽힌다 · `0189 §A`):
 *   §6 은 「절입일 + 생시 없음」과 「자정 절입」을 같은 칸에 묶는데, **생시가 있으면 후보가 하나로 정해진다**
 *   (그 시각이 절입 전인지 후인지 알 수 있다). 그리고 자정 절입이 **중기(中氣)**면 애초에 달을 안 연다.
 *   ⇒ 여기서는 「하루의 처음과 끝에서 월지가 다른가」를 **구조로** 물어 후보를 만든다 —
 *     예외 코드 없이 두 경우가 다 옳게 떨어진다(생시 있음 → 하나 · 중기 자정 → 하나).
 * @returns {number[]} 서로 다른 월지 후보(1개 또는 2개)
 */
export function monthBranchCandidates(y, m, d, hour) {
  if (Number.isInteger(hour) && hour >= 0 && hour <= 23) return [solarMonthAt(y, m, d, hour).branch];
  const start = solarMonthAt(y, m, d, 0).branch;
  const end = solarMonthAt(y, m, d).branch;
  return start === end ? [start] : [start, end];
}

/**
 * 신강약 채점 — 05장 §1.
 *
 * @param {ReturnType<import('./saju.js').sajuProfile>} natal `sajuProfile()` 결과
 * @param {{y:number,m:number,d:number,hour?:number}} [when] 월지 후보를 물으려면 생일을 준다.
 * @param {number} [k] 抑 배율(측정 전용 · 안 주면 `WEIGHTS.k`).
 *   ⛔없으면 **후보를 안 묻는다**(=현재 월지 하나로 채점) — 「모르면 하나로 친다」가 아니라
 *   「물어볼 재료를 안 받았다」다. 부르는 쪽이 주면 §6 이 산다.
 * @returns {{score:number, band:string, parts:object[], rooted:string[], hourMissing:boolean,
 *            method:'eokbu-score', why:object}}
 */
export function strengthOf(natal, when, k) {
  const base = scorePillars(natal.pillars, k);
  const out = { ...base, method: 'eokbu-score', why: { candidates: 1 } };
  if (!when) return out;

  const cands = monthBranchCandidates(when.y, when.m, when.d, when.hour);
  if (cands.length < 2) return out;

  /* ★후보가 둘이면 **두 번 채점한다**(05장 §6). 밴드가 같으면 그 밴드 · 다르면 `uncertain`.
   * ⚠️월지가 바뀌면 **월간도 바뀐다**(五虎遁) — 월지만 갈아끼우면 반쪽 계산이다.
   *   그래서 월간을 표에서 다시 세운다(연간 기준 인월 천간 + 월지 오프셋). */
  const alt = cands.find((b) => b !== natal.pillars.month[1]);
  if (alt === undefined) return out;
  const yearStem = natal.pillars.year[0];
  const MONTH_STEM_BASE = [2, 4, 6, 8, 0, 2, 4, 6, 8, 0];
  const altStem = (MONTH_STEM_BASE[yearStem] + (((alt - 2) % 12) + 12) % 12) % 10;
  const other = scorePillars({ ...natal.pillars, month: [altStem, alt] }, k);
  out.why = {
    candidates: 2,
    branches: cands,
    scores: [base.score, other.score],
    bands: [base.band, other.band],
  };
  if (base.band !== other.band) {
    out.band = 'uncertain';
    // ⛔`uncertain` 이면 용신을 안 낸다(05장 §6) — 그 판정은 `yongshin.js` 가 이 밴드를 보고 한다.
  }
  return out;
}
