#!/usr/bin/env node
/**
 * 0329 §3 B3 — ★**전 셀 뜻 줄 수 자** — 궁합 카드 틀(`0328 §15-1 4` · 12a)이 닿는 **모든** 뜻 칸을
 *   실제 틀에 그려 줄 수를 재고, `>3` 줄 집합을 `KNOWN_OVER_CAP` 과 **양방향**으로 맞댄다.
 *
 * ★**도달 집합**(0329 §2-4·§2-5 · `web/v2CoupleFace.test.js` FA0 재확인) — 면(`none`·`friend`·`lover`·`work`)
 *   × 카드(메이저 22) × 정역(2) × 자리(② `tension`=`aToB` · ③ `flow`=`bToA`) = **352 칸**. 자리는 뜻 축에
 *   안 닿는다(08장 §5 — 축은 면·카드·정역으로만 정해진다 · FA0 가 이미 보였다)지만 과제 지시대로
 *   **전수를 돈다**(퍼진 중복은 셈이지 결함이 아니다 — 출력에 「자리는 안 가른다」를 적는다).
 * ★**축은 엔진에서 다시 뽑는다**(재구현 0) — `engine/tarot2/spread.js themeFor(card, engineFace)` 를
 *   직접 불러 축을 얻고, `card.meaning[정역][축]` 으로 **08장 §5 규칙 재구현 없이** 뜻 키를 얻는다
 *   (`drawSpread` 안의 그 두 줄과 같은 계산 — `judgePair`/날짜 탐색은 **안 쓴다**: 22×2×4 전수를
 *   얻으려면 날짜로 카드·정역을 맞추는 탐색이 비현실적이라 — `v2CoupleCardFrame.test.js` M4 의
 *   주석이 그 탐색의 비용을 보여 준다).
 * ★**틀은 실제 함수를 그대로 쓴다**(재구현 0) — `web/screens/v2-couple-steps.js` 의 `cardPair(step, card, labels)`
 *   를 **내보낸 것 그대로** 불러 합성 카드로 호출한다. 옷은 `ensureV2Styles`(같은 모듈이 이미 부른다)와
 *   실제 궁합 면 진입(`#/v2/couple`)이 그린 CSS 그대로 — 틀의 ancestor 사슬을 손으로 다시 짓지 않는다.
 * ★**글꼴 적재**는 `web/v2FontProbe.js`(= `v2CoupleCardFrame.test.js` M4 가 쓰는 그 방법 · 공유 몸 ·
 *   `fontsInPage`/`fontCoverageProblems`)를 **그대로** 불러 쓴다(재구현 0). 칸마다 그 칸의 글자가
 *   실제로 Noto Sans KR 로 적재됐는지 확인하고, 못 미더우면 **던진다**(모르면 터진다 — 폴백 글꼴로
 *   잰 줄 수를 「측정」이라 내지 않는다).
 * ★**줄 수 자**는 같은 Range client-rect 방법(`document.createRange().selectNodeContents(el)` →
 *   `getClientRects()` 의 반올림한 `top` 집합 크기)을 **그대로 쓴다**(M4·`snapshotInPage` 와 같은 식 ·
 *   그 함수 자체는 내보내지 않아 이 파일에서 같은 세 줄을 다시 쓴다 — 알고리즘 재사용 · 함수 재사용 불가).
 *
 * ★뷰포트 — **430 이 판정**(`KNOWN_OVER_CAP` 비교 대상) · 360 은 **참고만**(출력에 분포만 찍는다 ·
 *   잠금 대상 아님).
 *
 * ⚠️**이 자가 안 보는 것**: 뜻 **글자의 참**(0330/0331 글자 표 몫) · 픽셀·색(사람이 본다) · vi ·
 *   면이 ①의 질문을 바꾸는가(그건 다른 축) · 실제 사용자가 그 면·카드 조합에 도달하는 **빈도**
 *   (이 자는 「닿을 수 있는 칸 전부」를 재지, 「자주 보이는 칸」을 안 가른다).
 *
 * ★★**그려진 글꼴**(0329 §3 B3 qa 구멍 mutF · mutH) — 위 커버리지는 선언 층(`document.fonts`)만 본다. 덮는
 *   woff2 를 엉뚱한 글자의 유효한 woff2 로 갈거나(mutF) `local()` 별칭을 Noto 이름으로 덧대면(mutH) 선언 층은
 *   전부 맞는데 실제로는 시스템 글꼴로 그려진다. 그래서 칸마다 잰 노드(`.v2-step__mean`)를 CDP
 *   `CSS.getPlatformFontsForNode` 로 물어 **런 전부가 custom · `Noto Sans KR` 머리**인지 단언한다
 *   (`web/v2FontProbe.js` `platformFontsFor`/`platformFontProblems` · 시험 파일과 같은 몸).
 *
 * 실행: node tools/measure/0329-couple-meaning-linecap.mjs [--out=_workspace/0329/linecap]
 * 종료 코드: 0 = `KNOWN_OVER_CAP` 과 측정 집합이 같다 · 1 = 다르다(새 초과 또는 고쳐진 초과) · 2 = INVALID(글꼴·필수 전제 실패 ·
 *   ★**던진 것은 전부 2** — 잡히지 않은 throw 가 노드 기본값 1 로 떨어져 「집합 불일치」와 섞이지 않게 `main()` 밖에서 받는다 ·
 *   팩 읽기도 지연시켜 `import` 시점 throw 가 없다 · 시험 L8 이 실제 프로세스 종료 코드로 든다).
 */
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { MAJORS } from '../../engine/tarot2/ontology.js';
import { themeFor } from '../../engine/tarot2/spread.js';
import { POSITION_KEYS, cardNameKey } from '../../web/v2StepKeys.js';
import { fontCoverageProblems, openPlatformFontProbe, platformFontsFor, platformFontProblems } from '../../web/v2FontProbe.js';
import { fixedContextOptions, fixClock } from '../harness-clock.mjs';
import { isMain } from '../_is-main.mjs';

