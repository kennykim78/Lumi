#!/usr/bin/env node
/**
 * **1차 픽스처 수집기 — KASI 음양력 1940~2030(음력 필드 포함)**(지시 `0184` 조건 3).
 *
 * ⛔★**키를 어디에도 적지 않는다** — 로그·산출·커밋·보고서·에러 전부.
 *   `process.env.KASI_KEY` 로만 읽고 **없으면 exit 2**(빈 키로 안 부른다). URL 의 키 자리는 `***`.
 *
 * ★**왜 `_workspace/` 가 아니라 `tools/` 인가**: `_workspace/` 는 추적 밖(.gitignore)이라
 *   픽스처 README 의 「생성 명령」이 저장소에 **없는 파일**을 가리키게 된다(0176·0182 가 그 형태였다).
 *   12장 §2 는 「값 파일이 정본이고 재생성은 사람이 가끔 한다」고 정했다 —
 *   **사람이 가끔 할 수 있으려면 그 명령이 저장소에 있어야 한다.**
 *
 * 실행:
 *   node tools/kasi-lunar-fetch.mjs                      # dry-run(기본) — 부르지 않는다
 *   node --env-file=.env.local tools/kasi-lunar-fetch.mjs --fetch
 *   node tools/kasi-lunar-fetch.mjs --verify             # 네트워크 0 — 만들어진 파일을 검산만
 *
 * ⚠️CI 에서 못 돈다. 그것이 규약이다(12장 §2) — 테스트는 값 파일을 **읽기만** 한다.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'tests/fixtures/external/kasi-lunar-1940-2030.json');
const OLD = join(ROOT, 'tests/fixtures/external/kasi-ilju-1940-2030.json');
const Y0 = 1940; const Y1 = 2030;
const BASE = 'https://apis.data.go.kr/B090041/openapi/service/LrsrCldInfoService/getLunCalInfo';
/** 개발계정 상한(회/일). 지금까지 누계는 회차 보고에 적는다. */
const DAILY_CAP = 10000;
const PRIOR_CALLS = 740;   // 0176 420 + 0182 320 (probe 4 · 커버리지 7 · 경계 11 · 절기 29+29 · 일주 672 중 회차 합계 · 0183 보고)

const mask = (u) => String(u).replace(/serviceKey=[^&]*/, 'serviceKey=***');
const q = (o) => Object.entries(o).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
const pad = (n) => String(n).padStart(2, '0');
const months = () => { const a = []; for (let y = Y0; y <= Y1; y++) for (let m = 1; m <= 12; m++) a.push([y, m]); return a; };
const daysIn = () => { let n = 0; for (let y = Y0; y <= Y1; y++) for (let m = 1; m <= 12; m++) n += new Date(Date.UTC(y, m, 0)).getUTCDate(); return n; };

const STEM_HANJA = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const BRANCH_HANJA = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const STEM_KO = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
const BRANCH_KO = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];

/** `병자(丙子)` → {stem, branch}. 못 읽으면 null — 조용한 추측 금지. */
export function parseGanji(s) {
  if (!s) return null;
  const t = String(s);
  const st = STEM_HANJA.findIndex((c) => t.includes(c));
  const br = BRANCH_HANJA.findIndex((c) => t.includes(c));
  if (st >= 0 && br >= 0) return { stem: st, branch: br };
  const sk = STEM_KO.findIndex((c) => t.startsWith(c));
  const bk = BRANCH_KO.findIndex((c) => t.slice(1).startsWith(c));
  return sk >= 0 && bk >= 0 ? { stem: sk, branch: bk } : null;
}

