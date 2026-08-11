/**
 * **salt 모양 레지스트리 + `n`별 인접일 반복률 참조표** (2026-08-11 신설).
 *
 * ★왜 — `hashSeed(prefix + … + date) % n` 은 **인접일 반복률이 `1/n` 이 아니다.**
 *   날짜가 salt **끝**일 때만 생기는 구조다(뒤에 문자가 더 붙으면 사라진다).
 *   실측: `<birth>:<date>:lead` = **25.0% = 기대 정확 일치**(대조군 · `engine/lead.js:84`)
 *   ↔ `friend:trait:…:<date>` = **3.6%**(기대 10.0%) · `n=4` 에서는 **53.8%**(기대 25.0%).
 *
 *   그러므로 우리가 쓰는 낮은 반복률은 **설계가 아니라 해시 구조 덕**이다.
 *   **잠글 것은 값(1.9%)이 아니라 그 값의 근거인 _모양_ 이다**(파생값이 아니라 파생의 근거를 테스트한다).
 *
 * ⚠️ **이 모듈이 보는 것과 안 보는 것**:
 *   본다   ① 등재된 자리의 **소스에 salt 리터럴이 그 모양으로 있는가**(문자열 검사)
 *          ② `n` × {날짜 접미 / 비접미} 인접일 반복률 **실측표**(순수 계산)
 *   안 본다 ③ 런타임에 실제로 그 salt 가 들어가는지(조립·분기) ④ 값 분포의 균일성은 별도 열이다
 *          ⑤ 등재 안 한 자리는 **원리적으로 안 본다** — 그래서 `대상 N` 을 항상 찍는다.
 *
 *   node tools/salt-shape.mjs          참조표 + 등재 자리 점검
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { hashSeed } from '../engine/seed.js';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/**
 * 등재 자리 — **손으로 적는다**(소스 데이터). 새 픽을 만들면 여기 같이 등재한다.
 * `suffix: 'date'` = salt 가 날짜로 **끝난다**(낮은 반복률이 그 모양에 의존) ·
 * `'other'` = 날짜 뒤에 문자가 더 붙는다(기대대로 `1/n`).
 */
export const SALT_SITES = [
  { id: 'friend:trait', file: 'web/app.js', needle: "'friend:trait:' + sortedKey + ':' + ctx",
    suffix: 'date', n: 10,
    why: '친목 성향 카드 2픽 — ctx 가 date(또는 roomId)라 **날짜가 끝**이다. 실측 인접일 반복 3.6%(기대 10.0%)' },
  { id: 'today:place2', file: 'web/app.js', needle: "'today:place2:' + self.id + ':' + date",
    suffix: 'date', n: 9,
    why: '오늘 장소 2번째 픽의 step — 실측 6.0%(기대 11.1%)' },
  { id: 'lead:tiebreak', file: 'engine/lead.js', needle: '`${iso(birth)}:${iso(date)}:lead`',
    suffix: 'other', n: 4,
    why: '★**대조군** — 날짜 뒤에 `:lead` 가 붙어 구조가 사라진다. 실측 25.0% = 기대 정확 일치' },
];

/** 인접일 반복률 실측 — 순수(고정 격자 · 난수 0). */
export function adjacentRepeat(n, { suffix = 'date', births = 200, days = 365 } = {}) {
  const list = [];
  const t0 = Date.UTC(2026, 0, 1);
  for (let i = 0; i < days; i += 1) {
    const x = new Date(t0 + i * 86400000);
    const p = (v) => String(v).padStart(2, '0');
    list.push(`${x.getUTCFullYear()}-${p(x.getUTCMonth() + 1)}-${p(x.getUTCDate())}`);
  }
  let same = 0, tot = 0;
  const hist = new Array(n).fill(0);
  for (let b = 0; b < births; b += 1) {
    const key = `p:19${70 + (b % 30)}-01-15:n${b}`;
    let prev = null;
    for (const d of list) {
      const s = suffix === 'date' ? `probe:${key}:${d}` : `probe:${key}:${d}:tail`;
      const v = ((hashSeed(s) % n) + n) % n;
      hist[v] += 1;
      if (prev !== null) { tot += 1; if (v === prev) same += 1; }
      prev = v;
    }
  }
  const avg = hist.reduce((a, c) => a + c, 0) / n;
  const spread = Math.max(...hist.map((h) => Math.abs(h - avg))) / avg;
  return { n, suffix, repeat: same / tot, expected: 1 / n, spread, samples: tot };
}

/** 등재 자리의 **모양**이 소스에 그대로 있는가(문자열 검사 · ③은 안 본다). */
export function checkShapes(root = ROOT, sites = SALT_SITES) {
  const fails = [];
  for (const s of sites) {
    let src;
    try { src = readFileSync(join(root, s.file), 'utf8'); }
    catch { fails.push(`${s.file} 없음 — '${s.id}' 자리 소실`); continue; }
    // ★`includes(needle)` 만 보면 **뒤에 이어붙인 것을 못 잡는다** — 형태 기반 표 ② 접두사 오통과.
    //   실측(2026-08-11): `… + date` → `… + date + ':v2'` 주입이 그대로 통과했다.
    //   salt 는 `hashSeed(…)` 안이라 **닫는 괄호까지** 붙여야 "여기서 끝난다"가 검사된다.
    if (!src.includes(`${s.needle})`)) {
      const loose = src.includes(s.needle);
      fails.push(`${s.file} 에 '${s.id}' salt 모양이 없다 ⟨${s.needle})⟩`
        + (loose ? ' — ★접두는 있는데 **뒤에 무언가 이어붙었다**(그게 이 검사의 요점이다)' : '')
        + ` — ${s.why}`);
    }
  }
  return { sites: sites.length, fails };
}

export const pct = (x) => `${(100 * x).toFixed(1)}%`;

if (isMain(import.meta.url)) {
  const { sites, fails } = checkShapes();
  console.log(`salt 모양 등재 ${sites} 자리 · 위반 ${fails.length}`);
  for (const f of fails) console.log(`  FAIL ${f}`);
  console.log('\n`n` 별 인접일 반복률 — **`1/n` 을 가정하지 마라. 그 `n` 에서 재라.**');
  console.log('  n │ 날짜 접미  │ 비접미(대조) │ 기대 1/n │ 값 분포 편차(접미)');
  for (let n = 2; n <= 12; n += 1) {
    const a = adjacentRepeat(n, { suffix: 'date' });
    const b = adjacentRepeat(n, { suffix: 'other' });
    console.log(` ${String(n).padStart(2)} │ ${pct(a.repeat).padStart(7)}  │ ${pct(b.repeat).padStart(8)}    │ ${pct(a.expected).padStart(6)}  │ ${pct(a.spread).padStart(5)}`);
  }
  console.log('\n※ 값 분포 편차가 작으면 **어떤 값이 더 나오는 편향은 없다** — 인접일 상관만 있다는 뜻이다.');
  console.log('※ 이 표는 등재된 자리만 보지 않는다(순수 계산) — 위 `등재 N 자리` 와 별개 축이다.');
  process.exit(fails.length ? 1 : 0);
}
