/**
 * ★★**기준 없는 자는 주인의 자리를 못 쓴다** — 팩 쓰기 게이트 (지시 `0259 §6-d`·`§6-e`).
 *
 * ★**왜 이 파일이 생겼나** — `0258` 회차에 `0226-pack-skeleton` 을 **재는 자로 알고** 돌렸고,
 *   그 자는 `rmSync(DIR)` 뒤 다시 쓰는 **생성기**였다. `content/ko/_v2/` 세 파일이 덮어써졌다.
 *   ⇒ 감독 판정: ⛔**쓰기 능력을 지우지 말고 「자리」를 뺏는다**(`§6-d` 1).
 *   재생 사슬 열한 자의 뜻은 **「자기 산출의 결정론」**이고, 쓰기를 지우면 그 뜻까지 지워진다.
 *
 * ★**이 자가 정하는 것**(부르는 자는 **자기 이름** 하나만 넘긴다 · `§6-e` 1):
 *   · 주인 자리 `OWNER_DIR` · 주인 이름 `OWNER_NAME` · 「기준 없음」 한 줄 — **여기 한 곳**에만 있다.
 *     ⛔인자로 받으면 주인 자리 문자열이 **열한 곳에 복사**된다(주인이 또 옮길 때 열한 곳을 고친다).
 *
 * ★**판정 넷**:
 *   · `--write` 없음 → **「기준 없음」 한 줄 + 종료 2**. ⛔디스크와 **대조하지 않는다**.
 *     종료 2 는 초록(0)도 결함(1)도 아니다 — 세는 자가 **셈에서 뺀다**(`§6-d` 2).
 *   · `--write` 만 있고 `--out=` 없음 → 거절 + 비0.
 *   · `--out` 이 주인 자리와 **겹침**(같다 · 그 아래 · 그 위) → 거절 + 비0.
 *     ⛔「같으면」으로 닫으면 `--out=content/ko/_v2/tmp`(아래)와 `--out=content`(위)가 샌다(`§6-e` 2).
 *   · `--out` 이 있는데 **비어 있지 않음** → 거절 + 비0.
 *     ★이 조건이 `wipe` 를 없앤다 — 빈 자리에만 쓰므로 **옛 키가 남을 수 없다**(`§6-e` 3).
 *
 * ⚠️★**이 자가 못 보는 것 · 미지**(먼저 적는다):
 *   · **`0212-pack-skeleton` 만 옛 판에 `rmSync` 가 없었다 — 의도인지 누락인지 ⛔모른다.**
 *     (`0214` 주석은 **`0214` 의 이유**이지 `0212` 의 의도가 아니다 · `§6-e` 3.)
 *   · `realpath` 는 **존재하는 경로**에만 선다 — 없는 자리는 `resolve` 결과로 견준다(정션/심볼릭을 못 본다).
 *   · **쓰기 뒤**는 안 본다 — 쓴 것이 옳은지는 부르는 자의 잠금이 든다.
 *   · 인자는 `--out=<dir>` **한 꼴만** 읽는다(⛔공백 꼴 미지원 · 읽는 경로가 둘이면 그게 결함이다 · `§6-e` 4).
 */
import { existsSync, readdirSync, mkdirSync, writeFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, resolve, relative, isAbsolute } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** ★주인 자리 — **여기 한 곳**에만 있다. 주인이 옮기면 이 두 줄만 고친다. */
export const OWNER_DIR = join(ROOT, 'content', 'ko', '_v2');
/** ★디스크 소유자(`0244-stale-check` 가 `--check` 로 부르는 그 자). */
export const OWNER_NAME = '0253-pack-seat';

/** `--out=<dir>` — ⛔한 꼴만. 없으면 `null`. */
export function outArg(argv) {
  const found = argv.find((one) => one.startsWith('--out='));
  return found ? found.slice('--out='.length) : null;
}

