/**
 * ★★**상시 잠금 — 「모르면 터진다」는 *말하고* 터지는 것이다** (`0230` 조건 2).
 *
 * ★왜 — `0229` CLI 전수가 `0208-canon-*` 둘을 **깨짐**으로 잡았다. 터지긴 하는데
 *   `readFileSync(undefined)` 라 ★**무엇이 없는지 안 말한다**. 규율은 「터져라」가 아니라
 *   **「말하고 터져라」**다. ⇒ 인자 없이 돌리면 **빠진 인자 이름이 나오나**를 든다.
 *
 * ★그리고 `wordbreak-sweep` 은 ⛔**안 고친다**(감독 판정 `0230 §1-ⓐ`) — **호출부를 센다**.
 *   ★그 셈에서 나온 값이 이 잠금의 두 번째 몫이다: **부르는 줄 ↔ 말하는 줄**을 가른다.
 *
 * ★안 보는 것: 그 자를 **고쳐야 하나**(감독 자리) · 사람이 손으로 치는 호출(기록이 없다).
 *
 * ⛔절대수 0 — 1·13 을 안 박고 **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { callers, invocations, bucketOf, BUCKETS } from './0230-callers.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 인자 없이 돌리고 **stderr 까지** 받는다(말은 stderr 로 한다). */
function runBare(rel) {
  try {
    execFileSync('node', [join(ROOT, rel)], { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' });
    return { code: 0, out: '' };
  } catch (e) {
    return { code: e.status ?? -1, out: `${e.stdout || ''}\n${e.stderr || ''}` };
  }
}

for (const tool of ['tools/measure/0208-canon-assemble.mjs', 'tools/measure/0208-canon-seam.mjs']) {
  test(`E1 — ★\`${tool.split('/').pop()}\` 은 인자가 없으면 **무엇이 없는지 말하고** 멈춘다`, () => {
    const r = runBare(tool);
    assert.notEqual(r.code, 0, '인자가 없는데 그냥 돌았다');
    assert.match(r.out, /인자가 없다/, '★멈추긴 하는데 **무엇이 없는지 안 말한다**');
    assert.match(r.out, /사용:/, '사용법을 안 찍는다');
    // ★옛 결함이 돌아오지 않았다 — 그 자리는 **말 없는 터짐**이었다.
    assert.doesNotMatch(r.out, /ERR_INVALID_ARG_TYPE/,
      '★`readFileSync(undefined)` 로 다시 떨어진다 — 말하고 터지는 것이 아니다');
    // 빠진 인자 이름이 **하나씩** 나온다(뭉뚱그리지 않는다).
    assert.ok(/\*\*[^*]+ · [^*]+\*\*/.test(r.out), '빠진 인자를 갈라 적지 않았다');
  });
}

test('E2 — ★`wordbreak-sweep` 은 ⛔**안 고쳤다**(감독 판정) — 여전히 파싱이 안 된다', () => {
  let parses = true;
  try { execFileSync('node', ['--check', join(ROOT, 'tools/wordbreak-sweep.mjs')], { stdio: 'pipe' }); } catch { parses = false; }
  assert.equal(parses, false,
    '★파싱이 된다 — 누가 고쳤다. 고치는 것은 **감독 판정 뒤**다(`0230 §1-ⓐ`: 세고 나서 정한다)');
});

test('E3 — ★★호출부 셈이 **부르는 줄 ↔ 말하는 줄**을 가른다', () => {
  const rows = callers('wordbreak-sweep');
  assert.ok(rows.length > 0, '이름이 한 줄도 안 나온다 — 이 시험이 공허하다');
  // 갈래가 등재된 것 안에만 있다(모르는 갈래가 생기면 셈이 거짓이 된다).
  for (const r of rows) assert.ok(BUCKETS.includes(r.bucket), `모르는 갈래 ${r.bucket}`);
  const talk = rows.filter((r) => r.bucket.startsWith('ⓓ'));
  const call = invocations(rows);
  assert.ok(talk.length > 0, '★말하는 줄이 0 — 그러면 이 구분이 공허하다');
  assert.ok(call.length + talk.length === rows.length, '두 통이 전체를 안 덮는다');
  // ★**말하는 줄이 부르는 줄보다 많다** — 그것이 이 회차가 센 사실이다.
  assert.ok(talk.length > call.length,
    '★말하는 줄이 부르는 줄보다 적어졌다 — 누가 이 자를 실제로 부르기 시작했다(값이다)');
  // ⛔자기 자신과 이 자는 안 센다(아홉 번째 자기 참조가 되지 않는다).
  assert.equal(bucketOf('tools/wordbreak-sweep.mjs', 'wordbreak-sweep'), null);
  assert.equal(bucketOf('tools/measure/0230-callers.mjs', 'wordbreak-sweep'), null);
  assert.deepEqual(rows.filter((r) => r.file === 'tools/wordbreak-sweep.mjs'), []);
});

test('E4 — ★**「안다」와 「돈다」는 다른 축이다** — 죽은 자가 커버리지를 떠받치고 있다', async () => {
  const { HARNESSES, harnessRoutes, appRoutes } = await import('../render-coverage.mjs');
  const { readFileSync } = await import('node:fs');
  const DEAD = 'tools/wordbreak-sweep.mjs';
  assert.ok(HARNESSES.includes(DEAD), '★죽은 자가 상시 하네스 목록에서 빠졌다 — 그러면 이 시험을 다시 써라');
  const routes = appRoutes(readFileSync(join(ROOT, 'web/app.js'), 'utf8'));
  const all = harnessRoutes(ROOT, HARNESSES);
  const without = harnessRoutes(ROOT, HARNESSES.filter((h) => h !== DEAD));
  const cAll = routes.filter((r) => all.hit.has(r));
  const cWithout = routes.filter((r) => without.hit.has(r));
  // ★죽은 자를 빼면 덮이는 라우트가 **줄어든다** — 즉 그 자가 커버리지를 떠받치고 있다.
  assert.ok(cAll.length > cWithout.length,
    '★죽은 자를 빼도 커버리지가 그대로다 — 그러면 이 지적이 사라진 것이니 값으로 적어라');
  // `harnessRoutes` 는 **읽을 뿐 안 돌린다** — 그래서 파싱도 안 되는 자가 이름을 올릴 수 있다.
  assert.ok(all.hit.size > 0);
});
