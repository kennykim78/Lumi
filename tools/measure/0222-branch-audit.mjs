/**
 * 0222 조건 1 — **09장 §2 개정 검산**(걸음 232) + ★**`{final}` 의 12 를 가른다** + 규약 7 판정 여섯.
 *
 * ★**`0220-branch-audit` 를 잇는다 — 그리고 그 자의 썩은 사본 셋을 고친다.**
 *   `0220` 은 재는 값은 09장에서 **파싱**했지만, **출력의 곁말**은 손으로 베껴 두었다:
 *     · stdout `signal0 조합 16 (선언 **20**)` · `관계 방향 밴드 5 (규약 5 선언 **3**)` · `currentReason … (선언 **3**)`
 *     · 산출 `.md` §3-1 표의 「규약 5 선언」 칸 다섯(**5·4·3·3·3**)
 *     · `BINDINGS[].why` 의 조건 축 인용(「합 **33** × 슬롯 2」·「슬롯 5 × **3단**」)
 *   `0222` 도착본이 09장을 고치자 **그 곁말이 전부 거짓이 됐다**(관계 방향은 이제 **5** 다).
 *   ★**`VERDICTS` 사고와 같은 병이다 — 판정 어휘를 두 곳에 두면 사본이 썩는다.**
 *   ⇒ 이 자는 **규약 5 도 09장 §2-a 에서 파싱**하고, 근거 칸에 **챕터 원문 셀**을 싣는다(내 말이 아니라 장의 말).
 *
 * ★**부분 선언은 합으로 잠근다** — `{signal}{interp}` 처럼 한 칸이 부분 여럿을 선언하면,
 *   부분 선언의 합이 **칸 선언과 안 맞을 때 던진다**. 장이 움직였는데 부분을 안 고치면 **조용히 틀리기** 때문이다.
 *   (`0220` 은 부분을 4·5·3·12·9 로 박아 뒀고, 장이 12·20·15 로 바뀌자 그 합 33 이 47 과 어긋났다.)
 *
 * ⚠️★안 보는 것: 문장 품질 · 슬롯이 09장에 **옳게** 적혔는가 · 화면 배선 · vi · 타로 176(별도 축).
 * ⛔09장 안 고친다 · 갈래 이름 안 지어낸다 · 새 예산을 **자가 정하지 않는다**(장이 적은 것을 검산만).
 *
 * 원자료: `_workspace/0222/branch-audit-v2.md`. stdout 은 요약이다.
 * 실행: node tools/measure/0222-branch-audit.mjs [--n=4000] [--out=_workspace/0222]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  CHAPTER, declarations, leafIndex, arity, UNMEASURABLE, BINDINGS as B0220,
  relationBands, unknowns, comboFinal, comboPaths, comboArray, hourPillar, yongshinMethod,
} from './0220-branch-audit.mjs';
import { corpus } from './0218-report-golden.mjs';
import { attractBranch } from './0253-attract-rule.mjs';
/* ★`0364 §12-2` 3 — 윤달 몰라요 두 후보 픽스처(G1 과 같은 두 판 · ⛔공용 `0218 corpus` 는 손 0 · 이 자의 `audit()` rows 에만). */
import { LEAP_FIXTURES } from './0220-report-golden.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/* ══ 1. 규약 5 를 **09장 §2-a 에서 파싱한다**(손 사본 0) ═══════════════════ */

/**
 * §2-a 규약 5 줄에서 밴드별 선언 수를 읽는다.
 * ⛔못 읽으면 **던진다** — 「기본값 3」 같은 폴백이 바로 이 회차가 고치는 그 병이다.
 */
export function bandDeclarations(md = readFileSync(CHAPTER, 'utf8')) {
  const i = md.indexOf('5. **밴드 갈래**');
  if (i < 0) throw new Error('0222-branch-audit: §2-a 규약 5 를 못 찾았다');
  const line = md.slice(i).split('\n')[0];
  /* 밴드 이름 다섯은 **줄이 스스로 말한다**. `favor`·`strength`·`agree`·`currentReason` 은 백틱 토큰이고
   * 「관계 방향」만 한글이다(필드가 둘이라 이름이 없다) — 그 둘을 따로 문다. */
  const out = new Map();
  for (const m of line.matchAll(/`(favor|strength|agree|currentReason)`\s*\*\*(\d+)\*\*/g)) {
    out.set(m[1], Number(m[2]));
  }
  const rel = line.match(/관계 방향\s*(\d+)\*\*/);
  if (!rel) throw new Error('0222-branch-audit: 규약 5 에서 「관계 방향」 선언을 못 읽었다');
  out.set('관계 방향', Number(rel[1]));
  if (out.size !== 5) throw new Error(`0222-branch-audit: 규약 5 가 다섯이 아니다 — ${[...out.keys()].join(',')}`);
  return { decl: out, line };
}

