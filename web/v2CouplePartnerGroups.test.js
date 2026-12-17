/**
 * v2 궁합 상대 칸 폼 **묶음 구조** 잠금 — ★판정 `0366 §2-2 (153)` · OPEN-1 (153) · `0364 §23-4` · 정본 `7e` ①.
 *
 *   판 7e ① = 틀 세로 사이 16 · 머리 → h1 22(틀 16 + h1 위 6) · 묶음(라벨 + 상자) 사이 16 · 묶음 안 라벨 → 상자 9.
 *   앞 판 코드 = 폼 세로 사이 9 · 라벨 · 칸 · 피커가 **한 층 형제** → 묶음 경계도 9 · 머리 → h1 8.
 *   ⇒ 고친 꼴 = 구조(라벨 + 칸(+피커 · +도움말) 을 묶음 요소로 싼다) — 간격 숫자만 바꾸면 묶음 안까지 16 이 된다.
 *
 *   G1 ★구조 — 생년월일 묶음 = 라벨 · 칸 · 달력 피커 el(KR) · 부르는 이름 묶음 = 라벨 · 칸 · 「6자까지」 · 시 = hourCell 한 묶음 ·
 *      세 묶음 다 폼의 직계 자식 · 손잡이 묶음(켜짐)은 생년월일 묶음 바로 뒤 · 부르는 이름 묶음 바로 앞.
 *   G2 ★값 = 판에서 잰 값 — 판 7e ① 을 같은 브라우저에서 열어 머리 → h1 · 틀 직계 사이(받침 .sp 빼고) · 묶음 안 라벨 → 상자를 재고,
 *      코드 430 · 360(켜짐 · 꺼짐) 의 같은 자리가 그 값과 같다(±0.5) — ⛔16 · 9 · 22 를 손으로 적은 단언이 아니다(판 값이 바뀌면 같이 운다).
 *      집계 = 어긋난 자리 **이름** 수(0 이어야 초록 · 원자료는 진단 줄).
 *   G3 ★N=3 같은 값(실렌더 하네스 규율 · 상태 고정 = 날짜 · TZ · 저장소 시드 · 플래그).
 *
 * ⚠️★이 자가 안 보는 것: 판의 받침(`flex:1` 빈 칸 · 그 위 · 아래 사이는 재지만 받침 높이는 안 잰다)과 판 최소 높이(측정 산물 · 코드에 안 옮긴다 · 0364 §17-4 ⑤) ·
 *   판에 없는 코드 줄(「6자까지」 도움말 · 0364 §17-4 ③ — 이름 묶음 **안**에 두고 안 사이 = 판의 라벨 → 상자 값으로 잰다) ·
 *   판에 있고 코드에 없는 성별 묶음(K-011) · 「다음」 이 첫 화면 안인지(수만 · 게이트 아님 · 0366 FG 원자료) ·
 *   VN(달력 피커 0 — 생년월일 묶음 = 라벨 · 칸 둘) · 다크 · 자판 열린 상태 · 방 안 상대 칸(같은 폼 · 다른 진입).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const COMP = '_comp-import/live-Lumi-v2.dc.html';
const J = (x) => JSON.stringify(x);
const TOL = 0.5;

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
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

const SEED = { 'lumi:anonId': 'anon_fixed_0366fg', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10' };
const seedOf = (on) => ({ ...SEED, 'lumi:flagOverrides': J({ v2CoupleDoor: on }) });

/** 판 7e ① 한 틀을 잰다(페이지 안 · 바깥 변수 0). 받침(빈 flex:1 칸)은 빼고 그 사실을 센다. */
function compInPage() {
  const art = document.getElementById('7e');
  if (!art) return { error: 'no 7e' };
  const frames = [...art.querySelectorAll('div')].filter((d) => d.style.width === '430px');
  const frame = frames[0];
  if (!frame) return { error: `no frame (frames ${frames.length})` };
  const box = (e) => e.getBoundingClientRect();
  const kids = [...frame.children];
  const head = kids[0];
  const h1 = frame.querySelector(':scope > h1');
  if (!h1 || kids[1] !== h1) return { error: 'h1 is not the second frame child' };
  const spacers = kids.filter((k) => k.style.flex === '1 1 0%' || k.style.flex === '1');
  /* 받침도 틀의 직계라 그 위 · 아래 사이가 틀 세로 사이(16)다 — 받침 높이 자체(판 최소 높이 산물)는 안 잰다. */
  const flow = kids.slice(1);
  const between = flow.slice(1).map((k, i) => Math.round((box(k).top - box(flow[i]).bottom) * 100) / 100);
  const groups = flow.filter((k) => k.tagName === 'DIV' && k.children.length === 2 && k.firstElementChild.style.marginBottom);
  const inGroup = groups.map((g) => Math.round((box(g.children[1]).top - box(g.children[0]).bottom) * 100) / 100);
  return {
    frames: frames.length, rowGap: getComputedStyle(frame).rowGap,
    headToTitle: Math.round((box(h1).top - box(head).bottom) * 100) / 100,
    between, inGroup, groups: groups.length, spacers: spacers.length,
  };
}

