/**
 * v1 입력 칸 글자 ≥ 16 — iOS 확대 잠금 · ★`0336 §9-4` R2 · RC23-K `15a`(`type.input` 16/24/400).
 *
 *   iOS Safari 는 글자 16px 미만 입력 칸에 초점이 가면 화면을 확대한다. 0334 C2 전수
 *   (`_workspace/0334/ios-census` · 46 시나리오)가 v1 16 미만 **68 곳**을 찾았고 출처는 셋뿐이었다 —
 *   `.input`(base.css · `--type-body-size` 15 를 빌림) · 별명 시트 `input.birth-field`(글자 크기 선언 0 →
 *   브라우저 기본 13.33) · 사람 목록 검색 인라인 14.
 *
 *   I0 대조군 — 출처 셋이 각각 실제로 렌더됐다(이름으로 찾는다 · 없으면 이 자는 아무것도 안 본 것).
 *   I1 ★★키 화면 다섯에서 확대 대상 칸(input 글자류 · select · textarea) **전부** 계산 글자 ≥ 16
 *      (보이는 칸 + 숨은 DOM 칸 둘 다 — 전수와 같은 잣대).
 *   I2 `.input` 계산 글자 = `--type-input-size` 해석값(토큰을 탄다 · 리터럴 16 이 아니다).
 *   I0b ★R2/R3 qa G1·G2 — 결과 뷰(`#/couple?s=date|bond&r=1` · 상대 생일 제출 뒤)의 `select.save-row-card__select` 가
 *      실제로 렌더됐다 + 모임 보드 저장 행(`SavePersonRow`)은 정적 마운트로 `.save-person-row__select` 를 잰다.
 *      (I1 이 둘 다 전수에 넣는다 — 인라인 `font-size:14px` 가 돌아오면 I1 이 빨개진다.)
 *   I3 ⛔`--type-body-size` = 15px 그대로(본문은 올리지 않는다 · 15a 결정).
 *
 * ★관측 범위(이 자가 **안 보는 것**): 키 화면 다섯 + 결과 뷰 둘 + 정적 마운트 하나(온보딩 · 사람 목록+추가 시트 · 모임 별명 시트 ·
 *   설정 행 전부 · join.html)만 돈다 — 전수 46 시나리오는 `_workspace/0336/r2/census.mjs` 가 본다.
 *   Chromium 계산값이다(실제 iOS Safari 아님 · UA 기본값은 엔진마다 다르다). ko · 430 · 라이트만.
 *   결과 뷰는 couple date·bond(상대 생일 제출 = sessionStorage resume 로 재현)만 본다 —
 *   회사·curious·리포트 결과 뷰는 안 본다. 모임 보드 저장 행은 **실방이 아니라 정적 마운트**(`SavePersonRow` 를 페이지에
 *   붙여 잼 · 보드 화면 경로는 안 밟는다). 방/구매 상태 뒤 화면 · v2 면은 안 본다. 버튼(성별 칸 등)은 확대가 없어 범위 밖.
 * 안 보는 것: 피커 패널 · select · 요일 줄 · 접힌 줄의 계산 값(입력 상자 높이 8 개만 잰다 · 0360 §13 B2).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { walkSettingsDelete } from '../tools/harness-settings-delete.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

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
    const file = normalize(join(ROOT, path === '/' ? '/public/index.html' : path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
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

const PEOPLE = [
  { id: 'p_lock1', nickname: '지민', birth: '1995-08-15', relation: 'friend' },
  { id: 'p_lock2', nickname: '동료', birth: '1991-03-09', relation: 'work' },
];
const BASE_SEED = { 'lumi:anonId': 'anon_fixed_0336r2', 'lumi:selfBirth': '1990-01-01', 'lumi:selfName': '예시', 'lumi:ageConfirmed': '1' };
/* ★0366 OF — 이 시험은 v1 계약이다. `v2CoupleDoor` 를 **명시적으로 끈다**: 켠 판(K3 · 나라 설정 true)에선 `#/couple` 이 v2 로 갈음돼
   v1 칸을 못 만난다. VN 은 켠 뒤에도 v1 을 쓴다 → 이 계약은 어느 나라 설정에도 기대지 않고 선다. */
