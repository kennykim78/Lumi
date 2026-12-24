#!/usr/bin/env node
/**
 * 0246 조건 2 — ★★**첫 통(`relationship` 15 → `{understand}` 5) — 짓기 전에 무엇이 서 있고 무엇이 없나**.
 *
 * ⛔**이 자는 짓지 않는다.** 조건 2 의 여섯 물음 중 **지금 값이 나는 것**을 낸다:
 *   **2-b** ★옛 `relationship` 셀을 읽는 곳 — ⛔`grep` 이 아니라 **실행으로**: 옛 셀을 **표지 글자로 바꿔 넣고**
 *        그 팩을 받는 엔진(`generateBoard`·`generatePairwise`·`generateReport`)을 돌려 **산출이 한 바이트라도 움직이나**.
 *        그리고 제품이 실제로 부르는 로더(`web/contentClient.js loadEnginePack`)를 **node 에서 돌려** 무엇을 넘기나.
 *   **2-e** ★`{score}` 반증 자(`0240-score-render`)가 **소리를 내나** — 배선 합 · 그리고 **자가 죽지 않았나**(대조).
 *   **2-f**(팩 쪽 절반) `{understand}` 다섯이 **팩에 있고 · 꾸밈이 0 이고 · 다섯 밴드에 하나씩**인가.
 *   ★**막힌 것 셋을 값으로** — ① 합류 밴드를 내는 엔진 규칙 ② 그릴 자리(제품 화면) ③ 「나 = A」.
 *
 * ── ★단위(상수 ④) ─────────────────────────────────────────────────────
 *   · **읽는 곳** 하나 = 옛 셀의 **글자가 산출에 닿는** 호출 경로 한 개(⛔`'relationship'` 문자열이 있는 줄이 아니다).
 *   · **문장** 하나 = `content/ko/_v2/step.json` 의 `{understand}` 키 **값 한 개**.
 *   · **소리** 하나 = `0240-score-render` 가 「판정을 요구한다」고 나열하는 **제품 코드 한 줄**.
 *
 * ⚠️**못 보는 것**: 브라우저 렌더(이 자는 node 에서 엔진·로더만 돌린다) · `app.js` 전체 흐름 ·
 *   `web/` 이 **다른 경로로** `relationship.json` 을 직접 `fetch` 하는가(로더 밖 — 소스 목록으로만 적는다).
 *
 * 실행: node tools/measure/0246-first-bucket.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { generateBoard } from '../../engine/board.js';
import { generatePairwise, generateReport } from '../../engine/relationship.js';
import { personFromRaw } from '../../engine/person.js';
import { judgePair } from '../../engine/judge.js';
import * as relationMod from '../../engine/relation-judgment.js';
import * as judgeMod from '../../engine/judge.js';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { measure as scoreMeasure, hits, renderFiles, REOPEN_WHEN } from './0240-score-render.mjs';
import { measure as posMeasure, POSITION_NOTE } from './0242-position-note.mjs';
import { material, md09 } from './0234-step-material.mjs';
/* ⛔`0238-order-copy.stepKeys()` 를 안 쓴다 — **옛 장**에 고정돼 있어 재료표(지금 장)와 짝이 안 맞는다.
   그 이유는 `understandPack()` 머리에 적어 뒀다(`0282` §3). */
import { keysOf } from './0214-copy-budget.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0246-first-bucket: ${msg}`); };
const readJson = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
export const SENTINEL = 'ZZ0246SENTINEL';

/** 옛 팩의 글자를 **전부** 표지로 바꾼다(모양은 그대로). */
export function sentinelize(node) {
  if (typeof node === 'string') return SENTINEL;
  if (Array.isArray(node)) return node.map(sentinelize);
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, sentinelize(v)]));
  return node;
}

const PEOPLE = Object.freeze([
  { id: 'm-a', birth: '1990-05-17', nickname: 'A' },
  { id: 'm-b', birth: '1993-11-02', nickname: 'B' },
  { id: 'm-c', birth: '1988-02-29', nickname: 'C' },
]);

