/**
 * 0220 조건 4-b — **정규식 리터럴 안의 제어문자** 저장소 전수.
 *
 * ★**왜 — 이 저장소가 세 번째 만나는 형태다**:
 *   ① `golden-lint` 정규식의 리터럴 백스페이스(`CLAUDE.md` 「문자열을 구조로 해석하는 코드」) ·
 *   ② `0216-ds-display-reach.mjs` 의 0x00·0x01(`0219` 6-1 · `file(1)` 이 「data」로 읽어 드러났다) ·
 *   ③ `web/screens/room-ritual-wait.test.mjs:80` 의 0x08 둘(`0219` 6-2 · `0220` 조건 4-a 로 고쳤다).
 *   ★**세 번이면 버릇이고, 버릇은 기계로 잡는다** — 회귀로 잠근다.
 *
 * ★**두 갈래를 가른다**(뭉치면 답이 거짓이 된다):
 *   · **결함** — `\b`·`\0`·`\x1b` 를 쓰려다 **바이트가 박힌** 자리. 문법은 성공하고 뜻이 틀린다
 *     (정규식에서 0x08 은 낱말 경계가 아니라 「백스페이스 글자」다 — 어떤 HTML 에도 안 맞는다).
 *   · **의도된 구분자** — NUL 을 **일부러** 조인 구분자로 쓰는 셋(`ds-bundle.test`·`0208-ds-bundle-measure`·
 *     `output-hygiene`). ⇒ 어긋남이 아니다. ★**등재하고 센다**(면제는 세고 적는다).
 *
 * ⚠️★**이 자가 보는 것 / 안 보는 것**:
 *   본다   `.mjs`·`.js` 소스의 **모든 제어문자**(0x00~0x08 · 0x0b · 0x0c · 0x0e~0x1f · 0x7f).
 *          탭(0x09)·개행(0x0a)·CR(0x0d)은 뺀다(CR 은 `qa` 의 다른 축이 본다).
 *   안 본다 · **정규식인지 아닌지의 정밀 판정** — 정규식 리터럴을 완벽히 파싱하지 않는다.
 *            대신 **그 줄에 정규식 리터럴이나 `RegExp(` 가 있나**로 어림하고 그 사실을 적는다.
 *          · `.json`·`.md`·`.php`·`.css` — 이 회차의 범위 밖(정규식이 사는 곳이 아니다).
 *          · **문자열로 조립한 정규식**(`new RegExp(BS + …)`) — 우리가 **일부러** 쓰는 형태다.
 *
 * ⚠️★★**자기 참조로 두 번 걸렸다**(값으로 남긴다): 첫 판은 범위를 정규식 **리터럴**로 써서
 *   `[0x00-0x1f 0x7f]` 이 **리터럴 바이트**가 됐고 이 자가 **자기 자신을 결함으로 물었다**.
 *   두 번째 판은 이스케이프로 고쳤는데 **편집기를 거치며 또 바이트가 됐다**.
 *   ⇒ ★**정규식을 문자열로 세운다** — `'\\u0000'` 은 여섯 글자짜리 ASCII 라 바이트가 박힐 자리가 없다.
 *   ★검사하는 교훈을 **자기부터** 지킨다(등재로 빼면 「자기 참조라 면제」가 되지만 이건 고칠 수 있는 결함이었다).
 *
 * ⛔고치지 않는다 — **센다**. 산출은 목록이다.
 *
 * 실행: node tools/measure/0220-ctrlchar-scan.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 훑는 곳 — 정규식이 사는 곳 전부. */
export const SCAN_DIRS = Object.freeze(['tools', 'web', 'engine', 'scripts', join('.claude', 'skills'), 'tests']);

/** 제어문자 — ⛔탭·개행·CR 은 뺀다(각각 다른 축이 본다). ★뺀 것을 적어 둔다. */
export const EXCLUDED_CODES = Object.freeze([0x09, 0x0a, 0x0d]);
export const isControl = (c) => (c < 0x20 || c === 0x7f) && !EXCLUDED_CODES.includes(c);

