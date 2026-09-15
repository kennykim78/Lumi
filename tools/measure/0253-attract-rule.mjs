#!/usr/bin/env node
/**
 * 0253 조건 ② — ★★**`{attract}` 고르는 규칙을 자로**(용신 有無 × 희신 有無 · null 이면 **걸음 안 섬**).
 *
 * ★**규칙**(감독 `0253 §1-ⓐ` · 09장 §2 표 · 규약 7): `relation.natal.aToB.detail` 에서
 *   **용신 有無** = `yong > 0` · **희신 有無** = `heeCount > 0` ⇒ 넷 중 하나. `natal.aToB === null`(용신 없음) ⇒ **갈래가 아니다**.
 *   ⛔`count` 8 을 접지 않는다 · ⛔`count/total` 14 를 갈래로 삼지 않는다 · ⛔쌍 30 을 쓰지 않는다.
 *
 * ★★**이 자가 무는 것**(규율: 바꿔서 안 울면 잣대가 없다):
 *   ① **정의대로 다시 계산**한 값과 1,000 판 전부 같다 — `detail` 을 안 읽고 **B 의 원국 counts** 를 A 의 용신·희신 오행으로 직접 센다.
 *   ② ★**틀린 꼴 넷**이 각각 **0 이 아닌 판**에서 갈린다 — 안 갈리면 그 꼴을 못 무는 자다.
 *      `bandFold`(비를 문턱으로 접는다 — 감독이 금한 꼴) · `countFold`(합을 접는다) · `swap`(용신↔희신) · `favorBand`(방향 밴드를 빌린다).
 *
 * ── ★단위 ─────────────────────────────────────────────────────────────
 *   · **판** = 짝 하나(`0248-understand-band.samplePairs` · 시드 고정 · `0252` 와 같은 표본).
 *   · **갈래** = `ATTRACT_BRANCHES` 넷 중 하나 · 또는 `null`(걸음 안 섬).
 *
 * ⚠️**못 보는 것**: 문구가 **뜻에 맞나**(감독 자리) · 표본 밖 분포 · `natal.bToA`(「나 = A」 전제 · 07장 §1-b).
 *
 * 실행: node tools/measure/0253-attract-rule.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../../engine/judge.js';
import { samplePairs, WHEN } from './0248-understand-band.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0253-attract-rule: ${msg}`); };

/**
 * 갈래 넷 — ★**차례는 발주 `0253 §1-ⓑ` 표 차례**(`label` 이 그 표의 `갈래` 칸 글자다 · 시험이 발주를 읽어 견준다).
 *   `id` 는 재료표 갈래 이름에 붙는다(` · ` 로 쪼개는 자가 있어 가운뎃점만 쓴다).
 */
export const ATTRACT_BRANCHES = Object.freeze([
  Object.freeze({ id: '용신有·희신有', label: '용신 있음 · 희신 있음', yong: true, hee: true }),
  Object.freeze({ id: '용신有·희신無', label: '용신 있음 · 희신 없음', yong: true, hee: false }),
  Object.freeze({ id: '용신無·희신有', label: '용신 없음 · 희신 있음', yong: false, hee: true }),
  Object.freeze({ id: '용신無·희신無', label: '용신 없음 · 희신 없음', yong: false, hee: false }),
]);

/** 한 판의 `natal.aToB` → 갈래 하나 · `null`(걸음 안 섬). ⛔모르는 모양이면 던진다. */
export function attractBranch(nat) {
  if (nat === null) return null;
  if (!nat || !nat.detail || typeof nat.detail.yong !== 'number' || typeof nat.detail.heeCount !== 'number') {
    die(`모르는 모양 — ${JSON.stringify(nat).slice(0, 120)}`);
  }
  const yong = nat.detail.yong > 0;
  const hee = nat.detail.heeCount > 0;
  return ATTRACT_BRANCHES.find((b) => b.yong === yong && b.hee === hee);
}

/** ★정의대로 다시 — `detail` 을 안 읽는다. A 의 용신·희신 오행을 **B 원국 counts** 에서 직접 센다. */
export function attractFromTrace(r) {
  const j = r.a.judgment && r.a.judgment.yongshin;             // `judgePair` 가 관계에 넘기는 그 판단(el · hee)
  if (!j) return null;
  const counts = r.b.natal && r.b.natal.elements && r.b.natal.elements.counts;   // B 트레이스 04 층(사실)의 원국 오행 개수
  if (!counts) die('B 트레이스에 `natal.elements.counts` 가 없다 — 엔진 모양이 바뀌었다');
  const yong = (counts[j.el] || 0) > 0;
  const hee = (counts[j.hee] || 0) > 0;
  return ATTRACT_BRANCHES.find((b) => b.yong === yong && b.hee === hee);
}

