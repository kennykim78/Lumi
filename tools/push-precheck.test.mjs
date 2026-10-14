/**
 * push 사전 체크 자(`tools/push-precheck.mjs`) 잠금 — 0340 §3 L4.
 *
 * 잠그는 것: (1) 조상이 아닌 해시 → 빨강 줄 + exit 1 (2) 서버·엔진·콘텐츠 디렉터리 diff 수
 * (3) 범위 커밋 수·꼬리표별 수 (4) 범위 안 `[live]` 마다 verdict.txt 경로 유무(없으면 이름)
 * (5) 모르는 해시는 터진다(exit 2) (6) git 은 읽기 하위명령만 부른다 — push 0
 * (7) 실제 01650fc 재현: 9e869c8..01650fc = 41 커밋 · 76 파일 · 서버 0.
 *
 * ⚠️ 못 보는 것: verdict.txt 의 내용(VERIFIED/CONDITIONAL)은 읽지 않는다 — 경로 유무와 해시 언급만 본다.
 *    푸시될 원격의 실제 상태는 모른다(`origin/main` 은 로컬 추적 참조다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const TOOL = join(HERE, 'push-precheck.mjs');

const sh = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a], { cwd, encoding: 'utf8' }).trim();
const put = (cwd, rel, body) => { const p = join(cwd, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, body); };
const commit = (cwd, rel, msg) => { put(cwd, rel, msg + Math.random()); sh(cwd, 'add', rel); sh(cwd, 'commit', '-m', msg); return sh(cwd, 'rev-parse', 'HEAD'); };
const run = (cwd, ...args) => spawnSync('node', [TOOL, ...args], { cwd, encoding: 'utf8' });

function fixture() {
  const d = mkdtempSync(join(tmpdir(), 'pp-'));
  sh(d, 'init', '-q', '-b', 'main');
  const base = commit(d, 'README.md', '[doc] base');
  sh(d, 'update-ref', 'refs/remotes/origin/main', base);
  return { d, base };
}

test('P1 조상이 아닌 해시는 빨강 줄 + exit 1', () => {
  const { d, base } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    sh(d, 'update-ref', 'refs/remotes/origin/main', a); // 원격이 a 까지 나아갔다
    sh(d, 'checkout', '-q', '-b', 'side', base);
    const side = commit(d, 'web/b.js', '[tool] b');
    const r = run(d, side);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /RED ancestor/);
    sh(d, 'update-ref', 'refs/remotes/origin/main', base);
    const ok = run(d, a);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /OK ancestor/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P2 서버·엔진·콘텐츠 디렉터리 diff 수 + 범위 커밋 수 + 꼬리표별 수 + tree', () => {
  const { d } = fixture();
  try {
    commit(d, 'api/x.php', '[live] x');
    commit(d, 'api/y.php', '[tool] y');
    commit(d, 'content/ko/z.json', '[doc] z');
    const head = commit(d, 'web/w.js', '무표 커밋');
    mkdirSync(join(d, '_workspace', 'q', 'qa-1'), { recursive: true });
    const r = run(d, head);
    assert.match(r.stdout, /commits 4\b/);
    assert.match(r.stdout, /tag \[live\] 1/);
    assert.match(r.stdout, /tag \[tool\] 1/);
    assert.match(r.stdout, /tag \[doc\] 1/);
    assert.match(r.stdout, /tag 무표 1/);
    assert.match(r.stdout, /dir api 2\b/);
    assert.match(r.stdout, /dir content 1\b/);
    assert.match(r.stdout, /dir engine 0\b/);
    assert.match(r.stdout, /dir sql 0\b/);
    assert.match(r.stdout, /dir cron 0\b/);
    assert.match(r.stdout, new RegExp('tree ' + sh(d, 'rev-parse', head + '^{tree}')));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P3 [live] 마다 verdict.txt 경로 유무 — 없으면 이름, 있으면 경로', () => {
  const { d } = fixture();
  try {
    const l1 = commit(d, 'web/a.js', '[live] 있는 것');
    const l2 = commit(d, 'web/b.js', '[live] 없는 것');
    mkdirSync(join(d, '_workspace', 'w', 'qa-a'), { recursive: true });
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · ${l1.slice(0, 7)} · 근거\n`);
    const r = run(d, l2);
    assert.equal(r.status, 1, '없는 [live] 가 있으면 빨강');
    assert.match(r.stdout, new RegExp('live OK ' + l1.slice(0, 7) + '.*verdict\\.txt'));
    assert.match(r.stdout, new RegExp('live RED ' + l2.slice(0, 7) + '.*없는 것'));
    // 둘 다 갖추면 초록
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · ${l1.slice(0, 7)} ${l2.slice(0, 7)}\n`);
    assert.equal(run(d, l2).status, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P4 모르는 해시·인자 없음은 터진다(exit 2) — 빈 결과로 깨끗하다고 하지 않는다', () => {
  const { d } = fixture();
  try {
    assert.equal(run(d, 'deadbeefdeadbeef').status, 2);
    assert.equal(run(d).status, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P5 git 하위명령은 읽기만 — push 0', async () => {
  const { precheck } = await import('./push-precheck.mjs');
  const { d } = fixture();
  try {
    const head = commit(d, 'web/a.js', '[tool] a');
    const seen = [];
    const git = (...a) => { seen.push(a[0]); return execFileSync('git', a, { cwd: d, encoding: 'utf8' }); };
    precheck({ hash: head, git, cwd: d });
    const ALLOWED = new Set(['rev-parse', 'merge-base', 'rev-list', 'diff', 'log', 'cat-file']);
    assert.ok(seen.length > 0);
    for (const s of seen) assert.ok(ALLOWED.has(s), '허용 밖 git 하위명령: ' + s);
    assert.ok(!seen.includes('push'));
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P7 「형식 이전」 — 경계(--format-boundary)의 조상인 [live] 는 RED 가 아니라 따로 센다 · 경계 뒤 [live] 는 RED (0342 §3 L4′)', () => {
  const { d } = fixture();
  try {
    const old1 = commit(d, 'web/a.js', '[live] 형식 이전 하나');
    const old2 = commit(d, 'web/b.js', '[live] 형식 이전 둘');
    const edge = old2; // 경계 = old2 (자기 자신도 조상으로 친다)
    const r0 = run(d, edge, '--format-boundary', edge);
    assert.equal(r0.status, 0, r0.stdout + r0.stderr);
    assert.match(r0.stdout, /형식 이전 2개/, r0.stdout);
    assert.match(r0.stdout, /RED 0개/, r0.stdout);
    assert.match(r0.stdout, new RegExp('live 형식이전 ' + old1.slice(0, 7)));
    assert.doesNotMatch(r0.stdout, /live RED/);
    const post = commit(d, 'web/c.js', '[live] 경계 뒤 가짜');
    const r1 = run(d, post, '--format-boundary', edge);
    assert.equal(r1.status, 1, r1.stdout + r1.stderr);
    assert.match(r1.stdout, new RegExp('live RED ' + post.slice(0, 7)));
    assert.match(r1.stdout, /RED 1개/, r1.stdout);
    assert.match(r1.stdout, /형식 이전 2개/, r1.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P8 경계를 모르면 터진다(exit 2) · 경계 값 없음도 터진다', () => {
  const { d } = fixture();
  try {
    const h = commit(d, 'web/a.js', '[live] x');
    assert.equal(run(d, h, '--format-boundary', 'deadbeefdeadbeef').status, 2);
    assert.equal(run(d, h, '--format-boundary').status, 2);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P9 경계 플래그가 없고 기본 경계(c292500)가 이 사본에 없으면 아무것도 형식 이전으로 세지 않는다(엄격 쪽) — 줄에 그 사실을 적는다', () => {
  const { d } = fixture();
  try {
    const h = commit(d, 'web/a.js', '[live] 없는 것');
    const r = run(d, h);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /live RED/);
    assert.match(r.stdout, /형식 이전 0개/);
    assert.match(r.stdout, /경계 c292500 없음/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P11 「꼬리표 자리 위반」 — 경계 뒤 제목 끝에 단 [live] 는 위반 줄로 센다 · RED·형식 이전과 합치지 않는다 (0344 §3 L6)', () => {
  const { d } = fixture();
  try {
    const edge = commit(d, 'web/a.js', '[tool] 경계');
    const tail = commit(d, 'web/b.js', '[tool] 뒤에 단 꼬리표 [live]');
    const r = run(d, tail, '--format-boundary', edge);
    assert.equal(r.status, 0, '위반은 RED 가 아니다: ' + r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp('꼬리표 자리 위반 ' + tail.slice(0, 7)), r.stdout);
    assert.match(r.stdout, /꼬리표 자리 위반 1개/, r.stdout);
    assert.match(r.stdout, /RED 0개/, r.stdout);
    assert.match(r.stdout, /형식 이전 0개/, r.stdout);
    assert.match(r.stdout, /live 0개/, r.stdout);
    // 경계의 조상인 같은 꼴은 위반으로 세지 않는다(소급 0)
    const r2 = run(d, edge, '--format-boundary', tail);
    assert.match(r2.stdout, /꼬리표 자리 위반 0개/, r2.stdout);
    // 앞머리 [live] 는 위반이 아니다
    const head = commit(d, 'web/c.js', '[live] 앞머리');
    const r3 = run(d, head, '--format-boundary', edge);
    assert.doesNotMatch(r3.stdout, new RegExp('꼬리표 자리 위반 ' + head.slice(0, 7)), r3.stdout);
    assert.match(r3.stdout, /꼬리표 자리 위반 1개/, r3.stdout); // 위반은 tail 하나뿐
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P13 「꼬리표 자리 위반」 = 제목 끝 꼬리표만 — 산문 속 [live] 언급·앞머리는 0 · 끝 `[live]` 또는 `[live] (…)` 는 1 (0346 §3 L6′)', () => {
  const { d } = fixture();
  try {
    const edge = commit(d, 'web/a.js', '[tool] 경계');
    const count = (msg) => {
      const h = commit(d, 'web/' + Math.random().toString(36).slice(2) + '.js', msg);
      const r = run(d, h, '--format-boundary', edge);
      const m = /꼬리표 자리 위반 (\d+)개/.exec(r.stdout);
      assert.ok(m, r.stdout);
      // 위반은 이 커밋 하나만 본다 — 직전 커밋들이 위반이면 누적되므로 해당 커밋 줄 유무로 가른다
      return new RegExp('꼬리표 자리 위반 ' + h.slice(0, 7)).test(r.stdout) ? 1 : 0;
    };
    assert.equal(count('[tool] push-precheck 는 [live] 가 있는데 앞머리가 아닌 커밋을 센다'), 0, '산문 속 언급');
    assert.equal(count('[tool] 산문 끝이 아닌 [live] 는 세지 않는다 (0346 §3 L6′)'), 0, '산문 + 꼬리 괄호');
    assert.equal(count('[live] 앞머리 (0346 §3 L6′)'), 0, '앞머리');
    assert.equal(count('feat: 공유 조립 [live] (0340 §3 D0-2)'), 1, '끝 꼬리표 + 괄호');
    assert.equal(count('feat: 공유 조립 [live]'), 1, '끝 꼬리표');
    assert.equal(count('feat: 공유 조립 [live]  '), 1, '끝 꼬리표 + 공백');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P15 경계의 조상인 「제목 끝 [live]」 커밋이 범위 안에 있어도 꼬리표 자리 위반 0 — 소급 0 (0348 §3 L6″)', () => {
  const { d } = fixture();
  try {
    const x = commit(d, 'web/x.js', '[tool] 경계 앞에 단 꼬리표 [live]'); // 경계의 조상 · 범위 안
    const edge = commit(d, 'web/e.js', '[tool] 경계');
    const r = run(d, edge, '--format-boundary', edge);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /commits 2\b/, '범위 안에 x 가 들어 있어야 이 시험이 뜻이 있다: ' + r.stdout);
    assert.doesNotMatch(r.stdout, new RegExp('꼬리표 자리 위반 ' + x.slice(0, 7)), r.stdout);
    assert.match(r.stdout, /꼬리표 자리 위반 0개/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P16 `[live] … [live]` 꼴 — 앞머리 꼬리표가 있으면 끝 꼬리표는 위반이 아니다 (0348 §3 L6″)', () => {
  const { d } = fixture();
  try {
    const edge = commit(d, 'web/a.js', '[tool] 경계');
    const h = commit(d, 'web/b.js', '[live] fix 공유 조립 [live]');
    mkdirSync(join(d, '_workspace', 'w', 'qa-a'), { recursive: true });
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · ${h.slice(0, 7)} · 근거\n`);
    const r = run(d, h, '--format-boundary', edge);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /live 1개 · RED 0개/, r.stdout);
    assert.match(r.stdout, /꼬리표 자리 위반 0개/, r.stdout);
    assert.doesNotMatch(r.stdout, new RegExp('꼬리표 자리 위반 ' + h.slice(0, 7)), r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P14 실제 범위 01650fc..42ebcab — 꼬리표 자리 위반 = 1 (2b70651 만) (0346 §3 L6′)', (t) => {
  try { for (const h of ['01650fc', '42ebcab', 'c292500']) sh(REPO, 'cat-file', '-e', h + '^{commit}'); }
  catch { return t.skip('01650fc/42ebcab/c292500 이 이 사본에 없다 — skip = 이 사본에서는 실제 범위 잠금 없음'); }
  const r = run(REPO, '42ebcab', '--base', '01650fc');
  assert.match(r.stdout, /꼬리표 자리 위반 1개/, r.stdout);
  assert.match(r.stdout, /꼬리표 자리 위반 2b70651/, r.stdout);
});

test('P12 실제 범위 9e869c8..01650fc — 꼬리표 자리 위반 0 · 형식 이전 13 · RED 0 그대로 (0344 §3 L6)', (t) => {
  try { for (const h of ['01650fc', '9e869c8', 'c292500']) sh(REPO, 'cat-file', '-e', h + '^{commit}'); }
  catch { return t.skip('01650fc/9e869c8/c292500 이 이 사본에 없다 — skip = 이 사본에서는 실제 범위 잠금 없음'); }
  const r = run(REPO, '01650fc', '--base', '9e869c8');
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /형식 이전 13개/, r.stdout);
  assert.match(r.stdout, /RED 0개/, r.stdout);
  assert.match(r.stdout, /꼬리표 자리 위반 0개/, r.stdout);
});

test('P17 `[web]` 도 `[live]` 와 같게 판정 파일을 요구한다 — 없으면 RED(exit 1) · 있으면 OK · 경계 조상은 형식 이전(RED 아님) (0356 T4)', () => {
  const { d } = fixture();
  try {
    const old = commit(d, 'web/o.js', '[web] 형식 이전 웹');
    const edge = old; // 경계 = old
    const r0 = run(d, edge, '--format-boundary', edge);
    assert.equal(r0.status, 0, '경계 조상 [web] 은 RED 아님: ' + r0.stdout + r0.stderr);
    assert.match(r0.stdout, /web 1개 · RED 0개 · 형식 이전 1개/, r0.stdout);
    assert.match(r0.stdout, new RegExp('web 형식이전 ' + old.slice(0, 7)), r0.stdout);
    const w1 = commit(d, 'web/a.js', '[web] 있는 것');
    const w2 = commit(d, 'web/b.js', '[web] 없는 것');
    mkdirSync(join(d, '_workspace', 'w', 'qa-a'), { recursive: true });
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · ${w1.slice(0, 7)} · 근거\n`);
    const r = run(d, w2, '--format-boundary', edge);
    assert.equal(r.status, 1, '판정 없는 [web] 이 있으면 빨강: ' + r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp('web OK ' + w1.slice(0, 7) + '.*verdict\\.txt'), r.stdout);
    assert.match(r.stdout, new RegExp('web RED ' + w2.slice(0, 7) + '.*없는 것'), r.stdout);
    assert.match(r.stdout, /web 3개 · RED 1개 · 형식 이전 1개/, r.stdout);
    // [live] 줄은 그대로(합치지 않는다)
    assert.match(r.stdout, /live 0개 · RED 0개 · 형식 이전 0개/, r.stdout);
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · ${w1.slice(0, 7)} ${w2.slice(0, 7)}\n`);
    assert.equal(run(d, w2, '--format-boundary', edge).status, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

// ── 0358 T6 — 판정 낱말을 읽는다 ──────────────────────────────────────────────
// fixture 는 전부 인라인 문자열(파일 fixture 0 — tools/measure/fixtures/README.md 등재 대상 없음)이고 [tool] 커밋이라 live/web 요구와 섞이지 않는다.
const vput = (d, rel, body) => put(d, join('_workspace', rel), body);
const vline = (word, hash, value) => `${word} · opus · ${hash} · 2026-10-14 · push: ${value} · _workspace/x/`;

test('V1 REFUTED 판정이 범위 안 해시에 있으면 RED(exit 1) — 이전 자는 이 판정을 못 봤다 (0358 T6 ⓐ)', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    vput(d, 'q/verdict.txt', vline('REFUTED', a.slice(0, 7), '안 막음') + '\n');
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp('verdict RED .*REFUTED — ' + a.slice(0, 7)), r.stdout);
    assert.match(r.stdout, /verdict REFUTED 1\b/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V2 `push: 막음` 은 낱말이 VERIFIED 여도 RED', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    vput(d, 'q/verdict.txt', vline('VERIFIED', a.slice(0, 7), '막음') + '\n');
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /verdict RED .*push: 막음/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V3 `<해시> 와 함께` — 그 해시가 push 범위 밖이면 RED · 안이면 초록', () => {
  const { d, base } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const b = commit(d, 'web/b.js', '[tool] b');
    vput(d, 'q/verdict.txt', vline('CONDITIONAL', b.slice(0, 7), `${a.slice(0, 7)} 와 함께`) + '\n');
    assert.equal(run(d, b).status, 0, '함께 해시가 범위 안');
    const out = run(d, b, '--base', a); // 범위 = a..b → a 는 범위 밖
    assert.equal(out.status, 1, out.stdout);
    assert.match(out.stdout, new RegExp(`「${a.slice(0, 7)} 와 함께」 인데 그 해시가 push 범위 밖`), out.stdout);
    assert.ok(base);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V4 낱말/값이 표 밖이면 RED(옛 꼴) — `not blocked` · PASS · 괄호 단서 · 점 구분 · 추측 폴백 0', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const h = a.slice(0, 7);
    vput(d, 'q/verdict.txt', [
      `CONDITIONAL . opus . ${h} . 2026-10-14 . push: not blocked . x`,
      vline('PASS', h, '안 막음'),
      vline('VERIFIED', h, '안 막음(0ab5214 와 함께일 때만 · 단독이면 막음)'),
      vline('VERIFIED', h, '안 막음'),
    ].join('\n') + '\n');
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout);
    assert.equal((r.stdout.match(/verdict RED .*표 밖\(옛 꼴\)/g) || []).length, 3, r.stdout);
    assert.match(r.stdout, /낱말 표 밖「PASS」/, r.stdout);
    assert.match(r.stdout, /verdict VERIFIED 1\b/, r.stdout);
    assert.match(r.stdout, /표 밖 3\)/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V5 여러 줄 — 자손 커밋의 VERIFIED+안 막음 이 있어야 REFUTED 가 대체됨 · 같은 해시의 VERIFIED 는 REFUTED 를 못 지운다 (최악이 이긴다)', () => {
  const { d } = fixture();
  try {
    const x = commit(d, 'web/x.js', '[tool] x');
    const y = commit(d, 'web/y.js', '[tool] y (x 의 자손)');
    vput(d, 'q/verdict.txt', vline('REFUTED', x.slice(0, 7), '막음') + '\n');
    vput(d, 'q/verdict-y.txt', vline('VERIFIED', y.slice(0, 7), '안 막음') + '\n');
    const ok = run(d, y);
    assert.equal(ok.status, 0, ok.stdout);
    assert.match(ok.stdout, new RegExp('verdict 대체됨 .*대체됨 — ' + x.slice(0, 7)), ok.stdout);
    assert.match(ok.stdout, /RED 0개 · 대체됨 1개/, ok.stdout);
    // 같은 해시 안: 자기 자신은 자손이 아니다
    vput(d, 'q/verdict-y.txt', vline('VERIFIED', x.slice(0, 7), '안 막음') + '\n');
    const bad = run(d, y);
    assert.equal(bad.status, 1, bad.stdout);
    // 자손이 CONDITIONAL 이면 대체 못 한다
    vput(d, 'q/verdict-y.txt', vline('CONDITIONAL', y.slice(0, 7), '안 막음') + '\n');
    assert.equal(run(d, y).status, 1);
    // 자손이 아닌 가지의 VERIFIED 도 못 한다
    sh(d, 'checkout', '-q', '-b', 'side', x + '~1');
    const z = commit(d, 'web/z.js', '[tool] z (x 와 형제)');
    vput(d, 'q/verdict-y.txt', vline('VERIFIED', z.slice(0, 7), '안 막음') + '\n');
    sh(d, 'checkout', '-q', 'main');
    sh(d, 'merge', '-q', '--no-ff', '-m', '[tool] merge', 'side');
    assert.equal(run(d, 'HEAD').status, 1, '형제 VERIFIED 는 x 를 대체하지 못한다');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V6 이름 다른 판정 파일(verdict.md · verdict-<해시>.txt)도 읽는다 · verdict.mjs 는 안 읽는다 · 출력 머리에 규칙 한 줄', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const b = commit(d, 'web/b.js', '[tool] b');
    vput(d, 'q1/verdict.md', vline('REFUTED', b.slice(0, 7), '안 막음') + '\n');
    vput(d, 'q2/verdict-' + a.slice(0, 7) + '.txt', vline('VERIFIED', a.slice(0, 7), '안 막음') + '\n');
    vput(d, 'q3/verdict.mjs', vline('REFUTED', a.slice(0, 7), '막음') + '\n');
    const r = run(d, b);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /verdict 파일 찾는 규칙: .*verdict\.txt 만이 아니다.*읽은 파일 2개/, r.stdout);
    assert.match(r.stdout, /verdict VERIFIED 1\b/, r.stdout);
    assert.match(r.stdout, /verdict REFUTED 1\b/, r.stdout);
    assert.match(r.stdout, /q1\/verdict\.md:1 REFUTED/, r.stdout);
    assert.doesNotMatch(r.stdout, /verdict\.mjs/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V7 범위 밖 해시의 판정은 센 뒤 RED 로 안 친다 · 해시 칸에 hex 가 없는 줄은 「위치 불명」으로 따로', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const b = commit(d, 'web/b.js', '[tool] b');
    vput(d, 'q/verdict.txt', [vline('REFUTED', a.slice(0, 7), '막음'), `REFUTED · opus · 커밋 없음 · 2026-10-14 · push: 막음 · x`].join('\n') + '\n');
    const r = run(d, b, '--base', a);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /범위 밖 1개 · 위치 불명\(해시 칸에서 hex 0\) 1개/, r.stdout);
    assert.match(r.stdout, /verdict REFUTED 0\b/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V8 낱말별 개수 — 범위 안 판정을 세 낱말로 가른다', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const b = commit(d, 'web/b.js', '[tool] b');
    const c = commit(d, 'web/c.js', '[tool] c');
    vput(d, 'q/verdict.txt', [vline('VERIFIED', a.slice(0, 7), '안 막음'), vline('VERIFIED', b.slice(0, 7), '안 막음'), vline('CONDITIONAL', c.slice(0, 7), '안 막음')].join('\n') + '\n');
    const r = run(d, c);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, /verdict VERIFIED 2\b/);
    assert.match(r.stdout, /verdict CONDITIONAL 1\b/);
    assert.match(r.stdout, /verdict REFUTED 0\b/);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P6 실제 재현— 9e869c8..01650fc = 41 커밋 · 76 파일 · 서버·엔진·콘텐츠 0', (t) => {
  try { sh(REPO, 'cat-file', '-e', '01650fc^{commit}'); sh(REPO, 'cat-file', '-e', '9e869c8^{commit}'); }
  catch { return t.skip('01650fc/9e869c8 이 이 사본에 없다'); }
  const r = run(REPO, '01650fc', '--base', '9e869c8');
  assert.match(r.stdout, /commits 41\b/, r.stdout);
  assert.match(r.stdout, /files 76\b/, r.stdout);
  for (const dir of ['api', 'sql', 'cron', 'engine', 'content']) assert.match(r.stdout, new RegExp('dir ' + dir + ' 0\\b'), dir);
});

test('P10 실제 재현 — 9e869c8..01650fc 의 [live] 는 전부 c292500 의 조상 → 형식 이전 13 · RED 0 · exit 0 (0342 §3 L4′)', (t) => {
  try { for (const h of ['01650fc', '9e869c8', 'c292500']) sh(REPO, 'cat-file', '-e', h + '^{commit}'); }
  catch { return t.skip('01650fc/9e869c8/c292500 이 이 사본에 없다'); }
  const r = run(REPO, '01650fc', '--base', '9e869c8');
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /형식 이전 13개/, r.stdout);
  assert.match(r.stdout, /RED 0개/, r.stdout);
  assert.doesNotMatch(r.stdout, /live RED/, r.stdout);
});