/**
 * §2-a 규약 7(널) 의 판정 — 슬롯 → 갈래인가. ⛔못 읽으면 던진다.
 * ★★`0253` — 옛 판은 **여섯**을 박아 뒀고 감독이 `{attract}` 를 일곱째로 더하자 던졌다.
 *   ⇒ 수를 박지 않고 **같은 줄의 판정 없는 슬롯 토큰**을 센다 — 판정 문구를 못 읽은 토큰이 있으면 던진다.
 */
export function nullVerdicts(md = readFileSync(CHAPTER, 'utf8')) {
  const i = md.indexOf('7. ★**널 규약**');
  if (i < 0) throw new Error('0222-branch-audit: §2-a 규약 7 을 못 찾았다');
  const line = md.slice(i).split('\n')[0];
  const out = new Map();
  for (const m of line.matchAll(/`\{([a-zA-Z_0-9]+)\}`\s*\*\*(갈래다|아니다)\*\*/g)) {
    out.set(m[1], m[2] === '갈래다');
  }
  if (out.size === 0) throw new Error('0222-branch-audit: 규약 7 판정을 하나도 못 읽었다');
  const judged = [...line.matchAll(/`\{([a-zA-Z_0-9]+)\}`\s*\*\*(?:갈래다|아니다)\*\*/g)].length;
  if (judged !== out.size) throw new Error(`0222-branch-audit: 규약 7 에 같은 슬롯 판정이 두 번 있다 — ${judged} ≠ ${out.size}`);
  return { verdicts: out, line };
}

/* ══ 1-b. ★**선언을 읽는 규칙이 깨졌다** — 「마지막 굵은 수」가 아니라 「마지막 `= **N**`」 ══ */

/**
 * ★★**실물**(2026-09-10): `0220` 의 `declaredOf` 는 칸의 **마지막 굵은 수**를 선언으로 읽었다.
 *   `0222` 도착본이 `{signal}{interp}` 칸에 총계 뒤로 꼬리말을 붙였다 —
 *   「… × 슬롯 2 = **94** ★`0221` 뒤 66 → 94(관계 방향이 3 이 아니라 **5**)」.
 *   ⇒ 마지막 굵은 수는 **5** 이고, 그것을 선언으로 읽으면 **94 가 5 로 둔갑한다.**
 *
 * ★「문자열을 구조로 해석하는 코드」의 또 한 얼굴이다 — 장이 **문법은 그대로 두고 꾸밈만 늘렸는데**
 *   자의 뜻이 뒤집혔다. ⇒ **선언은 `= **N**` 이라는 문법으로 읽는다**(등호가 그 수를 총계로 만든다).
 * ⛔둘이 어긋나면 산출에 **값으로 찍는다**(조용히 새 규칙으로 갈아타지 않는다).
 */
