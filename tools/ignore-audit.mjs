/**
 * **무시 규칙 감사** — 「지금 아무도 안 읽는다」가 아직 참인가 (2026-08-11 신설).
 *
 * ★왜 — `_comp-import/` 무시는 `239a7eb`(07-08 · 컴프 스테이징 도입 커밋)에서
 *   *"아티팩트 · 병합 대상 아님"* 을 사유로 들어왔고 **그때는 맞았다** — 그 경로를 읽는 도구가 **0** 이었다.
 *   `comp-mirror-diff` · `comp-block-coverage` · `comp-coverage-matrix` · `qa-gate` comp 5축은
 *   **전부 그 뒤에 생겼고**, 그 결과 comp 5축이 **CI 에서 영구 SKIP** 이었다(2026-08-10 발견).
 *
 * > **제외·무시·예외 규칙의 정당화 전제는 시간이 지나면 깨지는데, 규칙 자체에는 만료가 없다.**
 * > 「FAIL 에 만료 조건을 붙여라」의 **무시 규칙 판**이다.
 *
 *   그래서 **읽는 도구 수를 센다.** `0 → 0` 이 아니면 **재검토 플래그**다.
 *   이 사건의 진짜 산출물은 `_comp-import` 하나를 고친 것이 아니라 **낡는 것을 잡는 축**이다.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**:
 *   본다   `.gitignore` · `.git/info/exclude` 의 **경로형 규칙**(주석·부정(`!`)·와일드카드 제외한 어간)이
 *          `tools/**` · `.claude/skills/**` · `web/**` · `engine/**` 소스에 **문자열로 등장하는 횟수**.
 *   안 본다 ① 변수로 조립한 경로 ② 런타임에만 정해지는 경로 ③ **읽기인지 쓰기인지**(등장만 센다)
 *          ④ 등장이 주석인지 코드인지 — 그래서 이 수는 **상한**이고 `0` 만이 강한 신호다.
 *   ⑤ 등재 안 한 무시 파일(예: 하위 디렉터리의 `.gitignore`)은 **원리적으로 안 본다** → 대상 N 을 찍는다.
 *
 *   node tools/ignore-audit.mjs
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const IGNORE_FILES = ['.gitignore', '.git/info/exclude'];
const SCAN_DIRS = ['tools', '.claude/skills', 'web', 'engine', 'locale'];

/** 규칙 줄 → 검색 어간. 주석·빈 줄·부정은 제외하고 와일드카드/슬래시를 벗긴다. */
export function stemsOf(text) {
  const out = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const stem = line.replace(/^\*\*\//, '').replace(/\/\*+$/, '').replace(/\/$/, '').replace(/^\//, '');
    if (!stem || stem.includes('*') || stem.length < 3) continue;   // 순수 글롭·너무 짧은 것은 노이즈
    out.push(stem);
  }
  return [...new Set(out)];
}

function sources(root) {
  const acc = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) { if (!/node_modules|\.git|worktrees/.test(p)) walk(p); }
      else if (/\.(mjs|js)$/.test(e)) acc.push(p);
    }
  };
  for (const d of SCAN_DIRS) walk(join(root, d));
  return acc;
}

export function audit(root = ROOT) {
  const files = sources(root);
  const blobs = files.map((f) => [f, readFileSync(f, 'utf8')]);
  const rows = [];
  let scanned = 0;
  for (const ig of IGNORE_FILES) {
    const p = join(root, ig);
    if (!existsSync(p)) continue;
    scanned += 1;
    for (const stem of stemsOf(readFileSync(p, 'utf8'))) {
      // ★`includes` 는 **접두/부분 오통과**한다(형태 기반 표 ②) — 이 도구 자신이 첫 판에 걸렸다:
      //   `dist`←`distance` · `.env`←`process.env` · `.expo`←`.exports` **3/7 이 오탐**이었다.
      //   경로 어간은 **경계로** 본다(앞: 영숫자/`_.-` 아님 · 뒤: 영숫자/`_-` 아님).
      const esc = [...stem].map((ch) => (/[A-Za-z0-9_/-]/.test(ch) ? ch : `\\${ch}`)).join('');
      const re = new RegExp(`(^|[^A-Za-z0-9_.-])${esc}([^A-Za-z0-9_-]|$)`);
      const readers = blobs.filter(([, s]) => re.test(s)).map(([f]) => f.replace(root, ''));
      rows.push({ ig, stem, readers: readers.length, sample: readers.slice(0, 3) });
    }
  }
  return { rows, sources: files.length, ignoreFiles: scanned };
}

if (isMain(import.meta.url)) {
  const r = audit();
  const flagged = r.rows.filter((x) => x.readers > 0);
  console.log(`무시 규칙 ${r.rows.length}개(파일 ${r.ignoreFiles}) · 소스 ${r.sources} 파일 스캔`
    + ` · **읽는 도구 있음 ${flagged.length}**`);
  for (const x of flagged.sort((a, b) => b.readers - a.readers)) {
    console.log(`  ⚑ ${x.stem}  ← ${x.readers} 곳  (${x.sample.join(' · ')}${x.readers > 3 ? ' …' : ''})`);
  }
  console.log('\n※ ⚑ 는 「지금 아무도 안 읽는다」 전제가 **깨졌다**는 뜻이다 — 무시할지 추적할지 다시 판단하라.');
  console.log('※ 이 수는 **상한**이다(주석 등장·쓰기 포함). `0` 만이 강한 신호다.');
  process.exit(0);   // 판정이 아니라 **재검토 플래그**다 — 빨갛게 만들지 않는다
}
