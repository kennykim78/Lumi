/**
 * 0366 SM — tools/smoke.sh 「두 사람 방 칸」 확인(K-023 배포 스모크 바탕) — **프로덕 호출 0**: 목 백엔드(`tools/dev-server.mjs`)를 상대로만 돈다.
 *
 * 잠그는 것: (S1) `LUMI_SMOKE_PAIR=1` + 목 백엔드 상대로 새 칸 검사 전부 통과 — 출력 마지막 「두 사람 방 칸 N/N」 이 N=N 이고 N ≥ 12 (셋째 join 상태 409 줄 포함 — 0366 SG D1)
 *   (S2) 검사가 **실제로 문다**: 옛 서버 흉내(`LUMI_MOCK_NO_PAIR_COLS=1` — 세 키를 저장도 응답도 안 함)에서는 N 보다 적게 통과하고 스크립트는 끝까지 돈다(set -e 로 중간에 죽지 않는다)
 *   (S3) 기본 바탕 주소 = 지금 프로덕 주소 그대로 · env `LUMI_SMOKE_BASE` 와 인자 우선순위 · 이 시험은 인자로만 부른다(프로덕 URL 을 부르는 명령 줄 0)
 *   (S4) env `LUMI_SMOKE_PAIR` 없음(= health.yml 꼴) → 검사 4 의 curl 0: 「생략」 한 줄 · 「두 사람 방 칸 ·」 줄 0 · 센 room.php 요청 = 검사 2 create 1 + 검사 3 OPTIONS 1 = 정확히 2 (O1 — 15분마다 프로덕에 방을 만들지 않는다)
 *   (S5) `LUMI_SMOKE_PAIR` 가 '1' 이 아닌 다른 값(yes) → 「값 모름」 줄 · exit 1 (모르면 터진다) · room.php 요청은 여전히 검사 2·3 의 2 뿐
 * ⚠️ S4 의 요청 수는 목 앞에 세운 계수 프록시가 센다(smoke.sh 가 부르는 curl 이 거치는 길의 room.php 요청만 — 같은 호스트의 다른 길·content.php 는 세지 않는다).
 * ⚠️ 못 보는 것: 실제 PHP/MySQL 의 응답(목은 `api/room.php` 와 같은 규칙을 따라가지만 PHP 가 아니다 — 프로덕은 배포 스모크가 본다) · 프로덕 CORS 응답(목은 OPTIONS 에 2xx(204)를 주되 ACAO 는 안 보낸다 → 전체 종료 코드는 1 이 정상이다 — ACAO 를 보내는 서버 역은 S6 계열의 주입 프록시가 한다).
 * ⚠️ S5 exit 1 은 목 CORS ✗ 와 구별 안 된다 — 값 모름 → FAIL=1 은 0366 qa-SG ACAO 프록시가 확인(목 앞에 ACAO 를 붙이는 프록시를 상주시키면 smoke.test 가 무거워져 두지 않았다).
 * ⚠️ S6~S6j 의 관측 범위: 헤더 이름 글자 **소문자(S6~S6d) · Title-Case(S6e·S6f)** 두 꼴만, 값 Origin 은 기본 · 대문자 섞은 env 두 꼴 + 뒤붙은 글자(S6h, 190 ⓑ) · 프리플라이트 상태 400(S6i, 190 ⓕ)을 본다 — 실제 HTTP/2 연결 · 프로덕 응답은 안 본다(프로덕 OPTIONS 는 0391 SM P0 가 읽기로 쟀다).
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
/** 목 앞에 「헤더 주입 프록시」를 세운다 — OPTIONS 응답에만 `inject(req)` 가 돌려준 헤더를 **적힌 그대로의 이름 글자**로 덧붙인다(소문자 = h2 꼴). 특수 키 `__status` 는 헤더가 아니라 응답 상태를 바꾼다(프리플라이트 비-2xx 흉내 · 190 ⓕ).
 *  목은 ACAO 를 안 보내므로(위 ⚠️) 이 프록시가 「CORS 를 보내는 서버」 역을 한다. */