const V1_PIN = { 'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: false }) };
const SEEDS = {
  none: { ...V1_PIN },
  self: { ...BASE_SEED, ...V1_PIN },
  people: { ...BASE_SEED, ...V1_PIN, 'lumi:people': JSON.stringify(PEOPLE) },
};

/* 결과 뷰 재현 — `resumeSave('couple',…)` 가 쓰는 sessionStorage 키(app.js). 상대 생일 제출과 같은 경로. */
const resumeCouple = (s) => ({ 'lumi:resume:couple': JSON.stringify({ mode: 'partner', b: '1995-08-15', s }) });

/* 상태 액션 — 전수(census.mjs)와 같은 걸음 · 페이지 안 클릭만. */
const ACTIONS = {
  pickers: async (page) => {
    for (let i = 0; i < 6; i++) {
      const toggle = await page.evaluateHandle(() => [...document.querySelectorAll('.birth-picker__toggle')]
        .find((b) => b.offsetParent !== null && b.getAttribute('aria-expanded') !== 'true') || null);
      try {
        if (!toggle.asElement()) break;
        await toggle.evaluate((b) => b.click());
        // 누른 바로 그 피커의 펼침 상태와 패널을 기다린다.
        await page.waitForFunction((b) => b.isConnected && b.getAttribute('aria-expanded') === 'true'
          && b.closest('.birth-picker').querySelector('.birth-picker__panel').hidden === false, toggle);
      } finally { await toggle.dispose(); }
    }
  },
  /* 0394 SS — 온보딩 선택 칸이 접힌 두 행으로 선다(판 RC29-S 20b) · 행을 눌러 칸을 편 뒤 잰다(칸 · 높이 전수는 그대로). */
  optRows: async (page) => {
    await page.evaluate(() => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); });
    await page.locator('#onb-name').waitFor({ state: 'visible' });
    await page.locator('#onb-hour').waitFor({ state: 'visible' });
  },
  settingsRows: async (page) => {
    const keys = await page.locator('[data-act="row"]').evaluateAll(rows => rows.map(r => r.dataset.row));
    assert.deepEqual(keys, ['birth', 'name', 'hour', 'gender', 'delete'], '설정 전 행을 실제로 걷는다');
    for (const key of keys) {
      if (key === 'delete') { await walkSettingsDelete(page); continue; }
      await page.evaluate((k) => { const r = document.querySelector(`[data-row="${k}"]`); if (r && r.getAttribute('aria-expanded') !== 'true') r.click(); }, key);
      await page.waitForFunction((k) => {
        const row = document.querySelector(`[data-row="${k}"]`);
        const slot = row && document.querySelector(`[data-slot="${row.dataset.row}"]`);
        return row?.getAttribute('aria-expanded') === 'true' && slot && !slot.hidden && slot.dataset.built === '1';
      }, key);
    }
  },
  peopleAdd: async (page) => {
    await page.locator('[data-act="add"]').click();
    await page.locator('.feedback-sheet__body .person-group input.input').first().waitFor({ state: 'visible' });
  },
  mountSaveRows: async (page) => {
    await page.evaluate(async () => {
      const a = await import('/web/ui/SaveRowCard.js');
      const b = await import('/web/ui/SavePersonRow.js');
      const opts = { person: { nickname: 'x', birth: '1995-08-15' }, tone: 'date', hint: 'h', saveLabel: 's', savedLabel: 'd', relationLabel: 'r', relationOptions: [{ value: 'friend', label: 'f' }], defaultRelation: 'friend', onSave() {} };
      document.body.append(a.SaveRowCard(opts), b.SavePersonRow(opts));
    });
  },
  partyNick: async (page) => {
    await page.locator('[data-act="editNickname"]').click();
    await page.locator('.feedback-sheet__body input.birth-field').waitFor({ state: 'visible' });
  },
};

