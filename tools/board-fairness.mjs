/**
 * **편중 축** — 「판을 가로질러 **같은 사람이 계속 뽑히나**」(2026-08-22 신설 · 지시 0074 조건 2).
 *
 * ★★**한 판 안의 겹침은 증상이고, 판을 가로지르는 편중이 병이다**(`0074 §1ⓒ`).
 *   `0073` 이 겹침 110판을 셌지만 **그건 판마다 독립**이었다. `breaker` 를 고친 이유가
 *   **「반복하면 같은 사람이 계속 뽑힌다」**였는데 **그 반복 자체는 아무도 안 재고 있었다.**
 *   ⇒ 고친 이유를 재는 자를 만든다. **없으면 다음 교체도 믿음으로 하게 된다.**
 *
 * ★**멤버 집합을 고정하고 방 id 만 바꾼다.** 그래야 **선정 규칙의 편중**이
 *   **멤버 구성 효과**와 안 섞인다(같은 사람들이 여러 번 모이는 것이 실제 모임의 모습이기도 하다).
 *   ⚠️ 방 id 가 ctx 라 **페어 점수는 판마다 달라진다** — 「같은 점수를 300번」이 아니다.
 *
 * ⚠️ **이 도구가 안 보는 것**(관측 대상을 먼저 적는다):
 *   · **실사용 분포를 못 본다** — 합성 생일·고정 인원이라 **실제 사용자 조합이 아니다.**
 *     ⇒ **비율의 절대값이 아니라 「규칙 사이의 차이」가 산출**이다(같은 코호트를 두 규칙에 통과시킨다).
 *   · **「얼마면 편중인가」를 판정하지 않는다** — 잣대(최다÷최소)와 수만 낸다. **판정은 감독**(조건 2ⓓ).
 *   · **문구**를 안 본다(골든 축이고 그쪽은 선정을 못 본다).
 *   · **한 판 안의 겹침**은 `board-selection-diff` 소관이다 — **다른 축**이라 여기서 안 센다.
 *
 *   node tools/board-fairness.mjs [--boards=300] [--out]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { allPairs } from '../engine/relationship.js';
import { peopleFromRaw } from '../engine/person.js';
import { hashSeed, rng } from '../engine/seed.js';
import { isMain } from './_is-main.mjs';
import { PACK } from './board-selection-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const KINDS = Object.freeze(['mvp', 'leader', 'moodMaker', 'breaker', 'villain']);

/** 고정 코호트 — **같은 사람들**이 여러 번 모인다. 생일은 결정론 합성. */
export function cohort(size, tag) {
  return Array.from({ length: size }, (_, j) => ({
    id: `${tag}${j}`,
    nickname: `P${j}`,
    birth: `19${80 + ((j * 7 + size * 3) % 20)}-${String(1 + ((j * 5 + size) % 12)).padStart(2, '0')}`
      + `-${String(1 + ((j * 11 + size) % 28)).padStart(2, '0')}`,
  }));
}

