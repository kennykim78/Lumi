/**
 * **요청 확인 문자열** — 대장이 스스로 갱신되게 한다 (2026-08-11 신설).
 *
 * ★왜 — `RC1-b`·`RC2-b` 를 **14일간 🔴** 로 들고 있었는데 둘 다 이미 도착해 있었다.
 *   더 파니 열린 요청이 **사실상 전부** 도착해 있었다(`REQ-FEEDBACK` 은 약 3주).
 *   `design-requests.md` 는 **선언 문서인데 검사가 없어서 부패해도 초록**이었다.
 *
 * > **요청을 적을 때 「무엇이 보이면 반영된 것인가」를 같이 적는다.**
 * > 「재실행 가능한 확인은 문장이 아니라 명령으로 남긴다」의 **요청 대장 판본**이다.
 *
 * ★그리고 기본 가정을 뒤집는다 — **오래된 🔴 는 「상대가 안 했다」가 아니라
 *   「우리가 확인을 안 했다」를 먼저 의심한다.** 비용이 근거다: 재요청은 상대의 시간을 쓰고
 *   신뢰를 깎지만 **확인은 grep 한 번**이다. 싼 쪽을 먼저 한다.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   추적 스냅샷에서 **확인 문자열의 등장 횟수**가 기대(`present`/`absent`)와 맞는가.
 *   안 본다 ① 시안의 **품질**(문자열이 있다고 잘 그려진 건 아니다) ② 구현 착지(**다른 축**) ③
 *          문자열이 다른 아트보드에 우연히 있는 경우(→ `near` 로 문맥을 같이 찍는다) ④
 *          확인 문자열을 안 적은 요청(→ **미등재 개수를 출력한다** · 이 검사가 못 보는 자리다)
 *
 *   node tools/request-probe.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';
import { slice as artboardSlice } from './comp-artboard-slice.mjs';
import { demoNames } from './_comp-names.mjs';
import { exclusionWarn, formatExclusion } from './_exclusion-warn.mjs';
import { ARTBOARD_ID_BODY, badgeIdentity } from './comp-mirror-diff.mjs';
// ★장별 렌더 형태는 **컴프에서 파생**한다 — 사람이 기억하지 않게(`0090` 조건 1).
import { shapeViolations } from './artboard-shape.mjs';
// ★정본 밖 원천(`incoming/`)의 파일 목록·구 칸 문법은 잎 모듈 한 곳(`0309 §9-4 (b)`).
import { INCOMING_REL, maskCopyOld, filesOfReq, copyFileOf, v2BoardSpan } from './_comp-incoming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const SNAPSHOT = '_comp-import/live-Yeona-Redesign.dc.html';

/**
 * 열린 요청 ↔ 확인 문자열.
 *   expect: 'present' = 이 문자열이 보이면 반영됨 · 'absent' = 이 문자열이 사라지면 반영됨
 *   asOf   = 이 등록을 실측한 날. **소급 적용 안 함** — 과거 8건은 등재만 하고 새 요청부터 규율.
 *
 * ★**`kind` — 「요청」인가 「통보」인가**(2026-08-18 신설 · 지시 0030 조건 3).
 *   미반영 하나가 **부채**(요청: 상대가 아직 안 해 줬다)이고 다른 하나가 **정상**(통보: 안 와도 된다)인데
 *   요약이 둘을 `미반영 2` 로 뭉쳐 찍고 있었다. **감독이 그 수를 부채로 읽고 재요청을 낼 뻔했다**
 *   — 발신 전에 잡혔으므로 「일어났다」가 아니라 **「일어날 수 있었다」**로 센다.
 *   ★이것은 `RC8` 조항(**「요청 상태는 두 축이다」** · 요청 반영 ↔ 구현 착지)의 **세 번째 판본**이다:
 *     1판 = 요청 반영 ↔ 구현 착지 · 2판 = 판정 ↔ 착지(커버리지 매트릭스) · **3판 = 요청 ↔ 통보**.
 *     같은 병이다 — **성격이 다른 것을 한 칸에 뭉치면 그 칸은 잘못 읽힌다.**
 *   ★**`unknown` 을 남긴다.** 근거 없이 기본값으로 채우면 이 축은 기록이 아니라 **장식**이 된다.
 *     `kindWhy` 에 **판정 근거(문서 문구)**를 적는다 — 없으면 `unknown`.
 *
 * ★★**`repliedAt` — 「회신이 왔다」와 「산출물이 도착했다」는 다른 축이다**(2026-08-18 · 지시 0032 조건 3).
 *   `repliedAt` 이 있는데 미반영이면 그건 **「디자이너가 안 했다」가 아니라 「재임포트 대기」**다.
 *   ★**이 수 하나가 없어서 `0014`~`0022` 다섯 회차가 막혔다** — 「보냈다」·「답 왔다」·「도착했다」가
 *   한 칸에 뭉쳐 있으면 **부채가 아닌 것이 부채로 읽히고**, 그러면 상대의 시간을 두 번 쓴다.
 *   요약이 **「재임포트 대기 N건」**을 따로 찍는다.
 */
export const KINDS = Object.freeze(['요청', '통보', 'unknown']);

/* ══ 정본 밖 원천 — `incoming/` (2026-09-28 · 0309 §9-4 (a)) ══════════════════
 * ★designer 가 정본을 못 다시 쓴다(256 KiB 캡) → 새 판은 라이브 `incoming/` 에 **따로 쓴 파일**로 온다.
 *   병합 전까지는 그것도 정본 ①의 일부다(`lumi-design-studio` §수락 뒤). 니들이 그 파일을 봐야 도착을 본다.
 * ★★(b · 2026-09-28) **파일 목록은 잎 모듈 `_comp-incoming.mjs` 의 등재표 한 곳**에서 온다 — (a) 판은 여기 사본을 들었고
 *   가져오기(`comp-reimport --incoming`)·매트릭스·생성기가 같은 이름을 따로 들면 한쪽만 바뀐다. 구 칸 문법도 거기 하나다.
 */
export { INCOMING_REL, maskCopyOld };
export const INCOMING_SOURCES = Object.freeze({
  'RC16-D': Object.freeze({ files: Object.freeze(filesOfReq('RC16-D')), copy: copyFileOf('RC16-D') }),
  'RC17-E': Object.freeze({ files: Object.freeze(filesOfReq('RC17-E')), copy: copyFileOf('RC17-E') }),
  'RC18-F': Object.freeze({ files: Object.freeze(filesOfReq('RC18-F')), copy: copyFileOf('RC18-F') }),
  'RC19-G': Object.freeze({ files: Object.freeze(filesOfReq('RC19-G')), copy: copyFileOf('RC19-G') }),
  'RC20-H': Object.freeze({ files: Object.freeze(filesOfReq('RC20-H')), copy: copyFileOf('RC20-H') }),
  'RC21-I': Object.freeze({ files: Object.freeze(filesOfReq('RC21-I')), copy: copyFileOf('RC21-I') }),
});

/** RC21-I 공통 머리 — 발신 = director MCP 직접 쓰기(r1 반려 1 → r2) · 감독 수락 `0332 §9`·`§10` · 가져오기 `§10-2 D1`. */
const RC21I_META = Object.freeze({
  asOf: '2026-10-01', sent: '2026-10-01', repliedAt: '2026-10-01',
  atRegistration: 0,
  atRegistrationOf: '원천 부재 기준(RC16-D~RC20-H 와 같은 자) — 가져오기 커밋의 부모에는 `_comp-import/incoming/` 에 RC21-I 가 없다 → 0. '
    + '★가져오기와 등재가 **한 커밋**이다(`0332 §10-2 D1`)',
  kind: '요청',
  kindWhy: '브리프 `_workspace/design/RC21-I/brief.md` §1~§5 — 걸음 레일·라벨·드러내기·태어난 시·입력 글자 크기 **시안 요청**(0332 §2-1·§3 B1) · 수락 = `0332 §9`(r1 반려 1) · `0332 §10`(r2)',
});

/** RC20-H 공통 머리 — 발신 = designer MCP 직접 쓰기(r1 반려 → r2) · 감독 수락 `0328 §15` · 한 날. */
const RC20H_META = Object.freeze({
  asOf: '2026-09-30', sent: '2026-09-30', repliedAt: '2026-09-30',
  atRegistration: 0,
  atRegistrationOf: '원천 부재 기준(RC16-D~RC19-G 와 같은 자) — 가져오기 커밋의 부모에는 `_comp-import/incoming/` 에 RC20-H 가 없다 → 0. '
    + '★가져오기와 등재가 **한 커밋**이다(`0328 §15-1 1`)',
  kind: '요청',
  kindWhy: '브리프 `_workspace/design/RC20-H/brief.md` §1·§2 — 5b 이어 판 12a + 궁합 널 안내 12b **시안 요청**(0328 §4-4·§6) · 수락 = 0328 §15',
});

/** RC19-G 공통 머리 — 발신 = designer MCP 직접 쓰기(r1 · 반려 0) · 감독 수락 `0315 §11` · 한 날. */
const RC19G_META = Object.freeze({
  asOf: '2026-09-29', sent: '2026-09-29', repliedAt: '2026-09-29',
  atRegistration: 0,
  atRegistrationOf: '원천 부재 기준(RC16-D~RC18-F 와 같은 자) — 가져오기 커밋의 부모에는 `_comp-import/incoming/` 에 RC19-G 가 없다 → 0. '
    + '★가져오기와 등재가 **한 커밋**이다(`0315 §11-3 1`) — 그래서 지금 값이 아니라 원천이 들어오기 전 값을 적는다',
  kind: '요청',
  kindWhy: '브리프 `_workspace/design/RC19-G/brief.md` §1·§2 — 10a 이어 판 11a + 10d 교정 표 한 행 **시안 요청**(0315 §2-2 N1) · 수락 = 0315 §11',
});

/** RC18-F 공통 머리 — 발신 = designer MCP 직접 쓰기(r1 반려 → r2) · 감독 수락 `0313 §12` · 한 날. */
const RC18F_META = Object.freeze({
  asOf: '2026-09-28', sent: '2026-09-28', repliedAt: '2026-09-28',
  atRegistration: 0,
  atRegistrationOf: '원천 부재 기준(RC16-D·RC17-E 와 같은 자) — 가져오기 커밋 1bc1b79 의 부모에는 `_comp-import/incoming/` 에 RC18-F 가 없다 → 0. '
    + '★등재는 가져오기 **뒤**다(`0313 §12-3` 순서 1→2) — 그래서 지금 값이 아니라 원천이 들어오기 전 값을 적는다',
  kind: '요청',
  kindWhy: '브리프 `_workspace/design/RC18-F/brief.md` §1~§5·§8 — 이어 판 셋 + 7j 이어 토큰 표 **시안 요청**(0313 §3) · 수락 = 0313 §12',
});

/** RC17-E 공통 머리 — 발신 = designer MCP 직접 쓰기(r1 17:30 · r3 18:01) · 감독 수락 `0311 §12`(18:14) · 한 날. */
const RC17E_META = Object.freeze({
  asOf: '2026-09-28', sent: '2026-09-28', repliedAt: '2026-09-28',
  atRegistration: 0,
  atRegistrationOf: '원천 부재 기준(RC16-D 와 같은 자) — 가져오기 커밋 609a4dc 의 부모에는 `_comp-import/incoming/` 에 RC17-E 가 없다 → 0. '
    + '★등재는 가져오기 **뒤**다(`0311 §12-4` 순서 1→3) — 그래서 지금 값이 아니라 원천이 들어오기 전 값을 적는다',
  kind: '요청',
  kindWhy: '브리프 `_workspace/design/RC17-E/brief.md` §8·§9 — 새 판 넷 + 교정 표 **시안 요청**(0311 §3·§10·§11) · 수락 = 0311 §12',
});

/** RC16-D 공통 머리 — 발신·회신·등록일은 한 날이다(designer MCP 직접 쓰기 = 발신이자 도착). */
const RC16D_META = Object.freeze({
  asOf: '2026-09-28', sent: '2026-09-28', repliedAt: '2026-09-28',
  atRegistration: 0,
  atRegistrationOf: '로컬 `_comp-import/incoming/` 미반입(0309 §9-4 (b) 전) — 원천이 없어 0 이고 anchored=false 다',
  kind: '요청',
  kindWhy: '브리프 `_workspace/design/RC16-D/brief.md` — 새 아트보드·교정 표 **시안 요청**(0309 §8·§9) · 수락 = 0309 §9-1',
});

/** 원천 하나를 읽는다 — 없는 파일이 있으면 `present:false`(추측으로 채우지 않는다). */
export function loadSource(name, root = ROOT) {
  const def = INCOMING_SOURCES[name];
  if (!def) throw new Error(`모르는 원천: ${name}`);
  const parts = [];
  let masked = 0, present = true;
  for (const f of def.files) {
    const p = join(root, INCOMING_REL, f);
    if (!existsSync(p)) { present = false; continue; }
    let t = readFileSync(p, 'utf8');
    if (f === def.copy) { const m = maskCopyOld(t); t = m.text; masked += m.masked; }
    parts.push(t);
  }
  return { name, text: present ? parts.join('\n') : '', present, masked, files: def.files.length };
}

