/**
 * `tools/workspace-prune.mjs` 잠금 — 판정 `0372` §7 WT · README §8-b 15 · OPEN-1 (175).
 *
 * ★무엇을 잠그나 — 「지울 목록」이 **keep · 인용된 폴더 · 최근 둘**을 절대 안 담는다.
 *   픽스처 나무 = `tools/measure/fixtures/0372-workspace-prune-tree.json`(명세) → 저장소 **밖**
 *   (`WT_FIXTURE_ROOT` 아래 새 하위 폴더 · 없으면 `os.tmpdir()` 의 임시 폴더)에 git 저장소로 세운다.
 *   기대값은 명세의 `expect` 에서 끌어온다(구현을 베끼지 않는다).
 *
 * ★수락 뮤턴트(판정 `0372` §7 · 빨강이어야 받음):
 *   keep 경로 지움 → W1 · 인용된 폴더 지움 → W2 · 최근 둘 지움 → W3 (W4 는 셋 다에서 같이 운다).
 *   뮤턴트 사본은 `WT_TOOL=<사본 경로>` 로 이 시험에 꽂는다(사본 옆에 `_is-main.mjs` 를 같이 둔다).
 *
 * ⚠️안 보는 것: `--apply` 실행(판정 `0372` 금지 — 묘비·매니페스트 **글자**만 W8 이 잰다) ·
 *   실저장소 `_workspace` 의 목록(매 회차 바뀐다 — 절대수는 CLI 출력이 든다) · 링크/정션 분기(픽스처에 없음).
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, readdirSync, lstatSync, existsSync, rmSync, symlinkSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { mismatches } from './0224-name-mismatch.mjs';
import { stripStrings, stripComments } from '../strip-strings.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOL_PATH = process.env.WT_TOOL || join(HERE, '..', 'workspace-prune.mjs');
const SPEC = JSON.parse(readFileSync(join(HERE, 'fixtures', '0372-workspace-prune-tree.json'), 'utf8'));

let T; // 도구 모듈
let FIX; // 픽스처 바깥 폴더
let REPO_DIR; // 픽스처 git 저장소
let TMP_DIR; // 픽스처 C:\tmp 자리
let OWN_FIX = false;

const posix = (p) => p.split(sep).join('/');
const sizeOf = (b) => (b === 'BIG' ? T.BIG : b === 'BIG-1' ? T.BIG - 1 : b);
const absOf = (rel) => (rel.startsWith('tmp/') ? join(TMP_DIR, rel.slice(4))
  : rel.startsWith('outside/') ? join(FIX, rel) : join(REPO_DIR, rel));
/** 도구가 낸 대상을 명세 꼴(`_workspace/…` · `tmp/…`)로. */
const specOf = (target) => {
  const t = posix(target);
  const tmpPre = posix(TMP_DIR) + '/';
  return t.startsWith(tmpPre) ? 'tmp/' + t.slice(tmpPre.length) : t;
};

function gitIn(args) {
  execFileSync('git', ['-C', REPO_DIR, '-c', 'user.name=wt', '-c', 'user.email=wt@example.invalid', '-c', 'core.autocrlf=false', ...args], { stdio: 'pipe' });
}

function buildFixture() {
  const base = process.env.WT_FIXTURE_ROOT;
  if (base) {
    mkdirSync(base, { recursive: true });
    FIX = join(base, 'run-' + process.pid + '-' + Date.now());
    mkdirSync(FIX);
  } else {
    FIX = mkdtempSync(join(tmpdir(), 'lumi-wt-'));
    OWN_FIX = true;
  }
  REPO_DIR = join(FIX, 'repo');
  TMP_DIR = join(FIX, 'tmp');
  mkdirSync(join(REPO_DIR, '.Lumi_doc', 'supervisor'), { recursive: true });
  mkdirSync(TMP_DIR, { recursive: true });
  for (const [n, st] of Object.entries(SPEC.orders)) {
    writeFileSync(join(REPO_DIR, '.Lumi_doc', 'supervisor', n + '-order-fixture.md'), '---\nseq:        ' + n + '\n상태:        ' + st + '\n---\n');
  }
  for (const [rel, text] of Object.entries(SPEC.tracked)) {
    mkdirSync(dirname(join(REPO_DIR, rel)), { recursive: true });
    writeFileSync(join(REPO_DIR, rel), text);
  }
  for (const [rel, text] of Object.entries(SPEC.trackedBinary)) {
    mkdirSync(dirname(join(REPO_DIR, rel)), { recursive: true });
    writeFileSync(join(REPO_DIR, rel), Buffer.concat([Buffer.from([0, 1, 2, 0]), Buffer.from('see ' + text), Buffer.from([0])]));
  }
  for (const f of SPEC.files) {
    const abs = absOf(f.path);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, Buffer.alloc(sizeOf(f.bytes), 0x61));
  }
  for (const l of SPEC.links) symlinkSync(join(FIX, l.to), absOf(l.path), 'junction');
  gitIn(['init', '-q']);
  gitIn(['add', '-A']);
  for (const p of SPEC.forceTracked) gitIn(['add', '-f', '--', p]);
  gitIn(['commit', '-q', '-m', 'fixture']);
}

