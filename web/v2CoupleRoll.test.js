import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { afterCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
/**
 * 궁합 면 걸음 ① **굴린 뒤** 잠금 — ★판정 `0332 §9-1` D3 · §9 네 자리 결정 1 · 컴프 RC21-I `13b`(굴린 뒤) · 정본 `7e` ④(굴리기 전).
 *
 *   13b(굴린 뒤): 주사위는 **멈춘 그림**(눈 다섯 · 그 자리) · 아래 라벨 「끌림」 + `{attract}` 한 줄 · 주 버튼 「다음」 ·
 *     `{interp}` 0 · 풀이 위 가름선 0 · 두 카드(「나의 오늘」·「{상대 이름}의 오늘」 · 같은 슬롯 `{signal0}` · 오른쪽에만 「상대의 오늘 보기 ›」) 남음.
 *   7e ④(굴리기 전): 두 카드 · 가름선 · 질문 · 주사위(마름모 그림) · 주 버튼 「굴리기」 — 라벨 · `{attract}` 0.
 *   §9 결정 1: 주사위 눈 = **그림** · `{attract}` 와 짝 0(`web/screens/v2-shapes.js` `DICE_PIPS.acted`).
 *
 *   R0 대조군·글꼴 — 컴프 두 판을 직접 렌더해 잰다(13b 라벨 1 · `{attract}` 1 · `{interp}` 0 · 7e ④ 라벨 0) · 코드 글꼴 적재(`web/v2FontProbe.js`) · pageerror 0.
 *   R1 굴리기 전 = 7e ④ — 주사위 몸·마름모 옷 · 주 버튼 글자 = 컴프 = ko · 라벨·본문·「다음」 안 보임 · 두 카드 섬.
 *   R2 굴린 뒤 주사위 = 13b — 같은 노드 자리 · 몸 옷 · 눈 다섯 자리(열·행)·크기·색.
 *   R3 굴린 뒤 라벨 + `{attract}` — 라벨 하나 = ko 키 = 컴프 · 바로 다음 = 본문(팩 값 그대로) · 라벨 옷 = 컴프 · `{interp}`·풀이 라벨 0.
 *   R4 두 카드 — 굴리기 전·뒤 둘 다 2 · 라벨 글자 · `{signal0}` = 그 사람 트레이스의 팩 값 · 링크 = 오른쪽에만 1 · 글자 = 컴프 = ko · 옷 = 컴프.
 *   R5 차례 = 13b — 카드 → 가름선 → 질문 → 주사위 → 라벨 → 본문 → 「다음」 · 「다음」 글자 = 컴프 = ko · 「굴리기」 숨음 · 가름선 하나.
 *   R6 ★눈 ↛ `{attract}` — 끌림 갈래가 다른 두 표본(엔진으로 갈래가 다름을 먼저 단언)에서 눈 자리가 같다.
 *   R7 용신 없음 판(끌림 걸음 0) — 주사위 · 카드 · 「굴리기」 · 끌림 라벨 0 · 남은 걸음이 첫 걸음으로 선다(0332 §9-1 D3 수락).
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값**(13b = `_comp-import/incoming/RC21-I-couple.dc.html` · 7e = `_comp-import/live-Lumi-v2.dc.html`) — ⛔값을 이 파일에 베끼지 않는다.
 * ⚠️★**이 자가 안 보는 것**: 라벨 + `{attract}` 를 감싼 **흰 카드 틀**의 옷·자리(0334 §3 B5 — web/v2CoupleWhiteCard.test.js 가 든다 ·
 *   이 자는 라벨 → 본문이 그 틀 안 형제인지만 R5 에서 본다) ·
 *   세로 사이(카드↔가름선↔질문↔주사위 — 라벨→본문 12 만 잰다 · 주사위 → 흰 틀은 WhiteCard W2) · 질문 글자 옷 · 머리·레일 ·
 *   카드의 폭·높이({signal0} 실글자 대 컴프 자리 칩 — 글자 길이가 다르다 · 사이 9 · 안쪽 · 테두리는 잰다) · {signal0} 글자 옷 ·
 *   그 사람 보기 링크가 가서 무엇을 보이는가(그 면은 생일을 다시 받는다 — 이 회차 밖) · 360 뷰포트 · vi · 다크 · 면 고른 길(표본 전부 「고르지 않음」) ·
 *   굴린 상태의 저장·복원(0334 §3 B1 — 같은 키 안 `tool.rolled` · 복원은 별도 실렌더 자가 든다 · 여기는 매 표본 저장소를 비운다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { rotateLine } from './v2CoupleRotate.js';
import { FIXED_DATE } from '../tools/harness-clock.mjs';
import { attractKeyOf } from './screens/v2-couple-steps.js';
import { ATTRACT } from './v2CoupleKeys.js';
import { signal0KeyOf } from './v2CuriousKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
/* 2026-12-14 (f) — 본문은 날마다 다른 표현이 선다. 기대 글자도 같은 날·같은 두 사람 값으로 고른다. */
const ALT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/couplealt.json'), 'utf8'));
const COMP_13B = 'incoming/RC21-I-couple.dc.html';
const COMP_7E = 'live-Lumi-v2.dc.html';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** ★명세 키 — ⛔글자는 여기 없다(키 값과 컴프가 따로 대조된다). */
export const LABEL_KEY = 'v2steps.coupleStepLabel.attract';
const ROLL_KEY = 'v2steps.coupleDice'; // RC39 7e-r2 전용 키. 주사위 옷은 기존 판 그대로.
const NEXT_KEY = 'v2steps.next';
const LINK_KEY = 'v2steps.curiousEnter';
const ME_KEY = 'v2steps.myToday';
const THEM_KEY = 'v2steps.theirToday';
const NAME_KEY = 'v2steps.namePlaceholder';

export function keyValue(dict, key) {
  return key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), dict);
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

