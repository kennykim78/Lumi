/**
 * 0218 조건 2 — **리포트 면 33 갈래 전수 골든**(감독 서른셋의 첫 시험).
 *
 * ★무엇을 재나 — `0216 §2-d` 의 **33 문장이 트레이스로 실제로 도달되는 갈래인지.**
 *   문장이 있는 것과 **그 갈래가 나오는 것**은 다른 축이다(발주 §3 「나」의 경계).
 *
 * ★고르는 함수는 **순수 함수 하나** — `pickReportKeys(trace, record)`:
 *     슬롯 → 트레이스 → **갈래 이름** → 키 → 문자열.
 *   ⛔**갈래 이름을 지어내지 않는다.** 이름의 출처는 셋뿐이고 각 슬롯이 어느 것인지 `from` 에 적는다:
 *     ① **필드값**(`today.favor.band` 처럼 트레이스가 말한 이름) ·
 *     ② **자리값**(09장이 「네 줄」·「한 줄」로 선언한 순서 — 이름이 없다) ·
 *     ③ **못 얻음**(트레이스에 그 축이 없다 — ★그것이 값이다).
 *
 * ★미충족은 **셋으로 가른다**(뭉치면 답이 거짓이다 · `0217 §3` 이 가르친 그것):
 *   ⓐ **트레이스가 그 값을 못 만든다**(= 없는 갈래에 문장을 썼다) ·
 *   ⓑ **표본에 없다**(드문 사주 — 몇 명까지 넓혔는지 적는다) ·
 *   ⓒ **픽스처가 필요하다**(운영 갈래 — 저장 레코드 같은 것).
 *
 * ⚠️안 보는 것: 문장이 **좋은가**(감독 자리 · ⛔고치지 않는다) · vi · 화면 배선(이 회차는 자 안이다) ·
 *   슬롯이 09장에 **옳게** 적혔는가 · 순서/조판.
 *
 * ⛔엔진 **호출**만 한다(편집 0) · 새 팩은 **읽기만**(값 변경 0).
 *
 * 실행: node tools/measure/0218-report-golden.mjs [--n=400] [--out=_workspace/0218]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgeToday, judgePair } from '../../engine/judge.js';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const PACK = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', '_v2', 'report.json'), 'utf8'));

/** 이름의 출처 셋 — ⛔넷째는 없다(지어낸 이름). */
export const NAME_FROM = Object.freeze({ FIELD: '필드값', SEAT: '자리값', NONE: '못 얻음' });

/**
 * 슬롯 열둘 — 09장 §2-d 순서 그대로.
 * `branches(trace, record)` 는 **그 트레이스가 실제로 여는 갈래 이름**만 돌려준다(없으면 빈 배열).
 */
