/**
 * 0206 조건 3 — **옛 엔진 대조용 덤프**(「타로가 없을 때는 아무것도 안 바뀐다」를 값으로).
 *
 * ★네 조합 규율(CLAUDE.md 실행 규칙 6) 중 **옛 대상 + 옛 측정기 / 현재 대상 + 같은 측정기**를
 *   가르는 자다. 이 파일을 `git worktree`(태그 `golden-pre-0206`)에 **그대로 복사해** 돌리고
 *   여기서도 돌려 **산출 파일의 sha256** 을 비교한다 — 요약 줄이 아니라 **원자료**를 본다.
 *
 * ⚠️`judgeToday` 를 **인자 하나로만** 부른다(두 번째 인자를 주면 층이 둘 늘어나서 옛 엔진과
 *   당연히 갈린다 — 여기서 재려는 것은 「안 줬을 때」다).
 *
 * 실행: node tools/measure/0206-trace-dump.mjs --out=<path> [--people=200] [--days=30]
 */
import { writeFileSync } from 'node:fs';
import { judgeToday } from '../../engine/judge.js';

const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0206/trace-dump.jsonl');
const PEOPLE = Number(arg('people', 200));
const DAYS = Number(arg('days', 30));

const iso = (n) => new Date(Date.UTC(1970, 0, 1) + n * 86400000).toISOString().slice(0, 10);
const lines = [];
for (let i = 0; i < PEOPLE; i++) {
  const birth = iso(-3653 + i * 37);
  const hour = i % 3 === 0 ? (i % 24) : undefined;
  const gender = i % 4 === 0 ? 'M' : (i % 4 === 1 ? 'F' : null);
  for (let d = 0; d < DAYS; d++) {
    lines.push(JSON.stringify(judgeToday({ birth, hour, gender, when: iso(20454 + d * 11) })));
  }
}
writeFileSync(OUT, `${lines.join('\n')}\n`, 'utf8');
console.log(`${OUT}  lines ${lines.length}  bytes ${lines.reduce((n, s) => n + s.length + 1, 0)}`);