/**
 * ★★**2-b 실행 대조** — 같은 입력에 팩의 `relationship` 만 **진짜 / 표지 / 없음** 셋으로 바꿔 돌린다.
 * ⇒ 셋의 산출이 **바이트 동일**이고 표지 글자가 **산출에 0 번** 나오면, 그 경로는 옛 셀을 **안 읽는다**.
 * ★대조군 — `chemistry` 를 표지로 바꾸면 산출이 **움직여야** 한다(안 움직이면 이 대조는 공허하다).
 */
export function engineProbe() {
  const real = readJson('content/ko/relationship.json');
  const chemistry = readJson('content/ko/chemistry.json');
  const reportPack = readJson('content/ko/report.json');
  const people = PEOPLE.map(personFromRaw);
  const room = { id: 'r0246', members: PEOPLE };
  const run = (relationship, chem = chemistry) => {
    const pack = { chemistry: chem, relationship, report: reportPack };
    return JSON.stringify({
      board: generateBoard(room, pack, { closeFriends: true }),
      pair: generatePairwise(people[0], people[1], '2026-09-15', pack),
      report: generateReport(people[0], people[1], '2026-09-15', pack, '2026-09-15'),
    });
  };
  const outReal = run(real);
  const outSentinel = run(sentinelize(real));
  const outNone = run(undefined);
  const outChemSentinel = run(real, sentinelize(chemistry));
  return {
    paths: ['generateBoard', 'generatePairwise', 'generateReport'],
    bytes: outReal.length,
    sameSentinel: outReal === outSentinel,
    sameNone: outReal === outNone,
    sentinelInOutput: outSentinel.split(SENTINEL).length - 1,
    controlMoves: outChemSentinel !== outReal,
    controlSentinelInOutput: outChemSentinel.split(SENTINEL).length - 1,
    relationshipCells: JSON.stringify(real).split('"').length > 1 ? Object.values(real).flat().length : 0,
  };
}

/**
 * ★**2-b 로더 실행** — 제품이 부르는 `loadEnginePack` 을 node 에서 돌린다.
 * ⚠️브라우저 전역(`fetch`·`localStorage`)은 **파일을 읽는 가짜**로 세운다 — 세운 것을 적는다.
 */
