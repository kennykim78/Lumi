/**
 * `_string-spans` 잠금 — ★**두 벌이 갈라지지 못하게 한다**(지시 `0234` 조건 3-c).
 *
 * ★같은 술어가 **두 곳**에 있다: 상시 자들이 쓰는 `tools/_string-spans.mjs` 와
 *   회차 자 `tools/measure/0226-abs-census.mjs`. 상시가 회차 자에 매달리지 않으려고 갈라 뒀고,
 *   ⇒ **주석의 약속 대신 잠금**으로 묶는다 — **저장소의 진짜 줄**에 대고 둘을 나란히 돌린다.
 *   ⚠️**합성 입력만으로는 못 잠근다**(내가 고른 예시만 같을 수 있다) ⇒ **실물 전수**로 댄다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { stringSpans, inString, hasRealAssert } from './_string-spans.mjs';
import { stringSpans as spansB, inString as inStringB } from './measure/0226-abs-census.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'worktrees') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.mjs$|\.js$/.test(name)) out.push(p);
  }
  return out;
};

test('S1 ★두 벌이 **실물 전수에서 한 줄도 안 갈린다**(합성 입력만으로는 못 잠근다)', () => {
  const files = walk(join(ROOT, 'tools'));
  assert.ok(files.length > 50, `훑은 파일이 ${files.length} 뿐이다 — 전수가 아니다`);
  let lines = 0;
  const bad = [];
  for (const p of files) {
    for (const [i, l] of readFileSync(p, 'utf8').split('\n').entries()) {
      lines += 1;
      const a = JSON.stringify(stringSpans(l));
      const b = JSON.stringify(spansB(l));
      if (a !== b) bad.push(`${relative(ROOT, p)}:${i + 1}`);
      if (bad.length > 5) break;
    }
  }
  assert.ok(lines > 10000, `훑은 줄이 ${lines} 뿐이다 — 전수가 아니다`);
  assert.deepEqual(bad, [], '★두 벌이 갈라졌다 — 한쪽만 고친 것이다');
});

test('S2 ★`inString` 도 같은 답을 준다(구간이 같아도 판정이 갈릴 수 있다)', () => {
  const line = `const s = 'assert.equal(x.length, 3);'; assert.equal(y.length, 3);`;
  const spans = stringSpans(line);
  for (let i = 0; i < line.length; i += 1) {
    assert.equal(inString(spans, i), inStringB(spansB(line), i), `자리 ${i} 에서 갈렸다`);
  }
});

test('S3 ★`hasRealAssert` — 양성·음성 둘 다(따옴표 세 종류 전부)', () => {
  assert.ok(hasRealAssert('  assert.equal(a, 1);'));
  assert.ok(hasRealAssert(`const s = 'assert.equal(a, 1);'; assert.ok(b);`), '★안팎이 섞이면 **진짜가 있다**');
  for (const q of ["'", '"', '`']) {
    assert.ok(!hasRealAssert(`const s = ${q}assert.equal(a, 1);${q};`), `★${q} 안의 단언을 진짜로 봤다`);
  }
  assert.ok(!hasRealAssert('그냥 글자'), '없는 것을 있다고 한다');
  // ★좁힌 정규식도 받는다(검출기마다 다른 얼굴을 문다).
  assert.ok(hasRealAssert('assert.deepEqual(a, []);', /assert\.(ok|deepEqual)/g));
  assert.ok(!hasRealAssert('assert.equal(a, 1);', /assert\.(ok|deepEqual)/g));
});

test('S4 ★이스케이프를 넘긴다 — 넘기지 않으면 구간이 줄줄 샌다', () => {
  const line = "const s = 'it\\'s'; assert.equal(a.length, 1);";
  assert.ok(hasRealAssert(line), '★이스케이프된 따옴표에서 구간이 안 닫혀 진짜 단언을 삼켰다');
});
