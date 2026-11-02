/**
 * `tools/tmp-rm.mjs` 잠금 — 판정 `0390` RM 칸 T1~T7.
 *
 * ★픽스처 · 보초는 **전부** `C:/tmp/lumi-tmprm-<무작위>`(posix `/tmp/lumi-tmprm-<무작위>`) 아래에만 만든다.
 *   저장소 안에 폴더를 만들지 않는다. 치울 때도 이 도구(`tmpRm`)로만 치운다 — 안쪽 링크는 먼저 푼다.
 * ★경로를 백슬래시 문자열 리터럴로 적지 않는다 — 사고 꼴(T1)은 `String.fromCharCode(92)` 로 **소스 글자**를 만들어 eval 한다.
 *
 * ⚠️ 이 시험이 못 보는 것:
 *   - T3 은 **이 플랫폼 · 이 Node 판**의 `rmSync` 가 안쪽 링크를 따라가는지만 잰다(윈도 = 정션 · posix = 디렉터리 심링크).
 *     윈도 심링크(`dir` 형 · 관리자 권한)는 안 만든다.
 *   - T4 의 「바깥」은 임시 루트(`C:/tmp` · `/tmp`) 자신이다 — 픽스처 안은 전부 접두 아래라 바깥을 만들 수 없다.
 *     그 루트에는 쓰지 않고, 정션 하나만 가리키게 했다가 `finally` 에서 /s 없이 푼다.
 *   - T6 은 진짜 `lumi-recover` 에 대해 `validate` 만 부른다(합성 문자열). realpath 쪽 보호는 **합성 보호 이름**
 *     (`protectedNames`)과 픽스처 정션으로 잰다. 실물 8.3 별칭은 그 볼륨에 8.3 이 켜져 있을 때만 단언된다(진단 줄에 찍는다).
 *   - T9 posix 갈래는 `/tmp` 가 링크가 아닌 리눅스를 전제한다(macOS `/tmp → /private/tmp` 면 `realpath-outside` 로 다른 자리에서 선다 · 이 저장소 CI = ubuntu).
 *   - TR1~TR6(판정 `0400 §7-1` · 정션 먼저 끊기)은 픽스처를 **`C:/tmp/lumi-tr-<무작위>`** 아래에만 만든다(가짜 대상 ·
 *     진짜 저장소 · `node_modules` 를 가리키는 정션 0). 끝에 이 도구(`tmpRm`)로 지우고, 남은 `lumi-tr-<그 무작위>*` 목록을 찍는다(0 이 수락).
 *   - ★측정 사실(`_workspace/0400/TR/api-probe.txt` · Node v24.7.0 win32): `rmSync(victim,{recursive:true})` 자신도 안쪽 정션을
 *     **따라가지 않았다**(대상 5 → 5). 그래서 「끊기 단계 삭제」(MU-TR1)는 sentinel 생존으로는 **안 운다** — 그 사실이 첫 발견이고,
 *     울림은 출력 `끊음 n` · 결과 `cut` · 「링크 0 재확인」(`link-remains`) 단언이 맡는다(TR1 · TR6).
 *   - 접두 밖 대상은 **매달린 정션**(없는 `C:/tmp/nolumi-tr-…` · 만들지 않는다)으로만 잰다 — 파일이 든 접두 밖 대상은 만들지 않는다
 *     (그 자리에 쓰지 않으려고). 그래서 「접두 밖 대상의 파일 수 불변」은 이 시험이 못 본다 · 「대상 쪽에 아무것도 안 생김」만 본다.
 *   - 훑기와 끊기 사이의 경합은 `opts.unlinkLink` 주입(시험 전용 자리)으로 **흉내만** 낸다 — 진짜 다른 프로세스 경합은 못 본다.
 */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validate, tmpRm, formatResult, PREFIX, PROTECTED } from './tmp-rm.mjs';
import * as TRM from './tmp-rm.mjs';

