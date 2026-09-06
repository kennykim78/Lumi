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
 * 05장 §1-a 채점표 — `[같은 오행(比劫), 일간을 生(印)]`. 그 밖은 0(표에 음수가 없다).
 * `root` = 통근 가산(지지당 1회 · §1-b).
 */
export const WEIGHTS = Object.freeze({
  monthBranch: [30, 18],
  dayBranch: [14, 8],
  hourBranch: [10, 6],
  yearBranch: [6, 3],
  monthStem: [8, 5],
  hourStem: [6, 4],
  yearStem: [4, 2],
  root: 3,
});

/**
 * 밴드 문턱 — 05장 §1-a(생시 있음) · §6(생시 없음은 **재정규화하지 않고 문턱을 내린다**).
 * ⚠️두 벌인 이유: 시주가 없으면 만점이 90 → 71 로 줄어드는데 점수를 100 스케일로 늘리면
 *   **모르는 것을 채워 넣는 것**이 된다(제3조). 대신 자를 같은 비율로 줄인다.
 */
export const BANDS = Object.freeze({
  withHour: Object.freeze({ strong: 58, balanced: 42 }),
  noHour: Object.freeze({ strong: 49, balanced: 35 }),
});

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

const bandOf = (score, hasHour) => {
  const t = hasHour ? BANDS.withHour : BANDS.noHour;
  return score >= t.strong ? 'strong' : score >= t.balanced ? 'balanced' : 'weak';
};

/**
 * 한 벌의 기둥을 채점한다(월지 후보가 둘일 때 두 번 부르기 위해 갈라 뒀다).
 * @param {{year:number[],month:number[],day:number[],hour?:number[]}} pillars
 */
function scorePillars(pillars) {
  const dayEl = STEM_EL[pillars.day[0]];
  const hasHour = Array.isArray(pillars.hour);
  const parts = [];
  let score = 0;
  for (const s of SLOTS) {
    const p = pillars[s.pillar];
    if (!Array.isArray(p)) continue;                     // 시주 없음 — 분모에서 빠진다(§6)
    const el = s.kind === 'stem' ? STEM_EL[p[s.idx]] : BRANCH_EL[p[s.idx]];
    const dir = elementDirection(dayEl, el).key;
    // 같음 = 比劫 · `bFeedsA`(상대가 일간을 生) = 印. 그 밖(식상·재·관)은 0 — 표에 음수가 없다.
    const kind = dir === 'same' ? 'same' : dir === 'bFeedsA' ? 'gen' : 'none';
    const pts = kind === 'same' ? WEIGHTS[s.slot][0] : kind === 'gen' ? WEIGHTS[s.slot][1] : 0;
    parts.push({ slot: s.slot, el, kind, pts });
    score += pts;
  }
  const rooted = [];
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = pillars[key];
    if (!Array.isArray(p)) continue;
    if (isRootedIn(dayEl, p[1])) { rooted.push(key); score += WEIGHTS.root; }
  }
  return { score, band: bandOf(score, hasHour), parts, rooted, hourMissing: !hasHour };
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
 *   ⛔없으면 **후보를 안 묻는다**(=현재 월지 하나로 채점) — 「모르면 하나로 친다」가 아니라
 *   「물어볼 재료를 안 받았다」다. 부르는 쪽이 주면 §6 이 산다.
 * @returns {{score:number, band:string, parts:object[], rooted:string[], hourMissing:boolean,
 *            method:'eokbu-score', why:object}}
 */
export function strengthOf(natal, when) {
  const base = scorePillars(natal.pillars);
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
  const other = scorePillars({ ...natal.pillars, month: [altStem, alt] });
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
