/**
 * 생일 폼 「한 자리 한 문장」 저장소 잠금 — 0362 §14 F3T (G1 · D1 · O1).
 *
 * 규칙(0360 §15-3 D5 + 0362 §14-1 D1 확장):
 *   · 칸 인라인 오류(feedback-field-error)가 서는 갈래(양력 없는 날 · 미래 · 너무 이른 해 · 너무 어린 나이)는 폼 노트 0 → 보이는 문장 1.
 *   · 인라인이 안 서는 갈래(덜 적음 · 빈칸)는 노트가 말한다 → 보이는 문장 1.
 *   · 칸에 글자가 오면 노트는 걷힌다.
 *   · 노트 숨김은 **칸 단위**다 — 두 칸 폼에서 인라인이 선 칸 말고 다른 칸이 빈칸 · 덜 적음이면 노트도 선다(인라인 1 + 노트 1).
 *   · 친목 모드 전환(나와 친구 ↔ 친구와 친구) = 새 폼 → 노트 숨김(O1).
 *
 * 자리(절대수 12/12) — 39b4ac3 넷 + F3(12a45a8) 「이번 적용 8」 :
 *   join 게스트 · 호스트 방 만들기 · 소개팅 상대 · 설정 생일 편집 (39b4ac3)
 *   친목 「나와 친구」 · 친목 「친구와 친구」(A·B) · 오늘 폴백 · 궁합 폴백(A·B · cta) · curious 게이트 · curious 즉석 · People 수동추가 · 완성 초대 랜딩 (F3)
 *   → 못 띄운 자리 0. 단 「궁합 폴백」 은 cta 경로만(소프트잠금 「혼자 시작」 경로는 별도 자리로 세지 않음 — 한 칸 폼 · 같은 규칙은 mixed 아닌 자리에서 본다).
 *   온보딩(0360 D5)은 이 12 밖(별도 시험이 본다 — birthPickerFix0360 · selfBirthField).
 *
 * ⚠️안 보는 것: 픽셀 · 다크 · vi · 터치 · 음력 두 갈래(lunarInvalid/OutOfRange — 비-온보딩 폼엔 달력 옵션이 없어 서지 않는다) ·
 *   소프트잠금 경로의 mixed(칸 하나) · 시계 고정 2026-08-05 밖. 방 API 는 최소 목(join 폼만 필요).
 * ⚠️무겁다(브라우저). playwright 없으면 건너뛴다.
 * ⚠️★0366 TV(qa-VN2 D5) 관측 창 — 「제출 단추 N 개(strict)」 갈래(단추가 둘 이상 = 지금 눌린 단추가 어느 것인지 모름)는
 *   **12 자리 중 제출 선택자에 `.first()` 가 없는 자리에서만 닿는다 = settings 1 자리뿐**이다(나머지 11 은 `.first()` 로 집어 단추가 둘이어도 첫째가 눌려 이 갈래가 **원리적으로 안 선다**).
 *   즉 strict 갈래 관측 = settings 1 자리. 나머지 11 자리의 「단추 둘 이상」 은 이 시험이 **보지 않는다**(넓히기는 v1 손 때 · (164) 와 같은 줄).
 *   아래 S0b 가 그 수(1/12)와 이름을 표에서 세어 진단 줄에 찍고, 표가 바뀌어 수가 달라지면 빨강으로 말한다.
 * ⚠️0366 OF2(D-OF3) → 0370 — 1.5 s 상한 둘 제거 · 분류 = settled 뒤 상태 읽기 · 액션 상한 = page 기본 20 s(기존 줄) · 근거 = 0369 §3 call log(디스패치 굶음 · 가림 0). 흔들리면 시간을 늘리지 말고 원자료로 나.
 *   settled 의 필요성은 증명되지 않았다 — 0368 뮤턴트 C(no-op) 초록 · 보험으로 둔다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import fs from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (url.pathname.endsWith('.php')) {
      const action = url.searchParams.get('action');
      if (url.pathname.includes('room') && action === 'get') {
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ id: 'room0001', code: '100001', hostId: 'mem0001', kind: 'party', members: [{ id: 'mem0001', nickname: 'host', birth: '1990-04-10' }], country: 'KR', locale: 'ko', createdAt: 1785888000000, ttl: 21600, closeFriends: false, openedAt: null, nextPollMs: 2500 }));
        return;
      }
      res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"unknown"}');
      return;
    }
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(404).end('not found'); return; }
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

/* ★0366 OF — v1 갈래 고정: 이 시험의 12 자리는 v1 폼이다. `v2CoupleDoor` 를 명시적으로 끈다(켠 판에선 `#/couple` 이 v2 로 갈음돼
   dating · friend* · couple 이 v1 폼을 못 만난다). VN 은 켠 뒤에도 v1 을 쓴다 → 어느 나라 설정에도 기대지 않는다. */