export const SLOTS = Object.freeze([
  { slot: 'r_head', from: NAME_FROM.SEAT, note: '머리 한 줄 = 1', branches: () => ['1'] },
  { slot: 'r_input', from: NAME_FROM.SEAT, note: '받은 것 나열 = 1', branches: () => ['1'] },
  {
    slot: 'r_calendar', from: NAME_FROM.FIELD, note: '`calendar.pillars.hour` 있음·없음',
    branches: (t) => [t.calendar.pillars.hour ? '1' : '2'],
  },
  { slot: 'r_natal', from: NAME_FROM.SEAT, note: '일간·오행·십성 나열 = 1', branches: () => ['1'] },
  {
    slot: 'r_judgment', from: NAME_FROM.FIELD, note: '`judgment.yongshin.method` · 없으면 `uncertain`',
    branches: (t) => [t.judgment.yongshin ? t.judgment.yongshin.method : 'uncertain'],
  },
  {
    slot: 'r_flow', from: NAME_FROM.SEAT, note: '네 줄(대운·세운·월운·일진) — ★대운 줄은 `flow.daeun.current === null` 이면 **없다**',
    branches: (t) => [t.flow.daeun.current ? '1' : null, '2', '3', '4'].filter(Boolean),
  },
  {
    slot: 'r_today', from: NAME_FROM.FIELD,
    note: '`today.favor.band` 5단 — ★`band:"uncertain"` 이면 `today.favor` 가 **`null`** 이라 **여섯째 상태**가 있다',
    // ⛔null 을 밴드 하나로 접지 않는다(접으면 「판단 없음」이 「보통」이 된다 · 제3조).
    branches: (t) => [t.today.favor ? t.today.favor.band : '판단없음'],
  },
  {
    slot: 'r_tarot', from: NAME_FROM.SEAT, note: '★저장 당시 `tarot` 없으면 **섹션째 없다**',
    branches: (t) => (t.tarot ? ['1'] : []),
  },
  {
    slot: 'r_final', from: NAME_FROM.FIELD, note: '`final.agree`(궁합이면 `final.a`·`final.b` 둘)',
    branches: (t) => {
      if (!t.final) return [];
      return t.final.agree ? [t.final.agree] : [t.final.a.agree, t.final.b.agree];
    },
  },
  {
    slot: 'r_relation', from: NAME_FROM.NONE,
    note: '★09장은 「관계 방향 **3단**」이라 적었는데 `relation` 에도 `pairScore` 에도 **3단이 없다**',
    branches: () => [],
  },
  {
    slot: 'r_precision', from: NAME_FROM.FIELD, note: '`input.confidence` + 각 층 `precision`(미지 5)',
    branches: (t) => {
      const out = [];
      const c = t.input.confidence || {};
      if (c.birthTime === 'unknown') out.push('birthTime');
      if (c.gender === 'unknown') out.push('gender');
      // ⚠️`confidence.calendar` 의 미지 값은 `'unknown'` 이 아니라 **`'partial'`** 이다
      //   (`judge.js confidenceOf` — 첫 판은 `'unknown'` 으로 봐서 이 갈래를 「표본에 없다」로 잘못 셌다).
      if (c.calendar !== 'confirmed') out.push('3');                          // `calendar 윤달`
      const pm = t.calendar.precision;
      if (pm && pm.month === 'partial') out.push('4');                        // `절입일 month`
      if (t.flow.daeun.currentReason === 'before-first') out.push('5');       // `daeun before-first`
      return out;
    },
  },
  {
    slot: 'r_pin', from: NAME_FROM.SEAT, note: '★트레이스 밖 — **저장 레코드**(15장 §0)가 정한다',
    branches: (t, record) => {
      if (!record || !('engineVersion' in record)) return [];
      return [record.engineVersion ? '1' : '2'];
    },
  },
]);

/**
 * ★순수 함수 하나 — 슬롯 → 트레이스 → 갈래 → 키 → 문자열.
 *
 * ⛔**폴백 0.** 팩에 그 갈래의 키가 없으면 **빈 자리로 두고 `gaps` 에 적는다** —
 *   비슷한 키로 대신 채우면 「판단 없음」이 「보통」이 되고 그 결함은 영영 안 보인다(제3조).
 *   ⚠️터뜨리지 않는 이유: 이 회차의 산출은 **그 구멍의 목록**이다(터지면 목록을 못 낸다).
 *   대신 `gaps` 는 산출의 맨 앞에 나오고 개수로 찍힌다.
 */
export function pickReportKeys(trace, record = null) {
  const picked = [];
  const gaps = [];
  for (const s of SLOTS) {
    for (const b of s.branches(trace, record)) {
      const key = `report.${s.slot}.${b}`;
      if (!(key in PACK)) { gaps.push({ slot: s.slot, branch: b, key }); continue; }
      picked.push({ slot: s.slot, branch: b, key, text: PACK[key], from: s.from });
    }
  }
  return { picked, gaps };
}

/** 뽑힌 것만 — 호출부 대부분이 이것만 쓴다. */
export const pickedOf = (trace, record = null) => pickReportKeys(trace, record).picked;

const iso = (n) => new Date(Date.UTC(1970, 0, 1) + n * 86400000).toISOString().slice(0, 10);

/**
 * 사람 만들기 — 순수 산술(시드·난수 0). 성별·생시 네 갈래를 훑는다(`0210` 픽스처와 같은 뜻).
 *
 * ⚠️★생일을 **1940~1999 로 감는다** — `0210` 은 `-3653 + i*37` 를 그냥 늘렸는데, 표본을 400 으로
 *   넓히자 대운 계산이 **2051년 절기**를 찾다가 터졌다(`solarterms: outside 1900..2050`).
 *   그건 결함이 아니라 **정의역**이다(16장 §2 02장 ④ — ⛔폴백하지 않고 던진다).
 *   ⇒ 표본을 정의역 안에 두고, **그 사실을 여기 적는다**(조용히 잘라내면 「왜 4000 까지만 봤나」가 안 보인다).
 */
