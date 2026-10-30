/**
 * 0228 조건 3-b — ★★**아무도 안 돌린 자가 몇인가.**
 *
 * ★**왜** — `tools/count-locks.mjs` 의 **CLI 가 첫 행에서 터지고 있었다**. 모듈도 그 자의 시험도 **초록**이었다
 *   (`0227 §6-ⓓ`). ⇒ ★**「시험이 초록인 자」와 「돌아가는 자」는 다른 축이다.**
 *   그 축을 **전수로** 연다 — `tools/` 와 `tools/measure/` 의 자를 **CLI 로 한 번씩** 돌린다.
 *
 * ★**셋으로 가른다**(⛔뭉치지 않는다 · `0227` 의 「통의 수는 축의 수가 정한다」):
 *   ⓐ **깨짐** — 인자 없이도 돌아야 하는데 **터진다**(고칠 후보).
 *   ⓑ **인자가 필요** — 자가 스스로 「인자가 없다」고 말하며 멈춘다(**정상**).
 *   ⓒ **판정 불가** — **부작용이 있어 못 돌린다**(쓰기·네트워크·긴 시간) ⇒ ⛔**억지로 안 돌린다**.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **부작용이 있는 자를 안 돌린다** — 그 자가 깨져 있어도 여기선 **안 보인다**(ⓒ 로 세고 적는다).
 *   · **인자 한 벌을 문서에서 읽어** 주지만, 문서가 없는 자는 **무인자만** 본다.
 *   · 종료 코드 **0 이 아닌 것이 전부 결함은 아니다** — 자가 「FAIL」을 **판정으로** 내는 것도 있다
 *     (그래서 **터진 흔적**(`TypeError`·`ReferenceError` 등)과 **판정 실패**를 갈라 본다).
 *   · 한 번 돌린 것뿐이다 — **흔들리는 자**는 여기서 안 보인다(관측 창 = 1회).
 *
 * ⛔**이 회차는 3-a 하나만 고친다** — 나머지는 **목록**이다.
 *
 * 실행: node tools/measure/0228-cli-sweep.mjs [--out=_workspace/0228]
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { runInWorktree, cleanupNotice } from '../_worktree-run.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/**
 * ★★**부작용은 손 목록으로 못 막는다 — 사본에서 돌린다**(2026-09-11 실측).
 *
 * ⚠️첫 판은 **손 목록**(`NO_RUN`)으로 「부작용 있는 자」를 뺐다. 그 목록이 **`comp-mirror-gen.mjs` 를 놓쳤고**,
 *   그 자가 `web/screens/*.static.js` **둘을 다시 썼다**(발주 금지 「`web/` 편집 0」을 내 자가 어겼다 · 되돌렸다).
 *   ⇒ ★**「안전한 것만 돌린다」가 아니라 「어디서 돌려도 안전하게」로 바꾼다** —
 *     `git worktree` **사본**에서 돌리고, 사본은 **버린다**. 손 목록이 틀려도 진짜 나무는 안 다친다.
 *   ★이것이 이 회차가 산 값이다: **손 등재는 썩는다**(내 등재가 **쓴 그 회차에** 썩었다).
 *
 * 손 목록에 남는 것은 **안 끝나는 자**뿐이다(사본이라도 매달린다). ⛔근거를 **소스에서** 확인한다.
 */
export const NO_RUN = Object.freeze([
  { file: 'tools/dev-server.mjs', why: '서버를 **띄운다**(안 끝난다)', needle: /createServer|listen\(/ },
  { file: 'tools/handoff.mjs', why: '브라우저를 띄운다(안 끝난다)', needle: /chromium|playwright|puppeteer/ },
  { file: 'tools/parity-capture.mjs', why: '브라우저를 띄운다', needle: /chromium|playwright|puppeteer/ },
  { file: 'tools/comp13-render-probe.mjs', why: '브라우저를 띄운다', needle: /chromium|playwright|puppeteer/ },
]);

/** 자로 안 보는 것 — 라이브러리·조각(`_` 접두)과 시험. */
const isTool = (name) => name.endsWith('.mjs') && !name.endsWith('.test.mjs')
  && !name.endsWith('.selftest.mjs') && !name.startsWith('_');

/**
 * ★자 목록은 **돌릴 나무에서** 읽는다.
 * ⚠️첫 판은 **진짜 나무에서 읽고 사본에서 돌렸다** — 사본에 없는(아직 커밋 안 된) 자가
 *   `ENOENT` 로 터져 **「깨짐」으로 잘못 세어질** 참이었다. 목록과 실행은 **같은 나무**를 봐야 한다.
 */
export const SELF = 'tools/measure/0228-cli-sweep.mjs';

export function toolFiles(root = ROOT) {
  const out = [];
  for (const d of ['tools', join('tools', 'measure')]) {
    const dir = join(root, d);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) {
      if (!isTool(f)) continue;
      const rel = `${d.replace(/\\/g, '/')}/${f}`;
      if (rel === SELF) continue;            // ⛔자기를 안 돈다(사본 안에서 또 사본을 만든다 · 일곱 번째 자기 참조)
      out.push(rel);
    }
  }
  return out.sort();
}

