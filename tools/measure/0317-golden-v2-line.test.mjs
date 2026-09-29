/**
 * ★qa `golden lint` 줄이 `_v2` 절대수를 찍는다(`0317 §3 9` · `§6 3`).
 *
 * ★왜 — `0315 §12-1` 로 golden-lint 가 `_v2`(판단 칸 팩)를 걷게 됐지만 그 수는 **CLI 출력에만** 찍혔다.
 *   사람이 보는 줄은 qa 한 줄이다 — 거기 없으면 `_v2` 스캔이 조용히 꺼져도 게이트 줄은 그대로다
 *   (상위 조항 「좁힌 범위를 출력에 명시」).
 *
 * ★잣대는 golden-lint 가 낸 수를 **베끼지 않는다** — 팩 디렉터리를 **따로** 세어 댄다.
 *   베끼면 스캔이 꺼졌을 때 「0 == 0」으로 초록이다.
 *
 * ⚠️안 보는 것: qa-gate 를 **실행하지는 않는다**(수 분 · 다른 게이트와 겹치면 측정기가 오염된다) —
 *   qa-gate 소스의 `golden lint` 구획이 이 조각을 **두 갈래(PASS·WARN) 다** 붙이는지를 글자로 본다.
 *   구획 경계는 머리 주석 두 줄(「// 7. Golden lint」 · 「// 7-a.」)이다 — 못 찾으면 던진다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { runGoldenLint, v2GateSuffix } from '../../.claude/skills/lumi-qa/golden-lint.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const V2 = join(ROOT, 'content/ko/_v2');

/** 팩을 따로 센다 — 파일 수 · 한글 문자열 칸 수. */
function independentCount() {
  const files = readdirSync(V2).filter((f) => f.endsWith('.json'));
  let cells = 0;
  for (const f of files) {
    for (const v of Object.values(JSON.parse(readFileSync(join(V2, f), 'utf8')))) {
      if (typeof v === 'string' && /[가-힣]/.test(v)) cells++;
    }
  }
  return { files: files.length, cells };
}

test('V1 — 조각의 수 == 팩을 따로 센 수', () => {
  const want = independentCount();
  assert.ok(want.files > 0 && want.cells > 0, '팩이 비면 공허하다');
  const s = v2GateSuffix(runGoldenLint({ locale: 'ko' }).v2);
  assert.ok(s.includes(`_v2 ${want.files}파일/${want.cells}셀`), `조각 = ${s} · 따로 센 수 = ${want.files}/${want.cells}`);
  assert.match(s, /풀 규칙 미적용/);
  assert.match(s, /L7 제목층 \d+/);
});

test('V2 — 뮤테이션: `_v2` 스캔이 꺼지면 수가 사라진다', () => {
  const want = independentCount();
  /* `--file=` 한 파일 지정 = golden-lint 가 `_v2` 를 **안 걷는** 실제 갈래. */
  const off = v2GateSuffix(runGoldenLint({ locale: 'ko', only: 'fortune.json' }).v2);
  assert.ok(!off.includes(`/${want.cells}셀`), `꺼졌는데 수가 남았다: ${off}`);
  assert.match(off, /안 봄/);
});

test('V3 — qa-gate `golden lint` 구획이 PASS·WARN 두 갈래 다 조각을 붙인다', () => {
  const src = readFileSync(join(ROOT, '.claude/skills/lumi-qa/qa-gate.mjs'), 'utf8');
  const a = src.indexOf('// 7. Golden lint');
  const b = src.indexOf('// 7-a.', a);
  assert.ok(a >= 0 && b > a, 'golden lint 구획 머리를 못 찾았다 — 경계가 바뀌었다');
  const block = src.slice(a, b);
  const adds = block.split('add(').length - 1;
  const withSuffix = block.split('v2GateSuffix(').length - 1;
  assert.ok(adds >= 2, `구획 안 add( ${adds} — 갈래를 못 읽었다`);
  /* SKIP(콘텐츠 없음) 갈래는 golden-lint 를 안 돌리므로 조각이 없다 — 나머지 전부에 붙는다. */
  assert.equal(withSuffix, adds - 1, `조각을 붙인 갈래 ${withSuffix} / 돌린 갈래 ${adds - 1}`);
});
