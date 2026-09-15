#!/usr/bin/env node
/**
 * 0248 조건 1-d·1-e — ★**`{understand}` 밴드 규칙(07장 §4-1-2)을 자로 세운다**(⛔배선 0 · 규칙만).
 *
 * ★**규칙**(07장 §4-1-2 그대로): `directional.aToB.band` 와 `directional.bToA.band` 중 **나쁜 쪽**(favor 5단) ·
 *   한 방향이 **성립 안 하면** 성립하는 한 방향 · **둘 다** 안 하면 ⛔**이해 걸음이 서지 않는다**(`null` · 제3조).
 * ★**잘못된 꼴 셋**(장이 이유를 적어 막은 것): ① `current.a/b` 로 고른다 ② `pairScore.value` 를 밴드로 **접는다**(새 경계) ③ 두 값의 **평균**.
 *   ⇒ 표본에서 규칙과 **다른 밴드를 내는 판이 1 이상**이면 그 꼴을 **문다**.
 * ★**독립 재계산**(⛔구현을 베끼지 않는다): 두 방향이 다 있을 때 규칙의 밴드 = `pairScore(...).why.weakerSide` 가 가리키는 방향의 밴드인가.
 *
 * ── ⚠️★「성립 안 함」(07장 §4 의 `partial`)이 **엔진에서 무엇인지 장이 안 적었다** — 읽기 셋을 **갈라** 센다 ──
 *   · **ⓝ 값 없음** — `directional[방향] === null`(그 방향의 **자(용신)가 없다** · `strength.band === 'uncertain'`)
 *   · **ⓗ 생시 모름** — 그 방향 **자 쪽 사람**의 `input.confidence.birthTime === 'unknown'`
 *     (07장 §4 「제3자 — 시주·성별 없다 ⇒ 항상 `partial`」)
 *   · **ⓟ 정밀 partial** — 그 방향 **자 쪽 사람**의 `calendar.precision.month` 또는 `.day` 가 `'partial'`(엔진 `precisionAt` · 절입 경계·야자시)
 *   ★**자 쪽**: `aToB` 는 **A 의 자**로 잰다(07장 §1-b) ⇒ A 가 성립 안 하면 `aToB` 가 빠진다(07장 §4 표 「A full · B partial ⇒ `aToB` 성립」).
 *   ⛔**셋 중 무엇이 장의 뜻인지 코드가 안 고른다** — 셋 다 낸다(감독 자리).
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **판** 하나 = 사람 **두 명의 짝** 한 개(`judgePair` 한 번).
 *   · **방향** 하나 = `aToB` 또는 `bToA`.
 *
 * ⚠️**못 보는 것**: 표본의 **생시 모름 비율**은 **입력 설계**다(`0196` 과 같은 시드·같은 뽑기 — `HOURS` 10 칸 중 1 칸이 모름) ⇒
 *   ⓗ 의 수는 **제품 사용자 분포가 아니다** · 화면 렌더 · 문구가 좋은가.
 *
 * 실행: node tools/measure/0248-understand-band.mjs [--pairs=1000]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../../engine/judge.js';
import { pairScore } from '../../engine/relation-judgment.js';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0248-understand-band: ${msg}`); };
export const WHEN = '2026-09-07';

/** favor 5단의 **나쁨 순위** — ⛔손으로 안 적는다: `FAVOR_BANDS` 는 좋은 것부터 적혀 있다. */
export const RANK = Object.freeze(Object.fromEntries(FAVOR_BANDS.map((b, i) => [b.band, FAVOR_BANDS.length - 1 - i])));
const worse = (x, y) => (RANK[x] <= RANK[y] ? x : y);

/**
 * ★★**규칙** — 07장 §4-1-2.
 * @param {object} relation `relationJudgment` 산출
 * @param {{aOff?:boolean, bOff?:boolean}} [off] 그 방향이 **성립 안 함**(읽기 ⓗ·ⓟ 에서 쓴다)
 */
export function understandBand(relation, { aOff = false, bOff = false } = {}) {
  const d = relation.directional;
  const from = [];
  if (d.aToB && !aOff) from.push('aToB');
  if (d.bToA && !bOff) from.push('bToA');
  if (!from.length) return { band: null, from };
  const band = from.map((k) => d[k].band).reduce(worse);
  return { band, from };
}

const toBand = (value) => (FAVOR_BANDS.find((b) => value >= b.min) || FAVOR_BANDS[FAVOR_BANDS.length - 1]).band;

