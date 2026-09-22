#!/usr/bin/env node
/**
 * 0255 §2 — ★★**「타로 예산 162」의 셈법**(⛔손으로 안 센다 · 자가 낸다) · **358 과 무엇이 다른 물음인가** · ★**「하나가 무엇인가」**.
 *
 * ★**왜** — 걸음은 예산 229 = 키 229 · 리포트는 36 = 36 인데 **타로만** 09장 합계줄이 **162** 를 들고 팩 키는 **150** 이다.
 *   감독 `0255 §2`: 「셈법이 없는 수는 수가 아니다」. ⇒ 이 자는 **세 단위를 갈라 세고**, 162 가 **어느 단위의 뺄셈인지**를 찾는다.
 *
 * ── ★단위 셋(상수 ④ · 「하나가 무엇인가」) ──────────────────────────────
 *   · ★**자리**(팩 키) 하나 = `content/ko/_v2/*.json` 의 **키 한 개** = **문장 하나가 앉을 자리**.
 *   · ★**모양** 하나 = 08장 §1 이 그린 **(카드 × 방향 × 뜻 축)** 한 칸 = 「있을 수 있는 자리」. ⛔`0226` 이 **죽인 70** 을 아직 포함한다.
 *   · ★**예산** 하나 = 이 판이 **써야 하는 문장 한 개** = 자리 − ⓐ(**이미 이식해 온 자리**).
 *   ⇒ 세 단위는 **다른 물음의 답**이다: 자리=「몇 칸인가」 · 모양=「몇 칸일 수 있었나」 · 예산=「몇 개를 써야 하나」.
 *
 * ── 이 자가 무는 것 ───────────────────────────────────────────────────
 *   ⓐ 09장 합계줄의 **162** 가 **모양 − ⓐ** 와 같은가(같으면 162 는 **모양 계열** 수다 — 자리 계열인 걸음·리포트와 **단위가 섞였다**).
 *   ⓑ **358** 은 08장 §5·13장의 **팩 전체 예산**(키 416 − ⓐ58)이라 **타로만의 수가 아니다** — 다른 물음.
 *   ⓒ 지금 팩(415)에서 각 수가 얼마인가 · 장에 적힌 수와 **어디서** 갈리는가(파일·줄).
 *
 * ⚠️**안 보는 것**: 어느 수가 **옳은가**(감독 자리 — 이 자는 **셈법과 단위**만 낸다) · `vi` · 08장이 모양을 그린 **이유**.
 *
 * 실행: node tools/measure/0255-budget-units.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MEANING_AXES, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { tarotSplit, keysOf } from './0214-copy-budget.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0255-budget-units: ${msg}`); };
const SPEC = join(ROOT, '.Lumi_doc', 'spec-v2');

/**
 * ★**슬롯 팩 셋** — 09장 §2·§2-d·08장 예산이 **자리**로 세는 것(`step`·`report`·`tarot`).
 * ⚠️★**모든 `_v2` 팩이 슬롯 팩은 아니다**(2026-09-22 · `0286`): `ganji`(04장 **이름 표** 스물둘) ·
 *   `board`(09장 §4 **문구 한 줄**)는 **슬롯 예산 밖**이다 — 폴더를 통째로 세면 「자리 415」가
 *   조용히 438 이 되고 항등이 깨진다. ⇒ **접두로 가르고 나머지는 따로 센다**(`nonSlot`).
 */
export const SLOT_PREFIXES = Object.freeze(['step.', 'report.', 'tarot.']);

/** 팩을 파일·접두로 센다(⛔선언이 아니라 **디스크**). */
export function packCounts() {
  const dir = join(ROOT, 'content/ko/_v2');
  const allKeys = [];
  for (const f of readdirSync(dir)) if (f.endsWith('.json')) allKeys.push(...Object.keys(JSON.parse(readFileSync(join(dir, f), 'utf8'))));
  /* ★슬롯 팩만 「자리」로 센다 — 나머지는 아래 `nonSlot` 이 **수로** 든다(안 세면 안 보인다). */
  const keys = allKeys.filter((k) => SLOT_PREFIXES.some((p) => k.startsWith(p)));
  const by = (p) => keys.filter((k) => k.startsWith(p));
  const tarot = by('tarot.');
  const tail = (k) => k.split('.').slice(2).join('.');
  return {
    all: keys.length,
    /** ★슬롯 밖 팩 — 04장 이름 표·§4 문구. ⛔「자리」에 안 든다(그 사실을 수로 든다). */
    nonSlot: allKeys.length - keys.length,
    step: by('step.').length,
    report: by('report.').length,
    tarot: tarot.length,
    tarotDisplay: tarot.filter((k) => tail(k).startsWith('display.')).length,
    tarotDisplayName: tarot.filter((k) => tail(k) === 'display.name').length,
    tarotMeaning: tarot.filter((k) => !tail(k).startsWith('display.')).length,
  };
}

