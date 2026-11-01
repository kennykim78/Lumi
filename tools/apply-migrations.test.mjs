/**
 * (183) 덤프 백업 · 비번 인자 제거 잠금 — `sql/apply-migrations.sh` + `tools/deploy.sh` 의 덤프 대상 줄.
 *   (설계 정본 = 판정 0378 §5 표 · 구현 행 = 판정 0389 §2-2 B183)
 *
 * 잠그는 것(칸 하나 = 시험 하나 · 이름 머리 = 칸 기호):
 *   ⓢ 문법   — 두 스크립트가 `sh -n` · `dash -n`(있으면) 통과 · bash 전용 꼴 0.
 *   ⓐ 정적   — 러너 본문에 `-p` 큰따옴표 · `-p` 달러 · `--password` 0 · mysqldump · mysql 을 부르는 줄마다 첫 옵션이
 *              `--defaults-extra-file=` · 실행에서도 두 가짜 명령이 받은 첫 인자가 그것.
 *   ⓑ 순서   — 가짜 명령 호출 기록에서 mysqldump 가 mysql 보다 먼저 · 덤프 옵션 넷 · 대상 표 = 인자 그대로.
 *   ⓒ 덤프 실패 — 가짜 mysqldump exit 1 · 또는 0 바이트 → mysql 호출 0 · exit ≠ 0.
 *   ⓓ 표 수 ≠ 인자 수(덤프에 표 하나 빠짐 · 인자 0) → mysql 호출 0 · exit ≠ 0.
 *   ⓔ 옵션 파일 — 실행 중 모드 600(두 명령 다 같은 파일) · 끝난 뒤 없음(정상 · 덤프 실패 둘 다 = trap).
 *   ⓕ 비번 — 가짜 명령이 받은 argv 전체 · 러너 stdout/stderr 에 config 픽스처 비번 글자 0 · 그 비번은 옵션 파일에는 있다.
 *   ⓖ 보존 — 같은 HOME 에서 8 번 돌리면 7 개만 남고 가장 옛 것(첫 판)이 지워진다 · 폴더 700 · 파일 600 · 이름 꼴.
 *   ⓗ 인자 넘김 — deploy.sh 의 덤프 대상 줄이 린트 모듈(lintRoot().ys)에서 목록을 꺼내고 · 그 줄을 실제로 돌린 출력 =
 *              린트의 연아 집합 · SSH 러너 줄이 그 변수와 LUMI_BACKUP_REV 를 넘김 · 코드 줄에 표 이름 글자 0(손 목록 0).
 *
 * 대상 주입(이 회차는 제안 파일 · 복사 뒤엔 기본값 = 저장소 파일):
 *   LUMI_B183_APPLY  = 러너 경로(기본 `sql/apply-migrations.sh`) · LUMI_B183_DEPLOY = 배포 스크립트 경로(기본 `tools/deploy.sh`).
 *   상대 경로는 저장소 루트 기준. 대상 위치는 아래 두 상수(`DEFAULT_APPLY` · `DEFAULT_DEPLOY`)가 정본이다.
 *
 * 관측 범위: 임시 폴더에 서버 배치(`$HOME/www/lumi/sql/…` · `$HOME/lumi_config/config.local.php`)를 흉내 내고,
 *   가짜 `mysql` · `mysqldump` · `gzip` · `date` 를 PATH 맨 앞에 둔 채 러너를 `sh`(그리고 `dash`)로 실제로 돌린다.
 *   가짜 명령은 자기 argv · 옵션 파일 모드 · 그 파일에 비번이 있는지만 기록한다.
 * ⚠️안 보는 것:
 *   · 실제 MySQL/MariaDB — 옵션 파일 파서(따옴표 · 백슬래시 해석) · 덤프 내용 · 복원 가능성(선택 행 R183 몫).
 *   · 서버 — Cafe24 셸 · 명령 존재(`command -v mysqldump` 는 배포 K4 체크 줄) · 공유 계정 PROCESS · LOCK 권한 · 디스크.
 *   · 진짜 파일 권한 — Windows Git Bash 는 모드를 흉내 낸다(`stat` 이 600 을 말해도 NTFS ACL 이 그렇다는 뜻은 아니다).
 *   · ps 노출 그 자체 — 가짜 넷의 argv 로 대신 잰다. 가짜가 아닌 외부 명령(외부 printf · echo 바이너리)에 비번을 실으면 못 본다.
 *   · 시그널(HUP · INT · TERM) 중단 때의 trap · 동시에 두 배포가 도는 판 · 같은 초 두 번(이름 충돌은 러너가 exit 3 으로 막는다).
 *   · deploy.sh 의 SSH · tar · 스모크 길(실행 안 함 — ⓗ 는 덤프 대상 줄과 러너 호출 줄만 본다).
 * 환경: sh 가 PATH 에 있어야 한다 — 없으면 건너뛰지 않고 실패한다. dash 는 있으면 같이 돈다(없으면 진단 한 줄).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync, existsSync, copyFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, delimiter } from 'node:path';
import { lintRoot } from './sql-shared-db-lint.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const NL = String.fromCharCode(10);
const DQ = String.fromCharCode(34);

/** ★대상 위치의 정본(한 상수) — 환경 변수로 갈아 끼운다(HEAD 대조 · 제안 파일 · 뮤턴트 사본). */
export const DEFAULT_APPLY = 'sql/apply-migrations.sh';
export const DEFAULT_DEPLOY = 'tools/deploy.sh';
const APPLY = resolve(ROOT, process.env.LUMI_B183_APPLY || DEFAULT_APPLY);
const DEPLOY = resolve(ROOT, process.env.LUMI_B183_DEPLOY || DEFAULT_DEPLOY);