/** ★**잘못된 꼴 셋** — 장이 막은 것. 표본에서 규칙과 **달라지는 판**이 있어야 그 꼴을 문다. */
export const WRONG = Object.freeze({
  current: (rel) => {
    const bs = [rel.current.a, rel.current.b].filter((x) => x && x.band).map((x) => x.band);
    return bs.length ? bs.reduce(worse) : null;
  },
  pairScoreFold: (rel) => {
    const s = pairScore(rel);
    if (!s) return null;
    const cuts = ['hard', 'caution', 'neutral', 'smooth', 'good'];
    return cuts[Math.min(cuts.length - 1, Math.floor(s.value / 20))];
  },
  average: (rel) => {
    const vs = [rel.directional.aToB, rel.directional.bToA].filter(Boolean).map((x) => x.value);
    return vs.length ? toBand(vs.reduce((a, b) => a + b, 0) / vs.length) : null;
  },
});

/** 표본 — ★`0196-relation-score-candidates` 와 **같은 시드·같은 뽑기**(그 자는 모듈 맨 위에서 돌아 수입할 수 없다 · 다시 적었다). */
export function samplePairs(n = 1000) {
  let seed = 20260907;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const fx = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-ilju-1940-2030.json'), 'utf8'));
  const HOURS = [undefined, 0, 3, 6, 9, 12, 15, 18, 21, 23];
  const draw = () => {
    const row = fx.days[Math.floor(rnd() * fx.days.length)];
    const hour = HOURS[Math.floor(rnd() * HOURS.length)];
    return hour === undefined ? { birth: row.date } : { birth: row.date, hour };
  };
  const out = [];
  for (let i = 0; i < n; i += 1) out.push([draw(), draw()]);
  return out;
}

/** 한 사람 트레이스에서 읽기 ⓗ·ⓟ — ⛔칸이 없으면 **던진다**(추측으로 채우지 않는다). */
export function offOf(trace) {
  const conf = trace && trace.input && trace.input.confidence;
  const prec = trace && trace.calendar && trace.calendar.precision;
  if (!conf || !('birthTime' in conf)) die('트레이스에 `input.confidence.birthTime` 이 없다');
  if (!prec || !('month' in prec) || !('day' in prec)) die('트레이스에 `calendar.precision.month/day` 가 없다');
  return { hour: conf.birthTime === 'unknown', precision: prec.month === 'partial' || prec.day === 'partial' };
}

export function measure(n = 1000) {
  const pairs = samplePairs(n);
  const reading = { null: { one: 0, both: 0 }, hour: { one: 0, both: 0 }, precision: { one: 0, both: 0 } };
  const bites = { current: 0, pairScoreFold: 0, average: 0 };
  let bothPresent = 0;
  let weakerAgree = 0;
  const bandDist = {};
  for (const [a, b] of pairs) {
    const r = judgePair(a, b, WHEN);
    const rel = r.relation;
    const oa = offOf(r.a);
    const ob = offOf(r.b);
    const count = (key, aOff, bOff) => {
      if (aOff && bOff) reading[key].both += 1;
      else if (aOff || bOff) reading[key].one += 1;
    };
    count('null', !rel.directional.aToB, !rel.directional.bToA);
    count('hour', oa.hour || !rel.directional.aToB, ob.hour || !rel.directional.bToA);
    count('precision', oa.precision || !rel.directional.aToB, ob.precision || !rel.directional.bToA);
    const u = understandBand(rel);
    bandDist[u.band ?? 'null'] = (bandDist[u.band ?? 'null'] || 0) + 1;
    for (const k of Object.keys(WRONG)) if (WRONG[k](rel) !== u.band) bites[k] += 1;
    if (rel.directional.aToB && rel.directional.bToA) {
      bothPresent += 1;
      const s = pairScore(rel);
      const side = s.why.weakerSide.side === 'a' ? 'aToB' : 'bToA';
      if (rel.directional[side].band === u.band) weakerAgree += 1;
    }
  }
  return {
    pairs: pairs.length,
    reading,
    bites,
    bitten: Object.values(bites).filter((x) => x > 0).length,
    wrongForms: Object.keys(WRONG).length,
    bothPresent,
    weakerAgree,
    bandDist,
  };
}

