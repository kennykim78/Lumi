/**
 * **자 색인은 양방향이다** (`0210` 조건 3-b).
 *
 * ★왜 — `tools/measure/README.md` 는 「자가 어디 있나」의 색인인데 **등재 → 파일** 한 방향으로만
 *   적혀 있었다. 그래서 **파일은 있는데 행이 없는 것**이 원리적으로 안 보였고, `0209` 에 세어 보니
 *   **10개**가 그 상태였다. 같은 형태를 컴프 쪽에서도 겪었다(`comp-coverage-matrix` 미러→아트보드).
 *
 * ⇒ 여기서 **두 방향을 다** 든다: 행 없는 파일 0 · 파일 없는 행 0.
 *
 * ★안 보는 것: 설명이 **옳은지**(헤더와 같은 뜻인지) — 사람이 읽을 일이다. 여기서는 **행이 있나**까지다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const md = readFileSync(join(HERE, 'README.md'), 'utf8');

/** 회차 자 = `NNNN-....mjs`(테스트 파일은 자가 아니다). */
const files = readdirSync(HERE)
  .filter((f) => /^\d{4}-.*\.mjs$/.test(f) && !/\.test\.mjs$/.test(f))
  .sort();

/** 회차 **잠금** = `NNNN-….test.mjs`(자가 아니라 자를 지키는 시험 — 따로 센다). */
const locks = readdirSync(HERE).filter((f) => /^\d{4}-.*\.test\.mjs$/.test(f)).sort();

/** 문서에 백틱으로 적힌 이름 전부. */
const backticked = [...new Set((md.match(/`(\d{4}-[\w.-]+\.mjs)`/g) || []).map((s) => s.slice(1, -1)))].sort();
/** 표에 등재된 자 = 그중 **시험이 아닌 것**(시험은 「잠금」 절이 따로 든다 · 두 축을 뭉치면 한쪽이 안 보인다). */
const listed = backticked.filter((f) => !/\.test\.mjs$/.test(f));
const listedLocks = backticked.filter((f) => /\.test\.mjs$/.test(f));

test('R1 — every measure tool has a row (파일 → 행)', () => {
  const missing = files.filter((f) => !listed.includes(f));
  assert.deepEqual(missing, [],
    `행 없는 자 ${missing.length} — README.md 표에 한 줄씩 적어라(설명은 그 자의 헤더에서 옮긴다)`);
});

test('R2 — every row points at a file that exists (행 → 파일)', () => {
  const orphanRows = listed.filter((f) => !files.includes(f));
  assert.deepEqual(orphanRows, [],
    `파일 없는 행 ${orphanRows.length} — 자를 지웠으면 행도 지워라(또는 이름이 바뀌었다)`);
});

test('R3 — the index is not empty and the two directions really are compared', () => {
  // 0 개면 정규식이 아무것도 안 문 것이고, 그때도 위 둘은 초록이다(공허한 단언).
  assert.ok(files.length >= 20, `자 ${files.length} — 스캔이 비었으면 위 두 검사가 공허하다`);
  assert.ok(listed.length >= 20, `등재 ${listed.length} — 표 파싱이 비었으면 위 두 검사가 공허하다`);
  /* 뮤테이션: 등재 안 된 자를 하나 더하면 R1 의 잣대가 **그것을 물어야** 한다.
   * ⚠️`files` 를 그대로 쓰면 R1 이 이미 초록일 때만 성립하는 단언이 된다 — **합성 입력**으로 짠다. */
  const synthetic = ['0198-cell-map.mjs', '9999-not-a-real-tool.mjs'];
  assert.deepEqual(synthetic.filter((f) => !listed.includes(f)), ['9999-not-a-real-tool.mjs']);
});

/* ★잠금(`*.test.mjs`)도 **같은 두 방향**으로 본다 — `0216` 에 `0216-guards.test.mjs` 를 더하면서
 *   「자 목록에 안 적히니 아무 데도 안 적힌다」가 될 뻔했다. 시험을 색인에서 빼는 것과
 *   **안 세는 것**은 다르다. */
test('R4 — every lock has a row (잠금 파일 → 행)', () => {
  const missing = locks.filter((f) => !listedLocks.includes(f));
  assert.deepEqual(missing, [], `등재 안 된 잠금 ${missing.length} — README.md 「잠금」 절에 한 줄씩 적어라`);
});

test('R5 — every lock row points at a file that exists (행 → 잠금 파일)', () => {
  const orphan = listedLocks.filter((f) => !locks.includes(f));
  assert.deepEqual(orphan, [], `파일 없는 잠금 행 ${orphan.length} — 시험을 지웠으면 행도 지워라`);
});

test('R6 — 잠금 축이 비어 있지 않다 (공허한 초록 방지)', () => {
  assert.ok(locks.length >= 3, `잠금 ${locks.length} — 스캔이 비면 R4·R5 가 공허하다`);
  assert.ok(listedLocks.length >= 3, `등재된 잠금 ${listedLocks.length} — 문서 파싱이 비면 공허하다`);
  // 뮤테이션: 등재 안 된 잠금을 하나 더하면 R4 의 잣대가 그것을 물어야 한다.
  assert.deepEqual(
    [locks[0], '9999-nope.test.mjs'].filter((f) => !listedLocks.includes(f)), ['9999-nope.test.mjs']);
});
