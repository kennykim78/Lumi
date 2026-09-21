/**
 * LUMI — ★**뼈대 임시 목록**(판정 `0278` §4 · `0280` §1-ⓒ)
 *
 * ★**왜 목록인가** — `0276` 의 `common.next` 는 **자가 안 물어서 보고에만 살았다**.
 *   보고는 그 회차에만 읽히고, 다음 사람은 화면에 남은 임시를 **정본으로 읽는다**.
 *   ⇒ ★**임시는 한 곳에 모이고, 세는 자가 있다**(늘면 알고, 줄면 안다).
 *
 * ★**무엇이 임시인가** — 「지금은 이렇게 두지만 **정본이 아니다**」인 것 전부:
 *   · 팩·컴프에 글자가 **없어서** 임시로 둔 자리
 *   · 장·엔진에 **규칙이 없어서** 임시 계산으로 이은 자리
 *   · 자가 **문제라고 말하는데** 뼈대 단계라 아직 안 고친 자리
 *
 * ⛔**면제가 아니다** — 면제는 영구히 숨기고, 이 목록은 **세어서 드러낸다**(`0280` §1-ⓒ).
 *   ⇒ `L7` 같은 자의 WARN 은 **그대로 뜬다**. 숨기지 않는 것이 이 목록의 일이다.
 *
 * ⚠️★**이 목록이 못 보는 것**: 여기 **안 적힌** 임시. 목록은 손으로 유지한다 —
 *   자가 코드를 훑어 임시를 **발견**하지는 못한다(그건 다른 축이다).
 * @module web/skeletonTemp
 */

/**
 * ★임시 전수. 면(`face`)별로 세면 완주 표 옆에 **면별 임시 수**가 선다(`0278` §4).
 * `retireWhen` = **언제 내리나**. ⛔이 칸이 비면 임시가 영구가 된다.
 */
export const SKELETON_TEMPS = Object.freeze([
  Object.freeze({
    id: 'skeletonDeckOrder',
    face: 'today',
    where: 'web/screens/v2-today-steps.js',
    what: '덱을 늘어놓는 순서 — dayIndex 회전(결정론)',
    why: '08장 §입력·10장 §4 는 「덱 섞기 시드(표현)」가 사람 id + dayIndex 의 결정론 함수라 적었는데 '
      + '⛔엔진에 그 함수가 없다(`engine/tarot2/` 에 `drawSpread` 는 있고 **늘어놓기는 없다**)',
    retireWhen: '엔진에 덱 배치 함수가 서면 이 함수를 **지운다**',
  }),
  Object.freeze({
    id: 'signalLabel',
    face: 'today',
    where: 'i18n/ko.json v2steps.signalLabel',
    what: '컴프 글자 「신호」를 그대로 쓴다',
    why: '`L7`(brand-bible §4 직관성)이 「무엇의 신호인지 화면에 없다 — 알림·통신으로 오독」이라 문다. '
      + '지적은 맞지만 고치면 **디자인 왕복**이고 지금은 뼈대 단계다(`0280` §1-ⓒ)',
    retireWhen: '뼈대가 다 선 뒤 감독이 디자인에 **한 묶음**으로 보낸 회신이 오면 — ⛔그때까지 `L7` WARN 은 그대로 뜬다',
  }),
]);

/** 면별 임시 수 — 완주 표 옆에 싣는다. */
export function tempCountByFace(temps = SKELETON_TEMPS) {
  const out = new Map();
  for (const t of temps) out.set(t.face, (out.get(t.face) || 0) + 1);
  return out;
}

/** 전체 임시 수. */
export const tempCount = (temps = SKELETON_TEMPS) => temps.length;
