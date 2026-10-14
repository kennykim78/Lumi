/**
 * flow-qa 관측 창 잠금 — 0356 T5ⓐ(문구) · T5ⓑ(창 넓히기).
 *
 * 잠그는 것:
 *   W1~W3  세 출구(stdout · 보고서 · --json)가 모두 `OBSERVATION_WINDOW` 를 든다 — 문구는 넓힌 창에 맞다.
 *   W4  SAFE_TAP 이 「공유」를 뺀다(실제 내려받기를 일으키지 않게) — 정규식을 소스에서 꺼내 직접 돌린다.
 *   W5  SUBJECT_GRID 가 v2 오늘(`#/today` · `#/v2/today`) · 궁합(`#/v2/couple`) 에 `meta` 를 허용한다(공유 버튼 data-subject="meta").
 *   W6  깊은 걸음(오늘 ④ · 궁합 ⓒ)이 소스에 있다 — 다운로드 이벤트를 세고(`'download'`), 못 닿으면 BLOCK(`window-unreached`),
 *       내려받기가 1 이상이면 BLOCK(`download`) 이다.
 *
 * ⚠️ 못 보는 것(상위 조항): 이 시험은 flow-qa.mjs **소스**를 읽는다 — 실제로 Playwright 를 띄워 돌린 출력은 안 본다
 *    (flow-qa 는 import 하면 곧바로 브라우저를 띄워 시험에서 부를 수 없다). 실행 출력(도달 · 다운로드 0)은 원자료 `_workspace/0356/T5b/` 가 든다.
 *    창이 **실제로** 걸음 ④/ⓒ 에 닿는가는 이 시험이 아니라 flow-qa 실행의 BLOCK(window-unreached)이 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', '.claude', 'skills', 'yeona-flow-qa', 'flow-qa.mjs'), 'utf8');
const WINDOW = '관측 창: 진입 직후 + 오늘 걸음 ④ · 궁합 ⓒ(공유 버튼까지 도달 · 탭은 안 함) · 공유 탭 제외';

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

test('W4 SAFE_TAP 은 「공유」를 탭하지 않는다 — 대조군(복사·저장)은 탭한다', () => {
  const m = SRC.match(/^const SAFE_TAP = \/([^\n]*)\/;$/m);
  assert.ok(m, 'SAFE_TAP 정의를 못 찾았다');
  const rx = new RegExp(m[1]);
  assert.equal(rx.test('공유'), false, '「공유」가 SAFE_TAP 에 들어 있다');
  assert.equal(rx.test('이미지로 공유하기'), false, '공유가 들어간 라벨이 SAFE_TAP 에 걸린다');
  assert.equal(rx.test('복사'), true, '대조군 복사가 SAFE_TAP 에서 빠졌다');
  assert.equal(rx.test('저장'), true, '대조군 저장이 SAFE_TAP 에서 빠졌다');
});

test('W5 SUBJECT_GRID 가 v2 오늘 둘 · 궁합 하나에 meta 를 허용한다', () => {
  for (const route of ['#/today', '#/v2/today', '#/v2/couple']) {
    const line = SRC.split('\n').find((l) => l.trim().startsWith(`'${route}':`));
    assert.ok(line, `${route} 줄이 없다`);
    assert.match(line, /\['[^\]]*'meta'[^\]]*\]/, `${route} 허용에 meta 가 없다 — ${line.trim()}`);
  }
});

test('W6 깊은 걸음 — 다운로드를 세고 · 못 닿으면 BLOCK · 내려받기 ≥ 1 이면 BLOCK', () => {
  assert.match(SRC, /on\('download'/, '다운로드 이벤트 구독이 없다');
  assert.match(SRC, /kind: 'window-unreached'/, '도달 실패 BLOCK 이 없다');
  assert.match(SRC, /kind: 'download'/, '다운로드 BLOCK 이 없다');
  assert.match(SRC, /\.v2-step--4/, '오늘 걸음 ④ 선택자가 없다');
  assert.match(SRC, /data-reveal="done"/, '궁합 ⓒ 선택자가 없다');
});

test('W7 공유 버튼 제외는 구조다(라벨 정규식 밖) · 양성 대조 손잡이는 기본 끔(0356 T5ⓑ qa G1 · 미검증 1)', () => {
  /* sweep 이 누를 버튼 후보에서 [data-role="share"] 를 라벨과 무관하게 뺀다. */
  assert.ok(SRC.includes(`.filter((b) => !b.closest('[data-role="share"]'))`), 'sweep 후보에서 공유 버튼을 구조로 빼지 않는다');
  /* 양성 대조 — 켜야만 누른다(기본 판 download 0 · 켠 판 BLOCK download · 원자료 _workspace/0356/T5bfix/). */
  assert.ok(SRC.includes(`const POSITIVE_SHARE_TAP = process.env.FLOWQA_POSITIVE_SHARE_TAP === '1';`), '양성 대조 손잡이가 없거나 기본이 켜져 있다');
  assert.ok(SRC.includes('if (POSITIVE_SHARE_TAP && row.shareVisible)'), '공유를 누르는 길이 손잡이 밖에 있다');
});
