/**
 * CW-C C-4 — **재계산 기억**(계획 §4 · §6 W-C C-1a).
 *
 * "지난주보다 어떤가"를 말하려면 과거 점수가 필요하다. 그런데 **저장하지 않는다** —
 * 과거 7일을 그 자리에서 `generateDaily` 로 **다시 계산**한다. 엔진이 결정론이라
 * (birth·date·situation) 만 있으면 어제의 점수는 언제든 복원된다. 저장소에 적으면
 * ① 기기 이전/초기화 때 기억이 끊기고 ② 개인 이력이라는 자산이 생겨 프라이버시 표면이
 * 늘어난다. 재계산은 그 둘을 동시에 없앤다(실측 비용 = 7일 0.15ms · 아래 §비용).
 *
 * ── ★ 사과-사과 규칙 (거짓 신호 방지 · 계획 §4) ──────────────────────────
 * 과거 7일은 **오늘과 동일한 situation 인자**로 재계산한다. 오늘만 Context 칩(C-3)을 끼우고
 * 과거는 무상황으로 계산하면, 칩을 바꾸는 행위 자체가 "지난주보다 좋아졌다"를 만들어낸다
 * (칩 = 점수 가중이므로 계통 오차). 그래서 이 모듈은 situation 을 **한 번 받아 8회 호출 전부에
 * 같은 값**으로 흘린다 — 호출부가 오늘과 다른 값을 넣을 수 있는 자리 자체를 만들지 않는다.
 *
 * ── 계층 ────────────────────────────────────────────────────────────────
 *   **이 파일**            계산만(점수 재산출·추세 판정) · DOM 0 · 콘텐츠 0 · 저장 0
 *   web/discoveryBlocks.js 팩 픽 + 문장 조립(recentNoteFor)
 *   web/ui/discovery.js    순수 DOM 부품(buildRecentNote)
 *
 * 순수/결정론: 저장·네트워크·`Date.now()` 0. 같은 (user·date·situation·pack) = 같은 결과.
 * 한글 리터럴 0(문장은 content/{locale}/discovery.json 소관 · 불변 #2).
 *
 * @module web/recentMemory
 */

import { generateDaily } from '../engine/fortune.js';
import { shiftDate } from './dateUtil.js';

/** 되돌아보는 일수. "지난주"의 체감과 맞고, 재계산 비용이 무의미할 만큼 작다. */
export const RECENT_WINDOW = 7;

/**
 * "달라지지 않았다"로 볼 점수 폭(±). 종합점수는 1..100 이고 일자 편차가 큰 편이라
 * 임계가 너무 좁으면 매일 rising/falling 이 번갈아 떠 신뢰를 잃는다. 실측 분포
 * (5생일 × 3상황)에서 |delta| ≤ 6 이 "체감상 그대로"에 대응했다.
 */
export const STEADY_BAND = 6;

/** 추세 3종 — content/{locale}/discovery.json `recent` 의 키와 동일(SSOT). */
export const RECENT_TRENDS = Object.freeze(['rising', 'steady', 'falling']);

/**
 * 되돌아볼 날짜들(어제 → 7일 전). 오늘은 포함하지 않는다(비교 대상이지 표본이 아니다).
 * @param {string} date 오늘 'YYYY-MM-DD'
 * @param {number} [window] 일수
 * @returns {string[]} 과거 날짜 배열(최신 → 과거)
 */
export function recentDates(date, window = RECENT_WINDOW) {
  const n = Number.isFinite(window) && window > 0 ? Math.trunc(window) : RECENT_WINDOW;
  const out = [];
  for (let i = 1; i <= n; i += 1) out.push(shiftDate(date, -i));
  return out;
}

