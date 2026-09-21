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

  /* ── 리포트 면 뼈대(2026-09-21 · `0282` §3) ─────────────────────────────────
     ★이 면은 **걸음이 없다**(09장 §2-b·§2-d) — 층을 차례대로 펴는 자리뿐이다.
     임시 다섯 중 ★**하나는 성질이 아직 안 선 것**이다(`reportStored`). */
  Object.freeze({
    id: 'reportChrome',
    face: 'report',
    where: 'web/screens/v2-report-sections.js 제목',
    what: '면 제목 자리에 **슬롯 이름 표지**를 둔다',
    why: '컴프에도 팩에도 리포트 면의 **틀 글자**가 없다(팩이 주는 것은 층 문장 서른여섯뿐이다)',
    retireWhen: '감독이 리포트 면 컴프 글자를 승인하면',
  }),
  Object.freeze({
    id: 'reportStored',
    face: 'report',
    where: 'web/screens/v2-report-sections.js 핀 자리',
    what: '**지금 계산한** 트레이스를 편다 — ⛔저장된 것을 읽은 게 아니다',
    why: '★★09장 §2-d 꼬리와 15장 §0 v2 는 「**리포트는 재렌더다**」라고 적었다 — 슬롯들이 '
      + '**저장된 트레이스**를 읽어야 `{r_pin}`(「그때의 계산입니다」)이 뜻을 갖는다. 그런데 v2 에는 '
      + '트레이스를 **저장하는 자리가 없다**(`planStore`·`actionStore` 는 그 날의 고름만 든다) ⇒ '
      + '성질이 아직 안 섰다. ⛔저장 자리를 화면이 지어내면 그건 15장을 화면에서 쓰는 것이다',
    retireWhen: '15장 §0 의 저장(트레이스 핀)이 서면 — 그때 `{r_pin}` 두 갈래가 **실제로** 갈린다',
  }),
  Object.freeze({
    id: 'reportFills',
    face: 'report',
    where: 'web/screens/v2-report-sections.js 자리표시 채우기',
    what: '`{pillar}`·`{dayStem}` 같은 **간지 이름** 자리표시를 못 채우고 이름을 표지로 낸다',
    why: '팩 문장이 간지 이름을 요구하는데 **이 저장소 어디에도 그 글자가 없다** — 기둥 팩이 주는 것은 '
      + '「해의 기둥」 같은 **라벨**이고, 트레이스가 주는 것은 **번호**다(`stem: 8`). '
      + '없는 이름을 지어 넣으면 그건 새 문구다(⛔`0282` §5)',
    retireWhen: '간지 이름이 팩(또는 i18n 근거층)에 서면 — ⛔코드가 표를 만들어 넣는 것이 아니다',
  }),
  Object.freeze({
    id: 'reportPrecision',
    face: 'report',
    where: 'web/v2ReportKeys.js 미지 다섯 중 셋',
    what: '`birthTime`·`gender` 만 고르고 **윤달·절입일·첫 대운 전**은 안 고른다',
    why: '앞 둘은 `input.confidence` 에 **값으로** 적혀 있어 읽으면 된다. 나머지 셋은 09장이 「미지 5」라고 '
      + '**세기만** 하고 **어느 필드가 그것인지**를 값으로 안 적었다 — `calendar.precision.reason` 인지 '
      + '`input.leapMonth` 인지 `flow.daeun` 의 무엇인지 고르는 순간 그게 판단이 된다(제3조)',
    retireWhen: '09장 §2-d(또는 03장 §4)가 미지 다섯을 **트레이스 필드로** 적으면',
  }),
  Object.freeze({
    id: 'reportEmpty',
    face: 'report',
    where: 'web/screens/v2-report-sections.js 없는 섹션',
    what: '`{r_tarot}`·`{r_final}`·`{r_relation}` 이 **섹션째 없을 때** 그 자리에 표지를 남긴다',
    why: '09장 §2-d 는 「없으면 **섹션째 없다**(빈 섹션 0)」라고 적었다 — 그러니 **화면에는 아무것도 없어야** 맞다. '
      + '다만 뼈대 단계에서 「안 그린 것」과 「못 그린 것」이 구별되게 표지를 둔다. '
      + '⛔이 표지는 **정본이 아니다** — 면이 다 서면 그대로 사라져야 한다',
    retireWhen: '리포트 면이 정본으로 설 때 — 그때 없는 섹션은 **아무 자국도 없이** 없어야 한다',
  }),
  Object.freeze({
    id: 'reportFinalOpen',
    face: 'report',
    where: 'web/screens/v2-report-sections.js 합류 섹션',
    what: '카드가 **하나도 없을 때도** `{r_final}` 의 `open` 줄이 선다 — 그 자리에 표지를 단다',
    why: '★엔진은 카드가 없어도 `final` 을 낸다(`tarotSignal: null` · `agree: "open"`). 그러면 '
      + '「카드가 **아예 없어서** 열림」과 「카드가 **중립이라** 열림」이 **같은 글자**가 된다 — '
      + '09장 §2-d 는 `{r_final}` 갈래를 `agree` **셋**으로만 적고 그 둘을 안 갈랐다. '
      + '⛔내가 가르면 그건 합류를 한 번 더 판단하는 것이다(제6조)',
    retireWhen: '감독이 ① `agree` 의 두 「열림」을 가르거나 ② 카드가 없으면 합류 섹션이 **없다**고 적으면',
  }),

  /* ── 보드 면 뼈대(2026-09-21 · `0282` §3) ───────────────────────────────────
     ★이 면은 **규칙이 가장 많이 적혀 있다**(09장 §4 가 순위·역할·주의를 **값으로** 적었다)
     ⇒ 임시가 넷뿐이고, 셋은 **그 규칙이 안 덮는 가장자리**다. */
  Object.freeze({
    id: 'boardChrome',
    face: 'board',
    where: 'web/screens/v2-board-lenses.js 제목·시작 버튼',
    what: '면 제목·「시작」 자리에 **슬롯 이름 표지**를 둔다',
    why: '컴프에도 팩에도 보드 면의 **틀 글자**가 없다(팩이 주는 것은 질문 셋과 렌즈 글자 다섯뿐이다)',
    retireWhen: '감독이 보드 면 컴프 글자를 승인하면',
  }),
  Object.freeze({
    id: 'boardTarget',
    face: 'board',
    where: 'web/screens/v2-board-lenses.js 사람 받는 칸',
    what: '생일 칸 **둘** + 버튼 하나로 잇는다(나까지 셋 · 쌍 셋) — ⛔n 을 늘리는 자리를 안 만든다',
    why: '컴프가 이 상호작용을 안 그렸다. 「더하기」 버튼·인원 상한·저장된 사람 고르기는 전부 **모양**이고 '
      + '그건 디자인 방향이다(§10-b 2). `0278` §4 의 「가장 단순한 한 가지」로 이었다',
    retireWhen: '감독이 보드 면 진입(사람을 어떻게 모으나 · n 의 상한)을 컴프로 정하면',
  }),
  Object.freeze({
    id: 'boardLensBand',
    face: 'board',
    where: 'web/screens/v2-board-lenses.js 렌즈 신호·해석',
    what: '렌즈 셋의 `{signal}`·`{interp}` 를 **표지로 남긴다**(글자를 안 고른다)',
    why: '재료표에는 「보드 렌즈 1·2·3 × 밴드 5」가 열다섯 줄씩 있는데, 09장 §1 이 적은 여는 층은 '
      + '「쌍 n(n−1)/2 의 `directional`·`current`」다 — **어느 쌍의 어느 방향**이 그 걸음의 밴드인지가 없다. '
      + '쌍이 셋이면 방향이 여섯인데 밴드는 하나여야 한다',
    retireWhen: '감독이 렌즈마다의 밴드를 **어느 값에서** 집는지 09장에 적으면',
  }),
  Object.freeze({
    id: 'boardNames',
    face: 'board',
    where: 'web/screens/v2-board-lenses.js 렌즈 1',
    what: '「이 사이」가 **어느 사이인지** 화면이 못 말한다 — 표지만 둔다',
    why: '09장 §2 가 이름 슬롯 `{p1}`~`{p5}` 를 **갈래 0** 으로 두고 「이름은 **입력**이지 문구가 아니다」라 '
      + '적었다. 그런데 이 뼈대의 칸은 **생일만** 받는다 ⇒ 가리킬 이름이 없다. '
      + '⛔생일을 화면에 찍어 사람을 가리키는 것은 **제3자 최소화**에 어긋난다',
    retireWhen: '컴프가 보드 진입에서 **이름을 받으면**(또는 저장된 사람에서 고르면)',
  }),
  Object.freeze({
    id: 'boardRules',
    face: 'board',
    where: 'web/screens/v2-board-lenses.js 렌즈 1·2 가장자리',
    what: '① 1위 쌍 **후보가 없을 때** ② 역할 합이 **정확히 0** 일 때 — 글자 대신 표지를 둔다',
    why: '09장 §4 는 순위를 값으로 적었지만 **두 가장자리**를 안 적었다: ① 「두 방향이 둘 다 0 이상」인 쌍이 '
      + '하나도 없을 때 무엇을 보이나 ② 역할 합 부호가 **0** 이면 주는 쪽도 받는 쪽도 아니다(팩 갈래는 둘뿐). '
      + '⛔한쪽으로 기울여 채우면 그게 판단이다(제3조)',
    retireWhen: '감독이 두 가장자리를 09장 §4 에 적으면 — ⚠️「주의할 조합」은 **이미 적혀 있다**(없으면 「없다」를 말한다)',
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
