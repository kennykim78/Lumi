#!/usr/bin/env node
/**
 * watch.mjs v28 — 트랙 다리 감시기 (양방향)
 *
 * 하는 일 둘:
 *   1. `orders/` 에 **아직 안 돌린** 지시서가 생기면 작업 트랙을 깨운다.
 *   2. `reports/` 에 **아직 판정 안 한** 보고가 생기면 판단 트랙을 깨운다(`judge.enabled`).
 *      판단 트랙은 **가벼운 회차만** 스스로 판정하고, 무거운 것은 `ESCALATE` 로 사람에게 올린다.
 *
 * 원래 하던 일:
 *   `orders/` 에 **아직 안 돌린** 지시서가 생기면 `claude -p` 로 작업 트랙을 깨워
 *   그 파일을 읽게 한다.
 *
 * 하지 않는 일:
 *   - 지시서를 해석하지 않는다(한 줄 문구만 만든다).
 *   - 보고를 읽지 않는다(그건 판단 트랙이 한다).
 *   - 커밋도 푸시도 하지 않는다.
 *
 * 실행:  node <다리>/watch.mjs
 * 정지:  Ctrl+C  또는  <다리>/HOLD 파일 생성(감시는 계속, 기동만 멈춤)
 */

import {
  readdirSync, existsSync, appendFileSync, statSync, renameSync,
  mkdirSync, writeFileSync, rmSync, readFileSync,
} from "node:fs";
import { watch as fsWatch } from "node:fs";
import { spawn } from "node:child_process";
import { dirname, join, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const BRIDGE = dirname(fileURLToPath(import.meta.url));

// ─────────────────────────────────────────────────────────────
// 설정
// ─────────────────────────────────────────────────────────────
const DEFAULTS = {
  ordersDir: "orders",
  reportsDir: "reports",
  orderPrefix: "CC_PROMPT_",
  reportPrefix: "REPORT_",
  repoRoot: "..",
  /** ★주 감시는 파일 이벤트다. 이 값은 이벤트 유실 대비 **복구 검사** 주기다. */
  pollMs: 120_000,
  claudeBin: "claude",
  /** ⚠ 기본은 파일 편집만 자동 승인한다. 작업 트랙이 테스트·커밋까지 하려면 모자란다.
   *  무인으로 돌리려면 ["--dangerously-skip-permissions"] — 그 뜻을 알고 켜라. */
  claudeArgs: ["-c", "--permission-mode", "acceptEdits"],
  /** 한 지시서를 몇 번까지 기동할까. 넘으면 자동으로 HOLD 를 건다. */
  maxAttempts: 1,
  /**
   * ★진행 표시. `claude -p` 는 기본(text)이면 **끝날 때까지 아무것도 안 찍는다** —
   * 「멈췄나」와 「일하는 중」이 구별 안 된다. `stream-json` 은 줄 단위로 실시간이다.
   * 켜면 도구 사용 한 줄씩 찍고, 원본 JSONL 은 `runs/<id>.jsonl` 에 통째로 남긴다.
   */
  stream: true,
  /**
   * ★★판단 트랙 — 보고가 떨어지면 **판정도 자동으로 돌린다**(양방향).
   * 판정을 채팅에서 하면 세션 바닥값이 회차마다 다시 든다. 터미널 회차는 그 바닥이 얕다.
   * ⚠ **권한 파일이 작업 트랙과 달라야 한다** — 판단 트랙은 `orders/` 에 쓰고 `src/**` 는
   *   못 건드린다. 작업 트랙은 정확히 그 반대다. 같은 열쇠를 주면 트랙 분리가 이름뿐이 된다.
   */
  /**
   * ★`ESCALATE` 가 뜨면 그 파일을 **열어 준다**.
   *
   * 푸시 통로가 없으니(로컬 프로세스는 클라우드 세션을 못 깨운다) 남은 것은
   * **사람의 주의를 끄는 것**뿐이다. 터미널을 안 보고 있어도 창이 뜬다.
   * 값은 0 이다 — 토큰을 안 쓴다.
   */
  openEscalate: true,

  /**
   * ★★진짜 이벤트 구동 — `ESCALATE` 가 생기면 **클라우드 세션을 깨운다.**
   *
   * 폴링이 아니다. 아무 일도 없으면 **아무것도 안 깨고 값도 0 이다.**
   * 쓰는 것은 문서화된 Routines 발화 API 하나다:
   *   POST https://api.anthropic.com/v1/claude_code/routines/<trig_id>/fire
   *   Authorization: Bearer <키> · body: { "text": "<올린 질문 전문>" }
   * https://code.claude.com/docs/en/routines.md#trigger-a-routine
   *
   * ⚠ **새 세션이 뜬다** — 도는 대화에 끼워 넣는 게 아니다. 그래서 문맥이 바닥값에서 시작해 싸다.
   * ⚠ 키는 설정 파일에 적지 마라. **환경변수 이름만** 여기 적는다.
   * ⚠ 비워 두면(fireUrl 없음) 이 기능은 그냥 꺼진다 — 다른 동작은 그대로다.
   */
  notify: {
    fireUrl: "",
    /**
     * ⚠ **콘솔 API 키(`sk-ant-api…`)가 아니다.** 이 엔드포인트는
     *   **예약별 토큰(`sk-ant-oat01-…`)** 만 받는다 — claude.ai/code/routines 에서 만든다.
     *   그리고 값은 **구독(Pro/Max)에서 빠진다.** API 크레딧이 아니다.
     */
    tokenEnv: "CC_ROUTINE_TOKEN",
    /**
     * ★★텔레그램 — **알림과 응답만** 밖으로 뺀다.
     *
     * 여기가 이 다리의 마지막 구멍을 막는다: 「사람이 정할 것이 생겼다」를 어떻게 전하고,
     * 「사람이 정했다」를 어떻게 되받는가.
     *
     * ⚠ 핵심은 **이 왕복이 Claude 를 한 번도 안 깨운다**는 것이다. node 가 HTTP 를 때릴 뿐이다.
     *   우리가 피하려던 것은 「폴링」이 아니라 **「LLM 을 헛깨우는 것」**이었다 — 그건 여기 없다.
     * ⚠ 토큰은 설정 파일에 적지 마라. 환경변수나 `tokenFile`(gitignore) 에 둔다.
     */
    telegram: { chatId: "", tokenEnv: "TG_BOT_TOKEN", tokenFile: "" },

    /**
     * ★★터미널이 **코워크 세션을 깨운다.**
     *
     * `claude -p "<메시지>" --cloud <세션id>` 는 기존 클라우드 세션에 메시지를 **넣고 즉시 빠진다**
     * (queue-and-exit). 같은 계정으로 로그인된 기계면 어디서든 된다.
     * https://code.claude.com/docs/en/claude-code-on-the-web.md#send-follow-ups-from-the-cli
     *
     * 이걸로 무거운 판정이 **코워크 몫**이 된다 — 코워크가 분석하고, 사람 확인이 필요할 때만
     * 사람을 부르고, 결과를 파일로 터미널에 돌려준다.
     *
     * ⚠ **세션이 길어지면 값이 오른다.** 판정 전용 세션을 하나 두고,
     *   `ctx-compare` 로 재서 무거워지면 새로 만들어 여기 id 만 바꿔라.
     * ⚠ 비워 두면 이 기능은 꺼진다 — 그때는 텔레그램/창으로 사람이 직접 받는다.
     */
    cowork: {
      sessionId: "",
      promptTemplate:
        "[다리] 판정 요청 — {escalatePath} 가 올라왔다.\n\n" +
        "{protocolPath} · {statePath} · {escalatePath} 를 읽고, 필요하면 그것이 가리키는 원본만 더 열어라.\n" +
        "★네가 해결해라 — 정본 문서를 고쳐야 하면 고치고, 다음 발주를 {ordersDir} 에 써라(`.part` → rename). " +
        "{statePath} 도 갱신해라(40줄 이내).\n" +
        "★**사람 확인이 꼭 필요할 때만** 켄을 불러라(AskUserQuestion). 그 외에는 네가 정하고 진행해라.\n" +
        "끝나면 {escalatePath} 를 `.answered` 로 옮겨라 — 그러면 감시기가 발주를 잡아 이어간다.\n" +
        "⚠ 코드에 손대지 마라. 푸시하지 마라. 지난 대화는 없다 — 저장소가 기억이다.",
    },
    /**
     * ★토큰이 없어도(=클라우드 세션을 못 깨워도) **사람에게 알리는 것**은 된다.
     *   터미널을 안 보고 있어도 화면 앞으로 창이 뜬다. 값은 0 이다.
     */
    toast: true,
    beta: "experimental-cc-routine-2026-04-01",
    maxChars: 12000,
  },

  judge: {
    enabled: false,
    args: null,                 // null 이면 claudeArgs 를 쓴다
    promptTemplate:
      "{reportPath} 가 방금 나왔다. {protocolPath} 와 {statePath} 를 먼저 읽어라.\n\n" +
      "★네 첫 일은 판정이 아니라 **분류**다. 이 회차가 어느 쪽인지 정해라.\n\n" +
      "【네가 판정하는 것 — 가벼운 것】 지시대로 됐는지 · 게이트가 초록인지 · " +
      "수가 지시서가 예상한 값과 맞는지 · 다음 회차가 이미 정해진 백로그에서 그대로 나오는 것. " +
      "이런 회차는 네가 판정하고 다음 지시서를 {ordersDir} 에 써라(`.part` 로 쓰고 이름을 바꾼다). " +
      "그리고 {statePath} 를 갱신해라 — 늘리지 말고 바꿔 써라(40줄 이내).\n\n" +
      "【사람에게 올리는 것 — 무거운 것】 다음 중 **하나라도 걸리면 지시서를 쓰지 마라**:\n" +
      "  1. 규칙·스펙을 새로 정하거나 기존 결정을 뒤집는 판단(정본 문서 개정 · 합격선 · 임계값)\n" +
      "  2. 보고가 지시서와 충돌한다 — 작업 트랙이 「이대로 하면 깨진다」고 답했다\n" +
      "  3. 되돌릴 수 없는 것 — 푸시 · 배포 · 릴리스 · 스토어 제출 · 키/비밀\n" +
      "  4. 다른 트랙(디자인 등) 의뢰가 필요하다\n" +
      "  5. 수가 예상과 어긋났는데 **왜인지 네가 모르겠다**\n" +
      "  6. 백로그에 없는 새 작업을 열어야 한다\n" +
      "  7. 갈 수 있는 길이 둘 이상인데 보고의 근거만으로는 못 고르겠다\n\n" +
      "걸리면 {escalatePath} 를 만들어라. ★**여기가 네 진짜 일이다** — 사람이 고르기만 하면 되게 " +
      "재료를 다 모아 둬라: 첫 줄에 사유 번호와 한 줄 요약, 그 아래에 (가) 무엇이 걸렸나 " +
      "(나) 판정을 가르는 수 — 분자와 분모, 어느 파일 어느 줄에서 왔는지 " +
      "(다) ★**갈 수 있는 길을 번호로** — (1)(2)(3) … 각각의 대가를 한 줄씩. " +
      "★사람이 **번호 하나만 적어도 네가 움직일 수 있게** 구체적으로 써라(수·임계값을 박아서) " +
      "(라) 네 잠정 소견과 그 근거 한 줄. " +
      "마지막 줄에 «답은 {answerPath} 에 한 줄로 적으면 된다» 를 넣어라. " +
      "★수를 옮겨 적을 때 원본 경로를 같이 적어라 — 사람이 다시 안 찾게.\n\n" +
      "⚠ 판단이 서지 않으면 {escalatePath} 쪽으로 기울여라. **잘못 쓴 지시서는 한 회차를 태우지만, " +
      "잘못 올린 것은 사람이 30초 보고 내려보내면 그만이다.**\n" +
      "⚠ 사이클 자체가 망가진 것으로 보이면(같은 회차 두 번 · 보고가 깨짐) 그때는 {holdPath} 다.\n" +
      "⚠ 코드에는 손대지 마라 — 네 트랙이 아니다.",
    /** 사람이 {answerPath} 에 답을 적으면 이 프롬프트로 다시 깨운다. */
    resumeTemplate:
      "{escalatePath} 에 네가 올린 질문이 있고, {answerPath} 에 사람의 답이 있다. 둘 다 읽어라.\n" +
      "{protocolPath} 와 {statePath} 도 읽어라.\n\n" +
      "★그 답대로 **끝까지 마무리해라** — 정본 문서를 고쳐야 하면 고치고(어느 파일 어느 절인지 " +
      "답과 수를 함께 적어 남겨라), 다음 지시서를 {ordersDir} 에 써라(`.part` 로 쓰고 이름을 바꾼다). " +
      "그리고 {statePath} 를 갱신해라.\n\n" +
      "⚠ 답이 모호해서 그대로는 못 움직이겠으면 지시서를 쓰지 말고 {escalatePath} 를 " +
      "**다시 써라** — 무엇이 모호한지와 좁힌 선택지를 담아서. 짐작으로 메우지 마라.\n" +
      "⚠ 코드에는 손대지 마라.",
  },

  promptTemplate:
    "{orderPath} 를 읽고 지시대로 작업해라. " +
    "검증(타입검사·lint·테스트)은 네 회차 안에서 스크립트로 돌리고 결과만 보고해라. " +
    "보고는 둘로 나눈다 — 판정에 필요한 것만 {reportPath} 에(60줄 이내), " +
    "전건 목록·로그·diff 같은 재현 재료는 {reportDetailPath} 에. " +
    "요약에서 빠지면 안 되는 것: 발견 · 판정을 가르는 수(분자와 분모) · 지시서와 충돌하는 것 · " +
    "네 판단과 근거 한 줄 · 게이트 결과. " +
    "★회차가 길어지면 **끝까지 밀지 마라.** 40턴쯤에서 한 번 스스로 물어라 — 「지금 멈추고 보고를 쓰면 판정이 서는가」. 선다면 거기서 멈춰라. 지금까지 한 것으로 보고를 쓰고, 남은 것을 보고 끝에 **「다음 회차로 넘긴다」 목록**으로 적어라 (무엇을 · 왜 남겼는지 · 어디까지 했는지). ★**보고 없이 끝나는 것이 제일 나쁘다** — 그러면 사이클이 서고 한 회차가 통째로 버려진다. 절반을 끝내고 절반을 넘기는 것이 전부를 시도하다 보고를 못 쓰는 것보다 낫다. "
    + "각각 .part 로 쓴 뒤 이름을 바꿔라(부분 읽힘 방지). 대화에 본문을 붙여넣지 마라. " +
    "권한이 거부돼 못 한 일이 있으면 그 명령을 그대로 적어라(조용히 넘어가지 마라).",
};

const CFG_PATH = join(BRIDGE, "bridge.config.json");
const cfg = { ...DEFAULTS, ...(existsSync(CFG_PATH) ? JSON.parse(readFileSync(CFG_PATH, "utf8")) : {}) };
/**
 * ★★얕은 병합은 **한 겹 아래를 통째로 갈아치운다.**
 *
 * 설정 파일에 `judge: { enabled: true, args: [...] }` 만 적으면 위 전개에서 `cfg.judge` 가
 * 그 객체로 **대체**되고, 기본값에 있던 `promptTemplate` 이 **조용히 사라진다.**
 * 그러면 판정 회차가 `undefined.replaceAll` 로 죽는데 — 로그에는 「기동했으나 보고 없음」으로
 * 보여서 **지시서를 의심하게 된다.** 실제로 그렇게 한 번 죽었다.
 *
 * ⚠ 중첩 키를 새로 만들 때마다 여기에 한 줄이 필요하다. 그게 싫으면 중첩을 만들지 마라.
 */
for (const k of ["judge", "notify"]) cfg[k] = { ...DEFAULTS[k], ...(cfg[k] ?? {}) };

// 환경변수가 설정을 이긴다(일회성 조정용).
if (process.env.CC_ARGS)    cfg.claudeArgs = process.env.CC_ARGS.split(" ").filter(Boolean);
if (process.env.CC_FRESH)   cfg.claudeArgs = cfg.claudeArgs.filter((a) => a !== "-c" && a !== "--continue");
if (process.env.CLAUDE_BIN) cfg.claudeBin  = process.env.CLAUDE_BIN;
if (process.env.CC_POLL_MS) cfg.pollMs     = Number(process.env.CC_POLL_MS);

const ROOT     = resolve(BRIDGE, cfg.repoRoot);
const ORDERS   = resolve(BRIDGE, cfg.ordersDir);
const REPORTS  = resolve(BRIDGE, cfg.reportsDir);
const LOG      = join(BRIDGE, "watch.log");
const HOLD     = join(BRIDGE, "HOLD");
const INFLIGHT = join(BRIDGE, "INFLIGHT");
const SINCE    = join(BRIDGE, "SINCE");
/**
 * ★★`ESCALATE` — `HOLD` 와 **뜻이 다르다.**
 *
 * `HOLD`     = 사이클이 잘못됐다. **고쳐라.**
 * `ESCALATE` = 사이클은 건강하다. **이 판정 하나가 사람 몫이다.**
 *
 * 둘을 한 파일로 합치면 「멈춰 있다」는 보이는데 **왜 멈췄는지**가 안 보인다 —
 * 고칠 것이 있어서 선 것과 고를 것이 있어서 선 것은 사람이 할 일이 전혀 다르다.
 */
const ESCALATE = join(BRIDGE, "ESCALATE");
/**
 * ★★`ANSWER` — 사람이 **고르기만** 하는 자리.
 *
 * 자동화가 사람에게 넘길 때 흔한 실패가 이것이다: **판단을 넘기면서 실무까지 같이 넘긴다.**
 * 그러면 사람이 문서를 열고 프롬프트를 나르고 파일을 쓴다 — 자동화 이전과 다를 게 없다.
 *
 * 여기서는 `ESCALATE` 가 **선택지를 번호로** 내놓고, 사람은 `ANSWER` 에 **한 줄**을 적는다.
 * 감시기가 그 줄을 보고 판단 트랙을 다시 깨워 **정본 수정과 다음 지시서까지 마무리**시킨다.
 * 사람이 대화창을 열 일이 없다.
 */
const ANSWER = join(BRIDGE, "ANSWER");
const HISTORY  = join(BRIDGE, "HISTORY.jsonl");
const RUNS     = join(BRIDGE, "runs");
const ETA      = join(BRIDGE, "ETA");

const ORDER_RE = new RegExp(`^${cfg.orderPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(.+)\\.md$`);
const REPORT_RE = new RegExp(`^${cfg.reportPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(.+)\\.md$`);

mkdirSync(BRIDGE, { recursive: true });

const ts  = (d = new Date()) => new Date(d).toISOString().replace("T", " ").slice(0, 19);
const log = (m) => {
  const line = `[${ts()}] ${m}`;
  console.log(line);
  try { appendFileSync(LOG, line + "\n"); } catch { /* 로그 실패로 감시를 멈추지 않는다 */ }
};

/**
 * ★Windows에서 실행 파일을 직접 찾는다.
 *
 * `shell: true` 로 인자 배열을 넘기면 Node 가 **따옴표 없이 이어 붙인다**(DEP0190).
 * 프롬프트에 공백·한글이 들어 있으므로 `claude` 가 **잘린 프롬프트**를 받는다.
 * 그래서 실행 파일을 먼저 찾아서 셸 없이 띄운다 — 인자가 그대로 간다.
 *
 * `.cmd`(npm 셰임)만 있으면 셸이 필요하므로, 그때만 **한 줄 명령 문자열**로 넘긴다
 * (배열이 아니라 문자열이면 우리가 따옴표를 직접 건다).
 */
function resolveBin(name) {
  if (name.includes("/") || name.includes("\\")) return { bin: name, kind: "path" };
  const isWin = process.platform === "win32";
  const dirs = (process.env.PATH || "").split(isWin ? ";" : ":").filter(Boolean);
  const exts = isWin ? [".exe", ".cmd", ".bat", ""] : [""];
  // 네이티브 설치본이 PATH 에 없을 때가 있다.
  if (isWin && process.env.USERPROFILE) dirs.push(join(process.env.USERPROFILE, ".local", "bin"));
  for (const d of dirs) {
    for (const e of exts) {
      const p = join(d, name + e);
      try { if (statSync(p).isFile()) return { bin: p, kind: e === ".cmd" || e === ".bat" ? "cmd" : "exe" }; }
      catch { /* 다음 후보 */ }
    }
  }
  return { bin: name, kind: "unknown" };
}

/**
 * stream-json 한 줄을 사람이 읽는 한 줄로 줄인다.
 * ⚠ 스키마가 공식 문서화돼 있지 않다 — **모르는 형태는 조용히 버리지 말고 그대로 흘린다.**
 *   파싱이 틀리면 「아무 일도 안 일어난 것」처럼 보이는데, 그게 이 화면의 제일 나쁜 실패다.
 */
/**
 * ★회차 계기판 — 「무엇을 하고 있고 얼마를 쓰고 있나」.
 *
 * `system:thinking_tokens` 는 **한 회차에 수십 번** 온다. 한 줄씩 찍으면 화면이 그걸로 덮여
 * 정작 도구 호출이 안 보인다. 그래서 **모아 두었다가 하트비트에 얹는다** — 같은 정보인데
 * 줄 수는 분당 하나다.
 */
const meter = { thinking: 0, out: 0, inTok: 0, cacheR: 0, cacheW: 0, tools: 0, tasks: 0, startCtx: 0, startWrite: 0, peakCtx: 0, endCtx: 0 };
function resetMeter() { for (const k of Object.keys(meter)) meter[k] = 0; }
const kk = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n));
function meterLine() {
  const p = [];
  if (meter.startCtx) p.push(`문맥 ${kk(meter.startCtx)}→${kk(meter.endCtx)}`);
  if (meter.thinking) p.push(`사고 ${kk(meter.thinking)}`);
  if (meter.cacheR)   p.push(`재읽기 ${kk(meter.cacheR)}`);
  if (meter.tools)    p.push(`도구 ${meter.tools}회`);
  return p.length ? ` · ${p.join(" · ")}` : "";
}

