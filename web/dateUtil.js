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

/**
 * 리포트 추이 7점의 요일 칸 — 기준일부터 7일. 순수(오늘은 주입) · 글자는 만들지 않는다.
 * @param {string} when 리포트 기준일 'YYYY-MM-DD'(없거나 형식 위반 → [])
 * @param {string} today 오늘 'YYYY-MM-DD'
 * @returns {Array<{dow:number, today:boolean}>} dow 0=일 · today 는 첫 칸이고 기준일 = 오늘일 때만
 */
export function forecastDays(when, today) {
  if (!ISO_DATE.test(String(when || ''))) return [];
  return Array.from({ length: 7 }, (_, i) => {
    const date = shiftDate(when, i);
    return { dow: new Date(`${date}T00:00:00Z`).getUTCDay(), today: i === 0 && date === today };
  });
}

/* ══ 모임 시각 어림 표현 (2026-08-24 · 지시 `0086` 조건 1 · 정본 `14e`) ══════════════
 *
 * ★**「받는데 안 쓴다」였다** — `rooms.created_at` 이 `api/room.php` 에서 `createdAt`(ms epoch)로
 *   나오고 `roomClient` 문서에도 적혀 있는데 **쓰는 화면이 0** 이었다(`0085` 실측).
 *   정본 `14e` 「5명 · **어젯밤 10시쯤**」이 그 값을 쓰는 자리다.
 *   ⇒ ★**입력을 늘리지 않고 고칠 수 있는 유일한 갭**이었다. `api/` 는 **안 건드린다**(조건 1ⓓ).
 *
 * ★**왜 여기(`web/`)인가** — 이 파일 머리말 그대로다: **「지금이 언제인가」는 시계를 가진 쪽의 책임**이고
 *   엔진은 시계를 갖지 않는다(불변 #1 · `engine/seed.js` 가 `Date.now()` 를 금한다).
 *   ⇒ 여기서 **구조만** 내고 **문장은 `t()` 가 만든다**(불변 #2).
 *
 * ⚠️ **어림이 요점이다** — 정본이 「10시**쯤**」이라고 그렸다. 분 단위를 보여 주면
 *   ★**모임 시각이 기록처럼 읽힌다** — 이건 **회상**이지 로그가 아니다.
 */

/** 하루를 넷으로 — 정본이 「어젯**밤**」이라 부르는 그 구간. */
const PERIODS = Object.freeze([
  { key: 'night', from: 0, to: 5 },      // 0~5시  — 새벽
  { key: 'morning', from: 6, to: 11 },
  { key: 'afternoon', from: 12, to: 17 },
  { key: 'evening', from: 18, to: 23 },  // ★정본의 「어젯밤 10시」가 여기 든다
]);

const periodOf = (h) => (PERIODS.find((p) => h >= p.from && h <= p.to) || PERIODS[0]).key;

/** 로컬 자정 기준 일수 차 — DST 가 있어도 **날짜 칸**으로 센다(시간 차로 세면 하루가 밀린다). */
function dayDiff(then, now) {
  const a = new Date(then.getFullYear(), then.getMonth(), then.getDate());
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((b - a) / 86400000);
}

/**
 * 모임 시각 → **어림 표현 구조**. 문장은 만들지 않는다(로케일을 모른다).
 *
 * ★**반올림한다** — 22:10 → 22시 · 22:50 → 23시. 「쯤」이 붙으므로 **분을 버리는 것이 정직**하다.
 * ⚠️ **모르면 `null`** — 값이 없거나 이상하면 **지어내지 않는다**(폴백 문장을 만들지 않는다).
 *
 * @param {number} createdAtMs 방 생성 시각(ms epoch · `api/room.php` 가 내보내는 값)
 * @param {number} nowMs 기준 시각(★주입 — 이 함수는 시계를 안 읽는다)
 * @returns {{dayKey:string, hour12:number, hour24:number, period:string, days:number}|null}
 */
export function approxMeetTime(createdAtMs, nowMs) {
  if (!Number.isFinite(createdAtMs) || !Number.isFinite(nowMs)) return null;
  if (createdAtMs <= 0) return null;
  const then = new Date(createdAtMs);
  const now = new Date(nowMs);
  if (Number.isNaN(then.getTime()) || Number.isNaN(now.getTime())) return null;

  /* ★**반올림을 먼저 한다** — 23:40 은 **다음 날 0시**가 된다(자정 넘김).
   *   날짜 칸을 먼저 세고 반올림하면 「어제 24시쯤」 같은 없는 표현이 나온다. */
  const rounded = new Date(createdAtMs + 30 * 60000);
  rounded.setMinutes(0, 0, 0);
  const days = dayDiff(rounded, now);
  if (days < 0) return null;                     // 미래 — 지어내지 않는다

  const h = rounded.getHours();
  const period = periodOf(h);
  /* 정본의 「어젯밤」 = **어제 + 저녁/새벽**. 그 밖의 어제는 그냥 「어제」다.
   * ⚠️ 사흘 이상은 **날짜로 적는다**(어림이 흐려지면 회상이 안 된다) — 부르는 쪽이 `days` 로 판단한다. */
  const dayKey = days === 0 ? 'today'
    : days === 1 ? ((period === 'evening' || period === 'night') ? 'lastNight' : 'yesterday')
      : 'earlier';
  return { dayKey, hour12: ((h + 11) % 12) + 1, hour24: h, period, days };
}

export default { shiftDate, tomorrowOf, approxMeetTime };