const tie = (a, b, d) => (d !== 0 ? d : a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** 한 판의 지표 — **정의대로** 파생(엔진 코드를 베끼지 않는다). */
function metricsOf(members, roomId) {
  const pairs = allPairs(members, roomId, PACK);
  const sum = new Map(members.map((m) => [m.id, 0]));
  const peak = new Map(members.map((m) => [m.id, 0]));
  const own = new Map(members.map((m) => [m.id, []]));
  for (const pw of pairs) {
    for (const s of [pw.a, pw.b]) {
      sum.set(s.id, sum.get(s.id) + pw.score);
      if (pw.score > peak.get(s.id)) peak.set(s.id, pw.score);
      own.get(s.id).push(pw.score);
    }
  }
  const sorted = [...pairs].sort((x, y) => y.score - x.score
    || ([x.a.id, x.b.id].sort().join('-') < [y.a.id, y.b.id].sort().join('-') ? -1 : 1));
  const varOf = (id) => {
    const xs = own.get(id);
    const mu = xs.reduce((p, q) => p + q, 0) / xs.length;
    return xs.reduce((s, x) => s + (x - mu) * (x - mu), 0) / xs.length;
  };
  return { sum, peak, sorted, varOf };
}

/**
 * ★**옛 규칙 전건을 독립 재현**한다 — 「안 바뀐 셋은 현행에서 빌려 오면 되지」가 **가장 위험한 지름길**이다.
 *   (규칙이 안 바뀐 것을 **가정**하지 않고 **다시 구해서** 비교한다.)
 */
export function legacyPicks(members, roomId) {
  const m = metricsOf(members, roomId);
  const ranked = [...members].sort((a, b) => tie(a, b, m.sum.get(b.id) - m.sum.get(a.id)));
  const mvp = ranked[0];
  const leader = ranked.length > 1 && ranked[0].id === mvp.id ? ranked[1] : ranked[0];
  const mood = [...members].sort((a, b) => tie(a, b, m.peak.get(b.id) - m.peak.get(a.id)))[0];
  const bottom = m.sorted[m.sorted.length - 1];
  return {
    mvp: [mvp.id],
    leader: [leader.id],
    moodMaker: [mood.id],
    // ↓ 이 둘만 2026-08-21 에 바뀌었다(옛: 합 최저 · 최저 페어).
    breaker: [[...members].sort((a, b) => tie(a, b, m.sum.get(a.id) - m.sum.get(b.id)))[0].id],
    villain: [bottom.a.id, bottom.b.id].sort(),
  };
}

/** 현행 규칙 — **엔진에서 그대로 읽는다**(재현이 아니라 실물). */
export function currentPicks(room) {
  const b = generateBoard(room, PACK, { closeFriends: true });
  const out = {};
  for (const k of KINDS) {
    const c = b.cards.find((x) => x.kind === k);
    out[k] = c ? [...c.subjectIds].sort() : [];
  }
  return out;
}

/** 사람별 뽑힘 수 → 편중 지표. **판정하지 않는다 — 잣대와 수만.** */
export function spreadOf(counts, ids) {
  const vals = ids.map((id) => counts.get(id) || 0);
  const max = Math.max(...vals), min = Math.min(...vals);
  const total = vals.reduce((a, b) => a + b, 0);
  const even = total / ids.length;                          // 완전 균등일 때의 1인당 수
  return {
    max, min, total,
    ratio: min === 0 ? Infinity : max / min,                 // ★최다 ÷ 최소(감독 지목 잣대)
    // ★**한 번도 안 뽑힌 사람** — 비율이 Infinity 가 되는 자리라 따로 센다.
    zero: vals.filter((v) => v === 0).length,
    // 균등에서 얼마나 떨어졌나(최대 편차 ÷ 균등) — 비율이 못 보는 「전체 모양」.
    skew: even > 0 ? (max - even) / even : 0,
  };
}

/**
 * ★**타이브레이크가 원인인가** — 감독 예상 「가」의 **이유** 부분(조건 2 · `0074 §3`).
 *   「점수가 같을 때 인덱스 순서로 고르면 앞자리가 계속 뽑힌다」가 가설이다.
 *   ⇒ **동점이 실제로 몇 번 일어나나**를 센다. 동점이 드물면 편중의 원인은 타이브레이크가 아니다.
 *   ⚠️ **원인을 판정하지 않는다** — 「동점 빈도」라는 **다른 수**를 옆에 놓을 뿐이다.
 */
export function tieRate(boards, size) {
  const raw = cohort(size, `c${size}_`);
  const members = peopleFromRaw(raw).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let sumTie = 0, peakTie = 0, varTie = 0;
  for (let i = 0; i < boards; i += 1) {
    const m = metricsOf(members, `fair-${size}-${i}`);
    const top = (f) => {
      const vals = members.map(f).sort((a, b) => b - a);
      return vals[0] === vals[1];
    };
    if (top((x) => m.sum.get(x.id))) sumTie += 1;
    if (top((x) => m.peak.get(x.id))) peakTie += 1;
    if (top((x) => -m.varOf(x.id))) varTie += 1;
  }
  return { boards, size, sumTie, peakTie, varTie };
}

export function measure(boards = 300, sizes = [5, 6, 8]) {
  const rows = [];
  for (const size of sizes) {
    const raw = cohort(size, `c${size}_`);
    const members = peopleFromRaw(raw).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const ids = members.map((m) => m.id);
    const cur = Object.fromEntries(KINDS.map((k) => [k, new Map(ids.map((i) => [i, 0]))]));
    const old = Object.fromEntries(KINDS.map((k) => [k, new Map(ids.map((i) => [i, 0]))]));
    for (let i = 0; i < boards; i += 1) {
      const room = { id: `fair-${size}-${i}`, members: raw };
      const c = currentPicks(room);
      const l = legacyPicks(members, room.id);
      for (const k of KINDS) {
        for (const id of c[k]) cur[k].set(id, cur[k].get(id) + 1);
        for (const id of l[k]) old[k].set(id, old[k].get(id) + 1);
      }
    }
    for (const k of KINDS) {
      rows.push({
        size, kind: k, ids,
        after: spreadOf(cur[k], ids), before: spreadOf(old[k], ids),
        afterCounts: ids.map((i) => cur[k].get(i)), beforeCounts: ids.map((i) => old[k].get(i)),
        changed: k === 'breaker' || k === 'villain',
      });
    }
  }
  return { boards, sizes, rows };
}

if (isMain(import.meta.url)) {
  const arg = process.argv.find((a) => a.startsWith('--boards='));
  const boards = arg ? Number(arg.split('=')[1]) : 300;
  const r = measure(boards);
  const lines = [];
  const say = (s) => { lines.push(s); console.log(s); };
  const fmt = (s) => `최다 ${s.max} · 최소 ${s.min} · **비 ${s.ratio === Infinity ? '∞' : s.ratio.toFixed(2)}×**`
    + `${s.zero ? ` · **0회 ${s.zero}명**` : ''}`;

  say(`편중 축 — 고정 코호트 × ${r.boards}판(방 id 만 바뀐다) · 크기 ${r.sizes.join('·')}`);
  say('  ★**판을 가로질러 같은 사람이 계속 뽑히나** — 한 판 안의 겹침(다른 축)과 구별한다.');
  for (const size of r.sizes) {
    say(`  ── ${size}명 코호트 ──`);
    for (const row of r.rows.filter((x) => x.size === size)) {
      const mark = row.changed ? '★' : ' ';
      say(`   ${mark} ${row.kind.padEnd(10)} 전 ${fmt(row.before)}`);
      say(`     ${' '.repeat(11)}후 ${fmt(row.after)}`
        + `${row.changed ? '' : '   (규칙 무변경 — 전후가 같아야 정상)'}`);
      say(`     ${' '.repeat(11)}전 분포 ${row.beforeCounts.join(',')} → 후 ${row.afterCounts.join(',')}`);
    }
  }
  /* ★**원인 가설을 옆에 놓는다** — 감독 예상 「가」는 원인을 **타이브레이크(인덱스 순서)**로 짚었다.
   *   동점이 드물면 그 가설은 안 맞는다. **판정하지 않고 수만** 낸다. */
  say('  ── 원인 가설: 타이브레이크(동점 → 인덱스 순서) ──');
  for (const size of r.sizes) {
    const t = tieRate(r.boards, size);
    say(`     ${size}명 — 1위 동점: 합 ${t.sumTie}/${t.boards} · peak ${t.peakTie}/${t.boards} · 분산 ${t.varTie}/${t.boards}`);
  }
  say('     ⚠️ 동점이 드물면 **편중의 원인은 타이브레이크가 아니다**(고정 코호트의 구조적 궁합 차이다).');
  say('  ⚠️ **판정하지 않는다** — 「얼마면 편중인가」는 감독이 정한다(잣대 = 최다÷최소 · 0회 인원 · skew).');
  say('  ⚠️ **안 보는 것**: 실사용 분포(합성 코호트다) · 문구(골든 축) · **한 판 안의 겹침**(`board-selection-diff`).');
  say('  ⚠️ 규칙이 안 바뀐 셋(mvp·leader·moodMaker)도 **독립 재현으로** 전후를 잰다 —');
  say('     「안 바뀌었으니 빌려 오면 되지」가 가장 위험한 지름길이라 **가정하지 않고 다시 구한다**.');

  if (process.argv.includes('--out')) {
    const dir = join(ROOT, '_workspace');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'board-fairness.txt'), `${lines.join('\n')}\n`, 'utf8');
    console.log('  ▸ `_workspace/board-fairness.txt`');
  }
  void hashSeed; void rng;
}
