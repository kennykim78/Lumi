/**
 * **컴프 재임포트** — ★**Claude Code 가 라이브에서 가져온다. 사람은 확인만 한다.**
 *   (2026-08-20 신설 · 지시 0062 조건 2 → **전제 정정** · 지시 0064 조건 3)
 *
 * ★**왜** — 재임포트는 지금까지 **사람 손의 절차**였다: 백업 뜨고 · 이름 바꾸고 · 바이트 적고 ·
 *   예측과 대조하고 · 니들 다시 재고 · 게이트 돌리고. **순서가 여섯이면 사람은 언젠가 하나를 뺀다**
 *   (`0059` 의 「해시 먼저」가 그렇게 샜다). ★**사람의 순서로 지키는 절차는 게이트로 옮긴다.**
 *
 * ⚠️⚠️ **1판의 전제가 틀렸다**(2026-08-20 · 사용자 정정 · 실측으로 뒤집혔다):
 *   1판은 「**사람은 파일만 놓는다**」였다. 그런데 **라이브 재임포트는 늘 Claude Code 가 해 왔고**,
 *   실제로 **가져올 수 있었다.** 그날 그 자리에서 이렇게 돌았다:
 *     ① `mcp__claude_design__list_files` → 라이브 `Yeona Redesign.dc.html` **437,246 B** · etag 확인
 *     ② `mcp__claude_design__read_file` **4창**(offset/limit · 256 KiB 캡) → 도구 결과가 디스크에 저장됨
 *     ③ 창을 이어 붙이고 **엔티티 되돌리기**(`&lt;`·`&gt;` → `&amp;` **마지막**)
 *     ④ ★**바이트가 라이브 값과 일치하는지 검증** — 안 맞으면 **쓰지 않는다**(`verifyAssembly`)
 *     ⑤ 그 파일을 이 도구에 넘긴다 → 백업·교체·회계·예측 대조·니들·게이트
 *   ★**「사람 몫」이라고 적어 둔 자리는 도구가 늘면 다시 확인한다** — 그 미확인이 재임포트를 며칠 묶었다.
 *
 * **사람이 하는 일** — ①이 가리키는 프로젝트가 맞는지 확인 · 결과를 읽는 것. **파일을 놓지 않아도 된다.**
 *
 * ⓐ 입력 — `_comp-import/` 의 **정본보다 새로 놓인 `.dc.html`**(인자 우선 · 없으면 자동 탐색).
 *    ★**없으면 조용히 성공하지 않는다** — `exit 1` + 「새 export 없음」. 이 회차 주제의 사촌이다
 *    (아무 일도 안 하고 초록이면 「했다」와 구별이 안 된다).
 * ⓑ 정본을 `live-Yeona-Redesign.<MMDD>-backup.dc.html` 로 **먼저** 뜬다(같은 이름이면 덮지 않고 접미 `-2`…).
 * ⓒ 회계 — 바이트·sha256 **전후** · 아트보드 수 · 텍스트 노드 수.
 * ⓓ **도착 전 예측과 대조** → **맞은 것 · 틀린 것 · 예상 밖 변화** 셋으로 가른다.
 * ⓔ 니들 **전후**(범위 = **미충족 ∪ 이번에 바뀐 장에 앵커** · 뺀 수도 찍는다)
 *    · `node --test`·`npm run qa` **전후**(`--no-verify` 로 끌 수 있다 · 끄면 그렇게 찍힌다).
 *    ⚠️ **1판은 「7자리」·「니들 7건」처럼 수를 박아 뒀다** — 2026-08-21 에 목록이 6줄인데 머리글은 7이었고,
 *      니들 범위를 `/^R4-/` **이름으로** 골라 **그 회차가 만든 `RC12-*` 가 표에서 통째로 빠졌다.**
 *      ★**수는 세서 적고, 범위는 이름이 아니라 성질로 고른다.**
 * ⓕ **되돌리기 한 줄**을 스스로 찍는다.
 *
 * ⚠️ **이 도구가 안 보는 것**: 그림·색·배치(텍스트 노드만) · 아트보드 **안**에서 어디가 바뀌었는지
 *   (장 단위로만 본다) · 예측 목록 **밖**의 의도(예측이 틀린 것과 예측을 안 한 것은 갈라 찍는다).
 *
 * ★★**`--incoming`**(2026-09-28 · `0309 §9-4 (b)`) — 라이브 `incoming/`(designer 가 정본 밖에 쓴 판 · 256 KiB 캡 때문)를
 *   `_comp-import/incoming/` 으로 받아들인다. ⚠️**가져오기 방식은 위와 같다** — 메인/에이전트가 ① `list_files` 로
 *   `incoming/*` 크기·etag 를 받아 **영수증** `_comp-import/incoming/_listing.json` 에 적고 ② `read_file` 창으로 받은 바이트를
 *   같은 폴더에 놓는다. 이 도구는 **놓인 것을 검증·회계**한다(크기·etag·sha256 · 판 수 · 교정 표 행 수 · **모르는 파일이면 터진다**).
 *   ★정본을 교체하지 않는다 — incoming 은 정본의 「새 export」가 아니다(`findNewExport` 가 디렉터리째 뺀다).
 *
 *   node tools/comp-reimport.mjs [새파일.dc.html] [--no-verify] [--dry]
 *   node tools/comp-reimport.mjs --incoming
 */
import { readFileSync, writeFileSync, copyFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, basename, isAbsolute } from 'node:path';
import { isMain } from './_is-main.mjs';
import { slice } from './comp-artboard-slice.mjs';
import { artboardIds, badgeIdentity } from './comp-mirror-diff.mjs';
// ★자리표시 정규화는 **한 곳에서 판다** — 여기 다시 적으면 그것이 사본이다(`0080 §2ⓑ`).
import { toTemplate } from './template-literal.mjs';
// ★정본 밖 도착분(`incoming/`)의 자리·등재·회계는 잎 모듈 한 곳(`0309 §9-4 (b)`).
import { INCOMING_REL, LISTING, incomingAudit, copyExceptions, exceptionStatus, rowTargetStatus, spanRowSummary, v1badgeRowSummary } from './_comp-incoming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const IMPORT_DIR = join(ROOT, '_comp-import');
export const CANON = 'live-Yeona-Redesign.dc.html';
/**
 * ★**등재된 정본 전부** — 서로의 「새 export」로 잡히면 안 되는 파일들(2026-09-06 · `0184` 조건 5).
 * ⚠️여기 없는 정본을 `_comp-import/` 에 놓으면 **교체 경로가 그것을 export 로 먹는다.**
 *   정본을 늘릴 때는 이 배열에 **먼저** 넣는다.
 */
export const KNOWN_CANONS = Object.freeze([CANON, 'live-Lumi-v2.dc.html']);

/* ★★**정본이 둘이 됐다**(2026-09-05 · 지시 `0182` 조건 5).
 *   `Lumi v2 구조.dc.html` 이 두 번째 디자인 정본으로 온다. ⇒ 이 도구가 **어느 정본을 볼지**를 받는다.
 *
 * ⚠️★**기본값은 손대지 않는다** — 인자를 안 주면 지금까지와 **바이트 동일하게** 돈다.
 *   그래서 기존 테스트(`comp-reimport.test.mjs`)와 `qa` 가 그대로 초록이다.
 *   ⇒ 「인자로 받게」는 **경로를 늘리는 것**이지 기존 경로를 바꾸는 것이 아니다.
 *
 * ⚠️`CANON` 은 export 라 밖에서 쓰인다(테스트가 읽는다) — 그 이름의 **뜻을 바꾸지 않고**
 *   내부 사용처만 `activeCanon()` 으로 돌린다. 둘이 갈라지지 않게 기본값은 한 곳(`CANON`)에서 온다. */
let CANON_ACTIVE = CANON;
/** 지금 이 실행이 보는 정본 파일 이름. 인자가 없으면 `CANON`. */
export function activeCanon() { return CANON_ACTIVE; }
/** `--canon=<파일명>` 을 반영한다. 파일명만 받는다(경로 주입 금지 — `_comp-import/` 안이어야 한다). */
export function setCanon(name) {
  if (!name) { CANON_ACTIVE = CANON; return CANON_ACTIVE; }
  const b = basename(String(name));
  if (b !== String(name)) throw new Error(`정본 이름에 경로를 넣지 마라: ${name}`);
  if (!b.endsWith('.dc.html')) throw new Error(`정본은 .dc.html 이어야 한다: ${b}`);
  CANON_ACTIVE = b;
  return CANON_ACTIVE;
}

