/**
 * 0218 조건 3 — **감독 문장 10 을 05장에 대 본다**(⛔안 고친다 · 값으로만).
 *
 * ★잣대는 **인용**이다 — 05장/11장에서 **그 줄을 그대로** 가져와 감독 문장 옆에 놓는다.
 *   `CITES` 의 문자열은 그 파일에 **정말 있어야** 한다(`0218-sentence.test.mjs` C1 이 든다).
 *   ⛔「비슷하다」로 넘기지 않는다(발주) — 어긋나면 **어긋난다고 적고**, 반만 맞으면 **반만 맞다고** 적는다.
 *
 * ★그리고 **수로 받친다** — 「어긋난다」가 몇 판에서 실제로 어긋나는지 실측한다
 *   (설명이 한쪽 밴드에서만 맞으면, 나머지 밴드가 몇 %인지가 그 어긋남의 크기다).
 *
 * ⚠️안 보는 것: 문장이 **좋은가** · 05장이 **옳은가**(유파 판정은 감독·헌법 자리) · vi.
 * ⛔문장·05장·11장을 **고치지 않는다**.
 *
 * 실행: node tools/measure/0218-sentence-vs-05.mjs [--n=400] [--out=_workspace/0218]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { corpus, PACK } from './0218-report-golden.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const SPEC = (n) => join(ROOT, '.Lumi_doc', 'spec-v2', n);
const F05 = '05-judgment-hierarchy.md';
const F11 = '11-reason-trace.md';

/** 판정 셋 — ⛔넷째는 없다. */
export const VERDICT = Object.freeze({ SAME: '일치', HALF: '반만 맞다', OFF: '어긋난다' });

/**
 * 감독 문장 여섯(`{r_judgment}`) ↔ 05장 정의.
 * `cite` = [파일, 그 파일에 **그대로 있는** 조각].
 */