async function withInjectProxy(targetBase, inject, fn) {
  const t = new URL(targetBase);
  const proxy = createHttpServer((req, res) => {
    const up = httpRequest({ host: t.hostname, port: t.port, path: req.url, method: req.method, headers: req.headers }, (ur) => {
      const { __status, ...extra } = req.method === 'OPTIONS' ? inject(req) : {};
      res.writeHead(__status || ur.statusCode, { ...ur.headers, ...extra }); ur.pipe(res);
    });
    up.on('error', () => { res.statusCode = 502; res.end(); });
    req.pipe(up);
  });
  await new Promise((r) => proxy.listen(0, '127.0.0.1', r));
  try { return await fn(`http://127.0.0.1:${proxy.address().port}`); }
  finally { await new Promise((r) => { proxy.close(() => r()); proxy.closeAllConnections?.(); }); }
}
const noPair = () => { const env = { ...process.env }; delete env.LUMI_SMOKE_PAIR; return env; };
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

/* ── S6 계열 — CORS 헤더 **이름**은 대소문자를 안 가린다(HTTP/2 는 이름을 소문자로 보낸다 · 2026-10 health 빨강의 가설) ── */
const ORIGIN_DEFAULT = 'https://lumi-three-pi.vercel.app';

test('S6 목 앞 프록시가 ACAO 이름을 소문자로 보낸다(= h2 꼴) · 값은 같은 Origin — CORS ✓ (이름 글자만 달랐다고 「ACAO 없음」 이 아니다)', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, (req) => ({ 'access-control-allow-origin': req.headers.origin }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✓ CORS preflight → ACAO \(/.test(l)), 'CORS ✓ 줄:\n' + r.stdout);
      assert.ok(!/CORS ACAO 없음/.test(r.stdout), '「ACAO 없음」 줄 0:\n' + r.stdout);
      assert.equal((r.stdout.match(/^ {2}✗ /gm) || []).length, 0, '✗ 줄 0:\n' + r.stdout);
      assert.equal(r.status, 0);
    });
  });
});

test('S6b 소문자 이름 + 다른 Origin 값 — 여전히 ✗ 「다른 Origin」 (이름을 넓힌 것이 값 대조를 풀지 않았다)', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, () => ({ 'access-control-allow-origin': 'https://evil.example' }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✗ CORS ACAO 가 다른 Origin 을 돌려준다/.test(l)), '「다른 Origin」 ✗:\n' + r.stdout);
      assert.ok(!r.stdout.split('\n').some((l) => /^ {2}✓ CORS/.test(l)), 'CORS ✓ 줄 0');
      assert.equal(r.status, 1);
    });
  });
});

test('S6c ACAO 없음 + 프록시가 set-cookie 주입 — ✗ 「ACAO 없음」 · 걸러진 응답 헤더 줄(상태 줄 · access-control-* · vary)이 찍히고 set-cookie 는 글자 0', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, () => ({
      'set-cookie': ['sid=SECRETVALUE123; Path=/; HttpOnly'],
      'access-control-allow-methods': 'POST, OPTIONS',
      vary: 'Origin',
    }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      const lines = r.stdout.split('\n');
      assert.ok(lines.some((l) => /^ {2}✗ CORS ACAO 없음/.test(l)), '「ACAO 없음」 ✗:\n' + r.stdout);
      assert.ok(lines.some((l) => /^\s+HTTP\/\d/.test(l)), '걸러진 상태 줄:\n' + r.stdout);
      assert.ok(lines.some((l) => /^\s+access-control-allow-methods: POST, OPTIONS/i.test(l)), '걸러진 access-control-* 줄:\n' + r.stdout);
      assert.ok(lines.some((l) => /^\s+vary: Origin/i.test(l)), '걸러진 vary 줄:\n' + r.stdout);
      assert.ok(!/set-cookie/i.test(r.stdout) && !r.stdout.includes('SECRETVALUE123'), 'set-cookie 글자 0 · 값 0:\n' + r.stdout);
      assert.equal(r.status, 1);
    });
  });
});