/** 행의 건초더미 — `source` 가 있으면 원천, 없으면 넘겨받은 `src`. `sources` 로 주입 가능(시험). */
function hayOf(r, src, sources) {
  if (!r.source) return { text: src, present: true, masked: 0 };
  const s = (sources && sources[r.source]) || loadSource(r.source);
  return s;
}

export const REQUESTS = [
  // ★회신 도착(2026-08-18) — 「13e 가 정본, 13a 에 같은 폭 아웃라인 버튼을 그렸다」. **산출물은 재임포트 대기.**
  { id: 'RC8-1', what: '13a 스킵 컨트롤', needle: '카드 없이', expect: 'present', anchor: 'id="13a"',
    asOf: '2026-08-18', sent: '2026-08-11', repliedAt: '2026-08-18',
    kind: '요청', kindWhy: 'design-requests.md §RC8 표 — 「회신 요청」 · 「통일해 달라」' },
  { id: 'RC8-2', what: '13b 하단 CTA 2개 유지 여부', needle: '이 카드 저장', expect: 'present', asOf: '2026-08-11', sent: '2026-08-11',
    kind: '요청', kindWhy: 'design-requests.md §RC8 표 — 「회신 요청」' },
  // ★통보(요청 아님) — 시안이 오면 present 로 뒤집힌다. 안 와도 정상이다.
  { id: 'RC8-3', what: '1d fold 리추얼 진입 카드 시안', needle: '카드 한 장 뽑기', expect: 'present', asOf: '2026-08-11', sent: '2026-08-11',
    kind: '통보', kindWhy: 'design-requests.md 절 제목 — 「RC8-3 — **통보**(요청 아님)」 · 「없어도 진행됩니다」' },
  // ★요청(통보 아님) — 「같이 연다」가 ①같은 순간 공유인지 ②상대 카드 열람인지. 회신은 컴프 주석/문구로 온다.
  //   니들 = 지금 컴프에 있는 「두 장 동시」 — **회신이 ①이면 이 문구가 바뀌므로 `absent` 로 뒤집힌다.**
  { id: 'RC9-1', what: '13g 동시 플립 — 상대 카드 전송 불가', needle: '두 장 동시', expect: 'absent',
    anchor: 'id="13g"', present: ['같은 순간에 열려요', '내 카드만', '기기 밖으로'],
    asOf: '2026-08-12', sent: '2026-08-12',
    kind: '요청', kindWhy: 'design-requests.md 절 제목 — 「(2026-08-12 · **요청**)」 · 「통보가 아니라 요청입니다」' },
  // ── 아래는 **이번에 도착이 확인된 것들**(소급 등재 · 다음 재임포트부터 자동 감시) ──
  { id: 'RC1-b-1', what: '1d fold 라벨', needle: '오늘의 나, 더 자세히', expect: 'present', asOf: '2026-08-11', sent: '2026-07-28',
    kind: '요청', kindWhy: 'design-requests.md:36 — 「**재요청 3건**」' },
  // ★니들이 넓으면 무관한 자리를 센다(형태 기반 표 ② 접두 오통과의 문자열 판). `exclude` 로 좁힌다 —
  //   그리고 **제외는 목록으로 적고 개수를 찍는다**(정규화·제외 규율).
  // ★`exclude` 제거(2026-08-18 · 지시 0038 조건 4) — **앵커 구간이 정본이 된 뒤 이 등재에서 안 듣는다.**
  //   실측: 제외 문구(위치 122,360)가 `6h` 구간 [176,715, 189,870) **밖**이라 구간 카운트가 이미 0 이다.
  //   ★**규칙을 지운 게 아니라 이 등재에서의 필요를 지웠다** — 만료의 단위는 「규칙 × 적용 대상」이다.
  //   재도입 조건은 아래 `needleHygiene` 규율 ②가 든다(앵커 없는 짧은 니들이 오면 그 자리에서 말한다).
  { id: 'RC1-b-2', what: '6h 그룹 라벨 `기록` 제거', needle: '기록', expect: 'absent', anchor: 'id="6h"', asOf: '2026-08-11', sent: '2026-07-28',
    kind: '요청', kindWhy: 'design-requests.md:36 — 「**재요청 3건**」' },
  { id: 'RC1-b-3', what: '6g 목차 `다섯 갈래 근거`', needle: '다섯 갈래 근거', expect: 'absent', anchor: 'id="6g"', asOf: '2026-08-11', sent: '2026-07-28',
    kind: '요청', kindWhy: 'design-requests.md:36 — 「**재요청 3건**」' },
  // ⚠️**unknown 을 남긴다** — 대장은 「요청 반영」 축에 올려 뒀는데(:38) 절 제목은 「Kenny 결정 · RC2-b **전달분**」(:259)이다.
  //   결정을 전한 것이면 통보에 가깝고, 대장 표기대로면 요청이다. **근거가 갈리므로 채우지 않는다.**
  { id: 'RC2-b', what: '13h 저녁 회수 어휘', needle: '오늘, 이 말이 생각났나요?', expect: 'present', asOf: '2026-08-11', sent: '2026-07-28',
    kind: 'unknown', kindWhy: '근거가 갈린다 — design-requests.md:38 은 「요청 반영」 축 · :259 는 「Kenny 결정 · 전달분」(통보형). 다음 회차에 판정' },
  /* ★2026-09-08(`0208` 재임포트) — **니들을 옮겼다**: 「구매한 리포트」 → 「내 리포트」.
   *   RC14 로 컴프 6h 헤더가 새 문구로 바뀌어 옛 니들이 0 이 됐다(재임포트가 이 축을 깨뜨렸다).
   *   이 축이 재는 것은 **아카이브 헤더가 있는가**이지 그 문구가 무엇인가가 아니다 —
   *   ⚠️★그래도 **니들이 값이면 값이 바뀔 때 검사 범위가 조용히 움직인다**(2026-08-26 실측).
   *     실측으로 적는다: 「구매한 리포트」 0장 → 「내 리포트」 **1장**(6h) — 범위 불변.
   *   ⚠️`asOf` 는 **안 옮겼다**(2026-08-11 그대로). 이 등록은 **새로 만든 것이 아니라** 같은 요청의
   *     니들이 이름을 따라 움직인 것이고, 옮기면 등록 위생 ③(「present 가 등록 시점에 이미 충족」)이
   *     걸린다 — R6b 는 **이미 반영된 지 오래**이므로 그 규율의 대상이 아니다(옮겨서 실제로 빨개졌다). */
  { id: 'R6b', what: '리포트 아카이브 헤더', needle: '내 리포트', expect: 'present', asOf: '2026-08-11', sent: '2026-07-09',
    kind: '요청', kindWhy: 'design-requests.md:33 — 「임의 신축 대신 **요청서로 보류**」' },
  { id: 'RC3-3', what: '6h 렌즈 콜아웃', needle: '관점에서 본 두 사람', expect: 'present', asOf: '2026-08-11', sent: '2026-07-28',
    kind: '요청', kindWhy: 'design-requests.md:327 절 제목 — 「컴프 편입 **요청**」' },
  { id: 'REQ-FEEDBACK', what: '피드백 3종(9a·9b·9c)', needle: '확인 다이얼로그', expect: 'present', asOf: '2026-08-11', sent: '2026-07-18',
    kind: '요청', kindWhy: 'design-requests.md:47 — feedback-layer §D 시안 요청 등재' },
  { id: '화마크', what: '오행 화 마크 #C87F6A 복구', needle: '#C87F6A', expect: 'present', asOf: '2026-08-11', sent: '2026-08-06',
    kind: '요청', kindWhy: 'design-requests.md:1112 절 제목 — 「🔴 **회신 대상**」' },
  { id: '13c-1', what: '자정 ↔ 06:00', needle: '6:00', expect: 'absent', anchor: 'id="13c"', asOf: '2026-08-11', sent: '2026-08-10',
    kind: '요청', kindWhy: 'design-requests.md §RC8 정정표 — 앞 회신에 **「회신 필요」로 적었다**(13c①·13e①·13e④)' },
  { id: '13c-2', what: '픽 시각 표시 제거', needle: '아침 8시', expect: 'absent', anchor: 'id="13c"', asOf: '2026-08-11', sent: '2026-08-10',
    kind: '요청', kindWhy: 'design-requests.md §RC8 정정표 — **「회신 필요」** 계열의 전수 추가분(「3건이 아니라 4건이다」)' },
  { id: '13e-1', what: '3번째 선택지 제거', needle: '그냥 오늘 하루 전체', expect: 'absent', anchor: 'id="13e"', asOf: '2026-08-11', sent: '2026-08-10',
    kind: '요청', kindWhy: 'design-requests.md §RC8 정정표 — 앞 회신에 **「회신 필요」로 적었다**(13e①)' },
  { id: '13e-4', what: '카피 과소 서술 교체', needle: '조금 더 자세히', expect: 'absent', anchor: 'id="13e"', asOf: '2026-08-11', sent: '2026-08-10',
    kind: '요청', kindWhy: 'design-requests.md §RC8 정정표 — 앞 회신에 **「회신 필요」로 적었다**(13e④)' },
  // ── RC10 회신 도착(2026-08-18 · Kenny 발신) — **회신 O · 산출물 X(재임포트 대기)** ──
  //   ⚠️지시 0032 조건 3ⓑ 는 니들을 `6c`/`카드` 로 지정했는데 **현 스냅샷에 각각 5회·79회 있다** —
  //   `present` 가 **도착 전부터 충족**돼 버린다(초록인 채로 아무것도 안 보는 상태). 게다가 `카드` 는
  //   2자라 등록 위생(3자 미만은 `exclude` 필수)도 어긴다. → **회신 원문 중 현재 0회인 구절**로 바꿨다.
  //   근거·실측은 `design-requests.md` §RC10 「니들 정정」에 적었다.
  { id: 'RC10-1', what: '6c ↔ 13f 는 별개(13f 주석 블록)', needle: '궁합 대기', expect: 'present', anchor: 'id="13f"',
    asOf: '2026-08-18', sent: '2026-08-18', repliedAt: '2026-08-18',
    kind: '요청', kindWhy: 'design-requests.md §RC10 — 「둘이 같은 자리인지·겹치는지·별개인지가 안 그려져 있습니다」(답을 요구한다)' },
  { id: 'RC10-2', what: '3c 두 사람의 카드 배정 취소', needle: '배정 취소', expect: 'present', anchor: 'id="3c"',
    asOf: '2026-08-18', sent: '2026-08-18', repliedAt: '2026-08-18',
    kind: '요청', kindWhy: 'design-requests.md §RC10 — 「:127 이 배정했는데 컴프 3c 본문에 카드 언급 0」(답을 요구한다)' },
  /* ══ R4 통보 재료 니들 (2026-08-19 · 지시 0050 조건 4) ══════════════════════
   * ★**발신 전이다.** `sent` 도 `repliedAt` 도 비어 있다 — `pending: true` 로 표시하고
   *   **요약·미반영·부채 집계에서 뺀다.** 「등재는 발신 뒤」 규율과 부딪히지 않게 하는 자리다.
   * ★**B 뿌리만이다**(0050 §1 감독 판정) — A(`14f` 긍정 프레임 중심 지목)는 **통과(조건부)**라
   *   요청 대상이 아니다. 여기 넣으면 **통과시킨 것을 고쳐 달라고 보내게 된다.**
   * ⚠️ 니들은 **컴프 원문 그대로**다(요약하면 못 찾는다). `absent` 는 전부 앵커 동반(표 ㉓).
   */
  /* ★★2026-08-20(지시 0058 조건 3ⓐ) — **니들 정정.** 회신 최종 문구가 `이 중 한 명은<br>제일 늦게 자요` 라
   *   옛 니들 `제일 늦게 자요` 는 **도착해도 안 뒤집힌다**(사실은 남고 이름만 빠진다).
   *   ★**위반은 사실이 아니라 「이름과의 결합」이었다** — 니들은 그 결합을 잡아야 한다.
   *   `absent` 니들은 **「지우면 사라질 문자열」**이어야 한다(위생 규율 ⑤·⑥ 이 이제 이걸 강제한다). */
  { id: 'R4-B1', what: '14b 당사자 사실 환호 연출', needle: '민수님이', expect: 'absent', anchor: 'id="14b"',
    asOf: '2026-08-19', sent: '2026-08-20', repliedAt: '2026-08-20',
    needleFixed: '2026-08-20 · 지시 0058 조건 3ⓐ · 옛 니들 `제일 늦게 자요`(회신 최종 문구에 그대로 남는다)',
    kind: '요청', kindWhy: '0050 §1 판정 = 충돌(B) — 불변 6 당사자 노출 금지 · 정본 인용이라 답을 요구한다' },
  { id: 'R4-B2', what: '14c 당사자 사실 부연 + 반박 유도', needle: '한 명만 반박해 봐요', expect: 'absent', anchor: 'id="14c"',
    // ★위생 ⑥ 면제 — 이 니들은 **당사자 사실 쪽이 아니라 「반박 유도」 쪽**을 잡는다. Echo 풀의 한 줄이라
    //   빼면 통째로 사라진다(= 지우면 사라질 문자열). **예외는 세고 적는다.**
    identityExempt: '니들이 겨누는 것은 이름 결합이 아니라 Echo 풀의 반박 유도 문장이다 — 빼면 사라진다',
    asOf: '2026-08-19', sent: '2026-08-20', repliedAt: '2026-08-20',
    kind: '요청', kindWhy: '0050 §1 판정 = 충돌(B) — 불변 6 당사자 노출 금지 · 컴프 변경을 물으므로 답을 요구한다' },
  { id: 'R4-B3', what: '14g 46px 낭독', needle: '새벽 2시 넘어 자는 날이', expect: 'absent', anchor: 'id="14g"',
    /* ★★**`present: ['누군지는']` 을 폐기했다**(2026-08-21 · 지시 0066 조건 2ⓐ).
     *   RC12 가 ③(「누구」는 등장하지 않는다)을 골라 문구가 **판 전체 서술**로 갔다 —
     *   `다섯 중 셋이 자정을 넘겨요`. 그러면 `누군지는` 이라는 문자열 **자체가 사라진다.**
     *   ⇒ 이 니들은 **반영됐다가 도착과 함께 다시 빨개진다.**
     *   ★**`present` 니들은 「해법의 문구」가 아니라 「위험이 사라졌다는 표지」를 잡아야 한다.**
     *   「누군지는 밝히지 않아요」는 **②-스타일 해법의 산물**이었고, ③을 고르니 없어진다.
     *   위험은 **1/N 지목**이고 그 소멸 표지는 **`이 중 한 명` 의 부재**다 → `RC12-*` 로 옮겼다. */
    presentWas: ['누군지는'],
    presentWasWhy: '★해법 문구에 결박된 니들 — ②-스타일 해법이 채택됐을 때만 참이었다. '
      + 'RC12 가 ③ 을 고르자 그 문구가 사라져 **도착과 함께 빨개질** 자리였다(지시 0066 §2)',
    asOf: '2026-08-19', sent: '2026-08-20', repliedAt: '2026-08-20',
    needleFixed: '2026-08-20 · 지시 0058 조건 3ⓐ · 옛 니들 `자는 사람`(최종 문구에 남는다) → 부연 문장 + `누군지는` present'
      + ' / 2026-08-21 · 지시 0066 조건 2ⓐ · `누군지는` present **폐기**(해법 결박)',
    kind: '요청', kindWhy: '0050 §1 판정 = 충돌(B) — 동결 :170 전반 낭독 테스트 + 불변 6 · 컴프 변경을 물으므로 답을 요구한다' },
  /* ★`present` 니들 — **등록 시점에 이미 충족이면 FAIL**(위생 규율 ③). 지금 0회라 통과한다.
   * ⚠️⚠️ **이것도 같은 취약성을 갖는다**(2026-08-21 · 지시 0066 조건 2ⓓ · **고치지 않고 등재만**):
   *   `친한 친구` 는 **게이트 카드의 지금 문구**다. 디자인이 「편한 사이끼리만」 식으로 갈면 **문자열이 사라진다.**
   *   ★그런데 여기서 재려는 것은 **게이트의 존재**이지 그 문구가 아니다 — `R4-B3` 과 같은 결박이다.
   *   **지금 고치지 않는 이유**: 게이트 존재를 문자열로 잡는 더 나은 표지가 없다(버튼 두 개·제목 전부 문구다).
   *   ⇒ **위험을 아는 채로 둔다.** 문구가 바뀌면 이 줄이 빨개지고, 그때 이 주석이 답을 준다. */
  { id: 'R4-B4', what: '14a spicy 게이트 승계 문구', needle: '친한 친구', expect: 'present', anchor: 'id="14a"',
    fragileNeedle: '해법 문구 결박 — 게이트 존재가 대상인데 그 시점의 문구로 잡았다(지시 0066 조건 2ⓓ · 등재만)',
    asOf: '2026-08-19', sent: '2026-08-20', repliedAt: '2026-08-20',
    kind: '요청', kindWhy: '0050 §1 — spicy 게이트 언급이 네 아트보드에 0회인 것이 B 의 본체(동결 :170 · 불변 7) · 게이트를 그릴지 답을 요구한다' },
  { id: 'R4-M1', what: '14b 크로스페이드 250ms → 180ms', needle: '250ms 크로스페이드', expect: 'absent', anchor: 'id="14b"',
    asOf: '2026-08-19', sent: '2026-08-20', repliedAt: '2026-08-20',
    kind: '요청', kindWhy: '지시 0012 판정(180ms 통일)과 어긋난다 — 값 불일치라 답을 요구한다' },
  { id: 'R4-L1', what: '14a L7 제목층 비유 `장`', needle: '한 장 뒤집기', expect: 'absent', anchor: 'id="14a"',
    asOf: '2026-08-19', sent: '2026-08-20', repliedAt: '2026-08-20',
    kind: '요청', kindWhy: '골든 린트 L7 선제 등록어(0028)의 첫 실물 — 화면 문자열 · 어휘 교체 여부로 답을 요구한다' },
  /* ══ RC12 — 소집단 익명화의 잔여 재식별 (2026-08-21 · 지시 0066 §1 · 회신 원문 §RC12) ═══════
   * ★디자인이 **③ 「누구」는 등장하지 않는다**를 골랐다 — 공개 단계도 옵트인도 없다.
   *   문구가 **1/N 지목**(「이 중 한 명」)에서 **판 전체 서술**(「이 판은 늦게 자는 사람이 많아요」)로 간다.
   * ★**위험의 소멸 표지는 `이 중 한 명` 의 부재**다 — 해법 문구(`다섯 중 셋`·`이 판의 성향`)로 잡지 않는다.
   *   해법 문구로 잡으면 **다음 해법이 오면 또 깨진다**(`R4-B3` 의 `누군지는` 이 그렇게 깨질 뻔했다). */
  /* ★**`identityExempt`** — ⑥(당사자 계열이면 니들에 이름이 있어야 한다)이 셋을 다 잡는다. **오탐이다.**
   *   ⑥은 `0059` 에서 「**위반은 사실이 아니라 이름과의 결합**」으로 세웠는데, RC12 가 다루는 위험은
   *   **이름이 이미 빠진 뒤의 것**(1/N 범위 축소)이다. ★**위험의 종류가 하나 늘었다** —
   *   이름 결합 → **범위 축소**. 니들에 이름이 없는 것이 **맞다.** */
  { id: 'RC12-1', what: '14b 카드면 — 1/N 지목 제거', needle: '이 중 한 명', expect: 'absent', anchor: 'id="14b"',
    atRegistration: 1,
    identityExempt: '위험이 **이름 결합이 아니라 범위 축소**다 — 이름은 이미 빠졌고 남은 것은 1/N 지목이다',
    asOf: '2026-08-21', sent: '2026-08-21', repliedAt: '2026-08-21',
    kind: '요청', kindWhy: 'RC12 회신 「지목 자체를 뺐습니다」 — 컴프 변경을 물었고 답이 왔다',
    kindOutside: '★원 발신문(①②③ 선택지)은 **감독이 준비하고 Kenny 가 보냈다** — 우리에겐 회신만 있다. '
      + '회신이 「③입니다」로 시작하므로 물음이 있었던 것은 확실하지만 **요구문을 인용할 수 없다**(없는 것을 지어내지 않는다)' },
  { id: 'RC12-2', what: '14c 제목·부연 — 1/N 지목 제거', needle: '이 중 한 명', expect: 'absent', anchor: 'id="14c"',
    atRegistration: 1,
    identityExempt: '위 RC12-1 과 같다 — 범위 축소 위험이라 이름이 없는 것이 맞다',
    asOf: '2026-08-21', sent: '2026-08-21', repliedAt: '2026-08-21',
    kind: '요청', kindWhy: 'RC12 회신 — 제목/부연을 판 전체 서술로',
    kindOutside: '위 RC12-1 과 같다 — 원 발신문이 우리 손 밖에 있다' },
  /* ⚠️ **`14g` 만 문자열이 다르다** — 라벨이 「이 중 한 명」이 아니라 **「이 모임에 한 명」**이다(실측).
   *   ★1판에서 셋 다 `이 중 한 명` 으로 걸었더니 `14g` 가 **도착 전부터 ✅** 였다 —
   *   같은 위험(1/N 지목)이 **장마다 다른 문자열**로 있었고, 니들은 **그 장의 문자열**을 잡아야 한다.
   *   그리고 이 자리는 **위생 ⑤(absent 선충족)가 잡았어야 하는데 「도착 면제」로 빠졌다**(§보고 참조). */
  { id: 'RC12-3', what: '14g 낭독 — 1/N 지목 제거(가장 날카로운 자리)', needle: '이 모임에 한 명', expect: 'absent', anchor: 'id="14g"',
    atRegistration: 1,
    identityExempt: '위 RC12-1 과 같다 — 범위 축소 위험이라 이름이 없는 것이 맞다',
    asOf: '2026-08-21', sent: '2026-08-21', repliedAt: '2026-08-21',
    kind: '요청', kindWhy: 'RC12 회신 — 46px 낭독은 좁힘을 소리 내어 수행한다(불변 6)',
    kindOutside: '위 RC12-1 과 같다 — 원 발신문이 우리 손 밖에 있다' },
  /* ══ RC16-D — v2 오늘 걸음 ②④ · 7i 이어 판 · 리포트 층 · 궁합 {score} 틀 (2026-09-28 · 0309 §9-4 (a)) ══
   * ★**이 등재부터 니들이 정본 밖 파일을 본다**(`source`). designer 가 MCP 로 **`incoming/` 에 직접** 썼고
   *   (정본 `Lumi v2 구조.dc.html` 695,034 B 무변경 · 256 KiB 캡이라 정본을 못 다시 쓴다) 감독이 수락했다.
   *   ⇒ 이 니들들은 `SNAPSHOT`(v1 Yeona)도 v2 정본도 아니라 **`_comp-import/incoming/` 의 RC16-D 두 파일**에서 센다.
   *   ⚠️`probe(src)` 의 `src` 는 **이 행들에 안 쓰인다** — 원천을 행이 들고 다닌다(`INCOMING_SOURCES`).
   * ★**원천이 로컬에 없으면 「반영」이 아니다** — `anchored = false` → `met = false` → 회신이 있으니 **재임포트 대기**.
   *   (a) 커밋 시점은 정확히 그 상태다(가져오기 = (b)). 앞 판 규율 표 ㉓(대상 부재 ↔ 조건 충족)의 원천 판본이다.
   * ★**copy 교정 표의 「구」 칸은 가리고 센다** — 표는 정의상 옛 글자(「두 사람의 결」·「타로 · 고정」·「정밀도」)를
   *   **구 칸에** 든다. 그걸 세면 없어야 할 니들이 영원히 빨갛다. ⛔조용히 빼지 않는다 — 가린 칸 수를 행마다 찍는다.
   * ★absent 셋은 **도착 표지가 아니라 회귀 가드**다(r1·r2 판본에도 두 개는 0 이었다) — `guard` 로 적고 ⑦ 에서 **세고 뺀다**. */
  { id: 'RC16-D-8a', what: '주사위 걸음 ② 새 판 8a', needle: 'id="8a"', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '아트보드 id 는 해법 문구가 아니라 판의 존재 표지다 — 글자가 바뀌어도 안 사라진다',
    ...RC16D_META },
  { id: 'RC16-D-8b', what: '걸음 ④ 새 판 8b', needle: 'id="8b"', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC16D_META },
  { id: 'RC16-D-8c', what: '7i 이어 판 8c(토큰 행 넷)', needle: 'id="8c"', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC16D_META },
  { id: 'RC16-D-8d', what: '5a 글자 맞춤 판 8d', needle: 'id="8d"', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC16D_META },
  { id: 'RC16-D-8e', what: '리포트 층 머리 판 8e', needle: 'id="8e"', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC16D_META },
  { id: 'RC16-D-8f', what: '궁합 {score} 틀 판 8f', needle: 'id="8f"', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC16D_META },
  { id: 'RC16-D-4', what: '8b 걸음 ④ 반응 카드 라벨', needle: '오늘과 카드', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '감독이 정한 새 글자(0309 §8-3) — 「신호」 한 낱말이 무엇의 신호인지 말하지 않던 위험이 사라졌다는 표지',
    ...RC16D_META },
  { id: 'RC16-D-score', what: '8f {score} 앞 틀 라벨', needle: '나의 오늘', expect: 'present', source: 'RC16-D', anchor: 'REQ:RC16-D',
    presentWhy: '{score} 가 관계 판정으로 읽히던 위험의 소멸 표지 — 라벨이 A 의 오늘 밴드임을 말한다(0309 §8-1)',
    ...RC16D_META },
  { id: 'RC16-D-x1', what: '8b 제목의 옛 층 머리 글자', needle: '정밀도', expect: 'absent', source: 'RC16-D', anchor: 'REQ:RC16-D',
    guard: '회귀 가드 — r2 원격 판본(72,099 B)에 1회(8b 제목) · r3 가 0 으로 고쳤다(audit-r3 M0 → M4). 이 등재 시점 로컬 원천은 미반입이라 셀 수 없다',
    ...RC16D_META },
  { id: 'RC16-D-x2', what: 'C4 ④ 옛 틀 라벨', needle: '두 사람의 결', expect: 'absent', source: 'RC16-D', anchor: 'REQ:RC16-D',
    guard: '회귀 가드 — 정본 C4 ④ 의 옛 글자(정본 2회)가 대체 판(8f)에 옮겨 오지 않았나. r1·r2·r3 today-steps 전부 0 이라 도착 표지가 못 된다',
    ...RC16D_META },
  { id: 'RC16-D-x3', what: '5a 옛 왼쪽 라벨', needle: '타로 · 고정', expect: 'absent', source: 'RC16-D', anchor: 'REQ:RC16-D',
    guard: '회귀 가드 — 정본 5a 의 옛 글자(정본 1회)가 대체 판(8d)에 옮겨 오지 않았나. r1·r2·r3 today-steps 전부 0 이라 도착 표지가 못 된다',
    ...RC16D_META },
  /* ══ RC17-E — 걸음 ②③ 뒤 「다음」 · 대운 한 줄 · 보드 얼굴 줄 n=3·4 (2026-09-28 · 0311 §12-4 3) ══
   * 원천 = `_comp-import/incoming/` RC17-E 두 파일(`source: 'RC17-E'`). 니들 9 = 판 넷 + 「다음」 둘 + 없어야 둘 + 있어야 하나.
   * ★「다음」·대운 니들은 **판 구간**으로 센다(앵커 `id="9a"` 등) — v2 판 구간은 `anchorSpan` 이 div 균형 닫힘으로 자른다
   *   (앞 판은 문서 끝까지 물어 9a 앵커가 9b 의 「다음」을 셌다). 「다음」은 **버튼 글자**로 잡는다(`>다음</button>`) —
   *   9a 머리 「「다음」」·9b 자리 이름 「다음」(타로 세 자리)과 같은 글자라 낱말로는 버튼 부재를 못 본다. */
  { id: 'RC17-E-9a', what: '걸음 ② 반응 뒤 「다음」 판 9a', needle: 'id="9a"', expect: 'present', source: 'RC17-E', anchor: 'REQ:RC17-E',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC17E_META },
  { id: 'RC17-E-9b', what: '걸음 ③ 뽑은 뒤 「다음」 판 9b', needle: 'id="9b"', expect: 'present', source: 'RC17-E', anchor: 'REQ:RC17-E',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC17E_META },
  { id: 'RC17-E-9c', what: '리포트 대운 한 줄 판 9c', needle: 'id="9c"', expect: 'present', source: 'RC17-E', anchor: 'REQ:RC17-E',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC17E_META },
  { id: 'RC17-E-9d', what: '보드 얼굴 줄 n=3·4 판 9d', needle: 'id="9d"', expect: 'present', source: 'RC17-E', anchor: 'REQ:RC17-E',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC17E_META },
  { id: 'RC17-E-9a-next', what: '9a 반응 카드 아래 넘김 버튼', needle: '>다음</button>', expect: 'present', source: 'RC17-E', anchor: 'id="9a"',
    presentWhy: '걸음 ② 반응 뒤 막다른 길(넘길 손 없음)이 사라졌다는 표지 — 버튼 요소의 글자라 제목·자리 이름의 「다음」과 안 섞인다',
    ...RC17E_META },
  { id: 'RC17-E-9b-next', what: '9b 뽑은 뒤 넘김 버튼', needle: '>다음</button>', expect: 'present', source: 'RC17-E', anchor: 'id="9b"',
    presentWhy: '걸음 ③ 뽑은 뒤 넘길 손이 있다는 표지 — 타로 자리 이름 「다음」(지금·움직임·다음)과 버튼을 가른다',
    ...RC17E_META },
  { id: 'RC17-E-x1', what: '9c 대운 방향별 줄 이름(남)', needle: '남성이라면', expect: 'absent', source: 'RC17-E', anchor: 'id="9c"',
    guard: '회귀 가드 — 성별 모름 대운 두 줄(0311 §11-1 무효) 이름. r1·r2 steps 에 1 · r3 가 0 으로(판정 B 한 줄). 원천 부재 기준 0 이라 도착 표지가 못 된다',
    ...RC17E_META },
  { id: 'RC17-E-x2', what: '9c 대운 방향별 줄 이름(여)', needle: '여성이라면', expect: 'absent', source: 'RC17-E', anchor: 'id="9c"',
    guard: '회귀 가드 — 위와 같다(r1·r2 에 1 · r3 가 0). 원천 부재 기준 0 이라 도착 표지가 못 된다',
    ...RC17E_META },
  { id: 'RC17-E-reason', what: '9c 대운 줄 이유 자리', needle: '{daeunReason}', expect: 'present', source: 'RC17-E', anchor: 'id="9c"',
    presentWhy: '대운 줄이 밴드 알약 대신 이유 한 줄을 든다는 표지(0311 §11-1 — 모르는 값을 채워 정밀한 척하지 않는다)',
    ...RC17E_META },
  /* ══ RC18-F — 오늘 면 이어 판 10a·10b·10c (2026-09-28 · 0313 §12-3 2) ══
   * 원천 = `_comp-import/incoming/` RC18-F 두 파일(`source: 'RC18-F'`). 니들 5 = 판 셋 + 판정이 지목한 둘:
   *   10b 틀 「운이 반대예요」(층 슬롯 틀 — 판 구간) · 10c 머리 「타로」(`>타로</span>` — ③ 전·후 머리 카드가 **남아 있다** ·
   *   r1 이 뺐던 것이 반려 사유였다 · `0313 §11-2`). 10d(copy 파일)는 토큰 표라 니들 밖(생성기 T5 가 문다). */
  { id: 'RC18-F-10a', what: '걸음 ① 초대 판 10a', needle: 'id="10a"', expect: 'present', source: 'RC18-F', anchor: 'REQ:RC18-F',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC18F_META },
  { id: 'RC18-F-10b', what: '수정구 ② 반응 판 10b', needle: 'id="10b"', expect: 'present', source: 'RC18-F', anchor: 'REQ:RC18-F',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC18F_META },
  { id: 'RC18-F-10c', what: '걸음 ③ 뽑기 전·뒤 판 10c', needle: 'id="10c"', expect: 'present', source: 'RC18-F', anchor: 'REQ:RC18-F',
    presentWhy: '아트보드 id — 판의 존재 표지', ...RC18F_META },
  { id: 'RC18-F-frame', what: '10b 수정구 틀(층 슬롯)', needle: '운이 반대예요', expect: 'present', source: 'RC18-F', anchor: 'id="10b"',
    presentWhy: '틀 「오늘 운과 {layer} 운이 반대예요」 가 판에 섰다는 표지 — 층 낱말은 슬롯이라 꼬리로 잡는다(D2)',
    ...RC18F_META },
  { id: 'RC18-F-tarot', what: '10c 걸음 ③ 머리 카드 「타로」', needle: '>타로</span>', expect: 'present', source: 'RC18-F', anchor: 'id="10c"',
    presentWhy: '머리 카드 「타로 · 걸음 3 / 4」 가 ③ 전·후에 남았다는 표지(r1 반려 사유 · `0313 §11-2`) — 판 안 3 틀',
    ...RC18F_META },
  /* ══ RC19-G — 걸음 ① 요약 줄 11a + 10d 교정 한 행 (2026-09-29 · 0315 §11-3 1) ══
   * 원천 = `_comp-import/incoming/` RC19-G 두 파일(`source: 'RC19-G'`). 니들 4 = 판 11a · 요약 줄 슬롯 `{interp}` 1(판 구간 ·
   *   슬롯 판만 · 실값 판 둘은 실제 글자) · 회귀 가드 `{q1}` 0(판 구간) · 10d 교정 새 칸 글자(copy 원천 · 구 칸은 가림). */
  { id: 'RC19-G-11a', what: '걸음 ① 요약 줄 판 11a(10a 이어)', needle: 'id="11a"', expect: 'present', source: 'RC19-G', anchor: 'REQ:RC19-G',
    presentWhy: '아트보드 id — 판의 존재 표지(v1 정본 11a 와 다른 파일 · 원천이 incoming 이라 안 섞인다)', ...RC19G_META },
  { id: 'RC19-G-interp', what: '11a 요약 줄 값 슬롯 `{interp}`', needle: '{interp}</span>', expect: 'present', source: 'RC19-G', anchor: 'id="11a"',
    presentWhy: '요약 줄 값이 풀이 슬롯 하나라는 표지(`0315 §11-1` E2 · 1) — 주석 칸의 `{interp}` 는 `</span>` 가 안 붙어 안 센다',
    ...RC19G_META },
  { id: 'RC19-G-x1', what: '11a 요약 줄의 물음 슬롯 `{q1}`', needle: '{q1}', expect: 'absent', source: 'RC19-G', anchor: 'id="11a"',
    guard: '회귀 가드 — 10a 요약 줄 「걸음 1 {q1} · {interp}」 의 {q1}(N1 · 답할 자리 없는 물음). 원천 부재 기준 0 이라 도착 표지가 못 된다',
    ...RC19G_META },
  { id: 'RC19-G-soft', what: '10d 교정 — band-soft 쓰는 자리 새 칸', needle: '쓰는 자리: public/assets/v2-report.css:82', expect: 'present', source: 'RC19-G', anchor: 'REQ:RC19-G',
    presentWhy: '교정 표 신 칸 글자(구 칸 「대신 씀」 거짓 현재형은 가림으로 빠진다) — 생성기 replace 가 이 글자를 tokens-v2.css 주석으로 옮긴다(`0315 §11-3 2`)',
    ...RC19G_META },
  /* ══ RC20-H — 궁합 카드 틀 12a · 걸음이 빠진 판의 안내 12b (2026-09-30 · 0328 §15-1 1) ══
   * 원천 = `_comp-import/incoming/RC20-H-couple.dc.html` 한 파일(copy 파일 없음 · `source: 'RC20-H'`).
   * 니들 2(`0328 §15-1 1` 이 고른 둘) = 12a 틀 라벨 「나」(5b 의 「A」 를 대신한 글자 · 판 구간) ·
   *   12b 면 머리 「궁합」(‹ · 궁합 · 관계 칩 셋 · 판 구간). ★둘 다 **라벨 노드 통째**(`>…</span>`)로 잰다 —
   *   글자 한두 자라 맨몸으로 세면 「나에게」·「궁합 걸음」 같은 **남의 자리**를 센다. */
  { id: 'RC20-H-me', what: '12a 카드 틀 라벨 「나」(5b 「A」 대신 · 07장 §1-b)', needle: '>나</span>', expect: 'present', source: 'RC20-H', anchor: 'id="12a"',
    presentWhy: '틀 라벨이 A/B 가 아니라 「나」·{상대 이름} 이라는 표지(`0328 §14` r1 반려 ① · r2 수락 `§15`) — 라벨 노드 통째라 「나에게」(주석)는 안 센다',
    ...RC20H_META },
  { id: 'RC20-H-title', what: '12b 궁합 면 머리 「궁합」', needle: '>궁합</span>', expect: 'present', source: 'RC20-H', anchor: 'id="12b"',
    presentWhy: '면 머리 = ‹ · 궁합 · 관계 칩 셋(「오늘 고정」 없음 · r1 반려 ②) — 머리 노드 통째라 판 제목 「궁합 면 ·」 는 안 센다',
    ...RC20H_META },
  /* ══ RC21-I — 걸음 레일 16 · 걸음 ① 끌림 · 드러내기 세 상태 · 태어난 시(선택) · 입력 글자 크기 (2026-10-01 · 0332 §9·§10) ══
   * 원천 = `_comp-import/incoming/RC21-I-couple.dc.html` 한 파일(판 6 · `source: 'RC21-I'`) + 교정 표(copy 파일 · 니들 밖).
   * 니들 셋(`0332 §10-2 D1` 이 고른 것 · 반입 자 실측 수) = 13b 걸음 ① 「끌림」 라벨(판 구간 1) ·
   *   13d ⓑ 「두 사람 운을 합치는 중이에요」(판 구간 2 — r2 수락 문구 · 은유 「안개가 걷히는 중」 교체) ·
   *   13e 「태어난 시 (선택)」(판 구간 3 — 분 칸 지움 · 시 단위만). */
  /* ★정확 수(`scopedExact`) = `0332 §10-2` D1 의 director 실측 수 그대로(1 · 2 · 3) — 「> 0」 로는 화면 글자가 빠지고 주석만 남은 꼴을 못 본다(qa G2). */
  { id: 'RC21-I-attract', what: '13b 걸음 ① 굴린 뒤 라벨 「끌림」', needle: '>끌림<', expect: 'present', source: 'RC21-I', anchor: 'id="13b"',
    scopedExact: 1,
    presentWhy: '7e ④ 이어 판 — 주사위를 굴린 뒤에도 걸음 ① 라벨이 「끌림」 하나로 선다는 표지(09장 §2-e 라벨 줄 정정 · `0332 §2-1` ③)',
    ...RC21I_META },
  { id: 'RC21-I-merge', what: '13d ⓑ 드러내기 진행 글자 「두 사람 운을 합치는 중이에요」', needle: '두 사람 운을 합치는 중이에요', expect: 'present', source: 'RC21-I', anchor: 'id="13d"',
    scopedExact: 2,
    presentWhy: '은유(Kenny 09-23 금지) 「안개가 걷히는 중」을 대신한 감독 글자(`0332 §2-1` ④) — r2 수락',
    ...RC21I_META },
  { id: 'RC21-I-hour', what: '13e 태어난 시 칸 자리 글자 「(선택)」', needle: '태어난 시 <span style="color:#A6A199;">(선택)</span>', expect: 'present', source: 'RC21-I', anchor: 'id="13e"',
    scopedExact: 3,
    presentWhy: '생시 칸 입력 꼴 = 시 단위(0..23)만 · 분 칸 지움(`0332 §2-2` B9) — 라벨 바로 뒤 자리 글자 노드까지 통째로 잰다',
    ...RC21I_META },
];

