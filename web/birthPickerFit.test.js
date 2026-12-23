/**
 * 생년월일 피커 일 격자가 **모든 호스트 · 360 / 430** 에서 패널 안에 들어간다 — ★`0334 B7 qa` 후속.
 *
 *   실측(`_workspace/0334/qa-b7/other-hosts-grid.txt` · `run.new.json` layout):
 *     · `.tap`(min-width 48 · base.css 뒤쪽) 이 `.birth-picker__day`(min-width 44) 를 이겨 칸이 48 로 고정 →
 *       `repeat(7, 1fr)` 의 1fr 가 min-content(48) 아래로 못 줄어 격자가 7×48+6×4 = 360 px 로 섰다.
 *     · 360 에선 모든 호스트에서 금·토 열이 패널·화면 밖(토요일을 못 고른다) · 430 설정 슬롯에선 토 열이 11px 샜다.
 *     · 요일 머리(span · min-content 작음)는 패널 폭으로 나뉘어 날짜 열과 어긋났다.
 *
 *   잠그는 것(호스트 × 폭 마다):
 *     F1 격자의 모든 칸(날짜 · 빈칸)이 패널 안쪽(테두리·패딩 안) 과 화면 안에 있다.
 *     F2 요일 머리 7개의 가운데가 첫 줄 칸 7개의 가운데와 1px 안에서 맞는다.
 *     F3 ★RC23-K 15e(0336 R3) 일 격자 — 칸 높이 **= 48**(±0.5 · `.tap` 48 과 겹쳐 죽은 줄이 되지 않게
 *        `.birth-picker__day.tap` 에 건다 · 이 줄만 44 로 바꿔도 빨개진다) · 폭 = 패널 안 폭 ÷ 7(±0.5) ·
 *        가로 사이 0 · 세로 사이 6 · **선택 칸 반경 10 · 굵기 600**(15e `.day.on` — 눌린 칸 계산값 · 호스트별).
 *     F4 토요일 칸이 그 자리에서 실제로 눌린다(elementFromPoint) → 텍스트 SoT 에 그 날이 들어간다.
 *
 * ⚠️ 안 보는 것: 픽셀 · 다크 · vi · 실제 모바일 터치 이벤트 · 파티 호스트/사람 추가 시트(같은 BirthInput 이지만 미순회).
 *   무겁다(브라우저) — playwright 없으면 건너뛴다. 원자료는 `BIRTH_FIT_DUMP` 가 있으면 파일로.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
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
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT) || file.endsWith('.php')) { res.writeHead(404).end('not found'); return; }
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

const SELF = { 'lumi:anonId': 'anon_fixed_birthfit', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1985-03-02' };
/** 호스트 = 피커가 실제로 서는 화면. open 이 필요하면 before 가 연다. */
const HOSTS = [
  { name: 'onboarding', url: '/public/index.html#/', seed: {} },
  { name: 'dating', url: '/public/index.html#/couple?s=date', seed: SELF },
  { name: 'friend', url: '/public/index.html#/couple?s=bond', seed: SELF },
  { name: 'curious-gate', url: '/public/index.html#/curious', seed: { 'lumi:anonId': 'anon_fixed_birthfit', 'lumi:ageConfirmed': '1' } },
  { name: 'settings', url: '/public/index.html#/settings', seed: SELF, before: async (page) => { await page.locator('[data-row="birth"]').click(); } },
  { name: 'join', url: '/public/join.html', seed: {} },
];
const WIDTHS = [360, 430];
// 1990-06: 1일이 금요일 → 토요일 열이 2·9·16·23·30 · 금요일 열 1·8·15·22·29 (둘 다 마지막 두 열).
const PICK = { y: '1990', m: '6', d: 16, display: '1990.06.16' };

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
    const { server, base } = await serve();
    const browser = await chromium.launch();
    const out = [];
    try {
      for (const host of HOSTS) {
        for (const vw of WIDTHS) {
          const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: vw, height: 800 }, reducedMotion: 'reduce' }));
          await fixClock(ctx);
          await ctx.addInitScript((seed) => {
            if (sessionStorage.getItem('fitseeded')) return;
            sessionStorage.setItem('fitseeded', '1');
            localStorage.clear();
            for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
            localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
          }, host.seed);
          await ctx.addInitScript(() => { try { localStorage.setItem('lumi:introSeen', '1'); localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), ageOneTap: false })); } catch { /* 저장 불가 시험 */ } }); // 첫 소개 3장은 전용 시험이 본다
          const page = await ctx.newPage();
          page.setDefaultTimeout(15000);
          const errors = [];
          page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
          const r = { host: host.name, vw, errors };
          try {
            await page.goto(`${base}${host.url}`, { waitUntil: 'domcontentloaded' });
            if (host.before) {
              await page.locator('[data-row="birth"]').waitFor({ state: 'visible', timeout: 20000 });
              await host.before(page);
            }
            const picker = page.locator('.birth-picker').first();
            await picker.waitFor({ state: 'attached', timeout: 20000 });
            const panel = picker.locator('.birth-picker__panel');
            if (await panel.isHidden()) await picker.locator('.birth-picker__toggle').click();
            await panel.waitFor({ state: 'visible' });
            await picker.locator('.birth-picker__year').selectOption(PICK.y);
            await picker.locator('.birth-picker__month').selectOption(PICK.m);
            await page.waitForTimeout(100);
            Object.assign(r, await picker.evaluate((p, vw) => {
              const pn = p.querySelector('.birth-picker__panel');
              const cs = getComputedStyle(pn);
              const pr = pn.getBoundingClientRect();
              const inner = {
                l: pr.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft),
                r: pr.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight),
              };
              const grid = p.querySelector('.birth-picker__grid');
              const gcs = getComputedStyle(grid);
              const cells = [...grid.children].map((c) => {
                const b = c.getBoundingClientRect();
                return { day: c.dataset.day || null, l: b.left, r: b.right, w: b.width, h: b.height, btn: c.tagName === 'BUTTON', disabled: !!c.disabled };
              });
              const heads = [...p.querySelectorAll('.birth-picker__weekday')].map((c) => { const b = c.getBoundingClientRect(); return (b.left + b.right) / 2; });
              const round = (n) => Math.round(n * 10) / 10;
              return {
                panel: { l: round(pr.left), r: round(pr.right), innerL: round(inner.l), innerR: round(inner.r), innerW: round(inner.r - inner.l) },
                gap: parseFloat(gcs.columnGap) || 0,
                rowGap: parseFloat(gcs.rowGap) || 0,
                gridW: round(grid.getBoundingClientRect().width),
                gridScrollW: grid.scrollWidth,
                cells: cells.map((c) => ({ ...c, l: round(c.l), r: round(c.r), w: round(c.w), h: round(c.h) })),
                headCenters: heads.map(round),
                firstRowCenters: cells.slice(0, 7).map((c) => round((c.l + c.r) / 2)),
                outsidePanel: cells.filter((c) => c.l < inner.l - 0.5 || c.r > inner.r + 0.5).length,
                offViewport: cells.filter((c) => c.l < -0.5 || c.r > vw + 0.5).length,
                docScrollW: document.documentElement.scrollWidth,
              };
            }, vw));
            // F4 토요일을 그 자리에서 누른다(가려지거나 화면 밖이면 실패).
            const sat = picker.locator(`.birth-picker__day[data-day="${PICK.d}"]`);
            // ⚠️ 세로로만 데려온다 — scrollIntoView 는 가로까지 밀어 「사용자는 못 닿는 칸」을 눌러 버린다
            //   (HEAD 실측: 360 에서 문서·설정 슬롯이 가로로 37px 밀려 토요일이 눌렸다 = 거짓 초록).
            await sat.evaluate((b) => {
              for (let a = b.parentElement; a; a = a.parentElement) a.scrollLeft = 0;
              const q = b.getBoundingClientRect();
              window.scrollTo(0, window.scrollY + q.top - window.innerHeight / 2);
              window.scrollTo(0, window.scrollY); // scrollX 0 고정
            });
            const hit = await sat.evaluate((b) => {
              const q = b.getBoundingClientRect();
              const x = (q.left + q.right) / 2; const y = (q.top + q.bottom) / 2;
              const inView = x >= 0 && x <= window.innerWidth && y >= 0 && y <= window.innerHeight;
              const top = inView ? document.elementFromPoint(x, y) : null;
              return { x, y, inView, isSelf: top === b || (top && b.contains(top)), weekday: new Date(1990, 5, Number(b.dataset.day)).getDay(), scrollX: window.scrollX };
            });
            r.sat = hit;
            if (hit.isSelf) {
              await page.mouse.click(hit.x, hit.y);
              r.sat.textAfter = await page.evaluate(() => [...document.querySelectorAll('input[inputmode="numeric"]')].map((i) => i.value));
              r.selected = await picker.evaluate((p) => {
                const b = p.querySelector('.birth-picker__day[aria-pressed="true"]');
                if (!b) return null;
                const cs = getComputedStyle(b);
                return { day: b.dataset.day, radius: cs.borderTopLeftRadius, weight: cs.fontWeight };
              });
            }
          } catch (e) { r.walkError = String(e.message).split('\n')[0]; }
          out.push(r);
          await ctx.close();
        }
      }
    } finally {
      await browser.close();
      server.close();
    }
    if (process.env.BIRTH_FIT_DUMP) writeFileSync(process.env.BIRTH_FIT_DUMP, `${JSON.stringify(out, null, 1)}\n`);
    return out;
  })();
  return walked;
}

