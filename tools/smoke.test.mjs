/**
 * 0366 SM — tools/smoke.sh 「두 사람 방 칸」 확인(K-023 배포 스모크 바탕) — **프로덕 호출 0**: 목 백엔드(`tools/dev-server.mjs`)를 상대로만 돈다.
 *
 * 잠그는 것: (S1) `LUMI_SMOKE_PAIR=1` + 목 백엔드 상대로 새 칸 검사 전부 통과 — 출력 마지막 「두 사람 방 칸 N/N」 이 N=N 이고 N ≥ 12 (셋째 join 상태 409 줄 포함 — 0366 SG D1)
 *   (S2) 검사가 **실제로 문다**: 옛 서버 흉내(`LUMI_MOCK_NO_PAIR_COLS=1` — 세 키를 저장도 응답도 안 함)에서는 N 보다 적게 통과하고 스크립트는 끝까지 돈다(set -e 로 중간에 죽지 않는다)
 *   (S3) 기본 바탕 주소 = 지금 프로덕 주소 그대로 · env `LUMI_SMOKE_BASE` 와 인자 우선순위 · 이 시험은 인자로만 부른다(프로덕 URL 을 부르는 명령 줄 0)
 *   (S4) env `LUMI_SMOKE_PAIR` 없음(= health.yml 꼴) → 검사 4 의 curl 0: 「생략」 한 줄 · 「두 사람 방 칸 ·」 줄 0 · 센 room.php 요청 = 검사 2 create 1 + 검사 3 OPTIONS 1 = 정확히 2 (O1 — 15분마다 프로덕에 방을 만들지 않는다)
 *   (S5) `LUMI_SMOKE_PAIR` 가 '1' 이 아닌 다른 값(yes) → 「값 모름」 줄 · exit 1 (모르면 터진다) · room.php 요청은 여전히 검사 2·3 의 2 뿐
 * ⚠️ S4 의 요청 수는 목 앞에 세운 계수 프록시가 센다(smoke.sh 가 부르는 curl 이 거치는 길의 room.php 요청만 — 같은 호스트의 다른 길·content.php 는 세지 않는다).
 * ⚠️ 못 보는 것: 실제 PHP/MySQL 의 응답(목은 `api/room.php` 와 같은 규칙을 따라가지만 PHP 가 아니다 — 프로덕은 배포 스모크가 본다) · 기존 검사 1~3 의 CORS 줄(목은 ACAO 를 안 보낸다 → 전체 종료 코드는 1 이 정상이다).
 * ⚠️ S5 exit 1 은 목 CORS ✗ 와 구별 안 된다 — 값 모름 → FAIL=1 은 0366 qa-SG ACAO 프록시가 확인(목 앞에 ACAO 를 붙이는 프록시를 상주시키면 smoke.test 가 무거워져 두지 않았다).
 * 환경: `sh` · `curl` 이 PATH 에 있어야 한다(`npm run deploy` 가 이미 `sh` 에 기댄다) — 없으면 건너뛰지 않고 **실패**한다(skip 0).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { request as httpRequest, createServer as createHttpServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SMOKE = join(ROOT, 'tools', 'smoke.sh');
const PROD = 'https://wemeetshop.mycafe24.com/lumi';

const freePort = () => new Promise((res, rej) => {
  const s = createServer();
  s.once('error', rej);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); });
});

async function withMock(env, fn) {
  const port = await freePort();
  const child = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(port)], {
    cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; let err = '';
  child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { err += d; });
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('목 서버 대기 초과: ' + out + err)), 15000);
      child.stdout.on('data', () => { if (out.includes('Ctrl+C')) { clearTimeout(t); resolve(); } });
      child.once('exit', (c) => { clearTimeout(t); reject(new Error('목 서버 종료 ' + c + ': ' + err)); });
    });
    return await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => { child.once('exit', () => resolve()); child.kill(); });
  }
}

/** 목 앞에 계수 프록시를 세운다 — fn(프록시 주소, 요청 기록 배열[{method,url}]). 기록은 smoke.sh 의 curl 이 보낸 요청 그대로. */
async function withCountingProxy(targetBase, fn) {
  const log = [];
  const t = new URL(targetBase);
  const proxy = createHttpServer((req, res) => {
    log.push({ method: req.method, url: req.url });
    const up = httpRequest({ host: t.hostname, port: t.port, path: req.url, method: req.method, headers: req.headers }, (ur) => {
      res.writeHead(ur.statusCode, ur.headers); ur.pipe(res);
    });
    up.on('error', () => { res.statusCode = 502; res.end(); });
    req.pipe(up);
  });
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
  try { return await fn(`http://127.0.0.1:${proxy.address().port}`, log); }
  finally { await new Promise((r) => { proxy.close(() => r()); proxy.closeAllConnections?.(); }); }
}
const roomReqs = (log) => log.filter((e) => e.url.startsWith('/api/room.php'));