/** 코드 상대 칸 폼을 잰다(페이지 안 · 바깥 변수 0). */
function codeInPage() {
  const r = (x) => Math.round(x * 100) / 100;
  const form = document.querySelector('.v2-steps--couple .v2-skeleton__target');
  const head = document.querySelector('.v2-steps--couple .v2-steps__head');
  if (!form || !head) return { error: 'no form/head' };
  const vis = (el) => el.getBoundingClientRect().height > 0 && getComputedStyle(el).display !== 'none';
  const box = (e) => e.getBoundingClientRect();
  const q = (s) => form.querySelector(s);
  const title = q('.v2-skeleton__target-title');
  const parts = {
    birth: [q('.v2-skeleton__target-label'), q('.v2-skeleton__target-input'), q('.birth-picker')].filter(Boolean),
    name: [q('.v2-skeleton__name-label'), q('.v2-skeleton__name-input'), q('.v2-skeleton__name-help')],
    hour: [q('.v2-couple__hour-label'), q('.v2-couple__hour-line')],
  };
  const groupOf = (k) => {
    const p = parts[k][0].parentElement;
    /* 0394 SS — 이름 · 시 묶음은 폼 직계인 접힘 그릇(opt-fold · 판 RC29-S 20a ⓐ) 안에 선다(편 판 · 그릇 사이 = 폼 사이 16). */
    const host = p.parentElement;
    const inFold = !!host && host.classList.contains('opt-fold') && host.parentElement === form;
    return { el: p, isFormChild: (host === form || inFold) && p !== form, sameParent: parts[k].every((n) => n.parentElement === p),
      order: [...p.children].filter((c) => parts[k].includes(c)).length === parts[k].length && parts[k].every((n, i) => [...p.children].filter((c) => parts[k].includes(c))[i] === n) };
  };
  const g = { birth: groupOf('birth'), name: groupOf('name'), hour: groupOf('hour') };
  const flow = [...form.children].flatMap((c) => (c.classList.contains('opt-fold') ? [...c.children] : [c])).filter(vis);   // 0394 SS — 그릇 안 묶음도 같은 흐름으로 잰다
  const nm = (el) => (el === g.birth.el ? 'birthGroup' : el === g.name.el ? 'nameGroup' : el === g.hour.el ? 'hourGroup'
    : el === title ? 'title' : (el.getAttribute('data-role') || el.className.split(' ').filter((c) => c.startsWith('v2-')).join('.') || el.className.split(' ')[0] || el.tagName.toLowerCase()));
  const between = flow.slice(1).map((k, i) => [`${nm(flow[i])}→${nm(k)}`, r(box(k).top - box(flow[i]).bottom)]);
  const inGroup = [];
  for (const k of Object.keys(parts)) {
    const ns = parts[k].filter(vis);
    for (let i = 1; i < ns.length; i += 1) inGroup.push([`${k}:${i - 1}→${i}`, r(box(ns[i]).top - box(ns[i - 1]).bottom)]);
  }
  const entry = form.querySelector('[data-role="roomEntry"]');
  return {
    headToTitle: r(box(title).top - box(head).bottom), formRowGap: getComputedStyle(form).rowGap,
    structure: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { isFormChild: v.isFormChild, sameParent: v.sameParent, order: v.order }])),
    flow: flow.map(nm), between, inGroup,
    entryPrev: entry && entry.previousElementSibling ? nm(entry.previousElementSibling) : null,
    entryNext: (() => {   // 0394 SS — 다음 형제가 접힘 그릇이면 그 안 첫 묶음
      let n = entry && entry.nextElementSibling;
      if (n && n.classList.contains('opt-fold')) n = n.firstElementChild;
      return n ? nm(n) : null;
    })(),
  };
}