/** 세 단위의 수 — ⛔손 숫자 0(전부 엔진·팩·`0214` 에서 온다). */
export function units(pack = packCounts()) {
  const shapeMeaning = MAJORS.length * ORIENTATIONS.length * MEANING_AXES.length;   // 08장 §1 모양(죽은 70 포함)
  const shape = shapeMeaning + pack.tarotDisplay;                                   // 176 + 44
  const aCore = tarotSplit().a;                                                     // ⓐ `core`(이식해 온 자리)
  const aTotal = aCore + pack.tarotDisplayName;                                     // ⓐ58 = core ⓐ + display.name
  if (pack.tarotMeaning !== liveMeaningKeys().length) die(`팩 뜻 자리 ${pack.tarotMeaning} ≠ 산 뜻 ${liveMeaningKeys().length}`);
  return {
    shapeMeaning,
    shape,
    seatTarot: pack.tarot,                       // 자리(팩 키) — 150
    deadMeaning: shapeMeaning - pack.tarotMeaning,
    aCore,
    aDisplayName: pack.tarotDisplayName,
    aTotal,
    shapeMinusA: shape - aTotal,                 // ← 09장의 162 가 이것인가
    seatMinusA: pack.tarot - aTotal,             // 자리 계열 타로 예산
    packKeys: pack.all,
    packBudget: pack.all - aTotal,               // 팩 전체 예산(= 358 이 세던 것의 지금 값)
    stepSeat: pack.step,
    reportSeat: pack.report,
  };
}

/** 장에서 그 수가 **어디에** 적혀 있나 — ⛔「없다」와 「안 봤다」를 가르려고 파일·줄을 낸다. */
export function whereIn(numbers, dir = SPEC) {
  const out = {};
  for (const n of numbers) out[n] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const lines = readFileSync(join(dir, f), 'utf8').split('\n');
    lines.forEach((line, i) => {
      for (const n of numbers) {
        if (new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(line)) out[n].push({ file: f, line: i + 1, text: line.trim().slice(0, 110) });
      }
    });
  }
  return out;
}

export function measure() {
  const pack = packCounts();
  const u = units(pack);
  const where = whereIn([162, 358, 220, u.seatTarot, u.packKeys, u.packBudget, u.seatMinusA], SPEC);
  /* ★셈법 판정 — 162 가 **모양 − ⓐ** 인가. 아니면 이 자는 답을 못 찾은 것이고 **그렇게 적는다**(폴백 0). */
  const is162ShapeMinusA = u.shapeMinusA === 162;
  const declared = keysOf().length;
  return { pack, u, where, is162ShapeMinusA, declared };
}