const SCENARIOS = [
  { id: 'onboarding', ready: '#onb-birth', url: '/public/index.html#/', seed: 'none', acts: ['pickers', 'optRows'] },
  { id: 'people+add', ready: 'input[data-act="search"]', url: '/public/index.html#/people', seed: 'people', acts: ['peopleAdd', 'pickers'] },
  { id: 'party nickname sheet', ready: '[data-act="editNickname"]', url: '/public/index.html#/party', seed: 'self', acts: ['partyNick'] },
  { id: 'settings rows', ready: '[data-act="row"][data-row="birth"]', url: '/public/index.html#/settings', seed: 'people', acts: ['settingsRows', 'pickers'] },
  { id: 'result couple date', url: '/public/index.html#/couple?s=date&r=1', seed: 'self', session: resumeCouple('date'), ready: 'select.save-row-card__select', acts: [] },
  { id: 'result couple bond', url: '/public/index.html#/couple?s=bond&r=1', seed: 'self', session: resumeCouple('bond'), ready: 'select.save-row-card__select', acts: [] },
  { id: 'party save rows (static mount)', ready: '#app section.stack--tight h2', url: '/public/index.html#/legal/terms', seed: 'self', acts: ['mountSaveRows'] },
  { id: 'join.html', ready: 'input[data-role="birth"]', url: '/public/join.html', seed: 'none', acts: ['pickers'] },
  /* 0358 W3 — 글꼴 전수(I5) 때문에 더한 라우트 넷. ★I5 만 쓰는 것이 아니다 — 같은 걸음을 I0 · I1 · I6 도 돈다(모든 시나리오가 한 walk 를 공유).
   *   (옛 `famOnly` 표지는 읽는 곳이 0 이라 뺐다 · 0358 W3 qa 조건 2) */
  { id: 'fam couple date', ready: 'input[data-role="partnerBirth"]', url: '/public/index.html#/couple?s=date', seed: 'self', acts: ['pickers'] },
  { id: 'fam couple bond', ready: 'input[data-role="friendBirth"]', url: '/public/index.html#/couple?s=bond', seed: 'self', acts: ['pickers'] },
  { id: 'fam curious', ready: '.person-group input.input', url: '/public/index.html#/curious', seed: 'people', acts: ['pickers'] },
  { id: 'fam people/p_lock1', ready: '[data-act="couple"]', url: '/public/index.html#/people/p_lock1', seed: 'people', acts: [] },
];

/** 화면/액션 DOM 생성 뒤 호출: 늦게 주입된 CSS도 적용될 때까지 기다린다. */
async function waitForStyles(page) {
  await page.waitForFunction(() => {
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
    return ['tokens.css', 'base.css', 'fonts.css'].every((name) => links.some((l) => new URL(l.href).pathname.endsWith('/' + name)))
      && links.every((l) => l.sheet && !l.disabled && (!l.media || matchMedia(l.media).matches));
  });
  await page.evaluate(async () => { await document.fonts.ready; });
}