const WIN = process.platform === 'win32';
const P = WIN ? path.win32 : path.posix;
const TOOL = fileURLToPath(new URL('./tmp-rm.mjs', import.meta.url));
const TMP_BASE = path.resolve(WIN ? 'C:/tmp' : '/tmp');
let FX = '';

/** 사유 이름을 꺼낸다 — 던지지 않으면 'PASSED'. */
function reasonOf(fn) {
  try { fn(); return 'PASSED'; } catch (e) { return e && e.reason ? e.reason : 'error:' + (e && e.message); }
}

/** 링크(정션 · 심링크) 하나를 /s 없이 푼다 — README §8-b 12 · 링크가 아니면 손대지 않고 던진다. */
function unlinkLink(p) {
  const s = fs.lstatSync(p);
  if (!s.isSymbolicLink()) throw new Error('링크가 아니다: ' + p);
  if (WIN) fs.rmdirSync(p); else fs.unlinkSync(p);
  assert.equal(fs.existsSync(p), false, '링크가 안 풀렸다: ' + p);
}

/** 픽스처 안 링크를 전부 먼저 푼다(정리 전 · 링크 안으로는 안 내려간다). */
function unlinkAllLinks(dir) {
  for (const name of fs.readdirSync(dir)) {
    const q = path.join(dir, name);
    const s = fs.lstatSync(q);
    if (s.isSymbolicLink()) unlinkLink(q);
    else if (s.isDirectory()) unlinkAllLinks(q);
  }
}

function mkLink(target, at) {
  fs.symlinkSync(target, at, WIN ? 'junction' : 'dir');
}

function write(p, body) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
}

before(() => {
  FX = path.join(TMP_BASE, 'lumi-tmprm-' + randomBytes(6).toString('hex'));
  assert.ok(FX.toLowerCase().startsWith((WIN ? PREFIX.win32 : PREFIX.posix).toLowerCase()), '픽스처가 접두 밖: ' + FX);
  fs.mkdirSync(FX);
});

after(() => {
  if (!FX) return;
  unlinkAllLinks(FX);
  tmpRm(FX);
});

test('T1 사고 꼴 — 리터럴 \'C:<백슬래시>tmp<백슬래시>lumi-…\' 을 eval 한 값(탭이 든 경로)은 control-char 로 거부 · cwd 보초 무손상', () => {
  const BS = String.fromCharCode(92);
  const src = "'C:" + BS + 'tmp' + BS + "lumi-0389-x2'";
  const val = new Function('return ' + src)();
  assert.equal(val.charCodeAt(2), 9, '탭이 안 생겼다 — 재구성이 틀렸다');
  assert.equal(val.length, 'C:'.length + 1 + 'mplumi-0389-x2'.length);

  const sentinel = path.join(FX, 't1-cwd-sentinel');
  write(path.join(sentinel, 'keep.txt'), 't1');
  // 플랫폼과 무관하게 사고 꼴(윈도)로 단언한다 — 함수만 부른다(실제 삭제 명령 0).
  assert.equal(reasonOf(() => validate(val, { platform: 'win32', cwd: sentinel })), 'control-char');
  assert.equal(reasonOf(() => validate(val, { cwd: sentinel })), 'control-char');
  // 접두 안이지만 탭이 낀 경로 — 글자 단언이 없으면 뒤 단언으로 새어 나간다.
  const inner = path.join(FX, 'a' + String.fromCharCode(9) + 'b');
  assert.equal(reasonOf(() => validate(inner, { cwd: sentinel })), 'control-char');
  assert.equal(reasonOf(() => validate(path.join(FX, 'x' + String.fromCharCode(10) + 'y'), { cwd: sentinel })), 'control-char');

  assert.equal(fs.readFileSync(path.join(sentinel, 'keep.txt'), 'utf8'), 't1');
});

