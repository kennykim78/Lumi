#!/usr/bin/env node
/**
 * 임시 폴더 지우개 — **`C:\tmp\lumi-` 아래(posix `/tmp/lumi-`)만** 지운다(판정 `0390 §2-1` · README §8-b 27).
 *
 * ★왜 — 2026-11-01 사고(OPEN-1 (191)): 정리 스크립트의 JS 문자열 리터럴 `'C:` + `\t` + `mp\lumi-…'` 에서
 *   JS 가 `\t` 를 **탭**으로 바꿨고, 그 값을 받은 `cmd /c rd /s /q` 가 탭을 구분자로 읽어
 *   `rd /s /q C:` = 물려받은 cwd(저장소)를 지웠다. 예외 0 · 종료 0 — 문법은 성공하고 뜻이 틀렸다.
 *   ⇒ 이 도구는 **경로를 인자로만 받는다**(코드 안 경로 리터럴 0) · 셸을 부르지 않는다 · 지우기 전에 단언한다.
 *
 * 단언(하나라도 어기면 **지우지 않고** 종료 1 + 사유 이름):
 *   ① 제어 문자(탭 · 줄바꿈 · U+0000~U+001F · U+007F) 0                 → control-char
 *   ② 절대경로 · `path.resolve(abs) === abs`                              → not-absolute · not-normalized
 *      맨 드라이브(`C:`) · 드라이브 루트 · `C:\tmp` 자신 · 접두만(`C:\tmp\lumi-`) → bare-drive · drive-root · tmp-root · prefix-only
 *   ③ `abs` 와 `fs.realpathSync.native(abs)` 둘 다 접두로 시작(윈도 = 대소문자 무시) → outside-prefix · realpath-outside
 *   ④ `process.cwd()`(와 그 realpath) · 저장소 루트가 `abs` 안에 없다          → cwd-inside · repo-inside
 *   + 윈도 별칭 꼴(8.3 `~` · 스트림 `:` · 끝 점/공백 마디) 거부                → alias-form
 *   + `lumi-recover` 거부(상수 · (191) 닫히면 내림 · 글자 첫 마디와 realpath 첫 마디 둘 다) → recover-protected
 *   + 대상 자신이 링크(심링크 · 정션)면 거부                                  → target-is-link
 *   + 없음 · 폴더 아님                                                     → not-found · not-directory
 * 지우기(판정 `0400 §7-1` · 정션 먼저 끊기):
 *   ⓪ `lstat` 으로 훑어(링크 안으로는 안 내려간다) 안쪽 링크 목록 · 파일 수를 센다.
 *   정션(링크)마다 ① `readlinkSync` 로 대상 경로를 기록 ② **링크만** 지운다 — API = `fs.unlinkSync`
 *     (측정 `_workspace/0400/TR/api-probe.txt` · Node v24.7.0 win32: 정션 링크만 지움 · 대상 5 → 5 ·
 *     링크가 아닌 진짜 폴더에 대면 EPERM 으로 던진다 = 훑기와 끊기 사이에 폴더로 바뀌어도 안을 안 지운다.
 *     `rmSync(link)` 는 EISDIR · `rmSync(link,{recursive:true})` 는 진짜 폴더면 안을 지운다 → 안 쓴다)
 *     ③ 그 대상의 파일 수(같은 훑기)가 전 == 후 — 대상이 접두 밖(저장소 등)이어도 **세기만** 한다(대상 쪽 쓰기 0)
 *   ④ 모두 끊은 뒤 다시 훑어 **링크 0** — 넷 다 맞을 때만
 *   `fs.rmSync(abs, { recursive: true, force: false })` → 뒤에 `existsSync(abs) === false` 단언(still-exists).
 *   어긋나면 지우지 않고 종료 1 + 사유 이름(`link-unlink-failed` · `link-remains` · `link-target-changed`).
 * 출력(성공): `끊음 n · 대상 보존 n/n · 지움 1 · 안쪽 링크 n · 파일 m` (절대수) · 종료 0.
 *
 * ⚠️ **이 도구가 못 보는 것**:
 *   - 안쪽 링크는 `rmSync` **전에** 끊는다 · 끊는 API = 측정값(`fs.unlinkSync`) · 대상 파일 수 불변을 단언한다.
 *     다른 Node 판 · 플랫폼에서 그 API 가 링크만 지우는지는 `tools/tmp-rm.test.mjs` T3 · TR1~TR6 이 돌 때만 보인다.
 *   - 훑기와 끊기 · 끊기와 `rmSync` 사이에 다른 프로세스가 바꾼 것(경합)은 못 본다(④ 재훑기가 좁히지만 닫지는 못한다).
 *   - 대상 파일 수는 대상 폴더 바로 아래부터 **링크 안 따라가는** 훑기다 — 대상 안의 또 다른 링크 너머는 안 센다.
 *   - 저장소 루트는 이 파일 위치(`tools/..`)에서 끌어낸다 — 사본에서 돌리면 **사본**이 저장소로 잡힌다.
 *   - 훑기와 `rmSync` 사이에 다른 프로세스가 바꾼 것(경합)은 못 본다.
 *   - 접두 아래라면 **무엇이든** 지운다 — 그 폴더가 「지워도 되는 것」인지는 부르는 쪽의 판단이다.
 *
 * 사용:  node tools/tmp-rm.mjs <절대경로>      (cwd 는 C:\tmp 로 둔다 — README §8-b 27 ⓐ 셋째 겹)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './_is-main.mjs';

/** 접두 — 문자열 리터럴 경로를 쓰지 않으려고 구분자를 `sep` 로 잇는다(`\t` 가 끼어들 자리 0). */
const W = path.win32.sep;
export const PREFIX = Object.freeze({
  win32: 'C:' + W + 'tmp' + W + 'lumi-',
  posix: '/tmp/lumi-',
});
/** 접두 앞 부모(`C:\tmp` · `/tmp`) — 그 자신은 거부한다. */
const TMP_ROOT = Object.freeze({ win32: 'C:' + W + 'tmp', posix: '/tmp' });
/** ★지우지 않는 이름(사고 복구본) — (191) 이 닫히면 내린다. */
export const PROTECTED = Object.freeze(['lumi-recover']);