export async function loaderProbe() {
  const saved = { fetch: globalThis.fetch };
  const fetched = [];
  globalThis.fetch = async (url) => {
    const u = new URL(String(url));
    fetched.push(u.pathname.replace(/^.*\/content\//, 'content/'));
    try {
      const body = readFileSync(fileURLToPath(u), 'utf8');
      return { ok: true, status: 200, json: async () => JSON.parse(body), text: async () => body };
    } catch { return { ok: false, status: 404, json: async () => null, text: async () => '' }; }
  };
  try {
    const cc = await import(pathToFileURL(join(ROOT, 'web/contentClient.js')).href);
    const pack = await cc.loadEnginePack('ko');
    return {
      ran: true,
      shims: ['fetch(파일 읽기)'],
      fetched: [...new Set(fetched)].sort(),
      relationshipIsArray: Array.isArray(pack.relationship),
      relationshipLength: Array.isArray(pack.relationship) ? pack.relationship.length : null,
      chemistryLength: Array.isArray(pack.chemistry) ? pack.chemistry.length : null,
      packFileShape: Array.isArray(readJson('content/ko/relationship.json')) ? 'array' : 'object',
    };
  } catch (e) {
    return { ran: false, why: String(e && e.message).split('\n')[0], fetched };
  } finally {
    globalThis.fetch = saved.fetch;
  }
}

/** 2-b 소스 목록 — `'relationship'` 글자가 있는 **제품** 줄(⛔「읽는 곳」이 아니다 · 실행 대조의 짝). */
export function sourceSites() {
  const { files } = renderFiles();
  return hits("'relationship'", files).map((h) => ({ at: `${h.file}:${h.line}`, text: h.text }));
}

/** ★**2-e** — `{score}` 자의 소리 + 자가 죽지 않았나. */
/** ★이 자가 **소유한** 대조군 — ⛔남의 파일에서 빌리지 않는다(`0263` 1).
 *  ⚠️자리는 `tools/measure/fixtures/` **하나**다(`0267` 2) — 고정 입력은 그 그릇 밖에 두지 않는다.
 *  등재는 `tools/measure/fixtures/README.md` 의 행이 정본이고, `check-inventory.test` 가 안팎을 센다. */
export const PROBE_FIXTURE = 'tools/measure/fixtures/0246-probe.fixture.txt';
/** 알려진 **음성** — ⛔픽스처 파일에 **적지 않는다**(적는 순간 음성이 아니게 된다). */
export const PROBE_ABSENT = 'ZZ0246ABSENT';

/**
 * ★★**두 칸은 다른 축이다 — 섞지 마라**(`0263` 1 · 상수 ③).
 *
 * | 칸 | 무엇을 재나 |
 * |---|---|
 * | `liveness`·`blind` | ★**자(`hits()` grep)가 볼 수는 있는가** — **도구**의 양성/음성 대조 |
 * | `wired`(=`packRead`+`stepRead`+`slotRead`) | ★**제품이 살아 있는가** — 배선 합 |
 *
 * ⇒ `wired` 가 **0 인 것은 결함이 아니다**(배선 전 · 13장). 그때 물어야 할 것은
 *   「**0 이 사실인가, 자가 눈이 먼 것인가**」이고 — ★**그 물음에 답하는 것이 `liveness`·`blind` 다.**
 *   ⛔`liveness` 가 초록이라고 제품이 산 것이 아니고, `wired` 가 0 이라고 자가 죽은 것도 아니다.
 *
 * ★**음성이 0 이어야 양성의 1 이 뜻을 갖는다** — 없는 낱말까지 찾아내는 자라면 「찾았다」가 무의미하다.
 *
 * ⚠️**앞 판의 결함과 그 처분**: 알려진 양성을 **남의 파일 주석**(`0242-pack-patch.mjs` 머리)에서 빌렸다.
 *   2026-09-18 에 그 줄을 **참인 값으로 고치자** `B4` 가 울었다 — 남의 참말이 내 대조군일 수 없다.
 *   ⇒ 대조군을 **이 자의 픽스처**로 옮겼다. ⛔`0242:20` 주석은 **무접촉**이다(참인 문장이고, 이제 아무도 안 기댄다).
 *
 * ⚠️**안 보는 것**: 이 대조는 `hits()` **한 자**만 본다 — `renderFiles()` 가 훑는 **범위**가 맞는지는 안 본다
 *   (뿌리를 잘못 줘서 0 이 나오는 경우는 여기서 **원리적으로** 안 잡힌다).
 */
export function scoreProbe() {
  const m = scoreMeasure();
  const liveness = hits('_v2', [PROBE_FIXTURE]).length;          // 알려진 **양성** — ≥1 이어야 한다
  const blind = hits(PROBE_ABSENT, [PROBE_FIXTURE]).length;      // 알려진 **음성** — 0 이어야 한다
  return { wired: m.wired, packRead: m.packRead.length, stepRead: m.stepRead.length, slotRead: m.slotRead.length, scanned: m.scanned, liveness, blind, reopen: REOPEN_WHEN };
}

/**
 * ★**`_v2` 를 읽는 것이 **등재된 그것뿐**인가**(판정 `0273` ■1-④).
 *
 * ★**왜 목록인가** — `0273` 에서 `web/v2Pack.js`(팩 로더 · 걸음 **C**)가 서면서 `packRead` 가
 *   **의도대로** 0 에서 움직였다. 그 하나 때문에 덫을 **내리면** 「다음에 누가 `_v2` 를 읽기 시작해도
 *   조용하다」가 된다. ⇒ ★**덫을 내리지 않고 「등재된 것만」으로 좁힌다.**
 * ⇒ 새 파일이 `_v2` 를 읽기 시작하면 **집합이 달라져서 운다** — 그때 판정을 받는다.
 *
 * ⚠️★**앞 판은 `hits('_v2')` 라 주석도 셌다**(실측: `web/v2Pack.js` 11 줄 중 대부분이 머리 주석).
 *   ⇒ 그때는 **파일 집합**으로만 봤는데, `0284` 실측에서 ★**그 집합조차 「말하는 파일」이었다** —
 *   열넷 중 **하나만** 읽기였고 나머지는 주석과 **등재 산문**이었다(「말하는 줄 ≠ 하는 줄」 여덟째).
 *   ⇒ `0240-score-render` 가 자를 **둘로 갈랐다**: `packFiles`(경로를 만지는 자 = 로더) ·
 *   `consumerFiles`(**로더를 부르는 자** = 이 축이 원래 물으려던 것). 이 목록은 **뒤쪽**이다.
 */
export const V2_READERS = Object.freeze([
  'web/screens/v2-board-lenses.js',    // 보드 면(`0282` §3)
  'web/screens/v2-couple-steps.js',    // 궁합 면(`0282` §3)
  'web/screens/v2-curious-steps.js',   // 궁합의 경로 「상대 보기」(`0284` §1-ⓑ)
  'web/screens/v2-keep.js',            // P3 card collection (mock 2026-12-24-p3-keep-share): card names from the tarot pack
  'web/screens/v2-report-sections.js', // 리포트 면(`0282` §3)
  'web/screens/v2-room-view.js',       // 여섯째 = 궁합 면 방 화면 19a · `0364 §20-4` · 같은 PACK · 같은 슬롯 함수
  'web/screens/v2-today-steps.js',     // 걸음 B(`0275` ■2) — 문 뒤 `#/v2/today`
]);

/** ★팩 **경로**를 만지는 자 — 로더 하나여야 한다(둘이 되면 경로가 조용히 갈린 것이다). */
export const V2_PATH_OWNER = Object.freeze(['web/v2Pack.js']);

/**
 * ★**막힌 것 ②의 진짜 대상** — 제품이 `{understand}` 를 **그리는가**(`0273` ■1-④).
 *
 * 앞 판의 덫은 `productReadsV2 === 0`(= 팩 전체)였다. 로더가 서자 그게 울었는데,
 * ★**로더가 섰다는 것과 `{understand}` 가 화면에 그려진다는 것은 다른 축**이다 —
 * 막힌 것 ②가 묻던 것은 뒤쪽이다. ⇒ 조건을 **그 축으로 좁힌다.**
 *
 * 무엇을 세나: 제품 코드에 **`{understand}` 글자** · **그 슬롯의 팩 키 다섯** · ★**그 키를 담은 지도 이름**
 * (`UNDERSTAND_BY_BAND`) 중 하나가 있는 줄.
 * ⛔주석 줄은 뺀다(`stepRead` 와 같은 잣대).
 *
 * ⚠️★★**세 번째 바늘이 왜 있나**(2026-09-21 · `0282` §3 실측) — 제품은 키를 **글자로 안 적는다**.
 *   `web/v2CoupleKeys.js` 가 식구 이름과 번호를 **조립**해서 지도를 만들고, 화면은 **지도 이름**으로 집는다.
 *   ⇒ 글자 바늘 둘만으로는 「그린다」가 **0** 으로 보인다(조용한 거짓 음성).
 *   ★같은 회차에 이 자는 **거꾸로**도 틀렸다: 옛 주석 잣대가 슬래시-별 **두 자로 시작하는 한 줄 JSDoc** 을
 *   못 빼서 주석 둘을 「그리는 줄」로 셌다 — **「말하는 줄 ≠ 하는 줄」의 다섯 번째 얼굴**이다.
 *   ⇒ 둘을 같이 고쳤다: 주석 잣대를 `0240-score-render` 와 **같은 것**으로 맞추고, 바늘을 하나 더한다.
 * ⚠️**여전히 안 보는 것**: 지도 이름을 **또 갈아 끼우는** 코드(별칭 수입 등)는 원리적으로 못 본다.
 */
export const UNDERSTAND_MAP_NAME = 'UNDERSTAND_BY_BAND';

export function understandRead() {
  const { files } = renderFiles();
  const keys = understandPack().rows.map((r) => r.key);
  const needles = ['{understand}', ...keys, UNDERSTAND_MAP_NAME];
  const out = [];
  for (const needle of needles) {
    for (const h of hits(needle, files)) {
      /* ⛔주석은 「그리는 것」이 아니다 — `//` · `*` · `/*` · `/**` 를 **전부** 뺀다. */
      if (/^\s*(\/\/|\*|\/\*)/.test(h.text)) continue;
      out.push({ ...h, needle });
    }
  }
  return out;
}

/**
 * ★**2-f 팩 쪽 절반** — `{understand}` 다섯. ⛔키를 손으로 안 적는다: 재료표에서 슬롯으로 찾는다.
 *
 * ⚠️★★**키는 「지금 장」으로 편다**(2026-09-21 · `0282` §3 에서 드러났다). 앞 판은 `stepKeys()` 를
 *   썼는데 그건 **발주 번호를 지키려고 옛 장**(`0253` 이전 · `{attract}` 5 · 230)에 고정돼 있다.
 *   재료표는 **지금 장**(229)이라 자리로 짝지으면 `{attract}` 행 **뒤부터 한 칸씩** 밀린다 ⇒
 *   이 함수는 `{understand}` 라고 말하면서 **`.16~.20`**(understand 넷 + story 하나)을 읽고 있었다.
 *   ⛔초록이었던 것은 **그 다섯 칸도 비지 않고 서로 달랐기 때문**이지 옳아서가 아니다.
 */
export function understandPack() {
  const table = material(400).table;
  const keys = keysOf({ md: md09() }).filter((k) => k.startsWith('step.'));
  if (table.length !== keys.length) {
    throw new Error(`0246-first-bucket: 재료표 ${table.length} 행 ↔ 키 ${keys.length} — 같은 장으로 편 것이 아니다`);
  }
  const step = readJson('content/ko/_v2/step.json');
  const rows = table.map((r, i) => ({ r, key: keys[i] })).filter((x) => x.r.slot === '{understand}');
  const bandOf = (name) => String(name).split('·').pop().trim();
  const sub = Object.fromEntries(rows.map((x) => [x.key, step[x.key]]));
  return {
    rows: rows.map((x) => ({ key: x.key, band: bandOf(x.r.name), text: step[x.key] })),
    count: rows.length,
    empty: rows.filter((x) => !step[x.key]).length,
    distinct: new Set(rows.map((x) => step[x.key])).size,
    markup: markupIn(sub).length,
    bandsMatch: rows.map((x) => bandOf(x.r.name)).join(',') === FAVOR_BANDS.map((b) => b.band).join(','),
  };
}

/** 트리 안의 `band` 자리 경로 — ⛔이름을 안 믿고 **실제 산출**에서 모은다. */
function bandPaths(node, path = '', out = []) {
  if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'band' && typeof v === 'string') out.push(path);
      else bandPaths(v, path ? `${path}.${k}` : k, out);
    }
  }
  return out;
}

