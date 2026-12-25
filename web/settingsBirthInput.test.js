/**
 * 설정 생일 편집기 = 표준 BirthInput(텍스트 SoT + 자체 피커) — ★`0334 §3 B7`.
 *
 *   T1 네이티브 `input[type=date]` 가 설정 화면 어디에도 없다(HEAD 에선 있었다 = 빨강).
 *   T2 타이핑 '1990.05.17' → 저장 → `lumi:selfBirth` = '1990-05-17'(이전과 같은 ISO 문자열) · 성공 문구 그대로.
 *   T3 피커(연 select + 월 select + 일 칸) 로 고른 날 → 저장 → 같은 ISO.
 *   T4 미래 → `birth.future` · 오늘·만 10세 미만 → `onboarding.tooYoung`{15}(「나」 칸 · C199) · 달력에 없는 날 → `birth.invalid`(전부 인라인) · 덜 적음 → `birth.fillAll`(0364 O2) ·
 *      빈 값만 `today.needBirth` · 저장값 불변 (0334 B7 qa: 값이 보이는데 「넣어주세요」는 틀린 말이었다).
 *   T5 다른 행(이름·생시·언어·삭제)의 편집기·행 outerHTML = **부모 커밋 고정본** + 명시된 RC40 차이 각 1회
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
import { walkSettingsDelete } from '../tools/harness-settings-delete.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
// RC39: 설치된 브라우저로도 같은 단언을 실행한다. 기본 실행은 기존 Chromium 유지.
const BROWSER_OPTIONS = process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {};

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
const OTHER_ROWS = ['name', 'hour', 'delete'];
/* 부모 고정본에는 있고 지금 제품에서는 없앤 행(설정 언어 행 · 한국어 먼저 출시). */
const REMOVED_ROWS = ['language'];
/* T4 [입력, 기대 문구] — 시계 고정 2026-08-05(harness-clock). 값이 보이게 들어 있으면 birth.invalid(0334 B7 qa). */
const REJECTS = [
  /* C199(판정 0400 §6) — 옛 판은 넷 다 birth.invalid(「(미래 날짜는 넣을 수 없어요)」 꼬리)였다 = 오늘 · 만 10세 미만엔 거짓.
     설정 = 「나」 칸 → 하한 미달은 기존 나이 문장 onboarding.tooYoung{age: KR 15}(T6a 와 같은 하한) · 미래 = birth.future. */
  ['2027.01.01', KO.birth.future], // 미래
  ['2026.08.05', KO.onboarding.tooYoung.replace('{age}', '15')],// 오늘(만 10세 미만 · 「나」)
  ['1990.02.31', KO.birth.invalidDay.replace('{year}', '1990').replace('{month}', '2').replace('{days}', '28')], // 달력에 없는 날 — 0443 UX #15 틀린 곳을 말한다(그해 2월 28일까지)
  ['2020.01.01', KO.onboarding.tooYoung.replace('{age}', '15')],// 만 10세 미만(「나」)
  ['1990.05', KO.birth.fillAll], // 덜 적음 — 0364 O2: 빈칸 · 덜 적음 = 한 문장(birth.fillAll)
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
    const browser = await chromium.launch(BROWSER_OPTIONS);
    const { server, base } = await serve().catch(async error => { await browser.close(); throw error; });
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
      const save = slot.getByRole('button', { name: KO.common.save, exact: true }); // RC40 취소/저장 두 버튼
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
        r.rejects.push({
          bad,
          stored: await stored(),
          note: (await note.textContent()).trim(),
          noteHidden: await note.isHidden(),
          inline: await page.evaluate(() => [...document.querySelectorAll('.feedback-field-error__msg')].map((e) => e.textContent.trim())),
        });
      }

      } catch (e) { r.walkError = String(e.message).split('\n')[0]; } // 구판(네이티브 date)에선 여기서 멈춘다 — T1 이 단언으로 빨개지게

      // T5 다른 행 DOM
      const others = {};
      for (const k of OTHER_ROWS) {
        if (k === 'delete') { others[k] = await walkSettingsDelete(page); continue; }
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

/* T6 국가별 최소연령 경계 — 실렌더(설정 편집기 클릭). 시계 고정 2026-08-05(harness-clock) → 경계는 FIXED_DATE 에서 유도.
 *   KR 15: 2011.08.05 정확 15세 ok · 2011.08.06 14세 거절. VN 16(lumi:lang=vi): 2010.08.05 ok · 2010.08.06·2011.08.05 거절.
 *   거절 문구 = t('onboarding.tooYoung',{age}) (온보딩과 같은 키 · 하한은 국가 상수). */
const VI = JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'));
const tooYoungText = (dict, age) => dict.onboarding.tooYoung.replace('{age}', String(age));
const dot = (iso) => iso.replaceAll('-', '.');
const shiftYears = (iso, y) => `${Number(iso.slice(0, 4)) - y}${iso.slice(4)}`;
const nextDay = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
let FIXED_DATE_V = null;
function walkMinAge(lang, cases) {
  return (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock, FIXED_DATE } = await import('../tools/harness-clock.mjs');
    FIXED_DATE_V = FIXED_DATE;
    const browser = await chromium.launch(BROWSER_OPTIONS);
    const { server, base } = await serve().catch(async error => { await browser.close(); throw error; });
    try {
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        if (sessionStorage.getItem('t6seeded')) return;
        sessionStorage.setItem('t6seeded', '1');
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, { 'lumi:anonId': 'anon_fixed_0336a5', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SEED_BIRTH, ...(lang ? { 'lumi:lang': lang } : {}) });
      const page = await ctx.newPage();
      page.setDefaultTimeout(15000);
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
      await page.goto(`${base}/public/index.html#/settings`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-row="birth"]').waitFor({ state: 'visible', timeout: 20000 });
      await page.locator('[data-row="birth"]').click();
      const slot = page.locator('[data-slot="birth"]');
      await slot.waitFor({ state: 'visible' });
      const text = slot.locator('input[inputmode="numeric"]');
      const save = slot.getByRole('button', { name: (lang === 'vi' ? VI : KO).common.save, exact: true }); // RC40 취소/저장 두 버튼
      const note = slot.locator('.form-note');
      const out = [];
      for (const iso of cases) {
        await page.evaluate((v) => localStorage.setItem('lumi:selfBirth', v), SEED_BIRTH);
        await text.fill(dot(iso));
        await save.click();
        out.push({ iso, stored: await page.evaluate(() => localStorage.getItem('lumi:selfBirth')), note: (await note.textContent()).trim(),
          noteHidden: await note.isHidden(), inline: await slot.locator('.feedback-field-error__msg').allTextContents() });
      }
      await ctx.close();
      return { errors, out };
    } finally {
      await browser.close();
      server.close();
    }
  })();
}
function boundaries(minAge) {
  const ok = shiftYears(FIXED_DATE_V, minAge);
  return { ok, bad: nextDay(ok) };
}
let kr = null; let vn = null;

