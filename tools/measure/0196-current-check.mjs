/** 손검산 4 대조 — 코드가 위 표와 맞나. */
import { judgeToday } from '../../engine/judge.js';
const rows = [
  ['1992-12-31', 7, 'M', '2024-12-30', 2, 22, [1, 3]],
  ['1992-12-31', 7, 'M', '2024-12-31', 3, 32, [2, 4]],
  ['1975-01-01', 6, 'M', '1976-12-31', null, null, null],
  ['1975-01-01', 6, 'M', '1977-01-01', 0, 2, [3, 1]],
  ['2016-02-04', 3, 'F', '2026-09-07', 0, 1, [6, 2]],
  ['2016-02-04', 3, 'F', '2027-02-04', 1, 11, [7, 3]],
];
let ok = 0;
for (const [birth, hour, g, when, idx, start, pil] of rows) {
  const c = judgeToday({ birth, hour, gender: g, when }).flow.daeun.current;
  const got = c ? [c.index, c.startAge, [c.pillar.stem, c.pillar.branch], c.endAge] : null;
  const want = idx === null ? null : [idx, start, pil, start + 10];
  const hit = JSON.stringify(got) === JSON.stringify(want);
  if (hit) ok++;
  console.log(`${birth} @${hour} ${g} → ${when}: ${JSON.stringify(got)} ${hit ? '' : `⛔ 기대 ${JSON.stringify(want)}`}`);
}
console.log(`\n일치 ${ok} / ${rows.length}`);
