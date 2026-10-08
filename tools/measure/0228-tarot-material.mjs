/**
 * 0228 조건 1 — ★★**ⓑ 62 의 쓰기 재료표**(감독이 다음 회차에 쓸 **입력**).
 *
 * ★**왜** — 감독이 62 를 쓰려면 **키 이름만으로는 못 쓴다**. 같은 뜻 축이라도
 *   **강도(`weight`)**와 **「어느 면이 이 축을 여는가」**가 문장을 바꾼다
 *   (`strong` = `primary` 가 걸렸다 · `plain` = `secondary` 로 내려왔다).
 *
 * ⛔**문장 0** — 이 자는 **문구를 만들지 않는다**. 자리의 **성질**만 낸다.
 * ⛔**손으로 적지 않는다** — 전부 08장 §5 규칙과 엔진 `engine/tarot2/` 에서 **연역**한다(표본 0).
 * ⛔**팩은 읽기만** 한다(`display.name` 은 옛 팩에서 이미 옮겨 온 값이다).
 *
 * ★**재료표 열**(발주가 정한 그대로):
 *   키 · 카드 번호 · 카드 id · `display.name` · 정·역 · 뜻 축 · `theme{primary,secondary}` ·
 *   ★`weight` · ★그 축을 여는 **면(들)** · 짝 키의 상태(같은 카드·같은 축의 **반대 정·역**이 62 안에 있나)
 *
 * ★**덧붙이는 것 둘**:
 *   **1-b** `lines` **3**(`TBD-ⓑ` · `0216 §2-c`)의 **자리 후보** — ⛔**고르지 않는다**(감독이 고른다).
 *   **1-c** 옛 팩 `ritual.<id>.lines[]` ⓑ 풀 중 **그 카드의 것**이 몇 줄인가 — ⛔**줄 번호만**
 *          (원문은 `0215` 가 이미 냈다 · 다시 안 붙인다).
 *
 * 실행: node tools/measure/0228-tarot-material.mjs [--out=_workspace/0228]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MAJOR_IDS, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { axesOf } from './0224-tarot-branches.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

const CARD_BY_ID = new Map(MAJORS.map((c) => [c.id, c]));
const need = (map, k, what) => {
  if (!map.has(k)) throw new Error(`0228-tarot-material: ${what} 에 \`${k}\` 이 없다 — 어림하지 않는다`);
  return map.get(k);
};

/** 새 팩(읽기만) — `display.name` 은 여기서 온다. ⛔값을 안 바꾼다. */
export function packNames() {
  const p = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', '_v2', 'tarot.json'), 'utf8'));
  const out = new Map();
  for (const id of MAJOR_IDS) {
    const k = `tarot.${id}.display.name`;
    if (!(k in p)) throw new Error(`0228-tarot-material: 새 팩에 \`${k}\` 이 없다`);
    out.set(id, p[k]);
  }
  return out;
}

/** 옛 리추얼 팩(읽기만) — `cards` 는 **번호**로 열쇠가 걸려 있고 `id` 는 필드다. */
export function ritualCards() {
  const r = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'ritual.json'), 'utf8'));
  const out = new Map();
  for (const [num, card] of Object.entries(r.cards)) {
    if (!card || !Array.isArray(card.lines)) throw new Error(`0228-tarot-material: ritual.cards.${num}.lines 가 없다`);
    out.set(card.id, { number: Number(num), lines: card.lines });
  }
  return out;
}

/**
 * ★`0216 §2-c` 가 수리해 놓고 **자리를 못 정한** 세 줄(`TBD-ⓑ`).
 * ⛔주소를 손으로 적는 대신 **그 회차의 산출을 읽는다**(사본이 썩지 않게).
 */
/* ★`0336 §3 B4`(결정 7 (A)) — 그 회차 산출(`_workspace/0216/migrate-run.md` · gitignore)의
 *   **바이트 그대로 추적 사본**이다(sha256 은 `fixtures/README.md` 행). 깨끗한 사본에서 M7·M8 이
 *   입력 없음으로 빨갰다. 그 회차는 닫혔으므로 원본은 다시 안 바뀐다 — 사본이 썩을 자리가 없다. */
export const TBD_SOURCE = 'tools/measure/fixtures/0216-migrate-run.md';
export function tbdCells(md = readFileSync(join(ROOT, TBD_SOURCE), 'utf8')) {
  const out = [];
  for (const m of md.matchAll(/\|\s*`ritual\.([a-z_]+)\.lines\[(\d+)\]`\s*\|\s*\*\*TBD-ⓑ\*\*/g)) {
    out.push({ id: m[1], index: Number(m[2]) });
  }
  if (!out.length) throw new Error(`0228-tarot-material: ${TBD_SOURCE} 에서 TBD-ⓑ 줄을 못 찾았다`);
  return out;
}

