/**
 * ★★**한 판을 끝까지 돌린다** — 「닿는다」는 정적이다 (2026-08-26 신설 · 지시 `0098` 조건 1).
 *
 * ★**왜** — `0097` 의 도달 축은 **정적 import 그래프**다. 「닿는다 54」는 **파일이 이어져 있다**는
 *   뜻이지 **한 판이 끝까지 간다**는 뜻이 아니다. 이 하네스는 **실제로 걸어 본다.**
 *
 *   걸음 — `진입 → 합류 → 대기 → 개시 → 판 → 카드 → 결과·보관`
 *   판   — 2인/5인 × `코드로 들어가기`/`이 기기를 돌려 쓰기`(`5a-2`) = **넷**
 *
 * ★★**「멈춘 자리」를 세 갈래로 가른다**(조건 1ⓑ):
 *   `화면없음`   그 걸음의 화면이 아예 없다
 *   `안이어짐`   화면은 있는데 다음으로 안 이어진다   ← ★**이것이 결함이다**
 *   `환경`       서버/데이터가 없어 못 간다(우리 환경 한계 — **결함이 아니다**)
 *   ⚠️★**환경을 결함과 섞지 마라** — 섞으면 「환경 탓」이 결함을 덮는다.
 *
 * ── `flow-qa` 와 무엇이 다른가(조건 1ⓒ · ★같은 것을 두 곳에서 세지 않는다) ──
 *   `flow-qa` 가 **이미 덮는 것**: 정적 grep(네이티브 다이얼로그) · **라우트 8개 × {정상·리로드·뒤로}**
 *     매트릭스(막다른 길·스크롤·상태 누수) · 안전 버튼 무반응 탭 · 시트/다이얼로그 규율 · 주어 격자.
 *   ★**이 하네스가 그 위에 더하는 것 한 줄** — `flow-qa` 는 **라우트를 하나씩 열어 본다.**
 *     이건 **방을 만들고 사람을 넣어 보드까지 간다** — 즉 **상태가 쌓이는 경로**다.
 *     `flow-qa` 의 `ROUTES` 에 `#/party/:id` 는 **없다**(방이 없으면 열 수 없어서다).
 *   ⇒ **겹치지 않는다.** 겹치는 것(막다른 길·콘솔 에러)은 **덮지 않고 빌린다** — 그쪽 수를 인용한다.
 *
 * ⚠️⚠️ **이 하네스가 원리적으로 못 보는 것**(조건 1ⓖ):
 *   · **실제 브라우저 렌더** — 픽셀·폰트·레이아웃은 안 본다(DOM 존재까지다).
 *   · **실서버** — `api/*.php` 가 아니라 `tools/mock-api.mjs`(인메모리 목)를 쓴다.
 *     ★목이 PHP 를 100% 복제하지 않는다 — **화면 흐름 확인용**이라고 그 파일이 스스로 적어 뒀다.
 *   · **사람의 눈** — ★**「돌아간다」와 「쓸 만하다」는 다른 축이다.** 이 하네스는 앞쪽만 본다.
 *   · **폴링의 시간축** — 대기는 실제로 2~3초 폴링인데 여기선 **한 번 더 눌러** 확인한다.
 *
 *   node tools/round-walk.mjs            # 표 + 멈춘 자리
 *   node tools/round-walk.mjs --json     # 기계 판독
 *   node tools/round-walk.mjs --board-on # 보드 4 플래그 켜진 길(핀 0 · 큐 화면 「하나 열기」를 다 눌러 연 뒤 걷는다) — 기본은 꺼짐 핀 기준선
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { handleMockApi } from './mock-api.mjs';
import { fixedContextOptions, fixClock, clockBanner } from './harness-clock.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/* ★★**고정 포트는 회차를 가로질러 샌다**(`0255 §5` · 2026-09-16 실측).
 *   재현: `node --test` 를 돌리고 **곧바로** 같은 판을 또 돌리면 `RW2` 가 **끊은 자리(`개시`)에 닿기도 전에**
 *   `진입`·`합류` 에서 멈췄다 — 「두 회차 연속 첫 `qa` 가 빨갰다」의 그 꼴이다(단독 실행은 3/3·2/2 초록).
 *   표본(`netstat` `:4211` 소켓 · 같은 명령 안에서): **26 → 43(① 뒤) → 40(② 뒤)** — 한 판이 짧은 연결을 열고 닫으며 쌓는다.
 *   같은 판의 **대기 실측은 예산의 15~29%** 로 여유가 넉넉했다 ⇒ ★**원인은 「부하」가 아니라 「같은 자리를 다시 잡는 것」**이다.
 *   ⛔타임아웃·재시도 **무접촉**(자를 넓히지 않는다) — **자리를 `0` 으로 받는다**(OS 가 **비어 있는 자리**를 준다 ·
 *   `listen` 뒤 `address().port` 로 읽는다). 값은 `base()` 가 쓴다. */
let PORT = 0;
const VIEWPORT = { width: 430, height: 932 };
/** ★보드 4 플래그 모드 — 기본(꺼짐 기준선) = 시드에 `lumi:flagOverrides` 로 보드 넷을 false 로 핀 · `--board-on`(또는 `LUMI_RW_BOARD_ON=1`) = **핀 없음**(kr config 가 켠 길 그대로 · 큐 화면을 걷는다). */
export const QUEUE_CLICKS = new Map(); // 판 id → 호스트/본인 화면의 {clicks: 「하나 열기」 누른 횟수, items: 같은 페이지 큐 항목 수}(openQueueAll 반환값 · 꺼짐 모드는 0/0)
/** ★켠 길 단언 — 켜짐 모드의 5인 판은 큐 화면 「하나 열기」를 **항목 수만큼(전부)** 눌러야 한다(누름 0 · 일부만은 FAIL). 0 이면 큐가 안 떴는데 옛 카드 걸음으로 조용히 통과한 것이다(`cc888ca` 의 구멍 · 정의대로 판정한다). 꺼짐 모드 · 2인 방 · 소프트잠금은 보지 않는다(그 사실이 이 함수의 관측 범위). 이유 문자열 또는 null. */
export const QUEUE_ITEM_FLOOR = 10; // 5인 판 큐 항목 하한(관측: 카드 종류별 한 장 · 5인 친한친구 꺼짐 10 · 켬/집계 카드 11~12 — qa3 1000판). 5인 미만은 단언 밖.
export function queueOpenVerdict({ boardOn, soft = false, people = 0, clicks = 0, items = 0, viewing }) {
  /* ★G4(0438 11:3x · qa3 정정): 기대 누름 수 = **같은 큐의 항목 수 전부**(`.board-queue__item` — 인원 n(n-1)/2 가 아니다: 카드 종류별 한 장 · 집계·악당 여부로 10~12). 0 은 큐가 안 떴고, 항목보다 적게 눌렀으면 일부만 열린 판이다(실례 on2_2 누름 3 이 `>=1` 로 초록이었다). 항목이 하한 미만이면 큐가 덜 그려진 것이다. */
  if (!boardOn || soft || people < 5) return null;
  if (clicks === 0) return '켜짐 모드인데 큐 「하나 열기」 누름이 0 — 큐 화면이 안 떴다(옛 카드 걸음으로 조용히 통과 금지)';
  if (items < QUEUE_ITEM_FLOOR) return `켜짐 모드인데 큐 항목이 ${items}개뿐 — 5인 판 하한 ${QUEUE_ITEM_FLOOR} 미만(큐가 덜 그려졌다)`;
  if (clicks !== items) return `켜짐 모드인데 큐 「하나 열기」 누름이 ${clicks} — 항목 ${items} 전부 열려야 한다(일부만 열린 판은 통과가 아니다)`;
  /* ★0440 흔들림 보강②: 보드는 누른 순간의 로스터로 굳는다 — 항목 수 하한 10 은 3·4명 보드도 통과시키므로(관측이 재려는 것보다 좁다) 보드 머리 「N명이 함께 보는 중」 = round.people 을 단언한다. viewing 이 undefined 면 호출자가 안 넘긴 것(단위시험 전용 · openQueueAll 반환값에는 항상 들어 있다 — RW12 가 잠근다) · null 이면 머리를 못 읽은 것 = FAIL. */
  if (viewing === undefined) return null;
  if (viewing === null) return '켜짐 모드인데 보드 머리 「N명이 함께 보는 중」 을 못 읽었다(인원을 못 재면 통과가 아니다)';
  return viewing === people ? null : `보드가 ${viewing}명으로 굳었다 — 방은 ${people}명이다(로스터가 다 차기 전에 「보드 열기」를 눌렀다)`;
}
export const BOARD_ON = (process.argv || []).includes('--board-on') || process.env.LUMI_RW_BOARD_ON === '1';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

/** 걸음 — **순서가 계약이다**(앞이 막히면 뒤는 못 잰다). */
export const STEPS = Object.freeze([
  '진입', '합류', '대기', '개시', '판', '카드', '결과·보관',
]);

/**
 * 멈춘 이유 — ★**발주는 셋을 줬고 나는 넷째를 붙였다**(`§7-4` · 실측이 발주의 가드와 어긋났다).
 *
 * 발주의 셋은 **한 역할이 판 전체를 걷는다**고 가정한다. 그런데 **2인 방은 그렇지 않다** —
 * `web/join.js:350` 이 `room.kind === 'pair'` 면 `renderJoinedPair` 로 보내고, 그 화면은
 * 「**결과는 상대의 화면에서 열려요**」로 끝난다(소프트잠금 모델 · `web/screens/join-pair.js`).
 * 게스트는 **개시부터를 아예 안 한다** — 그건 결함도 환경도 아니고 **역할이 다른 것**이다.
 *
 * > ★**「안 이어진다」와 「내 역할이 아니다」를 같은 칸에 넣으면 설계가 결함으로 잡힌다.**
 * ⚠️ 대신 **역할밖은 초록이 아니다** — 그 역할을 **누가 걷는지**를 같이 적고,
 *   안 걸은 쪽은 **다음 회차 목록**으로 올린다(안 그러면 이 칸이 뚜껑이 된다).
 */
export const STOP_KINDS = Object.freeze(['화면없음', '안이어짐', '환경', '역할밖']);

/**
 * ★★**누구의 한 판인가**(2026-08-26 · 지시 `0100` 조건 1).
 *
 * `0099` 의 네 판은 **전부 게스트 관점**이었다. 그런데 2인 방의 개시·판·카드·결과는
 * **호스트**(`web/app.js`)가 쥔다 — 즉 우리는 **반쪽으로 「끝까지 2/4」를 냈다.**
 *
 * > ★★**「무엇의 완료인가」를 물었으면 「누구의 완주인가」도 물어야 한다.**
 *
 * `role` — `guest`(무설치 합류) · `host`(방을 만들고 개시) · **`cross`**(★한 방에서 둘 다).
 * ⚠️★**판 기준 완주는 `cross` 로만 잰다** — 반쪽 둘이 각각 끝까지 갔다고 **한 판이 끝난 것이 아니다.**
 */
export const ROUNDS = Object.freeze([
  { id: '5인-코드·게스트', people: 5, mode: 'code', role: 'guest' },
  { id: '5인-돌려·게스트', people: 5, mode: 'pass', role: 'guest' },
  { id: '5인·호스트', people: 5, mode: 'code', role: 'host' },
  { id: '★5인·교차', people: 5, mode: 'code', role: 'cross' },
  // ★돌려 쓰기까지 **교차로** 한 판 — 방식 축이 교차에서도 서는지 본다(코드 축만 재면 반쪽이다).
  { id: '★5인·교차·돌려', people: 5, mode: 'pass', role: 'cross' },
  /* ★★**두 사람 방 새 판 다섯**(2026-11-02 · 판정 `0393 §2-5` · `0394 §3-3` RW 행 · K-022 Q1 ③) — `mode:'room'` = v2 두 사람 방
   *   (`#/v2/room` 호스트 19a → `join.html?room=` 손님 19b → 관계 고르기 19d → 걸음 ①~④). 사람이 대신 누르는 길 0 · 한국어 · 두 역할.
   *   걸음 이름은 위 7 걸음 그대로(같은 칸, 다른 동작 — 아래 `walkRoom` 머리에 칸별 뜻을 적는다).
   *   ⚠️5인 판은 위 그대로(v1 파티 방 — 이 갈음은 2인 소프트잠금만 바꾼다). */
  { id: '두사람·호스트', people: 2, mode: 'room', role: 'host' },
  { id: '두사람·손님', people: 2, mode: 'room', role: 'guest' },
  { id: '★두사람·교차', people: 2, mode: 'room', role: 'cross' },
  { id: '두사람·재입장', people: 2, mode: 'room', role: 'rejoin' },
  { id: '두사람·상대보기왕복', people: 2, mode: 'room', role: 'roundtrip' },
]);

/**
 * ★**갈음됨 · K-022 Q1 ③**(이력 — 지우지 않는다). 옛 2인 판 넷은 `#/couple` 소프트잠금(`kind:'pair'` · 「혼자 시작하기」 ·
 *   반쪽 결과 · 해금)을 걸었다. 문 웨이브(`v2CoupleDoor`)가 `#/couple` 을 `#/v2/couple` 로 갈음하면서 그 길이 사라졌고,
 *   옛 판은 「2인 0/7」(진입·화면없음)로 떨어졌다 — **판이 아니라 길이 없어진 것**이다. 위 `두사람·*` 다섯이 갈음한다.
 */
export const REPLACED_ROUNDS = Object.freeze([
  { id: '2인-코드·게스트', by: '두사람·손님', note: '갈음됨 · K-022 Q1 ③' },
  { id: '2인-돌려·게스트', by: '두사람·손님', note: '갈음됨 · K-022 Q1 ③ — 돌려 쓰기는 5인 방만 남는다(두 사람 방에는 세그먼트가 없다)' },
  { id: '2인·호스트', by: '두사람·호스트', note: '갈음됨 · K-022 Q1 ③' },
  { id: '★2인·교차', by: '★두사람·교차', note: '갈음됨 · K-022 Q1 ③' },
]);

