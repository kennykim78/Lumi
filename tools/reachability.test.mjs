/**
 * 도달 가능성 축 잠금 (2026-08-26 · 지시 `0096` 조건 1ⓓ).
 *
 * ★★**「경로를 끊으면 그 장이 1 → 2 로 떨어진다」를 뮤테이션으로 든다.**
 *   안 그러면 이 축도 **조용히 초록**이 된다 — 새 축을 세우는 회차에 그 축의 잣대를 안 만들면
 *   다음 사람은 **초록을 안전으로 오독한다**(`0095` §E `R0` 과 같은 이유).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  audit, counts, VERDICTS, entryModules, routesOf, walkSteps, STEPS,
  stripComments, stripCommentsAndStrings, usedOutsideImports, exportedNames,
  NEVER_CONDITIONS, implOf,
} from './reachability.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const MISSING = !existsSync(join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html'))
  && '컴프 스냅샷 부재(_comp-import/ = .gitignore) — 검사 불가';

const verdictOf = (rows, art) => (rows.find((r) => r.art === art) || {}).verdict;

test('Y1 진입은 HTML 에서 나온다 — 0 이면 그 아래 판정이 전부 공허하다', () => {
  const e = entryModules();
  assert.ok(e.length >= 2, `진입 ${e.length}`);
  assert.ok(e.some((x) => x.module === 'web/app.js'));
  assert.ok(e.some((x) => x.module === 'web/join.js'));
});

test('Y2 ★라우트 추출은 문자열을 지우면 안 된다 — 실제로 0 이 나왔던 자리', () => {
  const app = readFileSync(join(ROOT, 'web', 'app.js'), 'utf8');
  const routes = routesOf(app);
  assert.ok(routes.length >= 10, `라우트 ${routes.length}`);
  assert.ok(routes.includes('today') && routes.includes('couple') && routes.includes('party'));
  /* ★대조군 — 문자열까지 지우면 `case '…'` 가 사라져 **0** 이 된다.
   *   첫 판이 정확히 그래서 「라우트 0」을 냈다. 그 사실을 여기 잠근다. */
  assert.throws(() => routesOf(stripCommentsAndStrings(app)), /라우트를 하나도 못 찾았다/);
  // 그리고 **0 이면 조용히 넘어가지 않는다**(모르면 터진다).
  assert.throws(() => routesOf('function resolve(h) { return 1; }'), /라우트를 하나도 못 찾았다/);
});

test('Y3 항등 — 네 갈래 합이 아트보드 수와 같다', { skip: MISSING }, () => {
  const a = audit();
  const c = counts(a.rows);
  assert.equal(VERDICTS.reduce((n, v) => n + c[v], 0), a.arts);
  assert.equal(a.rows.length, a.arts);
});

