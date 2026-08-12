/**
 * 컴프 **커버리지 매트릭스** — 아트보드 순회(2026-08-05 신설).
 *
 * ★왜 필요한가 — 기존 매핑표(`lumi-comp-mirror-map.md`)는 **미러 → 아트보드** 한 방향뿐이다.
 *   행이 미러이므로 **코드가 없으면 행 자체가 없다.** 그 결과 라이브에 `13a~13k`·`14a~14h`
 *   19개가 도착해 있었는데도 어느 표에도 나타나지 않았고, "시안이 없다"고 판단해
 *   이미 있는 시안을 다시 발주했다(중복 요청 `15a~` → 폐기).
 *
 *   V6-6 이 요구한 방향이 정확히 이것이다 — **컴프 순회가 시작점이고, 구현 대응 유무를 표기한다.**
 *   규약은 문서에 있었고 만들지 않았다. 이 파일이 그 규약이다.
 *
 * 재는 것 = 라이브 아트보드 **전수**를 행으로, 각 행에 미러·바인드·owner·상태.
 *
 * ⚠️ **이 검사가 보지 않는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *   · 픽셀·레이아웃 충실도를 안 본다. 그건 `comp-mirror-diff`(선언 축)·실렌더 캡처가 본다.
 *   · 상태(`ART_STATUS`)는 **사람이 선언한다.** 기계는 선언을 검증할 뿐 스스로 분류하지 않는다.
 *     아래 EVIDENCE 축으로 자동 분류를 시도했다가 **기각했다** — 임계값이 존재하지 않는다:
 *       미이식군 `9b` 3일치/11텍스트(27%) ↔ 미구현군 `11b`… 가 아니라 `14e` 2/12(17%)로 겹친다.
 *       `13a`·`13c`("오늘")·`13d`("수비학")·`14e`("홈")·`14h`("호스트")는 **흔한 크롬 단어 충돌**이라
 *       비율만 보면 100% 로 뜬다. 비율을 믿었으면 미구현 5개가 구현됨으로 둔갑했다.
 *   · 따라서 EVIDENCE 는 **분류 근거가 아니라 선언의 부패 감지기**로만 쓴다(STALE-E 참조).
 *
 * 원자료 = 라이브 컴프 파일 · `i18n/ko.json` · `web/**.js` 소스. stdout 은 요약이다.
 *
 *   node tools/comp-coverage-matrix.mjs            # 표 + 요약
 *   node tools/comp-coverage-matrix.mjs --write    # .Lumi_doc/lumi-comp-coverage-matrix.md 갱신
 */
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { extractArtboard, artboardIds, badgeIdentity } from './comp-mirror-diff.mjs';
import { ART_MIRROR, renders } from './comp-block-coverage.mjs';
import { BLOCKS, appliesTo } from './comp-block-manifest.mjs';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/**
 * 미러가 **없는** 아트보드의 상태 선언 — **소스 데이터**(손으로 관리 · 생성물 아님).
 *
 * status
 *   '미이식'      제품엔 구현돼 있으나 정적 미러를 안 만들었다 → 컴프 대조 축 **밖**이다.
 *                 (미러가 없으면 `comp-mirror-diff`·`comp-block-coverage` 어느 축도 이 화면을 안 본다.)
 *   '미구현'      제품에 대응 구현이 없다 = **E버킷**. 이 수가 이 표의 존재 이유다.
 *   'superseded'  다른 아트보드로 대체됐다(정본이 아니다). 지우지 않고 **표시**한다 — RC5-1 참조.
 *   '비화면'      화면이 아니라 사양 시안(마스코트 팔레트 등). E버킷에 세면 안 된다.
 *
 * impl — 그 구현이 사는 경로. **실재 검사 대상**이다(없으면 FAIL · "모르면 터진다").
 *        '미구현'은 impl 을 비운다(있으면 선언 모순 → FAIL).
 */
