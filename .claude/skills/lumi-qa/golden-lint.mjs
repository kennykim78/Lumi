#!/usr/bin/env node
/**
 * Lumi Golden Lint (A-3) — 골든 샘플 v1.3 기계 강제 6종.
 *
 * SSOT: content/GUIDE.md §5~§14 (원본 .Lumi_doc/yeona-golden-samples-v1.md v1.3 ★FROZEN).
 * 규칙이 충돌하면 원본 v1.3 이 이긴다. 이 파일은 수치를 재정의하지 않고 §에서 인용만 한다.
 *
 *   L1 블랙리스트           (§13 표)                — hard 6종 = FAIL-class · 반복형 2종 = WARN-class
 *   L2 시작어 동일 30% 초과 (§7)                    — FAIL-class ("금지")
 *   L3 동일 표현 20% 초과   (§8 · 완전+근사 일치)   — FAIL-class ("금지")
 *   L4 Surprise 10~15% 이탈 (§9)                    — WARN-class (기계는 ①어휘형만 검출)
 *   L5 발견형 리듬 5~8% 이탈(§10)                   — WARN-class (rhythm 표기 의존)
 *   L6 태그 셀당 ≤2 · 15종 목록 외 (§11)           — FAIL-class ("= 위반")
 *
 * ── 판정 정책(중요) ─────────────────────────────────────────────────────
 * 기본 실행은 **exit 0**(비차단). 골든 v1.3 은 §5 서두에서 "적용 범위 = 신규·증량 셀부터,
 * 기존 풀의 소급 재집필은 하지 않는다(§13 운영규칙 4-③)" 라고 못박았고, 작업지시서 v7 CW-B 도
 * 기존 팩 소급 수정을 금지한다. required 로 켜면 레거시 ~2,600 셀이 전부 위반으로 떠서
 * 신규 위반이 묻힌다(GUIDE §12-3). 따라서:
 *   · 기본           → 리포트만, exit 0 (qa-gate 에서는 WARN 행 1개로 요약)
 *   · --strict       → FAIL-class 위반이 있으면 exit 1 (신규 팩·CW-C 증량분 게이트용)
 *   · --since=<path> → 해당 파일만 스캔(신규 셀 파일 단위 게이트)
 *
 * Usage:
 *   node .claude/skills/lumi-qa/golden-lint.mjs                 # ko 전량 리포트
 *   node .claude/skills/lumi-qa/golden-lint.mjs --locale=vi
 *   node .claude/skills/lumi-qa/golden-lint.mjs --json
 *   node .claude/skills/lumi-qa/golden-lint.mjs --strict        # FAIL-class 차단
 *   node .claude/skills/lumi-qa/golden-lint.mjs --file=fortune.json
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

// ---- SSOT 상수 (GUIDE §6·§7·§8·§9·§10·§11·§13 인용) ---------------------
export const TAGS_15 = [
  "connection", "timing", "decision", "distance", "energy", "tempo", "emotion", "closure", "focus",
  "initiative", "patience", "curiosity", "confidence", "openness", "reflection",
]; // §11 — 이 목록이 유일한 정본. 임의 태그 금지.
export const REASONS_10 = [
  "element", "zodiac", "date", "numerology", "hour", "biorhythm", "distance", "recent", "context", "combo",
]; // §6
export const SURPRISE_KINDS = ["lexical", "logic", "scene"];   // §11
export const RHYTHMS = ["observe", "question", "contrast", "recall", "twist", "summary", "discovery"]; // §11

// §13 블랙리스트 — hard(단건 위반) / repeat(빈도 위반)
const BLACKLIST_HARD = [
  { id: "fate", re: /운명이?\s*정해져\s*있/, why: "결정론 단정 (§13)" },
  { id: "must", re: /반드시/, why: "단정 (§13 · §5 중복)" },
  { id: "pct100", re: /100\s*%/, why: "단정 (§13 · §5 중복)" },
  { id: "certain", re: /확실합니다/, why: "단정 (§13 · §5 중복 · 부사 확실히/확실한은 대상 아님)" },
  { id: "goodday", re: /오늘은\s*좋은\s*날(입니다|이에요|이예요|이야)/, why: "추상·무정보 (§13)" },
  { id: "essence", re: /당신은\s*원래/, why: "본질 단정 (§13 · brand-bible §9-0)" },
];
// 반복형: 팩(파일)당 임계 이상일 때만 위반 — 단건은 §5 소프트/정상 표현일 수 있다.
const BLACKLIST_REPEAT = [
  { id: "fear", re: /조심하세요/g, min: 4, why: "공포 유도 — 팩당 4회 이상 (§13)" },
  { id: "engine", re: /기운이\s*강(합니다|해요|한)/g, min: 3, why: "엔진 노출·흐름 화법 위반 반복 (§13)" },
];

// §8 Phrase / Action Library — "복붙 사전이 아니다": 한 표현이 풀의 20% 초과 금지
const PHRASE_LIBRARY = [
  // 이유 표현
  "흐름이 기울었어요", "결이 살아났어요", "신호가 켜졌어요", "리듬이 맞물렸어요", "온도가 달라졌어요",
  "결이 이어졌어요", "축이 이동했어요", "방향이 돌아섰어요", "기운이 앞서 있어요", "구간을 지나는 중이에요",
  // 관찰 표현
  "처럼 느껴질 수 있어요", "가 오래 남아요", "가 먼저 눈에 들어와요", "가 평소보다 크게 들려요",
  "가 천천히 풀려요", "에 더 민감한 날이에요", "가 자리를 바꿔요",
  // 행동 표현
  "한 번만 해 보세요", "오늘만 바꿔 보세요", "이번에는 반대로 해 보세요", "오늘만큼은 그대로 둬 보세요",
  "딱 하나만 남겨 보세요", "먼저 해 보세요", "오늘만은 기다려 보세요", "미뤄 보세요", "꺼내 보세요",
  "닫고 일어나세요",
];
// §9 Surprise ① 어휘층 (기계 검출 가능한 유일한 층)
const SURPRISE_LEXICAL = /(의외지만|의외로|생각보다|오히려|평소와\s*달리|뜻밖에)/;
// §10 발견형 리듬 — "이미 있던 것을 알아차리는" 리듬의 표층 신호
const DISCOVERY_LEXICAL = /(이미\s*[^\s]*(있던|바뀌어|되어|와|온)|알아차리|알게\s*될\s*수도|이미\s*그렇게)/;

// ---- 임계값 (§7·§8·§9·§10·§11) -----------------------------------------
export const THRESH = {
  startWordMaxRatio: 0.30,  // §7  동일 시작어 30% 초과 금지
  phraseMaxRatio: 0.20,     // §8  동일 표현 20% 초과 금지
  surpriseMin: 0.10, surpriseMax: 0.15, // §9  합산 10~15%
  discoveryMin: 0.05, discoveryMax: 0.08, // §10 5~8%
  tagsMaxPerCell: 2,        // §11 셀당 1~2개
  minPoolForRatio: 5,       // 비율 판정 최소 표본(L2/L3) — 4셀 이하는 1건만으로 25%↑라 통계 무의미
  minPoolForShare: 10,      // 비율 대역 판정 최소 표본(L4/L5)
};

// ---- 풀 수집 ------------------------------------------------------------
// 매트릭스 팩(오브젝트 배열)은 "파일 전체"가 아니라 엔진이 실제로 뽑는 **셀 단위**로 묶는다.
// (lumi-contract 의 pool-depth 스펙과 동일한 그룹 키 — 두 린트가 같은 셀 정의를 공유한다.)
const MATRIX_PACKS = {
  "fortune.json": ["domain", "band", "persona"],
  "chemistry.json": ["kind", "tone", "situation"],
  "actions.json": ["domain", "persona"],
};
const cellText = (c) =>
  typeof c === "string" ? c
    : c && typeof c === "object" ? (c.text ?? c.template ?? c.line ?? c.body ?? "") : "";
const hasHangul = (s) => /[가-힣]/.test(s);

/** JSON 트리에서 (path, cells[]) 풀 목록을 뽑는다. */
function collectPools(node, path, acc) {
  if (Array.isArray(node)) {
    const strs = node.filter((x) => typeof x === "string");
    if (strs.length && strs.length === node.length) { acc.push({ path, cells: node }); return; }
    const objs = node.filter((x) => x && typeof x === "object" && !Array.isArray(x));
    if (objs.length === node.length && objs.some((o) => cellText(o))) { acc.push({ path, cells: node }); return; }
    node.forEach((x, i) => collectPools(x, `${path}[${i}]`, acc));
    return;
  }
  if (node && typeof node === "object")
    for (const [k, v] of Object.entries(node)) collectPools(v, path ? `${path}.${k}` : k, acc);
}