test('T6a ★설정 KR 하한 15 — 정확 15세 통과 · 하루 모자라면 거절 · 문구 = onboarding.tooYoung{age:15}', { skip: SKIP }, async () => {
  const { FIXED_DATE } = await import('../tools/harness-clock.mjs');
  FIXED_DATE_V = FIXED_DATE;
  const b = boundaries(15);
  assert.equal(b.ok, '2011-08-05');
  kr ||= await walkMinAge(null, [b.ok, b.bad]);
  assert.deepEqual(kr.errors, []);
  assert.equal(kr.out[0].stored, b.ok, 'KR 만 15세 정확이 거절됐다');
  assert.equal(kr.out[0].note, KO.settings.selfBirthSaved);
  assert.equal(kr.out[0].noteHidden, false);
  assert.deepEqual(kr.out[0].inline, []);
  assert.equal(kr.out[1].stored, SEED_BIRTH, 'KR 만 14세가 저장됐다');
  // RC39 5-5: 거부 문구는 동일하며 표시 위치만 하단 note → 생일 인라인.
  assert.equal(kr.out[1].noteHidden, true);
  assert.equal(kr.out[1].note, '');
  assert.deepEqual(kr.out[1].inline, [tooYoungText(KO, 15)]);
  assert.notEqual(kr.out[1].inline[0], KO.feedback.birthTooYoung, '거짓 문구(만 10세) 회귀');
});

