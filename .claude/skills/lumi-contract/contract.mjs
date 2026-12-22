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
const out = { usedUndefined: [], unused: [], localeParity: [], contentSchema: [], contentCoverage: [], contentVersion: [], viTodoUnregistered: [], viTodoStale: [], brandGuard: [], brandSoft: [], poolShallow: [], contentDup: [], keyDomainMisuse: [], notes: [] };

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
/* ★★**키 맵도 사용처다**(2026-09-08 · 지시 `0210` 조건 3-a).
 *
 * 실사고(`0209 §6-②`): `reportPreview()` 를 지우자 `report.section.summary`·`strengths`·`frictions`
 * 셋이 **orphan 으로 잡혔다**. 그런데 셋은 `REPORT_SECTION_KEY` **맵 값**으로 **살아 있었다** —
 * 추출기가 `t('…')` **리터럴만** 세기 때문이다. ★**검사의 관측 대상이 재려는 것보다 좁았다.**
 *
 * ⇒ **손 등재를 만들지 않는다**(맵 이름을 적어 두면 다음 맵에서 또 같은 일이 난다).
 *   구조로 잡는다: **중첩 없는 객체 리터럴**의 값이 **전부 정의된 i18n 키**면 그 값들을 사용처로 센다.
 *   「전부」가 잣대다 — 하나라도 키가 아니면 그건 키 맵이 아니라 딴 것이다(오탐 차단).
 *
 * ⚠️**이 잣대가 못 보는 것**(적어 둔다): 중첩된 맵 · 배열로 든 키 목록 · 변수로 조립하는 키 ·
 *   `web/`·`public/` 밖. 그리고 ★**맵이 살아 있는지는 안 본다** — 죽은 함수 안의 맵도 사용처로 센다
 *   (도달성은 다른 축이다 · `0204` 가 그 축을 손으로 셌다). */