test('T2 상대 · 맨 C: · 드라이브 루트 · 임시 루트 · 접두만 · 정규형 아님 · 접두 밖 → 각 사유로 거부', () => {
  const w = { platform: 'win32', cwd: '' };
  const x = { platform: 'posix', cwd: '' };
  const cases = [
    ['lumi-x', w, 'not-absolute'],
    ['tmp/lumi-x', x, 'not-absolute'],
    ['C:', w, 'bare-drive'],
    [path.win32.resolve('C:/'), w, 'drive-root'],
    ['/', x, 'drive-root'],
    [path.win32.resolve('C:/tmp'), w, 'tmp-root'],
    [path.win32.resolve('c:/TMP'), w, 'tmp-root'],
    ['/tmp', x, 'tmp-root'],
    [PREFIX.win32, w, 'prefix-only'],
    [PREFIX.posix, x, 'prefix-only'],
    ['C:/tmp/lumi-x', w, 'not-normalized'],
    [path.win32.resolve('C:/tmp/lumi-x') + path.win32.sep, w, 'not-normalized'],
    ['/tmp/lumi-x/../y', x, 'not-normalized'],
    [path.win32.resolve('C:/Windows'), w, 'outside-prefix'],
    [path.win32.resolve('D:/tmp/lumi-x'), w, 'outside-prefix'],
    [path.win32.resolve('C:/tmp/lumix'), w, 'outside-prefix'],
    ['/var/tmp/lumi-x', x, 'outside-prefix'],
  ];
  const got = cases.map(([v, o]) => reasonOf(() => validate(v, o)));
  assert.deepEqual(got, cases.map((c) => c[2]));
});

test('T3 안쪽 정션(윈도 junction · posix 디렉터리 심링크) — 링크만 지우고 바깥 보초는 무손상 · 안쪽 링크 수를 센다', (t) => {
  const outside = path.join(FX, 't3-outside');
  write(path.join(outside, 'keep.txt'), 'outside');
  const victim = path.join(FX, 't3-victim');
  const files = [path.join(victim, 'a.txt'), path.join(victim, 'sub', 'b.txt')];
  for (const f of files) write(f, 'v');
  mkLink(outside, path.join(victim, 'jn'));
  assert.equal(fs.lstatSync(path.join(victim, 'jn')).isSymbolicLink(), true, '정션이 링크로 안 잡힌다');

  const r = tmpRm(victim, { cwd: FX });
  assert.equal(fs.existsSync(victim), false);
  assert.deepEqual(fs.readdirSync(outside), ['keep.txt'], '바깥 보초 폴더가 바뀌었다 — rmSync 가 링크를 따라갔다');
  assert.equal(fs.readFileSync(path.join(outside, 'keep.txt'), 'utf8'), 'outside');
  assert.equal(r.links, 1);
  assert.equal(r.files, files.length);
  assert.equal(r.cut, 1, '안쪽 링크를 rmSync 전에 끊지 않았다(0400 §7-1)');
  assert.equal(r.kept, 1, '대상 보존 수가 끊은 수와 다르다');
  t.diagnostic('관측: Node ' + process.version + ' ' + process.platform + ' rmSync 는 안쪽 ' + (WIN ? 'junction' : 'dir symlink') + ' 을 따라가지 않았다(바깥 keep.txt 무손상)');
});

test('T4 대상 자신이 링크 — 바깥(임시 루트)을 가리키면 realpath-outside · 안을 가리켜도 target-is-link · 둘 다 무손상', () => {
  const keep = path.join(FX, 't4-keep.txt');
  write(keep, 't4');
  const jOut = path.join(FX, 't4-jout');
  mkLink(TMP_BASE, jOut);
  try {
    assert.equal(reasonOf(() => validate(jOut, { cwd: '' })), 'realpath-outside');
    assert.equal(reasonOf(() => tmpRm(jOut, { cwd: '' })), 'realpath-outside');
    assert.equal(fs.lstatSync(jOut).isSymbolicLink(), true, '정션이 사라졌다');
  } finally {
    unlinkLink(jOut);
  }
  assert.equal(fs.existsSync(TMP_BASE), true);
  assert.equal(fs.readFileSync(keep, 'utf8'), 't4');

  const inTarget = path.join(FX, 't4-in');
  write(path.join(inTarget, 'k.txt'), 'in');
  const jIn = path.join(FX, 't4-jin');
  mkLink(inTarget, jIn);
  try {
    assert.equal(reasonOf(() => tmpRm(jIn, { cwd: '' })), 'target-is-link');
  } finally {
    unlinkLink(jIn);
  }
  assert.equal(fs.readFileSync(path.join(inTarget, 'k.txt'), 'utf8'), 'in');
});

