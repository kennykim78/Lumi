/**
 * Q2-207 / K-032 — 「나」 칸 나라 하한 실렌더 잠금(오늘 폼 · 혼자 궁금해요 · 방 호스트).
 *
 *   시드 = `ageConfirmed=1` ∧ `selfBirth` 없음(옛 동의 이행 상태 · 세 입구의 「나」 폼이 서는 유일한 길). 시계 고정(harness-clock 2026-08-05).
 *   입구마다 KR(15): 정확 15 세 = 통과 · 하루 모자라면 차단 + `onboarding.tooYoung{15}` 노트 + 결과/방/저장 0 ·
 *   VN(16 · `lumi:lang=vi`): 정확 16 = 통과 · 하루 모자라면 차단 + vi `onboarding.tooYoung{16}` · KR 에서 통과인 2011-08-05 도 VN 에선 차단.
 *   기대 문장 = i18n 값의 {age} 치환(구현 호출 0).
 *   통과 판정 = 입구별 부작용: 오늘/궁금해요 = `lumi:selfBirth` 저장 · 호스트 = `room.php?action=create` 요청이 나감. 차단 = 둘 다 0.
 *
 * ⚠️ 안 보는 것: 칩 모드(생일 있는 사용자) · 실서버 · 키패드 · 피커 열기 · 만 10 미만(위젯 인라인 갈래 · 기존 시험).
 *   무겁다(브라우저). playwright 없으면 건너뛴다. 입구당 한 페이지에서 케이스를 연달아 돌린다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const VI = JSON.parse(await readFile(join(ROOT, 'i18n', 'vi.json'), 'utf8'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };

const tooYoung = (dict, age) => dict.onboarding.tooYoung.replace('{age}', String(age));
const shiftYears = (iso, y) => `${Number(iso.slice(0, 4)) - y}${iso.slice(4)}`;
const nextDay = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
const V1_PIN = { 'lumi:flagOverrides': JSON.stringify({ v2CoupleDoor: false, ageOneTap: false }) };
const VI_PIN = { 'lumi:flagOverrides': JSON.stringify({ ...OLD_VN_FLAGS, v2CoupleDoor: false, ageOneTap: false }) };

/** 입구 표 — 제출 단추 · 통과 판정(부작용). create 요청은 page 에서 센다. */
const ENTRANCES = {
  today: { url: '/public/index.html#/today', btn: (d) => d.today.reveal, passes: (s) => s.selfBirth != null },
  curious: { url: '/public/index.html#/curious', btn: (d) => d.curious.selfGateCta, passes: (s) => s.selfBirth != null },
  host: { url: '/public/index.html#/party', btn: (d) => d.party.create, passes: (s) => s.created > 0 },
};

