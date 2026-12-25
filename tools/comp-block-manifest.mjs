/**
 * 컴프 블록 소유 매니페스트 — **소스 데이터**(생성물 아님 · 손으로 관리).
 *
 * 서술·사유·사고 기록은 여기 두지 않는다 → `.Lumi_doc/lumi-comp-extraction-incidents.md`.
 * (생성물과 손기록을 한 파일에 뒀다가 생성기가 덮어쓴 적이 있다. 여긴 그 반대 실수를 막는다 —
 *  이 파일은 기계가 읽는 데이터라 산문이 섞이면 안 된다.)
 *
 * 왜 필요한가 — 미러를 컴프 **전체**로 두면(결정 A) 컴프 신선도 축은 살지만, 화면 본문을
 * `app.js` 가 그리는 계열(6d bodySlot · 1d fold)에서 미러↔바인드 대조가 구조적으로 깨진다.
 * 그래서 대조를 버리는 대신 **소유를 데이터로 명시해 스코프**한다.
 *
 * owner — **단일 답만 허용한다.** `bind+app` 같은 복합은 두지 않는다:
 *   "둘 다 관여함"은 "모른다"의 다른 이름이고, 이 파일이 존재하는 이유가
 *   "누가 그리는가"에 단일 답을 주는 것이다. 복합을 허용하면 그 답이 사라진다.
 *   같은 이유로 `labelOwner`·`captionOwner` 같은 **특수 필드도 만들지 않는다** — 하나 만들면
 *   다음이 생긴다. 입도가 모자라면 필드를 늘리는 게 아니라 **앵커를 하나 더 둔다.**
 *
 *   'bind'    **모듈이 그린다** → 미러↔바인드 대조 대상.
 *             ★ 모듈이 `web/screens/` **밖에 있어도 bind 다**(`web/ui/ReportView.js`·`web/boardView.js`).
 *               owner 는 "어디 사는가"가 아니라 "누가 그리는가"다. 위치는 `src` 로 지목한다.
 *               `src` 옵션이 존재하는 이유가 이것이다 — 안 적어두면 `web/ui/*` 를 만날 때마다 다시 고민한다.
 *   'app'     `web/app.js` 가 **직접** 그린다 → 대조 제외(누가 그리는지는 기록으로 남는다).
 *             app.js 가 `t()` 로 풀어 **프롭으로 넘기기만** 하면 app 이 아니다 — 노드를 만드는 쪽이 owner다.
 *   'pending' 컴프에 있으나 아직 편입 안 함 → 대조 제외 · 편입 대기열로 노출
 *
 * ★★ 이 파일은 **드리프트 검출기**이지 배선 검증기가 아니다.
 *   owner 를 현재 코드에서 도출했으므로 **지금 잘못 배선된 소유는 구조적으로 못 잡는다.**
 *   잡는 것은 이 시점 이후의 변화뿐이다. "매니페스트가 통과하니 소유가 옳다"로 읽지 마라 —
 *   그건 이 웨이브에서 여섯 번 반복된 "검사 안 함을 위반 0으로 읽는" 실패의 최신 버전이 된다.
 *   (실제로 2026-08-02 말단 규칙을 기계화하자 **선언 14건이 틀렸던 것**이 한꺼번에 드러났다.)
 *
 * ★ owner 는 **앵커 단위**다. 블록은 묶음일 뿐이고, 명시된 앵커가 있으면 그 앵커의 owner 가 이긴다.
 *   앵커가 없는 텍스트만 직전 앵커의 owner 를 따른다(묶음 폴백).
 *   앵커는 **문서 내 유일할 필요가 없다** — 찾을 수만 있으면 된다. 반복 항목은 계수에서 중복 제거한다.
 *
 * src (선택) — bind 소스 경로를 명시한다. 부재 시 `<미러>.static.js → <미러>.js` 규약을 쓴다.
 *   컴포넌트가 `web/ui/` 에 사는 경우(ConnectionBanner 등) 규약이 깨지므로 여기서 지정한다.
 * supersededBy (선택) — 구 블록을 대체한 정본 디자인 파일 경로. bind 에만 허용한다.
 *   owner/src 는 실제 렌더러 그대로다. 이 앵커 구간의 구 미러↔바인드 스타일 대조만 제외하며,
 *   미러↔컴프·앵커/렌더 커버리지는 유지한다. 새 정본의 스타일은 별도 테스트로 잠근다.
 *
 * art — 문자열 하나 · **`'*'`(전역, `except: [...]` 로 제외)** · 또는 아트보드 배열.
 *   ★ 전역 형태를 만들되 탭바에는 **안 썼다.** 재보니 탭바가 있는 아트보드는 **68개 중 6개**
 *     (7a·7b·5c·4c·4e·2a)뿐이라, `'*'` + except 로 쓰면 예외가 62개가 된다.
 *     "모든 화면에 반복되는 크롬"이라는 전제가 데이터와 달랐다 → 배열 형태를 쓴다.
 *     `'*'` 는 실제로 전 화면 공통인 것이 나올 때를 위해 남겨 둔다.
 *
 * anchor = 그 블록을 여는 **컴프 텍스트**(한글). 블록 경계는 다음 anchor 직전까지다.
 *   주석 마커를 키로 쓰지 않는 이유: 컴프에 불균일하다(1d 14개 · 3c 1개 · **3a 0개**).
 *   ★앵커에 컴프 목업 값(민수·예나·86 같은 것)을 넣지 마라 — 실제 카피는 `{name}` 슬롯이라
 *     영원히 안 맞는다. 슬롯을 뺀 불변부만 쓴다(`민수와의 관계 리포트 보기` → `관계 리포트 보기`).
 *     예외는 **그 문구가 아트보드의 첫 텍스트일 때**뿐이다(2a·7a 인사말) — 앞에 둘 앵커가 없다.
 *     이때만 채워진 값을 쓰고, 도구가 i18n 템플릿(`{name}님, {day}이에요`)과 **전체 일치**로 푼다.
 *     목업이 바뀌면 ANCHOR-STALE 로 터진다(= 조용히 넘어가지 않는다는 뜻).
 */

