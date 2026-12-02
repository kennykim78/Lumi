/**
 * 전수 시험 파일 목록 — **git 이 아는 것만**(`0336 Kenny 결정 · A7/B4`).
 *
 * ★왜 — 인자 없는 `node --test` 의 기본 탐색(Node 24)은 `.gitignore` 를 모른다. `_workspace` 의 증거 사본
 *   (`_workspace/0336/qa-fix-a8rb2/old-runbook-test.mjs`)이 `**\/*-test.*` 에 걸려 전수에 끼어 **가짜 빨강 5개**
 *   (RB1~RB5)를 냈다. ⇒ `git ls-files -z --cached --others --exclude-standard` 를 Node 기본 패턴으로 걸러 **명시**한다.
 * ★제외는 **세고 이름을 낸다** — git 이 무시한 파일 중 기본 패턴에 걸리는 것 = ignored 매치(`node_modules`·`.git` 은
 *   Node 도 안 도니 뺀다).
 *
 * ⚠️안 보는 것: Node 가 기본 패턴을 바꾸면 여기 표도 바꿔야 한다(`suite-run.test` S4 가 이름 표로 잠근다) ·
 *   git 이 없거나 저장소가 아니면 **던진다**(조용히 기본 탐색으로 돌아가지 않는다).
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { matchesGlob } from 'node:path';

const EXT = process.features?.typescript ? '{cjs,mjs,js,cts,mts,ts}' : '{cjs,mjs,js}';
/** Node 24 `--test` 기본 패턴(문서 그대로). */
export const NODE_TEST_PATTERNS = [
  `**/*.test.${EXT}`, `**/*-test.${EXT}`, `**/*_test.${EXT}`,
  `**/test-*.${EXT}`, `**/test.${EXT}`, `**/test/**/*.${EXT}`,
];

/* ★Node 기본 탐색은 `node_modules` 와 **점으로 시작하는 경로 조각**(`.claude/`·`.d.test.mjs`)을 안 돈다 —
 *   실측(임시 폴더 · Node 24.7): `.hid/a.test.mjs`·`sub/.h2/b.test.mjs`·`.d.test.mjs` 는 0, `c.test.mjs` 만 1.
 *   여기서도 빼야 목록이 기본 탐색 ∖ ignored 와 같다(안 빼면 `.claude/` 셀프테스트가 새로 끼어든다). */
const skipped = (p) => /(^|\/)(node_modules(\/|$)|\.)/.test(p);

/**
 * 인자를 「플래그」와 「위치 인자(파일·글롭)」로 가른다(`0338 §3 T3-b`).
 * ★값을 받는 플래그의 **분리형 값**(`--test-name-pattern X`)을 위치 인자로 오독하면 「명시 목록이 왔다」로 보고
 *   목록 합치기를 건너뛴다 → ignored 사본이 다시 돈다. 그래서 값 받는 플래그 표를 둔다.
 * ⚠️표에 없는 값 받는 플래그의 분리형 값은 여기서는 위치 인자로 읽힌다. 그대로 두지 않도록 호출부가
 *   `unknownFlagValueSuspects`(아래 · 0340 L1 ⓑ)로 먼저 걸러 **던진다**. `=` 형(`--flag=v`)은 항상 안전하다.
 * `--` 이후는 전부 위치 인자.
 */
export const VALUE_FLAGS = new Set([
  '--test-name-pattern', '--test-skip-pattern', '--test-reporter', '--test-reporter-destination',
  '--test-concurrency', '--test-timeout', '--test-shard', '--test-isolation', '--experimental-test-isolation',
  '--test-coverage-include', '--test-coverage-exclude', '--test-coverage-branches', '--test-coverage-functions',
  '--test-coverage-lines', '--import', '--require', '-r', '--env-file', '--stack-size', '--max-old-space-size',
]);
export function splitArgs(args) {
  const flags = [], positional = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') { positional.push(...args.slice(i + 1)); break; }
    if (a.startsWith('-') && a.length > 1) {
      flags.push(a);
      if (!a.includes('=') && VALUE_FLAGS.has(a) && i + 1 < args.length) flags.push(args[++i]);
    } else positional.push(a);
  }
  return { flags, positional };
}