const PW = 'Fx7pw_B183_S3CRET_q9';     // config 픽스처 비번 — argv · 출력 어디에도 나오면 안 된다
const DB = 'fx_b183_db';
const USER = 'fx_b183_user';
const REV = 'abc1234';
const TABLES = ['lumi_shares', 'rooms', 'members'];
const DUMP_OPTS = ['--single-transaction', '--skip-lock-tables', '--no-tablespaces', '--default-character-set=utf8mb4'];

function findOnPath(names) {
  for (const d of (process.env.PATH || '').split(delimiter)) {
    for (const nm of names) if (d && existsSync(join(d, nm))) return join(d, nm);
  }
  return null;
}
const SH = findOnPath(['sh.exe', 'sh']);
const DASH = findOnPath(['dash.exe', 'dash']);
function shells() {
  if (!SH) throw new Error('sh 를 PATH 에서 못 찾았다(건너뛰지 않는다)');
  return DASH ? [['sh', SH], ['dash', DASH]] : [['sh', SH]];
}

// ── 가짜 명령(POSIX sh · 줄 끝 LF) ─────────────────────────────────────
const LOG_ARGS = [
  'L="$FAKE_LOG"',
  '{ printf ' + "'CALL %s\\n'" + ' "$FAKE_NAME"; for a in "$@"; do printf ' + "'ARG %s\\n'" + ' "$a"; done; printf ' + "'FIRST %s\\n'" + ' "${1:-}"; } >> "$L"',
];
const OPT_PROBE = [
  'opt=""',
  'for a in "$@"; do case "$a" in --defaults-extra-file=*) opt="${a#--defaults-extra-file=}" ;; esac; done',
  'if [ -n "$opt" ]; then',
  '  if [ -f "$opt" ]; then',
  '    printf ' + "'OPTMODE %s\\n'" + ' "$(stat -c %a "$opt")" >> "$L"',
  '    if grep -qF -- "$FAKE_PW" "$opt"; then echo "OPTPW yes" >> "$L"; else echo "OPTPW no" >> "$L"; fi',
  '    if command -v cygpath >/dev/null 2>&1; then p=$(cygpath -m "$opt"); else p="$opt"; fi',
  '    printf ' + "'OPTPATH %s\\n'" + ' "$p" >> "$L"',
  '  else echo "OPTMODE missing" >> "$L"; fi',
  'fi',
];
const FAKES = {
  mysqldump: [
    ...OPT_PROBE,
    'mode="${FAKE_DUMP_MODE:-ok}"',
    'case "$mode" in fail) echo "fake mysqldump: fail" >&2; exit 1 ;; empty) exit 0 ;; esac',
    'db=""; n=0',
    'for a in "$@"; do',
    '  case "$a" in --*) continue ;; esac',
    '  if [ -z "$db" ]; then db="$a"; continue; fi',
    '  n=$((n + 1))',
    '  if [ "$mode" = short ] && [ "$n" -eq 1 ]; then continue; fi',
    '  printf ' + "'CREATE TABLE `%s` (\\n  `id` int\\n);\\n'" + ' "$a"',
    'done',
    'printf ' + "'%s\\n'" + ' "-- fake dump of $db"',
  ],
  mysql: [
    ...OPT_PROBE,
    'printf ' + "'STDIN %s\\n'" + ' "$(cat | wc -c | tr -d " ")" >> "$L"',
    'bk="$HOME/lumi_backup"',
    'if [ -d "$bk" ]; then',
    '  printf ' + "'BKMODE %s\\n'" + ' "$(stat -c %a "$bk")" >> "$L"',
    '  for f in "$bk"/*.sql.gz; do [ -e "$f" ] && printf ' + "'GZMODE %s %s\\n'" + ' "${f##*/}" "$(stat -c %a "$f")" >> "$L"; done',
    'fi',
    'exit 0',
  ],
  gzip: [
    'if [ "${1:-}" = "-c" ]; then shift; cat "$@"; exit $?; fi',
    'for f in "$@"; do cat "$f" > "$f.gz" && rm -f "$f"; done',
  ],
  date: [
    'n=$(cat "$FAKE_DATE_FILE" 2>/dev/null || echo 0)',
    'n=$((n + 1))',
    'echo "$n" > "$FAKE_DATE_FILE"',
    'printf ' + "'20261101T0000%02dZ\\n'" + ' "$n"',
  ],
};

