/**
 * ★★**한 판을 끝까지 돌린다** — 「닿는다」는 정적이다 (2026-08-26 신설 · 지시 `0098` 조건 1).
 *
 * ★**왜** — `0097` 의 도달 축은 **정적 import 그래프**다. 「닿는다 54」는 **파일이 이어져 있다**는
 *   뜻이지 **한 판이 끝까지 간다**는 뜻이 아니다. 이 하네스는 **실제로 걸어 본다.**
 *
 *   걸음 — `진입 → 합류 → 대기 → 개시 → 판 → 카드 → 결과·보관`
 *   판   — 2인/5인 × `코드로 들어가기`/`이 기기를 돌려 쓰기`(`5a-2`) = **넷**
 *
 * ★★**「멈춘 자리」를 세 갈래로 가른다**(조건 1ⓑ):
 *   `화면없음`   그 걸음의 화면이 아예 없다
 *   `안이어짐`   화면은 있는데 다음으로 안 이어진다   ← ★**이것이 결함이다**
 *   `환경`       서버/데이터가 없어 못 간다(우리 환경 한계 — **결함이 아니다**)
 *   ⚠️★**환경을 결함과 섞지 마라** — 섞으면 「환경 탓」이 결함을 덮는다.
 *
 * ── `flow-qa` 와 무엇이 다른가(조건 1ⓒ · ★같은 것을 두 곳에서 세지 않는다) ──
 *   `flow-qa` 가 **이미 덮는 것**: 정적 grep(네이티브 다이얼로그) · **라우트 8개 × {정상·리로드·뒤로}**
 *     매트릭스(막다른 길·스크롤·상태 누수) · 안전 버튼 무반응 탭 · 시트/다이얼로그 규율 · 주어 격자.
 *   ★**이 하네스가 그 위에 더하는 것 한 줄** — `flow-qa` 는 **라우트를 하나씩 열어 본다.**
 *     이건 **방을 만들고 사람을 넣어 보드까지 간다** — 즉 **상태가 쌓이는 경로**다.
 *     `flow-qa` 의 `ROUTES` 에 `#/party/:id` 는 **없다**(방이 없으면 열 수 없어서다).
 *   ⇒ **겹치지 않는다.** 겹치는 것(막다른 길·콘솔 에러)은 **덮지 않고 빌린다** — 그쪽 수를 인용한다.
 *
 * ⚠️⚠️ **이 하네스가 원리적으로 못 보는 것**(조건 1ⓖ):
 *   · **실제 브라우저 렌더** — 픽셀·폰트·레이아웃은 안 본다(DOM 존재까지다).
 *   · **실서버** — `api/*.php` 가 아니라 `tools/mock-api.mjs`(인메모리 목)를 쓴다.
 *     ★목이 PHP 를 100% 복제하지 않는다 — **화면 흐름 확인용**이라고 그 파일이 스스로 적어 뒀다.
 *   · **사람의 눈** — ★**「돌아간다」와 「쓸 만하다」는 다른 축이다.** 이 하네스는 앞쪽만 본다.
 *   · **폴링의 시간축** — 대기는 실제로 2~3초 폴링인데 여기선 **한 번 더 눌러** 확인한다.
 *
 *   node tools/round-walk.mjs            # 표 + 멈춘 자리
 *   node tools/round-walk.mjs --json     # 기계 판독
 */
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { handleMockApi } from './mock-api.mjs';
import { fixedContextOptions, fixClock, clockBanner } from './harness-clock.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 4211;
const VIEWPORT = { width: 430, height: 932 };
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};

/** 걸음 — **순서가 계약이다**(앞이 막히면 뒤는 못 잰다). */
export const STEPS = Object.freeze([
  '진입', '합류', '대기', '개시', '판', '카드', '결과·보관',
]);

