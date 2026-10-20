/**
 * 0220 조건 2 — **리포트 면 36 갈래 전수 골든**(`0218` 의 33 을 잇는다).
 *
 * ★무엇이 달라졌나 — 감독이 `0220 §1` 에서 09장 §2-d 를 고쳤다:
 *   · `{r_today}` **5 → 6** — `today.favor === null`(`strength === 'uncertain'`)이 **갈래**가 됐다.
 *   · `{r_relation}` **3 → 5** — 트레이스에 3단이 없어(`0219 §3-1`) 문장을 5단으로 다시 썼다.
 *   ⇒ 합 **33 → 36**.
 *
 * ★★**갈래 이름을 지어내지 않는다** — `0218` 의 규율 그대로, 이름의 출처는 셋뿐이다.
 *   달라진 자리 둘의 출처를 다시 적는다:
 *   · `{r_today}` 여섯째 = **필드값**. `judgment.strength.band` 를 그대로 쓴다.
 *     ⛔`0218` 은 여기서 `'판단없음'` 이라는 **자가 지은 이름**을 썼다(그때는 문장이 없어 `gaps` 로만 갔다).
 *       이제 문장이 생겼으므로 **트레이스가 주는 이름**으로 바꾼다.
 *   · `{r_relation}` = **필드값**. `relation.directional.aToB/bToA` 의 `band`.
 *     ⚠️★**방향 둘을 한 슬롯이 어떻게 쓰는지는 아직 감독이 안 정했다**(`0220 §1-④`).
 *       이 자는 **도달만** 본다 — 두 방향의 밴드를 **합집합**으로 내고, 그것이 「구성 결정」이 아님을 여기 적는다.
 *       (합쳐서 한 문장을 고르는 규칙을 자가 세우면 그것이 **판단**이고 제6조다.)
 *
 * ★미충족은 셋으로 가른다(`0218` 그대로): ⓐ 트레이스가 못 만든다 · ⓑ 표본에 없다 · ⓒ 픽스처가 필요하다.
 *
 * ⚠️안 보는 것: 문장이 **좋은가** · vi · 화면 배선 · 순서/조판 · 타로 176.
 * ⛔엔진 **호출**만 한다(편집 0) · 팩은 **읽기만** 한다.
 *
 * 원자료: `_workspace/0220/report-golden.md`.
 * 실행: node tools/measure/0220-report-golden.mjs [--n=400] [--out=_workspace/0220]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  SLOTS as SLOTS_0218, NAME_FROM, corpus, PIN_FIXTURES, relationArity, rules,
} from './0218-report-golden.mjs';
import { isMain } from '../_is-main.mjs';
import { judgeToday } from '../../engine/judge.js';
import { lunarToSolar, lunarMonthInfo } from '../../engine/lunar.js';
import { LUNAR_TABLE } from '../../locale/kr/lunarTable.js';
import { judgeInputOf } from '../../web/lunarJudgeInput.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const PACK = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', '_v2', 'report.json'), 'utf8'));
export { NAME_FROM, corpus, PIN_FIXTURES, relationArity, rules };

/**
 * ★★**윤달 「몰라요」 ∧ 두 후보 픽스처**(2026-10-20 · `0364 §11-5` G1 넓힘 · 상위 조항 5 — 예외 목록 0 · **잣대를 넓힌다**).
 *
 * 위 `corpus` 의 「lunar」 줄은 양력 날짜에 음력 표지만 단 입력이라 **두 후보(`birthCandidates`)가 없다** ⇒
 *   09장 §2-d 의 `{r_calendar}` 셋째 · `{r_judgment}` 여섯째(`0364 §10-2` · 윤달 몰라요) 갈래를 원리적으로 못 연다.
 * ⇒ **낼 수 있는 표본을 만든다**(`0218` 「어린 사람」 표본과 같은 규율): 음력 표의 윤달 날 중 두 날로 갈리는 **첫** 날
 *   (`0364 §10-4` ⑦ 표본 = 959 쌍) 에서 생시 없음 1 + 12 시 1. 입력은 **리포트 래퍼와 같은 입력**이다 —
 *   `judgeInputOf`(음력 메타 → 판정 입력 · `web/lunarJudgeInput.js`)의 평달 후보 + 후보 둘 + `when`
 *   (`web/screens/v2-report-sections.js` `reportJudgeOf` 가 `openReport` 입력에 음력 칸을 얹은 그 꼴).
 * ⚠️안 보는 것: 959 쌍 전수(두 판만 · 전수 문장 표본은 `web/v2ReportLeapUnknown.test.js` RL1) · 연+월 · 연+시만 남는 갈래 차이.
 */
