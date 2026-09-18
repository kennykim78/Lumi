#!/usr/bin/env node
/**
 * 0259 — ★★**`plan` 픽스처**(10장 §7-2 · §7-6 · 09장 §3).
 *
 * ★**왜 이 자가 생겼나** — `0258` 이 **주인 없는 층**을 잡았다: `plan` 을 09장은 「트레이스 밖」이라
 *   넘기고 10장엔 언급이 0 이었다. 감독이 **10장 §7** 을 신설해 그릇을 줬다.
 *   ⇒ ★**그 절을 읽는 자가 0 이었다**(`0259 §6-b` ⓶). 이 자가 그 자리다.
 *
 * ★**이 자가 하는 일**:
 *   ⓐ 09장 §3 의 조건 넷으로 `candidates[]` 를 **정의대로 다시 계산**한다.
 *   ⓑ `picked = candidates[dayIndex(when) mod N]` · **N=0 이면 `dice` + `fallback: no candidate` + `[]`**.
 *   ⓒ ★**통마다 선다**(상수 ⑨ · 10장 §7-6): 후보 **0·1·2·3·4** 각각에 「`picked` 가 무엇인가 ·
 *      저장을 비우고 **다시 계산하면 바이트 동일인가**」. ⛔「분모 N 하나」로 닫지 않는다.
 *   ⓓ 후보 수 **분포**를 판을 돌려 잰다(⛔감독이 정할 문구는 안 쓴다 — **수만 낸다**).
 *
 * ⛔**구현을 베끼지 않는다** — 엔진에는 `plan` 을 만드는 코드가 **아직 없다**. 이 자는 09장 §3 의
 *   **정의**대로 계산한다. 그래서 「같은 코드로 같은 답」이 아니다.
 * ⛔**사본 0** — `dayIndex`(`engine/element.js`)와 `judgeToday`(`engine/judge.js`)를 **임포트**한다.
 *
 * ⚠️★**이 자가 못 보는 것**(수를 적기 전에 적는다 · 상수 ③):
 *   · ★**09장 §3 의 산문을 안 본다** — 장에서 읽은 것은 **수 4**(도구 넷) 하나다. 조건의 **뜻**은
 *     이 파일의 `CONDITIONS` 가 손으로 든 것이고, 장이 그 뜻을 고치면 **이 자는 안 운다**.
 *   · ★**「첫 방문」을 못 본다**(조건 4 의 절반) — 저장 상태는 기계 밖이다. `birthTime unknown` 만 본다.
 *   · **저장을 안 본다** — `localStorage lumi:plan:<face>:<date>` 는 브라우저 것이다. 이 자가 드는 것은
 *     10장 §7-2 의 ★**「저장이 없어도 같은 값이 나오는가」**뿐이다.
 *   · **판은 내가 고른 것**이다 — 생일·날짜 격자 밖의 분포는 안 보인다.
 *   · ⛔**분포로 제품을 정하지 않는다** — 수는 값이고, 문구는 감독 자리다.
 *
 * 실행: node tools/measure/0259-plan-fixture.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { dayIndex } from '../../engine/element.js';
import { judgeToday } from '../../engine/judge.js';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CHAPTER = 'tools/../.Lumi_doc/spec-v2/09-domain-experience-projection.md';

/** ★09장 §3 이 정본인 **도구 넷** — 차례가 후보표 차례다. */
export const INSTRUMENTS = Object.freeze(['dice', 'pendulum', 'crystal', 'almanac']);
/** 후보 0 인 날의 규칙(09장 §3 · 2026-09-17 감독이 정했다). */
export const FALLBACK = Object.freeze({ id: 'dice', rule: 'fallback: no candidate' });
export const ROTATION = 'rotation: dayIndex(when) mod N';

/**
 * ★**장에서 읽는다 — 두 경로로**(`0259 §6-a` ④: 「가능하면 조건 넷의 수만이라도 장에서 읽어라」).
 * ⛔경로가 하나면 「장이 바뀌었다」를 못 본다. 두 경로가 다르면 **던진다**(폴백 0).
 */