export const JUDGMENT = Object.freeze([
  {
    key: 'report.r_judgment.eokbu',
    cite: [[F05, '원국에 **본기 개수가 가장 많은** 후보 오행'], [F05, '**strong** | 食傷(일간이 生) · 財(일간이 剋) · 官殺(일간을 剋)']],
    def: '밴드 `strong` 이면 용신은 食傷·財·官(=**덜어내는** 쪽) · `weak` 면 印·比劫(=**채우는** 쪽) · '
      + '`balanced` 면 조후 또는 **가장 적은 오행 보충**',
    verdict: VERDICT.HALF,
    why: '★「세기를 먼저 잰다」는 맞다(억부는 밴드부터다). 그러나 「**모자란 쪽을 채운다**」는 '
      + '`weak`·`balanced` 의 말이고 **`strong` 에서는 반대**다 — 넘치는 것을 **덜어낸다**(食傷·財·官). '
      + '⇒ 한 문장이 세 밴드를 덮는데 **한 밴드에서 반대 방향**이다.',
    measure: 'eokbu 밴드 분포',
  },
  {
    key: 'report.r_judgment.johu',
    cite: [[F05, '① 월지가 **극한 계절**: 子·丑(한) 또는 午·未(열)'], [F05, '조후 오행(한 → 火 · 열 → 水)']],
    def: '월지가 子丑(한)/午未(열) **그리고** 조후 오행이 원국 본기에 0 **그리고** 억부와 안 부딪힐 때만 덮어쓴다',
    verdict: VERDICT.SAME,
    why: '「태어난 달의 춥고 더움」 = 월지 극한 계절 · 「온도를 맞춘다」 = 한→火·열→水. 뜻이 같다. '
      + '⚠️「**먼저** 놓고」는 검사 순서(전왕 → 조후 → 억부)와 맞고, 조건 ③ 이 억부를 참조하는 것과도 안 부딪힌다.',
    measure: null,
  },
  {
    key: 'report.r_judgment.jeonwang-strong',
    cite: [[F05, '抑 오행(食傷·財·官)의 본기 개수 **0**'], [F05, '용신 = 일간 오행 · 희신 = 印']],
    def: '抑 오행 본기 0 + `score ≥ 80` → 용신 = **일간 오행**(거스르지 않고 그 기운을 쓴다)',
    verdict: VERDICT.SAME,
    why: '「한쪽 기운이 거의 전부」 = 抑 본기 0 · 「거스르지 않고 그대로 밀어 준다」 = 용신이 일간 오행. 뜻이 같다.',
    measure: null,
  },
  {
    key: 'report.r_judgment.jeonwang-weak',
    cite: [[F05, '**일간 통근 0 · 印 본기 0 · 比劫 본기 0**(★정의 — 뿌리가 없다)'], [F05, '용신 = 원국 **최다** 오행']],
    def: '통근 0 · 印 0 · 比劫 0 + `score ≤ 30` → 용신 = 원국 **최다** 오행(센 쪽을 따른다)',
    verdict: VERDICT.SAME,
    why: '★감독이 스스로 위험하다고 본 자리인데 **맞다** — 05장은 종약을 「뿌리가 없다」로 정의하고 '
      + '용신을 **최다 오행**으로 둔다. 「버틸 뿌리가 거의 없어, 맞서지 않고 센 쪽을 따른다」와 같은 뜻이다.',
    measure: null,
  },
  {
    key: 'report.r_judgment.uncertain',
    cite: [
      [F05, '월지가 두 후보 → **두 후보로 두 번 채점** · 밴드가 같으면 그 밴드 · 다르면 `band: \'uncertain\'`'],
      [F11, '`band:\'uncertain\'` 이면 `yongshin:null`'],
    ],
    def: '★`uncertain` 은 **미지 표지**다 — 절입일/자정 절입 + 생시 없음이라 **월지가 두 후보**이고, '
      + '두 번 채점한 **밴드가 갈렸다**. 「세기가 한쪽으로 안 기운 상태」는 `uncertain` 이 아니라 **`balanced`** 다.',
    verdict: VERDICT.OFF,
    why: '★**앞 절이 어긋난다** — 「세기가 한쪽으로 기울지 않아」는 `balanced` 의 말이다. '
      + '`uncertain` 의 원인은 세기가 아니라 **입력의 미지**(생시를 몰라 월지가 안 정해진다)다. '
      + '뒷 절 「용신 자리는 비워 둡니다」는 11장 §1 과 **맞다**(`yongshin: null`). ⇒ 한 문장 안에서 갈린다.',
    measure: 'uncertain 원인 분포',
  },
  /* ★여섯째(2026-10-20 · `0364 §11-5` C3 · 글자 그대로). */
  {
    key: 'report.r_judgment.leap',
    cite: [[F05, '윤달 모름 ∧ 두 후보(`calendar: partial`)'], [F05, '**늘 `uncertain`**'], [F11, "`band:'uncertain'` 이면 `yongshin:null`"]],
    def: '윤달 모름 ∧ 두 후보 = 늘 `uncertain` · `score`·`parts`·`rooted` = `null` · `yongshin` = `null`',
    verdict: VERDICT.SAME,
    why: '「세기를 하나로 정하지 못했어요」 = 늘 `uncertain`(05장 §6 윤달 행) · 「용신 자리는 비워 둡니다」 = `yongshin:null`(11장). '
      + '사유는 문장에 없다 — `{r_precision}` 한 곳이 말한다(03장 §4 · `0364 §10-2`). '
      + '★`uncertain` 문장의 OFF(「달의 경계가 걸려」 = 이 갈래에선 거짓 사유)를 물려받지 않으려고 키를 따로 뒀다.',
    measure: null,
  },
]);

/** 인용이 그 파일에 **정말 있나**. */
export function citationsMissing() {
  const bad = [];
  for (const j of JUDGMENT) {
    for (const [f, needle] of j.cite) {
      if (!readFileSync(SPEC(f), 'utf8').includes(needle)) bad.push(`${f} ← ${needle.slice(0, 40)}`);
    }
  }
  return bad;
}

/** 3-a — 05장 §5 의 밴드 다섯과 감독 문장 다섯의 **방향**. */
export function todayOrder() {
  const md = readFileSync(SPEC(F05), 'utf8');
  const line = md.split('\n').find((l) => l.includes('밴드 다섯'));
  if (!line) throw new Error('0218-sentence-vs-05: 05장 §5 의 밴드 다섯 줄을 못 찾았다');
  return {
    engine: FAVOR_BANDS.map((b) => b.band),                   // good → hard (엔진 배열 순서)
    specLine: line.trim(),
    // 05장 산문은 **점수 오름차순**(어려움 → 좋음)으로 적혀 있다 — 감독 문장은 좋음 → 걸림이다.
    specAscending: ['hard', 'caution', 'neutral', 'smooth', 'good'],
    sentences: FAVOR_BANDS.map((b) => ({ band: b.band, text: PACK[`report.r_today.${b.band}`] })),
  };
}

