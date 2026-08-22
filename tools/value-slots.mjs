/**
 * **값 자리 감사** — 「아직 안 온 값이 오면 어디가 틀리나」 (2026-08-19 신설 · 지시 0050 조건 3).
 *
 * ★**왜** — `waveStatus` 가 `충돌` 을 `미검토` 로 셌다. 다섯 장을 **읽고 등재한 직후에도**
 *   화면은 「아직 안 열었다」로 찍혔다. 값이 온 순간 검사가 틀린 것이다.
 *   **새 값이 올 자리를 안 만든 검사는 값이 오는 순간 틀린다**(감독 표 신설 · 0050 §5).
 *
 * ★`gate-axis-audit.mjs` 와 **다른 축이다.** 저쪽은 「값이 **0이면** 출력에서 사라진다」이고
 *   이쪽은 「값이 **처음 오면** 세는 쪽이 틀린다」다. 0 과 신규는 반대 방향이다.
 *
 * ⚠️ **이 검사가 보지 않는 것**(관측 대상을 먼저 적는다):
 *   · **개수는 기계가 재고, 「어디가 틀리나」는 사람이 적는다.** 후자는 소스를 안 읽는다 —
 *     읽었다고 쓰면 다음 회차가 「자동 검출」로 오해한다.
 *   · 열거 집합이 **코드에 상수로 선언된 것**만 본다. 문자열 리터럴로만 흩어진 값 집합은 못 본다.
 *   · **고치지 않는다**(0050 조건 3ⓒ) — 등재만이다.
 *
 *   node tools/value-slots.mjs
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
// ★2026-08-20(지시 0052 조건 4ⓒ) — **상한을 풀었다.** `0051` 이 상한 5 에 딱 닿았고,
//   「닿았다 = 더 있을 수 있다」를 확인하러 전수했더니 **실제로 1 건 더 있었다**(`untilKind:날짜`).
//   ★기제는 남긴다 — 다시 커지면 「닿았다」를 다시 말해야 한다. 지금은 전수 결과가 상한이다.
export const SLOT_CAP = Infinity;

/**
 * 등재 — **아직 안 온 값**(관측 0) 또는 **집합 밖 값**. 「어디가 틀리나」는 손으로 적는다.
 * ★`state` — `미도착`(집합 안인데 0회) · `집합밖`(값은 있는데 집합에 없다) · `이미발현`(왔고 이미 틀렸다).
 */
