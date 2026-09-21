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
 *   ⓒ ★**통마다 선다**(상수 ⑨ · 10장 §7-6): 후보 **0·1·2·3** 각각에 「`picked` 가 무엇인가 ·
 *      저장을 비우고 **다시 계산하면 바이트 동일인가**」. ⛔「분모 N 하나」로 닫지 않는다.
 *      ★**통 4 는 구조적으로 못 난다**(상한 3 · `0269`) — 통은 **남겨 두고 0 을 단언한다**(덫).
 *   ⓓ 후보 수 **분포**를 판을 돌려 잰다(⛔감독이 정할 문구는 안 쓴다 — **수만 낸다**).
 *
 * ★★**2026-09-21 · `0267` 4 — 생산자가 섰다. 이 자는 이제 그것을 수입한다.**
 *   앞 판은 엔진에 `plan` 코드가 **없어서** 이 파일이 09장 §3 의 정의를 손으로 들고 있었다.
 *   `engine/plan.js` 가 서면서 **두 구현이 나란히 서는 꼴**이 됐고, 그게 결함이다(`0267` 4-②).
 *   ⇒ `INSTRUMENTS`·`FALLBACK`·`ROTATION`·`CONDITIONS`·`planFor` 는 **엔진 것을 그대로 쓴다**(사본 0).
 *   ⚠️★**수입하기 전에 갈린 판을 먼저 쟀다** — 두 구현이 **동시에 서 있는 동안** 판 300 을 대 보고
 *     **300/300 바이트 동일**이었다(`0267` 보고). ⛔수입한 뒤에는 이 대조를 다시 못 한다(같은 코드다).
 *
 * ⚠️★★**수입으로 **잃은 축**을 적어 둔다**(⛔안 적으면 다음 사람이 초록을 넓게 읽는다):
 *   · **잃은 것** = `candidates[]` 를 **독립으로 다시 계산하던 축**. 이제 조건 술어가 엔진 것 하나뿐이라
 *     「엔진이 조건을 잘못 들었다」를 이 자는 **원리적으로 못 본다**.
 *   · **남은 것** = ⓐ `picked` 를 **정의로 다시 세는 축**(`dayIndex(when) mod N` — 잠금 `P3` 이 든다) ·
 *     ⓑ 장에서 **도구 수 4** 를 두 경로로 읽는 축(`fourFromChapter`) · ⓒ 통마다의 재계산 바이트 동일.
 *
 * ⚠️★**이 자가 못 보는 것**(수를 적기 전에 적는다 · 상수 ③):
 *   · ★**09장 §3 의 산문을 안 본다** — 장에서 읽은 것은 **수 4**(도구 넷) 하나다. 조건의 **뜻**은
 *     `engine/plan.js` 의 `CONDITIONS` 가 든 것이고, 장이 그 뜻을 고치면 **이 자는 안 운다**.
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
import { INSTRUMENTS, FALLBACK, ROTATION, CONDITIONS, MAX_CANDIDATES, planFor } from '../../engine/plan.js';
import { isMain } from '../_is-main.mjs';

/* ★**생산자를 그대로 내보낸다**(`0267` 4-② · 사본 0) — 읽는 쪽 호출 꼴은 안 바뀐다. */
export { INSTRUMENTS, FALLBACK, ROTATION, CONDITIONS, MAX_CANDIDATES, planFor };

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CHAPTER = 'tools/../.Lumi_doc/spec-v2/09-domain-experience-projection.md';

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

/* ★**조건 넷과 `planFor` 는 `engine/plan.js` 에 있다**(`0267` 4-② · 위에서 수입해 그대로 내보낸다).
 *  ⛔여기에 다시 적지 마라 — 두 구현이 나란히 서면 그게 결함이다. */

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

