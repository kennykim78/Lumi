/**
 * 0226 조건 2-c — ★★**장이 정본이다**: 08장 §5 의 표가 엔진 `engine/tarot2/` 와 같은가.
 *
 * ⚠️★**지금까지는 코드가 정본 노릇을 했다.** `0225` 는 `THEME_TO_MEANING` 을 **코드에서 읽어** 답을 냈고,
 *   그 표는 **장에 없었다**. 감독이 `0226` 에 그 표를 **08장 §5 에 실었다** —
 *   ★**이제 여기가 정본이고 코드가 따라온다.** 이 자가 그 말을 **기계가 들게** 한다.
 *
 * ★**무엇을 대나**(전부 장에서 **파싱**한다 · ⛔손 사본 0):
 *   ① `THEME_TO_MEANING` 표(4행) ↔ `ontology.THEME_TO_MEANING`
 *   ② `FACE_AXES` 문장 ↔ `spread.FACE_AXES`
 *   ③ 고르는 **순서**(①primary → ②secondary → ③폴백) ↔ `spread.themeFor` 의 실제 거동
 *   ④ 도달 표(`core` 22 · `love` 11 · `work` 10 · `self` 10 · 합 106) ↔ 연역 실측
 *
 * ⛔**엔진 편집 0** — 어긋나면 **값으로 묻는다**(감독이 장을 고칠지 발주를 낼지 정한다).
 *
 * 실행: node tools/measure/0226-chapter-source.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MEANING_AXES, THEME_TO_MEANING } from '../../engine/tarot2/ontology.js';
import { FACE_AXES, themeFor } from '../../engine/tarot2/spread.js';
import { axesOf } from './0224-tarot-branches.mjs';
import { tablesOf } from './0226-table-cells.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const CH08 = join(ROOT, '.Lumi_doc', 'spec-v2', '08-tarot-situation-model.md');

const src = () => readFileSync(CH08, 'utf8');
const strip = (s) => String(s).replace(/[`*★⚠️⛔]/g, '').trim();

/** ① 장의 `THEME_TO_MEANING` 표 — 헤더가 「theme 축 · 뜻 키」인 표. ⛔못 찾으면 던진다. */
export function chapterThemeMap(md = src()) {
  const t = tablesOf(md).tables.find((x) => strip(x.header[0]).startsWith('theme 축') && strip(x.header[1]).startsWith('뜻 키'));
  if (!t) throw new Error('0226-chapter-source: 08장에서 `THEME_TO_MEANING` 표를 못 찾았다');
  const out = new Map();
  for (const r of t.rows.slice(2)) {
    const k = strip(r.cells[0]);
    const v = strip(r.cells[1]).split(/\s|—/)[0];
    if (k) out.set(k, v);
  }
  return out;
}

/**
 * ② 장의 `FACE_AXES` 문장 — 「면이 여는 theme 축」 줄에서 `면 → 축·축` 을 읽는다.
 *
 * ★**장의 띄어쓰기가 구조다**: 항목 사이는 **` · `**(공백 있는 가운뎃점), 항목 **안**의 나열은 **`·`**(공백 없음).
 *   ⇒ 공백 있는 점으로 끊으면 항목이 갈린다. ⛔탐욕 정규식으로 한 번에 물면 다음 항목의 면을 **축으로 삼킨다**.
 * ★**모르면 터진다**: 화살표 개수와 읽어 낸 항목 수가 다르면 **못 읽은 것**이라 던진다(조용한 반쪽 답 금지).
 */
export function chapterFaceAxes(md = src()) {
  const line = String(md).split('\n').find((l) => l.includes('면이 여는 theme 축'));
  if (!line) throw new Error('0226-chapter-source: 08장에서 `FACE_AXES` 줄을 못 찾았다');
  const body = line.slice(line.indexOf('):') + 2);
  const out = new Map();
  let entries = 0;
  for (const chunk of body.split(/\s+·\s+/)) {
    if (!chunk.includes('→')) continue;
    const [lhs, rhsRaw] = chunk.split('→');
    const rhs = rhsRaw.split('(')[0];
    const faces = [...lhs.matchAll(/`([a-z]+)`/g)].map((x) => x[1]);
    const axes = [...rhs.matchAll(/`([a-z]+)`/g)].map((x) => x[1]);
    if (!faces.length || !axes.length) throw new Error(`0226-chapter-source: FACE_AXES 항목을 못 읽었다 — ${chunk.trim()}`);
    entries += 1;
    for (const f of faces) out.set(f, axes);
  }
  const arrows = (body.match(/→/g) || []).length;
  if (entries !== arrows) throw new Error(`0226-chapter-source: FACE_AXES 화살표 ${arrows} 인데 읽은 항목 ${entries} — 줄 문법이 바뀌었다`);
  return out;
}