export const BIRTH_FROM = '1940-01-01';
export const BIRTH_SPAN_DAYS = 21900;                 // ≈ 1940 ~ 1999
export function personAt(i) {
  return {
    birth: iso(-10957 + ((i * 37) % BIRTH_SPAN_DAYS)),
    hour: i % 3 === 0 ? (i % 24) : undefined,
    gender: i % 4 === 0 ? 'M' : (i % 4 === 1 ? 'F' : null),
    when: iso(20454 + (i % 37) * 11),
  };
}

const TAROT_PICKS = ['fool', 'magician', 'star', 'sun', 'moon', 'tower', 'death', 'temperance'];

/** 표본 — 솔로 n · 타로 붙인 것 · 궁합 · 음력/윤달 미지 · 저장 레코드 둘. */
export function corpus(n) {
  const rows = [];
  for (let i = 0; i < n; i += 1) {
    const p = personAt(i);
    rows.push({ kind: 'solo', i, trace: judgeToday({ birth: p.birth, hour: p.hour, gender: p.gender, when: p.when }) });
    if (i % 5 === 0) {
      const picks = [TAROT_PICKS[i % 8], TAROT_PICKS[(i + 3) % 8], TAROT_PICKS[(i + 5) % 8]];
      rows.push({
        kind: 'solo+tarot', i,
        trace: judgeToday({ birth: p.birth, hour: p.hour, gender: p.gender, when: p.when },
          { tarot: { spread: 'today-3', picks } }),
      });
    }
    if (i % 7 === 0) {
      // 음력 · 윤달 미지 → `input.confidence.calendar` 가 `unknown` 이 되는 갈래
      rows.push({
        kind: 'lunar', i,
        trace: judgeToday({ birth: p.birth, hour: p.hour, gender: p.gender, when: p.when, calendar: 'lunar', leapMonth: null }),
      });
    }
    if (i % 13 === 0) {
      /* ★**어린 사람** — 첫 대운 전(`currentReason:'before-first'`) 갈래는 나이로만 열린다.
       *   위 1940~1999 표본에는 **원리적으로 없다**(전부 어른이다) — 표본을 늘려도 안 나온다.
       *   ⇒ 「표본에 없다」로 적기 전에 **낼 수 있는 표본을 만든다**(못 만들 때만 ⓑ 다). */
      const y = 2014 + (i % 11);
      const young = { birth: `${y}-0${1 + (i % 9)}-1${i % 9}`, hour: i % 2 ? (i % 24) : undefined, gender: i % 2 ? 'F' : 'M' };
      rows.push({ kind: 'young', i, trace: judgeToday({ ...young, when: p.when }) });
    }
    if (i % 11 === 0) {
      const q = personAt(i + 13);
      const pair = judgePair(
        { birth: p.birth, hour: p.hour, gender: p.gender },
        { birth: q.birth, hour: q.hour, gender: q.gender },
        p.when, null, { tarot: { spread: 'pair-2', picks: [TAROT_PICKS[i % 8], TAROT_PICKS[(i + 2) % 8]] } },
      );
      rows.push({ kind: 'pair', i, trace: { ...pair.a, relation: pair.relation, tarot: pair.tarot, final: pair.final } });
    }
  }
  return rows;
}

/** 픽스처 — ⓒ 갈래(운영). ★트레이스가 아니라 **저장 레코드**가 정하는 자리다. */
export const PIN_FIXTURES = Object.freeze([
  { name: '핀 있음(엔진 판 적힘)', record: { engineVersion: 'v2-0206' } },
  { name: '구 레코드(엔진 판 없음)', record: { engineVersion: null } },
]);

export function measure(n) {
  const rows = corpus(n);
  const seen = new Map();     // key → 처음 낸 표본
  const gaps = new Map();     // 「갈래는 있는데 문장이 없다」 → 판 수
  const note = (k, r) => { if (!seen.has(k)) seen.set(k, r); };
  for (const r of rows) {
    const { picked, gaps: g } = pickReportKeys(r.trace);
    for (const x of picked) note(x.key, `${r.kind}#${r.i}`);
    for (const x of g) gaps.set(x.key, (gaps.get(x.key) || 0) + 1);
  }
  // ⓒ 픽스처 — 트레이스 하나에 저장 레코드를 얹는다.
  for (const f of PIN_FIXTURES) {
    for (const x of pickedOf(rows[0].trace, f.record)) note(x.key, `픽스처: ${f.name}`);
  }
  const all = Object.keys(PACK);
  const unmet = all.filter((k) => !seen.has(k));
  return { rows, seen, all, unmet, gaps };
}

