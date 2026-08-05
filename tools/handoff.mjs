/**
 * yeona — 디자인 핸드오프 캡처+brief 생성기 (작업지시서 v5 §A-1)
 *
 * 용도: 화면 1개를 430px 로 실캡처하고, 실제 섹션 순서·실제 카피(t() 값)·데이터 예시·금지 사항을
 *   담은 brief.md 스켈레톤을 자동 생성한다. 산출물은 `.Lumi_doc/design-handoff/<화면명>/` 로 통일(§A-2).
 *   → 이 두 파일을 클로드 디자인에 첨부(마스터 프롬프트 + current.png + brief.md)하면 "실화면과 다른
 *     디자인" 문제를 방지한다(핸드오프 표준 루프 1단계).
 *
 * 사용:  node tools/handoff.mjs '<screen>'
 *   예)  node tools/handoff.mjs 'couple?s=date'   → design-handoff/couple-s-date/{current.png, brief.md}
 *        node tools/handoff.mjs 'today?s=work'
 *        node tools/handoff.mjs 'curious'
 *        node tools/handoff.mjs 'people'
 *
 * 의존: playwright(devDependencies · 브라우저 포함). 정적 서버 내장(repo 루트 서빙 · 백엔드 0).
 *   시드(온보딩 우회): lumi:selfBirth·lumi:selfName·lumi:ageConfirmed 를 addInitScript 로 주입.
 * 완료 판정(§A-1): `couple?s=date` 한 번에 current.png + brief.md 생성.
 *
 * ★ 이 스크립트는 개발 도구 — 배포 산출물 아님. 엔진·시드·lumi:* 키·GA4 무접촉(읽기·캡처만).
 */
/**
 * ★원자료(재현성 비교 대상): 캡처 PNG + brief.md(아래 PNG 규칙)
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
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PORT = 4188;
const VIEWPORT = { width: 430, height: 932 };
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

// 시드 프로필(온보딩 게이트 우회 · 결정론 예시 데이터). 실제 사용자 데이터 아님.
const SEED = { birth: '1993-05-21', name: '민수', ageConfirmed: '1' };
// --reveal 시 폼에 채울 예시 생일(표시 'YYYY.MM.DD' — 숫자 입력 자동포맷 규약). 실제 데이터 아님.
const REVEAL_BIRTHS = { self: '1993.05.21', target: '1995.08.15', second: '1991.03.09' };

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? '/public/index.html' : url;
      const abs = normalize(join(ROOT, rel));
      if (!abs.startsWith(ROOT)) return void res.writeHead(403).end('forbidden');
      const buf = await readFile(abs);
      const ext = abs.slice(abs.lastIndexOf('.')).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      res.end(buf);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((resolve) => server.listen(PORT, '127.0.0.1', () => resolve(server)));
}

/** 화면 인자 → 안전한 디렉터리명(couple?s=date → couple-s-date). */
function safeName(screen) {
  return screen.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'screen';
}

const screen = (process.argv[2] || '').trim();
// --reveal: 진입 폼을 채우고 제출해 **결과 화면**을 캡처한다(컴프 결과 3a/3c 등 핸드오프 필수).
//   미지정이면 기존 동작(진입 화면 그대로 캡처) — 회귀 0.
const REVEAL = process.argv.includes('--reveal');
if (!screen) {
  console.error("사용법: node tools/handoff.mjs '<screen>' [--reveal]  (예: 'couple?s=date' --reveal)");
  process.exit(1);
}

const outDir = join(ROOT, '.Lumi_doc', 'design-handoff', safeName(screen));
const URL = `http://127.0.0.1:${PORT}/public/index.html#/${screen}`;

