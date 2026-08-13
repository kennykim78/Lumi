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
put(join(BRIDGE, "bridge.config.json"), JSON.stringify({
  ordersDir: ORDERS_SUB,
  reportsDir: REPORTS_SUB,
  orderPrefix: ORDER_PREFIX,
  reportPrefix: REPORT_PREFIX,
  repoRoot: arg("root", ".."),
  pollMs: POLL,
  claudeBin: "claude",
  claudeArgs: ["-c", "--permission-mode", "acceptEdits"],
  maxAttempts: 1,
}, null, 2) + "\n");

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
put(join(BRIDGE, "HOLD"),
  `설치 직후다. 규약(README.md)과 설정(bridge.config.json)을 확인한 뒤 이 파일을 지워라.\n` +
  `# 지우는 순간부터 감시기가 지시서를 기동한다.\n`);

// ── .gitignore ───────────────────────────────────────────────
const gi = resolve(CWD, ".gitignore");
const marks = [`${DIR}/watch.log`, `${DIR}/HOLD`, `${DIR}/INFLIGHT`, `${DIR}/SINCE`, `${DIR}/HISTORY.jsonl`];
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

// ── 보고 ─────────────────────────────────────────────────────
say("");
say(`다리를 세웠다 — ${DIR}/`);
if (made.length) say(`  새로 만든 것: ${made.map((p) => p.replace(BRIDGE, DIR)).join(" · ")}`);
if (kept.length) say(`  건드리지 않은 것(이미 있음): ${kept.map((p) => p.replace(BRIDGE, DIR)).join(" · ")}`);
if (orphans.length) {
  say(`  ★짝 없는 기존 지시서 ${orphans.length}건 — 기준시로 걸러진다. 그중 하나를 지금 돌리려면 파일을 한 번 저장해 수정시각을 갱신해라.`);
}
say("");
say(`다음:`);
say(`  1. ${DIR}/README.md 를 프로젝트에 맞게 고친다`);
say(`  2. ${DIR}/HOLD 를 지운다`);
say(`  3. node ${DIR}/watch.mjs`);