test('T5 cwd(또는 저장소 루트)가 대상 안 → cwd-inside · repo-inside 로 거부 · CLI 도 종료 1 · 대상 무손상', () => {
  const target = path.join(FX, 't5');
  const inner = path.join(target, 'inner');
  write(path.join(inner, 'keep.txt'), 't5');

  assert.equal(reasonOf(() => validate(target, { cwd: inner })), 'cwd-inside');
  assert.equal(reasonOf(() => validate(target, { cwd: target })), 'cwd-inside');
  assert.equal(reasonOf(() => validate(target, { cwd: FX, repoRoot: inner })), 'repo-inside');

  const r = spawnSync(process.execPath, [TOOL, target], { cwd: inner, encoding: 'utf8' });
  assert.equal(r.status, 1, 'stdout=' + r.stdout + ' stderr=' + r.stderr);
  assert.ok(r.stderr.includes('cwd-inside'), r.stderr);
  assert.equal(fs.readFileSync(path.join(inner, 'keep.txt'), 'utf8'), 't5');
});

test('T6 lumi-recover(합성 이름 · 폴더를 만들지 않음 · validate 만) → recover-protected · 별칭 꼴 → alias-form · realpath 첫 마디도 보호', (t) => {
  const w = { platform: 'win32', cwd: '' };
  const x = { platform: 'posix', cwd: '' };
  const got = [
    reasonOf(() => validate(path.win32.resolve('C:/tmp/lumi-recover'), w)),
    reasonOf(() => validate(path.win32.resolve('C:/TMP/LUMI-Recover/sub'), w)),
    reasonOf(() => validate('/tmp/lumi-recover', x)),
    reasonOf(() => validate('/tmp/lumi-recover/sub', x)),
  ];
  assert.deepEqual(got, ['recover-protected', 'recover-protected', 'recover-protected', 'recover-protected']);

  // ★별칭 꼴(qa-0390 B1) — 글자가 달라도 같은 폴더로 풀리는 꼴. 합성 문자열 · validate 만.
  const rec = path.win32.resolve('C:/tmp/lumi-recover');
  const alias = [
    path.win32.resolve('C:/tmp/LUMI-R~1'),             // 8.3 짧은 이름
    rec + '::$INDEX_ALLOCATION',                       // NTFS 스트림
    rec + ':x',                                        // 스트림 이름
    rec + '.',                                         // 끝 점
    rec + ' ',                                         // 끝 공백
    path.win32.resolve('C:/tmp/lumi-tmprm-x/LONGNA~1'), // 깊은 마디의 8.3
  ].map((v) => reasonOf(() => validate(v, w)));
  assert.deepEqual(alias, alias.map(() => 'alias-form'));
  // posix 에서 `~` · `:` 는 그냥 글자다(별칭 아님) — 접두 · 보호 단언이 그대로 판정한다.
  assert.equal(reasonOf(() => validate('/tmp/lumi-recover~1', x)), 'not-found');

  // ★실물 8.3 — 합성 fixture `longname-folder` 의 짧은 이름 `LONGNA~1` 이 실제로 같은 폴더로 풀리는지(윈도 · 8.3 이 켜진 볼륨만).
  if (WIN) {
    const long = path.join(FX, 't6-longname-folder');
    fs.mkdirSync(path.join(long, 'k'), { recursive: true });
    const short = path.join(FX, 'T6-LON~1');
    if (fs.existsSync(short)) {
      assert.equal(fs.realpathSync.native(short).toLowerCase(), long.toLowerCase(), '8.3 별칭이 다른 폴더로 풀렸다');
      assert.equal(reasonOf(() => validate(short, { cwd: '' })), 'alias-form');
      t.diagnostic('관측: 8.3 실물 별칭 ' + path.basename(short) + ' → ' + path.basename(long) + ' · alias-form 거부');
    } else {
      t.diagnostic('관측: 이 볼륨은 8.3 짧은 이름이 없다 — 실물 별칭 단언 0(합성 문자열 단언만)');
    }
  }

  // ★realpath 첫 마디도 보호 이름과 댄다 — 링크로 풀린 이름(합성 보호 이름 · 진짜 lumi-recover 는 대지 않는다).
  const guarded = path.join(TMP_BASE, path.basename(FX) + '-guard');
  fs.mkdirSync(guarded);
  const jn = path.join(FX, 't6-jn');
  mkLink(guarded, jn);
  const names = [path.basename(guarded)];
  try {
    assert.equal(reasonOf(() => validate(guarded, { cwd: '', protectedNames: names })), 'recover-protected');
    assert.equal(reasonOf(() => validate(jn, { cwd: '', protectedNames: names })), 'recover-protected');
  } finally {
    unlinkLink(jn);
    tmpRm(guarded, { cwd: '' });
  }
});