const sha = (b) => createHash('sha256').update(b).digest('hex');
const mmdd = (d = new Date()) => `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

/**
 * ★**도착 전 예측 7자리**(`STATE` 「재임포트 예측 등록」 · 회신 원문 `design-requests.md §RC11`).
 * 각 항목은 **그 장 안에서** 문자열의 있고 없음으로 판정한다 — 「예측」이 검사 가능한 형태여야
 * 「맞았다」가 감상이 아니라 관측이 된다.
 */
export const PREDICTIONS = Object.freeze([
  /* ══ RC12 — 2026-08-21 등록(**도착 전**) · 회신 원문 `design-requests.md §RC12` ═══════════
   * ★**「대기 목록 전체로 예측한다」는 규율의 첫 실동**이다(`0064` 조건 3ⓓ → `0066` 조건 1ⓒ).
   *   직전 재임포트의 예상 밖 3장은 전부 **대기 중이던 회신**이었다 — 예측표가 「내가 방금 요청한 것」만
   *   덮었기 때문이다. 이번엔 **대기 전건**을 덮는다(`predictionCoverage` 가 그것을 센다). */
  { id: 'Q1', art: '14b', what: 'RC12 — 카드면 1/N 지목 → 판 전체 서술', retired: '2026-08-21 맞음',
    gone: ['이 중 한 명'], came: ['이 판은', '늦게 자는 사람이 많아요'] },
  { id: 'Q2', art: '14c', what: 'RC12 — 제목 + 부연(집계)', retired: '2026-08-21 맞음',
    gone: ['이 중 한 명', '누군지는'], came: ['이 판은', '늦게 자는 사람이 많아요', '다섯 중 셋이 자정을 넘겨요'] },
  { id: 'Q3', art: '14g', what: 'RC12 — 라벨·본문·부연·주석 4곳(가장 날카로운 자리)', retired: '2026-08-21 맞음',
    gone: ['이 모임에 한 명', '누군지는'],
    came: ['이 판의 성향', '늦게 자는', '사람이 많아요', '다섯 중 셋이', '자정을 넘겨요', '1/N 지목도 올리지 않음'] },
  /* ★`Q4` 는 **요청 밖**이었다 — 인용 축(`citation-deps`)이 「`14b` 를 고치면 `14e` 도 움직인다」로 예고했고
   *   **두 회차 연속 맞았다**(`P7` → `Q4`). ★예측표에 **우리가 요청하지 않은 자리**를 넣는 값이 여기 있다. */
  { id: 'Q4', art: '14e', what: 'RC12 — 요약 인용구 동기화(요청 밖이지만 인용 축이 예고한다)', retired: '2026-08-21 맞음',
    gone: ['이 중 한 명은 제일 늦게 자요'], came: ['이 판은 늦게 자는 사람이 많아요'] },
  /* ★`RC8-3` 은 **통보**(안 와도 정상)이고 **앵커가 없다** — 그래도 「도착할 수 있는 것」이라 예측에 넣는다.
   *   ⚠️ **이 예측은 다른 것들과 성질이 다르다**: 회신이 없으므로 **틀려도 결함이 아니다.**
   *   `conditional` 로 그 사실을 적어 둔다(안 적으면 다음 회차가 「예측이 틀렸다」로 읽는다). */
  { id: 'Q5', art: '1d', what: 'RC8-3 — 1d fold 리추얼 진입 카드(★통보 · 안 와도 정상)',
    conditional: '통보라 회신이 없다 — 안 오는 것이 정상이고, 틀려도 결함이 아니다',
    gone: [], came: ['카드 한 장 뽑기'] },
  /* ══ RC13 — 2026-08-22 등록(**도착 전** · 원문 `STATE.md` §RC13 확정) ═══════════════════════
   * ★★**이번엔 아트보드 수가 바뀐다 — 71 → 72**(`5b-2` 신규). 재임포트 2회 모두 71 불변이었으니
   *   **가장 굵은 예측 수치**다(조건 1ⓒ 가 그 수를 명시로 확인하라고 못박았다).
   * ⚠️ **정정 둘(버튼 위계 · `5b-2` 색)은 여기 안 넣는다** — 색·보더는 **텍스트 노드에 안 잡혀서**
   *   `gone`/`came` 문자열로는 **원리적으로 못 본다.** 따로 재고 그 사실을 적는다(아래 `RC13_STYLE`). */
  /* ★**전부 맞았다** — 다만 도구가 처음엔 `R3`·`R4` 를 「장부재」로 찍었다.
   *   원인은 도착이 아니라 **우리 문법**이었다(`ARTBOARD_ID_RE` 가 하이픈 id 를 못 봤다).
   *   ★**「없다」로 단정한 자리** — 문법을 넓히니 4/4 맞음이 됐다(보고 0077 §1). */
  { id: 'R1', art: '5a', what: 'RC13 ① 합류 폼 — 매운맛 동의 블록 신설', retired: '2026-08-22 맞음',
    gone: [], came: ['이 방은 매운맛 카드를 씁니다', '좋아요, 같이 할게요', '나는 빼 주세요'] },
  { id: 'R2', art: '5b', what: 'RC13 ② 진입점 행 — 참여 중 표시 신설', retired: '2026-08-22 맞음',
    gone: [], came: ['매운맛 카드 — 같이 하는 중', '언제든 나만 뺄 수 있어요'] },
  { id: 'R3', art: '5b-2', what: 'RC13 ③ ★**신규 프레임** — 빠져 있는 상태(아트보드 71 → 73)',
    retired: '2026-08-22 맞음 — ★단, 문법을 넓히고 나서야 보였다',
    gone: [], came: ['매운맛 카드 — 나는 빠져 있어요', '다시 참여할 수 있어요'] },
  { id: 'R4', art: '5b-2', what: 'RC13 ③ 캡션 — 대기 로스터 상태 명시', retired: '2026-08-22 맞음',
    gone: [], came: ['합류 완료 · 대기 로스터'] },
  /* ══ RC15 — 2026-08-25 등록(**도착 전** · 지시 0088 조건 1ⓐ 「예측 등록 먼저」) ═══════════
   *
   * ★**회신 요지**: 「늦게 자는」은 **채워 넣은 예시**였고 **우리가 만들 수 없는 입력**이었다.
   *   디자인이 **만들 수 있는 것**(오행)으로 바꿔 재업로드했다.
   *   ⇒ ★**「지어낸 자리를 컴프에 남겨 두면 다음 회차에 또 근거를 찾게 된다」**(디자인 문장 · `0088 §2`).
   *   `0083` 의 「**지어내지 말고 자리만 남긴다**」를 **반대편에서** 말한 것이다.
   *
   * ⚠️ **라벨은 유지**(「이 판의 성향」) — 바뀌는 것은 **본문·부연**이다. 그 구별을 예측에 담는다.
   * ⚠️ `14e` 는 **요청 밖**이지만 인용 축이 예고한다(`P7`·`Q4` 가 두 번 맞았다 — 같은 자리를 또 넣는다). */
  { id: 'S1', art: '14c', what: 'RC15 ① — 성향을 오행으로(만들 수 있는 입력)', retired: '2026-08-25 맞음',
    gone: ['늦게 자는 사람이 많아요', '다섯 중 셋이 자정을 넘겨요'],
    came: ['불 기운이 몰려 있어요', '다섯 중 셋이 화(火)예요'] },
  /* ⛔★**내 니들이 틀렸다 — 도착은 맞았다**(2026-08-25).
   *   `14g` 는 **낭독 모드라 본문을 두 줄로 나눈다**: 「불 기운이」 / 「몰려 있어요」.
   *   나는 **붙인 형태**를 니들로 썼다. ⚠️ 그런데 **직전 판 `Q3` 는 나눈 형태로 썼다**
   *   (`['이 판의 성향','늦게 자는','사람이 많아요',…]`) — ★**알던 것을 다음 판에서 잊었다.**
   *   ⇒ **사후에 니들을 고쳐 초록으로 만들지 않는다.** `틀림` 으로 은퇴시키고 사유를 남긴다 —
   *   ★**예측을 답 보고 고치면 예측표가 기록이 아니라 장식이 된다.** */
  { id: 'S2', art: '14g', what: 'RC15 ① — 낭독 모드 본문·부연(라벨 「이 판의 성향」은 유지)',
    retired: '2026-08-25 ⛔틀림 — ★도착은 맞았고 **내 니들이 줄바꿈을 무시했다**(`Q3` 는 옳게 썼다)',
    gone: ['늦게 자는', '자정을 넘겨요'],
    came: ['불 기운이 몰려 있어요', '화(火)예요'] },
  { id: 'S3', art: '14b', what: 'RC15 ① — 카드면 동기화', retired: '2026-08-25 맞음',
    gone: ['늦게 자는 사람이 많아요'], came: ['불 기운이 몰려 있어요'] },
  /* ★**요청 밖 예고가 세 번째로 맞았다**(`P7` → `Q4` → `S4`) — 인용 축(`citation-deps`)이
   *   「`14b`·`14c` 를 고치면 `14e` 도 움직인다」를 **세 회차 연속** 맞혔다. */
  { id: 'S4', art: '14e', what: 'RC15 ① ★요청 밖 — 요약 인용구 동기화(인용 축이 예고)',
    retired: '2026-08-25 맞음 — ★요청 밖 예고 **3연속**',
    gone: ['이 판은 늦게 자는 사람이 많아요'], came: ['이 판은 불 기운이 몰려 있어요'] },
  /* ══ RC16+RC17 — 2026-08-26 등록(**도착 전** · 지시 0094 조건 1 「예측 먼저」) ═══════════
   *
   * ★**두 회신이 한 판본으로 온다**(`STATE` §RC16 · §RC17). RC17 이 RC16 의 라벨 하나를 **다시 낮췄으므로**
   *   최종형으로 예측한다 — `드물게 나오는 구성`(RC16) 은 **중간 상태**이고 도착본은 `이번 판 구성`(RC17) 이어야 한다.
   *   ★**중간 상태를 예측에 적으면 「맞음」이 나와도 그건 도착을 못 본 것이다.**
   *
   * ⚠️ **니들은 「나눈 형태」로 쓴다** — `S2` 에서 **붙인 형태**를 써서 도착을 못 봤다(`0089 §1-d`).
   *   `checkPredictions` 는 아트보드 텍스트를 개행으로 이어 놓고 `includes` 한다 →
   *   **노드 경계를 넘는 니들은 원리적으로 안 걸린다.** 이번 회차 조건 2 가 바로 그 축이다.
   *   그래서 `부를 이름 (2번째 사람)` 은 **`부를 이름` / `(2번째 사람)` 두 조각**으로 적는다
   *   (현행 `5a` 가 이미 `부를 이름` / `(선택)` 로 나눠 그린다 — **형태 지식은 이미 있다**).
   */
  { id: 'T1', art: '5a', what: 'RC16 ① — 합류 방식 2분할 세그먼트(앞 단계는 안 늘어난다)',
    gone: [], came: ['코드로 들어가기', '각자 자기 기기에서', '이 기기를 돌려 쓰기', '한자리에 같이 있어요'] },
  /* ★**아트보드 수가 두 번째로 움직인다 — 73 → 74**(`5b-2` 때가 첫 번째). 조건 1ⓐ 가 **명시로 확인**하라고 못박았다.
   *   `gone: ['참여 코드']` 는 **신규 장이라 before 가 없다** — 「코드 필드가 사라진다」를
   *   **도착본에 그 문자열이 없다**로 재는 것이고, 그것이 이 자리에서 할 수 있는 유일한 관측이다. */
  { id: 'T2', art: '5a-2', what: 'RC16 ① ★**신규 프레임**(아트보드 73 → 74) — 이 기기를 돌려 쓰기 · 5문구',
    gone: ['참여 코드'],
    came: ['한 사람씩 돌아가며 넣어요', '넣은 값은 다음 사람에게 안 보여요',
      '이 기기에만 남고, 판이 끝나면 지워져요', '부를 이름', '(2번째 사람)', '다음 사람에게 넘기기'] },
  { id: 'T3', art: '5a-2', what: 'RC16 ① — 매운맛 고지는 **두 방식 모두에** 유지',
    gone: [], came: ['이 방은 매운맛 카드를 씁니다', '좋아요, 같이 할게요', '나는 빼 주세요'] },
  { id: 'T4', art: '14h', what: 'RC16 ② — 방 코드 6자리 통일(입력 필드는 원래 6자리였다)',
    gone: ['4B2K'], came: ['482619'] },
  /* ⚠️ `이 판은 불 기운이 몰려 있어요` 는 **현행 `14e` 에 이미 있다** — 이 니들은 **도착 전부터 초록**이고
   *   「유지 확인용」이다(`0033` 의 「도착을 못 보는 초록」과 같은 성질이라 **적어 둔다**).
   *   판정을 가르는 것은 **라벨 둘과 둘째 본문**이다. */
  { id: 'T5', art: '14e', what: 'RC16 ③ + RC17 — 하이라이트 2쌍(라벨은 RC17 최종형 `이번 판 구성`)',
    gone: ['가장 웃었던 카드', '드물게 나온 결과', '잘 들어주는 사람이 많은 날'],
    came: ['이 판을 고른 성향', '이 판은 불 기운이 몰려 있어요', '이번 판 구성', '다섯이 다 다른 걸 골랐어요'] },
  /* ⚠️ 주석은 **굵기 span 으로 쪼개진다**(현행 `14d` 주석이 `확률 말투` 를 별도 노드로 뽑아 놨다).
   *   그래서 니들을 **짧은 조각**으로만 쓴다 — 길게 쓰면 도착해도 못 본다. */
  { id: 'T6', art: '14e', what: 'RC16 ③ — 주석에 **근거 제약** 명시(판 구성·카드 종류·인원·열린 시각만 · 행동 계측 미사용)',
    gone: [], came: ['열린 시각', '카드 종류'] },
  { id: 'T7', art: '14d', what: 'RC17 — 칩 `이번 판 구성` · 부연에서 확률 말투 제거',
    gone: ['드물게 나오는 조합', '이런 판은 12번 중 1번'],
    came: ['이번 판 구성', '나무 기운이 4명이에요'] },
  /* ★★**주석이 뒤집힌다** — 원래 「희귀함은 "12번 중 1번" 같은 확률 말투로만」이라
   *   **다음 사람이 그 문구를 다시 그릴 근거**였다. 지금은 「빈도·확률·모집단 표현 금지」로 반대편에 선다.
   *   ★**문구를 고치고 그것을 정당화하던 주석을 남겨 두면, 다음 사람이 그 주석을 근거로 되돌린다.** */
  { id: 'T8', art: '14d', what: 'RC17 ★**주석 뒤집힘** — 확률 말투 허용 → 빈도·확률·모집단 표현 금지',
    gone: ['확률 말투'], came: ['모집단'] },
  /* ══ 직전 회차(2026-08-20)에 **맞음으로 닫힌** 예측 — 지우지 않는다 ═══════════════════════
   * ★**이력이다.** 지우면 「예측이 맞았다」가 사라지고 다음 회차가 같은 자리를 다시 예측한다.
   *   ⚠️ `retired` 인 항목은 **이번 대조에서 뺀다**(이미 도착한 것을 매번 다시 재지 않는다). */
  { id: 'P1', art: '14b', what: '지목어 삭제 + 익명구', retired: '2026-08-20 맞음',
    gone: ['민수님이'], came: ['이 중 한 명은'] },
  { id: 'P2', art: '14b', what: '크로스페이드 250ms → 180ms', retired: '2026-08-20 맞음',
    gone: ['250ms 크로스페이드'], came: ['180ms 크로스페이드'] },
  { id: 'P3', art: '14c', what: '제목·부연·Echo 3곳', retired: '2026-08-20 맞음',
    gone: ['한 명만 반박해 봐요', '새벽 2시'], came: ['이 중 한 명은', '누군지는', '이건 좀 뜻밖이었죠?'] },
  { id: 'P4', art: '14g', what: '라벨·부연·주석 3곳', retired: '2026-08-20 맞음',
    gone: ['새벽 2시 넘어 자는 날이'], came: ['이 모임에 한 명', '누군지는'] },
  { id: 'P5', art: '14a', what: 'spicy 게이트 카드 신설', retired: '2026-08-20 맞음',
    gone: [], came: ['친한 친구끼리만 열어요', '오늘은 넘길게요', '우리 그런 사이예요'] },
  { id: 'P6', art: '14a', what: 'L7 어휘 3곳', retired: '2026-08-20 맞음',
    gone: ['한 장 뒤집기'], came: ['하나 열기', '3개 남았어요', '남은 개수'] },
  { id: 'P7', art: '14e', what: '★요청 밖 — 인용구 동기화', retired: '2026-08-20 맞음',
    gone: ['민수님이 제일 늦게 자요'], came: ['이 중 한 명은 제일 늦게 자요'] },
]);

/** 이번 도착에서 **대조할** 예측 — `retired` 는 뺀다(이미 도착한 것을 다시 재지 않는다 · 이력은 남긴다). */
/**
 * ★★**예측은 정본별이다**(2026-09-17 · `0256` 재임포트가 드러냈다).
 *
 * ⚠️실물: `--canon=live-Lumi-v2.dc.html` 로 돌렸더니 **맞음 0 · 틀림 9** 가 나왔고, 아홉 줄이 전부
 *   「`1d`·`5a`·`14d` … 가 새 스냅샷에 **없다**」였다. ★그 아트보드들은 **Yeona 정본의 것**이다 —
 *   v2 정본에 없는 것이 **당연하다**. `PREDICTIONS` 가 정본을 안 가려서 **다른 정본의 예측을 대고 틀렸다고 찍은 것**이다.
 *   ⇒ ★**틀린 것은 디자인도 도착도 아니고 자의 범위였다.** ⛔자를 넓히지 않는다 —
 *   **대상 밖을 대상 밖이라고 적고 그 수를 찍는다**(`checkPredictions` 는 그대로 · 판정 규칙 무접촉).
 * ⚠️기본값은 **Yeona**다 — 옛 항목 전부가 그 정본의 것이라 `canon` 을 안 적은 항목의 뜻이 안 바뀐다.
 */
export const predictionCanon = (p) => p.canon || CANON;
/** 활성 = 은퇴 안 했고 **이번 정본의 것**. ⛔거른 수는 호출부가 찍는다(「없다」와 「걸러졌다」를 가른다). */
export const activePredictions = (preds = PREDICTIONS, canon = activeCanon()) => preds
  .filter((p) => !p.retired && predictionCanon(p) === canon);
/** 은퇴가 아니라 **정본이 달라서** 빠진 것 — 세어 찍으려고 따로 센다. */
export const offCanonPredictions = (preds = PREDICTIONS, canon = activeCanon()) => preds
  .filter((p) => !p.retired && predictionCanon(p) !== canon);

/**
 * ★**예측표가 원리적으로 못 보는 자리**(2026-08-22 신설 · 지시 0076 조건 1ⓑ 의 「정정 2」).
 *
 * `PREDICTIONS` 는 `gone`/`came` **텍스트 노드**로만 판정한다. 그런데 RC13 정정 둘은
 * **보더 굵기·색·텍스트 색**이라 **텍스트 노드에 안 잡힌다** — 예측표에 넣으면 **영원히 「틀림」**이다
 * (`R4-B1` 계열에서 네 번 겪은 「니들이 대상을 못 겨눈다」의 스타일 판본).
 *
 * ⇒ **다른 자로 잰다.** 원시 마크업에서 **값의 등장 횟수**를 세고 **예상과 나란히** 낸다.
 * ⚠️ **이 검사가 안 보는 것**: 그 값이 **어느 요소**에 붙었는지는 안 본다(구간·선택자 없음).
 *   「`#C9843F` 가 N회 있다」까지고 「버튼 보더에 있다」는 **사람이 확인**한다.
 */