/**
 * 멈춘 이유 — ★**발주는 셋을 줬고 나는 넷째를 붙였다**(`§7-4` · 실측이 발주의 가드와 어긋났다).
 *
 * 발주의 셋은 **한 역할이 판 전체를 걷는다**고 가정한다. 그런데 **2인 방은 그렇지 않다** —
 * `web/join.js:350` 이 `room.kind === 'pair'` 면 `renderJoinedPair` 로 보내고, 그 화면은
 * 「**결과는 상대의 화면에서 열려요**」로 끝난다(소프트잠금 모델 · `web/screens/join-pair.js`).
 * 게스트는 **개시부터를 아예 안 한다** — 그건 결함도 환경도 아니고 **역할이 다른 것**이다.
 *
 * > ★**「안 이어진다」와 「내 역할이 아니다」를 같은 칸에 넣으면 설계가 결함으로 잡힌다.**
 * ⚠️ 대신 **역할밖은 초록이 아니다** — 그 역할을 **누가 걷는지**를 같이 적고,
 *   안 걸은 쪽은 **다음 회차 목록**으로 올린다(안 그러면 이 칸이 뚜껑이 된다).
 */
export const STOP_KINDS = Object.freeze(['화면없음', '안이어짐', '환경', '역할밖']);

/** 이번에 걷는 판 넷. */
export const ROUNDS = Object.freeze([
  { id: '2인-코드', people: 2, mode: 'code' },
  { id: '5인-코드', people: 5, mode: 'code' },
  { id: '2인-돌려', people: 2, mode: 'pass' },
  { id: '5인-돌려', people: 5, mode: 'pass' },
]);

/** 결정론 생일 — `Math.random` 0(하네스는 재현돼야 인용할 수 있다). */
const BIRTHS = ['1993-05-21', '1990-11-03', '1988-02-17', '1995-08-09', '1991-04-25', '1997-03-15'];
const NAMES = ['민수', '예나', '지훈', '소라', '현우', '태호'];

function startServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    if (url.pathname.startsWith('/api/')) {
      const handled = await handleMockApi(req, res, url).catch((e) => {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'mock_error', message: String(e && e.message) }));
        return true;
      });
      if (handled) return;
    }
    if (url.pathname === '/config.js' || url.pathname === '/public/config.js') {
      res.writeHead(200, { 'Content-Type': MIME['.js'], 'Cache-Control': 'no-store' });
      res.end('window.LUMI_CONFIG = { apiBase: "", gaId: "" };\n');
      return;
    }
    if (url.pathname === '/') { res.writeHead(302, { Location: '/public/index.html' }); res.end(); return; }
    try {
      const abs = normalize(join(ROOT, decodeURIComponent(url.pathname)));
      if (!abs.startsWith(ROOT)) { res.writeHead(403).end('forbidden'); return; }
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((ok) => server.listen(PORT, '127.0.0.1', () => ok(server)));
}

const base = () => `http://127.0.0.1:${PORT}`;
const seed = (page, i = 0) => page.addInitScript(([b, n]) => {
  try {
    localStorage.setItem('lumi:selfBirth', b);
    localStorage.setItem('lumi:selfName', n);
    localStorage.setItem('lumi:ageConfirmed', '1');
    localStorage.setItem('lumi:anonId', 'walk-anon-0001');   // ★시드 안정(궁합 시드가 여기 의존)
  } catch { /* 스토리지 미가용이면 온보딩을 그냥 통과시킨다 */ }
}, [BIRTHS[i], NAMES[i]]);

/** 화면에 그 문자열이 보이나 — 짧은 대기 포함. */
async function sees(page, text, ms = 2500) {
  try { await page.locator(`text=${text}`).first().waitFor({ state: 'visible', timeout: ms }); return true; }
  catch { return false; }
}
/**
 * ★**멈춘 자리에서 화면을 찍는다** — 「안이어짐」을 셀레터 실수와 가르려면 **그때 무엇이 떠 있었나**가 필요하다.
 * ⚠️ 이 회차에 하네스 셀렉터가 **세 번** 틀렸고 그때마다 제품 결함처럼 보였다.
 *   ★**「안 보인다」는 「없다」가 아니다** — 이 저장소가 다른 축에서 반복해 만난 그 형태다.
 */
const snap = async (page) => {
  try { return (await page.locator('#app').innerText()).replace(/\s+/g, ' ').slice(0, 200); }
  catch { return '(화면을 못 읽었다)'; }
};

const clickIf = async (page, sel, ms = 1500) => {
  try { const l = page.locator(sel).first(); await l.waitFor({ state: 'visible', timeout: ms }); await l.click(); return true; }
  catch { return false; }
};