/** ★범위를 **문자열로** 세운다(위 ⚠️ — 리터럴로 쓰면 이 자가 자기를 문다). */
export const CTRL_RE_SOURCE = '[\\u0000-\\u001f\\u007f]';
export const showControls = (s) => String(s).replace(
  new RegExp(CTRL_RE_SOURCE, 'g'),
  (m) => `<0x${m.charCodeAt(0).toString(16).padStart(2, '0')}>`,
);

/**
 * ★**의도된 구분자** — 등재(면제는 세고 적는다). `0219` 6-1 이 읽어서 확인한 셋.
 * ⛔여기 없는 것이 나오면 **결함 후보**다(등재로 조용히 늘리지 않는다).
 */
export const INTENDED = Object.freeze([
  { file: 'tools/ds-bundle.test.mjs', why: 'NUL 을 **일부러** 조인 구분자로 쓴다(`0219` 6-1 읽어서 확인)' },
  { file: 'tools/measure/0208-ds-bundle-measure.mjs', why: '같은 형태 — NUL 구분자' },
  { file: 'tools/output-hygiene.mjs', why: '같은 형태 — NUL 구분자' },
]);
export const intendedFile = (rel) => INTENDED.find((x) => x.file === rel.replace(/\\/g, '/')) || null;

const listFiles = (dir) => {
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { if (f !== 'node_modules' && f !== '.git') walk(p); continue; }
      if (/\.(mjs|js)$/.test(f)) out.push(p);
    }
  };
  walk(dir);
  return out;
};

/** 그 줄이 **정규식을 세우는 줄**로 보이나 — 어림이다(그 사실을 산출에 적는다). */
export const looksRegex = (line) => /\/[^/\s].*\/[gimsuy]*|RegExp\s*\(/.test(line);

export function scan(root = ROOT) {
  const files = SCAN_DIRS.flatMap((d) => listFiles(join(root, d)));
  const hits = [];
  for (const p of files) {
    const src = readFileSync(p, 'utf8');
    const rel = relative(root, p).replace(/\\/g, '/');
    src.split('\n').forEach((line, i) => {
      const codes = [];
      for (let k = 0; k < line.length; k += 1) {
        const c = line.charCodeAt(k);
        if (isControl(c)) codes.push(c);
      }
      if (!codes.length) return;
      hits.push({
        file: rel,
        line: i + 1,
        codes: [...new Set(codes)].map((c) => `0x${c.toString(16).padStart(2, '0')}`),
        n: codes.length,
        inRegex: looksRegex(line),
        intended: intendedFile(rel),
        text: showControls(line).trim().slice(0, 110),
      });
    });
  }
  const intended = hits.filter((h) => h.intended);
  const defects = hits.filter((h) => !h.intended);
  return { files: files.length, hits, intended, defects };
}

if (isMain(import.meta.url)) {
  const r = scan();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('훑은 파일', `${r.files} (${SCAN_DIRS.join(' · ')})`);
  say('제어문자 든 줄', r.hits.length);
  say('★의도된 구분자(등재 면제)', `${r.intended.length}줄 / 파일 ${[...new Set(r.intended.map((h) => h.file))].length}`);
  for (const f of INTENDED) {
    const n = r.intended.filter((h) => h.file === f.file).length;
    say(`   ${f.file}`, `${n}줄 — ${f.why}`);
  }
  say('★결함 후보', r.defects.length);
  console.log('');
  if (r.defects.length) {
    console.log('| 파일:줄 | 코드 | 정규식 줄인가 | 줄 |');
    console.log('|---|---|---|---|');
    for (const h of r.defects) {
      console.log(`| ${h.file}:${h.line} | ${h.codes.join(' ')} ×${h.n} | ${h.inRegex ? '**그렇다**' : '아니다'} | \`${h.text}\` |`);
    }
  } else {
    console.log('  ★**결함 후보 0** — 제어문자가 든 줄은 전부 **등재된 의도**다.');
  }
  console.log('');
  console.log('⚠️ 안 본 것: 정규식 리터럴의 **정밀 파싱**(줄 단위 어림) · `.json`·`.md`·`.php`·`.css` ·');
  console.log('   문자열로 조립한 정규식(`new RegExp(BS + …)` — 우리가 **일부러** 쓰는 형태) · 탭·개행·CR(다른 축).');
  console.log('');
  console.log(r.defects.length ? 'FAIL' : 'PASS');
  process.exit(r.defects.length ? 1 : 0);
}