test('T7 정상 삭제 — CLI 종료 0 · 출력 「지움 1 · 안쪽 링크 0 · 파일 m」 · 대상 없음', () => {
  const target = path.join(FX, 't7');
  const files = ['a.txt', 'b.txt', P.join('sub', 'c.txt'), P.join('sub', 'deeper', 'd.txt')].map((f) => path.join(target, f));
  for (const f of files) write(f, 'x');
  const r = spawnSync(process.execPath, [TOOL, target], { cwd: FX, encoding: 'utf8' });
  assert.equal(r.status, 0, 'stderr=' + r.stderr);
  assert.equal(r.stdout.trim(), formatResult({ cut: 0, kept: 0, removed: 1, links: 0, files: files.length }));
  assert.equal(r.stdout.trim(), '끊음 0 · 대상 보존 0/0 · 지움 1 · 안쪽 링크 0 · 파일 ' + files.length);
  assert.equal(fs.existsSync(target), false);

  const bad = spawnSync(process.execPath, [TOOL], { cwd: FX, encoding: 'utf8' });
  assert.equal(bad.status, 2);
  const gone = spawnSync(process.execPath, [TOOL, target], { cwd: FX, encoding: 'utf8' });
  assert.equal(gone.status, 1);
  assert.ok(gone.stderr.includes('not-found'), gone.stderr);
});

test('T8 보호 이름은 합집합 — protectedNames 로 다른 이름을 보태도 · 빈 배열을 넘겨도 기본 보호(PROTECTED)는 못 뺀다 (0391 N1 · 파일 시스템을 안 만진다)', () => {
  const w = { platform: 'win32', cwd: '' };
  const x = { platform: 'posix', cwd: '' };
  const name = PROTECTED[0];
  const wp = path.win32.resolve('C:/tmp/' + name + '/sub');
  const xp = '/tmp/' + name + '/sub';
  const got = [];
  for (const extra of [['x'], [], ['lumi-other']]) {
    got.push(reasonOf(() => validate(wp, { ...w, protectedNames: extra })));
    got.push(reasonOf(() => validate(xp, { ...x, protectedNames: extra })));
  }
  assert.deepEqual(got, got.map(() => 'recover-protected'));
  // 보탠 이름도 여전히 보호한다(더하기).
  assert.equal(reasonOf(() => validate(path.win32.resolve('C:/tmp/lumi-extra-prot/sub'), { ...w, protectedNames: ['lumi-extra-prot'] })), 'recover-protected');
  assert.equal(reasonOf(() => validate('/tmp/lumi-extra-prot/sub', { ...x, protectedNames: ['lumi-extra-prot'] })), 'recover-protected');
});

