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
 *   'bind'    바인드 모듈이 그린다 → 미러↔바인드 대조 대상
 *   'app'     `web/app.js` 가 그린다 → 대조 제외(누가 그리는지는 기록으로 남는다)
 *   'pending' 컴프에 있으나 아직 편입 안 함 → 대조 제외 · 편입 대기열로 노출
 *
 * ★ owner 는 **앵커 단위**다. 블록은 묶음일 뿐이고, 명시된 앵커가 있으면 그 앵커의 owner 가 이긴다.
 *   앵커가 없는 텍스트만 직전 앵커의 owner 를 따른다(묶음 폴백).
 *   앵커는 **문서 내 유일할 필요가 없다** — 찾을 수만 있으면 된다. 반복 항목은 계수에서 중복 제거한다.
 *
 * src (선택) — bind 소스 경로를 명시한다. 부재 시 `<미러>.static.js → <미러>.js` 규약을 쓴다.
 *   컴포넌트가 `web/ui/` 에 사는 경우(ConnectionBanner 등) 규약이 깨지므로 여기서 지정한다.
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
 */

/** @type {Array<{art:string, anchor:string, owner:'bind'|'app'|'pending'}>} */
export const BLOCKS = [
  // ── 1d 오늘 ──────────────────────────────────────────────────────────
  { art: '1d', anchor: '오늘', owner: 'bind' },
  { art: '1d', anchor: '오행 밸런스', owner: 'app' },
  { art: '1d', anchor: '오늘 만나면 좋을 사람', owner: 'app' },
  { art: '1d', anchor: '오늘 좋은 방향과 장소', owner: 'bind' },
  { art: '1d', anchor: '가지면 좋을 생각', owner: 'app' },
  { art: '1d', anchor: '오늘의 럭키', owner: 'app' },
  // REQ-7 — 컴프가 `COMP-PENDING … 정식 편입 대기(기본 접힘)` 라고 스스로 표시한 블록.
  { art: '1d', anchor: '오늘의 나, 더 자세히', owner: 'pending' },

  // ── 3a 친구 ──────────────────────────────────────────────────────────
  { art: '3a', anchor: '친구', owner: 'bind' },
  { art: '3a', anchor: '공유', owner: 'bind' },
  { art: '3a', anchor: '오늘 제일 웃길 사람', owner: 'bind' },
  { art: '3a', anchor: '우정 지수', owner: 'bind' },
  { art: '3a', anchor: '오늘 친구와 함께하면 좋을 것', owner: 'bind' },
  { art: '3a', anchor: '오늘의 행동', owner: 'bind' },
  { art: '3a', anchor: '저장해두면 매일 흐름을 볼 수 있어요', owner: 'app' },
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
  { art: '3c', anchor: '저장해두면 매일 흐름을 볼 수 있어요', owner: 'app' },
  { art: '3c', anchor: '자세한 리포트 보기', owner: 'app' },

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
  // ★ ConnectionBanner 는 **표시 전용 컴포넌트**다 — 문자열을 caller(app.js·join.js)가 주입하고
  //   컴포넌트 파일엔 문구가 0개다. 그래서 `src` 로 컴포넌트를 가리키는 게 아니라 owner 가 app 이다.
  //   ("규약 밖 경로" 문제로 보였지만 실제로는 **소유 자체가 caller** 였다.)
  { art: '7d', anchor: '연결이 불안정해요. 다시 연결을 시도하는 중이에요', owner: 'app' },
  { art: '7d', anchor: '다시 시도', owner: 'app' },

  // ── 탭바(전역 크롬) — 68개 중 6개 아트보드에만 있다(측정값). app.js 가 그린다.
  { art: ['7a', '7b', '5c', '4c', '4e', '2a'], anchor: '홈', owner: 'app' },
  { art: ['7a', '7b', '5c', '4c', '4e', '2a'], anchor: '사람', owner: 'app' },
  { art: ['7a', '7b', '5c', '4c', '4e', '2a'], anchor: '설정', owner: 'app' },

  // ── 목록 크롬(4c·7b 공유) · 관계 칩은 app.js 가 라벨을 넘긴다(앵커 단위 owner).
  // 빈 상태(7b)도 목록 화면의 한 상태라 **크롬은 people-list.js 소유**다 → src 로 명시.
  { art: ['4c', '7b'], anchor: '이름으로 검색', owner: 'bind', src: 'web/screens/people-list.js' },
  { art: ['4c', '7b'], anchor: '전체', owner: 'bind', src: 'web/screens/people-list.js' },
  { art: ['4c', '7b'], anchor: '친구', owner: 'app' },
  { art: ['4c', '7b'], anchor: '연인', owner: 'app' },
  { art: ['4c', '7b'], anchor: '회사', owner: 'app' },
];

/** 이 블록이 이 아트보드에 적용되는가. art = 문자열 · '*'(+except) · 배열. */
export function appliesTo(block, art) {
  if (Array.isArray(block.art)) return block.art.includes(art);
  if (block.art === '*') return !(block.except || []).includes(art);
  return block.art === art;
}
