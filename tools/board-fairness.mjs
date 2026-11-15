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
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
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

/**
 * ★★**측정 ↔ 배역** — 편중을 **어떻게 읽을지**가 여기서 갈린다(2026-08-22 · 지시 0076 조건 2).
 *
 * ★**측정 카드에서 편중은 뜻이고, 배역 카드에서 편중은 병이다**(`0076 §1`).
 *   `mvp` 는 **실제로 최고인 사람이 뽑혀야** 한다 — 거기에 하한을 걸면 **측정을 거짓말시키는 것**이다.
 *   `villain` 은 **배역**이니 고르게 돌아야 한다.
 *   ⇒ 같은 수(최다÷최소)를 보고도 **role 에만 하한을 묻고, measure 는 수만 찍는다.**
 *
 * ⚠️ **`breaker` 는 measure 다** — 분산 최소로 바꿨어도 **여전히 재서 고른다**(「고르게 어울린 사람」이라는
 *   **측정값**이다). 배역으로 바꾼 것은 `villain` 뿐이다(`0072 §2` · 시드 배정).
 *
 * ★**`moodMaker` 는 어느 쪽도 아니다** — 조건 2ⓓ 가 「못 넣으면 그 사실을 적어라」라고 했고, **못 넣는다**:
 *   `bestMatch` 페어의 **id 앞자리**를 300/300 으로 고르므로 **독립 측정이 아니고**(measure 아님),
 *   그렇다고 **고르게 돌라고 설계된 배역도 아니다**(role 아님). ⇒ `'unclassified'` 로 두고 **사유를 든다.**
 *   ★**분류가 못 담는다는 것이 「축이 무너졌다」의 다른 표현**이다.
 */
export const CARD_AXIS = Object.freeze({
  mvp: { axis: 'measure', why: '페어합 **최대** — 실제로 최고인 사람이 뽑히는 것이 뜻이다' },
  leader: { axis: 'measure', why: '페어합 **2위** — 같은 축의 두 번째 자리' },
  breaker: { axis: 'measure', why: '분산 **최소** — 「고르게 어울린 사람」이라는 **측정값**이다(배정 아님)' },
  villain: { axis: 'role', why: '판 시드 **배정** — 배역이니 고르게 돌아야 한다(`0072 §2`)' },
  moodMaker: {
    axis: 'measure',
    why: '`bestMatch` **밖**에서 peak 최고(`M1` · 2026-08-22 교체) — 「또 다른 불꽃」이라는 **측정값**이다. '
      + '★**분류 불가는 축이 없다는 증상이었고, 축이 서니 분류도 섰다**(`0078 §1ⓐ②`). '
      + '옛 규칙(전체 peak 최대)은 `bestMatch` 페어 안에 **900/900** 갇혀 정본 `3d` 를 못 만들었다. '
      + '★★**`M1` 은 「대가를 감수한 선택」이 아니라 「모든 축에서 나은 선택」이다**(2026-08-23 · 지시 0080 §1 정정) — '
      + '같은 자로 전후를 재면 편중 `∞`→2.13·3.26·6.67× 이고 **한 번도 안 뽑히는 사람 1~2명 → 0** 이다. '
      + '⚠️ 앞 판(`0078 §1ⓐ②`)은 6.67× 를 **「대가지만 측정 카드라 뜻이다」**로 적었는데 '
      + '**그 판정을 쓸 필요조차 없었다** — 전을 안 놓아서 나아진 것이 대가로 읽혔다',
  },
});

/**
 * ★**분류가 못 담는 카드가 남아 있나** — 값이 0 이어도 **매 회차 찍는다.**
 *   ★`0076` 은 이 값이 **1**(`moodMaker`)이었고, 그 1 이 **「축이 무너졌다」의 다른 표현**이었다.
 *   ⇒ 다시 1 이 되면 그것도 같은 뜻이다. **0 을 조용히 넘기지 않으려고 세어서 찍는다.**
 */
export const unclassified = () => KINDS.filter((k) => (CARD_AXIS[k] || {}).axis === 'unclassified');

/** role 카드만 하한을 묻는다. measure 는 **수만 찍고 판정하지 않는다**. */
export const askedForFloor = (kind) => (CARD_AXIS[kind] || {}).axis === 'role';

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
    // ↑ `moodMaker` 는 **2026-08-22 에 바뀌었다**(옛: 전체 peak 최대 · 새: `bestMatch` **밖**에서 peak 최고).
    //   ★위 `mood` 는 **옛 규칙**이다 — 여기를 새 규칙으로 고치면 **대조군이 사라진다.**
    // ↓ 이 둘은 2026-08-21 에 바뀌었다(옛: 합 최저 · 최저 페어).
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
        // 규칙이 바뀐 카드 — `breaker`·`villain`(2026-08-21) + `moodMaker`(2026-08-22 `M1`).
        // ★남은 둘(`mvp`·`leader`)이 **대조군**이다. 여기에 카드를 더할 때마다 대조군이 줄어든다.
        changed: k === 'breaker' || k === 'villain' || k === 'moodMaker',
      });
    }
  }
  return { boards, sizes, rows };
}

