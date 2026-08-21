/**
 * **선정 축 전후 대조기** — 「바꾼 것이 실제로 바뀌었나」를 수로 낸다(2026-08-21 · 지시 0072 조건 2ⓒ·3ⓒ).
 *
 * ★★**바꿔서 아무것도 안 울면, 안전한 게 아니라 잣대가 없는 것이다**(`0072 §1`).
 *   `0071` 이 워크트리 뮤테이션으로 **76.7%** 를 냈고, 그 수가 있었기에 「깨지는 잠금 0」이
 *   **공허하지 않다**는 것을 말할 수 있었다. ⇒ 그 일회성 스크립트를 **도구로 고정**한다.
 *
 * 재는 것:
 *   ① **옛 규칙 ↔ 현행 규칙**이 얼마나 다른 사람을 고르나(kind 별 · 판 크기별)
 *   ② ★**`breaker` 가 `mvp`·`leader`·`moodMaker` 와 겹치는 판**이 몇이나(감독 예상 「나」)
 *   ③ **`villain` 이 최저 페어에 붙는 빈도** — 배정이면 우연 수준이어야 한다
 *
 * ⚠️ **이 도구가 안 보는 것**(관측 대상을 먼저 적는다):
 *   · **문구**를 안 본다 — 어느 템플릿이 뽑히는지는 `golden-lint` 축이고 **그쪽은 선정을 못 본다**.
 *   · **분포의 공정성**(같은 사람이 여러 판에서 반복해 뽑히나)은 **판을 가로질러** 재야 하는데
 *     여기서는 **판마다 독립**으로 본다 — 그 축은 아직 아무도 안 잰다(등재만).
 *   · 합성 멤버다(실사용 분포 아님) — **비율의 절대값이 아니라 「0이 아니다」가 이 도구의 산출**이다.
 *
 *   node tools/board-selection-diff.mjs [--boards=300] [--out]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { allPairs } from '../engine/relationship.js';
import { peopleFromRaw } from '../engine/person.js';
import { hashSeed, rng } from '../engine/seed.js';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 다섯 kind 전부 보유한 최소 팩(템플릿 없으면 카드가 skip 되어 대조가 빈다). */
export const PACK = Object.freeze({
  chemistry: [
    { id: 'p_best', kind: 'bestMatch', tone: 'positive', template: 'b {A} {B}' },
    { id: 'p_seat', kind: 'seating', tone: 'positive', template: 's {A} {B}' },
    { id: 'p_pay', kind: 'whoPays', tone: 'positive', template: 'w {A} {B}' },
    { id: 'p_mvp', kind: 'mvp', tone: 'positive', template: 'm {A}' },
    { id: 'p_game', kind: 'game', tone: 'positive', template: 'g {A}' },
    { id: 'p_lead', kind: 'leader', tone: 'positive', template: 'l {A}' },
    { id: 'p_vill', kind: 'villain', tone: 'spicy', template: 'v {A} {B}' },
    { id: 'p_mood', kind: 'moodMaker', tone: 'positive', template: 'o {A}' },
    { id: 'p_brk', kind: 'breaker', tone: 'positive', template: 'k {A}' },
  ],
});

/** 합성 방 — 결정론(같은 인덱스면 같은 방). 크기는 3~10 순환. */
export function synthRoom(i) {
  const n = 3 + (i % 8);
  return {
    id: `diff-${i}`,
    members: Array.from({ length: n }, (_, j) => ({
      id: `p${i}_${j}`,
      nickname: `P${j}`,
      birth: `19${80 + ((i * 7 + j * 3) % 20)}-${String(1 + ((i + j) % 12)).padStart(2, '0')}`
        + `-${String(1 + ((i * 5 + j) % 28)).padStart(2, '0')}`,
    })),
  };
}

