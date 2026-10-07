/**
 * birthField — 생년월일 입력 공통 SSOT(표시·검증 계층 · 순수 · web 전용).
 *
 * 목적: 모든 생일 입력(엔트리 오버레이 · BirthInput · 온보딩 위임)이 동일한
 *   포맷/검증 규칙을 공유한다. datepicker 제거 → 숫자 키패드 직접 기입 정책의 근거.
 *
 * 불변 경계: engine/·시드·GA4 무접촉. 시드 계약 birth='YYYY-MM-DD' 불변(digitsToISO 산출).
 *   순수 함수만(DOM·저장·네트워크 0) — 단위 테스트 결정론(asOf 주입).
 */

/** 연도 하한(비정상 5자리 연도·오타 차단). */
export const MIN_BIRTH_YEAR = 1900;
/** 위젯 공통 최소 나이(만). 온보딩 self 는 config(13/16)로 더 엄격 — 여긴 하한만. */
export const DEFAULT_MIN_AGE = 10;

/**
 * 로컬 자정 기준 오늘 'YYYY-MM-DD'(app.js todayStr 미러 · 미래 차단 기준일).
 * @returns {string}
 */
export function todayISO() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * 만 나이(app.js ageFromBirth 미러 · 순수 산술). asOf 미지정=오늘.
 * @param {string} iso 'YYYY-MM-DD'
 * @param {string} [asOf] 기준일 'YYYY-MM-DD'
 * @returns {number}
 */