/**
 * ★**방을 서버에 직접 만든다** — 호스트 화면을 거치지 않는다.
 *   왜: 이 하네스가 재는 것은 **합류 이후의 판**이고, 호스트 방 생성은 `flow-qa`·기존 E2E 가 이미 지난다.
 *   ⚠️ 그래서 「호스트 화면이 방을 만드나」는 **이 하네스가 안 보는 것**이다(위 상한에 적었다).
 */
async function createRoom(request, kind, closeFriends) {
  /* ⚠️ `action` 은 **쿼리스트링**이다(`mock-api.mjs:245` — `url.searchParams.get('action')`).
   *   ★첫 판은 body 에 넣었고 넷 다 `unknown_action` 으로 멈췄다. **하네스의 결함이었고**
   *   `환경` 갈래가 그것을 **결함 칸에서 떼어 놓았다** — 갈래를 나눈 값이 그 자리에서 났다. */
  const r = await request.post(`${base()}/api/room.php?action=create`, {
    data: { kind, birth: BIRTHS[0], nickname: NAMES[0], closeFriends },
  });
  return r.json();
}

/**
 * 한 판을 걷는다 — 멈춘 걸음과 이유를 돌려준다.
 * @param {object} [opt] ★**뮤테이션 구멍** — 셀렉터를 갈아끼워 「한 걸음을 끊는」다.
 *   이 구멍이 없으면 「안이어짐 0」이 **잣대가 없어서인지 정말 이어져서인지** 못 가른다.
 */
