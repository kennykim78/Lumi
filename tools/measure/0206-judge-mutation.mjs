/**
 * 0206 조건 3 — **뮤테이션 대조**(T6 합류 잠금이 무는지).
 *
 * ★`judge.js` 는 사본으로 옮기기가 번거롭다(위층 import 가 열 개다) — 그래서 **원본을 잠깐 고치고
 *   되돌린다**. 되돌림은 `git checkout --` 이 아니라 **원래 바이트를 다시 쓴다**(작업 트리에 다른
 *   변경이 있을 때 그것까지 날리지 않게). 끝에 sha256 으로 **원상복구를 값으로 확인**한다.
 *
 * 세는 것: 뮤턴트 5 중 이름 붙은 테스트가 빨개진 수 · 기준선 초록 · 복구 sha 동일.
 *
 * 실행: node tools/measure/0206-judge-mutation.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const FILE = path.join(ROOT, 'engine', 'judge.js');
const TEST = path.join(ROOT, 'engine', 'judge.tarot.test.js');
const SRC = readFileSync(FILE, 'utf8');
const SHA = createHash('sha256').update(SRC).digest('hex');
const EXPECT_TESTS = 7;

const MUTANTS = [
  ['J0 (control) no mutation', (s) => s],
  ['J1 legacy call grows the keys', (s) => s.replace('  if (options === undefined) return trace;', '  if (false) return trace;')],
  ['J2 tarot overwrites today.favor', (s) => s
    .replace('  const tarot = tarotOf(options.tarot, birth, when);', '  const tarot = tarotOf(options.tarot, birth, when);\n  if (tarot && today.favor) today.favor = { ...today.favor, band: \'good\' };')],
  ['J3 lock ignored (previous dropped)', (s) => s.replace('  if (opt.previous) return opt.previous;', '')],
  ['J4 agree drops the open case', (s) => s.replace("const agree = s === 0 || t === 0 ? 'open' : (s === t ? 'align' : 'cross');", "const agree = s === t ? 'align' : 'cross';")],
  ['J5 merge reads the wrong combo', (s) => s.replace('const combo = tarot ? finalComboOf(tarot) : null;', 'const combo = tarot ? tarot.combos[0] : null;')],
];

let caught = 0;
let controlOk = false;
const rows = [];
try {
  for (const [name, mutate] of MUTANTS) {
    const isControl = name.startsWith('J0');
    const mutated = mutate(SRC);
    if (!isControl && mutated === SRC) {
      rows.push(`${name.padEnd(34)} INVALID (mutation did not apply)`);
      continue;
    }
    writeFileSync(FILE, mutated);
    let out = '';
    try {
      out = execFileSync(process.execPath, ['--test', TEST], { encoding: 'utf8' });
    } catch (e) {
      out = `${e.stdout || ''}${e.stderr || ''}`;
    }
    const num = (re) => Number((out.match(re) || [])[1] ?? NaN);
    const ran = num(/^\D*tests (\d+)/m);
    const failed = num(/^\D*fail (\d+)/m);
    const passed = num(/^\D*pass (\d+)/m);
    const named = new Set((out.match(/^✖ (JT[0-9]+[^(]*)/gm) || []).map((s) => s.trim())).size;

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
} finally {
  writeFileSync(FILE, SRC);
}

const back = createHash('sha256').update(readFileSync(FILE, 'utf8')).digest('hex');
for (const r of rows) console.log(r);
const total = MUTANTS.length - 1;
console.log('');
console.log(`baseline ${controlOk ? 'green' : 'BROKEN'} · caught ${caught}/${total} · restored ${back === SHA ? 'ok' : 'FAILED'}`);
process.exit(controlOk && caught === total && back === SHA ? 0 : 1);