/**
 * ★★**판 기준 완주**(지시 `0100` 조건 1ⓒ) — **`cross` 판만** 센다.
 *
 * ★**게스트 기준 `2/4` 는 반쪽이었다.** 한 판이 끝났다는 것은 **그 판의 모든 역할이
 *   설계가 배정한 끝에 닿았다**는 뜻이다. 반쪽 둘이 각각 끝까지 갔다고 한 판이 끝난 게 아니다.
 *
 * ⚠️⚠️★**이 수가 광고·과금 보류의 방아쇠다**(Kenny 조건 = 「최종 기능 및 플로우 완료」 · `OPEN-1 §2-b`).
 *   ⇒ **재는 사람에게 느슨하게 잴 유인이 있다.** 그래서 이 함수는 **`cross` 만** 세고,
 *   **안 걸은 것을 이름으로** 같이 낸다. ★**산문으로 「완료됐다」라고 적지 않는다.**
 */
export const NOT_WALKED = Object.freeze([
  /* ★2026-08-27(지시 `0104` 조건 3) — **둘 다 걸었다.** 「원리적으로 못 걷는다」가 아니었다.
   *   앞 회차의 「안 걸린다」는 **길이 없어서가 아니라 하네스가 roomId 를 못 집어서**였다
   *   (소프트잠금 대기 화면은 해시에 방을 안 싣는다 — 초대 링크·QR 가 나른다). */
  '~~2인 교차의 돌려 쓰기~~ — **걸린다.** 딥링크로 들어가면 세그먼트가 뜨고 **한 명까지** 들어간다. '
    + '두 번째부터 `room_full`(2인 방은 자리가 둘) — ★그런데 **들어가기 전에 그 말을 안 한다** '
    + '(`0104` 조건 3ⓐ · `_workspace/0104/unwalked.mjs`)',
  '~~호스트 재진입~~ — **세션 안에서는 된다**([이어하기] → 같은 방 복귀). '
    + '★**앱을 껐다 켜면 못 돌아간다** — `_activeParty` 가 모듈 변수(비영속·프라이버시 결정)라 '
    + '방은 서버에 살아 있는데 호스트로 들어갈 길이 화면에 없다(`0104` 조건 3ⓑ)',
  /* ★**닫힌 것은 닫혔다고 적는다** — 이 둘은 `0103` 이 **따로 걸었다.** 여기 그대로 두면
   *   다음 회차가 「아직 아무도 안 쟀다」로 읽고 **또 발주한다**(같은 형태로 한 번 당했다).
   *   ⚠️ 다만 **이 하네스가 걷는다는 뜻은 아니다** — 잰 자리를 가리키는 것뿐이다. */
  '~~공유·저장~~ — **이 하네스는 컨트롤까지만 본다.** 실측은 따로 했다: '
    + '캔버스 1080×1920 · 다운로드 트리거 · 실패 시 토스트(`0103` 조건 2 · `_workspace/0103/share-probe.mjs`)',
  '~~오프라인·에러 경로~~ — 실측 따로: 배너 뜸/사라짐 · 만료 방 복구화면 · '
    + '**`room_full` 은 되돌아갈 길 없음(빚)**(`0103` 조건 3 · `_workspace/0103/error-paths.mjs`)',
  '**폴링의 실제 간격** — 하네스는 고정 시간을 기다린다(`POLL_WAIT_MS`·`GUEST_FOLLOW_MS`)',
  '**실브라우저·실서버·사람의 눈** — `0099` 상한 그대로',
  '`vi` 로케일 — **1차 오픈 범위 밖**(`OPEN-1 §3ⓒ`)',
]);

/**
 * ★★**게스트 자동 추종 — 금지 안에서 못 넘은 자리**(2026-08-27 · 지시 `0102` 조건 1ⓐⓑⓒ).
 *
 * ★**실측으로 답했다**(추론이 아니다 · `_workspace/0103/open-signal.mjs`):
 *   호스트가 「케미 보드 열기」를 누른 **전후로 방 상태의 실질 변화가 0** 이다.
 *   게스트가 받는 것은 `getRoom` 응답 **11 필드**뿐이고, 그중 「열었다」를 뜻하는 것은 **없다**.
 *   (움직인 것은 `ttl` 하나이고 그건 **시간이 흐르면 항상** 준다 — 개시와 무관하다.)
 *
 * ⇒ ★**감독 예상 「가」(서버 변경 0 으로 된다) 반증.** 왜 다른 후보도 안 되는지:
 *   · **「전원이 값을 넣었다」** — `join` 이 `birth` 를 **요구**하므로 로스터에 있으면 항상 참이다.
 *     ★**항상 참인 것은 신호가 아니다.**
 *   · **「로스터가 다 찼다」** — party 상한 12 는 **정원이 아니라 안전판**이고(`api/room.php:20`),
 *     방에 「몇 명이 올 예정인가」가 **아예 없다.** pair 는 상한 2 라 「찼다」가 서지만
 *     **pair 게스트는 보드를 안 연다**(소프트잠금 — 결과는 호스트 화면).
 *   · **`closeFriends` 재활용** — 호스트가 개시 직전에 쓰긴 한다(`web/app.js` `openBoard`).
 *     그러나 그건 **매운맛 플래그**이고 값이 대개 안 바뀐다. ★**뜻이 다른 칸에 신호를 얹으면 거짓말이다.**
 *   · **빈 칸 재활용** — `rooms` 스키마에 **남는 칸이 없다**(id·code·host_id·kind·country·locale·
 *     close_friends·created_at·expires_at · `sql/schema.sql:10`).
 *
 * ★**해 본 것 ↔ 필요한 것**(조건 1ⓒ 가 가르라고 한 둘):
 *   **해 본 것** — 위 넷을 전부 확인했고, 상수 의존도 반증했다(12초 → 24초 · 자동 추종 0 그대로).
 *   **필요한 것** — ⚠️**아래 한 필드.** `sql/`·`api/` 는 **편집 금지라 손 안 댔다.** 여는 것은 감독 판정이다.
 */
export const NEEDS_SERVER_FIELD = Object.freeze({
  field: 'rooms.opened_at',
  shape: 'DATETIME NULL — `get` 응답에 `openedAt`(ms epoch 또는 null) 로 append',
  writtenBy: '기존 `room.php?action=update` 가 `openedAt` 을 받게(지금은 `closeFriends` 만 받는다)',
  why: '호스트의 개시는 **방 상태에 흔적을 안 남긴다**(실측 실질 변화 0) — 게스트가 폴링으로 알 방법이 원리적으로 없다',
  cost: '컬럼 1 · `update` 입력 1 · `get` 출력 1 · 마이그레이션 1줄(`ADD COLUMN IF NOT EXISTS`)',
  blockedBy: '`sql/`·`api/` 편집 금지(지시 `0102` 조건 5) — ★조건 1ⓒ 는 **문을 두드리는 조건**이지 여는 조건이 아니다',
  evidence: '_workspace/0103/open-signal.mjs — 11 필드 전수 · 개시 전후 실질 변화 0(ttl 제외)',
  /* ★★★**어디까지 갔나 — 이 줄이 없으면 초록이 거짓말을 한다**(2026-08-27 · 지시 `0104`).
   *   자동 추종 **2** 는 **목 백엔드**에서 난 수다. 실서버(`api/room.php`)는 이 필드를 **아직 모른다.**
   *   ⇒ 지금 배포하면 게스트는 **예전대로 직접 연다**(앞뒤 호환이라 안 깨지지만 **좋아지지도 않는다**).
   *   ⚠️**이 문장을 지우면 「됐다」로 읽힌다.** 서버 쪽이 들어갈 때 같이 고쳐라. */
  landed: Object.freeze({
    '클라이언트(web/)': '✅ 들어감 — 호스트가 `opened:true` 를 얹고, 게스트가 `openedAt` 을 보고 스스로 연다',
    '목 백엔드(tools/mock-api.mjs)': '✅ 들어감 — `update` 가 받고 `get` 이 돌려준다',
    '실서버 코드(api/room.php)': '✅ 들어감(`0106`) — 쓰기 1(`COALESCE` 로 첫 개시 고정) · 읽기 1 ·'
      + ' **컬럼 없는 DB 에서도 안 터진다**(예외를 받아 `null`)',
    '스키마 파일(sql/migrate-opened_at.sql)': '✅ 있다 — 멱등(`ADD COLUMN IF NOT EXISTS`) ·'
      + ' ⚠️`sql/migrate.sql`·`apply-migrations.sh` 에 **안 엮였다**(표 밖이라 안 건드렸다)',
    '실서버 DB 반영': '⛔ **아직** — ★**Kenny 자리**(배포·마이그레이션 실행 0 · `0106` 조건 1ⓕ)',
  }),
  landedWhy: '★자동 추종 수는 **목에서 걸은 판**이다. PHP 는 **응답 대조로** 확인했다 —'
    + ' 마이그레이션 후 목 ↔ PHP **어긋난 항목 0**(`_workspace/0106/php-after-migrate.txt`),'
    + ' 마이그레이션 전에도 **500 이 0**이고 `openedAt: null`(`php-before-migrate.txt`).'
    + ' ⚠️**실서버 DB 에 컬럼이 들어가기 전까지 사용자에게는 아무 변화도 없다**(앞뒤 호환이라 안 깨질 뿐이다)',
});

/**
 * ★★**완주 수와 갈래를 한 줄로 묶는다**(2026-08-27 · 지시 `0102` 조건 1ⓖ · **도구가 강제한다**).
 *
 * ★**하네스가 대신 눌러 준 것은 완주가 아니다.** `0101` 은 갈래를 **다음 줄에** 뒀고,
 *   그러면 「3/3」만 잘라 인용할 수 있다. ⇒ **한 줄에 붙여** 잘라도 같이 딸려 오게 한다.
 * ⚠️ 함수로 뺀 이유 — **테스트가 문자열을 직접 볼 수 있어야** 이 규율이 잠긴다
 *   (소스 줄을 grep 하면 템플릿 줄바꿈에 걸려 헛돈다 · 실측).
 */
export function roundHeadline(rl) {
  return `★★**판 기준 완주 ${rl.full} / ${rl.total}** — 자동 추종 **${rl.auto}**`
    + ` · 직접 열어야 함 **${rl.bySelf}** · 역할상 결과 안 봄 **${rl.roleEnd}**`
    + '  (교차 판만 — 두 역할이 다 제 끝에 닿아야 한 판이다)';
}

export function roundLevel(rows) {
  const cross = rows.filter((r) => r.role === 'cross');
  const full = cross.filter((r) => !r.stopAt);
  /* ★★**「완주」 안에서 한 번 더 가른다** — 게스트가 **스스로 따라왔나**, **직접 열었나**.
   *   실측: 호스트가 보드를 열어도 게스트 화면은 **자동으로 안 바뀐다**(각 기기가 각자 연다).
   *   ⚠️★그 사실을 완주 수 안에 숨기면 **「전부 저절로 흘러간다」로 읽힌다** — 갈라서 낸다. */
  const auto = full.filter((r) => r.guestOpenedSelf === false).length;
  const bySelf = full.filter((r) => r.guestOpenedSelf === true).length;
  const roleEnd = full.filter((r) => r.guestRoleEnd).length;
  return { total: cross.length, full: full.length, rows: cross, auto, bySelf, roleEnd };
}

/**
 * ★**폴링의 시간축**(지시 `0100` 조건 1ⓖ) — 하네스가 **기다리는 시간**을 상수로 둔다.
 *   실제 폴링은 2~3초 간격(`web/poller.js` · 서버 `nextPollMs` 2,500ms)이다.
 *   ⚠️★**이 상수가 곧 「따라온다」의 뜻을 정한다** — 늘리면 더 많은 판이 초록이 된다.
 *   그래서 **수를 인용할 때 이 값을 같이 적는다.**
 */
export const POLL_WAIT_MS = 3500;      // 로스터가 폴링으로 차기를 기다리는 시간
/**
 * 호스트 개시 뒤 게스트가 따라오기를 기다리는 시간.
 * ★**환경변수로 열어 둔다**(지시 `0102` 조건 1ⓔ) — 「12초를 두 배로 늘리면 달라지나」를
 *   **재 볼 수 있어야** 「상수가 판정을 만든다」를 반증하거나 확인할 수 있다.
 *   ⚠️기본값은 그대로다 — 실험은 `LUMI_GUEST_FOLLOW_MS=24000` 처럼 **명시로** 한다.
 */
export const GUEST_FOLLOW_MS = Number(process.env.LUMI_GUEST_FOLLOW_MS || 12000);

/** 결정론 생일 — `Math.random` 0(하네스는 재현돼야 인용할 수 있다). */
const BIRTHS = ['1990-01-01','1990-11-03', '1988-02-17', '1995-08-09', '1991-04-25', '1997-03-15'];
const NAMES = ['예시','예나', '지훈', '소라', '현우', '태호'];

function startServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleMockApi(req, res, url).catch((e) => {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'mock_error', message: String(e && e.message) }));
        return true;
      });
      if (handled) return;
    }
    if (url.pathname === '/config.js' || url.pathname === '/public/config.js') {
      res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
      res.end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n');
      return;
    }
    if (url.pathname === '/') { res.writeHead(302, { Location: '/public/index.html' }); res.end(); return; }
    try {
      const abs = normalize(join(ROOT, decodeURIComponent(url.pathname)));
      if (!abs.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((ok, bad) => {
    /* ⛔**모르면 터진다** — 옛 판은 `error` 를 안 받았다. 자리가 막히면 이 약속이 **영영 안 풀려** 판이
     *   조용히 멈췄고, 하네스는 그것을 「화면없음」으로 읽었다(원인과 증상이 갈라진 자리). */
    server.once('error', (e) => bad(new Error(`round-walk: 서버 자리를 못 잡았다 — ${e && e.code ? e.code : e}`)));
    server.listen(0, '127.0.0.1', () => { PORT = server.address().port; ok(server); });
  });
}

const base = () => `http://127.0.0.1:${PORT}`;
const seed = (page, i = 0) => page.addInitScript(([b, n, on]) => {
  try {
    localStorage.setItem('lumi:selfBirth', b);
    localStorage.setItem('lumi:selfName', n);
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:anonId', 'walk-anon-0001');   // ★시드 안정(궁합 시드가 여기 의존)
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    if (!on) localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2EntryScreens: false, boardQueue: false, boardEvent: false, boardReplay: false, boardSeal: false })); // 기준선 = 보드 플래그 꺼짐 고정(BOARD_OFF 참조) · 켜짐 모드는 핀 0
  } catch { /* 스토리지 미가용이면 온보딩을 그냥 통과시킨다 */ }
}, [BIRTHS[i], NAMES[i], BOARD_ON]);