export function fourFromChapter(root = ROOT) {
  const md = readFileSync(join(root, '.Lumi_doc/spec-v2/09-domain-experience-projection.md'), 'utf8');
  const idLine = md.split('\n').find((l) => l.includes('도구 id 넷'));
  if (!idLine) throw new Error('0259-plan-fixture: 09장 §3 에서 「도구 id 넷」 줄을 못 찾았다');
  const byId = INSTRUMENTS.filter((one) => idLine.includes('`' + one + '`')).length;

  const tableLine = md.split('\n').find((l) => l.includes('후보표(의미 → 도구)'));
  if (!tableLine) throw new Error('0259-plan-fixture: 09장 §3 에서 후보표 줄을 못 찾았다');
  const byArrow = (tableLine.match(/→ \*\*/g) || []).length;

  if (byId !== byArrow) {
    throw new Error('0259-plan-fixture: 장을 읽는 두 경로가 다르다 — id ' + byId + ' vs 후보표 ' + byArrow
      + ' (★고치지 말고 올려라 · `0259 §6-b` ⓸)');
  }
  return { four: byId, byId, byArrow };
}

/**
 * ★조건 넷 — 09장 §3 **정의대로**. 차례는 `INSTRUMENTS` 와 같다.
 * ⚠️조건 4 는 **절반만** 본다(「첫 방문」은 저장 상태라 기계 밖 · 헤더에 적었다).
 */
export const CONDITIONS = Object.freeze([
  Object.freeze({
    id: 'dice',
    why: '`flow.day` 가 이동·변화 신호(favor 절대값 ≥ 2)',
    holds: (t) => Math.abs(t.flow.day.favor.value) >= 2,
  }),
  Object.freeze({
    id: 'pendulum',
    why: '`today.favor.band` 가 「조심/순조」 경계(값 ±1)',
    holds: (t) => Math.abs(t.today.favor.value) === 1,
  }),
  Object.freeze({
    id: 'crystal',
    why: '`today.context` 에 `daeun`/`year` 가 `day` 와 부호 반대',
    holds: (t) => {
      const day = Math.sign(t.today.favor.value);
      if (day === 0) return false;
      return (t.today.context || []).some((layer) => {
        if (layer.layer !== 'daeun' && layer.layer !== 'year') return false;
        if (!layer.favor) return false;                       // ⛔null 은 「후보 아님」이지 0 이 아니다
        const other = Math.sign(layer.favor.value);
        return other !== 0 && other !== day;
      });
    },
  }),
  Object.freeze({
    id: 'almanac',
    why: '첫 방문 · `input.confidence.birthTime = unknown`',
    holds: (t) => t.input.confidence.birthTime === 'unknown',
  }),
]);

/** ★`plan` 을 **정의대로** 짓는다(10장 §7-1 의 꼴 그대로 · ⛔판단값을 안 넣는다). */
export function planFor(person, when) {
  const t = judgeToday({ birth: person.birth, hour: person.hour, when }, {});
  const candidates = CONDITIONS.filter((c) => c.holds(t)).map((c) => c.id);
  if (!candidates.length) {
    return { instrument: { id: FALLBACK.id, why: { candidates: [], rule: FALLBACK.rule, picked: FALLBACK.id } } };
  }
  const picked = candidates[dayIndex(when) % candidates.length];
  return { instrument: { id: picked, why: { candidates, rule: ROTATION, picked } } };
}

/** 저장이 없어도 같은 값인가 — ★**바이트로** 묻는다(10장 §7-2 꼬리). */
export function recomputeIdentical(person, when) {
  const a = JSON.stringify(planFor(person, when));
  const b = JSON.stringify(planFor(person, when));
  return { same: a === b, bytes: Buffer.byteLength(a, 'utf8') };
}

/** 판 — ⛔무작위가 아니다(격자). 생일 × 날짜. */
export function board(days = 60) {
  const people = [
    { birth: '1990-05-17', hour: 9 },
    { birth: '1993-11-02', hour: 14 },
    { birth: '1978-02-09', hour: 23 },
    { birth: '2001-07-30', hour: 3 },
    { birth: '1985-12-24', hour: undefined },              // ★생시 없음 — 조건 4 가 서는 자리
  ];
  const when = [];
  for (let i = 0; i < days; i += 1) {
    const d = new Date(Date.UTC(2026, 0, 1 + i));
    when.push(d.toISOString().slice(0, 10));
  }
  return { people, when, size: people.length * when.length };
}