/** ★ⓑ 62 — 살아 있는 뜻 자리 중 `core` 가 아닌 것(`core` 44 는 ⓐ36 + ⓒ8 로 이미 찼다). */
export function bKeys() {
  return liveMeaningKeys().filter((k) => !k.endsWith('.core'));
}

/** 재료표 62 행. */
export function material() {
  const names = packNames();
  const keys = bKeys();
  const keySet = new Set(keys);
  const rows = keys.map((key) => {
    const [, id, ori, axis] = key.split('.');
    const card = need(CARD_BY_ID, id, 'ontology');
    const opens = need(axesOf(card), axis, `axesOf(${id})`);          // [{face, theme, weight}]
    const weights = [...new Set(opens.map((o) => o.weight))];
    const other = ori === 'up' ? 'rev' : 'up';
    return {
      key,
      number: card.number,
      id,
      name: names.get(id),
      ori,
      axis,
      primary: card.theme.primary,
      secondary: card.theme.secondary,
      weights,
      faces: [...new Set(opens.map((o) => o.face))],
      themeUsed: [...new Set(opens.map((o) => o.theme))],
      pairKey: `tarot.${id}.${other}.${axis}`,
      pairIn62: keySet.has(`tarot.${id}.${other}.${axis}`),
    };
  });
  return rows.sort((a, b) => a.number - b.number || a.axis.localeCompare(b.axis) || a.ori.localeCompare(b.ori));
}

/**
 * **1-b** — `TBD-ⓑ` 세 줄의 **자리 후보**. ⛔**고르지 않는다.**
 * 후보 = 그 카드가 **실제로 여는** 뜻 축 중 **ⓑ 안에 있는 것**(정·역 둘 다).
 */
export function tbdCandidates() {
  const keySet = new Set(bKeys());
  return tbdCells().map(({ id, index }) => {
    const card = need(CARD_BY_ID, id, 'ontology');
    const axes = [...axesOf(card).keys()].filter((ax) => ORIENTATIONS.some((o) => keySet.has(`tarot.${id}.${o}.${ax}`)));
    return {
      from: `ritual.${id}.lines[${index}]`,
      id,
      number: card.number,
      theme: `${card.theme.primary}/${card.theme.secondary}`,
      candidates: axes.flatMap((ax) => ORIENTATIONS.map((o) => `tarot.${id}.${o}.${ax}`)),
      axes,
    };
  });
}

/**
 * **1-c** — 옛 팩에 참고할 셀이 있나. ⓑ 풀 = `lines` 전부에서 **`TBD-ⓑ` 로 빠진 줄을 뺀** 것.
 * ⛔**줄 번호만** 낸다(원문은 `0215` 가 냈다).
 */
export function oldRefs() {
  const ritual = ritualCards();
  const tbd = tbdCells();
  const cards = [...new Set(material().map((r) => r.id))];
  return cards.map((id) => {
    const r = need(ritual, id, 'ritual.json');
    const taken = tbd.filter((t) => t.id === id).map((t) => t.index);
    const idx = r.lines.map((_, i) => i).filter((i) => !taken.includes(i));
    return { id, number: r.number, lines: idx, taken, total: r.lines.length };
  }).sort((a, b) => a.number - b.number);
}

