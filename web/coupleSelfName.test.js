/**
 * 궁합 화면 길에서 이름 없는 본인(「나」)의 주격(2026-11-25).
 * 길 = 진입 폼 → 직접 입력 결과(소개팅 · 친목) · 진입 폼 → 혼자 시작 → 상대 합류 해금(소개팅 · 친목).
 * 보는 것 둘: ⓐ 앱이 엔진에 넘겨 채워진 모든 문장(`fillTemplate` 반환을 시험 안에서만 기록)에 「나가」 0 · ⓑ 화면 글자에 「나가」·표식 0.
 * ★직접 입력 결과는 엔진 한 줄(`pairwise.line`)을 **화면에 그리지 않는다** — 그 길의 잠금은 ⓐ 가 든다.
 * ★이 길들은 `v2CoupleDoor` 가 꺼진 설정에서만 선다(KR 현행은 `#/v2/couple` 로 갈음 — 되돌림 길).
 * 안 보는 것: vi · 공유 이미지 · `#/couple` 의 생일 폼 갈래(본인 생일이 없어야 서고, 그때 코드는 「나」를 넣지 않는다).
 * ⚠️브라우저 시험 — playwright 가 없으면 건너뛴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { resolveParticles, SELF_SLOT } from '../locale/ko/particles.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const SEED = {
  'lumi:anonId': 'anon_11111111-2222-3333-4444-555555555555',
  'lumi:ageConfirmed': '1',
  'lumi:selfBirth': '1993-05-21',
};
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
const NAGA = /(^|[^\p{L}\p{N}])나가/u;

/* 엔진 파일은 그대로 두고, 브라우저에 내려갈 때만 반환 문자열을 적는다. */
const TEMPLATE = readFileSync(join(ROOT, 'engine/template.js'), 'utf8');
const RECORDING = `${TEMPLATE.replace('export function fillTemplate(', 'function original(')}
export function fillTemplate(tpl, a, b) {
  const out = original(tpl, a, b);
  (globalThis.__filled ||= []).push(out);
  return out;
}
`;

/* 축 문장 팩은 지금 조사 표식 없이 「{A}이 」를 쓴다 ⇒ 축 계산 길의 가림을 볼 수 없다. 표식을 단 팩으로 갈아 본다. */
const AXES = readFileSync(join(ROOT, 'content/ko/relation-axes.json'), 'utf8').replace(/\{([AB])\}이 /g, '{$1}이/가 ');

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://x');
    const file = normalize(join(ROOT, decodeURIComponent(url.pathname)));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

/**
 * @param {{situation:'date'|'bond', partner:string, soft?:string}} o soft = 합류할 상대 member id(있으면 혼자 시작 길)
 */
async function walk({ situation, partner, soft }) {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
    await ctx.addInitScript((seed) => {
      for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    }, SEED);
    await ctx.route('**/engine/template.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: RECORDING }));
    await ctx.route('**/content/ko/relation-axes.json*', (r) => r.fulfill({ contentType: 'application/json', body: AXES }));
    // 이 길들(v1 궁합)은 두 사람 방 v2 문이 꺼진 설정에서만 선다 — KR 의 되돌림 길.
    await ctx.route('**/locale/kr/config.json*', async (r) => {
      const cfg = JSON.parse(readFileSync(join(ROOT, 'locale/kr/config.json'), 'utf8'));
      cfg.features.v2CoupleDoor = false;
      await r.fulfill({ contentType: 'application/json', body: JSON.stringify(cfg) });
    });
    if (soft) {
      await ctx.route('**/api/room.php*', (r) => {
        const room = r.request().method() === 'POST'
          ? { roomId: 'r1', code: '123456', memberId: 'm_host' }
          : {
            roomId: 'r1', code: '123456', hostId: 'm_host', kind: 'pair', status: 'open',
            members: [{ id: 'm_host', birth: '1993-05-21', nickname: '' }, { id: soft, birth: partner, nickname: 'SY' }],
          };
        return r.fulfill({ contentType: 'application/json', body: JSON.stringify(room) });
      });
    }
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date('2026-09-30T09:00:00+09:00'));
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await page.goto(`${base}/public/index.html#/couple?s=${situation}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-act="submit"]').first().waitFor({ state: 'visible', timeout: 20000 });
    if (soft) {
      await page.locator('[data-act="soloStart"]').first().click();
    } else {
      const birth = page.locator('input[inputmode="numeric"]:visible').last();
      await birth.pressSequentially(partner.replace(/-/g, ''), { delay: 5 });
      await page.locator('[data-act="submit"]').first().click();
    }
    await page.waitForTimeout(soft ? 7000 : 2500);
    const filled = await page.evaluate(() => globalThis.__filled || []);
    const text = await page.evaluate(() => document.getElementById('app').textContent);
    const html = await page.evaluate(() => document.getElementById('app').outerHTML);
    return { filled, text, html, errors };
  } finally {
    await browser.close();
    server.close();
  }
}

/** 본인이 주어인 문장이 실제로 만들어졌는지(없으면 아래 0 이 공허하다) · 「나가」 0 · 표식 누출 0. */
function check(r) {
  assert.deepEqual(r.errors, []);
  const subject = r.filled.filter((s) => s.includes('나이/가') || s.includes(`${SELF_SLOT}이/가`));
  assert.ok(subject.length >= 1, `본인 주어 문장 0(채워진 문장 ${r.filled.length})`);
  assert.deepEqual(r.filled.map((s) => resolveParticles(s)).filter((s) => NAGA.test(s)), []);
  assert.ok(!NAGA.test(r.text), '화면에 「나가」');
  assert.ok(!r.html.includes(SELF_SLOT), '표식이 화면에 남았다');
}

test('직접 입력 · 소개팅 — 앱이 만든 문장에 「나가」 0', { skip: SKIP, timeout: 120000 }, async () => {
  check(await walk({ situation: 'date', partner: '1994-01-02' }));
});

test('직접 입력 · 친목 — 앱이 만든 문장에 「나가」 0', { skip: SKIP, timeout: 120000 }, async () => {
  check(await walk({ situation: 'bond', partner: '1994-01-01' }));
});

test('혼자 시작 해금 · 소개팅 — 화면 한 줄이 「내가」', { skip: SKIP, timeout: 120000 }, async () => {
  const r = await walk({ situation: 'date', partner: '1994-01-02', soft: 'm_g1' });
  check(r);
  assert.ok(r.text.includes('내가'), '해금 화면에 「내가」가 없다');
});

test('혼자 시작 해금 · 친목 — 「나가」 0', { skip: SKIP, timeout: 120000 }, async () => {
  check(await walk({ situation: 'bond', partner: '1994-01-01', soft: 'm_g3' }));
});