/** 페이지 안 — 확대 대상 칸 전부(보이는 것 + 숨은 DOM)의 계산 글자 · 출처 대조군 · 토큰 해석값. */
async function collectInPage() {
  const TEXTLIKE = new Set(['text', 'search', 'tel', 'url', 'email', 'password', 'number', 'date', 'datetime-local', 'month', 'week', 'time', '']);
  const name = (e) => {
    let s = e.tagName.toLowerCase();
    if (e.id) s += '#' + e.id;
    const cl = (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3);
    if (cl.length) s += '.' + cl.join('.');
    const dr = e.getAttribute('data-act') || e.getAttribute('data-role');
    if (dr) s += `[${dr}]`;
    return s;
  };
  const fields = [];
  document.querySelectorAll('input,select,textarea').forEach((e) => {
    const tag = e.tagName.toLowerCase();
    const type = tag === 'input' ? (e.getAttribute('type') || 'text').toLowerCase() : tag;
    if (tag === 'input' && !TEXTLIKE.has(type)) return;
    const cs = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    const visible = cs.display !== 'none' && cs.visibility !== 'hidden' && (r.width > 0 || r.height > 0) && !e.closest('[hidden]');
    fields.push({ name: name(e), fontSize: parseFloat(cs.fontSize), visible, family: cs.fontFamily });
  });
  /* 0358 W3 — fields 각 칸에 계산 글꼴(family)을 같이 싣는다(I5). 체크박스·라디오 등은 TEXTLIKE 밖 = 글자 없음 = 집합 밖. */
  const fsOf = (sel) => {
    const e = document.querySelector(sel);
    return e ? { fontSize: parseFloat(getComputedStyle(e).fontSize), visible: !!e.offsetParent || getComputedStyle(e).position === 'fixed' } : null;
  };
  const root = getComputedStyle(document.documentElement);
  const firstInput = document.querySelector('.input');
  /* ★Noto 적재 = 잴 칸의 **실제 글자**(placeholder · value · select 의 option 글자) + 표본을 덮는 웹 글꼴 면이 전부 loaded.
   *   `document.fonts.check` 는 공허하게 참이다(web/v2FontProbe.js:24 · qa mut3: woff2 404 인데 참).
   *   `fonts.load(font, text)` 는 그 글자의 unicode-range 를 덮는 면만 돌려준다 — 0 개(fonts.css 없음)도 실패, error 면도 실패.
   *   ★잴 칸 글자를 런타임에 모은다(0358 f7dda9c qa G1 — 고정 표본은 「닉네임」의 「닉」 조각을 못 덮었다).
   *   ★높이(boxes)를 재기 **전에** 기다린다(qa G2 — 뒤에 걸면 「적재할 수 있다」만 보고 「잴 때 적재돼 있었다」는 못 본다). */
  const cellText = [...document.querySelectorAll('input,select')]
    .map((e) => (e.getAttribute('placeholder') || '') + (e.value || '') + (e.tagName === 'SELECT' ? [...e.options].map((o) => o.text).join('') : ''))
    .join('');
  const notoFaces = [];
  for (const w of ['300', '400']) {
    let faces = [];
    try { faces = await document.fonts.load(`${w} 16px "Noto Sans KR"`, '0123456789. ' + cellText); } catch (e) { notoFaces.push({ w, err: String(e) }); continue; }
    notoFaces.push({ w, n: faces.length, bad: faces.filter((f) => f.status !== 'loaded').length });
  }
  return {
    fields,
    probes: {
      dotInput: firstInput ? parseFloat(getComputedStyle(firstInput).fontSize) : null,
      nickSheet: fsOf('.feedback-sheet__body input.birth-field'),
      peopleSearch: fsOf('input[data-act="search"]'),
      saveRowCardSelect: fsOf('select.save-row-card__select'),
      savePersonRowSelect: fsOf('select.save-person-row__select'),
    },
    /* 0356 W2 — 사람 검색 칸 글꼴 = body 글꼴(input 은 UA 기본 Arial · 담당 규칙 = base.css 의 P3 `.people-search { font: inherit }`). */
    peopleSearchFamily: (() => { const e = document.querySelector('input[data-act="search"]'); return e ? getComputedStyle(e).fontFamily : null; })(),
    /* 0358 W3 I6 — 높이 잠금용: 글자 칸의 id·글자 크기·등폭 여부·상자 높이 + Noto 적재 확인. */
    boxes: [...document.querySelectorAll('input,select')].map((e) => {
      const cs = getComputedStyle(e);
      return { tag: e.tagName.toLowerCase(), id: e.id, size: parseFloat(cs.fontSize), mono: /monospace/i.test(cs.fontFamily), height: e.getBoundingClientRect().height, boxH: e.parentElement ? e.parentElement.getBoundingClientRect().height : null, boxBorder: e.parentElement ? parseFloat(getComputedStyle(e.parentElement).borderTopWidth) : null };
    }),
    notoFaces,   // 위에서 boxes 를 재기 전에 기다린 값
    bodyFamily: getComputedStyle(document.body).fontFamily,
    tokenInputSize: root.getPropertyValue('--type-input-size').trim(),
    tokenBodySize: root.getPropertyValue('--type-body-size').trim(),
  };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    let phase = '브라우저·정적 시험 준비';
    try {
      const { chromium } = await import('playwright');
      const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
      const { server, base } = await serve();
      let browser;
      const out = [];
      try {
        browser = await chromium.launch();
        for (const sc of SCENARIOS) {
          phase = `${sc.id}: 열기`;
          const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
          try {
            await fixClock(ctx);
            await ctx.addInitScript(({ seed, session }) => {
              localStorage.clear();
              for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
              if (session && !sessionStorage.getItem('v1fs-seeded')) { sessionStorage.setItem('v1fs-seeded', '1'); for (const [k, v] of Object.entries(session)) sessionStorage.setItem(k, v); }
            }, { seed: SEEDS[sc.seed], session: sc.session || null });
            await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 introCards.test.js 가 본다
            await ctx.addInitScript(() => { try { localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* storage blocked */ } }); // the one-tap age screen has its own test
            const page = await ctx.newPage();
            page.setDefaultTimeout(15000);
            const errors = [];
            page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
            await page.goto(`${base}${sc.url}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.locator(sc.ready).first().waitFor({ state: 'visible', timeout: 8000 });
            await waitForStyles(page);
            for (const a of sc.acts) {
              phase = `${sc.id}: ${a}`;
              await ACTIONS[a](page);
            }
            phase = `${sc.id}: CSS·글꼴·측정`;
            await waitForStyles(page);
            const r = await page.evaluate(collectInPage);
            out.push({ id: sc.id, errors, rendered: true, ...r });
          } finally { await ctx.close(); }
        }
        return out;
      } finally {
        try { await browser?.close(); } finally { await new Promise((resolve, reject) => server.close((e) => e ? reject(e) : resolve())); }
      }
    } catch (cause) {
      throw new Error(`공통 준비 실패 [v1InputFontSize: ${phase}] — I0~I6이 공유한 한 번의 측정 실패(재실행 없음): ${cause.message}`, { cause });
    }
  })();
  return walked;
}

test('I0 ★대조군 — 출처 셋(`.input` · 별명 시트 `input.birth-field` · 사람 검색)이 실제로 렌더됐다 · pageerror 0', { skip: SKIP }, async (t) => {
  const R = await walk();
  for (const r of R) assert.deepEqual(r.errors, [], `${r.id} pageerror`);
  for (const r of R) assert.equal(r.rendered, true, `★(163) ${r.id} 첫 머리가 안 섰다`);
  const by = Object.fromEntries(R.map((r) => [r.id, r]));
  assert.ok(by['onboarding'].probes.dotInput != null, '온보딩에 .input 칸이 없다 — 자가 썩었다');
  assert.ok(by['people+add'].probes.peopleSearch?.visible, '사람 목록 검색 칸이 안 보인다 — 자가 썩었다');
  assert.ok(by['party nickname sheet'].probes.nickSheet?.visible, '모임 별명 시트 칸이 안 열렸다 — 자가 썩었다');
  const rc = (id) => by[id];
  for (const id of ['result couple date', 'result couple bond']) {
    assert.ok(rc(id).probes.saveRowCardSelect?.visible, `${id}: 결과 뷰에 저장 행 select 가 안 보인다 — 결과 뷰가 안 섰다(자가 썩음)`);
  }
  const st = rc('party save rows (static mount)').probes;
  assert.ok(st.saveRowCardSelect && st.savePersonRowSelect, '정적 마운트 저장 행 select 가 없다 — 자가 썩었다');
  const total = R.reduce((a, r) => a + r.fields.length, 0);
  /* 전수 원자료(0334 C2) 기준 이 다섯 화면의 확대 대상 칸 = 최소 20 — 크게 줄면 걸음이 안 밟힌 것. */
  assert.ok(total >= 20, `확대 대상 칸 ${total} — 걸음이 덜 밟혔다`);
  t.diagnostic(`화면별 확대 대상 칸 수 — ${R.map((r) => `${r.id} ${r.fields.length}`).join(' · ')} · 합 ${total}`);
});

test('I1 ★★키 화면 다섯 — 확대 대상 칸 전부 계산 글자 ≥ 16(iOS 확대 0)', { skip: SKIP }, async () => {
  const R = await walk();
  const bad = [];
  for (const r of R) for (const f of r.fields) if (!(f.fontSize >= 16)) bad.push(`${r.id}: ${f.name} ${f.fontSize}px${f.visible ? '' : ' (숨김)'}`);
  assert.deepEqual(bad, [], `16 미만 ${bad.length} 칸:\n${bad.join('\n')}`);
});

test('I2 `.input` 계산 글자 = `--type-input-size` 해석값(토큰을 탄다)', { skip: SKIP }, async () => {
  const R = await walk();
  for (const r of R) {
    assert.ok(r.tokenInputSize, `${r.id} — --type-input-size 토큰이 없다`);
    if (r.probes.dotInput == null) continue;
    assert.equal(`${r.probes.dotInput}px`, r.tokenInputSize, `${r.id} — .input 글자가 --type-input-size 를 안 탄다`);
  }
});

test('I3 ⛔`--type-body-size` = 15px 그대로(15a — 본문은 올리지 않는다)', { skip: SKIP }, async () => {
  const R = await walk();
  for (const r of R) assert.equal(r.tokenBodySize, '15px', `${r.id} — --type-body-size 가 바뀌었다`);
});

test('I4 ★사람 검색 칸 글꼴 = body 글꼴(0356 W2 — 전엔 UA 기본 Arial · 크기만 보던 I1~I3 은 이 축을 못 봤다)', { skip: SKIP }, async () => {
  const R = await walk();
  const p = R.find((r) => r.id === 'people+add');
  assert.ok(p.peopleSearchFamily, '사람 검색 칸을 못 찾았다 — 자가 썩었다');
  assert.ok(p.bodyFamily && !/^arial$/i.test(p.bodyFamily.trim()), `body 글꼴이 이상하다: ${p.bodyFamily}`);
  assert.equal(p.peopleSearchFamily, p.bodyFamily, `사람 검색 칸 글꼴이 body 와 다르다: ${p.peopleSearchFamily}`);
});

/* 0358 W3 — I5 ★입력 칸 글꼴 = body 글꼴(전수). 정본 글꼴 하나(design.md:93) · 전엔 `input`·`select`·`textarea` 가 UA 기본 Arial 이었다.
 *   I4 는 사람 검색 칸 하나만 봤다 — 이 시험은 위 시나리오 묶음(join.html 포함)의 글자 들어가는 칸 **전부**를 센다.
 *   절대수(EXPECT_FIELDS)는 칸 수가 바뀌면 일부러 빨개진다 — 걸음이 덜 밟힌 것과 새 칸이 생긴 것을 같이 알린다.
 *   ★안 보는 것: 체크박스(settings-switch)는 글자가 없어 집합 밖(영향 없음) · 크기·줄높이는 I1~I3 · 계산 글꼴 문자열 비교이지 실제 그려진 글리프 아님. */
const EXPECT_FIELDS = 44; // 설정 언어 select 를 없앴다(-1)
test('I5 ★입력 칸 글꼴 — 글자 칸 전부 body 글꼴(Arial 0) · 라우트 묶음 절대수', { skip: SKIP }, async (t) => {
  const R = await walk();
  const rows = R.flatMap((r) => r.fields.map((f) => ({ id: r.id, ...f, body: r.bodyFamily })));
  /* 이름 있는 예외 1 — join.html 참여 코드 칸은 인라인 style 로 등폭(ui-monospace)을 일부러 고른다(컴프 4a/join: 숫자 자릿수 정렬). */
  const mono = rows.filter((f) => /monospace/i.test(f.family));
  const bad = rows.filter((f) => f.family !== f.body && !/monospace/i.test(f.family));
  t.diagnostic(`글자 칸 ${rows.length} · 글꼴 다른 칸 ${bad.length} · 등폭 예외 ${mono.length} · join.html ${rows.filter((f) => f.id === 'join.html').length}`);
  assert.deepEqual(mono.map((f) => f.id), ['join.html'], '등폭 예외는 join.html 참여 코드 칸 하나뿐이어야 한다');
  assert.equal(rows.length, EXPECT_FIELDS, `글자 칸 절대수가 ${rows.length} (기대 ${EXPECT_FIELDS}) — 걸음이 덜 밟혔거나 칸이 바뀌었다`);
  assert.ok(rows.some((f) => f.id === 'join.html'), 'join.html 칸이 없다 — 자가 썩었다');
  assert.ok(!/^arial$/i.test(String(rows[0]?.body || '').trim()), 'body 글꼴이 Arial 이다 — 자가 썩었다');
  assert.deepEqual(bad.map((f) => `${f.id}: ${f.name} ${f.family}`), [], `body 글꼴이 아닌 글자 칸 ${bad.length}`);
});

/* 0358 W3 — I6 ★입력 칸 높이 = 판(컴프) 실측 ±1. 글꼴을 앱 글꼴로 바꾸면 `line-height: normal` 칸의 줄 상자가 같이 바뀐다.
 *   판 값 = `_workspace/0358/W3/comp-measure.txt`(판 조각을 판 문서 머리 그대로 렌더 · Noto Sans KR · 430 라이트).
 *   ★Noto 가 안 오면 normal 줄 상자가 판과 다른 값이 되고 그걸 초록으로 받으면 잣대가 없는 것이다 → SKIP 이 아니라 실패.
 *   ~~알려진 차이 1: select#onb-hour 는 60~~ → **0360 O1 (119)ⓐ 로 닫힘**: 판 RC25-M 17b 가 select 를 그대로 두었다(.ti 58) ⇒ 칸 높이를 58 로 박았다.
 *   ★0360 O1 — onb-birth 판 값 82(4b · 줄 높이 선언 없음) → **77**(RC25-M 17b `.bi` line-height 1.3 · 4b + 10c 합본이 이 화면의 정본 ·
 *     판 4b 는 성별 행이 남은 낡은 판 · 0360 §2-1 1). 「시작하기」 아래 끝 652.1(17b · 판 스크립트)이 이 77 위에 선다.
 *   ★안 보는 것: 430 라이트 하나 · 칸 상자만(주변 패딩·테두리 아님 — 단 join 이름 칸 상자는 0360 J1 부터 따로 잰다: 판 56) · Chromium 계산값. */
test('I6 ★입력 칸 높이 — 판 일치 8 · 알려진 차이 0', { skip: SKIP }, async (t) => {
  const R = await walk();
  const fontBad = R.flatMap((r) => r.notoFaces.filter((f) => f.err || !(f.n > 0) || f.bad > 0).map((f) => `${r.id} w${f.w} ${JSON.stringify(f)}`));
  assert.deepEqual(fontBad, [], 'Noto 웹 글꼴 면 미적재(0 개 · error · 던짐) — 높이 판정 불가');
  /* 껍데기(strictKeys) — 시나리오 이름이 바뀌면 아래 join 상자 읽기가 조용히 undefined 가 되는 대신 터진다
     (qa-gate silent read · HEAD ffbc59e 부터 FAIL 이던 한 줄 · 0360 O1 이 같은 시험을 고치며 닫음). */
  const by = strictKeys(Object.fromEntries(R.map((r) => [r.id, r])), SCENARIOS.map((s) => s.id), 'I6 walk');
  const one = (id, pred, what) => {
    const hit = by[id].boxes.filter(pred);
    assert.equal(hit.length, 1, `${what}: ${id} 에서 ${hit.length} 칸 — 자가 썩었다`);
    return hit[0].height;
  };
  const got = {
    'onb-birth': one('onboarding', (b) => b.id === 'onb-birth', 'onb-birth'),
    'onb-name': one('onboarding', (b) => b.id === 'onb-name', 'onb-name'),
    'couple 생일(26px)': one('fam couple date', (b) => b.tag === 'input' && b.size === 26, 'couple 생일'),
    'join 생일(30px)': one('join.html', (b) => b.tag === 'input' && b.size === 30 && !b.mono, 'join 생일'),
    'join 이름(16px)': one('join.html', (b) => b.tag === 'input' && b.size === 16 && !b.id, 'join 이름'),
  };
  const comp = { 'onb-birth': 77, 'onb-name': 58, 'couple 생일(26px)': 37, 'join 생일(30px)': 44, 'join 이름(16px)': 24 };
  const hour = one('onboarding', (b) => b.id === 'onb-hour', 'onb-hour');
  const bad = [];
  let match = 0;
  for (const [k, v] of Object.entries(comp)) { if (Math.abs(got[k] - v) <= 1) match++; else bad.push(`${k}: ${got[k]} (판 ${v})`); }
  /* 여섯 칸 중 판 일치 5 + 소개팅·친목 생일 칸은 같은 칸 꼴이라 친목도 센다 → 6 */
  const bondH = one('fam couple bond', (b) => b.tag === 'input' && b.size === 26, 'couple 친목 생일');
  if (Math.abs(bondH - 37) <= 1) match++; else bad.push(`couple 친목 생일: ${bondH} (판 37)`);
  /* 0360 J1 — join 이름 칸 **상자**(입력 칸의 부모 = 흰 둥근 상자) = 판 `live-Yeona-Redesign.dc.html:1579` 56 (패딩 15+15 + 칸 24 + 테두리 1+1). */
  const nameBox = by['join.html'].boxes.filter((b) => b.tag === 'input' && b.size === 16 && !b.id);
  assert.equal(nameBox.length, 1, 'join 이름 상자: 자가 썩었다');
  /* ±1 만으론 55(테두리 없음)도 56 으로 읽힌다 → 판의 테두리 1px 를 따로 단언한다. */
  if (Math.abs(nameBox[0].boxH - 56) <= 1 && nameBox[0].boxBorder === 1) match++; else bad.push(`join 이름 상자: ${nameBox[0].boxH} 테두리 ${nameBox[0].boxBorder}px (판 56 · 1px)`);
  const known = 0;
  if (Math.abs(hour - 58) <= 1) match++; else bad.push(`onb-hour: ${hour} (판 58 · RC25-M 17b .ti)`);
  t.diagnostic(`판 일치 ${match} · 알려진 차이 ${known} (onb-hour ${hour} ↔ 판 58 · join 이름 상자 ${nameBox[0].boxH} ↔ 판 56)`);
  assert.deepEqual(bad, [], `높이가 판과 다르다 ${bad.length}건`);
  assert.equal(match, 8);
  assert.equal(known, 0);
});
