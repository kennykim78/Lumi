/**
 * 6c·6d 실렌더 검증 (③ A버킷 수정 확인 · 2026-07-31).
 *
 * ★왜 별도로 재는가 — `comp-mirror-diff --bind` 는 **소스 문자열**을 본다. 선언이 소스에 있다는
 *   것과 브라우저가 그 값으로 그린다는 것은 다르다(토큰 미해소·상속·override 로 갈린다).
 *   그래서 실브라우저 computed style 로 한 번 더 닫는다.
 *
 * 재는 것:
 *   6c  teaser 카드 · 초대 카드 · QR 박스 보더가 실제로 1px 로 그려지는가
 *       마스코트가 옆 텍스트에 눌리지 않는가(flex-shrink 0 → 실측 폭 56px)
 *   6d  5축 카드 보더 · 트랙 overflow 클리핑(채움 막대가 트랙 밖으로 안 나감) · 복사 버튼 보더/불축소
 *       카드 헤더 캡션이 컴프 층(12.5px)인가
 *   6d-bond  RC4-2 크롬 공유 — 상단바 직계 자식 3 · 제목 분기 · 무드 세이지 · 본문만 교체(5축 0)
 *
 * 개발 도구 — 배포 산출물 아님. 읽기/계측만.
 *   node tools/verify-6cd-render.mjs
 */
/**
 * ★원자료(재현성 비교 대상): stdout + 캡처 PNG(아래 PNG 규칙)
 *
 * 규칙(CLAUDE.md 상위 조항) — 실렌더 하네스는 **원자료가 N회(≥3) 동일**해야 한다.
 *   · stdout 이 원자료가 아닌 하네스는 **산출 파일**을 비교한다(flow-qa 가 그랬다 — stdout 73B).
 *   · **PNG 규칙**: 픽셀 바이트는 비교하지 않는다(폰트 래스터라이즈가 빌드·환경에 따라 미세하게 다르다).
 *     캡처 하네스는 **산출 개수·치수**와 **동반 stdout 수치**를 비교 대상으로 삼는다.
 *     조용히 빼지 않고 여기 적는 이유: 안 적으면 다음에 "캡처는 어차피 다르니까"로 빠진다.
 *   · **정규화·제외는 목록으로 적고 개수를 찍는다.** 목록에 없는 걸 눈감으면 그건 비교가 아니다.
 *     (현재 정규화 2종: 소요시간 `NNms`/`N.Ns` · ISO 타임스탬프)
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 5199;
const BASE = `http://127.0.0.1:${PORT}`;
const SEED = {
  // ★ anonId 고정 필수 — getSelfPerson() 이 이걸 person id 로 쓰고 궁합 시드는 정렬 페어 id 라,
  //   안 고정하면 실행마다 점수·밴드색이 달라진다(재현 실패의 실제 원인 · 2026-08-04).
  'lumi:anonId': 'anon_fixed_harness',
  'lumi:selfBirth': '1993-05-21', 'lumi:selfName': '민수', 'lumi:selfGender': 'male',
  'lumi:selfBirthHour': '9', 'lumi:ageConfirmed': '1',
  'lumi:people': JSON.stringify([
    { id: 'p1', nickname: '지훈', birth: '1995-08-15', relation: 'friend' },
    { id: 'p2', nickname: '서연', birth: '1994-03-02', relation: 'date' },
  ]),
};

function startDev() {
  const p = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
    // 목 API 결정론 — 멤버 id 가 궁합 시드에 들어가 무작위면 측정값이 실행마다 달라진다(하네스 전용).
    env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' },
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
  });
  return new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error('dev timeout')), 15000);
    p.stdout.on('data', (b) => { if (String(b).includes(String(PORT))) { clearTimeout(t); res(p); } });
    p.on('error', rej);
  });
}

const out = [];
const check = (label, ok, detail) => {
  out.push(ok);
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? ` — ${detail}` : ''}`);
};

/** 소프트잠금 6c 진입 → 상대 합류 주입 → 6d 해금. */
async function reachUnlock(browser, situation) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, SEED);
  const page = await ctx.newPage();
  const roomIds = [];
  page.on('response', async (r) => {
    if (!r.url().includes('room.php') || !r.url().includes('action=create')) return;
    const j = await r.json().catch(() => null);
    if (j && j.roomId) roomIds.push(j.roomId);
  });
  await page.goto(`${BASE}/public/index.html#/couple?s=${situation}`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(700);
  const btn = page.getByRole('button', { name: /혼자 시작|나만 먼저|먼저 시작/ }).first();
  await btn.click({ timeout: 6000 });
  await page.waitForTimeout(1800);
  return { ctx, page, roomIds };
}

async function injectJoin(page, roomIds) {
  const roomId = roomIds[0];
  if (!roomId) return false;
  await page.evaluate(async ([base, id]) => {
    await fetch(`${base}/api/room.php?action=join`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ roomId: id, birth: '1994-03-02', nickname: '서연' }),
    });
  }, [BASE, roomId]);
  await page.waitForTimeout(6000);
  return true;
}