const V1_PIN = { 'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: false, ageOneTap: false }) };
const SELF = { 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', ...V1_PIN };
const NOSELF = { 'lumi:ageConfirmed': '1', ...V1_PIN };
const btn = (p, txt) => p.locator('button', { hasText: txt }).first();
const act = (p, a) => p.locator(`[data-act="${a}"]`).first();

/** 자리 표. slots = 마지막 N 개 숫자 칸 수 · go = 폼이 서도록 만지는 앞 단계 · submit = 제출 탭. */
const SITES = {
  join:         { n: 1, seed: NOSELF, url: '/public/join.html?room=room0001', submit: (p) => act(p, 'join') },
  host:         { n: 1, seed: NOSELF, url: '/public/index.html#/party', submit: (p) => btn(p, KO.party.create) },
  dating:       { n: 1, seed: SELF, url: '/public/index.html#/couple?s=date', submit: (p) => act(p, 'submit') },
  settings:     { n: 1, seed: SELF, url: '/public/index.html#/settings',
                  go: async (p) => { await p.locator('[data-row="birth"]').click(); await p.locator('[data-slot="birth"]').waitFor({ state: 'visible' }); },
                  submit: (p) => p.locator('[data-slot="birth"]').getByRole('button', { name: KO.common.save }) },
  friendSelf:   { n: 1, seed: SELF, url: '/public/index.html#/couple?s=bond', submit: (p) => act(p, 'submit'), mode: 'pair' },
  friendPair:   { n: 2, seed: SELF, url: '/public/index.html#/couple?s=bond',
                  go: async (p) => { await p.locator('[data-mode="pair"]').first().click(); await p.waitForTimeout(300); },
                  submit: (p) => act(p, 'submit'), mode: 'self' },
  today:        { n: 1, seed: NOSELF, url: '/public/index.html#/today', submit: (p) => btn(p, KO.today.reveal) },
  couple:       { n: 2, seed: NOSELF, url: '/public/index.html#/couple?s=bond', submit: (p) => btn(p, KO.signal.bond.cta) },
  curiousGate:  { n: 1, seed: NOSELF, url: '/public/index.html#/curious', submit: (p) => btn(p, KO.curious.selfGateCta) },
  curiousAdhoc: { n: 1, seed: SELF, url: '/public/index.html#/curious', submit: (p) => btn(p, KO.curious.reveal) },
  peopleAdd:    { n: 1, seed: SELF, url: '/public/index.html#/people',
                  go: async (p) => { await p.locator('[data-act="add"]').first().click(); await p.waitForTimeout(400); },
                  submit: (p) => btn(p, KO.people.addSave) },
  complete:     { n: 1, seed: NOSELF, url: '/public/join.html?complete=p1.tok1', submit: (p) => btn(p, KO.complete.submit) },
};
const SITE_COUNT = Object.keys(SITES).length; // 12

const INLINE = ['19950230', '20270101', '18990101', '20200101'];
const OK = '__ok__';

async function visState(page) {
  return page.evaluate(() => {
    const vis = (e) => !!e && !e.hidden && e.offsetParent !== null && getComputedStyle(e).visibility !== 'hidden';
    const errs = [...document.querySelectorAll('.feedback-field-error')].filter(vis).map((e) => e.textContent.trim());
    const notes = [...document.querySelectorAll('.form-note, [data-role="note"]')].filter((e) => vis(e) && e.textContent.trim()).map((e) => e.textContent.trim());
    const errText = [...document.querySelectorAll('.feedback-field-error')].filter(vis).map((e) => (e.querySelector('.feedback-field-error__msg') || e).textContent.trim());
    return { errs: errs.length, notes: notes.length, noteText: notes, errText };
  });
}

/* ★0368 SV-fix — 고정 ms 뒤 표본을 조건 대기로: DOM 이 조용해질 때까지(MutationObserver 무변화 + rAF 3 프레임 연속) 기다린 뒤에 읽는다. 숫자 한도 없음 · 재시도 없음. */
async function settled(page) {
  await page.evaluate(() => new Promise((res) => {
    let quiet = 0;
    const mo = new MutationObserver(() => { quiet = 0; });
    mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
    const tick = () => { if (++quiet >= 3) { mo.disconnect(); res(); } else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }));
}

async function fillSlots(page, n, values) {
  const count = await page.evaluate(() => {
    const ins = [...document.querySelectorAll('input[inputmode="numeric"]')].filter((e) => e.offsetParent !== null);
    ins.forEach((e, i) => e.setAttribute('data-f3t-n', String(i)));
    return ins.length;
  });
  const sels = [];
  for (let i = 0; i < n; i++) {
    const sel = `[data-f3t-n="${count - n + i}"]`;
    sels.push(sel);
    const v = values[i] === OK ? '19900101' : values[i];
    await page.locator(sel).fill('');
    if (v) await page.locator(sel).pressSequentially(v, { delay: 5 });
  }
  await page.waitForTimeout(80);
  return sels;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    const out = { sites: {}, errors: [] };
    try {
      const runSite = async (name, s) => {
        const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 } }));
        await fixClock(ctx);
        await ctx.addInitScript((seed) => {
          if (sessionStorage.getItem('f3tSeeded')) return;
          sessionStorage.setItem('f3tSeeded', '1');
          localStorage.clear();
          localStorage.setItem('lumi:anonId', 'anon_fixed_0362f3t');
          for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
        }, s.seed);
        const page = await ctx.newPage();
        page.setDefaultTimeout(20000);
        page.on('pageerror', (e) => out.errors.push(`${name}: ${String(e.message).split('\n')[0]}`));
        const r = { cases: {} };
        try {
          await page.goto(base + s.url, { waitUntil: 'domcontentloaded' });
          await page.locator('.birth-picker').first().waitFor({ state: 'attached', timeout: 20000 }).catch(async () => {
            if (s.go) return;
            throw new Error('picker not mounted');
          });
          await page.waitForTimeout(500);
          if (s.go) { await s.go(page); await page.locator('.birth-picker').first().waitFor({ state: 'attached', timeout: 20000 }); await page.waitForTimeout(300); }
          const run = async (key, values) => {
            const sels = await fillSlots(page, s.n, values);
            /* ★0366 OF(163) — 제출 단추가 **0 개**면 던진다(자리 fail 로 기록 → S0 가 이름으로 말한다). 예전엔 `.catch(() => {})` 가
               「단추 없음」 까지 삼켜 v2 로 갈음된 판에서도 S2~S4 가 「눌린 척」 초록이었다. 있으나 disabled(호스트 · 소프트 게이트)는
               아래처럼 삼켜도 된다 — 클릭만 실패하고 단추는 있다. */
            const submitBtn = s.submit(page);
            /* ★0366 OF2(D-OF2) — waitFor 실패의 이름은 단추 수를 따로 재서 붙인다(strict 위반 · 다른 오류가 「0 개」 로 불리지 않게). */
            await submitBtn.waitFor({ state: 'attached' }).catch(async (e) => {
              const n = await submitBtn.count().catch(() => -1);
              if (n === 0) throw new Error(`제출 단추 0 개 (${key})`);
              if (n >= 2) throw new Error(`제출 단추 ${n} 개(strict) (${key})`);
              throw new Error(`제출 단추 대기 실패 — 단추 ${n} 개 (${key}): ${String(e && e.message)}`);
            });
            /* ★0366 §22 ③ — 클릭 실패를 **삼키되 이름을 남긴다**(clickErr) · 표본 직전 activeElement 칸 · 클릭→표본 ms.
               「클릭이 안 닿음」 · 「노트가 늦음」 · 「VN3b 제출 굴림 뒤 늦음」 이 같은 원자료(errs 1 · notes 0)를 내던 것을 가른다.
               ⛔300 · 재시도 0(가르기만 한다) · 0370 — 1.5 s 상한 둘 제거(분류 = settled 뒤 상태 읽기 · 액션 상한 = page 기본 20 s). bad 문장은 JSON.stringify(c) 라 세 값이 같이 찍힌다. */
            const t0 = Date.now();
            let clickErr = null;
            /* ★0370 SV′ — 클릭 앞에 settled 뒤 상태를 읽는다: 잠김(호스트 · 소프트 게이트)이면 클릭하지 않고 이름만 남긴다. 열림이면 상한 인자 없이 클릭(page 기본 20 s) — 실패는 이름 있는 throw(Call log 보존). */
            await settled(page);
            if (await submitBtn.isDisabled()) {
              clickErr = 'disabled (pre-click)';
            } else {
              await submitBtn.click().catch((e) => {
                throw new Error(`제출 단추 클릭 실패 — enabled 인데 (${key}): ${String(e && e.message)}`);
              });
            }
            await settled(page);
            const active = await page.evaluate(() => {
              const a = document.activeElement;
              if (!a || a === document.body) return 'BODY';
              return a.getAttribute('data-f3t-n') != null ? `f${a.getAttribute('data-f3t-n')}` : (a.id || a.tagName);
            });
            r.cases[key] = { ...(await visState(page)), clickErr, active, ms: Date.now() - t0 };
            return sels;
          };
          // 한 칸 갈래(칸 하나가 나쁨 · 나머지는 OK)
          const mk = (bad) => Array.from({ length: s.n }, (_, i) => (i === s.n - 1 ? bad : OK));
          for (const d of INLINE) await run(`inline ${d}`, mk(d));
          const sels = await run('less 199502', mk('199502'));
          await run('empty', mk(''));
          // 노트가 선 갈래에서 칸 입력 → 노트 0
          await run('less again', mk('199502'));
          await page.locator(sels[sels.length - 1]).pressSequentially('1', { delay: 5 });
          await settled(page);
          r.cases['typed after note'] = await visState(page);
          // 두 칸 섞임
          if (s.n === 2) {
            await run('mixed A199502 B19950230', ['199502', '19950230']);
            await run('mixed A19950230 Bempty', ['19950230', '']);
            // 0362 §15 F3T2 G-b — 8 자리인데 칸 판정이 error/none 인 입력(일 00)은 needBoth 를 지나 cta D1 갈래로 온다.
            await run('mixed A19950230 B19950001', ['19950230', '19950001']);
          }
          // 친목 모드 전환
          if (s.mode) {
            await run('before switch (note up)', mk(''));
            await page.locator(`[data-mode="${s.mode}"]`).first().click();
            await settled(page);
            r.cases['after switch'] = await visState(page);
            // 0362 §15 F3T2 G-a — 글자 수만 세지 않는다: 노트 상자 자체가 hidden 이어야 한다(빈 상자가 서 있으면 안 된다).
            r.cases['after switch'].noteBoxShown = await page.evaluate(() => [...document.querySelectorAll('.form-note, [data-role="note"]')].filter((e) => e.hidden === false).length);
          }
        } catch (e) { r.fail = String(e.message); }
        out.sites[name] = r;
        await ctx.close();
      };
      // 자리끼리는 독립(컨텍스트 분리) — 3 개씩 병렬. 키 순서는 SITES 표 순서로 되돌려 둔다.
      const queue = Object.entries(SITES);
      const worker = async () => { for (let it = queue.shift(); it; it = queue.shift()) await runSite(it[0], it[1]); };
      await Promise.all([worker(), worker(), worker()]); // 동시 3 (12 동시는 정적 서버가 모듈 수백 개로 밀려 goto 시간초과)
      out.sites = Object.fromEntries(Object.keys(SITES).map((k) => [k, out.sites[k]]));
      if (process.env.F3T_LOG) fs.writeFileSync(process.env.F3T_LOG, JSON.stringify(out, null, 1));
      return out;
    } finally {
      await browser.close();
      server.close();
    }
  })();
  return walked;
}

