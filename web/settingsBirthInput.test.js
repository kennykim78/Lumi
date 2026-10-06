/**
 * 설정 생일 편집기 = 표준 BirthInput(텍스트 SoT + 자체 피커) — ★`0334 §3 B7`.
 *
 *   T1 네이티브 `input[type=date]` 가 설정 화면 어디에도 없다(HEAD 에선 있었다 = 빨강).
 *   T2 타이핑 '1990.05.17' → 저장 → `lumi:selfBirth` = '1990-05-17'(이전과 같은 ISO 문자열) · 성공 문구 그대로.
 *   T3 피커(연 select + 월 select + 일 칸) 로 고른 날 → 저장 → 같은 ISO.
 *   T4 미래·오늘·달력에 없는 날·만 10세 미만·덜 적음 → `birth.invalid` · 빈 값만 `today.needBirth` · 저장값 불변
 *      (0334 B7 qa: 값이 보이는데 「넣어주세요」는 틀린 말이었다).
 *   T5 다른 행(이름·생시·언어·삭제)의 편집기·행 outerHTML 이 **부모 커밋 고정본**과 바이트 같다
 *      (`settingsBirthInput.parent-rows.json` · 덤프는 `B7_DUMP` 가 있으면 파일로). 뮤테이션 M4(이름 placeholder 'MUT') = 빨강.
 *
 * ⚠️ 안 보는 것: 생일 외 행의 픽셀 · vi · 실제 모바일 키패드. 무겁다(브라우저) — playwright 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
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

const SEED_BIRTH = '1985-03-02';
const OTHER_ROWS = ['name', 'hour', 'language', 'delete'];
/* T4 [입력, 기대 문구] — 시계 고정 2026-08-05(harness-clock). 값이 보이게 들어 있으면 birth.invalid(0334 B7 qa). */
const REJECTS = [
  ['2027.01.01', KO.birth.invalid], // 미래
  ['2026.08.05', KO.birth.invalid], // 오늘(만 10세 미만)
  ['1990.02.31', KO.birth.invalid], // 달력에 없는 날
  ['2020.01.01', KO.birth.invalid], // 만 10세 미만
  ['1990.05', KO.birth.invalid], // 덜 적음
  ['', KO.today.needBirth], // 빈 값
];
/* T5 기대값 = **부모 커밋(e6eed43^ = 702d769)** 에서 같은 걸음으로 뜬 다른 행들의 outerHTML(손 편집 0).
 *   생성: 부모 worktree 에 이 시험을 복사해 `B7_DUMP=<파일>` 로 한 번 돌린 덤프 → `_parent` 블록.
 *   ⚠️ 다른 행을 일부러 바꾸면 이 고정본도 같이 다시 떠야 한다(그 커밋의 부모에서). */
