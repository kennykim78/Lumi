/**
 * signal.js — 순수 신호→시각화 매핑 헬퍼(DOM·t()·네트워크·엔진 변경 0).
 *
 * W2-2/W2-6 가드레일용 순수 함수만 모은다. 라벨(t())·SVG 렌더는 호출부(app.js) 소유 —
 * 여기엔 한글/영문 리터럴 없음(이모지 도트는 국가무관 구조 토큰 · 번역 대상 아님).
 *
 * 불변 #1: engine/relationship.js AXIS_DIRECTION 의 **읽기 전용 미러**(엔진 미변경).
 *   리포트 breakdown 방향 규칙과 동일 표를 웹에서 재사용해 5축 정렬막대 방향을 낸다.
 */

/**
 * 관계 5축 구조 키 → 정성 방향('up'|'flat'|'down'). engine AXIS_DIRECTION 미러(SSOT는 엔진).
 * @type {Record<string, Record<string, 'up'|'flat'|'down'>>}
 */
export const AXIS_DIRECTION = {
  zodiac: { samhap: 'up', yukhap: 'up', chung: 'down', hyung: 'down', hae: 'down', none: 'flat' },
  element: { aFeedsB: 'up', bFeedsA: 'up', same: 'up', aControlsB: 'down', bControlsA: 'down', neutral: 'flat' },
  saju: { complement: 'up', partialComplement: 'up', amplify: 'flat', neutral: 'flat' },
  star: { same: 'up', synergy: 'up', tension: 'down', neutral: 'flat' },
  tarot: { upright: 'up', reversed: 'down' },
};

/** 축·키 → 방향(미매핑=flat). */
export function axisDirection(axis, key) {
  const m = AXIS_DIRECTION[axis];
  return (m && m[key]) || 'flat';
}

/**
 * 밴드 → 상태 도트(🟢/🟡/🔴). 구조 토큰(번역 아님) — 반드시 수치/라벨과 병기(계약 5, 색 단독 금지).
 * @type {Record<'good'|'mid'|'caution', string>}
 */
export const BAND_DOT = { good: '🟢', mid: '🟡', caution: '🔴' };

/** 밴드 → 도트(미상=mid). */
export function bandDot(band) {
  return BAND_DOT[band] || BAND_DOT.mid;
}

/**
 * relationAxes 결과 → sortedBars items. 라벨은 호출부가 labelFor(축키)로 로케일 해소(하드코딩 0).
 * @param {{axes?:Array<{axis:string,key:string}>}} rax
 * @param {(axis:string)=>string} labelFor 축키 → t() 라벨
 * @returns {Array<{label:string, direction:'up'|'flat'|'down'}>}
 */
export function axesToBarItems(rax, labelFor) {
  const axes = rax && Array.isArray(rax.axes) ? rax.axes : [];
  return axes.map((a) => ({
    label: labelFor(a.axis),
    direction: axisDirection(a.axis, a.key),
  }));
}

/** 방향 개수 집계(ariaLabel 수치 요약용). */
export function directionCounts(items) {
  const c = { up: 0, flat: 0, down: 0 };
  for (const it of Array.isArray(items) ? items : []) {
    const d = it && (it.direction === 'up' || it.direction === 'down') ? it.direction : 'flat';
    c[d]++;
  }
  return c;
}
