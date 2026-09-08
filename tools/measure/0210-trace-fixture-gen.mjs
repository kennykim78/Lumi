/**
 * 0210 조건 1 — **옛 트레이스 픽스처 생성기**(★`golden-pre-0196` 워크트리에서 돌린다).
 *
 * ★왜 워크트리에서 — 이 픽스처가 지키려는 것은 **「그때의 트레이스 구조」**다. 오늘 엔진으로 만들면
 *   오늘 구조가 나와서 **하위호환을 원리적으로 못 잰다**(자기 코드로 자기를 재는 그 형태).
 *   ⇒ `git worktree add --detach /c/tmp/lumi-pre-0196 golden-pre-0196` 에 **이 파일을 복사해** 돌린다.
 *
 * 사람 200 — 순수 산술로 정한다(시드·난수 0 · 성별/생시 네 갈래를 다 훑는다):
 *   `birth = 1970-01-01 + (-3653 + i*37)일` · `hour = i%3===0 ? i%24 : 미지` ·
 *   `gender = i%4===0 ? 'M' : i%4===1 ? 'F' : null` · `when = 2026-01-01 + (i%37)*11일`
 *   ⇒ 성별 미지(대운 방향 둘) · 생시 미지(3주) 가 섞인다 — 그 갈래가 어댑터의 시험이다.
 *
 * ★안 보는 것: 트레이스가 **옳은지**는 안 본다(그건 그 회차가 봤다) — 여기서는 **그때 모양 그대로**
 *   찍어 두는 것이 전부다.
 *
 * 실행: node tools/measure/0210-trace-fixture-gen.mjs --out=<path>
 */
import { writeFileSync } from 'node:fs';
import { judgeToday } from '../../engine/judge.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0210/traces.json');
const N = Number(arg('n', 200));

const iso = (n) => new Date(Date.UTC(1970, 0, 1) + n * 86400000).toISOString().slice(0, 10);

export function personAt(i) {
  return {
    birth: iso(-3653 + i * 37),
    hour: i % 3 === 0 ? (i % 24) : undefined,
    gender: i % 4 === 0 ? 'M' : (i % 4 === 1 ? 'F' : null),
    when: iso(20454 + (i % 37) * 11),
  };
}

const rows = [];
for (let i = 0; i < N; i++) {
  const p = personAt(i);
  rows.push({ i, input: p, trace: judgeToday({ birth: p.birth, hour: p.hour, gender: p.gender, when: p.when }) });
}
// 키 순서가 곧 바이트다 — 들여쓰기 없이 한 줄씩 쓴다(diff 가 사람 눈에 읽히게 줄 단위).
writeFileSync(OUT, `${rows.map((r) => JSON.stringify(r)).join('\n')}\n`, 'utf8');
console.log(`${OUT}  rows ${rows.length}  bytes ${rows.reduce((n, r) => n + JSON.stringify(r).length + 1, 0)}`);
console.log(`  성별 M ${rows.filter((r) => r.input.gender === 'M').length} · F ${rows.filter((r) => r.input.gender === 'F').length} · 미지 ${rows.filter((r) => r.input.gender === null).length}`);
console.log(`  생시 있음 ${rows.filter((r) => r.input.hour !== undefined).length} · 미지 ${rows.filter((r) => r.input.hour === undefined).length}`);
console.log(`  층 = ${Object.keys(rows[0].trace).join(',')}`);
console.log(`  flow.daeun 키 = ${Object.keys(rows[0].trace.flow.daeun).join(',')}`);
