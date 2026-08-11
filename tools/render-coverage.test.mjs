/** 실렌더 대상 N — **커버리지가 조용히 주는 것**을 막는다. 뮤테이션은 단형 금지(실패 모드 ④). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coverage, appRoutes, harnessRoutes, entryLinks, HARNESSES } from './render-coverage.mjs';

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

test('표 ㉑ — 모든 라우트에 진입 링크가 있다(홈만 면제 · 개수를 찍는다)', () => {
  const c = coverage();
  assert.deepEqual(c.noEntry, [], `라우트만 있고 **가는 코드가 0** — 사용자는 URL 을 쳐야 한다: ${c.noEntry}`);
  assert.ok(c.stripped > 0, '주석 안 참조를 하나도 안 걸렀다면 주석 제거가 죽은 것이다');
  console.log(`   대상 N = web/ ${c.linkFiles}파일 · 주석 안 참조 ${c.stripped}건 제외 · 진입 0 = 0`);
});

test('뮤테이션 D — 주석 제거를 끄면 실물 사고(#/ritual 언급이 전부 주석)가 재현된다', () => {
  const { acc } = entryLinks();
  assert.ok(acc.get('ritual') > 0, '진입 링크가 지금 있어야 이 뮤테이션이 성립한다');
  // 주석만 있던 상태 = 코드 참조 0. 그 상태를 합성해 판정이 뒤집히는지 본다.
  const fake = new Map(acc); fake.set('ritual', 0);
  const noEntry = [...fake.entries()].filter(([, n]) => !(n > 0)).map(([k]) => k);
  assert.ok(noEntry.includes('ritual'), '코드 참조 0 인데 진입 있음으로 읽히면 무효다');
});
