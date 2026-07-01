#!/usr/bin/env node
/**
 * Lumi Impact — token-efficient regression-prevention.
 *
 * Builds a reverse import graph over app/ + src/ and reports the blast radius of
 * a change: which files transitively import the changed file(s). The script does
 * the graph walk; the LLM reads only the dependent list, instead of manually
 * tracing imports across the tree.
 *
 * Usage:
 *   node .claude/skills/lumi-impact/impact.mjs                          # uses `git diff` changed files
 *   node .claude/skills/lumi-impact/impact.mjs src/engine/generate.ts ...   # explicit targets
 *   node .claude/skills/lumi-impact/impact.mjs --json
 */
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const ROOTS = ["engine", "web"].map((d) => join(ROOT, d)).filter(existsSync);
const JSON_OUT = process.argv.includes("--json");
const norm = (p) => p.replace(/\\/g, "/");
const rel = (p) => norm(relative(ROOT, p));

if (!ROOTS.length) {
  if (JSON_OUT) { console.log(JSON.stringify({ source: "none", report: [], note: "no engine/ or web/ yet (greenfield)" }, null, 2)); process.exit(0); }
  console.log("Lumi Impact\n" + "─".repeat(46) + "\nNo engine/ or web/ directory yet (greenfield) — nothing to analyze.");
  process.exit(0);
}

// ---- collect source files --------------------------------------------
function walk(dir, acc = []) {
  for (const e of readdirSync(dir)) {
    if (["node_modules", "dist", ".git", ".expo"].includes(e)) continue;
    const p = join(dir, e);
    statSync(p).isDirectory() ? walk(p, acc) : /\.(jsx?|tsx?)$/.test(e) && acc.push(p);
  }
  return acc;
}
const files = ROOTS.flatMap((r) => walk(r));

// ---- resolve a relative import specifier to a tracked file -----------
const EXT = ["", ".ts", ".tsx", ".js", ".jsx"];
function resolveSpec(fromFile, spec) {
  if (!spec.startsWith(".")) return null; // skip packages / aliases
  const base = resolve(dirname(fromFile), spec);
  for (const e of EXT) if (existsSync(base + e) && statSync(base + e).isFile()) return base + e;
  for (const e of EXT.slice(1)) {
    const idx = join(base, "index" + e);
    if (existsSync(idx)) return idx;
  }
  return null;
}

// ---- build forward + reverse graph -----------------------------------
const importedBy = new Map(files.map((f) => [f, new Set()]));
const IMPORT_RE = /(?:import[^'"]*?from\s*|import\s*|require\s*\(\s*)['"]([^'"]+)['"]/g;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  let m;
  while ((m = IMPORT_RE.exec(src))) {
    const target = resolveSpec(f, m[1]);
    if (target && importedBy.has(target)) importedBy.get(target).add(f);
  }
}

// ---- pick targets -----------------------------------------------------
let targets = process.argv.slice(2).filter((a) => !a.startsWith("--"));
let source = "args";
if (!targets.length) {
  source = "git diff";
  try {
    const out = execSync("git diff --name-only HEAD", { cwd: ROOT, encoding: "utf8" });
    targets = out.split(/\r?\n/).filter(Boolean);
  } catch { targets = []; }
}
targets = targets
  .map((t) => resolve(ROOT, t))
  .filter((t) => existsSync(t) && /\.(jsx?|tsx?)$/.test(t) && /\/(engine|web)\//.test(norm(t)));

// ---- BFS over reverse edges ------------------------------------------
function dependents(start) {
  const seen = new Set(), direct = new Set(importedBy.get(start) || []);
  const queue = [...direct];
  while (queue.length) {
    const cur = queue.shift();
    if (seen.has(cur)) continue;
    seen.add(cur);
    for (const up of importedBy.get(cur) || []) if (!seen.has(up)) queue.push(up);
  }
  return { direct, all: seen };
}

// fragile couplings worth calling out explicitly (extend as the app grows)
// engine/types.d.ts + the core engine modules are imported by the whole web client.
const COUPLING = [["engine/types", "engine"], ["seed", "fortune"], ["seed", "relationship"]];
const report = targets.map((t) => {
  const { direct, all } = dependents(t);
  const name = rel(t);
  const coupledHit = COUPLING.filter((g) => g.some((s) => name.includes(s))).flat();
  const risk = all.size > 15 ? "HIGH" : all.size > 5 ? "MED" : "LOW";
  return {
    target: name,
    direct: [...direct].map(rel).sort(),
    transitiveCount: all.size,
    transitive: [...all].map(rel).sort(),
    risk,
    note: coupledHit.length ? `watch coupling: ${[...new Set(coupledHit)].join(" ↔ ")}` : "",
  };
});

// ---- render -----------------------------------------------------------
if (JSON_OUT) { console.log(JSON.stringify({ source, report }, null, 2)); process.exit(0); }
console.log(`Lumi Impact (targets from: ${source})`);
if (!report.length) { console.log("─".repeat(46) + "\nNo app/ or src/ targets (clean diff or non-source changes)."); process.exit(0); }
for (const r of report) {
  console.log("─".repeat(46));
  console.log(`▶ ${r.target}   risk=${r.risk}${r.note ? "  ⚠ " + r.note : ""}`);
  console.log(`  direct importers (${r.direct.length}): ${r.direct.slice(0, 12).join(", ") || "none"}`);
  console.log(`  transitive dependents: ${r.transitiveCount}`);
  if (r.transitiveCount) console.log("    " + r.transitive.slice(0, 25).join("\n    ") + (r.transitiveCount > 25 ? `\n    …+${r.transitiveCount - 25} more` : ""));
}
console.log("─".repeat(46));
console.log("Re-test these dependents (or run lumi-qa) before declaring the change safe.");
