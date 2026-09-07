/** 조건 4 — 캐시를 옮겨도 **값이 같은가**. 33,238일 전수 대운 출력을 해시 하나로 접는다. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { daeun } from '../../engine/luck.js';
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const h = createHash('sha256');
let n = 0;
for (const row of fx.days) {
  const [y, m, d] = row.date.split('-').map(Number);
  for (const hour of [undefined, 7]) {
    for (const g of ['M', 'F', null]) {
      h.update(JSON.stringify(daeun(sajuProfile(row.date, hour), g, { y, m, d, hour })));
      n++;
    }
  }
}
console.log(`n=${n} sha256=${h.digest('hex')}`);