/**
 * ★ⓐ 의 **증거** — `{r_relation}` 이 「관계 방향 3단」이라 했는데 그 3단이 어디에도 없다는 것을
 * **추론이 아니라 실측**으로 보인다: `relation` 아래 모든 잎과 `pairScore` 의 값 가짓수를 센다.
 * ⛔5단을 3단으로 접지 않는다(접으면 그것이 지어낸 이름이다).
 */
export function relationArity(rows) {
  const seen = new Map();
  const walk = (o, p) => {
    if (o === null || typeof o !== 'object') {
      if (!seen.has(p)) seen.set(p, new Set());
      seen.get(p).add(JSON.stringify(o));
      return;
    }
    for (const [k, v] of Object.entries(o)) walk(v, p ? `${p}.${k}` : k);
  };
  const pairs = rows.filter((r) => r.trace.relation);
  for (const r of pairs) walk(r.trace.relation, 'relation');
  return {
    pairs: pairs.length,
    fields: [...seen.entries()]
      .map(([path, vals]) => ({ path, arity: vals.size, sample: [...vals].slice(0, 6) }))
      .sort((a, b) => a.arity - b.arity || a.path.localeCompare(b.path)),
  };
}

/** 규칙 셋(발주 조건 2) — **값으로** 확인한다. */
export function rules(rows) {
  const daeunNull = rows.filter((r) => r.trace.flow.daeun.current === null);
  const daeunSome = rows.filter((r) => r.trace.flow.daeun.current);
  const noTarot = rows.filter((r) => !r.trace.tarot);
  const soloAll = rows.filter((r) => r.kind !== 'pair');
  return [
    {
      rule: '`{r_flow}` 대운 줄은 `flow.daeun.current === null` 이면 **줄이 없다**',
      n: daeunNull.length,
      ok: daeunNull.every((r) => !pickedOf(r.trace).some((x) => x.key === 'report.r_flow.1'))
        && daeunSome.every((r) => pickedOf(r.trace).some((x) => x.key === 'report.r_flow.1')),
      how: `current null ${daeunNull.length} 판 전부 줄 없음 · current 있음 ${daeunSome.length} 판 전부 줄 있음`,
    },
    {
      rule: '`{r_tarot}` 는 저장 당시 `tarot` 없으면 **섹션째 없다**',
      n: noTarot.length,
      ok: noTarot.every((r) => !pickedOf(r.trace).some((x) => x.slot === 'r_tarot')),
      how: `tarot 없는 ${noTarot.length} 판 전부 r_tarot 0 줄`,
    },
    {
      rule: '`{r_relation}` 은 **궁합 리포트에만** (오늘 면에 뜨면 결함)',
      n: soloAll.length,
      ok: soloAll.every((r) => !pickedOf(r.trace).some((x) => x.slot === 'r_relation')),
      how: `솔로 ${soloAll.length} 판 전부 r_relation 0 줄 — ★다만 **궁합에서도 0 줄**이다(§ⓐ)`,
    },
  ];
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0218');
  const N = Number(arg('n', 400));
  const m = measure(N);

  /* ⓑ 표본 넓히기 — 안 나온 것이 「드문 것」인지 「없는 것」인지 가른다. */
  const WIDE = [N, 1000, 4000];
  const widen = [];
  let last = m;
  for (const n of WIDE) {
    const r = n === N ? m : measure(n);
    widen.push({ n, met: r.all.length - r.unmet.length, unmet: r.unmet.slice() });
    last = r;
  }
  const finalUnmet = last.unmet;

  /* 갈래 셋 — 슬롯의 `from` 이 답한다(자가 고르지 않는다). */
  const slotOf = (k) => k.split('.')[1];
  const clsOf = (k) => {
    const s = SLOTS.find((x) => x.slot === slotOf(k));
    if (s.from === NAME_FROM.NONE) return 'ⓐ';
    if (s.slot === 'r_pin') return 'ⓒ';
    return 'ⓑ';
  };
  const byCls = { 'ⓐ': [], 'ⓑ': [], 'ⓒ': [] };
  for (const k of finalUnmet) byCls[clsOf(k)].push(k);

  const rl = rules(m.rows);

  const L = [];
  L.push('# 리포트 면 33 갈래 전수 골든 (생성물 · ⛔문장 무수정)');
  L.push('');
  L.push('> `node tools/measure/0218-report-golden.mjs` 가 만든 **생성물**입니다.');
  L.push('> 고르는 함수는 **순수 함수 하나**(`pickReportKeys`) — 슬롯 → 트레이스 → 갈래 → 키 → 문자열.');
  L.push('> ⛔갈래 이름을 지어내지 않습니다. 출처는 **필드값 / 자리값 / 못 얻음** 셋뿐입니다.');
  L.push('');
  L.push('## 슬롯 열둘 — 갈래 이름이 어디서 오나');
  L.push('');
  L.push('| 슬롯 | 이름의 출처 | 무엇으로 갈리나 |');
  L.push('|---|---|---|');
  for (const s of SLOTS) L.push(`| \`{${s.slot}}\` | **${s.from}** | ${s.note} |`);
  L.push('');
  L.push(`★**필드값 ${SLOTS.filter((s) => s.from === NAME_FROM.FIELD).length}** · `
    + `자리값 ${SLOTS.filter((s) => s.from === NAME_FROM.SEAT).length} · **못 얻음 ${SLOTS.filter((s) => s.from === NAME_FROM.NONE).length}**.`);
  L.push('자리값은 09장이 「네 줄」·「한 줄」처럼 **순서로** 선언한 자리다 — 트레이스에 이름이 없다(지어내지 않고 순서를 쓴다).');
  L.push('');
  L.push('## 도달 — 표본을 넓혀 가며');
  L.push('');
  L.push('| 사람 수 | 닿은 갈래 | 남은 것 |');
  L.push('|---|---|---|');
  for (const w of widen) L.push(`| ${w.n} | **${w.met} / ${m.all.length}** | ${w.unmet.length ? w.unmet.map((k) => `\`${k}\``).join(' · ') : '없음'} |`);
  L.push('');
  L.push('## 미충족 — **셋으로 가른다**');
  L.push('');
  L.push('| 갈래 | 키 | 왜 |');
  L.push('|---|---|---|');
  for (const k of byCls['ⓐ']) L.push(`| **ⓐ 트레이스가 못 만든다** | \`${k}\` | ${SLOTS.find((s) => s.slot === slotOf(k)).note} |`);
  for (const k of byCls['ⓑ']) L.push(`| ⓑ 표본에 없다 | \`${k}\` | 사람 ${WIDE[WIDE.length - 1]} 까지 넓혀도 안 나왔다 |`);
  for (const k of byCls['ⓒ']) L.push(`| ⓒ 픽스처가 필요하다 | \`${k}\` | 저장 레코드가 정한다(15장 §0) — 픽스처로 닿았다 |`);
  if (!finalUnmet.length) L.push('| — | — | **미충족 0** |');
  L.push('');
  L.push('★**닿게 하려고 무엇을 했나**(「표본에 없다」로 적기 전에 낼 수 있는 표본을 만든다):');
  L.push('');
  L.push(`- **표본 ${last.rows.length} 판**(사람 ${WIDE[WIDE.length - 1]} · 갈래 ${[...new Set(last.rows.map((r) => r.kind))].join(' · ')}).`);
  L.push('- `r_precision.5`(`daeun before-first`)는 **나이로만** 열린다 — 1940~1999 표본에는 **원리적으로 없다**(전부 어른).');
  L.push('  ⇒ 어린 사람 갈래를 만들어 닿았다. **표본을 늘려서 나온 게 아니다**(4,000 까지 늘려도 안 나왔다).');
  L.push('- `r_precision.3`(`calendar 윤달`)은 첫 판에 **자의 오독**이었다 — `confidence.calendar` 의 미지 값은');
  L.push('  `\'unknown\'` 이 아니라 **`\'partial\'`** 이다. 잣대를 고치자 바로 닿았다(갈래가 없던 게 아니다).');
  L.push(`- \`r_pin\` 둘은 **트레이스 밖**이라 저장 레코드 픽스처 ${PIN_FIXTURES.length} 개로 닿았다`);
  L.push(`  (${PIN_FIXTURES.map((f) => f.name).join(' · ')}) — 즉 **ⓒ 는 「미충족」이 아니라 「픽스처를 만들어서 닿은 것」** 이다.`);
  L.push('');
  L.push(`## ⓐ 의 증거 — \`relation\` 에 **3단이 없다**(추론 아님 · 실측 · 표본 = 사람 ${WIDE[WIDE.length - 1]})`);
  L.push('');
  const ar = relationArity(last.rows);
  L.push(`궁합 판 **${ar.pairs}** 에서 \`relation\` 아래 **모든 잎**의 값 가짓수를 셌다. 밴드처럼 생긴 잎은 아래 둘뿐이다.`);
  L.push('');
  L.push('| 잎 | 값 가짓수 | 값 |');
  L.push('|---|---|---|');
  for (const f of ar.fields.filter((x) => /band$/.test(x.path) || /^relation\.why\.(aMethod|bMethod)$/.test(x.path))) {
    L.push(`| \`${f.path}\` | **${f.arity}** | ${f.sample.join(' · ')} |`);
  }
  L.push('');
  L.push('⇒ 밴드는 **5단**이고, `pairScore` 는 **연속값**이다(07장 §4-1 — 정규화도 안 한다).');
  L.push('**3단은 트레이스에도 `pairScore` 에도 없다.** 5단을 3으로 접으면 그것이 **자가 지어낸 이름**이라 안 접었다.');
  L.push('');
  L.push(`## ★반대 방향 — **갈래는 있는데 문장이 없다**(발주 셋에 없는 넷째 · 표본 = 사람 ${WIDE[WIDE.length - 1]})`);
  L.push('');
  L.push('발주는 「문장이 있는데 갈래가 없나」(ⓐ)를 물었다. 자를 돌리다 **그 반대**가 나왔다 —');
  L.push('**트레이스가 여는 상태인데 33 에 문장이 없는 자리**다. ⛔비슷한 키로 채우지 않았다(채우면 「판단 없음」이 「보통」이 된다).');
  L.push('');
  if (!last.gaps.size) { L.push('없음.'); } else {
    L.push('| 열린 상태 | 몇 판에서 | 무엇 |');
    L.push('|---|---|---|');
    for (const [k, n] of last.gaps) {
      L.push(`| \`${k}\` | **${n}** / ${last.rows.length} | ★\`judgment.strength.band === 'uncertain'\` 이면 \`today.favor\` 가 **\`null\`** 이다 — `
        + '09장 §2-d 는 `{r_today}` 를 「favor 밴드 = **5**」로 선언했는데 트레이스의 상태는 **여섯**이다 |');
    }
  }
  L.push('');
  L.push('⚠️`{r_judgment}` 에는 `uncertain` 문장이 **있다**(감독이 썼다) — 같은 원인의 자리 둘 중 **한쪽만** 있는 셈이다.');
  L.push('⛔이 회차는 **안 고쳤다**(문장은 감독 자리 · 09장 무접촉).');
  L.push('');
  L.push(`## 규칙 셋 — 값으로 (표본 = 사람 ${N} · ${m.rows.length} 판)`);
  L.push('');
  L.push('⚠️★**이 절의 표본은 위 두 절과 다르다** — 규칙은 기본 표본에서 보고, ⓐ 증거·구멍은 **가장 넓힌**');
  L.push('표본에서 본다. 같은 보고 안에 두 분모가 있으면 **어느 분모인지 절마다 적는다**(안 적으면 수가 섞인다).');
  L.push('');
  L.push('| 규칙 | 판 | 참인가 | 어떻게 봤나 |');
  L.push('|---|---|---|---|');
  for (const r of rl) L.push(`| ${r.rule} | ${r.n} | ${r.ok ? '**참**' : '**거짓**'} | ${r.how} |`);
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'report-golden.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(30)} ${v}`);
  say('팩 갈래', m.all.length);
  for (const w of widen) say(`  사람 ${w.n}`, `닿음 ${w.met} · 남음 ${w.unmet.length}`);
  say('★ⓐ 트레이스가 못 만든다', `${byCls['ⓐ'].length} — ${byCls['ⓐ'].join(' ') || '없음'}`);
  say('ⓑ 표본에 없다', `${byCls['ⓑ'].length} — ${byCls['ⓑ'].join(' ') || '없음'}`);
  say('ⓒ 픽스처가 필요하다', `${byCls['ⓒ'].length} — ${byCls['ⓒ'].join(' ') || '없음'}`);
  for (const r of rl) say(r.ok ? '규칙 참' : '★규칙 거짓', r.rule.slice(0, 46));
  say('산출', `${OUT}/report-golden.md`);
  console.log('');
  console.log(rl.every((r) => r.ok) ? 'PASS' : 'FAIL');
  process.exit(rl.every((r) => r.ok) ? 0 : 1);
}
