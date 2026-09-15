#!/usr/bin/env node
/**
 * 0250 — ★★**첫 통(`daily-people` + `relation-axes` → `{attract}` `{tension}` `{score}`)을 배선하기 전에, 슬롯마다 밴드가 서나**.
 *
 * ★**왜 이 자인가** — 09장 §2 는 궁합 슬롯 다섯에 「**관계 밴드 5**」를 준다. 그런데 **출처 필드가 밴드를 갖는지**는 장이 안 적고
 *   엔진이 정한다. 밴드가 없는 필드에 밴드를 만들면 **새 경계**이고, 07장 §4-1-2 가 `pairScore` 접기를 막은 그 이유(제6조)다.
 *   ⇒ 배선하기 전에 **실제 산출의 모양을 1,000 판에서 센다**(⛔이름으로 안 읽는다 — 필드에 `band` 문자열이 **있나**).
 *
 * ★**둘째 물음(감독 `0250 §2`)** — 07장 §4 표 「A full · B partial ⇒ `bToA` 는 partial」이 엔진과 맞나:
 *   **B 에 시주가 없을 때 `directional.bToA` 가 실제로 null 인가.**
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **판** 하나 = 사람 두 명의 짝 한 개(`judgePair` 한 번 · `0196` 과 같은 시드·같은 뽑기 = `0248-understand-band.samplePairs`).
 *   · **밴드가 선다** = 그 필드가 객체이고 `band` 가 **문자열**이다.
 *
 * ⚠️**못 보는 것**: 밴드가 **옳은가** · 성별 없음(표본에 성별이 원래 없다 — 「시주·성별 없음」은 **시주 없음 판**으로 센다) · 제품 사용자 분포.
 *
 * 실행: node tools/measure/0250-first-bucket-bands.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../../engine/judge.js';
import { pairScore } from '../../engine/relation-judgment.js';
import { samplePairs, WHEN } from './0248-understand-band.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/**
 * ★슬롯 → 09장 §2 의 출처 필드(읽는 길). ⛔이 목록은 **장의 칸을 옮긴 것**이다 — 장이 바뀌면 여기가 낡는다(시험이 장 글자를 대조한다).
 *   `{score}` 는 `today.favor` 의 **화면 주인(A) 쪽**을 읽는다(07장 §1-b 「나 = A」).
 */
export const SOURCES = Object.freeze({
  '{attract}': Object.freeze({ chapter: 'relation.natal.aToB', read: (r) => r.relation.natal.aToB }),
  '{tension}': Object.freeze({ chapter: 'relation.directional.aToB', read: (r) => r.relation.directional.aToB }),
  '{score}': Object.freeze({ chapter: 'today.favor.value', read: (r) => (r.a.today ? r.a.today.favor : null) }),
});

const hasBand = (x) => !!x && typeof x === 'object' && typeof x.band === 'string';
const shapeOf = (x) => (x === null || x === undefined ? String(x) : Object.keys(x).sort().join(','));

export function measure(n = 1000) {
  const pairs = samplePairs(n);
  const slots = Object.fromEntries(Object.keys(SOURCES).map((s) => [s, { band: 0, nullish: 0, shapes: {} }]));
  const ps = { band: 0, nullish: 0, shapes: {} };
  const btoa = { bNoHour: 0, bNoHourNull: 0, bNoHourBand: 0, bHour: 0, bHourNull: 0 };
  for (const [a, b] of pairs) {
    const r = judgePair(a, b, WHEN);
    for (const [slot, src] of Object.entries(SOURCES)) {
      const v = src.read(r);
      const t = slots[slot];
      t.shapes[shapeOf(v)] = (t.shapes[shapeOf(v)] || 0) + 1;
      if (v === null || v === undefined) t.nullish += 1;
      else if (hasBand(v)) t.band += 1;
    }
    const s = pairScore(r.relation);
    ps.shapes[shapeOf(s)] = (ps.shapes[shapeOf(s)] || 0) + 1;
    if (!s) ps.nullish += 1; else if (hasBand(s)) ps.band += 1;
    if (b.hour === undefined) {
      btoa.bNoHour += 1;
      if (r.relation.directional.bToA === null) btoa.bNoHourNull += 1; else btoa.bNoHourBand += 1;
    } else {
      btoa.bHour += 1;
      if (r.relation.directional.bToA === null) btoa.bHourNull += 1;
    }
  }
  return { pairs: pairs.length, slots, pairScore: ps, btoa };
}

export function report(m = measure()) {
  const L = [];
  L.push('# 첫 통 슬롯 셋 — 출처 필드에 밴드가 서나 (생성물 · `0250`)');
  L.push('');
  L.push('> `node tools/measure/0250-first-bucket-bands.mjs` 가 만든 **생성물**입니다. ⛔배선 0.');
  L.push('');
  L.push('| 슬롯 | 09장 출처 | 밴드가 선 판 | 값 없음 | 모양 |');
  L.push('|---|---|---|---|---|');
  for (const [slot, t] of Object.entries(m.slots)) L.push(`| \`${slot}\` | \`${SOURCES[slot].chapter}\` | **${t.band}** / ${m.pairs} | ${t.nullish} | ${Object.entries(t.shapes).map(([k, v]) => `\`${k}\` ${v}`).join(' · ')} |`);
  L.push(`| (규칙 \`b-daily-people\` 조건) | \`pairScore(relation)\` | **${m.pairScore.band}** / ${m.pairs} | ${m.pairScore.nullish} | ${Object.entries(m.pairScore.shapes).map(([k, v]) => `\`${k}\` ${v}`).join(' · ')} |`);
  L.push('');
  L.push('## 07장 §4 — B 에 시주가 없을 때 `bToA`');
  L.push('');
  L.push(`B 시주 없음 **${m.btoa.bNoHour}** 판 — \`bToA\` null **${m.btoa.bNoHourNull}** · 밴드 섬 **${m.btoa.bNoHourBand}** · (대조) B 시주 있음 ${m.btoa.bHour} 판 중 null ${m.btoa.bHourNull}`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0250'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0250/first-bucket-bands.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  for (const [slot, t] of Object.entries(m.slots)) say(`${slot} ← ${SOURCES[slot].chapter}`, `밴드 ${t.band} / ${m.pairs} · 값 없음 ${t.nullish}`);
  say('(규칙 조건) pairScore', `밴드 ${m.pairScore.band} / ${m.pairs} · 값 없음 ${m.pairScore.nullish}`);
  say('07장 §4 — B 시주 없음', `${m.btoa.bNoHour} 판 · bToA null ${m.btoa.bNoHourNull} · 밴드 섬 ${m.btoa.bNoHourBand}`);
  say('산출', '_workspace/0250/first-bucket-bands.md');
  console.log('');
  console.log('PASS(측정)');
}