/** ⛔손 등재의 근거 — 그 파일이 **실제로** 그 일을 하나. 근거가 없으면 던진다(등재가 썩는다). */
export function verifyNoRun(root = ROOT) {
  for (const x of NO_RUN) {
    const p = join(root, x.file);
    if (!existsSync(p)) throw new Error(`0228-cli-sweep: 안 돌린다고 등재했는데 파일이 없다 — ${x.file}`);
    if (!x.needle.test(readFileSync(p, 'utf8'))) {
      throw new Error(`0228-cli-sweep: 등재 근거를 소스에서 못 찾았다 — ${x.file} (${x.needle})`);
    }
  }
  return NO_RUN.length;
}

/** 그 자가 **쓰기**를 하나(사본에서 돌리는 이유를 값으로 남긴다). */
export function writesFiles(root, rel) {
  const p = join(root, rel);
  if (!existsSync(p)) return false;
  return /writeFileSync|mkdirSync|createWriteStream|rmSync/.test(readFileSync(p, 'utf8'));
}

/** 자가 자기 문서에 적어 둔 **인자 한 벌**(`실행:` 또는 `사용:` 줄의 `--키=값`). */
export function documentedArgs(rel, root = ROOT) {
  const src = readFileSync(join(root, rel), 'utf8').slice(0, 4000);
  const line = src.split('\n').find((l) => /(실행|사용):.*--/.test(l));
  if (!line) return [];
  return [...line.matchAll(/--[\w-]+=?[\w./-]*/g)].map((m) => m[0]).filter((a) => !a.includes('<'));
}

/** ★**터진 흔적** — 「판정 FAIL」과 **다른 것**이다. */
const CRASH = /(TypeError|ReferenceError|SyntaxError|RangeError|ERR_MODULE_NOT_FOUND|Cannot read properties|is not a function|ENOENT)/;
/** 자가 「인자가 없다」고 **말하며** 멈춘 것 — 정상이다. */
const NEEDS_ARG = /(인자|argument|usage|사용법|--out|--file|경로를 (달라|주라)|을\/를 넘겨)/i;

export function runOne(root, rel, args = []) {
  try {
    const out = execFileSync('node', [join(root, rel), ...args], {
      cwd: root, encoding: 'utf8', timeout: 90000, stdio: 'pipe',
    });
    return { code: 0, out };
  } catch (e) {
    const out = `${e.stdout || ''}\n${e.stderr || ''}`;
    return { code: e.status ?? -1, out, timedOut: e.signal === 'SIGTERM' };
  }
}

/**
 * ★**사본에 없는 것 때문에 터진 것은 「깨짐」이 아니다.**
 *
 * ⚠️첫 판이 여섯을 ⓐ 로 셌는데 **넷이 이것이었다** — 사본은 **커밋**이라 `.gitignore` 된
 *   `_workspace/`(옛 회차 산출)와 `node_modules/` 가 **없다**. 그 자들은 진짜 나무에서 **멀쩡히 돈다**
 *   (`tools/saju-month-shift.mjs` 는 `_workspace/0184/pre/engine/saju.js` 를 **동적으로 import** 한다).
 *   ⇒ ★**「없어서 못 돈다」와 「깨져서 못 돈다」를 가른다** — 안 가르면 ⓐ 가 부풀어 고칠 것을 가린다.
 */
