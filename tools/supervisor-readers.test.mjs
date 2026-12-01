/**
 * `tools/supervisor-readers.mjs` 잠금 (`0340 §3 L3`).
 *
 * 두 겹이다. ① 자가 **하는 줄과 말하는 줄을 가르는가**(고정 입력 · 뮤테이션 대조의 대상).
 * ② 지금 저장소의 「감독 문서를 읽는 시험」 목록을 **지금 값으로** 단언한다 — 새 독자가 생기면(또는 사라지면) 빨개진다.
 *
 * ⚠️이 시험이 **못 보는 것**: 간접 독자는 import 한 모듈의 읽는 함수를 실제로 부르는지 안 본다(상한) ·
 * 자식 프로세스로 읽는 시험 · 경로를 조각 변수로 조립한 읽기 — `NOT_SEEN` 이 출력에도 찍는다. 초록은 「목록이 지금과 같다」일 뿐
 * 「이 목록 밖 시험은 감독 문서에 안 닿는다」가 아니다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tokenize, scanDirect, importSpecs, resolveSpec, reachReaders, listReaders, formatReport,
  NOT_SEEN, REVIEWED_NOT_DIRECT,
} from './supervisor-readers.mjs';

const SUP = 'supervisor';
const dirJoin = `const DIR = join(ROOT, '.Lumi_doc', '${SUP}');`;

/* ───────── ① 자: 하는 줄 vs 말하는 줄 ───────── */

test('R1 tokenize — 주석·문자열·정규식·템플릿 중첩을 자리로 가른다', () => {
  const src = "const a = 1; // 'x'\nconst b = `t ${ f('y') } u`; /* '*/ const r = /'/.test(z);\nconst d = a / 2;";
  const { mask, endState } = tokenize(src);
  assert.equal(endState, 'code');
  const at = (needle, from = 0) => mask[src.indexOf(needle, from)];
  assert.equal(at("'x'"), 'm', '줄 주석 안의 따옴표는 주석');
  assert.equal(at('t $'), 's', '템플릿 본문은 문자열');
  assert.equal(at('f('), 'c', '템플릿 ${} 안의 호출은 코드');
  assert.equal(at("'y'"), 's', '보간 안의 문자열은 문자열');
  assert.equal(at("'*/"), 'm', '블록 주석 안의 따옴표는 주석');
  assert.equal(mask[src.indexOf("/'/")], 'x', '정규식 리터럴 안은 따로 표시');
  assert.equal(mask[src.indexOf('a / 2') + 2], 'c', '나눗셈 슬래시는 코드');
});

test('R2 scanDirect — 경로 조립 + 읽기 호출이 함께 있을 때만 직접 독자', () => {
  const pos = `import { readFileSync } from 'node:fs';\n${dirJoin}\nreadFileSync(join(DIR, 'a.md'));`;
  assert.equal(scanDirect(pos).direct, true);
  // 여러 줄 join — 이어지는 줄(따옴표로 시작)은 앞줄의 호출을 끌어온다
  const multi = `readFileSync(x);\nexport const O = join(ROOT, '.Lumi_doc',\n  '${SUP}', 'a.md');`;
  assert.equal(scanDirect(multi).direct, true, '여러 줄 join');
  const constStr = `readFileSync(x);\nconst SUP_PATH = '.Lumi_doc/${SUP}';`;
  assert.equal(scanDirect(constStr).direct, true, 'const 문자열 초기화');
});

test('R3 scanDirect — 말하는 줄은 안 센다(주석·자료 문자열·정규식·읽기 없는 파일)', () => {
  const cases = [
    ['주석', `readFileSync(x);\n// .Lumi_doc/${SUP}/a.md 를 읽는다\n/* ${SUP} */`],
    ['객체 자료 줄', `readFileSync(x);\nconst o = { file_path: '.Lumi_doc/${SUP}/a.md' };`],
    ['앞줄에 무관한 join 이 있는 자료 줄', `writeFileSync(join(dir, 'a.md'), head({ seq: 1,\n  읽은지시서: '.Lumi_doc/${SUP}/9998-order-x.md' }));\nreadFileSync(y);`],
    ['정규식 리터럴', `readFileSync(x);\nconst re = /${SUP}/;`],
    ['읽기 호출 없음', dirJoin],
    ['템플릿 안 인용', `readFileSync(x);\nconsole.log(\`join(ROOT, '${SUP}')\`);`],
  ];
  for (const [name, src] of cases) assert.equal(scanDirect(src).direct, false, `${name} 은 읽는 줄이 아니다`);
});

