/**
 * 0232 조건 4-b — ★**전수: 문자열 안의 코드를 실물로 세는 자가 몇인가.**
 *
 * ★**왜** — `0226-abs-census` 가 **문자열 안의 단언**을 진짜 단언으로 세고 있었다(`0231` 조건 3 이 잡았다).
 *   ⇒ ★**인용된 코드는 코드가 아니다.** 같은 병이 또 있나를 **전수로** 연다.
 *
 * ★**무엇을 「같은 병」으로 보나**(술어를 먼저 적는다):
 *   그 자가 **소스를 글자로 훑으면서**(`readFileSync` + 정규식) **코드 꼴**을 세는데,
 *   ★**그 자리가 문자열 안인지 안 묻는다** ⇒ 인용된 코드가 실물로 센다.
 *   ⇒ 셋을 다 만족해야 후보다: ⓐ 소스를 읽는다 · ⓑ **코드 꼴**을 정규식으로 문다 ·
 *     ⓒ **문자열을 안 지우고 · 자리도 안 묻는다**.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **정규식이 무엇을 무는지**는 안 읽는다 — 「코드 꼴」은 **패턴 모양**으로 어림한다 ⇒ **후보**다.
 *   · 문자열을 **다른 방법으로** 피하는 자(파서를 쓰거나 줄을 미리 거르는 자)는 **오탐**으로 잡힐 수 있다
 *     ⇒ ★**읽어서 뺀 것을 등재**한다(`0212`·`0232` 조건 1 과 같은 규약).
 *   · `.test.mjs`(잠금)는 **자기 합성 입력**이 많다 — 따로 센다.
 *
 * ⛔**고치지 않는다 — 센다**(발주 4-b · ★0 이면 0 도 값이다).
 *
 * 실행: node tools/measure/0232-quoted-code.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { stringSpans, inString } from './0226-abs-census.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** ⓑ **코드 꼴을 무는 정규식** — 소스에 적힌 패턴이 **JS 문법 조각**을 가리키나. */
/**
 * ⓑ **코드 꼴을 무는 정규식** — ⛔**괄호 같은 약한 신호는 안 쓴다**.
 * ⚠️첫 판은 「정규식에 `\(` 가 있나」까지 셌고 **후보가 51** 이 나왔다 — 거의 모든 스캐너가 걸렸다.
 *   ★**그건 잣대가 아니라 소쿠리다**(`0226` 의 「굵은 수 소쿠리」와 같은 형태) ⇒ **코드 토큰**으로 좁힌다.
 */
/**
 * ⓑ **코드 토큰을 무는 정규식** — ★**좁은 잣대**와 **넓은 잣대**를 갈라 둔다(둘 다 찍는다).
 *
 * ⚠️첫 판은 「정규식에 `\(` 가 있나」까지 셌고 **후보 51** 이 나왔다 — 거의 모든 스캐너가 걸렸다.
 *   좁혀서 **22**. 그래도 `function`·`export` 는 **주석·설명에도 흔한 낱말**이라 헐겁다.
 *   ⇒ ★**좁은 잣대는 `assert` 하나**다 — 그것만이 「**코드 구조를 센다**」를 분명히 뜻한다.
 *   ⛔넓은 잣대의 수도 **버리지 않고 같이 적는다**(0 으로도, 답으로도 쓰지 않는다).
 */