function serve(counter) {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    if (url.pathname.endsWith('.php')) {
      const action = url.searchParams.get('action');
      if (url.pathname.includes('room') && action === 'create') counter.created += 1;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(action === 'create'
        ? { roomId: 'room0001', code: '100001', hostId: 'mem0001' }
        : { id: 'room0001', code: '100001', hostId: 'mem0001', kind: 'party', members: [], country: 'KR', locale: 'ko', closeFriends: false, openedAt: null, nextPollMs: 2500 }));
      return;
    }
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(404).end('not found'); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` })));
}

/** 한 입구 · 한 나라: 케이스(생일 ISO)마다 제출 → { iso, notes, selfBirth, created }. 케이스마다 새 페이지(상태 격리). */
async function walk(entrance, lang, isos) {
  const { chromium } = await import('playwright');
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const counter = { created: 0 };
  const { server, base } = await serve(counter);
  const browser = await chromium.launch();
  const out = [];
  const errors = [];
  try {
    for (const iso of isos) {
      counter.created = 0;
      const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
      await fixClock(ctx);
      await ctx.addInitScript((seed) => {
        if (sessionStorage.getItem('sagSeeded')) return;
        sessionStorage.setItem('sagSeeded', '1');
        localStorage.clear();
        for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
      }, { 'lumi:anonId': 'anon_fixed_q2207', 'lumi:ageConfirmed': '1', ...(lang === 'vi' ? VI_PIN : V1_PIN), ...(lang ? { 'lumi:lang': lang } : {}) });
      const page = await ctx.newPage();
      page.setDefaultTimeout(20000);
      page.on('pageerror', (e) => errors.push(`${entrance}: ${String(e.message).split('\n')[0]}`));
      try {
        await page.goto(base + ENTRANCES[entrance].url, { waitUntil: 'domcontentloaded' });
        const input = page.locator('input[inputmode="numeric"]').first();
        await input.waitFor({ state: 'visible' });
        await input.fill('');
        await input.pressSequentially(iso.replaceAll('-', ''), { delay: 5 });
        const dict = lang === 'vi' ? VI : KO;
        const btn = page.locator('button', { hasText: ENTRANCES[entrance].btn(dict) }).first();
        await btn.click();
        await page.waitForTimeout(800); // 비동기 하한 읽기 · 제출 부작용이 가라앉도록(시계 고정 · 네트워크는 목)
        const notes = await page.$$eval('.form-note, [data-role="note"]', (ns) => ns.filter((n) => !n.hidden && n.textContent.trim()).map((n) => n.textContent.trim()));
        const selfBirth = await page.evaluate(() => localStorage.getItem('lumi:selfBirth'));
        out.push({ iso, notes, selfBirth, created: counter.created });
      } finally { await ctx.close(); }
    }
  } finally { await browser.close(); server.close(); }
  return { out, errors };
}

for (const entrance of Object.keys(ENTRANCES)) {
  test(`SR-${entrance} KR 하한 15 — 정확 15 세 통과 · 하루 모자라면 차단 + onboarding.tooYoung{15}`, { skip: SKIP }, async () => {
    const { FIXED_DATE } = await import('../tools/harness-clock.mjs');
    const ok = shiftYears(FIXED_DATE, 15);
    const bad = nextDay(ok);
    const r = await walk(entrance, null, [ok, bad]);
    assert.deepEqual(r.errors, [], 'pageerror');
    const want = tooYoung(KO, 15);
    const [pass, block] = r.out;
    assert.ok(ENTRANCES[entrance].passes(pass), `★정확 15 세가 막혔다: ${JSON.stringify(pass)}`);
    assert.ok(!pass.notes.includes(want), `★정확 15 세에 tooYoung 노트가 섰다: ${JSON.stringify(pass)}`);
    assert.ok(!ENTRANCES[entrance].passes(block), `★하루 모자란 14 세가 통과했다(결과/방/저장): ${JSON.stringify(block)}`);
    assert.ok(block.notes.includes(want), `★tooYoung{15} 노트가 안 선다: ${JSON.stringify(block)}`);
  });

  test(`SR-${entrance} VN 하한 16(lumi:lang=vi) — 정확 16 통과 · 하루 모자라면·KR 통과 날짜(2011-08-05)도 차단 + vi onboarding.tooYoung{16}`, { skip: SKIP }, async () => {
    const { FIXED_DATE } = await import('../tools/harness-clock.mjs');
    const ok = shiftYears(FIXED_DATE, 16);
    const bad = nextDay(ok);
    const r = await walk(entrance, 'vi', [ok, bad, shiftYears(FIXED_DATE, 15)]);
    assert.deepEqual(r.errors, [], 'pageerror');
    const want = tooYoung(VI, 16);
    const [pass, ...blocks] = r.out;
    assert.ok(ENTRANCES[entrance].passes(pass), `★정확 16 세가 막혔다: ${JSON.stringify(pass)}`);
    for (const b of blocks) {
      assert.ok(!ENTRANCES[entrance].passes(b), `★VN 16 미만이 통과했다: ${JSON.stringify(b)}`);
      assert.ok(b.notes.includes(want), `★vi tooYoung{16} 노트가 안 선다: ${JSON.stringify(b)}`);
    }
  });
}
