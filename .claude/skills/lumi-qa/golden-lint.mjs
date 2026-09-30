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
 *   L7 제목 층 비유 어휘 (Brand Bible §4 직관성)   — **전부 WARN-class**
 *
 *   ★`content/<locale>/_v2/` (판단 칸 팩 · 2026-09-29 `0315 §12-1`) — **셀 규칙만**(L1·L6·L8·L7 제목층 키) 건다.
 *     풀 규칙 L2~L5 는 안 건다(판단 칸 ≠ 회전 풀) — 출력에 그 사실과 셀 절대수를 찍는다.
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
 *   node .claude/skills/lumi-qa/golden-lint.mjs --l7            # L7 상세(분류 계수·전체 WARN·orphan 채널)
 *   node .claude/skills/lumi-qa/golden-lint.mjs --body          # ★L7 사전 그대로 · 대상 층만 본문으로(리포트 전용 · exit 0)
 *
 * ⚠️ **이 검사가 원리적으로 못 보는 것:** **원문**만 본다 — i18n 리프와 명시 등재 슬롯.
 *   화면에서 조립되는 문자열(`t()`+리터럴 · `t(key,{n})` · 조사 결합 · 슬롯 치환)은
 *   **한 번도 판정되지 않는다**. 실측 **138줄**(`node tools/runtime-compose.mjs` · 2026-09-03 재측정 —
 *   머리에 적혀 있던 137 은 이전 측정값이다. 카테고리 합 160·중복 제거 후 서로 다른 줄 138).
 */
import { readdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { isMain } from '../../../tools/_is-main.mjs';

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
  // ★규범 단정 — **운명 단정과 다른 축**이다(2026-08-11 신설 · 실물 결함에서 나왔다).
  //   운명 단정 = 미래를 확정한다(`~하게 된다`) / **규범 단정 = 당위를 부과한다**(`~해야 한다`).
  //   지금까지 앞의 것만 봤다. 이 제품에서 규범은 특히 위험하다 —
  //   카드 이름이 `…보이는 날` 로 **판단을 사용자에게 넘겼는데** 관찰문이 도로 지시하면
  //   **한 화면에서 앞뒤가 다르다**(실물: `ritual.json devil 1` `그만해야 한다는 걸`).
  //   ⚠️ 경계: `~해도 돼요`·`~하면 좋아요`·`~하는 게 빨라요` 는 **당위가 아니다**(허용·비교).
  //   `~하지 마세요` 는 **금지**라 당위 축에 넣는다. `~해 보세요` 는 권유라 제외.
  // ⚠️ 첫 판이 **너무 좁았다**(2026-08-11 뮤테이션이 잡았다): `해야` 리터럴만 봐서
  //   `쉬어야 합니다` 를 못 봤고(그건 `반드시` 가 잡은 것이다), `미루지 마세요` 도 놓쳤다.
  //   → 어간을 열어 `~어야/아야/여야 + 하다` 와 `~지 마세요` 일반형으로 넓혔다.
  //   **접두사 오통과의 반대 방향** — 좁은 형태도 같은 병이다.
  // ⚠️ 두 번째 판도 **좁았다**(2026-09-29 `0319 §6 1` · 실물 `tarot.lovers.up.self` 「골라야 해요」):
  //   `(어야|아야|여야|해야|셔야)` 는 음절 「어·아·여·해·셔」가 **글자로 남을 때만** 문다 —
  //   「아/어」가 앞 음절에 녹은 축약 활용(골라야·봐야·가야·써야·와야·줘야·돼야·기다려야·살펴야)은
  //   원리적으로 못 봤다(HEAD `_v2` 4 칸 · v1 ko 13 줄 · vi 1 줄 무관측).
  //   → 어미 음절을 열거하지 않고 **「한글 음절 + 야(만) + 당위 보조용언」** 으로 연다(옛 다섯은 이 꼴의 부분집합).
  //   오탐 전수(v1 ko·vi 11,733 줄 + `_v2` 453 셀): 새로 걸린 18 이 전부 당위 · 오탐 0 · 옛 적중 소실 0.
  // ⚠️ 세 번째 판(2026-09-30 `0323 §6-B ①` · `0326 §5-B`): 보조용언 `할`·`돼요`·`된다`(+`됩니다`·`돼`·`되는`·`되고`·`되며`)를
  //   목록에 더했다(「챙겨야 할」·「가야 돼요」 — 앞 판이 스스로 「안 보는 꼴」이라 적은 것).
  //   오탐 전수(content/ko 7,247 · vi 2,195 · i18n 1,978 칸 · `_workspace/0326/b1/ought-scan.mjs`): 새로 걸린 2 가
  //   전부 v1 ko(`fortune.json` 「챙겨야 할 정산」 · `report.json` 「지켜야 할 도리」) · `_v2` 0 · vi 0 · 옛 적중 소실 0.
  //   ⚠️여전히 안 보는 꼴: 다짐형 `~야지`·`~야겠어요`(「가야지」·「쉬어야겠어요」) — 스스로에게 하는 말이라 목록 밖.
  //   ⚠️이론상 오탐: 호격 「민수야 해 봐」·「민수야 할 말 있어」(이름+야+해/할) — 팩 전수 0 이라 좁히지 않았다(나오면 좁힌다 ·
  //   셀프테스트가 이 오탐을 **안다고** 단언한다 — 좁히면 그 줄이 빨개진다).
  { id: "ought", re: /([가-힣]+야만?\s*(한다|합니다|해요|하는|하고|하며|해|할|돼요|된다|됩니다|돼|되는|되고|되며)|해야만)/,
    why: "규범 단정 — 당위 부과 (§5 · 운명 단정과 다른 축 · 판단은 사용자 몫)" },
  { id: "forbid", re: /([가-힣]+지\s*마(세요|십시오|라)|하면\s*안\s*(된다|됩니다|돼요))/,
    why: "규범 단정 — 금지형 (§5 · 관찰로 바꿔 쓴다)" },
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

// ═════════════════════════════════════════════════════════════════════════
// L7 — 제목 층 비유 어휘 (Brand Bible §4 「직관성 원칙」 2026-07-27)
// ═════════════════════════════════════════════════════════════════════════
// SSOT: `.Lumi_doc/lumi-brand-bible.md` §4 — "①제목·라벨·이벤트명 층은 처음 보는
// 사람이 3초 안에 이해하는 일상어 ②비유·세계관 어휘는 그 아래 캡션/각주 층에서만".
// 사전 초안 근거: `_workspace/27_lexicon_audit_i18n.md` §6 · `_workspace/28_lexicon_audit_content.md` §4
//               · `_workspace/30_comp_copy_audit.md`(컴프 turn-13/14 신규 카피)
//
// ── 등급 정책 ────────────────────────────────────────────────────────────
// **L7 은 전부 WARN-class.** FAIL 승격 금지 — 레거시/신규를 가르는 기준이 없어
// exit 1 을 내면 기존 게이트(qa-gate 7 PASS/0 FAIL)가 깨진다. `--strict` 도
// FAIL-class 만 차단하므로 L7 은 어떤 모드에서도 비차단이다(자문 채널).
//
// ── 판정 범위 ────────────────────────────────────────────────────────────
// (a) i18n/ko.json  → **키 이름 패턴**으로 제목층/캡션층을 가른다(코드 grep 불요).
// (b) content/ko/*  → **명시 슬롯 화이트리스트만**. 팩 전역 적용은 절대 금지 —
//     §4 ②가 허용하는 본문 비유("결" 697·"흐름" 328회)를 전부 오탐한다(28 보고서 §4).
//
// ── 오탐 방지 ────────────────────────────────────────────────────────────
// 한국어는 형태소 분석기 없이는 "결/축/판/장"이 합성어 안에 숨는다. 그래서 전 규칙이
// 한글 경계 lookaround `(?<![가-힣]) … (?![가-힣])` 를 쓰고, 조사 동반형만 예외로 연다.
// 실측 오탐 후보(27 §6 오탐 방지 1): 결정·결과·연결·해결·결제·결말·결혼·결심·결단·결국·결실
//                                   축하·축제·축소·축적·건축 / 문장·저장·시장·가장 / 판단·간판

/** 제목층으로 보는 마지막 키 세그먼트 토큰 (27 §6 목록 + 확장 3종). */
const L7_TITLE_SEG = /(title|cta|reveal|label|headline|eyebrow|badge|tab|chip|verb|welcome|header|signal|locked)/i;
//  ↑ 27 §6 원안: title·cta·reveal·label·headline·eyebrow·badge·tab·chip·verb·welcome
//    확장 3종(감사 표에 실린 실키를 원안이 못 잡아 추가 · 근거를 각각 명시):
//      header  ← `curious.flowHeader`(27 §3)          signal ← `personDetail.todaySignal`(27 §1-D)
//      locked  ← `signal.bars.locked` 잠금 배지(27 §2-C)
/** 제목층으로 보는 키 경로(중간 세그먼트/네임스페이스). */
const L7_TITLE_PATH = /(^|\.)(section|group|lead|breakdown)\.|^(badge|card)\./i;
//  ↑ `*.section.*`·`*.group.*`·`*.lead.*`(27 §6) + `badge.*`·`card.*`(순수 칩/역할 라벨 네임스페이스)
//    + `*.breakdown.*` ← 차트 막대 옆 keyLabel(27 §1-E `report.breakdown.up/flat/down`)
const L7_L1_L4 = /^l[1-4]$/i;                       // `signal.ladder.l1`~`l4`
/** 캡션층 = 전면 면제(제목층 판정보다 **우선**). */
const L7_CAPTION_SEG = /(hint|note|caption|aria|desc|placeholder|empty|failed|error|privacy|sub|intro|body|status)/i;
/** 상태 안내문 세그먼트(`needBirthForSignal`·`lockedMoreSignals`) = 문장이지 라벨이 아님 → 캡션 취급. */
const L7_STATE_SEG = /^(need|locked|no)[A-Z]/;

/** 키 → 'title' | 'caption' | 'other'(미판정). */
export function l7Layer(key) {
  const base = key.replace(/\[\d+\]$/, "");
  const segs = base.split(".");
  const last = segs[segs.length - 1];
  if (segs.some((s) => L7_CAPTION_SEG.test(s)) || L7_STATE_SEG.test(last)) return "caption";
  if (L7_TITLE_SEG.test(last) || L7_L1_L4.test(last) || L7_TITLE_PATH.test(base)) return "title";
  return "other";
}

/* ── 근거층 자동 분류 — **네임스페이스 단위** (brand-bible §4, 2026-07-27) ────
 * "어떤 키가 제목층인지 근거층인지는 **형제 키를 보고 판정**한다 — `badge.zodiac`
 * (삼합·육합·충·형·해)처럼 형제가 전부 정통 어휘면 그 네임스페이스는 **근거층**
 * 이므로 §4 각주 면제 대상이다. 키 하나만 보고 판정하면 세트가 깨진다."
 *
 * 실증 사례: `badge.element` = {상생, 같은 기운, 상극, 중립}. "상생" 1값만 보면
 * L7-9(오행 칩) 위반처럼 보이지만, 형제 `badge.zodiac` 이 전량 정통 어휘라
 * `badge.*` 네임스페이스 자체가 근거층이다(교정 철회 근거).
 */
/** 정통(근거층) 어휘 — §4 3층 표의 면제 대상: 오행·띠·사주·별자리·타로. */
const L7_ORTHODOX_MULTI = new RegExp([
  "상생", "상극", "비화", "삼합", "육합", "오행", "천간", "지지", "간지",
  "일주", "월주", "년주", "시주", "사주", "대운", "십성", "비겁", "식신", "상관", "편재", "정재",
  "편관", "정관", "편인", "정인", "생명수", "라이프패스",
  "양자리", "황소자리", "쌍둥이자리", "게자리", "사자자리", "처녀자리", "천칭자리", "전갈자리",
  "사수자리", "궁수자리", "염소자리", "물병자리", "물고기자리",
].join("|"));
/**
 * 단일 글자 정통 어휘는 **값 전체가 그 글자일 때만** 인정한다.
 * 부분 매치를 허용하면 일상어와 충돌해 엉뚱한 네임스페이스가 근거층으로 면제된다 —
 * 실측 오탐: `error.notFound`="찾을 수 없는 화면이에요"의 "수"(count/way),
 * `birth.weekday`(일·월·화·수·목·금·토)의 요일 약칭. 둘 다 근거층이 아니다.
 * (`element.*`="목/화/토/금/수", `badge.zodiac.*`="충/형/해"는 값 전체라 그대로 인정된다.)
 */
const L7_ORTHODOX_EXACT = new Set(["목", "화", "토", "금", "수", "충", "형", "해", "파", "원진"]);
export const l7IsOrthodox = (v) =>
  L7_ORTHODOX_EXACT.has(String(v).trim()) || L7_ORTHODOX_MULTI.test(v);
/** 네임스페이스(부모 경로) → 근거층인지. 형제 리프의 정통 어휘 점유율로 판정. */
export const L7_EVIDENCE_MIN_RATIO = 0.5;   // 형제 절반 이상이 정통 어휘면 근거층
export const L7_EVIDENCE_MIN_SIBLINGS = 3;  // 표본 3 미만은 판정하지 않는다(1값이 100%가 되는 노이즈 차단)
/**
 * leaves([key,value][]) → 근거층으로 판정된 네임스페이스 접두 Set.
 * 판정 단위는 **조부모**까지 올린다 — `badge.element` 는 자기 형제(4값 중 상생·상극
 * 2값 = 50%)로도 걸리지만, `badge.zodiac`(6/6 정통)과 함께 묶인 `badge.` 레벨에서
 * 더 분명하게 근거층으로 잡힌다. 좁은 쪽(직계 부모)이 먼저 걸리면 그대로 채택.
 */
export function l7EvidenceNamespaces(leaves) {
  const groups = new Map();
  for (const [key, value] of leaves) {
    if (typeof value !== "string" || !hasHangul(value)) continue;
    const base = key.replace(/\[\d+\]$/, "");
    const segs = base.split(".");
    // 직계 부모 + 조부모 두 레벨을 모두 집계한다.
    for (const depth of [segs.length - 1, segs.length - 2]) {
      if (depth < 1) continue;
      const ns = segs.slice(0, depth).join(".");
      if (!groups.has(ns)) groups.set(ns, { n: 0, hit: 0 });
      const g = groups.get(ns);
      g.n++; if (l7IsOrthodox(value)) g.hit++;
    }
  }
  const out = new Set();
  for (const [ns, g] of groups)
    if (g.n >= L7_EVIDENCE_MIN_SIBLINGS && g.hit / g.n >= L7_EVIDENCE_MIN_RATIO) out.add(ns);
  return out;
}
/** key 가 근거층 네임스페이스에 속하나(가장 가까운 조상부터 확인). */
export function l7InEvidenceNs(key, nsSet) {
  const segs = key.replace(/\[\d+\]$/, "").split(".");
  for (let d = segs.length - 1; d >= 1; d--) if (nsSet.has(segs.slice(0, d).join("."))) return true;
  return false;
}

/**
 * 어휘 사전 — 전부 WARN.
 *  re        : 위반 패턴(한글 경계 lookaround 필수)
 *  pass      : 값 전체에 매치되면 통과(구체 수식어·목적어 동반형)
 *  exemptKey : 키에 매치되면 통과(정통 어휘 근거층 네임스페이스)
 */
export const L7_LEXICON = [
  // ── 기술어 ──────────────────────────────────────────────────────────
  { id: "resolution", re: /해상도|레졸루션/,
    why: "기술 용어(디스플레이 해상도) — 3초 테스트 불통과 (27 §6 L7-1)" },
  { id: "tech-term", re: /(?<![가-힣])(인덱스|파라미터|밴드)(?![가-힣])/,
    why: "내부 기술어 노출 (27 §6 L7-13)" },
  { id: "axis",
    // "5축"·"다섯 축"·단독 "축". 축하·축제·축소·축적·건축·축의금·가축은 전부 경계로 배제
    // (뒤 글자가 조사 목록 밖의 한글이면 lookahead 가 막는다).
    re: /(?<![가-힣])(\d+|다섯|오|세|네)\s*축(이|을|은|는|의|에서|으로)?(?![가-힣])|(?<![가-힣])축(이|을|은|는|의)?(?![가-힣])/,
    why: "'축(axis)'은 분석·차트 용어 — 제목층 금지 (27 §6 L7-2 · 28 §4-2 D5)" },
  // ── §4 가 직접 지목한 비유 ──────────────────────────────────────────
  { id: "gyeol",
    // "결" 단독 어절 | "결"+조사/서술격. 결정·결과·연결·해결·결제·결말·결혼·결심·결단·결국·결실은
    // 앞/뒤 한글 경계로 전부 배제된다(2번째 분기의 조사 목록에 정·과·말·혼·심·단·국·실·제 없음).
    re: /(?<![가-힣])결(?![가-힣])|(?<![가-힣])결(이|을|로|의|은|는|이에요|이예요|이야|입니다|이었어요|이네요)(?![가-힣])/,
    why: "'결' 단독 비유 — §4 가 직접 지목 (27 §6 L7-3 · 28 §4-2 D2)" },
  { id: "worldview", re: /(공명|숲의\s*날|나무의\s*기운|물결|파도|여백|템포|(?<![가-힣])숲(?![가-힣]))/,
    why: "§4 가 직접 지목한 세계관 비유 — **선제 등록**(현재 사용 0 · 재발 방지) (27 §6 L7-11 · 28 §4-2 D7)" },
  { id: "abstract-day", re: /(조율|사색|성찰|관조|정적|균형)의\s*날/,
    why: "'~의 날' + 추상명사 — 무엇을 하면 좋은 날인지 라벨만으로 안 잡힘 (28 §4-2 D10) · 선제 등록" },
  // ── 신호 어휘 과용 ──────────────────────────────────────────────────
  { id: "flow", re: /흐름/,
    pass: /(시간대별|컨디션|지난\s*\d+\s*일|이번\s*[주달]|다가오는\s*\d+\s*일|오행|점수)/,
    why: "'흐름' — 구체 수식어 없이 제목층 사용 (27 §6 L7-4)" },
  { id: "signal-word", re: /신호/, pass: /시그널/,
    why: "'신호' — 무엇의 신호인지 화면에 없음(알림·통신으로 오독) (27 §6 L7-5)" },
  { id: "branch", re: /갈래/,
    why: "'갈래' — 추상 수식 (27 §6 L7-6)" },
  { id: "temperature", re: /온도/,
    pass: /(둘\s*사이|사이의?|우리)\s*온도|\{[^}]*\}(님)?의\s*온도|매너\s*온도/,
    why: "'온도' — 주어(누구의) 없는 단독 사용 (27 §6 L7-7)" },
  { id: "energy", re: /기운/, exemptKey: /(saju|element|wheel|zodiac|summon)/i,
    why: "'기운' — 오행 근거층(saju·element·wheel) 밖의 제목 사용 (27 §6 L7-8)" },
  { id: "ohaeng-chip", re: /(?<![가-힣])(상생|동기)(?![가-힣])|(상생|동기)의\s*날/,
    why: "오행 용어(相生·同氣)가 칩·배지 라벨로 노출 — 일상어로 뜻이 **틀리게** 읽힘(동기=motivation) (27 §6 L7-9)" },
  { id: "summon", re: /소환/, pass: /(친구|사람|멤버)[^\s]*\s*소환|안\s*온/,
    why: "'소환' — 목적어 없는 게임·밈 어휘 (27 §6 L7-10)" },
  { id: "numerology-term", re: /(?<![가-힣])(생명수|수리)(?![가-힣])|성명\s*수리/,
    why: "'생명수'·'수리(數理)' — §4 각주 면제 목록 밖 전문어·동음이의(수리=修理) (27 §6 L7-12)" },
  // ── 컴프(turn-13/14) 신규 카피 계열 ─────────────────────────────────
  //    ⚠️ 아래 4종은 **i18n·content 에 아직 없다**(30 보고서 §4 실측: 코드 미존재 [컴프]).
  //       DW-2R 등 신규 집필이 컴프 카피를 그대로 옮겨 적는 것을 막기 위한 **미래 집필 차단용 선제 등록**이다.
  //    (조사 동반형까지 열되 목록 밖 한글이 뒤따르면 배제 — 판단·간판·마지막·문장·저장·시장은 불검출)
  { id: "comp-pan", re: /(?<![가-힣])(이|오늘|우리|어제|그|드문|한)\s*판(이|을|은|는|에|에서|도)?(?![가-힣])|(?<![가-힣])판\s*(닫기|저장|열기)(?![가-힣])/,
    why: "'판' — 지시대상 불명(모임? 게임 회차?) · 컴프 14a/14d/14e/14f (30 §2)" },
  { id: "comp-mak", re: /(?<![가-힣])\d\s*막(이|을|은|는|에|에서)?(?![가-힣])/,
    why: "'막(幕)' — 연극 은유 진행 단계 · 컴프 14a (30 §2)" },
  { id: "comp-deck", re: /(?<![가-힣])덱(이|을|은|는|의|에|에서)?(?![가-힣])/,
    why: "'덱' — 카드게임 전문어 · 컴프 13c (30 §2)" },
  { id: "comp-jang", re: /(?<![가-힣])[가-힣]+[던은른]\s*장(이|을|은|는|도)?(?![가-힣])/,
    why: "'장' — 章인지 카드 한 장인지 모호 · 컴프 14e (30 §2)" },
];

