#!/usr/bin/env node
/**
 * 0252 §3 ③ — ★★**`relation-axes` 150 이 「조용히 안 읽힌다」를 자에 보이게**(⛔걷어내기는 아직 · 감독 `0252 §2-ⓒ`).
 *
 * ★**「조용히」가 무엇인가** — 엔진(`relationAxes`)은 그 문장을 **만들고**, v1 화면은 그것을 **안 그린다**(`0250-dark-cells` 실행 증명).
 *   아무도 그 사실을 **안 센다** ⇒ 셀을 고치거나 늘려도 **아무 데서도 안 운다**. `0250 §3` 이 금한 꼴이다.
 * ⇒ 이 자가 드는 것 셋:
 *   ① **몇 셀인가** — 팩에서 **구조로** 센다(첫 마디가 `0250-dark-cells.DARK_HEADS` 인 한글 셀 · 손 수 0).
 *   ② **엔진이 정말 만드나** — `relationAxes` 를 짝 표본에 돌려 5축에 **글자가 채워지는 축 수**를 센다(만들지 않으면 「버린다」가 아니다).
 *   ③ **등재** — 무엇 · 증거 · ★**내려갈 조건**(걷어내기 · 또는 v1 이 그리기 시작하면). `qa` 게이트가 이 요약을 **WARN 한 줄**로 매번 찍는다.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **셀** = `relation-axes.json` 의 한글 리프 문자열 한 개 · **글자 축** = 한 판의 `rax.axes[]` 중 문장이 비지 않은 것.
 *
 * ⚠️**못 보는 것**: 렌더(그것은 `0250-dark-cells` 가 Playwright 로 든다 · 이 자는 **렌더를 다시 안 돈다** — 게이트에서 돌기에 무겁다) ·
 *   그래서 이 자의 「안 그려진다」는 **그 실행 증명을 인용**할 뿐이다 — ★v1 이 그리기 시작해도 **이 자는 모른다**(⇒ 내려갈 조건에 적었다).
 *
 * 실행: node tools/measure/0252-dark-axes.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { relationAxes } from '../../engine/relationAxes.js';
import { personFromRaw } from '../../engine/person.js';
import { DARK_HEADS } from './0250-dark-cells.mjs';
import { samplePairs, WHEN } from './0248-understand-band.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const HANGUL = /[가-힣]/;
const die = (msg) => { throw new Error(`0252-dark-axes: ${msg}`); };

export const NOTE = Object.freeze({
  id: '`relation-axes` 5축 설명·`dateTemp` 은 엔진이 만들고 v1 이 안 그린다',
  evidence: '`tools/measure/0250-dark-cells.mjs` — 키 단위 표지 · 경로 5 · 원자료 3 회 같다 · 대조군 `dateTempCaption` 은 3c 에서 보였다',
  retireWhen: '★**걷어내면**(엔진이 그 문장을 안 만들고 팩에서 빠지면) ① 이 0 이 되어 운다 — 내려라 · '
    + '★**v1 이 그리기 시작하면** 이 자는 모른다 ⇒ `0250-dark-cells` 를 다시 돌려 A 가 보이면 내려라.',
});

/** ① 팩에서 구조로 센다 — 첫 마디별 셀. */
export function cellsByHead(pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/relation-axes.json'), 'utf8'))) {
  const out = Object.fromEntries(DARK_HEADS.map((h) => [h, 0]));
  const walk = (n, head) => {
    if (typeof n === 'string') { if (HANGUL.test(n) && head in out) out[head] += 1; return; }
    if (Array.isArray(n)) { n.forEach((v) => walk(v, head)); return; }
    if (n && typeof n === 'object') for (const [k, v] of Object.entries(n)) walk(v, head ?? k);
  };
  walk(pack, null);
  return { byHead: out, total: Object.values(out).reduce((a, b) => a + b, 0) };
}

/** ② 엔진이 만드나 — 짝 표본에서 5축 중 문장이 채워진 축 수. ⚠️축에 문장 칸이 없으면 던진다(모르는 모양). */
export function engineWrites(n = 200) {
  const pack = { 'relation-axes': JSON.parse(readFileSync(join(ROOT, 'content/ko/relation-axes.json'), 'utf8')) };
  let axes = 0;
  let written = 0;
  for (const [i, [a, b]] of samplePairs(n).entries()) {
    const pa = personFromRaw({ id: `a${i}`, birth: a.birth, nickname: 'A' });
    const pb = personFromRaw({ id: `b${i}`, birth: b.birth, nickname: 'B' });
    const rax = relationAxes(pa, pb, WHEN, pack);
    if (!rax || !Array.isArray(rax.axes)) die('`relationAxes` 산출에 `axes` 가 없다');
    for (const ax of rax.axes) {
      if (!('text' in ax)) die(`축 \`${ax.axis}\` 에 \`text\` 칸이 없다 — 엔진 모양이 바뀌었다`);
      axes += 1;
      if (typeof ax.text === 'string' && HANGUL.test(ax.text)) written += 1;
    }
  }
  return { pairs: n, axes, written };
}

/** `qa` 게이트 한 줄 — 매번 찍힌다(⛔FAIL 아님 · 등재다). */
export function gateLine(c = cellsByHead(), w = engineWrites(50)) {
  return `relation-axes 안 그려지는 셀 ${c.total}(${Object.entries(c.byHead).map(([h, v]) => `${h} ${v}`).join(' · ')}) — `
    + `엔진이 글자 축 ${w.written}/${w.axes} 을 만들고 v1 이 안 그린다(증거 0250-dark-cells) · ⛔걷어내기 전 등재`;
}

if (isMain(import.meta.url)) {
  const c = cellsByHead();
  const w = engineWrites();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  console.log('');
  console.log(`⚠️★★**등재 — ${NOTE.id}**`);
  console.log(`   증거: ${NOTE.evidence}`);
  console.log(`   ${NOTE.retireWhen}`);
  console.log('');
  say('① 안 그려지는 셀', `${c.total}  (${Object.entries(c.byHead).map(([h, v]) => `${h} ${v}`).join(' · ')})`);
  say('② 엔진이 만드는 글자 축', `${w.written} / ${w.axes}  (짝 ${w.pairs})`);
  say('게이트 한 줄', gateLine(c, engineWrites(50)));
  console.log('');
  console.log('PASS(등재)');
}