/** ④ 장의 도달 표 — 헤더가 「뜻 키 · 자리 · 근거」인 표. */
export function chapterReach(md = src()) {
  const t = tablesOf(md).tables.find((x) => strip(x.header[0]).startsWith('뜻 키') && strip(x.header[1]).startsWith('자리'));
  if (!t) throw new Error('0226-chapter-source: 08장에서 도달 표를 못 찾았다');
  const out = new Map();
  let total = null;
  for (const r of t.rows.slice(2)) {
    const k = strip(r.cells[0]);
    const n = Number((strip(r.cells[1]).match(/\d+/) || [])[0]);
    if (!k || !Number.isFinite(n)) continue;
    if (/합/.test(k)) { total = n; continue; }
    out.set(k, n);
  }
  return { per: out, total };
}

/** 연역 실측 — 카드가 낼 수 있는 축(순서 규칙 적용). */
export function measuredReach() {
  const per = new Map(MEANING_AXES.map((a) => [a, 0]));
  for (const c of MAJORS) for (const ax of axesOf(c).keys()) per.set(ax, per.get(ax) + 1);
  const total = [...per.values()].reduce((a, b) => a + b, 0) * 2;
  return { per, total };
}

/** 전부 대 본다 — 어긋난 것만 돌려준다. */
export function compare(md = src()) {
  const bad = [];
  // ① THEME_TO_MEANING
  const chMap = chapterThemeMap(md);
  for (const [k, v] of Object.entries(THEME_TO_MEANING)) {
    if (!chMap.has(k)) { bad.push({ what: `THEME_TO_MEANING.${k}`, chapter: '(없다)', engine: v }); continue; }
    if (chMap.get(k) !== v) bad.push({ what: `THEME_TO_MEANING.${k}`, chapter: chMap.get(k), engine: v });
  }
  for (const k of chMap.keys()) {
    if (!(k in THEME_TO_MEANING)) bad.push({ what: `THEME_TO_MEANING.${k}`, chapter: chMap.get(k), engine: '(없다)' });
  }
  // ② FACE_AXES
  const chFace = chapterFaceAxes(md);
  for (const [face, axes] of Object.entries(FACE_AXES)) {
    const got = chFace.get(face);
    if (!got) { bad.push({ what: `FACE_AXES.${face}`, chapter: '(없다)', engine: axes.join('·') }); continue; }
    if (got.join('·') !== [...axes].join('·')) bad.push({ what: `FACE_AXES.${face}`, chapter: got.join('·'), engine: [...axes].join('·') });
  }
  // ④ 도달 표
  const chReach = chapterReach(md);
  const m = measuredReach();
  for (const [ax, n] of chReach.per) {
    if (m.per.get(ax) !== n) bad.push({ what: `도달 ${ax}`, chapter: String(n), engine: String(m.per.get(ax)) });
  }
  if (chReach.total !== m.total) bad.push({ what: '도달 합(×2)', chapter: String(chReach.total), engine: String(m.total) });
  // ★**장이 자기 안에서 닫히는가** — 축별 합 × 정·역 2 = 적어 둔 합. (엔진과 무관한 축이다.)
  const inner = [...chReach.per.values()].reduce((a, b) => a + b, 0) * 2;
  if (inner !== chReach.total) {
    bad.push({ what: '★도달 표가 장 **안에서** 안 닫힌다', chapter: `축별 합 ×2 = ${inner} ≠ 적어 둔 합 ${chReach.total}`, engine: '(장 자체 문제)' });
  }
  return { bad, chMap, chFace, chReach, measured: m };
}

/**
 * ③ 고르는 **순서** — 장이 「앞이 걸리면 뒤는 안 본다」라 적었다. 그 성질을 **엔진 거동으로** 확인한다.
 * ★`primary` 가 면 축에 있으면 `secondary` 는 **안 본다** — 그래서 12·20 이 `self` 를 못 쓴다.
 */
export function orderHolds() {
  const both = MAJORS.filter((c) => FACE_AXES.today.includes(c.theme.primary) && FACE_AXES.today.includes(c.theme.secondary));
  const rows = both.map((c) => ({
    id: c.id, number: c.number, primary: c.theme.primary, secondary: c.theme.secondary,
    axis: themeFor(c, 'today').axis, weight: themeFor(c, 'today').weight,
  }));
  // 순서가 살아 있으면 **primary 쪽 축**이 나온다(secondary 쪽이 아니다).
  const violated = rows.filter((r) => r.axis !== THEME_TO_MEANING[r.primary]);
  return { rows, violated };
}

/**
 * ★★**순서 대조군** (`0226` 조건 3-a) — 같은 물음을 **두 자로** 재서 나란히 낸다.
 *
 * ⓐ **집합으로** 세기 — 「`theme` 에 그 축이 **있는** 카드」. `self` 는 **12** 다.
 * ⓑ **순서대로** 세기 — 「그 축이 **실제로 나오는** 카드」(①`primary` → ②`secondary` → ③폴백).
 *    `self` 는 **10** 이다(12·20 은 `primary==='flow'` 라 ①에서 걸린다).
 *
 * ★**쓰는 값은 ⓑ 다.** ⓐ 는 **대조군**이다 — ⛔**둘이 같아지면 터뜨린다**:
 *   같아졌다는 것은 순서 규칙이 **사라졌다**는 뜻이고, 그러면 이 대조군은 아무것도 안 지킨다.
 *   ⚠️감독이 `self` 를 12 로 셌던 것이 바로 ⓐ 다 — **우선순위 있는 규칙을 집합으로 세면 틀린다**(`0225 §2-2`).
 */
