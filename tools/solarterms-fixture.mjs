#!/usr/bin/env node
/**
 * **파생 픽스처 생성기 — 24절기 1940~2030**(지시 `0184` 조건 1 · spec-v2 02장 §2).
 *
 * ★`tests/fixtures/external/` 이 아니라 **`tests/fixtures/derived/`** 에 쓴다.
 *   `external/` 은 **우리가 고칠 수 없는 값**(KASI)이고, 여기 값은 **우리가 만든 값**이다.
 *   자리를 가르는 이유는 하나다 — ★**우리가 만든 값으로 우리를 검증하면 그건 검증이 아니다.**
 *   이 파일의 자격은 `engine/solarterms.kasi.test.js`(S1)가 준다.
 *
 * ★**생성기를 `_workspace/` 에 두지 않는 이유**: `_workspace/` 는 추적 밖(.gitignore)이라
 *   픽스처 README 의 「생성 명령」이 저장소에 **없는 파일**을 가리키게 된다(0182 가 그 형태였다).
 *   재생성할 수 없는 산출물은 「값 파일이 정본」이 아니라 그냥 **출처 불명의 값**이다.
 *
 * 실행:
 *   node tools/solarterms-fixture.mjs            # 재서 찍기만 한다(파일 안 씀)
 *   node tools/solarterms-fixture.mjs --write    # tests/fixtures/derived/ 에 쓴다
 *   node tools/solarterms-fixture.mjs --risk=3   # 자정 위험 폭을 분 단위로 바꿔 본다(기본 1 = S1 max)
 *
 * ⛔네트워크 0 · 무작위 0 — 같은 코드면 같은 파일이 나온다(sha256 으로 확인된다).
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  solarTermsOfYear, TERM_LONGITUDES, MAJOR_TERM_LONGITUDES, FORMULA_VERSION, COMPUTABLE_YEARS,
} from '../engine/solarterms.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const Y0 = 1940;
const Y1 = 2030;
/** ★자정 위험 폭 = S1 이 잰 **시각 오차 max**(1분). 발주: 「그 수가 조건 2 의 자정 위험 폭이 된다」. */
const RISK_MIN = Number((process.argv.find((a) => a.startsWith('--risk=')) || '--risk=1').slice(7));

const pad = (n, w = 2) => String(n).padStart(w, '0');

export function build() {
  const terms = [];
  for (let y = Y0; y <= Y1; y++) {
    solarTermsOfYear(y).forEach((t, i) => {
      terms.push({
        y,
        i,                                   // 0=소한 … 23=동지(엔진 TERM_LONGITUDES 순서)
        lon: t.longitude,
        major: t.longitude % 30 === 15,      // 달을 여는 절(節)인가
        date: `${t.year}-${pad(t.month)}-${pad(t.day)}`,
        kst: `${pad(t.hour)}${pad(t.minute)}`,
        sec: Math.round(t.second),
      });
    });
  }
  return terms;
}

/** 자정에서 `band` 분 안에 든 절입 — 날짜 규칙이 하루를 잘못 고를 수 있는 자리. */
export function midnightRisk(terms, band) {
  return terms.filter((t) => {
    const min = Number(t.kst.slice(0, 2)) * 60 + Number(t.kst.slice(2)) + t.sec / 60;
    return Math.min(min, 1440 - min) <= band;
  });
}

const terms = build();
const payload = {
  kind: 'derived',
  source: `computed by engine/solarterms.js (${FORMULA_VERSION}) — VSOP87 abridged (Meeus, Astronomical Algorithms 2nd ed.)`,
  generator: 'node tools/solarterms-fixture.mjs --write',
  verifiedAgainst: {
    table: 'tests/fixtures/external/kasi-solarterms-2000-2028.json',
    gate: 'engine/solarterms.kasi.test.js (S1)',
    date: '695/696 (1 documented table defect)',
    timeMaxMinutes: 1,
    exactMinuteMatches: '624/692',
    outsideTableBridges: 'Meeus ch.27 1962 solstice (0.9s) · Meeus ex.25.b 1992 longitude (0.4")',
  },
  computableYears: COMPUTABLE_YEARS,
  range: `${Y0}..${Y1}`,
  count: terms.length,
  fields: 'y · i(0..23) · lon(deg) · major(month-opening term) · date(KST) · kst(HHMM) · sec',
  terms,
};
const body = `${JSON.stringify(payload)}\n`;
const sha = createHash('sha256').update(body).digest('hex');

console.log(`★파생 절기 픽스처 — ${Y0}~${Y1} · ${terms.length}건 (24 x ${Y1 - Y0 + 1} = ${24 * (Y1 - Y0 + 1)})`);
console.log(`   식 ${FORMULA_VERSION} · ${Buffer.byteLength(body, 'utf8')} B · sha256 ${sha}`);
console.log(`   절(節) ${terms.filter((t) => t.major).length}건 / 중기 ${terms.filter((t) => !t.major).length}건`);
console.log('');
for (const band of [RISK_MIN, 3, 5, 15]) {
  const risky = midnightRisk(terms, band);
  const majors = risky.filter((t) => t.major);
  console.log(`★자정 ±${band}분 안의 절입 = **${risky.length}건** / ${terms.length} (그중 절(節) ${majors.length}건 — 월주가 흔들릴 수 있는 자리)`);
  for (const t of risky) console.log(`   · ${t.date} ${t.kst.slice(0, 2)}:${t.kst.slice(2)}:${pad(t.sec)} · 황경 ${t.lon}° · ${t.major ? '절(節) ★월주 경계' : '중기'}`);
}
console.log('');
console.log(`⇒ ★**`
  + `partial 후보표** = 위 목록의 절(節). 자정 ±${RISK_MIN}분(= S1 시각 오차 max)에서는 `
  + `${midnightRisk(terms, RISK_MIN).filter((t) => t.major).length}건.`);

if (process.argv.includes('--write')) {
  const dir = join(ROOT, 'tests/fixtures/derived');
  mkdirSync(dir, { recursive: true });
  const path = join(dir, 'solarterms-1940-2030.json');
  const prev = existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null;
  writeFileSync(path, body, 'utf8');
  console.log(`\n산출 tests/fixtures/derived/solarterms-1940-2030.json${prev ? ` (이전 sha256 ${prev.slice(0, 12)}… ${prev === sha ? '· 같다' : '· ★달라졌다'})` : ''}`);
}