/** 사유 이름 → 설명. 시험은 **이름**으로 단언한다. */
export const REASONS = Object.freeze({
  'not-string': '인자가 문자열이 아니다',
  'control-char': '제어 문자(탭 · 줄바꿈 등)가 들어 있다 — JS 리터럴의 백슬래시가 바뀐 값일 수 있다',
  'bare-drive': '맨 드라이브(예: C:) — 드라이브의 「현재 폴더」를 뜻한다',
  'not-absolute': '절대경로가 아니다',
  'not-normalized': 'path.resolve(abs) !== abs — 정규형으로 다시 넘겨라',
  'alias-form': '별칭 꼴(윈도 8.3 `~` · NTFS 스트림 `:` · 끝 점/공백) — 같은 폴더의 다른 글자일 수 있다',
  'drive-root': '드라이브 루트(또는 /)',
  'tmp-root': '임시 루트 자신',
  'prefix-only': '접두만 있다(이름이 비었다)',
  'outside-prefix': '접두 밖',
  'recover-protected': '보호된 복구본(lumi-recover)',
  'cwd-inside': '현재 작업 폴더가 대상 안에 있다',
  'repo-inside': '저장소 루트가 대상 안에 있다',
  'not-found': '대상이 없다',
  'realpath-outside': 'realpath 가 접두 밖이다(링크 · 정션이 바깥을 가리킨다)',
  'target-is-link': '대상 자신이 링크(심링크 · 정션)다',
  'not-directory': '폴더가 아니다',
  'still-exists': '지운 뒤에도 남아 있다',
  'link-unlink-failed': '안쪽 링크를 끊지 못했다(끊는 API 가 던졌다 · 링크가 아닌 것일 수 있다) — 지우지 않았다',
  'link-remains': '끊은 뒤에도 안쪽 링크가 남아 있다 — 지우지 않았다',
  'link-target-changed': '링크를 끊는 동안 대상의 파일 수가 바뀌었다 — 지우지 않았다',
});

export class TmpRmError extends Error {
  constructor(reason, detail = '') {
    super(reason + ' — ' + (REASONS[reason] || '?') + (detail ? ' · ' + detail : ''));
    this.reason = reason;
  }
}

const REPO_ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));

function hasControlChar(s) {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) return true;
  }
  return false;
}

/** `inner` 가 `outer` 와 같거나 그 안에 있나(윈도 = 대소문자 무시). */
function isInside(inner, outer, p) {
  const fold = (s) => (p === path.win32 ? s.toLowerCase() : s);
  const a = fold(inner);
  const b = fold(outer);
  return a === b || a.startsWith(b.endsWith(p.sep) ? b : b + p.sep);
}

function startsWithPrefix(s, platform, p) {
  const pre = PREFIX[platform];
  return platform === 'win32' ? s.toLowerCase().startsWith(pre.toLowerCase()) : s.startsWith(pre);
}