const PARENT_EXPECT = JSON.parse(readFileSync(join(ROOT, 'web/settingsBirthInput.parent-rows.json'), 'utf8'));
let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    try {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        if (sessionStorage.getItem('b7seeded')) return;
        sessionStorage.setItem('b7seeded', '1');
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, { 'lumi:anonId': 'anon_fixed_0334b7', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SEED_BIRTH });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/settings`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-row="birth"]').waitFor({ state: 'visible', timeout: 20000 });

      const stored = () => page.evaluate(() => localStorage.getItem('lumi:selfBirth'));
      const slot = page.locator('[data-slot="birth"]');
      const r = { errors };

      await page.locator('[data-row="birth"]').click();
      await slot.waitFor({ state: 'visible' });
      r.nativeDateCount = await page.evaluate(() => document.querySelectorAll('input[type="date"]').length);
      r.birthInputs = await slot.evaluate((s) => [...s.querySelectorAll('input')].map((i) => ({ type: i.type, inputmode: i.getAttribute('inputmode') })));
      r.hasPicker = (await slot.locator('.birth-picker').count()) === 1;

      try {
      r.prefill = await slot.locator('input[inputmode="numeric"]').inputValue({ timeout: 2000 });
      const text = slot.locator('input[inputmode="numeric"]');
      const save = slot.locator('button.btn--ghost');
      const note = slot.locator('.form-note');
      const rowValue = () => page.locator('[data-row="birth"] .settings-row__value').textContent();

      // T2 타이핑
      await text.fill('1990.05.17');
      await save.click();
      r.typed = { stored: await stored(), note: (await note.textContent()).trim(), noteHidden: await note.isHidden(), rowValue: (await rowValue()).trim() };

      // T3 피커
      await text.fill('');
      if (!(await slot.locator('.birth-picker__year').isVisible())) await slot.locator('.birth-picker__toggle').click();
      await slot.locator('.birth-picker__year').selectOption('1992');
      await slot.locator('.birth-picker__month').selectOption('3');
      await slot.locator('.birth-picker__day[data-day="14"]').click();
      r.pickedText = await text.inputValue();
      await save.click();
      r.picked = { stored: await stored(), note: (await note.textContent()).trim() };

      // T4 거부
      r.rejects = [];
      for (const bad of REJECTS.map((x) => x[0])) {
        await text.fill(bad);
        await save.click();
        r.rejects.push({ bad, stored: await stored(), note: (await note.textContent()).trim() });
      }

      } catch (e) { r.walkError = String(e.message).split('\n')[0]; } // 구판(네이티브 date)에선 여기서 멈춘다 — T1 이 단언으로 빨개지게

      // T5 다른 행 DOM
      const others = {};
      for (const k of OTHER_ROWS) {
        await page.locator(`[data-row="${k}"]`).click();
        others[k] = await page.locator(`[data-slot="${k}"]`).evaluate((s) => s.outerHTML);
      }
      r.others = others;
      r.otherRows = await page.evaluate(() => [...document.querySelectorAll('[data-row]')].filter((e) => e.dataset.row !== 'birth').map((e) => e.outerHTML).join('\n'));
      await ctx.close();
      return r;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('T1 ★네이티브 input[type=date] 0 · 표준 BirthInput(숫자 텍스트 + 피커) 로 교체', { skip: SKIP }, async () => {
  const r = await walk();
  assert.deepEqual(r.errors, [], 'pageerror');
  assert.equal(r.nativeDateCount, 0, '설정 화면에 네이티브 date 입력이 남았다');
  assert.ok(!r.birthInputs.some((i) => i.type === 'date'));
  assert.ok(r.birthInputs.some((i) => i.type === 'text' && i.inputmode === 'numeric'), '숫자 텍스트 입력이 없다');
  assert.ok(r.hasPicker, '피커가 없다');
  assert.equal(r.walkError, undefined, `표준 입력 걸음이 중간에 멈췄다: ${r.walkError}`);
  assert.equal(r.prefill, '1985.03.02', '저장된 생일 프리필(표시 YYYY.MM.DD)');
});

test('T2 ★타이핑 → 같은 ISO 문자열 저장 · 성공 문구 그대로', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.typed.stored, '1990-05-17');
  assert.equal(r.typed.note, KO.settings.selfBirthSaved);
  assert.equal(r.typed.noteHidden, false);
  assert.ok(r.typed.rowValue.length > 0 && r.typed.rowValue !== KO.settings.notSet, '행 값 부분 갱신');
});

test('T3 ★피커로 고른 날 → 같은 ISO 문자열 저장', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.pickedText, '1992.03.14');
  assert.equal(r.picked.stored, '1992-03-14');
  assert.equal(r.picked.note, KO.settings.selfBirthSaved);
});

test('T4 ★미래·오늘·없는 날·만 10세 미만·덜 적음 → birth.invalid · 빈 값만 today.needBirth · 저장값 불변', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.rejects.length, REJECTS.length);
  for (const [i, x] of r.rejects.entries()) {
    assert.equal(x.bad, REJECTS[i][0]);
    assert.equal(x.stored, '1992-03-14', `'${x.bad}' 가 저장을 바꿨다`);
    assert.equal(x.note, REJECTS[i][1], `'${x.bad}' 거부 문구`);
  }
});

test('T5 ★다른 행(이름·생시·언어·삭제) 편집기·행 outerHTML = 부모 커밋 그대로', { skip: SKIP }, async () => {
  const r = await walk();
  if (process.env.B7_DUMP) {
    writeFileSync(process.env.B7_DUMP, `${JSON.stringify({ others: r.others, otherRows: r.otherRows }, null, 1)}\n`);
  }
  assert.deepEqual(Object.keys(PARENT_EXPECT.others), OTHER_ROWS, '고정본 행 목록');
  for (const k of OTHER_ROWS) {
    assert.ok(r.others[k].length > 0, `${k} 편집기가 안 섰다`);
    assert.ok(!r.others[k].includes('birth-picker'), `${k} 편집기에 피커가 샜다`);
    assert.equal(r.others[k], PARENT_EXPECT.others[k], `${k} 편집기 outerHTML 이 부모 커밋과 다르다`);
  }
  assert.equal(r.otherRows, PARENT_EXPECT.otherRows, '생일 밖 행 버튼 outerHTML 이 부모 커밋과 다르다');
});
