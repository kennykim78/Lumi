#!/usr/bin/env node
/**
 * **월주 절기월 교정의 이동 폭 대조기**(지시 `0184` 조건 2 · spec-v2 12장 §4).
 *
 * ★**일회성 스크립트로 두지 않는 이유**(CLAUDE.md 규율): 「바꿔서 아무것도 안 울면 안전한 게 아니라
 *   잣대가 없는 것이다」의 짝은 **「바뀐 것을 수로 낸다」**이고, 그 수는 다음 회차에도 같은 자로
 *   다시 재져야 한다. 대조기가 작업칸에 있으면 다음 사람은 **다른 자**로 재게 된다.
 *
 * 무엇을 재나 — 같은 날짜 집합(1차 픽스처 33,238일)을 **생일**로 넣고 전/후를 나란히 센다:
 *   ① `sajuProfile` 월주(간·지) · 연주 · counts · dominant · lacking 이 바뀐 날 %
 *   ② 사주 카드 문구 픽(`saju:d:`/`saju:l:` 시드 → 실제 콘텐츠 팩 인덱스)이 바뀐 날 %
 *   ③ ★**점수** — 데일리 종합점수와 궁합 점수(월주를 안 타야 한다 ⇒ **0% 여야 한다**)
 *   ④ ★**대조군** — 일주·시주(규칙을 안 건드렸다 ⇒ 0% 여야 한다). 「안 바뀐 축도 같이 잰다」.
 *
 * 실행:
 *   node tools/saju-month-shift.mjs --pre=<dir>      # <dir>/engine/saju.js 를 「전」으로 쓴다
 *   node tools/saju-month-shift.mjs --pre=_workspace/0184/pre   (기본값)
 *   node tools/saju-month-shift.mjs --sample=2000    # 빠르게 볼 때(기본은 전수 33,238)
 *
 * ⛔네트워크 0 · 무작위 0 · 엔진 무접촉(읽기만).
 */
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { sajuProfile as sajuNew } from '../engine/saju.js';
import { hashSeed } from '../engine/seed.js';
import { generateDaily } from '../engine/fortune.js';
import { generatePairwise } from '../engine/relationship.js';
import { relationAxisKeys } from '../engine/relationAxes.js';
import { leadEngine } from '../engine/lead.js';
import { personFromRaw } from '../engine/person.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const argOf = (name, dflt) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : dflt;
};
const PRE_DIR = argOf('pre', '_workspace/0184/pre');
const SAMPLE = Number(argOf('sample', '0'));

const { sajuProfile: sajuOld } = await import(pathToFileURL(resolve(ROOT, PRE_DIR, 'engine/saju.js')).href);

const fx = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-ilju-1940-2030.json'), 'utf8'));
let dates = fx.days.map((d) => d.date);
if (SAMPLE > 0) dates = dates.filter((_, i) => i % Math.ceil(dates.length / SAMPLE) === 0);

/** 사주 카드 문구 픽 — `web/app.js:1052` 와 **같은 식**(시드 · 모듈러 인덱스)을 다시 세운다. */
const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/saju.json'), 'utf8'));
const pick = (kind, birth, el) => {
  const pool = pack[kind === 'd' ? 'dominant' : 'lacking'][el] || [];
  if (!pool.length) return '';
  const seed = hashSeed(`saju:${kind}:${birth}:${el}`);
  return pool[((seed % pool.length) + pool.length) % pool.length];
};

const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const counters = {
  monthPillar: 0, monthStem: 0, monthBranch: 0, yearPillar: 0, dayPillar: 0, hourPillar: 0,
  counts: 0, dominant: 0, lacking: 0, textDom: 0, textLack: 0, textEither: 0,
};
let n = 0;
const firstMoves = [];