function poolsForFile(file, data) {
  const keys = MATRIX_PACKS[file];
  if (keys && Array.isArray(data)) {
    const groups = new Map();
    for (const it of data) {
      const k = keys.map((x) => it?.[x] ?? "-").join("|");
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(it);
    }
    return [...groups].map(([k, cells]) => ({ path: k, cells }));
  }
  const acc = [];
  collectPools(data, "", acc);
  return acc;
}

// ---- 정규화 & 근사 일치 (L3 설계 근거는 파일 하단 주석 참조) --------------
const SLOT = /\{[^}]*\}/g;
const PUNCT = /[.,!?~…·"'’‘“”()\[\]\-—:;\/]/g;
// 리듬 린트(L2~L5) 제외 팩: 뽑기 풀이 아니라 법적 고지·네이티브 seam·값 목록.
//   (lumi-contract 의 pool-depth 제외 스펙과 같은 사유 — content/GUIDE.md §2 "스코프에서 제외")
const NON_PROSE_PACKS = new Set(["legal.json", "push.json", "lucky.json"]);
/** 표현 비교용 정규화: 슬롯 익명화 → 공백/문장부호 제거 → 어미 표준화. */
export function normPhrase(s) {
  return String(s)
    .replace(SLOT, "{}")
    .replace(PUNCT, "")
    .replace(/\s+/g, "")
    // 존댓말 어미 변이 흡수: ~에요/예요/이에요/이예요/네요/죠/지요/습니다/ㅂ니다 → 요
    .replace(/(이에요|이예요|에요|예요|네요|지요|죠|습니다|ᄇ니다|ㅂ니다)$/, "요")
    // 보조 어미 흔들림 흡수
    .replace(/(해\s*보세요|해보세요)$/, "해보세요");
}
/** 시작어 정규화: 슬롯·부호 제거 후 첫 어절, 뒤 조사 제거. */
export function startWord(s) {
  const first = String(s).replace(SLOT, "{}").replace(PUNCT, " ").trim().split(/\s+/)[0] || "";
  return first.replace(/(은|는|이|가|도|만|을|를|에|의|과|와|에서|으로|로)$/, "") || first;
}
function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return m || n;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
/** 근사 일치: 정규화 후 길이 대비 편집거리 ≤ 20%(최소 1) 이면 같은 표현으로 본다. */
export function nearSame(a, b) {
  if (a === b) return true;
  const L = Math.max(a.length, b.length);
  if (L < 4) return false;
  if (Math.abs(a.length - b.length) > Math.ceil(L * 0.25)) return false;
  return levenshtein(a, b) <= Math.max(1, Math.floor(L * 0.2));
}
/** 문장 꼬리 표현(마지막 2어절) — Phrase Library 는 대부분 문말 표현이다. */
function tailPhrases(text) {
  return String(text)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => hasHangul(s) && s.length > 3)
    .map((s) => {
      const w = s.replace(SLOT, "{}").trim().split(/\s+/);
      return normPhrase(w.slice(-2).join(" "));
    })
    .filter((s) => s.length >= 3);
}
/** 근사 일치를 허용한 최대 클러스터 비율. */
function maxNearClusterRatio(items) {
  const uniq = [...new Set(items)];
  let best = { key: "", n: 0 };
  for (const u of uniq) {
    const n = items.filter((x) => nearSame(x, u)).length;
    if (n > best.n) best = { key: u, n };
  }
  return { ...best, ratio: items.length ? best.n / items.length : 0 };
}