function summarizeStreamLine(obj) {
  const t = obj?.type;
  if (t === "system") {
    const sub = obj.subtype || "";
    if (sub === "init") {
      const n = (a) => (Array.isArray(a) ? a.length : 0);
      return `초기화 · 도구 ${n(obj.tools)} · MCP ${n(obj.mcp_servers)} · 모델 ${obj.model ?? "?"}`;
    }
    if (sub === "thinking_tokens") {
      // ⚠ `estimated_tokens` 는 **사고 블록마다 0부터 다시 센다.** 그 값을 대입하면
      //    24분짜리 회차가 「사고 650」으로 보인다(실측: delta 합 16,008 · 마지막 estimated 650).
      meter.thinking += obj.estimated_tokens_delta ?? 0;
      return null;                                   // 하트비트가 대신 말한다
    }
    if (sub === "task_started")      { meter.tasks++; return `⚙ 하위작업 시작 — ${obj.description ?? obj.task_id ?? ""}`; }
    if (sub === "task_notification") { return `⚙ 하위작업 ${obj.status ?? ""} — ${obj.summary ?? obj.task_id ?? ""}`; }
    return `system:${sub}`;
  }
  // ★사용 한도 경고 — 이건 **반드시 보여야 한다.** 여기서 안 보이면 회차가 죽고 나서야 안다.
  if (t === "rate_limit_event") {
    const r = obj.rate_limit_info || {};
    const pct = r.utilization != null ? `${Math.round(r.utilization * 100)}%` : "?";
    const when = r.resetsAt ? ` · 해제 ${ts(r.resetsAt * 1000)}` : "";
    const bad = r.status && r.status !== "allowed";
    return `${bad ? "⚡" : "·"} 한도 ${r.rateLimitType ?? "?"} ${pct} 사용${when}${r.status ? ` · ${r.status}` : ""}`;
  }
  if (t === "assistant" || t === "user") {
    const u = obj.message?.usage;
    if (u) {
      // ★첫 턴의 문맥 = **그 회차가 일을 시작하기도 전에 이고 있던 값**이다.
      //   여기가 회차 고정비고, 회차 사이에 무엇이 새는지 이 수 하나로 보인다.
      const ctx = (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
      if (!meter.startCtx) {
        meter.startCtx = ctx;
        meter.startWrite = u.cache_creation_input_tokens ?? 0;
      }
      // ★시작·정점·종료를 갈라 적는다.
      //   같은 턴 수여도 「시작 62k → 종료 180k」와 「62k → 420k」는 전혀 다른 회차다.
      //   그리고 **정점**이 한계에 닿았는지가 자동 압축·재독·재작업을 설명한다.
      if (ctx > meter.peakCtx) meter.peakCtx = ctx;
      meter.endCtx = ctx;
      meter.out    += u.output_tokens ?? 0;
      meter.inTok  += u.input_tokens ?? 0;
      meter.cacheR += u.cache_read_input_tokens ?? 0;
      meter.cacheW += u.cache_creation_input_tokens ?? 0;
    }
    const blocks = obj.message?.content;
    if (!Array.isArray(blocks)) return null;
    const out = [];
    for (const b of blocks) {
      if (b.type === "tool_use") {
        meter.tools++;
        const a = b.input || {};
        const hint = a.command ?? a.file_path ?? a.pattern ?? a.path ?? a.skill ?? "";
        out.push(`▸ ${b.name}${hint ? ` ${String(hint).replace(/\s+/g, " ").slice(0, 90)}` : ""}`);
      } else if (b.type === "tool_result" && b.is_error) {
        out.push(`  ✖ 도구 실패`);
      }
    }
    return out.length ? out.join("\n") : null;
  }
  if (t === "stream_event") return null;              // 너무 잦다 — 원본 파일에만 남는다
  if (t === "result") {
    const err = obj.is_error ? (obj.api_error_status ? `★API ${obj.api_error_status}` : "★실패") : "성공";
    const sec = obj.duration_ms ? ` · ${Math.round(obj.duration_ms / 1000)}초` : "";
    const turns = obj.num_turns != null ? ` · ${obj.num_turns}턴` : "";
    const tok = ` · ★문맥 시작 ${kk(meter.startCtx)}(새로쓴 ${kk(meter.startWrite)}) → 정점 ${kk(meter.peakCtx)} → 종료 ${kk(meter.endCtx)}` +
                ` · 사고 ${kk(meter.thinking)} · 재읽기 ${kk(meter.cacheR)} · 새문맥 ${kk(meter.cacheW)} · 도구 ${meter.tools}회`;
    return `결과 ${err}${sec}${turns}${tok}`;
  }
  return null;
}

const reportPath = (id) => join(REPORTS, `${cfg.reportPrefix}${id}.md`);
const orderPath  = (id) => join(ORDERS,  `${cfg.orderPrefix}${id}.md`);
const rel = (p) => relative(ROOT, p).split("\\").join("/");

// ─────────────────────────────────────────────────────────────
// ★히스토리 — 「이미 돌린 것」을 기억한다
//
// 짝 검사(보고 없음)만으로는 부족하다: 작업 트랙이 **보고를 안 남기고 끝나면**
// 같은 지시서가 다음 폴링에서 또 기동되고, 그게 무한히 반복된다.
//
// 열쇠는 `id@지시서수정시각` 이다. 시각을 넣는 이유:
//   - 같은 지시서를 두 번 돌리지 않으면서
//   - ★**지시서를 고쳐 쓰면 다시 돌게** 하기 위해서다. 수정은 새 열쇠를 만든다.
// ─────────────────────────────────────────────────────────────
const keyOf = (id, mtime) => `${id}@${Math.floor(mtime)}`;

function history() {
  if (!existsSync(HISTORY)) return [];
  return readFileSync(HISTORY, "utf8")
    .split("\n").filter(Boolean)
    .map((l) => { try { return JSON.parse(l); } catch { return null; } })
    .filter(Boolean);
}

function attemptsFor(key) {
  // ★일시적 오류는 「돌렸다」로 세지 않는다 — 지시서가 아니라 서버가 문제였다.
  return history().filter((h) => h.key === key && !h.transient && !h.quota).length;
}

function record(entry) {
  try { appendFileSync(HISTORY, JSON.stringify(entry) + "\n"); }
  catch (e) { log(`⚠ 히스토리를 못 적었다 — ${e.message}. 재기동 방지가 이 회차만 헐거워진다.`); }
}

/**
 * ★ETA — 판단 트랙이 **한 번만** 깨어나게 한다.
 *
 * 판단 트랙(Cowork 세션)의 확인은 LLM 한 턴이라 **감시기 폴링보다 훨씬 비싸다.**
 * 고정 간격으로 깨우면 회차가 40분일 때 8번 헛깨운다. 지수 백오프도 답이 아니다 —
 * 헛깨움은 줄지만 **끝난 뒤 놀고 있는 시간**이 늘어 사이클이 느려진다.
 *
 * 우리는 이미 답을 갖고 있다: `HISTORY.jsonl` 에 **실제 회차 길이**가 쌓인다.
 * 그 중앙값으로 도착 예정 시각을 적어 두면 판단 트랙이 **그때 한 번** 깨면 된다.
 * ⚠ 표본이 적으면 중앙값도 거칠다 — **표본 수를 함께 적어** 읽는 쪽이 알게 한다.
 */
function medianDurationMs() {
  const d = history()
    .filter((h) => h.report && h.startedAt && h.endedAt)
    .map((h) => h.endedAt - h.startedAt)
    .sort((a, b) => a - b);
  if (d.length === 0) return { ms: 20 * 60_000, n: 0 };   // 표본 없음 — 20분으로 시작한다
  const mid = Math.floor(d.length / 2);
  const ms = d.length % 2 ? d[mid] : Math.round((d[mid - 1] + d[mid]) / 2);
  return { ms, n: d.length };
}

function writeEta(state) {
  try { writeFileSync(ETA, JSON.stringify(state, null, 2) + "\n"); } catch {}
}

function hold(reason) {
  writeFileSync(HOLD, reason.trimEnd() + `\n# ${ts()} 감시기가 걸었다. 확인한 뒤 이 파일을 지우면 이어간다.\n`);
  log(`⏸ HOLD 를 걸었다 — ${reason.split("\n")[0]}`);
}

/**
 * ★기준시(SINCE) — 이 시각보다 오래된 지시서는 다리의 소관이 아니다.
 *
 * 없으면 결함이 난다: 기존 저장소의 `orders/` 에 **과거 지시서가 짝 없이** 들어 있으면
 * (보고를 파일로 남기기 전의 이력) 감시기가 몇 달 전 지시서를 오늘 기동한다.
 * 어느 저장소의 실측에서 80건이 나왔다 — 재지 않았으면 첫 기동에서 났다.
 */
function sinceMs() {
  if (existsSync(SINCE)) {
    const v = Number(readFileSync(SINCE, "utf8").trim().split(/\s/)[0]);
    if (Number.isFinite(v)) return v;
    log("⚠ SINCE 를 못 읽었다 — 지금으로 다시 잡는다(과거 지시서가 기동되지 않게)");
  }
  const now = Date.now();
  writeFileSync(SINCE, `${now}\n# ${ts()} — 이 시각 이후에 쓰인 지시서만 기동한다\n`);
  log(`SINCE 신설 — ${ts()} 이후 지시서만 기동한다`);
  return now;
}

/** 할 일 = 보고가 없고 · SINCE 이후에 쓰였고 · ★아직 안 돌린 것 */
function pending(since) {
  let files;
  try { files = readdirSync(ORDERS); } catch { return null; }

  const open = [];
  let stale = 0, doneAlready = 0, spent = [];

  for (const f of files) {
    const m = ORDER_RE.exec(f);              // *.part 는 안 걸린다(아직 쓰는 중)
    if (!m) continue;
    const id = m[1];
    if (existsSync(reportPath(id))) continue;

    const mtime = statSync(join(ORDERS, f)).mtimeMs;
    if (mtime < since) { stale++; continue; }

    const key = keyOf(id, mtime);
    const tried = attemptsFor(key);
    if (tried >= cfg.maxAttempts) { doneAlready++; spent.push(`${id}(${tried}회)`); continue; }

    open.push({ id, mtime, key, tried });
  }

  if (open.length === 0) {
    const notes = [];
    if (stale)       notes.push(`SINCE 이전 ${stale}건은 이력`);
    if (doneAlready) notes.push(`★이미 돌렸으나 보고 없음: ${spent.join(", ")}`);
    return { job: null, notes };
  }

  open.sort((a, b) => b.mtime - a.mtime);
  if (open.length > 1) {
    // ⚠ 조용히 고르면 「왜 저건 안 돌았나」를 아무도 못 본다.
    log(`⚠ 안 돌린 지시서 ${open.length}건 — 최신만 기동한다: ${open.map((o) => o.id).join(", ")}`);
  }
  return { job: open[0], notes: [] };
}

/**
 * ★판정 대기 = 보고가 있고 · SINCE 이후이고 · **아직 판정을 안 돌린 것**
 * 열쇠는 `judge:<id>@<보고수정시각>` — 보고를 고쳐 쓰면 새 열쇠가 되어 다시 판정한다.
 */
function pendingJudge(since) {
  let files;
  try { files = readdirSync(REPORTS); } catch { return null; }
  const open = [];
  for (const f of files) {
    if (/\.detail\.md$/.test(f)) continue;      // 상세는 판정 대상이 아니다
    const m = REPORT_RE.exec(f);
    if (!m) continue;
    const id = m[1];
    const mtime = statSync(join(REPORTS, f)).mtimeMs;
    if (mtime < since) continue;
    const key = `judge:${id}@${Math.floor(mtime)}`;
    if (attemptsFor(key) >= 1) continue;
    // ★★이미 판정된 보고는 건너뛴다 — **누가 판정했든.**
    //   보고보다 나중에 쓰인 지시서가 있으면 그 판정은 이미 일어난 것이다.
    //   히스토리만 보면 **사람이나 다른 채팅이 판정한 것을 못 본다** — 그러면 회차가 갈린다.
    if (newestOrderMtime() > mtime) continue;
    open.push({ id, mtime, key, tried: 0, judge: true });
  }
  if (!open.length) return null;
  open.sort((a, b) => b.mtime - a.mtime);
  return open[0];
}

/** 가장 최근 지시서의 수정시각. 「이 보고는 이미 판정됐나」의 답이다. */
function newestOrderMtime() {
  try {
    return readdirSync(ORDERS).filter((f) => ORDER_RE.test(f))
      .reduce((mx, f) => Math.max(mx, statSync(join(ORDERS, f)).mtimeMs), 0);
  } catch { return 0; }
}

/** 지금 orders/ 에 있는 지시서 파일들 — 판정이 새 지시서를 남겼는지 보려고 찍는다. */
function orderIds() {
  try { return new Set(readdirSync(ORDERS).filter((f) => ORDER_RE.test(f))); } catch { return new Set(); }
}

// ─────────────────────────────────────────────────────────────
/**
 * ★플래그는 환경마다 다르다.
 * 어떤 환경의 `claude` 는 `only "claude -p" is supported` 로 즉시 거절한다.
 * 한 번은 최소 형태로 다시 시도하되 **조용히 낮추지 않는다** — 세션 이어가기가 꺼지면
 * 작업 트랙이 매 회차 맥락 없이 시작하고, 그건 로그에 남아야 할 사실이다.
 */
let downgraded = false;

/**
 * ★일시적 오류와 진짜 실패를 가른다.
 *
 * `429`(서버 혼잡)나 `5xx` 로 죽은 회차를 「이 지시서는 실패했다」로 적으면
 * **지시서가 멀쩡한데 영영 안 돈다.** 반대로 무한 재시도하면 ③ 함정으로 되돌아간다.
 * 그래서: 일시적이면 **시도 횟수에 안 세고** 물러났다가 다시, 몇 번 뒤에는 HOLD.
 *
 * ⚠ 판별은 추측이 아니라 **스트림이 준 상태 코드**로 한다. 코드가 없으면 일시적이 아니다.
 */
const TRANSIENT_MAX = 3;
const isTransient = (status) => status === 429 || (status >= 500 && status < 600);

/**
 * ★★한도 429 는 「혼잡 429」와 **다른 것**이다.
 *
 * 둘 다 429 로 온다. 그런데 혼잡은 몇 분이면 풀리고, **한도는 몇 시간을 간다.**
 * 한도를 혼잡으로 다루면 4·8·15분을 물러났다 세 번 더 기동하는데 **세 번 다 죽는다** —
 * 그리고 그 세 번이 다시 한도를 먹는다. 물러나기가 문제를 키운다.
 *
 * ⚠ 그래서 한도는 **물러나지 않고 즉시 HOLD** 다. 풀리는 시각을 사람에게 적어 주고 멈춘다.
 *   시도 횟수에는 안 센다 — 지시서 탓이 아니므로 HOLD 를 지우면 그대로 다시 돈다.
 */
const QUOTA_RE = /session limit|usage limit|rate limit|한도|resets? /i;
const isQuota = (status, text) => status === 429 && QUOTA_RE.test(text || "");

function run(job, minimal = false) {
  const { id, key, tried } = job;
  return new Promise((done) => {
    const isJudge = !!job.judge;
    const extra = minimal ? [] : (isJudge ? (cfg.judge.args ?? cfg.claudeArgs) : cfg.claudeArgs);
    const prompt = (isJudge ? (job.resume ? cfg.judge.resumeTemplate : cfg.judge.promptTemplate) : cfg.promptTemplate)
      .replaceAll("{protocolPath}", cfg.protocolPath ?? rel(join(BRIDGE, "README.md")))
      .replaceAll("{statePath}",    rel(join(BRIDGE, "STATE.md")))
      .replaceAll("{ordersDir}",    rel(ORDERS))
      .replaceAll("{holdPath}",     rel(HOLD))
      .replaceAll("{escalatePath}", rel(ESCALATE))
      .replaceAll("{answerPath}",   rel(ANSWER))
      .replaceAll("{orderPath}",  rel(orderPath(id)))
      .replaceAll("{reportPath}", rel(reportPath(id)))
      .replaceAll("{reportDetailPath}", rel(join(REPORTS, `${cfg.reportPrefix}${id}.detail.md`)));

    const startedAt = Date.now();
    const { bin, kind } = resolveBin(cfg.claudeBin);
    // stream-json 은 --verbose 가 필수다(문서 명시).
    const streamArgs = cfg.stream && !minimal
      ? ["--output-format", "stream-json", "--verbose"] : [];
    const args = [...extra, ...streamArgs, "-p", prompt];

    log(`${isJudge ? "⚖ 판정" : "▶ 기동"} — ${id}  (${bin} ${extra.join(" ")} -p …)${tried ? ` · ${tried + 1}회째` : ""}`);
    log(streamArgs.length
      ? `  📡 진행을 실시간으로 흘린다 · 원본 JSONL: ${rel(join(RUNS, id + ".jsonl"))}`
      : `  ⏳ ${cfg.claudeBin} -p 는 **끝날 때까지 아무것도 안 찍는다.** 조용한 것이 정상이다.`);
    resetMeter();
    writeFileSync(INFLIGHT, `${key}\n${ts()}\n`);
    const { ms: medMs, n: medN } = medianDurationMs();
    writeEta({
      state: "running", id, startedAt,
      etaAt: startedAt + medMs,
      etaIso: ts(startedAt + medMs),
      basis: medN ? `지난 ${medN}회차 중앙값 ${Math.round(medMs / 60000)}분` : "표본 없음 — 20분으로 가정",
      note: "판단 트랙은 etaAt 에 한 번만 깨면 된다. 그때 보고가 없으면 다시 이만큼 뒤로.",
    });

    const child = kind === "cmd"
      // .cmd 셰임은 셸이 있어야 돈다 → 배열 대신 우리가 따옴표를 건 한 줄로 넘긴다.
      ? spawn(`"${bin}" ${args.map((a) => `"${String(a).replaceAll('"', '\\"')}"`).join(" ")}`,
              { cwd: ROOT, stdio: ["ignore", streamArgs.length ? "pipe" : "inherit", "inherit"], shell: true })
      // 실행 파일을 찾았으면 셸을 안 쓴다 — 인자가 잘리지 않는다.
      : spawn(bin, args, { cwd: ROOT, stdio: ["ignore", streamArgs.length ? "pipe" : "inherit", "inherit"] });

    // ── 스트림을 사람이 읽는 줄로 줄이고, 원본은 통째로 파일에 남긴다 ──
    let apiErrorStatus = 0;
    let resultText = "";
    if (streamArgs.length && child.stdout) {
      mkdirSync(RUNS, { recursive: true });
      const raw = join(RUNS, `${id}.jsonl`);
      let buf = "";
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        try { appendFileSync(raw, chunk); } catch {}
        buf += chunk;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const s = line.trim();
          if (!s) continue;
          let obj;
          try { obj = JSON.parse(s); }
          // ⚠ JSON 이 아니면 삼키지 않는다 — 대개 이럴 때가 진짜 오류 메시지다.
          catch { log(`  │ ${s.slice(0, 160)}`); continue; }
          if (obj?.type === "result" && obj.api_error_status) apiErrorStatus = obj.api_error_status;
          if (obj?.type === "result" && typeof obj.result === "string") resultText = obj.result;
          const m = summarizeStreamLine(obj);
          if (m) for (const l of m.split("\n")) log(`  │ ${l}`);
        }
      });
    }

    // 살아 있다는 것만 60초마다 알린다. 없으면 「멈췄나」와 「일하는 중」이 구별 안 된다.
    const beat = setInterval(() => {
      const min = Math.round((Date.now() - startedAt) / 60_000);
      log(`  … ${id} 진행 중 (${min}분)${meterLine()}`);
    }, 60_000);
    const stopBeat = () => clearInterval(beat);

    child.on("error", (e) => {
      stopBeat();
      try { rmSync(INFLIGHT, { force: true }); } catch {}
      log(`✖ 실행 실패 — ${e.message}`);
      log(`   ${cfg.claudeBin} 가 PATH 에 없으면 bridge.config.json 의 claudeBin 에 전체 경로를 줘라.`);
      record({ key, id, startedAt, endedAt: Date.now(), exit: null, report: false, error: e.message });
      hold(`${id} — 감시기가 ${cfg.claudeBin} 를 실행하지 못했다: ${e.message}`);
      done(false);
    });

    child.on("exit", async (code) => {
      stopBeat();
      try { rmSync(INFLIGHT, { force: true }); } catch {}
      // 성공의 뜻이 트랙마다 다르다: 작업=보고가 나왔나 · 판정=다음 지시서가 나왔나(또는 HOLD)
      const wrote = isJudge
        ? ([...orderIds()].some((f) => !job.before?.has(f)) || existsSync(HOLD) || existsSync(ESCALATE))
        : existsSync(reportPath(id));
      // ⚠ 종료코드 0 은 「돌았다」이지 「보고를 냈다」가 아니다. 둘을 따로 적는다.
      log(`■ 종료 — ${id} · exit ${code} · 보고 ${wrote ? "생성됨" : "★없음"}`);

      // 플래그 거절로 **즉시** 죽은 것으로 보이면 최소 형태로 딱 한 번 다시 시도한다.
      // ⚠ 「즉시」가 조건에 꼭 있어야 한다 — 없으면 **진짜 작업 실패도 폴백을 부른다.**
      //    플래그 거절은 인자를 파싱하다 죽는 것이라 1~2초 안에 끝난다. 실제 회차는 분 단위다.
      const instant = Date.now() - startedAt < 5_000;
      if (!wrote && code !== 0 && instant && !minimal && !downgraded && extra.length) {
        downgraded = true;
        log(`⚠ 플래그가 거절된 것으로 보인다 — 최소 형태(-p 만)로 한 번 다시 시도한다.`);
        log(`   ★세션 이어가기가 빠지면 작업 트랙이 매 회차 맥락 없이 시작한다. 이 줄이 남으면 claudeArgs 를 조정해라.`);
        return done(await run(job, true));
      }

      const quota     = !wrote && isQuota(apiErrorStatus, resultText);
      const transient = !wrote && !quota && isTransient(apiErrorStatus);
      record({ key, id, startedAt, endedAt: Date.now(), exit: code, report: wrote, minimal,
               ctx: { start: meter.startCtx, startWrite: meter.startWrite,
                      peak: meter.peakCtx, end: meter.endCtx,
                      thinking: meter.thinking, tools: meter.tools },
               ...(quota ? { quota: true, apiErrorStatus, resultText } : {}),
               ...(transient ? { transient: true, apiErrorStatus } : {}) });
      writeEta({ state: wrote ? "report-ready" : quota ? "quota-hold" : (transient ? "transient-retry" : "ended-no-report"), id,
                 ...(quota ? { quotaNote: resultText } : {}),
                 endedAt: Date.now(), endedIso: ts(),
                 note: wrote ? "보고가 나왔다. 판단 트랙이 지금 깨면 된다." : "보고 없이 끝났다. HOLD 를 봐라." });

      if (quota) {
        log(`⏸ 사용 한도다(API 429) — 지시서 탓이 아니다. 시도 횟수에 세지 않는다.`);
        log(`   ${resultText}`);
        hold(`${id} — 사용 한도에 걸려 회차가 죽었다(API 429).\n` +
             `# ${resultText}\n` +
             `# ★한도 429 는 물러났다 다시 해도 안 된다 — 위 시각이 지난 뒤 이 파일을 지워라.\n` +
             `# 히스토리에 「한도」로 적었으므로 시도 횟수를 안 먹는다. 지우면 같은 지시서가 그대로 다시 돈다.`);
        return done(false);
      }

      if (transient) {
        const tries = history().filter((h) => h.key === key && h.transient).length;
        log(`⟳ 일시적 오류(API ${apiErrorStatus}) — 지시서 탓이 아니다. 시도 횟수에 세지 않는다 (${tries}/${TRANSIENT_MAX}).`);
        if (tries >= TRANSIENT_MAX) {
          hold(`${id} — 일시적 오류(API ${apiErrorStatus})가 ${tries}번 이어졌다.\n` +
               `# 서버 혼잡이 길어지고 있다. 잠시 뒤 이 파일을 지우면 다시 시도한다.`);
        } else {
          const backoff = Math.min(15, 2 * 2 ** tries);   // 4 · 8 · 15분
          log(`   ${backoff}분 뒤 같은 지시서를 다시 기동한다.`);
          await sleep(backoff * 60_000);
        }
        return done(false);
      }

      if (!wrote) {
        hold(
          isJudge
          ? `${id} 판정 — 지시서도 ESCALATE 도 HOLD 도 안 남겼다(exit ${code}).\n` +
            `# 판정이 끝났는데 다음 회차가 없다. 사람이 봐야 한다.\n` +
            `# 보고를 고쳐 쓰면 판정이 다시 돈다.`
          : `${id} — 기동했으나 보고가 없다(exit ${code}).\n` +
          `# 히스토리에 적었으므로 이 지시서는 저절로 다시 기동되지 않는다.\n` +
          `# 다시 돌리려면: 지시서를 손보거나(수정시각이 바뀌면 새 회차가 된다) HISTORY.jsonl 의 그 줄을 지운다.`
        );
      }
      done(wrote);
    });
  });
}