/* ══ 발신 전 등재 (2026-08-19 신설 · 지시 0050 조건 4ⓑ) ═════════════════════
 * ★**「등재는 발신 뒤」 규율과 부딪히는 자리다.** 니들을 미리 적어 두면 재료를 안 잃는데,
 *   그대로 세면 **아직 안 보낸 것이 「무회신 부채」로 찍힌다** — 보내지도 않고 답을 안 준다고 세는 꼴이다.
 * ★그래서 **세는 데서 빼되 목록에는 남긴다**(면제 규율과 같은 형태 — 예외는 세고 적는다).
 *   `sent` 가 들어오는 순간 자동으로 본 집계에 합류한다. **상태 전환에 사람 손이 필요 없다.**
 * ⚠️ 위생 검사(`needleHygiene`)는 **빼지 않는다** — 등록 시점에 잡아야 할 결함이고, 그게 목적이다.
 */
export const isPending = (r) => !!r.pending && !r.sent;
export const activeOf = (rows) => rows.filter((r) => !isPending(r));
export const pendingOf = (rows) => rows.filter((r) => isPending(r));

/**
 * `kind` 별 집계. **미반영을 성격으로 갈라 돌려준다** — 뭉치면 통보가 부채로 읽힌다.
 * ★그리고 `repliedAt` 로 한 번 더 가른다 — **회신 온 미반영 = 「재임포트 대기」**이지 부채가 아니다.
 */