/** 픽스처 나무 전체의 (경로 · 바이트 · mtime) — `.git` 은 뺀다. */
function snapshot(dir, rel = '') {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    if (name === '.git') continue;
    const abs = join(dir, name);
    const st = lstatSync(abs);
    const r = rel ? rel + '/' + name : name;
    if (st.isDirectory()) out.push(...snapshot(abs, r));
    else out.push(r + '\t' + st.size + '\t' + st.mtimeMs);
  }
  return out;
}

let P; // 목록

before(async () => {
  T = await import(pathToFileURL(TOOL_PATH).href);
  buildFixture();
  P = T.plan({ root: REPO_DIR, tmpRoot: TMP_DIR });
});

after(() => {
  // 정리 훅이지 시험이 아니다 — 입력 부재로 시험을 조용히 통과시키는 return 이 아니라 소유한 픽스처만 치운다(silent-return SR1 이 한 줄 return 꼴을 막는다).
  const cleanable = OWN_FIX && FIX && existsSync(FIX);
  if (cleanable) {
    // 링크부터 푼다 — 링크 안으로 들어가 지우지 않게(§8-b 12 의 뜻).
    for (const l of SPEC.links) {
      const p = absOf(l.path);
      try { unlinkSync(p); } catch { try { rmdirSync(p); } catch { /* 이미 없음 */ } }
    }
    rmSync(FIX, { recursive: true, force: true });
  }
});

/** 지울 것을 파일 단위로 펼친 명세 경로. */
const deletedFiles = () => {
  const out = [];
  for (const d of P.delete) {
    const tgt = specOf(d.target);
    for (const f of SPEC.files) if (f.path === tgt || f.path.startsWith(tgt + '/')) out.push(f.path);
  }
  return out;
};

test('W0 — 명세가 나무를 빠짐없이 가른다(지울 것 ∪ keep = 전 파일 · 겹침 0)', () => {
  const all = SPEC.files.map((f) => f.path).sort();
  const covered = [];
  for (const e of SPEC.expect.delete) for (const f of SPEC.files) if (f.path === e.target || f.path.startsWith(e.target + '/')) covered.push(f.path);
  const both = covered.filter((p) => SPEC.expect.keepPaths.includes(p));
  assert.deepEqual(both, [], '명세가 같은 파일을 지울 것과 keep 에 동시에 둔다');
  assert.deepEqual([...covered, ...SPEC.expect.keepPaths].sort(), all, '명세에 갈래가 없는 파일이 있다');
  assert.ok(SPEC.expect.keepByConstant.every((p) => SPEC.expect.keepPaths.includes(p)));
});

test('W1 — keep 경로는 지울 것에 안 든다(keep 상수 · 추적 파일 · 추적 코드가 부르는 이름)', () => {
  const bad = deletedFiles().filter((p) => SPEC.expect.keepPaths.includes(p));
  assert.deepEqual(bad, [], 'keep 이 지울 목록에 섞였다');
  for (const p of SPEC.expect.keepByConstant) assert.equal(T.isKeep(p), true, 'keep 상수가 ' + p + ' 를 안 문다');
  assert.deepEqual(P.leak, [], '도구 자체 멈춤 검사가 keep 섞임을 냈다');
});

