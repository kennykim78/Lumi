/**
 * 0210 조건 2 — **타로 키 176 ↔ 옛 팩 110 셀** 대조 자.
 *
 * ★먼저 **무엇이 5 인지 읽었다**(세지 않고): `content/{ko,vi}/tarot.json` 의 카드 하나는
 *   `name` · `upright` · `reversed` · `keywords[0]` · `keywords[1]` **다섯 칸**이다 ⇒ 22 × 5 = **110**.
 *   (`keywords` 는 배열 하나지만 **항목 둘**이라 셀은 둘이다 — 「필드 4」와 「셀 5」를 갈라 센다.)
 *
 * 새 키 176 = 22 × `{up,rev}` × `{core,love,work,self}`(08장 §1).
 *
 * 판정 셋(발주 §조건 2):
 *   ⓐ **그대로 옮길 수 있는 것** — `upright → up.core` · `reversed → rev.core`.
 *   ⓑ **조건 바꿔** — 면 축(`love`·`work`·`self`)은 **옛 팩에 아예 없다** ⇒ 감독 문구 슬롯.
 *   ⓒ **불가** — 옛 셀이 **판단을 만든다**. v2 에서 「오늘이 어떤 날인가」는 **사주 쪽**(`today.favor`)이고
 *      합류는 §7 이 한 번 한다(제6조). 카드 문장이 그 자리를 먼저 차지하면 두 번 판단하게 된다.
 *      ⇒ 「~한 날/하루」로 **날을 규정하는** 문장을 후보로 뽑아 **읽고** 판정한다.
 *
 * ⚠️★이 자가 **안 보는 것**: 문장 품질 · vi 번역 품질(스텁 여부만 본다) · 「이 매핑이 옳은가」(감독 자리) ·
 *   ⓒ 판정의 **뜻**(자는 후보만 뽑고, 확정은 13장에 사람이 적는다).
 *
 * 실행: node tools/measure/0210-tarot-keymap.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, normalize } from 'node:path';
import { MAJORS, MAJOR_IDS, MEANING_AXES } from '../../engine/tarot2/ontology.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 옛 팩의 다섯 칸 — **필드 넷 · 셀 다섯**(`keywords` 는 항목 둘). */
export const OLD_AXES = Object.freeze(['name', 'upright', 'reversed', 'keywords[0]', 'keywords[1]']);

/** ⓐ 로 옮길 수 있는 짝 — 옛 칸 → 새 키 마디. */
export const CARRY = Object.freeze({ upright: 'up.core', reversed: 'rev.core' });

/** ⓒ 후보 — **날을 규정하는** 말(자는 뽑기만 한다 · 확정은 사람). */
const DAY_VERDICT = /(날|하루)/;

/**
 * ★**읽고 확정한 ⓒ**(2026-09-08 · `0210`) — 후보 8 을 사람이 읽었고 **여덟 다 ⓒ** 다.
 * 전부 「오늘이 **어떤 날인지**」를 **카드 문장 혼자** 정한다 — v2 에서 그 자리는 사주(`today.favor`)이고
 * 합류는 §7 이 **한 번** 한다(제6조). 그대로 옮기면 **두 번 판단**하게 된다.
 * ⚠️★**폐기가 아니라 수리 후보**다(`0204` 의 최상급 5 와 같은 형태 — 날 규정 절만 빼면 살아난다).
 *   수리 문구는 **감독 자리**(13장 ⓑ · `0212`).
 * ⚠️★이 목록은 **한국어 낱말로 뽑았다** — `vi` 는 이 잣대로 **원리적으로 못 본다**(후보 0 은 「없다」가 아니다).
 */
export const CONFIRMED_C = Object.freeze([
  ['emperor', 'upright', '「밀고 나가기 좋은 날」 — 날의 등급을 카드가 정한다'],
  ['hermit', 'reversed', '「연결이 필요한 날」 — 날의 성격을 카드가 정한다'],
  ['wheel', 'upright', '「흐름이 바뀌는 날」 — `flow` 층이 할 말이다'],
  ['justice', 'upright', '「분명해지는 날」 — 날 규정'],
  ['temperance', 'upright', '「서두르지 않는 하루가 좋아요」 — 날의 권고 등급'],
  ['devil', 'reversed', '「용기가 생기는 날이에요」 — 날 규정'],
  ['star', 'upright', '「빛이 드는 하루예요」 — 날 규정'],
  ['sun', 'upright', '「무엇을 해도 밝게 풀리는 날」 — 가장 센 날 규정'],
]);

export function loadOld(locale) {
  const j = JSON.parse(readFileSync(join(ROOT, 'content', locale, 'tarot.json'), 'utf8'));
  return j.cards;
}