test('R4 importSpecs — 코드 자리의 상대 지정자만(주석·문자열 속 인용은 제외)', () => {
  const src = "import a from './a.mjs';\nimport('./b.js');\nconst c = require('./c');\n// import x from './no1.mjs'\nconst s = \"from './no2.mjs'\";\nimport p from 'node:path';";
  assert.deepEqual(importSpecs(src), ['./a.mjs', './b.js', './c']);
});

test('R5 resolveSpec · reachReaders — 직접 / 간접(최단 경로) / 닿지 않음', () => {
  const tracked = new Set(['tools/t1.test.mjs', 'tools/t2.test.mjs', 'tools/t3.test.mjs', 'tools/m1.mjs', 'tools/m2.mjs', 'tools/deep/m3.mjs']);
  assert.equal(resolveSpec('tools/t1.test.mjs', './m1.mjs', tracked), 'tools/m1.mjs');
  assert.equal(resolveSpec('tools/t1.test.mjs', './m2', tracked), 'tools/m2.mjs', '확장자 후보');
  assert.equal(resolveSpec('tools/t1.test.mjs', './nope.mjs', tracked), null);
  const graph = new Map([
    ['tools/t1.test.mjs', ['tools/m1.mjs']],
    ['tools/m1.mjs', ['tools/m2.mjs']],
    ['tools/t2.test.mjs', []],
    ['tools/t3.test.mjs', ['tools/deep/m3.mjs']],
  ]);
  const rows = reachReaders(graph, new Set(['tools/m2.mjs', 'tools/t3.test.mjs']), ['tools/t1.test.mjs', 'tools/t2.test.mjs', 'tools/t3.test.mjs']);
  assert.deepEqual(rows, [
    { test: 'tools/t1.test.mjs', kind: 'indirect', via: ['tools/m1.mjs', 'tools/m2.mjs'] },
    { test: 'tools/t3.test.mjs', kind: 'direct', via: [] },
  ]);
});

/* ───────── ② 지금 저장소의 목록 — 새 독자가 생기면 빨강 ───────── */

/** 직접 독자 시험 — 감독 폴더를 스스로 읽는다. */
const EXPECTED_DIRECT = [
  'tools/_round-naming.test.mjs',
  'tools/deny-guard.test.mjs',
  'tools/measure/0218-pack-source.test.mjs',
  'tools/measure/0222-widen.test.mjs',
  'tools/measure/0224-guard.test.mjs',
  'web/boardReplay.test.js',   // 0430 R6c · 진입 후보 ⓑ 를 판정서 0421 §3 줄로 못 박는다(R14 · 문서 줄을 스스로 읽는다)
  'web/v2CompGlyphs.test.js',
  'web/v2CoupleNull.test.js',
  'web/v2ReportWords.test.js',
  'web/v2TodayFace.test.js',
];

/** 간접 독자 시험(상한) — 감독 폴더를 읽는 모듈을 전이적으로 import 한다. */
const EXPECTED_INDIRECT = [
  'tools/_string-spans.test.mjs',
  'tools/bridge-round.test.mjs',
  'tools/hold-gate-material.test.mjs',
  'tools/measure/0214-budget.test.mjs',
  'tools/measure/0216-copy.test.mjs',
  'tools/measure/0218-report.test.mjs',
  'tools/measure/0220-branch.test.mjs',
  'tools/measure/0220-copy.test.mjs',
  'tools/measure/0222-branch.test.mjs',
  'tools/measure/0222-copy.test.mjs',
  'tools/measure/0224-cell-grammar.test.mjs',
  'tools/measure/0224-tarot.test.mjs',
  'tools/measure/0226-guard.test.mjs',
  'tools/measure/0226-pack.test.mjs',
  'tools/measure/0226-source.test.mjs',
  'tools/measure/0226-table-cells.test.mjs',
  'tools/measure/0228-guard.test.mjs',
  'tools/measure/0228-material.test.mjs',
  'tools/measure/0230-axis.test.mjs',
  'tools/measure/0230-copy.test.mjs',
  'tools/measure/0232-gate.test.mjs',
  'tools/measure/0232-today.test.mjs',
  'tools/measure/0234-voice.test.mjs',
  'tools/measure/0236-seat.test.mjs',
  'tools/measure/0238-seat.test.mjs',
  'tools/measure/0240-notes.test.mjs',
  'tools/measure/0240-seat.test.mjs',
  'tools/measure/0242-patch.test.mjs',
  'tools/measure/0242-wiring.test.mjs',
  'tools/measure/0244-denominator.test.mjs',
  'tools/measure/0246-first-bucket.test.mjs',
  'tools/measure/0246-screen-rule.test.mjs',
  'tools/measure/0246-slot-sections.test.mjs',
  'tools/measure/0246-tarot-identity.test.mjs',
  'tools/measure/0248-notes.test.mjs',
  'tools/measure/0248-seat-census.test.mjs',
  'tools/measure/0248-self-is-a.test.mjs',
  'tools/measure/0250-dark-cells.test.mjs',
  'tools/measure/0252-audit-section10.test.mjs',
  'tools/measure/0252-dark-axes.test.mjs',
  'tools/measure/0253-attract-rule.test.mjs',
  'tools/measure/0253-chapter-pin.test.mjs',
  'tools/measure/0253-comp-binding.test.mjs',
  'tools/measure/0253-seat.test.mjs',
  'tools/measure/0255-budget-units.test.mjs',
  'tools/measure/0295-amend.test.mjs',
  'tools/measure/0301-plain-words.test.mjs',
  'tools/measure/0334-untagged-commits.test.mjs',
  'tools/measure/0451-couple-copy.test.mjs',
  'tools/measure/0451-today-copy.test.mjs',
  'tools/measure/0451-w3-copy.test.mjs',
  'tools/measure/0451-w8-copy.test.mjs',
  'tools/mitigation-audit.test.mjs',
  'tools/order-conflict.test.mjs',
  'tools/pending-audit.test.mjs',
  'web/v2BoardLeapReason.test.js',   // 0398 · 판정서 0393 을 `orderPath` 로 읽는다(BD 사유 인용 대조)
  'web/v2BoardLenses.test.js',
  'web/v2CoupleKeys.test.js',
  'web/v2CuriousSteps.test.js',
  'web/v2ReportSections.test.js',
  'web/v2StepKeys.test.js',
  'web/v2TodayPairs.test.js',
  'web/v2TodaySteps.test.js',
];