/**
 * `kindCounts()` 의 **키 집합 SSOT**(2026-08-20 · 지시 0056 조건 1ⓑ) — `qa-gate` 가 `kc["요청"]` 으로 읽는다.
 * ★목록에서 객체를 만든다 — 목록과 실물이 갈라지면 계약이 장식이 된다.
 */
export const KIND_COUNT_KEYS = Object.freeze(['요청', '통보', 'unknown', '미반영요청', '미반영통보',
  '미반영unknown', '회신옴', '재임포트대기', '무회신부채']);

export function kindCounts(rows) {
  const out = Object.fromEntries(KIND_COUNT_KEYS.map((k) => [k, 0]));
  for (const r of rows) {
    if (isPending(r)) continue;   // ★발신 전은 안 센다(0050 조건 4ⓑ) — 안 보낸 것을 부채로 세면 안 된다
    const k = KINDS.includes(r.kind) ? r.kind : 'unknown';
    out[k] += 1;
    if (r.repliedAt) out.회신옴 += 1;
    if (!r.met) {
      out[`미반영${k}`] += 1;
      // ★셋으로 갈린다 — ①회신 O·산출물 X = **재임포트 대기** ②회신 X·요청 = **부채** ③통보 = 정상.
      if (r.repliedAt) out.재임포트대기 += 1;
      else if (k === '요청') out.무회신부채 += 1;
    }
  }
  return out;
}