const MISSING_DEP = /Cannot find package '([^']+)'/;
const MISSING_INPUT = /(?:ENOENT[^\n]*|Cannot find module '[^']*)(_workspace|node_modules)[^\n]*/;
/** ★인자를 안 줬는데 **말 없이** 터진다 — 「인자 필요」와 다르다(자가 말을 안 한다). */
const SILENT_ARG = /ERR_INVALID_ARG_TYPE[\s\S]*?Received undefined/;

export function classify(r) {
  if (r.timedOut) return { bucket: 'ⓒ 판정 불가', why: '시간 초과(90s) — 안 끝난다' };
  /* ★★**종료 2 = 기준 없음**(`0259 §6-d` 2) — 초록(0)도 결함(1)도 아니다. ⇒ **세는 자가 셈에서 뺀다.**
     ⛔이 통이 없으면 「`--out` 을 말했다」는 이유로 ⓑ 로 뭉개져 **돌아간 자처럼** 읽힌다. */
  if (r.code === 2) {
    return {
      bucket: '⓪ 기준 없음(종료 2)',
      why: '자가 「기준 없음」이라 **말하고** 멈춘다 — 주인의 디스크를 검사하지 않는다 ⇒ ⛔**돈다/깨짐 셈에서 뺀다**',
    };
  }
  if (r.code === 0) return { bucket: '✅ 돈다', why: '' };
  const dep = r.out.match(MISSING_DEP);
  if (dep) return { bucket: 'ⓒ 판정 불가', why: `바깥 꾸러미 \`${dep[1]}\` 없음 — **사본에 \`node_modules\` 가 없다**(자 결함 아님)` };
  const inp = r.out.match(MISSING_INPUT);
  if (inp) {
    return {
      bucket: 'ⓒ 판정 불가',
      why: `**사본에 \`${inp[1]}/\` 가 없다**(옛 회차 산출·꾸러미는 \`.gitignore\`) — 진짜 나무에서는 돌 수 있다`,
    };
  }
  if (SILENT_ARG.test(r.out)) {
    return { bucket: 'ⓐ 깨짐', why: '★인자를 안 주면 **말 없이 터진다**(`ERR_INVALID_ARG_TYPE: Received undefined`) — 「모르면 터진다」는 **말하고** 터지는 것이다' };
  }
  if (CRASH.test(r.out)) {
    const m = r.out.match(CRASH);
    return { bucket: 'ⓐ 깨짐', why: `${m[1]} — ${(r.out.split('\n').find((l) => CRASH.test(l)) || '').trim().slice(0, 90)}` };
  }
  if (NEEDS_ARG.test(r.out)) return { bucket: 'ⓑ 인자 필요', why: '자가 「인자가 없다」고 말하며 멈춘다(정상)' };
  return { bucket: '판정(FAIL)', why: `종료 ${r.code} — 자가 **판정**으로 실패를 냈다(깨진 것이 아니다)` };
}

/**
 * ★**사본에서 돌린다** — `root` 는 `git worktree` 사본 경로다.
 * ⛔진짜 나무에서 돌리지 않는다(쓰는 자가 섞여 있다 · 이 자가 그걸로 한 번 데었다).
 */
export function sweep(root) {
  if (!root || normalize(root) === ROOT) {
    throw new Error('0228-cli-sweep: ★**사본에서만 돈다** — `git worktree` 경로를 넘겨라(진짜 나무 금지)');
  }
  verifyNoRun(root);
  const noRun = new Map(NO_RUN.map((x) => [x.file, x]));
  const rows = [];
  for (const rel of toolFiles(root)) {
    if (noRun.has(rel)) {
      rows.push({ file: rel, bucket: 'ⓒ 판정 불가', why: `${noRun.get(rel).why} — ⛔억지로 안 돌린다`, args: '—', writes: writesFiles(root, rel) });
      continue;
    }
    const args = documentedArgs(rel, root);
    const bare = runOne(root, rel);
    let c = classify(bare);
    let used = '(무인자)';
    // ⓑ 로 보이면 **문서에 적힌 인자 한 벌**로 한 번 더 준다(그래도 터지면 ⓐ 다).
    if (c.bucket === 'ⓑ 인자 필요' && args.length) {
      const withArgs = runOne(root, rel, args);
      const c2 = classify(withArgs);
      if (c2.bucket !== 'ⓑ 인자 필요') { c = c2; used = args.join(' '); }
    }
    rows.push({ file: rel, ...c, args: used, writes: writesFiles(root, rel) });
  }
  return rows;
}

