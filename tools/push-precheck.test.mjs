/**
 * push 사전 체크 자(`tools/push-precheck.mjs`) 잠금 — 0340 §3 L4.
 *
 * 잠그는 것: (1) 조상이 아닌 해시 → 빨강 줄 + exit 1 (2) 서버·엔진·콘텐츠 디렉터리 diff 수
 * (3) 범위 커밋 수·꼬리표별 수 (4) 범위 안 `[live]` 마다 verdict.txt 경로 유무(없으면 이름)
 * (5) 모르는 해시는 터진다(exit 2) (6) git 은 읽기 하위명령만 부른다 — push 0
 * (7) 실제 01650fc 재현: 9e869c8..01650fc = 41 커밋 · 76 파일 · 서버 0.
 *
 * (8) 판정 낱말·push 값(V1~V17 · 0358 T6 + qa 후속 F1~F6) — 판정 파일 이름 규칙 · 위치 불명 · 표 밖 대체 · 후보 줄 · 출력 머리.
 *
 * ⚠️ 못 보는 것: live/web 줄은 그 해시를 든 표 안 판정 줄의 유무만 본다(표 밖 줄·캡처·산문 언급은 근거 아님 · 0358 §11 G1 · V19·V21).
 *    푸시될 원격의 실제 상태는 모른다(`origin/main` 은 로컬 추적 참조다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan } from './output-hygiene.mjs';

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
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · opus · ${l1.slice(0, 7)} · 2026-10-14 · push: 안 막음 · 근거\n`);
    const r = run(d, l2);
    assert.equal(r.status, 1, '없는 [live] 가 있으면 빨강');
    assert.match(r.stdout, new RegExp('live OK ' + l1.slice(0, 7) + '.*verdict\\.txt'));
    assert.match(r.stdout, new RegExp('live RED ' + l2.slice(0, 7) + '.*없는 것'));
    // 둘 다 갖추면 초록
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · opus · ${l1.slice(0, 7)} ${l2.slice(0, 7)} · 2026-10-14 · push: 안 막음 · 근거\n`);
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
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · opus · ${h.slice(0, 7)} · 2026-10-14 · push: 안 막음 · 근거\n`);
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

test('P12 실제 범위 9e869c8..01650fc — 꼬리표 자리 위반 0 · 형식 이전 13 · 판정 파일 0 이면 RED 0 · 0338 판정 7 줄(문자열 fixture)이면 RED = 그 7 줄뿐 (0344 §3 L6 · 0358 T6 qa2 F1)', async (t) => {
  try { for (const h of ['01650fc', '9e869c8', 'c292500']) sh(REPO, 'cat-file', '-e', h + '^{commit}'); }
  catch { return t.skip('01650fc/9e869c8/c292500 이 이 사본에 없다 — skip = 이 사본에서는 실제 범위 잠금 없음'); }
  // 판정 파일은 gitignore 된 로컬 _workspace 에 의존하지 않는다 — 주입한다(깨끗한 clone 에서도 같은 값)
  const empty = await realRange([]);
  assert.equal(empty.red, 0, empty.out);
  assert.match(empty.out, /live 13개 · RED 0개 · 형식 이전 13개/, empty.out);
  assert.match(empty.out, /꼬리표 자리 위반 0개/, empty.out);
  assert.match(empty.out, /읽은 파일 0개/, empty.out);
  const with0338 = await realRange(OLD_0338_FILES());
  assert.match(with0338.out, /live 13개 · RED 0개 · 형식 이전 13개/, with0338.out);
  assert.match(with0338.out, /꼬리표 자리 위반 0개/, with0338.out);
  assertOld0338Red(with0338);
});

/** 0338 qa 판정 7 줄 — 2026-10-14 로컬 `_workspace/0338/<dir>/verdict.txt` 1번 줄 원문을 그대로 옮겼다(gitignore 라 저장소엔 없다). */
function OLD_0338_FILES() {
  const L = [
    ['qa-legal', 'CONDITIONAL · 9e869c8=d56dc46 · ko 문장 KENNY K-013 행과 바이트 동일·(6) 뒤 1번 끝·JSON 파싱·변경 = 그 두 필드+_versions+등재뿐·코드 대조 거짓 0 / 단 partner-hour-use 자(/hour/·v2PartnerDoor PA)는 「계산에만」의 「만」을 못 잰다(M1 시드 누수=PA 통과·H4만 울림, M1b 보드 누수=33+40 시험 전부 통과)'],
    ['qa-t3-a', 'CONDITIONAL · d241208 · 변이 8(파일 3 RC99-K/15z/RC22-J 15b + 검사기 5) 전부 빨강·실패 수=이름 수·기존 꼬리 5/53 초록·6/6 3회 exit 0·기존 잠금 약화 0 — 단 등재 9 RC 중 5(RC13-A·RC16-D~RC19-G)의 판 목록이 빈 집합으로 읽히는데 출력에 안 찍힌다'],
    ['qa-t3-b', 'CONDITIONAL · fc4ab4e · 수락(npm test -- --test-name-pattern=X 로 ignored 0·실행 목록 314개 출력)·옛 동작 변이 S5/S5b 빨강 2=이름 2·옛 S1~S4 초록 — 단, VALUE_FLAGS 밖 값 플래그(--disable-warning X)는 ignored 사본을 다시 돌림(실측) · M2/M3 in-place 변이는 Edit/Write 비활성으로 못 함'],
    ['qa-t3-c', 'VERIFIED · 1bb12e2 · 깨끗한 사본 npm test 직렬 1판 exit 0 · tests 2671 · fail 0 · skipped 4(R1-b·R2·R3·S3′) · S3′ 되돌림 뮤테이션 SR1·SR2 fail 2 · 같은 꼴 4 곳 이름 확인(실제로 깨끗한 사본에서 도는 건 comp-arrival:32 하나)'],
    ['qa-t3-d', 'VERIFIED · 6e9ac4d · 직렬 npm test 3판 2672/2672 fail 0(중앙값 1.32·1.63·0.81, 15라운드 전부+RATIO_MAX 끝까지 출력) · 변이 max/mean/4x/5x/no-op 빨강 · 4x 회귀에 새 자 3/3 vs 옛 자 2/3로 잠금 약화 없음 · 남은 틈: 중앙값→최솟값 변이는 살아남음'],
    ['qa-t3-e', 'VERIFIED · d09d6f8 · M5(_memoryAge=false in clearSettings) parent 14/14 green -> head DD3 only red(1 fail=1 name); exemption re-add M6 red(DD3b+DD3d); parent-red controls M8/M9/M12 stay red at head (no lock weakened); DD3d prints EXEMPT_BOOLEAN 1 ["_memorySpicy"]; _memoryAge rhs = null,null,true only'],
    ['qa-t6', 'CONDITIONAL · fcd2b3e · basic pkill/killall/taskkill-node forms blocked and suite 16/16 (G1 21), but taskkill rule deletion leaves suite green (unlocked), killall untested, PowerShell tool not covered by hook matcher, FN sudo/xargs/abs-path/newline/cmd-c, FP grep "x|pkill" (hit live in this qa)'],
  ];
  return L.map(([dir, line]) => ({ path: `_workspace/0338/${dir}/verdict.txt`, text: line + '\n' }));
}

