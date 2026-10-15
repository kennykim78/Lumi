#!/usr/bin/env node
/**
 * **음력 표 생성기 — KASI 원표 → `locale/kr/lunarTable.js`**(지시 `0360` L2 · 설계 `_workspace/0360/L1/design.md` ⓑ).
 *
 * ★왜 생성물인가 — 원표(`tests/fixtures/external/kasi-lunar-1940-2030.json` · 5.2 MB · 33,238 일)는
 *   브라우저에 실을 수 없다. 음력 해마다 「달 길이 비트 + 윤달 자리」만 남기면 날 단위로 같은 답을 낸다.
 *   그 「같은 답」은 이 파일이 아니라 `engine/lunar.test.js` 가 원표를 **직접** 읽어 33,238 일 전수로 잰다.
 *
 * ★층(불변 #1): 표는 **한국 음력**(KASI · KST)이다 → `locale/kr/` 에 둔다. 엔진(`engine/lunar.js`)은
 *   표를 **인자로** 받고 어느 나라 표도 import 하지 않는다. VN 표는 따로 만든다(KST ↔ UTC+7 하루 갈림 미확인).
 *
 * 꼴(생성물에 그대로 적힌다):
 *   years[i] = 음력 해 `firstYear + i` · 정수 하나 = 달 길이 비트(0..12) | 윤달 자리 << 13.
 *     비트 k = 그 해 **달 순서상 k 번째 달**(평달 1..12 · 윤달 N 은 평달 N 바로 뒤)이 30 일이면 1 · 29 일이면 0.
 *     첫 해(1939)는 원표가 11월부터라 그 달부터 센다(`first.m`).
 *   first / last = 원표 첫날 · 끝날(음력 좌표 + 양력) — 경계는 **날 단위**로 막는다.
 *     끝 달(2030-12)은 원표가 7 일에서 끝나 길이를 모른다 → 그 비트는 0 이고 **뜻이 없다**(엔진이 끝날로 막는다).
 *
 * ⚠️읽기 함정: `lunMonth`·`lunDay` 가 타입 혼재다(한 자리 = 0 채운 문자열 "06" · 두 자리 = 숫자 10).
 *   ⇒ 전부 `Number()` 로 정규화하고, 정수가 아니면 **던진다**(모르면 터진다).
 *
 * ⚠️**이 생성기가 못 보는 것 / 안 보는 것:**
 *   · 원표가 KASI 와 같은지(그건 `tools/kasi-lunar-fetch.mjs --verify` 몫) · 원표 밖(1939-11-22 이전 · 2030-12-07 뒤).
 *   · 압축이 **답을 보존하는지** — 여기서 재지 않는다. `engine/lunar.test.js` 의 전수 동치가 잰다(도구가 자기 출력을 채점하지 않는다).
 *   · 「1939 = 표 밖」 같은 화면 정책(0360 §9 Q-2)은 표가 아니라 호출자 몫이다 — 표는 원표가 주는 날을 전부 담는다.
 *
 * 실행:
 *   node tools/lunar-table-gen.mjs            # --check(기본) · 디스크 == 생성 결과면 exit 0, 아니면 1
 *   node tools/lunar-table-gen.mjs --write    # 생성물을 다시 쓴다(손 편집 0)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SOURCE = join(ROOT, 'tests/fixtures/external/kasi-lunar-1940-2030.json');
export const OUT = join(ROOT, 'locale/kr/lunarTable.js');
export const SOURCE_REL = 'tests/fixtures/external/kasi-lunar-1940-2030.json';

const LEAP_LABEL = Object.freeze({ '평': false, '윤': true });

function int(v, what, row) {
  const n = Number(v);
  if (!Number.isInteger(n)) throw new Error(`정수 아님 ${what}=${JSON.stringify(v)} @ ${row.date}`);
  return n;
}

function dayNum(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

/** 원표(JSON 객체) → 생성물 문자열. 순수(파일을 안 읽는다). */
export function generate(fx) {
  if (!fx || !Array.isArray(fx.days)) throw new Error('원표 꼴 아님 — days 배열 없음');
  if (fx.count !== fx.days.length) throw new Error(`count ${fx.count} ≠ days ${fx.days.length}`);

  /* 1) 정규화 + 양력 연속 확인 */
  const rows = fx.days.map((r) => {
    if (!(r.lunLeapmonth in LEAP_LABEL)) throw new Error(`윤달 표지 모름 ${JSON.stringify(r.lunLeapmonth)} @ ${r.date}`);
    return { date: r.date, y: int(r.lunYear, 'lunYear', r), m: int(r.lunMonth, 'lunMonth', r), d: int(r.lunDay, 'lunDay', r), leap: LEAP_LABEL[r.lunLeapmonth] };
  });
  for (let i = 1; i < rows.length; i++) {
    if (dayNum(rows[i].date) !== dayNum(rows[i - 1].date) + 1) throw new Error(`양력 불연속 ${rows[i - 1].date} → ${rows[i].date}`);
  }

  /* 2) 달 묶음 */
  const groups = [];
  for (const r of rows) {
    const g = groups[groups.length - 1];
    if (g && g.y === r.y && g.m === r.m && g.leap === r.leap) {
      if (r.d !== g.to + 1) throw new Error(`음력 날 불연속 ${r.y}-${r.m}${r.leap ? 'L' : ''} ${g.to} → ${r.d} @ ${r.date}`);
      g.to = r.d;
    } else {
      groups.push({ y: r.y, m: r.m, leap: r.leap, from: r.d, to: r.d });
    }
  }
  const first = groups[0];
  const last = groups[groups.length - 1];
  for (const g of groups) {
    if (g !== first && g.from !== 1) throw new Error(`달 첫날이 1 아님 ${g.y}-${g.m}${g.leap ? 'L' : ''} from ${g.from}`);
    if (g !== last && g.to !== 29 && g.to !== 30) throw new Error(`달 길이 ${g.to} @ ${g.y}-${g.m}${g.leap ? 'L' : ''}`);
  }

  /* 3) 해마다 달 순서 확인 + 비트 */
  const firstYear = first.y;
  const lastYear = last.y;
  const years = [];
  for (let y = firstYear; y <= lastYear; y++) {
    const gs = groups.filter((g) => g.y === y);
    const leapGs = gs.filter((g) => g.leap);
    if (leapGs.length > 1) throw new Error(`윤달 둘 @ ${y}`);
    const leapM = leapGs.length ? leapGs[0].m : 0;
    /* 기대 순서: (첫 해는 first.m 부터) 1..12 · 윤달 N 은 N 뒤 */
    const startM = y === firstYear ? first.m : 1;
    const expect = [];
    for (let m = startM; m <= 12; m++) {
      expect.push(`${m}`);
      if (m === leapM) expect.push(`${m}L`);
    }
    const got = gs.map((g) => `${g.m}${g.leap ? 'L' : ''}`);
    const exp = y === lastYear ? expect.slice(0, got.length) : expect;
    if (got.join(',') !== exp.join(',')) throw new Error(`달 순서 @ ${y}: ${got.join(',')} ≠ ${exp.join(',')}`);
    let bits = 0;
    gs.forEach((g, k) => { if (g !== last && g.to === 30) bits |= 1 << k; });
    years.push(bits | (leapM << 13));
  }
  if (rows[0].date !== '1940-01-01' || rows[rows.length - 1].date !== '2030-12-31') {
    throw new Error(`원표 범위가 다르다 ${rows[0].date}..${rows[rows.length - 1].date}`);
  }

  const lines = [];
  lines.push('/**');
  lines.push(' * GENERATED FILE - hand edits 0. Regenerate: node tools/lunar-table-gen.mjs --write');
  lines.push(` * Source: ${SOURCE_REL} (${fx.source} · ${fx.count} days)`);
  lines.push(' * Locked by tools/lunar-table-gen.test.mjs (disk === generate(source)).');
  lines.push(' * years[i] = lunar year firstYear+i : bit k = k-th month of that year in order is 30 days');
  lines.push(' *   (leap month N follows month N), bits 13.. = leap month number (0 = none).');
  lines.push(' * first/last = first and last day of the source (day-granular bounds). The bit of the');
  lines.push(' *   month holding `last` carries no meaning (the source ends inside it).');
  lines.push(' */');
  lines.push('export const LUNAR_TABLE = Object.freeze({');
  lines.push('  v: 1,');
  lines.push(`  source: ${JSON.stringify(fx.source)},`);
  lines.push(`  first: Object.freeze({ y: ${first.y}, m: ${first.m}, d: ${first.from}, leap: ${first.leap}, solar: ${JSON.stringify(rows[0].date)} }),`);
  lines.push(`  last: Object.freeze({ y: ${last.y}, m: ${last.m}, d: ${last.to}, leap: ${last.leap}, solar: ${JSON.stringify(rows[rows.length - 1].date)} }),`);
  lines.push(`  firstYear: ${firstYear},`);
  const chunks = [];
  for (let i = 0; i < years.length; i += 10) chunks.push('    ' + years.slice(i, i + 10).join(', ') + ',');
  lines.push('  years: Object.freeze([');
  lines.push(...chunks);
  lines.push('  ]),');
  lines.push('});');
  lines.push('');
  return lines.join('\n');
}

export function readSource() {
  return JSON.parse(readFileSync(SOURCE, 'utf8'));
}

if (isMain(import.meta.url)) {
  const out = generate(readSource());
  if (process.argv.includes('--write')) {
    writeFileSync(OUT, out);
    console.log(`wrote ${OUT} · ${Buffer.byteLength(out)} B`);
  } else {
    let disk = null;
    try { disk = readFileSync(OUT, 'utf8'); } catch { /* 없음 */ }
    const same = disk === out;
    console.log(`check ${same ? 'SAME' : 'DIFF'} · 생성 ${Buffer.byteLength(out)} B · 디스크 ${disk == null ? '없음' : Buffer.byteLength(disk) + ' B'}`);
    process.exit(same ? 0 : 1);
  }
}