/** 재임포트 대기 목록 — 「도착만 하면 닫히는 것들」. 요약이 이 수를 따로 찍는다. */
export const awaitingReimport = (rows) => rows.filter((r) => !r.met && r.repliedAt);

/* ══ `kind` 판별 기준 — 재료 (2026-08-18 · 지시 0032 조건 7) ═══════════════
 * ★**판정은 감독이 한다.** 여기 있는 것은 **재료**다 — `RC2-b` 의 `unknown` 은 그대로 둔다.
 *
 * 제안 기준(감독이 채택하든 버리든) — **「그 전달에 답을 요구하는 문장이 있었나」.**
 *   있으면 **요청**, 없으면 **통보**. 「우리가 어느 축에 올려 뒀나」가 아니라
 *   **「상대가 답을 해야 하나」**로 가른다. 대장 표기는 우리 습관이고 이 물음은 상대의 일이다.
 *
 * ⚠️ **이 기준이 다른 건에도 통하는가** — `kindRuleCoverage()` 가 **매번 센다**(수를 여기 적으면 썩는다).
 *   실측(2026-08-18): **17/18 이 갈리고, 못 가르는 1건이 정확히 지금 `unknown` 인 `RC2-b`** 다.
 *   ★즉 **기준을 바꿔야 갈리는 게 아니라 원문에 근거가 없다** — 그건 사람이 정할 자리다.
 */
/**
 * 제안 기준의 **판별력을 세어 돌려준다**(하드코딩 금지 — 수를 적으면 그 수가 썩는다).
 *
 * ⚠️ **대리 지표다.** 원문을 다시 읽는 게 아니라 **`kindWhy` 에 인용해 둔 구절**에서 표지를 찾는다.
 *   그래서 이 수는 「기준이 갈랐다」가 아니라 **「우리가 인용해 둔 근거가 요구문인가」**다.
 *   근거를 인용할 때 요구문을 빠뜨렸으면 여기서도 안 잡힌다 — **못 보는 자리를 적어 둔다.**
 */
export const KIND_RULE = Object.freeze({
  question: '그 전달에 **답을 요구하는 문장**이 있었나 — 있으면 요청, 없으면 통보',
  why: '「우리가 어느 축에 올려 뒀나」가 아니라 **「상대가 답을 해야 하나」**로 가른다. 대장 표기는 우리 습관이고, 이 물음은 상대의 일이다.',
  // ★수를 하드코딩하지 않는다 — `kindRuleCoverage()` 가 매번 센다(적어 둔 수는 썩는다).
  measure: 'kindRuleCoverage()',
  blindSpot: '원문을 다시 읽지 않고 `kindWhy` 에 인용해 둔 구절만 본다 — 인용에서 요구문을 빠뜨렸으면 여기서도 안 잡힌다.',
});

export const ASK_MARKERS = Object.freeze(['회신 요청', '회신 필요', '회신 대상', '재요청', '요청서', '통일해 달라', '알려 주세요', '여쭙는', '요청입니다', '시안 요청', '편입 요청', '답을 요구']);
export const NOASK_MARKERS = Object.freeze(['없어도 진행', '요청 아님', '안 와도 정상']);

/**
 * ★★**세 번째 상태**(2026-08-21 신설 · `RC12` 가 만들었다).
 *
 * 1판은 두 상태만 알았다 — 「기준이 갈랐다」와 「우리도 모른다(`unknown`)」. `A4` 는 그 둘이
 * **같은 집합**이어야 한다고 잠갔고, 그 단언이 맞았다.
 *
 * `RC12` 에서 셋째가 나왔다: **`kind` 는 안다. 그런데 그 근거가 우리 손에 없다.**
 * 원 발신문(①②③ 선택지)은 **감독이 준비하고 Kenny 가 보냈다** — 회신만 우리에게 왔다.
 * 회신이 「③입니다」로 시작하니 **물음이 있었다는 것은 확실**한데, `kindWhy` 에 인용할 **요구문 자체가 없다.**
 *
 * ⇒ ★**없는 인용을 지어내지 않는다.** 대신 `kindOutside` 로 **밖에 있다는 사실**을 적고 따로 센다.
 *   그러면 「기준이 못 가른다」와 「근거가 우리 밖에 있다」가 안 뭉갠다.
 */
export function kindRuleCoverage(requests = REQUESTS) {
  const ask = [], noask = [], none = [], outside = [];
  for (const r of requests) {
    // ★마크다운 강조를 벗기고 본다 — `편입 **요청**` 이 `편입 요청` 을 깬다(문자열을 구조로 해석하는 코드).
    const w = String(r.kindWhy || '').split('*').join('');
    if (ASK_MARKERS.some((m) => w.includes(m))) ask.push(r.id);
    else if (NOASK_MARKERS.some((m) => w.includes(m))) noask.push(r.id);
    else { none.push(r.id); if (r.kindOutside) outside.push(r.id); }
  }
  return { total: requests.length, ask, noask, none, outside,
    discriminated: ask.length + noask.length, undecided: none,
    // ★진짜 미결 = 기준도 못 가르고 **밖에 근거가 있다고도 안 적은 것**.
    trulyUndecided: none.filter((id) => !outside.includes(id)) };
}

/**
 * `RC2-b` 판정 재료 — **양쪽 원문**(지시 0032 조건 7ⓐ). 인용이지 판정이 아니다.
 *
 * ★★**위치 지목을 내용 지목으로 바꿨다**(2026-08-24 · 지시 0082 조건 3ⓑ).
 *   앞 판은 `where` 에 **`design-requests.md:38`** 처럼 줄 번호를 적어 뒀다. 그 문서 위쪽에
 *   한 줄만 들어가면 **조용히 어긋난다**(`0081` 의 `:784`→`795` 와 **같은 형태**).
 *   ⇒ 각 항목에 **`anchor`**(그 줄을 찾는 문자열)를 두고 줄 번호는 **`lineOfAnchor()` 로 구한다.**
 *   ⚠️ 실측(2026-08-24): 둘 다 **아직 어긋나지 않았다**(38·259 일치) — **고친 것은 결함이 아니라 형태**다.
 */
export const RC2B_EVIDENCE = Object.freeze({
  요청측: {
    anchor: '**RC2-b** | **13h 저녁 회수 어휘**',
    where: 'design-requests.md (대장 표)',
    quote: '**RC2-b** | **13h 저녁 회수 어휘**(2026-07-28 결정 확정 → 미전달분) | **요청 반영 ✅ 1/1**(2026-08-11 실측 `오늘, 이 말이 생각났나요?`) · **구현 착지 ⬜ 미착수**',
    reading: '대장이 **「요청 반영」 축**에 올려 뒀다 — 우리 장부의 분류다',
  },
  통보측: {
    anchor: '### ✅ 13h 저녁 회수 — 어휘 교체 확정',
    where: 'design-requests.md (절 제목)',
    quote: '### ✅ 13h 저녁 회수 — 어휘 교체 확정 (2026-07-28 · Kenny 결정 · RC2-b 전달분)\n\n**결정: 프레임 계약(D-5)은 유지, 어휘만 교체.**',
    reading: '**「Kenny 결정」·「확정」·「전달분」** — 결정을 **전한 것**이다. 답을 요구하는 문장이 절 안에 **없다**',
  },
  질문문: {
    found: false,
    note: '그 절에 「회신 요청」·「알려 주세요」·「여쭙는 것」류 **요구문이 0건**이다. 그런데 대장은 요청 축에 올려 뒀다 — **두 근거가 반대를 가리킨다.**',
  },
  판정: '★하지 않는다(지시 0032 조건 7ⓒ). `unknown` 유지.',
});

/**
 * ★**앵커가 지금 몇 줄에 있나** — 줄 번호를 **저장하지 않고 구한다**(지시 0082 조건 3ⓑ).
 *
 * ★**모르면 터지지 않고 `null` 을 낸다** — 그리고 그 `null` 자체가 신호다
 *   (앵커가 사라졌으면 그 문서가 바뀐 것이고, 인용의 근거가 없어진 것이다).
 * @returns {number|null} 1-기반 줄 번호 · 못 찾으면 `null`
 */
export function lineOfAnchor(anchor, docPath = join(ROOT, '.Lumi_doc', 'design-requests.md')) {
  if (!anchor || !existsSync(docPath)) return null;
  const lines = readFileSync(docPath, 'utf8').split('\n');
  const at = lines.findIndex((l) => l.includes(anchor));
  return at < 0 ? null : at + 1;
}

/** 원천을 한 번만 읽는다(행마다 다시 읽지 않게) — 주입이 있으면 그것을 쓴다. */
function sourceCache(requests, sources) {
  const out = { ...(sources || {}) };
  for (const r of requests) if (r.source && !out[r.source]) out[r.source] = loadSource(r.source);
  return out;
}

