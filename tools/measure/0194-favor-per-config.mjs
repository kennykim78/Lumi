/** 5 체계 각각의 favor 분포 — 「+4 = 5.57%」가 **어떤 섞임으로도 가능한가**를 본다. */
import { readFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf } from '../../engine/strength.js';
import { judge, favorOf } from '../../engine/yongshin.js';
import { luckPillarsAt } from '../../engine/luck.js';
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const SYS = new Map();
for (const row of fx.days) {
  for (const hour of [undefined, 12]) {
    const [y, m, d] = row.date.split('-').map(Number);
    const n = sajuProfile(row.date, hour);
    const j = judge(n, strengthOf(n, { y, m, d, hour }));
    if (j && !SYS.has(j.el)) SYS.set(j.el, j);
  }
  if (SYS.size === 5) break;
}
const windows = { '2026-01-01': 500, '2020-01-01': 500, '1990-06-15': 500, '2026-01-01/1800': 1800 };
for (const [key, len] of Object.entries(windows)) {
  const [from] = key.split('/');
  const [y, m, d] = from.split('-').map(Number);
  const pil = [];
  for (let i = 0; i < len; i++) pil.push(luckPillarsAt(new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10)).day);
  const rows = [];
  for (const [el, j] of SYS) {
    let plus4 = 0; let minus4 = 0; let zero = 0;
    for (const p of pil) { const v = favorOf(j, ...p).value; if (v === 4) plus4++; else if (v === -4) minus4++; else if (v === 0) zero++; }
    rows.push(`${el} +4:${((plus4 / len) * 100).toFixed(2)} −4:${((minus4 / len) * 100).toFixed(2)} 0:${((zero / len) * 100).toFixed(2)}`);
  }
  console.log(`창 ${key} (${len}일) | ${rows.join(' | ')}`);
}