const tie = (a, b, d) => (d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** 한 방의 지표 — **정의대로** 파생(엔진 코드를 베끼지 않는다). */
export function metricsOf(room) {
  const members = peopleFromRaw(room.members).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const pairs = allPairs(members, room.id, PACK);
  const sum = new Map(members.map((m) => [m.id, 0]));
  const own = new Map(members.map((m) => [m.id, []]));
  for (const pw of pairs) {
    for (const s of [pw.a, pw.b]) { sum.set(s.id, sum.get(s.id) + pw.score); own.get(s.id).push(pw.score); }
  }
  const sorted = [...pairs].sort((x, y) => y.score - x.score
    || ([x.a.id, x.b.id].sort().join('-') < [y.a.id, y.b.id].sort().join('-') ? -1 : 1));
  const varOf = (id) => {
    const xs = own.get(id);
    const mu = xs.reduce((p, q) => p + q, 0) / xs.length;
    return xs.reduce((s, x) => s + (x - mu) * (x - mu), 0) / xs.length;
  };
  return { members, sorted, sum, varOf };
}

/** **옛 규칙** 재현 — `breaker` = 합 최저 · `villain` = 최저 페어(2026-08-21 이전). */
export function legacyPicks(m) {
  return {
    breaker: [...m.members].sort((a, b) => tie(a, b, m.sum.get(a.id) - m.sum.get(b.id)))[0].id,
    villain: [m.sorted[m.sorted.length - 1].a.id, m.sorted[m.sorted.length - 1].b.id].sort(),
  };
}

/** **현행 규칙** — 엔진에서 그대로 읽는다(재현이 아니라 실물). */
export function currentPicks(room) {
  const b = generateBoard(room, PACK, { closeFriends: true });
  const pick = (k) => (b.cards.find((c) => c.kind === k) || {}).subjectIds || [];
  return {
    mvp: pick('mvp')[0], leader: pick('leader')[0], moodMaker: pick('moodMaker')[0],
    breaker: pick('breaker')[0], villain: [...pick('villain')].sort(),
  };
}

export function compare(boards = 300) {
  const out = {
    boards,
    changed: { breaker: 0, villain: 0 },
    bySize: {},
    overlap: { mvp: 0, leader: 0, moodMaker: 0, any: 0 },
    villainOnBottom: 0,
    // ★**「우연 수준」은 기대값이 있어야 뜻이 생긴다** — 페어 C(n,2) 중 하나를 고르면 1/C(n,2).
    villainBottomExpected: 0,
    examples: { overlap: [], villainBottom: [] },
  };
  for (let i = 0; i < boards; i += 1) {
    const room = synthRoom(i);
    const n = room.members.length;
    const m = metricsOf(room);
    const old = legacyPicks(m);
    const now = currentPicks(room);
    out.bySize[n] = out.bySize[n] || { boards: 0, breaker: 0, villain: 0 };
    out.bySize[n].boards += 1;

    if (old.breaker !== now.breaker) { out.changed.breaker += 1; out.bySize[n].breaker += 1; }
    if (old.villain.join() !== now.villain.join()) { out.changed.villain += 1; out.bySize[n].villain += 1; }

    // ② 겹침 — `breaker`(분산 최소)가 최고값 셋 중 하나와 같은 사람인가.
    let any = false;
    for (const k of ['mvp', 'leader', 'moodMaker']) {
      if (now.breaker && now.breaker === now[k]) {
        out.overlap[k] += 1; any = true;
        if (out.examples.overlap.length < 5) out.examples.overlap.push({ room: room.id, n, kind: k, who: now.breaker });
      }
    }
    if (any) out.overlap.any += 1;

    // ③ `villain` 이 최저 페어에 붙는 빈도 — 배정이면 우연 수준(기대값과 나란히 본다).
    out.villainBottomExpected += 1 / m.sorted.length;
    if (now.villain.join() === old.villain.join()) {
      out.villainOnBottom += 1;
      if (out.examples.villainBottom.length < 5) out.examples.villainBottom.push({ room: room.id, n });
    }
  }
  return out;
}

if (isMain(import.meta.url)) {
  const arg = process.argv.find((a) => a.startsWith('--boards='));
  const boards = arg ? Number(arg.split('=')[1]) : 300;
  const r = compare(boards);
  const pct = (x) => `${((x / r.boards) * 100).toFixed(1)}%`;
  const lines = [];
  const say = (s) => { lines.push(s); console.log(s); };

  say(`선정 축 전후 대조 — 합성 ${r.boards}판(3~10인) · 옛 규칙 ↔ 현행 규칙`);
  say(`  **바뀐 판** — breaker ${r.changed.breaker}(${pct(r.changed.breaker)})`
    + ` · villain ${r.changed.villain}(${pct(r.changed.villain)})`);
  say(`    (옛: breaker=합 최저 · villain=최저 페어 → 현행: breaker=분산 최소 · villain=시드 배정)`);
  for (const n of Object.keys(r.bySize).sort((a, b) => a - b)) {
    const s = r.bySize[n];
    say(`    ${n}명 ${String(s.boards).padStart(3)}판 — breaker ${s.breaker} · villain ${s.villain}`);
  }
  say(`  ★**breaker ↔ 최고값 겹침** ${r.overlap.any}판(${pct(r.overlap.any)})`
    + ` — mvp ${r.overlap.mvp} · leader ${r.overlap.leader} · moodMaker ${r.overlap.moodMaker}`
    + ` · ⚠️**겹침 처리 규칙은 없다**(수와 예만 낸다 · 만들지 않았다)`);
  for (const e of r.examples.overlap) say(`      · ${e.room}(${e.n}명) breaker == ${e.kind} == ${e.who}`);
  /* ★**「우연 수준」은 기대값 옆에 놓아야 뜻이 생긴다.** 맨 비율만 찍으면 크고 작음을 못 읽는다. */
  const exp = r.villainBottomExpected;
  const ratio = exp > 0 ? (r.villainOnBottom / exp).toFixed(2) : '—';
  say(`  ★**villain 이 최저 페어와 같은 판** ${r.villainOnBottom}(${pct(r.villainOnBottom)})`
    + ` · **기대값 ${exp.toFixed(1)}**(균등 배정 시 Σ1/C(n,2)) · **비 ${ratio}×**`
    + ` — 배정이면 1× 근처여야 한다(페어 수가 적은 3인 방은 확률이 높아 기대값을 끌어올린다)`);
  for (const e of r.examples.villainBottom) say(`      · ${e.room}(${e.n}명)`);
  say('  ⚠️ **안 보는 것**: 문구(골든 축 · 그쪽은 선정을 못 본다) · **판을 가로지르는 분포 공정성**(미측정 축)');
  say('  ⚠️ 합성 멤버다 — **비율의 절대값이 아니라 「0이 아니다」가 이 도구의 산출**이다.');

  if (process.argv.includes('--out')) {
    const dir = join(ROOT, '_workspace');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'board-selection-diff.txt'), `${lines.join('\n')}\n`, 'utf8');
    console.log('  ▸ `_workspace/board-selection-diff.txt`');
  }
  void hashSeed; void rng;   // 시드 계약을 이 도구가 **안 쓴다**는 표시(엔진에서만 돈다)
}