async function realRange(verdictFiles) {
  const { precheck } = await import('./push-precheck.mjs');
  const { lines, red } = precheck({ hash: '01650fc', base: '9e869c8', cwd: REPO, verdictFiles });
  return { out: lines.join('\n'), red };
}

/** RED 줄 집합을 정확히 단언한다 — 종료 코드 1 이 다른 RED 를 가리지 못하게(그 7 줄뿐 · 전체 red 수 = 7). */
function assertOld0338Red({ out, red }) {
  const OLD_0338_RED = ['qa-legal d56dc46', 'qa-t3-a d241208', 'qa-t3-b fc4ab4e', 'qa-t3-c 1bb12e2', 'qa-t3-d 6e9ac4d', 'qa-t3-e d09d6f8', 'qa-t6 fcd2b3e'];
  const reds = out.split('\n').filter((l) => /^(verdict |live |web )?RED /.test(l) || l.startsWith('verdict RED '));
  assert.equal(red, OLD_0338_RED.length, '전체 RED 수 ' + out);
  assert.equal(reds.length, OLD_0338_RED.length, out);
  const seen = new Set();
  for (const l of reds) {
    const k = OLD_0338_RED.find((kk) => { const [dir, h] = kk.split(' '); return l.startsWith('verdict RED _workspace/0338/' + dir + '/verdict.txt:1 위치 불명 · 범위 안 ') && l.includes(' — ' + h + ' — '); });
    assert.ok(k, '기대 밖 RED 줄: ' + l);
    seen.add(k);
  }
  assert.equal(seen.size, OLD_0338_RED.length, out);
}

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
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · opus · ${w1.slice(0, 7)} · 2026-10-14 · push: 안 막음 · 근거\n`);
    const r = run(d, w2, '--format-boundary', edge);
    assert.equal(r.status, 1, '판정 없는 [web] 이 있으면 빨강: ' + r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp('web OK ' + w1.slice(0, 7) + '.*verdict\\.txt'), r.stdout);
    assert.match(r.stdout, new RegExp('web RED ' + w2.slice(0, 7) + '.*없는 것'), r.stdout);
    assert.match(r.stdout, /web 3개 · RED 1개 · 형식 이전 1개/, r.stdout);
    // [live] 줄은 그대로(합치지 않는다)
    assert.match(r.stdout, /live 0개 · RED 0개 · 형식 이전 0개/, r.stdout);
    writeFileSync(join(d, '_workspace', 'w', 'qa-a', 'verdict.txt'), `VERIFIED · opus · ${w1.slice(0, 7)} ${w2.slice(0, 7)} · 2026-10-14 · push: 안 막음 · 근거\n`);
    assert.equal(run(d, w2, '--format-boundary', edge).status, 0);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('P18 제목을 싣는 다섯 줄(live·web 형식이전/RED · 꼬리표 자리 위반)은 백틱 인용 — 합성 제목(null · 60자 잘림 · 백틱)이 output-hygiene scan findings 0 (0364 U10)', () => {
  const { d } = fixture();
  try {
    const cut = ('[web] a — 평달(노트 · 방향 null) ' + 'z'.repeat(40)).slice(0, 60);
    const oldLive = commit(d, 'web/ol.js', '[live] 형식 이전 null'); // 경계 앞 [live] — push-precheck.mjs 의 live 형식이전 줄을 실제로 지나게
    const old = commit(d, 'web/o.js', '[web] 형식 이전 null');
    const l1 = commit(d, 'web/a.js', '[live] 판정 없는 null');
    const w1 = commit(d, 'web/b.js', cut);
    const w2 = commit(d, 'web/c.js', '[web] `백틱` 든 제목 null');
    const t1 = commit(d, 'web/e.js', '[tool] 뒤에 단 꼬리표 null [live]');
    const r = run(d, t1, '--format-boundary', old);
    const out = r.stdout;
    for (const re of [/live 형식이전 /, /web 형식이전 /, /live RED /, /web RED /, /꼬리표 자리 위반 [0-9a-f]{7} /]) assert.match(out, re, String(re) + '\n' + out);
    const s = scan(out, 'P18');
    assert.deepEqual(s.findings, [], '맨몸 누출: ' + JSON.stringify(s.findings));
    assert.ok(s.stripped >= 5, '인용 구간 ' + s.stripped + ' < 5');
    assert.ok(w1 && w2 && l1 && oldLive);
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
      vline('CONDITIONAL', h, '안 막음'), // VERIFIED 면 같은 해시라 셋을 대체한다(F2 · V11) — CONDITIONAL 은 못 한다
    ].join('\n') + '\n');
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout);
    assert.equal((r.stdout.match(/verdict RED .*표 밖\(옛 꼴\)/g) || []).length, 3, r.stdout);
    assert.match(r.stdout, /낱말 표 밖「PASS」/, r.stdout);
    assert.match(r.stdout, /verdict CONDITIONAL 1\b/, r.stdout);
    assert.match(r.stdout, /표 밖 3 · 그중 위치 불명 · 범위 안 0\)/, r.stdout);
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

test('V6 이름 다른 판정 파일(verdict.md · verdict-<해시>.txt · verdict.mjs)도 읽는다 · 출력 머리에 규칙 한 줄 (0358 T6 qa 후속 F3 — 확장자 무관)', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const b = commit(d, 'web/b.js', '[tool] b');
    vput(d, 'q1/verdict.md', vline('REFUTED', b.slice(0, 7), '안 막음') + '\n');
    vput(d, 'q2/verdict-' + a.slice(0, 7) + '.txt', vline('VERIFIED', a.slice(0, 7), '안 막음') + '\n');
    vput(d, 'q3/verdict.mjs', vline('REFUTED', a.slice(0, 7), '막음') + '\n');
    const r = run(d, b);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /verdict 파일 찾는 규칙: .*이름에 verdict.*읽은 파일 3개/, r.stdout);
    assert.match(r.stdout, /verdict VERIFIED 1\b/, r.stdout);
    assert.match(r.stdout, /verdict REFUTED 2\b/, r.stdout);
    assert.match(r.stdout, /q1\/verdict\.md:1 REFUTED/, r.stdout);
    assert.match(r.stdout, /q3\/verdict\.mjs:1 REFUTED \+ push: 막음/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V9 (F3) 이름에 verdict 가 들면 읽는다 — qa-verdict-<h>.txt · B2-verdict.md · verdict.txt.bak · VERDICT.TXT · 바이너리·데이터 확장자(png·json)는 빼고 그 목록을 머리에 (이름 바꾸기로 숨기기 차단)', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const h = a.slice(0, 7);
    vput(d, 'q1/qa-verdict-' + h + '.txt', vline('REFUTED', h, '안 막음') + '\n');
    vput(d, 'q2/B2-verdict.md', vline('REFUTED', h, '안 막음') + '\n');
    vput(d, 'q3/verdict.txt.bak', vline('REFUTED', h, '안 막음') + '\n');
    vput(d, 'q4/VERDICT.TXT', vline('REFUTED', h, '안 막음') + '\n');
    vput(d, 'q5/verdict.png', vline('REFUTED', h, '안 막음') + '\n');
    vput(d, 'q6/verdict.json', vline('REFUTED', h, '안 막음') + '\n');
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /읽은 파일 4개/, r.stdout);
    assert.match(r.stdout, /뺀 확장자 png jpg jpeg gif webp json zip/, r.stdout);
    for (const p of ['q1/qa-verdict-' + h + '.txt', 'q2/B2-verdict.md', 'q3/verdict.txt.bak', 'q4/VERDICT.TXT']) assert.match(r.stdout, new RegExp('verdict RED _workspace/' + p.replace(/\./g, '[.]') + ':1 REFUTED'), p + '\n' + r.stdout);
    assert.doesNotMatch(r.stdout, /verdict[.]png|verdict[.]json/, r.stdout);
    assert.match(r.stdout, /verdict REFUTED 4\b/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V10 (F1) 해시 칸에서 hex 를 못 뽑는 후보 줄은 줄 전체에서 뽑는다 — 범위 안이면 RED「위치 불명 · 범위 안」(U1 모델 칸 빠짐 · U6 「 | 」 구분 · U7 「REFUTED —」) · 줄에 hex 0 은 RED 아님 + 경로를 찍는다', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const h = a.slice(0, 7);
    const one = (body) => { vput(d, 'q/verdict.txt', body + '\n'); return run(d, a); };
    for (const [name, body] of [
      ['U1', `REFUTED · ${h} · 2026-10-14 · push: 막음 · _workspace/q/`],
      ['U6', `REFUTED | opus | ${h} | 2026-10-14 | push: 막음`],
      ['U7', `REFUTED — ${h} 막음`],
    ]) {
      const r = one(body);
      assert.equal(r.status, 1, name + ' ' + r.stdout);
      assert.match(r.stdout, new RegExp('verdict RED _workspace/q/verdict[.]txt:1 위치 불명 · 범위 안 .*' + h), name + ' ' + r.stdout);
      assert.match(r.stdout, /그중 위치 불명 · 범위 안 1\)/, name + ' ' + r.stdout);
    }
    const none = one('REFUTED · opus · 커밋 없음 · 2026-10-14 · push: 막음 · x');
    assert.equal(none.status, 0, none.stdout);
    assert.match(none.stdout, /verdict 위치 불명 _workspace\/q\/verdict[.]txt:1 /, none.stdout);
    assert.match(none.stdout, /위치 불명\(줄에 hex 0\) 1개/, none.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V11 (F2) 표 밖 줄 대체 — 같은 해시 새 파일(S1) · 자손(S2)의 표 안 VERIFIED·안 막음 이면 「대체됨」 · CONDITIONAL 은 못 한다 · REFUTED 로 시작하는 표 밖 줄은 자손만 · RED 줄 끝에 푸는 법', () => {
  const { d } = fixture();
  try {
    const x = commit(d, 'web/x.js', '[tool] x');
    const y = commit(d, 'web/y.js', '[tool] y (x 의 자손)');
    const hx = x.slice(0, 7); const hy = y.slice(0, 7);
    vput(d, 'W2/verdict.txt', `CONDITIONAL . opus . ${hx} . 2026-10-14 . push: not blocked . x\n`);
    const s0 = run(d, y);
    assert.equal(s0.status, 1, 'S0 ' + s0.stdout);
    assert.match(s0.stdout, new RegExp('verdict RED _workspace/W2/verdict[.]txt:1 표 밖[(]옛 꼴[)] .*' + hx + ' — 푸는 법: 같은 해시에 표 안 판정 줄을 새 파일로 · 또는 옛 파일을 qa 가 고침'), s0.stdout);
    vput(d, 'Q0/verdict-x.txt', vline('VERIFIED', hx, '안 막음') + '\n');
    const s1 = run(d, y);
    assert.equal(s1.status, 0, 'S1 ' + s1.stdout);
    assert.match(s1.stdout, new RegExp('verdict 대체됨 _workspace/W2/verdict[.]txt:1 표 밖[(]옛 꼴[)] 대체됨 — ' + hx), s1.stdout);
    vput(d, 'Q0/verdict-x.txt', vline('CONDITIONAL', hx, '안 막음') + '\n');
    assert.equal(run(d, y).status, 1, 'CONDITIONAL 은 대체 못 한다');
    vput(d, 'Q0/verdict-x.txt', vline('VERIFIED', hy, '안 막음') + '\n');
    const s2 = run(d, y);
    assert.equal(s2.status, 0, 'S2 ' + s2.stdout);
    assert.match(s2.stdout, /대체됨 1개/, s2.stdout);
    // REFUTED 시작 표 밖 줄: 같은 해시 VERIFIED 로는 안 풀린다 · 자손이면 풀린다
    vput(d, 'W2/verdict.txt', `REFUTED · opus · ${hx} · 2026-10-14 · push: not blocked · x\n`);
    vput(d, 'Q0/verdict-x.txt', vline('VERIFIED', hx, '안 막음') + '\n');
    const rs = run(d, y);
    assert.equal(rs.status, 1, 'REFUTED + 같은 해시 ' + rs.stdout);
    assert.match(rs.stdout, /푸는 법: 자손 커밋에 표 안 VERIFIED/, rs.stdout);
    vput(d, 'Q0/verdict-x.txt', vline('VERIFIED', hy, '안 막음') + '\n');
    assert.equal(run(d, y).status, 0, 'REFUTED + 자손');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V12 (F4) push: 없이 표 낱말 + 구분자로 시작하는 줄도 후보 — 범위 안이면 표 밖 RED(산문 · `push 막음` · `… · 막음`) · 범위 밖이면 범위 밖으로 센다', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const b = commit(d, 'web/b.js', '[tool] b');
    const ha = a.slice(0, 7); const hb = b.slice(0, 7);
    for (const [name, body] of [
      ['산문', `CONDITIONAL · ${hb} · 변이 8 전부 빨강 — 단 등재 9 중 5 는 빈 집합`],
      ['U3', `CONDITIONAL · opus · ${hb} · 2026-10-14 · 막음 · x`],
      ['U4', `CONDITIONAL · opus · ${hb} · 2026-10-14 · push 막음 · x`],
      ['파이프', `VERIFIED | opus | ${hb} | 2026-10-14 | 근거`],
    ]) {
      vput(d, 'q/verdict.txt', body + '\n');
      const r = run(d, b, '--base', a);
      assert.equal(r.status, 1, name + ' ' + r.stdout);
      assert.match(r.stdout, new RegExp('verdict RED _workspace/q/verdict[.]txt:1 .*' + hb), name + ' ' + r.stdout);
      assert.match(r.stdout, /후보 줄 1개/, name);
    }
    vput(d, 'q/verdict.txt', `CONDITIONAL · ${ha}=deadbee · 산문\n`);
    const out = run(d, b, '--base', a);
    assert.equal(out.status, 0, out.stdout);
    assert.match(out.stdout, /범위 밖 1개 .*후보 줄 1개/, out.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V13 (F5) 출력 머리 = 판정 파일 규칙 + 낱말 표·push 값 표 — 조상 줄보다 앞', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const r = run(d, a);
    const ls = r.stdout.split('\n');
    const iRule = ls.findIndex((l) => l.startsWith('verdict 파일 찾는 규칙:'));
    const iTable = ls.findIndex((l) => l === 'verdict 표: 낱말 VERIFIED · CONDITIONAL · REFUTED · push 값 안 막음 · 막음 · <해시> 와 함께 · 구분자 「 · 」 — 밖이면 표 밖');
    const iAnc = ls.findIndex((l) => l.startsWith('OK ancestor'));
    assert.ok(iRule === 0 && iTable === 1 && iAnc === 2, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V14 (F6 · M5) 해시 칸에 hex 와 산문이 섞이면(`<h>(x)` · `<h>=<h>`) 낱말·값이 표 안이어도 표 밖 RED — strictHashes 검사를 지우면 이 시험이 빨개진다', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    const h = a.slice(0, 7);
    vput(d, 'q/verdict.txt', `VERIFIED · opus · ${h}(80fd53e+${h}) · 2026-10-14 · push: 안 막음 · x\n`);
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /verdict RED .*해시 칸이 7~40 hex 만이 아니다/, r.stdout);
    assert.match(r.stdout, /verdict VERIFIED 0\b/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V15 (F6 · M12) `REFUTED —` 로 시작하는 줄(구분자·push: 없음)도 후보다 — REFUTED 시작 분기를 지우면 이 시험이 빨개진다', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    vput(d, 'q/verdict.txt', `REFUTED — ${a.slice(0, 7)} 막음\n`);
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /후보 줄 1개/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V16 「 . 」 구분 줄은 낱말·값이 표 안이어도 표 밖 RED(구분자)', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    vput(d, 'q/verdict.txt', `VERIFIED . opus . ${a.slice(0, 7)} . 2026-10-14 . push: 안 막음 . x\n`);
    const r = run(d, a);
    assert.equal(r.status, 1, r.stdout);
    assert.match(r.stdout, /구분자가 「 · 」 가 아니다/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V18 (qa2 F2) 표 밖 줄 본문에 「막음」(안 막음 아닌 것 · 괄호 안 포함)이 있으면 같은 해시 VERIFIED 로는 안 풀린다 — 자손으로만 · A0 · A5 대조군', () => {
  const { d } = fixture();
  try {
    const x = commit(d, 'web/x.js', '[tool] x');
    const y = commit(d, 'web/y.js', '[tool] y (x 의 자손)');
    const h = x.slice(0, 7);
    const V = (w, v, sep = ' · ') => [w, 'opus', h, '2026-10-14', 'push: ' + v, '_workspace/q/'].join(sep);
    const same = V('VERIFIED', '안 막음');
    const cases = [
      ['A0 표 안 CONDITIONAL 막음(대조)', [V('CONDITIONAL', '막음'), same].join('\n')],
      ['A1 괄호 사유', V('CONDITIONAL', '막음(사유 — 회귀 1)')],
      ['A2 점 구분', V('CONDITIONAL', '막음', ' . ')],
      ['A3 파이프', `VERIFIED | opus | ${h} | 2026-10-14 | push: 막음`],
      ['A4 모델 칸 빠짐', `CONDITIONAL · ${h} · 2026-10-14 · push: 막음 · x`],
      ['A5 REFUTED 시작(대조)', `REFUTED · ${h} · 2026-10-14 · push: 막음 · x`],
      ['A6 괄호 안 단독이면 막음', V('CONDITIONAL', '안 막음(deadbee 와 함께일 때만 · 단독이면 막음)')],
    ];
    for (const [name, body] of cases) {
      vput(d, 'q/verdict.txt', body + '\n');
      vput(d, 'q2/verdict.txt', same + '\n');
      const r = run(d, y);
      assert.equal(r.status, 1, name + ' — 같은 해시 VERIFIED 로 풀리면 안 된다\n' + r.stdout);
      assert.match(r.stdout, /verdict RED _workspace\/q\/verdict[.]txt:1 /, name + '\n' + r.stdout);
      if (!name.startsWith('A0')) assert.match(r.stdout, /푸는 법: 자손 커밋에/, name + '\n' + r.stdout);
      // 자손 VERIFIED 면 풀린다(A0 은 표 안 줄이라 기존 규칙 · 자손이면 역시 풀린다)
      vput(d, 'q2/verdict.txt', V('VERIFIED', '안 막음').replace(h, y.slice(0, 7)) + '\n');
      const ok = run(d, y);
      assert.equal(ok.status, 0, name + ' — 자손 VERIFIED 면 풀려야 한다\n' + ok.stdout);
    }
    // 「안 막음」만 든 표 밖 줄은 그대로 같은 해시로 풀린다(S1 꼴 유지)
    vput(d, 'q/verdict.txt', V('CONDITIONAL', 'not blocked(안 막음)') + '\n');
    vput(d, 'q2/verdict.txt', same + '\n');
    assert.equal(run(d, y).status, 0, '안 막음 만 있으면 같은 해시로 대체');
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V19 (qa2 F3 · G1 로 뒤집힘) live/web 「있음」 = 그 해시를 든 표 안 판정 줄 — 이름에 verdict 가 든 산출물이 해시를 산문으로 언급하는 것(D1)은 OK 아님 · D0 대조', () => {
  const { d } = fixture();
  try {
    const edge = commit(d, 'web/e.js', '[tool] 경계');
    const w = commit(d, 'web/a.js', '[web] y');
    const h = w.slice(0, 7);
    const d0 = run(d, w, '--format-boundary', edge);
    assert.equal(d0.status, 1, 'D0 ' + d0.stdout);
    assert.match(d0.stdout, new RegExp('web RED ' + h), d0.stdout);
    vput(d, 'mut/T4-precheck-no-verdict-files.txt', `web RED ${h} 판정 파일(이름에 verdict) 없음 — [web] y\n`);
    const d1 = run(d, w, '--format-boundary', edge);
    assert.equal(d1.status, 1, 'D1 산문 언급으로 OK 가 되면 안 된다 ' + d1.stdout);
    assert.match(d1.stdout, new RegExp('web RED ' + h + ' 판정 줄 없음'), d1.stdout);
    assert.match(d1.stdout, /읽은 파일 1개/, d1.stdout);
    // 표 밖 줄은 「있음」 근거가 아니다(0358 §11 G1) — web RED(판정 줄 없음) + 표 밖 줄은 verdict RED 로 따로 잡힌다
    vput(d, 'q/verdict.txt', `CONDITIONAL . opus . ${h} . 2026-10-14 . push: not blocked . x\n`);
    const d2 = run(d, w, '--format-boundary', edge);
    assert.equal(d2.status, 1, d2.stdout);
    assert.match(d2.stdout, new RegExp('web RED ' + h + ' 판정 줄 없음'), d2.stdout);
    assert.match(d2.stdout, /verdict RED _workspace\/q\/verdict[.]txt:1 표 밖/, d2.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V21 (qa3 G1) 판정 줄 꼴 캡처 + 자손 VERIFIED 는 [web] 「있음」 이 아니다 — 표 안 줄만 근거 · 대조: 표 안 줄이 생기면 OK', () => {
  const { d } = fixture();
  try {
    const edge = commit(d, 'web/e.js', '[tool] 경계');
    const w = commit(d, 'web/a.js', '[web] y');
    const z = commit(d, 'web/z.js', '[tool] z (w 의 자손)');
    const h = w.slice(0, 7);
    // 비판정 캡처 파일(이름에 verdict) — 판정 줄 꼴이지만 표 밖(맨 앞 낱말이 file)
    vput(d, 'mut/precheck-verdict-out.txt', `file _workspace/W2/verdict.txt: verdict RED x CONDITIONAL . opus . ${h} . 2026-10-14 . push: not blocked . _workspace/q/\n`);
    // 자손 z 의 표 안 VERIFIED
    vput(d, 'q2/verdict.txt', vline('VERIFIED', z.slice(0, 7), '안 막음') + '\n');
    const r = run(d, z, '--format-boundary', edge);
    assert.equal(r.status, 1, '캡처 줄이 [web] 근거가 되면 안 된다\n' + r.stdout);
    assert.match(r.stdout, new RegExp('web RED ' + h + ' 판정 줄 없음'), r.stdout);
    // 대조: 표 안 줄이 생기면 OK, 근거는 그 줄
    vput(d, 'q3/verdict.txt', vline('VERIFIED', h, '안 막음') + '\n');
    const ok = run(d, z, '--format-boundary', edge);
    assert.equal(ok.status, 0, ok.stdout);
    assert.match(ok.stdout, new RegExp('web OK ' + h + ' _workspace/q3/verdict[.]txt:1'), ok.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V20 (qa2 F4) 이름에서 verdict 를 빼거나 뺀 확장자로 바꾸면 안 읽는다 — 원리적 한계를 고치지 않고 「못 봄」 줄에 적는다', () => {
  const { d } = fixture();
  try {
    const a = commit(d, 'web/a.js', '[tool] a');
    vput(d, 'W2/old-judgment.txt', vline('REFUTED', a.slice(0, 7), '막음') + '\n');
    vput(d, 'W2/verdict.png', vline('REFUTED', a.slice(0, 7), '막음') + '\n');
    const r = run(d, a);
    assert.equal(r.status, 0, '한계 그대로(안 읽힌다): ' + r.stdout);
    assert.match(r.stdout, /읽은 파일 0개/, r.stdout);
    assert.match(r.stdout, /못 봄: 이름·확장자 바꾸기\(이름에서 verdict 빼기 · 뺀 확장자 png jpg jpeg gif webp json zip 로 바꾸기\)로 숨긴 판정 파일 — 이름 규칙의 원리적 한계/, r.stdout);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('V17 [web] 판정 유무도 이름 규칙을 따른다 — verdict-<h>.txt 만 있어도 web OK (0358 Q0 b74b280 꼴)', () => {
  const { d } = fixture();
  try {
    const edge = commit(d, 'web/e.js', '[tool] 경계');
    const w = commit(d, 'web/a.js', '[web] 웹');
    vput(d, 'Q0/verdict-' + w.slice(0, 7) + '.txt', vline('VERIFIED', w.slice(0, 7), '안 막음') + '\n');
    const r = run(d, w, '--format-boundary', edge);
    assert.equal(r.status, 0, r.stdout);
    assert.match(r.stdout, new RegExp('web OK ' + w.slice(0, 7) + ' _workspace/Q0/verdict-'), r.stdout);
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
    assert.match(r.stdout, /범위 밖 1개 · 위치 불명\(줄에 hex 0\) 1개/, r.stdout);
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

test('P10 실제 재현 — 9e869c8..01650fc 의 [live] 는 전부 c292500 의 조상 → 형식 이전 13 · live RED 0 · 판정 파일 0 이면 RED 0(exit 0 몫) · 0338 판정 7 줄 fixture 면 RED = 그 7 줄뿐 (0342 §3 L4′ · 0358 T6 qa2 F1)', async (t) => {
  try { for (const h of ['01650fc', '9e869c8', 'c292500']) sh(REPO, 'cat-file', '-e', h + '^{commit}'); }
  catch { return t.skip('01650fc/9e869c8/c292500 이 이 사본에 없다'); }
  const empty = await realRange([]);
  assert.equal(empty.red, 0, empty.out);
  assert.match(empty.out, /live 13개 · RED 0개 · 형식 이전 13개/, empty.out);
  assert.doesNotMatch(empty.out, /live RED/, empty.out);
  const with0338 = await realRange(OLD_0338_FILES());
  assert.doesNotMatch(with0338.out, /live RED/, with0338.out);
  assertOld0338Red(with0338);
});
