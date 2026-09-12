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

/**
 * ★★**뒤집었다**(`0232` 조건 4-c · ⛔지우지 않았다).
 *
 * `0231` 에 이 자리는 **「여전히 파싱이 안 된다」**를 들었다 — 그때는 ⛔**고치지 마라**가 판정이었기 때문이다
 * (「아무도 안 쓰는 자를 조용히 되살리지 마라」). 호출부를 세어 보니 **부름이 있었고 그 부름이 거짓말을 하고 있었다**
 * ⇒ 감독이 `0232 §1-ⓑ` 에 **「고친다 · 단 순서를 지킨다」**로 판정을 바꿨다.
 *
 * ★**그래서 드는 것도 뒤집는다** — 「안 고쳐졌나」에서 **「고쳐졌나」**로.
 * ⛔**지우지 않는 이유**: 이 자리가 **한 달 동안 깨져 있었다는 사실**과 **언제 고쳐졌는지**가
 *   기록에 남아야 한다. 지우면 「원래 멀쩡했다」와 구별이 안 된다.
 */
test('E2 — ★`wordbreak-sweep` 이 **고쳐졌다**(한 달 만에 · `0232` 2-b) — 파싱된다', () => {
  let parses = true;
  let why = '';
  try {
    execFileSync('node', ['--check', join(ROOT, 'tools/wordbreak-sweep.mjs')], { stdio: 'pipe' });
  } catch (e) { parses = false; why = `${e.stderr || ''}`.split('\n').find((l) => /Error/.test(l)) || ''; }
  assert.equal(parses, true,
    `★다시 깨졌다 — 이 자는 \`f88d4a6\`(2026-08-11)부터 \`0232\`까지 **한 달 동안** 안 돌았다: ${why}`);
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

/**
 * ★**이 자리도 뜻이 바뀌었다**(`0232` 2-b 가 그 자를 고쳤다) — ⛔지우지 않고 **드는 것을 옮긴다**.
 *   `0231` 에는 「**죽은** 자가 커버리지를 떠받친다」였다. 이제 그 자는 **돈다**.
 *   ★남은 사실은 더 좁다: **그 라우트를 떠받치는 하네스가 하나뿐이다**(단일 지점).
 *   그 자가 다시 깨지면 그 라우트가 **곧바로** 안 도는 것이 된다 ⇒ 그 사실을 값으로 든다.
 */
test('E4 — ★어떤 라우트는 **하네스 하나가 떠받친다**(단일 지점 · 그 자가 깨지면 곧바로 드러난다)', async () => {
  const { HARNESSES, harnessRoutes, appRoutes } = await import('../render-coverage.mjs');
  const { readFileSync } = await import('node:fs');
  const SOLE = 'tools/wordbreak-sweep.mjs';
  assert.ok(HARNESSES.includes(SOLE), '★그 자가 상시 하네스 목록에서 빠졌다 — 그러면 이 시험을 다시 써라');
  const routes = appRoutes(readFileSync(join(ROOT, 'web/app.js'), 'utf8'));
  const all = harnessRoutes(ROOT, HARNESSES);
  const without = harnessRoutes(ROOT, HARNESSES.filter((h) => h !== SOLE));
  const cAll = routes.filter((r) => all.hit.has(r));
  const cWithout = routes.filter((r) => without.hit.has(r));
  const sole = cAll.filter((r) => !cWithout.includes(r));
  assert.ok(sole.length > 0,
    '★그 자를 빼도 커버리지가 그대로다 — 단일 지점이 사라진 것이니 **값으로 적어라**(좋은 소식일 수 있다)');
  // ★그 자는 지금 **돈다**(`0232` 가 고쳤다) — 죽어 있던 때와 갈라 둔다.
  assert.deepEqual(all.dead, [], '★돌 수 없는 상시 하네스가 다시 생겼다');
  assert.ok(all.hit.size > 0);
});
