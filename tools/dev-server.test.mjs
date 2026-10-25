/**
 * 0366 WK — tools/dev-server.mjs `--flags <이름,…>` (걷기용 · locale/<국가>/config.json 응답만 덮는다).
 *
 * 잠그는 것: (W1) 옵션 없으면 config.json 응답 바이트 = 파일 바이트 (W2) 켠 키만 true · 나머지 키 그대로 · 파일 쓰기 0
 *   (W3) 모르는 이름 = 시작에서 던진다(비0 종료 · 서버 안 섬) (W4) 시작 배너에 켠 이름 한 줄 (W5) config.json 밖 응답은 옵션이 있어도 바이트 = 파일.
 * ⚠️ W1 은 「옵션 없어도 늘 재직렬화」 를 못 가린다 — kr · vn config 가 stringify(…, 2)+'\n' 과 바이트 같다(W1b 가 그 사실을 든다 · 0366 SG D2).
 * ⚠️ 못 보는 것: 브라우저가 이 응답으로 실제로 플래그를 읽는 길(web/flags.js loadFlags 는 이 시험 밖) · 포트 경쟁(빈 포트를 잡고 놓은 뒤 붙는다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = join(ROOT, 'tools', 'dev-server.mjs');
const CONFIGS = ['/locale/kr/config.json', '/locale/vn/config.json'];

const freePort = () => new Promise((res, rej) => {
  const s = createServer();
  s.once('error', rej);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); });
});

/** 서버를 띄우고 배너가 나올 때까지 기다린다. 종료는 호출자가 stop(). */
async function start(args, serverPath = SERVER) {
  const port = await freePort();
  const child = spawn(process.execPath, [serverPath, '--port', String(port), ...args], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
  let out = ''; let err = '';
  child.stdout.on('data', (d) => { out += d; });
  child.stderr.on('data', (d) => { err += d; });
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('배너 대기 초과: ' + out + err)), 15000);
    child.stdout.on('data', () => { if (out.includes('Ctrl+C')) { clearTimeout(t); resolve(); } });
    child.once('exit', (c) => { clearTimeout(t); reject(new Error('서버가 떴다가 종료 ' + c + ': ' + err)); });
  });
  const get = async (p) => { const r = await fetch(`http://127.0.0.1:${port}${p}`); return { status: r.status, buf: Buffer.from(await r.arrayBuffer()) }; };
  const stop = () => new Promise((resolve) => { child.once('exit', () => resolve()); child.kill(); });
  return { get, stop, banner: () => out };
}