const label = (r) => `${r.host}@${r.vw}`;

test('F0 모든 호스트 × 폭에서 피커가 섰다 · pageerror 0', { skip: SKIP }, async () => {
  const rs = await walk();
  assert.equal(rs.length, HOSTS.length * WIDTHS.length, `순회 ${rs.length}/${HOSTS.length * WIDTHS.length}`);
  for (const r of rs) {
    assert.equal(r.walkError, undefined, `${label(r)} 걸음이 멈췄다: ${r.walkError}`);
    assert.deepEqual(r.errors, [], `${label(r)} pageerror`);
    assert.ok(r.cells.length >= 35, `${label(r)} 격자 칸 ${r.cells.length}`);
  }
});

test('F1 ★격자의 모든 칸이 패널 안쪽 · 화면 안 (금·토 열 포함)', { skip: SKIP }, async () => {
  const rs = await walk();
  for (const r of rs) {
    assert.equal(r.outsidePanel, 0, `${label(r)} 패널 밖 칸 ${r.outsidePanel} (안쪽 ${r.panel.innerL}..${r.panel.innerR} · 격자 폭 ${r.gridW})`);
    assert.equal(r.offViewport, 0, `${label(r)} 화면 밖 칸 ${r.offViewport}`);
    assert.ok(r.docScrollW <= r.vw, `${label(r)} 문서 가로 스크롤 ${r.docScrollW}`);
  }
});