test('Y4 ★★뮤테이션 — 호출을 지우면 `1d` 가 닿는다 → 호출부없음', { skip: MISSING }, () => {
  const base = audit();
  assert.equal(verdictOf(base.rows, '1d'), '닿는다', '기준선이 이미 안 닿으면 이 뮤테이션이 아무것도 안 지킨다');
  // `mountToday(` 호출만 없앤다(수입은 남긴다) — **부르는 자리가 사라진 상태**.
  const cut = audit({ patch: (p, s) => (p === 'web/app.js' ? s.replace(/mountToday\s*\(/g, 'NOPE_mountToday(') : s) });
  assert.equal(verdictOf(cut.rows, '1d'), '호출부없음',
    '★경로를 끊었는데 판정이 안 움직이면 이 축은 아무것도 안 보고 있는 것이다');
});

test('Y5 ★★뮤테이션 — 수입을 끊으면 모듈이 안 실려 호출부없음', { skip: MISSING }, () => {
  const cut = audit({
    patch: (p, s) => (p === 'web/app.js'
      ? s.replace(/^import \{ mountSettings \} from '\.\/screens\/settings\.js';$/m, '')
        .replace(/mountSettings\s*\(/g, 'NOPE(')
      : s),
  });
  assert.equal(verdictOf(cut.rows, '4e'), '호출부없음');
  // 대조군 — 안 끊으면 닿는다.
  assert.equal(verdictOf(audit().rows, '4e'), '닿는다');
});

test('Y6 ★부품 모듈 자가 실제로 문다 — 수입 줄에만 있으면 안 쓰는 것이다', () => {
  const files = new Map([
    ['a.js', "import { widget } from './w.js';\nconst x = 1;\n"],
  ]);
  assert.equal(usedOutsideImports(['widget'], files, 'w.js'), null,
    '수입 줄만 보고 「쓴다」로 세면 이 자는 아무것도 못 막는다');
  const files2 = new Map([
    ['a.js', "import { widget } from './w.js';\nconst x = widget();\n"],
  ]);
  assert.equal(usedOutsideImports(['widget'], files2, 'w.js').at, 'a.js');
  // 주석에 적힌 이름은 사용이 아니다 — `7c` 가 정확히 그 자리다(app.js 주석에만 있다).
  const files3 = new Map([['a.js', "import { widget } from './w.js';\n// widget() 은 계속 쓴다\n"]]);
  assert.equal(usedOutsideImports(['widget'], files3, 'w.js'), null);
});

test('Y7 ★never 등재는 근거가 살아 있어야 한다 — 사라지면 터진다', { skip: MISSING }, () => {
  const a = audit();
  assert.ok(NEVER_CONDITIONS.length >= 1, 'never 등재가 0 이면 3번 갈래를 아무도 안 본다');
  for (const n of NEVER_CONDITIONS) {
    assert.ok(n.where && n.what && n.since, `${n.art}: 근거·자리·회차가 없다`);
    assert.equal(typeof n.evidence, 'function');
  }
  // ★근거가 없어지면(=배선되면) **터진다** — 조용히 「never 아님」으로 넘기지 않는다.
  const bad = NEVER_CONDITIONS[0];
  assert.throws(() => bad.evidence(new Map([['web/app.js', 'nothing here']])), /parseQuery/);
  // 지금은 성립한다 → `13f` 가 3번이다.
  assert.equal(verdictOf(a.rows, '13f'), '조건never');
});

test('Y8 ★걸음은 코드에서 나온다 — 전건 확인', { skip: MISSING }, () => {
  const a = audit();
  const routes = routesOf(a.files.get('web/app.js'));
  const steps = walkSteps(a.files, routes);
  assert.equal(steps.length, STEPS.length);
  assert.deepEqual(steps.filter((s) => !s.ok).map((s) => s.step), [],
    '걸음이 끊기면 그 자리가 이번 회차의 일이다');
});

test('Y9 ★귀속은 커버리지 축과 같은 것을 쓴다 — 규약 밖 8개가 「파일 없음」이 되면 안 된다', () => {
  // `3d` 는 `web/screens/board.js` 가 **아니다**(그 파일은 없다) — `boardView.js` 다.
  assert.equal(implOf('3d').path, 'web/boardView.js');
  assert.notEqual(implOf('3d').path, 'web/screens/board.js');
});

test('Y10 주석 제거는 두 종류다 — 라우트는 문자열을 남기고, 호출은 지운다', () => {
  const src = "const a = 1; // case 'ghost'\nconst b = \"case 'ghost2'\";";
  assert.ok(!/ghost\b/.test(stripComments(src)), '주석은 지운다');
  assert.ok(/ghost2/.test(stripComments(src)), '문자열은 남긴다(라우트 이름이 거기 산다)');
  assert.ok(!/ghost2/.test(stripCommentsAndStrings(src)), '호출을 셀 때는 문자열도 지운다');
});

test('Y11 export 이름 추출 — 함수·상수·재수출을 다 본다', () => {
  const src = ['export function f() {}', 'export const C = 1;',
    'export const g = (x) => x;', 'export { h, i as j };'].join('\n');
  const names = exportedNames(src).sort();
  assert.deepEqual(names, ['C', 'f', 'g', 'h', 'j']);
});