test('S6d 정상 경로(CORS ✓)는 응답 헤더를 찍지 않는다 — 걸러서 찍기는 실패 때만', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, (req) => ({ 'access-control-allow-origin': req.headers.origin, vary: 'Origin' }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      assert.ok(!r.stdout.split('\n').some((l) => /^\s+(HTTP\/|vary:)/i.test(l)), '성공 때 헤더 줄 0:\n' + r.stdout);
      assert.ok(r.stdout.includes(ORIGIN_DEFAULT), '기본 Origin 상수가 smoke.sh 와 같다(S6 의 전제)');
    });
  });
});

/* ── S6e·S6f — h1 꼴(Title-Case 이름) + 대문자 섞인 LUMI_WEB_ORIGIN (0386 T1 · qa-0385 N1: M3 Origin 소문자화 안 함 · M5 원본 $hdr 대조 · M7 grep -i 뺌이 살아 있던 틈) ──
 * ⚠️ 관측 범위: 이름 글자 **Title-Case**(`Access-Control-Allow-Origin` — HTTP/1.1 서버 꼴)와 대문자 섞인 env Origin 만 본다. 소문자(h2 꼴)는 S6~S6d 가 본다.
 *    실제 HTTP/2 연결 · 실제 프로덕 응답 · 이름 글자 전부 대문자 꼴 · 값 부분 글자 일치(…vercel.app.evil.example · (190))는 안 본다. */
const ORIGIN_MIXED = 'https://Lumi-Three-Pi.Vercel.App';
const S6F_NAMES = ['Set-Cookie', 'Access-Control-Allow-Methods', 'Vary']; // S6f 가 주입하는 헤더 이름 — 대문자가 있어야 grep -i 잠금(M3·M5·M7)이 산다(S6g)

test('S6e h1 꼴 Title-Case ACAO + 대문자 섞인 LUMI_WEB_ORIGIN — CORS ✓ (Origin 소문자화 · 소문자 사본 대조가 모두 필요하다)', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, (req) => ({ 'Access-Control-Allow-Origin': req.headers.origin }), async (base) => {
      const r = await runSmokeAsync([base], { ...noPair(), LUMI_WEB_ORIGIN: ORIGIN_MIXED }, true);
      assert.ok(r.stdout.split('\n').some((l) => l === `  ✓ CORS preflight → ACAO (${ORIGIN_MIXED})`), 'CORS ✓ 줄(원본 Origin 글자 그대로):\n' + r.stdout);
      assert.ok(!/CORS ACAO/.test(r.stdout), '실패 CORS 줄 0:\n' + r.stdout);
      assert.equal((r.stdout.match(/^ {2}✗ /gm) || []).length, 0, '✗ 줄 0:\n' + r.stdout);
      assert.equal(r.status, 0);
    });
  });
});

test('S6f h1 꼴 Title-Case 헤더 + ACAO 없음 — ✗ 「ACAO 없음」 · Title-Case 로 온 Access-Control-* · Vary 줄이 원본 글자 그대로 걸러져 찍히고 Set-Cookie 는 글자 0 (grep -i 가 필요하다)', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, () => ({
      [S6F_NAMES[0]]: ['sid=SECRETVALUE456; Path=/; HttpOnly'],
      [S6F_NAMES[1]]: 'POST, OPTIONS',
      [S6F_NAMES[2]]: 'Origin',
    }), async (base) => {
      const r = await runSmokeAsync([base], { ...noPair(), LUMI_WEB_ORIGIN: ORIGIN_MIXED }, true);
      const lines = r.stdout.split('\n');
      assert.ok(lines.some((l) => /^ {2}✗ CORS ACAO 없음/.test(l)), '「ACAO 없음」 ✗:\n' + r.stdout);
      assert.ok(lines.includes('      Access-Control-Allow-Methods: POST, OPTIONS'), 'Title-Case 걸러진 access-control-* 줄(원본 글자):\n' + r.stdout);
      assert.ok(lines.includes('      Vary: Origin'), 'Title-Case 걸러진 Vary 줄(원본 글자):\n' + r.stdout);
      assert.ok(!/set-cookie/i.test(r.stdout) && !r.stdout.includes('SECRETVALUE456'), 'Set-Cookie 글자 0 · 값 0:\n' + r.stdout);
      assert.equal(r.status, 1);
    });
  });
});