/** 판 값 대비 어긋난 자리 이름(집계 = 이름 수). */
export function mismatches(code, comp) {
  const out = [];
  const one = (vals, what) => {
    const u = [...new Set(vals)];
    if (u.length !== 1) throw new Error(`판 ${what} 값이 한 가지가 아니다: ${J(vals)}`);   // 판이 바뀌면 이 자도 다시 본다(모르면 터진다)
    return u[0];
  };
  const betweenComp = one(comp.between, '틀 직계 사이');
  const inComp = one(comp.inGroup, '묶음 안');
  if (Math.abs(code.headToTitle - comp.headToTitle) > TOL) out.push(`headToTitle ${code.headToTitle}≠${comp.headToTitle}`);
  for (const [n, v] of code.between) if (Math.abs(v - betweenComp) > TOL) out.push(`between ${n} ${v}≠${betweenComp}`);
  for (const [n, v] of code.inGroup) if (Math.abs(v - inComp) > TOL) out.push(`inGroup ${n} ${v}≠${inComp}`);
  for (const [k, s] of Object.entries(code.structure)) {
    if (!s.isFormChild) out.push(`structure ${k} 묶음이 폼 직계가 아니다`);
    if (!s.sameParent) out.push(`structure ${k} 한 묶음에 안 모였다`);
    if (!s.order) out.push(`structure ${k} 묶음 안 차례`);
  }
  return out;
}

test('mismatches — 순수 몸: 판 값과 같으면 0 · 어긋난 자리를 이름으로 센다 · 판 값이 두 가지면 터진다', () => {
  const comp = { headToTitle: 22, between: [16, 16], inGroup: [9, 9] };
  const ok = { headToTitle: 22, between: [['a→b', 16]], inGroup: [['x:0→1', 9]], structure: { birth: { isFormChild: true, sameParent: true, order: true } } };
  assert.deepEqual(mismatches(ok, comp), []);
  const bad = { headToTitle: 8, between: [['a→b', 9], ['b→c', 16]], inGroup: [['x:0→1', 16]], structure: { birth: { isFormChild: false, sameParent: true, order: true } } };
  assert.deepEqual(mismatches(bad, comp).map((s) => s.split(' ')[0]), ['headToTitle', 'between', 'inGroup', 'structure']);
  assert.throws(() => mismatches(ok, { ...comp, between: [16, 9] }), /한 가지가 아니다/);
});

test('G1~G3 ★상대 칸 묶음 = 판 7e ① (머리 → h1 · 묶음 사이 · 묶음 안) · 430 · 360 · 켜짐 · 꺼짐 · N=3', { skip: SKIP }, async (t) => {
  const { chromium } = await import('playwright');
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    /* 판 */
    const cctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
    const cpage = await cctx.newPage();
    await cpage.goto(`${base}/${COMP}`, { waitUntil: 'load' });
    const comp = await cpage.evaluate(compInPage);
    await cctx.close();
    assert.equal(comp.error, undefined, comp.error);
    t.diagnostic(`판 7e ① ${J(comp)}`);
    assert.equal(comp.spacers, 1, '★판 받침 수(빼고 잰다)');
    assert.ok(comp.groups >= 4, `★판 묶음 수 ${comp.groups}`);
    assert.ok(comp.between.length >= 6, `★판 직계 사이 수 ${comp.between.length}`);

    const names = [];
    for (const [w, h] of [[430, 932], [360, 800]]) {
      for (const on of [true, false]) {
        const rounds = [];
        for (let i = 0; i < 3; i += 1) {
          const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: w, height: h } }));
          await fixClock(ctx);
          await ctx.addInitScript((s) => {
            if (sessionStorage.getItem('__seeded')) return;
            localStorage.clear();
            for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
            localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
            sessionStorage.setItem('__seeded', '1');
          }, seedOf(on));
          const page = await ctx.newPage();
          page.setDefaultTimeout(15000);
          const errors = [];
          page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
          await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
          await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
          await page.evaluate(OPEN_FOLD);
          await page.evaluate(fontsInPage);
          await page.evaluate(() => window.scrollTo(0, 0));
          const m = await page.evaluate(codeInPage);
          await ctx.close();
          assert.equal(m.error, undefined, m.error);
          assert.deepEqual(errors, [], `pageerror ${w} ${on}`);
          rounds.push(m);
        }
        const tag = `${w}-${on ? 'on' : 'off'}`;
        assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
        assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
        const m = rounds[0];
        t.diagnostic(`코드 ${tag} ${J(m)}`);
        for (const x of mismatches(m, comp)) names.push(`${tag} ${x}`);
        if (on) {
          /* 0451③ F4 — 손잡이는 「다음」 아래(폼 맨 끝) */
          if (m.entryPrev !== 'v2-skeleton__go') names.push(`${tag} entryPrev ${m.entryPrev}`);
          if (m.entryNext !== null) names.push(`${tag} entryNext ${m.entryNext}`);
        }
      }
    }
    t.diagnostic(`어긋난 자리 ${names.length}`);
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★판 7e ① 과 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});