/**
 * 단언 — 통과하면 `{ abs, real }` · 아니면 `TmpRmError`(reason). **지우지 않는다.**
 * opts: platform(기본 process.platform · win32 아니면 posix) · cwd(기본 process.cwd()) · repoRoot(기본 이 파일의 `..`)
 *       · protectedNames(시험이 합성 보호 이름을 **보태는** 자리 — 기본 보호 PROTECTED 는 못 뺀다 · 합집합 · 0391 N1).
 */
export function validate(abs, opts = {}) {
  const platform = (opts.platform || process.platform) === 'win32' ? 'win32' : 'posix';
  const p = platform === 'win32' ? path.win32 : path.posix;
  const cwd = opts.cwd === undefined ? process.cwd() : opts.cwd;
  const repoRoot = opts.repoRoot === undefined ? REPO_ROOT : opts.repoRoot;

  if (typeof abs !== 'string' || abs.length === 0) throw new TmpRmError('not-string');
  // ① 제어 문자
  if (hasControlChar(abs)) throw new TmpRmError('control-char', JSON.stringify(abs));
  // ② 절대 · 정규형 · 금지 꼴
  if (platform === 'win32' && abs.length === 2 && abs[1] === ':') throw new TmpRmError('bare-drive', abs);
  if (!p.isAbsolute(abs)) throw new TmpRmError('not-absolute', abs);
  const resolved = p.resolve(abs);
  if (resolved !== abs) throw new TmpRmError('not-normalized', 'resolve = ' + resolved);
  // ② 별칭 꼴(윈도) — 8.3 짧은 이름(`~`) · NTFS 스트림(드라이브 콜론 뒤 `:`) · 끝 점/공백 마디.
  //   글자는 달라도 같은 폴더로 풀린다(qa-0390 B1 실물: `LUMI-R~1` · `lumi-recover::$INDEX_ALLOCATION` 이 보호를 지났다).
  if (platform === 'win32') {
    const tail = abs.slice(2);
    const segs = tail.split(p.sep).filter((s) => s.length > 0);
    if (tail.includes(':') || tail.includes('~') || segs.some((s) => s.endsWith('.') || s.endsWith(' '))) {
      throw new TmpRmError('alias-form', abs);
    }
  }
  if (p.parse(abs).root === abs) throw new TmpRmError('drive-root', abs);
  const fold = (s) => (platform === 'win32' ? s.toLowerCase() : s);
  const protectedNames = [...PROTECTED, ...(opts.protectedNames || [])].map(fold);
  if (fold(abs) === fold(TMP_ROOT[platform])) throw new TmpRmError('tmp-root', abs);
  // ③-a 접두(글자)
  if (!startsWithPrefix(abs, platform, p)) throw new TmpRmError('outside-prefix', abs);
  const rest = abs.slice(TMP_ROOT[platform].length + 1);
  const first = rest.split(p.sep)[0];
  if (first.length <= 'lumi-'.length) throw new TmpRmError('prefix-only', abs);
  if (protectedNames.includes(fold(first))) throw new TmpRmError('recover-protected', first);
  // ④ cwd · 저장소 (글자)
  if (cwd && isInside(p.resolve(cwd), abs, p)) throw new TmpRmError('cwd-inside', cwd);
  if (repoRoot && isInside(p.resolve(repoRoot), abs, p)) throw new TmpRmError('repo-inside', repoRoot);
  // 있나
  let st;
  try { st = fs.lstatSync(abs); } catch { throw new TmpRmError('not-found', abs); }
  // ③-b realpath
  const real = fs.realpathSync.native(abs);
  if (!startsWithPrefix(real, platform, p)) throw new TmpRmError('realpath-outside', real);
  // 보호 이름 — realpath 쪽 첫 마디도 댄다(별칭 · 링크로 풀린 이름 · qa-0390 B1)
  const realFirst = real.slice(TMP_ROOT[platform].length + 1).split(p.sep)[0];
  if (protectedNames.includes(fold(realFirst))) throw new TmpRmError('recover-protected', 'realpath = ' + real);
  // ④ cwd · 저장소 (realpath 쪽)
  if (cwd) {
    let cwdReal = cwd;
    try { cwdReal = fs.realpathSync.native(cwd); } catch { /* 없는 cwd 는 글자 비교로 충분 */ }
    if (isInside(cwdReal, real, p) || isInside(cwdReal, abs, p)) throw new TmpRmError('cwd-inside', cwdReal);
  }
  // 대상 자신이 링크
  if (st.isSymbolicLink()) throw new TmpRmError('target-is-link', abs);
  if (!st.isDirectory()) throw new TmpRmError('not-directory', abs);
  return { abs, real };
}

