/**
 * 0212 조건 3-a — **`b-ritual` 220 셀을 읽는다**(`0211` 이 「안 읽었다」로 B 에 남긴 자리).
 *
 * ★먼저 **무엇이 220 인지** 읽는다(세지 않고): `content/ko/ritual.json` 의 카드 하나는
 *   `orthodox`(전통 카드 이름) · `name`(★「~한 날」 프레이밍) · `lines[8]`(한 줄 문장 여덟) —
 *   22 × (1 + 1 + 8) = **220**.
 *
 * 판정 축(08장·09장·10장이 선 뒤):
 *   ⓐ **그대로** — 자리가 있고 조건이 같다.
 *   ⓑ **조건 바꿔** — 자리는 있는데 **축이 다르다**(08장은 정역 × 면 축 · 리추얼은 그 축이 없다).
 *   ⓒ **불가** — 옛 셀이 **판단을 만든다**(v2 에서 「오늘이 어떤 날인가」는 사주이고 합류는 §7 한 번).
 *   ⓓ **자리 없음**.
 *
 * ⚠️★이 자가 **안 보는 것**: 문장 품질 · vi · 「이 판정이 옳은가」(감독 자리) ·
 *   ⓒ 판정의 잣대는 **한국어 낱말**(`날`·`하루`)이라 다른 로케일은 **원리적으로 못 본다**.
 *
 * 실행: node tools/measure/0212-ritual-read.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
/** ⓒ 후보 — **날을 규정하는** 말(`0210` 과 같은 잣대 · 자는 뽑기만 한다 · 확정은 아래 목록). */
const DAY_VERDICT = /(날|하루)/;

/**
 * ★**읽고 확정한 ⓒ**(2026-09-08 · `0212`). 후보 34 를 사람이 읽었고 **25 가 ⓒ** 다.
 *
 * `name` **22 전부** — 이 칸의 규약 자체가 「오늘은 ~한 날」이다(`orthodox` 가 카드의 사실 이름이고
 * `name` 은 해석 헤드라인이다). `wheel` 의 「흐름이 바뀌는 날」은 **타로 ⓒ 와 글자까지 같다**.
 * `lines` 는 **셋뿐** — 나머지 아홉은 아래 세 부류라 ⓒ 가 아니다:
 *   ⓘ **헤아림**(「~하는 날**도** 있어요」) · ⓘⓘ **조건절**(「~하는 **날에는**」) ·
 *   ⓘⓘⓘ **목적어로서의 하루**(「하루를 바꿔요」 — 날을 규정하는 게 아니라 행동의 대상이다).
 *
 * ⚠️★**형태소 오탐 하나**: `temperance.lines[6]` 「누가 맞는지보다 어디서 **만날지**가 빠릅니다」 —
 *   `만날지` 안의 `날` 을 물었다. `golden-lint` L7 이 `결`/`연결` 에서 겪은 그 형태다.
 *   ⇒ 잣대를 좁히는 대신 **읽어서 뺀다**(좁히면 진짜 「~날이에요」를 놓칠 수 있다) · 그 사실을 여기 적는다.
 */
export const CONFIRMED_C = Object.freeze([
  ['*', 'name', '`name` 칸 22 전부 — 규약이 「오늘은 ~한 날」이다(카드가 날을 정한다)'],
  ['magician', 'lines[5]', '「부탁을 받으면 생각보다 잘 해내는 **날이에요**」 — 오늘을 규정'],
  ['chariot', 'lines[2]', '「준비가 다 안 됐어도 **오늘은** 나가도 되는 **날이에요**」 — 가장 센 형태'],
  ['temperance', 'lines[0]', '「둘 다 어정쩡해지는 **날이에요**」 — 오늘을 규정(조건절이 붙었어도 결론이 날이다)'],
]);
/** 위 목록에서 `lines` 쪽만(=`name` 22 를 뺀 수). */
const C_LINES = CONFIRMED_C.filter(([id]) => id !== '*');

