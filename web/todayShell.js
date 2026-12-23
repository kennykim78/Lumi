/**
 * `#/today` 껍질 갈래(판정 `0321` §4 · Kenny K-001 ①).
 *
 * 판정 식(주소가 정본 · ⛔전역 `_situation` 에 남은 값으로 가르지 않는다 — 그건 샌 값이다):
 *   v2 ⇔ (q.s 없음 또는 'bored') ∧ 내 생일 있음
 *
 * birthlessOk (ageOneTap + today talk + ko): the talk runs without a birth date too.
 *
 * ★v1 에 남는 길: 회사 3b(`?s=work`) · 그 밖 `?s=`(북마크 동결 · 불변 #3) · 생일 없는 입력 폼
 *   (v2 는 생일이 없으면 홈 링크뿐이라, 홈 오늘 카드 → `#/today` 가 **고리**가 된다).
 * 순수 — DOM·저장소·전역 0. 시험 = `web/todayShell.test.js`(갈래 표 R1~R6 리터럴).
 *
 * @param {{ s?: string }} q  라우트 질의(`parseQuery` 결과)
 * @param {boolean} hasSelfBirth  내 생일이 저장돼 있나
 * @returns {'v2'|'v1'}
 */
export function todayShell(q, hasSelfBirth, birthlessOk = false) {
  const s = q && q.s;
  const plainOrBored = !s || s === 'bored';
  return plainOrBored && (hasSelfBirth === true || birthlessOk === true) ? 'v2' : 'v1';
}