// ---- 린트 본체 ----------------------------------------------------------
const pct = (r) => `${(r * 100).toFixed(0)}%`;
const clip = (s, n = 44) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function runGoldenLint({ locale = "ko", only = null, dir: dirOverride = null } = {}) {
  const dir = dirOverride || join(ROOT, "content", locale);
  const findings = { L1: [], L2: [], L3: [], L4: [], L5: [], L6: [] };
  const stats = { files: 0, pools: 0, cells: 0, taggedCells: 0, objectCells: 0, skippedSmallPools: 0 };
  if (!existsSync(dir)) return { findings, stats, locale, missing: true };

  const files = readdirSync(dir)
    .filter((f) => /\.json$/.test(f) && !f.startsWith("_"))
    .filter((f) => !only || f === only);

  for (const file of files) {
    let data;
    try { data = JSON.parse(readFileSync(join(dir, file), "utf8")); } catch { continue; }
    stats.files++;
    const rawText = readFileSync(join(dir, file), "utf8");

    // -- L1 블랙리스트 -----------------------------------------------------
    rawText.split(/\r?\n/).forEach((line, i) => {
      for (const r of BLACKLIST_HARD) {
        const m = line.match(r.re);
        if (m) findings.L1.push({ sev: "FAIL", where: `${locale}/${file}:${i + 1}`, id: r.id, text: m[0], why: r.why });
      }
    });
    for (const r of BLACKLIST_REPEAT) {
      const n = (rawText.match(r.re) || []).length;
      if (n >= r.min)
        findings.L1.push({ sev: "WARN", where: `${locale}/${file}`, id: r.id, text: `×${n}`, why: r.why });
    }

    // -- 풀 단위 린트 ------------------------------------------------------
    for (const pool of poolsForFile(file, data)) {
      const cells = pool.cells;
      const texts = cells.map(cellText).filter((t) => typeof t === "string" && hasHangul(t));
      if (!texts.length) continue;
      stats.pools++;
      stats.cells += texts.length;
      const at = `${locale}/${file}${pool.path ? `:${pool.path}` : ""}`;

      // L6 태그/스키마 (오브젝트 셀 한정 · optional 필드 — 있을 때만 검증)
      let tagged = 0;
      for (const c of cells) {
        if (!c || typeof c !== "object" || Array.isArray(c)) continue;
        stats.objectCells++;
        const id = c.id ? `#${c.id}` : "";
        if (c.tags !== undefined) {
          tagged++;
          if (!Array.isArray(c.tags)) findings.L6.push({ sev: "FAIL", where: `${at}${id}`, why: "tags 는 배열이어야 함 (§11)" });
          else {
            if (c.tags.length > THRESH.tagsMaxPerCell)
              findings.L6.push({ sev: "FAIL", where: `${at}${id}`, why: `tags ${c.tags.length}개 (셀당 ≤${THRESH.tagsMaxPerCell} · §11·§13-2)` });
            for (const tg of c.tags)
              if (!TAGS_15.includes(tg))
                findings.L6.push({ sev: "FAIL", where: `${at}${id}`, why: `tag "${tg}" 는 15종 목록 외 (§11)` });
          }
        }
        if (c.reason !== undefined && !REASONS_10.includes(c.reason))
          findings.L6.push({ sev: "FAIL", where: `${at}${id}`, why: `reason "${c.reason}" 는 10종 목록 외 (§6)` });
        if (c.surprise !== undefined && !SURPRISE_KINDS.includes(c.surprise))
          findings.L6.push({ sev: "FAIL", where: `${at}${id}`, why: `surprise "${c.surprise}" 는 {${SURPRISE_KINDS.join("|")}} 외 (§11)` });
        if (c.rhythm !== undefined && !RHYTHMS.includes(c.rhythm))
          findings.L6.push({ sev: "FAIL", where: `${at}${id}`, why: `rhythm "${c.rhythm}" 는 7종 목록 외 (§11)` });
      }
      stats.taggedCells += tagged;

      // 법적 고지·seam·값 목록 팩은 리듬 린트(L2~L5) 대상이 아니다.
      if (NON_PROSE_PACKS.has(file)) continue;

      // L2 시작어 편중 (§7)
      // 슬롯으로 시작하는 템플릿("{A}와 …")은 시작어가 이름 주입 지점이라 §7 의 "시작어"가
      // 아니다 — 분모에서 제외한다(오탐 방지).
      if (texts.length >= THRESH.minPoolForRatio) {
        const heads = texts.map(startWord).filter((h) => h && h !== "{}");
        const c = new Map();
        for (const h of heads) c.set(h, (c.get(h) || 0) + 1);
        const [w, n] = [...c].sort((a, b) => b[1] - a[1])[0] || ["", 0];
        const ratio = heads.length ? n / heads.length : 0;
        if (heads.length >= THRESH.minPoolForRatio && ratio > THRESH.startWordMaxRatio)
          findings.L2.push({ sev: "FAIL", where: at, why: `시작어 "${w}" ${n}/${heads.length} = ${pct(ratio)} (>30% · §7)` });
      } else stats.skippedSmallPools++;

      // L3 동일 표현 (§8 — 완전 + 근사)
      if (texts.length >= THRESH.minPoolForRatio) {
        // (a) Phrase/Action Library 항목별 점유율
        for (const lib of PHRASE_LIBRARY) {
          const key = normPhrase(lib);
          const n = texts.filter((t) => normPhrase(t).includes(key)).length;
          const ratio = n / texts.length;
          if (ratio > THRESH.phraseMaxRatio && n >= 2)
            findings.L3.push({ sev: "FAIL", where: at, why: `라이브러리 표현 "${lib}" ${n}/${texts.length} = ${pct(ratio)} (>20% · §8)` });
        }
        // (b) 문말 표현 근사 클러스터
        const tails = texts.flatMap(tailPhrases);
        if (tails.length >= THRESH.minPoolForRatio) {
          const best = maxNearClusterRatio(tails);
          if (best.ratio > THRESH.phraseMaxRatio && best.n >= 3)
            findings.L3.push({ sev: "FAIL", where: at, why: `문말 표현 근사군 "${clip(best.key, 20)}" ${best.n}/${tails.length} = ${pct(best.ratio)} (>20% · §8 근사 일치)` });
        }
      }

      // L4 Surprise 대역 (§9) · L5 발견형 대역 (§10)
      // ⚠️ 표본 ≥10 인 풀에서만 판정. 기계는 ①어휘형만 검출하므로(§9 각주),
      //    surprise/rhythm 필드가 붙기 시작한 풀(스키마 채택)에서 정밀해진다.
      if (texts.length >= THRESH.minPoolForShare) {
        const objs = cells.filter((c) => c && typeof c === "object" && !Array.isArray(c));
        const marked = objs.filter((c) => c.surprise !== undefined).length;
        // 셀 1개는 1회만 집계: surprise 표기가 있거나(②논리·③장면 포함) 어휘형 신호가 있으면 Surprise.
        const nSurprise = cells.filter((c) => {
          const txt = cellText(c);
          if (!hasHangul(txt)) return false;
          if (c && typeof c === "object" && !Array.isArray(c) && c.surprise !== undefined) return true;
          return SURPRISE_LEXICAL.test(txt);
        }).length;
        const rS = nSurprise / texts.length;
        if (rS < THRESH.surpriseMin || rS > THRESH.surpriseMax)
          findings.L4.push({
            sev: "WARN", where: at, unadopted: !marked,
            why: `Surprise ${nSurprise}/${texts.length} = ${pct(rS)} (목표 10~15% · §9${marked ? "" : " · surprise 미표기 풀 → 과소집계 가능"})`,
          });

        const nDisc = cells.filter((c) => {
          const txt = cellText(c);
          if (!hasHangul(txt)) return false;
          if (c && typeof c === "object" && !Array.isArray(c) && c.rhythm === "discovery") return true;
          return DISCOVERY_LEXICAL.test(txt);
        }).length;
        const rD = nDisc / texts.length;
        const rhythmMarked = objs.some((c) => c.rhythm);
        if (rD < THRESH.discoveryMin || rD > THRESH.discoveryMax)
          findings.L5.push({
            sev: "WARN", where: at, unadopted: !rhythmMarked,
            why: `발견형 ${nDisc}/${texts.length} = ${pct(rD)} (목표 5~8% · §10${rhythmMarked ? "" : " · rhythm 미표기 풀 → 과소집계 가능"})`,
          });
      }
    }
  }
  return { findings, stats, locale, missing: false };
}

