/**
 * 0218 조건 1-a — **`discovery` 69 를 축으로 가른다**(⛔처분 0 · 값만).
 *
 * ★잣대는 **키 이름이 아니라 도달 경로**다. `0217` 4-c 가 가르친 그것 —
 *   셀 수 있으면 글자로 걸지 말고 **출처로** 걸어라. 여기서 「출처」는 **그 셀을 여는 코드**다.
 *
 * ⚠️★**키 이름이 축을 거짓말한다**(이 회차의 실측):
 *   · `why.zodiac.solo.*` 는 띠가 아니라 **별자리**를 말한다(「태어난 달과 날이 가리키는 별자리」).
 *     `reasonSource.js:56 LEAD_REASON` 이 `starsign → 'zodiac'` 으로 **접어서** 그렇다.
 *   · `why.hour.*`(base)는 생시가 아니라 **하루의 시간대**를 말한다
 *     (`discoveryBlocks.js:130` — 「3b·6f 의 `hour` 는 **타임라인 시간대에서 오므로** base 가 맞다」).
 *   · `why.hour.solo.*` 는 **사주 리드**가 저자다(`LEAD_REASON` `saju → 'hour'`).
 *   ⇒ 「이름이 `hour` 니까 축은 생시」로 세면 **28 자리가 틀린다.**
 *
 * ★**한 셀이 두 축이면 둘로 센다**(발주 1-a) — 그래서 **합이 69 를 넘는다**. 넘은 수를 적는다.
 * ⛔하나를 고르지 않는다(고르면 그것이 추론이다).
 *
 * ★**근거는 인용이고 인용은 검산된다** — 아래 `WHY` 의 `cite` 는 **그 파일에 그 글자가 있어야** 한다
 *   (`0218-axes.test.mjs` D1 이 든다). 없으면 지어낸 근거다.
 *
 * ⚠️안 보는 것: 처분(NOT BUILD 인가) — 감독 몫이다(발주 §1-① 이 팩 단위로 이미 냈고 이 자는 **셀만** 센다) ·
 *   문장 품질 · vi · 이 매핑이 **옳은가**(감독 자리).
 *
 * 실행: node tools/measure/0218-discovery-axes.mjs [--out=_workspace/0218]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

/** 발주 1-a 가 준 네 갈래 — 이름을 여기 한 곳에 둔다(자가 지어낸 이름 0). */
export const BUCKETS = Object.freeze({
  birthTime: 'input.confidence.birthTime',
  elements: 'natal.elements',
  branch: 'calendar.pillars.year.branch',
  other: '그 밖',
});

/**
 * 셀 무리 → **도달 축들** + 근거 인용.
 * `match` 는 `cell-map` 의 `shape` 앞부분(`discovery:` 뒤)과 맞댄다.
 */
export const WHY = Object.freeze([
  {
    match: /^why\.element\.|^whyOnly\.element\./,
    axes: ['elements'],
    lead: 'reason `element`',
    cite: [['web/reasonSource.js', '시간대(타임라인 슬롯) > 오행']],
    why: '오행 신호가 이 풀을 연다 — 축은 `natal.elements` 하나다',
  },
  {
    match: /^why\.zodiac\.(saw|read)\.|^whyOnly\.zodiac\.base\./,
    axes: ['branch', 'other'],
    lead: 'reason `zodiac` (2인 base)',
    cite: [
      ['web/discoveryBlocks.js', 'base 풀은 **2인 표면 기준**으로 집필돼 있었다'],
      ['web/reasonSource.js', 'star=별자리 = 띠와 같은 상징 축 → \'zodiac\''],
    ],
    why: '★**두 축이 한 풀로 접힌다** — 2인 표면의 `zodiac`(띠 = 연지)과 `star`(별자리)가 '
      + '`AXIS_REASON` 에서 **같은 `zodiac`** 으로 접힌다 ⇒ 둘로 센다',
  },
  {
    match: /^why\.zodiac\.solo\.|^whyOnly\.zodiac\.solo\./,
    axes: ['other'],
    lead: 'lead `starsign`',
    cite: [['web/reasonSource.js', 'starsign: \'zodiac\'']],
    why: '★띠가 아니라 **별자리**다(문장도 「태어난 달과 날이 가리키는 별자리」) — '
      + '별자리는 `input.birthDate` 파생이라 11장 층 이름 셋 어디에도 없다 ⇒ **그 밖**',
  },
  {
    match: /^why\.hour\.(saw|read)\.|^whyOnly\.hour\.base\./,
    axes: ['other'],
    lead: 'reason `hour` (base)',
    cite: [['web/discoveryBlocks.js', '타임라인 시간대에서 오므로 base 가 맞다']],
    why: '★생시가 아니라 **하루의 시간대**(`today` 타임라인 슬롯)다 — 코드 주석이 그렇게 못 박았다 ⇒ **그 밖**',
  },
  {
    match: /^why\.hour\.solo\.|^whyOnly\.hour\.solo\./,
    axes: ['birthTime', 'elements'],
    lead: 'lead `saju`',
    cite: [['web/reasonSource.js', 'saju: \'hour\'']],
    why: '★**사주 리드**가 저자다 — 사주는 생시 유무로 3주↔4주가 갈리고(`input.confidence.birthTime`) '
      + '같은 계산이 `natal.elements` 를 낸다 ⇒ **둘로 센다**',
  },
]);

