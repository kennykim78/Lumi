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
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runGoldenLint, summarize as summarizeGolden } from "./golden-lint.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const FAST = process.argv.includes("--fast");
const JSON_OUT = process.argv.includes("--json");

const results = [];
const add = (status, name, detail, log) => results.push({ status, name, detail, log });
function run(cmd, cwd = ROOT) {
  try {
    const out = execSync(cmd, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 240000 });
    return { ok: true, out };
  } catch (e) { return { ok: false, out: `${e.stdout || ""}${e.stderr || ""}` }; }
}
const tail = (s, n = 15) => s.trim().split(/\r?\n/).slice(-n).join("\n");
const norm = (p) => p.replace(/\\/g, "/");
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
  else { const r = run("npm test --silent"); add(r.ok ? "PASS" : "FAIL", "tests", r.ok ? "passed" : "failed", r.ok ? "" : tail(r.out)); }
}

// 5. Static scans (engine/ + web/ + public/) ----------------------------
{
  const jsFiles = ["engine", "web", "public"].flatMap((d) => walk(join(ROOT, d), /\.(jsx?|tsx?)$/));
  const cssFiles = ["web", "public"].flatMap((d) => walk(join(ROOT, d), /\.css$/));
  const TOKEN_FILES = /(theme|tokens|design)/i;
  let consoleLogs = 0, consoleFiles = 0, todos = 0, hexes = 0, hexFiles = 0, engHangul = 0, engFiles = 0, engLeaks = 0, alertBans = 0;
  const alertBanFiles = [];
  // §A 전역금지 1칙: 네이티브 alert()/confirm()/prompt()(또는 window.*) 금지. `deferred.prompt()`(PWA
  //   설치 API·메서드 호출)는 lookbehind(?<![.\w]) 로 제외 — window. 접두 또는 무접두 호출만 위반.
  const NATIVE_DIALOG = /(?<![.\w])(?:window\.)?(?:alert|confirm|prompt)\s*\(/g;
  for (const f of jsFiles) {
    const nf = norm(f), t = readFileSync(f, "utf8");
    const c = (t.match(/console\.log\(/g) || []).length; if (c) { consoleLogs += c; consoleFiles++; }
    if (/\/engine\//.test(nf)) {
      const code = stripComments(t);
      const k = (code.match(/[가-힣]/g) || []).length; if (k) { engHangul += k; engFiles++; }
      if (/\b(document|window)\b/.test(code) || /\bfetch\s*\(|XMLHttpRequest/.test(code) || /\blocalStorage\b/.test(code) || /Math\.random\s*\(|Date\.now\s*\(|new Date\s*\(\s*\)/.test(code)) engLeaks++;
    } else if (!TOKEN_FILES.test(nf)) {
      const h = (t.match(/#[0-9a-fA-F]{6}\b/g) || []).length; if (h) { hexes += h; hexFiles++; }
    }
    if (!/\/engine\//.test(nf)) {
      const ab = (stripComments(t).match(NATIVE_DIALOG) || []).length;
      if (ab) { alertBans += ab; alertBanFiles.push(nf.replace(/^.*\/(web|public)\//, "$1/")); }
    }
    todos += (t.match(/\b(TODO|FIXME|HACK|XXX)\b/g) || []).length;
  }
  for (const f of cssFiles) { if (TOKEN_FILES.test(norm(f))) continue; const h = (readFileSync(f, "utf8").match(/#[0-9a-fA-F]{6}\b/g) || []).length; if (h) { hexes += h; hexFiles++; } }
  if (!jsFiles.length && !cssFiles.length) add("SKIP", "static scans", "no engine/ web/ public/ yet");
  else {
    add(hexes ? "WARN" : "PASS", "inline hex", hexes ? `${hexes} in ${hexFiles} file(s) — use design.md tokens` : "none outside token files");
    add(consoleLogs ? "WARN" : "PASS", "console.log", consoleLogs ? `${consoleLogs} in ${consoleFiles} file(s)` : "none");
    add(engHangul ? "FAIL" : "PASS", "engine hangul", engHangul ? `${engHangul} in ${engFiles} engine file(s) — 불변 #1` : "engine locale-pure");
    add(engLeaks ? "FAIL" : "PASS", "engine purity", engLeaks ? `${engLeaks} engine file(s) leak DOM/net/storage/nondet — 불변 #1·#3` : "no DOM/net/storage/nondet in engine");
    add(alertBans ? "FAIL" : "PASS", "native dialog", alertBans ? `${alertBans} alert/confirm/prompt in ${alertBanFiles.length} file(s) — §A 전역금지(feedback 계층 대체)` : "no alert/confirm/prompt (§A)", alertBans ? alertBanFiles.join("\n") : "");
    add(todos ? "WARN" : "PASS", "TODO/FIXME", todos ? `${todos} marker(s)` : "none");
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
    if (!s.fail && !s.warn) add("PASS", "golden lint", `${res.stats.cells} ko cells clean (§5~§14)`);
    else add("WARN", "golden lint",
      `${s.fail} FAIL-class · ${s.warn} WARN-class (${by}) — advisory: 레거시 소급 금지(§13-4③), 신규 셀은 golden-lint --strict`);
  }
}

// ---- Render -----------------------------------------------------------
const counts = results.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {});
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