const LEAP_WHEN = '2026-10-15';
function leapTwoCandidateFirst() {
  const first = LUNAR_TABLE.firstYear;
  const pad = (n) => String(n).padStart(2, '0');
  for (let y = first; y < first + LUNAR_TABLE.years.length; y += 1) {
    const info = lunarMonthInfo(LUNAR_TABLE, y);
    if (info.status !== 'ok' || info.leapMonth === null) continue;
    for (let d = 1; d <= 30; d += 1) {
      const r = lunarToSolar(LUNAR_TABLE, { y, m: info.leapMonth, d, leap: null });
      if (r.status === 'ok' && r.dates.length === 2) return { lunar: `${y}-${pad(info.leapMonth)}-${pad(d)}`, dates: r.dates };
    }
  }
  throw new Error('0220-report-golden: 음력 표에서 두 후보 윤달 날을 하나도 못 찾았다');
}
export const LEAP_FIXTURES = Object.freeze([undefined, 12].map((hour) => {
  const row = leapTwoCandidateFirst();
  const cal = { cal: 'lunar', lunar: row.lunar, leap: null };
  const input = { ...judgeInputOf({ birth: row.dates[0], hour, cal }, LUNAR_TABLE), when: LEAP_WHEN };
  return Object.freeze({ name: `윤달 몰라요 두 후보 ${row.lunar} · 생시 ${hour === undefined ? '없음' : `${hour} 시`}`, trace: judgeToday(input) });
}));

/** ★정의대로(⛔`web/v2ReportKeys` 를 수입해 베끼지 않는다 · `0364 §11-5`): 윤달 몰라요 = `input.confidence.calendar === 'partial'`. */
const leapPartial = (t) => Boolean(t.input && t.input.confidence && t.input.confidence.calendar === 'partial');

/** 달라진 슬롯 — 나머지 열은 `0218` 것을 **그대로** 쓴다(두 자를 만들지 않는다). */
export const SLOTS = Object.freeze(SLOTS_0218.map((s) => {
  /* ★`0364 §10-2` — `{r_calendar}` partial 이면 셋째(`3`) · 아니면 `0218` 그대로(시주 있음 `1` · 없음 `2`). */
  if (s.slot === 'r_calendar') {
    return {
      ...s,
      note: `${s.note} · ★\`input.confidence.calendar === 'partial'\` 이면 \`3\`(윤달 몰라요 · \`0364 §10-2\`)`,
      branches: (t, record) => (leapPartial(t) ? ['3'] : s.branches(t, record)),
    };
  }
  /* ★`0364 §10-2` — `{r_judgment}` partial ∧ `yongshin == null` 이면 `leap` · 아니면 `0218` 그대로. */
  if (s.slot === 'r_judgment') {
    return {
      ...s,
      note: `${s.note} · ★partial ∧ \`yongshin == null\` 이면 \`leap\`(\`0364 §10-2\`)`,
      branches: (t, record) => (leapPartial(t) && t.judgment.yongshin == null ? ['leap'] : s.branches(t, record)),
    };
  }
  /* ★규약 7 — `natal.dayStem` 이 정수가 아니면(03장 §2 natal 통째 빔) 섹션째 없다 = 갈래 아님(`[]`). */
  if (s.slot === 'r_natal') {
    return {
      ...s,
      note: `${s.note} · ★\`natal.dayStem\` 이 정수가 아니면 섹션째 없다(규약 7 · \`0364 §10-2\`)`,
      branches: (t, record) => (t.natal && Number.isInteger(t.natal.dayStem) ? s.branches(t, record) : []),
    };
  }
  if (s.slot === 'r_today') {
    return {
      ...s,
      note: '`today.favor.band` 5단 + ★`favor === null` 이면 **`judgment.strength.band`**(= 여섯째 · 이름은 트레이스가 준다)',
      // ⛔`'판단없음'` 같은 자가 지은 이름을 쓰지 않는다 — 트레이스의 상태 이름을 그대로 읽는다.
      branches: (t) => [t.today.favor ? t.today.favor.band : t.judgment.strength.band],
    };
  }
  if (s.slot === 'r_relation') {
    return {
      ...s,
      from: NAME_FROM.FIELD,
      note: '`relation.directional.aToB/bToA` 의 `band`(5단) — ★**도달만** 본다(방향 둘의 구성은 감독 미확정)',
      branches: (t) => {
        if (!t.relation) return [];
        const ds = [t.relation.directional.aToB, t.relation.directional.bToA].filter(Boolean);
        return [...new Set(ds.map((x) => x.band))];
      },
    };
  }
  return s;
}));

/** `0218` 과 같은 순수 함수 — 슬롯 → 트레이스 → 갈래 → 키 → 문자열. ⛔폴백 0. */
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

export const pickedOf = (trace, record = null) => pickReportKeys(trace, record).picked;