/**
 * ★고정 입력(`0336 §3 B4` · 결정 7 (A)) — `_workspace/0212/cell-map.json`(1.27 MB · gitignore)에서
 *   **discovery ⓐ 행만** 떠 온 추적 사본이다(`cellId`·`shape`·`rule` 셋 · 이 자가 읽는 칸은 `shape` 하나).
 *   ⛔`_workspace/` 를 읽던 때는 깨끗한 사본에서 D3·D4·D6 이 **입력 없음으로 빨갰다**.
 *   원본 sha256 · 뜬 방법은 `fixtures/README.md` 행에 있다.
 */
export const CELLS_FIXTURE = 'tools/measure/fixtures/0212-cell-map-discovery.json';

/** `cell-map` 의 discovery ⓐ 셀 69. */
export function cells() {
  const map = JSON.parse(readFileSync(join(ROOT, CELLS_FIXTURE), 'utf8'));
  const rows = map.filter((r) => r.rule === 'a-discovery-why-traced');
  if (!rows.length) throw new Error(`0218-discovery-axes: ${CELLS_FIXTURE} 에 discovery ⓐ 셀이 0`);
  return rows;
}

export function split() {
  const rows = cells();
  const byGroup = new Map();
  const unmatched = [];
  for (const r of rows) {
    const path = String(r.shape).replace(/^discovery:/, '');
    const g = WHY.find((w) => w.match.test(path));
    if (!g) { unmatched.push(r.shape); continue; }
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g).push(r.shape);
  }
  if (unmatched.length) {
    throw new Error(`0218-discovery-axes: 무리에 안 붙는 셀 ${unmatched.length} — ${[...new Set(unmatched)].join(' · ')}`);
  }
  const bucket = Object.fromEntries(Object.keys(BUCKETS).map((k) => [k, 0]));
  const groups = [];
  for (const g of WHY) {
    const n = (byGroup.get(g) || []).length;
    for (const a of g.axes) bucket[a] += n;
    groups.push({ ...g, cells: n });
  }
  const counted = Object.values(bucket).reduce((a, b) => a + b, 0);
  return { rows, groups, bucket, cells: rows.length, counted, overflow: counted - rows.length };
}

/** 인용이 그 파일에 **정말 있는지** — 지어낸 근거를 막는다(테스트도 이 함수를 쓴다). */
export function citationsMissing() {
  const bad = [];
  for (const g of WHY) {
    for (const [file, needle] of g.cite) {
      const src = readFileSync(join(ROOT, file), 'utf8');
      if (!src.includes(needle)) bad.push(`${file} ← ${needle}`);
    }
  }
  return bad;
}

if (isMain(import.meta.url)) {
  const OUT = arg('out', '_workspace/0218');
  const r = split();
  const missing = citationsMissing();

  const L = [];
  L.push('# `discovery` 69 를 축으로 가른다 (생성물 · ⛔처분 0)');
  L.push('');
  L.push('> `node tools/measure/0218-discovery-axes.mjs` 가 만든 **생성물**입니다.');
  L.push('> 잣대: **키 이름이 아니라 그 셀을 여는 코드**(도달 축). 한 셀이 두 축이면 **둘로** 셉니다.');
  L.push('');
  L.push('## 무리별');
  L.push('');
  L.push('| 셀 무리 | 셀 | 여는 것 | 축 | 왜 |');
  L.push('|---|---|---|---|---|');
  for (const g of r.groups) {
    L.push(`| \`${String(g.match).replace(/^\/|\/$/g, '')}\` | ${g.cells} | ${g.lead} | ${g.axes.map((a) => `**${BUCKETS[a]}**`).join(' + ')} | ${g.why} |`);
  }
  L.push('');
  L.push('## 갈래별 (발주 1-a 네 칸)');
  L.push('');
  L.push('| 축 | 셀 |');
  L.push('|---|---|');
  for (const [k, name] of Object.entries(BUCKETS)) L.push(`| \`${name}\` | **${r.bucket[k]}** |`);
  L.push(`| **합** | **${r.counted}** |`);
  L.push('');
  L.push(`★셀은 **${r.cells}** 인데 합이 **${r.counted}** 다 — **넘은 수 ${r.overflow}**.`);
  L.push('두 축인 무리가 둘 있어서다: `why.zodiac`(띠 + 별자리가 한 풀로 접힘) · `why.hour.solo`(생시 유무 + 오행).');
  L.push('');
  L.push('## 근거 인용 검산');
  L.push('');
  L.push(missing.length
    ? `⛔**인용 ${missing.length} 개가 그 파일에 없다** — ${missing.join(' / ')}`
    : `✅ 인용 **${WHY.reduce((n, g) => n + g.cite.length, 0)}** 개 전부 그 파일에 있다(지어낸 근거 0).`);
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'discovery-axes.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(34)} ${v}`);
  for (const g of r.groups) say(String(g.match).replace(/^\/|\/\$?$/g, '').slice(0, 32), `${g.cells} → ${g.axes.map((a) => BUCKETS[a]).join(' + ')}`);
  console.log('');
  for (const [k, name] of Object.entries(BUCKETS)) say(name, r.bucket[k]);
  say('합', `${r.counted} (셀 ${r.cells} · ★넘은 수 ${r.overflow})`);
  say('인용 검산', missing.length ? `FAIL ${missing.length}` : 'OK');
  say('산출', `${OUT}/discovery-axes.md`);
  console.log('');
  console.log(missing.length ? 'FAIL' : 'PASS');
  process.exit(missing.length ? 1 : 0);
}