export const BUCKETS = Object.freeze(['✅ 돈다', 'ⓐ 깨짐', 'ⓑ 인자 필요', '판정(FAIL)', 'ⓒ 판정 불가', '⓪ 기준 없음(종료 2)']);

/**
 * ★★**흔들리는 자** — 등재 자리(`0261` 3 · 감독이 열었다).
 *
 * ★**왜 여기인가** — 이 자의 한계에 「**관측 창 = 1회** — 흔들리는 자는 안 보인다」가 이미 적혀 있었다.
 *   그 흔들림을 **실제로 본 자**가 생겼는데 **적을 자리가 없었다.** 이 표가 그 자리다.
 *
 * ⛔**재시도 래퍼 0 · ⛔skip 0** — 흔들림을 덮으면 신호가 죽는다.
 * ⛔**원인을 적지 마라 — 모른다.** 관측만 적는다(⛔「Windows 탓」도 원인 추정이다).
 *   다시 터지면 **그 판을 보고로 올린다**.
 */
export const FLAKY = Object.freeze([
  Object.freeze({
    자: 'tools/deny-guard.test.mjs',
    잠금: 'G3',
    관측창: '맨몸 전수 **5 중 1** 터짐 · 단독 **3 중 0** 터짐',
    종료: '3221225477 (0xC0000005)',
    터진자리: '`spawnSync` 로 **실제 훅**을 띄우는 자리',
    첫관측: '2026-09-18',
  }),
]);
/** ★셈에서 빼는 통 — 여기 든 자는 「돌아간 자」의 분모에 **안 든다**(`0259 §6-d` 2). */
export const NOT_COUNTED = '⓪ 기준 없음(종료 2)';

/** ★사본을 만들고 · 돌리고 · **버린다**. 진짜 나무가 안 다치는 것이 이 절차의 요점이다. */
export function sweepInWorktree(at) {
  return sweepWithRunner(at);
}

/**
 * `sweepInWorktree` 의 몸통 — 사본 만들기(`runner`)와 정리 보고 출력(`write`)을 주입받는다(기본값 = 실제).
 * ★qa-F177 후속: 출력 조건(`if (notice)`)을 시험이 **행동으로** 잡게 따로 이름을 붙였다(소스 정규식은 M04c 를 못 봤다).
 *   이름을 따로 둔 까닭 — 옛 `sweepInWorktree` 에 옵션을 얹으면 옛 코드에서 시험이 옵션을 무시하고 **진짜 사본 스윕**을 돈다.
 */