const fileBytes = (p) => readFileSync(join(ROOT, p.replace(/^\//, '')));

test('W1 옵션 없음 — config.json 응답 바이트 = 파일 바이트(kr · vn) · 정적 파일 하나도 같다', async () => {
  const s = await start([]);
  try {
    for (const p of [...CONFIGS, '/web/flags.js']) {
      const r = await s.get(p);
      assert.equal(r.status, 200, p);
      assert.ok(r.buf.equals(fileBytes(p)), p + ' 바이트가 파일과 다르다');
    }
    assert.ok(!/--flags/.test(s.banner()), '옵션 없을 때 배너에 --flags 줄이 없다');
  } finally { await s.stop(); }
});

test('W1b kr · vn config 바이트 == JSON.stringify(parse, null, 2) + 개행 — 그래서 W1 은 재직렬화를 못 가린다', () => {
  for (const p of CONFIGS) {
    const raw = fileBytes(p).toString('utf8');
    assert.equal(raw, JSON.stringify(JSON.parse(raw), null, 2) + '\n',
      p + ' config 바이트가 stringify 꼴과 달라졌다 → W1 이 이제 재직렬화를 가린다(CR 이면 crlf 먼저) · W1b 와 ⚠️ 줄을 같이 지워라');
  }
});

test('W2 --flags v2CoupleDoor — 응답의 그 키만 true · 나머지 features 키 그대로 · 파일 쓰기 0', async () => {
  const before = CONFIGS.map((p) => statSync(join(ROOT, p.replace(/^\//, ''))).mtimeMs);
  const s = await start(['--flags', 'v2CoupleDoor']);
  try {
    let checked = 0;
    for (const p of CONFIGS) {
      const orig = JSON.parse(fileBytes(p).toString('utf8'));
      const got = JSON.parse((await s.get(p)).buf.toString('utf8'));
      assert.equal(got.features.v2CoupleDoor, true, p + ' 켠 키');
      const { v2CoupleDoor: _o, ...origRest } = orig.features || {};
      const { v2CoupleDoor: _g, ...gotRest } = got.features;
      assert.deepEqual(gotRest, origRest, p + ' 나머지 features 는 그대로');
      const { features: _f1, ...o2 } = orig; const { features: _f2, ...g2 } = got;
      assert.deepEqual(g2, o2, p + ' features 밖 키도 그대로');
      checked++;
    }
    assert.equal(checked, 2, 'kr · vn 둘 다 본다(절대수)');
  } finally { await s.stop(); }
  assert.deepEqual(CONFIGS.map((p) => statSync(join(ROOT, p.replace(/^\//, ''))).mtimeMs), before, '파일 mtime 불변(쓰기 0)');
});

test('W2b 이름 둘 — 둘 다 true', async () => {
  const s = await start(['--flags', 'v2CoupleDoor,v2Share']);
  try {
    const got = JSON.parse((await s.get('/locale/vn/config.json')).buf.toString('utf8'));
    assert.equal(got.features.v2CoupleDoor, true);
    assert.equal(got.features.v2Share, true);
  } finally { await s.stop(); }
});

test('W3 모르는 이름 — 시작에서 던진다(비0 종료 · 이름이 메시지에)', async () => {
  const port = await freePort();
  const r = await new Promise((resolve) => {
    const c = spawn(process.execPath, [SERVER, '--port', String(port), '--flags', 'noSuchFlag'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
    let err = ''; let out = '';
    c.stderr.on('data', (d) => { err += d; }); c.stdout.on('data', (d) => { out += d; });
    const t = setTimeout(() => { c.kill(); resolve({ code: 'timeout', err, out }); }, 15000);
    c.once('exit', (code) => { clearTimeout(t); resolve({ code, err, out }); });
  });
  assert.notEqual(r.code, 0, '모르는 이름이면 종료 코드 비0 (실제: ' + r.code + ')');
  assert.match(r.err, /noSuchFlag/, '메시지에 모르는 이름');
  assert.ok(!r.out.includes('Ctrl+C'), '서버가 배너까지 가지 않았다');
});

test('W4 시작 배너에 켠 이름 한 줄', async () => {
  const s = await start(['--flags', 'v2CoupleDoor']);
  try {
    // 개수 → 동일성(0364 §14 꼴 · count-locks L4/L8): 줄 수가 아니라 「그 한 줄 그대로」 를 묻는다 — 둘이면 · 이름이 틀리면 · 문구가 바뀌면 다 운다.
    const lines = s.banner().split('\n').filter((l) => /--flags/.test(l));
    assert.deepEqual(lines, ['  --flags 켜짐(config.json 응답만 덮음 · 파일 0): v2CoupleDoor'], '배너 --flags 줄 = 켠 이름 한 줄 그대로');
  } finally { await s.stop(); }
});

test('W5 옵션이 있어도 config.json 밖 응답은 바이트 = 파일', async () => {
  const s = await start(['--flags', 'v2CoupleDoor']);
  try {
    for (const p of ['/web/flags.js', '/i18n/ko.json', '/locale/kr/zodiac.json']) {
      const r = await s.get(p);
      assert.ok(r.buf.equals(fileBytes(p)), p);
    }
  } finally { await s.stop(); }
});