/** `lstat` 훑기 — 링크 안으로는 내려가지 않는다. `linkPaths` = 안쪽 링크 경로(훑은 순서). */
export function survey(abs) {
  let links = 0;
  let files = 0;
  let dirs = 0;
  const linkPaths = [];
  const stack = [abs];
  while (stack.length) {
    const d = stack.pop();
    for (const name of fs.readdirSync(d)) {
      const q = path.join(d, name);
      const s = fs.lstatSync(q);
      if (s.isSymbolicLink()) { links++; linkPaths.push(q); }
      else if (s.isDirectory()) { dirs++; stack.push(q); }
      else files++;
    }
  }
  return { links, files, dirs, linkPaths };
}

function lstatOrNull(p) {
  try { return fs.lstatSync(p); } catch { return null; }
}

/** 링크 대상의 꼴 · 파일 수 — 따라가지 않는다(대상이 없음 · 링크 · 파일 · 폴더(파일 n)). 쓰기 0. */
function targetSignature(t) {
  const s = lstatOrNull(t);
  if (!s) return 'absent';
  if (s.isSymbolicLink()) return 'link';
  if (!s.isDirectory()) return 'file';
  return 'dir:' + survey(t).files;
}

/**
 * 끊는 API — **링크만** 지운다 · 링크가 아니면 던진다(측정 `api-probe.txt` a · f: 정션 → 링크만 · 진짜 폴더 → EPERM).
 * 이 파일에서 끊는 API 가 나오는 자리는 여기 하나다.
 */
export function unlinkOnly(p) {
  fs.unlinkSync(p);
}

/**
 * 안쪽 링크 하나를 끊는다 — ① 대상 경로 기록 ② 링크만 제거(`fs.unlinkSync` · 측정값) ③ 대상 파일 수 전 == 후.
 * 돌려줌 `{ link, target, outside, before, after }`. 어긋나면 TmpRmError.
 * opts.unlinkLink — **시험 전용** 주입 자리(경합 · 따라가는 API 흉내). CLI 는 넘기지 않는다.
 */
export function cutLink(link, opts = {}) {
  const platform = (opts.platform || process.platform) === 'win32' ? 'win32' : 'posix';
  const p = platform === 'win32' ? path.win32 : path.posix;
  const unlinkLink = opts.unlinkLink || unlinkOnly;
  let raw;
  try { raw = fs.readlinkSync(link); } catch (e) { throw new TmpRmError('link-unlink-failed', link + ' · readlink ' + (e && e.code)); }
  const target = p.resolve(p.dirname(link), raw);
  const outside = !startsWithPrefix(target, platform, p);
  const before = targetSignature(target);
  try { unlinkLink(link); } catch (e) { throw new TmpRmError('link-unlink-failed', link + ' · ' + (e && e.code)); }
  if (lstatOrNull(link)) throw new TmpRmError('link-remains', link);
  const after = targetSignature(target);
  if (after !== before) throw new TmpRmError('link-target-changed', target + ' · ' + before + ' → ' + after);
  return { link, target, outside, before, after };
}

/** 단언 → 훑기 → 정션 먼저 끊기 → 링크 0 재확인 → rmSync → 뒤 단언. 돌려줌 `{ cut, kept, removed: 1, links, files, dirs, targets }`. */
export function tmpRm(abs, opts = {}) {
  validate(abs, opts);
  const { linkPaths, ...counts } = survey(abs);
  const targets = [];
  for (const link of linkPaths) targets.push(cutLink(link, opts));
  const kept = targets.filter((t) => t.before === t.after).length;
  const again = survey(abs);
  if (again.links !== 0) throw new TmpRmError('link-remains', '재훑기 링크 ' + again.links + ' · ' + again.linkPaths.join(' ; '));
  fs.rmSync(abs, { recursive: true, force: false });
  if (fs.existsSync(abs)) throw new TmpRmError('still-exists', abs);
  return { cut: targets.length, kept, removed: 1, ...counts, targets };
}

export function formatResult(r) {
  return '끊음 ' + r.cut + ' · 대상 보존 ' + r.kept + '/' + r.cut + ' · 지움 ' + r.removed + ' · 안쪽 링크 ' + r.links + ' · 파일 ' + r.files;
}

if (isMain(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.length !== 1) {
    console.error('사용: node tools/tmp-rm.mjs <절대경로>   (인자 하나 · 받은 수 ' + args.length + ')');
    process.exit(2);
  }
  try {
    console.log(formatResult(tmpRm(args[0])));
  } catch (e) {
    console.error('거부: ' + (e instanceof TmpRmError ? e.message : 'error — ' + (e && e.message)));
    process.exit(1);
  }
}