/* ★★**기대값은 그 도착의 것이다 — 다음 도착의 델타에 대고 찍으면 안 된다**
 *   (2026-08-26 · 지시 `0096` 조건 4ⓒ · 감독 판정 · `0095 §A-4` 가 연 자리).
 *
 * 넷은 전부 **RC13(2026-08-22) 도착 때의 기대**다. 그런데 도구는 그것을 **매 도착의 델타**에
 * 대고 판정했다. RC16(2026-08-26)에서 `S1`(+2)·`S2`(+5)·`S4`(+1) 이 **✔ 로 찍혔는데
 * 그건 우연이다** — RC16 은 버튼 위계를 손댄 도착이 아니라 `5a-2` 가 새로 생겨 같은 토큰이
 * 따라 늘었을 뿐이다. ★**세 개의 ✔ 가 우연이었다는 사실을 지우지 않고 여기 남긴다.**
 *
 * ⇒ **`retired` 를 단다.** 은퇴한 행은 **횟수만 찍고 판정(✔/⬜)을 안 낸다.**
 *   ★그리고 「이번 도착의 기대」 칸(`expect`)이 **비면 ✔ 를 못 찍는다** — 새 도착에 기대를
 *   달고 싶으면 **그 회차에 적어 넣어야** 한다. 안 적으면 판정이 아니라 **관측**으로만 남는다.
 */