/** ★**막힌 것 셋** — 값으로. */
export function blockers() {
  /* ① 합류 밴드 — 관계 산출에 `band` 가 몇 자리에 서나 · 그 넷을 **하나로 접는** export 가 있나. */
  const pair = judgePair({ birth: '1990-05-17', hour: 9 }, { birth: '1993-11-02', hour: 14 }, '2026-09-15');
  const relBands = bandPaths(pair.relation).sort();
  const score = relationMod.pairScore(pair.relation);
  const exportNames = [...Object.keys(relationMod), ...Object.keys(judgeMod)].sort();
  const mergeLike = exportNames.filter((n) => /understand|confluence|relationBand|pairBand|mergeRelation/i.test(n));
  /* ② 그릴 자리 — 제품이 새 팩·걸음 키를 읽는 곳 · 컴프에 `{understand}` 가 서는 줄. */
  const s = scoreMeasure();
  const comp = readFileSync(join(ROOT, '_comp-import/live-Lumi-v2.dc.html'), 'utf8').split('\n').filter((l) => l.includes('{understand}')).length;
  /* ③ 「나 = A」 — `judgePair` 를 부르는 제품 코드. */
  const pos = posMeasure();
  return {
    band: { relBands, pairScoreHasBand: !!(score && 'band' in score), mergeLike, exportCount: exportNames.length },
    host: { productReadsV2: s.packRead.length + s.stepRead.length, compLines: comp },
    self: { callers: pos.callers.length, retireWhen: POSITION_NOTE.retireWhen },
  };
}

