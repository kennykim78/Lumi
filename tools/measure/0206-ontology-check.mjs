/**
 * 0206 조건 1 — T0 온톨로지 검산 자.
 *
 * 세는 것: 22행 × 축 넷의 **빈칸** · 원소 배정(7/5/5/5) · 극성(12/10) · 문구 키 176 의 **유일성** ·
 *          22 id 가 **옛 팩**(`content/ko/tarot.json`)·**옛 엔진**(`engine/tarot.js`)과 1:1.
 *
 * ★안 보는 것(적어 둔다): 이 자는 **표가 옳은지**를 안 본다 — 골든던 배정이 맞는 배정인지는
 *   1차 출처의 문제이고(08장 §8) 여기서는 「08장 §8 에 적힌 대로 옮겼는가」만 잰다.
 *   그래서 §8 표 자체가 틀렸다면 이 자는 **통과한다**(관측 대상 명시 · CLAUDE.md 상위 조항).
 *
 * 실행: node tools/measure/0206-ontology-check.mjs
 */
import { readFileSync } from 'node:fs';
import { MAJORS, MAJOR_IDS, MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { MAJOR_ARCANA } from '../../engine/tarot.js';

const AXES = ['id', 'number', 'act', 'element', 'polarity', 'theme'];
const fail = [];
const say = (k, v) => console.log(`${k.padEnd(28)} ${v}`);

/* ① 빈칸 0 ---------------------------------------------------------------- */
let blanks = 0;
for (const c of MAJORS) {
  for (const ax of AXES) {
    const v = c[ax];
    if (v === undefined || v === null || v === '') blanks++;
  }
  if (!c.theme || !c.theme.primary || !c.theme.secondary) blanks++;
  for (const side of ['upright', 'reversed']) {
    for (const ax of MEANING_AXES) if (!c.meaning[side][ax]) blanks++;
  }
}
say('행', MAJORS.length);
say('빈칸', blanks);
if (MAJORS.length !== 22) fail.push(`행 ${MAJORS.length} ≠ 22`);
if (blanks !== 0) fail.push(`빈칸 ${blanks} ≠ 0`);

/* ② 원소 7/5/5/5 · 극성 12/10 ---------------------------------------------- */
const tally = (fn) => MAJORS.reduce((m, c) => {
  const k = fn(c);
  m[k] = (m[k] || 0) + 1;
  return m;
}, {});
const el = tally((c) => c.element);
const pol = tally((c) => c.polarity);
say('원소', `fire ${el.fire} · water ${el.water} · air ${el.air} · earth ${el.earth}`);
say('극성', `active ${pol.active} · receptive ${pol.receptive}`);
if (el.fire !== 7 || el.water !== 5 || el.air !== 5 || el.earth !== 5) fail.push('원소 배정 ≠ 7/5/5/5');
if (pol.active !== 12 || pol.receptive !== 10) fail.push('극성 ≠ 12/10');

/* ③ 막 경계 --------------------------------------------------------------- */
const act = tally((c) => c.act);
say('막', `self ${act.self} · trial ${act.trial} · whole ${act.whole}`);
if (act.self !== 8 || act.trial !== 7 || act.whole !== 7) fail.push('막 ≠ 8/7/7 (0~7 · 8~14 · 15~21)');

/* ④ 문구 키 176 유일 ------------------------------------------------------- */
const keys = [];
for (const c of MAJORS) {
  for (const side of ['upright', 'reversed']) for (const ax of MEANING_AXES) keys.push(c.meaning[side][ax]);
}
const uniq = new Set(keys);
say('문구 키', `${keys.length} (유일 ${uniq.size})`);
if (keys.length !== 176) fail.push(`키 ${keys.length} ≠ 176`);
if (uniq.size !== 176) fail.push(`유일 키 ${uniq.size} ≠ 176`);

/* ⑤ theme 축 분포(값이 표에서 왔는지 눈으로 보는 칸 · 판정 아님) ------------- */
say('theme.primary', JSON.stringify(tally((c) => c.theme.primary)));
say('theme.secondary', JSON.stringify(tally((c) => c.theme.secondary)));

/* ⑥ id 1:1 — 옛 팩 · 옛 엔진 ---------------------------------------------- */
const packIds = Object.keys(JSON.parse(readFileSync(new URL('../../content/ko/tarot.json', import.meta.url), 'utf8')).cards);
const missPack = MAJOR_IDS.filter((i) => !packIds.includes(i));
const extraPack = packIds.filter((i) => !MAJOR_IDS.includes(i));
const missEngine = MAJOR_IDS.filter((i) => !MAJOR_ARCANA.includes(i));
const orderSame = MAJOR_IDS.every((id, i) => MAJOR_ARCANA[i] === id);
say('옛 팩 id', `${packIds.length} · 어긋남 ${missPack.length + extraPack.length}`);
say('옛 엔진 id', `${MAJOR_ARCANA.length} · 어긋남 ${missEngine.length} · 순서동일 ${orderSame}`);
if (missPack.length + extraPack.length !== 0) fail.push(`팩 id 어긋남 ${[...missPack, ...extraPack].join(',')}`);
if (missEngine.length !== 0 || !orderSame) fail.push('옛 엔진 id 배열과 불일치');

console.log('');
console.log(fail.length === 0 ? 'PASS — 검산 6/6' : `FAIL ${fail.length}\n  - ${fail.join('\n  - ')}`);
process.exit(fail.length === 0 ? 0 : 1);