export const RC13_STYLE = Object.freeze([
  { id: 'S1', what: '버튼 위계 — 보더 1.5px `#C9843F` 통일', find: '1.5px solid #C9843F',
    retired: '2026-08-26 — RC13 도착 때의 기대다(당시 「증가」 충족). 이후 델타에 대고 찍지 않는다' },
  { id: 'S2', what: '버튼 위계 — 텍스트 `#8A5A34` 통일', find: '#8A5A34',
    retired: '2026-08-26 — RC13 도착 때의 기대다. RC16 의 +5 는 `5a-2` 가 생겨 따라 는 것이지 성취가 아니다' },
  { id: 'S3', what: '`5b-2` 점 색 — `#C9843F` → `#C4BFB6`', find: '#C4BFB6',
    retired: '2026-08-26 — RC13 도착 때의 기대다. RC16 에서는 ±0 이었고 그것도 판정 대상이 아니다' },
  { id: 'S4', what: '`5b-2` 보더 — `#EFDCC2` → `#ECE8E1`', find: '#EFDCC2',
    retired: '2026-08-26 — RC13 도착 때의 기대다. 이후 델타에 대고 찍지 않는다' },
]);

/**
 * 스타일 정정 대조 — 전후 등장 횟수. **판정하지 않는다**(사람이 읽는다).
 *
 * ★`verdict`: `'맞음'`·`'미충족'`(기대가 있을 때만) · `'은퇴'`(옛 도착의 기대) ·
 *   `'기대없음'`(이번 도착에 기대를 안 적었다 — **관측만**).
 *   ⚠️ **은퇴·기대없음에는 ✔ 를 안 준다** — 우연한 증감이 성취로 읽히던 자리다.
 */
export function checkStyle(beforeSrc, afterSrc, rows = RC13_STYLE) {
  const count = (h, n) => { let c = 0, i = h.indexOf(n); while (i >= 0) { c += 1; i = h.indexOf(n, i + n.length); } return c; };
  return rows.map((r) => {
    const b = count(beforeSrc, r.find), a = count(afterSrc, r.find);
    const moved = a !== b ? (a > b ? '증가' : '감소') : '변화 없음';
    const verdict = r.retired ? '은퇴'
      : (!r.expect ? '기대없음' : (r.expect.includes(moved) ? '맞음' : '미충족'));
    return { ...r, before: b, after: a, delta: a - b, moved, verdict };
  });
}

/**
 * ★**조립본 검증 — 바이트가 라이브 값과 다르면 쓰지 않는다**(2026-08-20 · 지시 0064 조건 3ⓑ).
 *
 * 창을 이어 붙이는 일은 「문자열을 구조로 해석하는 코드」다 — 래퍼 한 줄·엔티티 하나·끝 개행 하나가
 * 어긋나면 **결과는 나오고 바이트만 틀린다.** ★이 검증이 실제로 그 자리에서 일했다:
 * 「개행 없이」 437,245 · 「끝 개행 하나」 **437,246** → 뒤를 골랐다.
 *
 * @param {string} text 조립본
 * @param {number} expectBytes 라이브가 말한 바이트(`list_files` 의 `size`)
 * @param {number} [expectLines] 라이브가 말한 줄수(`read_file` 의 `total_lines`)
 * @returns {{ok:boolean, bytes:number, lines:number, why?:string}}
 */
export function verifyAssembly(text, expectBytes, expectLines = null) {
  const bytes = Buffer.byteLength(text, 'utf8');
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  if (bytes !== expectBytes) {
    return { ok: false, bytes, lines, why: `바이트 불일치 — 조립 ${bytes.toLocaleString('en-US')} ≠ 라이브 ${expectBytes.toLocaleString('en-US')}` };
  }
  if (expectLines !== null && lines !== expectLines) {
    return { ok: false, bytes, lines, why: `줄수 불일치 — 조립 ${lines} ≠ 라이브 ${expectLines}` };
  }
  return { ok: true, bytes, lines };
}

/** MCP 창의 엔티티 되돌리기 — ★`&amp;` 를 **마지막에** 푼다(먼저 풀면 `&amp;lt;` 가 `<` 로 잘못 접힌다). */
export const decodeEntities = (s) => String(s)
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** 스냅샷 한 판본의 회계 — 아트보드별 텍스트를 들고 있어야 「예상 밖 변화」를 셀 수 있다. */
export function measure(src) {
  const ids = artboardIds(src);
  const byArt = new Map();
  let nodes = 0;
  for (const id of ids) {
    const s = slice(src, id);
    if (!s) continue;
    const lines = s.lines.filter((l) => l !== id);
    nodes += lines.length;
    byArt.set(id, lines.join('\n'));
  }
  /* ★**측정에 항등 결과를 실어 보낸다**(2026-08-22 · 조건 3ⓓ) — 「없다」를 말하려는 쪽이
   *   **자기 잣대가 온전한지** 물어볼 수 있어야 한다. 안 실으면 `checkPredictions` 가
   *   부재를 **단정**할 수밖에 없고, 그게 `0077` 의 오답이었다. */
  return {
    bytes: Buffer.byteLength(src, 'utf8'), sha: sha(src), arts: ids.length, nodes, byArt,
    identity: badgeIdentity(src),
  };
}

/** 예측 판정 — `맞음` | `틀림`(사유와 함께) . 그 장이 아예 없으면 `장부재`. */
export function checkPredictions(before, after, preds = PREDICTIONS) {
  return preds.map((p) => {
    const b = before.byArt.get(p.art);
    const a = after.byArt.get(p.art);
    /* ★★**「없다」로 단정하지 않는다**(2026-08-22 · 지시 0078 조건 3 · `0077` 실물).
     *
     * 앞 판은 여기서 `장부재` + 「**새 스냅샷에 없다**」를 냈다. **`5b-2` 는 있었다** —
     * 없던 것은 그 장이 아니라 **우리 문법**이었다(하이픈을 못 물었다).
     * 같은 판에서 항등 검사는 **span id 73 ↔ 문법 71** 로 두 수가 다르다고 말했고, **그쪽이 옳았다.**
     *
     * ⇒ **문법이 스스로를 못 믿는 상황이면 「미판정」이다.** 판정을 세 갈래로 연다:
     *   `장부재`(항등이 맞는데 그 장이 없다 — **정말 없다**) ·
     *   `미판정`(항등이 갈렸다 — **문법이 못 본 것일 수 있다**) · 그 외.
     * ★**모르면 모른다고 답한다.** 「없다」는 **잣대가 온전할 때만** 할 수 있는 말이다. */
    if (a === undefined) {
      const id = after.identity;
      if (id && id.ok === false) {
        return {
          ...p,
          verdict: '미판정',
          detail: `\`${p.art}\` 를 **못 찾았다** — 그런데 배지 ${id.spanIds} ↔ 문법 ${id.matched} 로 `
            + `**두 수가 갈렸다**. 문법이 못 본 것일 수 있으므로 「없다」로 단정하지 않는다`,
        };
      }
      return { ...p, verdict: '장부재', detail: `\`${p.art}\` 가 새 스냅샷에 없다(항등 검사 통과 — 문법 탓이 아니다)` };
    }
    /* ★★**틀은 틀로 대조한다**(2026-08-24 · 지시 0082 조건 1ⓒ).
     *
     * `14c`·`14g`·`14a` 의 니들 중 넷은 **값이 아니라 틀**이다(「다섯 중 셋이 자정을 넘겨요」·
     * 「3개 남았어요」). 디자인이 같은 자리에 **다른 수**를 그려 보내면 — 예: 「넷 중 둘이」 —
     * 리터럴 비교는 **「안 생겼다」**고 말한다. ★**틀이 지켜졌는데 틀렸다고 말하는 것**이다.
     * ⇒ 리터럴로 못 찾으면 **자리표시로 정규화해서 한 번 더** 본다. 그때 맞으면 **맞음(값 이동)**.
     *
     * ⚠️ **값 이동을 조용히 넘기지 않는다** — `shifted` 로 **세어서** 돌려준다.
     *   틀이 같아도 **수가 달라진 것은 사실**이고, 그 사실이 보고에 남아야 한다. */
    const inTemplate = (s) => {
      const want = toTemplate(s);
      return a.split('\n').some((l) => toTemplate(l.trim()) === want);
    };
    const missGone = p.gone.filter((s) => a.includes(s));
    const rawMissCame = p.came.filter((s) => !a.includes(s));
    const shifted = rawMissCame.filter((s) => inTemplate(s));
    const missCame = rawMissCame.filter((s) => !inTemplate(s));
    // ★「원래 없던 것이 여전히 없다」를 「사라졌다」로 세지 않는다 — 그건 관측이 아니다.
    const neverThere = p.gone.filter((s) => b !== undefined && !b.includes(s));
    const verdict = (missGone.length || missCame.length) ? '틀림' : '맞음';
    const detail = [
      missGone.length ? `안 사라진 것: ${missGone.join(' · ')}` : '',
      missCame.length ? `안 생긴 것: ${missCame.join(' · ')}` : '',
      neverThere.length ? `⚠️ 원래도 없던 것(판정 근거 약함): ${neverThere.join(' · ')}` : '',
      // ★**틀은 맞고 값만 움직인 것** — 판정은 「맞음」이지만 **사실은 남긴다**(조용히 넘기지 않는다).
      shifted.length ? `★틀은 같고 **값이 바뀐 것** ${shifted.length}: ${shifted.join(' · ')}` : '',
    ].filter(Boolean).join(' / ');
    return { ...p, verdict, detail, shifted };
  });
}

