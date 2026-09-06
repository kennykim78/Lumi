/**
 * Yeona — 용신(用神) · 「그래서 좋은가」 (포터블 JS · 순수) ★L2 **판단**
 *
 * ⚠️★**판단이다**(헌법 제2조 · 유파 고정): 억부 기본 + 조후·전왕 보정. 격국·병약·통관 안 쓴다.
 *   ⇒ 모든 출력에 `method` 가 붙는다. ⛔사실 객체에 안 얹는다(`sajuProfile` 은 04장이다).
 * ⛔텍스트 0 · rng 0(제5조).
 *
 * ── 우선순위 (05장 §4 마지막 줄) ─────────────────────────────────────────
 *   **전왕 → 조후 → 억부** 순으로 **검사**하고 첫 발동이 답이다. `method` 는 하나만 나간다.
 *   ⚠️조후 조건 ③이 억부 결과를 참조하므로 **억부를 먼저 계산**하고 **판정 순서는 위대로** 간다.
 *
 * ── ★다섯의 전단사 (05장 §2 파생) ────────────────────────────────────────
 *   희신 = 용신을 生하는 오행 · 기신 = 용신을 剋하는 오행 · 구신 = 기신을 生하는 오행 · 한신 = 나머지.
 *   ⇒ `{el, hee, gi, gu, han}` 이 **오행 다섯을 정확히 하나씩** 덮는다(잠금 자리 · 발주 지시).
 *
 * ⚠️★**05장이 두 가지로 읽히는 자리 둘**(보고 `0189 §A` · 코드는 한 쪽을 골랐다):
 *   ① §3 「조후가 발동하면 **억부 용신은 희신으로 내려간다**」 — 그대로 하면 `hee` 가
 *      파생 규칙(生용신)과 달라져 **전단사가 깨질 수 있다**(억부 용신이 조후 용신의 기신·구신일 때).
 *   ② §4 종약(從弱) 「기신 = 印」 — 파생 규칙(극용신)과 일반적으로 다르다.
 *   ⇒ ★**전단사를 지키는 쪽**을 골랐다(발주가 「전단사 잠금」을 조건으로 걸었다).
 *     원문이 지목한 오행은 버리지 않고 `why.eokbuEl` · `why.specGi` 로 **남긴다** —
 *     감독이 반대로 정하면 그 자리만 바꾸면 된다.
 *
 * @module engine/yongshin
 */
import { STEM_EL, BRANCH_EL } from './saju.js';
import { elementDirection } from './element.js';