function makeFakeBin(base) {
  const bin = join(base, 'fakebin');
  mkdirSync(bin, { recursive: true });
  for (const [name, body] of Object.entries(FAKES)) {
    const head = ['#!/bin/sh', 'FAKE_NAME=' + name, ...LOG_ARGS];
    const p = join(bin, name);
    writeFileSync(p, [...head, ...body].join(NL) + NL);
    chmodSync(p, 0o755);
  }
  return bin;
}

/** 서버 배치를 흉내 낸 임시 HOME — 러너는 `$HOME/www/lumi/sql/` 에 놓인다. */
function makeHome(base) {
  const home = join(base, 'home');
  mkdirSync(join(home, 'www', 'lumi', 'sql'), { recursive: true });
  mkdirSync(join(home, 'lumi_config'), { recursive: true });
  copyFileSync(APPLY, join(home, 'www', 'lumi', 'sql', 'apply-migrations.sh'));
  writeFileSync(join(home, 'www', 'lumi', 'sql', 'migrate.sql'), 'ALTER TABLE rooms ADD COLUMN IF NOT EXISTS b183_fx INT NULL;' + NL);
  writeFileSync(join(home, 'lumi_config', 'config.local.php'), [
    '<?php',
    'return [',
    "  'db' => [",
    "    'host' => 'localhost',",
    "    'dbname' => '" + DB + "',",
    "    'user' => '" + USER + "',",
    "    'pass' => '" + PW + "',",
    '  ],',
    '];',
  ].join(NL) + NL);
  return home;
}

function fixture() {
  if (!existsSync(APPLY)) throw new Error('대상 러너가 없다: ' + APPLY + '(LUMI_B183_APPLY 확인)');
  const base = mkdtempSync(join(tmpdir(), 'b183-'));
  return { base, bin: makeFakeBin(base), home: makeHome(base), log: join(base, 'calls.log'), dateFile: join(base, 'date.n') };
}

/** 러너를 한 판 돌린다. cwd = HOME · 인자 = 서버와 같은 상대 경로(`www/lumi/sql/apply-migrations.sh`). */
function run(fx, shellPath, { args = TABLES, mode = 'ok', rev = REV } = {}) {
  const env = {
    ...process.env,
    PATH: fx.bin + delimiter + (process.env.PATH || ''),
    HOME: fx.home.replace(/\\/g, '/'),
    FAKE_LOG: fx.log.replace(/\\/g, '/'),
    FAKE_PW: PW,
    FAKE_DUMP_MODE: mode,
    FAKE_DATE_FILE: fx.dateFile.replace(/\\/g, '/'),
    LUMI_BACKUP_REV: rev,
  };
  const r = spawnSync(shellPath, ['www/lumi/sql/apply-migrations.sh', ...args], { cwd: fx.home, env, encoding: 'utf8', timeout: 60000 });
  if (r.error) throw new Error('셸을 못 돌렸다: ' + r.error.message);
  return r;
}

/** 호출 기록 → [{name, args, first, optmode[], optpw[], optpath[], bkmode, gz[]}] */
function calls(fx) {
  if (!existsSync(fx.log)) return [];
  const out = [];
  for (const ln of readFileSync(fx.log, 'utf8').split(NL)) {
    if (!ln) continue;
    const sp = ln.indexOf(' ');
    const k = sp < 0 ? ln : ln.slice(0, sp);
    const v = sp < 0 ? '' : ln.slice(sp + 1);
    if (k === 'CALL') { out.push({ name: v, args: [], first: null, optmode: [], optpw: [], optpath: [], bkmode: null, gz: [], stdin: null }); continue; }
    const c = out[out.length - 1];
    if (!c) throw new Error('호출 기록 첫 줄이 CALL 이 아니다: ' + ln);
    if (k === 'ARG') c.args.push(v);
    else if (k === 'FIRST') c.first = v;
    else if (k === 'OPTMODE') c.optmode.push(v);
    else if (k === 'OPTPW') c.optpw.push(v);
    else if (k === 'OPTPATH') c.optpath.push(v);
    else if (k === 'BKMODE') c.bkmode = v;
    else if (k === 'GZMODE') c.gz.push(v);
    else if (k === 'STDIN') c.stdin = v;
    else throw new Error('호출 기록에 모르는 줄: ' + ln);   // 모르면 터진다
  }
  return out;
}
const named = (cs, n) => cs.filter((c) => c.name === n);
const dump = (r, cs) => 'exit ' + r.status + NL + 'stdout: ' + r.stdout + NL + 'stderr: ' + r.stderr + NL + 'calls: ' + JSON.stringify(cs.map((c) => [c.name, c.args.length]));
const backupDir = (fx) => join(fx.home, 'lumi_backup');
const backups = (fx) => (existsSync(backupDir(fx)) ? readdirSync(backupDir(fx)).filter((f) => f.endsWith('.sql.gz')).sort() : []);

