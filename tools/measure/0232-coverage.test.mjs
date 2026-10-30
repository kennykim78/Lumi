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
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, basename, resolve } from 'node:path';
import { HARNESSES, harnessHealth, harnessRoutes, appRoutes, coverage } from '../render-coverage.mjs';
import { stripComments } from '../strip-strings.mjs';
import { runInWorktree } from '../_worktree-run.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const routes = () => appRoutes(readFileSync(join(ROOT, 'web/app.js'), 'utf8'));
/** V4 의 사본 판 — V4b 가 그 판의 정리를 따로 본다. */
let v4Run = null;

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

test('V4 — ★★**뮤테이션: 하네스를 죽이면 그 라우트를 안 도는 것으로 센다**(사본에서)', (t) => {
  /* ★이름은 실행마다 유일(pid·시각·난수) — `tools/_worktree-run.mjs`. 고정 이름은 동시 스위트 실행끼리
   *   `fatal: already exists` 로 부딪쳤고, 앞 판의 「먼저 지우기」는 남의 실행 중인 사본까지 지웠다.
   *
   * ★★**두 판정을 가른다**(`0336 §3 A7` · 결정 8). ① **뮤테이션 판정** = `r.error` — 사본에서 하네스를 죽였더니
   *   라우트를 안 도는 것으로 세나. ② **정리 판정** = `r.cleanup` — 사본을 다 치웠나.
   *   옛 판은 ② 를 ① 의 단언 끝에 묶어, 전수 부하 때 `.git/worktrees/<id>` 가 `Permission denied` 로 안 지워지면
   *   (원자료 `_workspace/0321/leak-cause.txt` · 이 기계의 읽기 전용 속성/남의 핸들) **뮤테이션이 맞았는데 빨개졌다**.
   *   ⇒ ② 의 실패는 **숨기지 않고**(진단 + stderr + 남은 이름) ① 을 빨갛게 하지 않는다. 치우기: `git worktree prune`.
   *   ★F176 뒤로는 정리 경로에 상한 재시도·대기가 있다(`_worktree-run.mjs` S1~S3 · `RETRY_MAX`·`RETRY_DELAY_MS`) — 이 시험은 그것을 안 고른다. */
  const r = runInWorktree(ROOT, (wt) => {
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
    const lost = rs.filter((x) => !bent.hit.has(x));
    assert.ok(lost.length > 0, '★하네스를 죽였는데 안 도는 라우트가 안 늘었다 — 이 잠금이 공허하다');
    assert.deepEqual(lost, rs.filter((x) => !live.hit.has(x)), '죽인 것과 뺀 것이 같은 결과라야 한다');
  }, { tag: 'lumi-cov-mut' });
  v4Run = r;
  // ① 뮤테이션 판정 — 정리와 무관하게 먼저 낸다.
  if (r.error) throw r.error;
  // ② 정리 판정 — 보고하되 ① 을 빨갛게 하지 않는다(단언이 아니라 출력).
  t.diagnostic(`cleanup.ok=${r.cleanup.ok} · ${r.cleanup.detail}`);
  if (!r.cleanup.ok) process.stderr.write(`⚠️ [0232-coverage V4] 정리 실패(뮤테이션 판정 아님): ${r.cleanup.detail}\n`);
  assert.equal(typeof r.cleanup.ok, 'boolean', '정리 판정이 나와야 한다(값은 진단으로 낸다)');
});

test('V4b — ★★**정리 판정: 사본 worktree 가 새지 않는다**(`.git/worktrees` 항목·사본 폴더가 남으면 빨강)', () => {
  /* ★`0336 Kenny 결정 · A7/B4`(2026-10-08) — V4 는 정리 실패를 진단으로만 냈다(결정 8). 그러면 **새는 사본이 쌓여도
   *   아무것도 안 운다**. ⇒ 정리를 **따로** 단언한다 — V4 의 뮤테이션 판정은 그대로 두고, 정리만 여기서 빨개진다.
   * ★도구의 `cleanup.ok` 만 믿지 않고 **나무를 직접 본다**: 공통 git 폴더 `worktrees` 아래 각 항목의 `gitdir` 이 사본을 가리키나 ·
   *   `git worktree list` 에 사본이 있나 · 사본 폴더가 디스크에 남았나.
   * V4 가 돌았으면 그 판을 보고(같은 사본), 이름 걸러 V4 를 안 돌렸으면 빈 일로 사본을 하나 만들어 본다. */
  const r = v4Run ?? runInWorktree(ROOT, () => {}, { tag: 'lumi-cov-clean' });
  const fwd = (s) => s.split('\\').join('/');
  const wt = fwd(r.cleanup.wt);
  const name = basename(wt);
  const common = normalize(resolve(ROOT, execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd: ROOT, encoding: 'utf8' }).trim()));
  const admins = join(common, 'worktrees');
  const leakedAdmins = existsSync(admins)
    ? readdirSync(admins).filter((d) => {
      const g = join(admins, d, 'gitdir');
      return d === name || (existsSync(g) && fwd(readFileSync(g, 'utf8')).includes(name));
    })
    : [];
  const listed = fwd(execFileSync('git', ['worktree', 'list', '--porcelain'], { cwd: ROOT, encoding: 'utf8' })).split('\n').filter((l) => l.startsWith('worktree ') && l.includes(name));
  const leaks = [
    ...leakedAdmins.map((d) => `관리 폴더 ${join(admins, d)}`),
    ...listed.map((l) => `git worktree list: ${l}`),
    ...(existsSync(wt) ? [`사본 폴더 ${wt}`] : []),
  ];
  assert.deepEqual(leaks, [], `★사본 worktree 가 샜다 — ${r.cleanup.detail} — 치우기: git worktree prune`);
  assert.equal(r.cleanup.ok, true, `도구의 정리 판정도 참이어야 한다: ${r.cleanup.detail}`);
});

test('V5 — ★잣대가 **너무 넓지 않다**(멀쩡한 자를 죽었다고 안 한다)', () => {
  // 음성 대조 — 지금 하네스 전부가 `ok` 다(V1). 여기서는 **없는 파일**만 죽었다고 해야 한다.
  const h = harnessHealth(ROOT, [...HARNESSES, 'tools/이런-자는-없다.mjs']);
  const dead = h.filter((x) => !x.ok);
  assert.equal(dead.length, 1, '★없는 파일 하나만 죽었다고 해야 한다');
  assert.match(dead[0].why, /파일이 없다/);
});