export function report() {
  const rows = material();
  const byWeight = { strong: 0, plain: 0, 섞임: 0 };
  for (const r of rows) {
    if (r.weights.length > 1) byWeight['섞임'] += 1;
    else byWeight[r.weights[0]] += 1;
  }
  const noPair = rows.filter((r) => !r.pairIn62);
  const cands = tbdCandidates();
  const refs = oldRefs();

  const L = [];
  L.push('# 타로 ⓑ **62** — 쓰기 재료표 (생성물 · `0228` 조건 1)');
  L.push('');
  L.push('> `node tools/measure/0228-tarot-material.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> ⛔**문장 0**: 이 표는 자리의 **성질**만 냅니다(문구는 감독이 씁니다).');
  L.push('> 전부 **08장 §5 규칙 + `engine/tarot2/` 에서 연역**했습니다(표본 0 · 팩은 `display.name` 만 읽었습니다).');
  L.push('');
  L.push('## 읽는 법 — 무엇이 문장을 바꾸나');
  L.push('');
  L.push('- ★**`weight`** — `strong` 은 **`theme.primary` 가 면에 걸린 것**(그 카드의 본업), `plain` 은');
  L.push('  **`secondary` 로 내려온 것**(곁가지). ⇒ 같은 축이라도 **말의 세기**가 다르다.');
  L.push('- ★**면(들)** — 그 자리가 **어느 화면에서 열리나**. `lover`·`friend`·`couple` 이 같이 서면');
  L.push('  그 문장은 **관계 세 면에서 다 쓰인다**(07장 `Context` 가 문구 키만 가른다 · 08장 §5).');
  L.push('- **짝** — 같은 카드·같은 축의 **반대 정·역**. 짝끼리는 **같은 자리의 앞뒷면**이라 같이 쓰는 것이 자연스럽다.');
  L.push('');
  L.push('## 값');
  L.push('');
  L.push('| 무엇 | 수 |');
  L.push('|---|---|');
  L.push(`| ⓑ 자리 | **${rows.length}** |`);
  L.push(`| 카드 | **${new Set(rows.map((r) => r.id)).size}** / ${MAJOR_IDS.length} |`);
  L.push(`| \`weight\` **strong** | **${byWeight.strong}** |`);
  L.push(`| \`weight\` **plain** | **${byWeight.plain}** |`);
  L.push(`| \`weight\` 섞임(면마다 다름) | **${byWeight['섞임']}** |`);
  L.push(`| ★짝이 62 안에 있는 키 | **${rows.length - noPair.length}** / ${rows.length} |`);
  L.push(`| 짝이 **없는** 키 | **${noPair.length}** |`);
  L.push('');
  L.push('★**짝이 다 있는 것은 우연이 아니라 구조다** — `themeFor(card, face)` 는 **정·역을 인자로 안 받는다**');
  L.push('(08장 §5 · 정역은 §3 이 따로 정한다). ⇒ 한 카드의 축이 열리면 **정·역 둘 다** 열린다.');
  L.push('⇒ 짝이 없는 키가 나오면 그것은 **엔진이 바뀌었다는 뜻**이다(그래서 세어 둔다).');
  L.push('');
  const noSeat = MAJORS.filter((c) => !new Set(rows.map((r) => r.id)).has(c.id));
  if (noSeat.length) {
    L.push(`### ★ⓑ 자리가 **하나도 없는** 카드 ${noSeat.length} — 감독이 이 카드에는 **쓸 것이 없다**`);
    L.push('');
    L.push('| 번호 | id | `theme` 주/부 | 여는 뜻 축 |');
    L.push('|---|---|---|---|');
    for (const c of noSeat) {
      L.push(`| **${c.number}** | \`${c.id}\` | \`${c.theme.primary}\`/\`${c.theme.secondary}\` | ${[...axesOf(c).keys()].map((a) => `\`${a}\``).join('·')} |`);
    }
    L.push('');
    L.push('★**08장 §5 가 이름으로 지목한 바로 그 둘이다.** `primary` 가 `flow` 라 `today` 면에서 ①에 걸려 `core` 로 가고,');
    L.push('관계 면(`lover`·`friend`·`couple` = `love`)과 `work` 면에서는 주·부가 **둘 다 빗나가** ③ 폴백으로 또 `core` 로 간다.');
    L.push('⇒ **어느 면에서도 `core` 밖으로 안 나온다.** 그 `core` 4 자리는 ⓐ·ⓒ 로 **이미 차 있다**.');
    L.push('⇒ ★**62 를 다 써도 이 두 장에는 새 문장이 한 줄도 안 붙는다.** §5 가 「`self` 를 못 쓴다」로 적은 것의');
    L.push('**두 번째 결과**다 — 그때는 축 하나를 잃는 이야기였고, 여기서는 **카드가 통째로 빠진다**.');
    L.push('⚠️이것은 **결함이 아니라 규칙의 결과**다. 다만 08장 §5 ⚠️미지(`flow` 뜻 키를 열까)의 **값이 여기 있다** —');
    L.push('열면 이 두 장이 **면 전용 뜻을 처음 갖는다**.');
    L.push('');
  }
  L.push('## 62 행');
  L.push('');
  L.push('| 키 | 번호 | id | `display.name` | 정·역 | 뜻 축 | `theme` 주/부 | ★`weight` | ★여는 면 | 짝 |');
  L.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const r of rows) {
    L.push(`| \`${r.key}\` | ${r.number} | \`${r.id}\` | ${r.name} | ${r.ori === 'up' ? '정' : '역'} `
      + `| \`${r.axis}\` | \`${r.primary}\`/\`${r.secondary}\` | **${r.weights.join('·')}** `
      + `| ${r.faces.map((f) => `\`${f}\``).join('·')} | ${r.pairIn62 ? '있다' : '★**없다**'} |`);
  }
  L.push('');
  L.push('## 1-b — `TBD-ⓑ` 세 줄의 **자리 후보** (⛔고르지 않았다)');
  L.push('');
  L.push('`0216 §2-c` 가 문장을 **수리해 놓고 자리를 못 정한** 셋이다. 후보 = 그 카드가 **실제로 여는**');
  L.push('뜻 축(정·역 둘 다). ⛔어느 것인지는 **감독이 고른다**.');
  L.push('');
  L.push('| 옛 셀 | 번호 | `theme` 주/부 | ★후보 축 | 후보 키 |');
  L.push('|---|---|---|---|---|');
  for (const c of cands) {
    L.push(`| \`${c.from}\` | ${c.number} | \`${c.theme.replace('/', '`/`')}\` `
      + `| **${c.axes.join(' · ') || '⛔없다'}** | ${c.candidates.map((k) => `\`${k}\``).join(' · ') || '⛔없다'} |`);
  }
  L.push('');
  const zero = cands.filter((c) => !c.axes.length);
  L.push(`★후보가 **0 인 줄**: **${zero.length}** ${zero.length ? `(${zero.map((c) => c.from).join(' · ')}) — 그 카드는 ⓑ 자리가 없다` : '— 셋 다 갈 자리가 있다'}`);
  L.push('');
  L.push('## 1-c — 옛 팩에 참고할 셀 (⛔줄 번호만 · 원문은 `0215`)');
  L.push('');
  L.push('ⓑ 풀 = `ritual.<id>.lines[8]` 에서 위 `TBD-ⓑ` 로 빠진 줄을 뺀 것.');
  L.push('');
  L.push('| id | 번호 | ⓑ 줄 번호 | 줄 | `TBD-ⓑ` 로 빠진 줄 |');
  L.push('|---|---|---|---|---|');
  for (const r of refs) {
    L.push(`| \`${r.id}\` | ${r.number} | ${r.lines.join(',')} | ${r.lines.length} | ${r.taken.length ? r.taken.join(',') : '—'} |`);
  }
  const totalRefs = refs.reduce((n, r) => n + r.lines.length, 0);
  L.push('');
  L.push(`★62 에 걸린 카드 **${refs.length}** 장 · 그 카드들의 ⓑ 줄 **${totalRefs}**.`);
  L.push('⚠️**참고이지 짝이 아니다** — 옛 `lines` 8 은 **면 축이 없는 풀 하나**라(13장 §4-3)');
  L.push('어느 줄이 어느 축인지 옛 팩은 말하지 않는다. **읽고 쓰는 것은 감독 자리**다.');
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **문장 품질·내용** — 이 자는 글자를 안 읽는다(`display.name` 만 옮겨 적는다).');
  L.push('- **어느 후보가 맞나**(1-b) · **어느 옛 줄을 참고할까**(1-c) — 감독 자리.');
  L.push('- **`vi`** — 새 팩 뼈대가 아직 없다(13장 §6-1 규약 4).');
  L.push('- `core` 44 — 이 표 **밖**이다(ⓐ36 + ⓒ8 로 이미 찼다).');
  return { L, rows, byWeight, noPair, cands, refs, totalRefs };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0228');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'tarot-62.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('ⓑ 자리', r.rows.length);
  say('카드', `${new Set(r.rows.map((x) => x.id)).size} / ${MAJOR_IDS.length}`);
  say('★weight strong', r.byWeight.strong);
  say('★weight plain', r.byWeight.plain);
  say('   섞임(면마다 다름)', r.byWeight['섞임']);
  say('★짝이 62 안에', `${r.rows.length - r.noPair.length} / ${r.rows.length} (짝 없음 ${r.noPair.length})`);
  console.log('');
  console.log('★1-b `TBD-ⓑ` 세 줄의 자리 후보(⛔안 골랐다):');
  for (const c of r.cands) console.log(`   ${c.from} (${c.number} · ${c.theme}) → **${c.axes.join(' · ') || '⛔없다'}**`);
  console.log('');
  say('1-c 참고 카드', `${r.refs.length} 장 · ⓑ 줄 ${r.totalRefs}`);
  say('산출', `${out}/tarot-62.md`);
  console.log('');
  console.log('⚠️ 안 본 것: 문장 품질 · 어느 후보가 맞나 · 어느 옛 줄을 쓸까(전부 감독 자리) · `vi` · `core` 44(이 표 밖).');
  console.log('');
  console.log('PASS');
}
