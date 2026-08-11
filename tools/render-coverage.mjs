/**
 * **실렌더 대상 N** — 사용자가 밟는 경로 중 **어느 상시 하네스도 안 도는 것**을 센다 (2026-08-11 신설).
 *
 * ★왜 — `formHost is not defined` 가 **유닛·게이트 전부 초록인 채로** 화면을 죽였다.
 *   실행 경로가 **화면 진입 뒤에만** 있어서 실렌더 `pageerror` 로만 잡혔다.
 *
 * > **⑳ 검사가 호출하는 경로와 사용자가 밟는 경로가 다르면, 그 사이의 코드는 어느 검사에도 안 걸린다.**
 * > 유닛은 함수를 **직접** 부르고 사용자는 **화면을 통해** 부른다 —
 * > 선언 순서·클로저·초기화 시점은 그 차이에서만 드러난다.
 *
 *   그 처방(Playwright 실렌더)은 이미 있었고 오늘 값을 했다. **문제는 커버리지가 조용히 준다는 것이다** —
 *   화면이 새로 생겨도 하네스 경로 목록에 안 넣으면 아무도 모른다(실제로 `#/ritual` 이 그랬다).
 *   그래서 **대상 N 을 찍는다**(「린트 헤더에 대상 N」의 실렌더 판본).
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   `web/app.js resolve()` 의 `case '<seg>'` 라우트 ↔ 상시 하네스 소스의 `'#/...'` 리터럴.
 *   안 본다 ① 하네스가 그 라우트에서 **무엇을 검사하는지**(도는 것과 재는 것은 다르다)
 *          ② 쿼리·세그먼트 변형(`?s=work` · `/people/:id`)의 개별 커버리지
 *          ③ 변수로 조립한 라우트 ④ 화면 안의 **상태 분기**(뽑기 전/후 같은 것) — 라우트 단위만 본다.
 *
 *   node tools/render-coverage.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 상시 하네스 = 커밋돼 있고 반복 실행되는 것. `_workspace/` 일회용 스크립트는 **세지 않는다**. */
export const HARNESSES = [
  '.claude/skills/yeona-flow-qa/flow-qa.mjs',
  'tools/wordbreak-sweep.mjs',
  'tools/parity-capture.mjs',
  'tools/retap-audit.mjs',
  'tools/verify-headers.mjs',
  'tools/verify-tap-hit.mjs',
];

/** `resolve()` 의 라우트 = 사용자가 밟을 수 있는 최상위 경로. `''`(홈)도 포함. */
export function appRoutes(src) {
  const body = src.slice(src.indexOf('function resolve(hash)'));
  const end = body.indexOf('\n}\n');
  const seg = [...body.slice(0, end > 0 ? end : body.length).matchAll(/case '([a-z][a-z0-9-]*)':/g)].map((m) => m[1]);
  if (!seg.length) throw new Error('resolve() 라우트를 못 찾았다 — 파서가 낡았다(폴백 금지)');
  return ['', ...new Set(seg)];
}

export function harnessRoutes(root = ROOT, files = HARNESSES) {
  const hit = new Map();
  let scanned = 0;
  for (const f of files) {
    const p = join(root, f);
    if (!existsSync(p)) continue;
    scanned += 1;
    const s = readFileSync(p, 'utf8');
    for (const m of s.matchAll(/['"`]#\/([a-z0-9-]*)/g)) {
      const seg = m[1];
      if (!hit.has(seg)) hit.set(seg, []);
      if (!hit.get(seg).includes(f)) hit.get(seg).push(f);
    }
  }
  return { hit, scanned };
}

export function coverage(root = ROOT) {
  const routes = appRoutes(readFileSync(join(root, 'web/app.js'), 'utf8'));
  const { hit, scanned } = harnessRoutes(root);
  const covered = routes.filter((r) => hit.has(r));
  const uncovered = routes.filter((r) => !hit.has(r));
  return { routes, covered, uncovered, hit, scanned };
}

if (isMain(import.meta.url)) {
  const c = coverage();
  console.log(`실렌더 커버리지 — 라우트 ${c.routes.length} · 상시 하네스 ${c.scanned}개`
    + ` · **도는 것 ${c.covered.length} · 안 도는 것 ${c.uncovered.length}**`);
  for (const r of c.uncovered) console.log(`  ⚑ #/${r} — 어느 상시 하네스도 안 돈다`);
  console.log('\n※ **도는 것과 재는 것은 다르다** — 이 수는 「진입이 되는가」의 상한이지 검사 품질이 아니다.');
  process.exit(0);   // 재확인 신호 — 빨갛게 만들지 않는다
}