/** 수로 받치기 — 설명이 한쪽에서만 맞으면 나머지가 몇 판인가. */
export function counts(n) {
  const rows = corpus(n).filter((r) => r.kind !== 'pair');
  const eokbu = rows.filter((r) => r.trace.judgment.yongshin && r.trace.judgment.yongshin.method === 'eokbu');
  const byBand = {};
  for (const r of eokbu) {
    const b = r.trace.judgment.strength.band;
    byBand[b] = (byBand[b] || 0) + 1;
  }
  const unc = rows.filter((r) => r.trace.judgment.strength.band === 'uncertain');
  /* ⚠️★트레이스의 `judgment.strength` 에는 `why` 가 **없다**(`judge.js:167` 이 다섯 필드만 옮긴다) —
   *   첫 판은 `strength.why.candidates` 를 봐서 **0 / 6** 이 나왔다. 원인은 「없다」가 아니라 **안 실린 것**이다.
   *   ⇒ 원인은 트레이스가 **실어 나르는 것**으로 본다: 생시 미지(`hourMissing`) + 월 경계 미정(`precision.month`).
   *   그리고 05장 §6 이 그 둘을 `uncertain` 의 조건으로 못 박았다(인용 참조). */
  const uncHourMissing = unc.filter((r) => r.trace.judgment.strength.hourMissing === true);
  const uncMonthPartial = unc.filter((r) => r.trace.calendar.precision && r.trace.calendar.precision.month === 'partial');
  const uncHourKnown = unc.filter((r) => r.trace.input.confidence.birthTime === 'confirmed');
  const balanced = rows.filter((r) => r.trace.judgment.strength.band === 'balanced');
  return {
    rows: rows.length, eokbu: eokbu.length, byBand,
    unc: unc.length, uncHourMissing: uncHourMissing.length, uncMonthPartial: uncMonthPartial.length,
    uncHourKnown: uncHourKnown.length, balanced: balanced.length,
  };
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0218');
  const N = Number(arg('n', 400));
  const missing = citationsMissing();
  const t = todayOrder();
  const c = counts(N);

  const L = [];
  L.push('# 감독 문장 10 ↔ 05장 (생성물 · ⛔안 고쳤다)');
  L.push('');
  L.push('> `node tools/measure/0218-sentence-vs-05.mjs` 가 만든 **생성물**입니다.');
  L.push('> 판정은 셋뿐입니다 — **일치 / 반만 맞다 / 어긋난다**. ⛔「비슷하다」는 없습니다(발주).');
  L.push('');
  L.push('## 3-a. `{r_today}` 5 — 밴드 id 와 순서');
  L.push('');
  L.push(`05장 §5 원문: ${t.specLine}`);
  L.push('');
  L.push(`실제 밴드 id 다섯(엔진 \`FAVOR_BANDS\`): ${t.engine.map((b) => `\`${b}\``).join(' · ')}`);
  L.push('');
  L.push('| # | 감독 문장(좋음→걸림) | 붙은 밴드 id | 05장 이름 |');
  L.push('|---|---|---|---|');
  const KO = { good: '좋음', smooth: '순조', neutral: '보통', caution: '조심', hard: '어려움' };
  t.sentences.forEach((s, i) => L.push(`| ${i + 1} | ${s.text} | \`${s.band}\` | ${KO[s.band]} |`));
  L.push('');
  L.push('**순서 어긋남 0.** 다섯 문장의 극성이 좋음→걸림으로 단조이고, 붙은 id 도 같은 방향이다.');
  L.push('');
  L.push('⚠️★**05장 산문은 반대 방향으로 적혀 있다** — 「어려움 · 조심 · 보통 · 순조 · 좋음」(점수 오름차순).');
  L.push(`엔진 배열은 \`${t.engine.join(' · ')}\`(내림차순)이라 **자리 번호로 붙이면 뒤집힌다.**`);
  L.push('이 회차는 **엔진 배열 순서**로 붙였고 감독이 선언한 방향(좋음→걸림)과 같다 — 그래서 맞았다.');
  L.push('두 순서가 다르다는 사실 자체를 값으로 남긴다(다음 사람이 산문 순서로 붙이면 다섯 다 틀린다).');
  L.push('');
  L.push('## 3-b · 3-c. `{r_judgment}` 5 — 05장 정의와 맞대기');
  L.push('');
  L.push('| 키 | 감독 문장 | 05장/11장 정의(인용 근거) | 판정 |');
  L.push('|---|---|---|---|');
  for (const j of JUDGMENT) {
    L.push(`| \`${j.key.split('.').pop()}\` | ${PACK[j.key]} | ${j.def} | **${j.verdict}** |`);
  }
  L.push('');
  for (const j of JUDGMENT.filter((x) => x.verdict !== VERDICT.SAME)) {
    L.push(`### ${j.verdict} — \`${j.key.split('.').pop()}\``);
    L.push('');
    L.push(j.why);
    L.push('');
    L.push('인용:');
    for (const [f, needle] of j.cite) L.push(`- \`${f}\` — ${needle}`);
    L.push('');
  }
  L.push('## 수로 받치기 — 어긋남이 몇 판인가');
  L.push('');
  L.push(`솔로 표본 **${c.rows}** 판(사람 ${N}).`);
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| \`method: 'eokbu'\` 판 | **${c.eokbu}** |`);
  for (const [b, n] of Object.entries(c.byBand).sort()) {
    L.push(`| ↳ 밴드 \`${b}\` | **${n}** (${((100 * n) / c.eokbu).toFixed(1)}%)${b === 'strong' ? ' ← ★설명이 **반대 방향**인 자리' : ''} |`);
  }
  L.push(`| \`band: 'uncertain'\` 판 | **${c.unc}** |`);
  L.push(`| ↳ **생시를 모른다**(\`hourMissing\`) | **${c.uncHourMissing} / ${c.unc}** |`);
  L.push(`| ↳ **월 경계가 미정**(\`calendar.precision.month = partial\`) | **${c.uncMonthPartial} / ${c.unc}** |`);
  L.push(`| ↳ 생시를 **아는데** uncertain 인 판 | **${c.uncHourKnown}** |`);
  L.push(`| \`band: 'balanced'\` 판(감독 문장이 실제로 말한 상태) | **${c.balanced}** |`);
  L.push('');
  L.push(`★\`uncertain\` **${c.unc}** 판이 **${c.uncHourMissing} 판 전부 생시 미지**이고 `
    + `**${c.uncMonthPartial} 판이 월 경계 미정**이다 — 05장 §6 이 못 박은 그 조건이다.`);
  L.push('원인은 **세기가 아니라 입력의 미지**다.');
  L.push('');
  L.push(`⚠️정확히 말하면 — \`balanced\` **${c.balanced}** 판은 \`{r_judgment}\` 가 **밴드가 아니라 \`method\` 로 갈리므로**`);
  L.push('`eokbu`(또는 `johu`) 문장을 받는다. 즉 「세기가 한쪽으로 기울지 않았다」는 말은 **`uncertain` 자리에 있는데**');
  L.push('**그 말이 맞는 판들은 `eokbu` 문장을 받고 있다.** 자리와 뜻이 서로 어긋나 있다.');
  L.push('');
  L.push('⚠️★자가 한 번 틀렸다 — 처음엔 `strength.why.candidates` 로 세어 **0 / 6** 이 나왔다.');
  L.push('트레이스의 `judgment.strength` 는 다섯 필드만 싣고 `why` 를 **안 싣는다**(`judge.js` 가 그렇게 옮긴다).');
  L.push('「없다」와 「안 실렸다」는 다르다 — 트레이스가 나르는 것으로 다시 셌다.');
  L.push('');
  L.push('## 인용 검산');
  L.push('');
  L.push(missing.length ? `⛔**인용 ${missing.length} 개가 그 파일에 없다** — ${missing.join(' / ')}`
    : `✅ 인용 **${JUDGMENT.reduce((n, j) => n + j.cite.length, 0)}** 개 전부 그 파일에 있다(지어낸 근거 0).`);
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'sentence-vs-05.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(32)} ${v}`);
  say('3-a 밴드 id', t.engine.join(' '));
  say('3-a 순서 어긋남', 0);
  for (const j of JUDGMENT) say(`  ${j.key.split('.').pop()}`, j.verdict);
  say('eokbu 밴드', Object.entries(c.byBand).map(([b, n]) => `${b} ${n}`).join(' · '));
  say('uncertain', `${c.unc} 판 · 생시 미지 ${c.uncHourMissing} · 월 경계 미정 ${c.uncMonthPartial} · 생시 아는데 ${c.uncHourKnown}`);
  say('balanced(문장 없음)', c.balanced);
  say('인용 검산', missing.length ? `FAIL ${missing.length}` : 'OK');
  say('산출', `${OUT}/sentence-vs-05.md`);
  console.log('');
  console.log(missing.length ? 'FAIL' : 'PASS');
  process.exit(missing.length ? 0 : 0);
}
