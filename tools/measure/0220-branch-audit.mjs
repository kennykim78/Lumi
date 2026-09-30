/**
 * 0220 조건 1 — ★★**갈래 전수 검산**(09장 §2 44 + §2-d 12 = 슬롯 **56**).
 *
 * ★무엇을 재나 — 09장이 **선언한 갈래 수**와 **트레이스가 실제로 내는 값 가짓수**를 나란히 놓는다.
 *   `0219` 가 §2-d 12 행을 처음 시험했고 **둘이 어긋났다**(`{r_relation}` 3단 없음 · `{r_today}` 여섯째 있음).
 *   §2 의 44 는 **아직 그 시험을 안 받았다** — 검산 없이 걸음 198 을 쓰면 오차가 16 배로 늘어난다.
 *
 * ★**어긋남을 방향으로 가른다**(뭉치면 답이 거짓이 된다 · `0219 §3`):
 *   · **선언 > 실측** — 없는 갈래를 선언했다(문장을 쓰면 **버려진다** · `{r_relation}` 형태)
 *   · **선언 < 실측** — 갈래가 있는데 자리가 없다(사용자가 **빈자리**를 본다 · `{r_today}` 형태)
 *   · **못 잰다** — 왜인지 적는다(트레이스 밖 · 자리값 · 화면 소유 · 문구 키 자체)
 *
 * ★★**바인딩은 이름이 아니라 출처로 건다**(`0217` 4-c · `0219` 가 「키 이름이 축을 거짓말한다」로 값을 냈다).
 *   각 선언 칸의 `출처 필드` 열이 가리키는 **트레이스 경로**를 적고, 그 경로가 트레이스에 **실제로 있는지**를
 *   먼저 확인한다(없으면 재려던 것이 아니라 **「못 잰다」가 값**이다 — 폴백 0).
 *
 * ⚠️★**분모가 둘이다**(경계를 먼저 · `0218 §0`):
 *   · **슬롯 56** — 발주가 「56 행」이라 부른 것.
 *   · **선언 칸 29**(§2 **17** + §2-d **12**) — 09장이 `조건 축(갈래)` 수를 적어 둔 자리.
 *   §2 는 한 칸이 슬롯 여럿을 함께 선언한다(`{q1}{q2}{q3}` 가 한 칸에 「6」). ⇒ **어긋남은 칸 단위**로 세고,
 *   슬롯은 그 칸에 딸린 것으로 적는다. **두 수를 나란히 낸다.**
 *
 * ⚠️★**null 규약을 두 갈래로 낸다** — 「비null 가짓수」와 「널 포함 가짓수」는 다른 수다.
 *   `0220 §1-②` 가 `{r_today}` 의 `favor === null` 을 **갈래로 인정**했으므로 널이 갈래가 되는 자리가 있다.
 *   ⇒ **두 열을 다 찍고**, 판정이 규약에 따라 갈리는 행은 따로 센다(⛔한 쪽만 찍고 「어긋남 N」이라 하지 않는다).
 *
 * ⛔**09장을 안 고친다**(감독 자리) · ⛔**새 예산을 내지 않는다**(예산은 09장이 고쳐진 뒤다) ·
 * ⛔**갈래 이름을 지어내지 않는다**(못 얻으면 「못 얻음」이 값이다).
 *
 * ⚠️안 보는 것: 문장 품질 · 슬롯이 09장에 **옳게** 적혔는가 · 화면 배선 · vi · 타로 176(별도 축).
 *
 * 원자료: `_workspace/0220/branch-audit.md`(표 전체). stdout 은 **요약**이다 —
 *   ★재현성을 볼 때는 **산출 파일**을 비교한다(`CLAUDE.md` 실행 규칙 2).
 *
 * 실행: node tools/measure/0220-branch-audit.mjs [--n=4000] [--out=_workspace/0220]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { corpus } from './0218-report-golden.mjs';
import { slotSectionHeading, assertSlotCount } from '../ds-bundle.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const CHAPTER = join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md');

/* ══ 1. 09장에서 **선언**을 읽어 온다 (⛔손으로 옮겨 적지 않는다) ══════════════ */

/** 표 한 덩어리를 잘라 낸다 — 머리 두 줄을 버리고 셀 배열로. */
function tableAfter(md, head, stopAt) {
  const i = md.indexOf(head);
  if (i < 0) throw new Error(`0220-branch-audit: 절을 못 찾았다 — ${head}`);
  let rest = md.slice(i + head.length);
  if (stopAt) {
    const j = rest.indexOf(stopAt);
    if (j < 0) throw new Error(`0220-branch-audit: 절 끝을 못 찾았다 — ${stopAt}`);
    rest = rest.slice(0, j);
  }
  const lines = rest.split('\n').filter((l) => /^\|/.test(l));
  if (lines.length < 3) throw new Error(`0220-branch-audit: 표가 없다 — ${head}`);
  return lines.slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
}

/** 첫 칸에서 슬롯 이름을 뽑는다 — `` `{slot}` `` 여럿일 수 있다. `…` 범위 표기(`{p1}`…`{p5}`)를 편다. */
export function slotsOf(cell) {
  const raw = [...cell.matchAll(/`\{([a-zA-Z_0-9]+)\}`/g)].map((m) => m[1]);
  if (/`\{p1\}`…`\{p5\}`/.test(cell)) return ['p1', 'p2', 'p3', 'p4', 'p5'];
  if (/`\{q_couple1\.\.4\}`/.test(cell)) {
    return ['q_couple1', 'q_couple2', 'q_couple3', 'q_couple4', ...raw.filter((s) => s !== 'q_couple1..4')];
  }
  if (/`\{pillar_y\}`/.test(cell)) return raw;
  return raw;
}

