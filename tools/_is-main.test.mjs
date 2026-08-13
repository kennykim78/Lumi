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
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMain } from './_is-main.mjs';
import { stripComments, stripStrings } from './strip-strings.mjs';
import { DIR_CASES, DIR_CASE_COUNT } from './_path-fixtures.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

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

// ★디렉터리 이름은 **공용 목록**에서 온다(지시 0020 조건 5 이관) — 이름은 `_path-fixtures`,
//   **실프로세스 생성은 여기**가 한다(그쪽은 `node:fs` 를 안 쓰는 순수 목록이다).
const DIR_HANGUL = DIR_CASES.find((c) => c.name === 'hangul-space').dir;

test('뮤테이션: 공백+한글 경로에서 옛 문자열 가드는 침묵하고 헬퍼는 참', () => {
  const { base, fx } = makeFixture(DIR_HANGUL);
  try {
    const out = runNode(fx);
    assert.match(out, /legacy=false/, '옛 가드가 참이면 이 뮤테이션은 결함을 못 잡는 것이다');
    assert.match(out, /isMain=true/);
  } finally { rmSync(base, { recursive: true, force: true }); }
});

test('ASCII 경로 대조군 — 플랫폼마다 뜻이 다르다(리눅스 예행이 잡았다)', () => {
  // ★2026-08-10 WSL(Ubuntu·node 18) 전체 예행에서 **이 테스트 하나가 실패했다** — 옳은 이유로.
  //   원래 단언은 `legacy=true isMain=true`("옛 가드도 참 = 동작 변경 0")였는데
  //   그건 **Windows 전용 사실**이다. POSIX 에서는 ASCII 경로여도 `argv[1]='/mnt/c/…'` 라
  //   옛 조립이 `file:////mnt/c/…`(슬래시 4)가 되어 **항상 거짓**이다.
  //   → 내 테스트가 플랫폼 의존 사실을 무조건으로 단언하고 있었다. **예행이 그걸 잡았다.**
  const { base, fx } = makeFixture();
  try {
    const out = runNode(fx);
    if (process.platform === 'win32') {
      // Windows·ASCII = 옛 가드도 참 → **이 교정은 판정을 안 바꾼다**(동작 변경 0의 근거).
      assert.match(out, /legacy=true isMain=true/);
    } else {
      // POSIX = 옛 가드가 **ASCII 경로에서도** 거짓 → CLI 블록이 원리적으로 안 돈다.
      // 「그 플랫폼에서 한 번도 참이 아니다」의 **실행 증거**(문자열 시연이 아니다).
      assert.match(out, /legacy=false isMain=true/);
    }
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
 *   CLI 를 발동시킨다는 뜻이다. 아래 검사가 그 조건을 **고정한다.** */

test('★테스트 파일에 CLI 블록이 없다 — 재실행 가능한 확인은 문장이 아니라 명령으로', () => {
  // 근거: 위 메모. `node --test` 가 테스트 파일을 argv[1] 로 돌리므로 테스트 안의
  // `if (isMain(...))` 은 **참이 되어 CLI 가 발동한다**(부작용·프로세스 종료·중복 출력).
  // "이 리포는 CLI 와 테스트를 다른 파일로 둔다"는 **지금 참이고 계속 참일 보장이 없다** → 고정한다.
  const roots = [join(ROOT, 'tools'), join(ROOT, '.claude', 'skills')];
  const files = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(test|selftest)\.mjs$/.test(e)) files.push(p);
    }
  };
  for (const r of roots) if (existsSync(r)) walk(r);
  assert.ok(files.length >= 5, `대상 N 을 찍는다 — 테스트 파일 ${files.length}개(0이면 검사 자체가 안 돈 것)`);
  // ★이 검사 자체가 형태 기반이다 — 첫 판이 **주석 1 + 문자열 리터럴 2** 를 잡았다
  //   (reason-reach.test.mjs 의 앵커 문자열 · 이 파일의 assert 메시지).
  //   → **주석과 문자열을 둘 다 지운 뒤** 본다. policy-notices 는 문자열을 **남겨야** 했고
  //   여기는 **지워야** 한다 — 두 방향이 같은 파일(strip-strings.mjs)에 있는 이유다.
  const codeOnly = (f) => stripStrings(stripComments(readFileSync(f, 'utf8'), f), f);
  const bad = files.filter((f) => /if\s*\(\s*isMain\s*\(/.test(codeOnly(f)));
  assert.deepEqual(bad.map((f) => f.replace(ROOT, '')), [],
    'test/selftest 파일에 `if (isMain(...))` CLI 블록이 있으면 테스트 실행이 CLI 를 발동시킨다');
});

test('★공용 디렉터리 케이스 전건이 여기서 돈다(이관 후 커버리지 유지 · 지시 0020 조건 5)', () => {
  for (const c of DIR_CASES) {
    const { base, fx } = makeFixture(c.dir);
    try {
      assert.match(runNode(fx), /isMain=true/, `${c.name}(${c.why}) 에서 헬퍼가 거짓이면 이관이 커버리지를 줄인 것이다`);
    } finally { rmSync(base, { recursive: true, force: true }); }
  }
  console.log(`   공용 디렉터리 케이스 ${DIR_CASE_COUNT}종 전건 통과(${DIR_CASES.map((c) => c.name).join(' · ')})`);
});