/**
 * ★**기다린 시간을 항상 남긴다**(지시 `0170` — 타임아웃·재시도는 **안 건드린다**).
 *   `RW2` 가 하루에 세 번 중 한 번 「합류 폼이 안 뜬다」로 멈추는데, 멈춘 뒤에는
 *   **얼마나 기다렸는지가 안 남아** 「예산이 모자랐나 / 화면이 정말 없나」를 못 갈랐다.
 *   ⇒ ★**계측기를 늘리는 게 아니라 이미 재고 있던 것을 적는다.** 판정 규칙은 그대로다.
 * @type {{text:string, ms:number, ok:boolean, budget:number}[]}
 */
export const SEE_TIMINGS = [];

/**
 * ★**대기 시간을 찍는다 — CLI 든 테스트든.**(2026-09-05 · 지시 `0180` 조건 5)
 *
 * ⚠️★`0170` 에서 이 계측을 넣었는데 **보고 블록이 CLI 가드(`:757`) 안에만 있었다** —
 *   `node --test` 로 도는 `RW2` 경로에서는 `SEE_TIMINGS` 를 **모아만 놓고 안 찍었다.**
 *   그래서 `0179` 회차에 RW2 가 빨개졌을 때 **감독이 「그 판의 값이 증거다」라고 한 그 값이 안 남았다.**
 *   ★**관측 대상이 검사하려는 대상보다 좁았다**(상위 조항). ⇒ 출력만 밖으로 뺀다.
 *
 * ⛔**타임아웃·재시도 값은 안 건드린다**(금지 유지) — 「무접촉」은 값을 지키려는 것이지
 *   **눈을 가리려는 것이 아니다**(`0180 §1` 감독 판정).
 * @returns {string[]} 찍은 줄(테스트가 「있음」을 볼 수 있게 반환도 한다)
 */
export function reportSeeTimings(log = console.log, from = 0) {
  /* `from` — 기다림 기록을 이 자리부터 찍는다(`0319 §5`(B) · 한 프로세스 안 여러 시험이 한 배열을 쌓는다 —
   *   안 자르면 뒤 시험 줄에 앞 시험의 안보임이 섞인다). 기본 0 = 옛 판 그대로(누적). 부팅 기록은 누적 그대로. */
  const SEE = SEE_TIMINGS.slice(from);
  if (!SEE.length && !BOOT_TIMINGS.length) return [];
  const ok = SEE.filter((s) => s.ok);
  /* ★`0319 §5`(B) — 예산을 못 지킨 것을 **둘로** 가른다. 옛 판은 한 칸(「안 보인 것」)이었고
   *   그 칸이 「늦게 보였다」와 「끝내 없었다」를 같이 담아 **느림을 멈춤으로** 읽었다. */
  const late = SEE.filter((s) => s.kind === '늦음');
  const bad = SEE.filter((s) => s.kind === '안보임');
  /* ⚠️★예산은 **호출부마다 다르다**(기본 2500 · 합류 대기는 더 길다) —
   *   하나로 뭉뚱그려 찍으면 「6,013ms 가 예산 2,500ms 를 넘겼다」처럼 **거짓말이 된다.**
   *   ⇒ 성공은 **자기 예산 대비 비율**로, 실패는 **자기 예산과 함께** 찍는다. */
  const worst = ok.length ? ok.reduce((m, s) => (s.ms / s.budget > m.ms / m.budget ? s : m)) : null;
  const budgets = [...new Set(SEE.map((s) => s.budget))].sort((a, b) => a - b);
  const out = [`  ── ★화면 대기 실측(${SEE.length}회 · 예산 ${budgets.join('/')}ms) ──`];
  if (worst) {
    const pct = Math.round((worst.ms / worst.budget) * 100);
    out.push(`  보인 것 ${ok.length} — 예산 대비 최악 **${worst.ms}ms / ${worst.budget}ms = ${pct}%**`
      + `${pct > 50 ? ' ⚠️여유가 얇다' : ' (여유 넉넉)'}  ← "${worst.text}"`);
  }
  if (late.length) {
    out.push(`  ⚠️늦음 ${late.length} — 예산은 넘겼고 상한 ${SEE_CEIL_MS}ms 안에 **보였다**(멈춤 아님 · 예산 축):`);
    for (const s of late) out.push(`     · "${s.text}" ${s.ms}ms / 예산 ${s.budget}ms`);
  }
  if (bad.length) {
    out.push(`  ⛔안 보임 ${bad.length} — 상한 ${SEE_CEIL_MS}ms 안에 **끝내 없었다**(멈춤):`);
    for (const s of bad) out.push(`     · "${s.text}" ${s.ms}ms / 예산 ${s.budget}ms`);
  }
  out.push(`  판별 — 보임 ${ok.length} · 늦음 ${late.length} · 안보임 ${bad.length} / 기다림 ${SEE.length}`
    + ' (★멈춤은 안보임만 · 늦음은 예산 축)');
  /* ★부팅(예산 밖)도 같이 찍는다 — 뺀 구간을 안 보이게 두면 「예산이 줄었다」가 아니라 「눈을 가렸다」가 된다. */
  if (BOOT_TIMINGS.length) {
    const bw = BOOT_TIMINGS.reduce((m, b) => (b.ms > m.ms ? b : m));
    const noIdle = BOOT_TIMINGS.filter((b) => !b.idle).length;
    out.push(`  부팅(예산 밖 · 상한 ${BOOT_CEIL_MS}ms) ${BOOT_TIMINGS.length}회 — 최장 ${bw.ms}ms ← ${bw.where}`
      + ` · networkidle 못 닿음 ${noIdle}`);
  }
  for (const l of out) log(l);
  return out;
}

/**
 * ★★**멈춤은 「안 보임」으로만 선다 — 「늦음」은 예산 축이다**(2026-09-29 · 판정 `0319 §5`(B)).
 *
 *   옛 판은 예산(2500/5000/6000…)이 끝나는 순간 「없다」로 판정하고 판을 멈췄다. 그래서
 *   **느린 화면과 없는 화면이 같은 칸**에 들어갔다 — 실측(`_workspace/0317/rw-load-final-{2,3}.txt:30`):
 *   RW2 끊음 판이 「합류 폼이 안 뜬다」로 **진입**에서 멈췄는데, 멈춘 **바로 그 자리의 화면 스냅**에
 *   「모임에 합류하기」가 이미 떠 있었다(2583 · 2767ms / 예산 2500). 뮤테이션의 판별력
 *   (「끊은 곳에서 멈추는가」)이 부하에 먹힌 자리다.
 *
 *   ⇒ 예산 안에 보이면 **보임**. 예산을 넘기면 **같은 대기를 상한까지 이어** 본다 —
 *     그 안에 보이면 **늦음**(판은 이어 걷고 예산 넘김은 `SEE_TIMINGS` 에 남는다),
 *     상한까지 끝내 없으면 **안보임**(판이 멈춘다).
 *   ⛔예산 값·상한 값·재시도·시험 타임아웃 **무접촉** — 상한은 새 수가 아니라 부팅 상한 `BOOT_CEIL_MS` 다
 *     (판정문이 「안 보임 = 부팅 상한 20,000ms 안에 끝내 없음」으로 정의했다).
 *   ⚠️★**측정기 변경이다**(CLAUDE.md 실행 규칙 6) — 옛 자의 「멈춤」 수와 새 자의 수를 **나란히** 인용한다.
 *   ⚠️끊은 판(없는 셀렉터)은 이제 예산이 아니라 **상한까지** 기다린 뒤 멈춘다 — 판 하나가 그만큼 길어진다.
 *
 * `cands` — 먼저 보이는 하나를 찾는다(`[{ loc, label, budget }]`). 예산은 **차례로** 쓴다(옛 `a || b` 와 같다 —
 *   `합류 완료`(5000) 뒤에 `케미를 완성했어요`(3000)). 늦음 판별은 **어느 하나라도**(`locator.or`) 로 본다.
 *   ★`or` 를 쓰는 이유: 둘 중 하나는 **원래 안 뜨는 쪽**이라(파티 ↔ 페어) 각각을 상한까지 기다리면
 *   없는 쪽에서 상한을 다 쓴다.
 * @returns {Promise<{text:string, ms:number, ok:boolean, kind:'보임'|'늦음'|'안보임', budget:number}>}
 */
export const SEE_KINDS = Object.freeze(['보임', '늦음', '안보임']);
export async function seeFirst(cands, ceil = SEE_CEIL_MS) {
  if (!Array.isArray(cands) || !cands.length) throw new Error('round-walk: seeFirst — 후보가 없다');
  for (const c of cands) {
    /* ⛔Playwright 의 `timeout: 0` 은 「안 기다림」이 아니라 **무한 대기**다 — 모르면 터진다. */
    if (!(c.budget > 0)) throw new Error(`round-walk: seeFirst — 예산이 양수가 아니다(${c.label}: ${c.budget})`);
  }
  const t0 = Date.now();
  let spent = 0;
  for (const c of cands) {
    spent += c.budget;
    try {
      await c.loc.waitFor({ state: 'visible', timeout: c.budget });
      const rec = { text: c.label, ms: Date.now() - t0, ok: true, kind: '보임', budget: spent };
      SEE_TIMINGS.push(rec);
      return rec;
    } catch { /* 이 후보는 예산 안에 안 보였다 — 다음 후보 */ }
  }
  const label = cands.map((c) => c.label).join(' | ');
  const any = cands.length === 1 ? cands[0].loc : cands.map((c) => c.loc).reduce((a, b) => a.or(b)).first();
  const rest = ceil - (Date.now() - t0);
  let kind = '안보임';
  if (rest > 0) {
    try { await any.waitFor({ state: 'visible', timeout: rest }); kind = '늦음'; } catch { /* 상한까지 없다 */ }
  }
  const rec = { text: label, ms: Date.now() - t0, ok: false, kind, budget: spent };
  SEE_TIMINGS.push(rec);
  return rec;
}

/** 화면에 그 문자열이 보이나 — ★판별은 `seeFirst`(보임·늦음 = 참 · 안보임 = 거짓). */
async function sees(page, text, ms = 2500) {
  return (await seeFirst([{ loc: page.locator(`text=${text}`).first(), label: text, budget: ms }])).kind !== '안보임';
}
/** 둘 중 먼저 보이는 것 — 옛 `sees(a) || sees(b)` 의 예산 순서를 그대로 쓴다. */
async function seesEither(page, [a, am], [b, bm]) {
  return (await seeFirst([
    { loc: page.locator(`text=${a}`).first(), label: a, budget: am },
    { loc: page.locator(`text=${b}`).first(), label: b, budget: bm },
  ])).kind !== '안보임';
}
/** 로케이터가 보이나 — 옛 `waitFor(...).then(()=>true).catch(()=>false)` 자리. */
async function seesLoc(loc, label, ms) {
  return (await seeFirst([{ loc, label, budget: ms }])).kind !== '안보임';
}
/**
 * ★★**부팅은 예산 밖이다**(2026-09-28 · 판정 `0313 §5 1` — 대기 예산을 부하에서 뗀다).
 *   재 본 것(`_workspace/0313/rw2-probe*.txt` · 고치기 전): join.html 을 domcontentloaded 로 연 뒤
 *   「모임에 합류하기」가 보이기까지 — 부하 0 은 최대 557ms, 바쁜 루프 워커 8 × 병렬 4 프로세스에서는
 *   최대 **3,509ms**(24판 중 1판이 예산 2,500 을 넘겼다 = `0312` r2 RW2 의 2,517ms 와 같은 꼴).
 *   ★같은 24판에서 **networkidle 뒤 남은 대기는 24/24 가 0ms** — 늘어난 시간은 전부 앱 부팅
 *   (모듈 평가 + 같은 프로세스 목 서버의 팩 fetch)이었고, 화면 자체가 늦게 그려진 판은 없다.
 *   ⇒ 부팅(환경)을 **먼저 끝까지 기다리고**(상한 `BOOT_CEIL_MS` · 넘으면 판정하지 않고 적기만 한다)
 *     그 뒤에 `sees()` 의 예산을 연다. ⛔예산 값(2500/5000/6000…)은 **그대로다** — 넓힌 것이 아니라
 *     예산이 재는 구간에서 부팅을 뺐다. 부팅 시간은 `BOOT_TIMINGS` 에 남겨 `reportSeeTimings` 가 같이 찍는다.
 *   ⚠️**자리는 하나만** — 게스트 판의 join.html 진입(`0312` r2 RW2 가 빨개진 그 자리). 호스트 진입(예산 6000)과
 *     교차 게스트(예산 5000)는 흔들린 적이 없어 안 걸었다(RW5 의 `0310` 흔들림은 「방 만들기」 클릭 자리 · 다른 부류).
 *   ⚠️★**못 고친 것**(같은 부하 · `_workspace/0313/rw-load-{head,after}-*.txt` · 바쁜 워커 8 + 시험 4 동시):
 *     HEAD RW2 빨강 2/4(진입 2,627·2,902ms) → 뒤 1/4(부팅 뒤에도 2,635ms — 극부하에서 networkidle 이
 *     모듈 사슬 사이 500ms 틈에 먼저 서는 것으로 본다 · 미확인). ⇒ 흔들림 **0 이 아니다** — 스위트 안 수는 게이트 두 회차가 센다.
 */