/* ── dry-run ───────────────────────────────────────────────────────────── */
if (!process.argv.includes('--fetch') && !process.argv.includes('--verify')) {
  const mm = months().length;
  console.log('★--dry-run — **부르지 않는다.** 무엇을 몇 번 부를 것인가만 찍는다.');
  console.log(`   범위 ${Y0}-01-01 .. ${Y1}-12-31 · ${daysIn()}일 · 월 단위 **${mm}회** (${((mm / DAILY_CAP) * 100).toFixed(1)}% of ${DAILY_CAP.toLocaleString()})`);
  console.log(`   누계 예상 ${PRIOR_CALLS} + ${mm} = **${PRIOR_CALLS + mm}회 (${(((PRIOR_CALLS + mm) / DAILY_CAP) * 100).toFixed(1)}%)**`);
  console.log('   ⚠️★이번엔 **전 구간을 다시 받는다** — 옛 파일에 `lunYear/lunMonth/lunDay/lunLeapmonth` 가 없어서');
  console.log('     옛 구간 378일이 윤달인지 **추론**으로만 말할 수 있었다(0183 §4-1). 관측으로 올린다.');
  console.log(`   더 담는 필드: lunYear · lunMonth · lunDay · lunLeapmonth (일진·세차·월건은 **그대로**)`);
  console.log(`   URL 형태(키 가림): ${mask(`${BASE}?${q({ serviceKey: 'KEY', solYear: 1940, solMonth: '01', numOfRows: 40, _type: 'json' })}`)}`);
  console.log(`   산출 ${OUT.replace(ROOT, '').replace(/\\/g, '/')}`);
  process.exit(0);
}

/* ── verify(네트워크 0) ────────────────────────────────────────────────── */
function verify() {
  const fx = JSON.parse(readFileSync(OUT, 'utf8'));
  const old = JSON.parse(readFileSync(OLD, 'utf8'));
  const oldBy = new Map(old.days.map((d) => [d.date, d]));
  console.log(`★검산 — ${OUT.replace(ROOT, '').replace(/\\/g, '/')} · ${fx.count}일`);

  // ① 옛 파일과 일진·세차·월건이 바이트 동일인가(K5 계열)
  let same = 0; let diff = 0; const diffs = [];
  for (const d of fx.days) {
    const o = oldBy.get(d.date);
    if (!o) continue;
    if (o.stem === d.stem && o.branch === d.branch && o.secha === d.secha && o.wolgeon === d.wolgeon) same++;
    else { diff++; if (diffs.length < 5) diffs.push(`${d.date} old[${o.stem},${o.branch},${o.secha},${o.wolgeon}] new[${d.stem},${d.branch},${d.secha},${d.wolgeon}]`); }
  }
  console.log(`   ① 옛 33,238일과 일진·세차·월건 일치 **${same} / ${same + diff}**${diff ? ` ⚠️불일치 ${diff}: ${diffs.join(' · ')}` : ' ★전건 동일'}`);

  // ② 빈 월건 ↔ 윤달 자카드 — ★옛 구간 378 이 추론에서 관측으로 올라가는 자리
  const empty = new Set(fx.days.filter((d) => !d.wolgeon).map((d) => d.date));
  const leap = new Set(fx.days.filter((d) => String(d.lunLeapmonth).trim() === '윤').map((d) => d.date));
  const inter = [...empty].filter((x) => leap.has(x)).length;
  const uni = new Set([...empty, ...leap]).size;
  console.log(`   ② 빈 월건 **${empty.size}** ↔ 윤달 **${leap.size}** · 교집합 ${inter} · 자카드 **${((inter / uni) * 100).toFixed(1)}%**`);
  const oldRange = fx.days.filter((d) => d.date >= '1975-01-01' && d.date <= '2009-12-31');
  const oldEmpty = oldRange.filter((d) => !d.wolgeon).length;
  const oldLeap = oldRange.filter((d) => String(d.lunLeapmonth).trim() === '윤').length;
  const oldBoth = oldRange.filter((d) => !d.wolgeon && String(d.lunLeapmonth).trim() === '윤').length;
  console.log(`      ★옛 구간(1975~2009)만: 빈 월건 ${oldEmpty} · 윤달 ${oldLeap} · 둘 다 ${oldBoth} ⇒ ${oldEmpty === oldBoth && oldLeap === oldBoth ? '**추론이 관측이 됐다**' : '⚠️갈린다'}`);

  // ③ 윤달 달 목록
  const monthsLeap = new Map();
  for (const d of fx.days) {
    if (String(d.lunLeapmonth).trim() !== '윤') continue;
    const k = `${d.lunYear}-${pad(Number(d.lunMonth))}`;
    monthsLeap.set(k, (monthsLeap.get(k) || 0) + 1);
  }
  console.log(`   ③ 윤달 **${monthsLeap.size}개 달** — ${[...monthsLeap].map(([k, n]) => `${k}(${n}일)`).join(' · ')}`);

  // ④ 음력 필드가 다 찼는가
  const noLun = fx.days.filter((d) => !d.lunYear || !d.lunMonth || !d.lunDay).length;
  console.log(`   ④ 음력 필드가 빈 날 **${noLun}**`);
  return { same, diff, jaccard: inter / uni, leapMonths: monthsLeap.size, noLun };
}