export function report(p) {
  const L = [];
  L.push('# 첫 통 `relationship` → `{understand}` — 짓기 전에 선 것과 없는 것 (생성물 · `0246` 조건 2)');
  L.push('');
  L.push('> `node tools/measure/0246-first-bucket.mjs` 가 만든 **생성물**입니다. ⛔**배선을 짓지 않았습니다.**');
  L.push('');
  L.push('## 2-b ★옛 `relationship` 셀을 읽는 곳 — **실행으로**');
  L.push('');
  L.push(`엔진 경로 ${p.e.paths.map((x) => `\`${x}\``).join(' · ')} — 산출 ${p.e.bytes} B`);
  L.push('');
  L.push('| 대조 | 값 |');
  L.push('|---|---|');
  L.push(`| 옛 셀 → **표지 글자** | 산출 ${p.e.sameSentinel ? '★**바이트 동일**' : '⛔**움직였다**'} · 산출에 표지 **${p.e.sentinelInOutput}** 번 |`);
  L.push(`| 옛 팩 → **없음** | 산출 ${p.e.sameNone ? '★**바이트 동일**' : '⛔**움직였다**'} |`);
  L.push(`| ★대조군 — \`chemistry\` → 표지 | 산출 ${p.e.controlMoves ? '**움직였다**(대조가 산다)' : '⛔**안 움직였다 — 이 대조는 공허하다**'} · 표지 ${p.e.controlSentinelInOutput} 번 |`);
  L.push('');
  if (p.l.ran) {
    L.push(`로더 \`loadEnginePack('ko')\`(node · 가짜 전역: ${p.l.shims.join(' · ')}) — 가져간 파일 ${p.l.fetched.map((f) => `\`${f}\``).join(' · ')} · 넘긴 \`relationship\` = ${p.l.relationshipIsArray ? `배열 **${p.l.relationshipLength}**` : '⛔배열 아님'} · 팩 파일 모양 **${p.l.packFileShape}**`);
  } else {
    L.push(`⛔로더를 node 에서 **못 돌렸다** — ${p.l.why}`);
  }
  L.push('');
  L.push(`소스에 \`'relationship'\` 글자가 있는 제품 줄 **${p.src.length}**(⛔읽는 곳이 아니다 · 실행 대조의 짝): ${p.src.map((x) => `\`${x.at}\``).join(' · ')}`);
  L.push('');
  L.push('## 2-e ★`{score}` 반증 자의 소리');
  L.push('');
  L.push(`배선 합 **${p.s.wired}**(새 팩 ${p.s.packRead} · 걸음 키 ${p.s.stepRead} · 슬롯 ${p.s.slotRead}) · 훑은 제품 파일 ${p.s.scanned} · ★자가 죽지 않았나(대조 파일에서 \`_v2\` 를 무나): **${p.s.liveness}**`);
  L.push('');
  L.push('## 2-f(팩 쪽 절반) `{understand}` 다섯');
  L.push('');
  L.push('| 키 | 밴드 | 문장 |');
  L.push('|---|---|---|');
  for (const r of p.u.rows) L.push(`| \`${r.key}\` | ${r.band} | ${r.text} |`);
  L.push('');
  L.push(`다섯 **${p.u.count}** · 빈 것 ${p.u.empty} · 서로 다른 것 ${p.u.distinct} · 꾸밈 **${p.u.markup}** · 밴드 차례 = \`FAVOR_BANDS\` ${p.u.bandsMatch ? '같다' : '⛔다르다'}`);
  L.push('⚠️★**「화면에 나가는 글자」 절반은 못 쟀다 — 화면에 나가는 경로가 없다**(아래 ②).');
  L.push('');
  L.push('## ★막힌 것 셋 — 값으로');
  L.push('');
  L.push('| # | 무엇 | 값 |');
  L.push('|---|---|---|');
  L.push(`| ① | 관계 산출에서 \`band\` 가 서는 자리 | **${p.b.band.relBands.length}** — ${p.b.band.relBands.map((x) => `\`${x}\``).join(' · ')} |`);
  L.push(`| ① | 그것을 **하나로 접는** export(이름으로 · \`relation-judgment\`·\`judge\` ${p.b.band.exportCount}) | **${p.b.band.mergeLike.length}** · \`pairScore\` 에 \`band\` ${p.b.band.pairScoreHasBand ? '있다' : '**없다**'} |`);
  L.push(`| ② | 제품이 새 팩·걸음 키를 읽는 곳 | **${p.b.host.productReadsV2}** · 컴프 \`live-Lumi-v2\` 에 \`{understand}\` 가 서는 줄 **${p.b.host.compLines}** |`);
  L.push(`| ③ | \`judgePair\` 를 부르는 제품 코드(「나 = A」) | **${p.b.self.callers}** |`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const p = { e: engineProbe(), l: await loaderProbe(), src: sourceSites(), s: scoreProbe(), u: understandPack(), b: blockers() };
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0246'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0246/first-bucket.md'), `${report(p)}\n`, 'utf8');
  console.log('');
  console.log('  ⛔배선을 짓지 않았다 — 짓기 전에 선 것과 없는 것을 쟀다.');
  console.log('');
  say('2-b 옛 셀 → 표지', `${p.e.sameSentinel ? '바이트 동일' : '⛔움직였다'} · 산출에 표지 ${p.e.sentinelInOutput}`);
  say('    옛 팩 → 없음', p.e.sameNone ? '바이트 동일' : '⛔움직였다');
  say('    ★대조군 chemistry → 표지', p.e.controlMoves ? '움직였다(대조가 산다)' : '⛔안 움직였다(공허)');
  say('    로더 loadEnginePack', p.l.ran ? `relationship = ${p.l.relationshipIsArray ? `배열 ${p.l.relationshipLength}` : '배열 아님'} · 파일 모양 ${p.l.packFileShape}` : `⛔못 돌렸다 — ${p.l.why}`);
  say("    소스 'relationship' 줄", `${p.src.length}  (${p.src.map((x) => x.at).join(' · ')})`);
  console.log('');
  say('2-e ★배선 합', `${p.s.wired}  (자가 살아 있나: 대조 파일 _v2 ${p.s.liveness})`);
  console.log('');
  say('2-f {understand}', `${p.u.count} · 빈 ${p.u.empty} · 서로 다른 ${p.u.distinct} · 꾸밈 ${p.u.markup} · 밴드 차례 ${p.u.bandsMatch ? '같다' : '⛔다르다'}`);
  console.log('');
  console.log('  ⚠️★★막힌 것 셋');
  say('  ① 관계 band 자리', `${p.b.band.relBands.length}  (${p.b.band.relBands.join(' · ')})`);
  say('     하나로 접는 export', `${p.b.band.mergeLike.length} · pairScore 에 band ${p.b.band.pairScoreHasBand ? '있다' : '없다'}`);
  say('  ② 제품이 _v2·step. 읽는 곳', `${p.b.host.productReadsV2}  (컴프 {understand} 줄 ${p.b.host.compLines})`);
  say('  ③ judgePair 제품 호출', p.b.self.callers);
  say('산출', '_workspace/0246/first-bucket.md');
  console.log('');
  console.log('PASS(측정)');
}