export const BOOT_CEIL_MS = 20000;
/** ★「안 보임」의 상한 — 새 수가 아니라 부팅 상한 그대로(`0319 §5`(B) 정의). */
export const SEE_CEIL_MS = BOOT_CEIL_MS;
/** @type {{where:string, ms:number, idle:boolean}[]} */
export const BOOT_TIMINGS = [];
async function boot(page, where) {
  const t0 = Date.now();
  let idle = true;
  try { await page.waitForLoadState('networkidle', { timeout: BOOT_CEIL_MS }); } catch { idle = false; }
  BOOT_TIMINGS.push({ where, ms: Date.now() - t0, idle });
}

/**
 * ★**멈춘 자리에서 화면을 찍는다** — 「안이어짐」을 셀레터 실수와 가르려면 **그때 무엇이 떠 있었나**가 필요하다.
 * ⚠️ 이 회차에 하네스 셀렉터가 **세 번** 틀렸고 그때마다 제품 결함처럼 보였다.
 *   ★**「안 보인다」는 「없다」가 아니다** — 이 저장소가 다른 축에서 반복해 만난 그 형태다.
 */
const snap = async (page) => {
  /* ⚠️★`locator(...).innerText()` 는 **가시성을 기다린다** — 폴링으로 계속 재렌더되는 화면에서는
   *   타임아웃이 나고 스냅이 빈다(실측: 소프트잠금 호스트에서 `#app`·`body` 둘 다 실패).
   *   ⇒ **기다리지 않는 `evaluate`** 로 읽는다. ★스냅은 **판정 재료**라 비면 그만큼 못 가른다. */
  try {
    const txt = await page.evaluate(() => {
      const n = document.getElementById('app') || document.body;
      return n ? n.innerText : '';
    });
    return String(txt || '').replace(/\s+/g, ' ').slice(0, 220) || '(빈 화면)';
  } catch { return '(화면을 못 읽었다)'; }
};

/* ★보이기를 기다리는 몫은 `seeFirst` 로 판별한다(`0319 §5`(B)) — 늦으면 이어 기다려 누르고, 안 보이면 거짓. */
const clickIf = async (page, sel, ms = 1500) => {
  const l = page.locator(sel).first();
  if ((await seeFirst([{ loc: l, label: sel, budget: ms }])).kind === '안보임') return false;
  try { await l.click(); return true; } catch { return false; }
};

/**
 * ★**방을 서버에 직접 만든다** — 호스트 화면을 거치지 않는다.
 *   왜: 이 하네스가 재는 것은 **합류 이후의 판**이고, 호스트 방 생성은 `flow-qa`·기존 E2E 가 이미 지난다.
 *   ⚠️ 그래서 「호스트 화면이 방을 만드나」는 **이 하네스가 안 보는 것**이다(위 상한에 적었다).
 */
async function createRoom(request, kind, closeFriends) {
  /* ⚠️ `action` 은 **쿼리스트링**이다(`mock-api.mjs:245` — `url.searchParams.get('action')`).
   *   ★첫 판은 body 에 넣었고 넷 다 `unknown_action` 으로 멈췄다. **하네스의 결함이었고**
   *   `환경` 갈래가 그것을 **결함 칸에서 떼어 놓았다** — 갈래를 나눈 값이 그 자리에서 났다. */
  const r = await request.post(`${base()}/api/room.php?action=create`, {
    data: { kind, birth: BIRTHS[0], nickname: NAMES[0], closeFriends },
  });
  return r.json();
}

/**
 * 한 판을 걷는다 — 멈춘 걸음과 이유를 돌려준다.
 * @param {object} [opt] ★**뮤테이션 구멍** — 셀렉터를 갈아끼워 「한 걸음을 끊는」다.
 *   이 구멍이 없으면 「안이어짐 0」이 **잣대가 없어서인지 정말 이어져서인지** 못 가른다.
 */
