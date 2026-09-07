/** 종왕이 1044 → 1045 로 **한 건 늘었다**. 문턱은 밴드용인데 왜? — 그 한 명식을 찾아 원인을 값으로 든다. */
import { readFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf, BANDS } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const pre = readFileSync('_workspace/0194/bands-pre.txt', 'utf8');
const post = readFileSync('_workspace/0194/bands-post.txt', 'utf8');
const CASES = [undefined, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
let i = 0;
for (const row of fx.days) {
  const [y, m, d] = row.date.split('-').map(Number);
  for (const hour of CASES) {
    const a = pre[i]; const b = post[i]; i++;
    if (a !== 'u' || b === 'u') continue;                 // uncertain 을 벗어난 것만
    const natal = sajuProfile(row.date, hour);
    const s = strengthOf(natal, { y, m, d, hour });
    const j = judge(natal, s);
    if (j && j.method === 'jeonwang-strong') {
      console.log(`★${row.date} @${hour ?? '--'} : ${a}→${b} · score ${s.score.toFixed(2)} · 후보점수 ${s.why.scores.map((x) => x.toFixed(2))} · 옛밴드 ${s.why.bands}`);
      console.log(`  두 후보가 옛 문턱(39/62)에선 갈렸고 새 문턱(${BANDS.balanced}/${BANDS.strong})에선 같은 밴드가 된다 ⇒ 판단이 생겼고 그것이 종왕이었다.`);
    }
  }
}