export const ART_STATUS = [
  // ── 미이식 — 구현은 있는데 미러가 없다(대조 축 밖) ─────────────────────
  { art: '6i', status: '미이식', impl: 'web/screens/share-sheet.js', note: '공유 시트' },
  { art: '4f', status: '미이식', impl: 'web/capture.js', note: '9:16 공유카드 — 캔버스 렌더라 DOM 미러가 원리적으로 불가' },
  { art: '9a', status: '미이식', impl: 'web/ui/feedback/toast.js', note: '토스트(피드백 계층)' },
  { art: '9b', status: '미이식', impl: 'web/ui/feedback/bottomSheet.js', note: '바텀시트 — 사람 저장' },
  { art: '9c', status: '미이식', impl: 'web/ui/feedback/confirmDialog.js', note: '확인 다이얼로그 — 파괴적 액션' },
  { art: '10a', status: '미이식', impl: 'web/ui/BirthPicker.js', note: '생년월일 · 접힘' },
  { art: '10b', status: '미이식', impl: 'web/ui/BirthPicker.js', note: '생년월일 · 패널 펼침' },
  { art: '10c', status: '미이식', impl: 'web/ui/BirthPicker.js', note: '온보딩 생일 패널' },
  { art: '11a', status: '미이식', impl: 'web/context.js', note: 'Context 칩(CW-C C-3)' },
  { art: '11b', status: '미이식', impl: 'web/chapter.js', note: '챕터 렌즈 5단(CW-C C-5) — 5단 라벨은 콘텐츠 팩이라 i18n 증거가 2/7' },
  { art: '11c', status: '미이식', impl: 'web/ui/discovery.js', note: '왜 이렇게 나왔나요 접기(C-2)' },
  { art: '11d', status: '미이식', impl: 'web/ui/discovery.js', note: '내일 예고(C-6) — 문구가 콘텐츠 팩이라 i18n 증거 0' },
  { art: '11e', status: '미이식', impl: 'web/ui/discovery.js', note: '앵커 문장(C-6)' },
  { art: '12a', status: '미이식', impl: 'web/recentMemory.js', note: '재계산 기억 · 점 있음(C-4) — 본문이 콘텐츠 팩이라 i18n 증거 0' },
  { art: '12b', status: '미이식', impl: 'web/recentMemory.js', note: '재계산 기억 · 미니(C-4)' },
  // ★ 2026-08-10 E버킷 → 미이식(DW-2R R1 W3 C2). **선언 부패 FAIL 이 실제로 발동해서 옮겼다** —
  //   i18n 에 엔진 표시명 4종 + 풀 캡션이 들어오자 증거가 5/10 로 상한 2를 넘었다(예고대로).
  //   ⚠️ 정직성: **아직 1d 화면에 안 붙었다.** 지금 있는 것은 컴포넌트·토큰·콘텐츠 층이고
  //   화면 삽입은 W3 C3 다(그때 impl 에 `web/leadBlock.js` 를 같이 적는다). 미러는 안 만든다
  //   (고아 미러 FAIL 유발 · 계획 §9).
  // ★상태(미이식)는 **C3 에서 바꾸지 않았다.** 1d 삽입은 끝났지만 컴프 13d 는 *카드* 사양이고
  //   1d 는 *화면* 사양이라 합성 결과(날짜 eyebrow 존치·h1 27px·앵커 캡션 개입)를 Kenny 가
  //   캡처로 승인해야 '구현됨'이라고 적을 수 있다. impl 경로만 실물에 맞춘다(C6/승인 게이트 소관).
  //   `impl` 은 **경로 1개만** 받는다(`existsSync` 단일 검사 · :293) — 나머지 두 파일은 note 에 적는다.
  { art: '13d', status: '미이식', impl: 'web/leadBlock.js', arrived: '2026-07-28', note: 'R1 L1 리드 로테이션 — eyebrow **4종** + 이유 1줄(2026-08-07 컴프가 5→4 축소 · 카드=보류) · **W3 C3 에서 1d 삽입 완료**(`web/ui/leadBadge.js` 칩 + `web/leadBlock.js` 조립 + `web/screens/today.js` 배치) · 상태 승격은 캡처 승인 후' },
  // ★ 2026-08-06 발견 — id 문법(`\d+[a-z]`)이 좁아 **26일 동안 어느 표에도 없던** 아트보드.
  //   `friend-entry.js` 가 라벨 9/9 를 전부 그린다(구현 있음 · 미러 없음).
  { art: '8c2', status: '미이식', impl: 'web/screens/friend-entry.js', note: '친구 진입 · **친구와 친구** 모드(친구 A×B) — 8c 의 두 번째 상태' },

  // ── superseded ────────────────────────────────────────────────────────
  // ★ 이 상태는 **우리 선언에만 근거한다** — 컴프엔 `superseded` 표시가 0회고 6a 캡션도 그대로다
  //   (RC5-1 미반영 · 2026-08-05 재임포트 실측). "컴프가 6a 를 폐기했다"로 인용하면 안 된다.
  { art: '6a', status: 'superseded', impl: 'web/screens/room-create.js', note: '→ 8a 가 정본(방 TTL 고지·수정 링크·호스트 배지가 8a 에만 있다) · **컴프 미표시 = RC5-1 미반영 · 우리 선언 근거**' },

  // ── 비화면(사양 시안) ─────────────────────────────────────────────────
  { art: '2b', status: '비화면', impl: 'web/ui/mascot.js', note: '마스코트·폼 일러스트 사양 시트 — 화면이 아니다' },

  // ── 미구현 = E버킷 ────────────────────────────────────────────────────
  //   2026-07-28 재임포트로 **도착**했으나 코드가 없어 어느 표에도 안 나타났던 19개(+ 08-05 도착 2개).
  //   웨이브 배정(작업지시서 DW-2R): R1=13d · R2=13a·13b·13c·13e · R3=13f·13g
  //   R4=14a·14b·14c·14f·14g · R5=13h·13i · R6=13j·13k·14h·14d·14e·14i·14j
  { art: '13a', status: '미이식', impl: 'web/screens/ritual-pick.js', arrived: '2026-07-28', note: 'R2 오늘 리추얼 — 카드 고르기. W3 구현(비복원 추출 `web/ritualDeck.js` · 라우트 `#/ritual`). **의도된 델타**: 스킵 버튼 추가(충돌① 판정 · 컴프에 없음). 상태 승격은 캡처 승인 후' },
  { art: '13b', status: '미이식', impl: 'web/screens/ritual-card.js', arrived: '2026-07-28', note: 'R2 — 결과. W3 구현. **의도된 델타**: CTA 1개("이 카드 저장"=R5 이관 · 충돌④ 판정) · 3D 플립 없음(컴프 reduced-motion 규정 채택). 상태 승격은 캡처 승인 후' },
  { art: '13c', status: '미이식', impl: 'web/screens/ritual-done.js', arrived: '2026-07-28', note: 'R2 — 재방문·재선택 불가. W3 구현. **재시도 버튼 없음**(컴프 주석 원문). 충돌 ①② 는 컴프가 이미 교정해 소멸(자정 규약·시각 미표시). 상태 승격은 캡처 승인 후' },
  { art: '13e', status: '미이식', impl: 'web/screens/context-stage.js', arrived: '2026-07-28', note: 'R2 — 결과 직전 질문 스테이지. W3 구현(진입 8b 칩의 **승격** · 신규 표면 0). 칩 2택(`alone`=스킵과 중복이라 미표시·정의는 보존)·지연 없음. 상태 승격은 캡처 승인 후' },
  { art: '13f', status: '미이식', impl: 'web/screens/room-ritual-wait.js', arrived: '2026-07-28', note: 'R3 — 두 사람의 카드·상대 대기. 지시 0009 조건 1 착지(**서버 무접촉** — 결정 B 로 slot 미전송 · 상대 카드 미표시). 13a 축 재사용(`room-ritual-wait.test.mjs` 5 test · 새 검사 0). 상태 승격은 캡처 승인 후' },
  { art: '13g', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R3 — 3·2·1 동시 플립' },
  { art: '13h', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R5 L4 Reflection — 저녁 회수(답 3종 · 1탭 종결)' },
  { art: '13i', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R5 — 주간 회고 · 30일 변화 서사' },
  { art: '13j', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R6 보드 2차 — 참여 4소스' },
  { art: '13k', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R6 — 취향 입력 시트' },
  { art: '14a', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R4 보드 1차 — 3막 · 프로그레스 · Secret Queue' },
  { art: '14b', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R4 — 플립 3박자(모션 사양)' },
  { art: '14c', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R4 — Echo 캡션' },
  { art: '14d', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R6 — Event(틀 1 + 내용 교체) · 3종 변형은 14j 로 도착' },
  { art: '14e', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R6 — Replay 홈 버전 · 히스토리 행은 14i 로 도착' },
  { art: '14f', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R4 — Completion · 봉인' },
  { art: '14g', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R4 — 낭독 모드(우상단 "작게 보기" 토글)' },
  { art: '14h', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R6 — 로스터 · 소스 배지' },
  // 2026-08-05 재임포트로 **도착**(turn-16 · +10,627B). 15 계열은 폐기로 결번 — 컴프가 머리말에 명시.
  { art: '14i', status: '미구현', impl: '', arrived: '2026-08-05', note: 'R6 — Replay 히스토리 목록 행(권유 톤 없음) · 14e 의 대기분' },
  { art: '14j', status: '미구현', impl: '', arrived: '2026-08-05', note: 'R6 — Event 카드 3종(같은 틀 · 문구만 교체) · 14d 의 대기분' },
];

export const STATUSES = ['구현됨', '미이식', '미구현', 'superseded', '비화면'];

/* ══ 계약 검토 축 (2026-08-07 신설 · 08-07 직교화) ═══════════════════════════
 * **구현 상태와 다른 축이다.** 구현 상태는 "만들었나", 이 축은 "만들어도 되나"를 묻는다.
 *
 * ★ 축이 **둘**이다. 섞으면 "하나를 고친 것"이 "전부를 읽은 것"으로 둔갑한다.
 *
 *   [검토] review — 이 아트보드의 **모든 문장**을 계약에 대고 읽었는가
 *     '미검토'  아직 안 읽었다. **기본값.**
 *     '통과'    전 문장을 읽었고 계약 위반이 없다. **사람 판단**이다.
 *     '통과(테스트 고정)'  그중 **기계로 검증 가능한 문장을 테스트로 고정**했다. 훨씬 강하다 —
 *               사람 판단은 그 회차의 것이고 코드가 바뀌면 무효가 되지만, 테스트는 계속 본다.
 *     '충돌'    계약과 부딪힌다. **판정이 아니라 상태다** — 처방은 그때.
 *
 *   [이력] conflicts — 이 아트보드에 충돌이 **있었다는 사실**. 지워지지 않는다.
 *     { closed: true|false, note } 의 배열. `closed:true` 가 예전의 '해소'다.
 *
 * ★ 왜 갈랐나(2026-08-07): `13d` 의 카드 칩 충돌 하나를 닫고 '해소'로 적었더니
 *   `--wave R1` 이 **exit 0** 이 됐다 — R1 이 계약 검토를 안 거치고 착수할 수 있었다.
 *   우리가 읽은 것은 카드 칩 한 자리고, 그 아트보드엔 히어로 배지·이유 줄·풀 라벨·주석이 더 있다.
 *   **"구현됐으니 통과"를 안 한 논리가 '해소'에도 그대로 걸린다.**
 *   → **웨이브 게이트는 `review === '통과'` 만 본다.** 이력은 게이트에 영향을 주지 않는다.
 *
 * ★ **모두 '미검토'가 기본이다.** 이미 구현된 32개도 검토를 거친 적이 없다 —
 *   "구현됐으니 통과"로 채우면 이 축이 처음부터 거짓말을 한다. 웨이브 게이트는 그 웨이브
 *   아트보드만 막으므로 과거분이 '미검토'로 남아도 착수를 방해하지 않는다.
 *
 * 검토 절차 = 그 아트보드의 **문장을 전부 뽑아** 계약에 대고 읽는다(캡션 조항).
 *   배지 캡션 · 설명 줄 · 히어로 · 본문 · 주석 · 각주 전부. 하나라도 안 읽었으면 '통과' 금지.
 */
export const REVIEWS = ['미검토', '통과', '통과(테스트 고정)', '충돌'];
/** 착수를 여는 값 — 둘 다 '읽었다'는 뜻이고, 뒤는 '계속 지켜진다'까지다. */
export const REVIEW_PASSING = Object.freeze(['통과', '통과(테스트 고정)']);

/** 명시 선언만 적는다. 없는 아트보드는 전부 '미검토' · 이력 없음. */
export const ART_REVIEW = {
  '13d': {
    review: '통과(테스트 고정)',
    note: '전 문장 검토 완료(2026-08-07) — 469 배지캡션 · 473 배지 · 474 접미 · 476 이유줄 · 477 히어로 '
      + '· 478 본문 · 481 풀캡션 · 483~486 칩 4 · 490 주석. 정통 어휘(별자리·사주·수비학·오행)는 '
      + '`design-requests.md` PASS 기등재(히어로의 45% 크기로 위계 준수) · % / 적중률 / 감시 톤 0 · '
      + '주어 1인칭(솔로) 일치. **전 문장 읽어서 충돌 2건을 찾았고 셋 다 닫혔다** ↓ '
      + '★**캡션이 테스트가 됐다** — "그날그날 먼저 말을 거는 쪽이 달라져요"를 `engine/lead.test.js` 가 '
      + '개인 시계열(전환 >150/365)로 계속 검증한다. 판정이 사람 판단에서 기계 검증으로 승격됐다',
    conflicts: [
      { closed: true, note: '① 카드(타로) 칩이 리드가 되면 배지 ↔ 이유 1줄이 어긋난다 — '
        + '`soloReasonSource()` 는 tarot 을 반환하지 않는다(`web/reasonSource.js:31`). '
        + '컴프가 4종으로 축소하며 닫힘(490행 주석). 승격 자체는 워크오더에 **보류(계약 충돌)** 로 존치' },
      { closed: true, note: '② 이유 표면이 한 화면에 둘(13d 이유 줄 ↔ C-2 why fold `web/app.js:2510`). '
        + '**A 로 구조 해소**(2026-08-07) — `lumi-ritual-design-v1.md:143` 이 이미 "L1 도입은 **히어로 '
        + '관찰문의 소스 변경**"으로 못 박았고 D-4 로 수용됐다. 리드 엔진이 히어로 소스이므로 '
        + '엔진별 셀의 `reason` 이 리드를 가리키고 `reasonOfText()` 가 그걸 복원한다 → 두 표면이 '
        + '구조적으로 일치. **선택지가 아니라 기확정 설계였다**(내가 근거 문서를 안 읽고 3안을 냈다)' },
      { closed: true, note: '③ A 의 부수 효과 — `soloReasonSource` 폴백이 1d 에서 사멸. '
        + '**해소(2026-08-07)**: `hasContext` 를 `fromCell` 위로 승격(2인 `pairReasonSource` 와 일관 · '
        + '`web/reasonSource.js`). 등재 문구 확정 — 1d 도달 = 리드 4엔진 + context(**칩 탭 이후 렌더 한정**) · '
        + '나머지 4단계 도달 불가 · **발동률은 계측 부재로 수치 없음**(구조적 하한 = 첫 렌더 0%). '
        + '카피 조건 3건(포함 관계·context 변형 동시 집필·요약↔상세 중복 금지)은 R1 집필 사양에 존치' },
      { closed: true, note: '④ **CW-C 앵커 in-place ↔ 확정 2(이유 배치)** — 두 계약이 서로를 보지 않고 '
        + '각각 정해졌고 W3 배선에서 부딪혔다(2026-08-10 · D-W3-1). `applyAnchor`(`web/ui/discovery.js:324-327`)가 '
        + '`[data-anchor]` **앞**에 캡션을 `insertBefore` 하는데 그 노드가 `web/screens/today.js:177` 의 h1 이라 '
        + '실제 순서가 `배지 → 이유 → 앵커캡션 → h1 → 본문` 이 된다. '
        + '★**층 판정(2026-08-10)**: 앵커 캡션은 **히어로의 보조문**이다 — 클래스가 `t-caption` 이고, '
        + '고유 내용이 0(단일 고정 문자열 `discovery.anchor.caption` 1개)이며, 본문이 히어로를 가리킨다(`이 문장`). '
        + '독립 열람 행도 제목 계열도 아니다. 보조문이면 자리는 히어로 **아래**이고 지금 위에 있는 것은 '
        + '**예외가 아니라 층 위반**이다 → 이동은 `교정`이지 `표면별 예외`가 아니다. '
        + '**대가 실측**: 캡션은 조건 없이 **항상** 뜬다(4표면 = 1d·3b·2인·6f). 뜻은 안 겹친다 — '
        + '이유 줄은 `출처`, 캡션은 `행동 지시`. '
        + '★★**판정: 충돌 아님 — 시각 그룹으로 해소**(2026-08-10 · Kenny 캡처 검토). '
        + '근거 `_workspace/w3-saju-hour.png` — **캡션이 히어로 카드 배경 _안_ 에 있다.** 화면은 '
        + '`[배지+이유](배경 없음)` / `[크림 카드: 캡션 + 히어로]` 두 덩어리로 읽히고 **덩어리 경계가 층 경계와 일치**한다. '
        + '이유와 히어로 사이에 낀 것이 아니라 **캡션이 히어로 카드의 첫 줄**이다. '
        + '그리고 `이 문장` 은 **뒤를 가리키는 지시어**라 앞에 있어야 뜻이 성립한다 — '
        + '아래로 내리면 앞의 이유 줄도 지시 후보가 되어 **문장이 틀린다**(층 문제가 아니라 의미 문제). '
        + '⚠️ **재개 조건 = 히어로 카드 배경이 사라지면 다시 열린다.** 해소의 근거가 `카드 배경`이므로 '
        + '그 조건이 바뀌면 이 판정은 무효다. **내 최초 진단(`끊긴다`)은 DOM 순서만 보고 낸 것이었다** → 표 ⑪' },
    ],
  },

  /* ── R2 착수 확정 (2026-08-11) ────────────────────────────────────────
   * ★검토 근거가 08-07 로컬 스냅샷이던 것을 **라이브 재임포트로 재확인**했다:
   *   etag `1786412088430036` · **434,324 B** · `wc -l 2,954` · 아트보드 71.
   *   디자인 교정 2건 반영 — `아침 6|6:00|아침 8시` **0** · `그냥 오늘 하루 전체` **0**.
   *   `C-B1` 근거 캡션 `고른 순서만 오늘의 것이 돼요` **존속 확인**
   *   (캡션이 사양을 규정한 두 번째 사례 · 첫째 = 13d `switches > 150`).
   *   바이트 회계 **−220 B 정확 일치 · hunk 3 · 변경 7줄 전부 요청분** → 요청 밖 변경 0.
   * 결정 12건(D-R2-1~12)은 워크오더 「R2 결정 12건 확정」 절.
   *   `D-R2-4` = **결정이 아니라 컴프 교정**(동결 문서 73행 `자정 무효`) ·
   *   `D-R2-9` = **좁힘이 아니라 확인**(원문이 이미 카드를 지칭).
   * ⚠️ 남은 열린 충돌 13건은 착수 회차 안에서 판정한다(웨이브당 발견 수에 포함).
   */
  /* ── R2 오늘 리추얼 — 2026-08-10 전 문장 검토 ──────────────────────────
   * ⚠️ 근거 = **로컬 스냅샷**(_comp-import/live-Yeona-Redesign.dc.html · 08-07 · md5 353704d4…).
   *    claude-design MCP 미가용 세션이었다. 07-28 세그먼트와 바이트 비교 시 4장이 이미 움직였다
   *    (13b '저장'→'이 카드 저장' · 13c '今'→'오늘' · '덱'→'카드' · 13d 카드칩 삭제 · 배지색 2건).
   *    **R2 착수 커밋 직전 라이브 재임포트로 이 검토를 재확인할 것.**
   * 원자료: _workspace/53_r2_contract_review.md
   */
  // ── R3 (지시 0001 조건 2 · 2026-08-12 전 문장 검토) ──────────────────
  '13f': {
    review: '통과',
    note: '전 문장 검토(2026-08-12 · 11문장) — "두 사람의 카드" · "예나 · 골랐어요" / "지훈 · 기다리는 중" · '
      + '"상대 카드가 뒤집힌 채 기다려요" · "지훈님이 카드를 고르면 둘이 같이 열려요." · '
      + '"먼저 열어보는 건 없어요." · "링크는 6시간 뒤 사라져요" · "다시 보내기" · '
      + '주석 "내 카드는 컬러·마스코트 뜬 눈 / 상대는 무채 대시 보더·감은 눈 — **같은 형태, 상태만 다름** · **재촉 문구 없음**". '
      + 'L7 제품 카피 0 · §5 0 · 주어 = 두 사람(pair) · %/적중/감시 톤 0. '
      + '★"먼저 열어보는 건 없어요"·"재촉 문구 없음"은 **카피가 아니라 계약**이다(13a 캡션과 같은 계열).',
    conflicts: [
      { closed: true, note: '① ★**「먼저 열어보는 건 없어요」 ↔ 배포된 소프트잠금**. `web/screens/room-solo.js:5` 는 '
        + '"본인만 방 생성 → **반쪽 결과 즉시** + 상대 초대"다(P3 F2 · 페이월 아님이 설계 근거). '
        + '컴프는 **양쪽이 고를 때까지 아무도 못 연다**. 두 문장은 같이 참일 수 없다 — **판정 필요**. '
        + '★13b①(카드가 둘)과 동형이고 상대가 **이미 배포된 표면**인 것까지 같다.'
        + ' — ★**판정 조건 4개를 미리 박는다**(지시 0003 §4 · `D-R2-1` 에서 f-2 를 빠뜨려 「진입점 0」으로 돌아왔다): **f-1** 어느 쪽이 정본인가 · **f-2 대체되는 쪽의 자리 처분**(반쪽 결과가 빠지면 그 자리에 무엇이 오는가) · **f-3** 컴프에 그 자리가 없으면 그것도 적는다 · **f-4** 배포 표면 변경이면 A1급 고지·legal 필요 여부. **증거 위치는 판정과 같은 자리에 적는다.**'
        + ' — **판정(지시 0005 조건 4) = ★충돌이 아니었다 — 내 등재가 틀렸다.** 컴프 `6c` 자신이 **「혼자 시작하기 · 반쪽 결과 + 상대 대기」**이고 「먼저 **내** 케미부터 볼게요」다 — 배포는 컴프를 따른 것이다. **두 문장은 같은 대상을 말하지 않는다**: `6c` = 궁합 점수 중 **내 쪽 몫**(혼자로도 성립) · `13f` = **카드**의 동시 개봉(계약 ② 숨은 정보). **f-1** 둘 다 정본(양립) · **f-2 대체 없음 → 처분할 자리 없음**(`6c` 반쪽 결과 존치) · **f-3** 해당 없음 · **f-4** 배포 표면 변경 아님(고지·legal 불요). ★**f-2 를 미리 박은 것이 값을 했다** — 조건이 없었으면 **없는 대체의 자리 처분을 설계했을 것이다.** ⚠️잔여(등재): `6c` 즉시 ↔ `13f` 미개봉은 모순은 아니나 **규칙이 달라 보인다** → 카피 한 줄 필요(컴프에 없음).'
        + ' — ★**⚠️잔여 닫힘(지시 0007 조건 4)**: 「왜 다른지」의 한 줄이 **컴프에 있었다** — `6c` 카드 본문 **「정확한 결과는 상대가 생년월일을 넣으면 열려요」**(내가 직접 확인). **`6c` 와 `13f` 는 같은 규칙의 두 사례**다 — **상대가 관여하는 값은 상대가 오기 전에 열지 않는다 · 나 혼자 계산되는 값은 연다.** `6c` 는 「내 케미 유형」(혼자 계산)은 열고 궁합 결과는 잠근다. `13f` 는 카드가 전부 상대 관여라 아무것도 안 연다. **예외가 아니라 같은 규칙의 다른 쪽 → 디자인 통보 불요.** ★그리고 내 「컴프에 없다」가 틀렸다 — **`13f` 만 읽고 `6c` 본문을 안 읽었다**(오등재와 같은 원인 · 같은 카드).' },
      { closed: true, note: '② **「같은 형태, 상태만 다름」 = 13a 캡션 계열의 계약**. 13a 는 '
        + '「셋 다 같은 뒷면 · 선택 델타 3종」을 실렌더 칠/상자로 쟀다. 여기도 **내 카드 ↔ 상대 카드가 '
        + '형태 동일 · 상태만 다름**을 같은 방식으로 재야 한다(컬러↔무채 · 실선↔대시 · 뜬 눈↔감은 눈 **3종**). '
        + '검사를 새로 만들지 말고 **13a 의 축을 재사용**한다.'
        + ' — **판정 = `13a` 축 재사용 확정.** 컬러↔무채 · 실선↔대시 · 뜬 눈↔감은 눈 **3종만** 다르다. `ritual-pick.test.mjs`(칠 동일 · 선언 델타 외 차이 0) 형태를 `13f` 구현 시 미러한다. **새 검사 금지.**' },
      { closed: true, note: '③ **「링크는 6시간 뒤 사라져요」 ↔ 배포 `party.ttlNotice`**("이 방은 6시간 뒤 자동으로 사라져요"). '
        + '**값은 같고 주어가 다르다** — 컴프는 `링크`, 배포는 `방`. 어느 쪽이 정본인지 정하고 **한 어휘로** 간다.'
        + ' — **판정 = 정본은 컴프의 「링크」 · 단 `party.ttlNotice` 는 건드리지 않는다.** 값(6시간)은 같고 주어가 다른데, **표면이 다르면 주어도 다르다** — 사용자가 손에 쥔 것은 **링크**이고(3초 테스트), 파티 화면에서는 **방**이 맞다.' },
      { closed: true, note: '④ **표시명 노출** — "예나 & 지훈"·"지훈님이". 제3자 표시명은 허용(공유카드 선례)이나 '
        + '**생일·내부 id 는 금지**다. 구현 시 `nameOf` 경로만 쓰고 **id 미유입을 실렌더로 실증**한다.'
        + ' — **판정 = 표시명만 · 구현 커밋에 단언 포함.** `nameOf` 경로만 쓰고 **생일·내부 id 미유입을 실렌더로 실증**한다(공유카드 선례).' },
    ],
  },
  '13g': {
    review: '통과',
    note: '전 문장 검토(2026-08-12 · 8문장) — "3·2·1 → 동시 플립" · "둘 다 골랐어요 · 같이 엽니다" · '
      + '"셋 세면 두 장이 한꺼번에 뒤집혀요" · reduced-motion 블록("카운트다운 숫자는 스케일 애니메이션 없이 숫자만 교체" · '
      + '"rotateY 프리뷰 제거(정면 고정)" · "동시 플립은 두 장 동시 크로스페이드 200ms") · '
      + '주석 "카운트 원은 3초 링 진행 없이 숫자만 — **「게임 시작」 톤 회피**". '
      + 'L7 0 · §5 0 · 주어 = 두 사람. **reduced-motion 을 컴프가 또 명시**(13b 선례) → design.md §7.5 A5 정합.',
    conflicts: [
      { closed: true, note: '① ★★**3초 카운트다운 = 인위적 지연인가**. `D-R2-11`(2026-08-11)에서 '
        + '**「없는 대기를 그리는 것이 위반이고 있는 대기를 그리는 건 아니다」**로 갈랐다. 13g 의 3초는 '
        + '**대기가 아니다** — 양쪽이 이미 골랐고 계산은 끝났다. 그런데 컴프는 그것을 **의식(동시성 연출)**으로 '
        + '규정하고 **「게임 시작」 톤은 회피**하라고 적었다. → **판정 필요**: 의식적 지연은 Silence 계약의 '
        + '예외인가, 아니면 13e 와 같은 자로 재서 빼야 하는가. **같은 회차에 두 자를 쓰면 안 된다.**'
        + ' — **판정(지시 0003) = `D-R2-11` 의 예외가 아니라 그 조항이 **미치지 않는 자리**다.** 금지의 핵심은 **대기**가 아니라 **주장**이다 — `읽는 중이에요` 는 「시스템이 무엇을 하고 있다」는 **상태 주장**이라 참이어야 하고, `3·2·1` 은 「사용자가 무엇을 할 차례인지」의 **조율 신호**라 참/거짓의 대상이 아니다. **예외로 적지 않는다**(정당하면 통과 축을 만든다 — 예외로 두면 다음에 「의식이니까」로 늘어난다). 조건 3: **상태 문구 동반 금지**(`13e stage-pending` 재사용 금지 · 컴프 실측 상태 문구 0회) · **0 도달 후 결과 부재 경로에서만 상태 표시가 정당해진다**(폴링 2~3초라 구조적으로 존재하는 정상 경로).' },
      { closed: false, note: '② **동시성 보장 수단 미정** — "한꺼번에 뒤집혀요"를 **2~3초 폴링**(Cafe24 · WebSocket 없음) '
        + '위에서 어떻게 보장하는가. 폴링 주기가 3초면 **한쪽이 최대 3초 늦게 본다** → 카운트다운이 '
        + '어긋난다. 서버 시각 기준 개시 시각을 쓰는가, 마지막 픽 시각을 쓰는가 — **결정 필요**.'
        + ' — ★**`f-4` 소급 적용(지시 0007 조건 2)**: `13f` 에만 걸었던 「배포 표면 변경이면 A1급 고지·legal 필요 여부」가 **여기가 진짜 자리**다 — 스키마·API·고지가 한꺼번에 움직인다. **조건은 그것을 만든 항목에만 붙는 것이 아니다.** **f-4 판정 = legal 필요 · 승인 보류.** 이유: `members.birth`(서버) + `date`(서버) + `slot`(신규) = **카드**다. **카드 이름을 안 보내는 것은 전송량의 사실이지 지식의 사실이 아니다** — `slot` 을 저장하면 **서버는 그 사람이 오늘 무슨 카드를 뽑았는지 알 수 있다**. 그런데 고지는 `privacy.sections[1].body` 에 **「리추얼에서 고른 카드와 저널에 적은 문장은 이 기기에만 저장되며」**로 박혀 있고 설계 원문은 **「내용 미유입 · 여부 이벤트만」**이다. **`slot` 은 여부가 아니라 좌표**다. → **고지 문언 판단 전에 `sql/`·`api/` 를 건드리지 않는다.** 정보량 델타 `log2(3)≈1.58 bit` 는 **완화 근거이자 악화 근거**다(문언이 원래부터 아슬아슬했다는 뜻이고, `1/3` 이 `1` 이 되는 자리가 정확히 「고른 카드」다).'
        + ' — ★★**결정 B(지시 0009 · Kenny) = 화면을 바꾼다. 고지는 그대로 둔다.** 근거: 아트보드(`2026-07-28`)가 문언(`2026-08-06`)보다 **9일 먼저** 왔지만 **문언을 고치는 것은 「깜빡한 것 보완」이 아니라 사용자에게 한 약속을 좁히는 일**이고, `vi` 는 한국어 문장이 스텁에 그대로 들어 있어 번역까지 따라온다. **약속을 좁히는 것보다 연출을 바꾸는 것이 싸다.** → **`slot` 은 서버로 안 간다**(가는 것 = 「골랐다」 **여부** + 시각 · 고지가 명시적으로 허용). **여부만으로는 `1/3` 이 `1` 이 되지 않으므로 고지 문언이 참으로 남는다.** ★그런데 **상대 카드 앞면이 내 기기에 안 오면 「두 장이 한꺼번에 뒤집혀요」가 성립하지 않는다** → **컴프 핵심 연출이 바뀌므로 우리가 정할 수 없다** → 디자인 요청 **`RC9-1`** 발신(요청 · 통보 아님). **이 충돌은 회신 대기로 열림 유지** — 「동시」를 안 쓰는 판본이면 **소멸**한다. `sql/`·`api/` 무접촉 유지.'
        + ' — ★**상태(지시 0012 조건 6) = 「재임포트 확인 대기」.** **판단은 끝났다**(결정 B · 서버 무접촉) — 남은 것은 **도착 확인**뿐이다. 검증 도구 `tools/comp-arrival.mjs`(앵커 `id=\"13g\"` + 부재 `두 장 동시` + 존재 3종 · 크기 하한 400,000 B)로 재임포트 즉시 판정한다. **현재 미반영(옛 문구 잔존).** `sql/`·`api/` **무접촉 유지**.' },
      { closed: true, note: '③ **`prefers-reduced-motion` 규정이 셋**(스케일 없음 · rotateY 프리뷰 제거 · 크로스페이드 200ms). '
        + '13b 는 **180ms** 였다. **두 화면의 값이 다르다** — 의도인지 전사 오차인지 확인하고 **한 값으로 굳히거나 사유를 적는다**.'
        + ' — **확인 완료(지시 0003 §2) = 둘 다 유지.** 근거 = **값이 붙은 대상이 다르다** — `13b` 는 **한 장**(180ms), `13g` 는 **두 장 동시**(200ms)이고 컴프가 「두 장 동시」를 **값과 같은 구절에** 묶었다. 전사 오차라면 **같은 대상에 다른 값**이 붙었어야 한다. ⚠️ **왜 더 긴지의 이유는 컴프에 없다** — 대상 차이만 있다.'
        + ' — ★★**판정 정정(지시 0012 조건 4) = `180ms` 로 통일.** `0003`·`0004` 에서 「값이 붙은 대상이 다르다(한 장 ↔ 두 장 동시)」를 근거로 **둘 다 유지**로 닫았는데 **틀렸다.** 저자 회신 원문: **「값은 안 봤다」** — **전사이지 의도가 아니었다.** 내 논증은 **그럴듯했고 참이 아니었다**(컴프의 구절 배치에서 의도를 역추론했다). → **표 ㉒**: 문서의 **구조적 근접**(값이 같은 구절에 붙어 있음)은 **의도의 증거가 아니다** — 저자에게 물어야 안다. **값 통일 코드 반영은 컴프 도착 뒤**(지금 고치면 컴프와 어긋난 채로 남는다) · `13b` 180ms 는 그대로.' },
    ],
  },
  '13a': {
    review: '통과',
    note: '전 문장 검토(2026-08-10) — 383 라벨 · 386 헤더"오늘" · 388 h1 · 389 서브 · 401 배지"이걸로" '
      + '· 408 캡션 · 409 CTA · 412 주석. L7 제품 카피 0(라벨 "카드 덱"의 `덱`은 시안 라벨이라 제외 — '
      + '제품 문자열로 옮기면 comp-deck WARN) · §5 0 · 주어 1인칭(self) · %/적중/감시 톤 0. '
      + '캡션 "셋 다 같은 뒷면이에요"는 **미신 차단용 정직 서술**로 통과 — R1 W2 반려①("메커니즘 노출")과 '
      + '다르다(그건 내부 산식, 이건 사용자가 통제하는 입력의 서술)',
    conflicts: [
      { closed: true, note: '① **스킵 컨트롤 부재** — 상단 `‹`는 홈 이탈이지 "리추얼 없이 결과 보기"가 '
        + '아니다. 리추얼 계약 ③(스킵 항상 가능) 직접 위반 + flow-qa 막다른 길. ★같은 컴프의 13e 는 스킵을 '
        + '"동일 폭·동일 높이급 아웃라인 버튼"으로 명시(519행) — **두 아트보드의 규율이 갈린다**'
        + ' — **판정(W3) = 스킵 추가.** 13e 규율(동일 폭 아웃라인)을 정본으로 삼는다 — 두 아트보드가 갈릴 때는 **계약과 맞는 쪽**이 이긴다(계약 ③ 스킵 항상 가능). `ritual.skip` "카드 없이 오늘 보기" → `#/today`. 컴프에 없는 요소라 **의도된 델타**로 등재.' },
      { closed: true, note: '② **3택 충돌 = 죽은 컨트롤**(계약 ①). 독립 salt 3픽이면 **13.55%** 확률로 '
        + '최소 2장이 같은 카드(96 birth × 365일 = 35,040 person-day 실측 · 이론 13.22%), **0.23%** 는 '
        + '3장 전부 동일 → 7.4일에 한 번 반증 테스트가 실패한다. **사양: 비복원 추출**(덱 셔플 후 앞 3장) — '
        + '그래야 컴프 캡션 "고른 순서만 오늘의 것이 돼요"가 문자 그대로 참이 된다'
        + ' — **판정(W3) = 비복원 채택.** `web/ritualDeck.js drawDeck` (Fisher-Yates 후 앞 3장) → 중복 **원리적 0**. 전수 검증 840 person-day 중복 0 · 같은 대상에 독립 salt 를 넣으면 14.29% 가 나온다(워크오더 실측 13.55% 는 35,040 대상 · 이론 13.22% — **대상이 다르면 수가 다르다**).' },
      { closed: true, note: '③ **선택 2탭 + 진입 모듈 칩 중복** — 계약 ④(3~5초·표면당 1개). '
        + '`web/app.js:2566` mountTodayEntry 가 이미 contextBlock(칩)을 그린다 → 카드 날에 선택이 2회'
        + ' — **판정(W3) = 별도 라우트 `#/ritual`.** 1d 진입 모듈과 같은 표면에 뜨지 않아 계약 ④(표면당 선택 1개)를 지킨다. 흐름 전체로는 탭이 2회지만 **한 표면에 2개가 아니다.**' },
    ],
  },
  '13b': {
    review: '통과',
    note: '전 문장 검토(2026-08-10) — 417 라벨 · 421 "오늘의 한 장" · 423 카드명 · 426 h1 · 427 본문 '
      + '· 430 "이 카드 저장" · 431 "이어서 보기" · 436~437 reduced-motion 블록 · 439 주석. '
      + 'L7 0 · §5 0 · 주어 self. reduced-motion 을 컴프가 명시(3D 플립 없음·180ms 크로스페이드·'
      + '부상→보더색·텍스트 즉시) → design.md §7.5 A5 정합. **부수 공백: 정/역 표기 없음** '
      + '(배포 fold 는 표기 — 카드 이름 셀이 22 vs 44 로 갈린다)',
    conflicts: [
      { closed: true, note: '① ★**카드가 둘**. 1d 는 이미 결정론 타로를 그린다 — `web/app.js:1405` '
        + 'drawTarot(birth,date) · `1457` tarotFoldCard(genericTodayFold). 리추얼 salt 는 '
        + '`ritual:tarot:pick{n}`(설계 §3)이라 **다른 스트림 → 같은 날 다른 카드**. 13d 충돌②와 동형이고 '
        + '상대가 **이미 배포된 표면**인 것까지 같다. 권고 = fold 를 리추얼 결과로 **대체**(A1급 변동 · D-4 수용)'
        + ' — **판정(W3) = fold 를 리추얼 픽으로 대체**(권고 채택). 단 **뽑은 날만** — 안 뽑은 날은 종전 `drawTarot(birth,date)` 그대로라 뽑기 전 사용자에게는 렌더 바이트 동일. `ritualFoldCard()`.' },
      { closed: true, note: '② **어휘 이원화** — 컴프 "오늘의 한 장" ↔ 배포 today.tarot="오늘의 타로". '
        + 'today.moreSub·today.foldNote 에도 "타로". 리추얼 v1.4 §2 비주얼 가드(타로 어휘=각주 층)와 '
        + '13d 490행 주석("타로 대신 카드")에 배포 카피가 안 맞는다. **결정이 아니라 카피 정합 작업**'
        + ' — **판정(W3) = 제목 층은 「오늘의 한 장」**(`ritual.oneCard`). fold 대체 카드의 eyebrow 도 같은 키를 쓴다 → 두 표면이 한 어휘. `today.tarot` 은 **폴백 경로 전속**으로 남는다(타로를 실제로 그리는 자리).' },
      { closed: true, note: '③ ★**히어로 저자가 둘**. 13b h1 이 결과 히어로면 R1(13d) 리드 엔진 히어로와 '
        + '같은 자리를 다툰다. 카드 픽이 히어로를 바꾸는데 13d 이유 줄은 "별자리가 먼저 말을 걸었어요"라고 '
        + '말한다 → **거짓 인과**. R1 이 "카드=보류(계약 충돌)"로 닫은 문이 **뒷문으로 열린다**'
        + '(REASON_SOURCES 10종에 tarot 없음 = 누락이 아니라 결정 · `web/reasonSource.js:31`). '
        + '권고 = 13b 를 **별도 화면**으로(13a→13b→"이어서 보기"→1d)'
        + ' — **판정(W3) = 별도 화면**(권고 채택). `13a → 13b → "이어서 보기" → #/today`. 1d 히어로는 리드 엔진 것으로 **그대로 둔다** — REASON_SOURCES 10종에 tarot 이 없는 것은 결정이므로 뒷문을 열지 않는다.' },
      { closed: true, note: '④ **"이 카드 저장"** — 저장소·정책·어휘 미정. 제품에서 "저장"은 사람 저장'
        + '(불변 #5)이고 R5 Micro Reflection(앵커 1탭 → lumi:journal)이 기억 저장의 정본이다 → '
        + 'R2 에서 만들면 기억 저장 컨트롤이 둘. 권고 = **R5 이관** + data-comp-pending'
        + ' — **판정(W3) = R5 이관**(권고 채택). 이 화면은 **CTA 1개**로 렌더한다. 기억 저장 정본은 `lumi:journal` 앵커다 — 여기서 만들면 컨트롤이 둘이 된다. **의도된 델타**로 등재.' },
      { closed: true, note: '⑤ "이어서 보기" 목적지 미정 — 미정의 시 flow-qa 무반응 탭/막다른 길'
        + ' — **판정(W3) = `#/today`.** 팩 404·예외도 같은 곳으로 되돌린다(막다른 길 0).' },
    ],
  },
  '13c': {
    review: '통과',
    note: '전 문장 검토(2026-08-10) — 444 라벨 · 453 h1"오늘은 이미 뽑았어요" · 454 시각 2줄 · '
      + '457 배지"오늘" · 458 카드명+"내일 아침 6시에 새 카드가 열려요" · 460 CTA · 461 각주"6:00부터" '
      + '· 464 주석. L7 0(**07-28 의 "새 덱이 열려요"가 이미 "카드"로 교정됨** — comp-deck 선제 등록이 '
      + '실효를 봤다) · §5 0 · 주어 self. "차단 문구가 아니라 이미 있다는 안내 톤 · 재시도 버튼 자체 제거"'
      + '(주석)는 v7 CW-A "설명 없는 비활성 = 막다른 길" 규율과 정합. setRitual 의 덮어쓰기 금지는 **기구현**',
    conflicts: [
      { closed: false, note: '⑤ ⚠️**`vi` 처리방침에 한국어 2셀이 지금 나가고 있다**(지시 0012 조건 8 · **고치지 않는다**). '
        + '`renderPrivacyBody` → `getLanguage()` → `loadLegalPack(vi)` 이고 설정에 `setLanguage` 스위치가 산다 → '
        + '`content/vi/legal.json` `privacy.sections` **8개 중 2개**가 한국어다. '
        + '★**만료 조건 = 사건**(「없는 날짜에 건 만료는 만료가 아니다」): **① 다음 legal 회차** 또는 '
        + '**② `vi` 로케일을 사용자에게 알리는 첫 배포**, **둘 중 먼저 오는 것.** '
        + '`13c④` 선례대로 **매트릭스에 상시 노출**한다 — 「보인다」와 「닫힌다」는 다르다. R3 웨이브 밖이라 이번에 안 고친다.' },

      { closed: true, note: '① ★**자정 ↔ 06:00**. 동결 문서 계약 ②는 "`lumi:ritual` 로컬·**자정 무효**"'
        + '(v1.4 L2 · 워크오더 12행)이고 코드도 자정(todayStr() date 키)인데, 컴프는 "내일 아침 6시에 새 카드"'
        + '·"다시 뽑기는 내일 아침 6:00부터"라고 **두 번** 말한다. 06:00 채택 시 **리추얼 날짜 ≠ 엔진 날짜** → '
        + '00:00~06:00 창에서 카드와 오늘 결과가 다른 날을 가리키고 하네스 상태 변수 +1. '
        + '권고 = **자정 유지 · 컴프 카피 2줄 회신 요청**'
        + ' — **판정 = 자정 유지 · 컴프 카피 2줄 회신 요청**(권고 채택). 06:00 을 받으면 리추얼 날짜 ≠ 엔진 날짜가 되어 하네스 상태 변수가 는다.' },
      { closed: true, note: '② **픽 시각 표시**("오늘 아침 8시 12분") — 재현성 하네스 상태 변수 +1. '
        + 'harness-clock.mjs 는 **날짜만** 고정한다(비결정 소스 #18 도 date 키까지). ritualStore.setRitual '
        + '의 `at` 은 현재 date 를 넣는다(시각 없음). 권고 = 미표시("오늘 고른 카드예요")'
        + ' — **판정 = 미표시**(권고 채택). setRitual 의 at 은 date 만 담는다 — 하네스 상태 변수를 안 늘린다.' },
      { closed: true, note: '③ "오늘 카드 다시 보기" primary 의 **목적지 없음** — 이 화면이 이미 카드 이름을 '
        + '보여준다. 13b 로 이동하지 않으면 flow-qa 무반응 탭'
        + ' — **판정 = `#/ritual` 재진입**. 뽑은 날은 13b 를 바로 그리도록 W3 에서 이미 배선했다 — 13c 구현 시 이 경로를 쓴다.' },
      { closed: true, note: '④ **기기 초기화·타기기 = 같은 날 다른 카드**(재선택 가능 · 익명·무로그인이라 '
        + '서버 복원 0). R0 legal 1줄은 "이 기기에만 저장"까지고 §D P0 A2 계열도 "이전되지 않는다"까지다 — '
        + '**"같은 날 결과가 달라진다"는 미고지**. CLAUDE.md 불변 #3 anonId 각주와 같은 형태의 기지 부채'
        + ' — **판정 = 고지 부채로 확정**(불변 #3 anonId 각주와 같은 형태). legal 1줄 필요 — R0 legal 과 같은 회차. **지금 고치지 않는다.**'
        + ' — **닫힘(2026-08-11)**: 만료를 「없는 날짜」(R0 legal 회차 = 일정에 부재)가 아니라 **사건**(`#/ritual` 진입점 커밋)에 결박했고, 그 사건이 같은 날 일어나 `legal.json` §4 에 1줄이 함께 나갔다(`_versions.legal` ko/vi 3).' },
    ],
  },
  '13e': {
    review: '통과',
    note: '전 문장 검토(2026-08-10) — 495 라벨 · 498 h1"오늘 궁금한 건?" · 499 서브 · 503~505 선택지 3 '
      + '· 508 CTA · 509 스킵 · 515 "읽는 중이에요" · 519 주석 3조각. L7 0 · §5 0 · 주어 self · '
      + 'h1 3초 통과. **스킵 설계는 모범**(동일 위계 아웃라인 버튼 + "건너뛰기" 어휘 회피 · 계약 ③) · '
      + 'reduced-motion 명시. ⚠️스코프: 1d 와 회사 3b 는 같은 renderToday(`#/today?s=work`)이고 8e 는 '
      + '이미 focus 칩을 갖는다(app.js:2519 주석 "이중 칩 금지") → 스테이지가 ?s=work 로 새면 계약 ④ 위반',
    conflicts: [
      { closed: true, note: '① ★**3번째 선택지 "그냥 오늘 하루 전체" ≡ 스킵** → 죽은 컨트롤(계약 ①·§I-2). '
        + '배포 칩은 meet→party·alone→bored·busy→work(`web/context.js:40-44`)뿐이라 "하루 전체"에 줄 토큰이 '
        + '없다. 5토큰 **밖** 토큰 = SITUATION_WEIGHT 가중 0(또 죽음) · bored 매핑 = 라벨 거짓. '
        + '권고 = **삭제(2택)** · 디자인 회신 요청'
        + ' — **판정 = 삭제(2택) · 디자인 회신 요청**(권고 채택). 5토큰 밖 토큰은 가중 0 이라 어디로 매핑해도 죽거나 거짓말이 된다.' },
      { closed: true, note: '② ★**칩 표면이 셋이 된다**. 1d 는 이미 두 곳 — 진입 모듈 8b contextBlock'
        + '(`app.js:2566-2578`) + 결과 후 contextSwitchBlock(`app.js:2510`·정의 2529). 동결 문서 L2 표는 '
        + '"결과 뒤 구석 칩을 결과 직전 스테이지로" **재배치**라 적었지 추가가 아니다. 13d 충돌② 동형. '
        + '권고 = 13e 를 **진입 8b 칩의 승격**으로 구현하고 After Context 존치(표면 2곳 · 신규 3번째 금지)'
        + ' — **판정 = 진입 8b 칩의 승격**(권고 채택). 신규 3번째 표면 금지 · After Context 존치.' },
      { closed: true, note: '③ ★**계약 ②(하루 고정·재선택 불가) ↔ 배포된 After Context(무제한 재선택)**. '
        + 'changeContext() 는 토스트 discovery.context.changed 후 재계산한다. 계약 ②를 문자 그대로 적용하면 '
        + '배포 기능이 죽고, 예외로 두면 "전 표면 공통"이 거짓이 된다. 권고 = **카드 전속으로 좁힘** — '
        + '계약 ② 근거가 "3장을 다 뒤집어보면 리추얼이 죽는다" = **숨은 정보** 논리라 질문 칩엔 적용되지 '
        + '않는다. **동결 문서에 각주로 등재**(임의 해석이 아니게)'
        + ' — **판정 = 카드 전속으로 좁힘 + 동결 문서 각주 등재**(권고 채택). 계약 ② 의 근거가 **숨은 정보**라 질문 칩에는 그 근거가 없다.' },
      { closed: true, note: '④ **카피 과소 서술** — "고르면 그 쪽 이야기를 조금 더 자세히 해요". 실제로는 '
        + 'P10 이후 상황이 시드 salt + 도메인 가중이라 종합점수·전 도메인·문장이 **전부** 갈린다. '
        + '사용자는 *추가 상세*를 기대하는데 *다른 결과*가 온다'
        + ' — **판정 = 카피 교체 회신 요청.** 상황은 종합점수·전 도메인·문장을 **전부** 가른다. *추가 상세*를 기대하게 하고 *다른 결과*를 주면 카피 결함이다.' },
      { closed: true, note: '⑤ **라벨 형식 전환** — 배포 = 상태문("사람을 많이 만나요"), 컴프 = 질문문'
        + '("사람 사이에서 오늘 어떨까"). ②와 짝 — 두 표면을 다 남기면 한 흐름에 두 형식이 공존'
        + ' — **판정 정정(2026-08-11 · 컴프 실측) = 질문문 채택.** 앞서 「상태문 하나로」라 적었는데 **컴프가 마스터**이고 컴프는 질문문(`사람 사이에서 오늘 어떨까`)에 h1 도 `오늘 궁금한 건?` 이다. ②의 **승격**이라 두 형식이 공존하지 않으므로 ⑤ 는 ②의 귀결로 닫힌다.' },
      { closed: true, note: '⑥ **"읽는 중이에요" 펄스 = 인위적 지연**. 계산은 0.1ms 급이다. 지연을 넣으면 '
        + 'EEL Silence(App Talking ↓) 경계 + Playwright 재현 창에 타이밍 변수 +1. 권고 = 지연 없이 '
        + '전환 프레임 1회 표시만'
        + ' — **판정 = 지연 없음**(권고 채택). 전환 프레임 1회만.' },
    ],
  },
};

/** 웨이브 → 아트보드. 웨이브 착수 전 이 목록이 전부 '미검토'가 아니어야 한다. */
export const WAVE_ARTBOARDS = {
  R1: ['13d'],
  R2: ['13a', '13b', '13c', '13e'],
  R3: ['13f', '13g'],
  R4: ['14a', '14b', '14c', '14f', '14g'],
  R5: ['13h', '13i'],
  R6: ['13j', '13k', '14h', '14d', '14e', '14i', '14j'],
};

/** 웨이브 착수 게이트 — 미검토가 하나라도 있으면 사유를 돌려준다(호출부가 FAIL 처리). */
export function waveReviewGate(wave, rows) {
  const arts = WAVE_ARTBOARDS[wave];
  if (!arts) return [`알 수 없는 웨이브: ${wave}`];
  const by = new Map(rows.map((r) => [r.art, r]));
  return arts
    .filter((a) => !REVIEW_PASSING.includes((by.get(a) || {}).review))
    .map((a) => `${wave} 착수 불가 — \`${a}\` 계약 검토가 '${(by.get(a) || {}).review}'다`
      + ` — **'통과' 계열만 착수 가능**(이력 '해소'는 게이트를 열지 않는다 · 전 문장을 읽어라)`);
}

/**
 * ★ 임계는 **측정값**이지 짐작이 아니다(2026-08-05 실측).
 *   미구현 19개의 i18n 라벨 일치 최대치 = **2**(`14e` 홈·오늘의 나 / `14h` 호스트·소 — 크롬 단어 충돌).
 *   그래서 3 이상이면 "선언은 미구현인데 제품이 그 문구를 그리고 있다" = 선언이 썩은 것으로 본다.
 *   근거: 불변 #2(노출 문자열 100% `t()` 경유) → 구현되면 그 화면 고유 문구가 i18n 에 들어온다.
 *   맹점: 문구가 **콘텐츠 팩**으로만 들어가면 이 축에 안 잡힌다(11b·11d·12a 가 실제로 그렇다).
 *         그래서 반대 방향(미이식인데 증거 0)은 FAIL 로 두지 않고 표에 수치로 남긴다.
 */
export const E_EVIDENCE_MAX = 2;

/** i18n 값 → 존재 여부(라벨 판정용). */
function i18nValues() {
  const set = new Set();
  const walk = (o) => { for (const v of Object.values(o || {})) { if (typeof v === 'string') set.add(v); else if (v && typeof v === 'object') walk(v); } };
  walk(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')));
  return set;
}

/** 제품 소스 전량(미러·테스트 제외) — 증거 축의 관측 범위. */
function productSources() {
  const dirs = ['screens', 'ui', 'ui/feedback'];
  const out = ['web/app.js', 'web/join.js', 'web/boardView.js'];
  for (const d of dirs) {
    const p = join(ROOT, 'web', d);
    if (!existsSync(p)) continue;
    for (const f of readdirSync(p)) {
      if (f.endsWith('.js') && !f.includes('.static.') && !f.includes('.test.')) out.push(`web/${d}/${f}`);
    }
  }
  for (const f of readdirSync(join(ROOT, 'web'))) {
    if (f.endsWith('.js') && !f.includes('.test.') && !out.includes(`web/${f}`)) out.push(`web/${f}`);
  }
  return out.filter((p) => existsSync(join(ROOT, p)));
}

/** 아트보드 안의 서로 다른 한글 텍스트. */
function textsOf(html) {
  const out = new Set();
  for (const m of html.matchAll(/>([^<>]*[가-힣][^<>]*)</g)) { const t = m[1].trim(); if (t) out.add(t); }
  return [...out];
}

/** 그 아트보드의 바인드 모듈 — 매니페스트 bind 앵커의 최빈 `src`, 없으면 규약 경로. */
function bindOf(art, mirrorPath) {
  const binds = BLOCKS.filter((b) => appliesTo(b, art) && b.owner === 'bind');
  if (!binds.length) return null;
  const tally = new Map();
  for (const b of binds) {
    const p = b.src || mirrorPath.replace('.static.js', '.js');
    tally.set(p, (tally.get(p) || 0) + 1);
  }
  return [...tally].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * @param {string} live 라이브 컴프 HTML
 * @param {typeof ART_STATUS} statusList 상태 선언 — 기본값은 등재본. 뮤테이션 테스트가 갈아끼운다.
 */
export function matrix(live, statusList = ART_STATUS) {
  const ids = artboardIds(live);   // 문법은 comp-mirror-diff 가 단일 정의(8c2 실사고)
  const values = i18nValues();
  const bodies = productSources().map((p) => readFileSync(join(ROOT, p), 'utf8'));
  const byArt = new Map(statusList.map((s) => [s.art, s]));
  const rows = [];
  const fails = [];

  for (const art of ids) {
    let texts = [], labels = [], hits = [];
    try {
      const html = extractArtboard(live, art);
      texts = textsOf(html);
      labels = texts.filter((t) => values.has(t));
      hits = labels.filter((t) => bodies.some((b) => renders(b, t)));
    } catch (e) {
      // 프레임을 못 찾으면 **조용히 0 으로 세지 않는다** — 측정 불가를 측정값으로 쓰면 안 된다.
      fails.push(`${art} 아트보드 추출 실패: ${e.message}`);
    }
    const mirror = ART_MIRROR[art] || '';
    const decl = byArt.get(art);
    if (mirror && decl) fails.push(`${art} 이중 선언 — 미러가 있는데 ART_STATUS 에도 있다`);
    if (!mirror && !decl) {
      // ★ 이 게이트의 존재 이유. 라이브에 새 아트보드가 오면 **여기서 즉시 보인다.**
      fails.push(`${art} 미등재 — 라이브에 있는데 미러도 ART_STATUS 선언도 없다(신규 도착? → E버킷 분류 필요)`);
    }
    const status = mirror ? '구현됨' : (decl ? decl.status : '미등재');
    const impl = mirror ? bindOf(art, mirror) : (decl ? decl.impl : '');
    if (decl) {
      if (decl.status === '미구현') {
        if (decl.impl) fails.push(`${art} 선언 모순 — '미구현'인데 impl 이 있다(${decl.impl})`);
        if (hits.length > E_EVIDENCE_MAX) {
          fails.push(`${art} 선언 부패 — '미구현'인데 제품이 이 아트보드 문구 ${hits.length}건을 그린다`
            + `(상한 ${E_EVIDENCE_MAX}) → 구현이 끝난 것이면 상태를 갱신해라`);
        }
      } else if (!decl.impl) fails.push(`${art} '${decl.status}' 선언인데 impl 경로가 비었다`);
      else if (!existsSync(join(ROOT, decl.impl))) fails.push(`${art} impl 경로 부재: ${decl.impl}`);
    }
    if (mirror && !existsSync(join(ROOT, mirror))) fails.push(`${art} 미러 파일 부재: ${mirror}`);
    if (mirror && impl && !existsSync(join(ROOT, impl))) fails.push(`${art} 바인드 경로 부재: ${impl}`);
    rows.push({
      art, mirror, bind: impl || '', status,
      anchors: BLOCKS.filter((b) => appliesTo(b, art)).length,
      texts: texts.length, labels: labels.length, hits: hits.length,
      note: decl ? decl.note : '',
      arrived: decl && decl.arrived ? decl.arrived : '',
      review: (ART_REVIEW[art] || {}).review || '미검토',
      reviewNote: (ART_REVIEW[art] || {}).note || '',
      conflicts: (ART_REVIEW[art] || {}).conflicts || [],
    });
  }

  // ── 항등: 배지 수 = span id 수 = 문법 일치 수 (8c2 재발 방지 · 방향까지 낸다) ──
  for (const p of badgeIdentity(live).problems) fails.push(`아트보드 수집 항등 깨짐 — ${p}`);

  // ── 반대 방향 — 아트보드 없는 미러(한 방향만 갖추면 이쪽이 안 보인다) ──
  const mapped = new Set(Object.values(ART_MIRROR));
  for (const f of readdirSync(join(ROOT, 'web', 'screens'))) {
    if (!f.endsWith('.static.js')) continue;
    const p = `web/screens/${f}`;
    if (!mapped.has(p)) fails.push(`고아 미러 — ${p} 에 대응하는 아트보드 선언이 없다(ART_MIRROR 미등재)`);
  }
  // ART_MIRROR 가 라이브에 없는 아트보드를 가리키는 경우(아트보드가 사라졌다).
  const liveSet = new Set(ids);
  for (const art of Object.keys(ART_MIRROR)) {
    if (!liveSet.has(art)) fails.push(`${art} — ART_MIRROR 가 가리키는 아트보드가 라이브에 없다(재임포트로 사라짐?)`);
  }
  // ── 계약 검토 축: 선언이 실재 아트보드를 가리키는가 · 값이 목록 안인가 ──
  const liveArts = new Set(ids);
  for (const [art, d] of Object.entries(ART_REVIEW)) {
    if (!liveArts.has(art)) fails.push(`계약 검토 선언 — \`${art}\` 가 라이브에 없다`);
    if (!REVIEWS.includes(d.review)) fails.push(`계약 검토 선언 — \`${art}\` 의 값 '${d.review}' 는 목록 외 (${REVIEWS.join('/')})`);
  }
  return { rows, fails };
}

export function counts(rows) {
  const c = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  c['미등재'] = 0;
  for (const r of rows) c[r.status] = (c[r.status] || 0) + 1;
  return c;
}

/**
 * 계약 검토 축 집계 — 검토 상태 합은 rows.length 와 같아야 한다(항등).
 * ★ 이력(conflicts)은 **검토 상태와 직교**하므로 이 합에 넣지 않는다 — 넣으면 다시 섞인다.
 */
export function reviewCounts(rows) {
  const c = Object.fromEntries(REVIEWS.map((s) => [s, 0]));
  for (const r of rows) c[r.review] = (c[r.review] || 0) + 1;
  return c;
}

/** 충돌 **이력** 집계(직교 축) — 총 N · 닫힘 M · 열림 N−M. 게이트에 영향 없음. */
export function conflictCounts(rows) {
  let total = 0, closed = 0;
  for (const r of rows) for (const k of (r.conflicts || [])) { total += 1; if (k.closed) closed += 1; }
  return { total, closed, open: total - closed };
}

const ORDER = (a, b) => {
  const n = (s) => [parseInt(s, 10), s.slice(String(parseInt(s, 10)).length)];
  const [an, al] = n(a.art), [bn, bl] = n(b.art);
  return an - bn || al.localeCompare(bl);
};

function render(rows, c, fails, live, rc, cc) {
  const total = rows.length;
  const lines = [
    '# 컴프 커버리지 매트릭스 — 아트보드 → 구현 (기계 산출)',
    '',
    '> ⚠️ **생성물이다.** 손으로 쓴 내용은 다음 생성 때 지워진다.',
    '> 갱신: `node tools/comp-coverage-matrix.mjs --write` · 상태 선언은 `tools/comp-coverage-matrix.mjs` 의 `ART_STATUS`.',
    '> 사고·판정 기록은 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에.',
    '',
    '> **방향이 반대인 표가 하나 더 있다** — `lumi-comp-mirror-map.md`(미러 → 아트보드).',
    '> 한 방향만으로는 "미러 없는 아트보드"와 "아트보드 없는 미러"가 각각 한쪽에서만 보인다. 둘 다 둔다.',
    '',
    `**아트보드 ${total}개** — 구현됨 ${c['구현됨']} · 미이식 ${c['미이식']} · **미구현(E버킷) ${c['미구현']}**`
      + ` · superseded ${c['superseded']} · 비화면 ${c['비화면']}`,
    '',
    `**계약 검토** — 미검토 ${rc['미검토']} · 통과 ${rc['통과']} · **통과(테스트 고정) ${rc['통과(테스트 고정)']}** · **충돌 ${rc['충돌']}**`
      + ` · 합 ${REVIEWS.reduce((n, k) => n + rc[k], 0)}/${total}`
      + `  ·  **충돌 이력**(직교 축) 총 ${cc.total} · 닫힘 ${cc.closed} · **열림 ${cc.open}**`,
    '',
    '> **구현 상태와 다른 축이다** — 구현 상태는 "만들었나", 계약 검토는 "만들어도 되나"를 묻는다.',
    '> 기본값은 `미검토`이고 **이미 구현된 것도 예외가 아니다**(검토를 거친 적이 없다).',
    '> 웨이브 착수 전 그 웨이브 아트보드가 `미검토`면 FAIL — `node tools/comp-coverage-matrix.mjs --wave R2`.',
    '',
    '`증거` =이 아트보드의 한글 텍스트 중 i18n 값과 일치하는 것(라벨) / 그중 제품 소스가 실제로 그리는 것.',
    '**분류 근거가 아니다** — 흔한 크롬 단어가 충돌해 미구현 아트보드도 1~2건이 뜬다(실측 최대 2).',
    '선언 부패 감지에만 쓴다(미구현인데 3건 이상 → FAIL).',
    '',
    '| 아트보드 | 상태 | 도착 | 계약 검토 | 미러 | 바인드/구현 | 앵커 | 증거(일치/라벨/텍스트) | 비고 |',
    '|---|---|---|---|---|---|---|---|---|',
    ...[...rows].sort(ORDER).map((r) => `| \`${r.art}\` | ${r.status === '미구현' ? '**미구현(E)**' : r.status} `
      + `| ${r.arrived || '—'} `
      + `| ${r.review === '충돌' ? '**충돌**' : r.review} `
      + `| ${r.mirror ? `\`${r.mirror.replace('web/screens/', '')}\`` : '—'} `
      + `| ${r.bind ? `\`${r.bind.replace('web/', '')}\`` : '—'} | ${r.anchors || '—'} `
      + `| ${r.hits}/${r.labels}/${r.texts} | ${r.note || '—'} |`),
    '',
    fails.length ? `**${fails.length} FAIL**\n\n${fails.map((f) => `- ${f}`).join('\n')}` : '**FAIL 0.**',
    '',
    // 관측 창은 **바이트로** 적는다 — 라이브(MCP `list_files`)가 바이트로 크기를 보고하므로
    // 같은 단위여야 "스냅샷이 라이브와 같은가"를 눈으로 대조할 수 있다(chars 로 적으면 못 댄다).
    `> 관측 창: 라이브 스냅샷 \`_comp-import/live-Yeona-Redesign.dc.html\` · **${Buffer.byteLength(live, 'utf8').toLocaleString('en-US')} B** · 아트보드 ${rows.length}.`,
    '> 라이브가 갱신되면 재임포트 후 이 표를 다시 생성해야 한다 — 스냅샷 밖의 신규 아트보드는 이 표에도 없다.',
    '',
  ];
  return lines.join('\n');
}

if (isMain(import.meta.url)) {
  const live = readFileSync(LIVE, 'utf8');
  const { rows, fails } = matrix(live);
  const c = counts(rows);
  if (process.argv[2] === '--write') {
    const dest = join(ROOT, '.Lumi_doc', 'lumi-comp-coverage-matrix.md');
    writeFileSync(dest, render(rows, c, fails, live, reviewCounts(rows), conflictCounts(rows)), 'utf8');
    console.log(`매트릭스 기록 → ${dest} (${rows.length} 아트보드)`);
  } else {
    for (const r of [...rows].sort(ORDER)) {
      console.log(`  ${r.art.padEnd(4)} ${r.status.padEnd(11)} ${(r.mirror.replace('web/screens/', '') || '—').padEnd(29)}`
        + ` ${(r.bind.replace('web/', '') || '—').padEnd(26)} 증거 ${String(r.hits).padStart(2)}/${String(r.labels).padStart(2)}/${String(r.texts).padStart(2)}`);
    }
  }
  const rc = reviewCounts(rows);
  const wi = process.argv.indexOf('--wave');
  const waveArg = (process.argv.find((a) => a.startsWith('--wave=')) || '').split('=')[1]
    || (wi >= 0 ? process.argv[wi + 1] : '');
  if (waveArg) for (const f of waveReviewGate(waveArg, rows)) fails.push(f);
  const cc = conflictCounts(rows);
  console.log(`
계약 검토 — 미검토 ${rc['미검토']} · 통과 ${rc['통과']} · **통과(테스트 고정) ${rc['통과(테스트 고정)']}** · 충돌 ${rc['충돌']}`
    + ` · 합 ${REVIEWS.reduce((n, k) => n + rc[k], 0)}/${rows.length}`
    + ` · 충돌이력 총 ${cc.total}/닫힘 ${cc.closed}/열림 ${cc.open}(직교)`
    + (waveArg ? ` · 웨이브 게이트 ${waveArg}` : ' · (웨이브 게이트 미실행 — `--wave R2`)'));
  console.log(`아트보드 ${rows.length} — 구현됨 ${c['구현됨']} · 미이식 ${c['미이식']} · 미구현(E버킷) ${c['미구현']}`
    + ` · superseded ${c['superseded']} · 비화면 ${c['비화면']}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  console.log(fails.length ? `\n${fails.length} FAIL` : '\n통과 — 미등재 0');
  process.exit(fails.length ? 1 : 0);
}