/**
 * 자동 목록에만 기본 동시 수를 붙인다(명시한 값·위치 인자는 그대로).
 * ★`LUMI_SUITE_CONCURRENCY`(양의 정수) 가 있으면 상한을 그 값으로 바꾼다 — 게이트가 `npm test` 를 인자 없이 부르므로
 *   게이트 안의 브라우저 시험 시한 초과(12/3 게이트 2회 연속 38/1)를 환경으로 낮춰 재는 문이다. 시험·시한은 건드리지 않는다.
 *   못 읽는 값(0·음수·소수·글자)은 기본으로 채우지 않고 던진다(「모르면 터진다」). 코어 수보다 크게 줘도 코어-1 이 상한이다.
 */
export function autoConcurrencyFlag(args, parallelism, env = process.env) {
  const { flags, positional } = splitArgs(args);
  if (positional.length > 0) return null;
  for (let i = 0; i < flags.length; i++) {
    const flag = flags[i];
    if (flag === '--test-concurrency' || flag.startsWith('--test-concurrency=')) return null;
    if (!flag.includes('=') && VALUE_FLAGS.has(flag)) i++;
  }
  // 실측 77파일·8코어: 동시 7→3, timeout 4→0, loop max 13010→676ms, CPU 96→94%, 1110→1133s, 실패 16→0.
  const raw = env.LUMI_SUITE_CONCURRENCY;
  let cap = 3;
  if (raw !== undefined && raw !== '') {
    cap = Number(raw);
    if (!Number.isInteger(cap) || cap <= 0) throw new Error(`LUMI_SUITE_CONCURRENCY=${JSON.stringify(raw)} — 양의 정수가 아니다`);
  }
  return `--test-concurrency=${Math.max(1, Math.min(cap, parallelism - 1))}`;
}

/**
 * ★`0340 §3 L1 ⓑ` 「모르면 터진다」 — VALUE_FLAGS 밖의 `--flag value` 후보를 모은다.
 * 플래그(`=` 없음 · 표 밖) 바로 뒤 인자가 플래그가 아니고, 실제 파일(`exists`)도 글롭 글자(`* ? [ ] { }`)도 아니면
 * 그 값은 목록이 아니라 **모르는 플래그의 값**일 가능성이 크다 — 위치 인자로 읽으면 합치기를 건너뛰어 ignored 사본이 다시 돈다.
 * ⚠️안 보는 것: 값이 우연히 실제 파일 이름이거나 글롭 글자를 가진 모르는 플래그의 분리형 값(그때는 옛 동작 그대로) · `--` 이후.
 */
export function unknownFlagValueSuspects(args, exists = existsSync) {
  const out = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--') break;
    if (!(a.startsWith('-') && a.length > 1) || a.includes('=')) continue;
    if (VALUE_FLAGS.has(a)) { i++; continue; }
    const v = args[i + 1];
    if (v === undefined || (v.startsWith('-') && v.length > 1)) continue;
    if (/[*?[\]{}]/.test(v) || exists(v)) continue;
    out.push({ flag: a, value: v });
    i++;
  }
  return out;
}

export function isDefaultTestFile(p) {
  const f = p.replace(/\\/g, '/');
  if (skipped(f)) return false;
  return NODE_TEST_PATTERNS.some((g) => matchesGlob(f, g));
}

/**
 * @returns {{files:string[], ignored:string[]}} files = 돌릴 것(저장소 상대 · `/`) · ignored = 디스크엔 있으나 git 이 무시한 매치.
 */
export function suiteFiles(root = process.cwd()) {
  const ls = (...a) => [...new Set(execFileSync('git', ['ls-files', '-z', ...a],
    { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }).split('\0').filter(Boolean))];
  const files = ls('--cached', '--others', '--exclude-standard')
    .filter((f) => isDefaultTestFile(f) && existsSync(`${root}/${f}`)).sort();
  const set = new Set(files);
  // ignored 매치 = git 이 무시한 미추적 파일 중 기본 패턴에 걸리는 것(디스크 glob 은 이 나무에서 14 s · git 은 1 s).
  const ignored = ls('--others', '--ignored', '--exclude-standard')
    .filter((f) => !set.has(f) && isDefaultTestFile(f)).sort();
  return { files, ignored };
}
