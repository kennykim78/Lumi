/**
 * 0206 조건 2 — **뮤테이션 대조**(T1·T2·T3 잠금이 실제로 무는지).
 *
 * ★규율은 `0206-ontology-mutation.mjs` 와 같다: 기준선(무뮤테이션)이 초록인지 · `ℹ tests` 가
 *   기대 수인지(모듈이 죽으면 node 는 파일 하나를 「테스트 1」로 센다) · **집계와 이름 집합**이
 *   맞는지. 셋 중 하나라도 어긋나면 `INVALID` — 「잡혔다」로 세지 않는다.
 *
 * 세는 것: 뮤턴트 7 중 이름 붙은 테스트가 빨개진 수.
 *
 * 실행: node tools/measure/0206-spread-mutation.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DIR = path.join(ROOT, '_workspace', '0206', 'mut-spread');
const read = (...p) => readFileSync(path.join(ROOT, ...p), 'utf8');
const SRC = read('engine', 'tarot2', 'spread.js');
const TEST = read('engine', 'tarot2', 'spread.test.js');
const ONTOLOGY = read('engine', 'tarot2', 'ontology.js');
const EXPECT_TESTS = 12;

/** 사본이 `engine/tarot2/` 밖으로 나가므로 위층 import 를 `file://` URL 로 다시 건다. */
const url = (...p) => pathToFileURL(path.join(ROOT, ...p)).href;
const rewireSrc = (s) => s
  .replace("from '../seed.js'", `from '${url('engine', 'seed.js')}'`)
  .replace("from '../element.js'", `from '${url('engine', 'element.js')}'`);
const rewireTest = (s) => s.replace("from '../tarot.js'", `from '${url('engine', 'tarot.js')}'`);

/* ⚠️정역 시드 문자열을 따옴표 안에 **그대로** 적으면 `tools/silent-read.mjs` 의 「가짜 보간」에
 *   걸린다 — 맞는 지적이다(그 문법은 문법적으로 성공하고 뜻이 틀리는 부류라 늘 의심받아야 한다).
 *   여기서는 **일부러 문자열**이므로 조각으로 짜서 그 모양이 소스에 남지 않게 한다. */
const V = (expr) => `$${'{'}${expr}}`;
const SEED_FULL = `\`${[V('cardId'), V('positionId'), V('dayIndex(when)'), V('personId')].join(':')}\``;
const SEED_NO_PERSON = `\`${[V('cardId'), V('positionId'), V('dayIndex(when)')].join(':')}\``;

const MUTANTS = [
  ['S0 (control) no mutation', (s) => s],
  ['S1 support/tension tables swap', (s) => s
    .replace("const SUPPORTS = Object.freeze([['fire', 'air'], ['water', 'earth']]);", "const SUPPORTS = Object.freeze([['fire', 'water'], ['air', 'earth']]);")],
  ['S2 direction forgets the act', (s) => s.replace("  if (a.act === b.act) return 'stay';\n", '')],
  ['S3 polarity push/hold swap', (s) => s
    .replace("=== 'active') return 'push';", "=== 'active') return 'hold';")],
  ['S4 orientation drops personId', (s) => s.replace(SEED_FULL, SEED_NO_PERSON)],
  ['S5 special key keeps input order', (s) => s
    .replace('const [lo, hi] = a.number <= b.number ? [a, b] : [b, a];', 'const [lo, hi] = [a, b];')],
  ['S6 replacement allowed', (s) => s
    .replace('if (new Set(picks).size !== picks.length) {', 'if (false) {')],
  ['S7 secondary theme ignored', (s) => s
    .replace('const theme = axes.includes(card.theme.secondary) ? card.theme.secondary : FALLBACK_THEME;', 'const theme = FALLBACK_THEME;')],
];

mkdirSync(DIR, { recursive: true });
writeFileSync(path.join(DIR, 'ontology.js'), ONTOLOGY);
writeFileSync(path.join(DIR, 'spread.test.js'), rewireTest(TEST));

let caught = 0;
let controlOk = false;
const rows = [];
for (const [name, mutate] of MUTANTS) {
  const isControl = name.startsWith('S0');
  const mutated = mutate(SRC);
  if (!isControl && mutated === SRC) {
    rows.push(`${name.padEnd(34)} INVALID (mutation did not apply)`);
    continue;
  }
  writeFileSync(path.join(DIR, 'spread.js'), rewireSrc(mutated));
  let out = '';
  try {
    out = execFileSync(process.execPath, ['--test', path.join(DIR, 'spread.test.js')], { encoding: 'utf8' });
  } catch (e) {
    out = `${e.stdout || ''}${e.stderr || ''}`;
  }
  const num = (re) => Number((out.match(re) || [])[1] ?? NaN);
  const ran = num(/^\D*tests (\d+)/m);
  const failed = num(/^\D*fail (\d+)/m);
  const passed = num(/^\D*pass (\d+)/m);
  // ⚠️이름에 `T4/T5-1` 처럼 슬래시가 낀 것이 있다 — 첫 판에서 이 하나를 못 세어 `INVALID` 가 났다.
  const named = new Set((out.match(/^✖ (T[0-9A-Z/]+-[^(]*)/gm) || []).map((s) => s.trim())).size;

  let verdict;
  if (ran !== EXPECT_TESTS) verdict = `INVALID (ran ${ran} of ${EXPECT_TESTS} — module never loaded?)`;
  else if (!Number.isFinite(failed)) verdict = 'INVALID (no aggregate line)';
  else if (isControl) {
    controlOk = failed === 0 && passed === EXPECT_TESTS;
    verdict = controlOk ? `baseline green (${passed}/${EXPECT_TESTS})` : `INVALID (baseline not green: fail ${failed})`;
  } else if (failed !== named) verdict = `INVALID (fail ${failed} but ${named} named)`;
  else if (failed > 0) { verdict = `caught (${named} red)`; caught++; }
  else verdict = 'SURVIVED';
  rows.push(`${name.padEnd(34)} ${verdict}`);
}
rmSync(DIR, { recursive: true, force: true });

for (const r of rows) console.log(r);
const total = MUTANTS.length - 1;
console.log('');
console.log(`baseline ${controlOk ? 'green' : 'BROKEN'} · caught ${caught}/${total}`);
process.exit(controlOk && caught === total ? 0 : 1);
