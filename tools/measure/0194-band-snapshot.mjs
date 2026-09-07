/**
 * 0194 조건 1 — **같은 자로 전후를 잰다.** BANDS 를 바꾸기 **전**과 **후**에 각각 돌린다.
 * `node _workspace/0194/band-snapshot.mjs pre|post`
 *
 * ⚠️요약 줄만 비교하지 않는다 — **명식마다 한 글자**(s/b/w/u)를 파일로 떨궈 그것을 비교한다.
 *   (요약이 같은데 원자료가 다를 수 있다 — 이 저장소에서 실측했다.)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { sajuProfile } from '../../engine/saju.js';
import { strengthOf, BANDS } from '../../engine/strength.js';
import { judge } from '../../engine/yongshin.js';

const TAG = process.argv[2];
if (TAG !== 'pre' && TAG !== 'post') { console.error('pre|post'); process.exit(2); }
const fx = JSON.parse(readFileSync('tests/fixtures/external/kasi-ilju-1940-2030.json', 'utf8'));
const CASES = [undefined, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
const LETTER = { strong: 's', balanced: 'b', weak: 'w', uncertain: 'u' };

const bands = []; const scores = [];
let n = 0; let jeonwangStrong = 0; let jeonwangWeak = 0; let eokbu = 0; let johu = 0; let noJudge = 0;
for (const row of fx.days) {
  const [y, m, d] = row.date.split('-').map(Number);
  for (const hour of CASES) {
    const natal = sajuProfile(row.date, hour);
    const s = strengthOf(natal, { y, m, d, hour });
    n++;
    bands.push(LETTER[s.band]);
    if (s.band !== 'uncertain') scores.push(s.score);
    const j = judge(natal, s);
    if (!j) { noJudge++; continue; }
    if (j.method === 'jeonwang-strong') jeonwangStrong++;
    else if (j.method === 'jeonwang-weak') jeonwangWeak++;
    else if (j.method === 'johu') johu++;
    else eokbu++;
  }
}
writeFileSync(`_workspace/0194/bands-${TAG}.txt`, bands.join(''), 'utf8');
scores.sort((a, b) => a - b);
const cnt = (c) => bands.reduce((a, x) => a + (x === c ? 1 : 0), 0);
const pct = (c) => (cnt(c) / n) * 100;
const dist = { strong: pct('s'), balanced: pct('b'), weak: pct('w') };
const l1 = Math.abs(dist.strong - 30) + Math.abs(dist.balanced - 40) + Math.abs(dist.weak - 30);
const out = {
  tag: TAG, n, bands: { ...BANDS },
  dist, l1, uncertainPct: pct('u'),
  median: scores[Math.floor(scores.length / 2)],
  min: scores[0], max: scores[scores.length - 1],
  methods: { eokbu, johu, jeonwangStrong, jeonwangWeak, noJudge },
  jeonwangPct: { strong: (jeonwangStrong / n) * 100, weak: (jeonwangWeak / n) * 100 },
};
writeFileSync(`_workspace/0194/summary-${TAG}.json`, `${JSON.stringify(out, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(out, null, 2));