export function probe(src, requests = REQUESTS, { sources = null } = {}) {
  const cache = sourceCache(requests, sources);
  return requests.map((r) => {
    const h = hayOf(r, src, cache);
    // 제외 문구를 먼저 지우고 센다. **지운 개수를 같이 돌려준다** — 안 세면 제외가 눈감기가 된다.
    let hay = h.text, excluded = 0;
    for (const ex of r.exclude || []) {
      let k = hay.indexOf(ex);
      while (k >= 0) { excluded += 1; hay = hay.slice(0, k) + hay.slice(k + ex.length); k = hay.indexOf(ex); }
    }
    const src2 = hay;
    let n = 0, i = src2.indexOf(r.needle);
    const first = i;
    while (i >= 0) { n += 1; i = src2.indexOf(r.needle, i + r.needle.length); }
    // ★★표 ㉓ — **부재 검사는 「대상 부재」와 「조건 충족」을 구분하지 못한다**(지시 0012 §2).
    //   실증: 옛 사본(`Yeona Redesign.dc.html` 132,042 B)에는 `두 장 동시` 0회 **이면서 `id="13g"` 도 0회**다.
    //   앵커 없이 `absent` 만 보면 **13g 가 통째로 없는 파일이 「반영됨」으로 읽힌다.**
    //   → **앵커가 선언됐는데 없으면 판정하지 않는다.**
    // ★원천 행은 **파일이 다 있어야** 앵커가 선다 — 한 파일만 있으면 그 안의 앵커로 「있다」가 되어 버린다.
    const anchored = r.anchor ? (h.present && src2.includes(r.anchor)) : (r.source ? h.present : null);
    // ★★정본은 **구간**이다 — 계약 선언은 `tools/_scope-contract.mjs` `SCOPE_CONTRACT` **한 곳**이다
    //   (2026-08-21 · 지시 0070 조건 3ⓐ. 두 도구가 같은 선언을 다른 자로 재던 것이 원인).
    //   원 전환은 지시 0034 조건 1ⓓ(2026-08-18) · 앵커 한정 확정은 0035. 선언이 `anchor + needle` 로 생겼으면
    //   읽는 사람은 「그 아트보드 안의 니들」로 읽는다 — **판정도 그렇게 해야 이름과 뜻이 같아진다.**
    //   앵커가 없거나 아트보드 id 형태가 아니면 구간을 **모르므로** 전역으로 센다(추측으로 채우지 않는다).
    //   ⚠️ **전환 시점 실측: 판정이 뒤집히는 항목 0/18** — 그래서 지금 바꾸는 것이 안전했다.
    //   계측 경로를 행마다 `meter` 로 들고 다닌다(★계측값에는 계측 경로를 적는다 · README §2-a).
    const scoped = scopedCountOf(src2, r.anchor, r.needle);
    const meter = scoped === null ? '전역' : '구간';
    const effective = scoped === null ? n : scoped;
    /* ★★**정확 수 축**(2026-10-01 · `0332 §10-2` D1 qa G2) — `present` 는 「> 0」 만 봤다. 그래서 13d 화면 글자가 지워지고
     *   **주석 하나만 남아도**(N2) · 13e 세 자리 중 하나가 빠져도(N5·N6) · 하나 더 붙어도(N7) 초록이었다(자는 O1 · sha 영수증뿐).
     *   행에 `scopedExact: N` 이 있으면 **판 구간 수가 정확히 N** 일 때만 반영이다. ⛔구간을 못 잡는 행에 달면(전역 수) 반영 0 —
     *   정확 수는 판 구간의 약속이다(추측으로 전역에 대지 않는다). 어긋남은 `exactMiss` 로 따로 든다. */
    const hasExact = r.scopedExact !== undefined && r.scopedExact !== null;
    const exactMiss = hasExact && (scoped === null || scoped !== r.scopedExact);
    const met = anchored === false ? false
      : exactMiss ? false
        : (r.expect === 'present' ? effective > 0 : effective === 0);
    const near = first >= 0 ? src2.slice(Math.max(0, first - 60), first + 40).replace(/\s+/g, ' ') : '';
    const presentHits = (r.present || []).map((p) => ({ needle: p, count: src2.includes(p) ? 1 : 0 }));
    // ★원천 행은 계측 경로에 **원천 이름**을 단다 — 「전역」이 v1 스냅샷 전역인지 incoming 전역인지 갈라 읽게.
    const meter2 = r.source ? `원천 ${r.source}` : meter;
    return { ...r, count: n, scopedCount: scoped, effective, meter: meter2, met, exactMiss, near, excluded, anchored, presentHits,
      sourcePresent: r.source ? h.present : null, masked: h.masked || 0 };
  });
}

/* ══ 앵커의 두 뜻 (2026-08-18 신설 · 지시 0034 조건 1) ═══════════════════════
 * ★**앵커는 구간을 한정하지 않았다.** `:215` 는 `src.includes(anchor)` 로 **존재만** 보고,
 *   니들은 **문서 전역**으로 셌다. 그런데 선언은 `anchor: 'id="3c"', needle: '카드'` 처럼 생겨서
 *   읽는 사람은 **「3c 안의 카드」**로 읽는다. **이름이 반대로 읽히는 것이 결함의 본체다.**
 *
 * ★**상위 조항 ①의 반대편이다** — 관측 대상이 **좁으면** 그 통과는 아무것도 보장하지 않고,
 *   **넓으면 그 통과는 다른 것의 통과다.** `카드` 79회가 **전부 3c 밖이어도** ✅ 가 뜬다.
 *
 * 그래서 축을 **둘로 가른다**:
 *   `anchored`     — 앵커 문자열이 문서에 **있나**(표 ㉓: 대상 부재 ↔ 조건 충족을 안 섞는다)
 *   `scopedCount`  — 앵커 **아트보드 구간 안**에서 니들이 몇 번인가
 *
 * 구간 = 앵커 위치부터 **다음 아트보드 `id`** 직전까지. 컴프는 아트보드가 `<span id="3c">` 배지로
 * 시작하므로 「다음 배지까지」가 그 아트보드의 몸이다(`comp-mirror-diff.extractArtboard` 와 같은 관념).
 * ⚠️ **앵커가 아트보드 id 가 아니면 구간을 못 잡는다** → `scopedCount = null`(추측으로 채우지 않는다).
 */
/* ★★**문법을 여기서 만들지 않는다** — `comp-mirror-diff` 의 정본에서 조립한다
 *   (2026-08-22 · 지시 0078 조건 2ⓑ). 앞 판은 **자기 사본**을 들고 있었고,
 *   `0077` 이 정본만 넓히자 **이쪽은 좁은 채로 조용히 남았다** — `5b-2` 를 앵커로 주면
 *   `5b` 까지만 물어 **엉뚱한 구간**을 낸다. ★같은 문법은 **한 곳에서만** 판다. */
export const ANCHOR_ID_RE = new RegExp(`id="(${ARTBOARD_ID_BODY})"`);

/**
 * ★★**항등 짝**(2026-08-22 · 지시 0078 조건 2ⓑ) — **문법을 넓히면 대조 축을 같이 둔다.**
 *
 * `0077` 의 교훈: 도구 하나는 **「`5b-2` 가 없다」고 단정**했고, 같은 판에서 항등 검사는
 * **span id 73 ↔ 문법 71** 로 **두 수가 다르다**고 말했다. ★**단정한 축은 틀렸고
 * 대조한 축은 틀려도 말해 줬다.** 이 파일도 아트보드 문법으로 구간을 자르므로 **같은 짝**을 갖는다.
 *
 * ⚠️ 이 함수는 **판정하지 않는다** — 두 수를 나란히 낼 뿐이다. 갈리면 부르는 쪽이 FAIL 을 낸다.
 * @returns {{spanIds:number, matched:number, ok:boolean}} 배지 span 개수 ↔ 문법이 문 개수
 */
export function anchorGrammarIdentity(src) {
  const b = badgeIdentity(src);
  return { spanIds: b.spanIds, matched: b.matched, ok: b.spanIds === b.matched };
}

/** 앵커 다음에 오는 아트보드 배지의 위치. 없으면 문서 끝. */
export function anchorSpan(src, anchor) {
  const at = src.indexOf(anchor);
  if (at < 0) return null;
  if (!ANCHOR_ID_RE.test(anchor)) return null;     // 아트보드 id 형태가 아니면 구간을 모른다
  // ★2026-08-20 — **끊는 규칙을 한 곳으로 모았다**(`tools/comp-artboard-slice.mjs`).
  //   옛 판은 「다음 배지까지」 하나였고, 아트보드가 **그룹의 마지막**이면 다음 배지가 **다음 그룹 안**이라
  //   구간이 남의 머리말까지 물었다(`0057` 이 `13k`·`14h`·`14j` 에서 실측한 그 누수).
  //   ⚠️ **바꾸기 전에 쟀다** — 현 니들 18건에서 **구간 값 차이 0 · 판정 뒤집힘 0**(잠복 결함만 닫았다).
  //   ⚠️ **왼쪽 경계는 안 건드린다** — 구간은 여전히 「앵커 위치부터」다(계약 그대로).
  //   고친 것은 **오른쪽**뿐이다: 「다음 배지까지」 → 「다음 아트보드 주석 · 그룹 끝 · 다음 배지 중 먼저」.
  const id = anchor.match(/id="([^"]+)"/);
  /* ★★**v2 판(원천 incoming) 문법**(2026-09-28 · `0311 §12-4 3`) — v2 판은 배지 span 이 없어 아래 두 길이 다
   *   「문서 끝」을 냈다(RC17-E `id="9a"` 구간이 9b 의 「다음」까지 물었다). v2 판이면 **div 균형 닫힘**까지 자른다.
   *   ⚠️왼쪽 경계는 계약 그대로 「앵커 위치부터」다. v1 스냅샷엔 이 문법이 0 이라 v1 행은 안 움직인다(N4 가 문다). */
  const v2 = id ? v2BoardSpan(src, id[1]) : null;
  if (v2 && v2.start <= at && at < v2.end) return { start: at, end: v2.end };
  const seg = id ? artboardSlice(src, id[1]) : null;
  if (seg) {
    const segAt = src.indexOf(seg.html);
    if (segAt >= 0) return { start: at, end: segAt + seg.html.length };
  }
  const rest = src.slice(at + anchor.length);
  // ★정본 문법에서 조립(위 `ANCHOR_ID_RE` 와 같은 이유 — 사본을 두지 않는다).
  const m = rest.match(new RegExp(`<span id="${ARTBOARD_ID_BODY}"`));
  const end = m ? at + anchor.length + m.index : src.length;
  return { start: at, end };
}

/** 구간 안에서 니들 세기. 구간을 못 잡으면 null. */
export function scopedCountOf(src, anchor, needle) {
  const span = anchor ? anchorSpan(src, anchor) : null;
  if (!span) return null;
  const seg = src.slice(span.start, span.end);
  let n = 0, i = seg.indexOf(needle);
  while (i >= 0) { n += 1; i = seg.indexOf(needle, i + needle.length); }
  return n;
}

/**
 * 두 계측기를 나란히 돌려 **갈리는 항목**을 낸다(조건 1ⓑ).
 * ★두 값이 같아도 계측기가 다르면 같은 것을 잰 게 아니다 — 그래서 **판정까지** 같이 비교한다.
 */
export function scopeDivergence(src, requests = REQUESTS) {
  const rows = [];
  /* ★원천 행(`source`)은 구간을 **원천 글자에서** 잰다(2026-09-28 · `0311 §12-4 3`). 앞 판은 넘겨받은 v1 스냅샷에서 쟀다 —
   *   RC16-D 행은 앵커가 `REQ:…` 라 구간이 늘 `null` 이어서 드러나지 않았고, RC17-E 가 판 id 앵커(`id="9a"`)를 달자
   *   **v1 의 다른 9a**(글자가 같은 다른 판)를 물어 판정 뒤집힘 3 을 냈다. `probe` 는 이미 원천 글자로 잰다 — 두 계측기의 관측 대상을 맞춘다. */
  const cache = sourceCache(requests, null);
  for (const r of requests) {
    const global = probe(src, [r], { sources: cache })[0];
    const hay = r.source ? ((cache[r.source] || {}).text || '') : src;
    const scoped = scopedCountOf(hay, r.anchor, r.needle);
    const scopedMet = scoped === null ? null
      : (global.anchored === false ? false : (r.expect === 'present' ? scoped > 0 : scoped === 0));
    rows.push({ id: r.id, needle: r.needle, anchor: r.anchor || null, expect: r.expect, source: r.source || null,
      globalCount: global.count, scopedCount: scoped,
      globalMet: global.met, scopedMet,
      countDiffers: scoped !== null && scoped !== global.count,
      verdictFlips: scopedMet !== null && scopedMet !== global.met,
      hasExclude: (r.exclude || []).length > 0 });
  }
  return {
    total: rows.length,
    unscopable: rows.filter((x) => x.scopedCount === null).length,
    countDiffers: rows.filter((x) => x.countDiffers),
    verdictFlips: rows.filter((x) => x.verdictFlips),
    rows,
  };
}