/**
 * ★대기 — 파일 이벤트가 오면 즉시, 아니면 복구 주기까지.
 *
 * 주 감시는 `fs.watch` 이고 폴링은 **이벤트 유실 대비 복구 장치**로 내려간다.
 * ⚠ 폴링을 없애지 않는다 — `fs.watch` 는 네트워크 드라이브·동기화 폴더·일부 플랫폼에서
 *   **조용히 아무것도 안 준다.** 그러면 사이클이 멈춘 채 아무도 모른다.
 */
/**
 * `ESCALATE` 하나당 **딱 한 번** 클라우드 세션을 깨운다.
 * ⚠ 실패해도 사이클을 멈추지 않는다 — 깨우기는 편의고, 파일이 정본이다.
 */
/**
 * 화면에 창을 띄운다 — 터미널을 안 보고 있을 때를 위한 것이다.
 * ⚠ 실패해도 사이클을 멈추지 않는다. 알림은 편의고 **파일이 정본이다.**
 */
function toastEscalate(title, canFire) {
  if (!cfg.notify?.toast) return;
  const line2 = canFire
    ? "클라우드 판정 세션을 깨웠다. 폰 알림을 봐라."
    : "코워크에서 새 작업을 하나 열어라 — 또는 ANSWER 에 한 줄만 적어라.";
  const msg = `${title}\n\n${line2}\n\n질문: ${ESCALATE}\n답:   ${ANSWER}`;
  try {
    if (process.platform === "win32") {
      // PresentationFramework 는 윈도에 기본 포함이라 설치가 필요 없다.
      const ps = `Add-Type -AssemblyName PresentationFramework; ` +
        `[System.Windows.MessageBox]::Show(@'\n${msg.replaceAll("'", "''")}\n'@,` +
        `'다리 — 사람이 판정할 차례다','OK','Information') | Out-Null`;
      spawn("powershell", ["-NoProfile", "-WindowStyle", "Hidden", "-Command", ps],
            { detached: true, stdio: "ignore" }).unref();
    } else if (process.platform === "darwin") {
      spawn("osascript", ["-e", `display notification ${JSON.stringify(title)} with title "다리 — 판정 차례"`],
            { detached: true, stdio: "ignore" }).unref();
    } else {
      spawn("notify-send", ["다리 — 판정 차례", title], { detached: true, stdio: "ignore" }).unref();
    }
  } catch { /* 알림 실패로 감시를 멈추지 않는다 */ }
}