export function summarize(res) {
  const all = Object.values(res.findings).flat();
  return {
    fail: all.filter((f) => f.sev === "FAIL").length,
    warn: all.filter((f) => f.sev === "WARN").length,
    byLint: Object.fromEntries(Object.entries(res.findings).map(([k, v]) => [k, v.length])),
  };
}

// ---- CLI ----------------------------------------------------------------
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=").slice(1).join("=");
  const locale = arg("locale", "ko");
  const only = arg("file", "") || null;
  const STRICT = process.argv.includes("--strict");
  const LIMIT = +arg("limit", "12");
  const res = runGoldenLint({ locale, only });
  const sum = summarize(res);

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify({ ...res, summary: sum }, null, 2));
  } else {
    const TITLE = {
      L1: "L1 블랙리스트 (§13)",
      L2: "L2 시작어 동일 30% 초과 (§7)",
      L3: "L3 동일 표현 20% 초과 — 완전+근사 (§8)",
      L4: "L4 Surprise 10~15% 이탈 (§9)",
      L5: "L5 발견형 리듬 5~8% 이탈 (§10)",
      L6: "L6 태그/스키마 — 셀당 ≤2 · 15종 목록 (§11)",
    };
    console.log(`Lumi Golden Lint (A-3) — content/${locale}${only ? `/${only}` : ""} · 골든 v1.3 §5~§14`);
    console.log(`스캔: ${res.stats.files} 파일 · ${res.stats.pools} 풀 · ${res.stats.cells} 셀 (오브젝트 셀 ${res.stats.objectCells} · tags 보유 ${res.stats.taggedCells})`);
    const ALL = process.argv.includes("--all");
    for (const k of ["L1", "L2", "L3", "L4", "L5", "L6"]) {
      const arr = res.findings[k];
      console.log("─".repeat(64));
      const f = arr.filter((x) => x.sev === "FAIL").length, w = arr.length - f;
      console.log(`${arr.length ? (f ? "✗" : "!") : "✓"} ${TITLE[k]} — ${f} FAIL · ${w} WARN`);
      // 스키마 미채택(surprise/rhythm 표기 0) 풀은 한 줄로 접는다 — 골든 §5 "적용 범위 =
      // 신규·증량 셀부터" 이므로 레거시 풀의 0% 경고가 신규 위반을 덮으면 안 된다(--all 로 전개).
      const shown = ALL ? arr : arr.filter((x) => !x.unadopted);
      const folded = arr.length - shown.length;
      shown.slice(0, LIMIT).forEach((x) =>
        console.log(`   [${x.sev}] ${x.where} — ${x.why || ""}${x.text ? ` ⟨${clip(x.text)}⟩` : ""}`));
      if (shown.length > LIMIT) console.log(`   …+${shown.length - LIMIT} more`);
      if (folded) console.log(`   · ${folded} 풀은 스키마 미채택(표기 0)이라 접음 — 레거시 소급 대상 아님(--all 로 전개)`);
    }
    console.log("─".repeat(64));
    console.log(`${sum.fail} FAIL-class · ${sum.warn} WARN-class` +
      (STRICT ? " — --strict: FAIL-class 는 차단" : " — 기본 실행은 비차단(레거시 팩 소급 금지 · GUIDE §12·§13-4③)"));
  }
  process.exit(STRICT && sum.fail ? 1 : 0);
}