export function measure(n) {
  const rows = corpus(n);
  const seen = new Map();
  const gaps = new Map();
  const note = (k, r) => { if (!seen.has(k)) seen.set(k, r); };
  for (const r of rows) {
    const { picked, gaps: g } = pickReportKeys(r.trace);
    for (const x of picked) note(x.key, `${r.kind}#${r.i}`);
    for (const x of g) gaps.set(x.key, (gaps.get(x.key) || 0) + 1);
  }
  for (const f of PIN_FIXTURES) {
    for (const x of pickedOf(rows[0].trace, f.record)) note(x.key, `픽스처: ${f.name}`);
  }
  /* ★`0364 §11-5` — 윤달 몰라요 두 후보 픽스처(위 `LEAP_FIXTURES`) · 구멍도 같이 센다(문장 없는 갈래를 숨기지 않는다). */
  for (const f of LEAP_FIXTURES) {
    const { picked, gaps: g } = pickReportKeys(f.trace);
    for (const x of picked) note(x.key, `픽스처: ${f.name}`);
    for (const x of g) gaps.set(x.key, (gaps.get(x.key) || 0) + 1);
  }
  const all = Object.keys(PACK);
  const unmet = all.filter((k) => !seen.has(k));
  return { rows, seen, all, unmet, gaps };
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0220');
  const N = Number(arg('n', 400));
  const m = measure(N);

  const WIDE = [N, 1000, 4000];
  const widen = [];
  let last = m;
  for (const n of WIDE) {
    const r = n === N ? m : measure(n);
    widen.push({ n, met: r.all.length - r.unmet.length, unmet: r.unmet.slice() });
    last = r;
  }
  const finalUnmet = last.unmet;
  const slotOf = (k) => k.split('.')[1];
  const clsOf = (k) => {
    const s = SLOTS.find((x) => x.slot === slotOf(k));
    if (s.from === NAME_FROM.NONE) return 'ⓐ';
    if (s.slot === 'r_pin') return 'ⓒ';
    return 'ⓑ';
  };
  /* ★`Map` 으로 든다 — `0218` 은 객체 키 색인(`byCls["ⓐ"]`)이었는데, 이 파일은 그 모듈을 **수입**하므로
   *   `silent-read` 의 「수입 동반 교차 키 색인」 위험군에 들어간다(실측 9건). 색인 대신 `get` 을 쓰고,
   *   모르는 갈래가 오면 **던진다**(껍데기를 씌우는 것보다 이쪽이 이 자의 구조에 맞다). */
  const CLASSES = Object.freeze(['ⓐ', 'ⓑ', 'ⓒ']);
  const byCls = new Map(CLASSES.map((c) => [c, []]));
  const bucket = (k) => {
    const c = clsOf(k);
    if (!byCls.has(c)) throw new Error(`0220-report-golden: 모르는 미충족 갈래 — ${c}`);
    return byCls.get(c);
  };
  for (const k of finalUnmet) bucket(k).push(k);
  const rl = rules(m.rows);

  /* ★새 문장 셋이 **어느 표본에서** 닿았는지 — 「닿았다」를 값으로 보인다. */
  const witness = {};
  for (const r of last.rows) {
    for (const x of pickedOf(r.trace)) {
      if (!witness[x.key]) witness[x.key] = `${r.kind}#${r.i}`;
    }
  }
  const NEW = ['report.r_today.uncertain', ...Object.keys(PACK).filter((k) => k.startsWith('report.r_relation.'))];

  const L = [];
  L.push('# 리포트 면 36 갈래 전수 골든 (생성물 · ⛔문장 무수정)');
  L.push('');
  L.push('> `node tools/measure/0220-report-golden.mjs` 가 만든 **생성물**입니다.');
  L.push('> `0218` 의 33 을 잇는다 — 감독이 `{r_today}` 를 6 으로, `{r_relation}` 을 5 로 고쳤다(`0220 §1`).');
  L.push('');
  L.push('## 슬롯 열둘 — 갈래 이름이 어디서 오나 (★달라진 둘에 표시)');
  L.push('');
  L.push('| 슬롯 | 이름의 출처 | 무엇으로 갈리나 |');
  L.push('|---|---|---|');
  for (const s of SLOTS) {
    const star = (s.slot === 'r_today' || s.slot === 'r_relation') ? '★' : '';
    L.push(`| ${star}\`{${s.slot}}\` | **${s.from}** | ${s.note} |`);
  }
  L.push('');
  L.push(`★**필드값 ${SLOTS.filter((s) => s.from === NAME_FROM.FIELD).length}** · `
    + `자리값 ${SLOTS.filter((s) => s.from === NAME_FROM.SEAT).length} · `
    + `**못 얻음 ${SLOTS.filter((s) => s.from === NAME_FROM.NONE).length}**`
    + '(`0218` 은 못 얻음 **1** 이었다 — `{r_relation}` 이 필드값으로 옮겨 왔다).');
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
  const cls = (c) => byCls.get(c);
  for (const k of cls('ⓐ')) L.push(`| **ⓐ 트레이스가 못 만든다** | \`${k}\` | ${SLOTS.find((s) => s.slot === slotOf(k)).note} |`);
  for (const k of cls('ⓑ')) L.push(`| ⓑ 표본에 없다 | \`${k}\` | 사람 ${WIDE[WIDE.length - 1]} 까지 넓혀도 안 나왔다 |`);
  for (const k of cls('ⓒ')) L.push(`| ⓒ 픽스처가 필요하다 | \`${k}\` | 저장 레코드가 정한다(15장 §0) |`);
  if (!finalUnmet.length) L.push('| — | — | **미충족 0** |');
  L.push('');
  L.push(`## ★새 문장 여섯이 **어느 표본에서** 닿았나 (표본 = 사람 ${WIDE[WIDE.length - 1]} · ${last.rows.length} 판)`);
  L.push('');
  L.push('| 키 | 처음 닿은 판 | 문장 |');
  L.push('|---|---|---|');
  for (const k of NEW) L.push(`| \`${k}\` | ${witness[k] || '**안 닿음**'} | ${PACK[k]} |`);
  L.push('');
  L.push('★`report.r_today.uncertain` 은 **`uncertain` 표본**으로 · `{r_relation}` 다섯은 **궁합 표본**으로 닿는다.');
  L.push('접미 `uncertain` 은 **트레이스가 준 이름**이다(`judgment.strength.band`) — 자가 지어낸 이름이 아니다.');
  L.push('');
  L.push('## ★구멍 — 갈래는 있는데 문장이 없다');
  L.push('');
  if (!last.gaps.size) {
    L.push(`**없음** — \`0218\` 이 낸 구멍 하나(\`today.favor === null\`)는 이 회차의 신설 문장이 **메웠다**.`);
  } else {
    L.push('| 열린 상태 | 몇 판에서 |');
    L.push('|---|---|');
    for (const [k, n] of last.gaps) L.push(`| \`${k}\` | **${n}** / ${last.rows.length} |`);
  }
  L.push('');
  L.push(`## 규칙 셋 — 값으로 (표본 = 사람 ${N} · ${m.rows.length} 판)`);
  L.push('');
  L.push('⚠️★**이 절의 표본은 위 절들과 다르다** — 규칙은 기본 표본에서, 도달·구멍은 **가장 넓힌** 표본에서 본다.');
  L.push('');
  L.push('| 규칙 | 판 | 참인가 | 어떻게 봤나 |');
  L.push('|---|---|---|---|');
  for (const r of rl) L.push(`| ${r.rule} | ${r.n} | ${r.ok ? '**참**' : '**거짓**'} | ${r.how} |`);
  L.push('');
  L.push('⚠️★셋째 규칙의 「궁합에서도 0 줄」이라는 `0218` 의 각주는 **이제 거짓이다** — `{r_relation}` 이 5단으로 열렸다.');
  L.push('');
  L.push('## ⛔이 자가 **안 본 것**');
  L.push('');
  L.push('- ★**방향 둘(`aToB`·`bToA`)의 구성** — 한 슬롯이 둘을 어떻게 쓰는지는 **감독 미확정**(`0220 §1-④`).');
  L.push('  이 자는 **도달**만 본다(두 방향의 밴드 합집합). 합치는 규칙을 자가 세우면 그것이 판단이다(제6조).');
  L.push('- 문장 품질 · vi · 화면 배선 · 순서/조판 · 타로 176.');
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'report-golden.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('팩 갈래', m.all.length);
  for (const w of widen) say(`  사람 ${w.n}`, `닿음 ${w.met} · 남음 ${w.unmet.length}`);
  say('★ⓐ 트레이스가 못 만든다', `${cls('ⓐ').length} — ${cls('ⓐ').join(' ') || '없음'}`);
  say('ⓑ 표본에 없다', `${cls('ⓑ').length} — ${cls('ⓑ').join(' ') || '없음'}`);
  say('ⓒ 픽스처가 필요하다', `${cls('ⓒ').length} — ${cls('ⓒ').join(' ') || '없음'}`);
  say('★구멍', `${last.gaps.size} — ${[...last.gaps.keys()].join(' ') || '없음'}`);
  for (const r of rl) say(r.ok ? '규칙 참' : '★규칙 거짓', r.rule.slice(0, 44));
  say('산출', `${OUT}/report-golden.md`);
  console.log('');
  const ok = rl.every((r) => r.ok) && finalUnmet.length === 0 && last.gaps.size === 0;
  console.log(ok ? 'PASS' : 'FAIL');
  process.exit(ok ? 0 : 1);
}
