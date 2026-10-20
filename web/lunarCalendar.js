/**
 * LUMI — ★「나」의 생일 칸이 **달력 갈래를 알고** 읽는다(판정 `0360` §10-3 ⑤ · §10-5 · §9 Q-1 · Q-3 · 03장 §1 §2).
 *
 * ★한 줄: 텍스트 칸(SoT)의 숫자 8 자리를 **고른 달력대로** 양력 하나로 바꾼다.
 *   ⛔음력 칸의 글자를 `digitsToISO` 로 바로 읽지 않는다 — 예외 없이 성공하고 뜻이 틀린다(§10-5).
 *   온보딩 4b · 설정 4e 와 v2 궁합의 상대 칸(KR 표 있는 나라 · 0364 DD)이 이것 하나를 쓴다
 *   (방 · join · 수동추가 · 상대 보기 · 보드 칸엔 음력 칸이 없다 — 그 칸들은 digitsToISO).
 *
 * 갈래:
 *   · 양력(또는 그 나라 표 없음) → 옛 읽기와 같은 값(`digitsToISO`) · 메타 없음.
 *   · 음력 → 표(인자)에서 찾은 양력 하나 + 메타 `{v:1, cal:'lunar', lunar, leap, solar}`(`lumi:selfBirthCal` 꼴).
 *       그해 그달에 윤달이 없으면 답과 무관하게 평달 하나로 확정(leap false · 03장 §2 첫 줄).
 *       윤달 있음 · 「몰라요」/안 고름(null) → 저장 양력 = 평달 후보(v1 소비처 · 덱 시드 · L3 D-3) · 메타 leap null.
 *       그 날이 한 달에만 있음 → 없는 쪽을 고르면 `lunarInvalid`(자동 고침 0) · 몰라요면 있는 쪽 하나.
 *       음력 연 1939 이하 · 2031 이상 · 표 끝 뒤 → `lunarOutOfRange`(Q-2 · 글자 「1940~2030년」과 같은 규칙 하나).
 *
 * ⛔저장소 0 · DOM 0 · 시계 0 · 노출 글자 0(라벨 함수는 번역기 `tr` 를 인자로 받는다 · 불변 #2).
 * ⛔모르면 터진다 — 표 없는 나라에서 음력 읽기를 부르면 `TypeError`(화면이 그 칸을 안 세운다 · Q-1).
 * @module web/lunarCalendar
 */
import { lunarToSolar, lunarMonthInfo } from '../engine/lunar.js';
import { LUNAR_TABLE as KR_TABLE } from '../locale/kr/lunarTable.js';
import { digitsToISO, isoToDisplay } from './ui/birthField.js';
import { judgeInputOf } from './lunarJudgeInput.js';

/** 음력으로 바꿀 수 있는 해(글자 `onboarding.lunarOutOfRange` 「1940~2030년」과 같은 규칙 · Q-2). */
export const LUNAR_YEARS = Object.freeze({ min: 1940, max: 2030 });

/** 나라 → 음력 표. ⛔KASI(KST) 표를 VN 에 빌리지 않는다(Q-1 · 하루 갈림 미확인). */
const TABLES = Object.freeze({ KR: KR_TABLE });

/**
 * @param {string} country 'KR' | 'VN' | …
 * @returns {object|null} 그 나라 음력 표 — 없으면 null(음력 칸을 세우지 않는다)
 */
export function lunarTableFor(country) {
  return Object.prototype.hasOwnProperty.call(TABLES, country) ? TABLES[country] : null;
}

/**
 * Q-1 — 음력 칸이 보이는 조건 = 그 나라 표가 있다 · 플래그 `lunarCalendar` = 「처음 골라진 칸」만.
 * @param {{country:string, lunarFlag:boolean}} p
 * @returns {{lunarAvailable:boolean, defaultCal:'solar'|'lunar'}}
 */
export function calendarChoice({ country, lunarFlag }) {
  const lunarAvailable = !!lunarTableFor(country);
  return { lunarAvailable, defaultCal: lunarAvailable && lunarFlag === true ? 'lunar' : 'solar' };
}

const digitsOf = (text) => String(text == null ? '' : text).replace(/\D/g, '');

/**
 * 칸 → 양력 하나(+ 음력 메타).
 * @param {{text:string, cal:'solar'|'lunar', leap:boolean|null}} entry
 * @param {object|null} table 음력 표(`lunarTableFor`)
 * @returns {{status:'empty'}|{status:'incomplete'}|{status:'lunarInvalid'}|{status:'lunarOutOfRange'}
 *   |{status:'ok', birth:string, meta:null|{v:1, cal:'lunar', lunar:string, leap:boolean|null, solar:string}}}
 */
