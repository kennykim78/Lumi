/**
 * **`moodMaker` 축 재료** (2026-08-22 · 지시 `0076` 조건 3).
 *
 * ★★**고치지 않는다. 재료만 만든다.** 축 판정은 감독 소관이고, 이 파일은 **수를 낸다.**
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**(상위 조항 — 관측 대상을 적는다):
 *   - 본다: `moodMaker` 픽이 `bestMatch` 페어와 어떤 관계인가 · 동점이 몇 번인가 ·
 *           후보 축을 **쟀을 때** 픽이 어떻게 달라지는가(**엔진을 안 고치고** 같은 지표로 재계산).
 *   - 안 본다: 어느 축이 **옳은가**(판정) · 콘텐츠 문구가 그 축에 맞는가 · 실화면 렌더.
 *
 * ★후보 축은 **엔진 밖에서** 계산한다 — `engine/board.js` 를 안 건드리므로 이 회차의 금지(조건 5)에 안 걸린다.
 */
import { peopleFromRaw } from '../engine/person.js';
import { cohort } from './board-fairness.mjs';
import { generatePairwise } from '../engine/relationship.js';

/** 한 판의 페어 점수 행렬 — `engine/board.js` 와 같은 입력으로 같은 수를 만든다. */
export function matrixOf(members, ctx) {
  const score = new Map();
  const pairs = [];
  for (let i = 0; i < members.length; i += 1) {
    for (let j = i + 1; j < members.length; j += 1) {
      const a = members[i], b = members[j];
      const s = generatePairwise(a, b, ctx).score;
      pairs.push({ a: a.id, b: b.id, s });
      score.set(`${a.id}|${b.id}`, s);
      score.set(`${b.id}|${a.id}`, s);
    }
  }
  const best = pairs.slice().sort((x, y) => y.s - x.s)[0];
  const peak = new Map(), sum = new Map(), spread = new Map();
  for (const m of members) {
    const vals = members.filter((o) => o.id !== m.id).map((o) => score.get(`${m.id}|${o.id}`));
    peak.set(m.id, Math.max(...vals));
    sum.set(m.id, vals.reduce((a, b) => a + b, 0));
    spread.set(m.id, Math.max(...vals) - Math.min(...vals));
  }
  return { pairs, best, peak, sum, spread, score };
}

/** 최댓값을 갖는 id 들(동점이면 여럿) — **타이브레이크 전** 상태를 본다. */
const argmaxAll = (map, ids) => {
  const top = Math.max(...ids.map((i) => map.get(i)));
  return ids.filter((i) => map.get(i) === top);
};

/**
 * ⓑ **현행 필연성** — `moodMaker`(= peak 최대)가 구조적으로 `bestMatch` 안에 갇히는가.
 * ★가설이 아니라 **셈**이다: 동점 수 · 페어 안 여부 · 앞자리 여부.
 */
export function necessity(boards = 300, sizes = [5, 6, 8]) {
  const out = [];
  for (const size of sizes) {
    const members = peopleFromRaw(cohort(size, `c${size}_`))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const ids = members.map((m) => m.id);
    let tie = 0, inPair = 0, firstOfPair = 0;
    for (let i = 0; i < boards; i += 1) {
      const m = matrixOf(members, `fair-${size}-${i}`);
      const tops = argmaxAll(m.peak, ids);
      if (tops.length > 1) tie += 1;
      const pick = tops[0];                       // 현행 타이브레이크 = 정렬 뒤 앞자리
      if (pick === m.best.a || pick === m.best.b) inPair += 1;
      if (pick === (m.best.a < m.best.b ? m.best.a : m.best.b)) firstOfPair += 1;
    }
    out.push({ size, boards, tie, inPair, firstOfPair });
  }
  return out;
}

/**
 * ⓒ **후보 축** — 각각을 **같은 판에 대고 재본다**(엔진 미변경).
 *   M1 `bestMatch` 밖에서 peak 최고 · M2 변동폭(max−min) 최대 · M3 축 유지 + 판 시드 타이브레이크.
 */
export const CANDIDATES = Object.freeze({
  M1: { what: '`bestMatch` **밖**에서 peak 최고', pick: (m, ids) => {
    const out = ids.filter((i) => i !== m.best.a && i !== m.best.b);
    return out.length ? argmaxAll(m.peak, out)[0] : null;        // ★후보 0 이면 **null** — 폴백을 지어내지 않는다
  } },
  M2: { what: '페어 점수 **변동폭**(max−min) 최대', pick: (m, ids) => argmaxAll(m.spread, ids)[0] },
  M3: { what: '축 유지 + 타이브레이크만 **판 시드**', pick: (m, ids, ctx) => {
    const tops = argmaxAll(m.peak, ids);
    let h = 0;                                                   // 판 시드로 고르기(순수·결정론)
    for (let i = 0; i < ctx.length; i += 1) h = (h * 31 + ctx.charCodeAt(i)) >>> 0;
    return tops[h % tops.length];
  } },
});

