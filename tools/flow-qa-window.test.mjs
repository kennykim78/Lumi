/**
 * flow-qa 관측 창 한 줄 잠금 — 0356 T5ⓐ.
 *
 * 잠그는 것: flow-qa 의 stdout · 보고서(_workspace/flow-qa-report.md) · --json 세 출구가 모두
 * `OBSERVATION_WINDOW`(「관측 창: 진입 직후 · 걸음 ④/ⓒ 미도달 · 공유 탭 제외」)를 든다.
 *
 * ⚠️ 못 보는 것(상위 조항): 이 시험은 flow-qa.mjs **소스**를 읽는다 — 실제로 Playwright 를 띄워 돌린 출력은 안 본다
 *    (flow-qa 는 import 하면 곧바로 브라우저를 띄워 시험에서 부를 수 없다). 실행 출력은 원자료 `_workspace/0356/T5a/` 가 든다.
 *    창의 문구가 실제 순회 범위와 맞는지(SAFE_TAP 이 아직 「공유」를 포함한다)는 안 본다 — 넓히기는 T5ⓑ.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '.claude', 'skills', 'yeona-flow-qa', 'flow-qa.mjs'), 'utf8');
const WINDOW = '관측 창: 진입 직후 · 걸음 ④/ⓒ 미도달 · 공유 탭 제외';

test('W1 관측 창 상수가 판정 문구 그대로다', () => {
  assert.ok(SRC.includes("export const OBSERVATION_WINDOW = '" + WINDOW + "'"));
});

test('W2 세 출구(stdout · 보고서 · --json)가 모두 상수를 쓴다 — 하나라도 빠지면 빨강', () => {
  assert.match(SRC, /console\.log\(`\s*\$\{OBSERVATION_WINDOW\}`\)/, 'stdout');
  assert.match(SRC, /md\.push\([^\n]*\$\{OBSERVATION_WINDOW\}/, '보고서');
  assert.match(SRC, /JSON\.stringify\(\{ observationWindow: OBSERVATION_WINDOW/, 'json');
});

test('W3 이 시험이 소스를 읽는다는 한계 — 상수 정의 1 + 사용 3 = 정확히 4 곳', () => {
  assert.equal(SRC.split('OBSERVATION_WINDOW').length - 1, 4);
});