/* ══ 마지막 카드 주인 축(2026-11-15 · 감독 0434 §8 행 1 SEAL-TOP) ═══════════════════════════════════════════
 *
 * 「마지막 카드의 주인」 = **공개된 짝 카드**에서 서로 다른 상대 수가 **유일하게** 가장 큰 사람(동점 · 최댓값 ≤ 1 이면 카드 없음 ·
 * 타이브레이크 0). 이 자는 **판을 가로질러** 그 주인이 누구인지(입력 순 자리별) · 얼마나 서는지(서는 비율) · 동점으로 못 서는 판이
 * 몇인지(절대수)를 **기대값 옆에** 낸다. ★한 판 안의 일이 아니라 **반복하면 같은 자리 사람이 계속 주인이 되나**가 병이다
 * (`moodMaker` 가 id 앞자리 타이브레이크로 300/300 쏠렸던 실측이 이 축을 세우게 했다).
 *
 * ★정의는 **여기서 다시 계산한다**(`engine/lastCard.js` 를 부르지 않는다 — 부르면 같은 코드로 같은 답이라 0 을 잠근다).
 *   엔진 실물 `board.lastCard` 와 판마다 어긋나는 수를 `mismatch` 로 센다(0 이어야 두 정의가 같다).
 */

/** 못 보는 축 — 출력에 든다(시험이 문장을 잠근다 · 초록을 안전으로 읽지 않게). */
export const LAST_CARD_BLIND = Object.freeze([
  '합성 코호트(결정론 생일 · 고정 인원)다 — 실제 모임의 원소·띠 구성 분포가 아니다. 비율의 절대값이 아니라 기대값 옆 배수가 산출이다.',
  '감독이 정한 규칙(유일한 최댓값 · 동점 시 카드 없음 · 타이브레이크 0)의 결과를 재는 것이지 규칙이 옳은가를 판정하지 않는다.',
  '화면의 공개 순서(큐)를 안 본다 — 봉인 제외는 「짝 카드 하나를 안 열었을 때」 주인이 바뀌는 수로만 본다(어느 카드가 봉인되는지는 사람이 연 순서가 정한다).',
  '문구 · 화면 · 카드가 실제로 서는 때(열린 카드 1장 이상 · 안 연 카드 정확히 1장)를 안 본다 — 그 쪽은 web/boardSeal.test.js 와 실렌더 캡처다.',
  '「서는 비율」 기대 = whoPays 쌍을 균등 무작위로 가정한 근사다(엔진은 payer 와 other 가 같으면 다음 멤버로 바꾸므로 정확히 균등이 아니다). 판정하지 않는다.',
]);

/** 실제 한국어 보드 팩(카드 종류가 전부 있다 — 최소 팩엔 missionPair 가 없다). 도구는 파일을 읽어도 된다(엔진이 아니다). */
export const REAL_PACK = Object.freeze({
  chemistry: JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'chemistry.json'), 'utf8')),
});

/** 정의대로: 짝 카드(서로 다른 두 사람)에서 사람별 서로 다른 상대 집합 → 유일한 최댓값(≥2)이면 그 사람. */
function lastCardDefinition(cards) {
  const partners = new Map();
  const add = (me, other) => {
    if (!partners.has(me)) partners.set(me, new Set());
    partners.get(me).add(other);
  };
  for (const c of cards) {
    const s = c.subjectIds;
    if (!Array.isArray(s) || s.length !== 2 || s[0] === s[1]) continue;
    add(s[0], s[1]);
    add(s[1], s[0]);
  }
  const max = [...partners.values()].reduce((m, x) => Math.max(m, x.size), 0);
  const owners = [...partners.entries()].filter(([, x]) => x.size === max).map(([id]) => id);
  if (max <= 1) return { owner: null, code: 'low' };
  if (owners.length !== 1) return { owner: null, code: 'tie' };
  return { owner: owners[0], code: 'ok' };
}
export const ownerByDefinition = (cards) => lastCardDefinition(cards).owner;

/**
 * 인원별 한 줄 — 고정 코호트 · 방 id 만 바뀐다(`measure` 와 같은 방식이라 멤버 구성 효과가 안 섞인다).
 * @returns {{boards:number,sizes:number[],closeFriends:boolean,rows:object[]}}
 */