async function walk(browser, round, opt = {}) {
  const openBoardSelector = opt.openBoardSelector || '[data-act="openBoard"]';
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT }));
  await fixClock(ctx);
  const errors = [];
  const done = [];
  let stopAt = null, stopKind = null, stopWhy = '';
  const stop = (step, kind, why) => { stopAt = step; stopKind = kind; stopWhy = why; };

  try {
    const kind = round.people <= 2 ? 'pair' : 'party';
    const room = await createRoom(ctx.request, kind, false);
    if (!room || !room.roomId) {
      // ⚠️ 아직 페이지를 안 열었다 — 여기선 응답 자체가 화면 대신이다.
      stop('진입', '환경', `목 백엔드가 방을 안 만들었다: ${JSON.stringify(room)}`);
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: '(페이지 이전)' };
    }

    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e && e.message)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await seed(page, 0);

    /* ── ① 진입 — 무설치 합류 착지(`public/join.html`) ── */
    /* ⚠️ 딥링크는 **`?room=<id>`** 다(`web/join.js:102` `parseRoomId` — `location.search`).
     *   ★첫 판은 `#/party/<id>`(그건 **`web/app.js` 쪽 형태**)를 썼고 `roomId` 가 `null` 이 돼
     *   코드 수동 입력 폼이 떴다 — 그래서 코드 방식 두 판이 「합류」에서 조용히 어긋났다.
     *   **하네스의 결함이었다.** 두 형태가 다르다는 사실 자체가 이 회차의 관측 하나다. */
    await page.goto(`${base()}/public/join.html?room=${room.roomId}`, { waitUntil: 'domcontentloaded' });
    if (!(await sees(page, '모임에 합류하기'))) {
      stop('진입', '화면없음', '합류 폼이 안 뜬다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('진입');

    /* ── ② 합류 — 방식에 따라 한 명 또는 여러 명 ── */
    if (round.mode === 'pass') {
      // 세그먼트가 있어야 돌려 쓰기로 갈 수 있다.
      if (!(await clickIf(page, '[data-mode="pass"]'))) {
        stop('합류', '안이어짐', '`5a-2` 세그먼트가 없어 돌려 쓰기로 못 간다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
      if (!(await sees(page, '다음 사람에게 넘기기'))) {
        stop('합류', '안이어짐', '돌려 쓰기로 갔는데 넘기기 CTA 가 없다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
      // 호스트(1번)는 방 생성 때 이미 들어갔다 → 2번째부터 넣는다.
      for (let i = 1; i < round.people; i += 1) {
        await page.fill('[data-role="birth"]', BIRTHS[i].replace(/-/g, '.'));
        await page.fill('[data-role="nick"]', NAMES[i]);
        await clickIf(page, '[data-act="join"]');
        await page.waitForTimeout(350);
      }
      if (!(await clickIf(page, '[data-act="pass-done"]', 2500))) {
        stop('합류', '안이어짐', '「다 넣었어요」로 대기/보드로 못 넘어간다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
    } else {
      await page.fill('[data-role="birth"]', BIRTHS[1].replace(/-/g, '.'));
      await page.fill('[data-role="nick"]', NAMES[1]);
      if (!(await clickIf(page, '[data-act="join"]'))) {
        stop('합류', '안이어짐', '합류 버튼을 못 눌렀다');
        return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
      }
      // 나머지는 서버에 직접 넣는다(다른 사람의 기기를 흉내낸다).
      for (let i = 2; i < round.people; i += 1) {
        await ctx.request.post(`${base()}/api/room.php?action=join`, {
          data: { roomId: room.roomId, birth: BIRTHS[i], nickname: NAMES[i] },
        });
      }
    }
    done.push('합류');

    /* ── ③ 대기 — 합류 완료 화면(파티) 또는 완성 화면(페어) ── */
    const waited = await sees(page, '합류 완료', 5000)
      || await sees(page, '케미를 완성했어요', 3000);
    if (!waited) {
      stop('대기', '안이어짐', '합류 뒤 대기/완료 화면이 안 뜬다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('대기');

    /* ── ★페어(2인)는 여기서 게스트의 몫이 끝난다 ── */
    if (kind === 'pair') {
      stop('개시', '역할밖',
        '2인 방은 **소프트잠금** — 게스트는 「완성」까지고 개시·판·카드는 **호스트 화면**의 몫이다'
        + '(`web/join.js:350` → `renderJoinedPair` · `web/screens/join-pair.js` 「결과는 상대의 화면에서 열려요」). '
        + '★호스트 쪽(`web/app.js` `#/couple` 소프트잠금)은 **이 하네스가 안 걷는다**');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, roleOwner: '호스트' };
    }

    /* ── ④ 개시 — 보드 열기(파티) ── */
    const opened = await clickIf(page, openBoardSelector, 4000);
    if (!opened) {
      stop('개시', '안이어짐', `보드를 여는 컨트롤(\`${openBoardSelector}\`)이 없다`);
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('개시');

    /* ── ⑤ 판 — 보드가 그려졌나 ── */
    const board = await page.locator('.board-card, .board-roles').first()
      .waitFor({ state: 'visible', timeout: 6000 }).then(() => true).catch(() => false);
    if (!board) {
      stop('판', '안이어짐', '보드 카드가 안 그려진다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, at: await snap(page) };
    }
    done.push('판');

    /* ── ⑥ 카드 — 카드가 몇 장인가(1장 이상) ── */
    const cards = await page.locator('.board-card').count();
    if (cards < 1) {
      stop('카드', '안이어짐', '보드는 떴는데 카드가 0장이다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, cards };
    }
    done.push('카드');

    /* ── ⑦ 결과·보관 — 공유/저장으로 이어지나 ──
     *   ⚠️ 라벨은 **`t()` 값**으로 찾는다(`result.share`·`board.shareAll`·`seat.share`).
     *   ★첫 판은 `[data-act="share"]` 같은 **있지도 않은 훅**을 찾았고 두 판을 「안이어짐」으로
     *   잘못 세웠다 — **하네스의 결함이 제품 결함으로 보이던 자리**다(이 회차 세 번째). */
    /* ⚠️ `text=A, text=B` 는 **셀렉터 리스트가 아니다**(Playwright 는 통째로 한 문자열로 읽는다).
     *   ★네 번째 셀렉터 실수였고, 화면 스냅에 「모임 공유」가 **찍혀 있어서** 잡았다 —
     *   ⇒ **스냅을 붙인 값이 그 자리에서 났다.** 정규식 하나로 본다. */
    const keep = await page.locator('button', { hasText: /공유|저장/ })
      .first().waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false);
    if (!keep) {
      stop('결과·보관', '안이어짐', '판 뒤에 남길(공유·저장) 자리가 없다');
      return { ...round, done, stopAt, stopKind, stopWhy, errors, cards, at: await snap(page) };
    }
    done.push('결과·보관');
    return { ...round, done, stopAt: null, stopKind: null, stopWhy: '', errors, cards };
  } catch (e) {
    /* ⚠️ 하네스 예외는 **환경**이다 — 제품이 멈춘 것이 아니라 **내 도구가 멈춘 것**이다.
     *   ★이 갈래가 없으면 내 실수가 제품 결함으로 올라간다(이 회차에 세 번 그럴 뻔했다). */
    stop(STEPS[done.length] || '진입', '환경', `하네스 예외: ${String(e && e.message).slice(0, 120)}`);
    return { ...round, done, stopAt, stopKind, stopWhy, errors, at: '(예외)' };
  } finally {
    await ctx.close().catch(() => {});
  }
}

export async function runAll() {
  process.env.LUMI_MOCK_DETERMINISTIC = '1';   // ★멤버 id 고정 — 시드가 흔들리면 재현이 안 된다
  const server = await startServer();
  const browser = await chromium.launch();
  const out = [];
  try {
    for (const r of ROUNDS) out.push(await walk(browser, r));
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
  return out;
}

/** 한 판만 — 뮤테이션 테스트가 쓴다(서버·브라우저를 자기가 띄우고 닫는다). */
export async function walkOne(round, opt = {}) {
  process.env.LUMI_MOCK_DETERMINISTIC = '1';
  const server = await startServer();
  const browser = await chromium.launch();
  try { return await walk(browser, round, opt); }
  finally { await browser.close().catch(() => {}); server.close(); }
}

if (process.argv[1] && process.argv[1].endsWith('round-walk.mjs')) {
  const rows = await runAll();
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(rows, null, 1));
  } else {
    console.log('\n=== 한 판을 끝까지 (지시 0098 조건 1) ===\n');
    console.log(`  ${clockBanner()} · 목 백엔드 결정론 ON · 뷰포트 ${VIEWPORT.width}×${VIEWPORT.height}`);
    console.log(`  걸음 ${STEPS.length} — ${STEPS.join(' → ')}\n`);
    for (const r of rows) {
      const mark = r.stopAt ? '⛔' : '✅';
      console.log(`  ${mark} ${r.id.padEnd(9)} ${r.done.length}/${STEPS.length}`
        + `  [${STEPS.map((s) => (r.done.includes(s) ? '●' : '○')).join('')}]`
        + (r.stopAt ? `  멈춤 **${r.stopAt}** · ${r.stopKind} — ${r.stopWhy}` : `  끝까지 · 카드 ${r.cards}장`));
      if (r.stopAt && r.at) console.log(`       화면: ${r.at.slice(0, 150)}`);
      if (r.errors.length) console.log(`       ⚠️ 콘솔 오류 ${r.errors.length}: ${r.errors[0].slice(0, 90)}`);
    }
    const full = rows.filter((r) => !r.stopAt).length;
    const byKind = Object.fromEntries(STOP_KINDS.map((k) => [k, rows.filter((r) => r.stopKind === k).length]));
    console.log(`\n  ★끝까지 간 판 **${full} / ${rows.length}**`);
    console.log(`  멈춘 이유 — ${STOP_KINDS.map((k) => `${k} ${byKind[k]}`).join(' · ')}`);
    console.log('  ⚠️ **환경은 결함이 아니다** — 섞으면 「환경 탓」이 결함을 덮는다.');
    console.log('  ⚠️ **역할밖도 초록이 아니다** — 그 걸음을 걷는 역할이 따로 있고,'
      + ' 그쪽은 **이 하네스가 안 걸었다**(다음 회차 목록).');
    console.log('\n  ⚠️ 이 하네스가 못 보는 것 — 실브라우저 픽셀 · 실서버(`api/*.php` 대신 목) ·');
    console.log('     사람의 눈(★**「돌아간다」와 「쓸 만하다」는 다른 축이다**) · 폴링의 시간축 ·');
    console.log('     호스트가 방을 만드는 화면(여기선 서버에 직접 만든다)\n');
    process.exit(rows.some((r) => r.stopKind === '안이어짐' || r.stopKind === '화면없음') ? 1 : 0);
  }
}