/** 오행 순서 — 결정론 타이브레이크의 기준이자 출력 순서. */
const ELEMENTS = Object.freeze(['wood', 'fire', 'earth', 'metal', 'water']);
/** 生: 목→화→토→금→수→목. */
const GEN = Object.freeze({ wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' });
/** 剋: 목→토→수→화→금→목. */
const CON = Object.freeze({ wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' });
const genOf = (el) => ELEMENTS.find((e) => GEN[e] === el);   // el 을 生하는 오행(印)
const conOf = (el) => ELEMENTS.find((e) => CON[e] === el);   // el 을 剋하는 오행(官)

/**
 * 전왕 문턱 (05장 §4 · **초안**).
 * ⚠️★`JEONWANG_STRONG_MIN` 은 **도달 불가**다 — 일곱 자리를 전부 比劫 으로 채워도 78 이고(통근은
 *   본기가 일간 오행이 **아닐** 때만 붙어 만점과 양립하지 않는다), 실측 최대도 78 이었다(299,142 명식).
 *   ⇒ 종왕은 **구조적으로 발동 0** — 05장 §4 가 스스로 「0% 면 죽은 규칙」이라 적은 자리다.
 *   ⛔이 회차는 수를 안 바꾼다(§8) — `yongshin.test.js: Y1b` 가 그 사실을 값으로 들고,
 *     감독이 문턱을 내리면 그 잠금이 **빨개져서** 알린다.
 */
export const JEONWANG_STRONG_MIN = 80;
export const JEONWANG_WEAK_MAX = 12;

/** 조후 — 월지 극한 계절과 그 보정 오행(05장 §3 ①②). 子丑=한→火 · 午未=열→水. */
const JOHU = Object.freeze({ 0: 'fire', 1: 'fire', 6: 'water', 7: 'water' });

/** favor 5단 문턱 (05장 §5). 점수는 2급이라 화면엔 **밴드 이름**만 나간다. */
export const FAVOR_BANDS = Object.freeze([
  { min: 3, band: 'good' }, { min: 1, band: 'smooth' }, { min: 0, band: 'neutral' },
  { min: -2, band: 'caution' }, { min: -4, band: 'hard' },
]);

/**
 * 용신에서 다섯을 **파생**한다 — 전단사가 여기서 보장된다.
 * @param {string} el 용신 오행
 */
export function deriveFive(el) {
  const gi = conOf(el);
  return { el, hee: genOf(el), gi, gu: genOf(gi), han: ELEMENTS.find((e) => ![el, genOf(el), gi, genOf(gi)].includes(e)) };
}

/** 원국 본기 오행 개수 — `sajuProfile().counts` 를 그대로 쓴다(사본을 만들지 않는다). */
const countsOf = (natal) => natal.counts;

/** 후보 중 개수가 가장 많은 오행 · 동수면 주어진 우선순위 순서. */
function pickMost(counts, candidates) {
  let best = null;
  for (const el of candidates) {
    const n = counts[el] || 0;
    if (best === null || n > counts[best]) best = el;
  }
  return best;
}

/**
 * 억부 용신 (05장 §2). `band` 는 `strengthOf` 가 준 것.
 * @returns {{el:string, why:object}}
 */
export function eokbuYongshin(natal, band) {
  const d = STEM_EL[natal.pillars.day[0]];
  const counts = countsOf(natal);
  if (band === 'strong') {
    const cands = [GEN[d], CON[d], conOf(d)];           // 食傷 · 財 · 官殺 (그 순서가 동수 타이브레이크)
    const el = pickMost(counts, cands);
    return { el, why: { band, candidates: cands.map((c) => ({ el: c, count: counts[c] || 0 })), picked: el } };
  }
  if (band === 'weak') {
    const cands = [genOf(d), d];                        // 印 · 比劫
    const el = pickMost(counts, cands);
    return { el, why: { band, candidates: cands.map((c) => ({ el: c, count: counts[c] || 0 })), picked: el } };
  }
  // balanced — 조후가 먼저 답하고(§3), 조건 밖이면 **가장 적은 오행**(0 이면 그것).
  const order = [genOf(d), GEN[d], CON[d], conOf(d), d];  // 印 > 食傷 > 財 > 官 > 比劫
  let el = null;
  for (const c of order) if (el === null || (counts[c] || 0) < (counts[el] || 0)) el = c;
  return { el, why: { band, candidates: order.map((c) => ({ el: c, count: counts[c] || 0 })), picked: el } };
}

/**
 * 판단 하나 — 전왕 → 조후 → 억부.
 *
 * @param {ReturnType<import('./saju.js').sajuProfile>} natal
 * @param {ReturnType<import('./strength.js').strengthOf>} strength
 * @returns {{method:string, el:string, hee:string, gi:string, gu:string, han:string, why:object}|null}
 */
export function judge(natal, strength) {
  // ⛔밴드를 모르면 용신을 안 낸다(05장 §6) — 「모르면 하나 고른다」가 아니다.
  if (!strength || strength.band === 'uncertain') return null;

  const d = STEM_EL[natal.pillars.day[0]];
  const counts = countsOf(natal);
  const eokbu = eokbuYongshin(natal, strength.band);
  const suppress = [GEN[d], CON[d], conOf(d)];          // 食傷·財·官殺
  const inEl = genOf(d);                                 // 印

  /* ── ① 전왕(專旺) — 압도 구도에서만 (05장 §4) ─────────────────────── */
  const suppressCount = suppress.reduce((a, e) => a + (counts[e] || 0), 0);
  if (strength.score >= JEONWANG_STRONG_MIN && suppressCount === 0) {
    return {
      method: 'jeonwang-strong', ...deriveFive(d),
      why: { score: strength.score, suppressCount, note: 'follow-the-strong' },
    };
  }
  if (strength.score <= JEONWANG_WEAK_MAX && strength.rooted.length === 0 && (counts[inEl] || 0) === 0) {
    const el = pickMost(counts, ELEMENTS);
    return {
      method: 'jeonwang-weak', ...deriveFive(el),
      why: {
        score: strength.score, rooted: 0, inCount: 0, picked: el,
        // ⚠️05장 §4 는 「기신 = 印」이라 적는다 — 파생(극용신)과 다를 수 있어 그 값을 여기 남긴다(머리말 ②).
        specGi: inEl,
      },
    };
  }

  /* ── ② 조후(調候) — 세 조건이 다 맞을 때만 (05장 §3) ──────────────── */
  const monthBranch = natal.pillars.month[1];
  const johuEl = JOHU[monthBranch];
  if (johuEl) {
    const cond2 = (counts[johuEl] || 0) === 0;
    // ③ 억부 밴드가 balanced **또는** 억부 용신이 조후 오행과 상극이 아님.
    const dir = elementDirection(eokbu.el, johuEl).key;
    const clash = dir === 'aControlsB' || dir === 'bControlsA';
    const cond3 = strength.band === 'balanced' || !clash;
    if (cond2 && cond3) {
      return {
        method: 'johu', ...deriveFive(johuEl),
        why: {
          season: monthBranch, johuEl, johuCount: 0, band: strength.band,
          // ⚠️05장 §3 은 「억부 용신은 희신으로 내려간다」 — 파생 희신과 다를 수 있어 값으로 남긴다(머리말 ①).
          eokbuEl: eokbu.el, johuConflict: false,
        },
      };
    }
    if (cond2 && !cond3) {
      // ★조후가 억부와 정면 충돌 — 억부가 이긴다(§3). 그 사실을 남긴다(표현층이 한 마디 붙일 자리).
      return { method: 'eokbu', ...deriveFive(eokbu.el), why: { ...eokbu.why, johuConflict: true, johuEl } };
    }
  }

  /* ── ③ 억부 ───────────────────────────────────────────────────────── */
  return { method: 'eokbu', ...deriveFive(eokbu.el), why: { ...eokbu.why, johuConflict: false } };
}

/**
 * 「그래서 좋은가」 — 운 간지 하나를 용신 체계에 대본다 (05장 §5).
 * @param {ReturnType<judge>} judgment
 * @param {number} stem 0..9 @param {number} branch 0..11
 * @returns {{value:number, band:string, why:object}|null}
 */
export function favorOf(judgment, stem, branch) {
  if (!judgment) return null;
  const table = { [judgment.el]: 2, [judgment.hee]: 1, [judgment.han]: 0, [judgment.gu]: -1, [judgment.gi]: -2 };
  const stemEl = STEM_EL[stem];
  const branchEl = BRANCH_EL[branch];
  const value = table[stemEl] + table[branchEl];
  const band = FAVOR_BANDS.find((b) => value >= b.min).band;
  return { value, band, why: { stemEl, stemValue: table[stemEl], branchEl, branchValue: table[branchEl] } };
}