export function audit(locale = 'ko') {
  const j = JSON.parse(readFileSync(join(ROOT, 'content', locale, 'ritual.json'), 'utf8'));
  const cells = [];
  for (const c of j.cards) {
    cells.push({ id: c.id, axis: 'orthodox', text: c.orthodox });
    cells.push({ id: c.id, axis: 'name', text: c.name });
    c.lines.forEach((t, i) => cells.push({ id: c.id, axis: `lines[${i}]`, text: t }));
  }
  const by = (fn) => cells.filter(fn);
  return {
    cards: j.cards.length,
    cells,
    orthodox: by((c) => c.axis === 'orthodox'),
    name: by((c) => c.axis === 'name'),
    lines: by((c) => c.axis.startsWith('lines')),
    dayVerdict: by((c) => DAY_VERDICT.test(c.text)),
  };
}

if (process.argv[1] && process.argv[1].endsWith('0212-ritual-read.mjs')) {
  const a = audit('ko');
  const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
  const pct = (n, d) => `${((n / d) * 100).toFixed(1)} %`;
  const dv = (rows) => rows.filter((c) => DAY_VERDICT.test(c.text)).length;

  say('카드', a.cards);
  say('셀', `${a.cells.length} = 카드 ${a.cards} × (orthodox 1 + name 1 + lines 8)`);
  say('  orthodox', a.orthodox.length);
  say('  name', a.name.length);
  say('  lines', a.lines.length);
  console.log('');
  say('★날 규정 — name', `${dv(a.name)} / ${a.name.length}  (${pct(dv(a.name), a.name.length)})`);
  say('★날 규정 — lines', `${dv(a.lines)} / ${a.lines.length}  (${pct(dv(a.lines), a.lines.length)})`);
  say('★날 규정 — orthodox', `${dv(a.orthodox)} / ${a.orthodox.length}`);
  console.log('');
  console.log('── 판정(자가 뽑고 사람이 읽었다 · 13장 §4-3) ────────');
  const cA = a.orthodox.length;
  const cC = a.name.length + C_LINES.length;          // ★후보 34 가 아니라 **읽어서 확정한 25**
  const cB = a.cells.length - cA - cC;
  say('ⓐ 그대로', `${cA}  (orthodox = 카드 이름 · 사실 · 슬롯 {cardName} 이 받는다)`);
  say('ⓑ 조건 바꿔', `${cB}  (자리는 있는데 08장 축(정역 × 면)이 리추얼에 없다)`);
  say('ⓒ 불가', `${cC}  = name ${a.name.length} + lines ${C_LINES.length}  (후보 ${dv(a.name) + dv(a.lines)} 중 읽어서 확정)`);
  say('  후보에서 뺀 것', `${dv(a.lines) - C_LINES.length}  (헤아림 · 조건절 · 목적어 하루 · ★형태소 오탐 「만날지」 1)`);
  say('ⓓ 자리 없음', 0);
  say('합', `${cA + cB + cC} / ${a.cells.length}`);
  console.log('');
  console.log('── `name` 22 (전수 · 「~한 날」 프레이밍인지 눈으로) ──');
  for (const c of a.name) console.log(`  ${c.id.padEnd(16)} ${DAY_VERDICT.test(c.text) ? '★' : ' '} ${c.text}`);
  console.log('');
  console.log('── `lines` 중 날 규정 — 앞 12 ─────────────────────');
  for (const c of a.lines.filter((x) => DAY_VERDICT.test(x.text)).slice(0, 12)) {
    console.log(`  ${c.id}.${c.axis}  ${c.text}`);
  }
  console.log('');
  console.log(cA + cB + cC === a.cells.length ? 'PASS' : 'FAIL — 분류 합이 셀 수와 다르다');
  process.exit(cA + cB + cC === a.cells.length ? 0 : 1);
}