const MAP_BODY_RE = /=\s*(?:Object\.freeze\()?\{([^{}]*)\}/g;
const MAP_PAIR_RE = /(?:^|[,{\s])(?:[A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*['"]([A-Za-z][\w]*(?:\.[\w]+)+)['"]/g;
const usedKeys = new Set();
const mapKeys = new Set();
let dynamicUses = 0;
let keyMaps = 0;
for (const f of codeFiles) {
  const src = readFileSync(f, "utf8");
  let m;
  while ((m = T_RE.exec(src))) usedKeys.add(m[1]);
  dynamicUses += (src.match(/\bt\(\s*`[^`]*\$\{/g) || []).length; // t(`a.${x}`) — can't resolve
  let b;
  while ((b = MAP_BODY_RE.exec(src))) {
    const vals = [];
    let p;
    MAP_PAIR_RE.lastIndex = 0;
    while ((p = MAP_PAIR_RE.exec(b[1]))) vals.push(p[1]);
    // 값이 하나도 없으면 맵이 아니고, 하나라도 키가 아니면 키 맵이 아니다.
    if (!vals.length) continue;
    if (!vals.every((v) => baseKeys.has(v))) continue;
    keyMaps += 1;
    for (const v of vals) mapKeys.add(v);
  }
}
for (const k of mapKeys) usedKeys.add(k);
if (dynamicUses) out.notes.push(`${dynamicUses} dynamic t(\`...\`) call(s) not statically checkable`);
if (keyMaps) out.notes.push(`${keyMaps} key-map literal(s) counted as usage (${mapKeys.size} key(s)) — nested maps / arrays / built keys still unseen`);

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
/* 셀이 어느 면에 서는가(`0204` 팩 축 · `0206` 조건 4-a). 표기 없는 셀 = `board` 기본값이라
   OPTIONAL 이고, **적혀 있을 때만** 값을 본다(오타 셀이 조용히 2인 화면에서 사라지는 것을 막는다). */
const SURFACES = ["pair", "board", "both"];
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
      { kind: KINDS, tone: TONES, surface: SURFACES });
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

// ---- 3b. 골든 셀 스키마 (tags[] · reason) — ★OPTIONAL 도입 -------------
//   content/GUIDE.md §11 스키마 + §12 도입 근거. 기존 팩 셀에는 이 필드가 없고,
//   그 상태가 정상이다(불변 #3: 풀 인덱스가 시드 결과를 결정하므로 소급 변환 금지).
//   → 필드가 **존재할 때만** 값을 검증한다. 없으면 무조건 통과 = 기존 팩 blocking 0 유지.
//   존재하는데 값이 틀리면(15종 외 태그·셀당 3개 이상·10종 외 reason) 위반이며,
//   contentSchema 로 들어가 --content-strict 에서 차단된다(신규·CW-C 증량분 게이트).
const GOLDEN_TAGS = ["connection", "timing", "decision", "distance", "energy", "tempo", "emotion", "closure", "focus",
  "initiative", "patience", "curiosity", "confidence", "openness", "reflection"]; // §11 정본 15종
const GOLDEN_REASONS = ["element", "zodiac", "date", "numerology", "hour", "biorhythm", "distance", "recent", "context", "combo"]; // §6 10종
const GOLDEN_SURPRISE = ["lexical", "logic", "scene"];
const GOLDEN_RHYTHM = ["observe", "question", "contrast", "recall", "twist", "summary", "discovery"];
const GOLDEN_TAGS_MAX = 2; // §11·§13-2 셀당 1~2개
let goldenTaggedCells = 0;
function checkGoldenCell(cell, where) {
  if (!cell || typeof cell !== "object" || Array.isArray(cell)) return;
  const hasAny = ["tags", "reason", "surprise", "rhythm"].some((k) => cell[k] !== undefined);
  if (!hasAny) return; // optional — 미채택 셀은 통과
  goldenTaggedCells++;
  if (cell.tags !== undefined) {
    if (!Array.isArray(cell.tags)) out.contentSchema.push(`${where} tags must be an array (GUIDE §11)`);
    else {
      if (cell.tags.length > GOLDEN_TAGS_MAX)
        out.contentSchema.push(`${where} tags=${cell.tags.length} (max ${GOLDEN_TAGS_MAX} per cell — GUIDE §11·§13-2)`);
      for (const tg of cell.tags)
        if (!GOLDEN_TAGS.includes(tg))
          out.contentSchema.push(`${where} tag "${tg}" not in the 15 (GUIDE §11)`);
    }
  }
  for (const [f, allowed] of [["reason", GOLDEN_REASONS], ["surprise", GOLDEN_SURPRISE], ["rhythm", GOLDEN_RHYTHM]])
    if (cell[f] !== undefined && !allowed.includes(cell[f]))
      out.contentSchema.push(`${where} ${f}="${cell[f]}" not in {${allowed.join("|")}} (GUIDE §11)`);
}
function walkGoldenCells(node, where) {
  if (Array.isArray(node)) { node.forEach((x, i) => walkGoldenCells(x, `${where}[${i}]`)); return; }
  if (node && typeof node === "object") {
    checkGoldenCell(node, node.id ? `${where}#${node.id}` : where);
    for (const [k, v] of Object.entries(node))
      if (v && typeof v === "object") walkGoldenCells(v, `${where}.${k}`);
  }
}
for (const locale of locales) {
  const dir = join(contentDir, locale);
  for (const f of readdirSync(dir).filter((x) => /\.json$/.test(x) && !x.startsWith("_"))) {
    let data; try { data = JSON.parse(readFileSync(join(dir, f), "utf8")); } catch { continue; }
    walkGoldenCells(data, `content/${locale}/${f}`);
  }
}
out.notes.push(`golden cell schema (tags/reason) is OPTIONAL — ${goldenTaggedCells} cell(s) opted in so far (GUIDE §11·§12)`);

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

  /* -- (a-2) ★운 이름 화이트리스트 — **잠정**(지시 `0172` §3ⓑ · 감독 판정) ------------
   *   SSOT 는 brand-bible §5 가 **아니다**(그 표는 단정·공포 어휘다). 이 넷의 정본은 `0172 §3ⓑ`.
   *
   *   ⛔**금지 4종**: 이성운 · 연애운 · 애정운 · 인연운
   *   왜 — 그 운을 보는 **십성 자리가 남녀로 갈리는데**(남=재성 / 여=관성) 우리 엔진엔
   *   **성별도 십성도 없다**(`0169` 실측). ⇒ 쓰면 **근거 없는 약속**이다.
   *   ✅써도 되는 8종: 업무운·직장운·재물운·문서운·학업운·건강운·대인관계운·귀인운
   *      (그 운의 십성 자리가 남녀 공통 · 「총운」은 운 이름이 아니라 도메인 라벨이라 대상 밖)
   *
   *   ★★**해제 조건(사건 결박) — 영구 검사가 아니다**: **십성 층이 서고 성별이 돌아오는 날**
   *   이 목록을 다시 쓴다(설계는 `.Lumi_doc/lumi-saju-layer-design-v1.md`). 그날 지우는 것이 맞다.
   *
   *   ⚠️★**이 검사는 「지금을 지키는 자」가 아니라 「앞으로를 막는 자」다** — 도입 시점 위반 **0**
   *   (이성운은 `0170`, 인연운은 `0172` 가 이미 뺐고 연애운·애정운은 애초에 없었다).
   *   ⇒ 0 이 나온다고 검사가 노는 것이 아니다. **새로 쓰는 셀**을 무는 것이 이 자의 일이다.
   *
   *   ★lane 을 새로 만들지 않는다(발주) — 같은 `brandGuard` 버킷에 넣어 **게이트 행 수 불변**.
   */
  const FORTUNE_NOUN_BANNED = [
    { re: /이성운/, why: "남=재성 / 여=관성 — 성별 없이는 어느 십성을 읽을지 못 정한다" },
    { re: /연애운/, why: "위와 같다" },
    { re: /애정운/, why: "위와 같다" },
    { re: /인연운/, why: "독자가 연애로 읽는다 — 접촉을 말하려면 접촉이라고 쓴다(0172 §3ⓐ)" },
  ];

  for (const f of koFiles) {
    const raw = readFileSync(join(KO, f), "utf8");
    raw.split(/\r?\n/).forEach((line, i) => {
      for (const rule of BRAND_RULES) {
        const m = line.match(rule.re);
        if (m) out.brandGuard.push(`ko/${f}:${i + 1} "${m[0].trim()}" (§5 금지 → ${rule.alt})`);
      }
      for (const rule of FORTUNE_NOUN_BANNED) {
        const m = line.match(rule.re);
        if (m) out.brandGuard.push(`ko/${f}:${i + 1} "${m[0]}" (운 이름 금지 · 0172 §3ⓑ — ${rule.why})`);
      }
      if (SOFT_RE.test(line)) out.brandSoft.push(`ko/${f}:${i + 1} "조심하세요" (§5 사람 대상 한정 — 행동/소비 대상이면 허용)`);
    });
  }

  /* -- (a-3) ★운 이름 창을 `i18n/ko.json` 까지 넓힌다 (지시 `0176` 조건 4-90) ------
   *   ⚠️★**구멍이 진짜였다** — `brandGuard` 는 ko **콘텐츠 팩 전속**이라 운 이름이 **라벨로**
   *   들어오면 못 잡았다(`0173 §C-90`). 감독 실측(2026-09-04): 지금 노출 **0** —
   *   ★**「빈 구멍」과 「없는 구멍」은 다르다.** 그래서 지금 막는다.
   *   ⛔**brand-bible §5 규칙은 안 넓힌다** — 그쪽은 콘텐츠 본문의 단정·공포 어휘라 라벨 층과 축이 다르다.
   *      넓히는 것은 **운 이름 4종 하나뿐**이다(창만 커지고 게이트 행 수는 그대로). */
  try {
    const i18nKo = join(ROOT, "i18n", "ko.json");
    readFileSync(i18nKo, "utf8").split(/\r?\n/).forEach((line, i) => {
      for (const rule of FORTUNE_NOUN_BANNED) {
        const m = line.match(rule.re);
        if (m) out.brandGuard.push(`i18n/ko.json:${i + 1} "${m[0]}" (운 이름 금지 · 0172 §3ⓑ — ${rule.why})`);
      }
    });
  } catch { /* i18n 이 없으면 이 축은 조용히 건너뛴다(다른 검사가 그 부재를 문다) */ }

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

// ---- 6. E-4 t() 키 도메인 오용 스캔 (WARN 전용) ------------------------
//   근거: .Lumi_doc/lumi-ux-realign-v1.md §C-4 — "도메인 접두(curious.*·couple.* 등)와
//   다른 화면에서 재사용된 t() 키 전수 목록 → 의미 일치 확인, 불일치는 신규 키 분리."
//   실증 선례: daily-people-empty 의 addPerson CTA 가 `curious.selfGateCta`("내 생일 넣기")
//   를 쓰던 오용(E-1 에서 people.addFirstCta 신설로 교정).
//
//   ── 판정 설계 ───────────────────────────────────────────────────────────
//   1) 스코프 = web/screens/*.js 만. 한 파일 = 한 표면이라 "사용 화면"이 파일명으로
//      확정된다. web/ui/*(공용 컴포넌트)·web/app.js(다표면 모놀리스)는 화면 귀속이
//      불가능하므로 스캔 대상에서 제외하고 note 로만 남긴다(오탐 방지).
//   2) i18n 최상위 접두를 두 부류로 나눈다.
//      · SURFACE_DOMAINS = 특정 표면이 소유한 접두(home·today·couple·curious·people…).
//        다른 표면에서 쓰이면 후보.
//      · 그 외(common·app·nav·band·signal·result·birth·element…) = 횡단 어휘 → 항상 면제.
//   3) 표면→소유 도메인 매핑은 §A 주어 격자(SSOT)를 따른다. 격자가 "요약+링크만" 을
//      허용한 표면에는 링크 대상 도메인을 함께 소유로 준다(예: people-detail → report).
//   4) 판정은 **WARN 전용**(BLOCKING 금지) — 정당한 재사용이 많다(§C-4 "의미 일치 확인").
const SURFACE_DOMAINS = new Set([
  "home", "today", "couple", "curious", "people", "personDetail", "dailyPeople",
  "report", "party", "join", "board", "settings", "onboarding", "history", "share", "landing", "summon",
]);
// 표면(파일 basename, `-entry`/`-static` 접미 정규화) → 소유 도메인
const SURFACE_OWNS = {
  splash: ["onboarding"], onboarding: ["onboarding"], "onboarding-info": ["onboarding"],
  home: ["home", "dailyPeople", "people", "party"],          // §A 홈 = 라우터(랭킹 요약 + 케미보드 CTA)
  "home-cold": ["home", "dailyPeople", "people", "party"], "home-warm": ["home", "dailyPeople", "people", "party"],
  today: ["today"], work: ["today"],                          // §A-2 3b = 1인칭·직장 렌즈(전용 i18n 도메인 없음 → today 어휘 공유)
  friend: ["couple"], dating: ["couple"],                      // §A 3a/3c = couple 전속
  "curious-result": ["curious"],                               // §A 6f = 그 사람(솔로)
  "people-list": ["people", "dailyPeople"], "people-empty": ["people", "dailyPeople"],
  "daily-people-empty": ["people", "dailyPeople"],
  "people-detail": ["people", "personDetail", "report"],       // §A 4d = 요약 + couple/리포트 바로가기
  "report-archive": ["report"], "report-preview": ["report"], "report-coach": ["report"],
  "room-create": ["party"], "room-waiting": ["party", "summon"],
  "room-solo": ["party", "couple", "summon"], "room-unlock": ["party", "couple", "summon"], // §A-2 소프트잠금 = couple 계열
  "join-form": ["join", "party"], "join-pair": ["join", "party"], "join-waiting": ["join", "party"],
  board: ["board", "party"],
  settings: ["settings"], "history-detail": ["history"], "share-sheet": ["share"],
  "connection-banner": [], "loading-skeleton": [],
  // 0360 E4 (108): v2·리추얼 화면 14 — 소유 키는 소스가 실제 t() 로 읽는 SURFACE_DOMAINS 접두만 등재(나머지 접두 ritual·stage·v2steps 는 횡단 면제)
  "context-stage": [], "ritual-pick": [], "ritual-card": [], "ritual-done": [],
  "room-ritual-wait": ["people"],                              // people.anonymous
  "v2-door": [], "v2-shapes": [], "v2-skeleton-bits": [], "v2-board-lenses": [],
  "v2-curious-steps": [], "v2-today-steps": [],
  "v2-couple-steps": ["onboarding"],                           // onboarding.hourUnknownValue
  "v2-report-sections": ["onboarding"],                        // onboarding.hourRow
  "v2-share-button": ["share"],                                // share.sheet.cardCtaAction
  "v2-present-talk": [], "v2-exam-talk": [], "v2-lover-talk": [],
  // 0366 T157 ⓑ — 소유 키는 소스가 실제 t() 로 읽는 SURFACE_DOMAINS 접두만(Grep 으로 읽음 · 나머지 v2room·birth·offline·common·v2steps 는 횡단/비도메인)
  "v2-room": [],                                               // 정적 t('…') 호출 0 (view 모듈에 위임)
  "v2-room-view": ["onboarding", "party"],                     // onboarding.* (생일·달력·이름 칸) · party.* (codeLabel·shareLink·ttlNotice)
};
{
  const screensDir = join(ROOT, "web", "screens");
  if (existsSync(screensDir)) {
    const T_STATIC = /\bt\(\s*['"]([^'"]+)['"]/g;
    let baseTree = null;
    try { baseTree = baseLocale ? JSON.parse(readFileSync(join(i18nDir, baseLocale), "utf8")) : null; } catch { baseTree = null; }
    const koVal = (key) => key.split(".").reduce((o, p) => (o && typeof o === "object" ? o[p] : undefined), baseTree);
    let unmapped = 0;
    for (const file of readdirSync(screensDir).filter((f) => /\.js$/.test(f) && !/\.test\.js$/.test(f))) {
      const base = file.replace(/\.static\.js$|\.js$/, "").replace(/-entry$/, "");
      const owns = SURFACE_OWNS[base];
      if (!owns) { unmapped++; continue; }
      const lines = readFileSync(join(screensDir, file), "utf8").split(/\r?\n/);
      lines.forEach((line, i) => {
        let m;
        T_STATIC.lastIndex = 0;
        while ((m = T_STATIC.exec(line))) {
          const key = m[1], prefix = key.split(".")[0];
          if (!SURFACE_DOMAINS.has(prefix) || owns.includes(prefix)) continue;
          const val = koVal(key);
          out.keyDomainMisuse.push(
            `web/screens/${file}:${i + 1} ${key} — "${prefix}.*" 도메인 키를 ${base} 화면에서 사용${typeof val === "string" ? ` (ko: "${val.slice(0, 34)}")` : ""}`);
        }
      });
    }
    if (unmapped) out.notes.push(`E-4: ${unmapped} screen file(s) have no SURFACE_OWNS entry — add them when new surfaces land`);
    out.notes.push("E-4 scope: web/screens/*.js only (web/ui/* = shared components, web/app.js = multi-surface monolith → not attributable)");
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
  sec("t() key domain misuse candidates — E-4 (warn)", out.keyDomainMisuse, "·");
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
sec("t() key domain misuse candidates — E-4 §C-4 (warn · 의미 일치 확인 후 신규 키 분리)", out.keyDomainMisuse, "·");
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
