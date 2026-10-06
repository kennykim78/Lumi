/**
 * ★★**상시 잠금 — 커버리지는 하네스가 *도는지* 묻는다** (`0232` 조건 2).
 *
 * ★왜 — `tools/wordbreak-sweep.mjs` 가 **한 달 동안 `SyntaxError`** 인 채로 「상시 하네스」에 이름을 올렸고,
 *   `render-coverage` 는 파일을 **읽어서 `#/` 를 긁을 뿐 돌려 보지 않아** 「안 도는 라우트 **0**」을 찍었다.
 *   실제로는 **`#/legal` 1 개**가 안 돌았고 그 라우트를 **죽은 자가 혼자** 떠받치고 있었다.
 *   ⇒ ★**「안다」와 「돈다」는 다른 축이다.**
 *
 * ★여기서 재는 것: 하네스 건강을 **실제로** 재나 · ★**죽이면 그 라우트를 안 도는 것으로 세나**(뮤테이션) ·
 *   ★**고친 자가 다시 안 깨졌나** · 잣대가 **너무 넓지 않나**(멀쩡한 자를 죽었다고 안 하나).
 * ★안 보는 것: 하네스가 그 라우트에서 **무엇을 재나**(도는 것과 재는 것은 다르다 · 자가 스스로 적는다) ·
 *   **불러오자마자 터지는** 자(파싱만 본다).
 *
 * ⛔절대수 0 — 13·6 을 안 박고 **관계**로 든다. ⛔뮤테이션은 **사본에서**(진짜 나무 금지).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync, readdirSync, chmodSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { HARNESSES, harnessHealth, harnessRoutes, appRoutes, coverage } from '../render-coverage.mjs';
import { stripComments } from '../strip-strings.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const routes = () => appRoutes(readFileSync(join(ROOT, 'web/app.js'), 'utf8'));

test('V1 — ★하네스 건강을 **실제로** 잰다(파싱되나) · 지금은 전부 돈다', () => {
  const h = harnessHealth();
  assert.equal(h.length, HARNESSES.length, '하네스 수와 판정 수가 다르다');
  assert.deepEqual(h.filter((x) => !x.ok).map((x) => `${x.file}: ${x.why}`), [],
    '★돌 수 없는 상시 하네스가 있다 — 그 자의 라우트는 커버리지에서 빠진다');
  for (const x of h) assert.ok(existsSync(join(ROOT, x.file)), `등재한 하네스가 없다: ${x.file}`);
});

test('V2 — ★`wordbreak-sweep` 이 **고쳐졌다**(한 달 만에) · 두 라우트를 따로 든다', () => {
  const p = join(ROOT, 'tools/wordbreak-sweep.mjs');
  execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });   // 안 되면 던진다
  /* ★★**주석을 지우고 본다** — 안 지우면 **고침을 설명하는 주석의 인용문**이 걸린다.
   *   ⚠️실제로 이 줄이 처음에 그렇게 **빨개졌다**: 내가 주석에 옛 줄을 그대로 인용해 놓고
   *   「옛 결함이 돌아왔다」로 판정했다. ⇒ ★**인용된 코드는 코드가 아니다**(`0231` 조건 3 의 T4).
   *   그 축을 만든 바로 다음 회차에 **내가 그 함정에 빠졌다** — 그래서 여기서 잠근다. */
  const src = stripComments(readFileSync(p, 'utf8'));
  assert.doesNotMatch(src, /\{\s*id:\s*'settings',\s*url:\s*'#\/ritual',\s*'#\/settings'\s*\}/,
    '★뭉개진 줄이 돌아왔다');
  // 음성 대조 — 주석을 안 지우면 **인용문 때문에** 걸린다(이 시험이 무엇을 막는지 값으로).
  assert.match(readFileSync(p, 'utf8'), /url:\s*'#\/ritual',\s*'#\/settings'/,
    '★주석의 인용문이 사라졌다 — 그러면 위 `stripComments` 가 무엇을 막는지 안 보인다');
  // 의도대로 **둘 다** 있다(`f88d4a6` 이 하려던 것).
  assert.match(src, /id:\s*'ritual',\s*url:\s*'#\/ritual'/, '`ritual` 항목이 없다');
  assert.match(src, /id:\s*'settings',\s*url:\s*'#\/settings'/, '`settings` 항목이 없다');
});

