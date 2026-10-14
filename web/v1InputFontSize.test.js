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
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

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
const BASE_SEED = { 'lumi:anonId': 'anon_fixed_0336r2', 'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수', 'lumi:ageConfirmed': '1' };
const SEEDS = {
  none: {},
  self: BASE_SEED,
  people: { ...BASE_SEED, 'lumi:people': JSON.stringify(PEOPLE) },
};

/* 결과 뷰 재현 — `resumeSave('couple',…)` 가 쓰는 sessionStorage 키(app.js). 상대 생일 제출과 같은 경로. */
const resumeCouple = (s) => ({ 'lumi:resume:couple': JSON.stringify({ mode: 'partner', b: '1995-08-15', s }) });

/* 상태 액션 — 전수(census.mjs)와 같은 걸음 · 페이지 안 클릭만. */
const ACTIONS = {
  pickers: async (page) => {
    for (let i = 0; i < 6; i++) {
      const n = await page.evaluate(() => {
        const ts = [...document.querySelectorAll('.birth-picker__toggle')].filter((b) => b.offsetParent !== null && b.getAttribute('aria-expanded') !== 'true');
        if (!ts.length) return 0;
        ts[0].click();
        return ts.length;
      });
      if (!n) break;
      await page.waitForTimeout(150);
    }
  },
  settingsRows: async (page) => {
    const n = await page.evaluate(() => document.querySelectorAll('[data-act="row"]').length);
    for (let i = 0; i < n; i++) {
      await page.evaluate((k) => { const r = document.querySelectorAll('[data-act="row"]')[k]; if (r && r.getAttribute('aria-expanded') !== 'true') r.click(); }, i);
      await page.waitForTimeout(150);
    }
  },
  peopleAdd: async (page) => {
    await page.evaluate(() => { const b = document.querySelector('[data-act="add"]'); if (b) b.click(); });
    await page.waitForTimeout(400);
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
    await page.evaluate(() => { const b = document.querySelector('[data-act="editNickname"]'); if (b) b.click(); });
    await page.waitForTimeout(400);
  },
};

const SCENARIOS = [
  { id: 'onboarding', url: '/public/index.html#/', seed: 'none', acts: ['pickers'] },
  { id: 'people+add', url: '/public/index.html#/people', seed: 'people', acts: ['peopleAdd', 'pickers'] },
  { id: 'party nickname sheet', url: '/public/index.html#/party', seed: 'self', acts: ['partyNick'] },
  { id: 'settings rows', url: '/public/index.html#/settings', seed: 'people', acts: ['settingsRows', 'pickers'] },
  { id: 'result couple date', url: '/public/index.html#/couple?s=date&r=1', seed: 'self', session: resumeCouple('date'), acts: [] },
  { id: 'result couple bond', url: '/public/index.html#/couple?s=bond&r=1', seed: 'self', session: resumeCouple('bond'), acts: [] },
  { id: 'party save rows (static mount)', url: '/public/index.html#/legal/terms', seed: 'self', acts: ['mountSaveRows'] },
  { id: 'join.html', url: '/public/join.html', seed: 'none', acts: ['pickers'] },
];

/** 페이지 안 — 확대 대상 칸 전부(보이는 것 + 숨은 DOM)의 계산 글자 · 출처 대조군 · 토큰 해석값. */
function collectInPage() {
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
    fields.push({ name: name(e), fontSize: parseFloat(cs.fontSize), visible });
  });
  const fsOf = (sel) => {
    const e = document.querySelector(sel);
    return e ? { fontSize: parseFloat(getComputedStyle(e).fontSize), visible: !!e.offsetParent || getComputedStyle(e).position === 'fixed' } : null;
  };
  const root = getComputedStyle(document.documentElement);
  const firstInput = document.querySelector('.input');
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
    bodyFamily: getComputedStyle(document.body).fontFamily,
    tokenInputSize: root.getPropertyValue('--type-input-size').trim(),
    tokenBodySize: root.getPropertyValue('--type-body-size').trim(),
  };
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    const out = [];
    try {
      for (const sc of SCENARIOS) {
        const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
        await fixClock(ctx);
        await ctx.addInitScript(({ seed, session }) => {
          try {
            localStorage.clear();
            for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
            if (session && !sessionStorage.getItem('v1fs-seeded')) { sessionStorage.setItem('v1fs-seeded', '1'); for (const [k, v] of Object.entries(session)) sessionStorage.setItem(k, v); }
          } catch {}
        }, { seed: SEEDS[sc.seed], session: sc.session || null });
        const page = await ctx.newPage();
        page.setDefaultTimeout(15000);
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
        await page.goto(`${base}${sc.url}`, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForSelector('h1, h2, form, input', { timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(500);
        for (const a of sc.acts) await ACTIONS[a](page);
        await page.waitForTimeout(250);
        const r = await page.evaluate(collectInPage);
        out.push({ id: sc.id, errors, ...r });
        await ctx.close();
      }
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

test('I0 ★대조군 — 출처 셋(`.input` · 별명 시트 `input.birth-field` · 사람 검색)이 실제로 렌더됐다 · pageerror 0', { skip: SKIP }, async (t) => {
  const R = await walk();
  for (const r of R) assert.deepEqual(r.errors, [], `${r.id} pageerror`);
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
