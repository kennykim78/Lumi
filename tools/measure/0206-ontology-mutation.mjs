/**
 * 0206 조건 1 — **뮤테이션 대조**(잠금이 실제로 무는지).
 *
 * ★규율(CLAUDE.md · `mutation-harness-silent-noop`): 종료 코드나 요약 한 줄로 판정하지 않는다.
 *   **집계**(`ℹ tests N` · `ℹ fail N`)와 **이름**(`✖ T0-…`)을 따로 뽑아 어긋나면 `INVALID`.
 *   사본은 import 를 다시 걸고 돌린 뒤 지운다.
 *
 * ⚠️★**세 번째로 같은 함정에 빠졌다**(2026-09-08 · 이번 회차 실측): 사본의 import 를
 *   윈도우 절대경로(`C:\…`)로 다시 걸었더니 `ERR_UNSUPPORTED_ESM_URL_SCHEME` 로 **모듈이 아예
 *   안 올라갔고**, 그때도 `ℹ fail 1` 이 찍혀서 6/6 「잡혔다」로 보였다. 파일 하나가 통째로 죽으면
 *   node 는 그걸 **테스트 1 개**로 센다 — 그래서 이제 **`ℹ tests` 가 7 인지**를 같이 본다
 *   (「관측 대상이 재려는 것 전체인가」 — 실패 수만 보면 죽은 것과 빨개진 것이 같아 보인다).
 *   경로는 `pathToFileURL` 로 건다.
 *
 * 세는 것: 뮤턴트 6 중 **이름 붙은 테스트가 빨개진 수** · 기준선(무뮤테이션)은 7/7 초록이어야 한다.
 *
 * 실행: node tools/measure/0206-ontology-mutation.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const DIR = path.join(ROOT, '_workspace', '0206', 'mut');
const SRC = readFileSync(path.join(ROOT, 'engine', 'tarot2', 'ontology.js'), 'utf8');
const TEST = readFileSync(path.join(ROOT, 'engine', 'tarot2', 'ontology.test.js'), 'utf8');
const EXPECT_TESTS = 7;

/** 사본이 원본 위치를 벗어나므로 상대 import 를 다시 건다 — ★`file://` URL 이라야 한다. */
const legacy = pathToFileURL(path.join(ROOT, 'engine', 'tarot.js')).href;
const rewire = (s) => s.replace("from '../tarot.js'", `from '${legacy}'`);

const MUTANTS = [
  ['M0 (control) no mutation', (s) => s],
  ['M1 element 4 fire->earth', (s) => s.replace("4: 'fire', 8:", "4: 'earth', 8:")],
  ['M2 theme 0 secondary flow->self', (s) => s.replace("0: ['self', 'flow'],", "0: ['self', 'self'],")],
  ['M3 ids swap moon/sun', (s) => s.replace("'moon', 'sun',", "'sun', 'moon',")],
  ['M4 meaning drops the self axis', (s) => s.replace("['core', 'love', 'work', 'self']", "['core', 'love', 'work']")],
  ['M5 act boundary 7->6', (s) => s.replace("if (n <= 7) return 'self';", "if (n <= 6) return 'self';")],
  ['M6 ontology grows a score', (s) => s.replace('    meaning: meaningKeysOf(id),', '    meaning: meaningKeysOf(id),\n    score: number,')],
];

mkdirSync(DIR, { recursive: true });
writeFileSync(path.join(DIR, 'ontology.test.js'), rewire(TEST));

let caught = 0;
let controlOk = false;
const rows = [];
for (const [name, mutate] of MUTANTS) {
  const isControl = name.startsWith('M0');
  const mutated = mutate(SRC);
  if (!isControl && mutated === SRC) {
    rows.push(`${name.padEnd(34)} INVALID (mutation did not apply)`);
    continue;
  }
  writeFileSync(path.join(DIR, 'ontology.js'), mutated);
  let out = '';
  try {
    out = execFileSync(process.execPath, ['--test', path.join(DIR, 'ontology.test.js')], { encoding: 'utf8' });
  } catch (e) {
    out = `${e.stdout || ''}${e.stderr || ''}`;
  }
  const num = (re) => Number((out.match(re) || [])[1] ?? NaN);
  const ran = num(/^\D*tests (\d+)/m);
  const failed = num(/^\D*fail (\d+)/m);
  const passed = num(/^\D*pass (\d+)/m);
  /* ★이름은 `✖ T0-…` 만 센다 — 파일 통째 실패 줄(`✖ <path>`)을 이름으로 세면 죽은 것이 빨개진 것으로 보인다.
   *   ⚠️node 는 같은 이름을 **두 번** 찍는다(그때그때 한 번 + 끝의 `failing tests:` 목록에 한 번) —
   *   그래서 **줄 수가 아니라 이름 집합의 크기**를 센다(안 그러면 늘 두 배로 나온다). */
  const named = new Set((out.match(/^✖ (T0-[^(]*)/gm) || []).map((s) => s.trim())).size;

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