const live = listReaders();
const names = (kind) => live.rows.filter((r) => r.kind === kind).map((r) => r.test).sort();
const diff = (got, want) => ({ 새로: got.filter((x) => !want.includes(x)), 사라짐: want.filter((x) => !got.includes(x)) });

test('R6 ★직접 독자 시험 목록이 지금 값과 같다 — 새 독자가 생기면 어느 문서 편집이 어느 시험을 울리는지 목록부터 갱신한다', () => {
  assert.deepEqual(diff(names('direct'), EXPECTED_DIRECT), { 새로: [], 사라짐: [] });
  assert.equal(names('direct').length, 10, `직접 독자 개수 ${names('direct').length}`);
});

test('R7 ★간접 독자(상한) 목록이 지금 값과 같다', () => {
  assert.deepEqual(diff(names('indirect'), EXPECTED_INDIRECT), { 새로: [], 사라짐: [] });
  assert.equal(names('indirect').length, 63, `간접 독자 개수 ${names('indirect').length}`);
});

test('R8 토큰화가 끝까지 코드 상태로 돌아왔다(못 해석한 파일 0) — 아니면 목록이 조용히 얇다', () => {
  assert.deepEqual(live.unparsed, [], '정규식·템플릿을 문자열로 오인한 파일이 있다 — 그 파일의 판정은 믿을 수 없다');
  assert.ok(live.scanned > 500, `스캔한 파일이 ${live.scanned} 뿐이다`);
  assert.ok(live.testCount > 250, `시험 파일이 ${live.testCount} 뿐이다 — 목록 근거가 얇다`);
});

test('R9 예외 목록(REVIEWED_NOT_DIRECT)은 세고, 전부 스캐너가 실제로 직접으로 잡은 것이어야 한다(낡은 예외 금지)', () => {
  assert.deepEqual([...live.skipped].sort(), Object.keys(REVIEWED_NOT_DIRECT).sort(), '예외가 스캐너 판정과 어긋난다 — 낡았거나 이유 없이 늘었다');
  for (const [f, why] of Object.entries(REVIEWED_NOT_DIRECT)) assert.ok(why.length > 20, `${f} 예외에 이유가 없다`);
  assert.equal(Object.keys(REVIEWED_NOT_DIRECT).length, 2); // 0334 + 0372-workspace-prune(임시 픽스처에 쓰기만 · 실문서 미독)
});

test('R10 출력이 못 보는 것을 다 찍는다(초록을 안전으로 오독하지 않게)', () => {
  const out = formatReport(live);
  for (const s of NOT_SEEN) assert.ok(out.includes(s), `못 보는 것이 출력에서 빠졌다: ${s}`);
  assert.ok(out.includes('직접 10 · 간접(상한) 63 · 합 73'), '요약 줄의 개수');
  assert.ok(out.includes('검토 후 직접에서 뺀 파일(예외) 2개'));
});