/* ══ 니들 등록 위생 (2026-08-18 신설 · 지시 0034 조건 2) ══════════════════════
 * ★**규율은 있었는데 검사가 등록 경로에 안 걸려 있었다.**
 *   「3자 미만 니들은 `exclude` 필수」는 `request-probe.test.mjs` 에만 있었고,
 *   지시서가 `카드`(2자)를 준 순간 **아무것도 안 막았다.** 테스트는 등록을 막지 않는다 —
 *   등록은 사람이 쓰는 자리이고, 그 자리에서 터져야 한다.
 *
 * ★그리고 **흩어 두면 다음 종류가 또 샌다**(ⓒ). 지금까지 세 규율이 세 곳에 있었다:
 *   ① `absent` + 앵커 없음 = 증거 아님(표 ㉓)  ② 3자 미만 = `exclude` 필수  ③ ??? (다음 것)
 *   → **한 함수로 묶는다.** 새 종류가 생기면 여기 한 곳에 붙인다.
 *
 * ★신설 ④ — **`present` 니들이 등록 시점에 이미 충족이면 FAIL.**
 *   「도착을 못 보는 초록」이다. 실물: `0032` 가 준 `6c`(전역 5회) · `카드`(전역 79회).
 *   기준 스냅샷 = `asOf` 시점의 것이어야 하지만 **우리는 그 판본을 안 갖고 있다**(재임포트로 덮인다).
 *   → **현 스냅샷으로 재고 그 사실을 출력에 적는다**(ⓐ). 그래서 이 축은 **등록 후 도착 전**에만 참이다.
 *
 * ★신설 ⑤⑥ — **`absent` 니들은 「지우면 사라질 문자열」이어야 한다** (2026-08-20 · 지시 0058 조건 3ⓑ).
 *   실물: `R4-B1` 이 `제일 늦게 자요` 를 잡았는데 회신 최종 문구가 `이 중 한 명은<br>제일 늦게 자요` 라
 *   **고쳐도 그 문자열이 남는다** → **영원히 빨갛다.** ★**위반은 사실이 아니라 「이름과의 결합」이었다.**
 *     ⑤ `absent` 니들이 등록 시점에 **이미 0회**면 FAIL — 도착 전부터 초록이라 아무것도 못 본다(③의 거울).
 *     ⑥ **당사자·이름·지목** 계열 요청의 `absent` 니들에 **이름 토큰이 없으면** FAIL —
 *        사실 문장만 잡으면 이름이 빠져도 문자열이 남는다. ⚠️ 이름 목록을 **안 주면 이 규율은 안 돈다** —
 *        그때는 「검사 안 함」을 출력에 적는다(안 본 것과 없는 것을 가른다).
 *
 * ⚠️ **소급하지 않는다** — 기존 등록은 통과시키고 **소급 제외 수를 찍는다**(ⓓ · 닫힌 규율의 형태).
 *   소급하면 과거 18건이 전부 빨개지고 그건 검사가 아니라 파업이다.
 */

/** ⑥ 이 반응하는 요청 계열 — **문구가 아니라 결합**이 위반인 부류. */
export const IDENTITY_MARKERS = Object.freeze(['당사자', '이름', '지목', '노출']);
export const HYGIENE_SINCE = '2026-08-18';   // 이 날짜 이후 `asOf` 인 등록만 강제한다
/** ⑦⑧ 은 **2026-08-21 이후 등록만** 강제한다 — 옛 등록에 소급하면 과거가 전부 빨개진다. */
export const HYGIENE_AT_REG_SINCE = '2026-08-21';

/**
 * 등록 위생 감사.
 * @returns {{problems:string[], grandfathered:number, checked:number, rules:number}}
 */