/** 존재하면 `realpath`, 아니면 `resolve` — win32 는 대소문자를 무시한다. */
function canonical(p) {
  let out = resolve(p);
  try { if (existsSync(out)) out = realpathSync.native(out); } catch { /* 그대로 둔다 */ }
  return process.platform === 'win32' ? out.toLowerCase() : out;
}

/** ★**겹치나** — 같다 · a 가 b 아래 · b 가 a 아래. ⛔문자열 같음 하나로 안 닫는다. */
export function overlaps(a, b) {
  const one = canonical(a);
  const two = canonical(b);
  if (one === two) return true;
  const inside = (parent, child) => {
    const rel = relative(parent, child);
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
  };
  return inside(one, two) || inside(two, one);
}

/** 그 자리가 **비어 있나**(없으면 비어 있는 것으로 본다). */
export function isEmptyDir(dir) {
  if (!existsSync(dir)) return true;
  try { return readdirSync(dir).length === 0; } catch { return false; }
}

/**
 * ★**판정만 한다 — 디스크를 안 만진다**(잠금이 파일 없이 전부 물 수 있게).
 * @param {{argv: string[], self: string, exists?: (p: string) => boolean, empty?: (p: string) => boolean}} o
 * @returns {{code: number, line: string, dir: string|null}}
 */
export function decide(o) {
  const argv = o.argv;
  const self = o.self;
  const empty = o.empty || isEmptyDir;
  if (!argv.includes('--write')) {
    return {
      code: 2,
      dir: null,
      line: '기준 없음 — 이 자는 디스크를 검사하지 않는다(주인: ' + OWNER_NAME + ') · 자기 산출을 쓰려면 --write --out=<빈 디렉터리>',
    };
  }
  const out = outArg(argv);
  if (!out) {
    return { code: 1, dir: null, line: self + ': --write 에는 --out=<디렉터리> 가 있어야 한다(주인 자리에는 못 쓴다)' };
  }
  const dir = resolve(out);
  if (overlaps(dir, OWNER_DIR)) {
    return { code: 1, dir: null, line: self + ': --out 이 주인 자리와 겹친다 — ' + out + ' (주인: ' + OWNER_NAME + ')' };
  }
  if (!empty(dir)) {
    return { code: 1, dir: null, line: self + ': --out 이 비어 있지 않다 — ' + out + ' (옛 키가 남으면 정본이 둘이 된다)' };
  }
  return { code: 0, dir, line: '' };
}

/**
 * ★**기준 없는 자의 진입점** — `--write` 가 없으면 ⛔**디스크와 대조하지 않고** 한 줄 + 종료 **2**.
 *   `--write` 가 있으면 조용히 돌아가 부르는 자가 `writeOrExit` 로 이어 간다.
 * ⚠️이 함수가 없으면 부르는 자가 **옛 `--check` 블록**을 남겨 두고 「기준 없는 대조」를 계속한다
 *   (실측: 배선 첫 판이 무인자에서 `code 1` + 「다르다: README.md」를 냈다 · `0259 §6-d` 2 위반).
 * @param {string} self 부르는 자의 이름
 */
export function noBasisOrContinue(self, argv = process.argv) {
  const verdict = decide({ argv, self });
  if (verdict.code === 2) {
    console.log(verdict.line);
    process.exit(2);
  }
}

/**
 * 게이트를 통과하면 그 자리에 쓰고, 아니면 **말하고 멈춘다**.
 * @param {{self: string, files: {path: string, body: string}[], argv?: string[]}} o
 * @returns {string} 쓴 디렉터리
 */
export function writeOrExit(o) {
  const argv = o.argv || process.argv;
  const verdict = decide({ argv, self: o.self });
  if (verdict.code !== 0) {
    console.log(verdict.line);
    process.exit(verdict.code);
  }
  mkdirSync(verdict.dir, { recursive: true });
  for (const one of o.files) writeFileSync(join(verdict.dir, one.path), one.body, 'utf8');
  return verdict.dir;
}