const sentences = (c) => c.errs + c.notes;
/* RC39(2-14 · 5-5 · 컴프 17c) — 합류·설정은 덜 적음·빈칸도 칸 바로 아래 인라인 1 (노트 0). 나머지 자리는 노트 그대로. */
const INLINE_SITES = ['join', 'settings'];

test('S0 자리 12/12 — 전부 띄워졌고 pageerror 0', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  assert.equal(SITE_COUNT, 12);
  const failed = Object.entries(r.sites).filter(([, v]) => v.fail).map(([k, v]) => `${k}: ${v.fail}`);
  assert.deepEqual(failed, [], '못 띄운 자리');
  assert.deepEqual(r.errors, []);
});

test('S0b ★0366 TV(D5) strict 갈래 관측 창 = 제출 선택자에 .first() 없는 자리 — settings 1/12 (나머지 11 은 못 봄)', (t) => {
  // 선택자 체인을 **실행해서** 센다(소스 글자 검색 아님 — .first() 는 btn/act 도우미 안에 있다): 모든 호출이 자기 자신을 돌려주는 기록 프록시에 submit 을 걸어 .first 호출 여부를 본다.
  const usesFirst = (s) => {
    let first = false;
    const rec = new Proxy(function () {}, {
      get: (_, p) => { if (p === 'first') first = true; return rec; },
      apply: () => rec,
    });
    s.submit(rec);
    return first;
  };
  const strictObserved = Object.entries(SITES).filter(([, s]) => !usesFirst(s)).map(([k]) => k);
  const blind = Object.keys(SITES).filter((k) => !strictObserved.includes(k));
  t.diagnostic(`strict(제출 단추 둘 이상) 관측 자리 ${strictObserved.length}/${SITE_COUNT} [${strictObserved.join(',')}] · 못 보는 자리 ${blind.length} [${blind.join(',')}] · 관측 창 = 단추 선택자가 .first() 가 아닌 자리뿐`);
  assert.deepEqual(strictObserved, ['settings'], 'strict 관측 자리가 바뀌었다 — 헤더 「settings 1 자리」 문장과 이 단언을 같이 고쳐라');
  assert.equal(blind.length, SITE_COUNT - 1);
});