/** ★예측 목록 **밖**에서 바뀐 장 — 「예측이 틀린 것」과 「예측을 안 한 것」은 다르다. */
export function unexpectedChanges(before, after, preds = PREDICTIONS) {
  const predicted = new Set(preds.map((p) => p.art));
  const out = { changed: [], added: [], removed: [] };
  for (const [id, txt] of after.byArt) {
    if (!before.byArt.has(id)) { out.added.push(id); continue; }
    if (before.byArt.get(id) !== txt && !predicted.has(id)) out.changed.push(id);
  }
  for (const id of before.byArt.keys()) if (!after.byArt.has(id)) out.removed.push(id);
  return out;
}

/**
 * ★**예측표는 「내가 방금 요청한 것」이 아니라 「도착할 수 있는 것 전부」여야 한다**
 *   (2026-08-20 · 지시 0064 조건 3ⓓ · 실측이 시켰다).
 *
 * 2026-08-20 재임포트에서 **예상 밖 3장**(`13a`·`13f`·`3c`)이 나왔다. 셋 다 **§RC10 ①②③·RC8-1** 의
 * 산출물 — 즉 **재임포트 대기 목록에 있던 것**이었다. 내 예측표는 **직전 회신(R4)만** 덮고 있었다.
 * → **대기 목록의 모든 앵커가 예측표에 있는지** 기계가 본다. 없으면 「예측 미등재」로 찍는다.
 *
 * ⚠️ 이 검사는 **앵커(아트보드)** 단위다 — 「그 장이 바뀔 것」까지만 말하고 **무엇이 바뀔지는 모른다.**
 */
export async function predictionCoverage(preds = PREDICTIONS) {
  const rp = await import('./request-probe.mjs');
  const live = existsSync(join(IMPORT_DIR, activeCanon())) ? readFileSync(join(IMPORT_DIR, activeCanon()), 'utf8') : '';
  /* ★**「대기」가 아니라 「미반영 전건」을 덮는다**(2026-08-21 · 지시 0066 조건 1ⓒ).
   *   1판은 `awaitingReimport`(= 회신 온 것)만 봤다. 그러면 **회신 없는 미반영**(`RC8-3` 통보)이
   *   예측 밖에 남는다 — 그것도 **도착할 수 있는 것**이다. ★**「도착할 수 있는 것 전부」에는
   *   답을 안 준 것도 들어간다**(안 온다고 정해진 게 아니다). */
  /* ★★2026-09-28(0309 §9-4 (a)) — **원천 행(`source` · incoming)은 이 정본의 도착이 아니다.**
   *   그 행은 정본 교체로 뒤집히지 않고 `--incoming` 가져오기로 뒤집힌다 ⇒ 정본 예측표로 덮으라고 요구하면
   *   **덮을 수 없는 것을 미등재로 센다.** 빼고 **센다**(`offSource`). */
  const all = rp.activeOf(rp.probe(live)).filter((r) => !r.met);
  const waiting = all.filter((r) => !r.source);
  const offSource = all.length - waiting.length;
  const covered = new Set(preds.map((p) => p.art));
  const rows = waiting.map((r) => {
    const m = String(r.anchor || '').match(/id="([^"]+)"/);
    const art = m ? m[1] : null;
    if (art) return { id: r.id, art, covered: covered.has(art), by: '앵커' };
    /* ★**앵커 없는 등록은 니들 문자열로 잇는다** — 앵커가 없다고 예측 밖에 두면
     *   「원리적으로 못 덮는 것」과 「안 덮은 것」이 같아진다(`RC8-3` 이 그 실물). */
    const p = preds.find((x) => x.came.some((s) => s === r.needle) || x.gone.some((s) => s === r.needle));
    return { id: r.id, art: p ? p.art : null, covered: !!p, by: p ? '니들 문자열' : '—' };
  });
  return { waiting: rows.length, missing: rows.filter((r) => !r.covered), rows, offSource };
}

/**
 * 재임포트 전후로 나란히 들 니들.
 *
 * ★★**1판은 `/^R4-/` 로 골랐다 — 이름으로 고른 것이고, 그래서 좁았다.**
 *   실측(2026-08-21): 이 회차가 만든 `RC12-1·2·3` 이 **전후 표에 아예 안 나왔다.**
 *   재임포트가 겨눈 바로 그 니들들이 **보이지 않는 채로** 「니들 전후」가 초록으로 찍혔다.
 *   같은 실행에서 머리글은 **「니들 7건」으로 하드코딩**돼 있었고 실제 목록은 **6줄**이었다 —
 *   ★**수를 세지 않고 적으면 목록이 줄어도 머리글은 그대로다.**
 *
 * → **이름이 아니라 성질로 고른다**: ⓐ **아직 안 충족**(unmet)이거나 ⓑ **이번에 바뀐 장에 앵커**를 둔 것.
 *   둘 다 아니면 이번 도착이 **뒤집을 수 없는** 니들이다(그래도 **몇 개를 왜 뺐는지 센다**).
 *
 * @param {string} src 컴프 원문
 * @param {Set<string>|null} touched 이번 도착에서 텍스트가 바뀐 아트보드 id (없으면 unmet 만)
 */
export async function needleSnapshot(src, touched = null) {
  const rp = await import('./request-probe.mjs');
  const rows = rp.probe(src);
  const artOf = (r) => (String(r.anchor || '').match(/id="([^"]+)"/) || [null, null])[1];
  const kept = [], skipped = [];
  for (const r of rows) {
    // ★원천 행(incoming)은 이 정본 본문으로 안 뒤집힌다 — 빼고 센다(0309 §9-4 (a)).
    if (r.source) { skipped.push(r.id); continue; }
    const art = artOf(r);
    const why = !r.met ? '미충족' : (touched && art && touched.has(art) ? '바뀐 장' : null);
    if (why) kept.push({ id: r.id, needle: r.needle, expect: r.expect, effective: r.effective, met: r.met, art, why });
    else skipped.push(r.id);
  }
  kept.sort((a, b) => a.id.localeCompare(b.id));
  return Object.assign(kept, { skipped });
}

/**
 * ⓐ 새 export 찾기 — 정본·백업·옛 사본이 아닌 `.dc.html`.
 *
 * ⚠️ **1판은 「정본이 아니고 `-backup` 이 아니면 새 export」로 봤다.** 실측에서 바로 걸렸다:
 *   `Yeona Redesign.dc.html`(2026-07-08 · 132KB 옛 로컬 사본)과 `prev-live-baseline.dc.html`(07-09)이
 *   **새 export 후보 2개**로 잡혀 「사람이 정해라」로 멈췄다. **새 것이 하나도 없는데** 그렇게 말한 것이다.
 * → ★**「새」의 뜻을 이름이 아니라 시계로 정한다** — **정본보다 나중에 놓인 것**만 후보다.
 *   그리고 **뺀 것을 목록으로 찍는다**(제외는 세고 적는다 · 안 그러면 「없다」와 「걸러졌다」가 같아진다).
 */
export function findNewExport(arg) {
  if (arg) {
    // ⚠️ **절대 경로를 `join(ROOT, …)` 하면 안 된다** — 윈도에서 `C:\a` + `C:\b` 가 되어
    //   「지정한 파일이 없다」로 죽는다(자기 검사가 그 자리에서 잡았다).
    const p = isAbsolute(arg) ? normalize(arg)
      : (arg.includes('/') || arg.includes('\\') ? normalize(join(ROOT, arg)) : join(IMPORT_DIR, arg));
    if (!existsSync(p)) throw new Error(`지정한 파일이 없다: ${arg}`);
    return { path: p, skipped: [{ f: '(인자 지정)', why: '자동 탐색을 건너뛰었다' }] };
  }
  if (!existsSync(IMPORT_DIR)) return { path: null, skipped: [] };
  const canonMtime = existsSync(join(IMPORT_DIR, activeCanon())) ? statSync(join(IMPORT_DIR, activeCanon())).mtimeMs : 0;
  const skipped = [], cands = [];
  for (const f of readdirSync(IMPORT_DIR)) {
    /* ★★2026-09-28(`0309 §9-4 (b)`) — **`incoming/` 은 export 가 아니다.** 정본 밖 도착분이고 `--incoming` 이 받는다.
     *   지금은 디렉터리라 `.dc.html` 거르개에 우연히 걸리지 않을 뿐이다 — **우연으로 막힌 자리는 이름으로 막는다**
     *   (`0184` 사고: 정본이 「나중에 놓였다」는 이유로 다른 정본을 덮었다). 빼고 **사유를 적는다**. */
    if (f === INCOMING_REL.split('/').pop()) { skipped.push({ f: `${f}/`, why: 'incoming 디렉터리 — 정본 밖 도착분(`--incoming` 몫 · 새 export 아님)' }); continue; }
    if (!f.endsWith('.dc.html') || f === activeCanon()) continue;
    /* ★★2026-09-06(회차 `0184` 조건 5) — **정본이 둘이 됐다.** 두 번째 정본
     *   (`live-Lumi-v2.dc.html`)을 같은 폴더에 놓자, 첫 정본보다 **나중에 놓였다는 이유로**
     *   그것이 첫 정본의 「새 export」로 뽑혔다. 그대로 두면 교체 경로가
     *   **Yeona 정본을 v2 내용으로 덮는다**(실측: 그 사고가 이 회차에 실제로 났고 되돌렸다).
     *   ⇒ ★**정본은 서로의 export 가 아니다.** 등재된 정본은 후보에서 뺀다(세고 적는다). */
    if (KNOWN_CANONS.includes(f)) { skipped.push({ f, why: '다른 정본(서로의 export 가 아니다)' }); continue; }
    if (/-backup/.test(f)) { skipped.push({ f, why: '백업' }); continue; }
    if (/^prev-|baseline/i.test(f)) { skipped.push({ f, why: '옛 기준 사본' }); continue; }
    const m = statSync(join(IMPORT_DIR, f)).mtimeMs;
    if (m <= canonMtime) { skipped.push({ f, why: `정본보다 오래됐다(${new Date(m).toISOString().slice(0, 10)})` }); continue; }
    cands.push(f);
  }
  if (cands.length === 0) return { path: null, skipped };
  if (cands.length > 1) throw new Error(`새 export 후보가 ${cands.length}개다(${cands.join(', ')}) — 어느 것인지 사람이 정해라`);
  return { path: join(IMPORT_DIR, cands[0]), skipped };
}