for (const date of dates) {
  n++;
  const o = sajuOld(date); const w = sajuNew(date);
  if (!eq(o.pillars.month, w.pillars.month)) counters.monthPillar++;
  if (o.pillars.month[0] !== w.pillars.month[0]) counters.monthStem++;
  if (o.pillars.month[1] !== w.pillars.month[1]) counters.monthBranch++;
  if (!eq(o.pillars.year, w.pillars.year)) counters.yearPillar++;
  if (!eq(o.pillars.day, w.pillars.day)) counters.dayPillar++;
  if (!eq(o.counts, w.counts)) counters.counts++;
  if (o.dominant !== w.dominant) counters.dominant++;
  if (o.lacking !== w.lacking) counters.lacking++;
  // 시주 대조군 — 생시를 하나 고정해 넣는다(五鼠遁은 일간에만 딸리니 안 움직여야 한다).
  const oh = sajuOld(date, 7); const wh = sajuNew(date, 7);
  if (!eq(oh.pillars.hour, wh.pillars.hour)) counters.hourPillar++;
  const dOld = pick('d', date, o.dominant); const dNew = pick('d', date, w.dominant);
  const lOld = pick('l', date, o.lacking); const lNew = pick('l', date, w.lacking);
  if (dOld !== dNew) counters.textDom++;
  if (lOld !== lNew) counters.textLack++;
  if (dOld !== dNew || lOld !== lNew) counters.textEither++;
  if (firstMoves.length < 5 && !eq(o.pillars.month, w.pillars.month)) {
    firstMoves.push(`${date} 월주 [${o.pillars.month}] → [${w.pillars.month}] · 연주 [${o.pillars.year}] → [${w.pillars.year}]`);
  }
}

const pct = (k) => `${counters[k]} / ${n} = **${((counters[k] / n) * 100).toFixed(1)}%**`;
console.log(`★월주 절기월 교정 이동 폭 — 자: 1차 픽스처 날짜 ${n}일을 **생일**로 (전 = ${PRE_DIR})`);
console.log('');
console.log('### 바뀌라고 바꾼 축');
console.log(`   월주(간+지)      ${pct('monthPillar')}`);
console.log(`     · 월지만       ${pct('monthBranch')}`);
console.log(`     · 월간만       ${pct('monthStem')}`);
console.log(`   연주             ${pct('yearPillar')}   (입춘 이전 출생 = 앞 해 간지)`);
console.log(`   counts(오행 분포) ${pct('counts')}`);
console.log(`   dominant         ${pct('dominant')}`);
console.log(`   lacking          ${pct('lacking')}`);
console.log('');
console.log('### 표시 계층 — 사주 카드 문구 픽(실제 ko 팩 인덱스)');
console.log(`   강한 오행 문구    ${pct('textDom')}`);
console.log(`   약한 오행 문구    ${pct('textLack')}`);
console.log(`   둘 중 하나라도    ${pct('textEither')}`);
console.log('');
console.log('### ★대조군 — 규칙을 안 건드린 축(0% 여야 한다)');
console.log(`   일주             ${pct('dayPillar')}`);
console.log(`   시주(생시 07시)   ${pct('hourPillar')}`);
console.log('');
console.log('   표본(첫 다섯):');
for (const s of firstMoves) console.log(`   · ${s}`);

/* ── ③ 점수 — 월주를 안 타야 한다 ────────────────────────────────────────
 * ⚠️★여기서 「전」을 부를 수 없다: `generateDaily`/`generatePairwise` 는 **현행 엔진**을 import 한다.
 *   전 코드를 부르려면 워크트리가 필요하다(12장 §5). ⇒ 이 도구는 **의존을 재는 것**으로 대신한다:
 *   같은 날짜에 대해 점수가 `sajuProfile` 을 경유하는지 = 월주가 바뀐 날들의 점수 분포가
 *   `golden-pre-0184` 워크트리 값과 같은지는 `--pre-scores=<json>` 로 받아 비교한다. */
