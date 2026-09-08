/**
 * 0210 조건 3-a — **넓힌 추출기가 무엇을 줄였나**(그리고 그것이 옳은가).
 *
 * ★발주 예상은 「317 → 314(정확히 그 셋)」이었는데 실측은 **317 → 239** 였다.
 *   ⇒ 「많이 줄었으니 좋다」로 넘기면 **오탐으로 부채를 지운 것**과 구별이 안 된다.
 *   이 자는 줄어든 키를 **하나씩 되짚어** 셋으로 가른다:
 *     ⓐ 정말 키 맵 안에 있다(파일·줄을 찍는다) · ⓑ `t('…')` 로도 이미 쓰이고 있었다(줄었으면 안 되는 것) ·
 *     ⓒ 어디에도 없다(★오탐 — 있으면 잣대가 넓다).
 *
 * ★안 보는 것: **그 맵이 살아 있는지**(도달성). 죽은 함수 안의 맵도 사용처로 센다 —
 *   도달성은 다른 축이고 `0204` 가 손으로 셌다. 그래서 여기 「사용됨」은 **「참조가 있다」**까지다.
 *
 * 실행: node tools/measure/0210-orphan-delta.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, normalize, relative } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const walk = (d, out = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(jsx?|tsx?|html)$/.test(e.name)) out.push(p);
  }
  return out;
};

const flat = (obj, prefix, set) => {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, key, set);
    else set.add(key);
  }
  return set;
};
const baseKeys = flat(JSON.parse(readFileSync(join(ROOT, 'i18n', 'ko.json'), 'utf8')), '', new Set());

const files = [join(ROOT, 'web'), join(ROOT, 'public')].flatMap((d) => walk(d));
const T_RE = /\bt\(\s*['"`]([^'"`]+)['"`]/g;
const MAP_BODY_RE = /=\s*(?:Object\.freeze\()?\{([^{}]*)\}/g;
const MAP_PAIR_RE = /(?:^|[,{\s])(?:[A-Za-z_$][\w$]*|['"][^'"]+['"])\s*:\s*['"]([A-Za-z][\w]*(?:\.[\w]+)+)['"]/g;

const literal = new Set();
const viaMap = new Map();   // key -> "file:line"
let maps = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  let m;
  T_RE.lastIndex = 0;
  while ((m = T_RE.exec(src))) literal.add(m[1]);
  MAP_BODY_RE.lastIndex = 0;
  let b;
  while ((b = MAP_BODY_RE.exec(src))) {
    const vals = [];
    MAP_PAIR_RE.lastIndex = 0;
    let p;
    while ((p = MAP_PAIR_RE.exec(b[1]))) vals.push(p[1]);
    if (!vals.length || !vals.every((v) => baseKeys.has(v))) continue;
    maps += 1;
    const line = src.slice(0, b.index).split('\n').length;
    for (const v of vals) if (!viaMap.has(v)) viaMap.set(v, `${relative(ROOT, f).replace(/\\/g, '/')}:${line}`);
  }
}

const before = [...baseKeys].filter((k) => !literal.has(k));
const after = before.filter((k) => !viaMap.has(k));
const gone = before.filter((k) => viaMap.has(k));

const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
say('i18n ko 키', baseKeys.size);
say('키 맵', `${maps} 개 · 값 ${viaMap.size} 키`);
say('unused 전', before.length);
say('unused 후', after.length);
say('줄어든 키', gone.length);
console.log('');
console.log('── 줄어든 키가 어느 맵에 있나(파일:줄) ─────────────');
const byFile = {};
for (const k of gone) { const at = viaMap.get(k); (byFile[at] ||= []).push(k); }
for (const [at, ks] of Object.entries(byFile).sort()) console.log(`  ${at.padEnd(34)} ${ks.length}  ${ks.slice(0, 4).join(' · ')}${ks.length > 4 ? ' …' : ''}`);

console.log('');
console.log('── 발주가 지목한 셋 · 남아야 할 둘 ─────────────────');
for (const k of ['report.section.summary', 'report.section.strengths', 'report.section.frictions']) {
  console.log(`  ${k.padEnd(30)} ${gone.includes(k) ? `✔ 줄었다 (${viaMap.get(k)})` : '✖ 안 줄었다'}`);
}
for (const k of ['report.section.hero', 'report.preview.hourNote']) {
  console.log(`  ${k.padEnd(30)} ${after.includes(k) ? '✔ 남았다(진짜 orphan)' : '✖ 사라졌다 — 오탐이다'}`);
}

/* ⓒ 오탐 검사 — 줄어든 키가 **정말 소스에 그 문자열로** 있는가(맵 파싱이 지어낸 것이 아닌가). */
const missing = gone.filter((k) => {
  const at = viaMap.get(k).split(':')[0];
  return !readFileSync(join(ROOT, at), 'utf8').includes(k);
});
console.log('');
say('★오탐(소스에 없음)', missing.length);
const fail = [];
if (missing.length) fail.push(`오탐 ${missing.length}: ${missing.slice(0, 5).join(' ')}`);
for (const k of ['report.section.summary', 'report.section.strengths', 'report.section.frictions']) {
  if (!gone.includes(k)) fail.push(`지목한 키가 안 줄었다: ${k}`);
}
for (const k of ['report.section.hero', 'report.preview.hourNote']) {
  if (!after.includes(k)) fail.push(`진짜 orphan 이 사라졌다: ${k}`);
}
console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
process.exit(fail.length === 0 ? 0 : 1);