test('W2 — 인용된 폴더는 통째로 지울 것에 안 든다', () => {
  const folderTargets = P.delete.filter((d) => d.group === 'F').map((d) => specOf(d.target));
  const bad = SPEC.expect.cited.filter((n) => folderTargets.includes('_workspace/' + n));
  assert.deepEqual(bad, [], '인용된 폴더가 F 묶음에 들었다');
  for (const n of SPEC.expect.cited) {
    assert.ok(P.delete.every((d) => !(d.group === 'F' && d.round === n)), n + ' 가 F 로 들었다');
  }
});

test('W3 — 최근 둘은 지울 것에 안 든다(_workspace 쪽)', () => {
  assert.deepEqual(P.coverage.recent, SPEC.expect.recent, '「최근 둘」로 고른 회차가 명세와 다르다');
  const bad = P.delete.filter((d) => d.group !== 'T' && SPEC.expect.recent.includes(d.round)).map((d) => specOf(d.target));
  assert.deepEqual(bad, [], '최근 둘 회차가 지울 목록에 들었다');
});

test('W4 — 지울 목록 전체가 명세와 같다(묶음 · 대상)', () => {
  const got = P.delete.map((d) => d.group + ' ' + specOf(d.target)).sort();
  const want = SPEC.expect.delete.map((d) => d.group + ' ' + d.target).sort();
  assert.deepEqual(got, want);
});