const HERE = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const ROOT = normalize(process.env.LUMI_ROOT || HERE);
const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', join(HERE, '_workspace', '0329', 'linecap'));

/** ★종료 코드 — 헤더 표 그대로(0 일치 · 1 집합 불일치 · 2 INVALID). */
export const EXIT = Object.freeze({ OK: 0, MISMATCH: 1, INVALID: 2 });
/** 집합 대조 결과 → 종료 코드(순수). */
export const exitForCompare = (cmp) => (cmp && cmp.ok === true ? EXIT.OK : EXIT.MISMATCH);

/* ★팩은 **처음 쓸 때** 읽는다 — 모듈 최상위에서 읽으면 `LUMI_ROOT` 가 틀렸을 때 `import` 단계에서 던져
   `main()` 의 INVALID(2) 처리 밖으로 새고 노드 기본값 1(= 집합 불일치)로 떨어진다. */
let packs = null;
const loadPacks = () => (packs ||= {
  PACK: JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8')),
  TAROT: JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8')),
  KO: JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8')),
});

/** 면 넷(08장 §5 `FACE_AXES` · `none` = 안 고른 길). */
export const FACES = Object.freeze(['none', 'friend', 'lover', 'work']);
/** 자리 둘 — v2 화면 이름 ↔ 08장 `PAIR_POSITIONS` 이름(다른 두 잠금 파일과 같은 상수 · 사본). */
const POS_OF = Object.freeze({ tension: 'aToB', flow: 'bToA' });
export const POSITIONS = Object.freeze(Object.keys(POS_OF));
export const ORIENTS = Object.freeze(['up', 'rev']);
/** `none` 은 UI 이름이고 엔진은 `couple` 로 안다(`FACE_AXES` 에 `none` 키가 없다 · 0329 §2-4). */
const engineFaceOf = (face) => (face === 'none' ? 'couple' : face);
const TARGET_BIRTH = '1985-02-12';
const TARGET_NAME = '민지';
const ME_BIRTH = '1990-05-17';

/**
 * ★칸 하나 — `themeFor`(엔진)로 축을 얻고 `card.meaning[정역][축]`(= `drawSpread` 안의 그 계산)으로
 *   뜻 키를 얻는다. 팩에 없으면 **던진다**(폴백 0).
 * @param {string} face @param {'tension'|'flow'} pos @param {object} card `MAJORS` 의 한 행 @param {'up'|'rev'} orient
 */
