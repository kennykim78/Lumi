/**
 * CW-C C-5 — 소개팅 "챕터 렌즈"(11b)의 순수 해석 계층.
 *
 * ── 무엇인가 ─────────────────────────────────────────────────────────────
 * 소개팅(3c)은 지금까지 상황 토큰 `'date'` 하나로만 읽혔다. 챕터는 그 위에 "지금 두 사람이
 * 어디쯤인지"(처음 마주한 순간 … 함께 그리는 미래)를 얹어 **같은 두 사람·같은 날짜라도 결이
 * 다르게 읽히도록** 한다. 구현은 P10 `withSituation` salt 분기의 재사용이다 — 엔진에 넘기는
 * 상황 문자열을 `date` → `date:ch:first` 로 바꾸면 engine/seed.js 가
 * `…:sit:date:ch:first` 로 salt 해 점수·본문이 갈라진다. **engine diff 0.**
 *
 * ── freeze 계약 (불변 #3) ────────────────────────────────────────────────
 * 챕터 미선택(null·undefined·''·공백·미등록 키)이면 `resolveChapterSituation` 은 base 를
 * **가공 없이 그대로** 반환한다 → `generatePairwise(a,b,ctx,pack,'date')` 와 바이트 동일한
 * 인자 → 시드·캐시 키까지 레거시 동일(북마크 동결). web/chapter.test.js 가 잠근다.
 *
 * ── 경계 3곳 (계획 §3-2 · R7) ────────────────────────────────────────────
 *  1. **유료 리포트에는 챕터를 넘기지 않는다.** engine/relationship.js 의 SITUATION_PHASE 는
 *     'date' 만 알고 `'date:ch:first'` 는 모른다 → 챕터 토큰을 그대로 넘기면 result.lens 가
 *     통째로 소실된다(카테고리 렌즈 콜아웃 회귀). `reportSituation(base)` 가 이 규칙의 SSOT.
 *  2. `pairKeyHex` 는 situation 을 인자로 받지 않는다 → 리포트 pair_key 는 챕터와 무관하게
 *     안정(기존 규약 유지). 테스트가 실제로 확인한다.
 *  3. 무드 틴트/VALID_SITUATIONS 판정은 base('date')로만 한다 — 챕터 토큰이 data-situation
 *     속성에 새면 CSS 틴트가 깨진다.
 *
 * 저장 여부: 챕터 선택은 **세션 임시**(비저장). 사람별 챕터 기억은 스코프 확대 → 후속.
 *
 * 순수 모듈: DOM·네트워크·스토리지·엔진 호출 0. 노출 문자열 0(라벨은 i18n `t()` — 불변 #2).
 *
 * @module web/chapter
 */

/**
 * 소개팅 챕터 5종(컴프 11b · 감성 이름 · 번호/진도바/게임 메타포 금지).
 *
 * `key` = 내부 토큰(시드 salt·분석에 들어가는 값). 라벨은 여기 두지 않는다(불변 #2):
 * 화면이 i18n 키 `discovery.chapter.` + key 로 주입한다.
 * @type {ReadonlyArray<string>}
 */
export const DATING_CHAPTERS = Object.freeze(['first', 'ease', 'curious', 'closer', 'future']);

/** salt 구분자 — `<base>:ch:<chapter>`. 계획 §3-2 확정 형식. */
const CHAPTER_MARK = ':ch:';

/**
 * 등록된 챕터 키인지.
 * @param {unknown} v
 * @returns {boolean}
 */
export function isChapter(v) {
  return typeof v === 'string' && DATING_CHAPTERS.includes(v.trim());
}

/**
 * 엔진 5번째 인자로 넘길 실효 상황 — 챕터가 선택됐으면 `<base>:ch:<chapter>`.
 *
 * ★freeze: 챕터 미선택/미등록이면 base 를 **가공 없이 그대로** 반환한다(문자열이면 참조까지
 * 동일). base 가 falsy 여도 그대로 돌려준다 — 여기서 기본값을 주입하는 순간 레거시와 갈라진다.
 *
 * @param {string|null|undefined} baseSituation 진입 상황('date' · 친목이면 'bond')
 * @param {string|null|undefined} [chapter] DATING_CHAPTERS 키
 * @returns {string|null|undefined} 엔진 인자 · 캐시 키에 쓸 실효 상황
 */
export function resolveChapterSituation(baseSituation, chapter) {
  if (!baseSituation || !isChapter(chapter)) return baseSituation;
  return `${baseSituation}${CHAPTER_MARK}${chapter.trim()}`;
}

/**
 * 유료 리포트에 넘길 상황 — **항상 base**(챕터 미포함).
 *
 * 존재 이유는 "리포트에 챕터를 넘기지 마라"를 호출부 코드에 이름으로 못박기 위함이다.
 * 인자가 base 하나뿐이라 챕터를 받을 수조차 없다(계획 R7).
 *
 * @param {string|null|undefined} baseSituation
 * @returns {string|null|undefined} baseSituation 원본 그대로
 */
export function reportSituation(baseSituation) {
  return baseSituation;
}

/**
 * 챕터의 캐시 키 조각. 미선택이면 ''(레거시 키 문자열과 동일).
 * @param {string|null|undefined} chapter
 * @returns {string}
 */
export function chapterCacheKeyPart(chapter) {
  return isChapter(chapter) ? String(chapter).trim() : '';
}

export default { DATING_CHAPTERS, isChapter, resolveChapterSituation, reportSituation, chapterCacheKeyPart };