/** @type {Array<{art:string|string[], anchor:string, owner:'bind'|'app'|'pending', src?:string, supersededBy?:string}>} */
export const BLOCKS = [
  // ── 1d 오늘 ──────────────────────────────────────────────────────────
  { art: '1d', anchor: '오늘', owner: 'bind' },
  { art: '1d', anchor: '오행 밸런스', owner: 'bind' },
  { art: '1d', anchor: '오늘 만나면 좋을 사람', owner: 'app' },
  { art: '1d', anchor: '오늘 좋은 방향과 장소', owner: 'bind' },
  { art: '1d', anchor: '가지면 좋을 생각', owner: 'bind' },
  { art: '1d', anchor: '오늘의 럭키', owner: 'app' },
  // REQ-7 — 컴프가 `COMP-PENDING … 정식 편입 대기(기본 접힘)` 라고 스스로 표시했던 블록.
  //   ★ 2026-08-06 RC6-1 반영으로 컴프가 그 표식을 지웠다(`REQ-7 · 기본 접힘` 만 남음) →
  //     `pending` 을 유지할 근거가 사라졌다. 노드를 만드는 쪽은 `app.js genericTodayFold`(L1437) 다.
  //     (`today.js` 에도 문구가 있으나 fold 를 조립·삽입하는 것은 app.js — 말단 규칙.)
  { art: '1d', anchor: '오늘의 나, 더 자세히', owner: 'app' },

  // ── 3a 친구 ──────────────────────────────────────────────────────────
  { art: '3a', anchor: '친구', owner: 'bind' },
  { art: '3a', anchor: '공유', owner: 'bind' },
  { art: '3a', anchor: '오늘 제일 웃길 사람', owner: 'bind' },
  { art: '3a', anchor: '우정 지수', owner: 'bind' },
  { art: '3a', anchor: '오늘 친구와 함께하면 좋을 것', owner: 'bind' },
  { art: '3a', anchor: '오늘의 행동', owner: 'bind' },
  { art: '3a', anchor: '저장해두면 매일 흐름을 볼 수 있어요', owner: 'bind', src: 'web/ui/SaveRowCard.js' },
  { art: '3a', anchor: '관계 리포트 보기', owner: 'app' },

  // ── 3c 소개팅 ────────────────────────────────────────────────────────
  { art: '3c', anchor: '소개팅', owner: 'bind' },
  { art: '3c', anchor: '공유', owner: 'bind' },
  { art: '3c', anchor: '오늘은 먼저', owner: 'bind' },
  { art: '3c', anchor: '오늘의 케미 점수', owner: 'bind' },
  { art: '3c', anchor: '잘 맞는 5가지', owner: 'bind' },
  { art: '3c', anchor: '첫 문장 추천', owner: 'bind' },
  { art: '3c', anchor: '오늘의 온도', owner: 'app' },
  { art: '3c', anchor: '먼저 다가가기 좋은 순간', owner: 'app' },
  { art: '3c', anchor: '저장해두면 매일 흐름을 볼 수 있어요', owner: 'bind', src: 'web/ui/SaveRowCard.js' },
  { art: '3c', anchor: '자세한 리포트 보기', owner: 'bind' },

  // ── 7b People 빈 상태 (조건부 렌더) ──────────────────────────────────
  { art: '7b', anchor: '아직 저장한 사람이 없어요', owner: 'bind' },
  { art: '7b', anchor: '공유하고 나면 여기에 사람이 쌓여요', owner: 'bind' },
  { art: '7b', anchor: '사람 추가', owner: 'bind' },

  // ── 5a 무설치 합류 폼 (별도 문서 join.html) ──────────────────────────
  { art: '5a', anchor: '모임에 합류하기', owner: 'bind' },
  { art: '5a', anchor: '참여 코드', owner: 'bind' },
  { art: '5a', anchor: '부를 이름', owner: 'bind' },
  { art: '5a', anchor: '생년월일은 케미 계산에만 쓰고, 다른 사람에겐 이름·점수만 보여요', owner: 'bind' },
  { art: '5a', anchor: '합류하기', owner: 'bind' },

  // ── 7d 연결 불안정 배너 (오버레이) ───────────────────────────────────
  // ★ 정정(2026-08-02 · 뮤테이션 귀속) — 전에는 "문구를 caller 가 주입하니 owner 는 app" 이라고
  //   적었다. 그건 **문자열의 출처**를 소유로 착각한 것이다. app.js 를 바꿔도, ConnectionBanner.js
  //   를 바꿔도 화면이 바뀐다(둘 다 실측 변함) → 말단 규칙에 따라 **노드를 만드는 쪽**이 owner다.
  { art: '7d', anchor: '연결이 불안정해요. 다시 연결을 시도하는 중이에요', owner: 'bind', src: 'web/ui/ConnectionBanner.js' },
  { art: '7d', anchor: '다시 시도', owner: 'bind', src: 'web/ui/ConnectionBanner.js' },

  // ── 탭바(전역 크롬) — 68개 중 6개 아트보드에만 있다(측정값). app.js 가 그린다.
  { art: ['7a', '7b', '5c', '4c', '4e', '2a'], anchor: '홈', owner: 'app' },
  { art: ['7a', '7b', '5c', '4c', '4e', '2a'], anchor: '사람', owner: 'app' },
  { art: ['7a', '7b', '5c', '4c', '4e', '2a'], anchor: '설정', owner: 'app' },

  // ── 목록 크롬(4c·7b 공유) · 관계 칩은 app.js 가 라벨을 넘긴다(앵커 단위 owner).
  // 빈 상태(7b)도 목록 화면의 한 상태라 **크롬은 people-list.js 소유**다 → src 로 명시.
  { art: ['4c', '7b'], anchor: '이름으로 검색', owner: 'bind', src: 'web/screens/people-list.js' },
  { art: ['4c', '7b'], anchor: '전체', owner: 'bind', src: 'web/screens/people-list.js' },
  // 관계 칩 3종 — 라벨은 app.js 가 풀지만 노드는 목록 모듈이 만든다(말단 규칙).
  //   셋 중 '친구'만 걸리고 '연인'·'회사'는 안 걸렸다 = 6d 5축과 같은 '같은 것이 갈렸다' 신호 → 셋을 함께 고친다.
  { art: ['4c', '7b'], anchor: '친구', owner: 'bind', src: 'web/screens/people-list.js' },
  { art: ['4c', '7b'], anchor: '연인', owner: 'bind', src: 'web/screens/people-list.js' },
  { art: ['4c', '7b'], anchor: '회사', owner: 'bind', src: 'web/screens/people-list.js' },

  // ── 6h report-archive.static.js
  // ★2026-09-08(`0208` 재임포트) — 컴프가 RC14 로 제품을 따라왔다: 「구매한 리포트」 → 「내 리포트」.
  //   `ANCHOR_COPY_PENDING` 에서 이 줄이 빠졌으므로 앵커를 **새 문구로 옮긴다**(부채가 닫혔다).
  { art: '6h', anchor: '내 리포트', owner: 'bind' },  // bind app
  { art: '6h', anchor: '공유', owner: 'bind' },  // bind app join
  { art: '6h', anchor: '연애', owner: 'app' },  // app join
  { art: '6h', anchor: '즐거운 관계', owner: 'pending' },  // 어디에도 없음
  { art: '6h', anchor: '이번 주 행동', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '복사', owner: 'bind', src: 'web/ui/ActionMentCard.js' },
  { art: '6h', anchor: '총평', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '이번 주·이번 달 예보', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '점수의 근거', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '대화 가이드', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '이런 말을 건네보세요', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '이런 말은 피하세요', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '6h', anchor: '더 깊이 읽기', owner: 'bind', src: 'web/ui/ReportView.js' },

  // ── 6g report-preview.static.js
  { art: '6g', anchor: '관계 리포트', owner: 'bind' },  // bind app ·2회
  { art: '6g', anchor: '두 사람의 흐름을 깊이 있게 풀어드려요', owner: 'bind' },  // bind
  { art: '6g', anchor: '리포트에 담기는 내용', owner: 'bind' },  // bind app
  { art: '6g', anchor: '우리 관계 한 줄 정의', owner: 'bind' },  // bind app
  { art: '6g', anchor: '점수는 이렇게 만들어졌어요', owner: 'bind' },  // bind app
  { art: '6g', anchor: '우리 관계 한눈에', owner: 'bind' },  // bind app
  { art: '6g', anchor: '연애·친구·일로 본 우리', owner: 'bind' },  // bind app join
  { art: '6g', anchor: '시주로 본 관계 습관', owner: 'bind' },  // bind app
  { art: '6g', anchor: '생시 정밀', owner: 'bind' },  // bind app
  { art: '6g', anchor: '열다섯 갈래로 두 사람 관계를 깊이 있게 풀어드려요', owner: 'bind' },  // bind app
  { art: '6g', anchor: '결제하면 전체 내용을 볼 수 있어요', owner: 'bind' },  // bind app
  { art: '6g', anchor: '리포트는 이 기기에 저장돼요 · 기기를 바꾸면 다시 열 수 없어요', owner: 'bind' },  // bind

  // ── 6c room-solo.static.js
  { art: '6c', anchor: '오늘 소개팅 궁합', owner: 'bind' },  // bind app
  { art: '6c', anchor: '먼저 내 케미부터 볼게요', owner: 'bind' },  // bind
  { art: '6c', anchor: '오늘 나의 케미 유형', owner: 'bind' },  // bind app
  { art: '6c', anchor: '너와 최고 케미는', owner: 'bind' },  // bind app
  { art: '6c', anchor: '정확한 결과는 상대가 생년월일을 넣으면 열려요', owner: 'bind' },  // bind
  { art: '6c', anchor: '참여 코드', owner: 'bind' },  // bind app join
  { art: '6c', anchor: '초대 링크 공유', owner: 'bind' },  // bind app
  { art: '6c', anchor: '이 링크·코드를 상대에게 보내면 함께 완성돼요', owner: 'bind' },  // bind
  { art: '6c', anchor: '상대가 들어오길 기다리는 중…', owner: 'bind' },  // bind

  // ── 6d room-unlock.static.js
  { art: '6d', anchor: '오늘 소개팅 궁합', owner: 'bind' },  // bind app
  { art: '6d', anchor: '공유', owner: 'bind' },  // bind app join
  { art: '6d', anchor: '둘의 케미가 완성됐어요!', owner: 'bind' },  // bind
  { art: '6d', anchor: '나', owner: 'bind' },  // bind app join
  { art: '6d', anchor: '잘 맞는 5가지', owner: 'bind' },  // bind
  { art: '6d', anchor: '대화·취향·에너지·가치관·거리감 다섯 갈래로 봤어요', owner: 'bind' },  // bind
  { art: '6d', anchor: '대화', owner: 'bind' },  // bind app
  { art: '6d', anchor: '취향', owner: 'bind' },  // bind app
  { art: '6d', anchor: '에너지', owner: 'bind' },  // bind app
  { art: '6d', anchor: '가치관', owner: 'bind' },  // bind app
  { art: '6d', anchor: '거리감', owner: 'bind' },  // bind app
  { art: '6d', anchor: '첫 문장 추천', owner: 'bind' },  // bind
  { art: '6d', anchor: '주말엔 보통 뭐 하면서 쉬세요?', owner: 'bind' },  // bind app
  { art: '6d', anchor: '복사', owner: 'bind' },  // bind app

  // ── 6b room-waiting.static.js
  { art: '6b', anchor: '참여 코드', owner: 'bind' },  // bind app join
  { art: '6b', anchor: '초대 링크 공유', owner: 'bind' },  // bind app
  { art: '6b', anchor: '친구에게 링크·코드·QR을 공유해 초대하세요', owner: 'bind' },  // bind app
  { art: '6b', anchor: '지금 모인 사람', owner: 'bind', supersededBy: 'tests/fixtures/design/RC39/RC39-B4-birth-roster.dc.html' },
  { art: '6b', anchor: '호스트', owner: 'bind', src: 'web/screens/join-waiting.js',supersededBy: 'tests/fixtures/design/RC39/RC39-B4-birth-roster.dc.html' },
  { art: '6b', anchor: '친한친구 모드', owner: 'bind' },  // bind app
  { art: '6b', anchor: '켜면 장난스러운 매운맛 카드가 추가돼요', owner: 'bind' },  // bind
  { art: '6b', anchor: '케미 보드 열기', owner: 'bind' },  // bind app join
  { art: '6b', anchor: '아직 안 온 친구 소환하기', owner: 'pending' },  // removed from the product (REC_BUILD_1224 B4 · e6a3c241); the old comp still draws it. PENDING-BUT-SHIPPED cries if it comes back.

  // ── 3b work.static.js
  { art: '3b', anchor: '회사', owner: 'bind' },  // bind app
  { art: '3b', anchor: '공유', owner: 'bind' },  // bind app join
  { art: '3b', anchor: '동료 케미 랭킹', owner: 'bind' },  // bind app
  { art: '3b', anchor: '오늘 할 일', owner: 'bind' },  // bind app
  { art: '3b', anchor: '오늘 아껴둘 것', owner: 'bind' },  // bind app
  { art: '3b', anchor: '상사 시그널', owner: 'bind' },  // bind app
  { art: '3b', anchor: '오늘의 행동', owner: 'bind' },  // bind app
  { art: '3b', anchor: '복사', owner: 'bind' },  // bind app

  // ── 6e join-pair.static.js
  { art: '6e', anchor: '케미를 완성했어요!', owner: 'bind' },  // bind
  { art: '6e', anchor: '결과는 상대의 화면에서 열려요', owner: 'bind' },  // bind

  // ── 5c history-detail.static.js
  { art: '5c', anchor: '지난 모임', owner: 'bind' },  // bind app join
  { art: '5c', anchor: '함께한 사람', owner: 'bind' },  // bind
  { art: '5c', anchor: '그날의 케미', owner: 'bind' },  // bind
  { art: '5c', anchor: '좋아요', owner: 'app' },  // app ·2회
  { art: '5c', anchor: '무난해요', owner: 'app' },  // app
  { art: '5c', anchor: '오늘 다시 보면?', owner: 'bind' },  // bind app

  // ── 5b join-waiting.static.js
  { art: '5b', anchor: '합류 완료!', owner: 'bind' },  // bind join
  { art: '5b', anchor: '지금 모인 사람', owner: 'bind' },  // bind app
  { art: '5b', anchor: '호스트', owner: 'bind' },  // bind app join
  { art: '5b', anchor: '나', owner: 'bind' },  // bind app join
  { art: '5b', anchor: '케미 보드 열기', owner: 'bind' },  // bind app join
  { art: '5b', anchor: '내 오늘 케미 보러 가기', owner: 'bind' },  // bind join

  // ── 7c daily-people-empty.static.js
  /* ★★2026-08-26(지시 `0100` 조건 2 ④) — 귀속을 **`home.js` 콜드 분기**로 옮겼다.
   *   `web/screens/daily-people-empty.js` 는 **한 번도 배선된 적이 없고**(`0099` §B-2) 이번에 삭제했다.
   *   삭제 **전에** 넷이 다 다른 곳에서 그려지는지 확인했다(`_workspace/0101/anchors-7c-without.mjs` — 공백 0).
   *   ★**삭제는 대체가 선 뒤에 한다**(발주 §2ⓑ) — 지우고 나서 채우면 그 사이에 공백이 생긴다. */
  { art: '7c', anchor: '오늘', owner: 'bind', src: 'web/screens/home.js' },
  { art: '7c', anchor: '오늘 잘 맞는 사람', owner: 'bind', src: 'web/screens/home.js' },
  { art: '7c', anchor: '내 생일 넣기', owner: 'bind', src: 'web/screens/home.js' },
  { art: '7c', anchor: '한 명 더 저장하면 매일 케미 순위가 열려요', owner: 'bind', src: 'web/screens/home.js' },

  // ── 4e settings.static.js
  { art: '4e', anchor: '내 정보', owner: 'bind' },  // bind app
  { art: '4e', anchor: '생일', owner: 'bind' },  // bind app join
  { art: '4e', anchor: '부르는 이름', owner: 'bind' },  // bind app
  // ⛔ 4e/4b 성별 행·세그먼트와 8d 성별 배지 앵커 6개를 **뗐다**(지시 `0164` §3 처분).
  //    컴프에는 그 칸이 그려져 있지만 **제품에서는 사라졌다** — 앵커를 남기면 없는 문구를 찾게 된다.
  { art: '4e', anchor: '태어난 시', owner: 'bind' },  // bind · 2026-08-06 컴프 동기화로 `태어난 시간`→`태어난 시`(어휘 통일)
  { art: '4e', anchor: '몰라요', owner: 'bind' },  // bind app
  { art: '4e', anchor: '앱', owner: 'bind' },  // bind app join
  // 4e 언어 행(언어 · 한국어)은 제품에서 뺐다 — Kenny 2026-12-26 「설정에 언어 변경은 필요없다」(한국어 먼저 출시).
  { art: '4e', anchor: '언어', owner: 'pending' },
  { art: '4e', anchor: '한국어', owner: 'pending' },
  { art: '4e', anchor: '매운맛 카드 끄기', owner: 'pending' },  // 2026-11-15 DS-2b1 ⑤: 제품이 「매운맛 카드 보기」 로 먼저 고쳤다(감독 수락 0432 §4 · 반입본 RC36-Z 4e) · v1 정본 컴프는 아직 옛 문구 → ANCHOR_COPY_PENDING 등재(comp-block-coverage.mjs) · 정본 재임포트가 새 문구를 들이면 owner 를 bind 로 되돌리고 앵커를 옮긴다
  { art: '4e', anchor: '데이터', owner: 'bind' },  // bind app join
  { art: '4e', anchor: '내보내기', owner: 'bind' },  // bind
  { art: '4e', anchor: '정보', owner: 'bind' },  // bind app
  { art: '4e', anchor: '이용약관', owner: 'bind' },  // bind app

  // ── 6f curious-result.static.js
  { art: '6f', anchor: '그 사람의 오늘', owner: 'bind' },  // bind app
  { art: '6f', anchor: '그 사람의 하루를 살짝 들여다봐요', owner: 'bind' },  // bind app
  { art: '6f', anchor: '이 조회는 나만 봐요. 상대에겐 아무 알림도 가지 않아요', owner: 'bind' },  // bind app
  { art: '6f', anchor: '오늘 이 사람', owner: 'bind' },  // bind app · RC14 동기화(`0208`)
  { art: '6f', anchor: '오늘 컨디션', owner: 'bind' },  // bind app
  { art: '6f', anchor: '다가가기 좋은 타이밍', owner: 'bind' },  // bind app
  { art: '6f', anchor: '오늘은', owner: 'bind' },
  { art: '6f', anchor: '나와의 케미 보기', owner: 'bind' },  // bind app

  // ── 8d dating-entry.static.js
  { art: '8d', anchor: '소개팅', owner: 'bind' },  // bind app
  { art: '8d', anchor: '설레는 오늘의 케미', owner: 'bind' },  // bind
  { art: '8d', anchor: '설레는 오늘, 두 사람의 케미를 확인해요', owner: 'bind' },  // bind app
  { art: '8d', anchor: '내 정보', owner: 'bind' },  // bind app
  { art: '8d', anchor: '수정', owner: 'bind' },  // bind app join
  { art: '8d', anchor: '상대 생년월일', owner: 'bind' },  // bind
  { art: '8d', anchor: '(선택)', owner: 'bind' },  // bind app
  { art: '8d', anchor: '함께 케미 보기', owner: 'bind' },  // bind
  { art: '8d', anchor: '혼자 시작하기', owner: 'bind' },  // bind app
  { art: '8d', anchor: '먼저 내 케미부터 보고, 상대는 링크로 초대할 수 있어요', owner: 'bind' },  // bind

  // ── 4d people-detail.static.js
  { art: '4d', anchor: '사람', owner: 'bind' },  // bind app
  { art: '4d', anchor: '오늘 이 사람과', owner: 'bind' },  // bind app
  { art: '4d', anchor: '복사', owner: 'bind' },  // bind app
  // 0451③: couple.coupleStart now has the same text as this comp button; people-detail draws people.coupleLink instead.
  { art: '4d', anchor: '궁합 보기', owner: 'pending' },
  { art: '4d', anchor: '지난 7일 케미', owner: 'bind' },  // bind app
  { art: '4d', anchor: '목', owner: 'bind' },  // bind app
  { art: '4d', anchor: '금', owner: 'bind' },  // bind app join
  { art: '4d', anchor: '토', owner: 'bind' },  // bind app join
  { art: '4d', anchor: '일', owner: 'bind' },  // bind app join
  { art: '4d', anchor: '월', owner: 'bind' },  // ★ 형제 요일(목·금·토·일·화)은 전부 bind 인데 여기만 app 이었다 — 6d 5축과 같은 부류의 데이터 오류
  { art: '4d', anchor: '화', owner: 'bind' },  // bind app join
  { art: '4d', anchor: '오늘', owner: 'bind' },  // bind app join
  { art: '4d', anchor: '함께한 모임', owner: 'bind' },  // bind app
  { art: '4d', anchor: '띠 케미', owner: 'bind' },  // bind app

  // ── 8b today-entry.static.js
  { art: '8b', anchor: '오늘', owner: 'bind' },  // bind app join
  { art: '8b', anchor: '오늘의 나', owner: 'bind' },  // bind app
  { art: '8b', anchor: '생년월일을 넣으면 오늘의 흐름을 볼 수 있어요', owner: 'bind' },  // bind app join
  { art: '8b', anchor: '내 정보', owner: 'bind' },  // bind app
  { art: '8b', anchor: '수정', owner: 'bind' },  // bind app join
  { art: '8b', anchor: '태어난 시', owner: 'bind' },  // bind · 〃 `태어난 시각`→`태어난 시`
  { art: '8b', anchor: '(선택)', owner: 'bind' },  // bind app
  { art: '8b', anchor: '태어난 시를 알면 4주 사주가 완성돼요', owner: 'bind' },  // bind · 〃 보조문 교체
  { art: '8b', anchor: '추가', owner: 'bind' },  // bind app
  { art: '8b', anchor: '오늘의 나 보기', owner: 'bind' },  // bind app
  { art: '8b', anchor: '저장된 내 정보로 바로 봐요 · 수정에서 바꿀 수 있어요', owner: 'bind' },  // bind app

  // ── 8a room-create.static.js
  { art: '8a', anchor: '케미 보드', owner: 'bind' },  // bind app join
  { art: '8a', anchor: '다같이 케미 보드', owner: 'bind' },  // bind
  { art: '8a', anchor: '방을 만들고 코드나 QR로 친구들을 불러요', owner: 'bind' },  // bind app
  { art: '8a', anchor: '내 정보', owner: 'bind' },  // bind app
  { art: '8a', anchor: '호스트', owner: 'bind' },  // bind app join
  { art: '8a', anchor: '수정', owner: 'bind' },  // bind app join
  { art: '8a', anchor: '이 방에서 부를 이름', owner: 'bind' },  // bind
  { art: '8a', anchor: '(선택)', owner: 'bind' },  // bind app
  { art: '8a', anchor: '기본 이름', owner: 'bind' },  // bind
  { art: '8a', anchor: '호스트인 나도 케미 보드에 함께해요 · 방은 6시간 뒤 사라져요', owner: 'bind' },  // bind app
  { art: '8a', anchor: '방 만들기', owner: 'bind' },  // bind app
  { art: '8a', anchor: '코드 입력', owner: 'bind' },  // bind app join

  // ── 8e work-entry.static.js
  { art: '8e', anchor: '회의', owner: 'bind' },  // bind
  { art: '8e', anchor: '오늘, 회사에서의 나', owner: 'bind' },  // bind app
  { art: '8e', anchor: '오늘 업무 흐름을 중심으로 짚어드려요', owner: 'bind' },  // bind app
  { art: '8e', anchor: '내 정보', owner: 'bind' },  // bind app
  { art: '8e', anchor: '수정', owner: 'bind' },  // bind app join
  { art: '8e', anchor: '오늘 신경 쓰이는 것', owner: 'bind' },  // bind app
  { art: '8e', anchor: '(선택)', owner: 'bind' },  // bind app
  { art: '8e', anchor: '발표·보고', owner: 'bind' },  // bind
  { art: '8e', anchor: '협업·회의', owner: 'bind' },  // bind
  { art: '8e', anchor: '결정·판단', owner: 'bind' },  // bind
  { art: '8e', anchor: '집중 작업', owner: 'bind' },  // bind
  { art: '8e', anchor: '회사에서의 오늘 보기', owner: 'bind' },  // bind
  { art: '8e', anchor: '저장된 내 정보로 바로 봐요 · 수정에서 바꿀 수 있어요', owner: 'bind' },  // bind app

  // ── 8c friend-entry.static.js
  { art: '8c', anchor: '친구', owner: 'bind' },  // bind app join
  { art: '8c', anchor: '오늘 친구 케미', owner: 'bind' },  // bind app · RC14 동기화(`0208`)
  { art: '8c', anchor: '친구와 오늘 얼마나 잘 맞는지 함께 볼까요?', owner: 'bind' },  // bind app
  { art: '8c', anchor: '나와 친구', owner: 'bind' },  // bind app
  { art: '8c', anchor: '친구와 친구', owner: 'bind' },  // bind app
  { art: '8c', anchor: '나', owner: 'bind' },  // bind app join
  { art: '8c', anchor: '내 정보', owner: 'bind' },  // bind app
  { art: '8c', anchor: '수정', owner: 'bind' },  // bind app join
  { art: '8c', anchor: '친', owner: 'bind' },  // bind app join
  { art: '8c', anchor: '친구 생년월일', owner: 'bind' },  // bind app
  { art: '8c', anchor: '함께 케미 보기', owner: 'bind' },  // bind
  { art: '8c', anchor: '또는', owner: 'bind' },  // bind app join
  { art: '8c', anchor: '혼자 시작하기', owner: 'bind' },  // bind app
  { art: '8c', anchor: '혼자 시작하면 내 케미부터 보고, 친구는 링크로 초대해요', owner: 'bind' },  // bind

  // ══ 규약 밖 8개(2026-08-02 확정) ══════════════════════════════════════
  // 2a·7a — 홈(웜/콜드). 정적 증거 명확: 대표 앵커가 home.js 에 13/13 · 15/15.
  { art: ['2a', '7a'], anchor: '다같이 · 지금 인기', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '케미 보드', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '방 만들기', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '코드 입력', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '오늘은 어떤 걸 볼까요?', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '오늘', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '친구', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '소개팅', owner: 'bind', src: 'web/screens/home.js' },
  { art: ['2a', '7a'], anchor: '회의', owner: 'bind', src: 'web/screens/home.js' },
  { art: '2a', anchor: '민수님, 수요일이에요', owner: 'bind', src: 'web/screens/home.js' },   // home.greeting 템플릿
  { art: '7a', anchor: '토요일, 오늘도 반가워요', owner: 'bind', src: 'web/screens/home.js' },  // home.greetingAnon 템플릿
  { art: ['2a', '7a'], anchor: '지난 모임', owner: 'bind', src: 'web/screens/home.js' },
  { art: '2a', anchor: '오늘의 사람', owner: 'bind', src: 'web/screens/home.js' },
  { art: '7a', anchor: '아직 저장한 사람이 없어요', owner: 'bind', src: 'web/screens/home.js' },
  { art: '7a', anchor: '내 생일 넣기', owner: 'bind', src: 'web/screens/home.js' },
  { art: '7a', anchor: '모임이 끝나면 여기 기록이 남아요', owner: 'bind', src: 'web/screens/home.js' },

  // 4b 온보딩 — 정적 증거 명확(onboarding.js 8/10). 성별 값 라벨은 app.js 가 넘긴다(앵커 단위).
  { art: '4b', anchor: '먼저,', owner: 'bind', src: 'web/screens/onboarding.js' },
  { art: '4b', anchor: '생년월일', owner: 'bind', src: 'web/screens/onboarding.js' },
  { art: '4b', anchor: '부를 이름', owner: 'bind', src: 'web/screens/onboarding.js' },
  { art: '4b', anchor: '예) 나', owner: 'bind', src: 'web/screens/onboarding.js' },
  { art: '4b', anchor: '태어난 시', owner: 'bind', src: 'web/screens/onboarding.js' },  // 2026-08-06 컴프 동기화
  { art: '4b', anchor: '(선택)', owner: 'bind', src: 'web/screens/onboarding.js' },
  { art: '4b', anchor: '입력한 정보는 이 기기에만 저장돼요', owner: 'bind', src: 'web/screens/onboarding.js' },
  { art: '4b', anchor: '시작하기', owner: 'bind', src: 'web/screens/onboarding.js' },

  // 4a 스플래시 · 7e 로딩 스켈레톤 — **바인드 모듈이 없다.** 뮤테이션으로 app.js 확정.
  //   (`loadingSkeleton()` 은 app.js 안에서 정의·호출까지 닫힌다 — 후보가 애초에 하나였다.)
  { art: '4a', anchor: '오늘, 누구와 잘 맞을까', owner: 'app' },
  { art: '7e', anchor: '불러오는 중', owner: 'app' },

  // 3d 모임 보드 — app.js·boardView.js 둘 다 변함, join.js 는 **안 변함**(게스트 문서라 별개).
  //   말단 규칙 → boardView.js. 정적 빈도로는 3파일 동점이었다(뮤테이션이 갈랐다).
  { art: '3d', anchor: '모임', owner: 'bind', src: 'web/boardView.js' },
  { art: '3d', anchor: '공유', owner: 'bind', src: 'web/boardView.js' },
  { art: '3d', anchor: '오늘의 케미 1위', owner: 'bind', src: 'web/boardView.js' },
  { art: '3d', anchor: '분위기 메이커', owner: 'bind', src: 'web/boardView.js' },

  // 1e 유료 리포트 코치 — app.js·ReportView.js 둘 다 변함 → 말단 규칙으로 ReportView.js.
  //   정적 빈도 1위는 app.js(15) 였다. "수치 1위와 실제 렌더러가 다를 수 있다"가 실제로 그랬다.
  { art: '1e', anchor: '리포트', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '공유', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '즐거운 관계', owner: 'pending' },  // 6h 와 동일 — 어디에도 없다
  { art: '1e', anchor: '이번 주 행동', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '복사', owner: 'bind', src: 'web/ui/ActionMentCard.js' },
  { art: '1e', anchor: '총평', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '이번 주·이번 달 예보', owner: 'bind', src: 'web/ui/ReportView.js' },
  // 요일 줄 처분(총괄 2026-11-25): 컴프는 「과거 6일→오늘」, 화면은 「리포트 기준일부터 7일」(그래프 점 = 기준일 뒤 7일 예보).
  //   첫 칸만 기준일 = 오늘일 때 「오늘」. 아래 요일·「오늘」 앵커는 날짜에 따라 달라지는 bind 값이다.
  { art: '1e', anchor: '목', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '금', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '토', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '일', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '월', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '화', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '오늘', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '점수의 근거', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '대화 가이드', owner: 'bind', src: 'web/ui/ReportView.js' },
  { art: '1e', anchor: '더 깊이 읽기', owner: 'bind', src: 'web/ui/ReportView.js' },
];

/** 이 블록이 이 아트보드에 적용되는가. art = 문자열 · '*'(+except) · 배열. */
export function appliesTo(block, art) {
  if (Array.isArray(block.art)) return block.art.includes(art);
  if (block.art === '*') return !(block.except || []).includes(art);
  return block.art === art;
}