/* ── S6g~S6j — (190) 0391 SM: 전체 값 같음 · 프리플라이트 2xx · 대문자 전제 단언 ── */

test('S6g (190 ⓗ) 대문자 전제 자체를 단언 — ORIGIN_MIXED 는 소문자 값과 달라야 하고 S6f 헤더 이름은 전부 대문자를 품어야 한다(누가 소문자로 「정리」하면 M3·M5·M7 잠금이 조용히 풀린다)', () => {
  assert.notEqual(ORIGIN_MIXED, ORIGIN_MIXED.toLowerCase(), 'ORIGIN_MIXED 가 소문자 꼴이면 Origin 소문자화 잠금(M3)이 헛돈다');
  for (const n of S6F_NAMES) assert.notEqual(n, n.toLowerCase(), 'S6f 헤더 이름 「' + n + '」 에 대문자가 없다 — grep -i · 소문자 사본 잠금(M5·M7)이 헛돈다');
});

test('S6h (190 ⓑ) 뒤붙은 Origin — 기대 Origin 뒤에 글자가 붙은 값(…vercel.app.evil.example)은 ✗ 「다른 Origin」 · CORS ✓ 줄 0 · exit 1', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, () => ({ 'Access-Control-Allow-Origin': ORIGIN_DEFAULT + '.evil.example' }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✗ CORS ACAO 가 다른 Origin 을 돌려준다/.test(l)), '「다른 Origin」 ✗:\n' + r.stdout);
      assert.ok(!r.stdout.split('\n').some((l) => /^ {2}✓ CORS preflight → ACAO/.test(l)), 'CORS ✓ 줄 0:\n' + r.stdout);
      assert.equal(r.status, 1);
    });
  });
});

test('S6i (190 ⓕ) 프리플라이트 상태 400 + 올바른 ACAO — ✗ 「프리플라이트 상태 400」 · exit 1 (실 브라우저는 2xx 가 아니면 막는다)', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, (req) => ({ __status: 400, 'Access-Control-Allow-Origin': req.headers.origin }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✗ 프리플라이트 상태 400 /.test(l)), '「상태 400」 ✗:\n' + r.stdout);
      assert.ok(r.stdout.split('\n').some((l) => /^\s+HTTP\/\S+ 400/.test(l)), '실패 때 걸러진 상태 줄이 찍힌다:\n' + r.stdout);
      assert.equal(r.status, 1);
    });
  });
});

test('S6j (190 ⓐ) 전체 값 같음은 대소문자 무시 — 서버가 호스트를 대문자로 돌려줘도 CORS ✓ + 프리플라이트 2xx ✓ · ✗ 줄 0', async () => {
  await withMock({}, async (mock) => {
    await withInjectProxy(mock, () => ({ 'Access-Control-Allow-Origin': ORIGIN_DEFAULT.toUpperCase().replace('HTTPS', 'https') }), async (base) => {
      const r = await runSmokeAsync([base], noPair(), true);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✓ CORS preflight → ACAO \(/.test(l)), 'CORS ✓:\n' + r.stdout);
      assert.ok(r.stdout.split('\n').some((l) => /^ {2}✓ 프리플라이트 상태 2\d\d \(2xx\)$/.test(l)), '상태 ✓:\n' + r.stdout);
      assert.equal((r.stdout.match(/^ {2}✗ /gm) || []).length, 0, '✗ 줄 0:\n' + r.stdout);
      assert.equal(r.status, 0);
    });
  });
});
