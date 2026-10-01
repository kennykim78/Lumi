/**
 * qa ⑥ skip 줄 판정 잠금(0329 §3 B3 qa 구멍 4).
 *   S1 skip 수 모름(null) → WARN 「skip 수 모름」(옛 판은 침묵) · S2 skip > 0 → 개수 · 사유 첫 줄 ·
 *   S3 skip 0 → 줄 없음 · 개수 미추출(counted=false) → 줄 없음(tests 축이 따로 말한다) ·
 *   S4 qa-gate 가 이 판정을 실제로 부른다(옛 인라인 조건이 남아 있지 않다).
 * 표본 stdout 은 qa 실측(`_workspace/0329/qa-linecap/skipprobe-piped.txt` · spec 리포터 · 파이프 캡처)의 꼴을 옮겼다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { skipVerdict } from './qa-skip-verdict.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = [
  '✔ probe-pass (2.9004ms)',
  '﹣ probe-skip-real-style (0.6941ms) # playwright 부재 — 실렌더 검사 불가',
  '﹣ probe-skip-tskip (0.6689ms) # second reason line one',
  'line two',
  'ℹ tests 3',
  'ℹ pass 1',
  'ℹ fail 0',
  'ℹ skipped 2',
].join('\n');

test('S1 ★skip 수 모름(null) → WARN 「skip 수 모름」 — 침묵하지 않는다', () => {
  const v = skipVerdict({ counted: true, skip: null, out: 'ℹ tests 3\nℹ pass 3\nℹ fail 0\n' });
  assert.ok(v, '옛 결함 재발 — skip 을 못 뽑았는데 줄이 없다');
  assert.equal(v.level, 'WARN');
  assert.equal(v.label, 'tests skipped');
  assert.match(v.detail, /skip 수 모름/);
  assert.equal(skipVerdict({ counted: true, skip: undefined, out: '' }).level, 'WARN');
  assert.equal(skipVerdict({ counted: true, skip: Number.NaN, out: '' }).level, 'WARN');
});

test('S2 skip > 0 → 개수 · 사유 첫 줄(둘째 줄은 안 붙는다) · 사유 못 뜨면 추출 실패라고 적는다', () => {
  const v = skipVerdict({ counted: true, skip: 2, out: OUT });
  assert.deepEqual(v, { level: 'WARN', label: 'tests skipped', detail: 'skip 2 — playwright 부재 — 실렌더 검사 불가' });
  assert.match(skipVerdict({ counted: true, skip: 1, out: 'ℹ skipped 1' }).detail, /^skip 1 — 사유 추출 실패/);
});

test('S3 skip 0 → 줄 없음 · 개수 미추출 → 줄 없음', () => {
  assert.equal(skipVerdict({ counted: true, skip: 0, out: OUT }), null);
  assert.equal(skipVerdict({ counted: false, skip: null, out: '' }), null);
});

test('S4 qa-gate 가 이 판정을 부른다 — 옛 인라인 조건(`counted && skip > 0`)은 0', () => {
  const src = readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8');
  assert.equal(src.split('import { skipVerdict } from "../../../tools/qa-skip-verdict.mjs";').length - 1, 1, 'import 줄');
  assert.equal(src.split('const sv = skipVerdict({ counted, skip, out: r.out });').length - 1, 1, '호출 줄');
  assert.equal(src.split('if (counted && skip > 0)').length - 1, 0, '옛 인라인 조건이 남아 있다');
});