test('S1 인라인 갈래(없는 날 · 미래 · 이른 해 · 어린 나이) → 보이는 문장 1 · 노트 0', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  const bad = [];
  for (const [name, v] of Object.entries(r.sites)) {
    for (const d of INLINE) {
      const c = v.cases[`inline ${d}`];
      if (!c || sentences(c) !== 1 || c.notes !== 0 || c.errs !== 1) bad.push(`${name} ${d} ${JSON.stringify(c)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('S2 덜 적음 199502 · 빈칸 → 노트 1 (인라인 0) — 한 문장', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  const bad = [];
  for (const [name, v] of Object.entries(r.sites)) {
    for (const k of ['less 199502', 'empty']) {
      const c = v.cases[k];
      // 단추가 잠겨 있는 자리(호스트 · 소프트 게이트)는 제출 자체가 안 서므로 문장 ≤ 1 만 잠근다.
      const ok = !!c && (INLINE_SITES.includes(name) ? c.errs === 1 && c.notes === 0 : sentences(c) <= 1 && c.errs === 0);
      if (!ok) bad.push(`${name} ${k} ${JSON.stringify(c)}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('S2b 노트가 서는 자리 수(잠긴 단추 제외)를 절대수로 — 덜 적음에서 노트 1 인 자리 ≥ 10/12', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  const up = Object.entries(r.sites).filter(([k, v]) => {
    const c = v.cases['less 199502'];
    return !!c && (INLINE_SITES.includes(k) ? c.errs === 1 && c.notes === 0 : c.notes === 1);
  }).map(([k]) => k);
  assert.ok(up.length >= 10, `문장 1 자리 ${up.length}/12: ${up.join(',')}`);
});

/* 0364 O2T — 노트 글 잠금(qa-O2 D1: 9 자리 중 8 이 되돌려도 초록이었다). 덜 적음 · 빈칸 갈래의 보이는 글 = birth.fillAll.
   예외 3 자리는 노트가 다른 키 — 0364 O2 범위 밖 · 감독 처분 대기: 오늘 = today.needBirth · 궁합 폴백 = couple.needBoth · People 수동추가 빈칸 = people.addNeedInput(덜 적음은 수정 모드와 같은 birth.invalid).
   호스트 = 단추 잠겨 노트 없음(글 없음). 설정의 빈칸은 today.needBirth(덜 적음만 fillAll).
   소프트잠금(app 4235 fillAll 갈래)은 이 표에 없다 — 단추가 disabled 라 클릭으로 닿지 않는다(qa 확인) · 단언 0.
   온보딩(app 7659)은 이 12 밖 → birthPickerFix0360 D5 가 본다. */
const FILL = KO.birth.fillAll;
const NOTE_TEXT = {
  join: { less: [FILL], empty: [FILL] },
  host: { less: [], empty: [] },
  dating: { less: [FILL], empty: [FILL] },
  settings: { less: [FILL], empty: [KO.today.needBirth] },
  friendSelf: { less: [FILL], empty: [FILL] },
  friendPair: { less: [FILL], empty: [FILL] },
  today: { less: [KO.today.needBirth], empty: [KO.today.needBirth] },
  couple: { less: [KO.couple.needBoth], empty: [KO.couple.needBoth] },
  curiousGate: { less: [FILL], empty: [FILL] },
  curiousAdhoc: { less: [FILL], empty: [FILL] },
  peopleAdd: { less: [KO.birth.invalid], empty: [KO.people.addNeedInput] },
  complete: { less: [FILL], empty: [FILL] },
};

test('S2c ★덜 적음 · 빈칸 노트 글 = 자리별 기대 키(fillAll 8 자리) — 되돌리면 빨강', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  assert.equal(Object.keys(NOTE_TEXT).length, SITE_COUNT);
  const bad = [];
  for (const [name, v] of Object.entries(r.sites)) {
    const want = NOTE_TEXT[name];
    for (const [k, key] of [['less 199502', 'less'], ['empty', 'empty']]) {
      const c = v.cases[k];
      const inline = INLINE_SITES.includes(name);
      const got = c && (inline ? c.errText : c.noteText);
      if (!c || (inline && c.notes !== 0) || JSON.stringify(got) !== JSON.stringify(want[key])) bad.push(`${name} ${k} ${JSON.stringify(got)} != ${JSON.stringify(want[key])}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('S3 노트가 선 뒤 칸 입력 → 노트 0', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  const bad = [];
  for (const [name, v] of Object.entries(r.sites)) {
    const c = v.cases['typed after note'];
    if (!c || c.notes !== 0 || (INLINE_SITES.includes(name) && c.errs !== 0)) bad.push(`${name} ${JSON.stringify(c)}`);
  }
  assert.deepEqual(bad, []);
});

test('S4 ★두 칸 섞임(D1) — 인라인 1 + 노트 1 (칸 단위)', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  const bad = [];
  for (const name of ['friendPair', 'couple']) {
    for (const k of ['mixed A199502 B19950230', 'mixed A19950230 Bempty']) {
      const c = r.sites[name].cases[k];
      if (!c || c.errs !== 1 || c.notes !== 1) bad.push(`${name} ${k} ${JSON.stringify(c)}`);
    }
  }
  // G-b — renderCouple cta 갈래(D1): 인라인 1 + 노트 1
  const cc = r.sites.couple.cases['mixed A19950230 B19950001'];
  if (!cc || cc.errs !== 1 || cc.notes !== 1) bad.push(`couple cta mixed A19950230 B19950001 ${JSON.stringify(cc)}`);
  assert.deepEqual(bad, []);
});

test('S5 ★친목 모드 전환(O1) — 전환 뒤 노트 0 (나와 친구 ↔ 친구와 친구)', { skip: SKIP, timeout: 300000 }, async () => {
  const r = await walk();
  const bad = [];
  for (const name of ['friendSelf', 'friendPair']) {
    const before = r.sites[name].cases['before switch (note up)'];
    const after = r.sites[name].cases['after switch'];
    if (!before || before.notes !== 1) bad.push(`${name} 전환 전 노트가 안 섰다(전제 실패) ${JSON.stringify(before)}`);
    if (!after || after.notes !== 0) bad.push(`${name} 전환 뒤 ${JSON.stringify(after)}`);
    if (!after || after.noteBoxShown !== 0) bad.push(`${name} 전환 뒤 note.hidden !== true (보이는 노트 상자 ${after && after.noteBoxShown})`);
  }
  assert.deepEqual(bad, []);
});
