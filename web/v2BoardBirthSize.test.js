/**
 * 보드 구성원 칸 — 생년월일 칸 크기 + 자리글자 잠금 — ★`0334 §2-8`·§3 B6(qa 권고 `_workspace/0332/qa-b4b5/`·
 *   `_workspace/0332/qa-d6/comp-7g-leaves.txt`).
 *
 *   S1 보드 구성원 생년월일 칸(`#v2b-member1`·`#v2b-member2`) 글자 크기·굵기·자간 = 컴프 `7g` ① 의 생년월일 칸
 *      (표 `text-input-date-s` 18 — ⚠️공용 칸(`v2-today.css`)이 거는 `text-input-date` 30 은 **상대 칸 전용**이라
 *      보드에 새는 것이 결함이었다).
 *   S2 보드 부르는 이름 칸 글자 크기는 **이미** 16(`9c8f351` · `--v2-text-input-size`) — 이 자는 **확인만**(회귀 가드).
 *   S3 자리글자 넷 — 생년월일 칸 둘(`birth.hintFormat` · 새 글자 0) + 부르는 이름 칸 둘(바로 옆 라벨과 같은 말 ·
 *      `사람 {n}` · 새 글자 0) · 색 = 표 `--v2-ink-placeholder`(해석값 경유 · 인라인 hex 0).
 *   S0 대조군 — 컴프 `7g` ① 안에서 「YYYY.MM.DD」 자리 글자(자리표시 색 쪽 · 「사람 3」 행 — 표 `--v2-ink-placeholder`)를 글자로 찾는다.
 *
 * ★대조군 = **컴프를 직접 렌더해 잰 값**(`_comp-import/live-Lumi-v2.dc.html` 7g 첫 판) — ⛔값을 이 파일에 베끼지 않는다.
 * ⚠️★**이 자가 안 보는 것**: 이름 칸 굵기·자간(→ `web/v2NameInputSize.test.js`) · 렌즈 결과 장 · 360 뷰포트 · vi ·
 *   `지원`(1 번째 기타 구성원)처럼 **값이 채워진 뒤의 칸 색**(채워진 칸은 자리표시 pseudo 가 안 보인다 — 이 자는
 *   **빈 칸** 상태만 잰다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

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

/** 컴프 7g ① 안 — 자리표시 색(표 `--v2-ink-placeholder` 쪽) 「YYYY.MM.DD」 하나를 글자로 찾는다(페이지 안 · 바깥 변수 0). */
function compBoardBirthInPage() {
  const board = document.getElementById('7g');
  if (!board) return { error: 'no 7g' };
  const frame = [...board.querySelectorAll('div')].find((d) => d.style.width === '430px');
  if (!frame) return { error: 'no 430 frame in 7g' };
  /* ★컴프 7g ① 은 구성원 셋(지원 · 사람 3 · 사람 4)을 그려 생년월일 칸도 셋 — 첫 칸은 「채워진」 데모라
     어두운 잉크, 뒤 둘은 자리표시 색(회색)이다(`_workspace/0332/qa-d6/comp-7g-leaves.txt` 15~22 행). */
  const spans = [...frame.querySelectorAll('span')].filter((s) => s.textContent.trim() === 'YYYY.MM.DD');
  if (spans.length < 3) return { error: `YYYY.MM.DD span 수 ${spans.length}` };
  const styles = spans.map((s) => getComputedStyle(s));
  const sizes = styles.map((cs) => cs.fontSize);
  const placeholderOne = styles.find((cs) => cs.color !== styles[0].color) || styles[styles.length - 1];
  return {
    frameWidth: frame.getBoundingClientRect().width,
    count: spans.length,
    sizes,
    fontSize: placeholderOne.fontSize,
    fontWeight: placeholderOne.fontWeight,
    letterSpacing: placeholderOne.letterSpacing,
    placeholderColor: placeholderOne.color,
  };
}

/** 코드 면 — 보드 구성원 생년월일·부르는 이름 칸(보이는 것만)의 칸·자리표시 계산값. */
function codeBoardCellsInPage() {
  const root = document.querySelector('.v2-steps--board');
  if (!root) return { error: 'no .v2-steps--board' };
  const vis = (e) => !!e.offsetParent;
  const probe = document.createElement('div');
  probe.style.color = 'var(--v2-ink-placeholder)';
  root.appendChild(probe);
  const token = getComputedStyle(probe).color;
  probe.remove();
  const ph = (el) => {
    const p = getComputedStyle(el, '::placeholder');
    return { placeholder: el.placeholder, color: p.color, fontSize: p.fontSize };
  };
  const births = [...root.querySelectorAll('.v2-skeleton__target-input')].filter(vis).map((el) => ({
    id: el.id, ...ph(el), inputFontSize: getComputedStyle(el).fontSize,
    inputFontWeight: getComputedStyle(el).fontWeight, inputLetterSpacing: getComputedStyle(el).letterSpacing,
  }));
  const names = [...root.querySelectorAll('.v2-skeleton__name-input')].filter(vis).map((el) => ({
    id: el.id, ...ph(el), inputFontSize: getComputedStyle(el).fontSize,
  }));
  const personLabels = [...root.querySelectorAll('.v2-board__person')].filter(vis).map((e) => e.textContent);
  return { token, births, names, personLabels };
}

