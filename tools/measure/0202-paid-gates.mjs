#!/usr/bin/env node
/**
 * **유료 게이트 전수 인벤토리** — 「리포트는 최종이지 유료가 아니다」를 풀려면 **어디를 푸는지 먼저 센다**.
 * (지시 `0202` 조건 1 · ⛔코드 0 · 자 먼저)
 *
 * ── ★무엇을 세는가(관측 대상을 먼저 적는다) ────────────────────────────
 *   **사용자 경로에서 결제·가격·잠금이 「보이거나 막는」 자리.**
 *   ⇒ 서버 코드(`api/`·`sql/`)는 **세되 「이 회차에 안 닿는다」로 표시**한다(PG 삭제 0 · 되살릴 수 있어야 한다).
 *   ⇒ 주석은 **자리가 아니다**(문서일 뿐) — 그러나 **몇 줄인지는 찍는다**(안 세면 「없다」로 읽힌다).
 *
 * ── ⚠️이 자가 **안 보는 것** ────────────────────────────────────────────
 *   · 실제 화면에 **렌더되는지**(정적 grep 이다 — 실브라우저 확인은 조건 3) ·
 *   · 「이 해제가 옳은가」(감독 자리) · vi 문장 품질 · 광고/소액 과금(무접촉).
 *
 * 사용: `node tools/measure/0202-paid-gates.mjs [--out=_workspace/0202]`
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', '_workspace/0202');

/** 훑을 파일 — 손으로 적는다(좁힘을 눈에 보이게). */
const walkJs = (dir, acc = []) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walkJs(p, acc);
    else if (f.endsWith('.js') || f.endsWith('.mjs')) acc.push(p.replace(/\\/g, '/'));
  }
  return acc;
};
const FILES = [
  ...walkJs('web'),
  'locale/kr/config.json', 'locale/vn/config.json',
  'api/report.php', 'sql/schema.sql',
];

/**
 * 종류표 — `re` 에 걸리면 그 종류다. **위에서 아래로 첫 매치**.
 * `touch` = 이 회차에 닿나(⛔ = 무접촉 대상).
 */
