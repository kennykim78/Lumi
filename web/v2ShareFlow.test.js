import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
import { browserTodayDriver, walkTodayCards } from '../tools/_today-walk.mjs';
/**
 * v2 공유 버튼 실렌더 잠금 — 판정 `0352 §10-5 D4-3` ⓐ~ⓒ · `D4-4`(브라우저 · 430 · 시계·anonId·생일 고정).
 *
 *   F1 ★플래그 꺼짐(오버라이드 false = VN 설정 · 폴백과 같은 꼴 · 0354 F: KR 설정은 이제 true) —오늘 ④ · 궁합 ⓒ 끝까지 가도 `.v2-share-btn` 0.
 *   F2 ★오늘 켬(KR 설정 그대로 · 오버라이드 0) —버튼 1 · 자리 = `.v2-step--4` 안 작은 카드 셋 줄 **다음 형제** · 글자 = ko common.share ·
 *      누르면 조립 인자 = `{final, date}` 두 칸 · final = 화면 「오늘 한 문장」 글자 · ★date = 그 면이 그린 날(자정 넘겨 눌러도 그날) ·
 *      카드 1080×1920 · 그린 글자 = 라벨(ko finalLabel) · 문장 줄(이으면 final) · 날짜 · CTA · ye · na 뿐 · 토스트 = ko feedback.imageDownloaded ·
 *      gtag / dataLayer 0 회(D4-4).
 *   F3 ★더블탭 — 일하는 동안 disabled + aria-busy · 두 번 눌러도 조립 1 회 · 끝나면 풀림.
 *   F4 ★궁합 켬 — ⓐ · ⓑ 에 버튼 DOM 0 · ⓒ 에 1 · 자리 = 「나의 오늘」 배지 줄 다음 형제 · 같은 날 다시 열어 바로 ⓒ 여도 1.
 *   F5 ★프라이버시 — 상대 이름 · 생일(꼴 넷) · 태어난 시 · 내 이름 · 내 생일 · 고른 면 · {understand} · 풀이 · 배지 · 「나의 오늘」 ·
 *      카드 쌍 이름이 **조립 인자 직렬화**와 **fillText 글자** 둘 다에 0 · 인자 = `{story, date}` 두 칸 · story = 화면 {story} 글자.
 *
 * ★대조군: 바늘은 화면 DOM 에서 읽는다(베낀 기대값 0) — 바늘이 비면 단언이 운다(공허 통과 금지).
 * ⚠️★이 자가 안 보는 것: 판 16a/16b 와의 픽셀 · 옷 대조(D4-5 원자료 `_workspace/0352/D4/`) · 실기기 navigator.share(files) ·
 *   vi · 다른 표본 · 카드 PNG 픽셀(치수만).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import { todayShareSentence } from './v2Share.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const ME = Object.freeze({ birth: '1990-05-17', hour: 10, name: 'ZQ내이름' });
const PARTNER = Object.freeze({ birth: '1985-02-12', hour: '14', name: 'ZQ상대W' });
const TODAY_DAY = '2026-01-02';                      // 0278 표본 dice 날
const ANON = 'anon_fixed_0352d4';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(earlierTodayConfig(file, body));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

async function newPage(browser, { flagOn, time }) {
  const { fixedContextOptions } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await ctx.clock.setFixedTime(new Date(time));
  const seed = {
    'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': ME.birth,
    'lumi:selfBirthHour': String(ME.hour), 'lumi:selfName': ME.name,
  };
  /* 0354 F — KR 설정이 v2Share=true 로 착지했다. 켬 = 오버라이드 0(국가 설정 그대로 · 진짜 문) ·
   * 꺼짐 = 오버라이드 false(VN 설정 · 폴백과 같은 꼴). */
  seed['lumi:flagOverrides'] = JSON.stringify(flagOn ? { v2Category4: false, v2LoverTalk: false } : { v2Share: false, v2Category4: false, v2LoverTalk: false });
  await ctx.addInitScript(({ sd, anon }) => {
    if (localStorage.getItem('lumi:anonId') !== anon) {
      localStorage.clear();
      for (const [k, v] of Object.entries(sd)) localStorage.setItem(k, v);
    }
    window.__fill = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...rest) {
      window.__fill.push(String(text));
      return orig.call(this, text, ...rest);
    };
  }, { sd: seed, anon: ANON });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  return { ctx, page, errors };
}

