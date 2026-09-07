/** 0194 조건 1 — 전후 **원자료**(명식마다 한 글자) 대조. 요약 줄이 아니라 이 파일을 비교한다. */
import { readFileSync, writeFileSync } from 'node:fs';
const a = readFileSync('_workspace/0194/bands-pre.txt', 'utf8');
const b = readFileSync('_workspace/0194/bands-post.txt', 'utf8');
if (a.length !== b.length) throw new Error(`길이가 다르다 ${a.length} vs ${b.length}`);
const trans = new Map(); let moved = 0;
for (let i = 0; i < a.length; i++) {
  if (a[i] === b[i]) continue;
  moved++;
  const k = `${a[i]}→${b[i]}`;
  trans.set(k, (trans.get(k) || 0) + 1);
}
const L = [];
L.push(`# 밴드 이동 (문턱 39/62 → 43.3/60.8 · ${a.length.toLocaleString()} 명식)`);
L.push('');
L.push(`★**바뀐 명식 ${moved.toLocaleString()} / ${a.length.toLocaleString()} = ${((moved / a.length) * 100).toFixed(2)}%**`);
L.push('');
L.push('| 전 → 후 | 건수 | % |');
L.push('|---|---|---|');
for (const [k, c] of [...trans].sort((x, y) => y[1] - x[1])) {
  L.push(`| ${k} | ${c.toLocaleString()} | ${((c / a.length) * 100).toFixed(2)}% |`);
}
const pre = JSON.parse(readFileSync('_workspace/0194/summary-pre.json', 'utf8'));
const post = JSON.parse(readFileSync('_workspace/0194/summary-post.json', 'utf8'));
L.push('');
L.push('| 축 | 전 | 후 |');
L.push('|---|---|---|');
L.push(`| strong : balanced : weak | ${pre.dist.strong.toFixed(2)} : ${pre.dist.balanced.toFixed(2)} : ${pre.dist.weak.toFixed(2)} | **${post.dist.strong.toFixed(2)} : ${post.dist.balanced.toFixed(2)} : ${post.dist.weak.toFixed(2)}** |`);
L.push(`| L1(3:4:3) | ${pre.l1.toFixed(2)} | **${post.l1.toFixed(2)}** |`);
L.push(`| 중앙값 · 범위 | ${pre.median.toFixed(2)} · ${pre.min.toFixed(1)}~${pre.max.toFixed(1)} | ${post.median.toFixed(2)} · ${post.min.toFixed(1)}~${post.max.toFixed(1)} |`);
L.push(`| uncertain % | ${pre.uncertainPct.toFixed(3)} | ${post.uncertainPct.toFixed(3)} |`);
L.push(`| 종왕 건 | ${pre.methods.jeonwangStrong} | **${post.methods.jeonwangStrong}** |`);
L.push(`| 종약 건 | ${pre.methods.jeonwangWeak} | **${post.methods.jeonwangWeak}** |`);
L.push(`| 조후 건 | ${pre.methods.johu.toLocaleString()} | **${post.methods.johu.toLocaleString()}** |`);
L.push(`| 억부 건 | ${pre.methods.eokbu.toLocaleString()} | ${post.methods.eokbu.toLocaleString()} |`);
L.push(`| 판단 없음(uncertain) | ${pre.methods.noJudge} | ${post.methods.noJudge} |`);
writeFileSync('_workspace/0194/band-move.md', `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
