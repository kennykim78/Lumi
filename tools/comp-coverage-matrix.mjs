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
  { art: '13a', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R2 오늘 리추얼 — 카드 덱' },
  { art: '13b', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R2 — 플립 → 결과' },
  { art: '13c', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R2 — 재방문 · 재선택 불가' },
  { art: '13e', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R2 — 질문 칩 + 건너뛰기' },
  { art: '13f', status: '미구현', impl: '', arrived: '2026-07-28', note: 'R3 카테고리 리추얼 — 두 사람의 카드 · 대기' },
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

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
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