export function orderSensitivity() {
  const asSet = new Map(MEANING_AXES.map((a) => [a, 0]));
  const inOrder = new Map(MEANING_AXES.map((a) => [a, 0]));
  for (const c of MAJORS) {
    // ⓐ 집합 — `theme` 의 두 축을 뜻 키로 바꿔 **중복 없이** 담는다(순서를 안 본다).
    for (const ax of new Set([c.theme.primary, c.theme.secondary].map((t) => THEME_TO_MEANING[t]))) {
      asSet.set(ax, asSet.get(ax) + 1);
    }
    // ⓑ 순서 — `themeFor` 가 실제로 내는 축만.
    for (const ax of axesOf(c).keys()) inOrder.set(ax, inOrder.get(ax) + 1);
  }
  const same = MEANING_AXES.filter((a) => asSet.get(a) === inOrder.get(a));
  const differ = MEANING_AXES.filter((a) => asSet.get(a) !== inOrder.get(a));
  if (!differ.length) {
    throw new Error('0226-chapter-source: ★**순서 대조군이 죽었다** — 집합 세기와 순서 세기가 전 축에서 같다.'
      + ' 순서 규칙(앞이 걸리면 뒤는 안 본다)이 사라졌거나 `axesOf` 가 순서를 안 본다.');
  }
  return { asSet, inOrder, same, differ, use: inOrder };
}

if (isMain(import.meta.url)) {
  const r = compare();
  const o = orderHolds();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('장', '08-tarot-situation-model.md §5');
  say('★장 ↔ 코드 어긋남', r.bad.length);
  console.log('');
  if (r.bad.length) {
    console.log('| 무엇 | 장(정본) | 엔진 |');
    console.log('|---|---|---|');
    for (const b of r.bad) console.log(`| ${b.what} | **${b.chapter}** | ${b.engine} |`);
    console.log('');
    console.log('⛔**엔진 안 고쳤다** — 장이 정본이다. 어느 쪽을 고칠지는 **감독이 정한다**(값으로 묻는다).');
  } else {
    console.log('  ★**어긋남 0** — 장이 적은 것과 엔진이 하는 것이 같다.');
  }
  console.log('');
  console.log(`★고르는 순서 — 면 축 **둘 다** 가진 카드 ${o.rows.length}:`);
  for (const x of o.rows) {
    console.log(`   ${x.number} ${x.id}: primary \`${x.primary}\` · secondary \`${x.secondary}\` → **${x.axis}** (${x.weight})`);
  }
  say('  순서 위반', `${o.violated.length} (0 이어야 한다 — 앞이 걸리면 뒤는 안 본다)`);
  console.log('');
  say('장이 적은 도달', [...r.chReach.per].map(([k, v]) => `${k} ${v}`).join(' · ') + ` · 합 ${r.chReach.total}`);
  say('연역 실측', [...r.measured.per].map(([k, v]) => `${k} ${v}`).join(' · ') + ` · 합 ${r.measured.total}`);
  console.log('');

  /* ★순서 대조군(조건 3-a) — 두 자를 **나란히** 낸다. 쓰는 값은 ⓑ 다. */
  const o2 = orderSensitivity();
  console.log('★순서 대조군 — 같은 물음을 **두 자로**:');
  console.log('');
  console.log('| 뜻 축 | ⓐ 집합으로 | ⓑ **순서대로**(쓰는 값) | ⓑ−ⓐ | 왜 갈리나 |');
  console.log('|---|---|---|---|---|');
  const WHY = {
    self: '★①에서 `flow` 에 걸려 **뒤를 안 본다**(12·20)',
    core: '★③ **폴백**이 더한다 — 집합 세기는 폴백을 원리적으로 못 본다',
  };
  for (const ax of [...o2.asSet.keys()]) {
    const a = o2.asSet.get(ax);
    const b = o2.inOrder.get(ax);
    const d = b - a;
    console.log(`| \`${ax}\` | ${a} | **${b}** | ${d === 0 ? '—' : `★${d > 0 ? '+' : '−'}${Math.abs(d)}`} | ${WHY[ax] || '순서가 안 걸린다'} |`);
  }
  console.log('');
  say('  갈리는 축', `${o2.differ.length} (0 이면 **터진다** — 순서 규칙이 사라졌다는 뜻)`);
  say('  같은 축', `${o2.same.length} (그 축은 순서가 안 걸린다)`);
  console.log('⚠️★**집합으로 세면 틀린다** — 감독이 `self` 를 12 로 셌던 자리가 ⓐ 다(`0225 §2-2`).');
  console.log('   ★그리고 **틀리는 방향이 둘**이다 — `self` 는 집합이 **많게**(뒤를 안 본다), `core` 는 집합이 **적게**(폴백을 못 본다).');
  console.log('');
  console.log(r.bad.length ? 'FAIL' : 'PASS');
  process.exit(r.bad.length ? 1 : 0);
}