export const VALUE_SLOTS = Object.freeze([
  {
    id: 'qa-gate:구현됨',
    axis: 'ART_STATUS 집계 키',
    value: '구현됨',
    state: '처분됨',   // ★2026-08-20(지시 0052 조건 1) — 고쳤다. **수가 0이 됐다고 근거를 지우지 않는다.**
    breaks: '`.claude/skills/lumi-qa/qa-gate.mjs:396` 이 `c["구현됨"]` 을 읽는다. 지시 0040 이 '
      + '`구현됨(미러)`/`구현됨(선언)` 으로 **갈랐는데** 게이트 줄은 옛 키를 그대로 읽어 '
      + '**`구현됨 undefined`** 를 찍고 있다 — ★**가정이 아니라 실측이다**(상비 게이트 출력).',
    note: '★조건 3 은 「아직 안 온 값」을 물었는데 **이미 와서 이미 틀린 것**이 나왔다. '
      + '0050 조건 3ⓒ 가 「고치지 마라」라 그 회차엔 안 고쳤고, **0052 조건 1 이 「고쳐라」로 와서 고쳤다** — '
      + '`구현됨 32(미러 32 · 선언 0)` 로 **갈라 찍는다**(합치면 0040 이 가른 이유가 그 줄에서 사라진다).',
  },
  {
    id: 'REVIEWS:통과(조건부)',
    axis: 'REVIEWS (계약 검토 상태)',
    value: '통과(조건부)',
    state: '집합밖',
    breaks: '0050 조건 1 이 만든 값인데 **충돌의 `verdict` 필드에만** 뒀고 `REVIEWS` 에는 안 넣었다. '
      + '`review` 칸에 오면 ①`REVIEW_PASSING` 미포함이라 **착수가 영구 차단**되고 '
      + '②`waveStatus` 가 다시 **`미검토`로 센다**(방금 고친 그 자리) '
      + '③`reviewCounts` 합 항등(=71)이 깨진다(`R5` 테스트가 잡는다).',
    note: '**일부러 안 넣었다** — 상태 어휘를 늘리면 게이트 의미가 같이 바뀐다(범위 변경).',
  },
  {
    id: 'ART_STATUS:구현됨(선언)',
    axis: 'STATUSES (산출 축)',
    value: '구현됨(선언)',
    state: '이미발현',   // ★2026-08-22 — **왔다.**
    breaks: '관측 **0회**였다. 값이 오면 위 `qa-gate` 줄에서 **또 하나가 안 보인다**(옛 키만 읽으므로). '
      + '`counts()` 자체는 갈라 세고 `X3` 이 뮤테이션으로 잠근다 — **집계는 살아 있고 표시가 죽어 있다.**',
    note: '0039 의 32→33 이 이 자리에서 뭉쳐 있었고 0040 에서 갈렸다. '
      + '★★**2026-08-22 에 실제로 왔다**(지시 0078 조건 4 · `14c-2` 를 `구현됨` + `impl` 선언으로 등재 — '
      + '미러가 아니라 **선언**으로 구현됨이 된 첫 사례) ⇒ `구현됨 33(미러 32 · 선언 1)`. '
      + '★**이 자리를 「미도착」으로 적어 둔 덕에 도착한 순간 `V2` 가 울었다** — '
      + '「아직 안 온 값」을 미리 등재해 두는 것이 실제로 값을 한 실물이다. '
      + '⚠️ `qa-gate` 표시는 `0052` 에서 이미 갈라 찍게 고쳤으므로 **이번 도착으로 안 보이는 것은 없다**(실측).',
  },
  {
    id: 'release:셋째 출처',
    axis: 'release-gate SOURCES',
    value: '(토큰·Kenny 지목 밖의 세 번째)',
    state: '미도착',
    breaks: '`releaseAudit()` 이 `token`/`kenny` 를 **명명 필드**로 센다. 세 번째 출처가 오면 '
      + '`token + kenny < total` 이 되고 요약 줄은 「토큰 N · Kenny 지목 M」만 찍어 '
      + '**합은 맞는데 내역이 빈다** — 「어디서 왔는지 모르는 차단」이 조용히 생긴다. '
      + '`bySource` 는 파생이라 살아 있다.',
    note: '동결 지목·법무 지목 같은 출처가 오면 바로 발현한다.',
  },
  {
    id: 'standing:machine=true',
    axis: 'ART_REVIEW conflicts[].standing.machine',
    value: 'true',
    state: '미도착',
    breaks: '관측 **0건**(전부 대리 지표). `standingAudit` 은 `machine` 이면 `machineSeen` 만 올리고 '
      + 'CLI 는 「기계 판정」이라 **찍기만 한다** — **판정 로직이 없다.** '
      + '값이 오면 **아무것도 안 재고 초록**이다.',
    note: '이번에 만든 필드다 — **만들면서 그 자리를 안 만든 것**이라 같은 형태의 재발이다.',
  },
  {
    id: 'untilKind:날짜',
    axis: 'ART_REVIEW conflicts[].untilKind (만료 회수)',
    value: '날짜',
    state: '미도착',
    breaks: '★**전수(상한 해제)에서 나온 것이다** — `0051` 이 「상한에 딱 닿았다 = 더 있을 수 있다」고 적었고 '
      + '풀어 보니 **실제로 더 있었다**. 지금 면제 중인 항목이 **0건**이라 `사건`·`날짜` **둘 다 관측 0**이고, '
      + '그 말은 **`expiryWatch` 의 날짜 비교 경로가 실데이터로 한 번도 안 돌았다**는 뜻이다. '
      + '날짜형 면제가 처음 들어오는 날 그 경로가 **초행길**이 된다.',
    note: '유닛 테스트는 있다(합성 입력) — 없는 것은 **실데이터 통과 이력**이다. 둘은 다른 축이다.',
  },
]);