export function readBirthEntry({ text, cal, leap }, table) {
  const digits = digitsOf(text);
  if (digits.length === 0) return { status: 'empty' };
  if (digits.length < 8) return { status: 'incomplete' };
  if (cal !== 'lunar') return { status: 'ok', birth: digitsToISO(digits), meta: null };
  if (!table) throw new TypeError('readBirthEntry: lunar entry without a lunar table');

  const y = Number(digits.slice(0, 4));
  const m = Number(digits.slice(4, 6));
  const d = Number(digits.slice(6, 8));
  if (y < LUNAR_YEARS.min || y > LUNAR_YEARS.max) return { status: 'lunarOutOfRange' };
  if (m < 1 || m > 12 || d < 1 || d > 30) return { status: 'lunarInvalid' };

  const view = lunarMonthView(table, y, m);
  if (!view) return { status: 'lunarOutOfRange' };
  /* 윤달 없는 달 = 묻지 않았다 → 답이 무엇이든 평달 하나(03장 §2). */
  const answer = view.hasLeap ? (leap === true || leap === false ? leap : null) : false;
  const r = lunarToSolar(table, { y, m, d, leap: answer });
  if (r.status === 'unknown') return { status: 'lunarOutOfRange' };
  if (r.status !== 'ok') return { status: 'lunarInvalid' };
  const birth = r.dates[0]; // 두 후보면 [평달, 윤달] — 저장 양력 = 평달 후보
  return { status: 'ok', birth, meta: { v: 1, cal: 'lunar', lunar: digitsToISO(digits), leap: answer, solar: birth } };
}

/**
 * 음력 달 패널 — 칸 수 = 그 달과 윤달 중 **긴 쪽**(§10-3 ⑤) · 윤달 있음 표지.
 * @returns {{days:number, hasLeap:boolean}|null} 표 밖 · 없는 달 = null
 */
export function lunarMonthView(table, y, m) {
  if (!table || !Number.isInteger(y) || !Number.isInteger(m)) return null;
  if (y < LUNAR_YEARS.min || y > LUNAR_YEARS.max) return null;
  const info = lunarMonthInfo(table, y);
  if (info.status !== 'ok') return null;
  const months = info.months.filter((e) => e.m === m);
  if (!months.length) return null;
  /* 표가 그 달 안에서 끝나면 길이를 모른다 — 표가 덮는 마지막 날까지만 칸을 세운다. */
  const days = Math.max(...months.map((e) => (e.days == null ? e.to : e.days)));
  return { days, hasLeap: months.some((e) => e.leap) };
}

/** 메타가 지금 저장된 양력과 짝인가(낡은 메타를 믿지 않는다 · L1 ⓒ). */
function metaMatches(meta, birth) {
  return !!meta && typeof meta === 'object' && meta.cal === 'lunar' && typeof meta.lunar === 'string'
    && meta.lunar.length === 10 && !!birth && meta.solar === birth;
}

/**
 * Q-3 — 「나」의 생일 글자 한 곳. 양력 = 호출부 꼴 그대로(바이트 동일) · 음력 = 「음력 YYYY.MM.DD」(+ 「 (윤달)」).
 * @param {string} birth 저장된 양력 'YYYY-MM-DD'
 * @param {object|null|undefined} meta `lumi:selfBirthCal`
 * @param {(iso:string) => string} fmtSolar 호출부의 양력 꼴
 * @param {(key:string, vars?:object) => string} tr 번역기(`t`)
 * @returns {string}
 */
export function birthLabelOf(birth, meta, fmtSolar, tr) {
  if (!metaMatches(meta, birth)) return fmtSolar(birth);
  const label = tr('birth.lunarDateLabel', { date: isoToDisplay(meta.lunar) });
  return meta.leap === true ? `${label} ${tr('birth.leapMonthMark')}` : label;
}

/**
 * 메타를 만든 표 — 표를 가진 나라 가운데 **그 메타를 같은 양력으로 다시 읽는** 표(지금은 KR 하나).
 * ⚠️언어를 바꾸면 나라가 바뀐다(`i18nClient` · ko→KR · vi→VN) — 나라로 고르면 KR 에서 만든 음력 메타가 VN 화면에서
 *   표를 잃는다. ⛔평달로 떨어뜨리지 않는다: 표가 없으면 던진다(모르면 터진다).
 * @returns {object}
 */
export function tableOfMeta(meta) {
  for (const t of Object.values(TABLES)) {
    const r = readBirthEntry(entryFromMeta(meta, meta && meta.solar), t);
    if (r.status === 'ok' && r.birth === meta.solar) return t;
  }
  throw new TypeError('tableOfMeta: no lunar table reads this meta back to its solar date');
}

/**
 * ★v2 면 「나」 입력 하나(§9 Q-4 · ⛔호출부가 각자 조립하지 않는다) — 라우트 넷이 이것만 부른다.
 *   메타 없음 = `{birth, hour}` 그대로(양력 사용자 키 집합까지 같다) · 음력 = `judgeInputOf` 꼴 + `cal`(도장 셋째 칸 · D-6).
 *   `birth` 는 늘 저장 양력이다(윤달 몰라요 = 평달 후보 · 덱 시드 `p:<birth>` · D-3).
 * @param {{birth:string, hour?:number, cal:object|null}} p
 */
export function v2PersonOf({ birth, hour, cal }) {
  if (!cal) return { birth, hour };
  return { ...judgeInputOf({ birth, hour, cal }, tableOfMeta(cal)), cal };
}

/**
 * C9 — 설정 다시 열기: 메타 → 칸 값(음력 날짜 글자 · 음력 · 윤달 답). 메타 없음/낡음 = 양력 글자.
 * @param {object|null} meta
 * @param {string} birth 저장된 양력
 * @returns {{text:string, cal:'solar'|'lunar', leap:boolean|null}}
 */
export function entryFromMeta(meta, birth) {
  if (metaMatches(meta, birth)) {
    const leap = meta.leap === true || meta.leap === false ? meta.leap : null;
    return { text: isoToDisplay(meta.lunar), cal: 'lunar', leap };
  }
  return { text: isoToDisplay(birth || ''), cal: 'solar', leap: null };
}
