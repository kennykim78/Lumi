#!/usr/bin/env node
/**
 * **방 핀 용량** — 방 레코드에 「구성원 트레이스 n + 쌍 relation n(n−1)/2」를 저장하면 얼마인가.
 * (지시 `0198` 조건 3 · 15장 §1 개정 근거 · 11장 §5 상한 60 KB 대조)
 *
 * ⚠️이 자가 **안 보는 것**: 압축(gzip) · DB 행 오버헤드 · 트레이스 필드가 더 붙을 미래(08장 `tarot`).
 *   재는 것은 **지금 트레이스의 `JSON.stringify` 길이**뿐이다.
 *
 * 사용: `node tools/measure/0198-room-size.mjs [--sizes=2,4,6,8,12] [--rooms=200]`
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { judgeToday } from '../../engine/judge.js';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
import { relationJudgment, pairScore } from '../../engine/relation-judgment.js';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const SIZES = arg('sizes', '2,4,6,8,12').split(',').map(Number);
const ROOMS = Number(arg('rooms', '200'));
const OUT = arg('out', '_workspace/0198');
const WHEN = '2026-09-07';

let seed = 20260907;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const HOURS = [undefined, 0, 6, 12, 18, 23];
const G = ['M', 'F', null];
const draw = () => ({ birth: fx.days[Math.floor(rnd() * fx.days.length)].date, hour: HOURS[Math.floor(rnd() * HOURS.length)], gender: G[Math.floor(rnd() * G.length)] });

const kb = (b) => (b / 1024).toFixed(1);
const rows = [];
for (const n of SIZES) {
  const sizes = [];
  for (let r = 0; r < ROOMS; r++) {
    const people = Array.from({ length: n }, draw);
    const traces = people.map((p) => judgeToday({ ...p, when: WHEN }));
    /* 쌍 n(n−1)/2 — `relation` 은 **트레이스만 읽으니** 저장본으로도 세울 수 있다(§1 개정의 근거). */
    const judgments = people.map((p) => {
      const [y, m, d] = p.birth.split('-').map(Number);
      const natal = sajuProfile(p.birth, p.hour);
      return { natal, judgment: judge(natal, strengthOf(natal, { y, m, d, hour: p.hour })) };
    });
    const rel = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const rj = relationJudgment(judgments[i], judgments[j], { date: WHEN });
        rel.push({ a: i, b: j, ...rj, score: pairScore(rj) });
      }
    }
    sizes.push({
      total: JSON.stringify({ traces, rel }).length,
      traces: JSON.stringify(traces).length,
      rel: JSON.stringify(rel).length,
      pairs: rel.length,
    });
  }
  const avg = (k) => sizes.reduce((t, s) => t + s[k], 0) / sizes.length;
  const max = (k) => sizes.reduce((t, s) => Math.max(t, s[k]), 0);
  rows.push({ n, pairs: sizes[0].pairs, traces: avg('traces'), rel: avg('rel'), total: avg('total'), totalMax: max('total') });
}

const L = [];
L.push(`# 방 저장 용량 — 트레이스 n + 쌍 relation (\`0198\` 조건 3 · 방 ${ROOMS} 회 평균)`);
L.push('');
L.push('자 `tools/measure/0198-room-size.mjs` · 고정 시드 · `JSON.stringify` 길이(전부 ASCII 라 바이트 = 글자).');
L.push('');
L.push('| 인원 | 쌍 | 트레이스 | relation+점수 | **합(평균)** | 합(최대) | 11장 §5 상한 60 KB |');
L.push('|---|---|---|---|---|---|---|');
for (const r of rows) {
  L.push(`| ${r.n} | ${r.pairs} | ${kb(r.traces)} KB | ${kb(r.rel)} KB | **${kb(r.total)} KB** | ${kb(r.totalMax)} KB | ${r.total <= 60 * 1024 ? '✅' : '⛔**넘는다**'} |`);
}
const eight = rows.find((r) => r.n === 8);
if (eight) {
  L.push('');
  L.push(`★**8인 방 = ${kb(eight.total)} KB**(최대 ${kb(eight.totalMax)}) — 트레이스 ${kb(eight.traces)} + 관계 ${kb(eight.rel)}.`);
  L.push(`  11장 §5 가 적어 둔 상한 **60 KB** ${eight.total <= 60 * 1024 ? '**안**이다' : '**를 넘는다 — 그게 발견이다**'}.`);
}
L.push('');
L.push('⚠️★**관계가 인원의 제곱으로 는다** — 트레이스는 n 에 비례하고 `relation` 은 n(n−1)/2 다.');
L.push('  위 표의 「relation」 칸이 인원이 커질수록 트레이스를 앞지르는지 보라(그게 상한을 정한다).');
L.push('');
L.push('⚠️이 자가 안 보는 것: gzip · DB 행 오버헤드 · 08장 `tarot` 층이 붙은 뒤의 크기.');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/room-size.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
