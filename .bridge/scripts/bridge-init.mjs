#!/usr/bin/env node
/**
 * bridge-init.mjs — 저장소에 트랙 다리를 세운다.
 *
 *   node bridge-init.mjs
 *   node bridge-init.mjs --dir .edu_plan --prefix CC_PROMPT_ --report-prefix REPORT_
 *   node bridge-init.mjs --dir .bridge --root .. --poll 30
 *
 * 이미 있는 것은 덮어쓰지 않는다(설정·규약을 손봐 뒀을 수 있다).
 * 다만 `watch.mjs` 는 갱신을 위해 항상 덮어쓴다.
 */

import {
  existsSync, mkdirSync, writeFileSync, readFileSync,
  copyFileSync, readdirSync, statSync, appendFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CWD  = process.cwd();

const argv = process.argv.slice(2);
const arg = (name, dflt) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};

const DIR           = arg("dir", ".bridge");
const ORDER_PREFIX  = arg("prefix", "ORDER_");
const REPORT_PREFIX = arg("report-prefix", "REPORT_");
const ORDERS_SUB    = arg("orders", "orders");
const REPORTS_SUB   = arg("reports", "reports");
const POLL          = Number(arg("poll", "30")) * 1000;

const BRIDGE  = resolve(CWD, DIR);
const ORDERS  = join(BRIDGE, ORDERS_SUB);
const REPORTS = join(BRIDGE, REPORTS_SUB);

const say  = (m) => console.log(m);
const made = [];
const kept = [];

function put(path, content) {
  if (existsSync(path)) { kept.push(path); return; }
  writeFileSync(path, content);
  made.push(path);
}

mkdirSync(ORDERS,  { recursive: true });
mkdirSync(REPORTS, { recursive: true });

// ── 설정 ──────────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  ordersDir: ORDERS_SUB,
  reportsDir: REPORTS_SUB,
  orderPrefix: ORDER_PREFIX,
  reportPrefix: REPORT_PREFIX,
  repoRoot: arg("root", ".."),
  pollMs: POLL,
  claudeBin: "claude",
  claudeArgs: ["-c", "--permission-mode", "acceptEdits", "--settings", `${DIR}/bridge-settings.json`],
  maxAttempts: 1,
  stream: true,
};

/**
 * ★갱신 경로 — 다리는 한 번 세우고 끝나지 않는다.
 *
 * `watch.mjs` 는 순수 기계라 **항상 덮어쓴다.** 그런데 설정·권한·규약은 프로젝트마다
 * 손보는 파일이라 덮어쓸 수 없다 — 그러면 스킬이 좋아져도 **기존 저장소는 안 따라온다.**
 * 조용히 벌어지면 나중에 「왜 여긴 그게 없지」가 된다.
 *
 * 그래서 둘로 가른다:
 *   - **설정은 빠진 열쇠만 채운다.** 기존 값은 절대 안 바꾼다(새 기능만 켜진다).
 *   - **권한·규약은 어긋난 것을 적어서 보여준다.** 고치는 것은 사람이 정한다.
 */
const CFG_PATH = join(BRIDGE, "bridge.config.json");
/** ★첫 설치인가 갱신인가 — 이 한 줄이 아래 HOLD 의 운명을 가른다. */
const FIRST_INSTALL = !existsSync(CFG_PATH);
if (existsSync(CFG_PATH)) {
  const cur = JSON.parse(readFileSync(CFG_PATH, "utf8"));
  const added = Object.keys(DEFAULT_CONFIG).filter((k) => !(k in cur));
  if (added.length) {
    for (const k of added) cur[k] = DEFAULT_CONFIG[k];
    writeFileSync(CFG_PATH, JSON.stringify(cur, null, 2) + "\n");
    say(`설정 갱신: 빠진 열쇠 ${added.length}개 추가 — ${added.join(", ")}`);
  }
  kept.push(CFG_PATH);
} else {
  put(CFG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2) + "\n");
}

