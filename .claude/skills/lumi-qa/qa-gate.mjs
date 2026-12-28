#!/usr/bin/env node
/**
 * Lumi QA Gate — token-efficient static QA for the web-first stack
 * (Cafe24 PHP backend + portable JS engine + vanilla-JS web client).
 *
 * Runs every deterministic check this project currently supports and prints ONE
 * compact summary (~30 lines), so the LLM reads a small report instead of source
 * files or full logs. This file is the single source of truth for the static
 * rules that the PostToolUse hook (.claude/hooks/edit-guard.mjs) mirrors.
 *
 * Layout (lumi-plan-v2 §1.3): engine/(JS) · web/+public/(client) · api/+cron/(PHP) · i18n/ · content/
 * Greenfield-aware: absent dirs/tools auto-SKIP rather than FAIL.
 *
 * Usage:
 *   node .claude/skills/lumi-qa/qa-gate.mjs            # full
 *   node .claude/skills/lumi-qa/qa-gate.mjs --fast     # skip tests (scans + lint)
 *   node .claude/skills/lumi-qa/qa-gate.mjs --json
 */
import { execSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, existsSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runGoldenLint, summarize as summarizeGolden, L7_CONTENT_SLOTS, v2GateSuffix } from "./golden-lint.mjs";
import { findMismatches, extractMarkupBlocks } from "../../../tools/markup-wellformed.mjs";
import { PAIRS as COMP_PAIRS, compareBind, unapprovedBind,loadTokens as loadCompTokens } from "../../../tools/comp-mirror-diff.mjs";
import { PAIR_EXCEPTIONS as COMP_EXCEPTIONS, mapRows as compMapRows, MARGIN_WARN } from "../../../tools/comp-mirror-diff.mjs";
import { coverage as blockCoverage, summarize as blockSummarize, NORMALIZED_EXACT_MAX as NORM_MAX, LOOSE_ANCHOR_MAX as LOOSE_MAX, SUMMARY_KEYS as BLOCK_COUNT_KEYS, ART_MIRROR as BLOCK_ART_MIRROR } from "../../../tools/comp-block-coverage.mjs";
// ★분모는 **정본에서 센다** — 아트보드 총수를 손으로 적으면 그 숫자가 또 하나의 사본이 된다(`0080`).
import { artboardIds as allArtboardIds } from "../../../tools/comp-mirror-diff.mjs";
import { BLOCKS as COMP_BLOCKS, appliesTo as compApplies } from "../../../tools/comp-block-manifest.mjs";
import { matrix as compMatrix, counts as compCounts, reviewCounts as compReviewCounts, conflictCounts as compConflictCounts, closeWhenAudit as compCloseWhen, COUNT_KEYS as COV_COUNT_KEYS, REVIEWS as COV_REVIEW_KEYS, incomingMatrix as compIncomingMatrix } from "../../../tools/comp-coverage-matrix.mjs";
import { surfaceMap as reasonSurfaceMap, report as reasonReport, KNOWN_UNREACHABLE as REASON_KNOWN_UNREACHABLE } from "../../../tools/reason-reach.mjs";
import { REASON_SOURCES } from "../../../web/reasonSource.js";
import { inventory as checkInventory, REQUIRES_BLINDSPOT, UNDECLARED_MAX, FLIPPED_MAX } from "../../../tools/check-inventory.mjs";
import { analyze as tokenUsage, INTENTIONAL_UNUSED } from "../../../tools/token-usage.mjs";
import { badgeIdentity } from "../../../tools/comp-mirror-diff.mjs";
import { audit as axisAudit, CONDITIONAL_KNOWN as AXIS_KNOWN } from "../../../tools/gate-axis-audit.mjs";
import { runRitualLint, summarize as summarizeRitual } from "./ritual-lint.mjs";
import { runTokenRoleLint, summarize as summarizeTokenRole } from "./token-role-lint.mjs";
import { checkPolicyNotices, POLICY_COUNT, POLICY_SCAN, checkPromiseInstruments } from "./policy-notices.mjs";
import { scan as crlfScan } from "../../../tools/crlf-check.mjs";
import { audit as ignoreAudit } from "../../../tools/ignore-audit.mjs";
import { axisTag } from "../../../tools/snapshot-axes.mjs";
import { snapshotDriftAll, MISSING_READ_AT, COMP_HISTORY } from "../../../tools/etag-clock.mjs";
import { chainAudit } from "../../../tools/bridge-round.mjs";
import { releaseAudit } from "../../../tools/release-gate.mjs";
import { scan as scanOutput } from "../../../tools/output-hygiene.mjs";
import { probe as requestProbe, REQUESTS, SNAPSHOT as REQ_SNAPSHOT, kindCounts, awaitingReimport,
  activeOf, pendingOf, KIND_COUNT_KEYS } from "../../../tools/request-probe.mjs";
import { coverage as renderCoverage } from "../../../tools/render-coverage.mjs";
import { unrouted as unroutedScreens, landedScreens } from "../../../tools/screen-route.test.mjs";
import { stripStrings } from "../../../tools/strip-strings.mjs";
import { strictKeys } from "../../../tools/_strict-keys.mjs";
import { audit as silentReadAudit, FAKE_INTERP_KNOWN } from "../../../tools/silent-read.mjs";
import { skipVerdict } from "../../../tools/qa-skip-verdict.mjs";
import { isTimeoutError, isMaxBufferError, testsMaxBuffer, testsTimeoutMs, testsVerdict, testsFailDetail, testsLastFile } from "../../../tools/qa-tests-verdict.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const FAST = process.argv.includes("--fast");
const JSON_OUT = process.argv.includes("--json");

const results = [];
const add = (status, name, detail, log) => results.push({ status, name, detail, log });
/* ★0332 qa-b4b5 — 타임아웃을 실패와 가른다(`timedOut` · 판정 = tools/qa-tests-verdict.mjs `isTimeoutError`).
 *   옛 판은 둘 다 `ok:false` 라 상한 초과가 「failed — 개수 미추출」로 읽혔다. `durationMs` 는 매 실행 찍는다. */
function run(cmd, cwd = ROOT, timeout = 240000) {
  const t0 = Date.now();
  try {
    /* ★CI-1(0430) — maxBuffer 를 준다(기본 1 MiB 는 TAP 전수 출력에 모자라 CI 에서 거짓 「개수 미추출」을 냈다). 한도는 tools/qa-tests-verdict.mjs `testsMaxBuffer`. */
    const out = execSync(cmd, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout, maxBuffer: testsMaxBuffer(process.env) });
    return { ok: true, out, timedOut: false, bufferExceeded: false, durationMs: Date.now() - t0 };
  } catch (e) {
    const durationMs = Date.now() - t0;
    return { ok: false, out: `${e.stdout || ""}${e.stderr || ""}`, timedOut: isTimeoutError(e, { durationMs, timeoutMs: timeout }), bufferExceeded: isMaxBufferError(e), durationMs };
  }
}
const tail = (s, n = 15) => s.trim().split(/\r?\n/).slice(-n).join("\n");
const norm = (p) => p.replace(/\\/g, "/");
/**
 * 컴프 원자료 부재 판정 — `_comp-import/` 는 **`.gitignore:63`** 이라 CI·타 기계에 없다.
 *   없으면 comp 계열 축은 `FAIL(확인 불가)` 이 아니라 **SKIP(검사 불가)** 여야 한다 —
 *   위반이 있는 것과 **원자료가 없는 것**은 다른 사건이다(ritual-lint `검사 불가` 선례).
 *   실측: 2026-08-10 첫 CI push 에서 이 부재로 테스트 4건이 죽었고,
 *   `unit` 잡이 거기서 멈춰 **qa-gate 는 아예 실행되지 않았다.**
 *   즉 comp 5축은 CI 에서 **한 번도 돈 적이 없다** — 로컬 전용 축이다.
 */
const COMP_LIVE = join(ROOT, "_comp-import/live-Yeona-Redesign.dc.html");
const COMP_MISSING = !existsSync(COMP_LIVE);
const COMP_SKIP = "컴프 스냅샷 부재(_comp-import/ = .gitignore) — **검사 불가**(0 위반 아님)";
// ⚠️ **미해소 — 읽는 사람이 옛 수치를 _현재_ 로 오독한다**(형태 ⑬의 출력 판).
//    `comp fidelity`·`comp map`·`comp block` 은 SKIP 인데 detail 이 **직전 실행의 수치**를 그대로 보인다
//    (`등록 3 · 예외 1 · 미등록 28/32` 등). 상태만 SKIP 이고 숫자는 그대로다.
//    ★두 번 고치려다 두 번 다 `gate-axis-audit` 을 깨뜨렸다 — detail 을 교체하든 접두를 붙이든
//    `callArgs`(이미 "모범 아님"으로 판정한 파서)가 `comp block` 의 조건부 계수 축을 못 보게 된다
//    (등재 1 → 관측 0). **수치를 지우면 감사가 죽고, 남기면 사람이 오독한다.**
//    → 해소는 `callArgs` 를 균형 파서로 올린 뒤(파서 대장 상위 항목). 그때까지 **이 위험을 명시한다.**
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/[^\n]*/g, "$1");
function walk(dir, exts, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir)) {
    if (["node_modules", "dist", ".git", ".expo", "vendor"].includes(e)) continue;
    const p = join(dir, e), st = statSync(p);
    if (st.isDirectory()) walk(p, exts, acc);
    else if (exts.test(e)) acc.push(p);
  }
  return acc;
}
const hasPkg = existsSync(join(ROOT, "package.json"));
const pkg = hasPkg ? JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) : { scripts: {}, dependencies: {}, devDependencies: {} };

// 1. ESLint (only if a config exists) -----------------------------------
{
  const hasEslint = ["eslint.config.js", "eslint.config.mjs", ".eslintrc", ".eslintrc.js", ".eslintrc.json"]
    .some((f) => existsSync(join(ROOT, f)));
  if (!hasEslint) add("SKIP", "eslint", "no eslint config yet");
  else {
    const r = run("npx eslint . --no-error-on-unmatched-pattern");
    const m = r.out.match(/(\d+)\s+problems?\s+\((\d+)\s+errors?,\s+(\d+)\s+warnings?\)/);
    const errors = m ? +m[2] : r.ok ? 0 : null;
    if (errors === 0) add("PASS", "eslint", `0 err / ${m ? +m[3] : 0} warn`);
    else add("FAIL", "eslint", errors === null ? "could not parse" : `${errors} err`, tail(r.out));
  }
}

// 2. TypeScript typecheck (only if tsconfig — engine types.d.ts/checkJs) -
{
  if (!existsSync(join(ROOT, "tsconfig.json"))) add("SKIP", "tsc --noEmit", "no tsconfig.json yet");
  else {
    const r = run("npx tsc --noEmit");
    const errs = (r.out.match(/error TS\d+/g) || []).length;
    if (r.ok && errs === 0) add("PASS", "tsc --noEmit", "no type errors");
    else add("FAIL", "tsc --noEmit", `${errs} type error(s)`, tail(r.out));
  }
}

// 3. PHP lint (php -l over api/ + cron/, if php available) ---------------
{
  const phpFiles = [...walk(join(ROOT, "api"), /\.php$/), ...walk(join(ROOT, "cron"), /\.php$/)];
  if (!phpFiles.length) add("SKIP", "php -l", "no api/ or cron/ php yet");
  else if (!run("php --version").ok) add("SKIP", "php -l", `php not on PATH (${phpFiles.length} file(s) unchecked)`);
  else {
    const bad = [];
    for (const f of phpFiles) { const r = run(`php -l "${f}"`); if (!r.ok) bad.push(`${norm(f).replace(/^.*\/(api|cron)\//, "$1/")}: ${tail(r.out, 2)}`); }
    if (bad.length) add("FAIL", "php -l", `${bad.length} parse error(s)`, bad.join("\n"));
    else add("PASS", "php -l", `${phpFiles.length} file(s) ok`);
  }
}