/**
 * ★**현행(옛 규칙 = peak 최대)의 같은 지표** — 후보와 **나란히 놓기 위한 기준선**.
 *   ★비율 하나만 찍으면 크고 작음을 못 읽는다(`0080 §1` — 감독이 6.67× 를 「대가」로 읽은 그 자리).
 */
export function baseline(boards = 300, sizes = [5, 6, 8]) {
  const out = new Map();
  for (const size of sizes) {
    const members = peopleFromRaw(cohort(size, `c${size}_`))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const ids = members.map((m) => m.id);
    const counts = new Map(ids.map((i) => [i, 0]));
    let inPair = 0;
    for (let i = 0; i < boards; i += 1) {
      const m = matrixOf(members, `fair-${size}-${i}`);
      const pick = argmaxAll(m.peak, ids)[0];          // 옛 규칙: 전체 peak 최대 + id 타이브레이크
      counts.set(pick, counts.get(pick) + 1);
      if (pick === m.best.a || pick === m.best.b) inPair += 1;
    }
    const vals = ids.map((i) => counts.get(i));
    const max = Math.max(...vals), min = Math.min(...vals);
    out.set(size, { inPair, zero: vals.filter((v) => v === 0).length, ratio: min === 0 ? Infinity : max / min });
  }
  return out;
}

export function candidates(boards = 300, sizes = [5, 6, 8]) {
  const rows = [];
  for (const size of sizes) {
    const members = peopleFromRaw(cohort(size, `c${size}_`))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const ids = members.map((m) => m.id);
    const stat = {};
    for (const k of Object.keys(CANDIDATES)) {
      stat[k] = { counts: new Map(ids.map((i) => [i, 0])), inPair: 0, none: 0 };
    }
    for (let i = 0; i < boards; i += 1) {
      const ctx = `fair-${size}-${i}`;
      const m = matrixOf(members, ctx);
      for (const [k, c] of Object.entries(CANDIDATES)) {
        const p = c.pick(m, ids, ctx);
        if (p === null) { stat[k].none += 1; continue; }
        stat[k].counts.set(p, stat[k].counts.get(p) + 1);
        if (p === m.best.a || p === m.best.b) stat[k].inPair += 1;
      }
    }
    for (const [k, c] of Object.entries(CANDIDATES)) {
      const vals = ids.map((i) => stat[k].counts.get(i));
      const max = Math.max(...vals), min = Math.min(...vals);
      rows.push({
        size, id: k, what: c.what, inPair: stat[k].inPair, none: stat[k].none,
        zero: vals.filter((v) => v === 0).length,
        ratio: min === 0 ? Infinity : max / min, counts: vals,
      });
    }
  }
  return rows;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`
  || process.argv[1]?.endsWith('moodmaker-axis.mjs')) {
  console.log('\n=== `moodMaker` 축 재료 — 지시 0076 조건 3 (★재료만 · 고치지 않는다) ===\n');
  console.log('ⓑ 현행 필연성 — peak 최대가 `bestMatch` 안에 갇히는가');
  for (const r of necessity()) {
    console.log(`   ${r.size}명 · ${r.boards}판 — 동점 ${r.tie}/${r.boards}`
      + ` · 페어 안 ${r.inPair}/${r.boards} · 그 페어의 앞자리 ${r.firstOfPair}/${r.boards}`);
  }
  /* ★★**「대가」라고 불린 수는 전후를 묻는다**(2026-08-23 · 지시 0080 조건 3ⓐ).
   *   앞 판은 후보 축의 편중을 **후만** 찍었고, 그 수(6.67×)가 **「대가」로 읽혔다.**
   *   ★현행(옛 규칙)을 같은 줄에 놓으면 `∞` 라 **나아진 것**임이 바로 보인다. */
  console.log('\nⓒ 후보 축 — 같은 판에 대고 재본다(엔진 미변경) · ★**현행을 같은 줄에 놓는다**');
  const cur = new Map(necessity().map((n) => [n.size, n]));
  const base = baseline();
  for (const r of candidates()) {
    const ratio = r.ratio === Infinity ? '∞' : `${r.ratio.toFixed(2)}×`;
    const b = base.get(r.size);
    const bRatio = b.ratio === Infinity ? '∞' : `${b.ratio.toFixed(2)}×`;
    console.log(`   ${r.size}명 ${r.id} ${r.what}`);
    console.log(`      페어 안 ${b.inPair}→**${r.inPair}**/300 · 편중 ${bRatio}→**${ratio}**`
      + ` · 안 뽑힌 사람 ${b.zero}→**${r.zero}** · 후보 0 ${r.none}`
      + `   (현행 = peak 최대 · 동점 ${cur.get(r.size).tie}/300)`);
  }
  console.log('\n⚠️ 판정하지 않는다 — 어느 축이 옳은지는 감독이 정한다.\n');
}