async function walk(browser, round, opt = {}) {
  /* ★★호스트 관점은 **방을 UI 로 만든다**(지시 `0100` 조건 1ⓐ). 게스트 관점은 종전대로
   *   서버에 직접 만든다 — 그쪽이 재는 것은 **합류 이후**이기 때문이다(`0099` §A-6 상한). */
  if (round.mode === 'room') return walkRoom(browser, round, opt);
  if (round.role === 'host' || round.role === 'cross') return walkHost(browser, round, opt);
  const openBoardSelector = opt.openBoardSelector || '[data-act="openBoard"]';
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT }));
  await fixClock(ctx);
  const errors = [];
  const done = [];
  let stopAt = null, stopKind = null, stopWhy = '';
  const stop = (step, kind, why) => { stopAt = step; stopKind = kind; stopWhy = why; };

  try {
    const kind = round.people <= 2 ? 'pair' : 'party';
    const room = await createRoom(ctx.request, kind, false);
    if (!room || !room.roomId) {
      // ⚠️ 아직 페이지를 안 열었다 — 여기선 응답 자체가 화면 대신이다.
      stop('진입', '환경', `목 백엔드가 방을 안 만들었다: ${JSON.stringify(room)}`);
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: '(페이지 이전)' };
    }

    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e && e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await seed(page, 0);

    /* ── ① 진입 — 무설치 합류 착지(`public/join.html`) ── */
    /* ⚠️ 딥링크는 **`?room=<id>`** 다(`web/join.js:102` `parseRoomId` — `location.search`).
     *   ★첫 판은 `#/party/<id>`(그건 **`web/app.js` 쪽 형태**)를 썼고 `roomId` 가 `null` 이 돼
     *   코드 수동 입력 폼이 떴다 — 그래서 코드 방식 두 판이 「합류」에서 조용히 어긋났다.
     *   **하네스의 결함이었다.** 두 형태가 다르다는 사실 자체가 이 회차의 관측 하나다. */
    await page.goto(`${base()}/public/join.html?room=${room.roomId}`, { waitUntil: 'domcontentloaded' });
    await boot(page, '게스트 join.html');
    if (!(await sees(page, '초대받은 모임에 참여해요'))) { // = join.title (0451③)
      stop('진입', '화면없음', '합류 폼이 안 뜬다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('진입');

    /* ── ② 합류 — 방식에 따라 한 명 또는 여러 명 ── */
    if (round.mode === 'pass') {
      // 세그먼트가 있어야 돌려 쓰기로 갈 수 있다.
      if (!(await clickIf(page, '[data-mode="pass"]'))) {
        stop('합류', '안이어짐', '`5a-2` 세그먼트가 없어 돌려 쓰기로 못 간다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
      if (!(await sees(page, '다음 사람에게 넘기기'))) {
        stop('합류', '안이어짐', '돌려 쓰기로 갔는데 넘기기 CTA 가 없다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
      // 호스트(1번)는 방 생성 때 이미 들어갔다 → 2번째부터 넣는다.
      for (let i = 1; i < round.people; i += 1) {
        await page.fill('[data-role="birth"]', BIRTHS[i].replace(/-/g, '.'));
        await page.fill('[data-role="nick"]', NAMES[i]);
        await clickIf(page, '[data-act="join"]');
        await page.waitForTimeout(350);
      }
      if (!(await clickIf(page, '[data-act="pass-done"]', 2500))) {
        stop('합류', '안이어짐', '「다 넣었어요」로 대기/보드로 못 넘어간다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
    } else {
      await page.fill('[data-role="birth"]', BIRTHS[1].replace(/-/g, '.'));
      await page.fill('[data-role="nick"]', NAMES[1]);
      if (!(await clickIf(page, '[data-act="join"]'))) {
        stop('합류', '안이어짐', '합류 버튼을 못 눌렀다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
      // 나머지는 서버에 직접 넣는다(다른 사람의 기기를 흉내낸다).
      for (let i = 2; i < round.people; i += 1) {
        await ctx.request.post(`${base()}/api/room.php?action=join`, {
          data: { roomId: room.roomId, birth: BIRTHS[i], nickname: NAMES[i] },
        });
      }
    }
    done.push('합류');

    /* ── ③ 대기 — 합류 완료 화면(파티) 또는 완성 화면(페어) ── */
    const waited = await seesEither(page, ['모임에 들어왔어요', 5000], ['궁합을 완성했어요', 3000]);
    if (!waited) {
      stop('대기', '안이어짐', '합류 뒤 대기/완료 화면이 안 뜬다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('대기');

    /* ★0440 흔들림 보강①: 보드는 「보드 열기」를 누른 순간의 로스터로 굳고(`web/join.js` `openBoard()` → `stopGuestPoll()`) 손님은 나머지 인원이 서버에 들어간 직후 84~332ms 안에 누른다 — 대기실 「N명 합류」 가 round.people 이 될 때까지 기다린 뒤 누른다(상한 POLL_WAIT_MS · 못 차도 멈추지 않는다: 굳은 인원은 queueOpenVerdict 가 잰다). */
    if (round.people >= 3 && kind === 'party') {
      await page.waitForFunction((n) => (document.body.innerText || '').includes(`${n}명 합류`), round.people, { timeout: POLL_WAIT_MS }).catch(() => {});
    }

    /* ── ★페어(2인)는 여기서 게스트의 몫이 끝난다 ── */
    if (kind === 'pair') {
      stop('개시', '역할밖',
        '2인 방은 **소프트잠금** — 게스트는 「완성」까지고 개시·판·카드는 **호스트 화면**의 몫이다'
        + '(`web/join.js:350` → `renderJoinedPair` · `web/screens/join-pair.js` 「결과는 상대의 화면에서 열려요」). '
        + '★호스트 쪽(`web/app.js` `#/couple` 소프트잠금)은 **이 하네스가 안 걷는다**');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, roleOwner: '호스트' };
    }

    /* ── ④ 개시 — 보드 열기(파티) ── */
    const opened = await clickIf(page, openBoardSelector, 4000);
    if (!opened) {
      stop('개시', '안이어짐', `보드를 여는 컨트롤(\`${openBoardSelector}\`)이 없다`);
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('개시');

    /* ── ⑤ 판 — 보드가 그려졌나 ── */
    const BSEL = BOARD_ON ? '.board-card, .board-roles, .board-queue' : '.board-card, .board-roles';
    const board = await seesLoc(page.locator(BSEL).first(), BSEL, 6000);
    if (!board) {
      stop('판', '안이어짐', '보드 카드가 안 그려진다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('판');

    /* ── ⑥ 카드 — 카드가 몇 장인가(1장 이상) ── */
    QUEUE_CLICKS.set(round.id, await openQueueAll(page));
    {
      const qv = queueOpenVerdict({ boardOn: BOARD_ON, people: round.people, ...QUEUE_CLICKS.get(round.id) });
      if (qv) { stop('카드', '안이어짐', qv); return { ...round, done, stopAt, stopKind, stopWhy, errors, cards: 0 }; }
    }
    const cards = await page.locator('.board-card').count();
    if (cards < 1) {
      stop('카드', '안이어짐', '보드는 떴는데 카드가 0장이다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, cards };
    }
    done.push('카드');

    /* ── ⑦ 결과·보관 — 공유/저장으로 이어지나 ──
     *   ⚠️ 라벨은 **`t()` 값**으로 찾는다(`result.share`·`board.shareAll`·`seat.share`).
     *   ★첫 판은 `[data-act="share"]` 같은 **있지도 않은 훅**을 찾았고 두 판을 「안이어짐」으로
     *   잘못 세웠다 — **하네스의 결함이 제품 결함으로 보이던 자리**다(이 회차 세 번째). */
    /* ⚠️ `text=A, text=B` 는 **셀렉터 리스트가 아니다**(Playwright 는 통째로 한 문자열로 읽는다).
     *   ★네 번째 셀렉터 실수였고, 화면 스냅에 「모임 공유」가 **찍혀 있어서** 잡았다 —
     *   ⇒ **스냅을 붙인 값이 그 자리에서 났다.** 정규식 하나로 본다. */
    /* ⚠️★`:visible` — 위 호스트 걸음과 같은 이유다(2026-09-02 · 0154). 숨은 첫 매치에 묶이면
     *   **보이지 않는 것을 기다리다** 「없다」로 판정한다. */
    const keep = await seesLoc(page.locator('button:visible', { hasText: /공유|저장/ }).first(), 'button 공유|저장', 3000);
    if (!keep) {
      stop('결과·보관', '안이어짐', '판 뒤에 남길(공유·저장) 자리가 없다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, cards, at: await snap(page) };
    }
    done.push('결과·보관');
    return { ...round, done, stopAt: null, stopKind: null, stopWhy: '', errors, cards };
  } catch (e) {
    /* ⚠️ 하네스 예외는 **환경**이다 — 제품이 멈춘 것이 아니라 **내 도구가 멈춘 것**이다.
     *   ★이 갈래가 없으면 내 실수가 제품 결함으로 올라간다(이 회차에 세 번 그럴 뻔했다). */
    stop(STEPS[done.length] || '진입', '환경', `하네스 예외: ${String(e && e.message).slice(0, 120)}`);
    return { ...round, done, stopAt, stopKind, stopWhy, errors, at: '(예외)' };
  } finally {
    await ctx.close().catch(() => {});
  }
}

/**
 * ★★**호스트 관점 — 그리고 `cross` 면 한 방에서 게스트까지**(지시 `0100` 조건 1ⓐⓑ).
 *
 * 호스트 걸음 매핑(게스트와 **같은 이름**을 쓴다 — 그래야 판 기준으로 합칠 수 있다):
 *   진입 = 홈이 뜬다 · 합류 = **방을 만든다**(UI) · 대기 = 대기실 · 개시 = 보드 열기
 *   판/카드 = 보드·카드 · 결과·보관 = 공유/저장
 * ⚠️★**「합류」의 뜻이 역할마다 다르다** — 호스트에겐 **방 생성**이다. 같은 칸에 다른 동작이
 *   들어가므로 **그 사실을 여기 적어 둔다**(안 적으면 판 기준 합계가 무엇을 셌는지 모른다).
 */
async function walkHost(browser, round, opt = {}) {
  const openBoardSelector = opt.openBoardSelector || '[data-act="openBoard"]';
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT }));
  await fixClock(ctx);
  const errors = [];
  const done = [];
  let stopAt = null, stopKind = null, stopWhy = '';
  const stop = (s, k, w) => { stopAt = s; stopKind = k; stopWhy = w; };
  let page = null;
  const out = async (extra = {}) => ({ ...round, done, stopAt, stopKind, stopWhy, errors,
    at: page ? await snap(page) : '(페이지 이전)', ...extra });

  try {
    page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e && e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await seed(page, 0);

    /* ★★**2인과 5인은 호스트 경로가 다르다**(2026-08-26 실측으로 갈랐다).
     *   · 5인 = 홈 「방 만들기」 → `mountRoomCreate` → `kind:'party'` → 대기실 → 보드 열기
     *   · 2인 = **`#/couple` 「혼자 시작하기」** → `startSoftLock` → `kind:'pair'` → 반쪽 결과 →
     *          상대 합류를 폴링이 감지하면 **해금**(`room-unlock`)
     *   ⚠️★첫 판은 둘 다 홈 경로로 걸었고 **2인도 `party` 방이 만들어졌다**(카드 10장이 그 증거다).
     *   그러면 게스트 쪽이 `renderJoinedPair` 가 아니라 파티 UI 로 착지해 **다른 판을 잰다.**
     *   ★**같은 이름의 다른 판을 재고 초록을 얻을 뻔했다.** */
    const kind = round.people <= 2 ? 'pair' : 'party';
    const soft = kind === 'pair';

    /* ── ① 진입 ── */
    await page.goto(`${base()}/public/index.html#${soft ? '/couple?s=date' : '/'}`,
      { waitUntil: 'domcontentloaded' });
    const entered = soft ? await sees(page, '혼자 시작하기', 6000) : await sees(page, '방 만들기', 6000);
    if (!entered) {
      stop('진입', '화면없음', soft ? '`#/couple` 에 「혼자 시작하기」가 없다' : '홈에 「방 만들기」가 없다');
      return out();
    }
    done.push('진입');

    /* ── ② 합류 = **방 생성**(호스트에겐 이것이 합류다) ── */
    if (soft) {
      // 소프트잠금은 **본인 생일**만 받는다 — 넣어야 「혼자 시작하기」가 열린다.
      await page.locator('[data-role="birth"], input[inputmode="numeric"]').first()
        .fill(BIRTHS[0].replace(/-/g, '.')).catch(() => {});
      if (!(await clickIf(page, 'text=혼자 시작하기', 4000))) {
        stop('합류', '안이어짐', '본인 생일을 넣어도 「혼자 시작하기」를 못 눌렀다');
        return out();
      }
    } else {
      if (!(await clickIf(page, '[data-act="createRoom"]', 3000))) {
        stop('합류', '안이어짐', '홈의 「방 만들기」를 못 눌렀다');
        return out();
      }
      if (!(await clickIf(page, '[data-act="create"]', 4000))) {
        stop('합류', '안이어짐', '방 생성 화면의 만들기 버튼이 없다');
        return out();
      }
    }
    done.push('합류');

    /* ── ③ 대기 — 대기실(파티) 또는 반쪽 결과(소프트잠금) ── */
    if (!(await sees(page, '참여 코드', 8000))) {
      stop('대기', '안이어짐', soft ? '반쪽 결과에 참여 코드가 안 뜬다' : '방을 만들었는데 대기실이 안 뜬다');
      return out();
    }
    done.push('대기');

    /* ── ★교차: 게스트를 **같은 방**에 넣는다 ── */
    let guest = null;
    if (round.role === 'cross') {
      const code = await page.locator('text=/^\\d{6}$/').first().innerText().catch(() => '');
      if (!/^\d{6}$/.test(code.trim())) {
        stop('대기', '안이어짐', `대기실에서 6자리 코드를 못 읽었다(읽은 값: ${JSON.stringify(code)})`);
        return out();
      }
      const gctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT }));
      await fixClock(gctx);
      guest = await gctx.newPage();
      guest.on('pageerror', (e) => errors.push(`[guest] ${String(e && e.message)}`));
      await seed(guest, 1);
      await guest.goto(`${base()}/public/join.html`, { waitUntil: 'domcontentloaded' });
      if (!(await sees(guest, '초대받은 모임에 참여해요', 5000))) {
        stop('합류', '안이어짐', '[교차] 게스트 합류 폼이 안 뜬다');
        return out({ guestAt: await snap(guest) });
      }
      await guest.fill('[data-role="code"]', code.trim());
      await guest.fill('[data-role="birth"]', BIRTHS[1].replace(/-/g, '.'));
      await guest.fill('[data-role="nick"]', NAMES[1]);
      if (!(await clickIf(guest, '[data-act="join"]', 3000))) {
        stop('합류', '안이어짐', '[교차] 게스트가 합류 버튼을 못 눌렀다');
        return out({ guestAt: await snap(guest) });
      }
      const ok = await seesEither(guest, ['모임에 들어왔어요', 6000], ['궁합을 완성했어요', 4000]);
      if (!ok) {
        stop('대기', '안이어짐', '[교차] 게스트가 합류 뒤 대기/완성 화면에 못 닿는다');
        return out({ guestAt: await snap(guest) });
      }
      // 나머지 인원은 서버로(다른 사람들의 기기를 흉내낸다).
      for (let i = 2; i < round.people; i += 1) {
        await ctx.request.post(`${base()}/api/room.php?action=join`, {
          data: { roomId: undefined, code: code.trim(), birth: BIRTHS[i], nickname: NAMES[i] },
        });
      }
    } else {
      // 호스트 단독 판 — 나머지 인원을 서버로 채운다(개시 하한 2명).
      const code = await page.locator('text=/^\\d{6}$/').first().innerText().catch(() => '');
      for (let i = 1; i < round.people; i += 1) {
        await ctx.request.post(`${base()}/api/room.php?action=join`, {
          data: { code: code.trim(), birth: BIRTHS[i], nickname: NAMES[i] },
        });
      }
    }

    /* ── ④ 개시 ──
     *   · 파티 = 호스트가 **보드 열기**를 누른다(폴링이 로스터를 채운 뒤)
     *   · 소프트잠금 = ★**누르는 것이 없다.** 상대가 합류하면 **폴링이 스스로 해금**한다
     *     (`web/app.js` `softRevealFull`). ⇒ 여기서 개시는 **기다림**이다. */
    await page.waitForTimeout(POLL_WAIT_MS);
    if (soft) {
      /* ⚠️★**클래스로 찾지 않는다** — 해금 뷰는 `.board-card` 가 아니라 `.result-view` 다.
       *   ★이 회차의 **다섯 번째** 셀렉터 실수가 그 자리였다. ⇒ **화면에 뜨는 말**로 본다:
       *   해금되면 「둘의 케미가 완성됐어요!」가 뜨고, 잠겨 있으면 「…열려요」가 남는다. */
      const unlocked = await sees(page, '완성됐어요', GUEST_FOLLOW_MS);
      if (!unlocked) {
        stop('개시', '안이어짐',
          `[소프트잠금] 상대가 합류했는데 상한 ${Math.round(SEE_CEIL_MS / 1000)}초 안에 해금이 안 된다(예산 ${Math.round(GUEST_FOLLOW_MS / 1000)}초)`);
        return out();
      }
    } else if (!(await clickIf(page, openBoardSelector, 6000))) {
      stop('개시', '안이어짐', `호스트 대기실에 보드 여는 컨트롤(\`${openBoardSelector}\`)이 없다`);
      return out();
    }
    done.push('개시');

    /* ── ★개시가 **이동인가**(2026-09-02 · 지시 0154 조건 1ⓔ) ──
     *   ★**이 하네스가 이 축을 안 봤다.** 그래서 「가득 찬 버튼을 눌렀는데 주소도 안 바뀌고
     *   대기실이 그대로 남아 아래에 보드가 이어 붙는」 상태가 **3/3 초록**이었다(Kenny 가 눈으로 잡았다).
     *   ⇒ 파티(보드) 판에서는 **주소가 바뀌고 대기실이 사라졌는지**를 같이 든다.
     *   ⚠️소프트잠금(2인)은 **누르는 것이 없다** — 해금은 폴링이 한다 ⇒ 이 축의 대상이 아니다. */
    if (!soft) {
      /* ⚠️★**즉시 재지 않는다** — 해시를 바꾸면 라우터가 **비동기로** 다시 그린다.
       *   첫 판은 클릭 직후 한 번만 읽었고, 부하가 걸린 전체 실행에서 **아직 안 그려진 대기실**을 보고
       *   「전환이 아니다」로 **거짓 빨강**을 냈다(실측: 단독 실행은 통과 · 게이트 실행만 실패).
       *   ⇒ **전환이 끝날 때까지 기다렸다가** 판정한다(상한 6초). 상한을 넘으면 그때가 진짜 결함이다. */
      const nav = await page.waitForFunction(() => {
        const el = document.querySelector('[data-act="shareInvite"]');
        const waitingVisible = !!el && el.offsetParent !== null;
        return (location.hash.startsWith('#/board') && !waitingVisible)
          ? { hash: location.hash, waitingVisible }
          : null;
      }, null, { timeout: 6000 }).then((h) => h.jsonValue()).catch(async () => page.evaluate(() => ({
        hash: location.hash,
        waitingVisible: !!document.querySelector('[data-act="shareInvite"]')
          && document.querySelector('[data-act="shareInvite"]').offsetParent !== null,
      })));
      /* ⚠️★**걸음을 새로 만들지 않는다** — `STEPS` 는 두 역할이 공유하는 7걸음이고, 게스트 판엔
       *   이 축이 없다(게스트는 눌러서 가지 않고 **따라간다**). 여기서 8번째를 만들면
       *   **게스트 판이 영영 7/8** 이 된다. ⇒ **개시의 성질**로 든다(같은 걸음, 더 좁은 잣대). */
      /* ★라우트 이름을 **문자열로** 든다 — `render-coverage` 는 하네스가 **인용부호 안에** 적은
       *   `'#/…'` 로 「그 라우트를 돈다」를 센다. 정규식 리터럴로만 적으면 **도는데 안 도는 것으로** 세어진다
       *   (실측: 그 상태로 `render coverage` 가 `#/board` 를 「안 도는 것 1」로 냈다). */
      const BOARD_ROUTE = '#/board';
      if (!nav.hash.startsWith(BOARD_ROUTE)) {
        stop('개시', '안이어짐',
          `보드 열기가 **주소를 안 바꾼다**(지금 \`${nav.hash || '(빈 해시)'}\`) — 버튼이 「간다」를 약속하고 안 간다`);
        return out();
      }
      if (nav.waitingVisible) {
        stop('개시', '안이어짐', '주소는 바뀌었는데 **대기실이 그대로 보인다** — 전환이 아니라 덧붙이기다');
        return out();
      }
    }

    /* ── ⑤⑥ 판·카드 ──
     *   ⚠️ 소프트잠금은 **보드 카드가 아니다** — 2인 궁합 결과(축 막대·점수)다.
     *   ★같은 걸음 이름 아래 **다른 산출물**을 센다. 그 사실을 여기 적는다. */
    const boardSel = soft ? '.result-view' : (BOARD_ON ? '.board-card, .board-roles, .board-queue' : '.board-card, .board-roles');
    const board = await seesLoc(page.locator(boardSel).first(), boardSel, 8000);
    if (!board) { stop('판', '안이어짐', '호스트 화면에 결과가 안 그려진다'); return out(); }
    done.push('판');
    /* ⚠️ 소프트잠금 결과는 **카드 클래스가 한 가지가 아니다**(`card`·`discovery-chips`·섹션).
     *   ⇒ `evaluate` 로 **결과 뷰의 블록 자식 수**를 센다(기다리지 않는다 · 위 `snap` 과 같은 이유). */
    const cards = soft
      ? await page.evaluate(() => {
        const rv = document.querySelector('.result-view');
        return rv ? rv.querySelectorAll(':scope > *').length : 0;
      })
      : (QUEUE_CLICKS.set(round.id, await openQueueAll(page)), await page.locator('.board-card').count());
    if (!soft) {
      const qv = queueOpenVerdict({ boardOn: BOARD_ON, people: round.people, ...QUEUE_CLICKS.get(round.id) });
      if (qv) { stop('카드', '안이어짐', qv); return out({ cards }); }
    }
    if (cards < 1) { stop('카드', '안이어짐', '결과는 떴는데 내용이 0개다'); return out({ cards }); }
    done.push('카드');

    /* ── ⑦ 결과·보관 ──
     *   ⚠️★**`:visible` 을 안 붙이면 숨은 첫 요소에 묶인다**(2026-09-02 · 지시 0154 실측).
     *   `.first()` 는 **DOM 순서의 첫 매치**를 잡는다. 보드가 화면 전환이 되면서 대기실이
     *   `hidden` 으로 남자, 그 첫 매치가 **대기실의 「초대 링크 공유」**가 됐고 영영 안 보였다.
     *   ★그리고 그 사실이 **앞 판의 초록이 무엇이었는지**를 말해 준다 — 이 걸음은 그동안
     *   **보드의 공유가 아니라 대기실의 초대 공유**를 잡고도 통과하고 있었다(실측: 보드에는
     *   「공유」·「전체 공유하기」·「저장하기」×5 가 따로 있다). ⇒ 이제 **보이는 것만** 센다. */
    const keep = await seesLoc(page.locator('button:visible', { hasText: /공유|저장/ }).first(), 'button 공유|저장', 4000);
    if (!keep) { stop('결과·보관', '안이어짐', '판 뒤에 남길 자리가 없다'); return out({ cards }); }
    done.push('결과·보관');

    /* ── ★교차: **게스트도 자기 몫의 끝에 닿나** ──
     *   ⚠️★**「둘 다 결과를 본다」가 두 역할에 같은 뜻이 아니다.**
     *   파티는 게스트도 **보드**를 본다. 소프트잠금은 게스트가 **「완성」까지**이고
     *   결과는 **상대(호스트) 화면에서** 열린다 — 그게 설계다(`join-pair.js`).
     *   ⇒ **완주 = 각 역할이 「설계가 배정한 끝」에 닿는 것**으로 잰다. 파티의 잣대를
     *   소프트잠금에 대면 **설계를 결함으로 세게 된다**(`0099` 가 배운 그 자리). */
    if (round.role === 'cross' && soft) {
      const guestDone = await sees(guest, '케미를 완성했어요', 4000);
      if (!guestDone) {
        stop('결과·보관', '안이어짐', '[교차·소프트잠금] 게스트가 「완성」 화면에 못 닿는다');
        return out({ cards, guestAt: await snap(guest) });
      }
      return { ...round, done, stopAt: null, stopKind: null, stopWhy: '', errors, cards,
        guestRoleEnd: '완성(설계상 게스트의 끝 — 결과는 호스트 화면에서 열린다)',
        at: await snap(page) };
    }
    if (round.role === 'cross') {
      /* ⚠️★**폴링의 시간축이 여기서 커진다**(지시 `0100` 조건 1ⓖ). 게스트 화면은
       *   호스트가 개시한 뒤 **폴링으로만** 갱신된다. 하네스는 폴링을 **기다린다** —
       *   기다린 시간을 수로 남긴다(안 남기면 「따라온다」가 몇 초짜리인지 모른다).
       *   ⚠️`0319 §5`(B) 판별을 **안 건다** — 여기 거짓은 멈춤이 아니라 「자동 추종 ↔ 직접 열기」 갈래다
       *   (늦게 따라와도 아래 직접 열기가 받는다 · `GUEST_FOLLOW_MS` 가 그 갈래의 뜻을 정한다). */
      const t0 = Date.now();
      const guestSees = await guest.locator(BOARD_ON ? '.board-card, .board-roles, .board-queue' : '.board-card, .board-roles').first()
        .waitFor({ state: 'visible', timeout: GUEST_FOLLOW_MS }).then(() => true).catch(() => false);
      const waited = Date.now() - t0;
      if (!guestSees) {
        const opened = await clickIf(guest, openBoardSelector, 3000);
        if (!opened) {
          stop('결과·보관', '안이어짐',
            `[교차] 호스트가 열었는데 게스트가 ${Math.round(GUEST_FOLLOW_MS / 1000)}초 안에 결과에 못 닿는다`);
          return out({ cards, guestWaitedMs: waited, guestAt: await snap(guest) });
        }
        const gq = queueOpenVerdict({ boardOn: BOARD_ON, people: round.people, ...(await openQueueAll(guest)) });
        if (gq) { stop('결과·보관', '안이어짐', `[교차·게스트 직접 열기] ${gq}`); return out({ cards, guestWaitedMs: waited, guestAt: await snap(guest) }); }
        const after = await seesLoc(guest.locator('.board-card').first(), '.board-card', 6000);
        if (!after) {
          stop('결과·보관', '안이어짐', '[교차] 게스트가 직접 열어도 보드가 안 그려진다');
          return out({ cards, guestWaitedMs: waited, guestAt: await snap(guest) });
        }
        return { ...round, done, stopAt: null, stopKind: null, stopWhy: '', errors, cards,
          guestWaitedMs: waited, guestOpenedSelf: true, at: await snap(page) };
      }
      /* ★G1(qa R6 · 0438 11:1x) — 폴링으로 자동 추종한 게스트도 켜짐 모드면 **큐 화면을 거쳐야** 한다(config 늦은 손님이 큐 없이 전체 보드를 그리는 길 = R5-X2 와 같은 축). 큐 누름 0 이면 FAIL. */
      const gqf = queueOpenVerdict({ boardOn: BOARD_ON, people: round.people, ...(await openQueueAll(guest)) });
      if (gqf) { stop('결과·보관', '안이어짐', `[교차·게스트 자동 추종] ${gqf}`); return out({ cards, guestWaitedMs: waited, guestAt: await snap(guest) }); }
      return { ...round, done, stopAt: null, stopKind: null, stopWhy: '', errors, cards,
        guestWaitedMs: waited, guestOpenedSelf: false, at: await snap(page) };
    }
    return { ...round, done, stopAt: null, stopKind: null, stopWhy: '', errors, cards, at: await snap(page) };
  } catch (e) {
    stop(STEPS[done.length] || '진입', '환경', `하네스 예외: ${String(e && e.message).slice(0, 120)}`);
    return out();
  } finally {
    await ctx.close().catch(() => {});
  }
}

/* ═════════════════════════════════════════════════════════════════════════════════════════════════
 * ★★**두 사람 방 걷기**(2026-11-02 · 판정 `0393 §2-5` · `0394 §3-3` RW 행) — v2 `#/v2/room` ↔ `join.html?room=`.
 *
 * 사람이 대신 누르는 길 0(두 기기 모두 브라우저가 누른다 · 상대 몫만 서버 호출로 흉내내는 판은 아래에 적는다) · 한국어 · 두 역할.
 *
 * 칸별 뜻(같은 이름, 다른 동작 — 안 적으면 합계가 무엇을 셌는지 모른다):
 *   진입   호스트 = 홈 → 상황 카드(소개팅) → `#/v2/couple`(문 `v2CoupleDoor` 로 `#/couple` 이 갈음된다) → 「초대 링크로 같이 보기」가 보임
 *          손님   = `join.html?room=` 착지(19b 가 뜬다)
 *   합류   호스트 = 링크를 눌러 **방을 만든다**(19a · 주소가 `#/v2/room?id=` 로 갈음) · 손님 = 생일 · 이름 → 「들어가기」
 *   대기   호스트 = 19a 에서 6자리 코드를 읽음 · 손님 = 걸음 화면(관계 고르기 19d)에 닿음
 *   개시   호스트 = **해금**(조작 0 — 폴링이 한다) 뒤 관계 고르기 → 「걸음 시작」 → 걸음 ① 보임 · 손님 = 관계 고르기 → 걸음 ① 보임
 *   판     걸음 ①(굴리기 → 다음) ② ③ → ④ 가 보임
 *   카드   걸음 카드 ≥ 1
 *   결과·보관  ④ 「구 만지기」 → 드러남(`data-reveal=done`) → 공유 단추가 보임
 * ★플래그 켬: `v2CoupleDoor` · `v2Share` 를 **브라우저 1대 저장소 오버라이드**(`lumi:flagOverrides`)로 핀한다 — 두 값은 코드 기본값 false 이지만
 *   (`web/flags.js:60` · `:65`) kr 설정은 둘 다 true 다(`locale/kr/config.json:16-17` · 10-27 `db5658e` 부터 · 아래 서버 `/locale/kr/config.json` 을 디스크 그대로 서빙해 true 를 받는다).
 *   그러니 오버라이드는 켜는 것이 아니라 **받은 값을 고정하는 중복 핀**이다. **이 판은 「켜진 뒤의 길」을 잰다.**
 * ★시계: 방의 날(`day`)을 서버(목)가 **서버 시계 ±1 일**로 거른다 ⇒ 옛 판의 고정일(2026-08-05)을 쓰면 `invalid_day` 로 방이 안 만들어진다.
 *   ⇒ 이 판 브라우저 시계 = **실행일 09:00 KST 로 고정**(같은 날 N 회 동일 · **날이 바뀌면 값이 달라질 수 있다** — 출력 머리에 날짜를 찍는다).
 * ⚠️상대 몫을 서버 호출로 흉내내는 판: `두사람·호스트` · `두사람·상대보기왕복`(손님 합류 = `room.php?action=join`) · `두사람·손님`(방 만들기 = `action=create`).
 *   두 기기가 **모두 브라우저**인 판은 `★두사람·교차` · `두사람·재입장`뿐이다.
 * ═════════════════════════════════════════════════════════════════════════════════════════════════ */
/* ★보드 네 플래그(G-open 가지가 kr 설정을 true 로 켠다) — **기본 모드(기준선)는 꺼짐으로 고정**한다(핀).
 *   `--board-on`(`BOARD_ON`) 모드는 **핀을 넣지 않는다** — config 가 켠 길 그대로이고, 보드는 카드 0 에서 시작하는 큐 화면(`.board-queue`)이라
 *   `openQueueAll`(「하나 열기」 `.board-queue__open` 을 다 열릴 때까지 누른다 · 게이트가 있으면 「받는다」 먼저)로 연 뒤 옛 카드 걸음이 이어진다. */
const BOARD_OFF = { boardQueue: false, boardEvent: false, boardReplay: false, boardSeal: false };
const V2_FLAGS = JSON.stringify({ v2EntryScreens: false, v2CoupleDoor: true, v2Share: true, v2PairReveal: false /* 2026-11-23 kr 설정이 켜짐 — 이 걸음은 「다음」이 바로 보이는 꺼짐 기준선(켜짐 면은 v2RoomPickBrowser BR2~4) */, ...(BOARD_ON ? {} : BOARD_OFF) });

/** 큐 화면이 서 있으면 「하나 열기」를 다 열릴 때까지 누른다(게이트 `.board-queue__gate-accept` 가 있으면 먼저 받는다). {clicks, items} 를 돌려준다 · 큐가 없으면 0/0(꺼짐 길과 2인 소프트잠금은 그대로). */
async function openQueueAll(page) {
  if (!BOARD_ON) return { clicks: 0, items: 0 };
  const q = page.locator('.board-queue').first();
  if (!(await q.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false))) return { clicks: 0, items: 0 };
  const accept = page.locator('.board-queue__gate-accept:visible').first();
  if (await accept.count()) await accept.click({ timeout: 2000 }).catch(() => {});
  /* 이름 있는 보드는 「하나 열기」 대신 뒤집은 카드를 고른다(P5 2번) — 아직 안 연 뒷면도 같은 손. */
  const openBtn = page.locator('.board-queue__open, .board-queue__back:not([data-opened])').first();
  let n = 0;
  for (let guard = 0; guard < 60; guard += 1) {
    /* ★대기 조건 명시(0438 11:1x · run2 첫 판 누름 3 의 원인 닫기): 눌린 직후 단추가 잠깐 안 보이거나 비활성인 순간(다음 항목 그리기·폴링 재그리기)에
     *   곧바로 break 하면 도중에 끝난다 — 보이고 활성이 될 때까지 최대 1.5초 기다린 뒤에도 아니면(= 정말 다 열림) 끝낸다. */
    const ready = await openBtn.waitFor({ state: 'visible', timeout: 1500 }).then(() => true).catch(() => false);
    if (!ready || !(await openBtn.isEnabled().catch(() => false))) {
      await page.waitForTimeout(300);
      if (!(await openBtn.isVisible().catch(() => false)) || !(await openBtn.isEnabled().catch(() => false))) break;
    }
    await openBtn.click({ timeout: 2000 }).catch(() => {});
    n += 1;
  }
  /* ★누른 횟수 ≠ 열린 횟수(qa R6 G2) — 열기 전 항목도 DOM 에 `.board-queue__item` 으로 숨어 있다. 보이는 항목이 0 이면 눌렀어도 0 으로 센다. */
  if (n > 0 && (await page.locator('.board-queue__item:visible').count()) < 1) return { clicks: 0, items: 0 };
  /* ★항목 수 = 같은 큐 DOM 의 `.board-queue__item` 전부(숨은 것 포함) — 기대 누름 수의 정의(판정은 queueOpenVerdict). */
  /* ★0440: 굳은 인원 = 보드 머리 「N명이 함께 보는 중」(못 읽으면 null). */
  const viewing = await page.evaluate(() => { const m = new RegExp('(\\d+)명이 함께 보는 중').exec(document.body.innerText || ''); return m ? Number(m[1]) : null; }).catch(() => null);
  return { clicks: n, items: await page.locator('.board-queue__item').count(), viewing };
}
const ROOM_LINK_SEL = 'a[href="#/v2/room"]';
const GUEST_BIRTH_DIGITS = BIRTHS[1].replace(/-/g, '');
/** 접힌 행(부르는 이름 · 태어난 시)을 먼저 누른다 — `web/v2*.test.js` 의 `OPEN_FOLD` 와 같은 손(여기선 편 행 수를 돌려준다). */
const OPEN_FOLD = () => {
  const rows = [...document.querySelectorAll('[data-act="optRow"]')];
  for (const r of rows) r.click();
  if (document.activeElement) document.activeElement.blur();
  return rows.length;
};
/** 방의 날 — 서버(목) 시계 기준 로컬 날짜. */
export function walkDay() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
async function roomDevice(browser, seedMap, errors, tag) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT }));
  await ctx.clock.setFixedTime(new Date(`${walkDay()}T09:00:00+09:00`));
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seedMap);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[${tag}] ${String(e && e.message)}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${tag}] ${m.text()}`); });
  return { ctx, page };
}
const HOST_SEED = () => ({
  'lumi:selfBirth': BIRTHS[0], 'lumi:selfName': NAMES[0], 'lumi:selfBirthHour': '10', 'lumi:ageConfirmed': '1',
  'lumi:anonId': 'walk-anon-0001', 'lumi:flagOverrides': V2_FLAGS,
});
const GUEST_SEED = () => ({ 'lumi:anonId': 'walk-anon-0002', 'lumi:flagOverrides': V2_FLAGS });
const apiPost = async (request, action, data) => (await request.post(`${base()}/api/room.php?action=${action}`, { data })).json();
/** 관측 값에서 방 id · 코드를 지운다(원자료 N 회 비교용 — 둘 다 서버가 주는 값이다). */
const scrub = (s, ids) => ids.filter(Boolean).reduce((a, id, i) => a.split(id).join(i === 0 ? '<방>' : '<코드>'), String(s));

/**
 * 걸음 ① 부터 끝까지 — 관계 고르기(19d) → 걸음 시작 → ①(굴리기 · 다음) ② ③ → ④ → 구 만지기 → 드러남 → 공유 단추.
 * @param {(step:string)=>void} mark 걸음을 채운다 · @param {(step:string,kind:string,why:string)=>void} fail 멈춤을 적는다
 * @returns {Promise<{ok:boolean, cards:number, shareShown:boolean}>}
 */
async function walkCoupleSteps(page, who, mark, fail, opt = {}) {
  const none = { ok: false, cards: 0, shareShown: false };
  const start = page.locator('[data-room-state="steps"] .v2-steps__face-start');
  if (!(await seesLoc(start, `${who} 걸음 시작`, 8000))) { fail('개시', '안이어짐', `[${who}] 관계 고르기(「걸음 시작」)가 안 뜬다`); return none; }
  await clickIf(page, '.v2-steps__face[data-face="friend"]', 2000);   // 면 고르기는 건너뛸 수도 있는 길 — 못 눌러도 멈춤 아님
  try { await start.click(); } catch { fail('개시', '안이어짐', `[${who}] 「걸음 시작」을 못 눌렀다`); return none; }
  if (!(await seesLoc(page.locator('.v2-step--1'), `${who} 걸음 ①`, 6000))) { fail('개시', '안이어짐', `[${who}] 「걸음 시작」 뒤 걸음 ①이 안 뜬다`); return none; }
  mark('개시');
  for (const n of [1, 2, 3]) {
    if (n === 1) {
      const roll = page.locator('.v2-step--1 .v2-step__act:visible');
      if (await roll.count()) await roll.first().click().catch(() => {});
    }
    if (n === 1 && opt.afterStep1) await opt.afterStep1(page);
    const next = page.locator(`.v2-step--${n} .v2-step__next`);
    if (!(await seesLoc(next, `${who} 걸음 ${n} 다음`, 5000))) { fail('판', '안이어짐', `[${who}] 걸음 ${n} 의 「다음」이 안 보인다`); return none; }
    await next.click().catch(() => {});
  }
  if (!(await seesLoc(page.locator('.v2-step--4'), `${who} 걸음 ④`, 6000))) { fail('판', '안이어짐', `[${who}] 걸음 ④가 안 뜬다`); return none; }
  mark('판');
  const cards = await page.locator('.v2-step__card, .v2-couple__card').count();
  if (cards < 1) { fail('카드', '안이어짐', `[${who}] 걸음 화면에 카드가 0장이다`); return { ...none, cards }; }
  mark('카드');
  const touch = page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible');
  if (!(await seesLoc(touch.first(), `${who} 구 만지기`, 4000))) { fail('결과·보관', '안이어짐', `[${who}] ④의 「구 만지기」가 안 보인다`); return { ...none, cards }; }
  await touch.first().click().catch(() => {});
  const done = await seesLoc(page.locator('[data-couple-step="understand"][data-reveal="done"]'), `${who} 드러남`, 8000);
  if (!done) { fail('결과·보관', '안이어짐', `[${who}] 구를 만졌는데 결과가 안 드러난다`); return { ...none, cards }; }
  const shareShown = await seesLoc(page.locator('.v2-share-btn[data-role="share"]:visible').first(), `${who} 공유 단추`, 3000);
  if (!shareShown) { fail('결과·보관', '안이어짐', `[${who}] 결과는 드러났는데 남길(공유) 단추가 없다`); return { ok: false, cards, shareShown }; }
  mark('결과·보관');
  return { ok: true, cards, shareShown };
}

async function walkRoom(browser, round, opt = {}) {
  const errors = [];
  const done = [];
  const guestDone = [];
  const observe = [];
  const devices = [];
  let stopAt = null, stopKind = null, stopWhy = '';
  let page = null;
  let extra = {};
  const stop = (s, k, w) => { if (!stopAt) { stopAt = s; stopKind = k; stopWhy = w; } };
  /* ★`at`(마지막 화면 스냅)은 **멈춘 판에만** 싣는다 — 끝까지 간 판에서는 진단 재료가 아니고, 폴링 중 화면을 읽는 순간이
   *   재렌더와 겹치면 「(화면을 못 읽었다)」가 섞여 원자료 N 회 비교를 흔든다(실측: 3회 중 4행에서 갈렸다). */
  const out = async () => ({ ...round, done, stopAt, stopKind, stopWhy, errors, observe,
    at: stopAt ? (page ? await snap(page) : '(페이지 이전)') : '', ...extra });
  const dev = async (seedMap, tag) => { const d = await roomDevice(browser, seedMap, errors, tag); devices.push(d); return d; };
  const linkSel = opt.roomLinkSelector || ROOM_LINK_SEL;
  const hostMark = (s) => { if (!done.includes(s)) done.push(s); };
  let roomId = '', code = '';
  try {
    const role = round.role;
    const hostIsBrowser = role !== 'guest';
    let H = null;
    let G = null;

    if (hostIsBrowser) {
      /* ── 호스트 ① 진입 — 홈 → 상황 카드 → 문(#/couple 갈음) → 「초대 링크로 같이 보기」 ── */
      H = await dev(HOST_SEED(), '호스트');
      page = H.page;
      await page.goto(`${base()}/public/index.html`, { waitUntil: 'domcontentloaded' });
      await boot(page, '호스트 홈');
      const card = page.locator('[data-act="category"][data-situation="date"]');
      if (!(await seesLoc(card, '상황 카드(소개팅)', 6000))) { stop('진입', '화면없음', '홈에 상황 카드(소개팅)가 없다'); return out(); }
      await card.click();
      const moved = await page.waitForFunction(() => location.hash.startsWith('#/v2/couple'), null, { timeout: 6000 }).then(() => true).catch(() => false);
      if (!moved) { stop('진입', '안이어짐', `상황 카드를 눌렀는데 \`#/v2/couple\` 로 안 간다(지금 \`${await page.evaluate(() => location.hash)}\`)`); return out(); }
      await seesLoc(page.locator('#v2c-target'), '상대 칸', 6000);
      const foldRows = await page.evaluate(OPEN_FOLD);
      extra = { ...extra, foldRows };
      if (!(await seesLoc(page.locator(linkSel).first(), '초대 링크로 같이 보기', 4000))) {
        stop('진입', '화면없음', `\`#/v2/couple\` 에 「초대 링크로 같이 보기」(\`${linkSel}\`)가 없다`); return out();
      }
      hostMark('진입');
      /* ── ② 합류 = 방 만들기(19a) ── */
      await page.locator(linkSel).first().click();
      if (!(await seesLoc(page.locator('[data-room-state="half"]'), '19a 방(반쪽)', 8000))) { stop('합류', '안이어짐', '링크를 눌렀는데 방(19a)이 안 뜬다'); return out(); }
      hostMark('합류');
      /* ── ③ 대기 — 코드 읽기 ── */
      const hash = await page.evaluate(() => location.hash);
      roomId = decodeURIComponent((hash.split('id=')[1] || '').split('&')[0]);
      code = (await page.locator('[data-role="code"]').first().innerText().catch(() => '')).trim();
      if (!roomId || !/^\d{6}$/.test(code)) { stop('대기', '안이어짐', `19a 에서 방 주소/6자리 코드를 못 읽었다(주소 ${scrub(hash, [roomId])} · 코드 ${JSON.stringify(code)})`); return out(); }
      hostMark('대기');
    } else {
      /* 손님 단독 판 — 방은 서버에 직접 만든다(호스트 기기의 몫을 흉내낸다 · 위 머리에 적었다). */
      const tmp = await dev(GUEST_SEED(), '손님');
      const made = await apiPost(tmp.ctx.request, 'create', { country: 'KR', locale: 'ko', birth: BIRTHS[0], nickname: '', kind: 'pair', hour: 10, cal: null, day: walkDay() });
      if (!made || !made.roomId) { stop('진입', '환경', `목 백엔드가 방을 안 만들었다: ${JSON.stringify(made)}`); return out(); }
      roomId = made.roomId;
      code = made.code || '';
      G = tmp;
      page = G.page;
    }

    /* ── 손님 쪽 ── */
    const guestJoinBrowser = role === 'cross' || role === 'rejoin' || role === 'guest';
    const enterGuest = async (mk) => {
      if (!G) G = await dev(GUEST_SEED(), '손님');
      const gp = G.page;
      if (opt.refuseJoin) await G.ctx.route('**/api/room.php?action=join*', (r) => r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"refused"}' }));
      await gp.goto(`${base()}/public/join.html?room=${encodeURIComponent(roomId)}`, { waitUntil: 'domcontentloaded' });
      await boot(gp, '손님 join.html');
      if (!(await seesLoc(gp.locator('[data-room-state="join"]'), '19b 합류 폼', 6000))) { stop('진입', '화면없음', '[손님] 합류 폼(19b)이 안 뜬다'); return false; }
      mk('진입');
      await evalFold(gp);
      await gp.fill('#v2r-guest', GUEST_BIRTH_DIGITS);
      await gp.fill('#v2r-guest-name', NAMES[1]);
      return true;
    };
    const evalFold = async (p) => { extra = { ...extra, guestFoldRows: await p.evaluate(OPEN_FOLD) }; };

    if (role === 'guest') {
      const markG = (s) => { if (!done.includes(s)) done.push(s); };
      if (!(await enterGuest(markG))) return out();
      await G.page.click('[data-role="enter"]');
      if (!(await seesLoc(G.page.locator('[data-room-state="steps"]'), '손님 걸음 화면', 8000))) { stop('합류', '안이어짐', '[손님] 「들어가기」 뒤 걸음 화면(19c)이 안 뜬다'); return out(); }
      markG('합류');
      markG('대기');
      const r = await walkCoupleSteps(G.page, '손님', markG, stop);
      extra = { ...extra, cards: r.cards };
      return out();
    }

    /* ── 호스트 판(host · cross · rejoin · roundtrip) ── */
    let hostUnlockMs = null;
    if (role === 'cross' || role === 'rejoin') {
      if (!(await enterGuest((s) => guestDone.push(s)))) return out();
      const t0 = Date.now();
      await G.page.click('[data-role="enter"]');
      const unlocked = await seesLoc(H.page.locator('[data-room-state="steps"] .v2-steps__face-start'), '호스트 해금(조작 0)', GUEST_FOLLOW_MS);
      hostUnlockMs = Date.now() - t0;
      if (!unlocked) {
        stop('개시', '안이어짐', `[${role}] 손님이 들어갔는데 호스트가 상한 ${Math.round(SEE_CEIL_MS / 1000)}초 안에 해금되지 않는다(예산 ${Math.round(GUEST_FOLLOW_MS / 1000)}초 · 호스트 조작 0)`);
        extra = { ...extra, hostUnlockMs, guestAt: await snap(G.page) };
        return out();
      }
      guestDone.push('합류');
      if (!(await seesLoc(G.page.locator('[data-room-state="steps"]'), '손님 걸음 화면', 6000))) { stop('대기', '안이어짐', '[손님] 합류 뒤 걸음 화면에 못 닿는다'); return out(); }
      guestDone.push('대기');
    } else {
      /* host · roundtrip — 손님 합류는 서버 호출(다른 기기를 흉내낸다). 해금 폴링은 호스트 브라우저가 한다. */
      const t0 = Date.now();
      const joined = await apiPost(H.ctx.request, 'join', { roomId, birth: BIRTHS[1], nickname: NAMES[1], hour: null, cal: null });
      if (!joined || !joined.memberId) { stop('대기', '환경', `목 백엔드가 손님 합류를 안 받았다: ${JSON.stringify(joined)}`); return out(); }
      const unlocked = await seesLoc(H.page.locator('[data-room-state="steps"] .v2-steps__face-start'), '호스트 해금(조작 0)', GUEST_FOLLOW_MS);
      hostUnlockMs = Date.now() - t0;
      if (!unlocked) {
        stop('개시', '안이어짐', `손님이 들어갔는데 호스트가 상한 ${Math.round(SEE_CEIL_MS / 1000)}초 안에 해금되지 않는다(예산 ${Math.round(GUEST_FOLLOW_MS / 1000)}초 · 호스트 조작 0)`);
        extra = { ...extra, hostUnlockMs };
        return out();
      }
    }
    extra = { ...extra, hostUnlockMs };

    /* 상대 보기 왕복 — 걸음 ① 에서 「상대의 오늘 보기 ›」 → 뒤로 → 같은 면 칩(145). */
    const afterStep1 = role === 'roundtrip' ? async (p) => {
      const link = p.locator('.v2-couple__today-link');
      const chipFace = () => p.evaluate(() => { const c = document.querySelector('.v2-steps__head .v2-step__face-chip'); return c ? c.getAttribute('data-face') : null; });
      const visible = (sel) => p.evaluate((s) => { const n = document.querySelector(s); return !!n && !n.hidden && !n.closest('[hidden]') && n.getClientRects().length > 0; }, sel);
      if (!(await seesLoc(link.first(), '상대의 오늘 보기 링크', 4000))) { observe.push({ name: '상대보기왕복', value: '링크 없음(걸음 ① 에 「상대의 오늘 보기 ›」가 안 보인다)' }); return; }
      const roomHash = await p.evaluate(() => location.hash);
      const before = await chipFace();
      await link.first().click();
      const curious = await seesLoc(p.locator('.v2-steps--curious .v2-step__signal0'), '상대 보기 면', 6000);
      let back = false;
      if (curious) { await p.click('.v2-steps--curious .v2-steps__head button').catch(() => {}); back = await seesLoc(p.locator('[data-room-state="steps"] .v2-couple__today-link'), '왕복 뒤 걸음 ①', 6000); }
      await p.waitForTimeout(400);
      const after = { hashSame: (await p.evaluate(() => location.hash)) === roomHash, step1: await visible('.v2-step--1'), picker: await visible('.v2-steps__picker'), chip: await chipFace() };
      observe.push({ name: '상대보기왕복', value: `상대 보기 면 ${curious ? '뜸' : '안 뜸'} · 뒤로 ${back ? '걸음 ①' : '걸음 ① 아님'} · 주소 ${after.hashSame ? '같음' : '다름'} · 걸음 ① ${after.step1 ? '보임' : '안 보임'} · 관계 고르기 ${after.picker ? '다시 뜸' : '안 뜸'} · 면 칩 ${before}→${after.chip}` });
    } : null;

    const r = await walkCoupleSteps(H.page, '호스트', hostMark, stop, { afterStep1 });
    extra = { ...extra, cards: r.cards };
    if (stopAt) return out();

    if (role === 'cross' || role === 'rejoin') {
      const g = await walkCoupleSteps(G.page, '손님', (s) => guestDone.push(s), (s, k, w) => stop(s, k, w));
      extra = { ...extra, guestDone: [...guestDone], guestCards: g.cards };
      if (stopAt) return out();
      /* 두 기기 공유층 — 같은 쌍 덱이어야 한다(관측만 · 멈춤 아님). */
      const sharedOf = (p) => p.evaluate(() => ({
        band: (document.querySelector('[data-couple-step="understand"]') || { getAttribute: () => null }).getAttribute('data-band'),
        cards: [...document.querySelectorAll('.v2-step__card')].map((n) => n.textContent).sort(),
      }));
      const hs = await sharedOf(H.page); const gs = await sharedOf(G.page);
      observe.push({ name: '교차·공유층', value: `이해 밴드 ${hs.band === gs.band ? '같음' : '다름'} · 카드 ${JSON.stringify(hs.cards) === JSON.stringify(gs.cards) ? '같음' : '다름'}(${hs.cards.length}/${gs.cards.length})` });
      extra = { ...extra, guestOpenedSelf: false };
    }

    /* ── 재입장(150) — 가득 찬 방에 같은 손님이 코드로 다시 ── */
    if (role === 'rejoin') {
      const R = await dev(GUEST_SEED(), '재입장');
      await R.page.goto(`${base()}/public/join.html`, { waitUntil: 'domcontentloaded' });
      await boot(R.page, '재입장 join.html');
      if (!(await seesLoc(R.page.locator('[data-role="code"]').first(), '코드 칸', 6000))) {
        observe.push({ name: '재입장', value: `코드 입력 칸이 없다 · 화면 ${scrub(await snap(R.page), [roomId, code])}` });
      } else {
        await R.page.fill('[data-role="code"]', code);
        await evalFold(R.page);
        const filled = { birth: await R.page.locator('[data-role="birth"]').count(), nick: await R.page.locator('[data-role="nick"]').count() };
        if (filled.birth) await R.page.fill('[data-role="birth"]', BIRTHS[1].replace(/-/g, '.')).catch(() => {});
        if (filled.nick) await R.page.fill('[data-role="nick"]', NAMES[1]).catch(() => {});
        const pressed = await clickIf(R.page, '[data-act="join"], [data-role="enter"]', 3000);
        await R.page.waitForTimeout(4000);
        const state = await R.page.evaluate(() => { const n = document.querySelector('[data-room-state]'); return n ? n.getAttribute('data-room-state') : null; });
        const exits = await R.page.evaluate(() => [...document.querySelectorAll('a[href], button')].filter((n) => n.getClientRects().length > 0).map((n) => (n.textContent || '').trim().slice(0, 14)).filter(Boolean).slice(0, 8));
        observe.push({ name: '재입장', value: `제출 ${pressed ? '눌림' : '못 누름'} · data-room-state ${state} · 보이는 단추/링크 ${JSON.stringify(exits)} · 화면 ${scrub(await snap(R.page), [roomId, code])}` });
      }
    }

    /* ── (160) E1 — 저장소를 지운 호스트가 방 주소로 다시: 관측 한 줄(멈춤으로 안 센다 · 설계) ── */
    if (role === 'host') {
      const E = await dev({ 'lumi:ageConfirmed': '1', 'lumi:flagOverrides': V2_FLAGS }, '저장소-지운-호스트');
      await E.page.goto(`${base()}/public/index.html#/v2/room?id=${encodeURIComponent(roomId)}`, { waitUntil: 'domcontentloaded' });
      await E.page.waitForTimeout(4000);
      const url = scrub(E.page.url(), [roomId, code]).replace(/^http:\/\/127\.0\.0\.1:\d+/, '<서버>');
      observe.push({ name: '호스트-저장소-지움(160)', value: `주소 ${url} · 화면 ${scrub(await snap(E.page), [roomId, code])}` });
    }
    return out();
  } catch (e) {
    stop(STEPS[done.length] || '진입', '환경', `하네스 예외: ${String(e && e.message).slice(0, 160)}`);
    return out();
  } finally {
    for (const d of devices) await d.ctx.close().catch(() => {});
  }
}