const pick = (yong, hee) => ATTRACT_BRANCHES.find((b) => b.yong === yong && b.hee === hee);

/** ★틀린 꼴 넷 — 각자 「그럴듯하게」 넷을 낸다. 규칙과 **갈린 판**이 0 이면 이 자가 그 꼴을 못 문다. */
export const WRONG = Object.freeze({
  /** 비(`count/total`)를 문턱으로 접는다 — ⛔감독이 금한 「새 판단 층」. */
  bandFold: (r) => {
    const n = r.relation.natal.aToB;
    if (n === null) return null;
    const q = n.count / n.total;
    return q >= 0.5 ? pick(true, true) : q >= 0.25 ? pick(true, false) : q > 0 ? pick(false, true) : pick(false, false);
  },
  /** 합(`count`)을 접는다 — 용신·희신을 **따로** 안 본다. */
  countFold: (r) => {
    const n = r.relation.natal.aToB;
    if (n === null) return null;
    return n.count >= 3 ? pick(true, true) : n.count === 2 ? pick(true, false) : n.count === 1 ? pick(false, true) : pick(false, false);
  },
  /** 용신과 희신을 바꿔 읽는다. */
  swap: (r) => {
    const n = r.relation.natal.aToB;
    if (n === null) return null;
    return pick(n.detail.heeCount > 0, n.detail.yong > 0);
  },
  /** 방향 밴드(`directional.aToB.band`)를 빌린다 — 출처가 다르다. */
  favorBand: (r) => {
    const d = r.relation.directional.aToB;
    if (d === null) return null;
    return { good: pick(true, true), smooth: pick(true, false), neutral: pick(false, true), caution: pick(false, false), hard: pick(false, false) }[d.band]
      || die(`모르는 밴드 — ${d.band}`);
  },
});

const idOf = (b) => (b ? b.id : 'null');

export function measure(n = 1000) {
  const pairs = samplePairs(n);
  const dist = Object.fromEntries([...ATTRACT_BRANCHES.map((b) => [b.id, 0]), ['null', 0]]);
  let agree = 0;
  const disagree = [];
  const wrong = Object.fromEntries(Object.keys(WRONG).map((k) => [k, 0]));
  for (const [a, b] of pairs) {
    const r = judgePair(a, b, WHEN);
    const got = attractBranch(r.relation.natal.aToB);
    const re = attractFromTrace(r);
    dist[idOf(got)] += 1;
    if (idOf(got) === idOf(re)) agree += 1;
    else if (disagree.length < 5) disagree.push({ got: idOf(got), re: idOf(re) });
    for (const [k, f] of Object.entries(WRONG)) if (idOf(f(r)) !== idOf(got)) wrong[k] += 1;
  }
  return { pairs: pairs.length, dist, agree, disagree, wrong };
}

export function report(m = measure()) {
  const L = [];
  L.push('# `{attract}` 고르는 규칙 (생성물 · `0253` 조건 ②)');
  L.push('');
  L.push('> `node tools/measure/0253-attract-rule.mjs` 가 만든 **생성물**입니다. 규칙: 용신 有無 × 희신 有無 · null 이면 걸음 안 섬.');
  L.push('');
  L.push(`판 **${m.pairs}** · 정의대로 다시 센 값과 같은 판 **${m.agree}**`);
  L.push('');
  L.push('| 갈래 | 판 |');
  L.push('|---|---|');
  for (const b of ATTRACT_BRANCHES) L.push(`| ${b.label} | **${m.dist[b.id]}** |`);
  L.push(`| ⛔null(걸음 안 섬) | **${m.dist.null}** |`);
  L.push('');
  L.push('| 틀린 꼴 | 규칙과 갈린 판 |');
  L.push('|---|---|');
  for (const [k, v] of Object.entries(m.wrong)) L.push(`| \`${k}\` | **${v}** |`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0253'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0253/attract-rule.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  say('판 · 정의대로 다시 센 값과 같다', `${m.pairs} · ${m.agree}`);
  for (const b of ATTRACT_BRANCHES) say(`  ${b.label}`, m.dist[b.id]);
  say('  ⛔null(걸음 안 섬)', m.dist.null);
  for (const [k, v] of Object.entries(m.wrong)) say(`틀린 꼴 ${k} — 갈린 판`, v);
  say('산출', '_workspace/0253/attract-rule.md');
  console.log('');
  console.log(m.agree === m.pairs && Object.values(m.wrong).every((v) => v > 0) ? 'PASS' : '⛔FAIL');
}