test('T9 realpath 첫 마디 비교는 윈도에서 대소문자를 접는다 — 소문자 보호 이름 · 대문자 꼬리 디스크 폴더(lumi- 접두 유지) · 정션 별칭 아래 자식 (0391 N2 · Q12) · posix 는 가린다', (t) => {
  const r = path.basename(FX);
  const prot = r + '-prot';
  // 접두 `lumi-` 는 소문자 그대로 두고 꼬리만 대문자 — 접두 밖 폴더를 만들지 않는다(§8-b 27 · 0392 B1).
  const caseName = 'lumi-' + prot.slice('lumi-'.length).toUpperCase();
  assert.ok(caseName.startsWith('lumi-'), '디스크 이름이 접두 밖: ' + caseName);
  assert.notEqual(caseName, prot, '대소문자가 안 달라졌다');
  assert.equal(caseName.toLowerCase(), prot, '꼬리 말고 다른 것이 달라졌다');
  const caseDisk = path.join(TMP_BASE, caseName);
  const alias = path.join(FX, 't9-alias');
  try {
    fs.mkdirSync(path.join(caseDisk, 'child'), { recursive: true });
    mkLink(caseDisk, alias);
    const target = path.join(alias, 'child');
    const got = reasonOf(() => validate(target, { cwd: '', protectedNames: [prot] }));
    if (WIN) {
      // 글자 첫 마디 = FX 이름(보호 아님) → realpath 첫 마디(대문자 꼬리 디스크 이름)만 보호에 걸린다. fold 가 없으면 PASSED.
      assert.equal(got, 'recover-protected');
    } else {
      // posix 는 대소문자를 가린다 — 접두(소문자)는 통과하고 보호 이름 비교에 닿은 뒤 대소문자가 달라 보호에 안 걸린다.
      assert.equal(got, 'PASSED');
    }
    t.diagnostic('관측: ' + process.platform + ' 사유 = ' + got);
  } finally {
    // 없는 것을 풀려다 던져 원래 실패를 가리지 않는다 — 존재를 확인한 뒤에만.
    let st = null;
    try { st = fs.lstatSync(alias); } catch { st = null; }
    if (st && st.isSymbolicLink()) unlinkLink(alias);
    if (fs.existsSync(caseDisk)) tmpRm(caseDisk, { cwd: '' });
  }
});

// ─── TR(판정 0400 §7-1) — 정션 먼저 끊기 · 가짜 대상만 · 픽스처 = C:/tmp/lumi-tr-<무작위> ───
let TRX = '';
const SENT_SIZES = [11, 222, 3333, 4444, 55555];

/** sentinel 대상 — 파일 5 개(이름 · 크기 고정). */
function mkSentinel(dir) {
  fs.mkdirSync(dir, { recursive: true });
  SENT_SIZES.forEach((n, i) => fs.writeFileSync(path.join(dir, 'f' + (i + 1) + '.bin'), Buffer.alloc(n, 0x41 + i)));
}
/** 지문 — 이름 · 크기 · 첫 바이트(링크 안으로 안 내려간다). */
function fingerprint(dir) {
  return fs.readdirSync(dir).sort().map((n) => {
    const q = path.join(dir, n);
    const s = fs.lstatSync(q);
    return n + ':' + s.size + ':' + (s.isFile() ? fs.readFileSync(q)[0] : 'x');
  }).join(',');
}
const SENT_FP = SENT_SIZES.map((n, i) => 'f' + (i + 1) + '.bin:' + n + ':' + (0x41 + i)).join(',');
/** 정션 든 사본(희생) — 자기 파일 2 + `jn` → target. */
function mkVictim(dir, target) {
  write(path.join(dir, 'own.txt'), 'v');
  write(path.join(dir, 'sub', 'own2.txt'), 'v');
  mkLink(target, path.join(dir, 'jn'));
  assert.equal(fs.lstatSync(path.join(dir, 'jn')).isSymbolicLink(), true, '정션이 링크로 안 잡힌다');
}