/**
 * ⓑ 백업 이름 — 같은 이름이 있으면 **덮지 않고** 접미를 붙인다.
 * ★**이름은 지금 교체하는 정본에서 나온다**(2026-09-06 · `0184`). 전에는 `live-Yeona-Redesign` 이
 *   **박혀 있었다** — `--canon=live-Lumi-v2.dc.html` 로 교체하면 **v2 내용이 Yeona 이름의 백업**으로
 *   남는다(다음 사람이 그 파일을 Yeona 옛 판으로 읽는다). 정본이 둘이 된 순간 생긴 자리다.
 */
export function backupName(dir = IMPORT_DIR, day = mmdd(), canon = activeCanon()) {
  const stem = canon.replace(/\.dc\.html$/, '');
  const base = `${stem}.${day}-backup.dc.html`;
  if (!existsSync(join(dir, base))) return base;
  for (let i = 2; i < 100; i += 1) {
    const n = `${stem}.${day}-backup-${i}.dc.html`;
    if (!existsSync(join(dir, n))) return n;
  }
  throw new Error('백업 이름 후보를 다 썼다 — 사람이 정리해라');
}

const runQuiet = (cmd) => {
  try { return { ok: true, out: execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 }) }; }
  catch (e) { return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` }; }
};
const gateLine = (out) => {
  const t = out.match(/^ℹ\s+(?:tests|pass|fail)\s+\d+\s*$/gm) || [];
  const q = out.match(/^\d+ PASS · \d+ FAIL · \d+ WARN · \d+ SKIP$/m) || [];
  return [...t, ...q].join(' · ') || '(요약 줄 없음)';
};

/**
 * 니들 전후 표 — **줄을 만들고, 수는 그 줄에서 센다**(2026-08-21 · 지시 0068 조건 3ⓐ).
 *
 * ★★실사고: 머리글은 **「니들 7건」**인데 목록은 **6줄**이었다 — 수를 박아 뒀고 아무도 안 셌다.
 *   ⇒ 머리글이 목록을 **참조**하게 만들면 어긋날 자리 자체가 없어진다.
 *   그리고 **항등을 단언으로 남긴다** — 줄을 만드는 경로가 나중에 늘어도 여기서 터진다.
 *
 * ⚠️ **이 함수가 안 보는 것**: 니들 **선택**이 옳은지는 안 본다(그건 `needleSnapshot` 의 범위 규칙이다).
 *   여기서 재는 것은 **「머리글이 목록과 같은 것을 말하나」** 하나뿐이다.
 */
export function needleTable(before, after) {
  const lines = [];
  for (const b of before) {
    const a = after.find((x) => x.id === b.id) || {};
    const flip = b.met !== a.met ? (a.met ? '  ← ★**뒤집혔다**' : '  ← ⛔**되돌아갔다**') : '';
    lines.push(`    ${a.met ? '✅' : '⬜'} ${b.id.padEnd(8)} "${b.needle}" ${b.expect} @${b.art || '앵커없음'}`
      + ` · 실측 ${b.effective} → ${a.effective ?? '—'} · 든 이유 ${b.why}${flip}`);
  }
  /* ★**후 스냅샷에만 있는 니들**도 든다 — 「전엔 충족이라 안 봤는데 후에 깨진 것」이 여기 온다. */
  let onlyAfter = 0;
  for (const a of after) {
    if (before.some((b) => b.id === a.id)) continue;
    onlyAfter += 1;
    lines.push(`    ⛔ ${a.id.padEnd(8)} "${a.needle}" ${a.expect} @${a.art || '앵커없음'}`
      + `  ← ⛔**도착이 깨뜨렸다**(전엔 범위 밖이었다 · 실측 ${a.effective})`);
  }
  if (lines.length !== before.length + onlyAfter) {
    throw new Error(`니들 표 항등 깨짐 — 줄 ${lines.length} ≠ 전 ${before.length} + 후전용 ${onlyAfter}`);
  }
  return { lines, count: lines.length, onlyAfter };
}

/* ★★**출력을 잃지 않는다**(2026-08-21 신설 · 지시 0068 조건 4ⓑ).
 *
 * 실사고: `node tools/comp-reimport.mjs | head -60` 이 **백그라운드로 넘어가며 stdout 을 통째로 잃었다.**
 *   ⚠️ **교체는 이미 일어난 뒤였다** — 되돌려 다시 돌려야 원자료를 얻을 수 있었다.
 *   ★**이 도구의 출력은 그 자체가 산출물**이다(예측 대조·니들 전후·되돌리기 한 줄).
 *   파이프 뒤에 무엇이 붙든 **파일 하나는 남는다.**
 *
 * ⚠️ **안 하는 것**: 로그를 회전시키지 않는다(같은 이름을 덮는다 — 회차 산출물은 보고서가 든다).
 *
 * ⚠️⚠️ **2026-08-26 실측 — 이 보증이 자기 자신에게 깨져 있었다.**
 *   이 도구는 교체 뒤 게이트로 `node --test` 를 돈다. 그런데 `comp-reimport.test.mjs R3` 이
 *   **이 도구를 옛 백업으로 `--dry` 실행**한다 → 그 자식 프로세스가 **같은 경로에 로그를 덮는다.**
 *   ⇒ **진짜 재임포트의 로그는 자기 게이트가 지운다**(실측: `456,841 → 337,796 · --dry` 라는
 *   엉뚱한 로그만 남아 있었다. 원자료는 백그라운드 태스크 출력에서 겨우 건졌다).
 *   ★**「파이프와 무관하게 남는다」가 「무엇과도 무관하게 남는다」는 아니다** — 자식 프로세스는 예외였다.
 *   ⇒ `COMP_REIMPORT_LOG` 로 **경로를 갈아끼울 수 있게** 하고, 테스트가 자기 경로를 쓴다.
 */
const LOG_PATH = process.env.COMP_REIMPORT_LOG
  || join(ROOT, '_workspace', 'comp-reimport-last.log');
function teeStdout() {
  const buf = [];
  const orig = { log: console.log, error: console.error };
  const cap = (fn) => (...a) => { buf.push(a.join(' ')); fn(...a); };
  console.log = cap(orig.log);
  console.error = cap(orig.error);
  const flush = () => {
    try {
      mkdirSync(dirname(LOG_PATH), { recursive: true });
      writeFileSync(LOG_PATH, `${buf.join('\n')}\n`, 'utf8');
      orig.log(`\n  ▸ 로그 — \`_workspace/comp-reimport-last.log\` (${buf.length}줄 · 파이프와 무관하게 남는다)`);
    } catch (e) { orig.error(`  ⚠️ 로그를 못 남겼다: ${e.message}`); }
  };
  process.on('exit', flush);
}