export function cellOf(face, pos, card, orient) {
  const { PACK, TAROT } = loadPacks();
  const axis = themeFor(card, engineFaceOf(face)).axis;
  const meaningKey = card.meaning[orient === 'rev' ? 'reversed' : 'upright'][axis];
  const meaning = TAROT[meaningKey];
  if (typeof meaning !== 'string' || !meaning) throw new Error(`cellOf: 팩에 ${meaningKey} 가 없다`);
  const nameKey = cardNameKey(card.id);
  const cardName = TAROT[nameKey];
  if (typeof cardName !== 'string' || !cardName) throw new Error(`cellOf: 팩에 ${nameKey} 가 없다`);
  const posKey = POSITION_KEYS[POS_OF[pos]];
  const positionLabel = PACK[posKey];
  if (typeof positionLabel !== 'string' || !positionLabel) throw new Error(`cellOf: 팩에 ${posKey} 가 없다`);
  return Object.freeze({
    key: `${face}|${pos}|${card.id}|${orient}`,
    face, pos, cardId: card.id, orient, axis, meaningKey, meaning, cardName, positionLabel,
  });
}

/** 도달 집합 전수 — 면 4 × 카드 22 × 정역 2 × 자리 2 = **352**(과제 지시 그대로 · 자리는 뜻을 안 가른다). */
export function buildCells() {
  if (MAJORS.length !== 22) throw new Error(`buildCells: MAJORS ${MAJORS.length} ≠ 22 — 온톨로지가 바뀌었다`);
  const out = [];
  for (const face of FACES) {
    for (const pos of POSITIONS) {
      for (const card of MAJORS) {
        for (const orient of ORIENTS) out.push(cellOf(face, pos, card, orient));
      }
    }
  }
  const keys = new Set(out.map((c) => c.key));
  if (keys.size !== out.length) throw new Error(`buildCells: 키 겹침 ${out.length - keys.size}`);
  return out;
}

/* ── 실렌더 ─────────────────────────────────────────────────────────── */

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); resolve({ server, base: `http://127.0.0.1:${server.address().port}` }); });
  });
}

/**
 * ★한 뷰포트에서 `cells` 전부를 **진짜 궁합 카드 틀**(`#/v2/couple` 이 실제로 그린 ancestor 사슬)
 * 안에서 측정한다. 걸음 ①을 지나(아무 면이나 골라 실제 `.v2-steps__steps > .v2-step` 틀을 세운 뒤)
 * 그 걸음을 **강제로 보이게** 하고(이 자의 관심은 전환이 아니라 틀 자체 — F1~F4·FA1~FA4 가 전환을 본다),
 * `cardPair()`(실제 함수 · 내보낸 것 그대로)로 매 칸을 다시 그려 자리를 바꿔 끼운다.
 * @param {object[]} cells @param {number} viewport 430|360
 * @returns {Promise<{results:object[], errors:string[]}>}
 */