export function lastCardAxis(boards = 300, sizes = [3, 4, 5, 6, 7, 8, 9, 10], pack = PACK, closeFriends = false) {
  const rows = [];
  for (const size of sizes) {
    const raw = cohort(size, `c${size}_`);
    const slotOf = new Map(raw.map((m, j) => [m.id, j]));          // 입력 순 자리
    const row = {
      size, boards, shown: 0, tie: 0, low: 0, mismatch: 0,
      ownerBySlot: Array.from({ length: size }, () => 0),
      slotRatio: [], inBestPair: 0, inBestPairExpected: 0,
      // 근사 기대 서는 판 수: bestMatch 짝 T 와 whoPays 짝 W(균등 가정)가 **정확히 한 명을 공유**할 확률 4(n-2)/(n(n-1)) · 판 수.
      expectedShown: closeFriends ? null : boards * (4 * (size - 2)) / (size * (size - 1)),
      seal: { trials: 0, flips: 0 },
    };
    for (let i = 0; i < boards; i += 1) {
      const b = generateBoard({ id: `fair-${size}-${i}`, members: raw }, pack, { closeFriends });
      const full = lastCardDefinition(b.cards);
      // 엔진 실물과의 어긋남(소유자 · 서는지 · 코드).
      const eng = b.lastCard || {};
      if (eng.ownerId !== full.owner || eng.shown !== (full.owner !== null) || eng.code !== full.code) row.mismatch += 1;
      if (full.code === 'ok') {
        row.shown += 1;
        row.ownerBySlot[slotOf.get(full.owner)] += 1;
        const best = b.cards.find((c) => c.kind === 'bestMatch');
        if (best && best.subjectIds.includes(full.owner)) row.inBestPair += 1;
      } else row[full.code] += 1;
      // 봉인 제외: 짝 카드를 하나씩 「안 열었다」고 치고 주인이 바뀌는지.
      b.cards.forEach((c, k) => {
        if (!(Array.isArray(c.subjectIds) && c.subjectIds.length === 2 && c.subjectIds[0] !== c.subjectIds[1])) return;
        row.seal.trials += 1;
        const without = lastCardDefinition(b.cards.filter((_, q) => q !== k));
        if (without.owner !== full.owner) row.seal.flips += 1;
      });
    }
    row.slotRatio = row.ownerBySlot.map((c) => (row.shown > 0 ? (c / row.shown) / (1 / row.size) : 0));
    row.inBestPairExpected = row.shown * 2 / row.size;
    rows.push(row);
  }
  return { boards, sizes, closeFriends, rows };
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
      const ax = CARD_AXIS[row.kind] || { axis: '?' };
      // ★**축을 같은 줄에 찍는다** — 같은 수라도 measure 냐 role 이냐로 **읽는 법이 다르다**.
      const tag = ax.axis === 'role' ? '[배역 — 하한을 묻는다]'
        : ax.axis === 'measure' ? '[측정 — 수만 찍는다]'
          : '[★미분류 — 축이 정해지기 전엔 판정에 안 쓴다]';
      say(`   ${mark} ${row.kind.padEnd(10)} ${tag}`);
      say(`     ${' '.repeat(11)}전 ${fmt(row.before)}`);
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
  /* ★**하한을 묻는 대상은 role 뿐이다** — 그 재료를 따로 모아 낸다(measure 는 섞지 않는다). */
  const roleKinds = KINDS.filter(askedForFloor);
  say(`  ── 하한을 묻는 카드(배역) ${roleKinds.length}종: ${roleKinds.join('·') || '없음'} ──`);
  /* ★★**「대가」라고 불린 수는 전후를 묻는다**(2026-08-23 · 지시 0080 조건 3ⓐ · 감독 §1).
   *
   * 실사고: `0077` 이 이 자리처럼 **「후」만** 인용했고, 감독이 `M1` 의 편중 6.67× 를
   * **「대가」로 읽었다.** 전을 같이 놓았으면 옛 규칙이 `∞`(0회 인원 1~2명)라는 것이 보였다 —
   * ★**나아진 것이 대가로 읽혔다.**
   * ⇒ **비율을 찍는 자리는 전을 같이 찍는다.** 전이 없으면 「비교 없음」이라고 **적는다**. */
  for (const k of roleKinds) {
    const rows = r.rows.filter((x) => x.kind === k);
    const fmt = (v) => (v === Infinity ? '∞' : v.toFixed(2));
    const vals = rows.map((x) => `${x.size}명 ${fmt(x.before.ratio)}→**${fmt(x.after.ratio)}**×`);
    say(`     ${k} — 전→후 ${vals.join(' · ')}  ← ★**「얼마면 병인가」의 답은 이 수에만 묻는다**`);
    const zeros = rows.map((x) => `${x.size}명 ${x.before.zero}→${x.after.zero}`);
    say(`         한 번도 안 뽑힌 사람 ${zeros.join(' · ')}  ← ★비율이 ∞ 로 포화될 때 크기를 말하는 수`);
  }
  /* ★**0 이어도 찍는다.** `0076` 은 이 값이 **1**(`moodMaker`)이었고 그 1 이
   *   「축이 무너졌다」의 다른 표현이었다. 조용히 사라지면 다시 1 이 됐을 때도 조용하다. */
  const unc = unclassified();
  say(`  ── ★미분류 ${unc.length}종: ${unc.join('·') || '없음'} ──`
    + (unc.length ? '' : '  ← `0076` 엔 1종(`moodMaker`)이었다 · `M1` 로 축이 서서 0'));
  for (const k of unc) say(`     ${k} — ${CARD_AXIS[k].why.split('⇒')[0].trim()}`);
  if (unc.length) say('     ⇒ **축이 정해지기 전에는 편중 수를 판정에 쓰지 않는다**(축이 바뀌면 그 수도 바뀐다).');
  say('  ⚠️ **판정하지 않는다** — 「얼마면 편중인가」는 감독이 정한다(잣대 = 최다÷최소 · 0회 인원 · skew).');
  say('  ★**측정 카드에서 편중은 뜻이고, 배역 카드에서 편중은 병이다** — 같은 수를 다르게 읽는다.');
  say('  ⚠️ **안 보는 것**: 실사용 분포(합성 코호트다) · 문구(골든 축) · **한 판 안의 겹침**(`board-selection-diff`).');
  const control = KINDS.filter((k) => !r.rows.find((x) => x.kind === k).changed);
  say(`  ⚠️ **대조군 ${control.length}종**(${control.join('·') || '없음'}) — 규칙이 안 바뀐 카드도`
    + ' **독립 재현으로** 전후를 잰다.');
  say('     「안 바뀌었으니 빌려 오면 되지」가 가장 위험한 지름길이라 **가정하지 않고 다시 구한다**.');
  say(`     ★대조군은 ${KINDS.length}종 중 ${control.length}종까지 줄었다(2026-08-21 둘 · 08-22 \`moodMaker\`) —`);
  say('     **0 이 되면 「줄었다」를 받칠 근거가 사라진다.** 그 수를 여기서 눈에 보이게 둔다.');

  /* ★마지막 카드 주인 축 — 300 판 × n 3~10. 기대값 옆 배수 · 동점 판 절대수 · 봉인 제외 · 못 보는 축. */
  say('  ══ 마지막 카드 주인 축(0434 행 SEAL-TOP) — 공개된 짝 카드의 「서로 다른 상대 수」 유일 최댓값(≥2) · 동점이면 카드 없음 ══');
  for (const [name, pack, cf] of [['최소 팩(fixture)', PACK, false], ['실제 ko 팩', REAL_PACK, false], ['실제 ko 팩 · 친한친구', REAL_PACK, true]]) {
    const ax = lastCardAxis(r.boards, [3, 4, 5, 6, 7, 8, 9, 10], pack, cf);
    say(`   ── ${name} · ${ax.boards}판 × n 3~10 ──`);
    for (const row of ax.rows) {
      const pct = (x) => `${((x / row.boards) * 100).toFixed(1)}%`;
      const exp = row.expectedShown == null ? '근사 기대 —' : `근사 기대 ${row.expectedShown.toFixed(1)}(배수 ${(row.shown / row.expectedShown).toFixed(2)}×)`;
      say(`     ${String(row.size).padStart(2)}명 서는 판 ${row.shown}/${row.boards}(${pct(row.shown)}) · ${exp}`
        + ` · 동점으로 못 서는 판 ${row.tie} · 최댓값≤1 ${row.low} · 정의↔엔진 어긋남 ${row.mismatch}`);
      say(`         주인 자리별(입력 순) ${row.ownerBySlot.join(',')} → 배수(기대 1/n=1.00) ${row.slotRatio.map((x) => x.toFixed(2)).join(',')}`
        + ` · 최다 ${Math.max(...row.slotRatio).toFixed(2)}× 최소 ${Math.min(...row.slotRatio).toFixed(2)}×`);
      say(`         주인이 bestMatch 짝 안 ${row.inBestPair}/${row.shown}(기대 균등이면 ${row.inBestPairExpected.toFixed(1)}) · 봉인 제외(짝 카드 하나씩 안 열면 주인이 바뀜) ${row.seal.flips}/${row.seal.trials}`);
    }
  }
  for (const s of LAST_CARD_BLIND) say(`  ⚠️ 못 보는 것(마지막 카드 축): ${s}`);
  say('  ⚠️ 판정하지 않는다 — 「얼마면 편중인가」는 감독이 정한다(수와 기대값 옆 배수만).');

  if (process.argv.includes('--out')) {
    const dir = join(ROOT, '_workspace');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'board-fairness.txt'), `${lines.join('\n')}\n`, 'utf8');
    console.log('  ▸ `_workspace/board-fairness.txt`');
  }
  void hashSeed; void rng;
}