export function ageOf(iso, asOf) {
  const [by, bm, bd] = String(iso).split('-').map(Number);
  const [ty, tm, td] = String(asOf || todayISO()).split('-').map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

/**
 * 임의 문자열 → 숫자만 추출·최대 8자리·점 삽입 'YYYY.MM.DD'(부분 입력 견고).
 * 백스페이스/붙여넣기/숫자 외 문자 전부 제거. 입력 이벤트 자동 포맷용.
 * @param {string} raw
 * @returns {string} 예 '19960908'→'1996.09.08', '199609'→'1996.09', '1996'→'1996'
 */
export function formatBirthDigits(raw) {
  const digits = String(raw == null ? '' : raw).replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 4)}.${digits.slice(4)}`;
  return `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6)}`;
}

/**
 * 표시문자열/원시 → 숫자 8자리면 'YYYY-MM-DD'(시드 계약), 아니면 ''.
 * @param {string} str
 * @returns {string}
 */
export function digitsToISO(str) {
  const digits = String(str == null ? '' : str).replace(/\D/g, '');
  if (digits.length !== 8) return '';
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

/**
 * 생일 적격 판정(전 조건 통과 시 true): 형식·실재 날짜(윤달 등 역검증)·연도 하한·미래 차단·최소 나이.
 * @param {string} iso 'YYYY-MM-DD'
 * @param {{minAge?:number, asOf?:string}} [opts]
 * @returns {boolean}
 */
export function isEligibleBirth(iso, opts = {}) {
  const s = String(iso == null ? '' : iso);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  if (y < MIN_BIRTH_YEAR) return false;
  const dt = new Date(`${s}T00:00:00`);
  if (dt.getFullYear() !== y || dt.getMonth() + 1 !== m || dt.getDate() !== d) return false;
  const asOf = opts.asOf || todayISO();
  if (s > asOf) return false; // 미래 생일 차단
  const minAge = opts.minAge == null ? DEFAULT_MIN_AGE : opts.minAge;
  if (ageOf(s, asOf) < minAge) return false;
  return true;
}

/**
 * 내 생일(self) 판정 — 온보딩·설정 공용(0336 A5). minAge 는 호출부가 getMinAge(country)(KR 13·VN 16)로 준다.
 * 형식·실재·미래·연도 하한은 위젯 공통 하한(DEFAULT_MIN_AGE)으로 먼저 거르고, 그 뒤 국가 연령 미달만 갈라 낸다.
 * @param {string} iso 'YYYY-MM-DD'
 * @param {number} minAge 이 country 최소연령
 * @param {string} [asOf]
 * @returns {'ok'|'invalid'|'tooYoung'}
 */
export function selfBirthVerdict(iso, minAge, asOf) {
  if (!isEligibleBirth(iso, { asOf })) return 'invalid';
  return ageOf(iso, asOf) < minAge ? 'tooYoung' : 'ok';
}

/**
 * 'YYYY-MM-DD' → 'YYYY.MM.DD'(프리필 표시용 · 빈값이면 '').
 * @param {string} iso
 * @returns {string}
 */
export function isoToDisplay(iso) {
  const s = String(iso == null ? '' : iso);
  if (!s) return '';
  return s.replace(/-/g, '.');
}

/* ── 피커(BirthPicker) 지원 순수 헬퍼 ────────────────────────────────
 * 규약: DOM·i18n·저장·네트워크 0. 노출 문자열(요일 라벨 등)은 만들지 않는다(불변 #2 —
 * UI 가 t('birth.weekday.<idx>') 로 매핑). 전부 결정론(asOf 주입). */

/**
 * 연도 후보(내림차순 · 최신이 위). 기본 `Y-10 … Y-80`(길이 71) · MIN_BIRTH_YEAR clamp.
 * 만나이 정밀 재계산 없음(경계는 isEligibleBirth 가 이중 차단).
 * @param {string} [asOf] 기준일 'YYYY-MM-DD'
 * @param {{maxAgeSpan?:number, minAgeSpan?:number}} [opts]
 * @returns {number[]}
 */
export function birthYearOptions(asOf, opts = {}) {
  const y = Number(String(asOf || todayISO()).slice(0, 4));
  const maxAgeSpan = opts.maxAgeSpan == null ? 80 : opts.maxAgeSpan;
  const minAgeSpan = opts.minAgeSpan == null ? 10 : opts.minAgeSpan;
  const top = y - minAgeSpan;
  const bottom = Math.max(MIN_BIRTH_YEAR, y - maxAgeSpan);
  const out = [];
  for (let n = top; n >= bottom; n -= 1) out.push(n);
  return out;
}

/**
 * 해당 월의 일수(윤년 4/100/400).
 * @param {number} year
 * @param {number} month 1..12
 * @returns {number}
 */
export function daysInMonth(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return 0;
  if (m === 2) {
    const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    return leap ? 29 : 28;
  }
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

/**
 * 'YYYY-MM-DD' · 'YYYY.MM.DD' · 'YYYYMMDD' → `{y,m,d}`. 8자리 아니면 null(실재성 미검증).
 * @param {string} value
 * @returns {{y:number,m:number,d:number}|null}
 */
export function isoToParts(value) {
  const digits = String(value == null ? '' : value).replace(/\D/g, '');
  if (digits.length !== 8) return null;
  return {
    y: Number(digits.slice(0, 4)),
    m: Number(digits.slice(4, 6)),
    d: Number(digits.slice(6)),
  };
}

/**
 * `{y,m,d}` → 'YYYY-MM-DD'(zero-pad). 하나라도 누락/비수치면 ''.
 * 실재성 검증은 isEligibleBirth 소관.
 * @param {{y?:number,m?:number,d?:number}} parts
 * @returns {string}
 */
export function partsToISO(parts) {
  const p = parts || {};
  const y = Number(p.y);
  const m = Number(p.m);
  const d = Number(p.d);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return '';
  if (!p.y || !p.m || !p.d) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;
}

/**
 * 월 변경 시 일자 보정(1/31 → 2월 29·28 등). 범위 밖은 [1, daysInMonth] 로 clamp.
 * @param {number} year
 * @param {number} month 1..12
 * @param {number} day
 * @returns {number}
 */
export function clampDay(year, month, day) {
  const max = daysInMonth(year, month);
  if (!max) return 0;
  const d = Number(day);
  if (!Number.isFinite(d) || d < 1) return 1;
  return Math.min(d, max);
}

/**
 * 달력 그리드 셀 배열 — 선행 공백은 null · 길이는 7의 배수.
 * 요일 라벨 문자열은 만들지 않는다(UI 가 인덱스로 t() 매핑).
 * @param {number} year
 * @param {number} month 1..12
 * @param {{weekStart?:number}} [opts] weekStart 0=일요일(현 스코프 0 고정)
 * @returns {Array<number|null>}
 */
export function monthGrid(year, month, opts = {}) {
  const total = daysInMonth(year, month);
  if (!total) return [];
  const weekStart = opts.weekStart == null ? 0 : Number(opts.weekStart);
  const firstDow = new Date(Number(year), Number(month) - 1, 1).getDay();
  const lead = (firstDow - weekStart + 7) % 7;
  const cells = [];
  for (let i = 0; i < lead; i += 1) cells.push(null);
  for (let d = 1; d <= total; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}