/** ★**통마다** — 후보 수 0·1·2·3·4 각각의 판 수 · 그 통의 `picked` 들 · 재계산 동일 수. */
export function census(b = board()) {
  const bins = new Map();
  for (let n = 0; n <= INSTRUMENTS.length; n += 1) {
    bins.set(n, { n, plays: 0, picked: new Map(), recomputed: 0, sample: null });
  }
  for (const person of b.people) {
    for (const when of b.when) {
      const plan = planFor(person, when);
      const n = plan.instrument.why.candidates.length;
      const bin = bins.get(n);
      bin.plays += 1;
      bin.picked.set(plan.instrument.id, (bin.picked.get(plan.instrument.id) || 0) + 1);
      if (recomputeIdentical(person, when).same) bin.recomputed += 1;
      if (!bin.sample) bin.sample = { birth: person.birth, when, plan };
    }
  }
  const rows = [...bins.values()];
  return {
    size: b.size,
    rows,
    empty: rows.filter((r) => r.plays === 0).map((r) => r.n),
    drifted: rows.filter((r) => r.recomputed !== r.plays).map((r) => r.n),
  };
}

export const LIMITS = Object.freeze([
  '★**09장 §3 의 산문을 안 본다** — 장에서 읽은 것은 **수 4**(도구 넷) 하나다. 조건의 **뜻**이 바뀌면 이 자는 안 운다.',
  '★**「첫 방문」을 못 본다**(조건 4 의 절반) — 저장 상태는 기계 밖이다. `birthTime unknown` 만 본다.',
  '**저장을 안 본다** — 드는 것은 「저장이 없어도 같은 값인가」뿐이다(10장 §7-2).',
  '**판은 내가 고른 격자**다 — 그 밖의 분포는 안 보인다.',
  '⛔**분포로 제품을 정하지 않는다** — 수는 값이고 **문구는 감독 자리**다.',
]);

export function report(m, four) {
  const L = ['# `plan` 픽스처 — **통마다** (생성물 · 10장 §7-2·§7-6 · 09장 §3)', ''];
  L.push('> ⛔「분모 N 하나」로 닫지 않는다 — 후보 수 **통마다** 선다(상수 ⑨).', '');
  L.push('장에서 읽은 **도구 수 ' + four.four + '** (id 줄 ' + four.byId + ' · 후보표 줄 ' + four.byArrow + ' — 두 경로가 같다)');
  L.push('판 **' + m.size + '**', '');
  L.push('| 후보 수 | 판 | picked | 재계산 바이트 동일 |', '|---|---|---|---|');
  for (const r of m.rows) {
    const picked = r.plays ? [...r.picked.entries()].map((e) => '`' + e[0] + '` ' + e[1]).join(' · ') : '—';
    L.push('| **' + r.n + '** | ' + r.plays + ' | ' + picked + ' | ' + (r.plays ? r.recomputed + '/' + r.plays : '—') + ' |');
  }
  L.push('');
  if (m.empty.length) L.push('⚠️★**판이 0 인 통 ' + m.empty.join(' · ') + '** — 이 격자로는 그 통이 **안 나왔다**(없다는 뜻이 아니다).', '');
  L.push('### ⚠️이 자의 한계', '');
  for (const one of LIMITS) L.push('- ' + one);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const four = fourFromChapter();
  const m = census();
  const say = (k, v) => console.log(String(k).padEnd(28) + ' ' + v);
  mkdirSync(join(ROOT, '_workspace/0259'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0259/plan-fixture.md'), report(m, four) + '\n', 'utf8');
  console.log('');
  console.log('  ⚠️수를 적기 전에 — ' + LIMITS[0]);
  console.log('');
  say('장에서 읽은 도구 수', four.four + '  (두 경로: id ' + four.byId + ' · 후보표 ' + four.byArrow + ')');
  say('판', m.size);
  console.log('');
  for (const r of m.rows) {
    const picked = r.plays ? [...r.picked.entries()].map((e) => e[0] + ' ' + e[1]).join(' · ') : '—';
    say('  후보 ' + r.n, String(r.plays).padStart(4) + ' 판 · ' + picked + (r.plays ? '  · 재계산 동일 ' + r.recomputed + '/' + r.plays : ''));
  }
  console.log('');
  if (m.empty.length) say('⚠️판이 0 인 통', m.empty.join(' · ') + ' — 이 격자로는 안 나왔다(없다는 뜻이 아니다)');
  if (m.drifted.length) say('⛔재계산이 흔들린 통', m.drifted.join(' · '));
  console.log('');
  say('산출', '_workspace/0259/plan-fixture.md');
  console.log(m.drifted.length ? '⛔재계산이 흔들렸다 — 결정론이 깨졌다' : 'PASS(측정)');
}
