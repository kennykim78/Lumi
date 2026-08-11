/** 실렌더 대상 N — **커버리지가 조용히 주는 것**을 막는다. 뮤테이션은 단형 금지(실패 모드 ④). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverage, appRoutes, harnessRoutes, HARNESSES } from './render-coverage.mjs';

test('모든 라우트가 상시 하네스 경로에 있다(절대수)', () => {
  const c = coverage();
  assert.deepEqual(c.uncovered, [], `안 도는 라우트 — 화면을 만들었으면 하네스 경로에도 넣어라: ${c.uncovered}`);
  assert.ok(c.routes.length >= 12, `라우트 ${c.routes.length}`);
  assert.equal(c.scanned, HARNESSES.length, '상시 하네스 파일이 사라졌다 — 목록을 고쳐라');
  console.log(`   대상 N = 라우트 ${c.routes.length} · 하네스 ${c.scanned} · 안 도는 것 0`);
});

test('뮤테이션 A — 새 라우트가 생기고 하네스에 안 들어가면 잡힌다(오늘의 실사고 재현)', () => {
  const routes = appRoutes("function resolve(hash) {\n switch(x){ case 'today': case 'newscreen': }\n}\n");
  assert.ok(routes.includes('newscreen'));
  const { hit } = harnessRoutes();
  assert.equal(hit.has('newscreen'), false, '없는 라우트가 커버된 것으로 읽히면 무효다');
});

test('뮤테이션 B — 하네스 파일을 목록에서 빼면 커버가 준다', () => {
  const { hit } = harnessRoutes(undefined, HARNESSES.slice(0, 1));
  const all = harnessRoutes().hit;
  assert.ok(hit.size < all.size, '하네스를 하나로 줄였는데 커버가 그대로면 무효다');
});

test('뮤테이션 C — resolve() 를 못 찾으면 폴백하지 않고 터진다', () => {
  assert.throws(() => appRoutes('const x = 1;'), /파서가 낡았다/);
});
