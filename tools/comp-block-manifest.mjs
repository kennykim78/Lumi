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
 * owner
 *   'bind'    바인드 모듈(`web/screens/<x>.js`)이 그린다 → 미러↔바인드 대조 대상
 *   'app'     `web/app.js` 가 그린다 → 대조 제외(누가 그리는지는 기록으로 남는다)
 *   'pending' 컴프에 있으나 아직 편입 안 함 → 대조 제외 · 편입 대기열로 노출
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

  // ── 4c People 목록 (리스트 렌더) ─────────────────────────────────────
  { art: '4c', anchor: '이름으로 검색', owner: 'bind' },
  { art: '4c', anchor: '전체', owner: 'bind' },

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
  { art: '7d', anchor: '연결이 불안정해요. 다시 연결을 시도하는 중이에요', owner: 'bind' },
  { art: '7d', anchor: '다시 시도', owner: 'bind' },
];

/** 소유별 렌더 소스 파일. 'pending' 은 어디에도 없어야 정상이다. */
export const OWNER_SOURCE = {
  bind: (art, mirrorPath) => [mirrorPath.replace('.static.js', '.js')],
  app: () => ['web/app.js'],
  pending: () => [],
};