/*
 ── L3 "근사 일치" 설계 근거 (§8 "완전 일치 + 근사 일치 모두 검출") ─────────
 완전 일치만 세면 무의미하다: 집필자는 "결이 살아났어요"를 "결이 살아나요"·"결이
 살아났네요"로 조금씩 바꿔 쓰기 때문에 표면형은 거의 항상 다르다. 그래서 2단 전략:

 (a) 라이브러리 점유율 — §8 표현 사전 27종을 **정규화 후 부분일치**로 세어 한 표현이
     풀의 20%를 넘는지 본다. 규칙 문구("Phrase Library는 복붙 사전이 아니다")를
     가장 직접적으로 검사하는 축이며, 오탐이 거의 없다(사전 항목이 SSOT라서).
 (b) 문말 표현 근사 클러스터 — 사전에 없는 자생 상투구까지 잡기 위해, 각 문장의
     마지막 2어절을 뽑아 정규화(슬롯 익명화·부호/공백 제거·존댓말 어미 통일)한 뒤
     편집거리 ≤ max(1, 20%) 로 군집화해 최대 군집 점유율을 본다. 한국어 문말은
     의미의 대부분을 담고("~해 보세요"·"~날이에요"), 어미 변이가 곧 "근사"이므로
     문말 n-gram + 편집거리가 형태소 분석기 없이 얻을 수 있는 최선의 근사다.

 임계 보호장치: 표본 <5 풀은 판정하지 않고(1건이 25%가 되는 통계 노이즈 차단),
 (a)는 n≥2, (b)는 n≥3 을 추가로 요구해 "2개짜리 풀에서 1개가 50%" 류를 배제한다.
 의존성 0(형태소 분석기·외부 패키지 없음) — 결정론적이고 CI 에서 재현 가능하다.
*/