export const TIGHT_SHAPE = [
  { id: 'assert', re: /\/[^/\n]*assert\\?\.[^/\n]*\// },
];
export const WIDE_SHAPE = [
  { id: 'import', re: /\/[^/\n]*(?:import|require)\\?[\s(][^/\n]*\// },
  { id: 'export', re: /\/[^/\n]*export\\?\\?s[^/\n]*\// },
  { id: 'function', re: /\/[^/\n]*(?:function\\?\\?s|=>)[^/\n]*\// },
];
export const CODE_SHAPE = [...TIGHT_SHAPE, ...WIDE_SHAPE];

/** ⓐ **소스를 훑나** — `.mjs`·`.js` 를 대상으로 고르는 자만. 문서·JSON 만 읽는 자는 이 병이 아니다. */
export const SCANS_SOURCE = /\.mjs['"`)\]]|\.js['"`)\]]|endsWith\(['"`]\.m?js/;

/** ⓒ **문자열을 피하나** — 지우거나(`stripComments`·`stripStrings`·직접 replace) 자리를 묻거나(`inString`). */
export const AVOIDS_STRINGS = /stripStrings|stripComments|stringSpans|inString|strip-strings|replace\(\s*\/'\(\?:/;

const SKIP = new Set(['node_modules', '.git', '_workspace', 'worktrees']);
const walk = (dir, out = []) => {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    if (SKIP.has(f)) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { walk(p, out); continue; }
    if (f.endsWith('.mjs')) out.push(p);
  }
  return out;
};

/**
 * ★**읽어서 뺀 것** — 후보로 걸렸지만 **읽어 보니 그 병이 아닌** 자리. ⛔사유를 적고 센다.
 * ⚠️등재는 **근거를 확인**한다(그 파일이 실제로 후보로 걸려야 한다 · 아니면 던진다).
 */
export const READ_OUT = Object.freeze([
  {
    file: 'tools/count-locks.test.mjs',
    why: '★그 자의 **잠금**이다 — 자기 `COUNT_LOCK_RE` 를 **합성 입력**에 먹여 본다(`L6`). 세는 자가 아니라 **재는 자**다',
  },
  {
    file: 'tools/measure/0226-self-exclusion.mjs',
    why: '★**내 잣대의 오탐**이다 — 그 자는 `isSelfScan` **정의**를 찾지 단언을 안 센다. '
      + '내 정규식이 `needle: "…/hollow-assert.test.mjs"` 의 **슬래시 둘 사이**를 정규식 리터럴로 오인했다',
  },
]);

/** ⛔등재는 **근거를 확인**한다 — 후보로 걸려야 「뺐다」가 참이다(아니면 던진다). */
export function verifyReadOut(cands) {
  const names = new Set(cands.map((c) => c.file));
  for (const r of READ_OUT) {
    if (!names.has(r.file)) throw new Error(`0232-quoted-code: 등재했는데 후보가 아니다 — ${r.file}(잣대가 바뀌었나)`);
  }
  return READ_OUT.length;
}

export function scan() {
  const cands = [];
  for (const p of walk(join(ROOT, 'tools'))) {
    const rel = relative(ROOT, p).replace(/\\/g, '/');
    if (rel === 'tools/measure/0232-quoted-code.mjs') continue;        // ⛔자기 자신(열 번째 자기 참조)
    const src = readFileSync(p, 'utf8');
    if (!/readFileSync|readdirSync/.test(src)) continue;               // 파일을 읽나
    if (!SCANS_SOURCE.test(src)) continue;                             // ⓐ **소스**를 훑나
    const shapes = CODE_SHAPE.filter((s) => s.re.test(src)).map((s) => s.id);
    if (!shapes.length) continue;                                      // ⓑ 코드 **토큰**을 무나
    const avoids = AVOIDS_STRINGS.test(src);                           // ⓒ 문자열을 피하나
    if (avoids) continue;
    cands.push({ file: rel, shapes, isLock: rel.endsWith('.test.mjs') });
  }
  return cands.sort((a, b) => a.file.localeCompare(b.file));
}

if (isMain(import.meta.url)) {
  const cands = scan();
  const tightIds = new Set(TIGHT_SHAPE.map((s) => s.id));
  const tight = cands.filter((c) => c.shapes.some((s) => tightIds.has(s)));
  verifyReadOut(tight);
  const out = new Set(READ_OUT.map((r) => r.file));
  const remaining = tight.filter((c) => !out.has(c.file));
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);

  say('훑은 자', walk(join(ROOT, 'tools')).length);
  say('넓은 잣대 후보', `${cands.length} ⚠️**헐겁다** — 답으로 안 쓴다(수는 버리지 않는다)`);
  console.log('');
  say('★좁은 잣대 후보(`assert`)', tight.length);
  say('  읽어서 뺀 것', `${READ_OUT.length} (근거 확인함)`);
  say('★남은 것', `${remaining.length} ← **이 수가 답이다**`);
  console.log('');
  if (remaining.length) {
    console.log('| 자 | 무는 코드 꼴 | 갈래 |');
    console.log('|---|---|---|');
    for (const c of remaining) console.log(`| \`${c.file}\` | ${c.shapes.join(' · ')} | ${c.isLock ? '잠금' : '자'} |`);
  } else {
    console.log('★**남은 것 0** — 같은 병이 더 없다(0 도 값이다).');
  }
  console.log('');
  console.log('★읽어서 뺀 것:');
  for (const r of READ_OUT) console.log(`   ${r.file} — ${r.why}`);
  console.log('');
  console.log('⚠️ 안 본 것: 정규식이 **무엇을 무는지**는 안 읽는다(패턴 모양으로 어림 ⇒ **후보**다) ·');
  console.log('   넓은 잣대는 **소쿠리**라 답으로 안 쓴다(수는 버리지 않고 위에 적었다) ·');
  console.log('   문자열을 **다른 방법으로** 피하는 자는 오탐으로 잡힐 수 있다(⇒ 읽어서 뺀 것을 등재).');
  console.log('');
  console.log('⛔**세기만 했다** — 하나도 안 고쳤다.');
  console.log('');
  console.log('PASS');
}