/** 채워진 칸 — 첫 생년월일 칸에 값을 넣은 뒤 칸 글자 색·크기를 잰다(자리표시 pseudo 가 아니라 칸 자체). */
function filledBirthInPage() {
  const root = document.querySelector('.v2-steps--board');
  const el = root.querySelector('#v2b-member1');
  const probe = document.createElement('div');
  probe.style.color = 'var(--v2-ink-primary)';
  root.appendChild(probe);
  const primary = getComputedStyle(probe).color;
  probe.remove();
  const cs = getComputedStyle(el);
  return { value: el.value, color: cs.color, fontSize: cs.fontSize, primary };
}

/** 칸 늘리기 → 늘리기 → 첫 칸 빼기 뒤 — 보이는 칸의 id · 라벨 · 이름 자리글자(renumber 가 새로 고치는지). */
function rowsAfterEditInPage() {
  const root = document.querySelector('.v2-steps--board');
  root.querySelector('.v2-board__add').click();
  root.querySelector('.v2-board__add').click();
  root.querySelector('.v2-board__remove').click();
  return [...root.querySelectorAll('.v2-board__row')].map((row) => ({
    birthId: row.querySelector('.v2-skeleton__target-input').id,
    nameId: row.querySelector('.v2-skeleton__name-input').id,
    label: row.querySelector('.v2-board__person').textContent,
    namePlaceholder: row.querySelector('.v2-skeleton__name-input').placeholder,
  }));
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
      const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
      const cpage = await cctx.newPage();
      await cpage.goto(`${base}/_comp-import/live-Lumi-v2.dc.html`, { waitUntil: 'load' });
      await cpage.evaluate(() => document.fonts.ready);
      const comp = await cpage.evaluate(compBoardBirthInPage);
      await cctx.close();

      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, { 'lumi:anonId': 'anon_fixed_0334b6', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/v2/board`, { waitUntil: 'domcontentloaded' });
      await page.locator('#v2b-member1').waitFor({ state: 'visible', timeout: 20000 });
      const fonts = await page.evaluate(fontsInPage);   // ★글꼴 적재 대기(공유 몸)
      const code = await page.evaluate(codeBoardCellsInPage);
      await page.locator('#v2b-member1').fill('1990.05.17');
      const filled = await page.evaluate(filledBirthInPage);
      const edited = await page.evaluate(rowsAfterEditInPage);
      await ctx.close();
      return { comp, code, errors, fonts, filled, edited };
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('S0 ★대조군 — 컴프 7g ① 의 생년월일 칸 자리 글자(「YYYY.MM.DD」 ×2)를 찾았다 · 코드 면이 섰다', { skip: SKIP }, async (t) => {
  const r = await walk();
  assert.equal(r.comp.error, undefined, `컴프 7g ${r.comp.error}`);
  assert.equal(r.comp.frameWidth, 430, '컴프 7g ① 틀 폭이 430 이 아니다');
  assert.equal(r.comp.count, 3, '컴프 7g 안 「YYYY.MM.DD」 수가 셋이 아니다 — 대조군이 썩었다(구성원 셋 전제가 깨졌다)');
  assert.ok(r.comp.sizes.every((s) => s === r.comp.fontSize), '컴프 7g 생년월일 칸 글자 크기가 칸마다 다르다(채워진/빈 칸 사이)');
  t.diagnostic(`컴프 7g 생년월일 칸 — ${r.comp.fontSize}/${r.comp.fontWeight}/${r.comp.letterSpacing} · 자리표시 색 ${r.comp.placeholderColor}`);
  assert.deepEqual(r.errors, [], 'pageerror');
  assert.ok(r.fonts.faces.length > 0, 'Noto Sans KR 면 0');
  assert.equal(r.code.error, undefined, `보드 면 ${r.code.error}`);
  assert.equal(r.code.births.length, 2, '보드 생년월일 칸 수');
  assert.equal(r.code.names.length, 2, '보드 부르는 이름 칸 수');
});

test('S1 ★★보드 구성원 생년월일 칸 글자 = 컴프 7g ①(표 `text-input-date-s` 18 — 상대 칸 30 과 다르다)', { skip: SKIP }, async () => {
  const r = await walk();
  for (const b of r.code.births) {
    assert.equal(b.inputFontSize, r.comp.fontSize, `${b.id} 생년월일 칸 글자 크기가 컴프와 다르다`);
    assert.notEqual(b.inputFontSize, '30px', `${b.id} 생년월일 칸이 여전히 상대 칸 값(30)을 쓴다 — 결함 그대로`);
    /* 제목이 「크기·굵기·자간」 — 컴프 값과 같아야 한다(컴프 7g 를 직접 잰 값 · 베낀 숫자 0). */
    assert.equal(b.inputFontWeight, r.comp.fontWeight, `${b.id} 생년월일 칸 굵기가 컴프와 다르다`);
    assert.equal(b.inputLetterSpacing, r.comp.letterSpacing, `${b.id} 생년월일 칸 자간이 컴프와 다르다`);
  }
});

test('S2 보드 부르는 이름 칸 글자 = 16(이미 섬 · `9c8f351` — 이 자는 확인만 · 회귀 가드)', { skip: SKIP }, async () => {
  const r = await walk();
  for (const n of r.code.names) {
    assert.equal(n.inputFontSize, '16px', `${n.id} 부르는 이름 칸 글자 크기가 16 이 아니다`);
  }
});

test('S3 ★★자리글자 넷 — 생년월일 `birth.hintFormat` 둘 + 부르는 이름 「사람 {n}」(바로 옆 라벨과 같은 말) 둘 · 색 = `--v2-ink-placeholder`', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.code.births.length, 2);
  assert.equal(r.code.names.length, 2);
  for (const b of r.code.births) {
    assert.equal(b.placeholder, KO.birth.hintFormat, `${b.id} 생년월일 자리글자가 비었거나 다르다`);
    assert.equal(b.color, r.code.token, `${b.id} 생년월일 자리글자 색이 --v2-ink-placeholder 가 아니다`);
  }
  assert.equal(r.code.personLabels.length, 2, '라벨(v2-board__person) 수');
  for (const [i, n] of r.code.names.entries()) {
    assert.ok(n.placeholder, `${n.id} 부르는 이름 자리글자가 비었다`);
    assert.equal(n.placeholder, r.code.personLabels[i], `${n.id} 부르는 이름 자리글자가 바로 옆 라벨과 다른 말이다`);
    assert.equal(n.color, r.code.token, `${n.id} 부르는 이름 자리글자 색이 --v2-ink-placeholder 가 아니다`);
  }
});

test('S4 ★★빼도 자리글자가 안 낡는다 — 늘리기 → 늘리기 → 첫 칸 빼기 뒤 이름 자리글자 = 그 줄 라벨 · 라벨/id 는 차례(사람 2.. · member1..)', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.edited.length, 3, '늘리기 2 · 빼기 1 뒤 칸 수가 3 이 아니다');
  for (const [k, row] of r.edited.entries()) {
    assert.equal(row.birthId, `v2b-member${k + 1}`, `${k + 1} 번째 생년월일 칸 id 가 차례가 아니다`);
    assert.equal(row.nameId, `v2b-name${k + 1}`, `${k + 1} 번째 이름 칸 id 가 차례가 아니다`);
    assert.equal(row.label, KO.v2steps.boardPerson.replace('{n}', String(k + 2)), `${k + 1} 번째 라벨이 차례(사람 ${k + 2})가 아니다`);
    assert.equal(row.namePlaceholder, row.label, `${row.nameId} 이름 자리글자가 옆 라벨과 다르다(낡았다) — renumber 가 새로 안 고친다`);
  }
});

test('S5 ★★채워진 생년월일 칸 = 글자 색 `--v2-ink-primary`(자리표시 색이 새지 않는다) · 크기 18 그대로', { skip: SKIP }, async () => {
  const r = await walk();
  assert.ok(r.filled.value.length > 0, '칸이 안 채워졌다 — 이 자가 무작동이다');
  assert.equal(r.filled.color, r.filled.primary, '채워진 생년월일 칸 글자 색이 --v2-ink-primary 가 아니다');
  assert.notEqual(r.filled.color, r.code.token, '채워진 칸이 자리표시 색(회색)이다');
  assert.equal(r.filled.fontSize, r.comp.fontSize, '채워진 생년월일 칸 글자 크기가 컴프 18 과 다르다');
});
