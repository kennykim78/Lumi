/**
 * 날짜 문자열 산술(CW-C 계획 §6 W0-4). 순수·결정론 · 표시 계층 전용.
 *
 * 왜 엔진(engine/)이 아니라 web/ 인가: 엔진은 **날짜 문자열을 주입받는 규약**이다(불변 #1).
 * "오늘/내일이 언제인가"는 로컬 자정 경계를 아는 클라이언트의 책임이고, 엔진은 받은 문자열로
 * 결정론 계산만 한다. 여기에 자정 판단을 넣으면 엔진이 시계를 갖게 된다.
 *
 * @module web/dateUtil
 */

/** 'YYYY-MM-DD' 형식 여부(문자열 산술 전 방어). */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 'YYYY-MM-DD' 를 n일 이동한 'YYYY-MM-DD' 로. 월/연/윤년 경계는 UTC 캘린더 산술이 처리한다.
 *
 * **UTC 고정**이 계약이다 — 로컬 타임존으로 파싱하면 DST 가 있는 지역에서 하루가 23/25시간이
 * 되어 경계에서 하루가 밀린다. 여기 들어오는 값은 이미 로컬 자정 규약으로 정해진 날짜 문자열
 * (todayStr)이므로, 그 문자열 위의 산술은 타임존이 없어야 한다.
 *
 * @param {string} dateStr 기준 날짜 'YYYY-MM-DD'
 * @param {number} days 이동 일수(음수 = 과거)
 * @returns {string} 이동한 날짜 'YYYY-MM-DD'(입력이 형식 위반이면 입력 그대로 — graceful)
 */
export function shiftDate(dateStr, days) {
  const s = String(dateStr || '');
  if (!ISO_DATE.test(s)) return s;
  const n = Number(days);
  if (!Number.isFinite(n)) return s;
  const y = Number(s.slice(0, 4));
  const m = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  const ms = Date.UTC(y, m - 1, d + Math.trunc(n));
  const out = new Date(ms);
  const pad = (v) => String(v).padStart(2, '0');
  return `${String(out.getUTCFullYear()).padStart(4, '0')}-${pad(out.getUTCMonth() + 1)}-${pad(out.getUTCDate())}`;
}

/**
 * 내일 = shiftDate(date, +1). C-6 내일 예고가 유일한 소비처라 의도를 이름으로 남긴다.
 * @param {string} dateStr 오늘 'YYYY-MM-DD'
 * @returns {string} 내일 'YYYY-MM-DD'
 */
export function tomorrowOf(dateStr) {
  return shiftDate(dateStr, 1);
}

export default { shiftDate, tomorrowOf };