const TG_OFFSET = join(BRIDGE, "TG_OFFSET");

/** 토큰: 환경변수 → 파일(KEY=VALUE 줄) 순. 없으면 텔레그램 기능이 통째로 꺼진다. */
function tgToken() {
  const t = cfg.notify?.telegram;
  if (!t) return "";
  const fromEnv = process.env[t.tokenEnv || "TG_BOT_TOKEN"];
  if (fromEnv) return fromEnv.trim();
  if (t.tokenFile) {
    try {
      const raw = readFileSync(join(ROOT, t.tokenFile), "utf8");
      const m = raw.match(new RegExp(`^\\s*${t.tokenEnv || "TG_BOT_TOKEN"}\\s*=\\s*(.+)$`, "m"));
      if (m) return m[1].trim().replace(/^["']|["']$/g, "");
    } catch { /* 없으면 없는 것이다 */ }
  }
  return "";
}
const tgOn = () => !!tgToken() && !!cfg.notify?.telegram?.chatId;

async function tgSend(text) {
  const tok = tgToken(); const chat = cfg.notify?.telegram?.chatId;
  if (!tok || !chat) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${tok}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      // 4096자 제한. 마크다운은 끈다 — 보고 본문에 특수문자가 많아 파싱 오류가 잦다.
      body: JSON.stringify({ chat_id: chat, text: String(text).slice(0, 3900), disable_web_page_preview: true }),
    });
    if (!res.ok) log(`   ⚠ 텔레그램 전송 실패 HTTP ${res.status} — ${(await res.text()).slice(0, 160)}`);
    return res.ok;
  } catch (e) { log(`   ⚠ 텔레그램 전송 실패 — ${e?.message ?? e}`); return false; }
}