test('W5 — CLI 목록 모드: 커버리지 절대수를 찍고 쓰기 0', () => {
  const beforeSnap = snapshot(FIX);
  const r = spawnSync(process.execPath, [TOOL_PATH, '--root', REPO_DIR, '--tmp-root', TMP_DIR], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(snapshot(FIX), beforeSnap, '목록 모드가 픽스처 나무를 바꿨다');
  const out = r.stdout;
  const roundDirs = new Set(SPEC.files.map((f) => f.path).filter((p) => /^_workspace\/\d{4}\//.test(p)).map((p) => p.split('/')[1]));
  const closedDirs = [...roundDirs].filter((n) => (SPEC.orders[n] || '').startsWith('닫힘'));
  const nOrders = Object.keys(SPEC.orders).length;
  const nClosed = Object.values(SPEC.orders).filter((s) => s.startsWith('닫힘')).length;
  assert.ok(out.includes('## 커버리지(절대수)'), out);
  assert.ok(out.includes('판정서 ' + nOrders + ' · 닫힘 ' + nClosed), out);
  assert.ok(out.includes('번호 폴더 ' + roundDirs.size + ' = 닫힘 ' + closedDirs.length), out);
  assert.ok(out.includes('후보 폴더 ' + (closedDirs.length - SPEC.expect.recent.length)), out);
  assert.ok(out.includes('## 지울 것 ' + SPEC.expect.delete.length + ' '), out);
  assert.ok(out.includes('## 멈춤 검사: keep 섞임 0'), out);
  assert.ok(out.includes('## 못 보는 것'), out);
});

test('W6 — 쓰기 API 는 APPLY 구간 안에만 있다(목록 경로는 원리적으로 쓰지 않는다)', () => {
  const src = readFileSync(TOOL_PATH, 'utf8');
  const a = src.indexOf('// ── APPLY ──');
  const b = src.indexOf('// ── /APPLY ──');
  assert.ok(a > 0 && b > a, 'APPLY 표지가 없다');
  const outside = stripComments(src.slice(0, a) + src.slice(b));
  const calls = outside.match(/\b(?:writeFileSync|appendFileSync|rmSync|unlinkSync|rmdirSync|renameSync|mkdirSync|copyFileSync)\s*\(/g) || [];
  assert.deepEqual(calls, []);
});

test('W7 — 멈춤 검사는 목록 결정과 따로 keep 을 문다(합성 입력)', () => {
  const ctx = { recent: ['9021'], orders: { 9001: '닫힘', 9021: '닫힘', 9025: '열림', 9031: '닫힘', 9033: '닫힘' }, tracked: new Set(['_workspace/9001/t.txt']), called: new Set(['c.bin', 'fc.bin']), cited: new Set(['9031']), ws: '_workspace' };
  const mk = (group, round, target, files, bytes = 1, links = []) => ({ group, round, target, links, files: files.map((p) => ({ path: p, bytes })) });
  assert.deepEqual(T.leaks([mk('F', '9001', '_workspace/9001', ['_workspace/9001/a.txt'])], ctx), []);
  // 10 MB 미만이면 이름이 불려도 섞임이 아니다(B 와 같은 기준 · 경계).
  assert.deepEqual(T.leaks([mk('F', '9001', '_workspace/9001', ['_workspace/9001/fc.bin'], T.BIG - 1)], ctx), []);
  const syn = [
    mk('F', '9001', '_workspace/9001', ['_workspace/9001/t.txt']),
    mk('F', '9021', '_workspace/9021', ['_workspace/9021/a.txt']),
    mk('B', '9001', '_workspace/9001/c.bin', ['_workspace/9001/c.bin'], T.BIG),
    mk('F', '0194', '_workspace/0194', ['_workspace/0194/x']),
    mk('T', '9025', 'tmp/lumi-9025-x', ['tmp/lumi-9025-x/a']),
    mk('F', '9031', '_workspace/9031', ['_workspace/9031/a.txt']),
    mk('F', '9033', '_workspace/9033', ['_workspace/9033/fc.bin'], T.BIG),
    mk('T', '9033', 'tmp/lumi-9033-l', ['tmp/lumi-9033-l/a'], 1, ['tmp/lumi-9033-l/jn']),
  ];
  const got = T.leaks(syn, { ...ctx, orders: { ...ctx.orders, '0194': '닫힘' } });
  for (const want of ['t.txt — 추적 파일', '9021 — 최근 둘', 'c.bin — 추적 코드가 부른다', 'x — keep 상수', '9025-x — 열린 회차',
    '9031 — 인용된 폴더', 'fc.bin — 추적 코드가 부른다', '9033-l — 링크/정션 1']) {
    assert.ok(got.some((l) => l.endsWith(want)), '멈춤 검사가 못 문다: ' + want + ' / ' + JSON.stringify(got));
  }
});

test('W8 — 묘비 · 매니페스트 글자(순수 · --apply 는 안 돈다)', () => {
  const rows = [{ path: '_workspace/9001/big.bin', bytes: 10485760, mtime: Date.parse('2026-10-01T00:00:00Z'), sha256: 'ab'.repeat(32) }];
  const tomb = T.renderTomb('0372', rows, 'W');
  assert.deepEqual(tomb.split('\n'), ['0372 §8-b 15 · W · 재생성: 없음(추적 코드 언급 0)', '이름\t바이트\tmtime\tsha256', 'big.bin\t10485760\t2026-10-01T00:00:00.000Z\t' + 'ab'.repeat(32), '']);
  assert.ok(T.renderManifestHead('0372', 'W').startsWith('# 0372 §8-b 15 · W'));
  assert.equal(T.renderManifestRow('_workspace/9003/a.txt', 5, 'F'), '_workspace/9003/a.txt\t5\tF\t\n');
});

test('W10 — 링크·정션이 든 대상은 지울 것에 안 든다(F · T 둘 다 · qa-WT X2)', () => {
  const targets = P.delete.map((d) => specOf(d.target));
  const bad = SPEC.expect.linkTargets.filter((t) => targets.includes(t) || targets.some((x) => t.startsWith(x + '/')));
  assert.deepEqual(bad, [], '링크가 든 대상이 지울 목록에 들었다');
  for (const t of SPEC.expect.linkTargets) {
    assert.ok(P.keep.some((k) => specOf(k.target) === t && k.why.includes('링크/정션')), t + ' 가 「링크/정션」 까닭으로 남지 않았다');
  }
});

test('W11 — 인용 0 폴더라도 추적 코드가 부르는 10 MB 파일이 들면 폴더째 남는다(qa-WT G1)', () => {
  const t = SPEC.expect.codeCalledInUncited;
  assert.ok(!SPEC.expect.cited.includes(t.split('/')[1]), '명세 전제: 이 폴더는 인용 0 이어야 한다');
  assert.ok(P.delete.every((d) => specOf(d.target) !== t && !specOf(d.target).startsWith(t + '/')), t + ' 가 지울 목록에 들었다');
  assert.ok(P.keep.some((k) => specOf(k.target) === t && k.why.startsWith('인용 0 이지만 keep 파일')), t + ' 가 keep 파일 까닭으로 남지 않았다');
});

test('W12 — --apply 앞 조건 · CLI 갈림은 순수 함수가 든다(실행 없이 · qa-WT X11 · X12 · X13)', () => {
  const clean = { leak: [] };
  const dirty = { leak: ['x — keep 상수'] };
  assert.equal(T.applyGuard(clean, '0372'), null);
  for (const bad of [undefined, '', '372', '03720', 'abcd']) assert.match(String(T.applyGuard(clean, bad)), /--round/);
  assert.match(String(T.applyGuard(dirty, '0372')), /keep 섞임 1/);
  assert.deepEqual(T.decide(dirty, true), { exit: 2, apply: false });
  assert.deepEqual(T.decide(clean, false), { exit: 0, apply: false });
  assert.deepEqual(T.decide(clean, true), { exit: 0, apply: true });
  // 배선: apply() 첫 일 = applyGuard → 던짐 · CLI = decide → exit · apply 는 go.apply 일 때만.
  const src = stripComments(readFileSync(TOOL_PATH, 'utf8'));
  assert.match(src, /export async function apply\([^)]*\)[^{]*\{\s*const why = applyGuard\(p, round\);\s*if \(why\) throw new Error\(why\);/);
  const cli = src.slice(src.indexOf('if (isMain(import.meta.url))'));
  assert.match(cli, /const go = decide\(p, doApply\);\s*if \(go\.exit\) \{[^}]*process\.exit\(go\.exit\); \}\s*if \(go\.apply\) \{/);
});

test('W13 — apply 의 일 순서: 묘비 · 매니페스트가 rm 앞 · B 는 sha256 필요 · B 마다 묘비(qa-WT G3 · X7 · X8)', () => {
  const ops = T.applyOps(P, { root: REPO_DIR, ws: '_workspace', round: '9999', when: 'W' });
  assert.equal(ops[0].op, 'manifest-head');
  for (const d of P.delete) {
    const rmAt = ops.findIndex((o) => o.op === 'rm' && o.abs === d.abs);
    assert.ok(rmAt > 0, d.target + ' 의 rm 이 없다');
    const before = ops.slice(0, rmAt);
    const after = ops.slice(rmAt + 1);
    const mine = (o) => o.row && d.files.some((f) => f.path === o.row.path);
    assert.deepEqual(before.filter((o) => o.op === 'manifest' && mine(o)).map((o) => o.row.path).sort(), d.files.map((f) => f.path).sort(), d.target + ' 매니페스트 줄이 rm 앞에 다 있지 않다');
    assert.ok(!after.some(mine), d.target + ' 에 대한 기록이 rm 뒤에 있다');
    const tombs = before.filter((o) => o.op === 'tomb' && mine(o));
    if (d.group === 'B') {
      assert.deepEqual(tombs.map((o) => o.row.path), [d.files[0].path], d.target + ' 묘비 줄이 하나가 아니다');
      assert.equal(tombs[0].needSha, true);
      assert.ok(before.some((o) => o.op === 'tomb-head' && o.file === tombs[0].file), '묘비 머리가 묘비 줄 앞에 없다');
      assert.ok(before.filter((o) => o.op === 'manifest' && mine(o)).every((o) => o.needSha === true), d.target + ' 매니페스트에 sha256 이 빠졌다');
    } else {
      assert.deepEqual(tombs, [], d.target + ' 는 묘비 대상이 아니다');
    }
  }
  assert.ok(P.delete.some((d) => d.group === 'B'), '픽스처에 B 가 없으면 위 B 갈래가 공허하다');
});

test('W14 — 이전 회차 묘비가 든 인용 0 폴더는 F 에서 남는다(qa-WT G6)', () => {
  const t = SPEC.expect.tombFolder;
  assert.ok(P.delete.every((d) => specOf(d.target) !== t), t + ' 가 폴더째 지울 목록에 들었다');
  assert.ok(P.keep.some((k) => specOf(k.target) === t && k.why.includes('이전 묘비')), t + ' 가 「이전 묘비」 까닭으로 남지 않았다');
});

test('W9 — 하네스 등재: 0224 이름 어긋남(N4) · strip-strings 가 이 도구와 이 시험에서 0 · 무예외', () => {
  const toolSrc = readFileSync(TOOL_PATH, 'utf8');
  assert.deepEqual(mismatches(toolSrc, 'workspace-prune.mjs'), []);
  const selfSrc = readFileSync(fileURLToPath(import.meta.url), 'utf8');
  for (const s of [toolSrc, selfSrc]) {
    assert.equal(typeof stripStrings(s), 'string');
    assert.equal(typeof stripComments(s, 'wt'), 'string');
  }
});
