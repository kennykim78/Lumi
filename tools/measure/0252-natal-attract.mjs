#!/usr/bin/env node
/**
 * 0252 §3 ①② — ★**`natal.aToB` 가 실제로 몇 가지로 갈리나**(⛔경계를 긋지 않는다 — **있는 것을 센다**) · `bToA` null 의 원인.
 *
 * ★**왜** — `{attract}` 의 출처 `relation.natal.aToB` 는 밴드가 아니라 `{count, detail, total}` 이다(`0251 §2` · 0 / 1,000).
 *   감독 판정(`0252 §2-ⓐ`): 새 경계(문턱)는 **새 판단 층**이라 안 긋는다 ⇒ **`natal` 이 이미 가르는 것**에서만 갈래가 온다.
 *   ⇒ 이 자는 그 「이미 가르는 것」을 **센다**: `count/total` 의 서로 다른 값 · `detail` 이 용신·희신을 **각각** 가르나.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **판** 하나 = 짝 한 개(`judgePair` · `0196` 과 같은 뽑기 = `0248-understand-band.samplePairs`).
 *   · **값** 하나 = 한 판의 `natal.aToB` 에서 뽑은 **튜플**(아래 축마다 따로).
 *   · 축: `count/total`(비) · `count`(합) · `total`(6|8 = 3주|4주) · `yong`(용신 개수) · `heeCount`(희신 개수) · `(yong,heeCount)` 쌍 · `giCount`(기신 개수).
 *
 * ── ②(한 줄) ─────────────────────────────────────────────────────────
 *   `directional.bToA === null` 인 판마다 **B 의 자**가 왜 없는지: `b.judgment.strength.band` · `b.judgment.yongshin` 이 null 인가.
 *
 * ⚠️**못 보는 것**: 어느 갈래가 **뜻이 있나**(⛔감독 · 09장) · 표본 밖 분포 · `natal.bToA`(대칭 방향 · 같은 모양이라 따로 안 셌다).
 *
 * 실행: node tools/measure/0252-natal-attract.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../../engine/judge.js';
import { samplePairs, WHEN } from './0248-understand-band.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0252-natal-attract: ${msg}`); };

/** 축마다 값 → 판 수. ⛔값을 접지 않는다(비는 **분수 글자 그대로** `2/8` — 1/4 와 2/8 을 같게 보지 않는다 · 같은지는 따로 센다). */
export const AXES = Object.freeze({
  ratio: (n) => `${n.count}/${n.total}`,
  ratioReduced: (n) => { const g = gcd(n.count, n.total); return n.count === 0 ? '0' : `${n.count / g}/${n.total / g}`; },
  count: (n) => String(n.count),
  total: (n) => String(n.total),
  yong: (n) => String(n.detail.yong),
  heeCount: (n) => String(n.detail.heeCount),
  yongHee: (n) => `${n.detail.yong},${n.detail.heeCount}`,
  giCount: (n) => String(n.detail.giCount),
});
function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

/** 한 판의 `natal.aToB` 가 **이 자가 아는 모양**인가 — 모르면 던진다(추측으로 세지 않는다). */
export function checkShape(n) {
  if (n === null) return false;
  if (typeof n.count !== 'number' || typeof n.total !== 'number' || !n.detail) die(`모르는 모양 — ${JSON.stringify(n).slice(0, 120)}`);
  for (const k of ['yong', 'heeCount', 'giCount']) if (typeof n.detail[k] !== 'number') die(`detail.${k} 가 수가 아니다`);
  if (n.detail.yong + n.detail.heeCount !== n.count) die('count ≠ yong + heeCount — 엔진이 바뀌었다');
  return true;
}

export function measure(n = 1000) {
  const pairs = samplePairs(n);
  const dist = Object.fromEntries(Object.keys(AXES).map((k) => [k, {}]));
  let present = 0;
  let nullish = 0;
  const bNull = [];
  for (const [a, b] of pairs) {
    const r = judgePair(a, b, WHEN);
    const nat = r.relation.natal.aToB;
    if (checkShape(nat)) {
      present += 1;
      for (const [k, f] of Object.entries(AXES)) { const v = f(nat); dist[k][v] = (dist[k][v] || 0) + 1; }
    } else nullish += 1;
    if (r.relation.directional.bToA === null) {
      bNull.push({
        bHour: b.hour === undefined ? null : b.hour,
        strength: r.b.judgment && r.b.judgment.strength ? r.b.judgment.strength.band : '(없음)',
        yongshinNull: !(r.b.judgment && r.b.judgment.yongshin),
      });
    }
  }
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort((x, y) => y[1] - x[1]));
  return {
    pairs: pairs.length,
    present,
    nullish,
    distinct: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, Object.keys(v).length])),
    dist: Object.fromEntries(Object.entries(dist).map(([k, v]) => [k, sorted(v)])),
    bNull,
    bNullCause: bNull.reduce((o, x) => { const key = `strength=${x.strength} · yongshin ${x.yongshinNull ? 'null' : '있음'}`; o[key] = (o[key] || 0) + 1; return o; }, {}),
  };
}

export function report(m = measure()) {
  const L = [];
  L.push('# `natal.aToB` 가 이미 가르는 것 · `bToA` null 의 원인 (생성물 · `0252 §3` ①②)');
  L.push('');
  L.push('> `node tools/measure/0252-natal-attract.mjs` 가 만든 **생성물**입니다. ⛔경계를 긋지 않았습니다 — 셌습니다.');
  L.push('');
  L.push(`판 **${m.pairs}** · \`natal.aToB\` 가 선 판 **${m.present}** · null **${m.nullish}**`);
  L.push('');
  L.push('| 축 | 서로 다른 값 | 분포(판 · 많은 차례) |');
  L.push('|---|---|---|');
  for (const k of Object.keys(AXES)) L.push(`| \`${k}\` | **${m.distinct[k]}** | ${Object.entries(m.dist[k]).map(([v, c]) => `\`${v}\` ${c}`).join(' · ')} |`);
  L.push('');
  L.push('## ② `bToA` null 의 원인');
  L.push('');
  L.push(`null 판 **${m.bNull.length}** — ${Object.entries(m.bNullCause).map(([k, v]) => `${k}: **${v}**`).join(' · ') || '없음'}`);
  for (const x of m.bNull) L.push(`- B 시주 ${x.bHour === null ? '없음' : x.bHour} · strength \`${x.strength}\` · 용신 ${x.yongshinNull ? 'null' : '있음'}`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0252'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0252/natal-attract.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  console.log('  ⛔경계를 긋지 않았다 — natal 이 이미 가르는 것을 셌다.');
  say('판 · 선 판 · null', `${m.pairs} · ${m.present} · ${m.nullish}`);
  for (const k of Object.keys(AXES)) say(`  ${k} 서로 다른 값`, `${m.distinct[k]}  (${Object.entries(m.dist[k]).slice(0, 9).map(([v, c]) => `${v}:${c}`).join(' ')}${Object.keys(m.dist[k]).length > 9 ? ' …' : ''})`);
  say('② bToA null 판', m.bNull.length);
  for (const [k, v] of Object.entries(m.bNullCause)) say(`    ${k}`, v);
  say('산출', '_workspace/0252/natal-attract.md');
  console.log('');
  console.log('PASS(측정)');
}