/**
 * 키 단위 하드 화이트리스트 — 컴프/브랜드 승인으로 예외 확정된 제목.
 * 추가 시 반드시 승인 근거를 주석으로 남긴다(무근거 예외 금지).
 */
export const L7_KEY_ALLOW = new Set([
  // 28 §4-2 D4: 라이브 컴프 3c 정식 시안으로 승인된 카피("오늘의 온도").
  "signal.dateTemp.title",
]);

/** content 팩 제목 슬롯 화이트리스트 (28 §4-1 실측 · 코드가 SSOT). */
export const L7_CONTENT_SLOTS = [
  { file: "scenario.json", label: "*.place[].chip",
    pick: (d) => Object.entries(d || {}).flatMap(([k, v]) =>
      (Array.isArray(v?.place) ? v.place : []).map((p, i) => [`${k}.place[${i}].chip`, p?.chip])) },
  { file: "scenario.json", label: "friend.trait[] 첫 문장",
    // `web/app.js splitTitleBody` 가 첫 문장을 카드 **제목 슬롯**으로 승격시킨다 → 첫 문장만 제목층.
    pick: (d) => (Array.isArray(d?.friend?.trait) ? d.friend.trait : [])
      .map((s, i) => [`friend.trait[${i}]#1`, String(s ?? "").split(/(?<=[.!?])\s+/)[0]]) },
  { file: "numerology.json", label: "personalDay.*.label",
    pick: (d) => Object.entries(d?.personalDay || {}).map(([n, v]) => [`personalDay.${n}.label`, v?.label]) },
  { file: "scenario.json", label: "work.ment[].copy",
    // 3b(회사)는 컴프가 **행 콜아웃**이라 이 값이 화면에 그대로 뜬다(2026-07-29 표시 승격).
    // ★규칙: **표시 슬롯이 바뀌면 그 커밋에 린트 슬롯 등재가 같이 들어가야 한다.**
    //   등재를 빠뜨리면 "위반 0" 이 아니라 **검사 자체가 안 돈 것**인데 수치는 똑같이 불변으로 보인다.
    pick: (d) => (Array.isArray(d?.work?.ment) ? d.work.ment : [])
      .map((c, i) => [`work.ment[${i}].copy`, c?.copy]) },
  // ★DW-2R R1(2026-08-09) — L1 히어로는 **h1 제목층**이라 L7 대상이다.
  //   `reason.*` 계열은 **캡션층**이라 여기 등재하지 않는다(3층 모델 · 등재 안 한 것도 결정이다).
  //   ⚠️ 등재를 빠뜨리면 "위반 0"이 아니라 **검사 자체가 안 돈 것**인데 수치는 똑같이 불변으로 보인다
  //      — 이 웨이브 첫 사고(`golden 82/54 불변`)가 정확히 그 형태였다.
  { file: "lead.json", label: "hero.*[].text (h1 제목층)",
    pick: (d) => Object.entries(d?.hero || {}).flatMap(([eng, arr]) =>
      (Array.isArray(arr) ? arr : []).map((c, i) => [`hero.${eng}[${i}]`, c?.text])) },
  { file: "report.json", label: "weekAction.*[]",
    // 6h/1e "이번 주 행동" 콜아웃 본문 = 굵은 한 줄 행동 라벨(컴프 "먼저 안부 묻기") → 제목층.
    // 본문 문단이 아니라 라벨이므로 §4 ② 본문 비유 허용층이 아니다.
    pick: (d) => Object.entries(d?.weekAction || {}).flatMap(([band, arr]) =>
      (Array.isArray(arr) ? arr : []).map((s, i) => [`weekAction.${band}[${i}]`, s])) },
];