// ── ★권한 — 다리 전용 ────────────────────────────────────────
// `acceptEdits` 만으로는 **편집만** 자동 승인이라 테스트 실행·커밋이 막혀 회차가 못 끝난다.
// 그렇다고 전부 여는 것(`--dangerously-skip-permissions`)은 저장소에 이미 쌓여 있는
// 배포·SSH 허용까지 무인으로 여는 일이다. 그래서 중간을 둔다.
const settingsTmpl = join(HERE, "..", "assets", "bridge-settings.template.json");
if (existsSync(settingsTmpl)) {
  put(join(BRIDGE, "bridge-settings.json"), readFileSync(settingsTmpl, "utf8"));
}

// ── 감시기는 항상 최신으로 ───────────────────────────────────
copyFileSync(join(HERE, "watch.mjs"), join(BRIDGE, "watch.mjs"));
say(`갱신: ${join(DIR, "watch.mjs")}`);

// ── 규약 원형 ────────────────────────────────────────────────
const tmpl = join(HERE, "..", "references", "PROTOCOL_TEMPLATE.md");
if (existsSync(tmpl)) {
  put(join(BRIDGE, "README.md"),
    readFileSync(tmpl, "utf8")
      .replaceAll("{DIR}", DIR)
      .replaceAll("{ORDERS}", `${DIR}/${ORDERS_SUB}`)
      .replaceAll("{REPORTS}", `${DIR}/${REPORTS_SUB}`)
      .replaceAll("{ORDER_PREFIX}", ORDER_PREFIX)
      .replaceAll("{REPORT_PREFIX}", REPORT_PREFIX));
}

// ── ★기준시 ──────────────────────────────────────────────────
// 이미 지시서가 들어 있는 저장소라면(이력 이관 등) 그 전부가 「짝 없는 지시서」로
// 보인다. 기준시를 지금으로 박아 **과거를 기동하지 않게** 한다.
const ORDER_RE = new RegExp(`^${ORDER_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(.+)\\.md$`);
const existing = readdirSync(ORDERS).filter((f) => ORDER_RE.test(f));
const orphans = existing.filter((f) => {
  const id = ORDER_RE.exec(f)[1];
  return !existsSync(join(REPORTS, `${REPORT_PREFIX}${id}.md`));
});

const now = Date.now();
put(join(BRIDGE, "SINCE"),
  `${now}\n# ${new Date(now).toISOString().slice(0, 19).replace("T", " ")} — 이 시각 이후에 쓰인 지시서만 기동한다\n` +
  (orphans.length ? `# 설치 시점에 짝 없는 지시서 ${orphans.length}건이 있었다. 이력이라 기동하지 않는다.\n` : ""));

// ── 첫 HOLD — 켜자마자 도는 것을 막는다 ──────────────────────
//
// ★**첫 설치일 때만 만든다.** 갱신 때 만들면 **돌고 있는 사이클을 세운다** —
//   설치를 안전하게 하려고 둔 장치가 갱신에서는 정확히 반대로 작동한다.
//   (실제로 살아 있는 다리에 갱신을 돌리기 직전에 잡았다.)
if (FIRST_INSTALL) {
  put(join(BRIDGE, "HOLD"),
    `설치 직후다. 규약(README.md)과 설정(bridge.config.json)을 확인한 뒤 이 파일을 지워라.\n` +
    `# 지우는 순간부터 감시기가 지시서를 기동한다.\n`);
} else {
  say("갱신 모드 — HOLD 를 만들지 않는다(돌고 있는 사이클을 세우지 않는다).");
  if (existsSync(join(BRIDGE, "INFLIGHT"))) {
    say("  ⚠ 지금 회차가 진행 중이다. `watch.mjs` 는 시작할 때 읽히므로 **다음 기동부터** 새 판이 붙는다.");
  }
}