/* 세 표본 — 끌림 갈래 no:yes · yes:yes · 끌림 없음(나의 용신 없음). 갈래는 R6 이 엔진으로 먼저 단언한다. */
const SAMPLES = Object.freeze({
  noYes: { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', face: 'none' },
  yesYes: { me: { birth: '1990-05-17', hour: 10 }, target: '1992-03-03', face: 'none' },
  noAttract: { me: { birth: '1960-01-06' }, target: '1985-02-12', face: 'none' },
});

/** 그 표본의 기대 글자 — 엔진 + 팩(화면과 따로 계산한다 · ⛔화면 코드를 안 부른다). */
function expected(s) {
  const p = judgePair(s.me, { birth: s.target }, FIXED_DATE);
  const sup = p.relation.natal.aToB;
  return {
    attractKey: sup ? attractKeyOf(sup) : null,
    attract: sup ? rotateLine(PACK[ATTRACT[attractKeyOf(sup)]], ATTRACT[attractKeyOf(sup)],
      { alt: ALT, pairId: pairDeckId(`p:${s.me.birth}`, `p:${s.target}`), date: FIXED_DATE }) : null,
    signal0: { me: PACK[signal0KeyOf(p.a)], them: PACK[signal0KeyOf(p.b)] },
  };
}

/** 컴프 판 하나(굴리기 전·뒤 공통 측정). 페이지 안 · 바깥 변수 0. */
function compFrameInPage(spec) {
  const round = (v) => Math.round(v * 100) / 100;
  const board = document.getElementById(spec.board);
  if (!board) return { error: `no board ${spec.board}` };
  const frames = [...board.querySelectorAll('div')].filter((d) => d.style.width === '430px' && d.style.minHeight);
  const frame = frames.find((f) => {
    const cap = f.previousElementSibling;
    return cap && cap.textContent.trim().startsWith(spec.caption);
  });
  if (!frame) return { error: `no frame ${spec.board} ${spec.caption} (frames ${frames.length})` };
  const kids = [...frame.children];
  const die = [...frame.querySelectorAll('span')].find((s) => s.style.width === '96px' && s.style.height === '96px');
  const cardsRow = kids.find((k) => k.children.length === 2 && k.textContent.includes('{signal0}'));
  const rules = kids.filter((k) => k.children.length === 0 && !k.textContent.trim() && k.getBoundingClientRect().height <= 2 && k.getBoundingClientRect().height > 0);
  const q = kids.find((k) => /\{q_/.test(k.textContent));
  const label = frame.querySelector('[data-role="pairLabel"]');
  const button = frame.querySelector('button');
  const box = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: round(r.width), h: round(r.height), radius: cs.borderRadius, bg: cs.backgroundColor, bgImage: cs.backgroundImage,
      borderW: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: cs.borderTopColor, shadow: cs.boxShadow, transform: cs.transform };
  };
  const font = (el) => {
    const cs = getComputedStyle(el);
    return { size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, color: cs.color };
  };
  const pips = die ? [...die.children].map((p) => ({ col: getComputedStyle(p).gridColumnStart, row: getComputedStyle(p).gridRowStart, ...box(p) })) : null;
  const cards = cardsRow ? [...cardsRow.children].map((card) => {
    const head = card.firstElementChild;
    const dot = head.firstElementChild;
    const text = head.lastElementChild;
    const slot = head.nextElementSibling;
    const link = card.querySelector('a');
    const cs = getComputedStyle(card);
    return {
      ...box(card), padding: cs.padding,
      label: { text: text.textContent, ...font(text) },
      dot: { w: round(dot.getBoundingClientRect().width), bg: getComputedStyle(dot).backgroundColor, radius: getComputedStyle(dot).borderRadius },
      dotToText: round(text.getBoundingClientRect().left - dot.getBoundingClientRect().right),
      slot: slot ? slot.textContent : null,
      link: link ? { text: link.textContent, ...font(link), minHeight: getComputedStyle(link).minHeight } : null,
    };
  }) : null;
  const cardsGap = cards && cardsRow ? round(cardsRow.children[1].getBoundingClientRect().left - cardsRow.children[0].getBoundingClientRect().right) : null;
  let lab = null;
  if (label) {
    const cs = getComputedStyle(label);
    const dot = label.previousElementSibling;
    const row = label.parentElement;
    const next = row.nextElementSibling;
    lab = {
      text: label.textContent,
      font: { size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, color: cs.color },
      dot: { w: round(dot.getBoundingClientRect().width), h: round(dot.getBoundingClientRect().height), bg: getComputedStyle(dot).backgroundColor, radius: getComputedStyle(dot).borderRadius },
      dotToText: round(label.getBoundingClientRect().left - dot.getBoundingClientRect().right),
      next: next ? next.textContent.trim() : null,
      rowToNext: next ? round(next.getBoundingClientRect().top - row.getBoundingClientRect().bottom) : null,
    };
  }
  const idx = (el) => (el ? kids.findIndex((k) => k === el || k.contains(el)) : -1);
  return {
    die: die ? box(die) : null, pips,
    cards, cardsGap,
    rules: rules.length, rule: rules[0] ? box(rules[0]) : null,
    label: lab,
    labels: frame.querySelectorAll('[data-role="pairLabel"]').length,
    attractSlots: (frame.textContent.match(/\{attract\}/g) || []).length,
    interpSlots: (frame.textContent.match(/\{interp\}/g) || []).length,
    button: button ? button.textContent.trim() : null,
    order: { cards: idx(cardsRow), rule: idx(rules[0]), q: idx(q), die: idx(die), label: idx(label), button: idx(button) },
  };
}