/**
 * 켄의 답장을 집어 온다. **긴 폴링을 쓰지 않는다**(감시기 루프를 막으면 안 된다) —
 * 이미 도는 루프에 얹어 짧게 확인만 한다.
 * ⚠ `offset` 을 저장하지 않으면 같은 답장을 영원히 다시 읽는다.
 */
async function tgPoll() {
  const tok = tgToken(); const chat = String(cfg.notify?.telegram?.chatId ?? "");
  if (!tok || !chat) return null;
  let offset = 0;
  try { offset = Number(readFileSync(TG_OFFSET, "utf8").trim()) || 0; } catch {}
  try {
    const res = await fetch(`https://api.telegram.org/bot${tok}/getUpdates?timeout=0&offset=${offset}`);
    if (!res.ok) return null;
    const j = await res.json();
    let last = null, maxId = offset;
    for (const u of j.result ?? []) {
      maxId = Math.max(maxId, (u.update_id ?? 0) + 1);
      const m = u.message ?? u.edited_message;
      if (!m?.text) continue;
      if (String(m.chat?.id ?? "") !== chat) continue;      // 남의 채팅은 무시한다
      last = m.text.trim();
    }
    if (maxId !== offset) writeFileSync(TG_OFFSET, String(maxId));
    return last;
  } catch { return null; }
}

