/**
 * 궁합 · 상대 보기 **옷** 잠금 — ★판정 `0311 §5` 5 · C1(상대 보기 옷 0) · C2(면 칩) · §3 5-1(「나의 오늘」 크기) · 4-3(머리 공용 층).
 *
 *   V1 상대 보기 = 7f 옷 — v2 옷 파일이 붙었다(토큰 · 공용 · 머리 · 궁합) · 면 바탕 = 궁합 로즈 물들임 ·
 *      카드 반경 = 7f 24px · 라벨 색 = `--v2-compat-ink` · 「궁합 걸음으로」 테두리 = `--v2-compat-accent` · 높이 ≥ 48.
 *   V2 ★「나의 오늘」 라벨 크기 = **7e ④ 틀 라벨의 크기**(컴프 파일에서 뜬 수) = 토큰 `--v2-text-badge-size`.
 *   V3 고른 면 칩 = 머리 오른쪽 끝 · 가로로 안 늘었다(C2).
 *   V4 머리 뒤로 단추 = 세 면(보드 · 궁합 · 상대 보기)에서 **같은 계산값**(크기 · 반경 · 글자 크기 · 테두리).
 *
 * ★대조군: 7e ④ 「나의 오늘」 크기 · 7f 카드 반경은 **컴프 파일**에서 뜬다 — ⛔CSS 를 CSS 로 확인하지 않는다.
 * ⚠️★**이 자가 안 보는 것**: 픽셀 일치(캡처 `_workspace/0311/screens-45/couple-*.png`·`curious.png` 를 사람이 본다) ·
 *   걸음 ②~④ 카드 옷(공용 층 · 다른 트랙) · 다크 · vi · 7e ④ 두 카드 · 굴리기(안 지었다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 **건너뛴다**. 서버는 `listen(0)` + error→reject(`232450c`).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const SHOTS = join(ROOT, '_workspace/0311/screens-45');

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

function compBlock(id, nextId) {
  const src = readFileSync(join(ROOT, '_comp-import', 'live-Lumi-v2.dc.html'), 'utf8');
  const a = src.indexOf(`<div id="${id}"`);
  const b = src.indexOf(`<div id="${nextId}"`);
  assert.ok(a > 0 && b > a, `★컴프에 ${id}·${nextId} 가 없다`);
  return src.slice(a, b);
}
/** 7e ④ 틀 라벨 「나의 오늘」의 글자 크기(px) — 컴프 파일에서. */
const MY_TODAY_PX = (() => {
  const m = compBlock('7e', '7f').match(/<span style="font-size:([\d.]+)px;[^"]*">나의 오늘<\/span>/);
  assert.ok(m, '★컴프 7e 에 「나의 오늘」 틀 라벨이 없다');
  return Number(m[1]);
})();
/** 7f 「한 줄 화면」 카드 반경(px) — 신호 줄 카드(흰 바탕 · 1px) 하나. */
const CARD_RADIUS_PX = (() => {
  const g = compBlock('7f', '7f2');
  const at = g.indexOf('한 줄 화면');
  /* ⛔색 값을 시험에 적지 않는다(인라인 색 금지 가드) — 「흰 카드 · 1px 테두리 · 안쪽 20」 꼴로만 찾는다. */
  const m = g.slice(at).match(/background:#[0-9A-Fa-f]{6};border:1px solid #[0-9A-Fa-f]{6};border-radius:(\d+)px;padding:20px/);
  assert.ok(at > 0 && m, '★컴프 7f 한 줄 화면 카드가 없다');
  return Number(m[1]);
})();

const SELF = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-02' });
const TARGET = Object.freeze({ birth: '1985-12-24', name: '지원' });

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

async function onboard(page, base) {
  await page.clock.setFixedTime(new Date(`${SELF.when}T09:00:00`));
  await page.goto(`${base}/public/index.html#/`, { waitUntil: 'domcontentloaded' });
  await page.locator('#onb-birth').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#onb-birth').click();
  await page.locator('#onb-birth').type(SELF.birth.replace(/-/g, ''), { delay: 10 });
  await page.locator('[data-act="optRow"][data-row="hour"]').click();   // 0394 SS — 접힌 「태어난 시 (선택)」 행을 편다(판 RC29-S 20b)
  await page.locator('#onb-hour').selectOption(String(SELF.hour));
  await page.locator('[data-act="start"]').click();
  await page.getByRole('button', { name: '다음', exact: true }).click(); // 0451③ 환영 안내는 눌러야 넘어간다
  await page.waitForTimeout(400);
}

/** 토큰 값을 계산된 색/길이로 — 탐침 요소에 입혀 읽는다. */
const TOKEN_PROBE = (names) => {
  const out = {};
  for (const [name, prop] of names) {
    const probe = document.createElement('span');
    probe.style.setProperty(prop, `var(${name})`);
    document.body.appendChild(probe);
    out[name] = getComputedStyle(probe).getPropertyValue(prop);
    probe.remove();
  }
  return out;
};

const backStyle = () => {
  const b = document.querySelector('.v2-steps__head .v2-steps__back');
  if (!b) return null;
  const s = getComputedStyle(b);
  return {
    tag: b.tagName, w: s.width, h: s.height, radius: s.borderRadius, font: s.fontSize,
    border: s.borderTopWidth + ' ' + s.borderTopColor, bg: s.backgroundColor, color: s.color,
  };
};

async function walk(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, locale: 'ko-KR' });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
  /* 컴프 대조(주사위·카드 옛 그림) — 그림 층(v2Art)은 끈 화면에 고정한다. */
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ v2Art: false, v2Category4: false, v2LoverTalk: false })); } catch { /* 저장 불가 시험 */ } });
  await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  mkdirSync(SHOTS, { recursive: true });
  try {
    await onboard(page, base);
    /* ── 궁합 ── */
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(TARGET.birth.replace(/-/g, ''), { delay: 5 });
    await page.locator('#v2c-target-name').fill(TARGET.name);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-steps__face[data-face="lover"]').click();
    await page.locator('.v2-steps__picker .v2-steps__face-start').click();   // 7e ③ — 줄은 고르기만 · 걸음 시작이 선다(0334 B3)
    await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForFunction(() => !!document.querySelector('link[data-v2-style="v2-couple.css"]')
      && getComputedStyle(document.querySelector('.v2-steps__back')).width === '44px');
    const coupleBack = await page.evaluate(backStyle);
    const chip = await page.evaluate(() => {
      const head = document.querySelector('.v2-steps--couple .v2-steps__head').getBoundingClientRect();
      const c = document.querySelector('.v2-steps__head .v2-step__face-chip');
      const r = c.getBoundingClientRect();
      return { headRight: head.right, chipRight: r.right, chipW: r.width, headW: head.width };
    });
    await page.screenshot({ path: join(SHOTS, 'couple-step1.png'), fullPage: true });
    for (const n of [1, 2, 3]) {
      /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다. */
      const roll = page.locator(`.v2-step--${n} .v2-step__act:visible`);
      if (await roll.count()) await roll.first().click();
      await page.locator(`.v2-step--${n} .v2-step__next`).click();
    }
    await page.locator('.v2-step--4').waitFor({ state: 'visible', timeout: 20000 });
    /* ★★걸음 ④ 이해는 드러내기 세 상태다(0334 §3 B2 · 13d) — 배지 줄은 ⓒ 에 선다 → 「구를 만지기」를 누르고 ⓑ 가 끝나길 기다린다. */
    const touch = page.locator('[data-couple-step="understand"]:not([hidden]) .v2-step__act:visible');
    if (await touch.count()) await touch.first().click();
    await page.locator('[data-reveal="busy"]').waitFor({ state: 'detached', timeout: 15000 });
    const myToday = await page.evaluate((names) => {
      const f = document.querySelector('.v2-step__score-frame');
      const probe = {};
      for (const n of names) {
        const p = document.createElement('span');
        p.style.fontSize = `var(${n})`;
        document.body.appendChild(p);
        probe[n] = getComputedStyle(p).fontSize;
        p.remove();
      }
      return { px: f ? getComputedStyle(f).fontSize : null, visible: !!f?.offsetParent, probe };
    }, ['--v2-text-badge-size']);
    await page.screenshot({ path: join(SHOTS, 'couple-step4.png'), fullPage: true });

    /* ── 상대 보기 ── ★문서를 새로 연다(같은 문서의 해시 이동이면 앞 면이 붙인 옷 link 가 남아 「이 면이 옷을 불렀나」를 못 가른다). */
    await page.goto('about:blank');
    await page.goto(`${base}/public/index.html#/v2/curious`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2cur-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('#v2cur-target').click();
    await page.locator('#v2cur-target').type(TARGET.birth.replace(/-/g, ''), { delay: 5 });
    await page.locator('#v2cur-target-name').fill(TARGET.name);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('.v2-step--1').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(300);
    const curious = await page.evaluate((probeSrc) => {
      const probe = new Function(`return (${probeSrc})`)();
      const root = document.querySelector('.v2-steps--curious');
      const card = root.querySelector('.v2-step--1');
      const label = root.querySelector('.v2-step__card-label');
      const to = root.querySelector('.v2-curious__to-couple');
      const cs = (el) => getComputedStyle(el);
      return {
        links: [...document.querySelectorAll('link[data-v2-style]')].map((l) => l.getAttribute('data-v2-style')),
        rootBg: cs(root).backgroundImage,
        cardRadius: cs(card).borderTopLeftRadius,
        cardBg: cs(card).backgroundColor,
        labelColor: cs(label).color,
        toBorder: cs(to).borderTopColor,
        /* ⚠️계산값 테두리 폭은 기기 픽셀로 내림된다(DPR 1 에서 1.5 → 1) ⇒ **선언값**을 CSSOM 에서 읽는다(var() 가 든 줄임 속성이라 긴 속성은 비어 있다 — 줄임 속성의 첫 낱말). */
        toBorderW: (() => {
          for (const sh of document.styleSheets) {
            let rules;
            try { rules = sh.cssRules; } catch { continue; }
            for (const r of rules) if (r.selectorText === '.v2-curious__to-couple') return r.style.getPropertyValue('border').split(' ')[0];
          }
          return null;
        })(),
        toH: to.getBoundingClientRect().height,
        tokens: probe([['--v2-compat-ink', 'color'], ['--v2-compat-accent', 'color'], ['--v2-surface-card', 'color']]),
      };
    }, TOKEN_PROBE.toString());
    const curiousBack = await page.evaluate(backStyle);
    await page.screenshot({ path: join(SHOTS, 'curious.png'), fullPage: true });

    /* ── 보드 뒤로(대조) ── */
    await page.goto('about:blank');
    await page.goto(`${base}/public/index.html#/v2/board`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2b-member1').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(300);
    const boardBack = await page.evaluate(backStyle);
    return { coupleBack, chip, myToday, curious, curiousBack, boardBack };
  } finally {
    await ctx.close();
  }
}

let walked = null;
function walkAll() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try { return await walk(browser, base); } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('V0 ★대조군 — 컴프에서 7e ④ 「나의 오늘」 크기 · 7f 카드 반경이 뜬다', () => {
  assert.ok(MY_TODAY_PX > 0 && MY_TODAY_PX < 20, `7e ④ 「나의 오늘」 ${MY_TODAY_PX}px`);
  assert.ok(CARD_RADIUS_PX > 0, `7f 카드 반경 ${CARD_RADIUS_PX}px`);
});

test('V1 ★★상대 보기 = 7f 옷 — 옷 파일 · 로즈 물들임 · 카드 반경 · 라벨 색 · 테두리 단추', OPTS, async (tc) => {
  const { curious: c } = await walkAll();
  for (const f of ['tokens-v2.css', 'v2-today.css', 'v2-head.css', 'v2-couple.css']) {
    assert.ok(c.links.includes(f), `★상대 보기에 ${f} 가 안 붙었다(옷 0)`);
  }
  assert.ok(c.rootBg.includes('linear-gradient'), `★면 바탕에 물들임이 없다(${c.rootBg})`);
  assert.equal(c.cardRadius, `${CARD_RADIUS_PX}px`, `★카드 반경 ${c.cardRadius} ≠ 7f ${CARD_RADIUS_PX}px`);
  assert.equal(c.cardBg, c.tokens['--v2-surface-card'], '★카드 바탕이 흰 카드 토큰이 아니다');
  assert.equal(c.labelColor, c.tokens['--v2-compat-ink'], '★이름 라벨 색이 compat-ink 가 아니다');
  assert.equal(c.toBorder, c.tokens['--v2-compat-accent'], '★「궁합 걸음으로」 테두리가 compat-accent 가 아니다');
  assert.equal(c.toBorderW, '1.5px');
  assert.ok(c.toH >= 48, `★「궁합 걸음으로」 높이 ${c.toH}`);
  tc.diagnostic(`옷 파일 ${c.links.join(' · ')} · 카드 반경 ${c.cardRadius}`);
});

test('V2 ★★「나의 오늘」 라벨 크기 = 7e ④ 틀 라벨 크기 = --v2-text-badge-size', OPTS, async (tc) => {
  const { myToday } = await walkAll();
  assert.equal(myToday.visible, true, '★걸음 ④ 에서 라벨이 안 보인다');
  assert.equal(myToday.px, `${MY_TODAY_PX}px`, `★「나의 오늘」 ${myToday.px} ≠ 7e ④ ${MY_TODAY_PX}px`);
  assert.equal(myToday.px, myToday.probe['--v2-text-badge-size'], '★「나의 오늘」 크기가 badge 토큰이 아니다');
  tc.diagnostic(`「나의 오늘」 ${myToday.px} = 7e ④ ${MY_TODAY_PX}px = --v2-text-badge-size`);
});

test('V3 ★고른 면 칩 = 머리 오른쪽 끝 · 가로로 안 늘었다(C2)', OPTS, async () => {
  const { chip } = await walkAll();
  assert.ok(Math.abs(chip.headRight - chip.chipRight) <= 1, `★칩 오른쪽 ${chip.chipRight} ≠ 머리 오른쪽 ${chip.headRight}`);
  assert.ok(chip.chipW < chip.headW / 3, `★칩 폭 ${chip.chipW} — 가로 막대로 늘었다(머리 ${chip.headW})`);
});

test('V4 ★머리 뒤로 단추 = 세 면 같은 계산값(공용 머리 층 한 벌)', OPTS, async () => {
  const { coupleBack, curiousBack, boardBack } = await walkAll();
  assert.equal(boardBack.tag, 'BUTTON');
  assert.equal(boardBack.w, '44px');
  assert.deepEqual(coupleBack, boardBack, '★궁합 뒤로 단추 옷이 보드와 다르다');
  assert.deepEqual(curiousBack, boardBack, '★상대 보기 뒤로 단추 옷이 보드와 다르다');
});
