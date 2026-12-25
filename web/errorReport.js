/**
 * LUMI — ★**사용자가 막히면 우리가 아는 길** (2026-08-28 신설 · 지시 `0112` 조건 2·8).
 *
 * ★**왜** — 실측(`0111` §C 8): `window.onerror`·`unhandledrejection` 훅이 **0건**이었다.
 *   1차 오픈의 목적이 **배우는 것**인데 실패를 관측할 길이 없으면 **오픈의 값 자체가 0** 이다.
 *
 * ★★**어디로 보내나 — 이미 있는 것 안에서.** 새 외부 수집기를 붙이면 **개인정보 제3자 목록**을
 *   건드린다(`OPEN-1` · legal 은 감독 자리). GA4 는 **이미 붙어 있고** 그 사실이 legal 에 적혀 있다.
 *   ⇒ `track()` 하나만 쓴다. **새 엔드포인트 0 · 새 제3자 0 · 새 저장소 0.**
 *
 * ⚠️★**무엇을 안 보내나 — 이 파일의 목숨이다.**
 *   생년월일 · 이름 · 방 코드 · `memberId` · `pair_key` · URL 쿼리/해시 · 사용자가 넣은 어떤 값도 **안 보낸다.**
 *   보내는 것은 **메시지 · 파일 · 줄 · 라우트 이름**뿐이고, 그것마저 **정제**해서 보낸다.
 *   ⇒ `sanitize()` 가 그 계약이고 `web/errorReport.test.js` 가 든다.
 *
 * ⚠️ **못 보는 것** — 콘솔 경고 · 네트워크 실패(fetch 는 잡아서 조용히 처리하는 자리가 많다) ·
 *   ★**사용자가 「막혔다」고 느끼지만 예외는 안 나는 경우**(그건 실사용 QA 의 몫이다).
 *
 * @module web/errorReport
 */
import { track } from './analytics.js';

/** 이벤트 이름 — `analytics-dictionary` 규약(소문자·스네이크). */
export const ERROR_EVENT = 'client_error';

/** 한 판에 같은 것을 몇 번까지 보내나(폭주 방지 · 배터리·요금). */
export const MAX_PER_SESSION = 8;

/** 숫자·긴 토큰을 지운다 — 생년월일(1990-11-03)·방 코드(123456)·id 가 메시지에 섞여도 안 나가게. */
const DIGITS = /\d/g;
/** 한글·가나·한자 = 사람이 넣은 값일 가능성이 높다(우리 코드 메시지는 영문이다). */
const CJK = /[ㄱ-힝぀-ヿ一-鿿]/g;

/**
 * ★**보내도 되는 모양으로 깎는다.** 못 깎으면 **안 보낸다**(빈 문자열).
 * @param {unknown} raw
 * @param {number} [max]
 * @returns {string}
 */
export function sanitize(raw, max = 120) {
  let s = String(raw == null ? '' : raw);
  if (!s) return '';
  // ★URL 은 **경로 마지막 조각만** — 쿼리·해시에는 방 코드·사람 id 가 실린다.
  s = s.replace(/https?:\/\/[^\s)]+/g, (u) => {
    const noQuery = u.split(/[?#]/)[0];
    const last = noQuery.split('/').filter(Boolean).pop() || '';
    return `<url:${last.replace(DIGITS, '')}>`;
  });
  s = s.replace(CJK, '').replace(DIGITS, '#');
  return s.replace(/\s+/g, ' ').trim().slice(0, max);
}

let _sent = 0;
/** 테스트·재진입용(잔여 0). */
export function _resetErrorReport() { _sent = 0; }
/** 지금까지 보낸 수(읽기 전용). */
export const sentCount = () => _sent;

/**
 * 한 건 보고. ★**조용히 실패한다** — 보고가 앱을 깨면 안 된다(가드가 세션을 깨면 안 되는 것과 같다).
 * @param {{message?:unknown, source?:unknown, line?:unknown, kind?:string}} info
 * @returns {boolean} 실제로 보냈나
 */
export function reportError(info = {}) {
  if (_sent >= MAX_PER_SESSION) return false;
  const message = sanitize(info.message, 120);
  if (!message) return false;               // 깎고 나서 아무것도 안 남으면 안 보낸다
  _sent += 1;
  try {
    track(ERROR_EVENT, {
      kind: sanitize(info.kind || 'error', 24) || 'error',
      message,
      source: sanitize(info.source, 60),
      line: Number.isFinite(Number(info.line)) ? Number(info.line) : 0,
      // ★라우트는 **이름만** — 해시 뒤 파라미터(`?p=`·`?room=`)는 뺀다.
      route: typeof location !== 'undefined'
        ? String(location.hash || '').split('?')[0].replace(/^(#\/(?:history|people))\/.*$/, '$1').replace(DIGITS, '') : '',
    });
  } catch { /* 계측 실패는 무음 — 앱을 깨지 않는다 */ }
  return true;
}

/** 전역 배선(부팅 1회). 멱등 — 두 번 불러도 리스너가 하나다. */
let _installed = false;
export function installErrorReporting(win = typeof window !== 'undefined' ? window : null) {
  if (!win || _installed) return false;
  _installed = true;
  win.addEventListener('error', (e) => {
    reportError({ kind: 'error', message: e && (e.message || e.type), source: e && e.filename, line: e && e.lineno });
  });
  win.addEventListener('unhandledrejection', (e) => {
    const r = e && e.reason;
    reportError({ kind: 'unhandled_rejection', message: r && (r.message || r) });
  });
  return true;
}
