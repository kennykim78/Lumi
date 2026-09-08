/**
 * 0212 조건 3-b — **키 맵 23 의 도달성**(`0211 §4` 이 「맵이 살아 있는지는 안 본다」로 남긴 자리).
 *
 * ★`0210` 이 추출기를 넓혀 **맵 값 78 키**를 orphan 목록에서 뺐다. 그런데 **맵 자체가 죽은 모듈에
 *   있으면** 그 맵이 살린 키도 실은 죽은 것이다 ⇒ 「도달성」을 `0204` 방식으로 한 번 더 좁힌다:
 *     ① 진입점에서 **import 그래프**로 도달하는 파일인가
 *     ② 그 안에서 맵을 **감싸는 함수**가 호출되는가(맵이 최상위면 ①로 끝)
 *
 * ⇒ 갈래 셋으로 가른다(합이 옛 317 이라야 한다):
 *     · **진짜 죽음** — 어디서도 안 쓰인다(지금 `unused` 239)
 *     · **맵이 살림** — 살아 있는 맵의 값
 *     · **맵이 죽어서 다시 죽음** — 맵은 있는데 그 맵이 안 닿는다
 *
 * ⚠️★**안 보는 것**: 동적 import · 문자열 조립 키 · 감싸는 함수가 **자기 파일 안에서만** 불리는 경우의
 *   그 호출부까지의 도달성(한 단계만 좁힌다 — `0204` 와 같은 깊이다) · 맵이 **조건부로** 안 도는 경우.
 *
 * 실행: node tools/measure/0212-map-reach.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, resolve, relative, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const rel = (p) => relative(ROOT, p).replace(/\\/g, '/');
const ENTRIES = ['web/app.js', 'web/join.js'].map((f) => join(ROOT, f)).filter((f) => existsSync(f));

/* ── ① import 그래프 ─────────────────────────────────────────────────── */
const reachable = new Set();
function walkImports(f) {
  if (reachable.has(f) || !existsSync(f)) return;
  reachable.add(f);
  const src = readFileSync(f, 'utf8');
  const add = (spec) => {
    let p = resolve(dirname(f), spec);
    if (!existsSync(p) && existsSync(`${p}.js`)) p = `${p}.js`;
    walkImports(p);
  };
  for (const m of src.matchAll(/(?:^|\n)\s*(?:import[\s\S]*?from|export[\s\S]*?from)\s*['"](\.[^'"]+)['"]/g)) add(m[1]);
  for (const m of src.matchAll(/import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) add(m[1]);
}
for (const e of ENTRIES) walkImports(e);

/* ── 파일 훑기 ───────────────────────────────────────────────────────── */
const walk = (d, out = []) => {
  for (const e of readdirSync(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(jsx?|html)$/.test(e.name)) out.push(p);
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

/** ② 맵을 감싸는 함수 — 맵 앞에서 가장 가까운 `function NAME(`. 없으면 최상위. */
function enclosingFn(src, index) {
  const head = src.slice(0, index);
  const m = [...head.matchAll(/(?:^|\n)(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)].pop();
  if (!m) return null;
  // 그 함수가 맵 앞에서 이미 닫혔으면 맵은 최상위다 — 중괄호 균형으로 어림한다.
  const after = head.slice(m.index);
  let depth = 0;
  let seen = false;
  for (const ch of after) {
    if (ch === '{') { depth += 1; seen = true; }
    if (ch === '}') depth -= 1;
    if (seen && depth === 0) return null;
  }
  return m[1];
}

const literal = new Set();
const maps = [];
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  T_RE.lastIndex = 0;
  let m;
  while ((m = T_RE.exec(src))) literal.add(m[1]);
  MAP_BODY_RE.lastIndex = 0;
  let b;
  while ((b = MAP_BODY_RE.exec(src))) {
    const vals = [];
    MAP_PAIR_RE.lastIndex = 0;
    let p;
    while ((p = MAP_PAIR_RE.exec(b[1]))) vals.push(p[1]);
    if (!vals.length || !vals.every((v) => baseKeys.has(v))) continue;
    const fn = enclosingFn(src, b.index);
    const calls = fn
      ? files.reduce((n, g) => {
        const s = readFileSync(g, 'utf8');
        const re = new RegExp(`(?<![\\w$.])${fn}\\s*\\(`, 'g');
        return n + [...s.matchAll(re)].length;
      }, 0) - 0
      : null;
    maps.push({
      file: rel(f),
      line: src.slice(0, b.index).split('\n').length,
      vals,
      fn,
      // 정의부(`function NAME(`)는 호출이 아니다 — 하나 뺀다.
      callSites: fn ? Math.max(0, calls - 1) : null,
      moduleReachable: reachable.has(f),
    });
  }
}

for (const m of maps) m.alive = m.moduleReachable && (m.fn === null || m.callSites > 0);

const savedAliveAll = new Set();
const savedDeadAll = new Set();
for (const m of maps) for (const v of m.vals) (m.alive ? savedAliveAll : savedDeadAll).add(v);
for (const v of savedAliveAll) savedDeadAll.delete(v);    // 한 곳이라도 살아 있으면 산 것이다

/* ★갈래는 **옛 `unused` 317 을 나누는 것**이다 — `t('…')` 로도 쓰이는 키는 애초에 317 에 없었다.
 *   그 키를 「맵이 살림」에 넣으면 합이 317 을 넘는다(실측: 처음에 322 가 나왔다). ⇒ 리터럴을 먼저 뺀다. */
const savedAlive = new Set([...savedAliveAll].filter((k) => !literal.has(k)));
const savedDead = new Set([...savedDeadAll].filter((k) => !literal.has(k)));
const alsoLiteral = savedAliveAll.size + savedDeadAll.size - savedAlive.size - savedDead.size;

const trulyDead = [...baseKeys].filter((k) => !literal.has(k) && !savedAlive.has(k) && !savedDead.has(k));

const say = (k, v) => console.log(`${k.padEnd(28)} ${v}`);
say('진입점', ENTRIES.map(rel).join(' · '));
say('도달 파일', reachable.size);
say('키 맵', maps.length);
say('  살아 있는 맵', maps.filter((m) => m.alive).length);
say('  죽은 맵', maps.filter((m) => !m.alive).length);
console.log('');
say('★진짜 죽음', trulyDead.length);
say('★맵이 살림', savedAlive.size);
say('★맵이 죽어서 다시 죽음', savedDead.size);
say('합', `${trulyDead.length + savedAlive.size + savedDead.size} (옛 unused 317 과 대조)`);
say('맵 값 중 리터럴로도 쓰임', `${alsoLiteral} (317 에 애초에 없던 키 — 갈래에서 뺀다)`);
console.log('');
console.log('── 죽은 맵(있으면) ────────────────────────────────');
for (const m of maps.filter((x) => !x.alive)) {
  console.log(`  ${m.file}:${m.line}  fn=${m.fn ?? '(최상위)'} 호출부=${m.callSites ?? '-'} 모듈도달=${m.moduleReachable}  키 ${m.vals.length}`);
  console.log(`     ${m.vals.slice(0, 4).join(' · ')}${m.vals.length > 4 ? ' …' : ''}`);
}
if (!maps.some((x) => !x.alive)) console.log('  없음 — 맵 23 이 전부 도달한다');