/**
 * 코워크 세션을 깨운다. **한 ESCALATE 당 한 번만.**
 * ⚠ 실패해도 사이클을 멈추지 않는다 — 못 깨우면 텔레그램/창으로 사람이 받는다.
 */
function wakeCowork(mtime) {
  const sid = cfg.notify?.cowork?.sessionId;
  if (!sid) return false;
  const key = `wake@${Math.floor(mtime)}`;
  if (attemptsFor(key) >= 1) return false;
  const prompt = (cfg.notify.cowork.promptTemplate || "")
    .replaceAll("{escalatePath}", rel(ESCALATE))
    .replaceAll("{protocolPath}", cfg.protocolPath ?? rel(join(BRIDGE, "README.md")))
    .replaceAll("{statePath}",    rel(join(BRIDGE, "STATE.md")))
    .replaceAll("{ordersDir}",    rel(ORDERS));
  record({ key, id: "wake", startedAt: Date.now(), endedAt: Date.now(), exit: 0 });
  try {
    const { bin, kind } = resolveBin(cfg.claudeBin);
    const args = ["-p", prompt, "--cloud", sid];
    const child = kind === "cmd"
      ? spawn(`"${bin}" ${args.map((x) => `"${String(x).replaceAll('"', '\\"')}"`).join(" ")}`,
              { cwd: ROOT, shell: true, detached: true, stdio: "ignore" })
      : spawn(bin, args, { cwd: ROOT, detached: true, stdio: "ignore" });
    child.unref();
    log(`   ☁ 코워크 세션을 깨웠다 — ${sid}`);
    return true;
  } catch (e) { log(`   ⚠ 코워크 깨우기 실패 — ${e?.message ?? e}`); return false; }
}