test('V3 — ★안 도는 라우트가 **0** 이다(2-a 에 1 로 드러났던 그 자리)', () => {
  const c = coverage();
  assert.deepEqual(c.uncovered, [], `★안 도는 라우트가 있다 — ${c.uncovered.map((r) => `#/${r}`).join(' · ')}`);
  assert.equal(c.dead.length, 0, '돌 수 없는 하네스가 있다');
  assert.equal(c.scanned, HARNESSES.length, '센 하네스 수가 등재 수와 다르다');
  assert.ok(c.routes.length > 0 && c.covered.length === c.routes.length);
});

test('V4 — ★★**뮤테이션: 하네스를 죽이면 그 라우트를 안 도는 것으로 센다**(사본에서)', () => {
  /* ★이름은 실행마다 유일(pid·시각·난수) — 고정 이름은 동시 스위트 실행끼리 `fatal: already exists` 로 부딪쳤고,
   *   앞 판의 「먼저 지우기」는 남의 실행 중인 사본까지 지웠다. 그래서 선제 remove 도 뺐다(내 이름은 새것이다). */
  const wt = `C:/tmp/lumi-cov-mut-${process.pid}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const git = (a) => execFileSync('git', a, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8' });
  git(['worktree', 'add', '-q', '--detach', wt, 'HEAD']);
  /* ★★**내가 만든 관리 항목을 내가 지웠는지 확인한다**(판정 `0321` §5 6).
   *   ⚠️앞 판은 지우기 실패를 `catch {}` 로 삼켰다. 실패의 꼴(원자료 `_workspace/0321/leak-cause.txt`):
   *   이 기계에서는 폴더에 **읽기 전용(R) 속성**이 뒤늦게 붙는다(설정 주체 모름 · `web/`·`.git/refs` 에도 있다).
   *   Git for Windows 는 R 붙은 폴더를 못 지워 `worktree remove --force` 가 `.git/worktrees/<id>` 를
   *   ORIG_HEAD·logs·refs 째 남기고(`Permission denied`) → 다음 회차 add 는 같은 이름이 차 있어
   *   `lumi-cov-mutN` 을 새로 판다 ⇒ **소리 없이 하나씩 쌓였다**(0321 기준 217). 남의 핸들(공유-삭제 없이
   *   파일을 잡은 프로세스)도 같은 꼴을 낸다.
   *   ⇒ ① 지우기 전 **내 관리 폴더의** R 을 푼다(아는 원인) ② 관리 폴더 경로를 **만들 때** 받아 두고,
   *   지운 뒤 **없음을 확인**한다. 남았으면 던진다(모르는 원인은 터진다).
   *   ⛔재시도·대기 없음 — 남은 것을 이름과 내용으로 말하고 빨개진다(치우기는 `git worktree prune`). */
  const admin = git(['-C', wt, 'rev-parse', '--absolute-git-dir']).trim();
  let body = null;
  try {
    const target = join(wt, 'tools/wordbreak-sweep.mjs');
    const before = readFileSync(target, 'utf8');
    // ★사본에서만 깨뜨린다 — 진짜 나무는 안 건드린다.
    writeFileSync(target, `${before}\nconst 깨뜨림 = { 떠도는문자열 '이건 문법이 아니다' };\n`, 'utf8');
    const bent = harnessRoutes(wt);
    assert.equal(bent.dead.length, 1, '★사본에서 하네스를 깨뜨렸는데 **안 죽었다고 센다**');
    assert.match(bent.dead[0].file, /wordbreak-sweep/);
    // 그 자가 혼자 떠받치던 라우트가 **안 도는 것**으로 떨어진다.
    const live = harnessRoutes(wt, HARNESSES.filter((h) => !h.includes('wordbreak-sweep')));
    const rs = appRoutes(readFileSync(join(wt, 'web/app.js'), 'utf8'));
    const lost = rs.filter((r) => !bent.hit.has(r));
    assert.ok(lost.length > 0, '★하네스를 죽였는데 안 도는 라우트가 안 늘었다 — 이 잠금이 공허하다');
    assert.deepEqual(lost, rs.filter((r) => !live.hit.has(r)), '죽인 것과 뺀 것이 같은 결과라야 한다');
  } catch (e) {
    body = e;
  }
  // ① R 풀기 — 내가 만든 관리 폴더와 그 아래 폴더만(Windows 에서 chmod 쓰기 비트 = 읽기 전용 속성 해제)
  const writable = (d) => {
    chmodSync(d, 0o777);
    for (const e of readdirSync(d, { withFileTypes: true })) if (e.isDirectory()) writable(join(d, e.name));
  };
  if (existsSync(admin)) writable(admin);
  let removeErr = '';
  try { git(['worktree', 'remove', wt, '--force']); } catch (e) { removeErr = String(e.stderr || e.message).trim(); }
  const leftAdmin = existsSync(admin) ? readdirSync(admin) : null;
  const leftTree = existsSync(wt);
  if (body) throw body;
  assert.ok(leftAdmin === null && !leftTree,
    `★사본 worktree 를 만들고 **다 못 지웠다** — 관리 폴더 ${admin} ${leftAdmin === null ? '없음' : `남음[${leftAdmin.join(', ')}]`}`
    + ` · 사본 폴더 ${leftTree ? '남음' : '없음'} · remove: ${removeErr || '(출력 없음)'}`
    + ' — R 은 풀었다 ⇒ 다른 원인(남의 핸들 등 · Windows). 치우기: git worktree prune');
});

test('V5 — ★잣대가 **너무 넓지 않다**(멀쩡한 자를 죽었다고 안 한다)', () => {
  // 음성 대조 — 지금 하네스 전부가 `ok` 다(V1). 여기서는 **없는 파일**만 죽었다고 해야 한다.
  const h = harnessHealth(ROOT, [...HARNESSES, 'tools/이런-자는-없다.mjs']);
  const dead = h.filter((x) => !x.ok);
  assert.equal(dead.length, 1, '★없는 파일 하나만 죽었다고 해야 한다');
  assert.match(dead[0].why, /파일이 없다/);
});
