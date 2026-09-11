/**
 * 0226 조건 3-b — **자기 참조 제외가 자마다 흩어져 있나.** 몇 군데에 **따로** 썼는지 세고,
 * 공용으로 뺄 수 있으면 한 자리로. ⛔**0 이면 0 이다**(억지로 합치지 않는다).
 *
 * ★**왜 묻나** — 같은 형태가 여섯 번 났다(`narrow-grammar`·`position-refs`·`copy-census`·
 *   `count-locks`·`hollow-assert`·`0224-name-mismatch`). 도구가 **자기 출력을 세면 수가 거짓이 된다.**
 *
 * ★**두 방향으로 본다**(한 방향이면 「등재했는데 코드가 없다」나 「코드가 있는데 등재가 없다」를 못 본다):
 *   ① **등재 → 실물**: 아래 표의 근거 줄이 실제로 그 파일에 **있나**(없으면 던진다).
 *   ② **실물 → 등재**: 저장소를 훑어 나온 `isSelfScan` 정의가 표에 **다 있나**(없으면 던진다).
 *
 * ⚠️★**이 자가 못 보는 것**: 이름이 `isSelfScan` 이 **아닌** 제외는 ②가 못 본다 —
 *   ②는 **이름**을 보고 ①은 **손 등재**다. ⇒ 새 도구가 다른 이름으로 쓰면 여기 안 잡힌다(적어 둔다).
 *   그래서 ②의 목적은 「전수」가 아니라 **「등재가 실물보다 좁아지지 않게」**다.
 *
 * 실행: node tools/measure/0226-self-exclusion.mjs
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/**
 * ★**등재** — 「자기 참조 제외」가 일어난 자리. `how` 가 둘로 갈린다:
 *   `코드` = 그 자가 **제외 술어를 직접 썼다**(합칠 수 있는 후보) ·
 *   `등재` = 코드가 아니라 **사람이 읽고 등재로 풀었다**(합칠 대상이 아니다 — 술어가 아예 없다).
 */
export const OCCURRENCES = Object.freeze([
  {
    tool: 'tools/count-locks.mjs',
    how: '코드',
    needle: 'export const isSelfScan = (file, subject)',
    predicate: '`X.test.mjs` 가 **자기 짝 `X.mjs` 의 인구조사를 부른** 줄인가(파일 **둘**을 본다)',
    why: '자기 도구의 시험이 자기 census 를 불러 그 수를 잠그면 **자기 출력을 잠그는 것**이다',
  },
  {
    tool: 'tools/measure/0224-name-mismatch.mjs',
    how: '코드',
    needle: 'export const isSelfScan = (f)',
    predicate: '**아무** `.test.mjs` 인가(파일 **하나**만 본다 · 짝을 안 따진다)',
    why: '시험이 가짜 이름을 일부러 만들어 두므로 훑으면 전부 오탐이 된다',
  },
  { tool: 'tools/narrow-grammar.mjs', how: '등재', at: 'tools/count-locks.mjs', needle: '`narrow-grammar`' },
  { tool: 'tools/position-refs.mjs', how: '등재', at: 'tools/count-locks.mjs', needle: "at: 'tools/position-refs.test.mjs'" },
  { tool: 'tools/copy-census.mjs', how: '등재', at: 'tools/count-locks.mjs', needle: "at: 'tools/copy-census.test.mjs'" },
  { tool: 'tools/hollow-assert.mjs', how: '등재', at: 'tools/count-locks.mjs', needle: "at: 'tools/hollow-assert.test.mjs'" },
]);

/** ① 등재 → 실물. ⛔근거가 없으면 **던진다**(등재가 썩는다). */
export function verifyRegistry() {
  const rows = [];
  for (const o of OCCURRENCES) {
    const file = o.at || o.tool;
    if (!existsSync(join(ROOT, file))) throw new Error(`0226-self-exclusion: 등재한 파일이 없다 — ${file}`);
    const found = read(file).includes(o.needle);
    if (!found) throw new Error(`0226-self-exclusion: 등재의 근거를 못 찾았다 — ${file} 에 \`${o.needle}\``);
    rows.push({ ...o, found });
  }
  return rows;
}

const walk = (dir, out = []) => {
  for (const f of readdirSync(dir)) {
    if (f === 'node_modules' || f.startsWith('.')) continue;
    const p = join(dir, f);
    if (statSync(p).isDirectory()) { walk(p, out); continue; }
    if (f.endsWith('.mjs') || f.endsWith('.js')) out.push(p);
  }
  return out;
};