test('T6b ★설정 VN 하한 16(lumi:lang=vi) — 2010.08.05 통과 · 2010.08.06·2011.08.05 거절 · 문구 vi onboarding.tooYoung{age:16}', { skip: SKIP }, async () => {
  const { FIXED_DATE } = await import('../tools/harness-clock.mjs');
  FIXED_DATE_V = FIXED_DATE;
  const b = boundaries(16);
  assert.equal(b.ok, '2010-08-05');
  vn ||= await walkMinAge('vi', [b.ok, b.bad, '2011-08-05']);
  assert.deepEqual(vn.errors, []);
  assert.equal(vn.out[0].stored, b.ok, 'VN 만 16세 정확이 거절됐다');
  assert.equal(vn.out[0].note, VI.settings.selfBirthSaved);
  assert.equal(vn.out[0].noteHidden, false);
  assert.deepEqual(vn.out[0].inline, []);
  for (const i of [1, 2]) {
    assert.equal(vn.out[i].stored, SEED_BIRTH, `VN ${vn.out[i].iso} 가 저장됐다`);
    assert.equal(vn.out[i].noteHidden, true);
    assert.equal(vn.out[i].note, '');
    assert.deepEqual(vn.out[i].inline, [tooYoungText(VI, 16)], `VN ${vn.out[i].iso} 거절 문구`);
  }
});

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

test('T4 ★미래 → birth.future · 오늘·만 10세 미만 → onboarding.tooYoung · 없는 날 → birth.invalid(인라인 · C199) · 덜 적음 → birth.fillAll(0364 O2) · 빈 값만 today.needBirth · 저장값 불변', { skip: SKIP }, async () => {
  const r = await walk();
  assert.equal(r.rejects.length, REJECTS.length);
  for (const [i, x] of r.rejects.entries()) {
    assert.equal(x.bad, REJECTS[i][0]);
    assert.equal(x.stored, '1992-03-14', `'${x.bad}' 가 저장을 바꿨다`);
    // RC39 5-5: 빈칸·미완성까지 인라인 한 곳. REJECTS 문구와 저장값 단언은 그대로.
    assert.equal(x.noteHidden, true, `'${x.bad}' 인라인이 서는데 노트도 섰다`);
    assert.equal(x.note, '', `'${x.bad}' 하단 note 잔상 0`);
    assert.deepEqual(x.inline, [REJECTS[i][1]], `'${x.bad}' 인라인 거부 문구`);
  }
});