export async function measureViewport(cells, viewport) {
  /* playwright 는 쓸 때 부른다 — 없으면 여기서 던져 `main()` 의 INVALID(2)로 간다(import 시점 1 이 아니라). */
  const { chromium } = await import('playwright');
  /* ★힌팅 끔 — Linux 헤드리스(CI)는 기본 힌팅이 글자 폭을 정수로 올려 3줄 칸 22 개가 4줄로 넘어간다
     (12/02 실측: 같은 코드·같은 글꼴, Docker playwright:noble 은 3줄 58·4줄 22 · 이 인자를 주면 3줄 80·4줄 0 =
     Windows 로컬과 같다). 줄 수의 잣대를 기계 간에 같게 하려고 끈다(윈도는 무시). */
  const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
  const srv = await serve();
  try {
    const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: viewport, height: 1400 } }));
    await fixClock(ctx);
    await ctx.addInitScript((seed) => {
      localStorage.clear();
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    }, { 'lumi:anonId': 'anon_fixed_0329linecap', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME_BIRTH });
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await page.goto(`${srv.base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(TARGET_BIRTH.replace(/-/g, ''), { delay: 5 });
    await page.evaluate(() => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); });   // 0398 FX · 접힌 이름·시 칸을 편다(앞 판 시험들의 OPEN_FOLD 와 같은 글자)
    await page.locator('#v2c-target-name').fill(TARGET_NAME);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.locator('[data-couple-step="tension"]').waitFor({ state: 'attached' });

    /* ⛔재구현 0 — 틀을 짓는 실제 함수를 그대로 부른다. 같은 origin 이라 모듈 캐시가 app.js 가
       이미 올린 것과 **같은 인스턴스**다(중복 실행 0). ★칸 하나씩 그리고(페이지) → 그 칸의 잰 노드를
       CDP 로 묻는다(바깥) — 그려진 글꼴은 페이지 안에서 못 묻는다(CDP 전용 · 0329 §3 B3 qa mutF·mutH). */
    await page.evaluate(async () => {
      const mod = await import('/web/screens/v2-couple-steps.js');
      /* ★전환은 이 자의 관심이 아니다(F1~F4·FA1~FA4 가 본다) — 두 카드 걸음을 강제로 보이게 한다. */
      const host = document.querySelector('[data-couple-step="tension"]');
      if (!host) throw new Error('카드 걸음 host 를 못 찾았다');
      document.querySelectorAll('[data-couple-step]').forEach((el) => { el.hidden = false; });
      window.__linecap = { mod, host };
    });
    const cdp = await openPlatformFontProbe(page);
    const { KO } = loadPacks();
    const batch = [];
    for (const cell of cells) {
      const one = {
        key: cell.key, pos: cell.pos, cardName: cell.cardName, reversed: cell.orient === 'rev',
        meaning: cell.meaning, positionLabel: cell.positionLabel,
      };
      const got = await page.evaluate(async ({ c, meLabel, them }) => {
        const { mod, host } = window.__linecap;
        host.setAttribute('data-couple-step', c.pos);
        const old = host.querySelector('.v2-step__pair');
        const row = mod.cardPair(c.pos, { position: c.positionLabel, cardName: c.cardName, reversed: c.reversed, meaning: c.meaning },
          { me: meLabel, them });
        if (old) old.replaceWith(row); else host.appendChild(row);
        /* ★같은 Range client-rect 방법(M4·`snapshotInPage` 와 같은 식 — 함수가 안 내보내져 다시 쓴다). */
        document.body.getBoundingClientRect();               // 레이아웃 강제 → 글꼴 적재가 걸린다
        await document.fonts.ready;
        const frame = row.querySelector('.v2-step__pair-frame');
        const mean = frame.querySelector('.v2-step__mean');
        document.querySelectorAll('[data-linecap-probe]').forEach((el) => el.removeAttribute('data-linecap-probe'));
        mean.setAttribute('data-linecap-probe', '1');        // CDP 가 집을 표지(이 칸의 잰 노드 하나)
        const r = document.createRange();
        r.selectNodeContents(mean);
        const lines = new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
        const cs = getComputedStyle(mean);
        const faces = [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Noto Sans KR')
          .map((f) => ({ style: f.style, weight: String(f.weight), range: f.unicodeRange, status: f.status }));
        return {
          key: c.key, lines, width: mean.clientWidth, text: mean.textContent,
          fontSize: cs.fontSize, lineHeight: cs.lineHeight, color: cs.color,
          probe: { cls: 'v2-step__mean', text: mean.textContent, first: cs.fontFamily.split(',')[0].trim().replace(/["']/g, ''),
            style: cs.fontStyle, weight: String(cs.fontWeight) },
          faces,
        };
      }, { c: one, meLabel: KO.me, them: TARGET_NAME });
      got.platform = await platformFontsFor(cdp, '[data-linecap-probe]');
      batch.push(got);
    }

    return { results: batch, errors };
  } finally {
    await srv.server.close();
    await browser.close();
  }
}

/**
 * ★글꼴 — 칸마다 ① `fontCoverageProblems`(선언 층 · 덮는 면 loaded) ② `platformFontProblems`(렌더 층 · 그려진
 *   글꼴 런 전부 Noto custom)를 본다(공유 몸 · 재구현 0). 하나라도 모자라면 던진다. ★`platform` 이 없는 행은
 *   **결함으로 센다**(안 물었으면 「통과」가 아니라 「안 봄」이다 — 모르면 터진다).
 */
export function assertFontsLoaded(results) {
  const bad = [];
  for (const row of results) {
    const judged = fontCoverageProblems({ family: 'Noto Sans KR', probes: [row.probe], faces: row.faces });
    if (judged.problems.length) bad.push(`${row.key}: ${judged.problems.join(' / ')}`);
    if (!Array.isArray(row.platform)) { bad.push(`${row.key}: 그려진 글꼴을 안 물었다(platform 없음)`); continue; }
    const pf = platformFontProblems([row.probe.text], row.platform, [`${row.key} v2-step__mean`]);
    if (pf.problems.length) bad.push(`${row.key}: ${pf.problems.join(' / ')}`);
  }
  if (bad.length) throw new Error(`INVALID: 글꼴 적재 실패 ${bad.length}건 — ${bad.slice(0, 5).join(' | ')}`);
}

/** 줄 수 → 칸 수(절대수) 분포. */
export function lineDistribution(results) {
  const dist = {};
  for (const r of results) dist[r.lines] = (dist[r.lines] || 0) + 1;
  return dist;
}

/** `lines > 3` 인 칸의 키 집합(정렬) — `KNOWN_OVER_CAP` 과 맞대는 쪽. */
export function overCapKeys(results) {
  return results.filter((r) => r.lines > 3).map((r) => r.key).sort();
}

/**
 * ★양방향 잠금 — 측정 집합과 `KNOWN_OVER_CAP` 이 **같아야** 한다(둘 중 하나만 늘어도 운다).
 * @returns {{ok:boolean, missing:string[], extra:string[]}} missing = 목록엔 있는데 지금은 안 넘친다 ·
 *   extra = 지금 넘치는데 목록에 없다.
 */
export function compareOverCap(measured, known) {
  const m = new Set(measured);
  const k = new Set(known);
  const missing = [...k].filter((x) => !m.has(x)).sort();
  const extra = [...m].filter((x) => !k.has(x)).sort();
  return { ok: missing.length === 0 && extra.length === 0, missing, extra };
}

/**
 * ★★값 잠금(0329 §3 B3 실측 · `_workspace/0329/linecap/summary.json`) — 거터 고침(B1) 뒤 측정.
 * 비면 「빈 채로 선다」가 참이어야 한다(§2-5 「빈 집합이어도 선다」) · 안 비면 각 키를 여기 적는다.
 */
export const KNOWN_OVER_CAP = Object.freeze([]);

/**
 * 실행 몸 — 종료 코드를 **돌려준다**(`process.exitCode` 는 아래 한 곳에서만 정한다). 던지면 바깥이 INVALID(2)로 받는다.
 * @returns {Promise<number>}
 */
export async function main() {
  const cells = buildCells();
  mkdirSync(OUT, { recursive: true });
  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  console.log(`도달 집합 — 면 ${FACES.length} × 카드 ${MAJORS.length} × 정역 ${ORIENTS.length} × 자리 ${POSITIONS.length} = ${cells.length}`);

  const r430 = await measureViewport(cells, 430);
  if (r430.errors.length) throw new Error(`INVALID: 430 pageerror — ${r430.errors.join(' | ')}`);
  assertFontsLoaded(r430.results);
  writeFileSync(join(OUT, 'cells-430.json'), JSON.stringify(r430.results, null, 1), 'utf8');
  const dist430 = lineDistribution(r430.results);
  say('430 줄 분포(절대수)', JSON.stringify(dist430));
  const exactly3 = r430.results.filter((r) => r.lines === 3).length;
  say('430 줄==3 칸 수(절대)', exactly3);
  const over430 = overCapKeys(r430.results);
  say('430 줄>3 칸 수(절대)', over430.length);

  const r360 = await measureViewport(cells, 360);
  if (r360.errors.length) throw new Error(`INVALID: 360 pageerror — ${r360.errors.join(' | ')}`);
  assertFontsLoaded(r360.results);
  writeFileSync(join(OUT, 'cells-360.json'), JSON.stringify(r360.results, null, 1), 'utf8');
  const dist360 = lineDistribution(r360.results);
  say('360 줄 분포(절대수 · 참고)', JSON.stringify(dist360));

  const cmp = compareOverCap(over430, KNOWN_OVER_CAP);
  const summary = {
    cells: cells.length, viewport430: { dist: dist430, exactly3, overCap: over430 },
    viewport360: { dist: dist360 }, knownOverCap: KNOWN_OVER_CAP, compare: cmp,
  };
  writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log('');
  if (!cmp.ok) {
    console.log(`✗ KNOWN_OVER_CAP 불일치 — missing(목록에만 있음) ${cmp.missing.length} · extra(지금만 넘침) ${cmp.extra.length}`);
    for (const x of cmp.missing) console.log(`  missing: ${x}`);
    for (const x of cmp.extra) console.log(`  extra:   ${x}`);
    console.log(`산출: ${OUT}`);
    return exitForCompare(cmp);
  }
  say('KNOWN_OVER_CAP 일치', `${over430.length === 0 ? '빈 집합' : `${over430.length}개`} 로 선다`);
  say('산출', OUT);
  console.log('');
  console.log('PASS(측정)');
  return exitForCompare(cmp);
}

if (isMain(import.meta.url)) {
  main().then((code) => { process.exitCode = code; }, (err) => {
    console.error(`INVALID(${EXIT.INVALID}): ${err && err.stack ? err.stack : err}`);
    process.exitCode = EXIT.INVALID;
  });
}