export function audit(locale) {
  const cards = loadOld(locale);
  const ids = Object.keys(cards);
  const cells = [];
  for (const id of ids) {
    const c = cards[id];
    cells.push({ id, axis: 'name', text: c.name });
    cells.push({ id, axis: 'upright', text: c.upright });
    cells.push({ id, axis: 'reversed', text: c.reversed });
    cells.push({ id, axis: 'keywords[0]', text: c.keywords[0] });
    cells.push({ id, axis: 'keywords[1]', text: c.keywords[1] });
  }
  const keys = [];
  for (const card of MAJORS) {
    for (const side of ['up', 'rev']) for (const ax of MEANING_AXES) keys.push(`tarot.${card.id}.${side}.${ax}`);
  }
  const carried = cells.filter((c) => CARRY[c.axis]);
  const outside = cells.filter((c) => !CARRY[c.axis]);
  const dayVerdict = carried.filter((c) => DAY_VERDICT.test(c.text));
  const filledKeys = new Set(carried.map((c) => `tarot.${c.id}.${CARRY[c.axis]}`));
  const stub = cells.filter((c) => /\[VI-TODO\]/.test(String(c.text))).length;
  return {
    ids, cells, keys, carried, outside, dayVerdict, filledKeys, stub,
    idMismatch: [...MAJOR_IDS.filter((i) => !ids.includes(i)), ...ids.filter((i) => !MAJOR_IDS.includes(i))],
  };
}

/* ★CLI 블록은 **직접 실행할 때만** 돈다 — `0212-copy-budget` 이 `CONFIRMED_C` 를 수입하는데
 *   그때 이 출력이 같이 나오면 그 자의 산출이 오염된다(실측: 처음에 그렇게 났다). */
const IS_MAIN = Boolean(process.argv[1] && process.argv[1].endsWith('0210-tarot-keymap.mjs'));
const say = (k, v) => { if (IS_MAIN) console.log(`${k.padEnd(26)} ${v}`); };
const fail = [];
if (IS_MAIN) for (const locale of ['ko', 'vi']) {
  const a = audit(locale);
  console.log(`── ${locale} ────────────────────────────────────`);
  say('옛 셀', `${a.cells.length} = 카드 ${a.ids.length} × 칸 ${OLD_AXES.length}(${OLD_AXES.join(' · ')})`);
  say('새 키', a.keys.length);
  say('id 어긋남', a.idMismatch.length);
  /* ★**176 키를 셋으로 가른다**(발주의 판정 단위는 키다) — 합이 176 이라야 분류가 성립한다. */
  const cKeys = locale === 'ko' ? CONFIRMED_C.length : 0;
  const aKeys = a.filledKeys.size - cKeys;
  const bKeys = a.keys.length - a.filledKeys.size;
  say('★키 ⓐ 그대로', `${aKeys}`);
  say('★키 ⓒ 불가(수리 대상)', `${cKeys}`);
  say('★키 ⓑ 조건 바꿔', `${bKeys} (면 축 love·work·self — 옛 팩에 없다)`);
  say('  합', `${aKeys + cKeys + bKeys} / ${a.keys.length}`);
  say('옛 셀 중 자리 있음', `${a.carried.length}(upright·reversed) · 176 밖 ${a.outside.length}(name 22 · keywords 44)`);
  say('ⓒ 후보(자가 뽑은 것)', `${a.dayVerdict.length} — ${a.dayVerdict.map((c) => `${c.id}.${c.axis}`).join(' · ') || '없음'}`);
  if (locale === 'vi') {
    say('[VI-TODO] 스텁 셀', `${a.stub} / 110`);
    say('⚠️ vi ⓒ', '**원리적으로 못 본다** — 잣대가 한국어 낱말(날·하루)이다. 0 은 「없다」가 아니다');
  }
  if (aKeys + cKeys + bKeys !== a.keys.length) fail.push(`${locale} 분류 합 !== 176`);
  if (a.idMismatch.length) fail.push(`${locale} id 어긋남 ${a.idMismatch.length}`);
  if (a.cells.length !== 110) fail.push(`${locale} 셀 ${a.cells.length} !== 110`);
  if (a.keys.length !== 176) fail.push(`${locale} 키 ${a.keys.length} !== 176`);
  if (a.filledKeys.size !== 44) fail.push(`${locale} ⓐ 키 ${a.filledKeys.size} !== 44`);
  console.log('');
}

if (IS_MAIN) {
  console.log('── ⓒ 확정 8(ko · 자가 뽑고 사람이 읽었다) ───────────');
  const ko = audit('ko');
  const cand = new Set(ko.dayVerdict.map((c) => `${c.id}.${c.axis}`));
  for (const [id, axis, why] of CONFIRMED_C) {
    const cell = ko.cells.find((c) => c.id === id && c.axis === axis);
    console.log(`  tarot.${id}.${CARRY[axis]}  ${cand.has(`${id}.${axis}`) ? '' : '⚠️자가 안 뽑은 것 '}— ${why}`);
    console.log(`     "${cell.text}"`);
  }
  // ★확정 목록과 자가 뽑은 후보가 어긋나면 **둘 중 하나가 낡은 것**이다 — 조용히 지나가지 않게 센다.
  const extra = [...cand].filter((k) => !CONFIRMED_C.some(([i, a]) => `${i}.${a}` === k));
  if (extra.length) fail.push(`자가 뽑았는데 확정에 없는 후보 ${extra.length}: ${extra.join(' ')}`);
  if (CONFIRMED_C.length !== cand.size) fail.push(`확정 ${CONFIRMED_C.length} !== 후보 ${cand.size}`);
}
if (IS_MAIN) {
  console.log('');
  console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
  process.exit(fail.length === 0 ? 0 : 1);
}