test('T5 ★다른 행 outerHTML = 부모 고정본 + RC40 편집·삭제 차이 각 1회 · 성별 추가 1행 · 삭제는 빈 숨김/바로 확인', { skip: SKIP }, async (t) => {
  const r = await walk();
  if (process.env.B7_DUMP) {
    writeFileSync(process.env.B7_DUMP, `${JSON.stringify({ others: r.others, otherRows: r.otherRows }, null, 1)}\n`);
  }
  assert.deepEqual(Object.keys(PARENT_EXPECT.others).filter((k) => !REMOVED_ROWS.includes(k)), OTHER_ROWS, '고정본 행 목록');
  /* ★2026-11-23(RC38-UX 글자 표 · saju.hourUnknown 「모름」 → 「몰라요」) — 고정본은 부모 커밋 바이트 그대로 두고 **의도된 글자 차이를 목록으로** 적용한다
   *   (고정본을 고치면 「부모 그대로」가 사라진다). 차이 1 개 · 적용 자리는 정확히 1 곳이어야 한다(0 곳 = 조용한 무작동). */
  const COPY_DELTA = [
    ['hour', '<option value="unknown">모름</option>', '<option value="unknown">몰라요</option>'],
    /* 0451③ 설명체 — 옛 안내 한 줄(t-caption · 「…4주 사주가 완성돼요」)이 설명 문단(t-body-relaxed)으로 바뀌었다. */
    ['hour', '<p class="t-caption t-muted">태어난 시를 알면 4주 사주가 완성돼요</p>', `<p class="t-body-relaxed t-muted">${KO.saju.hourPrompt}</p>`],
  ];
  // RC40 SETTINGS-EDIT 5곳 + DELETE 1곳. 부모 고정본은 보존하고 각각 정확히 1회 적용한다.
  const oldSave = `<button class="btn btn--ghost tap" type="button">${KO.common.save}</button>`;
  const actions = `<div class="settings-editor__actions"><button class="btn btn--ghost tap" type="button">${KO.common.cancel}</button>${oldSave}</div>`;
  const EDIT_DELTA = [
    ['name', oldSave, actions],
    /* 0451③ — 부모 고정본의 안내 글자는 옛 판(「화면에 표시되는 이름이에요 · …」)이다. 찾는 쪽만 옛 글자로, 바꿔 넣는 쪽은 새 팩 글자(KO)다. */
    ['name', '<p class="t-caption t-muted">화면에 표시되는 이름이에요 · 이 기기에만 저장돼요</p><input', `<label class="field"><span class="field__label">${KO.settings.rowName}</span><input`],
    ['name', `placeholder="${KO.me}">`, `placeholder="${KO.me}"></label><p class="t-body-relaxed t-muted">${KO.settings.selfNameHint}</p>`],
    ['hour', oldSave, actions],
    ['delete', `<div data-slot="delete" class="settings-editor" data-built="1"><div class="stack--tight stack"><button class="btn btn--primary btn--block tap" type="button">${KO.settings.deleteData}</button></div></div>`, '<div data-slot="delete" class="settings-editor" hidden=""></div>'],
  ];
  const expectOf = (k) => COPY_DELTA.filter(([dk]) => dk === k).reduce((s, [, from, to]) => {
    assert.equal(s.split(from).length - 1, 1, `${k} 고정본에 글자 차이 자리가 정확히 1 곳이 아니다: ${from}`);
    return s.replace(from, to);
  }, EDIT_DELTA.filter(([dk]) => dk === k).reduce((s, [, from, to]) => {
    assert.equal(s.split(from).length - 1, 1, `${k} RC40 구조 차이 자리 1/1`);
    return s.replace(from, to);
  }, PARENT_EXPECT.others[k]));
  assert.equal(EDIT_DELTA.length, 5);
  assert.equal(EDIT_DELTA.filter(([k]) => k === 'delete').length, 1);
  t.diagnostic('RC40 편집 차이 4 + 삭제 슬롯 → 빈 숨김 차이 1; 각 고정본에 정확히 1회 적용');
  t.diagnostic(`T5 의도된 글자 차이 ${COPY_DELTA.length}(${COPY_DELTA.map(([k]) => k)})`);
  for (const k of OTHER_ROWS) {
    assert.ok(r.others[k].length > 0, `${k} 편집기가 안 섰다`);
    assert.ok(!r.others[k].includes('birth-picker'), `${k} 편집기에 피커가 샜다`);
    assert.equal(r.others[k], expectOf(k), `${k} 편집기 outerHTML 이 부모 커밋(+ 의도된 글자 차이)과 다르다`);
  }
  /* ★기준선 갱신(판정 0397 §2-3 · T-B) — 행 버튼 비교는 **「옛 3행 그대로 + 의도된 차이 1 행(성별)」** 로 센다.
   *  성별 행을 비교에서 빼면 「통과」가 아무것도 안 보장한다 → 예외 목록을 적고 개수를 단언한다(예외 1).
   *  뮤턴트: 성별 라벨 한 글자 바꿈(MU-T5) · 옛 3행 중 하나 바꿈 = 빨강. */
  const rowKey = (h) => (/data-row="([^"]+)"/.exec(h) || [])[1];
  /* RC38 시 행 글자 1곳 + RC40 DELETE 행 접힘 1곳. 부모는 삭제 슬롯을 열어 true였고 지금은 확인 중에도 false다. */
  const ROW_DELTA = [
    ['hour', 'settings-row__value--unset">모름<', 'settings-row__value--unset">몰라요<'],
    ['delete', 'aria-expanded="true"', 'aria-expanded="false"'],
  ];
  assert.equal(ROW_DELTA.length, 2);
  const fixtureRows = PARENT_EXPECT.otherRows.split('\n');
  assert.equal(fixtureRows.filter((h) => REMOVED_ROWS.includes(rowKey(h))).length, REMOVED_ROWS.length, '없앤 행이 고정본에 각 1 개');
  const parentRows = fixtureRows.filter((h) => !REMOVED_ROWS.includes(rowKey(h))).map((h) => ROW_DELTA.filter(([k]) => k === rowKey(h)).reduce((s, [, from, to]) => {
    assert.equal(s.split(from).length - 1, 1, `${rowKey(h)} 행 고정본에 글자 차이 자리가 정확히 1 곳이 아니다`);
    return s.replace(from, to);
  }, h));
  assert.equal(parentRows.filter((h) => rowKey(h) === 'hour').length, 1, '고정본에 시 행이 정확히 1 개가 아니다(행 글자 차이 무작동 방지)');
  assert.equal(parentRows.filter((h) => rowKey(h) === 'delete').length, 1, '고정본 삭제 행 차이도 정확히 1회 적용');
  const nowRows = r.otherRows.split('\n');
  const INTENDED_ADDED = ['gender'];
  const added = nowRows.filter((h) => !parentRows.includes(h));
  const removed = parentRows.filter((h) => !nowRows.includes(h));
  t.diagnostic(`T5 옛 행 ${parentRows.length} · 지금 행 ${nowRows.length} · 추가 ${added.length}(${added.map(rowKey)}) · 사라짐 ${removed.length} · 예외 ${INTENDED_ADDED.length}`);
  assert.deepEqual(removed, [], '옛 3행이 바뀌었거나 사라졌다');
  assert.deepEqual(added.map(rowKey), INTENDED_ADDED, '의도된 차이(성별 1 행) 말고 다른 행이 달라졌다');
  assert.deepEqual(nowRows.filter((h) => parentRows.includes(h)), parentRows, '옛 3행 차례가 바뀌었다');
  assert.equal(nowRows.length, parentRows.length + INTENDED_ADDED.length, '행 수 = 옛 3 + 의도 1');
  const g = added[0];
  assert.ok(/class="settings-row__label t-body">성별 <span class="t-faint">\(선택\)<\/span><\/span>/.test(g), `성별 행 라벨 글자가 사양과 다르다 ${g}`);
  /* RC40 :75 — null은 settings.notSet, 이번 편집의 몰라요 칩 선택만 별도로 표시한다. */
  assert.ok(/aria-expanded="false"/.test(g) && g.includes(`settings-row__value--unset">${KO.settings.notSet}<`), `성별 행 접힘·미설정 값이 사양과 다르다 ${g}`);
  assert.equal(nowRows.findIndex((h) => rowKey(h) === 'gender'), 2, '성별 행 자리 = 시 다음 · 언어 앞');
});
