/**
 * 0224 조건 3-a — ★**「만드는 이름 ≠ 읽는 이름」 전수**(`tools/measure/`).
 *
 * ★**실물** — `0220-branch-audit.comboFinal` 이 객체를 `{agree, band}` 로 **만들고**
 *   바로 다음 줄에서 `s.sajuBand` 를 **읽었다**. `band` 는 `sajuBand` 가 아니다 ⇒ `undefined` ⇒
 *   `"align × undefined"` 같은 **유령 조합 셋**이 세어졌고, `0221` 이 그 12 를 보고했다.
 *   ★**문법은 성공하고 뜻이 틀린다** — 예외도 안 나고 테스트도 통과한다.
 *
 * ★**어떻게 찾나**(구조로 · 이름으로 걸지 않는다):
 *   한 함수 안에서 **객체 리터럴로 만든 키 집합**과, 그 **같은 스코프의 `x.키` 읽기**를 모아
 *   ⓐ 만들었는데 **한 번도 안 읽는 키**와 ⓑ 읽는데 **어디서도 안 만드는 키**를 낸다.
 *   ★ⓑ 가 위 병의 얼굴이다(만든 이름은 `band` 인데 읽는 이름이 `sajuBand`).
 *
 * ⚠️★★**이 자가 못 보는 것**(먼저 적는다 — 0 의 뜻이 갈린다):
 *   · **함수 밖에서 온 객체**(인자로 받은 트레이스·팩 등)의 키 — 만든 자리가 이 파일에 없다.
 *   · **동적 키**(`o[k]`) · 구조분해(`const {a} = o`) · 전개(`...o`) 로 만든 키.
 *   · 정규식이지 파서가 아니다 — 중첩 리터럴은 **바깥 것만** 본다.
 *   ⇒ 그래서 이 자의 0 은 **「이 문법으로는 없다」**이지 **「없다」가 아니다.**
 *
 * ⛔고치지 않는다 — **센다**. 산출은 목록이다.
 *
 * 실행: node tools/measure/0224-name-mismatch.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const SCAN_DIR = join(ROOT, 'tools', 'measure');

/** 함수 하나를 어림으로 자른다 — `function name(` 또는 `const name = (…) =>` 부터 다음 그것까지. */
export function chunks(src) {
  const lines = String(src).split('\n');
  const heads = [];
  lines.forEach((l, i) => {
    const m = l.match(/^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/)
      || l.match(/^\s*(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(/);
    if (m) heads.push({ name: m[1], at: i });
  });
  return heads.map((h, i) => ({
    name: h.name,
    from: h.at + 1,
    body: lines.slice(h.at, i + 1 < heads.length ? heads[i + 1].at : lines.length).join('\n'),
  }));
}

/** 객체 리터럴로 **만든** 키 — `{ a: 1, b }` 의 `a`·`b`. ⛔중첩은 바깥만(어림). */
export function madeKeys(body) {
  const out = new Set();
  for (const m of String(body).matchAll(/\{([^{}]*)\}/g)) {
    const inner = m[1];
    if (!/:/.test(inner) && !/^\s*[A-Za-z_$][\w$]*\s*(,\s*[A-Za-z_$][\w$]*\s*)*$/.test(inner)) continue;
    for (const p of inner.split(',')) {
      const k = p.match(/^\s*([A-Za-z_$][\w$]*)\s*:/) || p.match(/^\s*([A-Za-z_$][\w$]*)\s*$/);
      if (k) out.add(k[1]);
    }
  }
  return out;
}

/** `변수.키` 로 **읽은** 키 — 변수 이름별로 모은다. */
export function readKeys(body) {
  const byVar = new Map();
  for (const m of String(body).matchAll(/\b([a-z_$][\w$]*)\.([A-Za-z_$][\w$]*)\b/g)) {
    const [, v, k] = m;
    if (!byVar.has(v)) byVar.set(v, new Set());
    byVar.get(v).add(k);
  }
  return byVar;
}

/** 흔한 내장 멤버 — 「안 만든 키」로 세면 전건에 뜬다(★제외는 목록으로 적고 센다). */
export const BUILTIN = Object.freeze(['length', 'map', 'filter', 'push', 'join', 'slice', 'sort',
  'includes', 'has', 'get', 'set', 'add', 'split', 'trim', 'replace', 'match', 'test', 'reduce',
  'find', 'some', 'every', 'toString', 'startsWith', 'endsWith', 'padStart', 'padEnd', 'concat',
  'keys', 'values', 'entries', 'index', 'size', 'flatMap', 'forEach', 'toFixed', 'repeat']);

/**
 * ★★**병의 서명은 「같은 문장에서 만들고 바로 다음에서 읽는다」**이다.
 *
 * ⚠️첫 판은 **함수 전체**에서 만든 키를 모아 봤고 **오탐 10**을 냈다 — 전부 같은 뿌리다:
 *   그 객체는 **다른 함수에서** 만들어졌다(`rowsOf()` 의 행 · 정규식 match 객체).
 *   ⇒ 자를 좁힌다: **그 변수를 만든 그 대입문 안의 객체 리터럴**만 「만든 이름」으로 본다.
 *   (`comboFinal` 은 `const sides = f.agree ? [{agree, band}] : [f.a, f.b];` 였고 바로 아래에서 `s.sajuBand` 를 읽었다.)
 *   ⛔넓히면 「밖에서 온 객체」가 전부 걸려 **신호가 아니라 소음**이 된다.
 */
export function mismatches(src, file) {
  const out = [];
  for (const c of chunks(src)) {
    const body = String(c.body);
    /* `for (const s of X)` — 그리고 `X` 를 만든 **그 대입문**을 찾는다. */
    /* ⚠️★**도는 것은 그 변수 자체여야 한다** — `for (const p of t.positions)` 처럼 **멤버**를 돌면
     *   그 항목을 만든 자리는 `t` 의 대입문이 **아니다**(거기 리터럴은 함수 **인자**다).
     *   첫 판이 그걸 안 갈라 `drawSpread({spread,picks,…})` 의 인자 키를 「만든 이름」으로 봤다(오탐 7). */
    for (const loop of body.matchAll(/\bfor\s*\(\s*const\s+([a-z_$][\w$]*)\s+of\s+([a-z_$][\w$]*)\s*\)/g)) {
      const [, item, srcVar] = loop;
      const assign = body.match(new RegExp(`\\b(?:const|let)\\s+${srcVar}\\s*=\\s*([^;]*);`));
      if (!assign) continue;
      const rhs = assign[1];
      if (!/\{[^{}]*:/.test(rhs)) continue;          // 그 대입문에 **객체 리터럴이 없다** ⇒ 밖에서 온 것
      /* ⚠️★**전개(`...x`)가 있으면 만든 키를 다 모르는 것**이다 — 나머지가 밖에서 온다.
       *   ⇒ 「안 만든 키」를 셀 수 없다(첫 판이 이걸 안 갈라 오탐 3). */
      if (/\.\.\./.test(rhs)) continue;
      const made = madeKeys(rhs);
      if (!made.size) continue;
      /* ★그 리터럴이 **전부**를 만들지 않을 수 있다(`? [{…}] : [f.a, f.b]` 처럼 갈래가 둘).
       *   ⇒ 갈래가 섞였으면 **다른 갈래가 무엇을 담는지 모른다**는 사실을 같이 낸다. */
      const mixed = /\?[^:]*:/.test(rhs) && /\[[^\]]*[a-z_$][\w$]*\.[a-z_$]/i.test(rhs);
      const reads = readKeys(body).get(item) || new Set();
      for (const k of reads) {
        if (made.has(k) || BUILTIN.includes(k)) continue;
        out.push({ file, fn: c.name, at: c.from, varName: srcVar, item, read: k, made: [...made], mixed, rhs: rhs.trim().slice(0, 90) });
      }
    }
  }
  return out;
}

/**
 * ⚠️★**시험 파일은 안 훑는다** — 시험은 **합성 입력**을 리터럴로 담는다(이 자의 양성 대조가 바로
 *   `{agree, band}` + `s.sajuBand` 다). 훑으면 **자기 대조군을 결함으로 문다.**
 *   ★이 저장소가 **여섯 번째** 만나는 자기 참조다(`narrow-grammar`·`position-refs`·`copy-census`·
 *   `count-locks`·`hollow-assert` 에 이어) — 매번 **제외하고 센다**.
 */
export const isSelfScan = (f) => /\.test\.mjs$/.test(f);

export function scan(dir = SCAN_DIR) {
  const all = readdirSync(dir).filter((f) => f.endsWith('.mjs'));
  const files = all.filter((f) => !isSelfScan(f));
  const hits = [];
  for (const f of files) hits.push(...mismatches(readFileSync(join(dir, f), 'utf8'), f));
  return { files: files.length, skippedTests: all.length - files.length, hits };
}

if (isMain(import.meta.url)) {
  const r = scan();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  say('훑은 자', `${r.files} (시험 파일 ${r.skippedTests} 제외 — 합성 입력이라 자기 대조군을 문다)`);
  say('★「만든 이름 ≠ 읽는 이름」', r.hits.length);
  console.log('');
  if (r.hits.length) {
    console.log('| 파일 | 함수 | 도는 변수 | ★읽는데 안 만든 키 | 그 자리에서 만든 키 |');
    console.log('|---|---|---|---|---|');
    for (const h of r.hits) {
      console.log(`| ${h.file} | \`${h.fn}\` (:${h.at}) | \`${h.varName}\` | **\`${h.read}\`** | ${h.made.map((k) => `\`${k}\``).join(' · ')} |`);
    }
  } else {
    console.log('  ★**0** — 이 문법으로 찾을 수 있는 자리는 없다.');
  }
  console.log('');
  console.log('⚠️★**이 0 은 「없다」가 아니라 「이 문법으로는 없다」다.** 못 보는 것:');
  console.log('   · 함수 **밖에서 온** 객체(트레이스·팩)의 키 — 만든 자리가 그 파일에 없다');
  console.log('   · **동적 키**(`o[k]`) · 구조분해 · 전개로 만든 키');
  console.log('   · 정규식이지 파서가 아니다(중첩 리터럴은 바깥만)');
  console.log('   ⇒ `comboFinal` 형태는 문다(리터럴로 만든 배열을 돌며 `s.키` 를 읽는 자리).');
}