export function sweepWithRunner(at, { runner = runInWorktree, write = (s) => console.error(s) } = {}) {
  /* ★이름은 실행마다 유일(`_worktree-run.mjs`) — 옛 고정 사본 이름은 동시 실행끼리 부딪쳤고, 선제 remove 는
   *   남의 사본을 지웠다(0336 A7 결정 9). `at` 을 직접 주면 그 경로를 그대로 쓴다(이미 있으면 add 가 큰 소리로 실패). */
  const r = runner(ROOT, (wt) => {
    const rows = sweep(wt);
    // ★사본이 **얼마나 더러워졌나** — 「사본에서 돌린다」가 값을 한 증거다.
    const dirty = execFileSync('git', ['-C', wt, 'status', '--short'], { encoding: 'utf8' })
      .split('\n').filter(Boolean).length;
    return { rows, dirty };
  }, { tag: 'lumi-sweep', ...(at ? { wt: at } : {}) });
  // 정리 실패는 판정이 아니다 — 숨기지 않고 말한다. ★F177(c) 대체 경로가 구한 성공 판도 말한다(`!ok ∨ cause≠none`).
  const notice = cleanupNotice(r.cleanup);
  if (notice) write(`⚠️ [0228-cli-sweep] (스윕 판정 아님) ${notice}`);
  if (r.error) throw r.error;
  return r.value;
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0228');
  const { rows, dirty } = sweepInWorktree(arg('wt', ''));
  const by = Object.fromEntries(BUCKETS.map((b) => [b, rows.filter((r) => r.bucket === b)]));
  const L = [];
  L.push('# CLI 전수 — **아무도 안 돌린 자** (생성물 · `0228` 조건 3-b)');
  L.push('');
  L.push('> `node tools/measure/0228-cli-sweep.mjs` 가 만든 **생성물**입니다.');
  L.push('> ★**「시험이 초록인 자」와 「돌아가는 자」는 다른 축이다** — `count-locks` 가 그 실물이었다.');
  L.push('>');
  L.push('> ⛔**진짜 나무에서 안 돌린다** — `git worktree` 사본에서 돌리고 사본을 **버린다**.');
  L.push(`> ★이번 실행이 사본에 남긴 변경 **${dirty} 파일** — 손 목록으로 막았다면 그만큼이 진짜 나무에 묻었다.`);
  L.push('');
  L.push('| 갈래 | 자 |');
  L.push('|---|---|');
  for (const b of BUCKETS) L.push(`| ${b} | **${by[b].length}** |`);
  L.push(`| **합** | **${rows.length}** |`);
  L.push('');
  L.push(`★**셈에서 뺀 것 ${by[NOT_COUNTED].length}** — 「기준 없음」으로 종료 **2** 를 낸 자다(\`0259 §6-d\` 2).`);
  L.push(`⇒ ★**돈다/깨짐의 분모는 ${rows.length - by[NOT_COUNTED].length}** 이지 ${rows.length} 가 아니다.`);
  L.push('⛔그 자들을 ⓑ 나 ✅ 로 뭉개면 **디스크를 검사한 것처럼** 읽힌다.');
  L.push('');
  for (const b of BUCKETS) {
    if (!by[b].length || b === '✅ 돈다') continue;
    L.push(`## ${b} (${by[b].length})`);
    L.push('');
    L.push('| 자 | 인자 | 무슨 일 |');
    L.push('|---|---|---|');
    for (const r of by[b]) L.push(`| \`${r.file}\` | ${r.args} | ${r.why.replace(/\|/g, '\\|')} |`);
    L.push('');
  }
  L.push('## ★흔들리는 자 — 등재(`0261` 3)');
  L.push('');
  L.push('> ⛔**재시도 래퍼 0 · skip 0** — 덮으면 신호가 죽는다. ⛔**원인은 안 적는다(모른다).**');
  L.push('> 이 자의 관측 창은 **1회**라 흔들림을 **원리적으로 못 본다** — 아래는 **다른 실행에서 본 것**을 옮긴 것이다.');
  L.push('');
  L.push('| 자 | 잠금 | 관측 창 | 종료 코드 | 터진 자리 | 첫 관측 |');
  L.push('|---|---|---|---|---|---|');
  for (const f of FLAKY) {
    L.push(`| \`${f.자}\` | \`${f.잠금}\` | ${f.관측창} | \`${f.종료}\` | ${f.터진자리} | ${f.첫관측} |`);
  }
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **안 끝나는 자는 안 돌렸다**(ⓒ 넷 · 서버·브라우저) — 그 자가 깨져 있어도 **여기선 안 보인다**.');
  L.push('- ★**사본에 `_workspace/`·`node_modules/` 가 없다**(둘 다 `.gitignore`) — 그것 때문에 터진 자는');
  L.push('  ⓒ 로 셌다. **진짜 나무에서는 돌 수 있다** ⇒ 그 자들의 진짜 상태는 **이 자가 못 본다**.');
  L.push('- **관측 창 = 1회** — 흔들리는 자는 안 보인다.');
  L.push('- 문서에 `실행:` 줄이 없는 자는 **무인자만** 봤다.');
  L.push('- 종료 코드 ≠ 0 이 전부 결함은 아니다 — **터진 흔적**과 **판정 FAIL** 을 갈라 세었다.');
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'cli-sweep.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(26)} ${v}`);
  say('훑은 자', rows.length);
  for (const b of BUCKETS) say(`  ${b}`, by[b].length);
  console.log('');
  if (by['ⓐ 깨짐'].length) {
    console.log('★ⓐ 깨짐 — 고칠 후보(⛔이 회차는 3-a 하나만 고친다):');
    for (const r of by['ⓐ 깨짐']) console.log(`   ${r.file} — ${r.why}`);
  } else {
    console.log('★ⓐ 깨짐 **0** — `count-locks` 를 고친 뒤로 더 없다(0 도 값이다).');
  }
  console.log('');
  say('산출', `${out}/cli-sweep.md`);
  console.log('');
  console.log('PASS');
}