const scoreDates = dates.filter((_, i) => i % Math.ceil(dates.length / 300) === 0).slice(0, 300);
const scores = scoreDates.map((date) => {
  /* ⚠️★첫 판은 `daily.score` 를 읽었다 — 그 이름의 필드는 **없다**(`scores.overall` 이다).
   *   JSON 은 `undefined` 를 조용히 버려서 덤프에 `daily` 칸이 아예 안 실렸고,
   *   그대로 뒀으면 「점수 이동 0%」가 **안 잰 것**을 뜻했을 것이다(0 과 미측정의 혼동). */
  const daily = generateDaily({ id: `p:${date}:x`, birth: date }, '2026-08-05', null, []);
  const a = personFromRaw({ id: `p:${date}:a`, birth: date, nickname: 'a' });
  const b = personFromRaw({ id: 'p:1990-05-05:b', birth: '1990-05-05', nickname: 'b' });
  const pair = generatePairwise(a, b, '2026-08-05', null);
  /* ★`relationAxes` 는 `sajuProfile` 을 **소비한다**(R3 사주 축 · relationAxes.js:94) ⇒
   *   점수가 0% 라고 「궁합 화면이 안 움직였다」가 아니다. 그 축의 키를 같이 덤프해 가른다. */
  const axes = relationAxisKeys(a, b, '2026-08-05').map((x) => `${x.axis}=${x.key}`).join(',');
  /* `lead.js:69` 의 `elementStrong` 규칙이 `sajuProfile(b).dominant` 를 본다 ⇒ 리드 배지도 움직인다. */
  /* ⚠️★첫 판은 이 값을 **객체 그대로** 담고 `!==` 로 비교했다 — 객체는 늘 다르니
   *   「리드 100% 이동」이라는 **가짜 100**이 나왔다. 문자열로 눌러 담는다. */
  const l = leadEngine(date, '2026-08-05');
  const lead = `${l.engine}:${l.rule || '-'}`;
  return { date, daily: daily.scores.overall, work: daily.scores.work, pair: pair.score, band: pair.band, axes, lead };
});
const preScorePath = argOf('pre-scores', '');
if (preScorePath) {
  const prev = JSON.parse(readFileSync(resolve(ROOT, preScorePath), 'utf8'));
  const missing = prev.filter((p) => p.daily === undefined || p.pair === undefined || p.band === undefined || p.axes === undefined).length;
  if (missing) throw new Error(`pre-scores 에 빈 칸 ${missing}개 — 0% 가 「안 움직였다」가 아니라 「안 쟀다」가 된다`);
  const moved = scores.filter((s, i) => prev[i].daily !== s.daily || prev[i].work !== s.work
    || prev[i].pair !== s.pair || prev[i].band !== s.band);
  const axesMoved = scores.filter((s, i) => prev[i].axes !== s.axes);
  console.log('');
  console.log(`### ③ 점수 — 전/후 대조 (표본 ${scores.length}일 · 전 = ${preScorePath})`);
  console.log(`   데일리 종합·업무 + 궁합 점수·밴드가 바뀐 날 **${moved.length} / ${scores.length} = ${((moved.length / scores.length) * 100).toFixed(1)}%**`);
  if (moved.length) console.log(`   ⚠️★0 이 아니다 — 표본: ${moved.slice(0, 5).map((m) => m.date).join(' · ')}`);
  console.log(`   ★그런데 궁합 **5축 키**(R3 사주 축이 sajuProfile 을 쓴다)는 **${axesMoved.length} / ${scores.length} = ${((axesMoved.length / scores.length) * 100).toFixed(1)}%** 바뀐다`);
  if (axesMoved.length) console.log(`      예: ${axesMoved[0].date} — ${prev[scores.indexOf(axesMoved[0])].axes} → ${axesMoved[0].axes}`);
  const leadMoved = scores.filter((s, i) => prev[i].lead !== s.lead);
  console.log(`   ★리드 엔진 선택(lead.js elementStrong 규칙이 dominant 를 본다) **${leadMoved.length} / ${scores.length} = ${((leadMoved.length / scores.length) * 100).toFixed(1)}%**`);
  console.log('   ⇒ ★「점수 0%」는 「궁합 화면이 안 움직였다」가 아니다 — 좁은 축 하나의 답이다.');
} else {
  console.log('');
  console.log(`### ③ 점수 — 지금 값을 찍는다(표본 ${scores.length}일). 전과 대조하려면:`);
  console.log('   golden-pre-0184 워크트리에서 `--dump-scores` 로 뽑아 `--pre-scores=` 로 물린다.');
}
if (process.argv.includes('--dump-scores')) {
  process.stdout.write(`\n__SCORES__${JSON.stringify(scores)}\n`);
}