/** 관측 0 주장을 썩지 않게 — 개수는 **기계가 다시 잰다**(0050 조건 3ⓐ). */
export function observe() {
  const out = {};
  const live = liveSnapshot();
  return import('./comp-coverage-matrix.mjs').then(async (m) => {
    if (!live) return { skip: '컴프 스냅샷 부재', out };
    const { rows } = m.matrix(live);
    out['ART_STATUS:구현됨(선언)'] = m.counts(rows)['구현됨(선언)'];
    out['REVIEWS:통과(조건부)'] = m.REVIEWS.includes('통과(조건부)') ? 1 : 0;
    out['standing:machine=true'] = m.standingAudit(rows, live).machineSeen;
    out['untilKind:날짜'] = m.expiryWatch(rows).date.length;
    const rg = await import('./release-gate.mjs');
    const a = rg.releaseAudit();
    out['release:셋째 출처'] = a.total - a.token - a.kenny;
    const gate = join(ROOT, '.claude', 'skills', 'lumi-qa', 'qa-gate.mjs');
    out['qa-gate:구현됨'] = existsSync(gate) && readFileSync(gate, 'utf8').includes('c["구현됨"]') ? 1 : 0;
    return { skip: null, out };
  });
}

function liveSnapshot() {
  const dir = join(ROOT, '_comp-import');
  if (!existsSync(dir)) return null;
  const f = readdirSync(dir).find((x) => x === 'live-Yeona-Redesign.dc.html');
  return f ? readFileSync(join(dir, f), 'utf8') : null;
}

/* ══ 값 전수(상한 해제) — 2026-08-20 · 지시 0052 조건 4 ═══════════════════════
 * ★**「상한에 딱 닿았다」는 「더 있을 수 있다」는 뜻**이라고 `0051` 에 적었다. 그래서 **풀고 전수한다.**
 * ★등재(`VALUE_SLOTS`)는 **사람이 고른 것**이고, 아래 `zeroScan()` 은 **기계가 전수한 것**이다.
 *   둘을 나란히 두면 **「우리가 고른 5」와 「실제로 0인 값 전부」의 차이**가 보인다.
 * ⚠️ 관측 가능한 축만 본다 — 관측 함수를 못 붙인 축은 `측정불가` 로 남긴다(추측으로 0 이라 하지 않는다).
 */
export async function zeroScan() {
  const m = await import('./comp-coverage-matrix.mjs');
  const rp = await import('./request-probe.mjs');
  const rg = await import('./release-gate.mjs');
  const live = liveSnapshot();
  if (!live) return { skip: '컴프 스냅샷 부재', axes: [] };
  const { rows } = m.matrix(live);
  const tally = (values, counts) => values.map((v) => ({ value: v, n: counts[v] || 0 }));

  const rc = m.reviewCounts(rows), sc = m.counts(rows);
  const ew = m.expiryWatch(rows);
  const rt = m.rootCounts(rows);
  const kc = rp.kindCounts(rp.activeOf(rp.probe(live)));
  const ra = rg.releaseAudit();

  const axes = [
    { id: 'STATUSES', values: tally(m.STATUSES, sc) },
    { id: 'REVIEWS', values: tally(m.REVIEWS, rc) },
    { id: 'KINDS', values: tally(rp.KINDS, kc) },
    { id: 'untilKind', values: [{ value: '사건', n: ew.event.length }, { value: '날짜', n: ew.date.length }] },
    { id: 'release 출처', values: [{ value: '토큰', n: ra.token }, { value: 'Kenny 지목', n: ra.kenny }] },
    { id: '뿌리 root', values: rt.roots.map((r) => ({ value: r.root, n: r.count })) },
    { id: '값 자리 state', values: ['미도착', '집합밖', '이미발현', '처분됨']
      .map((s) => ({ value: s, n: VALUE_SLOTS.filter((x) => x.state === s).length })) },
    { id: 'pair.code', values: [], note: '측정불가 — `bridge-round` 가 분포를 안 돌려준다(수를 지어내지 않는다)' },
  ];
  for (const a of axes) a.zeros = (a.values || []).filter((v) => v.n === 0).map((v) => v.value);
  return { skip: null, axes };
}