/**
 * 오늘 점수 vs 과거 평균 → 추세.
 *
 * 평균을 쓰는 이유: 어제 한 날과만 비교하면 "어제가 유난히 낮았다"가 곧 "좋아졌다"가 된다
 * (People 상세의 어제-오늘 delta 라인과 역할이 다르다 — 이건 **주 단위 기억**이다).
 *
 * @param {number} todayScore 오늘 종합점수
 * @param {number[]} pastScores 과거 점수들
 * @param {number} [band] 정체 판정 폭(±)
 * @returns {{trend:'rising'|'steady'|'falling', delta:number, average:number, samples:number}|null}
 *          표본이 없으면 null(호출부가 블록을 생략한다)
 */
/**
 * ★**추세 어휘 정본**(2026-08-23 · 지시 `0080` 조건 1ⓑ).
 *
 * 앞 판은 **정본이 없었다** — `'rising'|'steady'|'falling'` 이 만드는 쪽(이 파일)·읽는 쪽
 * (`reasonSource.js`·`ui/discovery.js`)·테스트에 **문자열 리터럴로 흩어져** 있었다.
 * ★**정본이 없으면 전부가 사본이다** — 하나를 고쳐도 나머지가 조용히 옛말을 한다.
 * ⚠️ 값은 **한 자도 안 바뀐다**(순수 가산) — 이름을 준 것뿐이다.
 */
export const TRENDS = Object.freeze(['rising', 'steady', 'falling']);

export function trendOf(todayScore, pastScores, band = STEADY_BAND) {
  const past = (Array.isArray(pastScores) ? pastScores : []).filter((n) => Number.isFinite(n));
  if (!Number.isFinite(todayScore) || !past.length) return null;
  const average = past.reduce((a, c) => a + c, 0) / past.length;
  const delta = todayScore - average;
  const b = Number.isFinite(band) ? Math.abs(band) : STEADY_BAND;
  const trend = delta > b ? 'rising' : delta < -b ? 'falling' : 'steady';
  return { trend, delta, average, samples: past.length };
}

/**
 * ★ C-4 본체 — 과거 7일을 **재계산**해 추세를 낸다.
 *
 * `situation` 은 오늘 결과를 만든 **실효 상황**(resolveDailySituation 결과)을 그대로 넘겨야 한다
 * (사과-사과 규칙). 이 함수는 받은 값을 7회 호출 전부에 동일하게 적용한다.
 *
 * 저장 0: 이 함수는 localStorage/sessionStorage/fetch 를 호출하지 않는다(정적 테스트가 잠근다).
 * 호출부의 memo() 캐시는 **인메모리 1회 계산 방지**일 뿐 영속 저장이 아니다.
 *
 * @param {object} opts
 * @param {object} opts.user getSoloUser 결과(엔진 User)
 * @param {string} opts.date 오늘 'YYYY-MM-DD'
 * @param {number} opts.todayScore 오늘 종합점수(이미 계산된 daily.scores.overall — 재계산 낭비 0)
 * @param {object} opts.pack fortune 팩(엔진에 그대로 전달)
 * @param {string} [opts.situation] 실효 상황(오늘과 **반드시** 동일)
 * @param {number} [opts.window] 일수
 * @param {number} [opts.band] 정체 판정 폭
 * @returns {{trend:'rising'|'steady'|'falling', delta:number, average:number, samples:number,
 *            todayScore:number, dates:string[], scores:number[]}|null}
 */
export function recentTrend({ user, date, todayScore, pack, situation, window, band } = {}) {
  if (!user || !date || !Number.isFinite(todayScore)) return null;
  const dates = recentDates(date, window);
  const scores = dates.map((d) => {
    const daily = generateDaily(user, d, pack, undefined, situation);
    return daily && daily.scores ? daily.scores.overall : NaN;
  });
  const base = trendOf(todayScore, scores, band);
  if (!base) return null;
  return { ...base, todayScore, dates, scores: scores.filter((n) => Number.isFinite(n)) };
}

export default { RECENT_WINDOW, STEADY_BAND, RECENT_TRENDS, recentDates, trendOf, recentTrend };