export function report(m = measure()) {
  const { u, where } = m;
  const L = [];
  L.push('# 「타로 예산 162」의 셈법 · 단위 셋 (생성물 · `0255 §2`)');
  L.push('');
  L.push('> `node tools/measure/0255-budget-units.mjs` 가 만든 **생성물**입니다. ⛔손 숫자 0 — 팩·엔진·`0214` 에서 옵니다.');
  L.push('');
  L.push('## ★「하나가 무엇인가」 — 한 줄씩');
  L.push('');
  L.push(`- ★**자리 하나** = 팩(\`content/ko/_v2/\`) 의 **키 한 개** = 문장 하나가 앉을 자리. 타로 자리 **${u.seatTarot}** = 뜻 ${u.seatTarot - u.aDisplayName * 2} + 표시 ${u.aDisplayName * 2}.`);
  L.push(`- ★**모양 하나** = 08장 §1 의 **(카드 ${MAJORS.length} × 방향 ${ORIENTATIONS.length} × 뜻 축 ${MEANING_AXES.length})** 한 칸 = 「있을 수 있었던 자리」. 모양 **${u.shape}** = 뜻 ${u.shapeMeaning} + 표시 ${u.shape - u.shapeMeaning} · ⛔그중 **죽은 ${u.deadMeaning}**(\`0226\`)은 팩에 **없다**.`);
  L.push(`- ★**예산 하나** = 이 판이 **써야 하는 문장 한 개** = 자리 − ⓐ(**이미 이식해 온 자리** ${u.aTotal} = \`core\` ⓐ ${u.aCore} + \`display.name\` ${u.aDisplayName}).`);
  L.push('');
  L.push('## ⓐ 162 의 셈법');
  L.push('');
  L.push(`★**162 = 모양 ${u.shape} − ⓐ ${u.aTotal} = ${u.shapeMinusA}** — ${m.is162ShapeMinusA ? '**맞다**' : '⛔**안 맞는다**(이 자는 셈법을 못 찾았다)'}.`);
  L.push(`⇒ ★**162 는 「모양」 계열 수**다. 같은 줄의 걸음 **${u.stepSeat}** · 리포트 **${u.reportSeat}** 은 **「자리」 계열**이라 ★**한 식 안에 단위가 둘**이다.`);
  L.push(`자리 계열로 세면 타로 예산은 **${u.seatMinusA}** = 자리 ${u.seatTarot} − ⓐ ${u.aTotal} 이고, 그때 총 예산은 **${u.packBudget}** = 팩 ${u.packKeys} − ⓐ ${u.aTotal}.`);
  L.push(`차이 **${162 - u.seatMinusA}** 는 정확히 **죽은 뜻 ${u.deadMeaning}**(모양에만 있고 자리에 없다).`);
  L.push('');
  L.push('## ⓑ 358 은 다른 물음이다');
  L.push('');
  L.push('- **358** = **팩 전체 예산**(키 416 − ⓐ58) — **타로만의 수가 아니다**(08장 §5 · 13장).');
  L.push(`- 지금 팩은 **${u.packKeys}**(\`0253\` 이 \`{attract}\` 한 자리를 걷었다) ⇒ 같은 셈법의 지금 값은 **${u.packBudget}**.`);
  L.push('');
  L.push('## ⓒ 그 수가 장 어디에 있나 (파일 · 줄)');
  L.push('');
  L.push('| 수 | 자리 |');
  L.push('|---|---|');
  for (const [n, hits] of Object.entries(where)) {
    L.push(`| **${n}** | ${hits.length ? hits.map((h) => `\`${h.file}:${h.line}\``).join(' · ') : '**없음**'} |`);
  }
  L.push('');
  L.push('## ★폭 + 단위 + 「이 값이면 무엇이 틀린 것인가」');
  L.push('');
  L.push('| 축 | 지금 값 | 폭 | 단위 | 이 값이면 틀린 것 |');
  L.push('|---|---|---|---|---|');
  L.push(`| 모양 − ⓐ | **${u.shapeMinusA}** | 162 고정(죽은 ${u.deadMeaning} 이 안 움직이는 동안) | 모양 칸 | ≠162 = 08장 §1 의 모양이 바뀌었다(카드·축·방향 수) |`);
  L.push(`| 자리 − ⓐ | **${u.seatMinusA}** | ${u.seatMinusA - 5} ~ ${u.seatMinusA + 5} | 팩 키 | 폭 밖 = 팩 타로 키가 움직였다(죽은 뜻이 돌아왔거나 표시가 바뀌었다) |`);
  L.push(`| 팩 예산 | **${u.packBudget}** | 걸음이 ±5 움직이면 같이 ±5 | 팩 키 | 415−58 과 다르면 ⓐ 의 정의가 바뀐 것이다 |`);
  L.push('');
  L.push('⚠️**이 자가 안 보는 것**: 어느 수를 장에 남길지(⛔감독) · 08장이 모양을 그린 이유 · `vi`.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0255'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0255/budget-units.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  say('자리(팩 키) 타로', m.u.seatTarot);
  say('모양(08장 §1)', `${m.u.shape} = 뜻 ${m.u.shapeMeaning} + 표시 ${m.u.shape - m.u.shapeMeaning} · 죽은 뜻 ${m.u.deadMeaning}`);
  say('ⓐ(이식해 온 자리)', `${m.u.aTotal} = core ⓐ ${m.u.aCore} + display.name ${m.u.aDisplayName}`);
  say('★162 = 모양 − ⓐ ?', `${m.u.shapeMinusA} — ${m.is162ShapeMinusA ? '맞다(162 는 모양 계열)' : '⛔안 맞는다'}`);
  say('자리 계열 타로 예산', m.u.seatMinusA);
  say('팩 키 · 팩 예산', `${m.u.packKeys} · ${m.u.packBudget}`);
  say('162 − 자리예산', `${162 - m.u.seatMinusA} (= 죽은 뜻 ${m.u.deadMeaning})`);
  for (const [n, hits] of Object.entries(m.where)) say(`  ${n} 이 적힌 자리`, hits.length ? hits.map((h) => `${h.file}:${h.line}`).join(' · ') : '없음');
  say('산출', '_workspace/0255/budget-units.md');
  console.log('');
  console.log(m.is162ShapeMinusA ? 'PASS(측정)' : '⛔FAIL — 162 의 셈법을 못 찾았다');
}
