#!/usr/bin/env node
/**
 * Lumi Content/i18n Contract — token-efficient cross-boundary verification.
 *
 * Lumi has no backend API. Its fragile boundaries are:
 *   1. t('key') usages in app/ + src/  ↔  keys defined in src/i18n/*.json
 *   2. content packs in src/content/{locale}/*.json  ↔  the engine's schema
 *      (Fragment/ActionItem/lucky/timeline/push) and its domain×band×persona matrix.
 *
 * The script extracts and diffs both, so the LLM does not read every screen and
 * every content JSON by hand. This is the automated safety net for 불변 #2
 * (no hardcoded UI text — everything via t() / content packs).
 *
 * Usage:
 *   node .claude/skills/lumi-contract/contract.mjs
 *   node .claude/skills/lumi-contract/contract.mjs --json
 *   node .claude/skills/lumi-contract/contract.mjs --content-strict
 *
 * --content-strict (used by `npm run content:lint` + the pre-commit hook):
 *   Ignores i18n t()-key coverage AND ko-only authoring gaps (locale coverage
 *   warnings). Exits non-zero ONLY on genuine content-pack SCHEMA violations —
 *   malformed JSON, missing required pack fields, bad enum values, missing
 *   {A} substitution token, or a malformed content/{locale}/_versions.json
 *   manifest. Missing _versions.json only warns (frontend may not have landed).
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const JSON_OUT = process.argv.includes("--json");
const CONTENT_STRICT = process.argv.includes("--content-strict");
const norm = (p) => p.replace(/\\/g, "/");

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir)) {
    if (["node_modules", "dist", ".git", ".expo"].includes(e)) continue;
    const p = join(dir, e);
    statSync(p).isDirectory() ? walk(p, acc) : acc.push(p);
  }
  return acc;
}

const flat = (obj, prefix = "", acc = new Set()) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flat(v, key, acc);
    else acc.add(key);
  }
  return acc;
};

// contentSchema  = genuine, BLOCKING schema violations (parse/required/enum/token/manifest)
// contentCoverage = ko-only authoring gaps — WARN only (expected; must NOT block a commit)
// contentVersion  = _versions.json manifest notes (missing manifest warns; malformed blocks via contentSchema)
const out = { usedUndefined: [], unused: [], localeParity: [], contentSchema: [], contentCoverage: [], contentVersion: [], viTodoUnregistered: [], viTodoStale: [], brandGuard: [], brandSoft: [], poolShallow: [], contentDup: [], notes: [] };

// ---- 1. i18n key sets -------------------------------------------------
const i18nDir = join(ROOT, "i18n");
const localeFiles = existsSync(i18nDir) ? readdirSync(i18nDir).filter((f) => /\.json$/.test(f)) : [];
const localeKeys = {};
for (const lf of localeFiles) {
  try { localeKeys[lf] = flat(JSON.parse(readFileSync(join(i18nDir, lf), "utf8"))); }
  catch { out.contentSchema.push(`i18n/${lf}: JSON parse error`); }
}
const baseLocale = localeKeys["ko.json"] ? "ko.json" : Object.keys(localeKeys)[0];
const baseKeys = baseLocale ? localeKeys[baseLocale] : new Set();

// locale parity vs base
if (baseLocale) {
  for (const [lf, s] of Object.entries(localeKeys)) {
    if (lf === baseLocale) continue;
    for (const k of baseKeys) if (!s.has(k)) out.localeParity.push(`${lf} missing: ${k}`);
  }
}

// ---- 2. t() usages across web/ + public/ ------------------------------
const codeFiles = ["web", "public"].flatMap((d) => walk(join(ROOT, d))).filter((f) => /\.(jsx?|tsx?|html)$/.test(f));
const T_RE = /\bt\(\s*['"`]([^'"`]+)['"`]/g;
const usedKeys = new Set();
let dynamicUses = 0;
for (const f of codeFiles) {
  const src = readFileSync(f, "utf8");
  let m;
  while ((m = T_RE.exec(src))) usedKeys.add(m[1]);
  dynamicUses += (src.match(/\bt\(\s*`[^`]*\$\{/g) || []).length; // t(`a.${x}`) — can't resolve
}
if (dynamicUses) out.notes.push(`${dynamicUses} dynamic t(\`...\`) call(s) not statically checkable`);

if (baseLocale) {
  for (const k of usedKeys) if (!baseKeys.has(k)) out.usedUndefined.push(k);
  for (const k of baseKeys) if (!usedKeys.has(k)) out.unused.push(k);
}

// ---- 3. content-pack schema ------------------------------------------
const DOMAINS = ["overall", "work", "money", "love", "health"];
const BANDS = ["good", "mid", "caution"];
const PERSONAS = ["office", "student", "general"];
const KINDS = ["bestMatch", "villain", "whoPays", "seating", "mvp", "leader", "game", "moodMaker", "breaker", "missionPair", "missionRole"];
const TONES = ["positive", "spicy"];
const contentDir = join(ROOT, "content");
const locales = existsSync(contentDir)
  ? readdirSync(contentDir).filter((d) => statSync(join(contentDir, d)).isDirectory())
  : [];

function checkArray(locale, file, items, requiredKeys, allowed = {}) {
  if (!Array.isArray(items)) { out.contentSchema.push(`content/${locale}/${file}: expected an array`); return; }
  items.forEach((it, i) => {
    for (const rk of requiredKeys)
      if (it[rk] === undefined) out.contentSchema.push(`content/${locale}/${file}[${i}] missing "${rk}"`);
    for (const [k, vals] of Object.entries(allowed))
      if (it[k] !== undefined && !vals.includes(it[k]))
        out.contentSchema.push(`content/${locale}/${file}[${i}] ${k}="${it[k]}" not in {${vals.join("|")}}`);
  });
}

for (const locale of locales) {
  const dir = join(contentDir, locale);
  const read = (f) => { try { return JSON.parse(readFileSync(join(dir, f), "utf8")); } catch (e) { out.contentSchema.push(`content/${locale}/${f}: ${existsSync(join(dir, f)) ? "JSON parse error" : "missing"}`); return null; } };

  // fortune.json — Fragment[] (domain×band×persona). general pool = engine fallback target.
  const fortune = read("fortune.json");
  if (fortune) {
    checkArray(locale, "fortune.json", fortune, ["id", "domain", "band", "persona", "text"],
      { domain: DOMAINS, band: BANDS, persona: PERSONAS });
    const have = new Set(fortune.filter((f) => f.persona === "general").map((f) => `${f.domain}|${f.band}`));
    for (const d of DOMAINS) for (const b of BANDS)
      if (!have.has(`${d}|${b}`)) out.contentCoverage.push(`content/${locale}/fortune.json: no general pool for ${d}/${b} (engine fallback gap)`);
  }
  // chemistry.json — ChemCard[] {id,kind,tone,template} with {A}{B} substitution tokens.
  const chemistry = read("chemistry.json");
  if (chemistry) {
    checkArray(locale, "chemistry.json", chemistry, ["id", "kind", "tone", "template"],
      { kind: KINDS, tone: TONES });
    (Array.isArray(chemistry) ? chemistry : []).forEach((c, i) => {
      if (c.template !== undefined && !/\{A\}/.test(c.template))
        out.contentSchema.push(`content/${locale}/chemistry.json[${i}] template missing {A} substitution token`);
    });
  }
  const actions = read("actions.json");
  if (actions) checkArray(locale, "actions.json", actions, ["id", "domain", "persona", "text"],
    { domain: DOMAINS, persona: PERSONAS });
  const lucky = read("lucky.json");
  if (lucky) for (const k of ["colors", "numbers", "menus"])
    if (!Array.isArray(lucky[k])) out.contentSchema.push(`content/${locale}/lucky.json: "${k}" must be an array`);
    else if (!lucky[k].length) out.contentCoverage.push(`content/${locale}/lucky.json: "${k}" is empty (locale not authored yet)`);
  // relationship/party/push/report/timeline — schema TBD (B3+); confirm valid JSON if present.
  for (const f of ["relationship.json", "party.json", "push.json", "report.json", "timeline.json"]) {
    const dataFile = join(dir, f);
    if (existsSync(dataFile)) { try { JSON.parse(readFileSync(dataFile, "utf8")); } catch { out.contentSchema.push(`content/${locale}/${f}: JSON parse error`); } }
  }

  // _versions.json manifest (added by the content-versioning work).
  //   Shape: { "<domain>": <int>, ... } — one integer version per content pack.
  //   MISSING → warn only (frontend may not have landed); MALFORMED → block.
  const packDomains = readdirSync(dir).filter((f) => /\.json$/.test(f) && !f.startsWith("_")).map((f) => f.replace(/\.json$/, ""));
  const vPath = join(dir, "_versions.json");
  if (!existsSync(vPath)) {
    out.contentVersion.push(`content/${locale}/_versions.json: missing (content versioning not landed yet — bump versions here on edit)`);
  } else {
    let manifest;
    try { manifest = JSON.parse(readFileSync(vPath, "utf8")); }
    catch { out.contentSchema.push(`content/${locale}/_versions.json: JSON parse error`); manifest = null; }
    if (manifest !== null) {
      if (typeof manifest !== "object" || Array.isArray(manifest)) {
        out.contentSchema.push(`content/${locale}/_versions.json: must be an object of {domain: integerVersion}`);
      } else {
        for (const [k, v] of Object.entries(manifest))
          if (!Number.isInteger(v) || v < 1)
            out.contentSchema.push(`content/${locale}/_versions.json: "${k}"=${JSON.stringify(v)} must be an integer >= 1`);
        // every present content pack should have a version entry; extra manifest keys → block (typo/stale)
        for (const d of packDomains)
          if (manifest[d] === undefined) out.contentSchema.push(`content/${locale}/_versions.json: missing version for pack "${d}"`);
        for (const k of Object.keys(manifest))
          if (!packDomains.includes(k)) out.contentSchema.push(`content/${locale}/_versions.json: "${k}" has no matching content/${locale}/${k}.json`);
      }
    }
  }
}

// ---- 4. vi [VI-TODO] debt manifest (W5-3) -----------------------------
//   Every untranslated vi content cell (a string containing "[VI-TODO]") must be
//   declared in content/vi/_todo-manifest.json. An unregistered stub is a BLOCKING
//   violation under --content-strict — this forces accepted translation debt to be
//   explicit and blocks silent untranslated releases. Granularity is array-level
//   (a [VI-TODO] anywhere inside an array registers that array's path), so appending
//   more stubs to an already-registered pool does not churn the manifest.
const VI_STUB = "[VI-TODO]";
function collectViTodo(node, path, hits) {
  if (typeof node === "string") { if (node.includes(VI_STUB)) hits.add(path); return; }
  if (Array.isArray(node)) { if (JSON.stringify(node).includes(VI_STUB)) hits.add(path); return; }
  if (node && typeof node === "object")
    for (const [k, v] of Object.entries(node)) collectViTodo(v, path ? `${path}.${k}` : k, hits);
}
if (locales.includes("vi")) {
  const viDir = join(contentDir, "vi");
  const manifestPath = join(viDir, "_todo-manifest.json");
  let manifest = null;
  if (existsSync(manifestPath)) {
    try {
      const raw = JSON.parse(readFileSync(manifestPath, "utf8"));
      manifest = raw && typeof raw === "object" && raw.cells && typeof raw.cells === "object" ? raw.cells : {};
      if (!raw || typeof raw !== "object" || !raw.cells)
        out.contentSchema.push(`content/vi/_todo-manifest.json: must be an object with a "cells" map`);
    } catch { out.contentSchema.push(`content/vi/_todo-manifest.json: JSON parse error`); manifest = {}; }
  }
  const viFiles = readdirSync(viDir).filter((f) => /\.json$/.test(f) && !f.startsWith("_"));
  const actual = {};
  for (const f of viFiles) {
    let data;
    try { data = JSON.parse(readFileSync(join(viDir, f), "utf8")); } catch { continue; } // parse error already reported above
    const hits = new Set();
    collectViTodo(data, "", hits);
    if (hits.size) actual[f] = hits;
  }
  if (manifest === null) {
    // manifest not landed yet: report every stub as unregistered so it gets created
    for (const [f, hits] of Object.entries(actual))
      for (const p of [...hits].sort()) out.viTodoUnregistered.push(`${f}: ${p} (no _todo-manifest.json — create it)`);
  } else {
    for (const [f, hits] of Object.entries(actual)) {
      const declared = new Set(Array.isArray(manifest[f]) ? manifest[f] : []);
      for (const p of [...hits].sort()) if (!declared.has(p)) out.viTodoUnregistered.push(`${f}: ${p}`);
    }
    // stale = declared but no longer a [VI-TODO] (translated or removed) — warn only
    for (const [f, arr] of Object.entries(manifest)) {
      const hits = actual[f] || new Set();
      for (const p of Array.isArray(arr) ? arr : []) if (!hits.has(p)) out.viTodoStale.push(`${f}: ${p}`);
    }
  }
}

// ---- 5. content/ko quality lints (O3 — brand guard · pool depth · dup) --
//   Deterministic, content-only, ko-scoped. Runtime re-exposure avoidance is
//   FORBIDDEN (불변 #3), so depth-of-pool is the quality lever, not de-dup at draw.
//     · brandGuard  → BLOCKING under --content-strict (§5 금칙어 hard fail)
//     · brandSoft   → advisory (조심하세요 = 사람 대상 한정; 행동/소비 대상은 허용)
//     · poolShallow → WARN only (never blocks) — shallow cell inventory
//     · contentDup  → WARN only (never blocks) — exact + normalized-near dups
//   Forbidden-term SSOT = .Lumi_doc/lumi-brand-bible.md §5 (표가 정본; 여기서 재정의 금지).
if (locales.includes("ko")) {
  const KO = join(contentDir, "ko");
  const koFiles = readdirSync(KO).filter((f) => /\.json$/.test(f) && !f.startsWith("_"));
  const readKo = (f) => { try { return JSON.parse(readFileSync(join(KO, f), "utf8")); } catch { return null; } };

  // -- (a) Brand Guard — machine check of brand-bible §5 left column ------
  const BRAND_RULES = [
    { re: /반드시/, alt: "~할 가능성이 있어요 / ~하기 좋은 날" },
    { re: /100\s*%/, alt: "가능성 표현으로" },
    { re: /확실합니다/, alt: "분명해요 / ~한 결" },
    { re: /절대/, alt: "단정 대신 가능성" },
    { re: /운명을?\s*바(꿉|꾸)/, alt: "오늘의 흐름 / 타이밍" },
    { re: /정해져\s*있(습니다|어요|다)/, alt: "오늘의 흐름 / 타이밍" },
    { re: /불행/, alt: "오늘은 잠시 거리 / 내일이 더 좋아요" },
    { re: /저주/, alt: "오늘은 잠시 거리 / 내일이 더 좋아요" },
    { re: /성공\s*확률/, alt: "다가가기 좋은 타이밍" },
    { re: /안\s*맞는\s*사람/, alt: "오늘은 각자의 하루" },
    { re: /피해야\s*할\s*사람/, alt: "오늘은 각자의 하루" },
  ];
  const SOFT_RE = /조심하세요/; // §5 "(사람 대상)" 한정 — behavior/spend caution is allowed
  for (const f of koFiles) {
    const raw = readFileSync(join(KO, f), "utf8");
    raw.split(/\r?\n/).forEach((line, i) => {
      for (const rule of BRAND_RULES) {
        const m = line.match(rule.re);
        if (m) out.brandGuard.push(`ko/${f}:${i + 1} "${m[0].trim()}" (§5 금지 → ${rule.alt})`);
      }
      if (SOFT_RE.test(line)) out.brandSoft.push(`ko/${f}:${i + 1} "조심하세요" (§5 사람 대상 한정 — 행동/소비 대상이면 허용)`);
    });
  }

  // -- (b) Pool depth — curated spec (daily ≥10 · low-freq ≥6) ------------
  //   Only whole-unit draw pools; composed-slot / structural packs are excluded
  //   (depth guaranteed by composition, not raw pool size). See content/GUIDE.md.
  const groupCount = (items, keys) => {
    const c = {};
    for (const it of items) { const k = keys.map((x) => it[x] ?? "-").join("|"); c[k] = (c[k] || 0) + 1; }
    return c;
  };
  const flagCells = (cells, min, label) => {
    for (const [k, n] of Object.entries(cells)) if (n < min) out.poolShallow.push(`${label} ${k} = ${n} (<${min})`);
  };
  const fortune = readKo("fortune.json");
  if (Array.isArray(fortune)) flagCells(groupCount(fortune.filter((x) => x.persona === "general"), ["domain", "band"]), 10, "ko/fortune.json[general·daily] domain|band");
  const chem = readKo("chemistry.json");
  if (Array.isArray(chem)) flagCells(groupCount(chem, ["kind", "tone", "situation"]), 6, "ko/chemistry.json[board] kind|tone|situation");
  const actions = readKo("actions.json");
  if (Array.isArray(actions)) flagCells(groupCount(actions, ["domain", "persona"]), 6, "ko/actions.json[lowfreq] domain|persona");
  const leafPools = (node, path, acc) => {
    if (Array.isArray(node)) { if (node.every((x) => typeof x === "string")) acc.push([path, node.length]); else node.forEach((x, i) => leafPools(x, `${path}[${i}]`, acc)); return; }
    if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) leafPools(v, path ? `${path}.${k}` : k, acc);
  };
  for (const [f, min, tier] of [["daily-people.json", 10, "daily"], ["timeline.json", 10, "daily"], ["delta.json", 6, "lowfreq"], ["relationship.json", 6, "lowfreq"]]) {
    const d = readKo(f); if (!d) continue;
    const pools = []; leafPools(d, "", pools);
    for (const [p, n] of pools) if (n < min) out.poolShallow.push(`ko/${f}[${tier}] ${p} = ${n} (<${min})`);
  }

  // -- (c) Duplicate lint — exact + normalized-near (space/josa/punct) ----
  const normDup = (s) => s.replace(/\s+/g, "").replace(/[.,!?~…·"'’‘“”()\-]/g, "").replace(/(은|는|이|가|을|를|와|과|의|에|도|만|께|요)$/, "");
  const collectStr = (node, acc) => {
    if (typeof node === "string") { if (/[가-힣]/.test(node) && node.length > 8) acc.push(node); return; }
    if (Array.isArray(node)) { node.forEach((x) => collectStr(x, acc)); return; }
    if (node && typeof node === "object") for (const v of Object.values(node)) collectStr(v, acc);
  };
  for (const f of koFiles) {
    const d = readKo(f); if (!d) continue;
    const arr = []; collectStr(d, arr);
    const exact = new Map(), near = new Map();
    for (const s of arr) {
      exact.set(s, (exact.get(s) || 0) + 1);
      const n = normDup(s); if (!near.has(n)) near.set(n, new Set()); near.get(n).add(s);
    }
    for (const [s, n] of exact) if (n > 1) out.contentDup.push(`ko/${f}: exact ×${n} "${s.slice(0, 46)}"`);
    for (const [, set] of near) if (set.size > 1) out.contentDup.push(`ko/${f}: near-dup "${[...set].map((x) => x.slice(0, 30)).join(" | ")}"`);
  }
}

// ---- render -----------------------------------------------------------
if (!localeFiles.length && !locales.length) {
  const msg = "Lumi Contract\n" + "─".repeat(46) + "\nNo i18n/ or content/ yet (greenfield) — nothing to check.";
  if (JSON_OUT) console.log(JSON.stringify({ greenfield: true, ...out }, null, 2));
  else console.log(msg);
  process.exit(0);
}

// exit code: default gate blocks on used-but-undefined t() keys; --content-strict
// blocks on genuine content-pack schema violations, unregistered vi [VI-TODO]
// debt cells (W5-3), AND ko Brand-Guard §5 forbidden-term hits (O3). Default mode
// judgement is UNCHANGED (still only usedUndefined). poolShallow/contentDup/brandSoft
// are WARN-only in BOTH modes — they never affect the exit code.
const exitCode = CONTENT_STRICT
  ? ((out.contentSchema.length + out.viTodoUnregistered.length + out.brandGuard.length) ? 1 : 0)
  : (out.usedUndefined.length ? 1 : 0);

if (JSON_OUT) { console.log(JSON.stringify(out, null, 2)); process.exit(exitCode); }

const sec = (title, arr, icon, limit = 20) => {
  console.log("─".repeat(46));
  console.log(`${icon} ${title} (${arr.length})`);
  arr.slice(0, limit).forEach((x) => console.log(`   ${x}`));
  if (arr.length > limit) console.log(`   …+${arr.length - limit} more`);
};

if (CONTENT_STRICT) {
  console.log(`Lumi Contract — content-strict (schema-only, ${locales.length} locale(s))`);
  sec("content-pack SCHEMA violations (BLOCKING)", out.contentSchema, "✗");
  sec("unregistered vi [VI-TODO] cells (BLOCKING — add to _todo-manifest.json)", out.viTodoUnregistered, "✗");
  sec("ko Brand-Guard §5 금칙어 (BLOCKING — brand-bible §5)", out.brandGuard, "✗");
  sec("ko brand advisory — 조심하세요 사람 대상 확인 (warn)", out.brandSoft, "·");
  sec("ko shallow content pools — O3 depth (warn)", out.poolShallow, "·");
  sec("ko duplicate / near-duplicate lines — O3 (warn)", out.contentDup, "·");
  sec("stale vi manifest entries (translated/removed — prune)", out.viTodoStale, "·");
  sec("content coverage — ko-only authoring gaps (warn)", out.contentCoverage, "·");
  sec("content version manifest (_versions.json) (warn)", out.contentVersion, "·");
  console.log("─".repeat(46));
  const strictBad = out.contentSchema.length + out.viTodoUnregistered.length + out.brandGuard.length;
  console.log(strictBad
    ? `${strictBad} blocking issue(s) (${out.contentSchema.length} schema + ${out.viTodoUnregistered.length} unregistered vi stub + ${out.brandGuard.length} brand §5) — commit blocked. Fix the ✗ sections.`
    : "No schema / vi-stub / brand-§5 violations. ✓ (advisory·pool·dup·coverage·version·stale items above are non-blocking warnings)");
  process.exit(exitCode);
}

console.log(`Lumi Contract — base locale: ${baseLocale || "(none)"}, ${usedKeys.size} t() key(s) used`);
sec("used-but-undefined (runtime missing-key risk)", out.usedUndefined, "✗");
sec("content-pack schema violations", out.contentSchema, "✗");
sec("ko Brand-Guard §5 금칙어 (blocking under --content-strict)", out.brandGuard, "·");
sec("ko brand advisory — 조심하세요 사람 대상 확인", out.brandSoft, "·");
sec("ko shallow content pools (O3 depth — warn)", out.poolShallow, "·");
sec("ko duplicate / near-duplicate lines (O3 — warn)", out.contentDup, "·");
sec("content coverage gaps (ko-only authoring)", out.contentCoverage, "·");
sec("content version manifest (_versions.json)", out.contentVersion, "·");
sec("unregistered vi [VI-TODO] cells (blocking under --content-strict)", out.viTodoUnregistered, "·");
sec("locale parity gaps (fill before VN launch)", out.localeParity, "·");
sec("unused i18n keys (dead/typo candidates)", out.unused, "·");
if (out.notes.length) { console.log("─".repeat(46)); out.notes.forEach((n) => console.log(`note: ${n}`)); }
console.log("─".repeat(46));
const bad = out.usedUndefined.length + out.contentSchema.length;
console.log(bad ? `${bad} actionable issue(s) — fix the ✗ sections.` : "No missing keys or schema breaks. ✓");
process.exit(exitCode);