export function report(m = measure()) {
  const pc = (x) => `${((100 * x) / m.pairs).toFixed(1)}%`;
  const L = [];
  L.push('# `{understand}` 밴드 규칙 — 07장 §4-1-2 (생성물 · `0248` 조건 1-d·1-e)');
  L.push('');
  L.push('> `node tools/measure/0248-understand-band.mjs` 가 만든 **생성물**입니다. ⛔**배선 0** — 규칙만 세웠습니다.');
  L.push('');
  L.push('## 1-d 규칙이 잘못된 꼴을 무나');
  L.push('');
  L.push('| 잘못된 꼴 | 규칙과 다른 밴드를 낸 판 | 무나 |');
  L.push('|---|---|---|');
  for (const [k, v] of Object.entries(m.bites)) L.push(`| \`${k}\` | ${v} / ${m.pairs} | ${v > 0 ? '**문다**' : '⛔**못 문다**'} |`);
  L.push('');
  L.push(`★**무는 꼴 ${m.bitten} / ${m.wrongForms}** · 독립 재계산(두 방향이 다 있는 판 **${m.bothPresent}**): 규칙 밴드 = \`weakerSide\` 쪽 밴드 **${m.weakerAgree} / ${m.bothPresent}**`);
  L.push('');
  L.push(`밴드 분포: ${Object.entries(m.bandDist).map(([b, c]) => `\`${b}\` ${c}`).join(' · ')}`);
  L.push('');
  L.push(`## 1-e 성립 안 하는 판 — ★읽기 셋(분모 **${m.pairs}** 판)`);
  L.push('');
  L.push('| 읽기 | 한쪽만 | 둘 다(= 이해 걸음이 안 선다) |');
  L.push('|---|---|---|');
  L.push(`| ⓝ 값 없음(\`directional\` null) | ${m.reading.null.one}(${pc(m.reading.null.one)}) | ${m.reading.null.both}(${pc(m.reading.null.both)}) |`);
  L.push(`| ⓗ 생시 모름(+ ⓝ) | ${m.reading.hour.one}(${pc(m.reading.hour.one)}) | ${m.reading.hour.both}(${pc(m.reading.hour.both)}) |`);
  L.push(`| ⓟ 정밀 partial(+ ⓝ) | ${m.reading.precision.one}(${pc(m.reading.precision.one)}) | ${m.reading.precision.both}(${pc(m.reading.precision.both)}) |`);
  L.push('');
  L.push('⚠️★**ⓗ 의 수는 입력 설계다** — 표본은 `0196` 과 같은 뽑기라 사람마다 **생시 모름이 1/10** 이다. 제품의 실제 비율이 아니다.');
  L.push('⚠️★**제3자(저장된 사람)는 07장 §4 가 「항상 partial」**이라 적었다 ⇒ 읽기 ⓗ 라면 상대가 제3자인 짝은 **언제나 한쪽만** — `bToA` 가 빠진다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const nArg = process.argv.find((a) => a.startsWith('--pairs='));
  const m = measure(nArg ? Number(nArg.slice('--pairs='.length)) : 1000);
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0248'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0248/understand-band.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  console.log('  ⛔배선 0 — 07장 §4-1-2 규칙만 세웠다.');
  say('판(분모)', m.pairs);
  say('1-d ★무는 잘못된 꼴', `${m.bitten} / ${m.wrongForms}  (${Object.entries(m.bites).map(([k, v]) => `${k} ${v}`).join(' · ')})`);
  say('    독립 재계산 weakerSide', `${m.weakerAgree} / ${m.bothPresent}`);
  say('    밴드 분포', Object.entries(m.bandDist).map(([b, c]) => `${b} ${c}`).join(' · '));
  say('1-e ⓝ 값 없음 한쪽 · 둘 다', `${m.reading.null.one} · ${m.reading.null.both}`);
  say('    ⓗ 생시 모름 한쪽 · 둘 다', `${m.reading.hour.one} · ${m.reading.hour.both}`);
  say('    ⓟ 정밀 partial 한쪽 · 둘 다', `${m.reading.precision.one} · ${m.reading.precision.both}`);
  say('산출', '_workspace/0248/understand-band.md');
  console.log('');
  const ok = m.bitten === m.wrongForms && m.weakerAgree === m.bothPresent;
  console.log(ok ? 'PASS' : '⛔FAIL — 잘못된 꼴을 못 물거나 독립 재계산이 어긋난다');
  process.exit(ok ? 0 : 1);
}
