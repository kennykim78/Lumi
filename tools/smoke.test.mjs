/**
 * 0366 SM — tools/smoke.sh 「두 사람 방 칸」 확인(K-023 배포 스모크 바탕) — **프로덕 호출 0**: 목 백엔드(`tools/dev-server.mjs`)를 상대로만 돈다.
 *
 * 잠그는 것: (S1) 목 백엔드 상대로 새 칸 검사 전부 통과 — 출력 마지막 「두 사람 방 칸 N/N」 이 N=N 이고 N ≥ 11
 *   (S2) 검사가 **실제로 문다**: 옛 서버 흉내(`LUMI_MOCK_NO_PAIR_COLS=1` — 세 키를 저장도 응답도 안 함)에서는 N 보다 적게 통과하고 스크립트는 끝까지 돈다(set -e 로 중간에 죽지 않는다)
 *   (S3) 기본 바탕 주소 = 지금 프로덕 주소 그대로 · env `LUMI_SMOKE_BASE` 와 인자 우선순위 · 이 시험은 인자로만 부른다(프로덕 URL 을 부르는 명령 줄 0)
 * ⚠️ 못 보는 것: 실제 PHP/MySQL 의 응답(목은 `api/room.php` 와 같은 규칙을 따라가지만 PHP 가 아니다 — 프로덕은 배포 스모크가 본다) · 기존 검사 1~3 의 CORS 줄(목은 ACAO 를 안 보낸다 → 전체 종료 코드는 1 이 정상이다).
 * 환경: `sh` · `curl` 이 PATH 에 있어야 한다(`npm run deploy` 가 이미 `sh` 에 기댄다) — 없으면 건너뛰지 않고 **실패**한다(skip 0).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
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

function runSmoke(args, env = {}) {
  const r = spawnSync('sh', [SMOKE, ...args], { cwd: ROOT, encoding: 'utf8', timeout: 90000, env: { ...process.env, ...env } });
  if (r.error) throw new Error('sh 를 못 돌렸다(환경: sh · curl 필요): ' + r.error.message);
  return r;
}
const tally = (stdout) => {
  const m = stdout.match(/^ {2}두 사람 방 칸 (\d+)\/(\d+)$/m);
  assert.ok(m, '「두 사람 방 칸 N/N」 줄이 없다:\n' + stdout);
  return { ok: Number(m[1]), n: Number(m[2]) };
};

test('S1 목 백엔드 상대 — 두 사람 방 칸 검사 N/N 전부 통과(N ≥ 11) · 검사 이름이 줄마다 찍힌다', async () => {
  await withMock({}, async (base) => {
    const r = runSmoke([base]);
    const t = tally(r.stdout);
    assert.ok(t.n >= 11, '검사 수 ' + t.n);
    assert.equal(t.ok, t.n, `통과 ${t.ok}/${t.n}\n${r.stdout}`);
    const named = r.stdout.split('\n').filter((l) => /^ {2}✓ 두 사람 방 칸 · /.test(l));
    assert.equal(named.length, t.n, '통과 줄 수 = N (이름이 찍힌다)');
    for (const must of ['get 에 day', 'members[].hour', 'members[].cal', 'resolve', '셋째 join', 'party get'])
      assert.ok(named.some((l) => l.includes(must)), '검사 이름에 「' + must + '」 가 없다');
  });
});

test('S2 옛 서버 흉내(세 키 없음) — 새 검사가 실제로 물고(통과 < N) 스크립트는 끝까지 돈다', async () => {
  await withMock({ LUMI_MOCK_NO_PAIR_COLS: '1' }, async (base) => {
    const r = runSmoke([base]);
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
