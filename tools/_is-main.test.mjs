/**
 * `isMain()` 양방향 + 경로 뮤테이션 잠금.
 *
 * ★왜 실제 프로세스로 도는가 — 이 함수는 `process.argv[1]` 과 모듈 URL의 **관계**를 판정한다.
 *   같은 프로세스 안에서 argv 를 흉내 내면 "직접 실행됐다"는 상태 자체를 만들 수 없다.
 *   그래서 픽스처를 써서 (a) 직접 실행 (b) import 두 경로를 **각각 spawn** 한다.
 *
 * ★뮤테이션 대조 — 픽스처는 **옛 문자열 조립 가드와 새 헬퍼를 나란히** 평가해 찍는다.
 *   경로에 공백·한글이 들어가면 옛 가드는 거짓(=CLI 블록 침묵), 새 가드는 참이어야 한다.
 *   대조가 없으면 "지금 통과한다"가 "옳다"의 근거가 되지 않는다.
 *
 * ⚠️ 이 테스트가 못 보는 것: **POSIX 절대경로 조건은 Windows 에서 재현할 수 없다**
 *    (`argv[1]` 이 절대경로면 항상 드라이브 문자로 시작한다). 그 조건은 아래 마지막 케이스에서
 *    **문자열 수준**으로만 보인다 — 실행 재현이 아니다. 심링크·드라이브 대소문자도 안 본다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMain } from './_is-main.mjs';

const HELPER = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '_is-main.mjs')).href;

/** 픽스처: 옛 가드(문자열 조립)와 새 가드(헬퍼)를 같이 찍는다. */
const FIXTURE = `import { isMain } from ${JSON.stringify(HELPER)};
const legacy = !!process.argv[1] && import.meta.url === \`file:///\${process.argv[1].replace(/\\\\/g, '/')}\`;
console.log(\`legacy=\${legacy} isMain=\${isMain(import.meta.url)}\`);
`;

function makeFixture(dirName) {
  const base = mkdtempSync(join(tmpdir(), 'ismain-'));
  const dir = dirName ? join(base, dirName) : base;
  if (dirName) mkdirSync(dir, { recursive: true });
  const fx = join(dir, 'fixture.mjs');
  writeFileSync(fx, FIXTURE, 'utf8');
  const importer = join(dir, 'importer.mjs');
  writeFileSync(importer, `import ${JSON.stringify(pathToFileURL(fx).href)};\n`, 'utf8');
  return { base, fx, importer };
}
const runNode = (file) => execFileSync(process.execPath, [file], { encoding: 'utf8' }).trim();

test('직접 실행이면 참 (실제 프로세스)', () => {
  const { base, fx } = makeFixture();
  try {
    assert.match(runNode(fx), /isMain=true/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('import 되면 거짓 (실제 프로세스)', () => {
  const { base, importer } = makeFixture();
  try {
    // argv[1] = importer.mjs 이고 픽스처는 import 될 뿐이다 → 픽스처의 가드는 거짓이어야 한다.
    assert.match(runNode(importer), /isMain=false/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('뮤테이션: 공백+한글 경로에서 옛 문자열 가드는 침묵하고 헬퍼는 참', () => {
  const { base, fx } = makeFixture('공백 있는 한글 경로');
  try {
    const out = runNode(fx);
    assert.match(out, /legacy=false/, '옛 가드가 참이면 이 뮤테이션은 결함을 못 잡는 것이다');
    assert.match(out, /isMain=true/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('ASCII 경로에서는 옛 가드도 참 — 판정 결과가 같음(동작 변경 0)', () => {
  const { base, fx } = makeFixture();
  try {
    assert.match(runNode(fx), /legacy=true isMain=true/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('argv[1] 없음(-e/REPL)이면 거짓', () => {
  const out = execFileSync(process.execPath,
    ['--input-type=module', '-e', `import { isMain } from ${JSON.stringify(HELPER)}; console.log('r=' + isMain('file:///whatever.mjs'));`],
    { encoding: 'utf8' });
  assert.match(out, /r=false/);
});

test('POSIX 절대경로 — 문자열 수준 시연(실행 재현 아님)', () => {
  // 리눅스/macOS/CI 에서 argv[1] = '/home/u/x.mjs' 일 때 옛 조립은 슬래시가 넷이 된다.
  const argv1 = '/home/u/x.mjs';
  assert.equal(`file:///${argv1.replace(/\\/g, '/')}`, 'file:////home/u/x.mjs');
  // 실제 import.meta.url 은 슬래시 셋이다 → 옛 가드는 그 플랫폼에서 **한 번도** 참이 되지 않는다.
  assert.notEqual('file:////home/u/x.mjs', 'file:///home/u/x.mjs');
});

/* ※ 실측 메모(가정 하나가 틀렸다): `node --test` 는 각 테스트 파일을 **자식 프로세스의 argv[1]**
 *   로 돌린다 → 이 파일 안에서 `isMain(import.meta.url)` 은 **참**이다("테스트는 import 되니 거짓"
 *   이라고 적었다가 실패로 확인했다). 도구 파일에 CLI 블록과 테스트를 같이 두면 테스트 실행이
 *   CLI 를 발동시킨다는 뜻이다 — 이 리포는 CLI 와 테스트를 다른 파일로 두므로 해당 없음. */