/**
 * ★**통마다** — 후보 수 통 각각의 판 수 · 그 통의 `picked` 들 · 재계산 동일 수.
 *
 * ★★**판이 0 인 통은 두 가지다 — 섞지 않는다**(`0269` 1-① · 10장 §7-6):
 *   · `impossible` = ★**구조적으로 못 나는 통**(통 4 — 조건 1·2 가 한 수를 본다 · `EXCLUSIVE_PAIR`).
 *     ⇒ 여기에 판이 **하나라도 들어오면 그건 「드디어 나왔다」가 아니라 구조가 깨진 것**이다(`broken`).
 *   · `empty` = **이 격자에 안 나온 통** — 앞으로 생길 수 있다. ⛔「없다」가 아니다.
 * ⚠️통 4 를 **지우지 않고 둔다** — 지우면 그 날이 왔을 때 `bins.get(4)` 가 `undefined` 로 조용히 터진다.
 *   ★**남겨서 0 을 단언하는 것이 덫(tripwire)이다.**
 */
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
  /* ★구조적으로 못 나는 통 = 상한 **위**의 통. 상한은 생산자가 근거와 함께 든다. */
  const impossible = rows.filter((r) => r.n > MAX_CANDIDATES).map((r) => r.n);
  return {
    size: b.size,
    rows,
    impossible,
    /* ⛔`empty` 에서 구조적으로 못 나는 통을 **뺀다** — 섞으면 「못 본 것」이 「못 나는 것」을 덮는다. */
    empty: rows.filter((r) => r.plays === 0 && !impossible.includes(r.n)).map((r) => r.n),
    /* ★덫 — 못 나야 할 통에 판이 들어왔다. 「드디어 나왔다」가 아니라 **구조가 깨졌다**. */
    broken: rows.filter((r) => impossible.includes(r.n) && r.plays > 0).map((r) => r.n),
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
  /* ★★두 줄을 **가른다**(`0269` 1-①) — 한 칸에 섞으면 「못 본 것」이 「못 나는 것」을 덮는다. */
  if (m.impossible.length) {
    L.push('★**구조적으로 못 나는 통 ' + m.impossible.join(' · ') + '** — 상한이 **' + MAX_CANDIDATES
      + '** 이다(조건 1·2 가 한 수를 본다 · `engine/plan.js` `EXCLUSIVE_PAIR`). ⛔「안 나왔다」가 아니라 **못 난다**.', '');
  }
  if (m.broken.length) {
    L.push('⛔★**못 나야 할 통에 판이 들어왔다 — ' + m.broken.join(' · ') + '**. 「드디어 나왔다」가 아니라 **구조가 깨졌다**'
      + '(`today.favor` 가 사본이 됐나). ⛔고치지 말고 올려라.', '');
  }
  if (m.empty.length) L.push('⚠️★**이 격자에 안 나온 통 ' + m.empty.join(' · ') + '** — ⛔「없다」가 아니다(앞으로 생길 수 있다).', '');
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
  if (m.impossible.length) say('★구조적으로 못 나는 통', m.impossible.join(' · ') + ' — 상한 ' + MAX_CANDIDATES + '(조건 1·2 가 한 수를 본다) · ⛔「안 나왔다」가 아니다');
  if (m.broken.length) say('⛔구조가 깨졌다', m.broken.join(' · ') + ' — 못 나야 할 통에 판이 들어왔다 · ⛔고치지 말고 올려라');
  if (m.empty.length) say('⚠️이 격자에 안 나온 통', m.empty.join(' · ') + ' — ⛔「없다」가 아니다');
  if (m.drifted.length) say('⛔재계산이 흔들린 통', m.drifted.join(' · '));
  console.log('');
  say('산출', '_workspace/0259/plan-fixture.md');
  console.log(m.broken.length ? '⛔구조가 깨졌다 — 상한 논증이 무너졌다'
    : m.drifted.length ? '⛔재계산이 흔들렸다 — 결정론이 깨졌다' : 'PASS(측정)');
}