// 4. Tests (engine JS — only if a real test script exists) --------------
{
  const t = pkg.scripts?.test;
  const real = t && !/no test specified|^echo/i.test(t);
  if (!real) add("SKIP", "tests", "no test suite yet (see lumi-test)");
  else if (FAST) add("SKIP", "tests", "--fast");
  else {
    /* ★2026-08-20 — 상한을 **240s → 600s**. 스위트가 실측 **283s**(970 테스트)라 옛 상한에 닿아
     *   **테스트 축이 「개수 미추출」로 빨개졌다**(통과했는데 시간 때문에). ⚠️ 상한을 늘리는 것은
     *   느림을 가리는 흔한 수라서 근거를 적는다 — **멈춤은 여전히 잡힌다**(600s 를 넘기면 같은 자리에서
     *   빨개지고, 그 문구가 「실패」와 「개수 미추출」을 갈라 말한다). 수가 늘면 다시 잰다. */
    /* ★2026-10-01(0332 qa-b4b5) — 600s → **1200s · `LUMI_QA_TEST_TIMEOUT_MS` 로 조정**. 같은 수(≈테스트 수 고정)가
     *   기계 부하에 따라 263s~787s 로 흔들려 600s 상한이 거짓 FAIL 을 냈다. 넘기면 여전히 FAIL 이지만 라벨은
     *   「TIMEOUT Ns (판정 불가)」 — 「개수 미추출」·「실패」와 갈린다. 매 실행 `duration_ms` 를 detail 에 찍는다. */
    /* ★2026-10-19(0360 §15-4 T) — 1200s → **2400s**. 조용한 판이 1,064,775 ms 로 옛 상한의 89 % 였고
     *   같은 HEAD 가 부하에 따라 864,888 → 1,542,655 ms(1.78×)로 흔들렸다(시험 2,895 개 · 원자료
     *   `_workspace/0360/G2/`). 1,542,655 ms 는 1200s 를 넘어 거짓 TIMEOUT 이 된다. 판정 문구 · 환경변수는 불변. */
    /* ★2026-11-30(총괄 11/30 06:5x) — 2400s → **3600s**. 시험 3,992 개가 2,394,671~2,792,104 ms 로
     *   옛 상한에 닿거나 넘었다. 느려진 원인 측정은 별도 건이다(상한은 느림을 고치지 않는다). */
    const timeoutMs = testsTimeoutMs(process.env);
    const r = run("npm test --silent", ROOT, timeoutMs);
    /* ★ 대상 N 을 찍는다(2026-08-10) — 그전엔 `passed` 한 낱말뿐이라 **0개를 돌고 exit 0** 인 상태와
     *   776개가 통과한 상태가 **출력에서 같아 보였다.** 검사의 관측 대상이 판정(exit code)뿐이고
     *   모집단은 안 봤다는 뜻이다.
     *   ⚠️ 이 축이 못 보는 것: `node --test` 의 **파일 발견 범위**는 안 본다(파일이 통째로 발견에서
     *     빠지면 N 이 조용히 줄 뿐 여기서는 실패로 보이지 않는다 · N 의 추이로만 드러난다).
     *   리포터별 요약 접두가 다르다 — spec `ℹ tests N` · tap `# tests N` → 둘 다 받는다.
     *   못 뽑으면 **침묵하지 않고** 못 뽑았다고 적는다(형식이 바뀐 것도 신호다). */
    //   판정(개수 추출 · 0개 · TIMEOUT · duration_ms)은 tools/qa-tests-verdict.mjs(순수 · qa-tests-verdict.test.mjs 가 든다).
    const tv = testsVerdict({ ok: r.ok, timedOut: r.timedOut, bufferExceeded: r.bufferExceeded, maxBuffer: testsMaxBuffer(process.env), out: r.out, durationMs: r.durationMs, timeoutMs });
    const { counted, skip } = tv;
    /* ★0356 T3 — 실패면 이름 전부(tail 15 줄은 0355 에서 fail 8 중 7 의 이름을 잃었다) + 원문 전체를 파일로.
     *   fail n + cancelled m ≠ 찍은 이름 수면 상세에 ★INVALID 줄을 붙인다(판정은 이미 FAIL · 집계와 이름을 따로 뽑아 대조). 실패 0 판은 출력 불변. */
    let testsLog = "";
    // ★0358 T7 — 초록 판도 머리 한 줄을 써서 옛 빨강 원문이 이번 판 것처럼 남지 않게 한다(testsLastFile 주석).
    //   겹침·TIMEOUT 판(tv.ran === false)은 안 돌았다 — 직전 진짜 실패 원문을 덮지 않는다.
    {
      let head = "?";
      try { head = execSync("git rev-parse --short HEAD", { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { /* HEAD 모름은 ? */ }
      const lf = testsLastFile({ ok: r.ok, tv, out: r.out, head });
      if (lf.write) {
        try { mkdirSync(join(ROOT, "_workspace"), { recursive: true }); writeFileSync(join(ROOT, "_workspace", "qa-gate-tests-last.txt"), lf.content); } catch { /* 원문 저장 실패는 이름 출력을 막지 않는다 */ }
      }
    }
    if (!r.ok) {
      testsLog = testsFailDetail(r.out, tv).text;
    }
    add(tv.status, "tests", tv.detail, testsLog);
    /* ★qa ⑥(`0329 §3` B3) — skip > 0 이면 **WARN 한 줄**(개수 · 사유 첫 줄). node:test spec
     *   리포터가 건너뛴 시험을 `﹣ <이름> (…ms) # <사유>` 로 찍는다(U+FE63 머리 · `execSync`
     *   파이프로 캡처해도 이 파일에서 쓰는 포맷 — 실측). 사유가 여러 줄이면 **첫 줄만**(둘째
     *   줄부터는 라벨 없이 떨어진다 · `playwright 부재` 류가 전형). ⚠️못 뜨면 **0 으로 뭉개지
     *   않고** 추출 실패라고 적는다(「모른다」≠「0」). */
    /* ★qa 구멍 4(0329 §3 B3) — skip 수를 못 뽑으면(null) 침묵하지 않고 「skip 수 모름」 WARN. 판정은
     *   `tools/qa-skip-verdict.mjs`(순수 · `tools/qa-skip-verdict.test.mjs` 가 상시 든다). */
    const sv = skipVerdict({ counted, skip, out: r.out });
    if (sv) add(sv.level, sv.label, sv.detail);
  }
}

/* ── data-act 키보드 어포던스 린트 (2026-07-29 신설) ──────────────────────────
 * WCAG 2.1.1(Keyboard)·4.1.2(Name/Role/Value): 클릭 핸들러가 붙는 요소는 키보드로도
 * 도달·조작돼야 한다. `<span data-act="back">` 은 cursor:pointer 만 있고 Tab 이 닿지 않는다.
 *
 * ★왜 기계로 막는가: 컴프 이식이 반복되면 같은 마크업이 다시 들어온다. 실제로 back 17곳·
 *   share 4곳이 그렇게 누적됐고, 하네스의 어포던스 계수가 **가시 개수** 축이라 전부 PASS 로
 *   통과했다(키보드 축은 미검증 상태였다).
 *
 * 판정(레거시 소급 금지 원칙):
 *   · 아래 BASELINE 에 없는 신규 위반 → **FAIL**(커밋 차단)
 *   · BASELINE 항목 → WARN(번다운 목록 · 소급 재작성 강요 없음)
 *   · 번다운은 해당 화면을 다루는 웨이브에서 처리하고 BASELINE 에서 지운다(줄어들기만 해야 한다)
 *
 * 영구 면제(설계상 키보드 타깃이 아닌 것):
 *   · share-sheet.js `scrim` — 시트 뒤 배경. 키보드 닫기는 ESC(_overlay.js backGuard)가 담당.
 */
const NEWLINE = String.fromCharCode(10);
const DATA_ACT_FOCUSABLE_TAGS = new Set(["button", "a", "input", "select", "textarea"]);
const DATA_ACT_EXEMPT = new Set(["share-sheet.js:div:scrim"]);
/* 번다운 이력 — 줄어들기만 해야 한다(늘면 정책 위반).
 *   2026-07-29 (6c·6d 웨이브): 22 → 18
 *     · room-create.js editNickname·editInfo → <button>(role="button" 만 있고 포커스 불가였다)
 *     · dating.js unlock(3c 티저 오버레이) → <button>
 *     · room-solo.js qr → **data-region 으로 정정**. 클릭 타깃이 아니라 QR 주입 슬롯이었다
 *       (app.js 가 role="img"+aria-label 을 부여) — room-waiting.js 는 이미 data-region 을 쓴다.
 *       ★교훈: `data-act` 이 "클릭 핸들러"만 뜻하지 않고 **슬롯 선택자**로도 쓰였다.
 *       린트가 슬롯을 버튼으로 바꾸라고 요구하면 안 되므로, 슬롯은 data-region 으로 분리한다. */
/*   2026-11-15 (A11Y-1 · 웨이브 E 행 4): 17 → 0
 *     · 비-button/비-a 였던 19개 자리(홈 7 · 사람 3 · 오늘 1 · 입구 수정 4 · addHour 1 · pickSaved 1 · 방 대기 2)를
 *       `<button type="button" class="act-reset">` 로(리셋 = base.css `:where(.act-reset)` 한 곳). 이 목록의 17 항목이 전부 사라졌다.
 *     · `friend.js:span:gender` 는 성별 칩을 내린 뒤(0162 §3ⓐ) 이미 마크업이 없던 **낡은 항목**이었다(실측: 전 저장소 grep 0).
 *     · 방 대기 summon·toggleSpicy 는 `tabindex="0"` 이라 이 린트가 통과시켰지만 Enter·Space 가 안 닿던 자리다 —
 *       **이 린트의 관측 대상은 「Tab 이 닿나」이고 「Enter·Space 로 실행되나」가 아니다**(좁은 관측 · 잠금 = web/a11yKeyboardActions.test.js 가 role/tabindex 흉내 0 을 단언). */
const DATA_ACT_BASELINE = new Set([]);
const DATA_ACT_RE = /<([a-zA-Z][\w-]*)([^>]*?data-act="([^"]+)"[^>]*?)>/g;

// 5. Static scans (engine/ + web/ + public/) ----------------------------
{
  const jsFiles = ["engine", "web", "public"].flatMap((d) => walk(join(ROOT, d), /\.(jsx?|tsx?)$/));
  const cssFiles = ["web", "public"].flatMap((d) => walk(join(ROOT, d), /\.css$/));
  const TOKEN_FILES = /(theme|tokens|design)/i;
  let consoleLogs = 0, consoleFiles = 0, todos = 0, hexes = 0, hexFiles = 0, mirrorHex = 0, mirrorHexFiles = 0, engHangul = 0, engFiles = 0, engLeaks = 0, alertBans = 0;
  /* ★★**모집단을 같이 찍는다**(지시 `0234` 조건 3-b). 아래 여덟 항목은 **훑어서** 판정하는데
   *   초록일 때 **수가 하나도 없었다** ⇒ 「모집단이 0 이라 통과한 것」인지 **원리적으로 못 물었다**
   *   (CLAUDE.md 상위 조항: 검사의 관측 대상이 재려는 것보다 좁으면 그 통과는 아무것도 보장하지 않는다).
   *   ⛔**0 이 답인 항목**(위반 0 · CRLF 0)은 **안 건드린다** — 그 0 은 분모가 아니라 결과다. */
  let hexScanned = 0, engScanned = 0, dialogScanned = 0, screenScanned = 0, markupBlocks = 0, dataActSeen = 0;
  const alertBanFiles = [];
  // §A 전역금지 1칙: 네이티브 alert()/confirm()/prompt()(또는 window.*) 금지. `deferred.prompt()`(PWA
  //   설치 API·메서드 호출)는 lookbehind(?<![.\w]) 로 제외 — window. 접두 또는 무접두 호출만 위반.
  const NATIVE_DIALOG = /(?<![.\w])(?:window\.)?(?:alert|confirm|prompt)\s*\(/g;
  // 불변 #2(UI 하드코딩 0) — `web/screens/*.js` 노출 리터럴 한글 금지.
  //   왜 이 경로인가: 화면 모듈은 컴프 마크업을 옮겨오는 자리라 목업 텍스트가 그대로 굳기 쉽다.
  //   실제로 `*.static.js` 미러가 폐기된 어휘("케미 5축"·"시간의 흐름")를 몇 주간 보존했고,
  //   golden-lint L7 은 i18n/content 만 스캔해 이 경로를 못 잡았다(어휘 감사 2026-07-28 갭).
  //   `*.static.js`(컴프 픽셀 진실 미러 · 런타임 import 0)는 **의도적 예외** — 별도 신선도 스윕 대상.
  let screenLits = 0; const screenLitFiles = [];
  const dataActNew = []; const dataActLegacy = [];
  const markupBad = [];
  const HANGUL_LITERAL = /(['"`])(?:\\.|(?!\1)[^\\])*?[가-힣](?:\\.|(?!\1)[^\\])*?\1/g;
  for (const f of jsFiles) {
    const nf = norm(f), t = readFileSync(f, "utf8");
    const c = (t.match(/console\.log\(/g) || []).length; if (c) { consoleLogs += c; consoleFiles++; }
    if (/\/engine\//.test(nf)) {
      engScanned++;
      const code = stripComments(t);
      const k = (code.match(/[가-힣]/g) || []).length; if (k) { engHangul += k; engFiles++; }
      // ★ purity 는 **코드만** 본다 — 문자열 리터럴 제외(2026-08-09 교정).
      //   hangul 검사는 반대다: 문자열 안의 한글이 곧 위반이라 strip 하지 않는다(위 줄).
      const pure = stripStrings(code);
      if (/\b(document|window)\b/.test(pure) || /\bfetch\s*\(|XMLHttpRequest/.test(pure) || /\blocalStorage\b/.test(pure) || /Math\.random\s*\(|Date\.now\s*\(|new Date\s*\(\s*\)/.test(pure)) engLeaks++;
    } else if (!TOKEN_FILES.test(nf)) {
      hexScanned++;
      const h = (t.match(/#[0-9a-fA-F]{6}\b/g) || []).length;
      // ★ 미러(`*.static.js`)의 hex 는 **제품 위반이 아니라 컴프 진실**이다 — 컴프가 쓴 색에
      //   토큰이 없거나(일러스트 1회성) 한 값에 토큰이 2~3개 걸려(값에 대해 이름이 단사가 아님)
      //   생성기가 **추측 대신 원문을 남긴** 것이다. 같은 통에 넣으면 "토큰을 쓰라"는 잘못된
      //   처방이 붙고, 그 처방을 따르면 조용한 오답이 된다 → 따로 센다(미러는 런타임 import 0).
      if (h) { if (/\.static\.js$/.test(nf)) { mirrorHex += h; mirrorHexFiles += 1; } else { hexes += h; hexFiles += 1; } }
    }
    if (!/\/engine\//.test(nf)) {
      dialogScanned++;
      const ab = (stripComments(t).match(NATIVE_DIALOG) || []).length;
      if (ab) { alertBans += ab; alertBanFiles.push(nf.replace(/^.*\/(web|public)\//, "$1/")); }
    }
    if (/\/web\/screens\/[^/]+\.js$/.test(nf) && !/\.static\.js$/.test(nf)) {
      screenScanned++;
      // JS 주석 + **템플릿 리터럴 안의 HTML 주석**을 함께 제거한다. 화면 모듈은 마크업을
      // 템플릿 문자열로 들고 있어서 `<!-- 헤더 -->` 같은 설계 주석이 리터럴 안에 산다 —
      // 이걸 안 벗기면 전부 오탐이다(실측: 4파일 40건이 전량 주석이었다).
      const code = stripComments(t).replace(/<!--[\s\S]*?-->/g, "");
      const lits = (code.match(HANGUL_LITERAL) || [])
        .flatMap((lit) => lit.match(/[가-힣][^`'"<>{}]{0,40}/g) || []);
      if (lits.length) {
        screenLits += lits.length;
        screenLitFiles.push(`${nf.replace(/^.*\/(web)\//, "$1/")} — ${lits.slice(0, 3).map((x) => x.trim().slice(0, 30)).join(" · ")}`);
      }
      const base0 = nf.split("/").pop();
      // 마크업 정합(닫는 태그 오배치) — 개수 균형으로는 원리적으로 못 잡는 유형.
      //   실사고: `<span>제목</button>` + `<button>공유</span>` 가 서로 상쇄돼 4화면 통과 →
      //   파서가 조용히 복구하며 헤더 flex 직계 자식이 3→2 로 줄어 space-between 이 깨졌다.
      for (const { body } of extractMarkupBlocks(t)) {
        markupBlocks++;
        for (const b of findMismatches(body)) {
          markupBad.push(`${base0}: </${b.close}> 가 <${b.expected}> 를 닫는다`);
        }
      }
      // data-act 키보드 어포던스 — 주석 제거본에서 스캔(설계 주석의 예시 마크업 오탐 방지).
      const base = nf.split("/").pop();
      for (const m of code.matchAll(DATA_ACT_RE)) {
        dataActSeen += 1;
        const tag = m[1].toLowerCase();
        const attrs = m[2];
        const act = m[3];
        if (DATA_ACT_FOCUSABLE_TAGS.has(tag) || /tabindex=/.test(attrs)) continue;
        const id = `${base}:${tag}:${act}`;
        if (DATA_ACT_EXEMPT.has(id)) continue;
        if (DATA_ACT_BASELINE.has(id)) dataActLegacy.push(id);
        else dataActNew.push(id);
      }
    }
    // `[VI-TODO]` 는 로케일 스텁 **마커**지 코드 TODO 가 아니다 — 제외하지 않으면 스텁을
    //   다루는 코드·주석이 늘 때마다 이 계수가 부풀어 진짜 TODO 를 덮는다(실측 2 → 8).
    todos += (t.replace(/\[VI-TODO\]/g, "").match(/\b(TODO|FIXME|HACK|XXX)\b/g) || []).length;
  }
  for (const f of cssFiles) { if (TOKEN_FILES.test(norm(f))) continue; hexScanned++; const h = (readFileSync(f, "utf8").match(/#[0-9a-fA-F]{6}\b/g) || []).length; if (h) { hexes += h; hexFiles++; } }
  if (!jsFiles.length && !cssFiles.length) add("SKIP", "static scans", "no engine/ web/ public/ yet");
  else {
    add(hexes ? "WARN" : "PASS", "inline hex", hexes ? `${hexes} in ${hexFiles} file(s) — use design.md tokens` : `none outside token files (훑은 파일 ${hexScanned})`);
    add("PASS", "mirror hex", `${mirrorHex} in ${mirrorHexFiles} 미러 — 컴프 원문 유지(토큰 부재/모호 · 추측 금지)`);
    add(consoleLogs ? "WARN" : "PASS", "console.log", consoleLogs ? `${consoleLogs} in ${consoleFiles} file(s)` : `none (훑은 파일 ${jsFiles.length})`);
    add(engHangul ? "FAIL" : "PASS", "engine hangul", engHangul ? `${engHangul} in ${engFiles} engine file(s) — 불변 #1` : `engine locale-pure (훑은 engine 파일 ${engScanned})`);
    add(engLeaks ? "FAIL" : "PASS", "engine purity", engLeaks ? `${engLeaks} engine file(s) leak DOM/net/storage/nondet — 불변 #1·#3` : `no DOM/net/storage/nondet in engine (훑은 engine 파일 ${engScanned})`);
    add(alertBans ? "FAIL" : "PASS", "native dialog", alertBans ? `${alertBans} alert/confirm/prompt in ${alertBanFiles.length} file(s) — §A 전역금지(feedback 계층 대체)` : `no alert/confirm/prompt (§A · 훑은 파일 ${dialogScanned})`, alertBans ? alertBanFiles.join("\n") : "");
    add(screenLits ? "FAIL" : "PASS", "screen literal",
      screenLits ? `${screenLits} 한글 리터럴 in ${screenLitFiles.length} screen module(s) — 불변 #2 t() 경유`
        : `web/screens 노출 문자열 t() 경유 (.static.js 미러 제외 · 훑은 화면 모듈 ${screenScanned})`,
      screenLits ? screenLitFiles.join("\n") : "");
    add(markupBad.length ? "FAIL" : "PASS", "markup wellformed",
      markupBad.length
        ? `${markupBad.length} 닫는 태그 오배치 — 파서가 조용히 복구해 레이아웃이 틀어진다(개수 균형으로는 미검출)`
        : `web/screens 템플릿 닫는 태그 정합 (훑은 마크업 블록 ${markupBlocks} · 화면 모듈 ${screenScanned})`,
      markupBad.slice(0, 8).join(NEWLINE));
    add(
      dataActNew.length ? "FAIL" : dataActLegacy.length ? "WARN" : "PASS",
      "data-act keyboard",
      (dataActNew.length
        ? `${dataActNew.length} 신규 위반 — data-act 이 비-button/비-a 요소에(WCAG 2.1.1·4.1.2). <button type="button"> 로`
        : dataActLegacy.length
          ? `${dataActLegacy.length} 베이스라인 잔존(번다운 대상 · 신규는 FAIL)`
          : "모든 data-act 요소가 키보드 도달 가능")
      + ` (훑은 화면 모듈 ${screenScanned} · data-act 자리 ${dataActSeen})`,
      (dataActNew.length ? dataActNew : dataActLegacy).slice(0, 8).join(NEWLINE)
    );
    // 컴프 충실도 — 등록된 (미러 ↔ 바인드) 쌍에서 리터럴 선언 유실/이탈.
    //   ★ 미러(`*.static.js`)는 런타임 import 0 이라 미러만 고치면 화면은 안 고쳐진다.
    //   실제 결함은 바인드 모듈에 있고, 6c·6d 에서 카드 외곽선·overflow·flex:none 12건이
    //   눈으로는 안 보이는 채 빠져 있었다. 재정렬을 끝낸 화면만 PAIRS 에 등록해 회귀를 막는다.
    let compBind = [];
    try {
      const ctok = loadCompTokens(readFileSync(join(ROOT, "public/assets/tokens.css"), "utf8"));
      for (const [art, mirrorPath] of COMP_PAIRS) {
        const bindPath = mirrorPath.replace(".static.js", ".js");
        // 미러 = 컴프 전체이므로 **소유 매니페스트로 스코프**한다(app 소유 블록을 유실로 세지 않게).
        // Differences a later approved mock asked for are listed line by line in BIND_APPROVED; a stale line fails too.
        const r = unapprovedBind(bindPath, compareBind(mirrorPath, bindPath, ctok, COMP_BLOCKS.filter((b) => compApplies(b, art))));
        for (const d of r.stale) compBind.push(`${bindPath}: BIND_APPROVED 낡음 ${d}`);
        for (const d of r.onlyLive) compBind.push(`${bindPath}: 유실 ${d}`);
        for (const d of r.onlyMirror) compBind.push(`${bindPath}: 컴프 이탈 ${d}`);
      }
    } catch (e) { compBind = [`대조 불가: ${e.message}`]; }
    // ★ 미등록 미러 수를 **상시** 찍는다 — 32개 중 3개만 이 축이 본다(상위 조항의 교과서적 사례).
    //   조사해야만 보이면 다음 회차에 또 놓친다. 값이 28이든 0이든 매 회차 눈에 들어와야 한다.
    const mirrorTotal = walk(join(ROOT, "web/screens"), /\.static\.js$/).length;
    const compScope = `등록 ${COMP_PAIRS.length} · 예외 ${COMP_EXCEPTIONS.length}`
      + ` · **미등록 ${mirrorTotal - COMP_PAIRS.length - COMP_EXCEPTIONS.length}/${mirrorTotal}(이 축 밖)**`;
    add(COMP_MISSING ? "SKIP" : compBind.length ? "FAIL" : "PASS", "comp fidelity",
      (compBind.length
        ? `${compBind.length} 선언 불일치 — 등록 화면의 바인드 모듈이 컴프 미러와 다름`
        : "등록 화면 일치") + ` · ${compScope}` + axisTag("tools/comp-mirror-diff.mjs"),
      compBind.slice(0, 8).join(NEWLINE));
    // 매핑표 신선도 — 라이브 재임포트로 미러↔아트보드 대응이 바뀌면 **자동으로 드러나야** 한다.
    //   썩은 표를 읽고 엉뚱한 아트보드를 정본으로 짚는 게 이번 회차의 사고였다(6a vs 8a).
    //   고치는 비용은 명령 한 줄이라 WARN 이 아니라 FAIL 로 둔다.
    let mapStale = [];
    /* ★모집단을 밖으로 꺼낸다(지시 `0234` 조건 3-b) — 초록일 때 「무엇을 몇 개 댔나」가 안 보였다. */
    let mapRows = 0, mapTable = 0;
    try {
      const rows = compMapRows();
      const md = readFileSync(join(ROOT, ".Lumi_doc/lumi-comp-mirror-map.md"), "utf8");
      // 정규식 대신 표 행을 그대로 쪼갠다 — 파일명에 `.` 이 들어가 이스케이프가 꼬이기 쉽다.
      const table = new Map();
      for (const line of md.split("\n")) {
        const cells = line.split("|").map((c) => c.trim());
        if (cells.length < 4) continue;
        const f = cells[1].replace(/`/g, "");
        const a = cells[2].replace(/\*/g, "");
        if (f.endsWith(".static.js")) table.set(f, a);
      }
      mapRows = rows.length; mapTable = table.size;
      for (const r of rows) {
        const file = r.path.replace("web/screens/", "");
        const got = table.get(file);
        if (!got) mapStale.push(`${file}: 표에 없음 (현재 ${r.best})`);
        else if (got !== r.best) mapStale.push(`${file}: 표 ${got} ≠ 현재 ${r.best}`);
      }
    } catch (e) { mapStale = [`매핑표 확인 불가: ${e.message}`]; }
    add(COMP_MISSING ? "SKIP" : mapStale.length ? "FAIL" : "PASS", "comp map",
      mapStale.length
        ? `${mapStale.length} 항목이 표와 다름 — \`node tools/comp-mirror-diff.mjs --map --write\` 로 갱신`
        : `매핑표 최신 · 댄 미러 행 ${mapRows} · 표 행 ${mapTable} (마진 ${MARGIN_WARN} 미만은 표에 플래그)`,
      mapStale.slice(0, 8).join(NEWLINE));
    // 블록 소유 커버리지 — 미러↔바인드 대조의 **스코프**가 데이터로 선언돼 있는가.
    //   통과 조건은 "미분류 0". 상태별 개수를 **항상** 찍는다 — 0 만 보고 넘어가면
    //   "검사 안 함"과 "위반 없음"이 구별되지 않는다(이 웨이브의 반복 실패).
    //   ⚠️ 이 축은 **드리프트 검출기**다. owner 를 현재 코드에서 도출했으므로
    //     지금 잘못 배선된 소유는 못 잡는다 — "통과하니 소유가 옳다"로 읽으면 안 된다.
    let blockLine = "", blockFails = [], blockWarnCount = 0, blockDelta = "0/0";
    try {
      const blockLive = readFileSync(join(ROOT, "_comp-import/live-Yeona-Redesign.dc.html"), "utf8");
      const ART_TOTAL = allArtboardIds(blockLive).length;
      const rows = blockCoverage(blockLive);
      const { counts: rawBlockCounts, fails, warns, axisDelta } = blockSummarize(rows);
      // ★키 집합 계약(지시 0056 조건 1ⓑ) — 선언 모듈이 내보낸 키로 검증하고, **없는 키를 읽으면 터진다.**
      //   옛 판은 `counts["미분류"]` 가 이름이 바뀌면 조용히 `undefined` 를 찍었다(`0055` 가 센 19건 중 8건).
      const counts = strictKeys(rawBlockCounts, BLOCK_COUNT_KEYS, "comp-block-coverage:summarize().counts");
      blockDelta = `${axisDelta.onlyNone.length}/${axisDelta.onlyPend.length}`;
      blockFails = fails;
      // ★ WARN 개수를 **항상** 찍는다(0 이어도). 이 축은 "컴프 라벨이 낡았다"는 우리가 못 닫는
      //   방향의 불일치라 RC 로만 닫히는데, 닫히는 순간 출력에서 사라지면 **검사했다는 증거도
      //   같이 사라진다**(L7 과 같은 건). 값이 0 으로 남아야 다음에 다시 열린 것이 보인다.
      blockWarnCount = warns.length;
      /* ★★**「미분류 0」은 「전부 분류됐다」가 아니다**(2026-08-23 · 지시 0080 조건 2ⓑⓒ).
       *   이 축은 **미러가 있는 아트보드만** 돈다 — 실측 **32/73**. 나머지 41장은
       *   미러가 없어 **블록이 만들어지지 않으므로 미분류가 될 수도 없다.**
       *   ⇒ 0 을 「없다」로 읽으면 **절반 이상을 안 본 채 안전하다고 읽는 것**이다.
       *   ★분모를 같은 줄에 찍는다 — **미판정 범위를 수로 든다.** */
      const mirrored = Object.keys(BLOCK_ART_MIRROR).length;
      blockLine = `앵커 ${counts["앵커총수"]} · bind ${counts.bind}/app ${counts.app}/pending ${counts.pending}`
        + ` · 미분류 ${counts["미분류"]}/**${mirrored}장만 봄**(미러 없는 ${ART_TOTAL - mirrored}장은 **원리적으로 미판정**)`
        + ` · 앵커소실 ${counts["앵커소실"]}`
        + ` · 확인 직접 ${counts["직접"]}/간접 ${counts["간접"]}/판정불가 ${counts["판정불가"]}`
        + ` · 카피동기화대기 ${counts["카피동기화대기"]}`
        + ` · 편입대기미제거 ${warns.length}`
        + ` · 앵커매칭 정확 ${counts['정확일치']}/정규화 ${counts['정규화일치']}/${NORM_MAX}/느슨 ${counts['느슨일치']}/${LOOSE_MAX}/미일치 ${counts['미일치']}`
        + ` · 축차집합 ${blockDelta}(미일치만/카피대기만 · 정의가 다른 두 축)`;
    } catch (e) { blockFails = [`커버리지 확인 불가: ${e.message}`]; blockLine = e.message; }
    add(COMP_MISSING ? "SKIP" : blockFails.length ? "FAIL" : "PASS", "comp block",
      blockLine + (blockWarnCount ? ` — WARN ${blockWarnCount}(컴프 라벨 낡음 · RC 로만 닫힌다)` : "")
      + axisTag("tools/comp-block-coverage.mjs"),
      blockFails.slice(0, 8).join(NEWLINE));
    // 컴프 커버리지 — **아트보드 순회**(comp block 과 방향이 반대다).
    //   위의 축들은 전부 **미러/코드가 있는 것**에서 출발한다 → 구현이 없으면 행 자체가 없어
    //   라이브에 아트보드 19개가 도착해 있는데도 어느 표에도 안 나타났고, 이미 있는 시안을
    //   다시 발주했다(2026-08-05 사고). 그래서 **미구현 개수를 항상 찍는다** — 0 만 보고
    //   넘어가면 "검사 안 함"과 "미구현 없음"이 구별되지 않는다.
    let covLine = "", covFails = [];
    try {
      const { rows, fails } = compMatrix(readFileSync(join(ROOT, "_comp-import/live-Yeona-Redesign.dc.html"), "utf8"));
      const c = strictKeys(compCounts(rows), COV_COUNT_KEYS, "comp-coverage-matrix:counts()");
      covFails = fails;
      const bi = badgeIdentity(readFileSync(join(ROOT, "_comp-import/live-Yeona-Redesign.dc.html"), "utf8"));
      // ★2026-08-20(지시 0052 조건 1) — 여기가 `구현됨 undefined` 를 찍고 있었다.
      //   `0040` 이 `구현됨` 을 **`구현됨(미러)`(실측) / `구현됨(선언)`(선언만)** 으로 갈랐는데
      //   **읽는 쪽인 이 줄을 안 고쳤다.** 매 회차 눈앞에 뜨는 줄이었고 여러 회차 동안 못 봤다.
      // ★**합치지 않고 갈라 찍는다**(조건 1ⓑ 의 사유):
      //   합쳐서 `구현됨 32` 로 만들면 **`0040` 이 가른 이유가 바로 이 줄에서 사라진다** —
      //   미러가 실제로 본 것과 선언만 있는 것이 한 수로 뭉치면, `0039` 의 32→33 처럼
      //   **선언 한 줄로 수가 늘어난 것을 실측 증가로 오독**하게 된다. 합은 따로 찍어 둘을 잇는다.
      const implMirror = c["구현됨(미러)"], implDecl = c["구현됨(선언)"];
      covLine = `아트보드 ${rows.length} · 구현됨 ${implMirror + implDecl}(미러 ${implMirror} · **선언 ${implDecl}**) · 미이식 ${c["미이식"]}`
        + ` · **미구현(E버킷) ${c["미구현"]}** · superseded ${c["superseded"]} · 비화면 ${c["비화면"]}`
        + ` · 합 ${Object.values(c).reduce((a, b) => a + b, 0)}/${rows.length}`
        + ` · 항등 배지 ${bi.withId}=spanid ${bi.spanIds}=문법 ${bi.matched}(id없는 배지형 ${bi.noId.length} 등재)`;
      // E버킷 **시점 병기**(2026-08-07) — "21개"만 찍으면 어제 온 것과 40일 묵은 것이 같아 보인다.
      const eArr = rows.filter((r) => r.status === "미구현");
      const byDate = {};
      for (const r of eArr) byDate[r.arrived || "(미기재)"] = (byDate[r.arrived || "(미기재)"] || 0) + 1;
      const oldest = Object.keys(byDate).filter((d) => d !== "(미기재)").sort()[0];
      const days = oldest ? Math.round((Date.parse("2026-08-07") - Date.parse(oldest)) / 86400000) : 0;
      covLine += ` · E버킷 도착 ${Object.entries(byDate).sort().map(([d, n]) => `${d} ${n}`).join(" / ")}`
        + `(최고령 **${days}일**)`;
      // ★incoming 축(0309 §9-4 (b)) — 정본 밖 도착분. 정본 순회에 원리적으로 안 걸려서 **따로 센다**.
      const im = compIncomingMatrix();
      covLine += ` · **incoming 판 ${im.rows.length}**(${[...new Set(im.rows.map((r) => r.status))]
        .map((s) => `${s} ${im.rows.filter((r) => r.status === s).length}`).join(" · ") || "없음"})`;
      covFails.push(...im.fails);
    } catch (e) { covFails = [`커버리지 매트릭스 확인 불가: ${e.message}`]; covLine = e.message; }
    /* ★★꼬리표를 **수 옆에** 붙인다(지시 `0134` 조건 1) — 「구현됨 34」가 **세 회차 연속** 오인용된
     *   바로 그 수다(`0095`·`0097`·`0098`). 등재(`MEASURE_LABELS`)에서 **읽어서** 쓴다(사본 0). */
    add(COMP_MISSING ? "SKIP" : covFails.length ? "FAIL" : "PASS", "comp coverage",
      COMP_MISSING ? COMP_SKIP : covLine + axisTag("tools/comp-coverage-matrix.mjs"),
      covFails.slice(0, 8).join(NEWLINE));
    // 계약 검토 축(2026-08-07) — **구현 상태와 다른 축이다.** "만들었나"가 아니라 "만들어도 되나".
    //   ★ 이 게이트는 **개수만 찍는다.** 웨이브 착수 FAIL 은 `comp-coverage-matrix --wave <R#>` 소관 —
    //     여기서 막으면 R1 착수 전부터 상시 빨강이 돼 게이트가 무의미해진다. **관측 창을 적어 둔다.**
    let revLine = "", revState = "PASS", revDetail = "";
    try {
      const live = readFileSync(join(ROOT, "_comp-import/live-Yeona-Redesign.dc.html"), "utf8");
      const { rows } = compMatrix(live);
      const rc = strictKeys(compReviewCounts(rows), COV_REVIEW_KEYS, "comp-coverage-matrix:reviewCounts()");
      const cc = compConflictCounts(rows);
      const sum = Object.values(rc).reduce((a, b) => a + b, 0);
      /* ★★**이 게이트가 안 보던 것**(2026-08-21 신설) — `comp-coverage-matrix` CLI 는 「소멸 조건이 충족됐는데
       *   아직 열려 있다」로 **4 FAIL 을 외치고 있었는데**, 여기서는 초록이었다. **개수만 찍는 축이라
       *   그 신호가 통과하는 자리가 없었다.** 회차의 가장 큰 발견이 **모두가 돌리는 게이트에는 안 닿았다.**
       *   ⇒ **WARN 으로 든다**(FAIL 아님 — 닫는 것은 감독 판정이고, FAIL 로 두면 판정이 올 때까지 상시 빨강이다). */
      const cw = compCloseWhen(rows, live);
      revState = cw.satisfied.length ? "WARN" : "PASS";
      revLine = `미검토 ${rc["미검토"]} · 통과 ${rc["통과"]} · **통과(테스트 고정) ${rc["통과(테스트 고정)"]}** · **충돌 ${rc["충돌"]}** · 합 ${sum}/${rows.length}`
        + ` · 충돌이력 총 ${cc.total}/닫힘 ${cc.closed}/**열림 ${cc.open}**(직교 축 — 합에 안 섞는다)`
        + ` · ★**소멸 조건 충족했는데 열림 ${cw.satisfied.length}**(복합 ${cw.multi} · 부분 충족 ${cw.partial.length} · 미선언 ${cw.undeclared})`
        + `${cw.satisfied.length ? " — **닫든지, 왜 안 닫는지를 적든지**(판정은 감독)" : ""}`
        + ` · 착수 게이트는 이 게이트가 아니다(\`--wave R#\`)`;
      revDetail = cw.satisfied.map((s) => `${s.art} ${s.needle} · ${s.head}`).slice(0, 8).join(NEWLINE);
    } catch (e) { revLine = e.message; revState = "FAIL"; }
    add(COMP_MISSING ? "SKIP" : revState, "contract review", COMP_MISSING ? COMP_SKIP : revLine, revDetail);
    // reason 선언 맵(2026-08-07 · 2026-08-10 라벨 정직화) — **허용 목록(REASONS_10)과 실사용은 다른 축이다.**
    //   허용이 실사용보다 큰 건 결함이 아니고 반대가 결함이다. 이 축은 **조용한 감소**를 막는다:
    //   등재되지 않은 소스가 미선언으로 떨어지면 FAIL. 등재분은 사유와 함께 KNOWN_UNREACHABLE 에.
    //   ⚠️ **선언을 센다(실측 아님)** — 이 수는 "N개가 도달한다"가 아니라 "N개가 도달한다고 적혀 있다"다.
    //      화면 렌더 여부·발동 빈도(행동 의존)는 계측 부재로 수치 없음. 실측 배선 열은 도구 CLI 에만 있다.
    //      (식별자 KNOWN_UNREACHABLE/unreachable 은 등재 의미 보존을 위해 그대로 · 라벨만 정직해졌다.)
    let reachLine = "", reachFails = [];
    try {
      const { union, unreachable, unregistered } = reasonReport(reasonSurfaceMap());
      const per = Object.entries(reasonSurfaceMap()).map(([n, s2]) => `${n} ${s2.size}`).join(" · ");
      reachFails = unregistered.map((r) => `reason "${r}" 가 아무 표면에서도 선언되지 않는데 미등재다`
        + " — tools/reason-reach.mjs KNOWN_UNREACHABLE 에 사유와 함께 올려라(허용 목록은 줄이지 마라)");
      reachLine = `선언 합집합 ${union.size}/${REASON_SOURCES.length} · 미선언 ${unreachable.length}`
        + `(등재 ${REASON_KNOWN_UNREACHABLE.length} · 미등재 ${unregistered.length}) · 표면별 선언 ${per}`
        + " · ★선언을 센 수다(실측 아님 — 화면 렌더·발동 빈도 미관측)";
    } catch (e) { reachFails = [`선언 맵 확인 불가: ${e.message}`]; reachLine = e.message; }
    add(reachFails.length ? "FAIL" : "PASS", "reason 선언", reachLine, reachFails.slice(0, 6).join(NEWLINE));
    // 검사 도구 인벤토리(2026-08-07) — **"못 보는 것" 선언 커버리지.**
    //   ★ 분모를 정의로 적는다(생성기·인프라·소스데이터는 판정을 안 내므로 대상 아님).
    //   상한을 넘으면 FAIL — 새 도구를 한계 없이 만들면 그 자리에서 걸린다.
    //   ⚠️ 이 축이 못 보는 것: 선언 **유무**만 본다(내용의 쓸모는 안 본다 · 헤더 40줄 밖은 못 본다).
    //   ⚠️ 잘못 셀 수 있는 것: 같은 낱말이 다른 뜻으로 쓰이면 ✓ 로 잡힌다 → `수동확인` 필드로 교정.
    let invLine = "", invFails = [];
    try {
      const rows = checkInventory();
      const req = rows.filter((r) => REQUIRES_BLINDSPOT.includes(r.kind));
      const und = req.filter((r) => !r.선언).length;
      const flipped = rows.filter((r) => r.뒤집힘).length;
      if (und > UNDECLARED_MAX) invFails.push(`"못 보는 것" 미선언 ${und} > 상한 ${UNDECLARED_MAX} — 새 검사에 한계를 적어라`);
      if (flipped > FLIPPED_MAX) invFails.push(`낱말 판정 뒤집힘 ${flipped} > 상한 ${FLIPPED_MAX} — 낱말 기준 자체를 바꿔야 한다는 신호다`);
      const byKind = [...new Set(req.map((r) => r.kind))]
        .map((k) => `${k} ${req.filter((r) => r.kind === k && r.선언).length}/${req.filter((r) => r.kind === k).length}`).join(" · ");
      invLine = `분모 ${req.length}(상시검사+일회성검증) · 선언 ${req.length - und} · 미선언 ${und}/${UNDECLARED_MAX}`
        + ` · 뒤집힘 ${flipped}/${FLIPPED_MAX} · ${byKind} · 대상 아님 ${rows.length - req.length}(생성기·인프라·소스)`;
    } catch (e) { invFails = [`인벤토리 확인 불가: ${e.message}`]; invLine = e.message; }
    add(invFails.length ? "FAIL" : "PASS", "check inventory",
      invLine + axisTag("tools/check-inventory.mjs"), invFails.slice(0, 4).join(NEWLINE));
    // 미소비 토큰(2026-08-07) — **"만들었는데 안 쓴다"가 조용히 영구화되지 않게.**
    //   미소비 자체는 결함이 아니다. **사유 없는 미소비**가 결함이다 → 미등재면 FAIL.
    //   ⚠️ 못 보는 것: `var(--x)` 문자열 일치만 본다(이름 조립 참조는 미소비로 잡힌다).
    //   ⚠️ 잘못 셀 수 있는 것: 주석 안의 `var(--x)` 도 소비로 센다.
    let tokLine = "", tokFails = [];
    try {
      const { defs, unused, unregistered } = tokenUsage();
      tokFails = unregistered.map((d) => `미소비 토큰 "${d}" 에 사유가 없다`
        + " — tools/token-usage.mjs INTENTIONAL_UNUSED 에 등재하거나 배선해라");
      tokLine = `토큰 ${defs.length} · 소비 ${defs.length - unused.length} · **미소비 ${unused.length}**`
        + `(등재 ${unused.length - unregistered.length} · 미등재 ${unregistered.length})`;
    } catch (e) { tokFails = [`토큰 소비 확인 불가: ${e.message}`]; tokLine = e.message; }
    add(tokFails.length ? "FAIL" : "PASS", "token usage",
      tokLine + axisTag("tools/token-usage.mjs"), tokFails.slice(0, 6).join(NEWLINE));
    // 축 감사 — **이 게이트 자신**이 "0이면 사라지는 축"을 갖고 있는가.
    //   같은 형태를 L7·comp-pending·편입대기미제거 로 세 번 손으로 잡았다 → 구조로 올린다.
    //   ⚠️ 정적 형태만 본다(실행으로 0 을 넣어보지 않는다) · 산문 갈래는 세지 않는다 — 도구 헤더 참조.
    let axisLine = "", axisFails = [];
    try {
      const a = axisAudit();
      axisFails = a.unregistered.map((n) => `축 "${n}" — 값이 0이면 문장째 사라진다. 0도 찍게 고치거나 사유와 함께 등재해라`);
      axisLine = `축 ${a.axes} = 항상 ${a.always} + 문장째사라짐 ${a.conditional}(등재 ${AXIS_KNOWN.length}`
        + ` · 미등재 ${a.unregistered.length}) + 숫자만사라짐 ${a.prose}(미검사)`
        + ` · 합 ${a.always + a.conditional + a.prose}/${a.axes}`;
    } catch (e) { axisFails = [`축 감사 불가: ${e.message}`]; axisLine = e.message; }
    add(axisFails.length ? "FAIL" : "PASS", "gate axis", axisLine, axisFails.slice(0, 8).join(NEWLINE));
    // 리추얼 린트 3종(DW-2R R0) — 발동률 ≤5% · % 금지 · 거짓 인과.
    //   ★ 슬롯 수를 detail 에 그대로 싣는다. "0 위반"과 "0 슬롯"은 다른 말이고,
    //     구별이 안 되면 검사 안 한 것을 통과로 읽는다(이 웨이브의 반복 실패).
    let ritualFails = [], ritualDetail = "";
    try {
      const rr = runRitualLint(ROOT);
      const rs = summarizeRitual(rr);
      ritualFails = rs.fails; ritualDetail = rs.detail;
    } catch (e) { ritualFails = [`리추얼 린트 확인 불가: ${e.message}`]; ritualDetail = e.message; }
    add(ritualFails.length ? "FAIL" : "PASS", "ritual lint", ritualDetail, ritualFails.slice(0, 8).join(NEWLINE));
    // 의미 토큰 **교차 참조**(DW-2R 배지 계약 · 2026-08-10) — `--engine-* ↔ --element-*` 금지의 일반형.
    //   의미 토큰의 값은 팔레트 토큰이나 리터럴만 참조한다(tokens.css §2.13 "의미 → 의미 참조 금지").
    //   ★ detail 은 **변수 하나**다 — 값이 0이어도 축이 문장째 사라지지 않는다(gate axis 감사 통과 조건).
    //   ⚠️ 이 축이 못 보는 것: **선언**만 본다. 소비처(어느 자리에 쓰는가)·JS 조립 이름·인라인 style 은
    //     안 본다 → 미관측 소비처 개수를 detail 에 같이 찍는다(좁힌 범위를 출력에 남긴다).
    let tokRoleFails = [], tokRoleLine = "";
    try {
      const tr = runTokenRoleLint(ROOT);
      const ts = summarizeTokenRole(tr);
      tokRoleFails = ts.fails; tokRoleLine = ts.detail;
    } catch (e) { tokRoleFails = [`토큰 역할 확인 불가: ${e.message}`]; tokRoleLine = e.message; }
    add(tokRoleFails.length ? "FAIL" : "PASS", "token role", tokRoleLine, tokRoleFails.slice(0, 8).join(NEWLINE));
    // 정책 문구 보호 — 컴프에 없다는 이유로 지워질 수 있는 유일한 부류다(policy-notices.mjs 참조).
    const policyFails = checkPolicyNotices(ROOT);
    //   ⚠️ **정적**이다 — `t('key')` 호출이 소스에 있는지까지고, 실행/렌더는 안 본다(policy-notices.mjs 헤더).
    const policyScope = `키 ${POLICY_SCAN.keys}·파일 ${POLICY_SCAN.siteFiles} · 조항 ${POLICY_SCAN.clauses}`
      + `×legal ${POLICY_SCAN.legalFiles}(문구대조 ${POLICY_SCAN.needleLocales})`;
    add(policyFails.length ? "FAIL" : "PASS", "policy notice",
      `(정적) ${policyFails.length
        ? `${policyFails.length} 정책 고지 소실 — 삭제되면 사용자가 아니라 회사가 다친다`
        : `필수 고지 ${POLICY_COUNT}건 선언 확인(§D P0 A1·A2·A3)`} · 스캔 ${policyScope} · 실행/렌더 미관측`,
      policyFails.slice(0, 8).join(NEWLINE));
    /* ★★약속 한 줄마다 「무엇으로 재나」(지시 `0128` 조건 1ⓔ) — **수가 매번 찍힌다.**
     *   방침이 늘고 자가 안 늘면 운다. ⚠️「자가 있다」는 **자가 있다**는 뜻이지 **약속이 참**이라는 뜻이 아니다. */
    const pi = checkPromiseInstruments(ROOT);
    add(pi.fails.length ? "FAIL" : "PASS", "promise↔자",
      `방침 문장 ${pi.sentences} · 등재 약속 ${pi.total} — ★**잰다 ${pi.measures}**`
      + ` · 이름만 ${pi.nameOnly} · 못 가름 ${pi.undecidable}`
      + ` · 자 없음 ${pi.total - pi.withInstrument - pi.unmeasurable} · 원리적으로 못 잼 ${pi.unmeasurable}`
      + ` · ⚠️ 문턱은 **「그 자가 이 주장을 언급한다」**까지다(옳게 재는지는 안 본다)`,
      pi.fails.slice(0, 8).join(NEWLINE));
    /* ★★**`diff` 가 안 보여 주는 변경**(지시 `0130` 조건 2ⓑ).
     *   ⚠️★`tools/crlf-check.mjs` 는 **2026-08-10 에 바로 이 사고를 막으려고 만들어졌는데
     *     게이트에 안 걸려 있었다** — 그래서 `0129` 에서 같은 일이 또 났다(`web/app.js` 7,998줄).
     *   ★**「양쪽 다 한다」고 적어 놓고 한쪽만 돌고 있었다.** 그 한쪽을 여기 건다.
     *   ⚠️ 이 검사는 **작업 트리 바이트**를 본다 — `git diff` 가 조용해도 여기서는 보인다. */
    let crlfLine = ""; let crlfBad = 0;
    try {
      const r = crlfScan(ROOT);
      crlfBad = r.offenders.length;
      crlfLine = `대상 ${r.checked}파일(바이너리 제외 ${r.skipped} · 전체 ${r.total}) · **CRLF ${crlfBad}**`
        + " · ⚠️ git diff 는 .gitattributes(* text=auto eol=lf)가 스테이징에서 정규화해 **안 보여 준다**"
        + (crlfBad ? ` — ${r.offenders.slice(0, 5).join(" · ")}` : "");
    } catch (e) { crlfBad = 1; crlfLine = `CRLF 검사 불가: ${e.message}`; }
    add(crlfBad ? "FAIL" : "PASS", "crlf", crlfLine);
    /* ★★**격리소를 출력에 붙인다**(지시 `0144` 조건 1ⓐ · **신규 도구 0** — 여기 한 줄이 전부다).
     *   사고: `_to_delete/` 라는 **이름이 「지워라」로 읽혀** 지워졌고, **두 회차 뒤에 그 내용이
     *   자료로 필요해졌다**(`0142` 조건 4 — 파일 **이름이 곧 잠금 발생 시각**이었다).
     *   ⇒ ★**청소는 증거를 지우고, 무엇이 증거인지는 나중에 정해진다.**
     *   ⇒ 이름을 `_quarantine/` 으로 바꿨고, **게이트가 매번 그 존재를 말한다** —
     *     다음 사람이 「이건 뭐지」 하고 지우기 전에 **먼저 읽게** 하려는 것이다.
     *   ⚠️**막지 않는다**(WARN 도 아니다) — 격리물이 있는 것은 **정상**이고, 여기서 재는 것은
     *     「그 폴더가 무엇인지 아무도 모른 채 지나가지 않는가」뿐이다. */
    /* ⚠️★**`add(` 는 하나뿐이어야 한다** — try/catch 양쪽에 하나씩 두면 **문장째 사라지는 축**이 되고,
     *   `gate-axis-audit` 이 「미등재 조건부」로 잡는다(실측: 이 줄을 넣자마자 `T6` 이 울었다).
     *   ⇒ **등재 목록을 늘리지 않고** 줄을 하나로 만든다 — 「면제 칸을 만들지 마라」와 같은 규율이다. */
    let qItems = []; let qHasLog = false; let qErr = "";
    try {
      const qdir = join(ROOT, "_quarantine");
      if (existsSync(qdir)) {
        qItems = readdirSync(qdir).filter((f) => f !== "README.md" && f !== "LOG.md");
        qHasLog = existsSync(join(qdir, "LOG.md"));
      }
    } catch (e) { qErr = e.message; }
    add(qErr || !qHasLog ? "WARN" : "PASS", "quarantine",
      qErr ? `격리소 확인 불가: ${qErr}`
        : `\`_quarantine/\` 격리물 **${qItems.length}**${qItems.length ? `(${qItems.slice(0, 3).join(" · ")}${qItems.length > 3 ? " …" : ""})` : ""}`
          + ` · 기록 \`LOG.md\` ${qHasLog ? "있다" : "★없다 — 옮겼으면 한 줄을 남겨라"}`
          + " · ⛔**지우지 마라 — 여기 있는 것은 쓰레기가 아니라 증거다**(이름이 곧 발생 시각)"
          + " · ⚠️ 이 줄은 **개수만** 본다(그 줄이 옳게 적혔는지는 안 본다)");
    /* ★**있는데 안 돌리던 자 둘째**(지시 `0132` 조건 2ⓒⓓ · `tools/ignore-audit.mjs` 2026-08-11 신설).
     *   「제외·무시 규칙의 정당화 전제는 시간이 지나면 깨지는데, 규칙 자체에는 만료가 없다」를 재는 자다.
     *   ⚠️★**FAIL 이 아니라 WARN 이다** — 그 자가 세는 것은 **언급 상한**이고(주석·쓰기 포함)
     *     스스로 「`0` 만이 강한 신호」라고 적는다. ⇒ **수를 찍되 막지는 않는다.** */
    try {
      const ig = ignoreAudit(ROOT);
      const broken = ig.rows.filter((r) => r.readers > 0);
      add(broken.length ? "WARN" : "PASS", "ignore audit",
        `무시 규칙 ${ig.rows.length}개(파일 ${ig.ignoreFiles} · 소스 ${ig.sources}) · ★**전제 깨진 것 ${broken.length}**`
        + `(${broken.slice(0, 4).map((r) => r.stem).join(" · ")}${broken.length > 4 ? " …" : ""})`
        + " · ⚠️ 이 수는 **언급 상한**이다(주석·건너뛰기 목록 포함) — 0 만이 강한 신호");
    } catch (e) { add("WARN", "ignore audit", `확인 불가: ${e.message}`); }
    /* ★모집단을 같이 찍는다(지시 `0236` 조건 2-a · ⓒ 통 넷).
     *   ⚠️이 넷은 **결과 수만** 찍고 있었다 — 0 이 「깨끗해서 0」인지 「아무것도 안 훑어서 0」인지
     *   **구별이 안 됐다**(`0235 §3-a` 의 ⓒ 통). ⇒ 훑은 대상 수를 붙인다. */
    add(todos ? "WARN" : "PASS", "TODO/FIXME",
      `${todos} marker(s) (훑은 파일 ${jsFiles.length})`);
  }
}

// 6. i18n key parity (불변 #2) — i18n/{ko,vi}.json same key set ----------
{
  const i18nDir = join(ROOT, "i18n");
  const localeFiles = existsSync(i18nDir) ? readdirSync(i18nDir).filter((f) => /\.json$/.test(f)) : [];
  if (localeFiles.length < 2) add("SKIP", "i18n parity", localeFiles.length ? "only one locale json" : "no i18n/*.json yet");
  else {
    const flat = (o, p = "", a = new Set()) => { for (const [k, v] of Object.entries(o)) { const key = p ? `${p}.${k}` : k; (v && typeof v === "object" && !Array.isArray(v)) ? flat(v, key, a) : a.add(key); } return a; };
    const sets = {}; let parseErr = "";
    for (const lf of localeFiles) { try { sets[lf] = flat(JSON.parse(readFileSync(join(i18nDir, lf), "utf8"))); } catch { parseErr += `${lf} parse error; `; } }
    if (parseErr) add("FAIL", "i18n parity", parseErr.trim());
    else {
      const union = new Set(Object.values(sets).flatMap((s) => [...s])); const missing = [];
      for (const [lf, s] of Object.entries(sets)) for (const k of union) if (!s.has(k)) missing.push(`${lf}:${k}`);
      add(missing.length ? "WARN" : "PASS", "i18n parity", missing.length ? `${missing.length} missing — ${missing.slice(0, 4).join(", ")}${missing.length > 4 ? " …" : ""}` : `${union.size} keys match`);
    }
  }
}

// 9. 표시 슬롯 스텁 마커 — content 의 **화면 노출 슬롯**에 [VI-TODO] 가 남았는가 --
//    ★왜(2026-07-29 실사고): scenario.work.ment 의 `copy` 는 오래 **클립보드 전용**이었다가
//      컴프 3b(행 콜아웃) 정합을 위해 **표시로 승격**됐다. 그 순간 vi 의 `[VI-TODO]` 가
//      화면에 뜨는데, 기존 게이트는 아무도 못 잡았다 —
//        · qa-gate i18n parity 는 i18n/*.json 만 보고 content 팩을 안 본다
//        · [VI-TODO] 는 승인된 스텁 규약이라 contract 도 통과한다
//        · golden L7 은 그 슬롯이 **등재되지 않아** 검사 자체가 안 돌았다
//      "클립보드 전용이라 괜찮다" 는 전제가 코드에 암묵적으로 깔려 있었고, 깨져도 알 수 없었다.
//    판정: 표시 슬롯(=L7_CONTENT_SLOTS 등재분)에서
//      · **ko 에 마커** → FAIL (출시 로케일에 마커는 명백한 결함)
//      · 그 외 로케일의 **마커 단독**(제거 후 빈 문자열) → WARN + 목록
//        (마커+내용 형태는 B8 승인 부채라 계수만 · 표시 계층이 마커 단독을 가드해야 한다)
{
  const cdir = join(ROOT, "content");
  if (!existsSync(cdir)) add("SKIP", "display stub", "no content/ yet");
  else {
    const locales = readdirSync(cdir).filter((d) => statSync(join(cdir, d)).isDirectory());
    const koBad = [], stubOnly = [];
    /* ★모집단(지시 `0236` 조건 2-a) — **몇 셀을 훑었나**. 등재 슬롯이 0 이면 이 검사는
     *   아무것도 안 보고 초록이 된다(`ritual lint` 가 이미 그 사실을 자기 자세히에 적는다). */
    let cellsSeen = 0, filesSeen = 0;
    const strip = (v) => String(v == null ? "" : v).replace(/\[VI-TODO\]/g, "").trim();
    for (const loc of locales) {
      for (const slot of L7_CONTENT_SLOTS) {
        const fp = join(cdir, loc, slot.file);
        if (!existsSync(fp)) continue;
        let data; try { data = JSON.parse(readFileSync(fp, "utf8")); } catch { continue; }
        filesSeen += 1;
        for (const [path, value] of slot.pick(data)) {
          cellsSeen += 1;
          if (typeof value !== "string" || !/\[VI-TODO\]/.test(value)) continue;
          const id = `${loc}/${slot.file}:${path}`;
          if (loc === "ko") koBad.push(id);
          else if (!strip(value)) stubOnly.push(id);
        }
      }
    }
    add(koBad.length ? "FAIL" : stubOnly.length ? "WARN" : "PASS", "display stub",
      (koBad.length ? `${koBad.length} ko 표시 슬롯에 [VI-TODO]`
        : stubOnly.length ? `${stubOnly.length} 마커 단독 셀(표시 계층 가드 필요 · B8 대기열)`
          : "표시 슬롯 마커 0")
      + ` (훑은 셀 ${cellsSeen} · 파일 ${filesSeen} · 등재 슬롯 ${L7_CONTENT_SLOTS.length})`,
      (koBad.length ? koBad : stubOnly).slice(0, 8).join(NEWLINE));
  }
}

// 10. ment 셀 내부 정합 — `line` 이 인용한 대사 == `copy`(클립보드 문장) ----
//    ★왜(2026-07-29 실사고): `scenario.*.ment` 셀은 `line` 이 **"이 말을 보내세요"** 라고 지시하며
//      따옴표로 대사를 인용하고, `copy` 가 그 대사를 클립보드에 넣는다. 두 값이 갈리면
//      **읽는 문장과 복사되는 문장이 달라진다.**
//      실제로 `copy` 2셀을 directive 로 재집필하면서 `line` 의 인용을 안 고쳐 24/24 → 22/24 로 깨졌다.
//      ko 3b 는 현재 `copy` 를 표시하니 당장 안 보이지만, 폴백·`line` 우선 경로(1d·3a)에서 드러난다.
//      기존 게이트 어디도 **두 필드의 관계**를 재지 않아 조용히 통과했다.
//    판정: `line` 에 따옴표 인용이 있는데 그중 어느 것도 `copy` 와 같지 않으면 위반.
//      · ko → FAIL(출시 로케일 · 원래 24/24 였다) · 그 외 로케일 → 계수만(스텁이라 인용 자체가 드물다)
{
  const sdir = join(ROOT, "content");
  if (!existsSync(sdir)) add("SKIP", "ment pairing", "no content/ yet");
  else {
    const bad = [];
    let checked = 0;
    for (const loc of readdirSync(sdir).filter((d) => statSync(join(sdir, d)).isDirectory())) {
      const fp = join(sdir, loc, "scenario.json");
      if (!existsSync(fp)) continue;
      let data; try { data = JSON.parse(readFileSync(fp, "utf8")); } catch { continue; }
      for (const [cat, node] of Object.entries(data)) {
        const cells = node && node.ment;
        if (!Array.isArray(cells)) continue;
        cells.forEach((c, i) => {
          if (!c || typeof c !== "object") return;
          const quotes = String(c.line || "").match(/["“]([^"”]+)["”]/g) || [];
          if (!quotes.length) return;
          checked += 1;
          const inner = quotes.map((q) => q.slice(1, -1).trim());
          if (inner.some((q) => q === String(c.copy || "").trim())) return;
          if (loc === "ko") bad.push(`ko/scenario.json:${cat}.ment[${i}] line 인용 "${inner[0]}" ≠ copy "${c.copy}"`);
        });
      }
    }
    add(bad.length ? "FAIL" : "PASS", "ment pairing",
      bad.length ? `${bad.length} 셀에서 line 인용 ≠ copy(읽는 문장과 복사 문장이 다름)`
        : `line 인용 ↔ copy 정합 (${checked} 셀 검사)`,
      bad.slice(0, 6).join(NEWLINE));
  }
}

// 7. Golden lint (A-3 · 골든 v1.3 §5~§14) — 요약 1행 ---------------------
//    상세 리포트: node .claude/skills/lumi-qa/golden-lint.mjs
//    ★ 판정은 항상 WARN 이하 — 골든 §5·§13-4③ 이 "적용 범위 = 신규·증량 셀부터,
//      기존 풀 소급 재집필 금지"를 명시하므로 레거시 팩 위반으로 게이트를 빨갛게
//      만들지 않는다. 신규/증량 팩 차단은 `golden-lint.mjs --strict` 로 건다.
{
  if (!existsSync(join(ROOT, "content", "ko"))) add("SKIP", "golden lint", "no content/ko yet");
  else {
    const res = runGoldenLint({ locale: "ko" });
    const s = summarizeGolden(res);
    const by = Object.entries(s.byLint).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(" · ");
    // ★`_v2` 절대수를 이 줄에 찍는다(`0317 §3 9`) — CLI 에만 있으면 스캔이 꺼져도 게이트 줄은 그대로다.
    //   잠금 = `tools/measure/0317-golden-v2-line.test.mjs`(두 갈래 다 붙었는지 · 수는 팩을 따로 세어 댄다).
    if (!s.fail && !s.warn) add("PASS", "golden lint", `${res.stats.cells} ko cells clean (§5~§14) · ${v2GateSuffix(res.v2)}`);
    else add("WARN", "golden lint",
      `${s.fail} FAIL-class · ${s.warn} WARN-class (${by}) — advisory: 레거시 소급 금지(§13-4③), 신규 셀은 golden-lint --strict · ${v2GateSuffix(res.v2)}`);
  }
}

// 7-a. ★안 그려지는 셀 등재(2026-09-15 · 감독 `0252 §2-ⓒ`) — 요약 1행 · ⛔FAIL 아님
//    `relation-axes` 5축 설명·`dateTemp` 은 엔진이 만들고 v1 이 안 그린다(`0250-dark-cells` 실행 증명).
//    ★그 사실이 **조용하지 않게** 게이트가 매번 수를 찍는다(`0250 §3` 이 금한 「조용히 버리는 꼴」).
//    ⚠️이 줄은 **렌더를 다시 안 돈다** — 수는 팩 구조와 엔진 산출에서만 온다. 상세: node tools/measure/0252-dark-axes.mjs
{
  try {
    const { gateLine } = await import(new URL("../../../tools/measure/0252-dark-axes.mjs", import.meta.url).href);
    add("WARN", "dark cells", gateLine());
  } catch (e) { add("WARN", "dark cells", `확인 불가: ${e.message}`); }
}

// 7-a2. ★꼬리표 없는 코드 커밋(`0334 §3 D2` · 창 넓힘 `0336 A6`) — 창 = 앵커 두 개 이전부터 누적 · 절대수+목록 · ⛔FAIL 없음(옛 커밋은 못 고친다)
//    0 이면 PASS · 1 이상이면 WARN · git 호출 실패·앵커/--since 못 찾음도 WARN(확인 불가) — 판정은 `gateVerdict`(던지지 않는다 · 시험 W5).
{
  try {
    const { gateVerdict } = await import(new URL("../../../tools/measure/0334-untagged-commits.mjs", import.meta.url).href);
    const v = gateVerdict();
    add(v.level, "untagged commits", v.text);
  } catch (e) { add("WARN", "untagged commits", `확인 불가: ${e.message}`); }
}

// 7-b. 컴프 스냅샷 동기 + etag 읽은 시각 (D-4 · #7 · 2026-08-11)
//   ★추적을 시작한 순간 **새 실패 경로**가 생겼다 — 재임포트하고 커밋을 잊으면 CI 가 옛 컴프로 돈다.
//   그리고 `etag`(대상의 시계) 옆에 **읽은 시각**(관측자의 시계)이 없으면 인과를 못 가른다.
//   읽은 시각 미기록은 **FAIL 이 아니라 계수**다 — RC5-7 은 계측기에 필드가 없어 소급 불가.
{
  try {
    /* ★`ok: null` = **미판정**(git 호출 실패 — 락 경합 등). **FAIL 이 아니라 WARN 이다.**
     *   실물(2026-08-22): 게이트가 테스트 스위트와 동시에 돌 때 이 축이 「HEAD 에 없다」로 FAIL 했는데
     *   혼자 돌리면 통과했다 — **없는 결함을 쫓게 만드는 자리**였다. ★모르면 모른다고 찍는다. */
    /* ★정본이 둘이 된 뒤로 **둘 다** 본다(2026-09-06 · `0184` 조건 5).
     *   하나만 보면 나머지가 조용히 흘러도 초록이다 — 이 회차에 실제로 Yeona 정본이 덮였고
     *   그것을 잡은 것이 이 줄이었다. 그때 v2 정본은 **아무도 안 보고 있었다.** */
    const d = snapshotDriftAll(ROOT);
    add(d.ok === null ? "WARN" : d.ok ? "PASS" : "FAIL", "comp snapshot",
      `${d.why} · etag 이력 ${COMP_HISTORY.length}행(읽은시각 미기록 ${MISSING_READ_AT} — RC5-7 소급 불가)`);
  } catch (e) { add("FAIL", "comp snapshot", `확인 불가: ${e.message}`); }
}

// 7-b. 요청 확인 문자열 — **대장이 컴프보다 뒤처졌는지**를 재임포트마다 자동으로 본다.
//   ★근거: RC1-b·RC2-b 를 14일간 🔴 로 들고 있었는데 둘 다 도착해 있었다. 열린 요청이
//   사실상 전부 그랬다(REQ-FEEDBACK 은 약 3주). **검사가 없는 선언 문서는 부패해도 초록이다.**
//   판정이 아니라 **재확인 신호**라 WARN 이다 — 요청이 아직 안 온 것은 정상 상태다.
//   ⚠️ 보는 것 = 「시안이 도착했나」뿐. **「우리가 그렇게 그렸나」(구현 착지)는 다른 축이고 안 본다.**
{
  try {
    const p = join(ROOT, REQ_SNAPSHOT);
    if (!existsSync(p)) add("SKIP", "request probe", `스냅샷 부재(${REQ_SNAPSHOT})`);
    else {
      const rowsAll = requestProbe(readFileSync(p, "utf8"));
      // ★2026-08-19(지시 0050 조건 4ⓑ) — **발신 전 등재는 요약에서 뺀다.**
      //   안 보낸 것을 「미반영」으로 세면 요약이 **보내지도 않고 답이 없다**고 말하게 된다.
      //   빼되 **수는 찍는다** — 안 찍으면 「등재 안 함」과 구별이 안 된다(면제 규율).
      const rows = activeOf(rowsAll);
      const pend = pendingOf(rowsAll);
      const unmet = rows.filter((r) => !r.met);
      const old = rows.filter((r) => r.met && r.sent < "2026-08-01");
      const kc = strictKeys(kindCounts(rows), KIND_COUNT_KEYS, "request-probe:kindCounts()");
      const wait = awaitingReimport(rows);
      // ★★도착 축(지시 0032 조건 3ⓔ) — **회신 온 미반영은 부채가 아니라 「재임포트 대기」**다.
      //   이 수 하나가 없어서 0014~0022 다섯 회차가 막혔다.
      add(unmet.length ? "WARN" : "PASS", "request probe",
        `요청 ${rows.length} · 반영 ${rows.length - unmet.length} · 미반영 ${unmet.length}`
        + `${unmet.length ? ` (${unmet.map((r) => r.id).join(", ")})` : ""}`
        + `${pend.length ? ` · **발신 전 ${pend.length}건은 안 셌다**(${pend.map((r) => r.id).join("·")} — \`sent\` 들어오면 자동 합류)` : ""}`
        + ` ▸ **재임포트 대기 ${kc.재임포트대기}${wait.length ? `(${wait.map((r) => r.id).join("·")})` : ""} · 무회신 부채 ${kc.무회신부채} · 통보 ${kc.미반영통보}**`
        + ` · 성격 요청 ${kc["요청"]}/통보 ${kc["통보"]}/미분류 ${kc.unknown}`
        + ` · 소급 등재 ${old.length}건 — **시안 도착만 본다(구현 착지는 다른 축)**`);
    }
  } catch (e) { add("FAIL", "request probe", `확인 불가: ${e.message}`); }
}

// 7-d. 회차 체인 정합(지시 0034 조건 3) — **머리 블록만** 본다. 어긋남을 사람이 눈으로 맞춰 오던 자리다.
{
  try {
    const a = chainAudit();
    const open = a.open.map((d) => d.file.slice(0, 4)).join("·");
    add(a.live.length ? "WARN" : "PASS", "round chain",
      `회차 파일 ${a.files} · 지적 ${a.issues.length}(**소급 제외 ${a.retro}** · 현행 ${a.live.length})`
      + ` · 결번 ${a.missing.length ? a.missing.join(",") : 0}`
      + ` · **이름 붙은 결번 ${a.namedGaps.length}**(얼린 목록 ${a.slipsLen} 외 결번만 센다)`
      + ` · **안 닫힌 회차 ${a.open.length}**${open ? `(${open})` : ""}`
      // ★규율 이름을 손으로 나열하면 **새 규율이 조용히 빠진다**(2026-08-21 실측: 합계는 68 인데 셋만 적혀 68≠36).
      + ` · **신설 규율 면제 ${a.exemptTotal}**(${Object.entries(a.exempt).map(([k, v]) => `${k} ${v}`).join(" · ")}`
      + ` — 소급 안 함 · **세고 적는다**)`
      + ` — 머리 블록만 본다(본문·이행 미검사) · 닫는 것은 감독`);
  } catch (e) { add("FAIL", "round chain", `확인 불가: ${e.message}`); }
}

// 7-e. 출시 게이트(지시 0042 조건 2) — **만기가 안 온 부채는 「없는 부채」가 아니다.**
//   미배포라 **여기서는 안 막는다**(상시 적색이 되면 적색이 정보를 잃는다). 출시 판정은 `--release`.
{
  try {
    const r = releaseAudit();
    add("PASS", "release gate",
      `**출시 차단 ${r.total}건**(출처: 토큰 ${r.token} · Kenny 지목 ${r.kenny})`
      + ` · 자리표시 ${r.placeholder} · 배너 ${r.banner} · 사용자 도달 ${r.reachable}/${r.total}`
      + ` — **지금은 안 막는다(미배포)** · 만기는 **사건 결박**(첫 배포) · 판정은 \`node tools/release-gate.mjs --release\``);
  } catch (e) { add("FAIL", "release gate", `확인 불가: ${e.message}`); }
}

// 7-e-2. ★★**켜진 채 나가는 걸 막는다**(2026-09-02 · 지시 0148 조건 2ⓒ).
//   ⚠️**끄는 검사가 아니다** — 「지금 꺼져 있나」가 아니라 「배포되는 파일에 켜진 채 남아 있나」를 본다.
//   근거: 테스트 기간에 유료 리포트를 열어야 하는데, 그걸 `locale/*/config.json` 에서 켜면
//   **그 파일이 배포된다** → 오픈일에 검증 안 된 결제 퍼널이 실사용자에게 산다(GA4 과금 발화 12곳 · 0139).
//   ⇒ 켜는 자리는 **브라우저 1대**(`?test=premium` · web/flags.js `applyFlagOverrides`)로 옮기고,
//     설정 파일은 이 검사가 문다. 오픈 뒤 과금이 범위에 들어오면 **이 검사부터 고쳐야** 한다(의도).
{
  try {
    const OFF_AT_OPEN1 = ["premiumEnabled"]; // 1차 오픈 시점에 false 여야 하는 것(과금 = 범위 밖)
    const dirs = ["kr", "vn"];
    const bad = [];
    const seen = [];
    for (const d of dirs) {
      const p = join(ROOT, "locale", d, "config.json");
      if (!existsSync(p)) { bad.push(`${d}: config.json 없음`); continue; }
      const f = (JSON.parse(readFileSync(p, "utf8")).features) || {};
      for (const k of OFF_AT_OPEN1) {
        if (f[k] === true) bad.push(`${d}.${k}=true`);
        else if (typeof f[k] !== "boolean") bad.push(`${d}.${k} 누락(기본값 true 로 떨어진다)`);
      }
      seen.push(`${d}(premium ${f.premiumEnabled} · why ${f.discoveryWhyEnabled})`);
    }
    const src = readFileSync(join(ROOT, "web", "flags.js"), "utf8");
    const hasSeam = /export function applyFlagOverrides/.test(src) && /TEST_ALIASES/.test(src);
    add(bad.length || !hasSeam ? "FAIL" : "PASS", "open1 flags",
      `배포되는 국가 설정 ${seen.join(" · ")}`
      + ` · **켜진 채 나가는 것 ${bad.length}**${bad.length ? ` → ${bad.join(", ")}` : ""}`
      + ` · 테스트 스위치 ${hasSeam ? "있다(`?test=premium` · 브라우저 1대)" : "**없다**(켤 방법이 없으면 설정 파일을 켜게 된다)"}`
      + " — ⚠️**이 검사가 보는 것은 설정 파일뿐이다**(실렌더·서버 결제 경로는 안 본다)");
  } catch (e) { add("FAIL", "open1 flags", `확인 불가: ${e.message}`); }
}

// 7-c. 실렌더 대상 N — **검사가 밟는 경로 ≠ 사용자가 밟는 경로**(형태 기반 표 ⑳).
//   근거: `formHost is not defined` 가 유닛·게이트 전부 초록인 채로 화면을 죽였다(실렌더로만 잡힘).
//   처방은 있었는데 **커버리지가 조용히 줄 수 있다** — 새 화면을 하네스 경로에 안 넣으면 아무도 모른다.
//   ⚠️ **도는 것과 재는 것은 다르다** — 이 수는 「진입이 되는가」의 상한이지 검사 품질이 아니다.
{
  try {
    const c = renderCoverage(ROOT);
    // ★층이 셋이다 — ①라우트가 있다 ②하네스가 돈다 ③**사용자가 도달한다**(표 ㉑).
    //   ①②만 재던 첫 판이 초록이었는데 `#/ritual` 진입점이 0 이었다(언급 2곳이 전부 주석).
    const bad = c.uncovered.length + c.noEntry.length;
    add(bad ? "FAIL" : "PASS", "render coverage",
      `라우트 ${c.routes.length} · 하네스 ${c.scanned} · 안 도는 것 ${c.uncovered.length}`
      + ` · **진입 링크 0 인 라우트 ${c.noEntry.length}**(주석 안 참조 ${c.stripped}건 제외 · 홈 면제)`
      + `${bad ? ` → ${[...c.uncovered, ...c.noEntry].map((r) => "#/" + r).join(", ")}` : ""}`);
  } catch (e) { add("FAIL", "render coverage", `확인 불가: ${e.message}`); }
}

// 7-d. 층 ④ — **착지한 화면 모듈이 라우터에 닿는가**(표 ㉑ · 지시 0014 조건 2).
//   ★7-c 는 **라우트 목록**을 돈다 → **라우트가 없는 화면은 셀 대상 자체가 아니다**.
//   실물: `13f`(`room-ritual-wait.js`)가 착지했는데 7-c 는 초록이었다. 이 축이 그 구멍이다.
{
  try {
    const bad = unroutedScreens();
    add(bad.length ? "FAIL" : "PASS", "screen route",
      `착지 화면 ${landedScreens().length} · **라우터 미연결 ${bad.length}**${bad.length ? ` → ${bad.join(", ")}` : ""}`);
  } catch (e) { add("FAIL", "screen route", `확인 불가: ${e.message}`); }
}

// 8. COMP-PENDING commit gate — every emitted data-comp-pending="X" marker must
//    have a matching request registered in .Lumi_doc/design-requests.md (token X).
//    커밋 단위 규칙을 **작업본(whole-tree) 부분집합**으로 강제한다: CODE ⊆ DESIGN.
//    근거(스테이징 diff 대신 whole-tree): qa-gate 의 다른 스캔이 전부 whole-tree 라
//    일관되고, "모든 마커에 요청서" 는 트리 전역 불변식이라 diff 로는 이전 커밋의
//    고아 마커를 놓친다. 게이트는 커밋 전 QA/pre-commit 로 돌아 고아 마커가 남는
//    커밋을 막으므로 "커밋 단위" 의도는 그대로 충족(더 강한 조건).
{
  const drPath = join(ROOT, ".Lumi_doc", "design-requests.md");
  const jsFiles = ["web", "public"].flatMap((d) => walk(join(ROOT, d), /\.jsx?$/))
    .filter((f) => !/\.test\.jsx?$/.test(f));
  if (!existsSync(drPath) || !jsFiles.length) add("SKIP", "comp-pending", "no design-requests.md or web js");
  else {
    const drText = readFileSync(drPath, "utf8");
    const codeTokens = new Map(); // token -> "web/..:line" (first site)
    const litRe = /^['"]([\w-]+)['"]$/;
    // 방출부(emit): setAttribute('data-comp-pending', EXPR) 또는 .dataset.compPending = EXPR
    const emitRe = /setAttribute\(\s*['"]data-comp-pending['"]\s*,\s*([^)]+)\)|(?:\.dataset\.compPending|\[\s*['"]data-comp-pending['"]\s*\])\s*=\s*([^;\n]+)/g;
    for (const f of jsFiles) {
      const nf = norm(f).replace(/^.*\/(web|public)\//, "$1/");
      const src = readFileSync(f, "utf8");
      // 파일 내 단순 const 문자열 맵(예: const PENDING = { recent: 'c4-recent-note' }) → 간접 참조 해소
      const maps = {};
      for (const m of src.matchAll(/const\s+([A-Za-z_$][\w$]*)\s*=\s*\{([\s\S]*?)\}/g)) {
        const entries = {};
        for (const e of m[2].matchAll(/([A-Za-z_$][\w$]*)\s*:\s*['"]([\w-]+)['"]/g)) entries[e[1]] = e[2];
        if (Object.keys(entries).length) maps[m[1]] = entries;
      }
      const resolve = (raw) => {
        const expr = raw.trim();
        const tern = expr.match(/\?([^:?]+):(.+)$/); // cond ? A : B → 양쪽 다 수집
        if (tern) return [...resolve(tern[1]), ...resolve(tern[2])];
        const lit = expr.match(litRe); if (lit) return [lit[1]];
        const ref = expr.match(/^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)$/);
        if (ref && maps[ref[1]] && maps[ref[1]][ref[2]]) return [maps[ref[1]][ref[2]]];
        return [];
      };
      let mm;
      while ((mm = emitRe.exec(src))) {
        const ln = src.slice(0, mm.index).split("\n").length;
        for (const tok of resolve(mm[1] || mm[2] || "")) if (!codeTokens.has(tok)) codeTokens.set(tok, `${nf}:${ln}`);
      }
    }
    // 등재 판정: 토큰이 design-requests.md 에 **단어 경계**로 존재( `3c` 가 `#f63c…`/`13c` 에 오탐 안 되게 )
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const registered = (tok) => new RegExp(`(?:^|[^\\w-])${esc(tok)}(?![\\w-])`).test(drText);
    const orphans = [...codeTokens].filter(([tok]) => !registered(tok));
    /* ★모집단(지시 `0236` 조건 2-a) — 마커 0 이 「없어서 0」인지 「안 훑어서 0」인지 갈린다.
     *   ⚠️★**첫 판은 「요청서 N줄」을 같이 찍었다가 되물렸다** — `줄` 이 단위 목록에 있어서
     *   분모 읽는 자들이 **그 수(1,725)를 이 항목의 모집단으로** 집었다. ★이 항목이 훑은 것은
     *   **js 파일**이지 요청서 줄이 아니다 ⇒ **모집단 아닌 수를 모집단처럼 보이게 적지 않는다.** */
    const scope = ` (훑은 파일 ${jsFiles.length})`;
    if (!codeTokens.size) add("PASS", "comp-pending", `no data-comp-pending markers${scope}`);
    else if (orphans.length) add("FAIL", "comp-pending",
      `${orphans.length} marker(s) missing design-requests.md request${scope}`,
      orphans.map(([t, loc]) => `${t}  (${loc}) — add REQ token to .Lumi_doc/design-requests.md`).join("\n"));
    else add("PASS", "comp-pending", `${codeTokens.size} marker(s) all registered (⊆ design-requests.md)${scope}`);
  }
}

// 8-a2. ★★쉬운 말 **톱니** — v2 팩 본문 (`plain-words.md §2-1` · 판정 `0301 §2-3`)
//   ★**왜 여기 서나**: `golden-lint` 의 `L7` 은 ① **i18n 제목층 키 + 등재 슬롯 6종**만 보고
//   ② 전부 **WARN**(비차단)이다 ⇒ **v2 팩(`content/ko/_v2/`)은 한 번도 안 훑렸다**(실측).
//   ⇒ v2 팩 전용 **FAIL 채널**을 옆에 세운다. 금지어가 든 **문장 수는 줄기만 한다**(톱니).
//   ⛔**면제 목록 0** — 「이 셀은 봐준다」가 없다. 줄어드는 **수 하나**뿐이다.
//   ⚠️**이 검사가 보는 것**: v2 팩의 **한글 문장 값**뿐이다(화면에서 조립되는 문자열 · `vi` 팩 ·
//     사전 밖 비유는 **원리적으로 못 본다** — 그 자가 자기 출력에 적는다).
{
  try {
    const out = execSync(`node ${JSON.stringify(join(ROOT, "tools", "measure", "0301-plain-words.mjs"))}`,
      { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const hit = (out.match(/금지어가 든 문장\s+(\d+)/) || [])[1];
    const today = (out.match(/그중 오늘 면 몫\s+(\d+)/) || [])[1];
    const ratchet = (out.match(/★톱니\s+(.+)/) || [])[1] || "";
    add("PASS", "plain words", `v2 팩 금지어 문장 **${hit}**(오늘 면 ${today}) · 톱니 ${ratchet.trim()}`
      + " · ⛔면제 목록 0 — 줄어드는 **수 하나**뿐이다"
      + " · ⚠️ 화면에서 **조립되는** 문자열 · `vi` 팩 · 사전 밖 비유는 **원리적으로 못 본다**(값이 파일에 없다)");
  } catch (e) {
    const out = `${e.stdout || ""}${e.stderr || ""}`.trim();
    add("FAIL", "plain words", "★쉬운 말 톱니가 **늘었다** — 금지어가 든 문장이 핀보다 많다(`plain-words.md` 바꿈표로 고쳐라)",
      out.split(NEWLINE).slice(-14).join(NEWLINE));
  }
}

// 8-a3. ★★쉬운 말 톱니 — **v1 팩 본문** (`0305 §2` 1 · `0303 §1-ⓓ`)
//   ★**왜 둘째 채널인가**: 위 채널은 `content/ko/_v2/` 만 본다. v1 팩(`content/ko/*.json`)은
//   `L7`(제목층) 도 위 채널도 **안 본다** ⇒ 같은 구멍이 v1 쪽에 그대로 있었다.
//   ⛔**이 축은 글자를 안 고친다**(v1 라우트를 v2 로 바꾸는 회차에 고친다) — **수만** 든다.
//   ⚠️**이 검사가 보는 것**: v1 팩의 **한글 문자열 값**뿐이다(깊이 훑는다 — 배열·중첩 객체라
//     한 겹만 보면 거의 0 이 나온다). 화면 조립 문자열 · `vi` · 「사이」의 일상 용법은 **못 본다**.
{
  try {
    const out = execSync(`node ${JSON.stringify(join(ROOT, "tools", "measure", "0301-plain-words.mjs"))} --v1`,
      { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const hit = (out.match(/금지어가 든 문장\s+(\d+)/) || [])[1];
    const seen = (out.match(/훑은 문장\(v1 팩\)\s+(\d+)/) || [])[1];
    const ratchet = (out.match(/★톱니\s+(.+)/) || [])[1] || "";
    add("PASS", "plain words v1", `v1 팩 금지어 문장 **${hit}** / 훑은 ${seen} · 톱니 ${ratchet.trim()}`
      + " · ⛔이 축은 **글자를 안 고친다**(수만 든다) · ⛔면제 목록 0"
      + " · ⚠️ 화면 조립 문자열 · `vi` 팩 · 「사이」의 일상 용법은 **원리적으로 못 본다**");
  } catch (e) {
    const out = `${e.stdout || ""}${e.stderr || ""}`.trim();
    add("FAIL", "plain words v1", "★v1 쉬운 말 톱니가 **늘었다** — 금지어가 든 문장이 핀보다 많다(⛔글자를 고치지 말고 왜 늘었는지 보라)",
      out.split(NEWLINE).slice(-14).join(NEWLINE));
  }
}

// COPY_PLAIN_AXIS_BEGIN
// 8-a4. 한국어 금지 패턴 — strict 위반/기준선 초과/검사 불가는 모두 차단한다.
// 판정은 CLI 종료 코드뿐이다. 출력 문구를 판정으로 읽거나 FAST에서 생략하지 않는다.
{
  const scope = "content/ko 전체(_v2 포함) + i18n/ko.json; 미확인: 화면 도달/JS 조립/변수 치환/저장된 옛 문구/JSON 밖 콘텐츠/사전 밖 비유/의미적 완결성";
  try {
    const r = spawnSync(process.execPath, [join(ROOT, "tools", "copy-plain.mjs")], {
      cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
      timeout: 30000, maxBuffer: 16 * 1024 * 1024, windowsHide: true,
    });
    const ok = r.status === 0 && !r.error && !r.signal;
    const reason = ok ? "strict 위반 0 · 기준선 증가 없음"
      : r.status === 1 ? "검사 실패(strict 위반/기준선 초과 또는 입력·실행 오류)"
        : "검사 불가";
    add(ok ? "PASS" : "FAIL", "copy plain",
      `${reason} · exit=${r.status ?? "없음"} · ${scope}`,
      ok ? "" : tail(`${r.stdout || ""}\n${r.stderr || ""}\n${r.error?.message || r.signal || ""}`));
  } catch (e) {
    add("FAIL", "copy plain", `검사 불가 · ${scope}`, e.message);
  }
}
// COPY_PLAIN_AXIS_END

// 8-b. DS 번들 ↔ 09·11장 표 (지시 `0208` 조건 3) — ★**공유 넷의 정본이 저장소로 왔다.**
//   앞으로 「디자인 파일이 정본 · 09장이 받아 적음」이 아니라 **`design-system/` 번들이 정본이고
//   디자인이 카드를 읽는다**. 그러면 09·11장이 바뀌었는데 번들을 다시 안 만든 상태가
//   **조용한 거짓말**이 된다 — 그 자리를 여기서 막는다(`ds-bundle --check` = 생성 결과 ↔ 디스크 바이트 비교).
//   ⚠️**이 검사가 보는 것**: 번들 파일이 **표에서 다시 만들면 같은 바이트인가**까지다.
//     카드가 예쁜지 · 컴프와 픽셀이 같은지 · 디자인 프로젝트에 **올라갔는지**는 **안 본다**(별개 축).
{
  try {
    const out = execSync(`node ${JSON.stringify(join(ROOT, "tools", "ds-bundle.mjs"))} --check`,
      { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const line = out.trim().split(NEWLINE)[0] || out.trim();
    add("PASS", "ds bundle", `${line} · 🏷️ 이 수는 **번들이 09·11장 표와 같은가**`
      + " — **여기서는** 로컬 바이트까지만 본다(카드가 예쁜지 · 컴프와 픽셀이 같은지 · 디자인"
      + " 프로젝트에 **올라갔는지**는 **이 게이트가 아니다** · 그건 `list_files` 축이다)");
  } catch (e) {
    const out = `${e.stdout || ""}${e.stderr || ""}`.trim();
    add("FAIL", "ds bundle", "번들이 09·11장 표와 어긋난다 — `node tools/ds-bundle.mjs` 를 다시 돌려라",
      out.split(NEWLINE).slice(0, 12).join(NEWLINE));
  }
}

// 7-e2. 조용한 읽기 상비(지시 0056 조건 1ⓒ) — ★**다음 개명이 여기서 잡히게.**
//   `0055` 가 「선언이 다른 파일 + 그 모듈을 수입」인 키 색인을 **19건** 셌고, `구현됨` 은 그중
//   **이름이 실제로 바뀐 한 건**이었을 뿐이다. ★**위험 = 형태 × 발화 조건** — 형태는 흔하고
//   발화(개명)가 드물었다. 그래서 **등재만 하던 도구를 게이트로 세운다.**
//   ⚠️ **이 검사가 보는 것** = `tools/`·`.claude/skills/` 의 `.mjs` 뿐이다(`web/`·`engine/` 은 안 본다).
//     동적 키·외부 스키마는 **원리적으로 못 본다** — 그 수를 같이 찍어 「안 봄」과 「없음」을 가른다.
{
  try {
    const s = silentReadAudit();
    add(s.risk.length ? "FAIL" : "PASS", "silent read",
      `키 색인 ${s.keyReads.length} · 교차 ${s.cross.length} · 수입 동반 ${s.crossImported.length}`
      + ` · **껍데기 ${s.guarded.length}(없는 키면 터진다)** · ★**남은 조용함 ${s.risk.length}** · 판독 목록 ${s.judged.length}`
      + ` · 가짜 보간 ${s.fake.length}(판독 ${s.fake.filter((r) => FAKE_INTERP_KNOWN.some((k) => k.at === r.file)).length})`
      + ` · 동적 키 ${s.dynamic.length}·외부 스키마 ${s.external.length} **원리적으로 못 본다**`
      // ★2026-08-23(지시 0080 조건 2ⓐ) — 범위를 넷으로 넓혔다. 앞엔 `.mjs` 만 봐서
      //   `web/`·`engine/` 은 **범위에 넣어도 0 파일**이었다(「안 본다」가 아니라 「볼 수 없다」였다).
      + ` · (범위: \`tools/\`·\`.claude/skills/\`·\`web/\`·\`engine/\` \`.mjs\`+\`.js\``
      + ` — 남은 한계는 **동적 키**이고 위에 수로 찍는다)`,
      s.risk.map((r) => `${r.file}:${r.line}  ${r.recv}["${r.key}"] — 선언은 ${r.declFiles.join(", ")}`).join(NEWLINE));
  } catch (e) { add("FAIL", "silent read", `확인 불가: ${e.message}`); }
}

// ---- Render -----------------------------------------------------------
// 7-f. 출력 위생(지시 0052 조건 3) — ★**게이트가 자기 출력을 스캔한다.**
//   `구현됨 undefined` 가 **여러 회차 동안 이 요약 안에** 떠 있었고 우리가 매번 그 줄을 읽었다.
//   ★매 회차 보는 출력일수록 안 읽는다 — 눈이 그 자리를 모양으로만 지나간다. 그래서 기계에 맡긴다.
//   ⚠️ **자기 자신을 본다** — 아래 add() 보다 앞선 결과만 스캔 대상이다(이 줄 자신은 못 본다).
//     그건 상관없다. 이 줄은 결함을 **인용**할 때 백틱으로 감싸므로 스캔에서 빠진다.
{
  const target = results.map((r) => `${r.name} ${r.detail}`).join(NEWLINE);
  const h = scanOutput(target, "qa-gate");
  add(h.findings.length ? "FAIL" : "PASS", "output hygiene",
    h.findings.length
      ? `**${h.findings.length}건 누출** — ${h.findings.map((f) => `${f.token}@${f.text.split(" ")[0]}`).join(" · ")}`
        + ` · **템플릿 보간이 실패한 자리다**(축을 갈랐는데 읽는 쪽을 안 고쳤나 먼저 봐라)`
      : `요약 ${results.length}줄 · **누출 0**(\`undefined\`·\`NaN\`·\`[object Object]\`·\`Infinity\`·\`null\` · 빈 강조/칸/괄호)`
        + ` · 제외 인라인 코드 ${h.stripped}구간 — **인용이지 출력값이 아니다**`
        + ` · ⚠️ 자유형 빈 값(라벨만 있고 수가 없는 줄)은 **원리적으로 못 본다**`);
}

/* 7-g. ★**하드코딩 `PASS` 는 좁힌 이유를 같은 줄에 적는다**(2026-08-21 신설 · 지시 0070 조건 4ⓑ).
 *
 * ★★규율의 정확한 판(감독 정정 · `0070 §2`③): **개수만 찍는 것이 죄가 아니다.**
 *   `release gate`·`mirror hex` 는 조건 없이 `PASS` 를 주지만 **왜 안 막는지를 같은 줄에 적는다** —
 *   그건 **선언된 좁힘**이라 정당하다. `contract review` 는 안 적어서 **신호가 통과할 자리가 없었다**(`0067` 에 배선).
 *   ⇒ **죄는 「좁힌 이유를 같은 줄에 안 적은 것」**이다.
 *
 * ⚠️ **자기 소스를 문자열로 읽는다** — 「문자열을 구조로 해석하는 코드」다. 1판이 **오탐 3건**을 냈고
 *   그 셋이 정확히 이 부류의 교과서다:
 *   ① `else add("PASS", …)` **2건** — 조건부인데 `if (` 를 **같은 줄 앞에서만** 찾아서 놓쳤다.
 *   ② ★★**스캐너가 자기 자신을 물었다 1건** — 이 주석의 `add("PASS"` 와 아래 `indexOf('add("PASS"')` 의
 *      **인자 문자열**이 매치됐다. 「도구가 읽는 파일에 그 도구의 파서를 오염시키는 것」의 실물이다.
 *   ⇒ **주석 줄과 따옴표 안은 뺀다**(뺀 수를 찍는다).
 *
 * ⚠️ **여전히 못 보는 것**: 변수로 넘어간 상태(`add(revState, …)`)는 **하드코딩이 아니라** 안 본다 ·
 *   좁힘 문구를 **다른 낱말**로 적으면 `NARROW` 가 못 알아본다(사전식 판정 — 뜻은 안 본다).
 */
{
  const src = readFileSync(fileURLToPath(import.meta.url), "utf8");
  const NARROW = ["안 막는다", "미배포", "추측 금지", "판정은", "원리적으로", "관측 창", "이 게이트가 아니다", "여기서는"];
  const CALL = 'add("PASS"';
  const lines = src.split(/\r?\n/);
  const bare = [], guarded = [], missing = [], selfRef = [];
  for (let i = 0; i < lines.length; i += 1) {
    const at = lines[i].indexOf(CALL);
    if (at < 0) continue;
    const trimmed = lines[i].trim();
    // ★주석 줄·따옴표 안은 **호출이 아니다** — 스캐너가 자기 문서와 자기 인자를 물지 않게.
    if (/^(\*|\/\/|\/\*)/.test(trimmed) || /['"`]$/.test(lines[i].slice(0, at))) { selfRef.push(i + 1); continue; }
    const before = lines[i].slice(0, at);
    if (/\bif\s*\(|\belse\b|\?\s*$|\?\s*"/.test(before)) { guarded.push(i + 1); continue; }
    bare.push(i + 1);
    // 호출 구간 = 이 줄부터 괄호 균형이 맞을 때까지(문자열 안 괄호는 세지 않는다).
    let depth = 0, seen = false, body = "";
    for (let j = i; j < lines.length && !(seen && depth === 0); j += 1) {
      let q = null;
      for (const ch of lines[j]) {
        if (q) { if (ch === q) q = null; continue; }
        if (ch === '"' || ch === "'" || ch === "`") { q = ch; continue; }
        if (ch === "(") { depth += 1; seen = true; }
        if (ch === ")") depth -= 1;
      }
      body += lines[j];
    }
    if (!NARROW.some((n) => body.includes(n))) missing.push(i + 1);
  }
  /* ★★**비율을 찍으면 전을 같이 찍는다**(2026-08-23 · 지시 0080 조건 3ⓒ · `hardcoded PASS` 선례).
   *
   * 실사고: `0077` 이 `M1` 의 편중을 **후만** 인용했고 감독이 그 수를 **「대가」로 읽었다.**
   * 전(`∞` · 0회 인원 1~2명)을 같이 놓았으면 **나아진 것**임이 바로 보였다.
   * ★**값이 나쁘다는 것은 비교 없이는 말할 수 없다.**
   *
   * ⇒ 도구가 **비율(`N.NN×`)을 찍는 줄**에 **전을 나타내는 표시**(`전`·`→`·`기대값`·`비교 없음`)가
   *   같이 있는지 본다. 없으면 FAIL.
   * ⚠️ **이 검사가 보는 것**: `tools/` 의 CLI 출력 문자열. **안 보는 것**: 런타임에 조립된 문장 ·
   *   보고서 산문 · 다른 언어. ★**「목록에 없다」는 「비교 없는 인용이 없다」가 아니다.** */
  const ratioFiles = ["board-fairness.mjs", "board-selection-diff.mjs", "moodmaker-axis.mjs", "board-aggregate-measure.mjs"];
  const RATIO_RE = /\}×|\}\s*배|toFixed\(2\)\}×/;
  const COMPARATOR = ["전 ", "전→", "→**", "기대값", "비교 없음", "before", "이전"];
  const noBase = [];
  for (const f of ratioFiles) {
    let text = "";
    try { text = readFileSync(join(ROOT, "tools", f), "utf8"); } catch { continue; }
    text.split(/\r?\n/).forEach((l, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(l)) return;              // 주석은 출력이 아니다
      if (!/say\(|console\.log\(/.test(l) || !RATIO_RE.test(l)) return;
      if (!COMPARATOR.some((c) => l.includes(c))) noBase.push(`${f}:${i + 1}`);
    });
  }
  add(noBase.length ? "FAIL" : "PASS", "ratio needs before",
    noBase.length
      ? `**전 없이 비율만 찍는 줄 ${noBase.length}건** — ${noBase.join(", ")}`
        + ` · ★**값이 나쁘다는 것은 비교 없이는 말할 수 없다**(전을 같이 찍거나 「비교 없음」이라고 적어라)`
      : `비율 출력 파일 ${ratioFiles.length} · **전 없는 줄 0**`
        + ` · ⚠️ 범위는 \`tools/\` CLI 문자열 — 조립 문장·보고서 산문은 **안 본다**`);
  add(missing.length ? "FAIL" : "PASS", "hardcoded PASS",
    missing.length
      ? `**좁힌 이유 없는 하드코딩 \`PASS\` ${missing.length}건** — 줄 ${missing.join(",")}`
        + ` · ★**개수만 찍는 것이 죄가 아니라 좁힌 이유를 같은 줄에 안 적은 것이 죄다**`
      : `무조건 \`PASS\` **${bare.length}건 · 전부 좁힌 이유 명시**(줄 ${bare.join(",")})`
        + ` · 조건부 ${guarded.length} · **자기참조 제외 ${selfRef.length}**(주석·인자 문자열)`
        + ` · ⚠️ **변수 상태(\`add(revState,…)\`)는 하드코딩이 아니라 안 본다**`);
}

const counts = results.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
/**
 * ★ **원자료 보존** (2026-08-06 신설) — 게이트 전체 출력을 파일로 남긴다.
 *
 * 왜: 한 회차에서 `17 PASS · 2 FAIL` 이 나왔는데 **그 회차에 grep 을 좁게 걸어**
 *   두 번째 FAIL 의 정체가 출력되지 않았고, 이후 6회 재현 실패로 **영영 미규명**이 됐다.
 *   "그때 무엇을 grep 할지"는 **미리 알 수 없다** — 그래서 전체를 남긴다.
 *   (요약이 아니라 원자료를, 그리고 사후에 되짚을 수 있게 — 이 웨이브 조항의 실행형.)
 *
 * 최근 N회분만 남긴다(디스크 무한 증가 방지). `_workspace/` 는 gitignore 대상이다.
 */
/* ★★**10 이 이번에 모자랐다**(2026-08-31 · 지시 `0134` 조건 2ⓑ · 실측).
 *   `0132` 회차에서 `34 PASS · 1 FAIL` 이 한 번 났고, **알아채고 되짚기까지 게이트를 7회 넘게** 돌렸다.
 *   ⇒ 그 로그가 **회전으로 사라졌고**(살아남은 10개 전부 `0 FAIL`) 어느 줄이 빨간지 **영영 모른다**.
 *   ★**이 파일 머리말이 「이후 6회 재현 실패로 영영 미규명」이라고 적어 둔 그 일이 다시 났다** —
 *     그때는 **grep 이 좁아서**였고 이번엔 **보관이 짧아서**다. 같은 결말, 다른 원인.
 *   ⇒ 30 으로 올린다(한 회차가 게이트를 여러 번 돌려도 **그 회차분이 다 남게**).
 *     8KB × 30 ≈ **240KB** — `_workspace/` 는 gitignore 라 저장소에 안 들어간다. */
const GATE_LOG_KEEP = 30;
const _print = console.log;
const _buf = [];
console.log = (...a) => { _buf.push(a.join(" ")); _print(...a); };
process.on("exit", () => {
  try {
    const dir = join(ROOT, "_workspace", "gate-log");
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    /* ★**산출이 스스로 「무엇이었나」를 말한다**(지시 `0134` 조건 2ⓒ) — 시각 · 커밋 · 명령.
     *   ⚠️전엔 **파일명의 시각뿐**이었다. 커밋을 모르면 「그때 무엇을 재고 있었나」를 못 되짚는다.
     *   커밋 조회가 실패해도 로그는 남긴다(`?` 로 적는다 — 없는 것을 지어내지 않는다). */
    let head = "";
    try {
      const sha = execSync("git rev-parse --short HEAD", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      const dirty = execSync("git status --porcelain", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
      /* ⚠️존재를 뜻하는 그 두 글자를 여기 쓰지 않는다 — `axis-readers` 가 `pair.code` 축의
         **값 어휘**로 잡아 이 파일을 그 축의 「읽는 쪽」으로 세었다(`A6` 고아 3 → 2).
         ★그리고 **그 사실을 적은 주석 자체가 다시 걸렸다** — 도구가 읽는 파일에 주석을 넣을 때는
         그 도구의 파서를 먼저 읽는다(`CLAUDE.md` 규율 3). */
      head = `# 시각 ${new Date().toISOString()} · 커밋 ${sha}${dirty ? " (+작업트리 변경)" : ""}`
        + ` · 명령 ${process.argv.slice(1).join(" ")}`;
    } catch {
      head = `# 시각 ${new Date().toISOString()} · 커밋 ? · 명령 ${process.argv.slice(1).join(" ")}`;
    }
    writeFileSync(join(dir, `gate-${stamp}.txt`), [head, ...(_buf)].join(NEWLINE), "utf8");
    const olds = readdirSync(dir).filter((f) => f.startsWith("gate-")).sort();
    for (const f of olds.slice(0, Math.max(0, olds.length - GATE_LOG_KEEP))) rmSync(join(dir, f));
  } catch { /* 로그 보존 실패가 게이트를 죽이면 안 된다 */ }
});

if (JSON_OUT) console.log(JSON.stringify({ counts, results: results.map(({ log, ...r }) => r) }, null, 2));
else {
  const icon = { PASS: "✓", FAIL: "✗", WARN: "!", SKIP: "·" };
  console.log("Lumi QA Gate" + (FAST ? " (--fast)" : ""));
  console.log("─".repeat(46));
  for (const r of results) console.log(`[${r.status.padEnd(4)}] ${(icon[r.status] || " ")} ${r.name.padEnd(15)} ${r.detail}`);
  console.log("─".repeat(46));
  console.log(`${counts.PASS || 0} PASS · ${counts.FAIL || 0} FAIL · ${counts.WARN || 0} WARN · ${counts.SKIP || 0} SKIP`);
  const fails = results.filter((r) => r.status === "FAIL" && r.log);
  if (fails.length) { console.log("\nFAIL details (last lines):"); for (const f of fails) console.log(`\n── ${f.name} ──\n${f.log}`); }
}
process.exit(counts.FAIL ? 1 : 0);