async function walkToday(page, base) {
  await page.goto(`${base}/public/index.html#/v2/today`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-instrument]').first().waitFor({ state: 'attached' });
  await page.locator('.v2-step__next').first().click();
  await page.locator('.v2-step--2 .v2-step__act').first().click();
  await page.waitForTimeout(150);
  await page.locator('.v2-step__to3').first().click();
  await walkTodayCards(browserTodayDriver(page));
  await page.locator('.v2-step__to4:visible').first().click();
  await page.locator('.v2-step--4').first().waitFor({ state: 'visible' });
}

async function walkCoupleToUnderstand(page, base, reload = false) {
  if (reload) await page.reload({ waitUntil: 'domcontentloaded' });
  else await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible' });
  await page.evaluate(OPEN_FOLD);
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(PARTNER.birth.replace(/-/g, ''), { delay: 5 });
  await page.locator('#v2c-target-name').fill(PARTNER.name);
  await page.locator('#v2c-target-hour').selectOption(PARTNER.hour);
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-steps__picker [data-face="lover"]').first().click();
  await page.locator('.v2-steps__face-start').click();
  await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached' });
  for (let i = 0; i < 6; i += 1) {
    if (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) return true;
    const roll = page.locator('.v2-step:not([hidden]):not([data-couple-step="understand"]) .v2-step__act:visible');
    if (await roll.count()) {
      await roll.first().click();
      await page.locator('[data-couple-step="attract"][data-rolled="1"]').waitFor({ state: 'attached' });   // v2Art 켬: 구르는 연출 뒤에 「다음」
    }
    const nx = page.locator('.v2-step:not([hidden]) .v2-step__next:visible');
    if (!(await nx.count())) break;
    await nx.first().click();
  }
  return (await page.locator('[data-couple-step="understand"]:not([hidden])').count()) > 0;
}

/** 버튼 경로 손을 스파이로 감싼다 — 조립은 진짜 함수를 부르고 인자만 적는다 · 공유는 막고 결과만 돌려준다. */
async function installSpies(page, { result = 'downloaded', delayMs = 0 } = {}) {
  await page.evaluate(async ({ result, delayMs }) => {
    const m = await import('/web/screens/v2-share-button.js');
    const v2 = await import('/web/v2Share.js');
    window.__args = [];
    window.__cards = [];
    window.__fill = [];
    window.__gtagCalls = 0;
    const g = window.gtag;
    window.gtag = function (...a) { window.__gtagCalls += 1; return g && g.apply(this, a); };
    window.__dl0 = (window.dataLayer || []).length;
    m._setV2ShareDepsForTest({
      buildToday: (...a) => { window.__args.push(JSON.stringify(a)); return v2.buildV2TodayShare(...a); },
      buildCouple: (...a) => { window.__args.push(JSON.stringify(a)); return v2.buildV2CoupleShare(...a); },
      share: async (canvas, opts) => {
        window.__cards.push({ w: canvas.width, h: canvas.height, opts: Object.keys(opts), png: canvas.toDataURL('image/png').length });
        if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
        return result;
      },
    });
  }, { result, delayMs });
}
const readSpies = (page) => page.evaluate(() => ({
  args: window.__args, cards: window.__cards, fill: window.__fill, gtag: window.__gtagCalls,
  dataLayerDelta: (window.dataLayer || []).length - window.__dl0,
}));

/** 그린 글자 = 라벨 · 문장 줄(이으면 문장) · 날짜 · CTA · ye · na — 순서까지. */
function assertCardText(fill, label, sentence) {
  assert.ok(fill.length >= 6, `fillText ${fill.length} 회`);
  assert.equal(fill[0], label);
  const tail = fill.slice(-4);
  assert.deepEqual(tail.slice(2), ['ye', 'na']);
  assert.equal(tail[1], KO.share.sheet.cardCtaAction);
  assert.match(tail[0], /^2026년 [0-9]+월 [0-9]+일$/);
  const lines = fill.slice(1, -4);
  assert.ok(lines.length >= 1 && lines.length <= 4, `문장 줄 ${lines.length}`);
  assert.equal(lines.join(' '), sentence);
}