function runSmoke(args, env = {}) {
  const r = spawnSync('sh', [SMOKE, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 90000, env: { ...process.env, ...env } });
  if (r.error) throw new Error('sh 를 못 돌렸다(환경: sh · curl 필요): ' + r.error.message);
  return r;
}
/** 프록시가 같은 프로세스라 spawnSync 로는 응답을 못 한다(이벤트 루프가 막힌다) — S4·S5 는 비동기 spawn. */
function runSmokeAsync(args, env = {}, fullEnv = false) {
  return new Promise((resolve, reject) => {
    const c = spawn('sh', [SMOKE, ...args], { cwd: ROOT, env: fullEnv ? env : { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = ''; let stderr = '';
    c.stdout.on('data', (d) => { stdout += d; }); c.stderr.on('data', (d) => { stderr += d; });
    const t = setTimeout(() => { c.kill(); reject(new Error('smoke 시간 초과:\n' + stdout)); }, 90000);
    c.once('error', (e) => { clearTimeout(t); reject(new Error('sh 를 못 돌렸다(환경: sh · curl 필요): ' + e.message)); });
    c.once('close', (status) => { clearTimeout(t); resolve({ status, stdout, stderr }); });
  });
}
const tally = (stdout) => {
  const m = stdout.match(/^ {2}두 사람 방 칸 (\d+)\/(\d+)$/m);
  assert.ok(m, '「두 사람 방 칸 N/N」 줄이 없다:\n' + stdout);
  return { ok: Number(m[1]), n: Number(m[2]) };
};

test('S1 LUMI_SMOKE_PAIR=1 + 목 백엔드 — 두 사람 방 칸 검사 N/N 전부 통과(N ≥ 12) · 검사 이름이 줄마다 찍힌다', async () => {
  await withMock({}, async (base) => {
    const r = runSmoke([base], { LUMI_SMOKE_PAIR: '1' });
    const t = tally(r.stdout);
    assert.ok(t.n >= 12, '검사 수 ' + t.n);
    assert.equal(t.ok, t.n, `통과 ${t.ok}/${t.n}\n${r.stdout}`);
    const named = r.stdout.split('\n').filter((l) => /^ {2}✓ 두 사람 방 칸 · /.test(l));
    assert.equal(named.length, t.n, '통과 줄 수 = N (이름이 찍힌다)');
    for (const must of ['get 에 day', 'members[].hour', 'members[].cal', 'resolve', '셋째 join 상태 409', '셋째 join 몸', 'party get'])
      assert.ok(named.some((l) => l.includes(must)), '검사 이름에 「' + must + '」 가 없다');
  });
});

test('S2 옛 서버 흉내(세 키 없음) — 새 검사가 실제로 물고(통과 < N) 스크립트는 끝까지 돈다', async () => {
  await withMock({ LUMI_MOCK_NO_PAIR_COLS: '1' }, async (base) => {
    const r = runSmoke([base], { LUMI_SMOKE_PAIR: '1' });
    const t = tally(r.stdout); // N/N 줄까지 왔다 = set -e 로 중간에 안 죽었다
    assert.ok(t.ok < t.n, `옛 서버에서 통과 ${t.ok}/${t.n} — 검사가 안 문다`);
    const failed = r.stdout.split('\n').filter((l) => /^ {2}✗ 두 사람 방 칸 · /.test(l));
    assert.ok(failed.some((l) => l.includes('get 에 day')), 'day 검사가 빨갛다');
    assert.notEqual(r.status, 0, '종료 코드 비0');
  });
});

test('S3 기본 바탕 = 프로덕 주소 그대로 · 인자 > env > 기본 · 이 시험은 프로덕을 안 부른다', () => {
  const src = readFileSync(SMOKE, 'utf8');
  assert.ok(src.includes(`BASE="\${1:-\${LUMI_SMOKE_BASE:-${PROD}}}"`), '기본값 줄이 달라졌다(프로덕 주소 그대로여야 한다)');
  // 스크립트 안의 프로덕 URL 은 기본값 한 곳뿐(다른 곳에서 부르면 인자와 무관하게 프로덕을 친다)
  assert.equal(src.split(PROD).length - 1, 2, '프로덕 URL 은 머리 주석 1 + 기본값 1 = 2 곳');
  // curl 호출은 전부 $API/$BASE 를 거친다(리터럴 http 주소로 직접 부르는 curl 줄 0)
  const curlLines = src.split('\n').filter((l) => /\bcurl\b/.test(l) && !/^\s*#/.test(l));
  assert.ok(curlLines.length >= 7, 'curl 줄 수 ' + curlLines.length);
  const direct = curlLines.filter((l) => /https?:\/\//.test(l));
  assert.deepEqual(direct, [], '리터럴 URL 로 직접 부르는 curl 줄');
});

test('S4 env 없음(= health.yml 꼴) — 검사 4 의 curl 0 · 「생략」 한 줄 · 두 사람 방 칸 줄 0 · room.php 요청 정확히 2(create 1 + OPTIONS 1) · exit = 검사 1~3 만으로', async () => {
  await withMock({}, async (mock) => {
    await withCountingProxy(mock, async (base, log) => {
      const env = { ...process.env }; delete env.LUMI_SMOKE_PAIR;
      const r = await runSmokeAsync([base], env, true);
      const skip = r.stdout.split('\n').filter((l) => l.includes('두 사람 방 칸 생략'));
      assert.equal(skip.length, 1, '「생략」 줄이 정확히 한 줄이어야 한다:\n' + r.stdout);
      assert.ok(skip[0].includes('LUMI_SMOKE_PAIR=1') && skip[0].includes('health'), '생략 줄이 켜는 법과 health 가 안 본다는 것을 적는다: ' + skip[0]);
      assert.equal(r.stdout.split('\n').filter((l) => /두 사람 방 칸 ·/.test(l)).length, 0, '「두 사람 방 칸 ·」 줄 0');
      assert.ok(!/두 사람 방 칸 \d+\/\d+/.test(r.stdout), 'N/N 합계 줄도 0');
      const rr = roomReqs(log);
      assert.equal(rr.length, 2, 'room.php 요청 수(절대) — ' + JSON.stringify(rr));
      assert.deepEqual(rr.map((e) => e.method + ' ' + e.url).sort(),
        ['OPTIONS /api/room.php', 'POST /api/room.php?action=create'], '검사 2 의 create 와 검사 3 의 OPTIONS 뿐');
      // 목은 ACAO 를 안 보낸다 = 기존 CORS ✗ 하나만 → exit 1 은 검사 3 때문이어야 한다(검사 4 때문이 아니다)
      assert.ok(/✗ CORS ACAO 없음/.test(r.stdout), '기존 CORS ✗ 는 그대로');
      assert.equal((r.stdout.match(/^ {2}✗ /gm) || []).length, 1, '✗ 줄은 CORS 하나뿐');
      assert.equal(r.status, 1);
    });
  });
});

test('S5 LUMI_SMOKE_PAIR=yes — 「값 모름」 줄 · exit 1 · 검사 4 는 안 돈다(room.php 요청 2 뿐) — 모르면 터진다', async () => {
  await withMock({}, async (mock) => {
    await withCountingProxy(mock, async (base, log) => {
      const r = await runSmokeAsync([base], { ...process.env, LUMI_SMOKE_PAIR: 'yes' }, true);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✗ LUMI_SMOKE_PAIR 값 모름: yes$/.test(l)), '「값 모름: yes」 줄:\n' + r.stdout);
      assert.equal(r.status, 1);
      assert.equal(r.stdout.split('\n').filter((l) => /두 사람 방 칸 ·/.test(l)).length, 0, '검사 4 줄 0');
      assert.equal(roomReqs(log).length, 2, 'room.php 요청 수(절대)');
    });
  });
});