async function fireCloud(body, mtime) {
  const { fireUrl, tokenEnv, maxChars } = cfg.notify ?? {};
  if (!fireUrl) return;
  const key = `fire@${Math.floor(mtime)}`;
  if (attemptsFor(key) >= 1) return;                 // 같은 질문으로 두 번 깨우지 않는다
  const token = process.env[tokenEnv || "CC_ROUTINE_TOKEN"];
  if (!token) { log(`   ⚠ ${tokenEnv || "CC_ROUTINE_TOKEN"} 가 비어 있다 — 클라우드 세션을 못 깨운다(나머지는 그대로 돈다)`); return; }
  record({ key, id: "fire", startedAt: Date.now(), endedAt: Date.now(), exit: 0 });
  try {
    const res = await fetch(fireUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "anthropic-version": "2023-06-01",
        // ⚠ 이 줄이 없으면 거절당한다. 연구 프리뷰라 날짜가 바뀔 수 있다 —
        //   401/400 이 나면 문서에서 이 값을 다시 확인해라.
        "anthropic-beta": cfg.notify?.beta || "experimental-cc-routine-2026-04-01",
      },
      body: JSON.stringify({ text: String(body).slice(0, maxChars ?? 12000) }),
    });
    const txt = await res.text().catch(() => "");
    if (res.ok) {
      let url = "";
      try { url = JSON.parse(txt).url || JSON.parse(txt).session_url || ""; } catch {}
      log(`   ☁ 클라우드 판정 세션을 깨웠다${url ? ` — ${url}` : ""}`);
    } else {
      log(`   ⚠ 깨우기 실패 HTTP ${res.status} — ${txt.slice(0, 200)}`);
    }
  } catch (e) {
    log(`   ⚠ 깨우기 실패 — ${e?.message ?? e}`);
  }
}