const server = await startServer();
const browser = await chromium.launch();
try {
  await mkdir(outDir, { recursive: true });
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  // 온보딩 우회 + 결정론 예시 프로필(모든 네비게이션 전 주입).
  await ctx.addInitScript((seed) => {
    try {
      localStorage.setItem('lumi:anonId', 'anon_fixed_harness');
      localStorage.setItem('lumi:selfBirth', seed.birth);
      localStorage.setItem('lumi:selfName', seed.name);
      localStorage.setItem('lumi:ageConfirmed', seed.ageConfirmed);
    } catch {}
  }, SEED);

  const page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'networkidle', timeout: 30000 });
  // 화면 렌더 대기(어떤 화면이든 h1/h2 또는 result-view 중 하나가 뜬다).
  await page.waitForSelector('h1, h2, .result-view, .mood-header', { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(500); // 팩 병렬 로드/스켈레톤 → 안정화

  // 0) --reveal: 진입 폼 → 결과 화면까지 구동(생일 숫자 기입 + 제출). 컴프 결과 화면 핸드오프용.
  //    입력 규약: 엔트리 모듈 [data-role=partnerBirth|friendBirth|birthA|birthB](숫자 YYYY.MM.DD 자동포맷)
  //    또는 폴백 폼 input[inputmode=numeric]. 제출 = [data-act=submit] 또는 .btn--primary.btn--block.
  if (REVEAL) {
    await page.evaluate((b) => {
      const set = (el, v) => {
        if (!el) return;
        const proto = Object.getPrototypeOf(el);
        const d = Object.getOwnPropertyDescriptor(proto, 'value');
        d.set.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const roles = ['partnerBirth', 'friendBirth', 'birthA', 'birthB'];
      const found = roles.map((r) => document.querySelector(`[data-role="${r}"]`)).filter(Boolean);
      if (found.length) found.forEach((el, i) => set(el, i === 0 ? b.target : b.second));
      else {
        const ins = Array.from(document.querySelectorAll('input[inputmode="numeric"]'));
        if (ins.length >= 2) { set(ins[0], b.self); set(ins[1], b.target); }
        else if (ins.length === 1) set(ins[0], b.target);
      }
    }, REVEAL_BIRTHS);
    await page.waitForTimeout(150);
    const submit =
      (await page.$('[data-act="submit"]')) || (await page.$('.btn--primary.btn--block'));
    if (submit) await submit.click();
    // 결과 뷰 스왑(v5 §B) 대기 + 콘텐츠 팩 로드 안정화.
    await page.waitForSelector('.result-view:not([hidden])', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1200);
  }

  // 1) 실캡처(430px · 풀페이지).
  const pngPath = join(outDir, 'current.png');
  await page.screenshot({ path: pngPath, fullPage: true });

  // 2) 콘텐츠 인벤토리 추출(실제 섹션 순서·실제 카피 = 렌더된 t() 값).
  const inventory = await page.evaluate(() => {
    const root = document.getElementById('app');
    if (!root) return { title: '', sections: [], ctas: [] };
    const txt = (el) => (el && el.textContent ? el.textContent.trim().replace(/\s+/g, ' ') : '');
    const title = txt(root.querySelector('h1'));
    // 섹션 = 헤딩/섹션 라벨(순서대로). ★컴프 바인드 모듈(dating.js·friend.js 등)은 인라인 스타일
    //   마크업이라 기존 .today-card__section-label 류에 안 걸린다 → h1~h3 를 포함해 실제 순서를 잡는다.
    const sections = Array.from(
      root.querySelectorAll('h1, h2, h3, .today-card__section-label, .signal-lead')
    )
      .filter((el) => el.offsetParent !== null) // 숨김 제외(뷰 스왑된 진입 폼 제목 등이 섞이지 않게)
      .map(txt)
      .filter(Boolean)
      .slice(0, 40);
    // CTA = 보이는 버튼 라벨(컴프 모듈은 [data-act] 인라인 버튼 → class 셀렉터로는 0건).
    const ctas = Array.from(root.querySelectorAll('button, [role="button"], a.btn--block'))
      .filter((el) => el.offsetParent !== null) // 숨김(ctaBox 초기 hidden 등) 제외
      .map(txt)
      .filter(Boolean)
      .slice(0, 16);
    // COMP-PENDING(신축 보칙 3) — 정식 컴프 편입 대기 블록(임시 배치). 이 핸드오프의 핵심 요청 대상.
    const compPending = Array.from(root.querySelectorAll('[data-comp-pending]')).map((el) => ({
      id: el.getAttribute('data-comp-pending'),
      heading: txt(el.querySelector('h1, h2, h3')),
    }));
    // 무드(상황) — mood-header/result-view data-situation.
    const moodEl = root.querySelector('[data-situation]');
    const situation = moodEl ? moodEl.getAttribute('data-situation') : '';
    return { title, sections, ctas, situation, compPending };
  });

  // 3) brief.md 스켈레톤 생성(§A 표준 루프 1단계 · 실섹션·실카피·금지사항).
  const brief = renderBrief(screen, inventory);
  await writeFile(join(outDir, 'brief.md'), brief, 'utf8');

  console.log(`✓ 핸드오프 생성 완료 → ${outDir}`);
  console.log(`  - current.png (430px 풀페이지)`);
  console.log(`  - brief.md (실섹션 ${inventory.sections.length}개 · CTA ${inventory.ctas.length}개 인벤토리)`);
  await ctx.close();
} catch (e) {
  console.error('✖ 핸드오프 실패:', e && e.message ? e.message : String(e));
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}

/**
 * COMP-PENDING 블록 고지 — 정식 컴프 편입 대기(임시 배치) 블록이 이 화면에 있으면 brief 최상단에
 * 명시해 디자인 요청의 초점을 고정한다(.Lumi_doc/design-requests.md 신축 로그와 짝).
 */
function compPendingBlock(inv) {
  const cp = (inv && inv.compPending) || [];
  if (!cp.length) return '';
  const rows = cp.map((c) => `  - \`${c.id}\` — **${c.heading || '(제목 없음)'}**`).join('\n');
  return `
## ★ COMP-PENDING — 이 화면의 디자인 요청 초점
아래 블록은 **정식 컴프 편입 대기** 상태로, 현재는 모듈 뒤에 **임시 배치**돼 있다(\`data-comp-pending\`).
${rows}

> **요청**: 이 블록들을 컴프 안의 제자리로 배치해 주세요. 상세 = \`.Lumi_doc/design-requests.md\` 신축 로그.
`;
}

/** brief.md 본문 — 실제 섹션 순서·카피 + 편집 요구 슬롯 + 금지 사항(토큰·색역할·불변). */
function renderBrief(screen, inv) {
  const list = (arr) => (arr.length ? arr.map((s, i) => `${i + 1}. ${s}`).join('\n') : '_(없음)_');
  const chips = (arr) => (arr.length ? arr.map((s) => `\`${s}\``).join(' · ') : '_(없음)_');
  return `# 핸드오프 brief — \`#/${screen}\`

> 자동 생성: \`node tools/handoff.mjs '${screen}'${REVEAL ? ' --reveal' : ''}\` · 첨부용(클로드 디자인) — 마스터 프롬프트 + current.png + 이 문서.
> 시드 프로필(예시 데이터): 생일 ${SEED.birth} · 이름 "${SEED.name}" · 뷰포트 430px.

## 화면 정체
- 라우트: \`#/${screen}\`
- 상태: **${REVEAL ? '결과 화면(진입 폼 제출 후 · v5 §B 뷰 스왑)' : '진입 화면(폼)'}**
- 무드(상황): \`${inv.situation || '(없음/직접진입)'}\`  ← 헤더/배경 색 역할(§9 공간 전용)
- 제목(실 t() 값): **${inv.title || '(제목 없음)'}**
${compPendingBlock(inv)}

## 실제 섹션 순서 (렌더된 DOM 인벤토리 — 이 순서를 유지)
${list(inv.sections)}

## 실제 CTA (버튼 라벨 — 이 문구를 유지)
${chips(inv.ctas)}

## 수정 요구 (이 화면에서 바꾸고 싶은 것 — 작성)
- [ ] _(예: 히어로 여백·리듬·아바타 크기·카드 그리드…)_
- [ ]

## 데이터 예시 (시안에 넣을 더미)
- 나 = "${SEED.name}"(${SEED.birth}) · 상대 = "지훈"(1995-08-15) 등 실명 아님

## ★ 금지 사항 (반드시 준수 — 리브랜딩 3대 가드)
- **토큰 SSOT**: 색은 \`public/assets/tokens.css\` 변수만. 인라인 hex 0. comp 색이 토큰에 없으면 매핑 보고 후 진행.
- **색 역할 분리(§9)**: band 3색 = 데이터/차트 전용 · situation 5색 = 배경/무드 전용 · mascot = 일러스트 전용(혼용 = 반려).
- **표시 계층만**: 엔진·시드·\`lumi:*\` localStorage 키·GA4 이벤트명·기존 CSS 클래스 접두 무변경.
- **시각화 전속(가드레일)**: 소개팅=5축 정렬막대 · 오늘=오행 도넛 · 모임=좌석맵 · People=스파크라인 · 친목=성향 카드. 같은 시각화 3곳 금지.
- **행동 종결**: 모든 결과 화면은 행동 제안(복사 버튼)으로 끝남.

## 산출물 반영 경로 (§A 표준 루프 3~4단계)
1. 클로드 디자인 산출물(HTML/PNG) → \`.Lumi_doc/design-handoff/${safeName(screen)}/comp.*\` 저장.
2. comp 읽고 구현 → 같은 앵글 재캡처(\`node tools/handoff.mjs '${screen}'\`) → comp 와 나란히 검수.
`;
}
