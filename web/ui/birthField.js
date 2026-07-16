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
 * 'YYYY-MM-DD' → 'YYYY.MM.DD'(프리필 표시용 · 빈값이면 '').
 * @param {string} iso
 * @returns {string}
 */
export function isoToDisplay(iso) {
  const s = String(iso == null ? '' : iso);
  if (!s) return '';
  return s.replace(/-/g, '.');
}