// ── .gitignore ───────────────────────────────────────────────
const gi = resolve(CWD, ".gitignore");
const marks = [`${DIR}/watch.log`, `${DIR}/HOLD`, `${DIR}/INFLIGHT`, `${DIR}/SINCE`, `${DIR}/HISTORY.jsonl`, `${DIR}/runs/`];
if (existsSync(gi)) {
  const cur = readFileSync(gi, "utf8");
  const add = marks.filter((m) => !cur.includes(m));
  if (add.length) {
    appendFileSync(gi,
      `\n# --- 트랙 다리(${DIR}) 실행 상태 ---\n` +
      `# 기기별 실행 흔적이라 커밋하지 않는다. 규약·스크립트·지시서·보고는 커밋한다.\n` +
      add.join("\n") + "\n");
    say(`.gitignore 에 ${add.length}줄 추가`);
  }
} else {
  say(`⚠ .gitignore 가 없다. 직접 넣어라: ${marks.join(" · ")}`);
}

// ── ★어긋남 보고 — 덮어쓰지 않고 적어서 보여준다 ─────────────
const drift = [];

// 권한: 원형에 있는데 이 저장소에 없는 항목
if (existsSync(settingsTmpl) && existsSync(join(BRIDGE, "bridge-settings.json"))) {
  try {
    const t = JSON.parse(readFileSync(settingsTmpl, "utf8")).permissions;
    const c = JSON.parse(readFileSync(join(BRIDGE, "bridge-settings.json"), "utf8")).permissions;
    for (const kind of ["deny", "allow"]) {
      const missing = (t[kind] || []).filter((x) => !(c[kind] || []).includes(x));
      if (missing.length) drift.push(`bridge-settings.json · ${kind} 에 없는 것 ${missing.length}개: ${missing.join(" ")}`);
    }
  } catch { drift.push("bridge-settings.json 을 못 읽었다 — 형식을 확인해라"); }
}

// 규약: 원형에 생긴 절 제목이 이 저장소 문서에 없는가
if (existsSync(tmpl) && existsSync(join(BRIDGE, "README.md"))) {
  const heads = [...readFileSync(tmpl, "utf8").matchAll(/^#{2,3} (.+)$/gm)].map((m) => m[1].replace(/\{[A-Z_]+\}/g, "").trim());
  const cur = readFileSync(join(BRIDGE, "README.md"), "utf8");
  const missing = heads.filter((h) => h.length > 4 && !cur.includes(h.slice(0, Math.min(14, h.length))));
  if (missing.length) drift.push(`README.md · 원형에 있는데 여기 없는 절 ${missing.length}개: ${missing.join(" | ")}`);
}

// ── 보고 ─────────────────────────────────────────────────────
say("");
say(`다리를 세웠다 — ${DIR}/`);
if (made.length) say(`  새로 만든 것: ${made.map((p) => p.replace(BRIDGE, DIR)).join(" · ")}`);
if (kept.length) say(`  건드리지 않은 것(이미 있음): ${kept.map((p) => p.replace(BRIDGE, DIR)).join(" · ")}`);
if (orphans.length) {
  say(`  ★짝 없는 기존 지시서 ${orphans.length}건 — 기준시로 걸러진다. 그중 하나를 지금 돌리려면 파일을 한 번 저장해 수정시각을 갱신해라.`);
}
if (drift.length) {
  say("");
  say("★어긋난 것 — 덮어쓰지 않았다. 읽고 직접 정해라:");
  for (const d of drift) say(`  ⚠ ${d}`);
  say("  (권한 deny 는 저장소마다 다르고, 규약은 프로젝트에 맞춰 고친 것일 수 있다 —");
  say("   그래서 자동으로 안 바꾼다. 다만 어긋난 채로 조용히 두지도 않는다.)");
}

say("");
say(`다음:`);
say(`  1. ${DIR}/README.md 를 프로젝트에 맞게 고친다`);
say(`  1-b. ★${DIR}/bridge-settings.json 의 deny 를 이 저장소에서 실제로 위험한 것으로 바꾼다`);
say(`       (.claude/settings.local.json 의 허용 목록을 먼저 읽어라 — 배포 명령이 들어 있는 경우가 많다)`);
say(`  2. ${DIR}/HOLD 를 지운다`);
say(`  3. node ${DIR}/watch.mjs`);