export async function runAll() {
  process.env.LUMI_MOCK_DETERMINISTIC = '1';   // ★멤버 id 고정 — 시드가 흔들리면 재현이 안 된다
  const server = await startServer();
  const browser = await chromium.launch();
  const out = [];
  try {
    for (const r of ROUNDS) out.push(await walk(browser, r));
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
  return out;
}

/** 한 판만 — 뮤테이션 테스트가 쓴다(서버·브라우저를 자기가 띄우고 닫는다). */
export async function walkOne(round, opt = {}) {
  process.env.LUMI_MOCK_DETERMINISTIC = '1';
  const server = await startServer();
  const browser = await chromium.launch();
  try { return await walk(browser, round, opt); }
  finally { await browser.close().catch(() => {}); server.close(); }
}

if (process.argv[1] && process.argv[1].endsWith('round-walk.mjs')) {
  const rows = await runAll();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(rows, null, 1));
  } else {
    console.log('\n=== 한 판을 끝까지 (지시 0098 조건 1) ===\n');
    console.log(`  ${clockBanner()} · 목 백엔드 결정론 ON · 뷰포트 ${VIEWPORT.width}×${VIEWPORT.height}`);
    console.log(`  걸음 ${STEPS.length} — ${STEPS.join(' → ')}\n`);
    for (const r of rows) {
      const mark = r.stopAt ? '⛔' : '✅';
      console.log(`  ${mark} ${r.id.padEnd(9)} ${r.done.length}/${STEPS.length}`
        + `  [${STEPS.map((s) => (r.done.includes(s) ? '●' : '○')).join('')}]`
        + (r.stopAt ? `  멈춤 **${r.stopAt}** · ${r.stopKind} — ${r.stopWhy}` : `  끝까지 · 카드 ${r.cards}장`));
      if (r.stopAt && r.at) console.log(`       화면: ${r.at.slice(0, 150)}`);
      if (BOARD_ON && QUEUE_CLICKS.has(r.id)) console.log(`       👁 큐 「하나 열기」 누름 ${QUEUE_CLICKS.get(r.id).clicks}회 / 항목 ${QUEUE_CLICKS.get(r.id).items}`);
      if (r.errors.length) console.log(`       ⚠️ 콘솔 오류 ${r.errors.length}: ${r.errors[0].slice(0, 90)}`);
      for (const o of (r.observe || [])) console.log(`       👁 관측 ${o.name}: ${o.value}`);
    }
    console.log(`
  갈음됨(이력) ${REPLACED_ROUNDS.length} — ${REPLACED_ROUNDS.map((x) => `${x.id}→${x.by}`).join(' · ')} (K-022 Q1 ③)`);
    console.log(`  두 사람 방 판 시계 = 실행일 ${walkDay()} 09:00 KST(위 고정일과 다르다 — 방의 날을 서버 시계 ±1 일로 거른다)`);
    const full = rows.filter((r) => !r.stopAt).length;
    const byKind = Object.fromEntries(STOP_KINDS.map((k) => [k, rows.filter((r) => r.stopKind === k).length]));
    /* ★★**판 기준을 먼저 낸다** — 관점 기준(아래)보다 위에 둔다. 아래 수가 먼저 보이면
     *   **반쪽이 판으로 읽힌다**(`0099` 가 정확히 그렇게 읽혔다). */
    const rl = roundLevel(rows);
    console.log(`\n  ${roundHeadline(rl)}`);
    for (const r of rl.rows) {
      const tail = r.hostUnlockMs != null ? ` · 호스트 해금 ${(r.hostUnlockMs / 1000).toFixed(1)}초(조작 0)`
        : r.guestRoleEnd ? ` · 게스트의 끝 = ${r.guestRoleEnd}`
        : (r.guestWaitedMs != null ? ` · 게스트가 ${(r.guestWaitedMs / 1000).toFixed(1)}초 만에 따라옴${r.guestOpenedSelf ? '(직접 열어서)' : ''}` : '');
      console.log(`     ${r.stopAt ? '⛔' : '✅'} ${r.id}${r.stopAt ? ` — ${r.stopAt}·${r.stopKind}` : ''}${tail}`);
    }
    const n = NEEDS_SERVER_FIELD;
    if (rl.bySelf) {
      console.log('     ⚠️★**호스트가 열어도 게스트 화면은 자동으로 안 바뀐다** — 게스트가 「케미 보드 열기」를 '
        + '직접 누른다. ★**감독 판정(0102 §2) = 결함**(원격 방에는 「열었어」라고 말해 줄 사람이 없다).');
      console.log(`     ⛔**금지 안에서 못 넘었다** — 필요한 것: \`${n.field}\`(${n.shape})`);
      console.log(`        왜: ${n.why}`);
      console.log(`        비용: ${n.cost} · 막힌 것: ${n.blockedBy}`);
      console.log(`        근거: ${n.evidence}`);
    }
    /* ★★**자동 추종이 0 이 아니어도 이 표는 찍는다** — 오히려 그때가 더 필요하다.
     *   초록이 **어느 서버에서 난 수인지** 안 적으면 「실서버에서도 된다」로 읽힌다. */
    console.log(`     ── ★\`${n.field}\` 가 **어디까지 들어갔나**(초록의 사정거리) ──`);
    for (const [where, state] of Object.entries(n.landed)) console.log(`        · ${where} — ${state}`);
    console.log(`        ⚠️ ${n.landedWhy}`);
    /* ⚠️ 대기 상수 — ★두 회차의 실험을 **둘 다** 남긴다(하나만 남기면 왜 이 상수를 믿는지 사라진다).
     *   · `0103`(필드 **없을 때**): 12초 → **24초로 두 배** 늘려도 자동 추종 **0 그대로**
     *     (`_workspace/0103/walk-24s.txt`) ⇒ 안 오는 것을 더 오래 기다린 것뿐이었다.
     *   · `0104`(필드 **있을 때**): 게스트가 **1.4~1.5초** 만에 따라온다 —
     *     기본 폴링 주기(2.5s) **한 주기 안**이다. 상한 12초와는 **한 자릿수** 떨어져 있다.
     *   ⇒ ★**상수가 판정을 만들지 않는다**를 이제 **양쪽에서** 말할 수 있다.
     *     (0 일 때는 늘려도 0 이었고, 될 때는 상한 근처가 아니라 한 주기 안에 온다.) */
    const follows = rl.rows.filter((r) => r.guestWaitedMs != null && !r.guestOpenedSelf)
      .map((r) => r.guestWaitedMs);
    const worst = follows.length ? Math.max(...follows) : null;
    console.log(`     ⚠️ 대기 상수 — 로스터 ${POLL_WAIT_MS}ms · 게스트 추종 상한 ${GUEST_FOLLOW_MS}ms`
      + (worst == null
        ? ' (★자동 추종 0 — `0103` 에서 24,000ms 로 두 배 늘려도 0 이었다. 상수 탓이 아니다)'
        : ` · ★**실제 도착 최대 ${(worst / 1000).toFixed(1)}초**`
          + ` = 상한의 ${Math.round((worst / GUEST_FOLLOW_MS) * 100)}% — **폴링 한 주기 안**이다`
          + '(상수를 늘려 초록을 만든 것이 아니다)'));
    console.log('     ── ★안 걸은 것(이름으로) ──');
    for (const n of NOT_WALKED) console.log(`        · ${n}`);

    /* ★**기다린 시간을 항상 적는다**(지시 `0170`) — 타임아웃·재시도는 **안 건드렸다**.
     *   멈췄을 때 「예산이 모자랐나 / 화면이 정말 없나」를 다음 사람이 이 줄로 가른다.
     *   ⚠️**여유가 얇으면 그 자체가 신호다** — 최대치가 예산에 붙으면 흔들릴 자리다. */
    /* ★출력은 `reportSeeTimings()` 하나가 소유한다(`:267` 근처) — CLI 와 테스트가 **같은 함수**를 쓴다.
     *   사본을 두면 한쪽만 고쳐져 갈라진다(이 회차 `dayIndex` 와 같은 이유). */
    console.log('');
    reportSeeTimings();

    console.log(`\n  ── 관점 기준(반쪽 포함) ──`);
    console.log(`  끝까지 간 판 **${full} / ${rows.length}**`);
    console.log(`  멈춘 이유 — ${STOP_KINDS.map((k) => `${k} ${byKind[k]}`).join(' · ')}`);
    console.log('  ⚠️ **환경은 결함이 아니다** — 섞으면 「환경 탓」이 결함을 덮는다.');
    console.log('  ⚠️ **역할밖도 초록이 아니다** — 그 걸음을 걷는 역할이 따로 있고,'
      + ' 그쪽은 **이 하네스가 안 걸었다**(다음 회차 목록).');
    console.log('\n  ⚠️ 이 하네스가 못 보는 것 — 실브라우저 픽셀 · 실서버(`api/*.php` 대신 목) ·');
    console.log('     사람의 눈(★**「돌아간다」와 「쓸 만하다」는 다른 축이다**) · 폴링의 시간축 ·');
    console.log('     호스트가 방을 만드는 화면(여기선 서버에 직접 만든다)\n');
    process.exit(rows.some((r) => r.stopKind === '안이어짐' || r.stopKind === '화면없음') ? 1 : 0);
  }
}