export function needleHygiene(requests = REQUESTS, srcAll = '', { names = null, sources = null } = {}) {
  const problems = [];
  let grandfathered = 0, checked = 0, identityUnchecked = 0, identityExempt = 0, arrivedExempt = 0, atRegExempt = 0, guardExempt = 0;
  // ★원천 행은 **원천 글자**로 잰다(v1 스냅샷으로 재면 incoming 니들이 전부 「없다」로 읽힌다).
  const cache = srcAll ? sourceCache(requests, sources) : (sources || {});
  /** ⑦⑧ 전용 — 경계(`HYGIENE_AT_REG_SINCE`) 아래는 **세고 넘긴다**(소급하면 과거가 전부 빨개진다). */
  const addSinceHygiene = (r, code, msg) => {
    if (!r.asOf || r.asOf < HYGIENE_AT_REG_SINCE) { atRegExempt += 1; return; }
    problems.push(`${msg} (규율 ${code})`);
  };
  for (const r of requests) {
    const old = !r.asOf || r.asOf < HYGIENE_SINCE;
    if (old) { grandfathered += 1; continue; }
    checked += 1;
    const src = r.source ? ((cache[r.source] || {}).text || '') : srcAll;
    // ① 표 ㉓ — `absent` 는 앵커 없이 증거가 아니다(대상 부재 ↔ 조건 충족이 같은 0 이 된다).
    if (r.expect === 'absent' && !r.anchor) {
      problems.push(`\`${r.id}\` **absent 니들에 앵커가 없다** — 부재 검사는 앵커 없이 증거가 아니다(표 ㉓)`);
    }
    // ② 짧은 니들은 무관한 자리를 센다 — 구간 한정이 없던 시절의 규율이고, 구간이 생겨도 유지한다
    //    (앵커 없는 등록은 여전히 전역으로 세므로).
    // ★★**재도입 조건**(지시 0038 조건 4ⓑ) — `RC1-b-2` 에서 `exclude` 를 뺀 근거는
    //   「**앵커가 있어서** 구간으로 센다」였다. 그러니 **앵커 없는 짧은 니들이 들어오면 그 근거가 사라진다** →
    //   검사가 그 자리에서 **`exclude` 를 요구한다.** 규칙을 지우지 않고 **조건으로 되살린 자리**다.
    /* ★정확 수(`scopedExact`)는 **판 구간 약속**이다 — 판 id 앵커가 없으면 구간이 없어 그 수가 무엇의 수인지 모른다(qa G2). */
    if (r.scopedExact !== undefined && r.scopedExact !== null
      && (!Number.isInteger(r.scopedExact) || r.scopedExact < 1 || r.expect !== 'present' || !r.anchor || !ANCHOR_ID_RE.test(r.anchor))) {
      problems.push(`\`${r.id}\` scopedExact ${r.scopedExact} — 판 id 앵커가 있는 present 니들의 1 이상 정수만 된다(판 구간 수)`);
    }
    if (r.needle.length < 3 && !(r.exclude || []).length && !r.anchor) {
      problems.push(`\`${r.id}\` 니들 \`${r.needle}\` 이 ${r.needle.length}자인데 앵커도 exclude 도 없다 — 무관한 자리를 센다`
        + ' · **`exclude` 를 붙이거나 앵커를 달아라**(2026-08-18 에 `RC1-b-2` 의 exclude 를 뺀 근거가 앵커였다 — 앵커가 없으면 그 근거가 없다)');
    }
    /* ★★**도착한 것은 ③⑤ 에서 뺀다**(2026-08-20 재임포트 실측).
     *   ③⑤ 는 「**등록 시점에** 이미 충족이면 도착을 못 본다」는 규율인데, 우리는 등록 시점 스냅샷을
     *   안 갖고 있어 **현 스냅샷으로 잰다**(이 모듈 머리에 그 한계를 적어 뒀다). 그래서 니들이
     *   **실제로 도착해 충족되면 규율이 전부 빨개진다** — 실측 9건. ★**적어 둔 한계가 발현한 것**이고
     *   결함은 니들이 아니라 **관측 창**이다. → `repliedAt` 이 있는(=회신이 온) 등록은 면제하고 **센다.** */
    /* ★**면제의 뜻은 「도착해서 충족된 것」이다** — 회신이 있고 **실제로 충족**됐을 때만 ③⑤에서 뺀다.
     * ⚠️ 그런데 이것만으로는 **「등록 때부터 충족이던 것」과 「도착해서 충족된 것」이 구별되지 않는다.**
     *   실물: `RC12-3` 을 `이 중 한 명` 으로 걸었더니 `14g` 는 문자열이 애초에 달라(「이 **모임에** 한 명」)
     *   **등록과 동시에 초록**이었는데 면제로 빠졌다. ★**등록 시점 스냅샷이 없으면 그 둘은 원리적으로 안 갈린다.**
     *   → 처방은 추측이 아니라 **기록**이다: 새 등록은 `atRegistration`(등록 시점 실측)을 적는다(규율 ⑦). */
    const eff0 = src ? (scopedCountOf(src, r.anchor, r.needle) ?? (src.split(r.needle).length - 1)) : 0;
    // ★원천이 **없으면** 0 은 「없다」가 아니라 「못 쟀다」다 — 도착으로 치지 않는다(표 ㉓ 의 원천 판본).
    const srcPresent = r.source ? !!(cache[r.source] || {}).present : true;
    const metNow = srcPresent && (r.expect === 'present' ? eff0 > 0 : eff0 === 0);
    const arrived = !!r.repliedAt && metNow;
    if (arrived) arrivedExempt += 1;
    // ③ present 니들이 **등록 시점에 이미 충족** = 도착을 못 보는 초록.
    if (!arrived && r.expect === 'present' && src) {
      const n = scopedCountOf(src, r.anchor, r.needle);
      const eff = n === null ? (src.split(r.needle).length - 1) : n;
      if (eff > 0) {
        problems.push(`\`${r.id}\` **present 니들이 등록 시점에 이미 ${eff}회 있다**(\`${r.needle}\` · ${n === null ? '전역' : '구간'})`
          + ' — **도착 전부터 초록**이라 아무것도 못 본다. 지금 0회인 구절로 바꿔라');
      }
    }
    // ⑤ absent 니들이 **등록 시점에 이미 0회** = 도착 전부터 초록(③의 거울).
    if (!arrived && r.expect === 'absent' && src) {
      const n = scopedCountOf(src, r.anchor, r.needle);
      const eff = n === null ? (src.split(r.needle).length - 1) : n;
      if (eff === 0) {
        problems.push(`\`${r.id}\` **absent 니들이 등록 시점에 이미 0회다**(\`${r.needle}\`)`
          + ' — **지우면 사라질 문자열**이어야 하는데 지울 것이 없다. 지금 있는 구절로 바꿔라');
      }
    }
    /* ⑦ ★**등록 시점 실측을 적어라**(2026-08-21 신설 · 지시 0066 조건 2ⓒ).
     *   ③⑤ 는 「**등록 시점에** 이미 충족인가」를 재려는데 우리는 **현 스냅샷**으로 잰다 —
     *   도착 뒤에는 그 둘이 안 갈린다(위 `arrived` 주석). **추측 대신 기록한다**:
     *   새 등록은 `atRegistration`(그때의 실측 수)을 적고, 그 값이 **이미 기대를 충족**하면 FAIL.
     *   ⚠️ **못 보는 것**: 「이 `present` 니들이 해법 문구인가 위험 소멸 표지인가」는 **원리적으로 못 본다** —
     *   문자열만 보고는 못 가른다. 대신 **`presentWhy` 를 요구**해 사람이 그 답을 적게 한다(아래). */
    if (r.expect && typeof r.atRegistration === 'number') {
      const sat = r.expect === 'present' ? r.atRegistration > 0 : r.atRegistration === 0;
      /* ★**회귀 가드**(2026-09-28 · RC16-D) — 도착 표지가 아니라 「옛 글자가 새 판에 옮겨 오지 않았다」를 지키는 니들.
       *   ⑦ 이 묻는 「도착 전부터 초록인가」에 **예**가 정답인 부류다(감독이 지정했다 · 0309 §9-4). ⛔조용히 빼지 않는다 —
       *   `guard` 에 사유를 적은 것만 빼고 **세어 찍는다**. 사유 없는 선충족은 그대로 FAIL 이다. */
      if (sat && r.guard) { guardExempt += 1; }
      else if (sat) {
        addSinceHygiene(r, '⑦', `\`${r.id}\` **등록 시점 실측이 이미 기대를 충족했다**(\`${r.needle}\` · ${r.atRegistration}회)`
          + ' — **도착 전부터 초록**이라 아무것도 못 본다');
      }
    } else if (r.asOf && r.asOf >= HYGIENE_AT_REG_SINCE) {
      addSinceHygiene(r, '⑦', `\`${r.id}\` **\`atRegistration\` 미기록** — 등록 시점 실측을 적지 않으면`
        + ' ③⑤ 가 도착 뒤에 **원리적으로 못 잰다**(2026-08-21 이후 등록만 강제)');
    }
    /* ⑧ `present` 니들은 **위험이 사라졌다는 표지**여야 한다 — 「그때의 해법 문구」면 다음 해법에 깨진다.
     *   ★**기계는 그 둘을 못 가른다.** 그래서 **사람이 한 줄 적게** 한다(`presentWhy`) —
     *   적는 순간 「이게 해법 문구인가?」를 스스로 묻게 되는 것이 이 규율의 전부다. */
    if (r.expect === 'present' && r.asOf && r.asOf >= HYGIENE_AT_REG_SINCE && !r.presentWhy && !r.fragileNeedle) {
      addSinceHygiene(r, '⑧', `\`${r.id}\` **\`presentWhy\` 없음** — \`present\` 니들은 「해법 문구」가 아니라`
        + ' **「위험이 사라졌다는 표지」**여야 한다. 왜 이 문자열이 그 표지인지 한 줄 적어라');
    }
    // ⑥ 당사자·이름·지목 계열인데 니들에 **이름이 없다** = 사실만 잡았다(고쳐도 남는다).
    if (r.expect === 'absent' && IDENTITY_MARKERS.some((k) => `${r.what} ${r.kindWhy || ''}`.includes(k))) {
      if (!names) { identityUnchecked += 1; }
      else if (r.identityExempt) { identityExempt += 1; }   // ★예외는 **세고 적는다**(눈감기가 되지 않게)
      else if (![...names].some((nm) => r.needle.includes(nm))) {
        problems.push(`\`${r.id}\` **당사자 계열인데 니들에 이름이 없다**(\`${r.needle}\`)`
          + ' — ★위반은 사실이 아니라 **이름과의 결합**이다. 사실 문장만 잡으면 이름이 빠져도 문자열이 남는다');
      }
    }
    /* ⑨ ★★**장별 렌더 형태를 어겼나**(2026-08-25 신설 · 지시 0090 조건 1ⓒ).
     *
     * `0089` 실물: `14g` 는 **낭독 모드라 본문을 두 줄로 나누는데**(「불 기운이」/「몰려 있어요」)
     *   **붙인 형태**로 니들을 썼다. ⚠️ **직전 판 `Q3` 은 옳게 썼다** —
     *   ★★**사람의 기억은 사본이다**(그 회차엔 맞고 다음 회차에 조용히 틀린다).
     * ⇒ **형태를 컴프에서 파생해 등록 시점에 잡는다.** 사람이 기억하지 않게. */
    if (src && r.anchor && r.needle) {
      const art = (ANCHOR_ID_RE.exec(r.anchor) || [])[1];
      if (art) {
        const [v] = shapeViolations(src, [{ art, needle: r.needle }]);
        if (v) {
          addSinceHygiene(r, '⑨', `\`${r.id}\` **장 형태를 어긴 니들** — ${v.why}`
            + ` · 이 장에서 쓸 형태: ${v.suggest.map((s) => `\`${s}\``).join(' + ')}`);
        }
      }
    }
  }
  return { problems, grandfathered, checked, identityUnchecked, identityExempt, arrivedExempt, atRegExempt, guardExempt,
    rules: names ? 8 : 7 };
}

if (isMain(import.meta.url)) {
  const p = join(ROOT, SNAPSHOT);
  if (!existsSync(p)) { console.log(`SKIP — 스냅샷 부재(${SNAPSHOT})`); process.exit(0); }
  const src = readFileSync(p, 'utf8');
  const rowsAll = probe(src);
  // ★발신 전 등재는 **본 집계에서 뺀다**(0050 조건 4ⓑ) — 위생 검사에는 그대로 넣는다.
  const rows = activeOf(rowsAll);
  const pending = pendingOf(rowsAll);
  const met = rows.filter((r) => r.met);
    // ★`src.length` 는 **문자 수**다(바이트 아님 — 한글 1자 = UTF-8 3바이트). 라벨을 정확히 적는다.
  const bytes = Buffer.byteLength(src, 'utf8');
  const ex = rows.reduce((a, r) => a + r.excluded, 0);
  const kc = kindCounts(rows);
  const wait = awaitingReimport(rows);
  const hyRows = rowsAll;
  console.log(`요청 확인 문자열 ${rows.length}건 · 스냅샷 ${src.length}자 / ${bytes}바이트`
    + ` · **반영 ${met.length} · 미반영 ${rows.length - met.length}** · 제외 적용 ${ex}건`
    + `${pending.length ? ` · **발신 전 ${pending.length}건은 안 셌다**(아래 별도 줄)` : ''}`);
  // ★발신 전 — **세는 데서 빼되 목록에는 남긴다.** 안 보낸 것을 부채로 세면 요청 축이 거짓말을 한다.
  if (pending.length) {
    const dir = (r) => (r.expect === 'absent' ? '없어야' : '있어야');
    console.log(`  발신 전 등재 — **${pending.length}건** (\`sent\` 미기입 · 요약·부채 집계에서 제외 · **위생 검사는 그대로 받는다**)`
      + `\n     ↳ ${pending.map((r) => `${r.id}("${r.needle}" ${dir(r)} · 실측 ${r.effective})`).join(' · ')}`
      + `\n     ⚠️ \`sent\` 가 들어오면 **자동으로 본 집계에 합류한다** — 상태 전환에 사람 손이 안 든다`);
  }
  // ★★미반영을 **성격으로 갈라 찍는다**(지시 0030 조건 3). 뭉치면 **통보가 부채로 읽히고 재요청이 나간다**.
  console.log(`  성격 — 요청 ${kc['요청']} · 통보 ${kc['통보']} · **미분류(unknown) ${kc.unknown}**`
    + `  ▸ 미반영 내역: **요청 ${kc.미반영요청}** · 통보 ${kc.미반영통보}(안 와도 정상) · 미분류 ${kc.미반영unknown} — **부채인지는 아래 도착 축이 가른다**`);
  // ★★★그리고 `repliedAt` 로 한 번 더 가른다(지시 0032 조건 3ⓓ) — **회신 온 미반영은 부채가 아니다.**
  //   이 수 하나가 없어서 0014~0022 다섯 회차가 막혔다.
  console.log(`  도착 축 — 회신 옴 ${kc.회신옴}건`
    + `  ▸ **재임포트 대기 ${kc.재임포트대기}건**(회신 O · 산출물 X — 우리 차례가 아니다)`
    + ` · **무회신 부채 ${kc.무회신부채}건**(요청인데 답도 없다)`
    + `${wait.length ? `\n     ↳ 대기: ${wait.map((r) => `${r.id}(${r.repliedAt})`).join(', ')} — **재임포트는 사람 작업이다**` : ''}`);
  if (kc.unknown) console.log(`     ↳ 미분류: ${rows.filter((r) => !KINDS.includes(r.kind) || r.kind === 'unknown').map((r) => r.id).join(', ')}`
    + ` — **근거 없이 채우지 않는다**(채우면 이 축은 기록이 아니라 장식이다)`);
  //   빈상태 문구를 다시 세어 오판한다(「거를 게 없음」 ↔ 「거르는 코드가 죽음」이 같은 0).
  // ★2026-08-18(지시 0038 조건 4) — `RC1-b-2` 의 exclude 를 빼면서 **적용 대상이 0 이 됐다.**
  //   그러면 이 경고의 전제(「0 은 거를 게 없음인지 코드가 죽음인지 모른다」)가 **더는 안 맞는다** — 우리가 왜 0 인지 안다.
  //   ★그렇다고 끄지 않는다. `expectZero` 로 **면제하되 목록에 남긴다**(면제도 세어야 눈감기가 아니다).
  //   등재가 다시 exclude 를 가지면 그 순간 이 면제는 거짓이 되므로 **조건으로 건다.**
  { const declaredZero = REQUESTS.every((r) => !(r.exclude || []).length);
    const w = exclusionWarn('request-probe 제외', ex, { expectZero: declaredZero });
    console.log(`  ${formatExclusion(w)}${declaredZero ? ' · **선언된 0**(exclude 보유 등재 0 · 0038 조건 4)' : ''}`); }
  // ★`absent` 니들은 **앵커 없이는 증거가 아니다**(표 ㉓) — 개수를 같이 찍는다.
  // ★계측 경로를 출력에 적는다 — 「전역」과 「구간」은 다른 계측기다(지시 0034 조건 1).
  // ★등록 위생(지시 0034 조건 2) — 규율을 **등록 경로에** 건다. 흩어 두면 다음 종류가 또 샌다.
  // ★이름 목록을 **줘야** 위생 ⑥(당사자=이름 결합)이 돈다 — 안 주면 「미검사」로 찍힌다.
  //   ⚠️ `citation-deps` 를 부르면 **순환**이다(`comp-coverage-matrix` → `request-probe`) — 실측으로 멎었다.
  //   → 목록은 **잎 모듈** `_comp-names.mjs` 한 곳에 둔다.
  const hy = needleHygiene(REQUESTS, src, { names: demoNames(src) });
  console.log(`  등록 위생 — 규율 ${hy.rules}종(absent 앵커 · 짧은 니들 · present 선충족 · absent 선충족 · 당사자=이름 결합`
    + ` · **등록 시점 실측 기록 · present 사유**)`
    + `${hy.atRegExempt ? ` · ⑦⑧ 소급 면제 ${hy.atRegExempt}` : ''}`
    + `${hy.identityUnchecked ? ` · ⚠️**이름 목록 없어 ⑥ 미검사 ${hy.identityUnchecked}건**` : ''}`
    + `${hy.identityExempt ? ` · 면제 ${hy.identityExempt}(사유 등재)` : ''}`
    + `${hy.arrivedExempt ? ` · **도착 면제 ${hy.arrivedExempt}**(회신 온 등록은 ③⑤ 대상이 아니다 — 관측 창)` : ''}`
    + `${hy.guardExempt ? ` · **회귀 가드 ${hy.guardExempt}**(⑦ 선충족이 정답인 니들 · 사유 등재)` : ''}`
    + ` · 검사 대상 ${hy.checked}건 · **소급 제외 ${hy.grandfathered}건**(\`asOf\` < ${HYGIENE_SINCE})`
    + ` · **위반 ${hy.problems.length}**`);
  for (const p of hy.problems) console.log(`     ✗ ${p}`);
  console.log('     ↳ ⚠️`present` 선충족은 **현 스냅샷**으로 잰다 — `asOf` 시점 판본은 재임포트로 덮여 남아 있지 않다.');
  const scopedN = rows.filter((r) => r.meter === '구간').length;
  console.log(`  계측 경로 — **구간(앵커 아트보드 안) ${scopedN}** · 전역(앵커 없음) ${rows.length - scopedN}`
    + ` · 두 방식이 갈리는 항목 **${rows.filter((r) => r.scopedCount !== null && r.scopedCount !== r.count).length}**`
    + ` (앵커는 「있나」만 보고 니들은 문서 전역으로 세던 것을 0034 에서 갈랐다)`);
  // ★정본 밖 원천(incoming) — **파일이 다 있나 · 구 칸을 몇 개 가렸나**를 원천마다 찍는다(가린 것도 센다).
  for (const name of Object.keys(INCOMING_SOURCES)) {
    const s = loadSource(name);
    const own = rows.filter((r) => r.source === name);
    console.log(`  원천 \`${name}\` — \`${INCOMING_REL}/\` 파일 ${s.present ? s.files : '⛔부재'}/${s.files}`
      + ` · 니들 ${own.length}(반영 ${own.filter((r) => r.met).length})`
      + ` · copy 구 칸 가림 **${s.masked}**${s.present ? '' : ' · ⚠️원천이 없어 전부 「못 잼」 → 재임포트 대기로 센다'}`);
  }
  { const ex = rows.filter((r) => r.scopedExact !== undefined && r.scopedExact !== null);
    console.log(`  정확 수 축(scopedExact · 판 구간 수 == N) — 니들 **${ex.length}**`
      + `${ex.length ? `(${ex.map((r) => `${r.id}=${r.scopedExact}`).join(' · ')})` : ''} · 어긋남 **${ex.filter((r) => r.exactMiss).length}**`
      + ` · 나머지 ${rows.length - ex.length} 은 「> 0 / == 0」 만 본다(정확 수 미선언)`); }
  const ab = rows.filter((r) => r.expect === 'absent');
  const abNoAnchor = ab.filter((r) => !r.anchor);
  console.log(`  absent 니들 ${ab.length}건 · **앵커 보유 ${ab.length - abNoAnchor.length}**`
    + `${abNoAnchor.length ? ` · ⚑앵커 없음 ${abNoAnchor.map((r) => r.id).join(', ')}` : ' · 앵커 없음 0'}`
    + ` · 앵커 실패 ${rows.filter((r) => r.anchored === false).length}`);
  for (const r of rows) {
    const mark = r.met ? '✅' : '⬜';
    // ★판정에 쓴 수를 찍는다 — 옛 판은 **전역 `count`** 를 찍었는데 판정은 `effective`(구간) 로 했다.
    //   ★라벨이 내용과 다른 말을 하는 자리였다(실측 4 인데 판정은 1 로 났다).
    console.log(`  ${mark} ${r.id.padEnd(13)} ${r.what.padEnd(26)} "${r.needle}" ${r.expect === 'absent' ? '없어야' : '있어야'}`
      + ` · 실측 ${r.effective}(${r.meter})${r.meter === '구간' && r.count !== r.effective ? ` · 전역 ${r.count}` : ''}`
      + `${r.scopedExact !== undefined && r.scopedExact !== null ? ` · 정확 수 ${r.scopedExact}${r.exactMiss ? ` ⛔구간 ${r.scopedCount}` : ' ✔'}` : ''}`);
    if (!r.met && r.near) console.log(`       ↳ ${r.near}`);
    if (r.met && r.expect === 'absent' && r.count > 0) console.log(`       ↳ ${r.near}`);
  }
  console.log('\n※ **이 검사는 「시안이 도착했나」만 본다 — 「우리가 그렇게 그렸나」는 다른 축이다**(구현 착지).');
  console.log('※ 확인 문자열이 없는 요청은 **이 검사가 원리적으로 못 본다** — 새 요청에는 반드시 붙인다.');
  process.exit(0);   // 판정이 아니라 **재확인 신호**다 — 빨갛게 만들지 않는다
}