function waitForChange(ms, watchDirs) {
  return new Promise((done) => {
    let settled = false;
    const finish = (why) => { if (settled) return; settled = true; clearTimeout(t); ws.forEach((w) => { try { w.close(); } catch {} }); done(why); };
    const t = setTimeout(() => finish("timer"), ms);
    const ws = [];
    for (const d of watchDirs) {
      try {
        const w = fsWatch(d, { persistent: false }, (_e, name) => {
          // `.part` 는 아직 쓰는 중이다. 확정된 `.md` 만 깨운다.
          if (!name || String(name).endsWith(".part")) return;
          finish("event");
        });
        ws.push(w);
      } catch { /* 이 디렉터리는 감시 못 한다 — 폴링이 받는다 */ }
    }
    if (ws.length === 0) { /* 전부 실패해도 타이머가 살아 있다 */ }
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  log("─".repeat(64));
  log(`감시 시작 — ${rel(ORDERS)} ↔ ${rel(REPORTS)} · 파일 이벤트 + 복구검사 ${cfg.pollMs / 1000}초`);
  log(`저장소: ${ROOT}`);
  log(`권한: ${cfg.claudeArgs.join(" ") || "(없음)"} · 한 지시서 최대 ${cfg.maxAttempts}회`);
  log(`멈추려면: ${rel(HOLD)} 파일을 만들어라`);

  if (existsSync(INFLIGHT)) {
    const prev = readFileSync(INFLIGHT, "utf8").trim().replace(/\n/g, " · ");
    log(`⚠ 이전 실행 흔적(INFLIGHT: ${prev}) — 정리하고 시작한다`);
    try { rmSync(INFLIGHT, { force: true }); } catch {}
  }

  const since = sinceMs();
  log(`기준시: ${ts(since)} — 그 이전 지시서는 이력이라 안 건드린다`);
  const h = history();
  if (h.length) log(`히스토리 ${h.length}건 · 마지막: ${h.at(-1).id} (보고 ${h.at(-1).report ? "있음" : "없음"})`);

  if (tgOn()) {
    // ★붙었는지는 **첫 메시지로만** 알 수 있다. 설정만 보고 「됐겠지」 하면 정작 필요할 때 조용하다.
    await tgSend(`🌉 감시기 시작 — ${rel(ROOT)}\n판정이 필요하면 여기로 묻는다. 답장하면 그대로 반영된다.`);
    log("📱 텔레그램 연결됨 — 기동 알림을 보냈다");
  } else if (cfg.notify?.telegram?.chatId) {
    log(`⚠ 텔레그램 chatId 는 있는데 토큰이 없다 — ${cfg.notify.telegram.tokenEnv} 또는 ${cfg.notify.telegram.tokenFile}`);
  }

  let lastIdle = "";
  for (;;) {
    // ★ESCALATE — 판정 하나가 사람 몫이다. 사이클은 멀쩡하니 문구가 다르다.
    // ★답이 들어왔으면 — 판단 트랙을 다시 깨워 **끝까지 마무리**시킨다.
    if (existsSync(ESCALATE) && existsSync(ANSWER) && !existsSync(HOLD)) {
      const amt = statSync(ANSWER).mtimeMs;
      const key = `answer@${Math.floor(amt)}`;
      if (attemptsFor(key) < 1) {
        lastIdle = "";
        const before = orderIds();
        log(`✅ 답이 들어왔다 — 판단 트랙을 다시 깨운다 (${rel(ANSWER)})`);
        await run({ id: "answer", key, tried: 0, judge: true, resume: true, before });
        const st = ts().replace(/[: ]/g, "-");
        const madeOrder = [...orderIds()].some((f) => !before.has(f));
        // ★답은 **쓰였든 안 쓰였든** 소비된 것이다.
        //   안 치우면 같은 답으로 무한히 다시 돈다.
        try { renameSync(ANSWER, `${ANSWER}.${st}.answered`); } catch {}
        if (madeOrder) {
          try { renameSync(ESCALATE, `${ESCALATE}.${st}.answered`); } catch {}
          log("✅ 판정 마무리 — 다음 회차로 이어간다");
          if (tgOn()) await tgSend("✅ 정리됐다. 다음 회차를 시작한다.");
        } else if (existsSync(ESCALATE)) {
          // ★판단 트랙이 「그 답으로는 못 움직인다」며 질문을 **다시 썼다.**
          //   그러면 그건 실패가 아니라 **되물음**이다 — 대화가 한 번 더 도는 것뿐이다.
          log("↩ 판정이 질문을 다시 썼다 — 되물음이다. 다시 묻는다");
        }
        await sleep(2_000);
        continue;
      }
    }

    if (existsSync(ESCALATE) && !existsSync(HOLD)) {
      const body = (() => { try { return readFileSync(ESCALATE, "utf8").trim(); } catch { return ""; } })();
      const why = body.split("\n")[0];
      // ★같은 질문은 한 번만, **고쳐 쓴 질문은 다시** 보낸다 — 열쇠는 파일 수정시각이다.
      const escKey = `esc@${Math.floor(statSync(ESCALATE).mtimeMs)}`;
      const fresh = attemptsFor(escKey) < 1;
      if (fresh) record({ key: escKey, id: "escalate", startedAt: Date.now(), endedAt: Date.now(), exit: 0 });
      if (fresh) {
        // ★놓치면 사이클이 서 있는 채로 밤을 샌다. **한 번은 크게** 보여 준다.
        //   \x07 은 터미널 벨이다 — 다른 창을 보고 있어도 들린다.
        process.stdout.write("\x07");
        const bar = "━".repeat(64);
        console.log(`\n${bar}\n🔺 사람이 판정할 차례다 — ${rel(ESCALATE)}\n${bar}`);
        console.log(body.length > 2400 ? body.slice(0, 2400) + "\n… (나머지는 파일에)" : body);
        console.log(`${bar}\n★답: ${rel(ANSWER)} 에 한 줄. 그러면 나머지는 자동으로 끝난다.\n${bar}\n`);
        log(`🔺 ESCALATE — 사람이 판정할 차례다${why ? ` · ${why}` : ""}`);
        if (cfg.openEscalate) {
          // ⚠ 여는 데 실패해도 사이클을 멈추지 않는다 — 알림은 편의지 장치가 아니다.
          try {
            const plat = process.platform;
            if (plat === "win32")      spawn("cmd", ["/c", "start", "", ESCALATE], { detached: true, stdio: "ignore" }).unref();
            else if (plat === "darwin") spawn("open", [ESCALATE], { detached: true, stdio: "ignore" }).unref();
            else                        spawn("xdg-open", [ESCALATE], { detached: true, stdio: "ignore" }).unref();
            log("   (질문 파일을 열었다 — 안 뜨면 openEscalate 를 false 로 두고 직접 열어라)");
          } catch { /* 알림 실패로 감시를 멈추지 않는다 */ }
        }
        toastEscalate(why, !!cfg.notify?.fireUrl && !!process.env[cfg.notify?.tokenEnv || "CC_ROUTINE_TOKEN"]);
        const woke = wakeCowork(statSync(ESCALATE).mtimeMs);
        await fireCloud(body, statSync(ESCALATE).mtimeMs);
        if (tgOn()) {
          const head = woke
            ? "🔺 판정이 올라갔다 — 코워크가 보고 있다.\n(사람 확인이 필요하면 코워크가 따로 부른다.)\n\n"
            : "🔺 판정이 필요하다\n\n";
          const tail = woke ? "" : "\n\n— 답장하면 그대로 반영된다. **번호가 아니어도 된다** — " +
            "\"곡선 표본이 다르지 않나\" 같은 되물음도 괜찮다. 그러면 좁힌 질문으로 다시 묻는다.";
          const ok = await tgSend(`${head}${body}${tail}`);
          if (ok) log("   📱 텔레그램으로 보냈다 — 답장하면 자동으로 이어간다");
        }
      }
      if (lastIdle !== "esc") log(`   ★답은 ${rel(ANSWER)} 에 **한 줄**만 적으면 된다 — 그러면 나머지는 자동으로 끝난다.`);
      if (lastIdle !== "esc") log(`   (직접 지시서를 넣어도 이어간다.)`);
      lastIdle = "esc";
      // ★답장 확인 — 이건 HTTP 한 번이다. Claude 를 안 깨운다.
      if (tgOn() && !existsSync(ANSWER)) {
        const reply = await tgPoll();
        if (reply) {
          writeFileSync(ANSWER, `${reply}\n# 텔레그램 답장 · ${ts()}\n`);
          log(`   📱 답장을 받았다 — ANSWER 에 적었다: ${reply.slice(0, 80)}`);
          await tgSend("받았다. 이어서 처리한다.");
          continue;
        }
      }
      await waitForChange(cfg.pollMs, [ORDERS, BRIDGE]);
      continue;
    }

    if (existsSync(HOLD)) {
      const why = (() => { try { return readFileSync(HOLD, "utf8").trim().split("\n")[0]; } catch { return ""; } })();
      if (lastIdle !== "hold") {
        log(`⏸ HOLD — 기동하지 않는다${why ? ` · ${why}` : ""}`);
        if (tgOn()) await tgSend(`⏸ 사이클이 섰다 (HOLD)\n${why}\n\n고칠 것이 있다는 뜻이다. HOLD 파일을 지우면 이어간다.`);
      }
      lastIdle = "hold";
      await waitForChange(cfg.pollMs, [BRIDGE]);
      continue;
    }

    // ★사람이 같은 저장소에서 동시에 작업 중이면 기동하지 않는다.
    //   감시기는 **별도 프로세스**를 띄운다 — 편집기(VS Code 등)의 Claude Code 패널을
    //   조종하는 게 아니다. 둘이 같은 작업 트리를 동시에 고치면 커밋이 서로를 덮는다.
    //   `.git/index.lock` 은 그 순간의 가장 싼 신호다(git 작업이 진행 중이라는 뜻).
    if (existsSync(join(ROOT, ".git", "index.lock"))) {
      if (lastIdle !== "gitlock") log("⏸ .git/index.lock — 누가 저장소를 쓰고 있다. 이번 폴링은 건너뛴다");
      lastIdle = "gitlock";
      await sleep(Math.min(cfg.pollMs, 15_000));
      continue;
    }

    const { job, notes } = pending(since) ?? { job: null, notes: [] };

    // ★양방향 — 안 돌린 지시서가 없으면 판정할 보고가 있는지 본다.
    if (!job && cfg.judge?.enabled) {
      const jj = pendingJudge(since);
      if (jj) {
        lastIdle = "";
        jj.before = orderIds();
        await run(jj);
        await sleep(2_000);
        continue;
      }
    }

    if (!job) {
      const msg = `… 안 돌린 지시서 없음 — 대기${notes.length ? ` (${notes.join(" · ")})` : ""}`;
      if (lastIdle !== msg) log(msg);
      lastIdle = msg;
      // ★여기가 이벤트 감시의 자리다 — 새 지시서가 오면 즉시 깬다.
      await waitForChange(cfg.pollMs, [ORDERS, REPORTS, BRIDGE]);
      continue;
    }

    lastIdle = "";
    // ★사람이 판정을 끝내고 지시서를 넣었다 — ESCALATE 는 그것으로 답이 됐다.
    if (existsSync(ESCALATE)) {
      try { renameSync(ESCALATE, ESCALATE + ".answered"); log("🔺 ESCALATE 해소 — 사람이 지시서를 넣었다"); } catch {}
    }
    await run(job);
    await sleep(2_000);   // 방금 끝났다 — 다음 지시서가 이미 있는지 바로 본다
  }
}

main();