before(() => {
  TRX = path.join(TMP_BASE, 'lumi-tr-' + randomBytes(6).toString('hex'));
  assert.ok(TRX.toLowerCase().startsWith(((WIN ? PREFIX.win32 : PREFIX.posix) + 'tr-').toLowerCase()),'TR 픽스처가 lumi-tr- 접두 밖: ' + TRX);
  fs.mkdirSync(TRX);
});

after(() => {
  if (!TRX) return;
  if (fs.existsSync(TRX)) tmpRm(TRX, { cwd: TMP_BASE }); // 이 도구로만 — 안쪽 링크는 도구가 먼저 끊는다
  const base = path.basename(TRX).toLowerCase();
  const left = fs.readdirSync(TMP_BASE).filter((n) => n.toLowerCase().startsWith(base) || n.toLowerCase().startsWith('no' + base));
  console.log('# TR 남은 것 ' + left.length + (left.length ? ' · ' + left.join(' ; ') : ''));
  assert.equal(left.length, 0, 'TR 픽스처가 남았다: ' + left.join(' ; '));
});

test('TR1 sentinel(파일 5) + 정션 든 사본 → CLI 종료 0 · 출력 「끊음 1 · 대상 보존 1/1 · 지움 1 · 안쪽 링크 1 · 파일 2」 · sentinel 무손상 · 사본 없음 (★이 Node 판 rmSync 는 정션을 안 따라가 sentinel 만으로는 끊기 삭제가 안 운다 — 출력 · cut 이 운다)', (t) => {
  const sent = path.join(TRX, 'tr1-sentinel');
  const victim = path.join(TRX, 'tr1-victim');
  mkSentinel(sent);
  assert.equal(fingerprint(sent), SENT_FP);
  mkVictim(victim, sent);
  const r = spawnSync(process.execPath, [TOOL, victim], { cwd: TRX, encoding: 'utf8' });
  assert.equal(r.status, 0, 'stdout=' + r.stdout + ' stderr=' + r.stderr);
  assert.equal(r.stdout.trim(), '끊음 1 · 대상 보존 1/1 · 지움 1 · 안쪽 링크 1 · 파일 2');
  assert.equal(fs.existsSync(victim), false, '사본이 남았다');
  assert.equal(fingerprint(sent), SENT_FP, 'sentinel 이 바뀌었다 — 정션을 따라갔다');
  t.diagnostic('관측: Node ' + process.version + ' ' + process.platform + ' · 끊은 뒤 지움 · sentinel 파일 5 그대로');
});

test('TR2 접두 밖 대상(매달린 정션 → 없는 C:/tmp/nolumi-tr-… · 만들지 않는다) → 링크만 끊고 대상 쪽 쓰기 0 · outside 로 기록', () => {
  const absent = path.join(TMP_BASE, 'no' + path.basename(TRX) + '-absent');
  assert.equal(fs.existsSync(absent), false, '접두 밖 자리가 이미 있다 — 시험이 쓰면 안 되는 자리');
  assert.equal(absent.toLowerCase().startsWith((WIN ? PREFIX.win32 : PREFIX.posix).toLowerCase()), false, '접두 밖이 아니다');
  const victim = path.join(TRX, 'tr2-victim');
  write(path.join(victim, 'own.txt'), 'v');
  mkLink(absent, path.join(victim, 'jn'));
  const r = tmpRm(victim, { cwd: TRX });
  assert.equal(r.cut, 1);
  assert.equal(r.kept, 1);
  assert.equal(r.targets.length, 1);
  assert.equal(r.targets[0].target.toLowerCase(), absent.toLowerCase());
  assert.equal(r.targets[0].outside, true, '접두 밖으로 기록되지 않았다');
  assert.equal(r.targets[0].before, r.targets[0].after);
  assert.equal(fs.existsSync(absent), false, '접두 밖 대상 자리에 무언가 생겼다');
  assert.equal(fs.existsSync(victim), false);
});