if (isMain(import.meta.url)) {
  (async () => {
    teeStdout();
    const args = process.argv.slice(2);
    const noVerify = args.includes('--no-verify');
    const dry = args.includes('--dry');
    const target = args.find((a) => !a.startsWith('--'));
    /* ★★`--incoming` — 정본 교체가 아니라 **정본 밖 도착분의 회계**다(`0309 §9-4 (b)`). `--canon` 과 따로 돈다. */
    if (args.includes('--incoming')) {
      let a;
      try { a = incomingAudit(); } catch (e) { console.error(`⛔ ${e.message}`); process.exit(1); }
      const L = a.listing || {};
      console.log(`incoming — \`${INCOMING_REL}/\` · 영수증 \`${LISTING}\`(받은 경로: ${L.fetchedVia || '⚠️미기재'}`
        + `${L.project ? ` · 프로젝트 ${L.project}` : ''}${L.at ? ` · ${L.at}` : ''})`);
      for (const r of a.rows) {
        console.log(`  ${r.bytes === r.liveBytes ? '✔' : '⛔'} ${r.file} — 바이트 **${r.bytes.toLocaleString('en-US')}**`
          + ` / ${r.receiptSource === 'local-design-snapshot' ? '로컬 영수증(원격 미확인)' : '라이브'} ${Number(r.liveBytes).toLocaleString('en-US')} · etag \`${r.etag}\` · sha256 \`${r.sha.slice(0, 16)}…\``
          + `${r.boards ? ` · 판 **${r.boards.length}**(${r.boards.join('·')})` : ''}`
          + `${r.copyRows !== undefined ? ` · 교정 줄 **${r.copyRows}**` : ''} · 정본 \`${r.canon}\` 의 부분`
          + ` · 영수증 sha256 ${r.receiptSha ? (r.receiptSha === r.sha ? '대조 ✔' : '⛔다름') : '없음(안 댔다)'}`);
        if (r.fetchedVia) console.log(`      받은 경로: ${r.fetchedVia}`);
      }
      // ★예외 목록 — **세고** 정본에 대 본다(서술형 줄은 「대조 불가」로 남는다 · 조용히 빼지 않는다).
      const ex = copyExceptions();
      /* ★요청마다 따로 센다(2026-09-28 · `0311 §12-4 4`) — 옛 판은 정본별로 뭉쳐 RC17-E 7 줄이 RC16-D 20 줄에 섞였다
       *   (「대조 불가 12 → 19」가 어느 요청의 것인지 안 보였다). 옛 자(정본 한 파일 · 전역 · 서술형 칸 하나면 줄 전체 불가)는
       *   **그대로** 찍고, 행별 대상 판이 등재된 요청은 **새 자를 나란히** 찍는다(규칙이 안 바뀐 축도 같이 잰다). */
      const byReq = new Map();
      for (const r of ex.rows) byReq.set(`${r.req}\u0000${r.canon}`, [...(byReq.get(`${r.req}\u0000${r.canon}`) || []), r]);
      console.log(`  카피 비교 예외 **${ex.rows.length}**(copy 파일 ${ex.files}${ex.missing.length ? ` · ⛔없음 ${ex.missing.join(', ')}` : ''})`);
      for (const [key, rows] of byReq) {
        const [req, canon] = key.split('\u0000');
        const p = join(IMPORT_DIR, canon);
        if (!existsSync(p)) { console.log(`    ⚠️정본 \`${canon}\` 부재 — 대 볼 상대가 없다`); continue; }
        const st = exceptionStatus(readFileSync(p, 'utf8'), rows);
        const n = (s) => st.filter((x) => x.state === s).length;
        console.log(`    ${req} · 옛 자(\`${canon}\` 전역) — 구 유지 **${n('구 유지')}**(예외가 일하는 자리) · 신 도착 ${n('신 도착')}(은퇴 후보)`
          + ` · 대조 불가 ${n('대조 불가')}(서술형 줄) · 합 ${st.length}`);
      }
      { let rt;
        try { rt = rowTargetStatus(); } catch (e) { console.error(`⛔ ${e.message}`); process.exit(1); }
        const n = (s) => rt.rows.filter((x) => x.state === s).length;
        const joined = rt.rows.filter((x) => x.via === '이음').length;
        console.log(`    행별 대상 판 자 — copy 파일 ${rt.files}(옛 자만: ${rt.skipped.join(', ') || '없음'}) · 줄 ${rt.rows.length}`
          + ` — **대조됨 ${n('구 유지') + n('신 도착')}**(구 유지 ${n('구 유지')} · 신 도착 ${n('신 도착')} · 그중 이음 ${joined})`
          + ` · **대조 불가 ${n('대조 불가')}**(글자 칸 없음 · attr ${rt.rows.filter((x) => x.attr).length}) · **없음 ${n('없음')}**`
          + `(사유 등재 ${rt.rows.filter((x) => x.state === '없음' && x.absentWhy).length})`);
        /* ★span 줄(옛 스펙 배지 · `idShape:'span'`)은 **따로 한 줄**로 센다 — 판 자가 아니라 스펙 섹션 자로 잰 줄이다(qa G3). */
        { const sp = spanRowSummary(rt);
          console.log(`    span 줄 **${sp.count}**(스펙 섹션 ${sp.sections.join('·') || '없음'}) — 사유: ${sp.why}`); }
        { const vb = v1badgeRowSummary(rt);
          console.log(`    v1badge 줄 **${vb.count}**(v1 배지 판 ${vb.sections.join('·') || '없음'}) — 사유: ${vb.why}`); }
        for (const r of rt.rows) {
          console.log(`      ${r.state === '없음' ? '⬜' : '·'} ${r.req} 「${r.art}」 → \`${r.target}\` ${r.board ? `판 ${r.board}` : `스펙 섹션 span ${r.section}`} — ${r.state}${r.via ? `(${r.via})` : ''}`
            + `${r.parts ? ` · 관측: 「 · 」 나열 원소 ${r.parts.have}/${r.parts.of} 가 판에 따로 있다(판정 밖)` : ''}`
            + `${r.absentWhy ? ` · 등재: ${r.absentWhy}` : ''}${r.attr ? ` · attr: ${r.attr}` : ''}`);
        }
        for (const p of rt.problems) a.problems.push(`카피 예외 행별 대조 — ${p}`); }
      // ★니들 재확인 — 이 가져오기가 뒤집어야 할 원천 행(`request-probe` · `source`).
      const rp = await import('./request-probe.mjs');
      const srcRows = rp.probe('', rp.REQUESTS.filter((r) => r.source));
      console.log(`  니들(원천 행) — 반영 **${srcRows.filter((r) => r.met).length}/${srcRows.length}**`
        + `${srcRows.some((r) => !r.met) ? ` · ⬜ ${srcRows.filter((r) => !r.met).map((r) => r.id).join(', ')}` : ''}`);
      console.log(`  문제 **${a.problems.length}**`);
      for (const p of a.problems) console.log(`    ⛔ ${p}`);
      console.log('  ⚠️안 본 것: 라이브가 **지금도** 그 etag 인가(영수증 시점까지) · 그림·배치 · 서술형 교정 줄의 참.');
      process.exit(a.problems.length || srcRows.some((r) => !r.met) ? 1 : 0);
    }
    /* ★★**`--canon=` 은 필수다**(2026-09-23 · `0293` §1-ⓗ · ⛔기본값을 없앴다).
     *
     * ⚠️★**왜**: 정본이 **둘**인데 기본값이 하나면 **틀린 쪽을 조용히 고른다**. 실물(`0292`):
     *   시험 `R0` 이 인자 없이 이 도구를 돌려 `_comp-import/` 의 새 파일을 **Yeona 정본에 앉혔고**,
     *   그 판의 게이트가 28 빨강이 됐다. ⇒ **모르면 터진다**(제3조) — 안 주면 **종료 2**.
     * ★`2` 는 「인자가 모자라다」다(`1` = 일을 하다 실패 · 둘을 가른다).
     */
    const canonArg = args.find((a) => a.startsWith('--canon='));
    if (!canonArg) {
      console.error('⛔ `--canon=<파일명>` 이 없다 — 정본이 **둘**이라 기본값을 두지 않는다(`0293` §1-ⓗ).');
      console.error(`   고를 수 있는 것: ${KNOWN_CANONS.map((c) => `--canon=${c}`).join(' · ')}`);
      console.error('   ★왜 이렇게 막나: 기본값이 있으면 **틀린 정본을 조용히 갈아 끼운다**(`0292` 실물 · 시험 `R0`).');
      process.exit(2);
    }
    try { setCanon(canonArg.slice('--canon='.length)); } catch (e) { console.error(`⛔ ${e.message}`); process.exit(1); }
    console.log(`  ▸ 정본 = \`${activeCanon()}\`  (⛔기본값 없음 — 인자로만 정한다)`);

    const canonPath = join(IMPORT_DIR, activeCanon());
    if (!existsSync(canonPath)) { console.error(`⛔ 정본이 없다: ${activeCanon()}`); process.exit(1); }

    let found;
    try { found = findNewExport(target); } catch (e) { console.error(`⛔ ${e.message}`); process.exit(1); }
    const fresh = found.path;
    if (found.skipped.length) {
      console.error(`   (뺀 후보 ${found.skipped.length}: ${found.skipped.map((x) => `${x.f}[${x.why}]`).join(' · ')})`);
    }
    if (!fresh) {
      // ★조용히 성공하지 않는다 — 「아무 일도 안 했다」와 「했다」가 같은 초록이면 안 된다.
      console.error('⛔ **새 export 없음** — `_comp-import/` 에 정본보다 새로 놓인 `.dc.html` 이 없다.');
      console.error('   ★**라이브에서 가져와라 — 사람이 놓기를 기다리지 마라**(2026-08-20 전제 정정):');
      console.error('     ① `mcp__claude_design__list_files` 로 라이브 크기·etag 확인');
      console.error('     ② `read_file` 창(offset/limit)으로 받아 이어 붙이고 엔티티 되돌리기(`&amp;` 는 마지막)');
      console.error('        ★★**창을 겹치게 잡아라**(2026-08-21 · 지시 0068 조건 4ⓐ) — 맞닿게 자르면');
      console.error('          **이음매를 검증할 방법이 없다.** 겹친 줄이 전부 같은지 보고 나서 이어라.');
      console.error('          실측: 2026-08-21 조립은 `1-1200`·`121-1600`·`1601-2967` 이었고');
      console.error('          `A∩B` 1,080줄은 대조했지만 **`B|C` 는 맞닿아 대조를 못 했다**.');
      console.error('          받친 것은 **전체 바이트 일치 하나뿐**이었다(그건 이음매 검증이 아니다).');
      console.error(`     ③ ★\`verifyAssembly(text, size, lines)\` 로 **바이트 일치 확인** — 안 맞으면 쓰지 마라`);
      console.error(`     ④ \`_comp-import/\` 에 아무 이름으로 저장(\`${activeCanon()}\` 만 피한다) → 이 도구를 다시 돌린다`);
      const pc = await predictionCoverage();
      console.error(`   ▸ 재임포트 대기 ${pc.waiting}건 · **예측 미등재 ${pc.missing.length}**`
        + `${pc.missing.length ? `(${pc.missing.map((r) => `${r.id}→${r.art || '앵커없음'}`).join(' · ')})` : ''}`
        + ' — ★예측표는 **도착할 수 있는 것 전부**여야 한다'
        + `${pc.offSource ? ` · 원천(incoming) 대기 ${pc.offSource}건은 정본 밖(\`--incoming\` 몫 · 세고 뺐다)` : ''}`);
      process.exit(1);
    }

    const beforeSrc = readFileSync(canonPath, 'utf8');
    const afterSrc = readFileSync(fresh, 'utf8');
    const before = measure(beforeSrc), after = measure(afterSrc);
    /* ★**바뀐 장 전부**(예측했든 안 했든) — 니들 표의 관측 범위를 이걸로 정한다.
     *   `unexpectedChanges` 는 **예측한 장을 빼고** 세므로 그것으로 범위를 잡으면
     *   **정확히 이번에 겨눈 장들이 표에서 빠진다**(2026-08-21 실측 결함). */
    const touched = new Set([...after.byArt.keys()]
      .filter((id) => !before.byArt.has(id) || before.byArt.get(id) !== after.byArt.get(id)));
    /* ★★**니들 대장은 정본별이다**(2026-09-17 · `0256`). `request-probe` 의 요청 대장은 `SNAPSHOT`
     *   (= `live-Yeona-Redesign.dc.html`)을 보고 쓰였는데, `needleSnapshot` 은 **넘긴 본문**을 그대로 먹는다
     *   ⇒ v2 정본을 넘기면 Yeona 니들을 v2 본문에서 찾다 못 찾고 **「되돌아갔다」**로 찍힌다(실측: `R6b`).
     *   ★틀린 것은 도착이 아니라 **자의 범위**다. ⛔자를 넓히지 않는다 — **안 돌리고, 안 돌린 사실과 수를 찍는다**. */
    const rpMod = await import('./request-probe.mjs');
    const needleCanon = basename(rpMod.SNAPSHOT);
    const needleScoped = needleCanon === activeCanon();
    const beforeNeedles = needleScoped ? await needleSnapshot(beforeSrc, touched) : null;

    console.log(`재임포트 — 새 export \`${basename(fresh)}\``);
    console.log(`  회계(전 → 후) — 바이트 **${before.bytes.toLocaleString('en-US')} → ${after.bytes.toLocaleString('en-US')}**`
      + ` (${after.bytes - before.bytes >= 0 ? '+' : ''}${(after.bytes - before.bytes).toLocaleString('en-US')})`
      + ` · 아트보드 **${before.arts} → ${after.arts}** · 텍스트 노드 **${before.nodes} → ${after.nodes}**`);
    console.log(`  sha256 전 \`${before.sha.slice(0, 16)}…\` → 후 \`${after.sha.slice(0, 16)}…\``);

    // ⓓ 예측 대조 — **맞은 것 · 틀린 것 · 예상 밖 변화**
    const checks = checkPredictions(before, after, activePredictions());
    const ok = checks.filter((c) => c.verdict === '맞음');
    const bad = checks.filter((c) => c.verdict !== '맞음');
    const un = unexpectedChanges(before, after);
    // ★수는 **세서** 적는다 — 「7자리」로 박아 두면 활성 예측이 5가 돼도 머리글은 7이다(2026-08-21 실측).
    /* ★★**「대상 밖」을 「은퇴」로 뭉개지 않는다**(`0256`) — 옛 판은 `전체 − 활성` 을 전부 은퇴로 찍었다.
     *   정본별 거르개가 생긴 지금 그렇게 두면 **다른 정본의 예측 9 가 「은퇴 9」로 둔갑한다**(없는 것과 걸러진 것이 같아진다). */
    const offCanon = offCanonPredictions();
    const retiredN = PREDICTIONS.filter((p) => p.retired).length;
    console.log(`\n  예측 대조(활성 ${checks.length}자리 · 은퇴 ${retiredN}`
      + `${offCanon.length ? ` · ★**대상 밖 ${offCanon.length}**(다른 정본: ${[...new Set(offCanon.map((p) => predictionCanon(p)))].join(' · ')})` : ''})`
      + ` — **맞음 ${ok.length} · 틀림 ${bad.length}**`);
    if (offCanon.length) {
      console.log(`    ⚪ 대상 밖 ${offCanon.map((p) => `${p.id}(${p.art})`).join(' · ')}`
        + ' — ★이 정본의 예측이 아니다(⛔틀림으로 세지 않는다)');
    }
    for (const c of checks) {
      console.log(`    ${c.verdict === '맞음' ? '✔' : '⛔'} ${c.id} ${c.art} ${c.what}${c.detail ? ` — ${c.detail}` : ''}`);
    }
    /* ★**예측표가 못 보는 자리**(스타일 정정)를 **다른 자로** 나란히 낸다 — 안 내면
     *   「예측 4/4 맞음」이 **정정까지 확인한 것처럼** 읽힌다. */
    const st = checkStyle(beforeSrc, afterSrc);
    console.log(`\n  스타일 정정 ${st.length}건(★**텍스트 노드로는 원리적으로 못 본다** — 값 등장 횟수로 잰다)`);
    /* ★★2026-08-26(지시 0096 조건 4ⓒ) — **✔ 는 「이번 도착의 기대」가 있을 때만 찍는다.**
     *   옛 판은 `moved !== '변화 없음'` 이면 ✔ 였다. 그래서 RC13 기대를 RC16 델타에 대고
     *   **우연한 증감 셋에 ✔ 를 줬다.** 은퇴·기대없음은 **관측 기호(·)** 로만 낸다. */
    const MARK = { 맞음: '✔', 미충족: '⛔', 은퇴: '·', 기대없음: '·' };
    for (const s of st) {
      console.log(`    ${MARK[s.verdict]} ${s.id} ${s.what}`
        + ` — "${s.find}" ${s.before} → ${s.after}(${s.delta >= 0 ? '+' : ''}${s.delta}) · ${s.moved}`
        + ` · ${s.retired ? `**은퇴** — ${s.retired}` : (s.expect ? `예상 ${s.expect}` : '**이번 도착 기대 없음 — 판정 안 함**')}`);
    }
    console.log(`    ★판정 대상 ${st.filter((s) => s.verdict === '맞음' || s.verdict === '미충족').length}건`
      + ` · 은퇴 ${st.filter((s) => s.verdict === '은퇴').length} · 기대없음 ${st.filter((s) => s.verdict === '기대없음').length}`
      + ' — ★**은퇴한 기대에 ✔ 를 찍으면 우연이 성취로 읽힌다**');
    console.log('    ⚠️ **어느 요소에 붙었는지는 안 본다** — 「값이 N회 있다」까지고 배치는 사람이 확인한다.');

    /* ★★카피 비교의 **예외 목록**(`0309 §9-4 (b)`) — 코드가 문구를 바꾸고 정본은 못 다시 쓰니 `incoming/RC*-copy` 표가
     *   「정본의 옛 글자는 의도된 지연이다」를 말한다. **이 정본의 것만 · 세어서** 새 판에 대 본다. */
    { const ex = copyExceptions();
      const mine = ex.rows.filter((r) => r.canon === activeCanon());
      const st = exceptionStatus(afterSrc, mine);
      const n = (s) => st.filter((x) => x.state === s).length;
      console.log(`\n  카피 교정 예외 **${mine.length}**(이 정본 몫 · 전체 ${ex.rows.length}) — 구 유지 ${n('구 유지')}`
        + ` · **신 도착 ${n('신 도착')}**(정본이 따라왔다 = 그 줄 은퇴 후보) · 대조 불가 ${n('대조 불가')}(서술형)`); }
    console.log(`  ★**예상 밖 변화** — 바뀐 장 ${un.changed.length}${un.changed.length ? `(${un.changed.join('·')})` : ''}`
      + ` · 새 장 ${un.added.length}${un.added.length ? `(${un.added.join('·')})` : ''}`
      + ` · 사라진 장 ${un.removed.length}${un.removed.length ? `(${un.removed.join('·')})` : ''}`
      + ' — ★**예측이 틀린 것과 예측을 안 한 것은 다르다**');

    if (dry) { console.log('\n  `--dry` — 교체하지 않았다(회계·대조만).'); process.exit(bad.length ? 1 : 0); }

    // ⓑ 백업 **먼저** — 교체는 그다음이다.
    const bname = backupName();
    copyFileSync(canonPath, join(IMPORT_DIR, bname));
    writeFileSync(canonPath, afterSrc);
    console.log(`\n  백업 \`_comp-import/${bname}\` · 정본 교체 완료`);
    // ⓕ 되돌리기 한 줄 — **도구가 스스로 찍는다**(사람이 기억하지 않게).
    console.log(`  ↩ 되돌리기: \`cp _comp-import/${bname} _comp-import/${activeCanon()}\``);

    // ⓔ 니들 전후 — ★**대장이 이 정본의 것일 때만** 돈다(`0256` · 안 돌린 것은 안 돌렸다고 찍는다)
    if (!needleScoped) {
      const rows = rpMod.probe(readFileSync(join(ROOT, rpMod.SNAPSHOT), 'utf8'));
      console.log(`\n  니들 — ⚪**안 돌렸다**(대장은 \`${needleCanon}\` 의 것이고 이번 정본은 \`${activeCanon()}\` 이다)`
        + ` · 대장 **${rows.length}건** · ⛔다른 정본의 니들을 이 본문에 대면 **「되돌아갔다」가 거짓으로 뜬다**(R6b 실물)`);
    }
    const afterNeedles = needleScoped ? await needleSnapshot(readFileSync(canonPath, 'utf8'), touched) : null;
    if (needleScoped) {
      /* ★수는 **세서** 적는다 — 「7건」으로 박아 두면 목록이 6줄이 돼도 머리글은 7이다(2026-08-21 실측). */
      const tbl = needleTable(beforeNeedles, afterNeedles);
      console.log(`\n  니들 **${tbl.count}건**(전 → 후 · **줄 수에서 센다**) — 범위 = **미충족 ∪ 바뀐 장(${touched.size})에 앵커**`
        + ` · 뺀 것 ${beforeNeedles.skipped.length}(충족 + 이번 도착이 못 건드리는 장)`
        + `${tbl.onlyAfter ? ` · **후에만 나타난 것 ${tbl.onlyAfter}**` : ''}`);
      for (const l of tbl.lines) console.log(l);
    }

    if (noVerify) {
      console.log('\n  ⚠️ `--no-verify` — 게이트를 **안 돌렸다**(전후 비교 없음). 손으로 `npm test`·`npm run qa` 를 돌려라.');
      process.exit(0);
    }
    console.log('\n  게이트(교체 뒤) — 돌리는 중…');
    const t = runQuiet('npm test --silent');
    const q = runQuiet('npm run qa --silent');
    console.log(`    node --test: ${gateLine(t.out)}`);
    console.log(`    qa:          ${gateLine(q.out)}`);
    console.log('  ⚠️ **교체 전 게이트 값은 이 실행에 없다** — 직전 회차 보고의 수와 비교해라(같은 명령이어야 한다).');
    process.exit(t.ok && q.ok ? 0 : 1);
  })();
}