const KINDS = [
  { id: 'flag', re: /premiumEnabled/, label: '플래그', how: '읽는 곳을 0 으로(플래그는 남긴다)', touch: true },
  { id: 'server-call', re: /createReport|completeMockPayment|getReport\s*\(|getPrice\s*\(/, label: '서버 호출', how: '리포트 열기 경로에서 **부르지 않는다**', touch: true },
  { id: 'server-gate', re: /status\s*!==\s*'paid'|status\s*===\s*'paid'|dataset\.paid/, label: '★서버 paid 게이트', how: '게이트 자체를 지운다(로컬 렌더로)', touch: true },
  { id: 'price', re: /formatPrice|REPORT_PRICE_KRW|\bprice\b|₩/, label: '가격 표시', how: '가격 슬롯 제거(문구는 감독 자리)', touch: true },
  { id: 'lock', re: /reportTeaserLock|TEASER_(PREVIEW|BLUR)_KEYS|REPORT_DEEP_TOTAL|axis-lock|teaser/i, label: '잠금·티저', how: '전부 열림', touch: true },
  { id: 'cta', re: /reportCta|reportCtaLabel|mountReportPreview|report-preview/, label: '결제 CTA·프리뷰', how: '「리포트 보기」로(문구는 감독 자리)', touch: true },
  { id: 'test', re: /premiumOff|reportArchiveGate/, label: '테스트', how: '뜻을 「해제 뒤 기대」로 고쳐 쓴다(지우지 않는다)', touch: true },
  { id: 'server-code', re: /report\.php|reports\b/, label: '서버 코드(PG)', how: '⛔무접촉 — 검수 뒤 되살릴 수 있어야 한다', touch: false },
];

const rows = [];
let commentLines = 0;
for (const file of FILES) {
  let src;
  try { src = readFileSync(file, 'utf8'); } catch { continue; }
  const isTest = /\.test\./.test(file);
  src.split('\n').forEach((line, i) => {
    const trimmed = line.trim();
    const isComment = /^(\/\/|\*|\/\*|--|#)/.test(trimmed);
    let kind = KINDS.find((k) => k.re.test(line));
    if (!kind) return;
    if (isComment) { commentLines++; return; }        // ★주석은 자리가 아니다 — 세되 표에서 뺀다
    /* ⚠️★파일이 종류를 이긴다 — `api/`·`sql/` 은 어떤 정규식에 걸리든 **무접촉**이다.
     *   (안 그러면 `api/report.php` 의 `price` 줄이 「가격 표시(닿는다)」로 분류된다 — 실제로 그랬다.) */
    if (/^(api|sql|cron)\//.test(file)) kind = KINDS.find((k) => k.id === 'server-code');
    rows.push({
      file, line: i + 1, kind: isTest ? 'test' : kind.id,
      label: isTest ? '테스트' : kind.label,
      how: isTest ? '뜻을 「해제 뒤 기대」로 고쳐 쓴다' : kind.how,
      touch: isTest ? true : kind.touch,
      text: trimmed.slice(0, 110),
    });
  });
}

/* ── i18n — **값**에 결제 낱말이 든 키 + 이름이 가리키는 키 ─────────── */
const MONEY = ['결제', '유료', '구매', '₩', '원)', '가격', 'Thanh toán', 'trả phí', 'mua'];
const i18nHits = [];
for (const loc of ['ko', 'vi']) {
  const j = JSON.parse(readFileSync(`i18n/${loc}.json`, 'utf8'));
  const walk = (node, path) => {
    if (typeof node === 'string') {
      const byName = /(^|\.)(price|paid|premium|purchase)($|\.)/i.test(path);
      const byValue = MONEY.some((w) => node.includes(w));
      if (byName || byValue) i18nHits.push({ loc, key: path, byName, byValue, text: node.slice(0, 70) });
      return;
    }
    if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(j, '');
}

/* ── 집계 ──────────────────────────────────────────────────────────── */
const byKind = new Map();
for (const r of rows) byKind.set(r.kind, (byKind.get(r.kind) || 0) + 1);
const touchRows = rows.filter((r) => r.touch);
const files = [...new Set(touchRows.map((r) => r.file))];

const L = [];
L.push('# 유료 게이트 전수 인벤토리 (`0202` 조건 1 · ⛔코드 0)');
L.push('');
L.push('자 `tools/measure/0202-paid-gates.mjs` · 훑은 파일 ' + FILES.length + ' (web 전체 · locale config 2 · `api/report.php` · `sql/schema.sql`).');
L.push('★**세는 것** = 사용자 경로에서 결제·가격·잠금이 **보이거나 막는** 자리. **주석은 자리가 아니다**(따로 센다).');
L.push('');
L.push('| 종류 | 자리 | 이 회차에 닿나 | 해제 방법 |');
L.push('|---|---|---|---|');
for (const k of KINDS) {
  const n = rows.filter((r) => r.kind === k.id).length;
  if (!n) continue;
  L.push(`| ${k.label} | **${n}** | ${k.touch ? '✅' : '⛔무접촉'} | ${k.how} |`);
}
L.push(`| **합(닿는 것)** | **${touchRows.length}** | | 파일 ${files.length} 개 |`);
L.push(`| (참고) 주석 줄 | ${commentLines} | — | 자리가 아니다 — 세기만 한다 |`);
L.push('');
/* ★★자를 갈라 둘 다 낸다 — 「줄」과 「자리」는 다른 단위다.
 *   발주 예상(18~28)은 **해제 동작 하나**를 「자리」로 셌고, 위 표는 **걸린 줄**이다.
 *   ⇒ (파일 × 종류)로 묶으면 「여기를 한 번 고친다」의 개수가 된다. */
const spots = new Map();
for (const r of touchRows) {
  const k = `${r.file}|${r.kind}`;
  if (!spots.has(k)) spots.set(k, { file: r.file, kind: r.kind, label: r.label, how: r.how, lines: [] });
  spots.get(k).lines.push(r.line);
}
L.push('## ★자를 갈라 둘 다 낸다 — 「줄」 ≠ 「자리」');
L.push('');
L.push('| 단위 | 뜻 | 수 |');
L.push('|---|---|---|');
L.push(`| **걸린 줄** | 정규식에 걸린 코드 줄(주석 제외) | **${touchRows.length}** |`);
L.push(`| ★**자리** | **(파일 × 종류)** = 「여기를 한 번 고친다」 | **${spots.size}** |`);
L.push(`| 파일 | 손댈 파일 | **${files.length}** |`);
L.push(`| 서버 paid **게이트** | \`status !== 'paid'\` 로 막는 곳 | **${rows.filter((r) => r.kind === 'server-gate').length}** |`);
L.push('');
L.push('⚠️★발주 예상 **18~28** 은 「자리」 단위다. 위 「줄」과 **직접 비교되지 않는다** — 그래서 둘 다 적는다.');
L.push('');
L.push('| # | 파일 | 종류 | 줄 | 해제 방법 |');
L.push('|---|---|---|---|---|');
[...spots.values()].sort((a, b) => (a.file < b.file ? -1 : 1)).forEach((s, i) => {
  L.push(`| ${i + 1} | \`${s.file}\` | ${s.label} | ${s.lines.length} | ${s.how} |`);
});
L.push('');
L.push('## 자리 전수 (원자료)');
L.push('');
L.push('| 파일:줄 | 종류 | 코드 |');
L.push('|---|---|---|');
for (const r of rows) L.push(`| \`${r.file}:${r.line}\` | ${r.label}${r.touch ? '' : ' ⛔'} | \`${r.text.replace(/\|/g, '\\|')}\` |`);
L.push('');
L.push('## i18n 키 — **값에 결제 낱말이 있거나 이름이 가리키는 것**');
L.push('');
L.push(`ko/vi 합 **${i18nHits.length}** (ko ${i18nHits.filter((h) => h.loc === 'ko').length} · vi ${i18nHits.filter((h) => h.loc === 'vi').length})`);
L.push('');
L.push('| 로케일 | 키 | 걸린 이유 | 값 |');
L.push('|---|---|---|---|');
for (const h of i18nHits) {
  L.push(`| ${h.loc} | \`${h.key}\` | ${[h.byName ? '이름' : '', h.byValue ? '값' : ''].filter(Boolean).join('·')} | ${h.text.replace(/\|/g, '\\|')} |`);
}
L.push('');
L.push('⚠️★**i18n 은 이 회차에 안 고친다**(새 문구 0 · 감독 자리) — **어디를 고쳐야 하는지 목록만** 남긴다.');
L.push('⚠️이 자는 **정적 grep** 이다 — 「실제로 화면에 뜨는가」는 조건 3(실브라우저)이 본다.');

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/paid-gates.md`, `${L.join('\n')}\n`, 'utf8');
writeFileSync(`${OUT}/paid-gates.json`, `${JSON.stringify({ rows, i18nHits }, null, 1)}\n`, 'utf8');
console.log(L.slice(0, 40).join('\n'));
console.log(`\n… 전체 표는 ${OUT}/paid-gates.md (걸린 줄 ${rows.length} · 자리 ${spots.size} · i18n ${i18nHits.length})`);