/** 셸마다 새 fixture 로 fn 을 돈다 · 끝나면 지운다. */
function eachShell(fn) {
  for (const [label, sh] of shells()) {
    const fx = fixture();
    try { fn(fx, sh, label); } finally { rmSync(fx.base, { recursive: true, force: true }); }
  }
}

/** 주석 줄을 뺀 코드 줄 — 「말하는 줄」 을 「하는 줄」 로 세지 않는다. */
const codeLines = (src) => src.split(NL).filter((l) => !/^\s*#/.test(l));

// ══════════════════════════════════════════════════════════════════════
test('B183ⓢ 문법 — 러너 · 배포 스크립트가 sh -n · dash -n 통과 · bash 전용 꼴 0', (t) => {
  // [꼴, 이름, 잡아야 할 표본, 안 잡아야 할 POSIX 표본] — 표본 대조가 이 스캐너의 뮤테이션 잠금이다
  //   (첫 판이 `[[:space:]]` 를 `[[` 로 · `${X:-}` 를 부분 문자열로 잘못 잡았다 — 문자열을 구조로 읽는 자의 전형).
  const BASHISMS = [
    [/(^|[\s;&|(])\[\[\s/, '[[', 'if [[ -n "$x" ]]; then', "sed -n 's/[[:space:]]//'"],
    [/(^|\s)function\s+\w+/, 'function', 'function f {', 'f() {'],
    [/\$'/, "$'…'", "IFS=$'\\n'", "printf '%s' \"$x\""],
    [/<<</, '<<<', 'grep x <<< "$v"', 'cat <<EOF'],
    [/<\(/, '<(…)', 'diff <(a) <(b)', 'x=$(a)'],
    [/\$\{[A-Za-z_][A-Za-z0-9_]*:[0-9]/, '${v:n}', 'y=${v:2}', 'y="${V:-}"'],
    [/^\s*[A-Za-z_][A-Za-z0-9_]*=\(/, 'a=(…)', 'a=(1 2)', 'a=$(b)'],
    [/(^|[\s;&|])(source|local|declare|typeset)\s/, 'source/local/declare', '  local x=1', 'locale=ko; . ./env.sh'],
    [/pipefail/, 'pipefail', 'set -o pipefail', 'set -eu'],
    [/\[\s[^\]]*\s==\s/, '[ == ]', 'if [ "$a" == b ]; then', 'if [ "$a" = b ]; then'],
    [/&>/, '&>', 'cmd &> f', 'cmd > f 2>&1'],
    [/\$RANDOM|\$\{?BASH|\$\{?PIPESTATUS/, '$BASH…', 'echo $RANDOM', 'echo $HOME'],
  ];
  for (const [re, nm, bad, good] of BASHISMS) {
    assert.ok(re.test(bad), '스캐너 ' + nm + ' 이 bash 표본을 못 잡는다: ' + bad);
    assert.ok(!re.test(good), '스캐너 ' + nm + ' 이 POSIX 표본을 잡는다: ' + good);
  }
  for (const f of [APPLY, DEPLOY]) {
    assert.ok(existsSync(f), '대상이 없다: ' + f);
    for (const [label, sh] of shells()) {
      const r = spawnSync(sh, ['-n', f], { encoding: 'utf8' });
      assert.equal(r.status, 0, label + ' -n ' + f + ' 실패: ' + r.stderr);
    }
    const hits = [];
    for (const l of codeLines(readFileSync(f, 'utf8'))) for (const [re, nm] of BASHISMS) if (re.test(l)) hits.push(nm + ' ← ' + l.trim());
    assert.deepEqual(hits, [], 'bash 전용 꼴: ' + f);
  }
  t.diagnostic('돈 셸: ' + shells().map(([l, p]) => l + '=' + p).join(' · ') + (DASH ? '' : ' (dash 가 PATH 에 없다 — sh 한 판만 봤다)'));
});

test('B183ⓐ 정적 — 비번 인자 꼴 0 · mysqldump · mysql 둘 다 첫 옵션 --defaults-extra-file', () => {
  const src = readFileSync(APPLY, 'utf8');
  for (const needle of ['-p' + DQ, '-p$', '--password']) {
    assert.ok(!src.includes(needle), '러너에 「' + needle + '」 가 있다(비번이 명령 인자로 실린다)');
  }
  const inv = { mysqldump: [], mysql: [] };
  for (const l of codeLines(src)) {
    const m = l.match(/^\s*(?:if\s+!\s+)?(mysqldump|mysql)\s+(\S+)/);
    if (m) inv[m[1]].push(m[2]);
  }
  for (const n of ['mysqldump', 'mysql']) {
    assert.ok(inv[n].length >= 1, n + ' 을 부르는 코드 줄이 0 이다');
    for (const first of inv[n]) assert.match(first, /^--defaults-extra-file=/, n + ' 첫 옵션이 --defaults-extra-file 이 아니다: ' + first);
  }
  eachShell((fx, sh, label) => {
    const r = run(fx, sh);
    const cs = calls(fx);
    for (const n of ['mysqldump', 'mysql']) {
      assert.ok(named(cs, n).length >= 1, label + ': ' + n + ' 호출 0' + NL + dump(r, cs));
      for (const c of named(cs, n)) assert.match(c.first || '', /^--defaults-extra-file=/, label + ': ' + n + ' 가 받은 첫 인자: ' + c.first);
    }
  });
});

test('B183ⓑ 순서 — mysqldump 가 mysql 보다 먼저 · 덤프 옵션 넷 · 대상 = 인자 그대로', () => {
  eachShell((fx, sh, label) => {
    const r = run(fx, sh);
    const cs = calls(fx);
    assert.equal(r.status, 0, label + ': 정상 판이 exit 0 이 아니다' + NL + dump(r, cs));
    const iDump = cs.findIndex((c) => c.name === 'mysqldump');
    const iMy = cs.findIndex((c) => c.name === 'mysql');
    assert.ok(iDump >= 0, label + ': mysqldump 호출 0' + NL + dump(r, cs));
    assert.ok(iMy >= 0, label + ': mysql 호출 0' + NL + dump(r, cs));
    assert.ok(iDump < iMy, label + ': mysql(' + iMy + ')이 mysqldump(' + iDump + ')보다 먼저' + NL + dump(r, cs));
    assert.equal(named(cs, 'mysqldump').length, 1, label + ': mysqldump 호출 수');
    assert.equal(named(cs, 'mysql').length, 1, label + ': mysql 호출 수');
    const d = named(cs, 'mysqldump')[0].args;
    for (const o of DUMP_OPTS) assert.ok(d.includes(o), label + ': 덤프 옵션 없음 ' + o + ' · ' + JSON.stringify(d));
    assert.deepEqual(d.filter((a) => !a.startsWith('--')), [DB, ...TABLES], label + ': 덤프 대상(DB · 표)이 인자와 다르다');
    assert.ok(Number(named(cs, 'mysql')[0].stdin) > 0, label + ': mysql 이 migrate.sql 을 stdin 으로 못 받았다');
    assert.equal(backups(fx).length, 1, label + ': 백업 파일 수');
  });
});

test('B183ⓒ 덤프 실패(exit 1 · 0 바이트) → mysql 호출 0 · exit ≠ 0', () => {
  for (const mode of ['fail', 'empty']) {
    eachShell((fx, sh, label) => {
      const r = run(fx, sh, { mode });
      const cs = calls(fx);
      assert.notEqual(r.status, 0, label + '/' + mode + ': 덤프가 실패했는데 exit 0' + NL + dump(r, cs));
      assert.equal(named(cs, 'mysql').length, 0, label + '/' + mode + ': 덤프가 실패했는데 mysql(migrate)을 불렀다' + NL + dump(r, cs));
      assert.ok(named(cs, 'mysqldump').length >= 1, label + '/' + mode + ': mysqldump 를 안 불렀다(실패 갈래를 못 밟았다)' + NL + dump(r, cs));
      assert.deepEqual(backups(fx), [], label + '/' + mode + ': 실패 판에 백업 파일이 남았다');
    });
  }
});

test('B183ⓓ 표 수 ≠ 인자 수(덤프에 하나 빠짐 · 인자 0) → mysql 호출 0 · exit ≠ 0', () => {
  eachShell((fx, sh, label) => {
    const r = run(fx, sh, { mode: 'short' });
    const cs = calls(fx);
    assert.notEqual(r.status, 0, label + '/short: 표 수가 틀렸는데 exit 0' + NL + dump(r, cs));
    assert.equal(named(cs, 'mysql').length, 0, label + '/short: 표 수가 틀렸는데 migrate' + NL + dump(r, cs));
    assert.ok(named(cs, 'mysqldump').length >= 1, label + '/short: mysqldump 를 안 불렀다' + NL + dump(r, cs));
  });
  eachShell((fx, sh, label) => {
    const r = run(fx, sh, { args: [] });
    const cs = calls(fx);
    assert.notEqual(r.status, 0, label + '/인자0: 대상 0 인데 exit 0' + NL + dump(r, cs));
    assert.equal(named(cs, 'mysql').length, 0, label + '/인자0: 대상 0 인데 migrate' + NL + dump(r, cs));
  });
});

test('B183ⓔ 옵션 파일 — 실행 중 600 · 두 명령 같은 파일 · 끝난 뒤 없음(정상 · 실패 둘 다 trap)', () => {
  eachShell((fx, sh, label) => {
    const r = run(fx, sh);
    const cs = calls(fx);
    const both = [...named(cs, 'mysqldump'), ...named(cs, 'mysql')];
    assert.equal(both.length, 2, label + ': 두 명령 호출 수' + NL + dump(r, cs));
    for (const c of both) {
      assert.deepEqual(c.optmode, ['600'], label + ': ' + c.name + ' 이 본 옵션 파일 모드' + NL + dump(r, cs));
    }
    const paths = new Set(both.flatMap((c) => c.optpath));
    assert.equal(paths.size, 1, label + ': 옵션 파일이 하나가 아니다: ' + JSON.stringify([...paths]));
    const p = [...paths][0];
    assert.ok(!existsSync(p), label + ': 정상 판 뒤 옵션 파일이 남았다: ' + p);
    const left = existsSync(backupDir(fx)) ? readdirSync(backupDir(fx)).filter((f) => !f.endsWith('.sql.gz')) : [];
    assert.deepEqual(left, [], label + ': 백업 폴더에 임시 파일이 남았다');
  });
  eachShell((fx, sh, label) => {
    const r = run(fx, sh, { mode: 'fail' });
    const cs = calls(fx);
    const d = named(cs, 'mysqldump');
    assert.equal(d.length, 1, label + '/fail: mysqldump 호출 수' + NL + dump(r, cs));
    assert.deepEqual(d[0].optmode, ['600'], label + '/fail: 옵션 파일 모드');
    assert.equal(d[0].optpath.length, 1, label + '/fail: 옵션 파일 경로 기록 수');
    assert.ok(!existsSync(d[0].optpath[0]), label + '/fail: 실패 판 뒤 옵션 파일이 남았다: ' + d[0].optpath[0]);
    const left = existsSync(backupDir(fx)) ? readdirSync(backupDir(fx)) : [];
    assert.deepEqual(left, [], label + '/fail: 실패 판 뒤 백업 폴더에 무언가 남았다');
  });
});

test('B183ⓕ 비번 — 가짜 명령 argv 전체 · 러너 출력에 비번 0 · 옵션 파일에는 있다', () => {
  for (const mode of ['ok', 'fail']) {
    eachShell((fx, sh, label) => {
      const r = run(fx, sh, { mode });
      const cs = calls(fx);
      assert.ok(cs.length >= 1, label + '/' + mode + ': 가짜 명령 호출 0(관측 0 — 공허한 통과 금지)' + NL + dump(r, cs));
      const argv = cs.flatMap((c) => c.args.map((a) => c.name + ' ' + a));
      const leak = argv.filter((a) => a.includes(PW));
      assert.deepEqual(leak, [], label + '/' + mode + ': argv 에 비번이 실렸다');
      assert.ok(!(r.stdout + r.stderr).includes(PW), label + '/' + mode + ': 러너 출력에 비번이 나왔다');
      for (const c of [...named(cs, 'mysqldump'), ...named(cs, 'mysql')]) {
        assert.deepEqual(c.optpw, ['yes'], label + '/' + mode + ': ' + c.name + ' 의 옵션 파일에 비번이 없다(비번이 아예 안 넘어감)');
      }
    });
  }
});

test('B183ⓖ 보존 7 — 8 번째 실행이 가장 옛 것을 지운다 · 폴더 700 · 파일 600 · 이름 꼴', () => {
  eachShell((fx, sh, label) => {
    const seen = [];
    for (let k = 1; k <= 8; k++) {
      const r = run(fx, sh);
      assert.equal(r.status, 0, label + ': ' + k + ' 번째 판 exit' + NL + dump(r, calls(fx)));
      const now = backups(fx);
      seen.push(now);
      assert.equal(now.length, Math.min(k, 7), label + ': ' + k + ' 번째 판 뒤 백업 수 · ' + JSON.stringify(now));
    }
    const first = seen[0][0];
    const last = seen[7];
    assert.ok(!last.includes(first), label + ': 가장 옛 것(' + first + ')이 안 지워졌다');
    assert.deepEqual(last, seen[6].slice(1).concat(last.filter((f) => !seen[6].includes(f))), label + ': 지워진 것이 가장 옛 것 하나가 아니다');
    for (const f of last) assert.match(f, /^[0-9]{8}T[0-9]{6}Z-abc1234\.sql\.gz$/, label + ': 이름 꼴');
    const lastMy = named(calls(fx), 'mysql').pop();
    assert.equal(lastMy.bkmode, '700', label + ': 백업 폴더 모드');
    assert.equal(lastMy.gz.length, 7, label + ': 모드를 본 백업 수');
    for (const g of lastMy.gz) assert.match(g, / 600$/, label + ': 백업 파일 모드 ' + g);
  });
});

test('B183ⓗ 인자 넘김 — deploy.sh 덤프 대상 = 린트 연아 집합(실행 대조) · 러너에 넘김 · 손 목록 0', () => {
  const src = readFileSync(DEPLOY, 'utf8');
  const code = codeLines(src);
  const tl = code.filter((l) => /^TABLES=\$\(/.test(l));
  assert.equal(tl.length, 1, '덤프 대상 줄(TABLES=$(…))이 정확히 하나가 아니다: ' + tl.length);
  assert.ok(tl[0].includes('sql-shared-db-lint.mjs') && tl[0].includes('lintRoot'), '덤프 대상 줄이 린트 모듈에서 안 꺼낸다: ' + tl[0]);
  const inner = tl[0].replace(/^TABLES=\$\(/, '').replace(/\)\s*$/, '');
  const r = spawnSync(SH || 'sh', ['-c', inner], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
  assert.equal(r.status, 0, '덤프 대상 줄 실행 실패: ' + r.stderr);
  const ys = [...lintRoot(ROOT).ys].sort();
  assert.ok(ys.length > 0, '린트 연아 집합 0 — 대조가 공허하다');
  assert.deepEqual(r.stdout.trim().split(/\s+/), ys, '덤프 대상 줄 출력 ≠ 린트 연아 집합');
  const runner = code.filter((l) => l.includes('apply-migrations.sh') && l.includes('$SSH'));
  assert.equal(runner.length, 1, 'SSH 러너 호출 줄이 정확히 하나가 아니다: ' + runner.length);
  assert.ok(/\$TABLES\b/.test(runner[0]), '러너 호출 줄이 $TABLES 를 안 넘긴다: ' + runner[0]);
  assert.ok(/LUMI_BACKUP_REV=/.test(runner[0]), '러너 호출 줄이 LUMI_BACKUP_REV 를 안 넘긴다: ' + runner[0]);
  const hand = [];
  for (const l of code) for (const n of ys) if (new RegExp('(^|[^A-Za-z0-9_])' + n + '([^A-Za-z0-9_]|$)').test(l)) hand.push(n + ' ← ' + l.trim());
  assert.deepEqual(hand, [], '배포 스크립트 코드 줄에 표 이름 글자(손 목록)');
});

// ══════════════════════════════════════════════════════════════════════
// 0390 BT — 막는 줄 셋의 잠금(N1 docroot · N2 표 이름 꼴 · N3 옵션 파일 이스케이프).
//   ⚠️안 보는 것: N3 은 가짜 mysqldump 가 받은 옵션 파일의 바이트까지다 — 실 MySQL 파서가 그 줄을 어떻게 읽는지는 안 본다(탐침 몫).
//   경로는 전부 join/tmpdir 로 만든다(코드 문자열에 백슬래시 경로 0 — 탭 사고).
const BS = String.fromCharCode(92);

/** run 과 같되 HOME 을 갈아 끼울 수 있다(기존 run 은 손대지 않는다). */
function runAt(fx, shellPath, { args = TABLES, home = fx.home } = {}) {
  const env = {
    ...process.env,
    PATH: fx.bin + delimiter + (process.env.PATH || ''),
    HOME: home.replace(/\\/g, '/'),
    FAKE_LOG: fx.log.replace(/\\/g, '/'),
    FAKE_PW: PW,
    FAKE_DUMP_MODE: 'ok',
    FAKE_DATE_FILE: fx.dateFile.replace(/\\/g, '/'),
    LUMI_BACKUP_REV: REV,
  };
  const r = spawnSync(shellPath, ['www/lumi/sql/apply-migrations.sh', ...args], { cwd: fx.home, env, encoding: 'utf8', timeout: 60000 });
  if (r.error) throw new Error('셸을 못 돌렸다: ' + r.error.message);
  return r;
}

test('B183 N1 docroot 거부 — 백업 폴더가 docroot 안이면 exit 1 · 「docroot」 · 명령 호출 0 · 폴더 안 생김', () => {
  eachShell((fx, sh, label) => {
    const webroot = join(fx.home, 'www');                 // lumi 루트의 부모 = docroot
    const r = runAt(fx, sh, { home: webroot });           // HOME 이 docroot → $HOME/lumi_backup 이 docroot 안
    const cs = calls(fx);
    assert.equal(r.status, 1, label + ': docroot 안 백업인데 exit 1 이 아니다' + NL + dump(r, cs));
    assert.ok(r.stderr.includes('docroot'), label + ': stderr 에 「docroot」 가 없다: ' + r.stderr);
    assert.equal(cs.length, 0, label + ': 가짜 명령을 불렀다' + NL + dump(r, cs));
    assert.ok(!existsSync(join(webroot, 'lumi_backup')), label + ': docroot 안에 lumi_backup 이 생겼다');
    assert.ok(!existsSync(join(fx.home, 'lumi_backup')), label + ': HOME 밖에도 lumi_backup 이 생겼다(엉뚱한 판)');
  });
});

test('B183 N2 표 이름 꼴 — 이름 꼴이 아닌 인자 넷은 각각 exit 1 · 명령 호출 0', () => {
  const bad = ['rooms;x', 'a b', '', 'ro$oms'];
  assert.equal(bad.length, 4);
  for (const arg of bad) {
    eachShell((fx, sh, label) => {
      const r = runAt(fx, sh, { args: [arg] });
      const cs = calls(fx);
      assert.equal(r.status, 1, label + ' 「' + arg + '」: exit 1 이 아니다' + NL + dump(r, cs));
      assert.ok(r.stderr.includes('표 이름 꼴'), label + ' 「' + arg + '」: 거부 메시지가 이름 꼴 검사 것이 아니다: ' + r.stderr);
      assert.equal(cs.length, 0, label + ' 「' + arg + '」: 가짜 명령을 불렀다' + NL + dump(r, cs));
      assert.deepEqual(backups(fx), [], label + ' 「' + arg + '」: 백업이 남았다');
    });
  }
});

test('B183 N3 옵션 파일 이스케이프 — 비번 a"b\\c#d e → password="a\\"b\\\\c#d e" (바이트) · argv 에 비번 글자 0', () => {
  const pw = 'a' + DQ + 'b' + BS + 'c#d e';
  const want = 'password=' + DQ + 'a' + BS + DQ + 'b' + BS + BS + 'c#d e' + DQ;
  eachShell((fx, sh, label) => {
    writeFileSync(join(fx.home, 'lumi_config', 'config.local.php'), [
      '<?php', 'return [', "  'db' => [", "    'dbname' => '" + DB + "',", "    'user' => '" + USER + "',",
      "    'pass' => '" + pw + "',", '  ],', '];',
    ].join(NL) + NL);
    // 가짜 mysqldump 가 옵션 파일이 살아 있을 때 사본을 떠 둔다(trap 이 지우기 전).
    const dp = join(fx.bin, 'mysqldump');
    const body = readFileSync(dp, 'utf8').split(NL);
    body.splice(1, 0, 'for a in "$@"; do case "$a" in --defaults-extra-file=*) cat "${a#--defaults-extra-file=}" > "$FAKE_LOG.opt" ;; esac; done');
    writeFileSync(dp, body.join(NL));
    const r = runAt(fx, sh);
    const cs = calls(fx);
    assert.equal(r.status, 0, label + ': exit 0 이 아니다' + NL + dump(r, cs));
    assert.ok(existsSync(fx.log + '.opt'), label + ': 옵션 파일 사본이 없다(관측 0)');
    const lines = readFileSync(fx.log + '.opt', 'utf8').split(NL);
    const got = lines.filter((l) => l.startsWith('password='));
    assert.deepEqual(got, [want], label + ': password= 줄 바이트' + NL + JSON.stringify(lines));
    const argv = cs.flatMap((c) => c.args);
    assert.ok(argv.length > 0, label + ': argv 관측 0');
    for (const a of argv) assert.ok(!a.includes('b' + BS + 'c') && !a.includes('a' + DQ + 'b') && !a.includes('c#d'), label + ': argv 에 비번 조각: ' + a);
    assert.ok(!(r.stdout + r.stderr).includes('c#d'), label + ': 러너 출력에 비번 조각');
  });
});