/* ── L8 공명 프레임 (D-5) ─────────────────────────────────────────────────
 * SSOT: `.Lumi_doc/lumi-ritual-design-v1.md` §L4 "★프레임 계약 — 적중이 아니라 공명"
 *       (v1.4 동결 · D-5 승인) + 어휘 개정(2026-07-28 · 어휘 감사 RC2 결정).
 *
 * 계약의 본질은 **적중을 묻지 않는다**이지 특정 단어가 아니다:
 *   허용 축 = 기억·공명 (생각났다 · 남았다 · 자주 공명한)
 *   금지 축 = 사실·적중 (맞았다 · 있었다 · N% 맞힘)
 *
 * ★함정(이 린트의 존재 이유): **"오늘 이런 순간 있었나요?"** 류는 직관적이라
 * 3초 테스트는 통과하지만 **발생 여부 = 적중 확인**이라 D-5 위반이다. L7(직관성)만
 * 있으면 오히려 이 함정으로 유도된다 — 두 린트는 서로를 견제한다.
 *
 * 전부 WARN-class(L7 과 동일 정책 — FAIL 승격 시 레거시 게이트 파괴).
 * DW-2R R0 "린트 3종 무장(발동률·%금지·거짓 인과)" 중 **%금지 슬롯**을 이 규칙이 채운다.
 */
const SPLIT_LINES = new RegExp("\r?\n");
export const L8_LEXICON = [
  { id: "hit-rate",
    // "73% 맞았습니다"·"적중률 68%"·"정확도 90%" — 서수·빈도 어휘로 대체해야 한다.
    re: /(적중률|정확도|맞[힌힘춘]\s*확률|명중률)|(\d+\s*%\s*(맞|적중|정확))|((맞았|적중)\S*\s*\d+\s*%)/,
    why: "적중률 % 표기 — 거울이 예언자가 된다(D-5). 서수·빈도 어휘로(\"자주 공명한 엔진\")" },
  { id: "hit-question",
    // "맞았나요?"·"맞혔나요?" — 회수 질문의 적중 프레임.
    re: /(맞았|맞혔|적중했)(나요|어요|습니까|니)\s*\?*/,
    why: "적중 확인형 질문 — D-5 금지 축(사실·적중). 허용 축은 기억·공명(\"생각났나요?\")" },
  { id: "occurrence-question",
    // ★함정: 발생 여부 확인. "이런 순간 있었나요?"·"그런 일 있었어요?"·"실제로 그랬나요?"
    re: /((순간|일|적|경우|상황)\s*(이|가)?\s*있었(나요|어요|습니까))|(실제로\s*(그랬|맞았|일어났))|(그런\s*일\s*있었)/,
    why: "발생 확인형 질문 = 적중 확인(D-5 위반) — 직관적이라 더 위험하다. \"생각났나요?\"(기억)로" },
];
/** 값 하나를 L8 사전에 건다. 회수·회고 질문이 사는 표면만 대상(전면 스캔은 오탐). */
export function l8Scan(value) {
  const out = [];
  if (typeof value !== "string" || !hasHangul(value)) return out;
  for (const e of L8_LEXICON) {
    const m = value.match(e.re);
    if (m) out.push({ id: e.id, why: e.why, hit: m[0].trim() });
  }
  return out;
}

/** 값 하나를 사전에 걸어 위반 목록을 만든다. */
function l7Scan(key, value) {
  const out = [];
  if (typeof value !== "string" || !hasHangul(value)) return out;
  if (L7_KEY_ALLOW.has(key.replace(/\[\d+\].*$/, ""))) return out;
  for (const e of L7_LEXICON) {
    const m = value.match(e.re);
    if (!m) continue;
    if (e.pass && e.pass.test(value)) continue;
    if (e.exemptKey && e.exemptKey.test(key)) continue;
    out.push({ id: e.id, hit: m[0], why: e.why });
  }
  return out;
}

/** JSON 트리 → [key, value] 리프(배열은 요소 단위 · 27 §6 오탐 방지 3). */
function flatLeaves(node, path, acc) {
  if (Array.isArray(node)) { node.forEach((v, i) => flatLeaves(v, `${path}[${i}]`, acc)); return; }
  if (node && typeof node === "object") { for (const [k, v] of Object.entries(node)) flatLeaves(v, path ? `${path}.${k}` : k, acc); return; }
  acc.push([path, node]);
}

/**
 * ★**키 토큰 문법은 여기 한 자리에만 있다** — 다른 파일이 **베끼지 않게** export 한다
 *   (`0150`: 사본이 원본보다 낡았다 · `narrow-grammar` 면제도 이 한 자리에만 있어야 한다).
 * 여는 따옴표 뒤 점표기 토큰 — 닫는 따옴표를 요구하지 않아 `t(\`signal.tag.${x}\`)` 의
 * 동적 접두("signal.tag.")까지 잡는다. 느슨한 쪽 = 거짓 orphan 을 만들지 않는 안전한 방향.
 */