const OPTS = { skip: SKIP, timeout: 300000 };

test('F1~F5 v2 공유 버튼 실렌더', OPTS, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    /* ── F1 꺼짐 ───────────────────────────────────────────── */
    {
      const { ctx, page, errors } = await newPage(browser, { flagOn: false, time: `${TODAY_DAY}T09:00:00+09:00` });
      await walkToday(page, base);
      const todayCount = await page.locator('.v2-share-btn').count();
      assert.ok(await walkCoupleToUnderstand(page, base), '궁합 이해 걸음에 못 닿았다');
      await page.locator('[data-couple-step="understand"] .v2-step__act').click();
      await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached' });
      const coupleCount = await page.locator('.v2-share-btn').count();
      t.diagnostic(`[F1] 꺼짐 — 오늘 ④ 버튼 ${todayCount} · 궁합 ⓒ 버튼 ${coupleCount} · pageerror ${errors.length}`);
      assert.equal(todayCount, 0);
      assert.equal(coupleCount, 0);
      assert.deepEqual(errors, []);
      await ctx.close();
    }

    /* ── F2 · F3 오늘 켬 ───────────────────────────────────── */
    {
      const { ctx, page, errors } = await newPage(browser, { flagOn: true, time: `${TODAY_DAY}T23:58:00+09:00` });
      await walkToday(page, base);
      const place = await page.evaluate(() => {
        const bs = [...document.querySelectorAll('.v2-share-btn')];
        const b = bs[0];
        return {
          n: bs.length, inStep4: !!(b && b.parentElement && b.parentElement.classList.contains('v2-step--4')),
          prev: b && b.previousElementSibling ? b.previousElementSibling.className.replace(/ v2-art-fold$/, '') : null,   // v2Art 켬: 펼침 흐림 표지 하나만 덜어 낸다
          /* ★판 RC38-UX 25a — 공유 아래 = 맺음 한 줄 → 홈으로(둘 다 data-role). 옛 「공유가 마지막」 → 「공유 뒤 꼬리 = 이 둘」. */
          after: (() => { const o = []; let n = b ? b.nextElementSibling : null; while (n) { o.push(n.getAttribute('data-role')); n = n.nextElementSibling; } return o; })(),
          text: b ? b.textContent : null, subject: b ? b.getAttribute('data-subject') : null, style: b ? b.getAttribute('style') : 'x',
          final: (document.querySelector('.v2-step--4 .v2-step__final') || document.querySelector('.v2-step--4 .v2-today-result__hero .t-body') || {}).textContent || '',
          visible: !!(b && b.offsetParent),
        };
      });
      t.diagnostic(`[F2] 오늘 — 버튼 ${place.n} · ④ 안 ${place.inStep4} · 앞 형제 ${place.prev} · 뒤 ${JSON.stringify(place.after)}`);
      assert.equal(place.n, 1);
      assert.ok(place.inStep4 && place.visible);
      /* 12/15 ㊽ 1번 — 맺음 한 줄 뒤에 「내일 예고」가 선다. */
      /* 12/15 10:4x — KR 설정에서 v2Calendar 를 켜면 「달력에 넣기」가 예고와 홈 링크 사이에 선다. */
      const calendarTail = JSON.parse(readFileSync(join(ROOT, 'locale/kr/config.json'), 'utf8')).features.v2Calendar === true ? ['calendar'] : [];
      assert.deepEqual(place.after, ['doneLine', 'tomorrow', ...calendarTail, 'goHome'], '★25a: 공유 뒤 꼬리가 맺음 한 줄 → 내일 예고 → 홈으로가 아니다');
      /* 2026-12-17 새 시안: 공유 바로 앞은 근거 접힘이 아니라 맨 아래 「함께 읽기」 줄이다(둘 다 허용 — 앞 형제가 있다는 것만 잰다). */
      assert.ok(['rc41-why', 't-body rc41-together'].includes(place.prev), `★공유 앞 형제가 낯설다 — ${place.prev}`);
      assert.equal(place.text, KO.common.share);
      assert.equal(place.subject, 'meta');
      assert.equal(place.style, null);
      assert.ok(place.final.trim());
      /* ★자정 넘김 — 화면을 그린 뒤 시계를 다음 날로 옮기고 누른다. */
      await installSpies(page, { result: 'downloaded' });
      await ctx.clock.setFixedTime(new Date('2026-01-03T00:05:00+09:00'));
      await page.locator('.v2-share-btn').click();
      await page.locator('.feedback-toast').first().waitFor({ state: 'attached' });
      const toastText = (await page.locator('.feedback-toast__msg').first().textContent() || '').trim();
      const s = await readSpies(page);
      t.diagnostic(`[F2] 조립 인자 ${s.args.join(' | ')} · 카드 ${JSON.stringify(s.cards)} · fillText ${s.fill.length} · gtag ${s.gtag} · dataLayer +${s.dataLayerDelta} · 토스트 「${toastText}」`);
      assert.equal(s.args.length, 1);
      assert.deepEqual(JSON.parse(s.args[0]), [{ final: todayShareSentence(place.final.trim()), date: TODAY_DAY }]);
      assert.equal(s.cards.length, 1);
      assert.equal(s.cards[0].w, 1080);
      assert.equal(s.cards[0].h, 1920);
      assert.deepEqual(s.cards[0].opts, ['fileName']);
      assertCardText(s.fill, KO.v2steps.finalLabel, todayShareSentence(place.final.trim()));
      assert.equal(s.fill.at(-4), '2026년 1월 2일', '카드 날짜가 그 면의 날이 아니다(자정 넘김)');
      assert.equal(toastText, KO.feedback.imageDownloaded);
      assert.equal(s.gtag, 0);
      assert.equal(s.dataLayerDelta, 0);

      /* F3 더블탭 — 앞 F2 누름의 쿨다운(SHARE_COOLDOWN_MS · 페이지가 쓰는 그 모듈에서 읽는다)이 지난 뒤 누른다(0355 COOL). */
      const cooldown = await page.evaluate(() => import('/web/screens/v2-share-button.js').then((m) => m.SHARE_COOLDOWN_MS));
      assert.ok(Number.isFinite(cooldown) && cooldown > 0, '쿨다운 상수를 페이지에서 못 읽었다');
      await page.waitForTimeout(cooldown + 50);
      await installSpies(page, { result: 'cancelled', delayMs: 600 });
      const btn = page.locator('.v2-share-btn');
      await btn.click();
      const busy = await page.evaluate(() => {
        const b = document.querySelector('.v2-share-btn');
        return { disabled: b.disabled, aria: b.getAttribute('aria-busy') };
      });
      await btn.click({ force: true });
      await page.waitForTimeout(900);
      const after = await page.evaluate(() => {
        const b = document.querySelector('.v2-share-btn');
        return { disabled: b.disabled, aria: b.getAttribute('aria-busy') };
      });
      const s3 = await readSpies(page);
      t.diagnostic(`[F3] 일하는 중 ${JSON.stringify(busy)} · 끝 ${JSON.stringify(after)} · 조립 ${s3.args.length} 회 · 카드 ${s3.cards.length}`);
      assert.deepEqual(busy, { disabled: true, aria: 'true' });
      assert.deepEqual(after, { disabled: false, aria: null });
      assert.equal(s3.args.length, 1);
      assert.equal(s3.cards.length, 1);
      assert.deepEqual(errors, []);
      await ctx.close();
    }

    /* ── F4 · F5 궁합 켬 ───────────────────────────────────── */
    {
      const { ctx, page, errors } = await newPage(browser, { flagOn: true, time: `${TODAY_DAY}T09:00:00+09:00` });
      assert.ok(await walkCoupleToUnderstand(page, base), '궁합 이해 걸음에 못 닿았다');
      const atA = await page.locator('.v2-share-btn').count();
      /* 12/15 ㊽ 1번 — 「내일 예고」는 결과가 드러나기 전에는 숨고, 드러나면 맨 끝(공유 뒤)에 보인다. */
      const tomorrow = page.locator('.v2-steps__steps > .tomorrow-note');
      assert.equal(await tomorrow.count(), 1);
      assert.equal(await tomorrow.isVisible(), false, 'ⓐ 에 내일 예고가 보인다');
      await page.locator('[data-couple-step="understand"] .v2-step__act').click();
      const atB = await page.evaluate(() => ({
        state: document.querySelector('[data-couple-step="understand"]').getAttribute('data-reveal'),
        n: document.querySelectorAll('.v2-share-btn').length,
      }));
      await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached' });
      const atC = await page.evaluate(() => {
        const bs = [...document.querySelectorAll('.v2-share-btn')];
        const b = bs[0];
        const u = document.querySelector('[data-couple-step="understand"]');
        const txt = (sel, root = u) => [...root.querySelectorAll(sel)].map((e) => e.textContent.trim()).filter(Boolean);
        return {
          n: bs.length, cls: b ? b.className : null, prev: b && b.previousElementSibling ? b.previousElementSibling.className : null,
          visible: !!(b && b.offsetParent), text: b ? b.textContent : null,
          story: txt('.v2-step__story')[0] || '',
          needles: {
            understand: txt('.v2-step__body'), interp: txt('.v2-step__interp'), interpLabel: txt('.v2-step__interp-label'),
            stepLabel: txt('.v2-step__step-label'),
            score: txt('.v2-step__score', document), myToday: txt('.v2-step__score-frame', document),
            faceChip: txt('.v2-step__face-chip', document), cards: txt('.v2-step__card', document),
            cardMeans: txt('.v2-step__mean', document), pairLabels: txt('.v2-step__pair-label', document),
            todayPair: txt('.v2-couple__today-label, .v2-couple__today-signal', document),
          },
        };
      });
      t.diagnostic(`[F4] ⓐ 버튼 ${atA} · ⓑ(${atB.state}) 버튼 ${atB.n} · ⓒ 버튼 ${atC.n} · 앞 형제 ${atC.prev} · 클래스 ${atC.cls}`);
      assert.equal(atA, 0);
      assert.equal(atB.state, 'busy');
      assert.equal(atB.n, 0);
      assert.equal(await tomorrow.isVisible(), true, 'ⓒ 에 내일 예고가 안 보인다');
      assert.equal(await page.evaluate(() => document.querySelector('.v2-share-btn').nextElementSibling.classList.contains('tomorrow-note')), true, '공유 뒤가 내일 예고가 아니다');
      assert.equal(atC.n, 1);
      assert.ok(atC.visible);
      assert.equal(atC.prev, 'v2-step__score-row');
      assert.equal(atC.cls, 'v2-share-btn v2-share-btn--couple');
      assert.equal(atC.text, KO.common.share);
      assert.ok(atC.story, '{story} 글자를 못 읽었다');

      await installSpies(page, { result: 'shared' });
      await page.locator('.v2-share-btn').click();
      await page.locator('.feedback-toast').first().waitFor({ state: 'attached' });
      const toastText = (await page.locator('.feedback-toast__msg').first().textContent() || '').trim();
      const s = await readSpies(page);
      assert.equal(s.args.length, 1);
      assert.deepEqual(JSON.parse(s.args[0]), [{ story: atC.story, date: TODAY_DAY }]);
      assertCardText(s.fill, KO.v2steps.coupleShareLabel, atC.story);
      assert.equal(toastText, KO.feedback.shared);
      assert.equal(s.gtag, 0);
      assert.equal(s.dataLayerDelta, 0);

      /* F5 프라이버시 — 바늘은 화면에서 읽은 것 + 입력한 것. */
      const fixed = [
        PARTNER.name, PARTNER.birth, PARTNER.birth.replace(/-/g, ''), PARTNER.birth.replace(/-/g, '.'), PARTNER.birth.slice(2).replace(/-/g, ''),
        `${PARTNER.hour}시`, ME.name, ME.birth, ME.birth.replace(/-/g, ''), ME.birth.replace(/-/g, '.'),
        KO.v2steps.faceLover, KO.v2steps.myToday, KO.v2steps.interpLabel,
      ];
      /* ★제외(세고 적는다): 한 글자 바늘 — 두 카드 틀 라벨 「나」(t('me'))는 상대 정보가 아니고 한국어 문장 어디에나 나온다. */
      const fromDomAll = Object.values(atC.needles).flat().filter((x) => x && x !== atC.story);
      const dropped = fromDomAll.filter((x) => [...x].length < 2);
      const fromDom = fromDomAll.filter((x) => [...x].length >= 2);
      t.diagnostic(`[F5] 제외 바늘 ${dropped.length}: ${[...new Set(dropped)].join(' · ')}(한 글자)`);
      const needles = [...new Set([...fixed, ...fromDom])];
      const blob = `${s.args.join('\n')}\n${s.fill.join('\n')}`;
      /* 0451③ 설명체 story 는 「사주 풀이에서는 …」처럼 라벨 낱말(「풀이」)을 본문에 쓴다. story 는 팩의 공유 문장이라 유출이 아니다 —
         **일반 라벨 바늘**만 story 를 뺀 나머지(인자의 다른 칸 · 카드 라벨 글자)에서 찾는다. 이름·생일·화면에서 읽은 바늘은 전체 blob 그대로. */
      const LABEL_NEEDLES = new Set([KO.v2steps.faceLover, KO.v2steps.myToday, KO.v2steps.interpLabel]);
      /* story 는 인자의 한 칸(JSON)이고, 카드에서는 여러 줄 fillText 로 쪼개 그린다 — 칸과 줄 조각(8자 이상 · story 의 부분 문자열)을 뺀다. */
      const argsNoStory = s.args.map((a) => { try { return JSON.stringify(JSON.parse(a).map(({ story, ...rest }) => rest)); } catch { return a; } });
      const fillNoStory = (() => {
        const norm = (x) => String(x).replace(/\s+/g, '');
        const target = norm(atC.story);
        for (let i = 0; i < s.fill.length; i += 1) {
          let acc = '';
          for (let j = i; j < s.fill.length; j += 1) {
            acc += norm(s.fill[j]);
            if (acc === target) return [...s.fill.slice(0, i), ...s.fill.slice(j + 1)];   // story 를 이룬 연속 줄 묶음만 뺀다
            if (!target.startsWith(acc)) break;
          }
        }
        return s.fill;   // 묶음을 못 찾으면 아무것도 안 뺀다(= 옛 판정 그대로 · 조용히 약해지지 않는다)
      })();
      /* 카드 고정 제목(i18n coupleShareLabel 「두 사람의 궁합 풀이」)은 라벨 낱말을 쓰는 팩 고정 문구다 — 정확히 같은 그 줄만 뺀다. */
      const TITLE_LINE = KO.coupleShareLabel ?? Object.values(KO).map((v) => v && v.coupleShareLabel).find(Boolean);
      assert.ok(TITLE_LINE, '카드 제목 문구를 못 찾았다 — 조용히 약해지지 않는다');
      const blobNoStory = `${argsNoStory.join('\n')}\n${fillNoStory.filter((x) => x !== TITLE_LINE).join('\n')}`;
      const hits = needles.filter((n) => (LABEL_NEEDLES.has(n) ? blobNoStory : blob).includes(n));
      const seen = Object.fromEntries(Object.entries(atC.needles).map(([k, v]) => [k, v.length]));
      t.diagnostic(`[F5] 바늘 ${needles.length}(입력 ${fixed.length} + 화면 ${fromDom.length} · 칸별 ${JSON.stringify(seen)}) · 인자+fillText 에 걸린 것 ${hits.length}${hits.length ? ': ' + hits.join(' · ') : ''}`);
      assert.ok(atC.needles.understand.length >= 1 && atC.needles.interp.length >= 1 && atC.needles.score.length >= 1
        && atC.needles.faceChip.length >= 1, '화면 바늘이 비었다 — 공허 통과 금지');
      assert.deepEqual(hits, []);
      assert.deepEqual(Object.keys(JSON.parse(s.args[0])[0]).sort(), ['date', 'story']);

      /* F4 다시 열기 — 같은 날 다시 열면 바로 ⓒ · 버튼 1(누르지 않음). */
      assert.ok(await walkCoupleToUnderstand(page, base, true), '다시 열기에서 이해 걸음에 못 닿았다');
      const re = await page.evaluate(() => ({
        state: document.querySelector('[data-couple-step="understand"]').getAttribute('data-reveal'),
        n: document.querySelectorAll('.v2-share-btn').length,
        visible: !!(document.querySelector('.v2-share-btn') || {}).offsetParent,
      }));
      t.diagnostic(`[F4] 다시 열기 — 상태 ${re.state} · 버튼 ${re.n} · 보임 ${re.visible} · pageerror ${errors.length}`);
      assert.equal(re.state, 'done');
      assert.equal(re.n, 1);
      assert.ok(re.visible);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
});