/** ② 실물 → 등재. `isSelfScan` **정의**(호출이 아니다)를 훑는다. */
export function scanDefinitions() {
  const hits = [];
  for (const p of walk(join(ROOT, 'tools'))) {
    const rel = relative(ROOT, p).replace(/\\/g, '/');
    if (rel === 'tools/measure/0226-self-exclusion.mjs') continue;                 // ★자기 자신(일곱 번째가 될 뻔했다)
    const src = readFileSync(p, 'utf8');
    src.split('\n').forEach((l, i) => {
      if (/(?:export\s+)?(?:const|function)\s+isSelfScan\b/.test(l)) hits.push({ file: rel, line: i + 1, text: l.trim() });
    });
  }
  return hits;
}

export function audit() {
  const registry = verifyRegistry();
  const defs = scanDefinitions();
  const coded = registry.filter((r) => r.how === '코드').map((r) => r.tool);
  const unregistered = defs.filter((d) => !coded.includes(d.file));
  if (unregistered.length) {
    throw new Error(`0226-self-exclusion: 등재에 없는 제외 술어 ${unregistered.length} — ${unregistered.map((d) => `${d.file}:${d.line}`).join(', ')}`);
  }
  const missingDef = coded.filter((t) => !defs.some((d) => d.file === t));
  if (missingDef.length) throw new Error(`0226-self-exclusion: 등재는 「코드」인데 정의가 없다 — ${missingDef.join(', ')}`);
  return { registry, defs, coded, byHow: { 코드: coded.length, 등재: registry.length - coded.length } };
}

/**
 * ★**합칠 수 있나** — 두 술어가 **같은 것을 묻는지**를 값으로 낸다.
 *   ⛔같은 이름이라고 같은 뜻이 아니다 — **입력 개수부터 다르다**(`(file, subject)` vs `(f)`).
 */
export function mergeVerdict() {
  const { coded } = audit();
  const arity = coded.map((t) => {
    const m = read(t).match(/isSelfScan\s*=\s*\(([^)]*)\)/);
    return { tool: t, args: m ? m[1].split(',').map((s) => s.trim()).filter(Boolean) : [] };
  });
  const sameArity = new Set(arity.map((a) => a.args.length)).size === 1;
  return {
    arity,
    sameArity,
    canMerge: false,
    why: '★**입력이 다르다**(둘 vs 하나) — `count-locks` 는 「자기 짝의 출력인가」를 묻고'
      + ' `0224-name-mismatch` 는 「시험 파일인가」를 묻는다. 합치면 한쪽이 **넓어지거나 좁아진다**:'
      + ' 넓히면 `count-locks` 가 **진짜 스캔 잠금**을 놓치고(그래서 등재로 푼 자리가 있다),'
      + ' 좁히면 `0224` 에 **오탐 10** 이 돌아온다(`0225 §4` 실측).'
      + ' ⇒ ★**둘이다. 그리고 둘로 둔다** — 「같은 이름」이 「같은 술어」가 아니라는 것이 이 답의 내용이다.',
  };
}

if (isMain(import.meta.url)) {
  const a = audit();
  const m = mergeVerdict();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('자기 참조 제외가 난 자리', OCCURRENCES.length);
  say('  ★코드로 쓴 것', `${a.byHow['코드']} (합칠 후보)`);
  say('  등재로 푼 것', `${a.byHow['등재']} (술어가 **없다** — 합칠 대상이 아니다)`);
  say('훑어 나온 정의', `${a.defs.length} (등재에 없는 것 0 — 던지지 않았다)`);
  console.log('');
  console.log('| 자 | 어떻게 | 술어 |');
  console.log('|---|---|---|');
  for (const o of a.registry) {
    console.log(`| \`${o.tool}\` | ${o.how} | ${o.predicate || `\`${o.at}\` 에 등재(사람이 읽고 풀었다)`} |`);
  }
  console.log('');
  console.log('★**합칠 수 있나** — 입력부터 본다:');
  for (const x of m.arity) console.log(`   \`${x.tool}\` → \`isSelfScan(${x.args.join(', ')})\` (인자 ${x.args.length})`);
  say('  인자 수가 같은가', m.sameArity ? '같다' : '★**다르다**');
  say('  ★판정', m.canMerge ? '합친다' : '**안 합친다**');
  console.log(`   ${m.why}`);
  console.log('');
  console.log('⚠️ 안 본 것: 이름이 `isSelfScan` 이 **아닌** 제외 — ②는 **이름**을 본다.');
  console.log('   ⇒ ②의 목적은 전수가 아니라 **등재가 실물보다 좁아지지 않게** 하는 것이다(①이 손 등재다).');
  console.log('');
  console.log('PASS');
}