if (process.argv.includes('--verify')) { verify(); process.exit(0); }

/* ── fetch ─────────────────────────────────────────────────────────────── */
const KEY = process.env.KASI_KEY;
if (!KEY) {
  console.error('⛔ KASI_KEY 가 없다. 빈 키로 부르지 않는다.');
  console.error('   실행: node --env-file=.env.local tools/kasi-lunar-fetch.mjs --fetch');
  process.exit(2);
}
let CALLS = 0;
const days = [];
let unparsed = 0;
for (const [y, m] of months()) {
  const url = `${BASE}?${q({ serviceKey: KEY, solYear: y, solMonth: pad(m), numOfRows: 40, _type: 'json' })}`;
  CALLS++;
  const res = await fetch(url, { headers: { accept: 'application/json' } });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${mask(url)}`);
  let json = null;
  try { json = JSON.parse(text); } catch { throw new Error(`JSON parse failed at ${y}-${pad(m)} — ${mask(url)}`); }
  const it = json?.response?.body?.items?.item;
  for (const row of Array.isArray(it) ? it : it ? [it] : []) {
    const d = Number(row.solDay);
    if (!d) continue;
    const g = parseGanji(row.lunIljin);
    if (!g) { unparsed++; continue; }
    days.push({
      date: `${y}-${pad(m)}-${pad(d)}`,
      stem: g.stem, branch: g.branch,
      secha: row.lunSecha || '', wolgeon: row.lunWolgeon || '',
      lunYear: row.lunYear ?? '', lunMonth: row.lunMonth ?? '', lunDay: row.lunDay ?? '',
      lunLeapmonth: row.lunLeapmonth ?? '',
    });
  }
  if (m === 12) process.stderr.write(`\r  ${y} … ${CALLS}회`);
}
process.stderr.write('\n');
days.sort((a, b) => (a.date < b.date ? -1 : 1));
const payload = {
  source: 'KASI LrsrCldInfoService getLunCalInfo',
  range: `${Y0}-01-01..${Y1}-12-31`,
  count: days.length,
  fields: 'date · stem · branch · secha · wolgeon · lunYear · lunMonth · lunDay · lunLeapmonth',
  note: '0184 조건 3 — 전 구간을 다시 받았다(옛 파일에 음력 필드가 없어 윤달을 추론으로만 말할 수 있었다).',
  days,
};
const body = `${JSON.stringify(payload)}\n`;
writeFileSync(OUT, body, 'utf8');
console.log(`★받은 날 **${days.length}** · 파싱 실패 ${unparsed} · 실호출 **${CALLS}회** (${((CALLS / DAILY_CAP) * 100).toFixed(1)}%)`);
console.log(`   누계 ${PRIOR_CALLS} + ${CALLS} = **${PRIOR_CALLS + CALLS}회 (${(((PRIOR_CALLS + CALLS) / DAILY_CAP) * 100).toFixed(1)}%)**`);
console.log(`   ${Buffer.byteLength(body, 'utf8')} B · sha256 ${createHash('sha256').update(body).digest('hex')}`);
console.log('');
verify();