/** 코드 — 지금 보이는 걸음 ①(굴리기 전 또는 뒤). 페이지 안 · 바깥 변수 0. */
function codeStepOneInPage() {
  const round = (v) => Math.round(v * 100) / 100;
  const vis = (el) => !!el && el.getBoundingClientRect().height > 0;
  const root = document.querySelector('.v2-steps--couple');
  const visibleStep = [...root.querySelectorAll('[data-couple-step]')].find(vis);
  const step = root.querySelector('[data-couple-step="attract"]');
  const all = {
    dice: root.querySelectorAll('.v2-shape--dice').length,
    cards: [...root.querySelectorAll('.v2-couple__today-card')].filter(vis).length,
    rolls: [...root.querySelectorAll('.v2-step__act')].filter(vis).length,
    attractStep: !!step,
    firstStep: visibleStep ? visibleStep.getAttribute('data-couple-step') : null,
  };
  if (!step || !vis(step)) return { step: null, all };
  const kids = [...step.children].filter(vis);
  const box = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: round(r.width), h: round(r.height), radius: cs.borderRadius, bg: cs.backgroundColor, bgImage: cs.backgroundImage,
      borderW: cs.borderTopWidth, borderStyle: cs.borderTopStyle, borderColor: cs.borderTopColor, shadow: cs.boxShadow, transform: cs.transform };
  };
  const font = (el) => {
    const cs = getComputedStyle(el);
    return { size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, color: cs.color };
  };
  const die = step.querySelector('.v2-shape--dice');
  const pips = die ? [...die.children].map((p) => ({ col: getComputedStyle(p).gridColumnStart, row: getComputedStyle(p).gridRowStart, cell: p.getAttribute('data-cell'), ...box(p) })) : null;
  const cards = [...step.querySelectorAll('.v2-couple__today-card')].filter(vis).map((card) => {
    const label = card.querySelector('.v2-couple__today-label');
    const slot = card.querySelector('.v2-couple__today-signal');
    const link = card.querySelector('a');
    const b = getComputedStyle(label, '::before');
    const cs = getComputedStyle(card);
    const range = document.createRange();
    range.selectNodeContents(label);
    const tr = range.getBoundingClientRect();
    const lr = label.getBoundingClientRect();
    return {
      ...box(card), padding: cs.padding, side: card.getAttribute('data-side'),
      label: { text: label.textContent, ...font(label) },
      dot: { w: round(parseFloat(b.width) || 0), bg: b.backgroundColor, radius: b.borderRadius },
      dotToText: round(tr.left - lr.left - (parseFloat(b.width) || 0)),
      slot: slot ? slot.textContent : null,
      link: link ? { text: link.textContent, ...font(link), minHeight: getComputedStyle(link).minHeight, href: link.getAttribute('href') } : null,
      links: card.querySelectorAll('a').length,
    };
  });
  const cardEls = [...step.querySelectorAll('.v2-couple__today-card')].filter(vis);
  const cardsGap = cardEls.length === 2 ? round(cardEls[1].getBoundingClientRect().left - cardEls[0].getBoundingClientRect().right) : null;
  const rules = [...step.querySelectorAll('.v2-couple__today-rule')].filter(vis);
  const label = [...step.querySelectorAll('.v2-step__step-label')].filter(vis);
  const body = step.querySelector(':scope > .v2-couple__card > .v2-step__body');   // ★흰 카드 틀 안(0334 §3 B5 · 13b)
  const roll = step.querySelector('.v2-step__act');
  const next = step.querySelector('.v2-step__next');
  const q = step.querySelector('.v2-step__q');
  let lab = null;
  if (label[0]) {
    const el = label[0];
    const cs = getComputedStyle(el);
    const b = getComputedStyle(el, '::before');
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const tr = range.getBoundingClientRect();
    const nx = el.nextElementSibling;
    lab = {
      text: el.textContent,
      font: { size: cs.fontSize, weight: cs.fontWeight, spacing: cs.letterSpacing, color: cs.color },
      dot: { w: round(parseFloat(b.width) || 0), h: round(parseFloat(b.height) || 0), bg: b.backgroundColor, radius: b.borderRadius },
      dotToText: round(tr.left - r.left - (parseFloat(b.width) || 0)),
      next: nx ? [...nx.classList].join(' ') : null,
      nextText: nx ? nx.textContent : null,
      rowToNext: nx ? round(nx.getBoundingClientRect().top - r.bottom) : null,
    };
  }
  const idx = (el) => (el && vis(el) ? kids.findIndex((k) => k === el || k.contains(el)) : -1);
  return {
    step: 'attract', all,
    die: die ? box(die) : null, dieVariant: die ? [...die.classList].filter((c) => c.startsWith('v2-shape--')).join(' ') : null,
    pips, cards, cardsGap,
    rules: rules.length, rule: rules[0] ? box(rules[0]) : null,
    label: lab, labels: label.length,
    bodyVisible: vis(body), bodyText: body ? body.textContent : null,
    interpLabels: step.querySelectorAll('.v2-step__interp-label').length,
    interps: step.querySelectorAll('.v2-step__interp').length,
    rollVisible: vis(roll), rollText: roll ? roll.textContent : null,
    nextVisible: vis(next), nextText: next ? next.textContent : null,
    order: { cards: idx(cardEls[0]), rule: idx(rules[0]), q: idx(q), die: idx(die), label: idx(label[0]), body: idx(body), next: idx(next) },
    /* ★라벨 · {attract} 는 흰 카드 틀 하나 안이다(0334 §3 B5 · 13b) — 걸음 자식 차례로는 둘이 같은 자리(틀)라 틀 안 차례를 따로 든다. */
    labelThenBody: !!(label[0] && body && label[0].nextElementSibling === body && label[0].parentElement === body.parentElement
      && label[0].parentElement.classList.contains('v2-couple__card')),
    probes: [...step.querySelectorAll('.v2-step__step-label, .v2-couple__today-label, .v2-couple__today-link')].filter(vis).map((el) => {
      const cs = getComputedStyle(el);
      return { cls: [...el.classList].join(' '), text: el.textContent, first: cs.fontFamily.split(',')[0].trim().replace(/["']/g, ''),
        style: cs.fontStyle, weight: String(cs.fontWeight), size: cs.fontSize };
    }),
  };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { fontsInPage } = await import('./v2FontProbe.js');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const comp = {};
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const cpage = await cctx.newPage();
      await cpage.goto(`${base}/_comp-import/${COMP_13B}`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      comp.after = await cpage.evaluate(compFrameInPage, { board: '13b', caption: '①' });
      await cpage.goto(`${base}/_comp-import/${COMP_7E}`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      comp.before = await cpage.evaluate(compFrameInPage, { board: '7e', caption: '④' });
      await cctx.close();

      const code = {};
      for (const [name, s] of Object.entries(SAMPLES)) {
        const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
        await fixClock(ctx);
        const seed = { 'lumi:anonId': 'anon_fixed_0332d3', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth };
        if (s.me.hour != null) seed['lumi:selfBirthHour'] = String(s.me.hour);
        seed['lumi:flagOverrides'] = JSON.stringify({ v2Art: false, v2Category4: false }); // 컴프 대조(옛 그림) — v2Art 끔 고정
        await ctx.addInitScript((sd) => {
          localStorage.clear();
          for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
        }, seed);
        const page = await ctx.newPage();
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
        await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
        await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
        await page.locator('#v2c-target').click();
        await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
        await page.locator('.v2-skeleton__go').click();
        await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().waitFor({ state: 'visible' });
        await page.locator(`.v2-steps__picker [data-face="${s.face}"]`).first().click();
        await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
        const f0 = await page.evaluate(fontsInPage);
        const before = await page.evaluate(codeStepOneInPage);
        let after = null;
        let f1 = null;
        const roll = page.locator('[data-couple-step="attract"] .v2-step__act');
        if (before.step && await roll.count() && await roll.first().isVisible()) {
          await roll.first().click();
          f1 = await page.evaluate(fontsInPage);
          after = await page.evaluate(codeStepOneInPage);
        }
        code[name] = { before, after, errors, faces: (f1 || f0).faces, family: f0.family };
        await ctx.close();
      }
      return { comp, code };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

/**
 * ★정규화 목록(실행 규칙 5 — 세고 적는다) · **하나**:
 *   N1 그라디언트 두 칸의 기본 자리 「 0%」·「 100%」 — 토큰(`--v2-compat-object-fill`)은 자리를 적고 컴프 인라인은 안 적는다.
 *      뜻은 같다(CSS 기본 자리 = 처음 0% · 끝 100%) · Chromium 이 적힌 그대로 직렬화해 글자만 다르다. 두 칸일 때만 벗긴다.
 */
export const NORMALIZATIONS = Object.freeze(['N1 gradient default stops 0%/100% (two stops only)']);
export function normGradient(s) {
  if (typeof s !== 'string' || !s.startsWith('linear-gradient(')) return s;
  const stops = s.slice(s.indexOf(',') + 1, -1).split(/,(?![^(]*\))/);
  if (stops.length !== 2) return s;
  return s.replace(/ 0%,(?![^(]*\))/, ',').replace(/ 100%\)$/, ')');
}
const normBox = (b) => (b ? { ...b, bgImage: normGradient(b.bgImage) } : b);

/** 원자료 — 전부(요약 줄이 아니라 이것을 3 회 비교한다). */
const raw = (r) => ({ comp: r.comp, code: Object.fromEntries(Object.entries(r.code).map(([k, v]) => [k, { before: v.before, after: v.after, errors: v.errors }])) });
const withAttract = (r) => Object.entries(r.code).filter(([name]) => expected(SAMPLES[name]).attract);

test('R0 ★대조군·글꼴 — 13b 라벨 1·{attract} 1·{interp} 0·가름선 1 · 7e ④ 라벨 0 · 글꼴 커버리지 · pageerror 0', { skip: SKIP }, async (t) => {
  const r = await walk();
  t.diagnostic(`RAW ${JSON.stringify(raw(r))}`);
  t.diagnostic(`NORMALIZATIONS ${NORMALIZATIONS.length} ${JSON.stringify(NORMALIZATIONS)}`);
  assert.equal(normGradient('linear-gradient(160deg, rgb(1, 2, 3) 0%, rgb(4, 5, 6) 100%)'), 'linear-gradient(160deg, rgb(1, 2, 3), rgb(4, 5, 6))', 'N1 이 기본 자리를 못 벗긴다');
  assert.equal(normGradient('linear-gradient(160deg, rgb(1, 2, 3) 10%, rgb(4, 5, 6) 90%)'), 'linear-gradient(160deg, rgb(1, 2, 3) 10%, rgb(4, 5, 6) 90%)', 'N1 이 기본 아닌 자리를 벗겼다');
  for (const k of ['after', 'before']) assert.equal(r.comp[k].error, undefined, `컴프 ${k} ${r.comp[k].error}`);
  const a = r.comp.after;
  const b = r.comp.before;
  assert.equal(a.labels, 1, '컴프 13b 라벨 수 — 대조군이 썩었다');
  assert.equal(a.attractSlots, 1, '컴프 13b {attract} 수');
  assert.equal(a.interpSlots, 0, '컴프 13b {interp} 수');
  assert.equal(a.rules, 1, '컴프 13b 가름선 수(카드 ↔ 질문 하나)');
  assert.equal(a.pips.length, 5, '컴프 13b 눈 수');
  assert.equal(a.cards.length, 2, '컴프 13b 카드 수');
  assert.equal(b.labels, 0, '컴프 7e ④ 라벨 수');
  assert.equal(b.attractSlots, 0, '컴프 7e ④ {attract} 수');
  assert.equal(b.cards.length, 2, '컴프 7e ④ 카드 수');
  assert.ok(b.die && b.pips.length === 1, '컴프 7e ④ 주사위 안 마름모 하나');
  const { fontCoverageProblems } = await import('./v2FontProbe.js');
  for (const [name, v] of Object.entries(r.code)) {
    assert.deepEqual(v.errors, [], `${name} pageerror`);
    for (const st of [v.before, v.after]) {
      if (!st || !st.probes || !st.probes.length) continue;
      const cov = fontCoverageProblems({ family: v.family, faces: v.faces, probes: st.probes });
      assert.deepEqual(cov.problems, [], `${name} 글꼴`);
    }
  }
  assert.ok(withAttract(r).length >= 2, '끌림 표본 둘 이상');
});

test('R1 ★굴리기 전 = 7e ④ — 주사위·마름모 옷 · 「굴리기」 = 컴프 = ko · 라벨·본문·「다음」 0 · 카드 둘', { skip: SKIP }, async () => {
  const r = await walk();
  const c = r.comp.before;
  assert.equal(keyValue(KO, 'v2steps.actDice'), c.button, '옛 7e ④ 대조군·오늘 면 공용 글자 보존');
  assert.equal(keyValue(KO, ROLL_KEY), '주사위 굴리기');
  for (const [name, v] of withAttract(r)) {
    const m = v.before;
    assert.ok(m.step, `${name} 걸음 ① 이 안 보인다`);
    assert.ok(m.die, `${name} 굴리기 전 주사위 0`);
    const { transform: _t, ...die } = normBox(m.die);
    const { transform: _c, ...cdie } = normBox(c.die);
    assert.deepEqual(die, cdie, `${name} 굴리기 전 주사위 몸 ≠ 7e ④`);
    assert.equal(m.pips.length, 1, `${name} 굴리기 전 주사위 안 그림 수 ${m.pips.length}(7e ④ = 마름모 하나)`);
    const { col: _1, row: _2, cell: _3, ...gem } = m.pips[0];
    const { col: _4, row: _5, ...cgem } = c.pips[0];
    assert.deepEqual(gem, cgem, `${name} 마름모 ≠ 7e ④`);
    assert.equal(m.rollVisible, true, `${name} 「굴리기」 안 보임`);
    assert.equal(m.rollText, keyValue(KO, ROLL_KEY), `${name} 주 버튼 글자 ≠ RC39 7e-r2`);
    assert.equal(m.labels, 0, `${name} 굴리기 전 라벨 ${m.labels}`);
    assert.equal(m.bodyVisible, false, `${name} 굴리기 전 {attract} 보임`);
    assert.equal(m.nextVisible, false, `${name} 굴리기 전 「다음」 보임`);
    assert.equal(m.cards.length, 2, `${name} 굴리기 전 카드 ${m.cards.length}`);
  }
});

test('R2 ★굴린 뒤 주사위 = 13b — 몸 옷 · 눈 다섯 자리·크기·색', { skip: SKIP }, async () => {
  const r = await walk();
  const c = r.comp.after;
  for (const [name, v] of withAttract(r)) {
    const m = v.after;
    assert.ok(m && m.step, `${name} 굴린 뒤 걸음 ① 없음`);
    assert.ok(m.die, `${name} 굴린 뒤 주사위 0 — 멈춘 그림으로 남아야 한다`);
    assert.equal(m.all.dice, 1, `${name} 주사위 ${m.all.dice} 개`);
    assert.deepEqual(normBox(m.die), normBox(c.die), `${name} 굴린 뒤 주사위 몸 ≠ 13b`);
    assert.deepEqual(m.pips.map(({ cell, ...p }) => p), c.pips, `${name} 눈 ≠ 13b`);
  }
});

test('R3 ★굴린 뒤 라벨 「끌림」 + {attract} — 글자 = ko = 컴프 · 바로 다음 = 본문 · 옷 = 컴프 · 풀이 0', { skip: SKIP }, async () => {
  const r = await walk();
  const c = r.comp.after.label;
  assert.equal(keyValue(KO, LABEL_KEY), afterCoupleCopy(LABEL_KEY, c.text), `ko ${LABEL_KEY} ≠ 13b 라벨`);
  const vi = keyValue(VI, LABEL_KEY);
  assert.equal(typeof vi, 'string', `vi ${LABEL_KEY} 없음`);
  assert.ok(vi.startsWith('[VI-TODO]'), `vi ${LABEL_KEY} 가 [VI-TODO] 스텁이 아니다`);
  assert.equal(c.next, '{attract}', '컴프 13b 라벨 다음 — 대조군 전제');
  for (const [name, v] of withAttract(r)) {
    const m = v.after;
    const want = expected(SAMPLES[name]);
    assert.equal(m.labels, 1, `${name} 굴린 뒤 라벨 ${m.labels}`);
    assert.equal(m.label.text, afterCoupleCopy(LABEL_KEY, c.text), `${name} 라벨 글자`);
    assert.equal(m.label.next, 't-body v2-step__body', `${name} 라벨 다음이 본문이 아니다(${m.label.next})`);
    assert.equal(m.bodyVisible, true, `${name} {attract} 안 보임`);
    assert.equal(m.bodyText, want.attract, `${name} {attract} 글자 ≠ 팩 ${want.attractKey}`);
    assert.deepEqual(m.label.font, c.font, `${name} 라벨 글자 옷`);
    assert.deepEqual(m.label.dot, c.dot, `${name} 라벨 점`);
    assert.equal(m.label.dotToText, c.dotToText, `${name} 점→글자`);
    assert.equal(m.label.rowToNext, c.rowToNext, `${name} 라벨 → {attract}`);
    assert.equal(m.interpLabels, 0, `${name} 풀이 라벨 ${m.interpLabels}`);
    assert.equal(m.interps, 0, `${name} {interp} ${m.interps}`);
  }
});

test('R4 ★두 카드 — 굴리기 전·뒤 둘 · {signal0} = 그 사람 팩 값 · 링크는 오른쪽에만 · 글자·옷 = 컴프', { skip: SKIP }, async () => {
  const r = await walk();
  const { DOORS } = await import('./screens/v2-door.js');
  const curious = DOORS.find((d) => d.id === 'couple/curious').hash;
  for (const k of ['before', 'after']) {
    const c = r.comp[k];
    assert.equal(keyValue(KO, ME_KEY), afterCoupleCopy(ME_KEY, c.cards[0].label.text), `컴프 ${k} 왼쪽 라벨 ≠ ko ${ME_KEY}`);
    assert.equal(afterCoupleCopy(THEM_KEY, c.cards[1].label.text.replace('{상대 이름}', '{name}')).replace('{name}', '{상대 이름}'), keyValue(KO, THEM_KEY).replace('{name}', '{상대 이름}'), `컴프 ${k} 오른쪽 라벨`);
    assert.equal(c.cards[0].link, null, `컴프 ${k} 왼쪽 링크 — 대조군 전제`);
    assert.equal(c.cards[1].link.text, keyValue(KO, LINK_KEY), `컴프 ${k} 링크 ≠ ko ${LINK_KEY}`);
    for (const [name, v] of withAttract(r)) {
      const m = v[k];
      assert.ok(m && m.step, `${name}/${k} 걸음 ① 없음`);
      const want = expected(SAMPLES[name]);
      assert.equal(m.cards.length, 2, `${name}/${k} 카드 ${m.cards.length}`);
      assert.deepEqual(m.cards.map((x) => x.side), ['me', 'them'], `${name}/${k} 카드 차례`);
      assert.equal(m.cards[0].label.text, keyValue(KO, ME_KEY), `${name}/${k} 왼쪽 라벨`);
      assert.equal(m.cards[1].label.text, keyValue(KO, THEM_KEY).replace('{name}', keyValue(KO, NAME_KEY)), `${name}/${k} 오른쪽 라벨`);
      assert.equal(m.cards[0].slot, want.signal0.me, `${name}/${k} 나의 {signal0}`);
      assert.equal(m.cards[1].slot, want.signal0.them, `${name}/${k} 상대의 {signal0}`);
      assert.equal(m.cards[0].links, 0, `${name}/${k} 왼쪽 링크 ${m.cards[0].links}`);
      assert.equal(m.cards[1].links, 1, `${name}/${k} 오른쪽 링크 ${m.cards[1].links}`);
      assert.equal(m.cards[1].link.text, c.cards[1].link.text, `${name}/${k} 링크 글자`);
      assert.equal(m.cards[1].link.href, curious, `${name}/${k} 링크 주소`);
      assert.equal(m.cardsGap, c.cardsGap, `${name}/${k} 카드 사이`);
      for (const i of [0, 1]) {
        const x = m.cards[i];
        const y = c.cards[i];
        const at = `${name}/${k}/${x.side}`;
        for (const f of ['radius', 'bg', 'borderW', 'borderStyle', 'borderColor', 'padding']) assert.equal(x[f], y[f], `${at} 카드 ${f}`);
        const { text: _a, ...xl } = x.label;
        const { text: _b, ...yl } = y.label;
        assert.deepEqual(xl, yl, `${at} 라벨 옷`);
        assert.deepEqual(x.dot, y.dot, `${at} 점`);
        assert.equal(x.dotToText, y.dotToText, `${at} 점→글자`);
      }
      const { text: _l1, href: _h, ...xlink } = m.cards[1].link;
      const { text: _l2, ...ylink } = c.cards[1].link;
      assert.deepEqual(xlink, ylink, `${name}/${k} 링크 옷`);
    }
  }
});

test('R5 ★차례 = 13b — 카드 → 가름선 → 질문 → 주사위 → 라벨 → 본문 → 「다음」 · 「다음」 = 컴프 = ko', { skip: SKIP }, async () => {
  const r = await walk();
  const c = r.comp.after;
  const co = c.order;
  assert.ok(co.cards < co.rule && co.rule < co.q && co.q < co.die && co.die < co.label && co.label < co.button, `컴프 13b 차례 전제 ${JSON.stringify(co)}`);
  assert.equal(keyValue(KO, NEXT_KEY), c.button, `ko ${NEXT_KEY} ≠ 13b 주 버튼`);
  for (const [name, v] of withAttract(r)) {
    const m = v.after;
    const o = m.order;
    assert.ok(Object.values(o).every((x) => x >= 0), `${name} 차례 자리 없음 ${JSON.stringify(o)}`);
    /* ★0334 §3 B5 — 라벨 · 본문은 흰 카드 틀 하나(컴프 13b 도 라벨이 카드 안이라 co.label = 카드 자리) → 걸음 차례에서 같은 자리 ·
       틀 안 차례(라벨 → 본문)는 labelThenBody 가 든다. 앞 판의 `o.label < o.body`(맨몸 형제)는 이 꼴로 바뀌었다. */
    assert.ok(o.cards < o.rule && o.rule < o.q && o.q < o.die && o.die < o.label && o.label === o.body && o.body < o.next,
      `${name} 차례 ${JSON.stringify(o)}`);
    assert.equal(m.labelThenBody, true, `${name} 흰 카드 틀 안 라벨 → {attract} 아님`);
    assert.equal(m.rules, 1, `${name} 가름선 ${m.rules}(카드 ↔ 질문 하나 · 풀이 위 0)`);
    assert.equal(m.rule.borderColor === c.rule.borderColor || m.rule.bg === c.rule.bg, true, `${name} 가름선 색`);
    assert.equal(m.rule.h, c.rule.h, `${name} 가름선 두께`);
    assert.equal(m.nextVisible, true, `${name} 「다음」 안 보임`);
    assert.equal(m.nextText, c.button, `${name} 「다음」 글자`);
    assert.equal(m.rollVisible, false, `${name} 굴린 뒤에도 「굴리기」 보임`);
  }
});

test('R6 ★눈 ↛ {attract} — 끌림 갈래가 다른 두 표본에서 눈 자리가 같다(§9 결정 1)', { skip: SKIP }, async () => {
  const r = await walk();
  const keys = withAttract(r).map(([name]) => expected(SAMPLES[name]).attractKey);
  assert.ok(new Set(keys).size >= 2, `표본 끌림 갈래 ${keys} — 하나뿐이면 짝을 못 가른다`);
  const cells = withAttract(r).map(([name, v]) => ({ name, cells: v.after.pips.map((p) => `${p.col}${p.row}`).join(' ') }));
  assert.equal(new Set(cells.map((x) => x.cells)).size, 1, `눈 자리가 갈래마다 다르다 ${JSON.stringify(cells)}`);
  const comp = r.comp.after.pips.map((p) => `${p.col}${p.row}`).join(' ');
  assert.equal(cells[0].cells, comp, '눈 자리 ≠ 13b');
});

test('R7 용신 없음 판(끌림 걸음 0) — 주사위·카드·「굴리기」·끌림 라벨 0 · 남은 걸음이 첫 걸음',{ skip: SKIP }, async () => {
  const r = await walk();
  const v = r.code.noAttract;
  assert.equal(expected(SAMPLES.noAttract).attract, null, '표본 전제 — 끌림이 서면 안 된다');
  assert.equal(v.before.step, null, '끌림 걸음이 섰다');
  assert.equal(v.before.all.attractStep, false, '끌림 걸음 노드가 있다');
  assert.equal(v.before.all.dice, 0, `주사위 ${v.before.all.dice}`);
  assert.equal(v.before.all.cards, 0, `카드 ${v.before.all.cards}`);
  assert.equal(v.before.all.rolls, 0, `「굴리기」 ${v.before.all.rolls}`);
  assert.ok(v.before.all.firstStep && v.before.all.firstStep !== 'attract', `첫 걸음 ${v.before.all.firstStep} — 남은 걸음이 서야 한다(막다른 길 0)`);
  assert.equal(v.after, null, '굴린 뒤 상태가 있다');
});
