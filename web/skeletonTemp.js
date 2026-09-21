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
  /* ⚠️★**내려간 임시 하나**(2026-09-21 · `0282` §1-ⓐ): `skeletonDeckOrder`.
     `retireWhen` 이 「엔진에 덱 배치 함수가 서면 지운다」였고, 감독이 08장에 못을 박아
     `engine/tarot2/spread.js` 의 `deckOrder` 가 섰다 ⇒ **약속대로 내렸다**.
     ★`retireWhen` 이 실제로 발동한 **첫 실물**이다 — 그 칸이 장식이 아니었다. */
  Object.freeze({
    id: 'signalLabel',
    face: 'today',
    where: 'i18n/ko.json v2steps.signalLabel',
    what: '컴프 글자 「신호」를 그대로 쓴다',
    why: '`L7`(brand-bible §4 직관성)이 「무엇의 신호인지 화면에 없다 — 알림·통신으로 오독」이라 문다. '
      + '지적은 맞지만 고치면 **디자인 왕복**이고 지금은 뼈대 단계다(`0280` §1-ⓒ)',
    retireWhen: '뼈대가 다 선 뒤 감독이 디자인에 **한 묶음**으로 보낸 회신이 오면 — ⛔그때까지 `L7` WARN 은 그대로 뜬다',
  }),

  /* ── 궁합 면 뼈대(2026-09-21 · `0282` §3 · 규칙 `0278` §4) ─────────────────────
     ★여섯 중 **셋은 글자가 없어서**(컴프·팩) · **셋은 규칙이 없어서**(장·엔진)다.
     ⛔짓지 않았다 — 표지를 달고 여기서 센다. */
  Object.freeze({
    id: 'coupleChrome',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 제목·걸음 넘김·시작 버튼',
    what: '면 제목 · 「다음」 · 「시작」 자리에 **슬롯 이름 표지**(`[{coupleTitle}]` 꼴)를 둔다',
    why: '컴프에도 팩에도 궁합 면의 **틀 글자**가 없다. `0277` §1 이 승인한 여섯은 **오늘 면** 것이고, '
      + '없는 글자를 오늘 면에서 빌려 오면 그건 **내가 문구를 정하는 것**이다(⛔새 문구 0)',
    retireWhen: '감독이 궁합 면 컴프 글자를 승인하면 — `0277` §1 이 오늘 면에 해 준 그 꼴로',
  }),
  Object.freeze({
    id: 'coupleTarget',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 상대 받는 칸',
    what: '상대 생년월일 한 칸 + 버튼 하나로 잇는다(⛔저장된 사람 고르기·즉석 입력 갈래 0)',
    why: '컴프가 **이 상호작용을 안 그렸다**. `0278` §4 가 「컴프가 안 적은 상호작용은 가장 단순한 '
      + '한 가지로 잇고 임시로 센다」고 했다 — 모양을 지어내면 디자인 방향이 된다(§10-b 2)',
    retireWhen: '감독이 궁합 면 진입(상대를 어떻게 고르나)을 컴프로 정하면',
  }),
  Object.freeze({
    id: 'coupleFace',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 걸음 ① 질문',
    what: '면별 첫 질문(`{q_friend1}`·`{q_lover1}`·`{q_work1}`) 대신 **공용 `{q_couple1}`** 로 선다',
    why: '09장 §1 은 「면은 파라미터」라 **첫 질문만** 면마다 다르다고 적었는데, 면을 **고르는 자리**가 '
      + '컴프에 없다. 넷 중 하나를 내가 고르면 그것이 판단이 된다',
    retireWhen: '감독이 면을 고르는 자리(또는 진입마다 면이 정해지는 규칙)를 정하면',
  }),
  Object.freeze({
    id: 'attractBand',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 걸음 ① 신호·해석',
    what: '끌림 걸음의 `{signal}`·`{interp}` 를 **표지로 남긴다**(글자를 안 고른다)',
    why: '★재료표에는 「궁합 끌림 × 밴드 5」가 있는데 **여는 층 `relation.natal.aToB` 에 밴드가 없다** — '
      + '09장 §2-a 규약 5 가 `{attract}` 에 대해 그 어긋남을 이미 적었고(밴드가 선 판 0/1,000), '
      + '같은 어긋남이 `{signal}`·`{interp}` 의 궁합 ① 칸에는 **아직 안 적혔다**',
    retireWhen: '감독이 끌림 걸음의 밴드를 정하거나(무엇을 밴드로 쓰나) 그 열 다섯 칸을 접으면',
  }),
  Object.freeze({
    id: 'flowBand',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 걸음 ③ 흐름',
    what: '흐름 걸음의 밴드를 `directional.bToA` 에서 집는다 — ⛔`current` 는 안 본다',
    why: '09장 §1 이 흐름의 여는 층을 **둘**(`directional.bToA` + `current`)로 적었는데 **둘 다 밴드가 있고** '
      + '어느 쪽인지 안 골랐다. 이해 걸음은 `07장 §4-1-2` 가 규칙을 박아 줬는데 흐름은 그 자리가 비어 있다',
    retireWhen: '감독이 흐름 걸음의 밴드를 `bToA`·`current` 중 하나로 박으면(또는 둘을 어떻게 쓰는지 적으면)',
  }),
  Object.freeze({
    id: 'coupleCards',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 걸음 ②·③ 카드 자리',
    what: '긴장·흐름의 카드 자리를 **표지로 남긴다**(카드를 안 뽑는다)',
    why: '09장 §1 은 긴장·흐름을 카드 걸음(`pair-2` · 위치 aToB·bToA)으로 적었는데, 08장 못은 덱을 '
      + '**「사람 id + 날」**로 늘어놓는다(`0282` §1-ⓐ) — 둘 사이의 판은 **누구 id 인가**가 없다',
    retireWhen: '감독이 `pair-2` 덱의 시드(둘 중 누구 · 또는 쌍 id)를 08장에 박으면',
  }),
  Object.freeze({
    id: 'coupleScore',
    face: 'couple',
    where: 'web/screens/v2-couple-steps.js 걸음 ④ 뒤 배지',
    what: '`{score}` 배지를 **표지로 남긴다**',
    why: '09장 §2 는 `{score}` 의 면을 **couple** 로 적고 출처를 **`today.favor.value` 밴드**로 적었다 — '
      + '궁합 면에는 `today.favor` 가 **둘**(나·상대)이고 어느 쪽인지 없다. `{final}` 은 면이 today 라 '
      + '궁합 걸음에 안 선다 ⇒ 배지가 **무엇 뒤에 붙는지**도 함께 빈다',
    retireWhen: '감독이 궁합 면의 `{score}` 출처(누구의 favor · 어느 걸음 뒤)를 정하면',
  }),

  /* ── 「그 사람」 면 뼈대(2026-09-21 · `0282` §3) ──────────────────────────────
     ★★이 면은 **09장 §1 걸음 뼈대에 없다** — 표의 면은 오늘 · 궁합 · 보드 셋이다.
     ⇒ 한 줄로 서고 나머지는 표지다. `감독자리:` 로 올린다. */
  Object.freeze({
    id: 'curiousChrome',
    face: 'curious',
    where: 'web/screens/v2-curious-steps.js 제목·시작 버튼',
    what: '면 제목·「시작」 자리에 **슬롯 이름 표지**를 둔다',
    why: '컴프에도 팩에도 그 사람 면의 **틀 글자**가 없다 — 오늘·궁합 면에서 빌려 오면 내가 문구를 정하는 것이다',
    retireWhen: '감독이 그 사람 면 컴프 글자를 승인하면 — `0277` §1 이 오늘 면에 해 준 그 꼴로',
  }),
  Object.freeze({
    id: 'curiousTarget',
    face: 'curious',
    where: 'web/screens/v2-curious-steps.js 상대 받는 칸',
    what: '그 사람 생년월일 한 칸 + 버튼 하나로 잇는다(⛔저장된 사람 고르기 갈래 0)',
    why: '컴프가 이 상호작용을 안 그렸다 — `0278` §4 의 「가장 단순한 한 가지」로 이었다',
    retireWhen: '감독이 그 사람 면 진입(상대를 어떻게 고르나)을 컴프로 정하면',
  }),
  Object.freeze({
    id: 'curiousSignal0',
    face: 'curious',
    where: 'web/screens/v2-curious-steps.js 첫 신호 한 줄',
    what: '`{signal0}` 을 **그 사람 트레이스**로 읽어 한 줄 세운다 — ⛔빌려 온 자리라 표지를 단다',
    why: '★09장 §1 에 **그 사람 면의 걸음 뼈대가 없다**. `{signal0}` 의 면 칸이 「today · couple(상대 보기)」이고 '
      + '비고가 「궁합 「상대 보기」는 같은 슬롯에 **상대 트레이스**」라 적은 것이 가장 가까운 자리다 — '
      + '그러나 그것은 **궁합 면 안의 보기**이지 「그 사람 면」이라고 적힌 적이 없다',
    retireWhen: '감독이 09장 §1 에 그 사람 면의 줄을 더하거나, 이 면이 **궁합 면의 한 보기**라고 정하면',
  }),
  Object.freeze({
    id: 'curiousSteps',
    face: 'curious',
    where: 'web/screens/v2-curious-steps.js 질문·걸음 ②③④ 자리',
    what: '질문 슬롯과 걸음 ②③④ 를 **표지로 남긴다**(⛔짓지 않는다)',
    why: '`{q1}`~`{q3}` 의 면 칸은 **today·board 뿐**이라 이 면에 걸 질문이 없고, 걸음 뼈대도 없다. '
      + '오늘 면의 걸음(도구·타로·결론)을 복사하면 그건 **내가 면을 설계하는 것**이다(§10-b 2 디자인 방향)',
    retireWhen: '감독이 그 사람 면의 걸음 수와 여는 층을 09장 §1 에 적으면',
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