/**
 * F6 ★옷 = 판 16a · 16b — 버튼 계산값을 판을 직접 렌더해 잰 값과 댄다(값을 이 파일에 베끼지 않는다 · 0352 §10-5 D4-5).
 *   칸 = 높이 · 줄 높이 · 앞 형제와의 사이 · 바탕 · 테두리 · 글자색 · 크기 · 굵기 · 둥글기 · 최소 높이 · 안쪽 · 글자 · 폭 = 앞 형제 폭.
 *   ⚠️제외(세고 적는다 · 1): 절대 폭 — 판 틀은 테두리 1px 을 안에 품어 안쪽 폭이 380, 코드 면은 382(작은 카드 셋 줄도 같은 차이 ·
 *   버튼 탓이 아니다) ⇒ 「폭 = 앞 형제 폭」으로 바꿔 잰다.
 */
function btnStyle(btn) {
  const r = (v) => Math.round(v * 100) / 100;
  const cs = getComputedStyle(btn);
  const br = btn.getBoundingClientRect();
  const pr = btn.previousElementSibling.getBoundingClientRect();
  return {
    h: r(br.height), lh: cs.lineHeight, gap: r(br.top - pr.bottom), fillsPrev: r(br.width) === r(pr.width),
    bg: cs.backgroundColor, border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`, color: cs.color,
    size: cs.fontSize, weight: cs.fontWeight, radius: cs.borderTopLeftRadius, minH: cs.minHeight,
    pad: `${cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`, text: btn.textContent.trim(),
  };
}

test('F6 버튼 옷 = 판 16a(오늘) · 16b(궁합) 실측', OPTS, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const cctx = await browser.newContext({ viewport: { width: 2400, height: 1600 } });
    const cpage = await cctx.newPage();
    await cpage.goto(`${base}/_comp-import/incoming/RC24-L-share.dc.html`, { waitUntil: 'load' });
    await cpage.evaluate(() => document.fonts.ready);
    const comp = await cpage.evaluate((src) => {
      const fn = new Function(`return (${src})`)();
      const out = {};
      for (const id of ['16a', '16b']) {
        const b = document.getElementById(id).querySelectorAll('[data-variant="full"] button[data-role="share"]');
        if (b.length !== 1) return { error: `${id} full buttons ${b.length}` };
        out[id] = fn(b[0]);
      }
      return out;
    }, btnStyle.toString());
    await cctx.close();
    assert.ok(!comp.error, comp.error);

    const { ctx, page } = await newPage(browser, { flagOn: true, time: `${TODAY_DAY}T09:00:00+09:00` });
    await walkToday(page, base);
    await page.evaluate(() => document.fonts.ready);
    const today = await page.evaluate((src) => new Function(`return (${src})`)()(document.querySelector('.v2-share-btn')), btnStyle.toString());
    assert.ok(await walkCoupleToUnderstand(page, base), '궁합 이해 걸음에 못 닿았다');
    await page.locator('[data-couple-step="understand"] .v2-step__act').click();
    await page.locator('.v2-share-btn').first().waitFor({ state: 'visible' });
    const couple = await page.evaluate((src) => new Function(`return (${src})`)()(document.querySelector('.v2-share-btn')), btnStyle.toString());
    await ctx.close();

    const diffs = [];
    let n = 0;
    for (const [name, code, want] of [['today↔16a', today, comp['16a']], ['couple↔16b', couple, comp['16b']]]) {
      for (const k of Object.keys(want)) {
        n += 1;
        if (String(code[k]) !== String(want[k])) diffs.push(`${name}.${k}: 판 ${want[k]} · 코드 ${code[k]}`);
      }
    }
    t.diagnostic(`[F6] 칸 ${n}(= ${Object.keys(comp['16a']).length} × 2) · 제외 1(절대 폭) · 어긋남 ${diffs.length}${diffs.length ? ': ' + diffs.join(' | ') : ''}`);
    assert.deepEqual(diffs, []);
  } finally {
    await browser.close();
    server.close();
  }
});