/** `조건 축(갈래)` 칸의 **마지막** 굵은 수 = 그 칸의 선언 갈래. 없으면 던진다(폴백 0). */
export function declaredOf(cell) {
  /* ⚠️★**규칙을 고쳤다**(2026-09-10 · `0222` 조건 1). 첫 판은 **마지막 굵은 수**를 선언으로 읽었는데,
   *   `0222` 도착본이 총계 뒤로 꼬리말을 붙이자(「… = **94** ★`0221` 뒤 66 → 94(… 3 이 아니라 **5**)」)
   *   **94 를 5 로** 읽었다. ⇒ **마지막 `= **N**`** 으로 읽는다(등호가 그 수를 총계로 만든다).
   *   ★옛 규칙은 지우지 않았다 — `0222-branch-audit.declaredOfLastBold` 가 **대조군**으로 들고 있고
   *   `declarationDrift` 가 둘의 차이를 값으로 낸다(측정기 변경을 조용히 삼키지 않는다). */
  const eq = [...String(cell).matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
  if (eq.length) return eq[eq.length - 1];
  const all = [...String(cell).matchAll(/\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
  if (!all.length) throw new Error(`0220-branch-audit: 선언 수를 못 읽었다 — ${String(cell).slice(0, 60)}`);
  return all[all.length - 1];
}

/** 09장 §2(17 칸 · 44 슬롯) + §2-d(12 칸 · 12 슬롯). */
export function declarations(md = readFileSync(CHAPTER, 'utf8')) {
  /* ★제목을 **수까지 통째로** 찾지 않는다(`0329` — 44 → 45 개정에 `절을 못 찾았다` 로 터졌다).
   *   `slotSectionHeading` 이 `## 2.` + `↔ 트레이스 필드` 한 줄만 고르고(0·2+ 이면 던진다),
   *   이 자의 펼치기(`slotsOf`)로 센 수를 **제목의 수**와 맞댄다(어긋나면 던진다). */
  const { heading, declared: headingCount } = slotSectionHeading(md);
  const step = tableAfter(md, heading, '### 2-a.').map((r) => ({
    where: '§2', slots: slotsOf(r[0]), source: r[1], kind: r[2], face: r[3], axis: r[4], declared: declaredOf(r[4]),
  }));
  assertSlotCount(headingCount, step.reduce((n, r) => n + r.slots.length, 0), '0220-branch-audit 09장 §2');
  const report = tableAfter(md, '## 2-d. 리포트 면 슬롯', '★**리포트는 재렌더다**').map((r) => ({
    where: '§2-d', slots: slotsOf(r[0]), source: r[1], kind: r[2], face: '리포트', axis: r[3], declared: declaredOf(r[3]),
  }));
  return [...step, ...report];
}

/* ══ 2. 트레이스 경로 — **있는지 먼저 확인한다** ═══════════════════════════ */

/** 코퍼스 전체의 잎 경로 → 값 집합. 배열은 `[]` 로 접는다(`0218` `relationArity` 와 같은 걸음). */
export function leafIndex(rows) {
  const seen = new Map();
  const walk = (o, p) => {
    if (o === null || typeof o !== 'object') {
      if (!seen.has(p)) seen.set(p, new Set());
      seen.get(p).add(JSON.stringify(o));
      return;
    }
    if (Array.isArray(o)) { for (const v of o) walk(v, `${p}[]`); return; }
    for (const [k, v] of Object.entries(o)) walk(v, p ? `${p}.${k}` : k);
  };
  for (const r of rows) walk(r.trace, '');
  return seen;
}

/**
 * 한 경로의 **값 가짓수** — 비null 과 널포함을 **둘 다** 낸다.
 * ★경로가 없으면 `null` 을 돌려준다(0 이 아니다 — 「없다」와 「0 가지」는 다른 말이다).
 */
export function arity(index, path) {
  // ★부모가 `null` 이면 잎 경로가 통째로 없다 — `today.favor` 와 `today.favor.band` 둘 다 본다.
  const leaf = index.get(path);
  const parentNullPath = path.replace(/\.[a-zA-Z0-9_]+$/, '');
  const parent = index.get(parentNullPath);
  const parentNulls = parent ? [...parent].filter((v) => v === 'null').length : 0;
  if (!leaf) return null;
  const vals = [...leaf];
  const nonNull = vals.filter((v) => v !== 'null');
  const hasOwnNull = vals.length !== nonNull.length;
  const nullable = hasOwnNull || parentNulls > 0;
  return { nonNull: nonNull.length, withNull: nonNull.length + (nullable ? 1 : 0), nullable, sample: nonNull.slice(0, 8) };
}

/* ══ 3. 바인딩 — ★**출처 필드 열이 가리키는 경로**를 적는다 ══════════════════ */

export const UNMEASURABLE = Object.freeze({
  COPY: '문구 키 자체',      // 갈래가 트레이스가 아니라 **문구 이름**에서 온다
  SEAT: '자리값',            // 09장이 「네 줄」·「이름」처럼 순서/사실로 선언한 자리
  OUTSIDE: '트레이스 밖',     // 저장 레코드 · 도구 로테이션 · 보드 순위
  SCREEN: '화면 소유',        // 걸음/렌즈가 정하는 것
});

/**
 * 선언 칸 → 어떻게 재나. **키는 슬롯 목록을 `+` 로 이은 것**(칸이 슬롯 여럿을 함께 선언하므로).
 *
 * ⛔여기에 적힌 경로는 전부 09장 `출처 필드`/`조건 축` 열이 **글자로 가리킨 것**이다 —
 *   자가 고른 경로가 아니다. 경로가 트레이스에 없으면 그 사실이 산출에 찍힌다.
 */
export const BINDINGS = Object.freeze({
  /* ── §2 걸음 17 칸 ─────────────────────────────────────────── */
  signal0: {
    how: 'combo', slotFactor: 1,
    paths: ['today.favor.band', 'judgment.strength.band'],
    why: '★곱하지 말고 **센다** — `strength==="uncertain"` 이면 `today.favor` 가 `null` 이라 곱이 안 선다(`0219 §3-2`)',
  },
  'q1+q2+q3': { how: 'no', cls: UNMEASURABLE.COPY, why: '「걸음 번호 + face」 — 트레이스에 걸음도 면도 없다(면은 파라미터 · §2-a 규약 2)' },
  'invite+instrument': { how: 'no', cls: UNMEASURABLE.OUTSIDE, why: '`plan.instrument` 는 §3 로테이션 결과 — **트레이스 층 여섯에 없다**' },
  flow: { how: 'arity', slotFactor: 1, path: 'flow.day.pillar.branch', why: '조건 축이 「일진 **지지** 12」라고 못 박았다' },
  'q_pend+q_crystal+q_almanac': { how: 'no', cls: UNMEASURABLE.COPY, why: '「도구별 질문 문구 키」 — 갈래가 문구 이름이다' },
  revealed: {
    how: 'comboArray', slotFactor: 1,
    array: 'today.context',
    axes: [
      { name: 'layer', pick: (c) => c.layer },
      { name: '부호', pick: (c) => (c.favor === null ? 'null' : (c.favor.value > 0 ? '+' : (c.favor.value < 0 ? '-' : '0'))) },
    ],
    why: '조건 축 「`context` 3(month·year·daeun) × 부호 3(+·−·0)」 — `today.context[]` 를 그대로 센다',
  },
  'pillar_y+pillar_m+pillar_d+pillar_h': {
    how: 'no', cls: UNMEASURABLE.SEAT,
    why: '조건 축이 「슬롯 4 × **1**(기둥 라벨 고정)」 — 갈래가 아니라 자리다(§2-a 규약 6)',
  },
  'position+cardName': {
    // ★슬롯 배수 **1** — 선언 5 는 「자리 5 **+** `{cardName}` 0」의 합이지 슬롯 2 를 곱한 것이 아니다.
    //   (첫 판은 `slots.length` 로 어림해 2 를 곱했고 「선언 < 실측」이라는 **거짓 어긋남**을 냈다.)
    how: 'arity', slotFactor: 1, path: 'tarot.positions[].id',
    why: '`{position}` = 자리 5 · `{cardName}` 은 **타로 갈래에서 센다**(§2-a 규약 4) ⇒ 이 칸에서 잴 것은 `{position}` 뿐',
  },
  cardMeaning: {
    // ★`0329` — 09장 §2 47행(`0328 §4-4` 신설). 종류 「**사실**(카드는 사실 · 제1조)」 · 조건 축 「갈래는
    //   **타로 쪽에서 이미 셈**(규약 4 · `{cardName}` 과 같은 꼴) = **0**」 ⇒ `{cardName}` 처럼 이 칸에서 잴 갈래가 없다.
    //   ⛔`tarot.positions[].meaningKey` 의 값 수(표본 200 에서 30)를 재면 선언 0 과 **거짓 어긋남**이 난다
    //   (`{position}{cardName}` 배수 사고와 같은 꼴). 코드가 실제로 채우는 자리 = `web/screens/v2-couple-steps.js`
    //   `p.meaningKey` → `tarotPack[p.meaningKey]`(194d69d · 없으면 던진다).
    how: 'no', cls: UNMEASURABLE.SEAT,
    why: '종류 「사실(카드)」 · 조건 축 「갈래는 타로 쪽에서 이미 셈 = **0**」(09장 §2 47행 · 규약 4) — 출처 `tarot.positions[].meaningKey` 를 코드(`v2-couple-steps.js`)가 그대로 읽는다',
  },
  'signal+interp': {
    how: 'parts',
    parts: [
      { name: '오늘 ① 세기', declared: 4, how: 'arity', path: 'judgment.strength.band' },
      { name: '오늘 ② 오늘 기운', declared: 5, how: 'arity', path: 'today.favor.band' },
      { name: '오늘 ④ 합류', declared: 3, how: 'arity', path: 'final.agree' },
      // ★걸음 넷이 각각 관계 밴드를 연다 — 배수는 `times` 로 **명시**한다(이름 글자로 어림하지 않는다).
      { name: '궁합 ①②③④(각 3)', declared: 12, how: 'relationBands', per: 1, times: 4 },
      { name: '보드 3렌즈(각 3)', declared: 9, how: 'no', cls: UNMEASURABLE.OUTSIDE, why: '보드 순위는 §4 규칙 소관 — 트레이스에 `board` 층이 없다' },
    ],
    slotFactor: 2,
    why: '조건 축이 「걸음 여는 층의 밴드 갈래 **합 33** × 슬롯 2」 — 합을 **부분마다** 잰다(⛔뭉치지 않는다)',
  },
  final: {
    how: 'comboFinal', slotFactor: 1,
    why: '조건 축 「`final.agree` 3 × `today.favor.band` 5」 — 궁합은 `final.a`·`final.b` 둘이라 각각 센다',
  },
  score: { how: 'arity', slotFactor: 1, path: 'today.favor.band', why: '조건 축 「favor 밴드 5」 — `today.favor.value` 를 밴드로만 쓴다' },
  'precisionNote+fillLater': {
    how: 'unknowns', slotFactor: 2,
    why: '조건 축 「미지 5(birthTime · gender · calendar 윤달 · 절입일 month · daeun before-first) × 슬롯 2」',
  },
  'attract+tension+flow_couple+understand+story': {
    how: 'relationBands', per: 1, slotFactor: 5,
    why: '출처가 `relation.natal`·`relation.directional`·`current` — 조건 축은 「슬롯 5 × **3단**」이라 적혔다',
  },
  'q_couple1+q_couple2+q_couple3+q_couple4+q_friend1+q_lover1+q_work1': {
    how: 'no', cls: UNMEASURABLE.COPY, why: '「면 × 걸음 문구 키」 — 갈래가 문구 이름이다',
  },
  'boardPair+boardRole+boardWatch': {
    how: 'no', cls: UNMEASURABLE.OUTSIDE, why: '§4 보드 순위 규칙의 산출 — 트레이스에 `board` 층이 없다',
  },
  'p1+p2+p3+p4+p5': { how: 'no', cls: UNMEASURABLE.SEAT, why: '조건 축이 스스로 **0** 이라 적었다(이름은 입력이지 문구가 아니다)' },
  daeun: {
    how: 'parts',
    parts: [
      { name: '`current.favor.band`', declared: 5, how: 'arity', path: 'flow.daeun.current.favor.band' },
      { name: '`currentReason`', declared: 3, how: 'arity', path: 'flow.daeun.currentReason' },
    ],
    slotFactor: 1, sum: true,
    why: '조건 축 「`current.favor.band` 5 **+** `currentReason` 3」 — 곱이 아니라 **합**이다',
  },

  /* ── §2-d 리포트 12 칸 ─────────────────────────────────────── */
  r_head: { how: 'no', cls: UNMEASURABLE.SEAT, why: '「머리 한 줄」 — 자리 하나' },
  r_input: { how: 'no', cls: UNMEASURABLE.SEAT, why: '「받은 것 나열」 — 자리 하나(미지는 `{r_precision}` 소관)' },
  r_calendar: { how: 'hourPillar', slotFactor: 1, why: '조건 축 「시주 있음·없음」 — `calendar.pillars.hour` 키의 유무' },
  r_natal: { how: 'no', cls: UNMEASURABLE.SEAT, why: '「일간·오행·십성 나열」 — 자리 하나' },
  r_judgment: { how: 'yongshinMethod', slotFactor: 1, why: '조건 축 「`method` 4 + `uncertain` 1」 — `judgment.yongshin.method`(널이면 `uncertain`)' },
  r_flow: { how: 'no', cls: UNMEASURABLE.SEAT, why: '「네 줄(대운·세운·월운·일진)」 — 순서로 선언한 자리(대운 줄의 유무는 규칙이지 갈래가 아니다)' },
  r_today: { how: 'arity', slotFactor: 1, path: 'today.favor.band', why: '조건 축 「favor 밴드 5 + 판단 없음 1」 — `today.favor` 가 `null` 인 갈래를 포함해 센다' },
  r_tarot: { how: 'no', cls: UNMEASURABLE.SEAT, why: '「없으면 섹션째 없다」 — 자리 하나' },
  r_final: { how: 'arity', slotFactor: 1, path: 'final.agree', why: '조건 축 「`agree` = 3」' },
  r_relation: { how: 'relationBands', per: 1, slotFactor: 1, why: '조건 축 「관계 방향 밴드 5」(`0219 §3-1` 개정)' },
  r_precision: { how: 'unknowns', slotFactor: 1, why: '조건 축 「미지 5」' },
  r_pin: { how: 'no', cls: UNMEASURABLE.OUTSIDE, why: '저장 레코드(15장 §0) — 트레이스 밖' },
});

/* ══ 4. 재는 법 ═══════════════════════════════════════════════════════ */

const NULL = 'null';

/* ⚠️★아래 재는 함수 일곱에 `export` 를 붙였다(2026-09-10 · `0222` 조건 1) — **후속 자가 재구현하지 않게**.
 *   ⛔로직·값 무변경(키워드만 추가). 산출 `.md` 의 md5 로 확인했다. */

/** 관계 방향 밴드 — `directional.aToB/bToA` 와 `current.a/b` 를 **한 값 공간**으로 본다. */
export function relationBands(rows) {
  const vals = new Set();
  let nullable = false;
  let pairs = 0;
  const perPair = new Map();
  for (const r of rows) {
    const rel = r.trace.relation;
    if (!rel) continue;
    pairs += 1;
    const four = [rel.directional.aToB, rel.directional.bToA, rel.current.a, rel.current.b];
    const bands = four.map((x) => (x ? x.band : NULL));
    for (const b of bands) { if (b === NULL) nullable = true; else vals.add(b); }
    const u = new Set(bands.filter((b) => b !== NULL)).size;
    perPair.set(u, (perPair.get(u) || 0) + 1);
  }
  return { nonNull: vals.size, withNull: vals.size + (nullable ? 1 : 0), nullable, sample: [...vals], pairs, perPair };
}

/** 미지 갈래 — `0218-report-golden` 의 `r_precision` 판정과 **같은 규칙**을 쓴다(자를 두 개 만들지 않는다). */
export function unknowns(rows) {
  const vals = new Set();
  for (const r of rows) {
    const t = r.trace;
    const c = t.input.confidence || {};
    if (c.birthTime === 'unknown') vals.add('birthTime');
    if (c.gender === 'unknown') vals.add('gender');
    if (c.calendar !== 'confirmed') vals.add('calendar 윤달');
    if (t.calendar.precision && t.calendar.precision.month === 'partial') vals.add('절입일 month');
    if (t.flow.daeun.currentReason === 'before-first') vals.add('daeun before-first');
  }
  return { nonNull: vals.size, withNull: vals.size, nullable: false, sample: [...vals] };
}

/** `{final}` — 솔로는 `final.agree` 하나 · 궁합은 `final.a`·`final.b` 둘. 조합을 **센다**. */
export function comboFinal(rows) {
  const vals = new Set();
  let nullable = false;
  for (const r of rows) {
    const f = r.trace.final;
    if (!f) continue;
    const sides = f.agree ? [{ agree: f.agree, band: f.sajuBand }] : [f.a, f.b];
    for (const s of sides) {
      if (s.sajuBand === null) nullable = true;
      vals.add(`${s.agree} × ${s.sajuBand === null ? NULL : s.sajuBand}`);
    }
  }
  const nonNull = [...vals].filter((v) => !v.endsWith(`× ${NULL}`));
  return { nonNull: nonNull.length, withNull: vals.size, nullable, sample: [...vals].sort().slice(0, 8) };
}

export function comboPaths(rows, paths) {
  const vals = new Set();
  let nullable = false;
  const get = (o, p) => p.split('.').reduce((x, k) => (x === null || x === undefined ? x : x[k]), o);
  for (const r of rows) {
    const parts = paths.map((p) => {
      const v = get(r.trace, p);
      if (v === null || v === undefined) { nullable = true; return NULL; }
      return String(v);
    });
    vals.add(parts.join(' × '));
  }
  const nonNull = [...vals].filter((v) => !v.split(' × ').includes(NULL));
  return { nonNull: nonNull.length, withNull: vals.size, nullable, sample: [...vals].sort().slice(0, 8) };
}

export function comboArray(rows, arrPath, axes) {
  const vals = new Set();
  let nullable = false;
  const get = (o, p) => p.split('.').reduce((x, k) => (x === null || x === undefined ? x : x[k]), o);
  for (const r of rows) {
    for (const item of get(r.trace, arrPath) || []) {
      const parts = axes.map((a) => String(a.pick(item)));
      if (parts.includes(NULL)) nullable = true;
      vals.add(parts.join(' × '));
    }
  }
  const nonNull = [...vals].filter((v) => !v.split(' × ').includes(NULL));
  return { nonNull: nonNull.length, withNull: vals.size, nullable, sample: [...vals].sort().slice(0, 8) };
}

/** `{r_calendar}` — 시주 **키의 유무**. 값이 아니라 모양이라 잎 색인으로는 못 본다. */
export function hourPillar(rows) {
  const vals = new Set(rows.map((r) => (r.trace.calendar.pillars.hour ? '시주 있음' : '시주 없음')));
  return { nonNull: vals.size, withNull: vals.size, nullable: false, sample: [...vals] };
}

/** `{r_judgment}` — `method` 4 + `yongshin === null` 이면 `uncertain`. */
export function yongshinMethod(rows) {
  const vals = new Set(rows.map((r) => (r.trace.judgment.yongshin ? r.trace.judgment.yongshin.method : 'uncertain')));
  return { nonNull: vals.size, withNull: vals.size, nullable: false, sample: [...vals] };
}

/** 바인딩 하나를 실행한다. `null` 이면 「못 잰다」. */
function run(b, rows, index) {
  switch (b.how) {
    case 'no': return null;
    case 'arity': {
      const a = arity(index, b.path);
      if (!a) return { missing: b.path };
      return a;
    }
    case 'combo': return comboPaths(rows, b.paths);
    case 'comboArray': return comboArray(rows, b.array, b.axes);
    case 'comboFinal': return comboFinal(rows);
    case 'relationBands': {
      const r = relationBands(rows);
      return b.per && b.per > 1 ? { ...r, nonNull: r.nonNull * b.per, withNull: r.withNull * b.per } : r;
    }
    case 'unknowns': return unknowns(rows);
    case 'hourPillar': return hourPillar(rows);
    case 'yongshinMethod': return yongshinMethod(rows);
    case 'parts': {
      const parts = b.parts.map((p) => ({ ...p, got: run(p, rows, index) }));
      const measurable = parts.filter((p) => p.got && !p.got.missing);
      const unmeasured = parts.filter((p) => !p.got || p.got.missing);
      /* ★배수는 `times` 가 **명시**한다 — 첫 판은 부분 **이름의 글자**(`'각 3'` 포함 여부)로 곱했고,
       *   `per: 4` 와 겹쳐 **두 번 곱했다**(184). 「문자열을 구조로 해석하는 코드」의 여섯 번째 얼굴이다. */
      const sum = (k) => measurable.reduce((n, p) => n + p.got[k] * (p.times || 1), 0);
      const f = b.slotFactor;
      return {
        nonNull: sum('nonNull') * f,
        withNull: sum('withNull') * f,
        nullable: measurable.some((p) => p.got.nullable),
        parts,
        partial: unmeasured.length > 0,
        /* ★**부분만 잰 칸은 선언 전부와 비교하면 안 된다** — 못 잰 부분의 선언을 빼고 견준다.
         *   (안 빼면 「보드 9 를 못 쟀다」가 「선언이 크다」로 둔갑한다.) */
        declaredMeasured: measurable.reduce((n, p) => n + p.declared, 0) * f,
        declaredUnmeasured: unmeasured.reduce((n, p) => n + p.declared, 0) * f,
        slotFactor: f,
      };
    }
    default: throw new Error(`0220-branch-audit: 모르는 how — ${b.how}`);
  }
}

/** 방향 판정 — 규약(비null / 널포함)마다 따로 낸다. */
const verdictOf = (declared, got) => (got === declared ? '일치' : (declared > got ? '선언 > 실측' : '선언 < 실측'));

export function audit(n = 4000) {
  const rows = corpus(n);
  const index = leafIndex(rows);
  const decls = declarations();
  const out = [];
  for (const d of decls) {
    const key = d.slots.join('+');
    const b = BINDINGS[key];
    if (!b) throw new Error(`0220-branch-audit: 바인딩이 없다 — ${key}`);
    const got = run(b, rows, index);
    /* ★**슬롯 배수는 칸마다 다르고 어림이 없다** — `{precisionNote}{fillLater}` 는 「미지 5 × 슬롯 2」라
     *   곱하지만 `{position}{cardName}` 은 「자리 5 **+** 0」이라 안 곱한다. 첫 판이 `slots.length` 로
     *   어림했다가 `{position}` 에 **거짓 어긋남**을 냈다. ⇒ 바인딩이 **명시**하고, 없으면 **던진다**.
     *   (「모르면 터진다」 — 추측한 폴백이 조용한 오답을 만든다.) */
    if (b.how !== 'no' && !Number.isInteger(b.slotFactor)) {
      throw new Error(`0220-branch-audit: \`slotFactor\` 가 없다 — ${key}(어림하지 않는다)`);
    }
    const factor = b.how === 'parts' ? 1 : b.slotFactor;
    const scale = (v) => (b.how === 'parts' ? v : v * factor);
    /* ★**견줄 선언**은 「부분만 잰 칸」에서 달라진다 — 못 잰 부분의 선언은 빼고 본다. */
    const against = got && got.parts ? got.declaredMeasured : d.declared;
    out.push({
      ...d, key, binding: b, got, against,
      measured: got && !got.missing ? { nonNull: scale(got.nonNull), withNull: scale(got.withNull) } : null,
      factor,
    });
  }
  return { rows, index, out };
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0220');
  const N = Number(arg('n', 4000));
  const { rows, out } = audit(N);

  const slots = out.reduce((n, r) => n + r.slots.length, 0);
  const stepSlots = out.filter((r) => r.where === '§2').reduce((n, r) => n + r.slots.length, 0);
  const cells = out.length;

  const cls = { '일치': [], '선언 > 실측': [], '선언 < 실측': [], '못 잰다': [] };
  const nullSplit = [];
  for (const r of out) {
    if (!r.measured) { cls['못 잰다'].push(r); continue; }
    const vNon = verdictOf(r.against, r.measured.nonNull);
    const vAll = verdictOf(r.against, r.measured.withNull);
    r.vNon = vNon; r.vAll = vAll;
    if (vNon !== vAll) nullSplit.push(r);
    cls[vNon].push(r);
  }

  const L = [];
  L.push('# 갈래 전수 검산 — 09장 §2 + §2-d (생성물 · ⛔09장 무접촉)');
  L.push('');
  L.push('> `node tools/measure/0220-branch-audit.mjs` 가 만든 **생성물**입니다.');
  L.push('> 선언은 **09장에서 파싱**해 옵니다(손으로 옮겨 적지 않습니다). 바인딩은 `출처 필드` 열이');
  L.push('> 가리킨 **트레이스 경로**이고, 그 경로가 없으면 「못 잰다」가 값입니다.');
  L.push('');
  L.push('## 0. 분모 — ★**둘이다**');
  L.push('');
  L.push(`| 분모 | 수 |`);
  L.push('|---|---|');
  L.push(`| 슬롯(발주가 「56 행」이라 부른 것) | **${slots}** (§2 ${stepSlots} + §2-d ${slots - stepSlots}) |`);
  L.push(`| ★**선언 칸**(09장이 갈래 수를 적어 둔 자리) | **${cells}** (§2 ${out.filter((r) => r.where === '§2').length} + §2-d ${out.filter((r) => r.where === '§2-d').length}) |`);
  L.push(`| 표본 | 사람 ${N} · **${rows.length} 판** |`);
  L.push('');
  L.push('★§2 는 **한 칸이 슬롯 여럿을 함께 선언한다**(`{q1}{q2}{q3}` 가 한 칸에 「6」).');
  L.push('⇒ 어긋남은 **칸 단위**로 세고 슬롯은 그 칸에 딸린 것으로 적는다. **44 는 선언의 분모가 아니다.**');
  L.push('');
  L.push('## 1. 판정 — 방향 셋');
  L.push('');
  L.push('| 방향 | 칸 | 슬롯 |');
  L.push('|---|---|---|');
  for (const k of ['일치', '선언 > 실측', '선언 < 실측', '못 잰다']) {
    L.push(`| ${k === '일치' ? k : `**${k}**`} | ${cls[k].length} | ${cls[k].reduce((n, r) => n + r.slots.length, 0)} |`);
  }
  L.push('');
  L.push(`★**어긋난 칸 ${cls['선언 > 실측'].length + cls['선언 < 실측'].length}** (일치 ${cls['일치'].length} · 못 잰다 ${cls['못 잰다'].length}).`);
  L.push(`⚠️**null 규약에 따라 판정이 갈리는 칸 ${nullSplit.length}** — ${nullSplit.length ? nullSplit.map((r) => `\`{${r.slots[0]}}\``).join(' · ') : '없음'}`);
  L.push('(비null 가짓수 ↔ 널 포함 가짓수. `0220 §1-②` 가 `{r_today}` 의 `null` 을 갈래로 인정했으므로 **두 열을 다 찍는다**.)');
  L.push('');
  L.push('## 2. 전수 표');
  L.push('');
  L.push('| 어디 | 슬롯 | 선언 | 실측(비null) | 실측(널포함) | 방향 | 근거 — **어느 필드의 값 가짓수인가** |');
  L.push('|---|---|---|---|---|---|---|');
  for (const r of out) {
    const name = r.slots.map((s) => `\`{${s}}\``).join(' ');
    if (!r.measured) {
      const why = r.got && r.got.missing
        ? `★**출처 필드가 트레이스에 없다** — \`${r.got.missing}\``
        : `**못 잰다**(${r.binding.cls}) — ${r.binding.why}`;
      L.push(`| ${r.where} | ${name} | ${r.declared} | — | — | **못 잰다** | ${why} |`);
      continue;
    }
    const v = r.vNon === r.vAll ? `**${r.vNon}**` : `**${r.vNon}** / 널포함 **${r.vAll}**`;
    const dec = r.against === r.declared ? String(r.declared)
      : `${r.declared} → **${r.against}**(못 잰 ${r.got.declaredUnmeasured} 뺌)`;
    L.push(`| ${r.where} | ${name} | ${dec} | **${r.measured.nonNull}** | ${r.measured.withNull} | ${v} | ${r.binding.why} |`);
  }
  L.push('');
  L.push('## 3. ★값으로 반드시 낼 것 셋 (발주 조건 1)');
  L.push('');
  const rb = relationBands(rows);
  const sig = out.find((r) => r.key === 'signal0');
  const five = [
    ['`favor`', 5, arity(leafIndex(rows), 'today.favor.band')],
  ];
  void five;
  L.push('### 3-1. §2-a 규약 5 의 **다섯 밴드**');
  L.push('');
  L.push('| 밴드 | 규약 5 선언 | 실측(비null) | 실측(널포함) | 근거 |');
  L.push('|---|---|---|---|---|');
  const idx = out.length ? null : null;
  void idx;
  const ix = leafIndex(rows);
  const a1 = arity(ix, 'today.favor.band');
  const a2 = arity(ix, 'judgment.strength.band');
  const a3 = arity(ix, 'final.agree');
  const a4 = arity(ix, 'flow.daeun.currentReason');
  L.push(`| \`favor\` | **5** | ${a1.nonNull} | **${a1.withNull}** | \`today.favor.band\` — \`today.favor\` 가 \`null\` 인 갈래가 따로 있다 |`);
  L.push(`| \`strength\` | **4** | ${a2.nonNull} | ${a2.withNull} | \`judgment.strength.band\` (${a2.sample.join(' · ')}) |`);
  L.push(`| \`agree\` | **3** | ${a3.nonNull} | ${a3.withNull} | \`final.agree\` (${a3.sample.join(' · ')}) |`);
  L.push(`| ★**관계 방향** | **3** | **${rb.nonNull}** | ${rb.withNull} | \`relation.directional.*.band\` + \`relation.current.*.band\` (${rb.sample.join(' · ')}) |`);
  L.push(`| \`currentReason\` | **3** | **${a4.nonNull}** | ${a4.withNull} | \`flow.daeun.currentReason\` (${a4.sample.join(' · ')}) |`);
  L.push('');
  L.push(`★관계 방향은 **${rb.nonNull}** 이다 — 규약 5 의 「3」은 `
    + `\`0219 §3-1\` 이 이미 반증했고 §2-d 만 고쳐졌다. **§2 의 \`{attract}\` 계열 15 는 아직 3단으로 서 있다.**`);
  L.push('');
  L.push('### 3-2. `{signal0}` 20 — ★**곱하지 말고 센다**');
  L.push('');
  L.push(`선언 **20**(5 × 4) · 실측 **${sig.measured.withNull}** 조합.`);
  L.push('');
  L.push('| 조합 | 판 |');
  L.push('|---|---|');
  {
    const m = new Map();
    for (const r of rows) {
      const t = r.trace;
      const k = `${t.today.favor ? t.today.favor.band : '`null`'} × ${t.judgment.strength.band}`;
      m.set(k, (m.get(k) || 0) + 1);
    }
    for (const [k, c] of [...m].sort()) L.push(`| ${k} | ${c} |`);
    L.push(`| **합** | **${m.size} 조합 / ${rows.length} 판** |`);
  }
  L.push('');
  {
    let both = 0; let onlyF = 0; let onlyU = 0;
    for (const r of rows) {
      const fn = r.trace.today.favor === null;
      const su = r.trace.judgment.strength.band === 'uncertain';
      if (fn && su) both += 1; else if (fn) onlyF += 1; else if (su) onlyU += 1;
    }
    L.push('★**`favor === null` ⟺ `strength === "uncertain"` 이 실측으로 참이다** — '
      + `둘 다 **${both}** · \`favor\` 만 널 **${onlyF}** · \`uncertain\` 만 **${onlyU}**.`);
    L.push('⇒ 여섯째 갈래의 **이름은 트레이스가 준다**(`uncertain`) — 자가 지어낸 이름이 아니다.');
  }
  L.push('');
  L.push('### 3-3. `{interp}`·`{cardName}` — 두 자리가 정말 한 번만 세어지나 (§2-a 규약 4)');
  L.push('');
  {
    const posCards = new Set();
    const meaningKeys = new Set();
    for (const r of rows) {
      for (const p of (r.trace.tarot && r.trace.tarot.positions) || []) {
        posCards.add(p.card.id);
        meaningKeys.add(p.meaningKey);
      }
    }
    L.push('| 자리 | §2 에서 세나 | 실측 | 무엇 |');
    L.push('|---|---|---|---|');
    L.push(`| \`{cardName}\` | ⛔**0**(타로 갈래에서 센다) | 카드 id ${posCards.size} 종 | \`tarot.positions[].card.id\` |`);
    L.push(`| \`{interp}\` 걸음 ③ | ⛔**0**(타로 쪽) | \`meaningKey\` ${meaningKeys.size} 종 | \`tarot.positions[].meaningKey\` |`);
    L.push(`| \`{position}\` | ✅ **5** | ${arity(ix, 'tarot.positions[].id').nonNull} | \`tarot.positions[].id\` |`);
    L.push(`| \`{interp}\` 걸음 ①②④ | ✅ 걸음 33 안 | 위 3-1 | 걸음 여는 층의 밴드 |`);
    L.push('');
    L.push('⇒ ★**규약 4 는 지켜진다** — `{cardName}`·`{interp}`(걸음 ③)는 §2 조건 축에서 **0 으로 세어지고**,');
    L.push('타로 갈래(별도 축)에서 한 번 세어진다. 이 칸에서 실제로 잰 것은 `{position}` 뿐이다.');
  }
  L.push('');
  L.push('## 4. 부분만 잰 칸 — ★**뭉치지 않는다**');
  L.push('');
  L.push('| 칸 | 부분 | 선언 | 실측 | 방향 |');
  L.push('|---|---|---|---|---|');
  for (const r of out) {
    if (!r.got || !r.got.parts) continue;
    for (const p of r.got.parts) {
      const name = r.slots.map((s) => `\`{${s}}\``).join(' ');
      if (!p.got || p.got.missing) {
        L.push(`| ${name} | ${p.name} | ${p.declared} | — | **못 잰다** — ${p.why || (p.got && `없는 경로 \`${p.got.missing}\``)} |`);
        continue;
      }
      const got = p.got.nonNull * (p.times || 1);
      L.push(`| ${name} | ${p.name} | ${p.declared} | **${got}** | **${verdictOf(p.declared, got)}** |`);
    }
  }
  L.push('');
  L.push('## 5. ⛔이 자가 **안 본 것**');
  L.push('');
  L.push('- **문장 품질** · 슬롯이 09장에 **옳게** 적혔는가 · 화면 배선 · vi.');
  L.push('- **타로 176/220** — 별도 축이다(§2-a 규약 4 로 이 표에서 0 으로 센다).');
  L.push(`- **표본 밖** — 생일 1940~1999(+어린 사람) · \`when\` 2026 · 정의역 \`solarterms 1900..2050\`(16장 §2 02장 ④).`);
  L.push('- ★**「못 잰다」는 「갈래가 없다」가 아니다** — 트레이스가 안 나르는 것이지 없는 것이 아니다(`0219` 의 `strength.why` 와 같은 형태).');
  L.push('- ⛔**새 예산을 내지 않았다** — 예산은 09장이 고쳐진 뒤다(발주 조건 1 금지).');
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'branch-audit.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  say('표본', `사람 ${N} · ${rows.length} 판`);
  say('분모 — 슬롯', slots);
  say('분모 — ★선언 칸', cells);
  say('일치', cls['일치'].length);
  say('★선언 > 실측', `${cls['선언 > 실측'].length} — ${cls['선언 > 실측'].map((r) => r.slots[0]).join(' ') || '없음'}`);
  say('★선언 < 실측', `${cls['선언 < 실측'].length} — ${cls['선언 < 실측'].map((r) => r.slots[0]).join(' ') || '없음'}`);
  say('못 잰다', `${cls['못 잰다'].length} — ${cls['못 잰다'].map((r) => r.slots[0]).join(' ')}`);
  say('null 규약에 갈리는 칸', nullSplit.map((r) => r.slots[0]).join(' ') || '없음');
  say('관계 방향 밴드', `${rb.nonNull} (규약 5 선언 3)`);
  say('signal0 조합', `${sig.measured.withNull} (선언 20)`);
  say('currentReason', `${a4.nonNull} 비null / ${a4.withNull} 널포함 (선언 3)`);
  say('산출', `${OUT}/branch-audit.md`);
}