/** 등재 감사 — **미도착 주장이 실제로 0인지**만 기계가 본다. 나머지는 사람 글이다. */
export function slotAudit(observed) {
  const problems = [];
  for (const s of VALUE_SLOTS) {
    const n = observed[s.id];
    if (n === undefined) continue;
    if (s.state === '미도착' && n > 0) {
      problems.push(`\`${s.id}\` 를 **미도착**으로 적었는데 실측 ${n} — **값이 왔다.** 「어디가 틀리나」를 지금 확인해라`);
    }
    // ★`처분됨` 은 **0 이어야 한다** — 다시 1 이 되면 재발이다.
    if (s.state === '처분됨' && n > 0) {
      problems.push(`\`${s.id}\` 를 **처분됨**으로 적었는데 실측 ${n} — **재발했다.** 고친 자리가 되돌아갔는지 봐라`);
    }
    if (s.state === '이미발현' && n === 0) {
      problems.push(`\`${s.id}\` 를 **이미발현**으로 적었는데 실측 0 — **고쳐졌거나 등재가 낡았다.** 등재를 갱신해라`);
    }
  }
  return { problems, checked: Object.keys(observed).length, total: VALUE_SLOTS.length,
    cap: SLOT_CAP, atCap: VALUE_SLOTS.length >= SLOT_CAP };
}

if (isMain(import.meta.url)) {
  observe().then(async ({ skip, out }) => {
    if (skip) { console.log(`SKIP — ${skip}`); return; }
    const a = slotAudit(out);
    const byState = {};
    for (const s of VALUE_SLOTS) byState[s.state] = (byState[s.state] || 0) + 1;
    console.log(`값 자리 — **등재 ${VALUE_SLOTS.length}건** (${Object.entries(byState).map(([k, v]) => `${k} ${v}`).join(' · ')})`
      + `${a.atCap ? ` · **상한 ${SLOT_CAP} 에 닿았다 — 「더 있다」는 뜻이다**` : ''}`);
    for (const s of VALUE_SLOTS) {
      const n = out[s.id];
      console.log(`    ${s.state === '이미발현' ? '⛔' : s.state === '집합밖' ? '◆' : '·'} ${s.id}  [${s.state}]`
        + `${n === undefined ? '' : ` 실측 ${n}`}  — ${s.breaks.replace(/\*\*/g, '').slice(0, 150)}`);
    }
    // ★조건 4ⓑ — **상한을 풀고 전수한다.** 등재는 사람이 고른 것이고, 아래는 기계가 전부 센 것이다.
    const z = await zeroScan();
    if (!z.skip) {
      const zerosAll = z.axes.flatMap((a) => (a.zeros || []).map((v) => `${a.id}:${v}`));
      const unmeasurable = z.axes.filter((a) => a.note);
      console.log(`  값 전수(상한 해제) — 축 ${z.axes.length} · **관측 0인 값 ${zerosAll.length}개**`
        + ` · 측정불가 축 ${unmeasurable.length}${unmeasurable.length ? `(${unmeasurable.map((a) => a.id).join('·')})` : ''}`);
      for (const a of z.axes) {
        if (a.note) { console.log(`      ? ${a.id}  ${a.note}`); continue; }
        console.log(`      · ${a.id}  ${a.values.map((v) => `${v.value}=${v.n}`).join(' · ')}`
          + `${a.zeros.length ? `  ← 0: ${a.zeros.join(', ')}` : ''}`);
      }
      const covered = new Set(VALUE_SLOTS.map((s) => s.id));
      const uncovered = zerosAll.filter((k) => ![...covered].some((c) => c.includes(k.split(':').pop())));
      console.log(`  ★등재 ${VALUE_SLOTS.length} ↔ 관측 0 ${zerosAll.length} — **등재가 안 덮은 0 값 ${uncovered.length}개**`
        + `${uncovered.length ? `: ${uncovered.join(', ')}` : ' — 상한에 닿았지만 **더 없었다**(닿음 ≠ 넘침)'}`);
    }
    console.log('  ★**개수는 기계가 재고, 「어디가 틀리나」는 사람이 적었다** — 후자는 자동 검출이 아니다.');
    for (const p of a.problems) console.log(`  ⚑ ${p}`);
    console.log(a.problems.length ? `\n${a.problems.length} 문제` : '\n0 문제 — 등재가 실측과 어긋나지 않는다');
  });
}