export const SOURCE_TOKEN_RE = /['"`]([A-Za-z][\w]*(?:\.[\w]+)*\.?)/g;
/** 소스 한 덩이에서 키 토큰을 모아 집합에 넣는다(호출부가 **자기 창**을 정할 수 있게). */
export function addSourceTokens(set, src) {
  for (const m of src.matchAll(SOURCE_TOKEN_RE)) set.add(m[1]);
  return set;
}

/** web/·public/ 소스의 따옴표 토큰 수집 → i18n 키 사용 여부(orphan) 판정. */
export function collectSourceTokens(root) {
  const toks = new Set();
  const walk = (dir) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir)) {
      if (e === "node_modules" || e === ".git") continue;
      const p = join(dir, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(m?jsx?|html)$/.test(e)) addSourceTokens(toks, readFileSync(p, "utf8"));
    }
  };
  walk(join(root, "web")); walk(join(root, "public"));
  return toks;
}
export const l7IsUsed = (toks, key) => {
  if (toks.has(key)) return true;
  const p = key.split(".");
  for (let i = 1; i < p.length; i++) if (toks.has(`${p.slice(0, i).join(".")}.`)) return true;
  return false;
};

// ---- `_v2` 판단 칸 팩 — 셀 규칙만 (감독 `0315 §12-1` · 2026-09-29) ------------
// ★`content/<locale>/_v2/*.json` 은 **판단 한 칸 = 문구 한 줄**(09장 §2 「문구 키」 · 결정론 조회)이다 —
//   같은 자리에서 돌아가며 뽑히는 **풀이 아니다**. ⇒ 풀 규칙(L2~L5)은 잴 대상이 없다
//   (키 식구를 묶어 풀을 만들면 **묶는 방식**을 잰 수가 나온다 — 0315 모의 221 풀 중 5셀 미만 205).
//   ⇒ **셀 하나로 판정되는 규칙만** 건다 · 걸지 않는 규칙은 출력에 **이름으로** 적는다(조용한 생략 0).
// ★채널은 따로 두지 않는다 — `_v2` 위반은 **기존 findings** 에 그대로 들어간다(「_v2 는 빨개도 된다」는 두 번째 기준 0).
// ★위치는 **실제 파일 줄 + 키 이름**(`ko/_v2/tarot.json:32 tarot.empress.rev.core`) — 모의가 찍은 줄은 파일 줄이 아니었다.
// ⚠️모르면 터진다: 값이 문자열이 아닌 칸 · 키 줄을 정확히 한 줄로 못 찾는 칸 · JSON 파싱 실패 → 예외.
export const V2_DIR_NAME = "_v2";
/** `_v2` 에 거는 셀 규칙(이름은 출력에 그대로 찍힌다). */
export const V2_CELL_RULES = Object.freeze([
  `L1 hard ${BLACKLIST_HARD.length}종(셀마다)`,
  `L1 반복형 ${BLACKLIST_REPEAT.length}종(파일당 합)`,
  "L6 스키마(오브젝트 셀만 — _v2 는 문자열 칸뿐이라 대상 0)",
  `L8 공명 ${L8_LEXICON.length}종(셀마다)`,
  "L7(제목층 키만)",
]);
/** `_v2` 에 **안** 거는 풀 규칙. */
export const V2_POOL_RULES_OFF = Object.freeze(["L2", "L3", "L4", "L5"]);

/** `_v2` 파일 하나 → [{key, value, line}] (실제 파일 줄 · 1-based). 모르면 던진다. */
export function v2Cells(file, rawText) {
  let data;
  try { data = JSON.parse(rawText); } catch (e) { throw new Error(`golden _v2: ${file} JSON 파싱 실패 — ${e.message}`); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`golden _v2: ${file} 가 평평한 객체가 아니다`);
  const lines = rawText.split(SPLIT_LINES);
  const out = [];
  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== "string") throw new Error(`golden _v2: ${file} ${key} 값이 문자열이 아니다(${typeof value}) — 판단 칸 한 줄 전제가 깨졌다`);
    const head = `${JSON.stringify(key)}:`;
    const at = [];
    lines.forEach((l, i) => { if (l.trim().startsWith(head)) at.push(i + 1); });
    if (at.length !== 1) throw new Error(`golden _v2: ${file} ${key} 키 줄이 ${at.length} 개다(정확히 1 이어야 위치를 찍는다)`);
    out.push({ key, value, line: at[0] });
  }
  return out;
}