test('F2 요일 머리 7개가 날짜 열 가운데에 맞는다(±1px)', { skip: SKIP }, async () => {
  const rs = await walk();
  for (const r of rs) {
    assert.equal(r.headCenters.length, 7, `${label(r)} 요일 머리 ${r.headCenters.length}`);
    for (let i = 0; i < 7; i += 1) {
      assert.ok(Math.abs(r.headCenters[i] - r.firstRowCenters[i]) <= 1, `${label(r)} ${i}열 머리 ${r.headCenters[i]} ↔ 칸 ${r.firstRowCenters[i]}`);
    }
  }
});

test('F3 ★RC23-K 15e 일 격자 — 칸 높이 48 · 폭 = 패널 안 폭 ÷ 7(±0.5) · 가로 사이 0 · 세로 사이 6 · 선택 칸 반경 10 · 굵기 600', { skip: SKIP }, async () => {
  const rs = await walk();
  for (const r of rs) {
    assert.equal(r.gap, 0, `${label(r)} 가로 사이 ${r.gap}`);
    assert.equal(r.rowGap, 6, `${label(r)} 세로 사이 ${r.rowGap}`);
    const col = r.panel.innerW / 7;
    for (const c of r.cells.filter((x) => x.btn)) {
      assert.ok(Math.abs(c.h - 48) <= 0.5, `${label(r)} ${c.day}일 높이 ${c.h} (48 이어야)`);
      assert.ok(Math.abs(c.w - col) <= 0.5, `${label(r)} ${c.day}일 폭 ${c.w} (안 폭÷7 = ${col.toFixed(1)})`);
    }
    assert.ok(r.gridScrollW <= r.gridW + 0.5, `${label(r)} 격자 넘침 scrollW ${r.gridScrollW} > ${r.gridW}`);
    /* 선택 칸 — 눌린 뒤 `aria-pressed=true` 칸이 있어야 이 단언이 산다(없으면 자가 썩음 = 실패). */
    assert.ok(r.selected, `${label(r)} 눌린 칸(aria-pressed)이 없다 — 선택 단언이 안 섰다`);
    assert.equal(r.selected.radius, '10px', `${label(r)} 선택 칸 반경 ${r.selected.radius} (10px 이어야 — --radius-sm 8 아님)`);
    assert.equal(r.selected.weight, '600', `${label(r)} 선택 칸 굵기 ${r.selected.weight} (600 이어야)`);
  }
});

test('F4 ★토요일 칸이 그 자리에서 눌린다 → 텍스트 입력에 그 날', { skip: SKIP }, async () => {
  const rs = await walk();
  for (const r of rs) {
    assert.equal(r.sat.weekday, 6, `${label(r)} 고른 칸이 토요일이 아니다`);
    assert.equal(r.sat.scrollX, 0, `${label(r)} 가로 스크롤이 생겼다`);
    assert.ok(r.sat.inView, `${label(r)} 토요일 칸이 화면 밖 (x ${r.sat.x})`);
    assert.ok(r.sat.isSelf, `${label(r)} 토요일 칸이 그 자리에서 안 눌린다(가려짐)`);
    assert.ok((r.sat.textAfter || []).includes(PICK.display), `${label(r)} 텍스트 입력 ${JSON.stringify(r.sat.textAfter)}`);
  }
});
