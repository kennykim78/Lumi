/**
 * CW-C C-3 — Context 칩(11a)의 순수 해석 계층. **배관 전용**(W0: 화면 배선 없음).
 *
 * ── 왜 별도 모듈인가 (계획 §3-1 · R1/R2) ──────────────────────────────────
 * 지금까지 상황은 전역 `_situation`(app.js) 하나였다. 그 값은 **두 가지 역할을 겸직**한다:
 *   ① 라우트 렌즈 — 어느 결과 화면 모듈을 띄울지(#/today?s=work → 회사 3b), 무드 틴트
 *   ② 엔진 인자 — generateDaily(...,situation) 의 시드 salt·도메인 가중
 * Context 칩은 ②만 바꿔야 한다. 칩으로 "일이 많아요"를 골랐다고 오늘(1d) 화면이 회사(3b)로
 * 점프하면 UX 파괴이며, 칩 값을 `_situation` 전역에 대입하면 과거 "party 지뢰"(W7-2 HIGH)
 * 처럼 다음 라우트로 상황이 새어 결정론이 흔들린다.
 *
 * → 이 모듈은 두 역할을 **이름으로 분리**한다:
 *   · screenSituation(route)                 = ① 화면 선택. **route 만** 본다(칩 미참조).
 *   · resolveDailySituation(route, context)  = ② 엔진 인자/캐시 키. 칩이 있으면 칩이 이긴다.
 *
 * ── freeze 계약 (불변 #3) ─────────────────────────────────────────────────
 * context 미선택(null·undefined·'' · 공백)이면 resolveDailySituation 은 routeSituation 을
 * **가공 없이 그대로**(원시값 동일 · 문자열이면 참조까지 동일) 반환한다. 따라서
 *   generateDaily(user, date, pack, undefined, resolveDailySituation(_situation, null))
 * 는 레거시 `generateDaily(user, date, pack, undefined, _situation)` 와 **바이트 동일한 인자**를
 * 넘긴다 → engine/seed.js withSituation 결과·캐시 키 문자열까지 레거시와 동일(북마크 동결).
 * 이 계약은 web/context.test.js 가 잠근다.
 *
 * 순수 모듈: DOM·네트워크·스토리지·엔진 호출 0. 노출 문자열 0(칩 라벨은 i18n `t()` 키로
 * 화면 레이어가 주입 — 불변 #2).
 *
 * @module web/context
 */

/**
 * Context 칩 정의(계획 §3-1 · Kenny 확정 3칩).
 *
 * `key` = UI/분석용 칩 식별자(라벨 키 접미), `situation` = 엔진에 넘길 상황 토큰.
 * 상황 토큰은 **기존 5토큰 어휘 안에서만** 고른다 — engine/fortune.js SITUATION_WEIGHT 가
 * 이미 도메인 가중을 갖고 있어 "죽은 컨트롤"이 구조적으로 불가능해진다(미지 토큰이면 가중 0).
 *
 * 라벨은 여기 두지 않는다(불변 #2): 화면이 `t('discovery.context.<key>')` 로 주입한다.
 * @type {ReadonlyArray<{key:string, situation:string}>}
 */
export const CONTEXT_CHIPS = Object.freeze([
  Object.freeze({ key: 'meet', situation: 'party' }), // 사람을 많이 만나요
  Object.freeze({ key: 'alone', situation: 'bored' }), // 혼자 보내요
  Object.freeze({ key: 'busy', situation: 'work' }), // 일이 많아요
]);

/** 칩 key → 상황 토큰(미등록 key = null). @type {Readonly<Record<string,string>>} */
const CHIP_SITUATION = Object.freeze(
  CONTEXT_CHIPS.reduce((acc, c) => {
    acc[c.key] = c.situation;
    return acc;
  }, {})
);

/**
 * 칩 key → 엔진 상황 토큰. 미선택/미등록이면 null(= 레거시 경로).
 * @param {string|null|undefined} chipKey CONTEXT_CHIPS 의 key('meet'|'alone'|'busy')
 * @returns {string|null} 상황 토큰('party'|'bored'|'work') 또는 null
 */
export function contextToSituation(chipKey) {
  if (typeof chipKey !== 'string') return null;
  const k = chipKey.trim();
  return k && Object.prototype.hasOwnProperty.call(CHIP_SITUATION, k) ? CHIP_SITUATION[k] : null;
}

/**
 * 유효한 컨텍스트 값인지(빈 문자열·공백·비문자열 = 미선택).
 * @param {unknown} v
 * @returns {boolean}
 */
function isChosen(v) {
  return typeof v === 'string' && v.trim() !== '';
}

/**
 * ① 화면 모듈 선택용 상황 — **라우트 값만** 반환한다(칩 미반영 · 계획 R2).
 *
 * 존재 이유는 "칩을 여기 섞지 마라"를 코드로 못박기 위함이다. app.js 의 isWork 판정 등
 * 화면 분기는 이 함수를 거치게 하고, 칩 값은 인자로 받지도 않는다.
 *
 * @param {string|null|undefined} routeSituation `_situation`(#/today?s=… · 홈 상황 카드)
 * @returns {string|null|undefined} routeSituation 원본 그대로
 */
export function screenSituation(routeSituation) {
  return routeSituation;
}

/**
 * ② 엔진 인자·캐시 키용 실효 상황 — 칩이 선택됐으면 칩이, 아니면 라우트가 이긴다.
 *
 * ★freeze: context 미선택이면 routeSituation 을 **가공 없이 그대로** 반환한다
 * (null → null · undefined → undefined · 'work' → 같은 문자열). 정규화·기본값 주입을
 * 절대 하지 않는다 — 그 순간 레거시 시드/캐시 키와 갈라진다.
 *
 * @param {string|null|undefined} routeSituation 라우트 렌즈(`_situation`)
 * @param {string|null|undefined} [context] 칩이 고른 상황 토큰(contextToSituation 결과)
 * @returns {string|null|undefined} 엔진 5번째 인자로 넘길 실효 상황
 */
export function resolveDailySituation(routeSituation, context) {
  return isChosen(context) ? context : routeSituation;
}

/**
 * 실효 상황의 캐시 키 조각. 기존 키 형식(`…:${situation || ''}`)을 그대로 재현한다
 * — 형식 변경 0(미선택 시 레거시 키 문자열과 바이트 동일).
 * @param {string|null|undefined} effectiveSituation resolveDailySituation 결과
 * @returns {string} 캐시 키에 이어 붙일 조각('' | 'work' …)
 */
export function situationCacheKeyPart(effectiveSituation) {
  return effectiveSituation || '';
}