// ---- 린트 본체 ----------------------------------------------------------
const pct = (r) => `${(r * 100).toFixed(0)}%`;
const clip = (s, n = 44) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function runGoldenLint({ locale = "ko", only = null, dir: dirOverride = null, i18n = undefined } = {}) {
  const dir = dirOverride || join(ROOT, "content", locale);
  const findings = { L1: [], L2: [], L3: [], L4: [], L5: [], L6: [], L7: [], L8: [] };
  const stats = { files: 0, pools: 0, cells: 0, taggedCells: 0, objectCells: 0, skippedSmallPools: 0 };
  const l7 = { title: 0, caption: 0, other: 0, evidence: 0, contentSlots: 0,
               orphans: [], unclassified: [], evidenceNs: [], i18nFile: null };
  // `_v2` 판단 칸 팩 — 셀 규칙만(`0315 §12-1`). skipped = 안 본 사유(출력에 찍는다 · 조용한 0 금지).
  const v2 = { dir: join(dir, V2_DIR_NAME), files: 0, keys: 0, cells: 0, title: 0, skipped: null, perFile: {}, hardCells: {} };
  if (!existsSync(dir)) return { findings, stats, l7, v2: { ...v2, skipped: "content 디렉터리 없음" }, locale, missing: true };

  const files = readdirSync(dir)
    .filter((f) => /\.json$/.test(f) && !f.startsWith("_"))
    .filter((f) => !only || f === only);

  // ★"모르면 터진다" — `only` 가 아무것도 안 고르면 **예외**다. 조용히 0 파일을 스캔하면
  //   전 축이 `✓ 0 FAIL` 을 찍고 exit 0 이 되어 **"위반 없음"과 구별되지 않는다.**
  //   실측 사고(2026-08-10): `--file=content/ko/lead.json` → `content/ko/content/ko/lead.json`
  //   → `0 파일 · 0 셀` 스캔 · 전 축 ✓ · exit 0. `--file` 은 **경로가 아니라 파일명**을 받는다.
  if (only && !files.length) {
    const avail = readdirSync(dir).filter((f) => /\.json$/.test(f) && !f.startsWith("_"));
    throw new Error(
      `--file=${only} 가 ${dir} 에서 하나도 안 잡혔다. 경로가 아니라 파일명이다(예: --file=lead.json). `
      + `가능: ${avail.join(", ")}`,
    );
  }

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
    // -- L8 공명 프레임 (D-5) — 팩 전량 라인 스캔 --------------------------
    rawText.split(SPLIT_LINES).forEach((line, i) => {
      for (const v of l8Scan(line))
        findings.L8.push({ sev: "WARN", where: `${locale}/${file}:${i + 1}`, id: v.id,
          text: v.hit, why: v.why });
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

  // ── `_v2` 판단 칸 — 셀 규칙만 (`0315 §12-1`) ─────────────────────────────
  //    위 파일 루프는 `readdirSync(dir)` 의 **최상위 .json** 만 본다 ⇒ `_v2/` 디렉터리는 원리적으로 안 들어온다.
  //    그래서 여기서 **따로 걷는다**(넓힘 전 = 451 셀 무관측).
  if (only) v2.skipped = `--file=${only} 지정(콘텐츠 팩 한 파일만)`;
  else if (!existsSync(v2.dir)) {
    // ★모르면 터진다: ko 정본에는 `_v2` 가 있어야 한다 — 없으면 경로가 틀린 것이지 「위반 0」이 아니다.
    if (!dirOverride && locale === "ko") throw new Error(`golden _v2: ${v2.dir} 가 없다(ko 정본에는 있어야 한다)`);
    v2.skipped = `${locale}/${V2_DIR_NAME} 없음`;
  } else {
    const v2files = readdirSync(v2.dir).filter((f) => f.endsWith(".json")).sort();
    if (!v2files.length) throw new Error(`golden _v2: ${v2.dir} 에 .json 이 0 개다`);
    for (const file of v2files) {
      const cells = v2Cells(file, readFileSync(join(v2.dir, file), "utf8"));
      v2.files++;
      v2.keys += cells.length;
      let hangul = 0;
      const rep = new Map(BLACKLIST_REPEAT.map((r) => [r.id, 0]));
      for (const { key, value, line } of cells) {
        if (!hasHangul(value)) continue;
        hangul++;
        const where = `${locale}/${V2_DIR_NAME}/${file}:${line} ${key}`;
        for (const r of BLACKLIST_HARD) {
          const m = value.match(r.re);
          if (m) {
            findings.L1.push({ sev: "FAIL", where, id: r.id, text: m[0], why: r.why });
            v2.hardCells[r.id] = (v2.hardCells[r.id] || 0) + 1;
          }
        }
        for (const r of BLACKLIST_REPEAT) rep.set(r.id, rep.get(r.id) + (value.match(r.re) || []).length);
        for (const v of l8Scan(value))
          findings.L8.push({ sev: "WARN", where, id: v.id, text: v.hit, why: v.why });
        if (l7Layer(key) === "title") {
          v2.title++;
          for (const v of l7Scan(key, value))
            findings.L7.push({ sev: "WARN", where, id: v.id, text: value, why: `${v.why} ⟨"${v.hit}"⟩ · _v2 제목층 키` });
        }
      }
      for (const r of BLACKLIST_REPEAT) {
        const n = rep.get(r.id);
        if (n >= r.min)
          findings.L1.push({ sev: "WARN", where: `${locale}/${V2_DIR_NAME}/${file}`, id: r.id, text: `×${n}`, why: r.why });
      }
      v2.cells += hangul;
      v2.perFile[file] = { keys: cells.length, cells: hangul };
    }
  }

  // ── L7-a content 제목 슬롯 (화이트리스트 한정) ──────────────────────────
  // ★출력에 **셀 수와 슬롯 정의 수를 함께** 찍는다(2026-07-29): 셀 수만 보면
  //   "등재했는데 대상 셀이 0" 과 "애초에 등재를 안 함" 이 수치상 구별되지 않는다.
  //   실제로 work.ment[].copy 미등재를 "위반 0" 으로 오독한 적이 있다.
  for (const slot of L7_CONTENT_SLOTS) {
    if (only && slot.file !== only) continue;
    const p = join(dir, slot.file);
    if (!existsSync(p)) continue;
    let data; try { data = JSON.parse(readFileSync(p, "utf8")); } catch { continue; }
    for (const [path, value] of slot.pick(data)) {
      if (typeof value !== "string" || !hasHangul(value)) continue;
      l7.contentSlots++;
      for (const v of l7Scan(path, value))
        findings.L7.push({ sev: "WARN", where: `${locale}/${slot.file}:${path}`, id: v.id,
          text: value, why: `${v.why} ⟨"${v.hit}"⟩ · 슬롯 ${slot.label}` });
    }
  }

  // ── L7-b i18n 제목 층 (키 이름 패턴) ───────────────────────────────────
  //    기본은 repo 의 i18n/<locale>.json (ko 전용 — 사전이 한국어 형태소 전제).
  //    i18n: false 로 끄고, 경로 문자열로 픽스처를 주입한다(셀프테스트).
  // `--file=<pack>` 은 **콘텐츠 팩** 범위를 좁히는 플래그다. 여기에 i18n 스캔까지 끌려
  // 생략되면 파일 단위 실행에서 L7 이 조용히 0건이 되어 "위반 없음"으로 오독된다
  // (qa-verifier F5 INFO). `only` 는 위 L7-a 슬롯 루프에서만 필터로 쓰고, i18n 스캔은
  // 로케일 기준으로 항상 돈다. dirOverride(픽스처 주입)일 때만 기본 경로를 끈다.
  const defaultI18n = !dirOverride && locale === "ko" ? join(ROOT, "i18n", `${locale}.json`) : null;
  const i18nPath = i18n === undefined ? defaultI18n : (i18n || null);
  if (i18nPath && existsSync(i18nPath)) {
    l7.i18nFile = i18nPath;
    let data; try { data = JSON.parse(readFileSync(i18nPath, "utf8")); } catch { data = null; }
    if (data) {
      const leaves = []; flatLeaves(data, "", leaves);
      // orphan 필터는 **기본 경로(repo i18n)** 일 때만 — 픽스처엔 web/ 참조가 없어 전부 orphan 이 된다.
      const toks = i18nPath === defaultI18n ? collectSourceTokens(ROOT) : null;
      // 근거층 네임스페이스(형제 키 정통 어휘 비율) — brand-bible §4 "층 판정 = 네임스페이스 단위".
      const evidenceNs = l7EvidenceNamespaces(leaves);
      l7.evidenceNs = [...evidenceNs];
      for (const [key, value] of leaves) {
        // L8 은 **층 무관** — 적중 프레임은 제목이든 캡션이든 금지다(D-5).
        for (const v of l8Scan(value))
          findings.L8.push({ sev: "WARN", where: `i18n/${locale}.json:${key}`, id: v.id,
            text: v.hit, why: v.why });
        const layer = l7Layer(key);
        if (layer === "title" && l7InEvidenceNs(key, evidenceNs)) {
          // 형제가 정통 어휘인 네임스페이스 = 근거층 → §4 각주 면제. 침묵하지 않고 계수는 남긴다.
          l7.evidence++;
          continue;
        }
        l7[layer]++;
        if (layer === "other") {
          // ★UNCLASSIFIED 채널 — 미판정 키를 조용히 통과시키지 않는다.
          //   침묵은 신규 키가 감사망을 빠져나가게 한다(`curious.peopleEntry` 실례:
          //   PersonCard 액션 라벨인데 세그먼트 사전에 'peopleEntry' 가 없어 미탐).
          //   차단은 하지 않는다(FAIL 승격 금지) — 리포트 + 세그먼트 사전 등록 요구까지.
          //   비유어를 실제로 담은 미분류 키만 올린다(전체 456키 나열은 노이즈).
          const hits = l7Scan(key, value);
          if (hits.length && (!toks || l7IsUsed(toks, key.replace(/\[\d+\]$/, ""))))
            l7.unclassified.push({ sev: "WARN", where: `i18n/${locale}.json:${key}`, id: hits[0].id,
              text: value, why: `미분류 키에 비유어 ⟨"${hits[0].hit}"⟩ — 제목층이면 세그먼트 사전 등록 필요` });
          continue;
        }
        if (layer !== "title") continue;
        const hits = l7Scan(key, value);
        if (!hits.length) continue;
        const baseKey = key.replace(/\[\d+\]$/, "");
        const orphan = toks ? !l7IsUsed(toks, baseKey) : false;
        for (const v of hits) {
          const row = { sev: "WARN", where: `i18n/${locale}.json:${key}`, id: v.id,
            text: value, why: `${v.why} ⟨"${v.hit}"⟩` };
          // orphan(렌더 사용처 0)은 별도 채널 — WARN 카운트를 부풀리지 않는다(27 §6 오탐 방지 2).
          if (orphan) l7.orphans.push(row); else findings.L7.push(row);
        }
      }
    }
  }
  return { findings, stats, l7, v2, locale, missing: false };
}

/**
 * L1 hard 규칙 중 이 글자에 서는 id 목록(셀프테스트·측정 도구용 · 정규식을 베끼지 않고 이 자를 부른다).
 * ★한 줄 문자열만 받는다 — 줄 나누기는 부르는 쪽 몫(`runGoldenLint` 는 v1 을 줄 단위 · `_v2` 를 셀 단위로 본다).
 */
export function l1HardIds(text) {
  if (typeof text !== "string") throw new Error(`golden l1HardIds: 문자열이 아니다(${typeof text})`);
  return BLACKLIST_HARD.filter((r) => r.re.test(text)).map((r) => r.id);
}

/** `_v2` 출력 줄(CLI · 셀프테스트가 같은 글자를 본다). */
export function v2ReportLines(v2) {
  const at = `${V2_DIR_NAME}`;
  if (v2.skipped) return [`${at} — 안 봄: ${v2.skipped}`];
  const files = Object.entries(v2.perFile).map(([f, g]) => `${f} ${g.cells}`).join(" · ");
  return [
    `${at} 판단 칸(셀 규칙만 · 0315 §12-1): 파일 ${v2.files} · 셀 ${v2.cells} / ${v2.keys}(한글 셀 / 키) — ${files}`,
    `  · 건 셀 규칙: ${V2_CELL_RULES.join(" · ")}`,
    // ★커버리지 절대수(`0319 §6 1`) — 규칙마다 적중 셀 / 한글 셀 · 0 도 찍는다(「안 봄」과 「0」을 가른다).
    `  · L1 hard 적중 셀: ${BLACKLIST_HARD.map((r) => `${r.id} ${v2.hardCells?.[r.id] || 0}/${v2.cells}`).join(" · ")}`,
    `  · 풀 규칙 ${V2_POOL_RULES_OFF[0]}~${V2_POOL_RULES_OFF[V2_POOL_RULES_OFF.length - 1]} 미적용(${at} = 판단 칸 한 줄 · 판단 칸 ≠ 회전 풀) · 파일 ${v2.files} · 셀 ${v2.keys}`,
    `  · ⚠️L7 맹점 ①: ${at} L7 제목층 ${v2.title} 셀` + (v2.title ? "" : ` — 이 규칙은 ${at} 를 사실상 안 본다`),
    "  · ⚠️L7 맹점 ②: L7 은 사전 낱말만 본다 — 문장 비유(N3 「열린 쪽」·N4 「내 손이」 꼴)는 원리적으로 못 본다 · 그 축 = director 걷기의 3초 칸",
    `  · 위치 = <locale>/${at}/<파일>:<실제 줄> <키>`,
  ];
}

/**
 * ★qa 게이트 `golden lint` 요약 줄에 붙는 `_v2` 절대수 조각(`0317 §3 9` · `§6 3`).
 *   사람이 보는 줄은 qa 한 줄이다 — CLI 출력에만 찍으면 「안 봤다」와 「0」이 게이트에서 안 갈린다.
 *   잠금 = `tools/measure/0317-golden-v2-line.test.mjs`(수는 팩을 **따로** 세어 댄다 · `_v2` 스캔을 끄면 운다).
 */
export function v2GateSuffix(v2) {
  if (v2.skipped) return `${V2_DIR_NAME} 안 봄: ${v2.skipped}`;
  return `${V2_DIR_NAME} ${v2.files}파일/${v2.cells}셀 · 풀 규칙 미적용 · L7 제목층 ${v2.title}`;
}

export function summarize(res) {
  const all = Object.values(res.findings).flat();
  return {
    fail: all.filter((f) => f.sev === "FAIL").length,
    warn: all.filter((f) => f.sev === "WARN").length,
    byLint: Object.fromEntries(Object.entries(res.findings).map(([k, v]) => [k, v.length])),
  };
}

// ---- L7-body — 같은 사전, 넓힌 창 (지시 0160 조건 2) ---------------------
// ★**새 사전을 만들지 않는다.** `L7_LEXICON` 을 그대로 쓰고 **대상 층만** 넓힌다.
//   L7 본체가 보는 창 = i18n 제목층 키 + `L7_CONTENT_SLOTS` 등재 슬롯(실측 234 + 95).
//   이 함수가 보는 창 = **content/<locale>/*.json 전 리프 + i18n 전 리프**.
//   ⇒ 「1 WARN」이 "비유가 없다"가 아니라 "제목만 봤다"였음을 수로 가른다(규율 ㉞).
//
// ⛔**게이트가 아니다.** `runGoldenLint` 의 findings 에 한 줄도 넣지 않는다 —
//   `qa-gate` 행 수는 그대로고, 이 경로는 언제나 exit 0 이다(리포트 채널).
export function runBodyLint({ locale = "ko" } = {}) {
  const dir = join(ROOT, "content", locale);
  const rows = [];            // {file, key, id, hit, text, window}
  const perFile = new Map();  // file → {cells, hitCells}
  const bump = (f, hit) => {
    const g = perFile.get(f) || { cells: 0, hitCells: 0 };
    g.cells++; if (hit) g.hitCells++; perFile.set(f, g);
  };
  // 이미 L7 본체가 판정하는 슬롯 경로 — 「새로 보이게 된 것」을 가르기 위해 표시만 한다.
  const slotPaths = new Set();
  for (const slot of L7_CONTENT_SLOTS) {
    const p = join(dir, slot.file);
    if (!existsSync(p)) continue;
    let data; try { data = JSON.parse(readFileSync(p, "utf8")); } catch { continue; }
    for (const [path] of slot.pick(data)) slotPaths.add(`${slot.file}:${path}`);
  }

  const files = existsSync(dir)
    ? readdirSync(dir).filter((f) => /\.json$/.test(f) && !f.startsWith("_")).sort()
    : [];
  for (const f of files) {
    let data; try { data = JSON.parse(readFileSync(join(dir, f), "utf8")); } catch { continue; }
    const leaves = []; flatLeaves(data, "", leaves);
    for (const [key, value] of leaves) {
      if (typeof value !== "string" || !hasHangul(value)) continue;
      const hits = l7Scan(key, value);
      bump(`content/${locale}/${f}`, hits.length > 0);
      const seen = slotPaths.has(`${f}:${key}`);
      for (const v of hits)
        rows.push({ file: `content/${locale}/${f}`, key, id: v.id, hit: v.hit.trim(),
                    text: value, window: seen ? "L7-기존" : "신규" });
    }
  }

  // i18n — 전 층(제목층은 L7 본체가 이미 본다 → window 표시로 가른다).
  const i18nPath = join(ROOT, "i18n", `${locale}.json`);
  if (existsSync(i18nPath)) {
    let data; try { data = JSON.parse(readFileSync(i18nPath, "utf8")); } catch { data = null; }
    if (data) {
      const leaves = []; flatLeaves(data, "", leaves);
      const evidenceNs = l7EvidenceNamespaces(leaves);
      for (const [key, value] of leaves) {
        if (typeof value !== "string" || !hasHangul(value)) continue;
        const hits = l7Scan(key, value);
        bump(`i18n/${locale}.json`, hits.length > 0);
        const layer = l7Layer(key);
        const seen = layer === "title" && !l7InEvidenceNs(key, evidenceNs);
        for (const v of hits)
          rows.push({ file: `i18n/${locale}.json`, key, id: v.id, hit: v.hit.trim(),
                      text: value, window: seen ? "L7-기존" : `신규(${layer})` });
      }
    }
  }

  const hitCells = new Set(rows.map((r) => `${r.file}:${r.key}`)).size;
  const cells = [...perFile.values()].reduce((a, g) => a + g.cells, 0);
  const vocab = new Map();
  for (const r of rows) vocab.set(r.hit, (vocab.get(r.hit) || 0) + 1);
  const top = [...vocab.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { locale, rows, cells, hitCells, perFile, top,
           newCells: new Set(rows.filter((r) => r.window !== "L7-기존").map((r) => `${r.file}:${r.key}`)).size };
}

// ---- CLI ----------------------------------------------------------------
if (isMain(import.meta.url)) {
  const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split("=").slice(1).join("=");
  const locale = arg("locale", "ko");
  const only = arg("file", "") || null;
  const STRICT = process.argv.includes("--strict");
  const LIMIT = +arg("limit", "12");

  // ── --body: L7 사전 그대로 · 창만 본문까지 (리포트 전용 · 항상 exit 0) ──
  if (process.argv.includes("--body")) {
    const b = runBodyLint({ locale });
    if (process.argv.includes("--json")) {
      console.log(JSON.stringify({ ...b, perFile: Object.fromEntries(b.perFile), rows: b.rows }, null, 2));
    } else {
      console.log(`L7-body — 같은 사전(L7_LEXICON ${L7_LEXICON.length}종) · 창만 본문까지 · locale=${b.locale}`);
      console.log(`대상: content/${b.locale}/*.json + i18n/${b.locale}.json 의 **한글 리프 전량** ${b.cells}셀`);
      console.log(`  (L7 본체의 창 = i18n 제목층 키 + 등재 슬롯 ${L7_CONTENT_SLOTS.length}종 뿐)`);
      console.log("─".repeat(64));
      console.log(`★비유어가 든 셀 ${b.hitCells} — 그중 L7 창 밖(새로 보인 것) ${b.newCells}`);
      console.log(`   적중 ${b.rows.length}건(한 셀에 여러 어휘 가능)`);
      console.log("─".repeat(64));
      console.log("상위 어휘 20 (표면형 · 적중 건수)");
      b.top.slice(0, 20).forEach(([w, n], i) =>
        console.log(`  ${String(i + 1).padStart(2)}. ${w}${" ".repeat(Math.max(1, 10 - w.length))} ${n}`));
      console.log("─".repeat(64));
      console.log("파일별 분포 (비유 셀 / 한글 셀)");
      [...b.perFile.entries()].sort((x, y) => y[1].hitCells - x[1].hitCells)
        .forEach(([f, g]) => console.log(
          `  ${g.hitCells > 0 ? "!" : " "} ${f.padEnd(30)} ${String(g.hitCells).padStart(4)} / ${String(g.cells).padStart(4)}`
          + (g.cells ? `  ${((g.hitCells / g.cells) * 100).toFixed(0)}%` : "")));
      console.log("─".repeat(64));
      console.log("★이 자가 못 보는 것 — ①사전 밖 비유(어휘 " + L7_LEXICON.length + "종에 없는 표현은 몇 건이 있어도 0으로 나온다) "
        + "②화면에서 조립되는 문자열 **138줄**(`node tools/runtime-compose.mjs` 2026-09-03 실측 · 머리의 137 은 옛 값) "
        + "③한글 없는 셀·vi 팩 ④적중이 아니라 **셀**을 세므로 한 셀 안 반복은 1로 접힌다.");
    }
    process.exit(0);
  }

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
      L7: "L7 제목 층 비유 어휘 — 3초 테스트 (brand-bible §4)",

      L8: "L8 공명 프레임 — 적중 금지 (ritual D-5)",
    };
    console.log(`Lumi Golden Lint (A-3) — content/${locale}${only ? `/${only}` : ""} · 골든 v1.3 §5~§14`);
    console.log(`스캔: ${res.stats.files} 파일 · ${res.stats.pools} 풀 · ${res.stats.cells} 셀 (오브젝트 셀 ${res.stats.objectCells} · tags 보유 ${res.stats.taggedCells})`);
    for (const l of v2ReportLines(res.v2)) console.log(l);
    const ALL = process.argv.includes("--all");
    const L7_DETAIL = process.argv.includes("--l7");
    for (const k of ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"]) {
      const arr = res.findings[k];
      console.log("─".repeat(64));
      const f = arr.filter((x) => x.sev === "FAIL").length, w = arr.length - f;
      console.log(`${arr.length ? (f ? "✗" : "!") : "✓"} ${TITLE[k]} — ${f} FAIL · ${w} WARN`);
      // 스키마 미채택(surprise/rhythm 표기 0) 풀은 한 줄로 접는다 — 골든 §5 "적용 범위 =
      // 신규·증량 셀부터" 이므로 레거시 풀의 0% 경고가 신규 위반을 덮으면 안 된다(--all 로 전개).
      const shown = ALL ? arr : arr.filter((x) => !x.unadopted);
      const folded = arr.length - shown.length;
      const cap = k === "L7" && L7_DETAIL ? Infinity : LIMIT;
      shown.slice(0, cap).forEach((x) =>
        console.log(`   [${x.sev}] ${x.where} — ${x.why || ""}${x.text && k !== "L7" ? ` ⟨${clip(x.text)}⟩` : ""}`));
      if (shown.length > cap) console.log(`   …+${shown.length - cap} more (--l7 로 전량)`);
      if (folded) console.log(`   · ${folded} 풀은 스키마 미채택(표기 0)이라 접음 — 레거시 소급 대상 아님(--all 로 전개)`);
      if (k === "L7") {
        console.log(`   · 분류: i18n 제목층 ${res.l7.title} · 캡션층(면제) ${res.l7.caption}` +
          ` · 근거층(네임스페이스 면제) ${res.l7.evidence} · 미분류 ${res.l7.other}` +
          ` / content 제목 슬롯 ${res.l7.contentSlots}셀(정의 ${L7_CONTENT_SLOTS.length}종)`
          + `${res.l7.i18nFile ? "" : " (i18n 스캔 생략)"}`);
        if (res.l7.evidenceNs.length)
          console.log(`   · 근거층 네임스페이스(형제 정통 어휘 ≥${L7_EVIDENCE_MIN_RATIO * 100}%): ${res.l7.evidenceNs.join(" · ")} — brand-bible §4 "층 판정 = 네임스페이스 단위"`);
        console.log(`   · ORPHAN 채널 ${res.l7.orphans.length}건 — 렌더 사용처 0(web/·public/ 참조 없음)이라 WARN 카운트 제외`);
        if (L7_DETAIL) res.l7.orphans.forEach((x) =>
          console.log(`     [ORPHAN] ${x.where} — ${x.why}`));
        // ★UNCLASSIFIED — 미분류 키가 조용히 통과하는 것을 막는다(차단은 하지 않는다).
        const uc = res.l7.unclassified;
        console.log(`   · UNCLASSIFIED 채널 ${uc.length}건 — 세그먼트 사전에 없는 키에 비유어 존재` +
          (uc.length ? " → **제목층이면 L7_TITLE_SEG/L7_TITLE_PATH 에 등록 요구**(DW-2R 신규 키 규약)" : ""));
        (L7_DETAIL ? uc : uc.slice(0, 5)).forEach((x) =>
          console.log(`     [UNCLASSIFIED] ${x.where} — ${x.why}`));
        if (!L7_DETAIL && uc.length > 5) console.log(`     …+${uc.length - 5} more (--l7 로 전량)`);
      }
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
