#!/usr/bin/env node
/**
 * watch.mjs — 트랙 다리 감시기
 *
 * 하는 일 하나뿐이다:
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
  readdirSync, existsSync, appendFileSync, statSync,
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
  promptTemplate:
    "{orderPath} 를 읽고 지시대로 작업해라. " +
    "검증(타입검사·lint·테스트)은 네 회차 안에서 스크립트로 돌리고 결과만 보고해라. " +
    "보고는 둘로 나눈다 — 판정에 필요한 것만 {reportPath} 에(60줄 이내), " +
    "전건 목록·로그·diff 같은 재현 재료는 {reportDetailPath} 에. " +
    "요약에서 빠지면 안 되는 것: 발견 · 판정을 가르는 수(분자와 분모) · 지시서와 충돌하는 것 · " +
    "네 판단과 근거 한 줄 · 게이트 결과. " +
    "각각 .part 로 쓴 뒤 이름을 바꿔라(부분 읽힘 방지). 대화에 본문을 붙여넣지 마라. " +
    "권한이 거부돼 못 한 일이 있으면 그 명령을 그대로 적어라(조용히 넘어가지 마라).",
};

const CFG_PATH = join(BRIDGE, "bridge.config.json");
const cfg = { ...DEFAULTS, ...(existsSync(CFG_PATH) ? JSON.parse(readFileSync(CFG_PATH, "utf8")) : {}) };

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
const HISTORY  = join(BRIDGE, "HISTORY.jsonl");
const RUNS     = join(BRIDGE, "runs");
const ETA      = join(BRIDGE, "ETA");

const ORDER_RE = new RegExp(`^${cfg.orderPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(.+)\\.md$`);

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
function summarizeStreamLine(obj) {
  const t = obj?.type;
  if (t === "system") {
    const sub = obj.subtype || "";
    if (sub === "init") {
      const n = (a) => (Array.isArray(a) ? a.length : 0);
      return `초기화 · 도구 ${n(obj.tools)} · MCP ${n(obj.mcp_servers)} · 모델 ${obj.model ?? "?"}`;
    }
    return `system:${sub}`;
  }
  if (t === "assistant" || t === "user") {
    const blocks = obj.message?.content;
    if (!Array.isArray(blocks)) return null;
    const out = [];
    for (const b of blocks) {
      if (b.type === "tool_use") {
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
    return `결과 ${err}${sec}${turns}`;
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
    const extra = minimal ? [] : cfg.claudeArgs;
    const prompt = cfg.promptTemplate
      .replaceAll("{orderPath}",  rel(orderPath(id)))
      .replaceAll("{reportPath}", rel(reportPath(id)))
      .replaceAll("{reportDetailPath}", rel(join(REPORTS, `${cfg.reportPrefix}${id}.detail.md`)));

    const startedAt = Date.now();
    const { bin, kind } = resolveBin(cfg.claudeBin);
    // stream-json 은 --verbose 가 필수다(문서 명시).
    const streamArgs = cfg.stream && !minimal
      ? ["--output-format", "stream-json", "--verbose"] : [];
    const args = [...extra, ...streamArgs, "-p", prompt];

    log(`▶ 기동 — ${id}  (${bin} ${extra.join(" ")} -p …)${tried ? ` · ${tried + 1}회째` : ""}`);
    log(streamArgs.length
      ? `  📡 진행을 실시간으로 흘린다 · 원본 JSONL: ${rel(join(RUNS, id + ".jsonl"))}`
      : `  ⏳ ${cfg.claudeBin} -p 는 **끝날 때까지 아무것도 안 찍는다.** 조용한 것이 정상이다.`);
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
      log(`  … ${id} 진행 중 (${min}분)`);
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
      const wrote = existsSync(reportPath(id));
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
          `${id} — 기동했으나 보고가 없다(exit ${code}).\n` +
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

  let lastIdle = "";
  for (;;) {
    if (existsSync(HOLD)) {
      const why = (() => { try { return readFileSync(HOLD, "utf8").trim().split("\n")[0]; } catch { return ""; } })();
      if (lastIdle !== "hold") log(`⏸ HOLD — 기동하지 않는다${why ? ` · ${why}` : ""}`);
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
    if (!job) {
      const msg = `… 안 돌린 지시서 없음 — 대기${notes.length ? ` (${notes.join(" · ")})` : ""}`;
      if (lastIdle !== msg) log(msg);
      lastIdle = msg;
      // ★여기가 이벤트 감시의 자리다 — 새 지시서가 오면 즉시 깬다.
      await waitForChange(cfg.pollMs, [ORDERS, BRIDGE]);
      continue;
    }

    lastIdle = "";
    await run(job);
    await sleep(2_000);   // 방금 끝났다 — 다음 지시서가 이미 있는지 바로 본다
  }
}

main();