test('TR3 끊는 API 는 링크가 아니면 던진다 — unlinkOnly 를 진짜 폴더(sentinel)에 대면 던지고 폴더 무손상 · cutLink 도 link-unlink-failed (훑기↔끊기 사이 링크가 폴더로 바뀌어도 안을 안 지운다 · 측정 f/h)', () => {
  const sent = path.join(TRX, 'tr3-sentinel');
  mkSentinel(sent);
  assert.equal(typeof TRM.unlinkOnly, 'function', 'unlinkOnly 가 없다');
  assert.equal(typeof TRM.cutLink, 'function', 'cutLink 가 없다');
  assert.throws(() => TRM.unlinkOnly(sent), (e) => /^(EPERM|EISDIR)$/.test(e.code), '끊는 API 가 진짜 폴더에서 안 던졌다');
  assert.equal(fingerprint(sent), SENT_FP, '끊는 API 가 진짜 폴더 안을 지웠다');
  assert.equal(reasonOf(() => TRM.cutLink(sent)), 'link-unlink-failed');
  assert.equal(fingerprint(sent), SENT_FP);
});

test('TR4 끊는 동안 대상 파일 수가 바뀌면(주입 · 따라가는 API 흉내) → link-target-changed · 지우지 않는다', () => {
  const sent = path.join(TRX, 'tr4-sentinel');
  const victim = path.join(TRX, 'tr4-victim');
  mkSentinel(sent);
  mkVictim(victim, sent);
  const unlinkLink = (p) => { fs.unlinkSync(p); fs.unlinkSync(path.join(sent, 'f1.bin')); };
  assert.equal(reasonOf(() => tmpRm(victim, { cwd: TRX, unlinkLink })), 'link-target-changed');
  assert.equal(fs.existsSync(path.join(victim, 'own.txt')), true, '어긋났는데 지웠다');
  assert.equal(fs.readdirSync(sent).length, 4, '주입이 안 돌았다(시험 자체가 무작동)');
});

test('TR5 끊는 API 가 조용히 아무것도 안 하면(주입) → link-remains · 지우지 않는다 · sentinel 무손상', () => {
  const sent = path.join(TRX, 'tr5-sentinel');
  const victim = path.join(TRX, 'tr5-victim');
  mkSentinel(sent);
  mkVictim(victim, sent);
  let calls = 0;
  const unlinkLink = () => { calls++; };
  assert.equal(reasonOf(() => tmpRm(victim, { cwd: TRX, unlinkLink })), 'link-remains');
  assert.equal(calls, 1, '주입한 끊기가 안 불렸다');
  assert.equal(fs.lstatSync(path.join(victim, 'jn')).isSymbolicLink(), true);
  assert.equal(fingerprint(sent), SENT_FP);
});

test('TR6 끊은 뒤 새 링크가 생기면(주입 · 경합 흉내) → 링크 0 재확인이 link-remains · 지우지 않는다 · sentinel 무손상', () => {
  const sent = path.join(TRX, 'tr6-sentinel');
  const victim = path.join(TRX, 'tr6-victim');
  mkSentinel(sent);
  mkVictim(victim, sent);
  const planted = path.join(victim, 'sub', 'planted');
  const unlinkLink = (p) => { fs.unlinkSync(p); if (!fs.existsSync(planted)) mkLink(sent, planted); };
  assert.equal(reasonOf(() => tmpRm(victim, { cwd: TRX, unlinkLink })), 'link-remains');
  assert.equal(fs.lstatSync(planted).isSymbolicLink(), true, '주입이 안 돌았다');
  assert.equal(fs.existsSync(path.join(victim, 'own.txt')), true, '재확인 없이 지웠다');
  assert.equal(fingerprint(sent), SENT_FP);
});