export function declaredOfV2(cell) {
  const all = [...String(cell).matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
  if (!all.length) throw new Error(`0222-branch-audit: 「= **N**」 꼴 선언을 못 읽었다 — ${String(cell).slice(0, 60)}`);
  return all[all.length - 1];
}

/**
 * ★**옛 규칙을 대조군으로 보존한다** — 「마지막 굵은 수」. `0220` 이 쓰던 그것이다.
 * ⛔지우면 **측정기가 언제 바뀌었는지**를 못 보게 된다(실행 규칙 6).
 */
export function declaredOfLastBold(cell) {
  const all = [...String(cell).matchAll(/\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
  if (!all.length) throw new Error(`0222-branch-audit: 굵은 수를 못 읽었다 — ${String(cell).slice(0, 60)}`);
  return all[all.length - 1];
}

/** 옛 규칙(마지막 굵은 수) ↔ 새 규칙(마지막 `= **N**`) 대조 — 어긋난 칸이 산출이다. */
export function declarationDrift(decls = declarations()) {
  return decls
    .map((d) => ({
      key: d.slots.join('+'), where: d.where,
      old: declaredOfLastBold(d.axis), now: declaredOfV2(d.axis), axis: d.axis,
    }))
    .filter((r) => r.old !== r.now);
}

/* ══ 2. 바인딩 — 구조는 `0220` 것을 쓰고, **부분 선언만** 장에 맞춘다 ══════ */

/**
 * ★`{signal}{interp}` 의 부분 선언은 **장이 정한다**(오늘 12 · 궁합 20 · 보드 15 = 47).
 * ⛔합이 칸 선언과 안 맞으면 **던진다**(아래 `assertParts`).
 */
export const PART_OVERRIDE = Object.freeze({
  'signal+interp': [
    { name: '오늘 ① 세기', declared: 4, how: 'arity', path: 'judgment.strength.band' },
    { name: '오늘 ② 오늘 기운', declared: 5, how: 'arity', path: 'today.favor.band' },
    { name: '오늘 ④ 합류', declared: 3, how: 'arity', path: 'final.agree' },
    /* ★궁합 걸음이 관계 밴드를 연다 — 장이 「각 **5**」로 고쳤다(옛 「각 3」).
       ★★**넷 → 셋**(2026-09-22 · `0286` §1-ⓐ · 09장 §2 46행): **①끌림은 0** 이다 —
       여는 층 `natal.aToB` 에 밴드가 **없기** 때문이다(규약 5 꼬리) ⇒ 20 → **15**.
       ⚠️이 부분 선언이 안 따라오면 자가 「부분 합 94 vs 칸 84」로 **던진다**(그렇게 잡혔다).
       ★★**`{signal}` 에서는 걷혔다**(2026-10-01 · `0332 §3` B3 · 09장 §2 49행) — `excludeFromSignal`
       이 그 사실을 적는다(⇒ `partsSum`/`run` 의 「parts」 처리가 이 칸에서만 **슬롯마다 다른 합**을 낸다). */
    { name: '궁합 ②③④(각 5)', declared: 15, how: 'relationBands', per: 1, times: 3, excludeFromSignal: true },
    {
      name: '보드 3렌즈(각 5)', declared: 15, how: 'no', cls: UNMEASURABLE.OUTSIDE,
      why: '보드 순위는 §4 규칙 소관 — 트레이스에 `board` 층이 없다',
    },
  ],
});

/**
 * ★★`0253` — 궁합 칸이 **곱이 아니게** 됐다: `{attract}` **4**(용신 有無 × 희신 有無 · 밴드 아님) + 슬롯 4 × 관계 밴드 5 = **24**.
 *   ⇒ `0220` 의 「슬롯 5 × 밴드」 바인딩을 **통째로** 갈아 끼운다(⛔`slotFactor` 로 흉내 안 낸다 — 두 부분의 출처가 다르다).
 */
export const BINDING_OVERRIDE = Object.freeze({
  'attract+tension+flow_couple+understand+story': Object.freeze({
    how: 'parts',
    slotFactor: 1,
    why: '`0253` — `{attract}` 는 `relation.natal.aToB.detail` 의 용신·희신 **있음**(4) · 나머지 넷은 관계 방향 밴드 5',
    parts: [
      { name: '`{attract}` 용신 有無 × 희신 有無', declared: 4, how: 'attractPresence' },
      { name: '`{tension}{flow_couple}{understand}{story}` × 관계 밴드 5', declared: 20, how: 'relationBands', per: 1, times: 4 },
    ],
  }),
});

/**
 * ★★**슬롯 곱 밖의 null 칸**(2026-09-29 · `0317 §5 A` · 09장 §2 46행 꼬리
 *   「… × 슬롯 2 = **84** + `{interp}` 오늘 ② (uncertain × null) 1 = **85**」).
 *   uncertain 날은 `today.favor` 가 null 이라 밴드가 없다 — 값이 「모름」인 칸이다(규약 7 · `{signal0}` 행과 같은 꼴).
 *   `{signal}` 은 서지 않는다 ⇒ **`slotFactor` 로 곱하지 않는다**(⛔부분에 섞으면 2 로 세어진다).
 *   ⛔합이 칸 선언과 안 맞으면 `assertParts` 가 던진다 — 장이 이 칸을 내리면 여기가 운다.
 */
export const NULL_CELLS = Object.freeze({
  'signal+interp': Object.freeze([
    Object.freeze({ name: '`{interp}` 오늘 ② (uncertain × null)', declared: 1, how: 'uncertainNull' }),
  ]),
});

/** uncertain 날(`strength.band === 'uncertain'` · `today.favor === null`)이 표본에 있나 — 있으면 그 null 칸이 선다. */
export function uncertainNull(rows) {
  const hit = rows.filter((r) => r.trace.judgment?.strength?.band === 'uncertain' && r.trace.today?.favor === null).length;
  return { nonNull: hit ? 1 : 0, withNull: hit ? 1 : 0, nullable: false, rows: hit };
}

/**
 * ★★`{daeun}` 부분 선언 — **장에서 읽는다**(2026-10-20 · `0364 §12-2` 1 · 손 사본 걷기).
 *   `0220-branch-audit` 의 `daeun` 바인딩은 `currentReason` 을 **3** 으로 손에 박아 뒀고(그 자는 손 0 · 낡은 자),
 *   장이 `{daeun}` 8 → 9 로 움직이자 「부분 합 8 vs 칸 9」로 던졌다. ⇒ `currentReason` 은 **§2-a 규약 5 파싱값**을 쓴다.
 *   ★그러면 `assertParts` 가 **장 안의 두 자리**(§2 `{daeun}` 행 칸 ↔ §2-a 규약 5)를 맞댄다 — 한쪽만 고치면 던진다.
 * @param {string} md 09장 글자(뮤테이션 대조가 구부린 장을 넘긴다)
 */
export function daeunParts(md = readFileSync(CHAPTER, 'utf8')) {
  return Object.freeze([
    /* 09 §2 `{daeun}` 행 「`current.favor.band` 5」 — favor 밴드 다섯(규약 5 의 `favor` 와 같은 축이지만 이 칸의 글자를 따른다). */
    { name: '`current.favor.band`', declared: 5, how: 'arity', path: 'flow.daeun.current.favor.band' },
    { name: '`currentReason`', declared: bandDeclarations(md).decl.get('currentReason'), how: 'arity', path: 'flow.daeun.currentReason' },
  ]);
}

export function bindings(md = readFileSync(CHAPTER, 'utf8')) {
  const out = {};
  for (const [k, v] of Object.entries(B0220)) {
    if (BINDING_OVERRIDE[k]) out[k] = BINDING_OVERRIDE[k];
    else out[k] = PART_OVERRIDE[k] ? { ...v, parts: PART_OVERRIDE[k] } : v;
    if (k === 'daeun') out[k] = { ...out[k], parts: daeunParts(md) };
    if (NULL_CELLS[k]) out[k] = { ...out[k], nullCells: NULL_CELLS[k] };
  }
  return out;
}

/**
 * 부분 합(× 슬롯) + 슬롯 곱 밖 null 칸.
 * ★★**슬롯마다 다른 합**(2026-10-01 · `0332 §3` B3) — 어느 부분이 `excludeFromSignal` 면
 *   「슬롯 2 × 공통 합」 모양이 아니라 **`{interp}`(전부 + null) + `{signal}`(제외분 뺀 것)** 로 센다.
 *   ⛔`slotFactor` 를 그대로 곱하지 않는다 — 곱이면 양쪽 슬롯이 같은 수를 내는 칸에만 맞는 모양이다.
 */
const partsSum = (b) => {
  const all = b.parts.reduce((n, p) => n + p.declared, 0);
  const nulls = (b.nullCells || []).reduce((n, c) => n + c.declared, 0);
  if (b.parts.some((p) => p.excludeFromSignal)) {
    const excluded = b.parts.filter((p) => p.excludeFromSignal).reduce((n, p) => n + p.declared, 0);
    return (all + nulls) + (all - excluded);           // {interp}(전부+null) + {signal}(제외분 뺀 것)
  }
  return all * b.slotFactor + nulls;
};

/** `{attract}` 갈래 — 트레이스의 `relation.natal.aToB` 를 `0253-attract-rule` 규칙으로 가른다(사본 0). null 은 갈래가 아니다(규약 7). */
export function attractPresence(rows) {
  const vals = new Set();
  let nullable = false;
  let pairs = 0;
  for (const r of rows) {
    const rel = r.trace.relation;
    if (!rel) continue;
    pairs += 1;
    const b = attractBranch(rel.natal.aToB);
    if (b) vals.add(b.id); else nullable = true;
  }
  return { nonNull: vals.size, withNull: vals.size + (nullable ? 1 : 0), nullable, sample: [...vals], pairs };
}

/** ★부분 선언의 합 ↔ 칸 선언. 안 맞으면 던진다(장이 움직였는데 부분을 안 고친 것이다). */
export function assertParts(decls = declarations(), binds = bindings()) {
  const checked = [];
  for (const d of decls) {
    const key = d.slots.join('+');
    const b = binds[key];
    if (!b || b.how !== 'parts') continue;
    const sum = partsSum(b);
    if (sum !== declaredOfV2(d.axis)) {
      throw new Error(`0222-branch-audit: 부분 선언의 합이 칸 선언과 다르다 — ${key}: `
        + `부분 합 ${sum} vs 칸 ${declaredOfV2(d.axis)}. ★09장이 움직였는데 부분을 안 고쳤다(조용히 틀릴 자리다)`);
    }
    checked.push({ key, sum, declared: declaredOfV2(d.axis) });
  }
  return checked;
}

/* ══ 3. 재기 — `0220` 의 `run` 을 여기서 다시 세운다(내부 함수라 수입 못 한다) ══ */

function run(b, rows, index) {
  switch (b.how) {
    case 'no': return null;
    case 'arity': { const a = arity(index, b.path); return a || { missing: b.path }; }
    case 'combo': return comboPaths(rows, b.paths);
    case 'comboArray': return comboArray(rows, b.array, b.axes);
    case 'comboFinal': return comboFinal(rows);
    case 'relationBands': {
      const r = relationBands(rows);
      return b.per && b.per > 1 ? { ...r, nonNull: r.nonNull * b.per, withNull: r.withNull * b.per } : r;
    }
    case 'unknowns': return unknowns(rows);
    case 'attractPresence': return attractPresence(rows);
    case 'uncertainNull': return uncertainNull(rows);
    case 'hourPillar': return hourPillar(rows);
    case 'yongshinMethod': return yongshinMethod(rows);
    case 'parts': {
      const parts = b.parts.map((p) => ({ ...p, got: run(p, rows, index) }));
      const measurable = parts.filter((p) => p.got && !p.got.missing);
      const unmeasured = parts.filter((p) => !p.got || p.got.missing);
      const sum = (list, k) => list.reduce((n, p) => n + p.got[k] * (p.times || 1), 0);
      /* ★슬롯 곱 밖 null 칸(`NULL_CELLS`) — 곱하지 않고 더한다. */
      const nulls = (b.nullCells || []).map((c) => ({ ...c, got: run(c, rows, index) }));
      const nsum = (k) => nulls.reduce((n, c) => n + c.got[k], 0);
      /* ★★**슬롯마다 다른 합**(2026-10-01 `0332 §3` B3 · `partsSum` 과 같은 규율) —
         `excludeFromSignal` 이 있으면 「전부 × slotFactor」가 아니라 `{interp}`(전부+null) +
         `{signal}`(제외분 뺀 것) 로 센다. 없으면 옛 모양 그대로(슬롯 2 × 공통 합). */
      const hasSplit = b.parts.some((p) => p.excludeFromSignal);
      const signalParts = hasSplit ? measurable.filter((p) => !p.excludeFromSignal) : measurable;
      const f = b.slotFactor;
      const nonNull = hasSplit
        ? (sum(measurable, 'nonNull') + nsum('nonNull')) + sum(signalParts, 'nonNull')
        : sum(measurable, 'nonNull') * f + nsum('nonNull');
      const withNull = hasSplit
        ? (sum(measurable, 'withNull') + nsum('withNull')) + sum(signalParts, 'withNull')
        : sum(measurable, 'withNull') * f + nsum('withNull');
      const declaredAll = measurable.reduce((n, p) => n + p.declared, 0);
      const declaredExcluded = measurable.filter((p) => p.excludeFromSignal).reduce((n, p) => n + p.declared, 0);
      const declaredMeasured = hasSplit
        ? (declaredAll + nulls.reduce((n, c) => n + c.declared, 0)) + (declaredAll - declaredExcluded)
        : declaredAll * f + nulls.reduce((n, c) => n + c.declared, 0);
      return {
        nonNull,
        withNull,
        nullable: measurable.some((p) => p.got.nullable),
        parts,
        nullCells: nulls,
        partial: unmeasured.length > 0,
        declaredMeasured,
        declaredUnmeasured: unmeasured.reduce((n, p) => n + p.declared, 0) * f,
        slotFactor: f,
      };
    }
    default: throw new Error(`0222-branch-audit: 모르는 how — ${b.how}`);
  }
}

const verdictOf = (declared, got) => (got === declared ? '일치' : (declared > got ? '선언 > 실측' : '선언 < 실측'));

/** 챕터 셀 원문을 근거로 싣는다 — ★내 말이 아니라 **장의 말**이다(사본이 썩지 않는다). */
const cellQuote = (s, n = 96) => String(s).replace(/\s+/g, ' ').trim().slice(0, n);

/**
 * ★규약 5 다섯 밴드 — 선언(§2-a 파싱) ↔ 실측(비null). 산출 표(§3)와 시험(A1)이 **이 한 함수**를 쓴다(두 길 0 · `0364 §12-2` 4).
 * @returns {Array<{band:string, declared:number, got:{nonNull:number, withNull:number, sample?:string[]}, src:string}>}
 */
export function regulation5(rows, index = leafIndex(rows), md = readFileSync(CHAPTER, 'utf8')) {
  const { decl } = bandDeclarations(md);
  const a1 = arity(index, 'today.favor.band');
  const a2 = arity(index, 'judgment.strength.band');
  const a3 = arity(index, 'final.agree');
  const a4 = arity(index, 'flow.daeun.currentReason');
  const rb = relationBands(rows);
  return [
    { band: 'favor', got: a1, src: '`today.favor.band`' },
    { band: 'strength', got: a2, src: `\`judgment.strength.band\` (${a2.sample.join(' · ')})` },
    { band: 'agree', got: a3, src: `\`final.agree\` (${a3.sample.join(' · ')})` },
    { band: '관계 방향', got: rb, src: `\`relation.directional.*.band\` + \`current.*.band\` (${rb.sample.join(' · ')})` },
    { band: 'currentReason', got: a4, src: `\`flow.daeun.currentReason\` (${a4.sample.join(' · ')})` },
  ].map((r) => ({ ...r, declared: decl.get(r.band) }));
}

/**
 * @param {number} n 사람 수(공용 `0218 corpus`)
 * @param {{leap?: boolean}} [o] `leap` — 윤달 몰라요 두 후보 픽스처(`LEAP_FIXTURES`)를 `kind:'leap2'` 로 덧붙인다(기본 켬 ·
 *   `0364 §12-2` 3 · 끄는 것은 뮤테이션 대조용 — 끄면 `currentReason` `leap-unknown` 이 표본에서 사라진다).
 */
export function audit(n = 4000, { leap = true } = {}) {
  const rows = [
    ...corpus(n),
    ...(leap ? LEAP_FIXTURES.map((f, i) => ({ kind: 'leap2', i, trace: f.trace })) : []),
  ];
  const index = leafIndex(rows);
  /* ★선언은 **새 규칙**(`= **N**`)으로 다시 읽는다 — 옛 규칙은 꼬리말에 걸린다(위 `declaredOfV2`). */
  const decls = declarations().map((d) => ({ ...d, declaredOld: d.declared, declared: declaredOfV2(d.axis) }));
  const binds = bindings();
  assertParts(decls, binds);
  const out = [];
  for (const d of decls) {
    const key = d.slots.join('+');
    const b = binds[key];
    if (!b) throw new Error(`0222-branch-audit: 바인딩이 없다 — ${key}`);
    if (b.how !== 'no' && !Number.isInteger(b.slotFactor)) {
      throw new Error(`0222-branch-audit: \`slotFactor\` 가 없다 — ${key}`);
    }
    const got = run(b, rows, index);
    const factor = b.how === 'parts' ? 1 : b.slotFactor;
    const scale = (v) => (b.how === 'parts' ? v : v * factor);
    const against = got && got.parts ? got.declaredMeasured : d.declared;
    out.push({
      ...d, key, binding: b, got, against, factor,
      measured: got && !got.missing ? { nonNull: scale(got.nonNull), withNull: scale(got.withNull) } : null,
    });
  }
  return { rows, index, out, decls };
}

/* ══ 4. 조건 1-b — `{final}` 의 12 를 가른다 ═════════════════════════════ */

/**
 * ★**구조인가 표본인가.** `{signal0}` 은 항등이 있었다(`favor===null` ⟺ `uncertain`).
 * `{final}` 에 그런 항등이 있는지 **필드로** 찾는다 — `agree` 의 어떤 값이 특정 `sajuBand` 와 못 만나나.
 *
 * ⛔가르지 못하면 **「못 가름」이 값이다**(셋 중 하나로 몰지 않는다).
 */
export function finalSplit(rows) {
  const seen = new Map();          // "agree × band" → 판 수
  const agrees = new Set();
  const bands = new Set();
  for (const r of rows) {
    const f = r.trace.final;
    if (!f) continue;
    /* ⚠️★첫 판은 솔로 쪽을 `{agree, band}` 로 만들고 `s.sajuBand` 를 읽어 **유령 밴드 `undefined`** 를 냈다.
     *   (표에 「`undefined` | — | align·cross·open」 이라는 빈 줄이 서서 드러났다.)
     *   ⇒ 두 갈래를 **같은 이름**으로 맞춘다 — 읽는 이름과 만드는 이름이 다르면 조용히 갈라진다. */
    const sides = f.agree ? [{ agree: f.agree, sajuBand: f.sajuBand }] : [f.a, f.b];
    for (const s of sides) {
      if (s.sajuBand === undefined) throw new Error('0222-branch-audit: `sajuBand` 가 없다 — 모양이 바뀌었다');
      const band = s.sajuBand === null ? 'null' : s.sajuBand;
      agrees.add(s.agree);
      bands.add(band);
      const k = `${s.agree} × ${band}`;
      seen.set(k, (seen.get(k) || 0) + 1);
    }
  }
  const missing = [];
  for (const a of [...agrees].sort()) {
    for (const b of [...bands].sort()) if (!seen.has(`${a} × ${b}`)) missing.push(`${a} × ${b}`);
  }
  /* ★항등 후보 — `agree` 는 무엇으로 정해지나. `mergeFinal(favor, tarot)` 이 `sajuBand` 와 `tarotSignal`
   *   로 `agree` 를 낸다. 그러면 **`agree` 와 `sajuBand` 는 독립이 아니다** — 그 규칙을 실측으로 읽는다. */
  const rule = new Map();          // band → agree 집합
  for (const k of seen.keys()) {
    const [a, b] = k.split(' × ');
    if (!rule.has(b)) rule.set(b, new Set());
    rule.get(b).add(a);
  }
  return { seen, agrees: [...agrees].sort(), bands: [...bands].sort(), missing, rule };
}

/* ══ 5. 조건 1-d — 규약 7 판정 여섯을 값으로 ═════════════════════════════ */

/**
 * ★그 슬롯이 정말 **널을 안 쓰는가**. 「안 쓴다」는 두 가지로 나타난다:
 *   ⓐ **널이 나면 슬롯이 통째로 없다**(섹션째·배지째 사라진다) ⇒ 갈래 아님
 *   ⓑ **널이 나도 슬롯이 남고 그 자리에 말이 필요하다** ⇒ 갈래
 * 자는 **널이 나는 판이 있나**와 **널일 때 그 슬롯의 다른 필드가 살아 있나**를 센다.
 */
export function nullUse(rows) {
  const n = (f) => ({ nullRows: 0, total: 0, note: f });
  const s = {
    '{r_today}': n('today.favor'),
    '{signal0}': n('today.favor + strength'),
    '{r_relation}': n('relation'),
    '{score}': n('today.favor.value'),
    '{daeun}': n('flow.daeun.current'),
    '{revealed}': n('today.context[].favor'),
  };
  for (const r of rows) {
    const t = r.trace;
    s['{r_today}'].total += 1; if (t.today.favor === null) s['{r_today}'].nullRows += 1;
    s['{signal0}'].total += 1; if (t.today.favor === null) s['{signal0}'].nullRows += 1;
    s['{r_relation}'].total += 1; if (!t.relation) s['{r_relation}'].nullRows += 1;
    s['{score}'].total += 1; if (t.today.favor === null) s['{score}'].nullRows += 1;
    s['{daeun}'].total += 1; if (t.flow.daeun.current === null) s['{daeun}'].nullRows += 1;
    for (const c of t.today.context || []) {
      s['{revealed}'].total += 1;
      if (c.favor === null) s['{revealed}'].nullRows += 1;
    }
  }
  return s;
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0222');
  const N = Number(arg('n', 4000));
  const { rows, out, decls } = audit(N);
  const { decl: bandDecl, line: bandLine } = bandDeclarations();
  const { verdicts, line: nullLine } = nullVerdicts();
  const ix = leafIndex(rows);
  const rb = relationBands(rows);
  const parts = assertParts(decls, bindings());

  /* ★`Map` 으로 든다 — 객체 키 색인(`cls["일치"]`)은 `silent-read` 의 「수입 동반 교차」 위험군에 든다
   *   (이 파일이 `0220-branch-audit` 을 수입하고 그 판정 어휘가 거기 선언돼 있다). 모르면 **던진다**. */
  const VERDICT_KEYS = Object.freeze(['일치', '선언 > 실측', '선언 < 실측', '못 잰다']);
  const cls = new Map(VERDICT_KEYS.map((k) => [k, []]));
  const bucket = (k) => {
    if (!cls.has(k)) throw new Error(`0222-branch-audit: 모르는 판정 — ${k}`);
    return cls.get(k);
  };
  const nullSplit = [];
  for (const r of out) {
    if (!r.measured) { bucket('못 잰다').push(r); continue; }
    r.vNon = verdictOf(r.against, r.measured.nonNull);
    r.vAll = verdictOf(r.against, r.measured.withNull);
    if (r.vNon !== r.vAll) nullSplit.push(r);
    bucket(r.vNon).push(r);
  }

  const fs2 = finalSplit(rows);
  const nu = nullUse(rows);

  const L = [];
  L.push('# 갈래 검산 v2 — 09장 §2 개정 뒤 (생성물 · ⛔09장 무접촉)');
  L.push('');
  L.push('> `node tools/measure/0222-branch-audit.mjs` 가 만든 **생성물**입니다.');
  L.push('> ★선언은 **전부 09장에서 파싱**해 옵니다 — 규약 5 도, 규약 7 도, 부분 선언의 합도.');
  L.push('> `0220` 은 재는 값만 파싱하고 **곁말은 손으로 베껴** 두었고, 장이 움직이자 그 곁말이 거짓이 됐습니다.');
  L.push('');
  L.push(`## 0. 분모 — 슬롯 **${out.reduce((n, r) => n + r.slots.length, 0)}** · 선언 칸 **${out.length}** · 표본 사람 ${N} · ${rows.length} 판`);
  L.push('');
  L.push('## 1. 판정 — 방향 셋');
  L.push('');
  L.push('| 방향 | 칸 | 슬롯 |');
  L.push('|---|---|---|');
  for (const k of ['일치', '선언 > 실측', '선언 < 실측', '못 잰다']) {
    L.push(`| ${k === '일치' ? k : `**${k}**`} | ${bucket(k).length} | ${bucket(k).reduce((n, r) => n + r.slots.length, 0)} |`);
  }
  L.push('');
  L.push(`★**어긋난 칸 ${bucket('선언 > 실측').length + bucket('선언 < 실측').length}**`
    + ` (일치 ${bucket('일치').length} · 못 잰다 ${bucket('못 잰다').length}).`);
  L.push(`⚠️널 규약에 판정이 갈리는 칸 ${nullSplit.length} — ${nullSplit.map((r) => `\`{${r.slots[0]}}\``).join(' · ') || '없음'}`);
  L.push('');
  L.push('## 2. 전수 표 — ★근거는 **장의 말**(챕터 셀 원문)이다');
  L.push('');
  L.push('| 어디 | 슬롯 | 선언 | 실측(비null) | 실측(널포함) | 방향 | 09장 조건 축 칸(원문) |');
  L.push('|---|---|---|---|---|---|---|');
  for (const r of out) {
    const name = r.slots.map((s) => `\`{${s}}\``).join(' ');
    const q = cellQuote(r.axis);
    if (!r.measured) {
      const why = r.got && r.got.missing ? `★출처 필드가 트레이스에 없다 — \`${r.got.missing}\`` : `**못 잰다**(${r.binding.cls})`;
      L.push(`| ${r.where} | ${name} | ${r.declared} | — | — | **못 잰다** | ${why} · ${q} |`);
      continue;
    }
    const v = r.vNon === r.vAll ? `**${r.vNon}**` : `**${r.vNon}** / 널포함 **${r.vAll}**`;
    const dec = r.against === r.declared ? String(r.declared)
      : `${r.declared} → **${r.against}**(못 잰 ${r.got.declaredUnmeasured} 뺌)`;
    L.push(`| ${r.where} | ${name} | ${dec} | **${r.measured.nonNull}** | ${r.measured.withNull} | ${v} | ${q} |`);
  }
  L.push('');
  L.push('## 3. 규약 5 다섯 밴드 — ★**선언을 §2-a 에서 파싱했다**');
  L.push('');
  L.push('| 밴드 | 규약 5 선언(파싱) | 실측(비null) | 실측(널포함) | 근거 |');
  L.push('|---|---|---|---|---|');
  /* ★`0364 §12-2` 4 — 표와 시험(A1)이 **같은 함수**(`regulation5`)를 쓴다(두 길 0). */
  const r5 = regulation5(rows, ix);
  for (const r of r5) {
    const ok = r.declared === r.got.nonNull ? '' : ' ★**어긋남**';
    const nm = r.band === '관계 방향' ? r.band : `\`${r.band}\``;
    L.push(`| ${nm} | **${r.declared}** | ${r.got.nonNull}${ok} | ${r.got.withNull} | ${r.src} |`);
  }
  L.push('');
  const bad5 = r5.filter((r) => r.declared !== r.got.nonNull);
  const a4 = r5.find((r) => r.band === 'currentReason').got;
  L.push(`★**규약 5 다섯 중 어긋나는 것 ${bad5.length}**${bad5.length ? ` — ${bad5.map((r) => r.band).join(' · ')}` : ' — 전부 일치(개정이 맞았다)'}.`);
  L.push('');
  L.push('## 4. 부분 선언의 합 ↔ 칸 선언 — ★안 맞으면 자가 **던진다**');
  L.push('');
  L.push('| 칸 | 부분 합 | 칸 선언 |');
  L.push('|---|---|---|');
  for (const p of parts) L.push(`| \`${p.key}\` | ${p.sum} | ${p.declared} |`);
  L.push('');
  L.push('| 칸 | 부분 | 선언 | 실측 | 방향 |');
  L.push('|---|---|---|---|---|');
  for (const r of out) {
    if (!r.got || !r.got.parts) continue;
    for (const p of r.got.parts) {
      const name = r.slots.map((s) => `\`{${s}}\``).join(' ');
      if (!p.got || p.got.missing) { L.push(`| ${name} | ${p.name} | ${p.declared} | — | **못 잰다** — ${p.why || ''} |`); continue; }
      const g = p.got.nonNull * (p.times || 1);
      L.push(`| ${name} | ${p.name} | ${p.declared} | **${g}** | **${verdictOf(p.declared, g)}** |`);
    }
  }
  L.push('');
  L.push('## 5. ★조건 1-b — `{final}` 의 15 vs 12: **구조인가 표본인가**');
  L.push('');
  L.push(`\`agree\` ${fs2.agrees.length}종(${fs2.agrees.join(' · ')}) × \`sajuBand\` ${fs2.bands.length}종(${fs2.bands.join(' · ')})`
    + ` — 곱하면 ${fs2.agrees.length * fs2.bands.length}, 실제로 난 조합 **${fs2.seen.size}**.`);
  L.push('');
  L.push('| `sajuBand` | 그 밴드에서 난 `agree` | 못 난 `agree` |');
  L.push('|---|---|---|');
  for (const b of fs2.bands) {
    const got = [...(fs2.rule.get(b) || [])].sort();
    const miss = fs2.agrees.filter((a) => !got.includes(a));
    L.push(`| \`${b}\` | ${got.join(' · ') || '—'} | ${miss.length ? `**${miss.join(' · ')}**` : '없음'} |`);
  }
  L.push('');
  L.push(`못 난 조합 **${fs2.missing.length}**: ${fs2.missing.map((m) => `\`${m}\``).join(' · ') || '없음'}`);
  L.push('');
  L.push('## 6. ★조건 1-d — 규약 7 판정 여섯을 값으로');
  L.push('');
  L.push('| 슬롯 | 규약 7 판정(파싱) | 널이 나는 판 | 뜻 |');
  L.push('|---|---|---|---|');
  for (const [slot, isBranch] of verdicts) {
    const k = `{${slot}}`;
    const u = nu[k];
    const rate = u ? `${u.nullRows} / ${u.total}` : '—';
    L.push(`| \`${k}\` | ${isBranch ? '**갈래다**' : '아니다'} | ${rate} | ${u ? u.note : ''} |`);
  }
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'branch-audit-v2.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('표본', `사람 ${N} · ${rows.length} 판`);
  say('선언 칸', out.length);
  say('일치', bucket('일치').length);
  say('★선언 > 실측', `${bucket('선언 > 실측').length} — ${bucket('선언 > 실측').map((r) => r.slots[0]).join(' ') || '없음'}`);
  say('★선언 < 실측', `${bucket('선언 < 실측').length} — ${bucket('선언 < 실측').map((r) => r.slots[0]).join(' ') || '없음'}`);
  say('못 잰다', bucket('못 잰다').length);
  /* ★곁말도 **파싱한 값**으로 찍는다(손 사본 0) — `0220` 이 여기서 썩었다. */
  say('관계 방향 밴드', `${rb.nonNull} (규약 5 선언 ${bandDecl.get('관계 방향')})`);
  const sig = out.find((r) => r.key === 'signal0');
  say('signal0 조합', `${sig.measured.withNull} (선언 ${sig.declared})`);
  say('currentReason', `${a4.nonNull} 비null (선언 ${bandDecl.get('currentReason')})`);
  say('규약 5 어긋남', bad5.length);
  say('★{final} 못 난 조합', `${fs2.missing.length} — ${fs2.missing.join(' · ') || '없음'}`);
  say('산출', `${OUT}/branch-audit-v2.md`);
  void bandLine; void nullLine;
}
