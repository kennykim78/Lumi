/**
 * 0214 조건 3 — **`.test.js` 키 축을 가른다**(`0213 §4` 등재 · ⛔`contract` 규칙 변경 0).
 *
 * ★`contract` 의 키 스캔은 `web/`·`public/` 의 `.js`·`.html` 을 **전부** 본다 — **테스트 파일도**.
 *   (넓힌 맵 축만이 아니라 원래의 `t('…')` 축도 그렇다 · `0212` 가 만든 문제가 아니다.)
 *   ⇒ **「테스트에만 있는 키」가 「살아 있다」로 잡히는 길**이 열려 있다. 이 자는 **얼마나 큰지**만 잰다.
 *
 * 세는 것: 쓰인 키 전부 · 그중 **테스트에만** 있는 것 · **제품에도** 있는 것 · 목록.
 * ⛔고치지 않는다 — 고칠지는 수를 보고 감독이 정한다.
 *
 * ⚠️안 보는 것: 동적 키 · 조립 키 · `web/`·`public/` 밖 · **도달성**(그건 `0212-map-reach` 축이다).
 * ⚠️`.static.js`(컴프 미러)는 **제품 쪽으로 센다** — 런타임에 안 돌지만 테스트도 아니다(갈래를 적어 둔다).
 *
 * 실행: node tools/measure/0214-test-keys.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const rel = (p) => relative(ROOT, p).replace(/\\/g, '/');
const walk = (d, out = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(jsx?|tsx?|html)$/.test(e.name)) out.push(p);
  }
  return out;
};
const files = [join(ROOT, 'web'), join(ROOT, 'public')].flatMap((d) => walk(d));

const flat = (obj, prefix, set) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key, set);
    else set.add(key);
  }
  return set;
};
const baseKeys = flat(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')), '', new Set());

const T_RE = /\bt\(\s*['"`]([^'"`]+)['"`]/g;
const MAP_BODY_RE = /=\s*(?:Object\.freeze\()?\{([^{}]*)\}/g;
const MAP_PAIR_RE = /(?:^|[,{\s])(?:[A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*['"]([A-Za-z][\w]*(?:\.[\w]+)+)['"]/g;

export const isTest = (p) => /\.test\.[jt]sx?$/.test(p);

/**
 * ★`extra` — **합성 파일**을 스캔에 얹는다(`{path, src}`). 회귀 잠금이 쓴다:
 *   테스트에만 있는 가짜 키를 하나 넣어 **잣대가 실제로 무는지** 보인다(`0216` 조건 4-a).
 *   ⛔실제 파일을 만들지 않는다 — 만들면 그 파일이 곧 그 결함이다.
 */
export function audit(extra = []) {
  const inTest = new Map();     // key -> [files]
  const inProd = new Map();
  const push = (m, k, f) => { if (!m.has(k)) m.set(k, []); m.get(k).push(f); };
  const scan = [
    ...files.map((f) => ({ path: rel(f), src: readFileSync(f, 'utf8') })),
    ...extra,
  ];
  for (const { path, src } of scan) {
    const bucket = isTest(path) ? inTest : inProd;
    T_RE.lastIndex = 0;
    let m;
    while ((m = T_RE.exec(src))) push(bucket, m[1], path);
    MAP_BODY_RE.lastIndex = 0;
    let b;
    while ((b = MAP_BODY_RE.exec(src))) {
      const vals = [];
      MAP_PAIR_RE.lastIndex = 0;
      let p;
      while ((p = MAP_PAIR_RE.exec(b[1]))) vals.push(p[1]);
      if (!vals.length || !vals.every((v) => baseKeys.has(v))) continue;
      for (const v of vals) push(bucket, v, path);
    }
  }
  const used = new Set([...inTest.keys(), ...inProd.keys()].filter((k) => baseKeys.has(k)));
  return {
    files: scan, inTest, inProd, used, baseKeys,
    testOnly: [...used].filter((k) => inTest.has(k) && !inProd.has(k)).sort(),
    both: [...used].filter((k) => inTest.has(k) && inProd.has(k)),
  };
}

/* ⚠️출력은 **직접 실행할 때만** — 회귀 잠금(`0216-guards.test.mjs`)이 이 모듈을 불러 쓴다. */
if (isMain(import.meta.url)) {
  const { inTest, used, testOnly, both } = audit();
  const say = (k, v) => console.log(`${k.padEnd(28)} ${v}`);
  say('스캔 파일', `${files.length} (테스트 ${files.filter(isTest).length} · 제품 ${files.filter((f) => !isTest(f)).length})`);
  say('i18n ko 키', baseKeys.size);
  say('쓰인 키(정의된 것만)', used.size);
  say('  테스트에도 있는 키', inTest.size);
  say('  ★테스트에만 있는 키', testOnly.length);
  say('  테스트·제품 둘 다', both.length);
  console.log('');
  console.log('── 테스트에만 있는 키 ─────────────────────────────');
  if (!testOnly.length) console.log('  없음');
  for (const k of testOnly) console.log(`  ${k.padEnd(34)} ${inTest.get(k).join(' · ')}`);
  console.log('');
  console.log('⛔`contract` 규칙은 안 고쳤다 — 고칠지는 이 수를 보고 감독이 정한다.');
}