const dev = await startDev();
const browser = await chromium.launch();
try {
  /* ── 6c ─────────────────────────────────────────────────────── */
  {
    const { ctx, page, roomIds } = await reachUnlock(browser, 'date');
    const m = await page.evaluate(() => {
      const bw = (el) => (el ? Math.round(parseFloat(getComputedStyle(el).borderTopWidth) * 100) / 100 : -1);
      const invite = document.querySelector('[data-role="invite"]');
      const qr = document.querySelector('[data-region="qr"]');
      // ★ "svg 를 품은 flex div" 로 찾으면 **최상위 래퍼**가 먼저 걸린다(document 순서 · 루트도
      //   display:flex 라서). 실제로 보더 0px · 폭 91px(= 헤더 제목 span)이 나와 제품 결함처럼
      //   보였다. 마스코트 svg 에서 **위로** 올라가 카드를 잡는다.
      const svg = document.querySelector('svg[viewBox="0 0 54 54"]');
      const mascot = svg && svg.closest('span');
      const teaser = mascot && mascot.parentElement;
      return {
        teaser: bw(teaser), invite: bw(invite), qr: bw(qr),
        mascotW: mascot ? Math.round(mascot.getBoundingClientRect().width) : -1,
        mascotShrink: mascot ? getComputedStyle(mascot).flexShrink : 'n/a',
      };
    });
    check('6c teaser 카드 보더 1px', m.teaser === 1, `${m.teaser}px`);
    check('6c 초대 카드 보더 1px', m.invite === 1, `${m.invite}px`);
    check('6c QR 박스 보더 1px', m.qr === 1, `${m.qr}px`);
    check('6c 마스코트 불축소(56px 유지)', m.mascotW === 56 && m.mascotShrink === '0', `w=${m.mascotW} shrink=${m.mascotShrink}`);

    /* ── 6d (date 해금) ───────────────────────────────────────── */
    const joined = await injectJoin(page, roomIds);
    const d = await page.evaluate(() => {
      const bw = (el) => (el ? Math.round(parseFloat(getComputedStyle(el).borderTopWidth) * 100) / 100 : -1);
      const track = [...document.querySelectorAll('span')].find((s) => getComputedStyle(s).height === '7px');
      const fill = track && track.firstElementChild;
      const axisCard = track && track.closest('div[style*="border-radius"]');
      const copy = document.querySelector('[data-act="copy"]');
      const caption = axisCard && [...axisCard.querySelectorAll('div')].find((x) => /갈래로 봤어요/.test(x.textContent));
      const T = track && track.getBoundingClientRect();
      const F = fill && fill.getBoundingClientRect();
      return {
        axisCard: bw(axisCard), overflow: track ? getComputedStyle(track).overflow : 'n/a',
        clipped: T && F ? F.right <= T.right + 0.5 : null,
        copy: bw(copy), copyShrink: copy ? getComputedStyle(copy).flexShrink : 'n/a',
        captionSize: caption ? getComputedStyle(caption).fontSize : 'n/a',
      };
    });
    check('6d 해금 도달', joined, joined ? 'roomId ok' : 'roomId 없음');
    check('6d 5축 카드 보더 1px', d.axisCard === 1, `${d.axisCard}px`);
    check('6d 트랙 overflow:hidden + 채움 클리핑', d.overflow === 'hidden' && d.clipped !== false, `overflow=${d.overflow} clipped=${d.clipped}`);
    check('6d 복사 버튼 보더 1px + 불축소', d.copy === 1 && d.copyShrink === '0', `${d.copy}px shrink=${d.copyShrink}`);
    check('6d 캡션 = 컴프 층 12.5px', d.captionSize === '12.5px', d.captionSize);
    await page.screenshot({ path: join(ROOT, '_workspace', 'v6cd-6d-date.png'), fullPage: true }).catch(() => {});
    await ctx.close();
  }

  /* ── 6d-bond : RC4-2 크롬 공유 ────────────────────────────────── */
  {
    const { ctx, page, roomIds } = await reachUnlock(browser, 'bond');
    const joined = await injectJoin(page, roomIds);
    const b = await page.evaluate(() => {
      const head = [...document.querySelectorAll('div')].find((d) => getComputedStyle(d).justifyContent === 'space-between' && d.querySelector('[data-act="back"]'));
      const bar = head && head.parentElement;
      return {
        headKids: head ? head.children.length : -1,
        title: head ? (head.children[1] && head.children[1].textContent.trim()) : '',
        hasShare: !!document.querySelector('[data-act="share"]'),
        grad: bar ? getComputedStyle(bar).backgroundImage : '',
        axes: document.querySelectorAll('span[style*="height:7px"]').length,
        slot: !!document.querySelector('[data-slot="body"]'),
        h2: !!document.querySelector('h2[data-region="unlock-heading"]'),
      };
    });
    check('6d-bond 해금 도달', joined);
    check('RC4-2 크롬 공유 — 상단바 직계 자식 3(‹·제목·공유)', b.headKids === 3 && b.hasShare, `kids=${b.headKids} share=${b.hasShare}`);
    check('RC4-2 제목만 카테고리 분기', !!b.title && b.title !== '오늘 소개팅 궁합', JSON.stringify(b.title));
    check('RC4-2 무드 = 세이지(로즈 아님)', /230, ?240, ?226|rgb\(230/.test(b.grad), b.grad.slice(0, 60));
    check('RC4-2 본문만 교체 — 5축 0 · 슬롯 존재', b.axes === 0 && b.slot, `axes=${b.axes} slot=${b.slot}`);
    check('RC4-1 헤딩 착지점 h2 존재', b.h2);
    await page.screenshot({ path: join(ROOT, '_workspace', 'v6cd-6d-bond.png'), fullPage: true }).catch(() => {});
    await ctx.close();
  }
} finally {
  await browser.close();
  dev.kill();
}
const fail = out.filter((x) => !x).length;
console.log(`\n${out.length - fail} PASS · ${fail} FAIL`);
process.exit(fail ? 1 : 0);
