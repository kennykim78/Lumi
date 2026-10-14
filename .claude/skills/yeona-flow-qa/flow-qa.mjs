#!/usr/bin/env node
/**
 * yeona-flow-qa — 전환·피드백 기계 순회 (design.md §10 / lumi-feedback-layer-spec §C-2)
 *
 * ① 정적 grep: alert()/confirm()/window.prompt() = 0 (PWA deferred.prompt() 제외) + 에러 문구 복구 CTA 후보.
 * ② 전환 매트릭스(Playwright): 라우트 × {정상·리로드·뒤로} — 막다른 길·스크롤 위치·상태 누수.
 * ③ 피드백 존재성: 안전 버튼 탭 → 1초 내 시각 변화(무반응 탭 0).
 * ④ 시트/다이얼로그 규율: 열림 시 스크롤 잠금·포커스 트랩·백버튼=닫기.
 * 산출: _workspace/flow-qa-report.md. exit 비0 = 위반.
 *
 * 로컬 정적서버 내장(백엔드 0·시드로 온보딩 우회). --base <url> 로 배포 대상. 엔진·시드·퍼널 무접촉(검사만).
 *
 * ⚠️ **이 검사가 원리적으로 못 보는 것:** 정적 grep + **등재된 라우트 × 상태 매트릭스**만 돈다.
 *   매트릭스에 없는 셀(빈 상태·에러 fetch·뒤로가기·더블탭·폼 보존)은 **순회 대상이 아니다**.
 *   주어 격자는 모듈이 `data-subject` 를 **선언한 것만** 본다(미선언 모듈은 텍스트 마커 폴백).
 */
/**
 * ★원자료(재현성 비교 대상): **_workspace/flow-qa-report.md** — stdout 은 73B 요약뿐이라 원자료가 아니다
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
import { readFile, mkdir, writeFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from '../../../tools/harness-clock.mjs';
const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..'));
const PORT = 4199;
const VIEWPORT = { width: 430, height: 932 };
const argBase = (() => { const i = process.argv.indexOf('--base'); return i !== -1 ? process.argv[i + 1] : null; })();
const JSON_OUT = process.argv.includes('--json');
const SEED = { birth: '1993-05-21', name: '민수', ageConfirmed: '1' };
// R6b: '#/report'(구매 리포트 아카이브 · 컴프 6h) 추가 — 시드에 구매 이력이 없으므로
//   이 순회는 **이력 0 폴백**(안내 + 홈 링크) 경로를 검사한다(막다른 길 0 확인).
// ★0154: '#/board'(케미 보드 · 컴프 3d) 추가 — 보드가 **화면이 됐다**(대기실 아래 덧붙이기 → 라우트).
//   ⚠️이 순회의 시드에는 **진행 중인 방이 없다** ⇒ 검사하는 것은 **방 없음 폴백**(안내 + 파티 입구 링크)이고,
//   보드 본체는 `round-walk` 가 판을 끝까지 걸으며 본다. ★**두 자가 다른 것을 본다 — 여기 적어 둔다.**
// ★0275 ■2: '#/v2/today'(걸음 B · 컴프 4a·4b~4d) 추가 — **문 뒤 라우트**라 진입 링크가 0 이다.
//   ⇒ 사용자가 못 밟는다고 **안 쓸어도 되는 것은 아니다**(URL 로 닿고, 다음 회차에 `#/today` 가 된다).
const ROUTES = ['#/', '#/today', '#/couple', '#/people', '#/ritual', '#/settings', '#/curious', '#/report', '#/board', '#/v2', '#/v2/today', '#/v2/couple', '#/v2/curious', '#/v2/report', '#/v2/board'];
const NATIVE_DIALOG = /(?<![.\w])(?:window\.)?(?:alert|confirm|prompt)\s*\(/;
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
// 0356 T5ⓐ→T5ⓑ — 관측 창을 출력에 적는다. 안 적으면 「flow 0 = 공유 걸음도 봤다」로 읽힌다.
// 창 = 진입 직후 표면 + 깊은 걸음 둘(deepWalk): 오늘 걸음 ④(`#/today` · `#/v2/today`) · 궁합 ⓒ(`#/v2/couple`) 에서 공유 버튼(data-subject="meta")까지 **도달**한다.
// ⚠️도달만 한다 — 공유 버튼은 **누르지 않는다**(실제 내려받기 방지). SAFE_TAP 에서 「공유」를 뺐고, 깊은 걸음 컨텍스트는 download 이벤트를 세어 1 이상이면 BLOCK 이다.
// ⚠️못 보는 것: 공유 카드 이미지 본문 · 공유 시트 · 걸음 ①~③ 중간 화면의 주어(deepWalk 는 도달 판정 + 닿은 화면의 주어만 본다).
export const OBSERVATION_WINDOW = '관측 창: 진입 직후 + 오늘 걸음 ④ · 궁합 ⓒ(공유 버튼까지 도달 · 탭은 안 함) · 공유 탭 제외';
const SAFE_TAP = /복사|저장|보기|확인|시작|더 보기|열기/;
const UNSAFE_TAP = /삭제|나가기|초기화|재설정|로그아웃|delete|remove/;

// ── 주어 격자(Subject Grid) 기계 판정 — 안 A(결정론·WARN) ──────────────────
// SSOT: .Lumi_doc/lumi-ux-realign-v1.md §A + §A-2. 한 표면 = 주어 1개.
// 바인드 모듈 최상위(또는 처분된 관계 요약 행)에 data-subject="self|pair|target|group|meta|link"
// 1회 부여 → sweep 중 실제 location.hash 의 베이스 라우트로 허용집합 대조. 미매핑 라우트는
// 판정 보류(오탐 회피). link = "요약+링크"(관계 본문 아님)라 모든 라우트에서 허용.
// ★ WARN 등급: subject-mismatch 는 exit 코드를 올리지 않는다(BLOCKING 금지 · 첫 도입 보수).
const SUBJECT_GRID = {
  '#/': ['meta', 'link'], // 홈 2a = 라우터/전체 요약
  '#/today': ['self', 'meta', 'link'], // 오늘 1d(self) + 회사 3b(self·?s=work) · meta = v2 오늘 ④ 공유 버튼(0356 T5ⓑ)
  '#/couple': ['pair', 'link'], // 3a 친목 · 3c 소개팅 (유일한 관계 본문 표면)
  '#/curious': ['target', 'link'], // 6f 그 사람의 오늘(2인칭 관찰)
  '#/people': ['meta', 'link'], // 4c 명부 · 4d 상세
  '#/party': ['group', 'link'], // 3d 모임 대기실
  '#/board': ['group', 'link'], // ★0154: 3d 모임 보드(대기실에서 갈라져 나온 화면) — 주어는 여럿(모임)
  '#/history': ['group', 'link'], // 지난 모임(3d 시간축 연장)
  '#/settings': ['meta', 'link'],
  '#/report': ['pair', 'link'],
  '#/share': ['meta', 'link'],
  // ★0284 §3: 문 하나(`#/v2`) — 면들로 가는 **길잡이**라 주어가 없다(meta).
  //   ⚠️두 마디 등재가 **이긴다**(아래 `full`) — 그래서 `#/v2/today` 는 제 줄로 1인칭이다.
  '#/v2': ['meta', 'link'],
  // ★0275 ■2: 걸음 B — 오늘 면 걸음 ①·② 라 주어는 `#/today` 와 같은 **1인칭**이다.
  '#/v2/today': ['self', 'meta', 'link'], // meta = 걸음 ④ 공유 버튼(web/screens/v2-share-button.js · 0356 T5ⓑ)
  // ★0282 §3: 문 뒤 궁합 뼈대 — 주어는 `#/couple` 과 같은 **둘**이다.
  //   ⚠️문 하나(`#/v2`)에 면이 여럿이라 **두 마디까지** 보고 고른다(아래 `full`) — 안 그러면
  //   `#/v2` 한 줄이 self·pair 를 **둘 다 허용**해서 어느 면이 어긋나도 안 운다(자가 무뎌진다).
  '#/v2/couple': ['pair', 'meta', 'link'], // meta = ⓒ 공유 버튼(0356 T5ⓑ)
  // ★0282 §3: 문 뒤 「그 사람」 뼈대 — 주어는 `#/curious` 와 같은 **2인칭 관찰**이다.
  '#/v2/curious': ['target', 'link'],
  // ★0282 §3: 문 뒤 리포트 뼈대 — **혼자 보는** 리포트라 1인칭이다(궁합 리포트는 `{r_relation}` 이 서는 다른 판).
  '#/v2/report': ['self', 'link'],
  // ★0282 §3: 문 뒤 보드 뼈대 — 주어는 '#/board' 와 같은 **여럿**(모임)이다.
  '#/v2/board': ['group', 'link'],
};
const WARN_KINDS = new Set(['subject-mismatch']); // exit 코드 미반영(정보성 회귀 넷)
const subjectSeen = new Set(); // (route|subject) 중복 위반 억제
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

const violations = []; // {kind, where, detail, prescription}
const rows = [];       // matrix rows

// ---------- ① static scan ----------
async function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of await readdir(dir)) {
    if (['node_modules', '.git', 'dist'].includes(e)) continue;
    const p = join(dir, e); const st = await stat(p);
    if (st.isDirectory()) await walk(p, acc);
    else if (/\.jsx?$/.test(e)) acc.push(p);
  }
  return acc;
}
async function staticScan() {
  const files = await walk(join(ROOT, 'web'));
  let recoveryCandidates = 0;
  for (const f of files) {
    const raw = await readFile(f, 'utf8');
    const rel = normalize(f).replace(/\\/g, '/').replace(/^.*\/(web)\//, '$1/');
    // ★ raw 라인 순회(정확한 라인번호). 주석 전용 라인만 스킵 — stripComments 는 블록주석 줄바꿈을
    //   삭제해 라인번호를 어긋나게 하므로 여기선 쓰지 않는다.
    raw.split(/\r?\n/).forEach((line, i) => {
      const tr = line.trim();
      if (tr.startsWith('//') || tr.startsWith('*') || tr.startsWith('/*')) return;
      if (NATIVE_DIALOG.test(line)) violations.push({
        kind: 'native-dialog', where: `${rel}:${i + 1}`, detail: tr.slice(0, 80),
        prescription: '계층 2/3/4 — toast/bottomSheet/confirmDialog 로 대체(§A 전역금지 1칙)',
      });
    });
    // 복구 CTA 후보(advisory): 에러 문구 렌더가 있는 파일에 retry/돌아가기 키가 전무하면 리뷰 대상.
    if (/error|에러|실패|db_error|room_full/i.test(raw) && !/retry|재시도|돌아가기|goBack|onRetry|재입장/i.test(raw)) recoveryCandidates++;
  }
  return { recoveryCandidates, filesScanned: files.length };
}

// ---------- server ----------
function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = url === '/' ? '/public/index.html' : url;
      const abs = normalize(join(ROOT, rel));
      if (!abs.startsWith(ROOT)) return void res.writeHead(403).end('forbidden');
      const buf = await readFile(abs);
      res.writeHead(200, { 'Content-Type': MIME[abs.slice(abs.lastIndexOf('.')).toLowerCase()] || 'application/octet-stream' });
      res.end(buf);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

// 주어 격자 수집: 실제 location.hash → 베이스 라우트 + 가시 [data-subject] 값 목록. (sweep · deepWalk 공용)
const collectSubjects = (page) => page.evaluate(() => {
  const hash = location.hash || '#/';
  const path = hash.split('?')[0];
  const m = path.match(/^#\/([^/]*)/);
  const base = m && m[1] ? '#/' + m[1] : '#/';
  // 두 마디(`#/v2/couple`) — 문 하나 뒤에 면이 여럿인 자리를 가른다. 없으면 `base` 로 떨어진다.
  const m2 = path.match(/^#\/([^/]+)\/([^/]+)/);
  const full = m2 ? `#/${m2[1]}/${m2[2]}` : base;
  const subs = Array.from(document.querySelectorAll('[data-subject]'))
    .filter((e) => e && e.offsetParent !== null)
    .map((e) => e.getAttribute('data-subject'));
  return { base, full, subs };
});
// Node 측 대조(WARN). 반환 = 이 라우트에서 관찰된 주어 목록(리포트 열용).
const judgeSubjects = (info) => {
  // ★두 마디가 등재돼 있으면 **그것**이 이긴다(좁은 쪽) — 없으면 한 마디로 떨어진다.
  const where = SUBJECT_GRID[info.full] ? info.full : info.base;
  const allowed = SUBJECT_GRID[where];
  for (const s of info.subs) {
    if (allowed && !allowed.includes(s)) {
      const key = `${where}|${s}`;
      if (subjectSeen.has(key)) continue;
      subjectSeen.add(key);
      violations.push({
        kind: 'subject-mismatch', warn: true, where,
        detail: `data-subject="${s}" ∉ [${allowed.join(',')}]`,
        prescription: '§A 주어 격자 위반 — B=이동 / C=삭제 / D=요약+링크로 축소',
      });
    }
  }
  return info.subs;
};

// ---------- ②③④ playwright sweep ----------
async function sweep(base, page) {
  const url = (r) => `${base}/public/index.html${r}`;
  const probe = () => page.evaluate(() => {
    const app = document.getElementById('app');
    const vis = (e) => e && e.offsetParent !== null;
    const actionable = Array.from(document.querySelectorAll('button, a[href], input, [role="button"], summary, select')).filter(vis).length;
    const openLayer = !!document.querySelector('.feedback-sheet, .feedback-dialog, [role="dialog"]');
    return {
      actionable,
      scrollTop: (document.scrollingElement || document.documentElement).scrollTop,
      appLen: app ? app.innerHTML.length : 0,
      openLayer,
      bodyScrollLocked: getComputedStyle(document.body).overflow === 'hidden',
    };
  });

  for (const route of ROUTES) {
    // normal
    await page.goto(url(route), { waitUntil: 'networkidle', timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(1300);
    const n = await probe();
    const deadEnd = n.actionable === 0;
    if (deadEnd) violations.push({ kind: 'dead-end', where: route, detail: 'actionable=0', prescription: '복구 CTA(돌아가기/홈) 추가 — 계층 1/2' });
    if (n.scrollTop > 4) violations.push({ kind: 'scroll-not-top', where: route, detail: `scrollTop=${n.scrollTop}`, prescription: '전환 직후 scrollTo(0,0)' });
    const subA = judgeSubjects(await collectSubjects(page)); // 진입 직후 표면

    // feedback-on-tap: safe primary button → mutation within 1s
    let tapVerdict = 'n/a';
    const btn = await page.evaluate((rx) => {
      const vis = (e) => e && e.offsetParent !== null;
      /* 공유 버튼은 라벨과 무관하게 뺀다(0356 T5ⓑ qa G1 — SAFE_TAP 정규식만으론 라벨이 「저장」 계열로 바뀌면 눌린다). */
      const btns = Array.from(document.querySelectorAll('button, [role="button"], a.btn--block')).filter(vis)
        .filter((b) => !b.closest('[data-role="share"]'));
      const safe = new RegExp(rx.safe), unsafe = new RegExp(rx.unsafe);
      const pick = btns.find((b) => safe.test(b.textContent || '') && !unsafe.test(b.textContent || ''));
      if (!pick) return null;
      pick.setAttribute('data-flowqa-tap', '1');
      return (pick.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    }, { safe: SAFE_TAP.source, unsafe: UNSAFE_TAP.source });
    if (btn) {
      const before = await probe();
      await page.click('[data-flowqa-tap="1"]').catch(() => {});
      await page.waitForTimeout(1000);
      const changed = await page.evaluate(() => {
        const app = document.getElementById('app');
        return { appLen: app ? app.innerHTML.length : 0, layer: !!document.querySelector('.feedback-toast, .feedback-sheet, .feedback-dialog, [role="dialog"], [aria-live]') };
      });
      const reacted = changed.appLen !== before.appLen || changed.layer;
      tapVerdict = reacted ? `ok("${btn}")` : `DEAD("${btn}")`;
      if (!reacted) violations.push({ kind: 'dead-tap', where: `${route} · "${btn}"`, detail: 'no DOM change/feedback within 1s', prescription: '탭 후 계층 2 토스트(복사됐어요 등)' });
      await page.evaluate(() => { const e = document.querySelector('[data-flowqa-tap]'); if (e) e.removeAttribute('data-flowqa-tap'); });
    }

    // 탭으로 결과 뷰가 열렸을 수 있으므로(리빌) 표면 주어 재수집.
    const subB = judgeSubjects(await collectSubjects(page));
    const subjects = [...new Set([...subA, ...subB])];

    // reload state
    await page.reload({ waitUntil: 'networkidle', timeout: 40000 }).catch(() => {});
    await page.waitForTimeout(1000);
    const r = await probe();
    const leak = r.openLayer; // an open sheet/dialog surviving reload = leak
    if (leak) violations.push({ kind: 'state-leak', where: route, detail: 'open layer after reload', prescription: '전환/리로드 시 열린 시트/다이얼로그 정리' });

    rows.push({ route, actionable: n.actionable, deadEnd, scrollTop: n.scrollTop, tap: tapVerdict, reloadActionable: r.actionable, leak, subjects });
  }
}

// ---------- ⑤ 깊은 걸음(0356 T5ⓑ) — 오늘 걸음 ④ · 궁합 ⓒ 까지 걷고 공유 버튼에 **도달**한다(누르지 않는다) ----------
// 걷는 길은 tools/measure/0282-browser-walk.mjs(오늘) · web/v2CoupleReveal.test.js walkToUnderstand(궁합)와 같은 손이다 — 눌러도 되는 것만(다음 · 굴리기 · 뽑기 · 구를 만지기).
// 새 컨텍스트(저장소 비움 + 시드)로 걷는다 — sweep 이 남긴 진행 상태가 걸음을 건너뛰게 하지 않도록.
const DEEP_TARGET_BIRTH = '19850212';
const deepRows = [];   // {surface, route, reached, stop, shareVisible, subjects}
/** ★양성 대조 손잡이(0356 T5ⓑ qa) — `FLOWQA_POSITIVE_SHARE_TAP=1` 이면 오늘 걸음 ④ 에서 공유를 눌러 BLOCK `download` 가 떠야 한다. 기본 끔. */
const POSITIVE_SHARE_TAP = process.env.FLOWQA_POSITIVE_SHARE_TAP === '1';
const downloads = [];  // download 이벤트 원자료 — 1 이상이면 BLOCK(공유 탭 제외가 지켜지는지의 관측)
async function clickWhenVisible(page, sel, ms = 200) {
  const el = page.locator(`${sel}:visible`).first();
  if (!(await el.count())) return false;
  await el.click();
  await page.waitForTimeout(ms);
  return true;
}
async function deepToday(page, base, route) {
  const row = { surface: `오늘 걸음 ④ (${route})`, route, reached: false, stop: null, shareVisible: 0, subjects: [] };
  try {
    await page.goto(`${base}/public/index.html${route}`, { waitUntil: 'domcontentloaded', timeout: 40000 });
    await page.locator('[data-instrument]').first().waitFor({ state: 'attached', timeout: 20000 });
    const seq = ['.v2-step__next', '.v2-step__act', '.v2-step__to3', '.v2-step__draw', '.v2-step__to4']; // to3 는 도구에 따라 없다(보이면 누른다)
    for (const sel of seq) {
      if (await page.locator('.v2-step--4:visible').count()) break;
      const ok = await clickWhenVisible(page, sel);
      if (!ok && sel !== '.v2-step__to3') { row.stop = `${sel} 가 안 보인다`; break; }
    }
    if (!row.stop && !(await page.locator('.v2-step--4:visible').count())) row.stop = '걸음 ④ 가 안 보인다';
    if (!row.stop) {
      row.reached = true;
      row.shareVisible = await page.locator('.v2-step--4 [data-role="share"]:visible').count();
      row.subjects = judgeSubjects(await collectSubjects(page));
      if (POSITIVE_SHARE_TAP && row.shareVisible) {
        /* ★양성 대조(기본 끔) — 공유를 실제로 눌러 download BLOCK 이 이 자에게 보이는지(「download 0 = 안 눌렀다」의 근거). */
        const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
        await page.locator('.v2-step--4 [data-role="share"]:visible').first().click().catch(() => {});
        await dl;
      }
    }
  } catch (e) { row.stop = `던졌다 — ${String(e.message).split('\n')[0].slice(0, 90)}`; }
  return row;
}
async function deepCouple(page, base) {
  const route = '#/v2/couple';
  const row = { surface: '궁합 ⓒ (#/v2/couple)', route, reached: false, stop: null, shareVisible: 0, subjects: [] };
  try {
    await page.goto(`${base}/public/index.html${route}`, { waitUntil: 'domcontentloaded', timeout: 40000 });
    const target = page.locator('#v2c-target');
    await target.waitFor({ state: 'visible', timeout: 20000 });
    await target.click();
    await target.type(DEEP_TARGET_BIRTH, { delay: 5 });
    await page.locator('.v2-skeleton__go').click();
    const none = page.locator('.v2-steps__picker [data-face="none"]').first();
    await none.waitFor({ state: 'visible', timeout: 20000 });
    await none.click();
    await page.locator('.v2-steps__steps > *').first().waitFor({ state: 'attached', timeout: 20000 });
    const understand = '[data-couple-step="understand"]:not([hidden])';
    for (let i = 0; i < 6 && !(await page.locator(understand).count()); i += 1) {
      await clickWhenVisible(page, '.v2-step:not([hidden]):not([data-couple-step="understand"]) .v2-step__act');
      if (!(await clickWhenVisible(page, '.v2-step:not([hidden]) .v2-step__next'))) break;
    }
    if (!(await page.locator(understand).count())) row.stop = '이해 걸음에 못 닿았다';
    else if (!(await clickWhenVisible(page, `${understand} .v2-step__act`, 100))) row.stop = '이해 걸음의 손(구를 만지기)이 안 보인다';
    else {
      await page.locator('[data-couple-step="understand"][data-reveal="done"]').waitFor({ state: 'attached', timeout: 15000 });
      await page.waitForTimeout(100);
      row.reached = true;
      row.shareVisible = await page.locator('[data-role="share"]:visible').count();
      row.subjects = judgeSubjects(await collectSubjects(page));
    }
  } catch (e) { row.stop = `던졌다 — ${String(e.message).split('\n')[0].slice(0, 90)}`; }
  return row;
}
async function deepWalk(browser, base) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT, deviceScaleFactor: 2 }));
  try {
    await fixClock(ctx);
    await ctx.addInitScript((s) => { try { if (localStorage.getItem('lumi:anonId') === 'anon_fixed_harness') return; localStorage.clear(); localStorage.setItem('lumi:anonId', 'anon_fixed_harness'); localStorage.setItem('lumi:selfBirth', s.birth); localStorage.setItem('lumi:selfName', s.name); localStorage.setItem('lumi:ageConfirmed', s.ageConfirmed); } catch {} }, SEED);
    const page = await ctx.newPage();
    page.on('download', (d) => downloads.push(d.suggestedFilename()));
    const perr = [];
    page.on('pageerror', (e) => perr.push(String(e && e.message)));
    deepRows.push(await deepToday(page, base, '#/today'));
    deepRows.push(await deepToday(page, base, '#/v2/today'));
    deepRows.push(await deepCouple(page, base));
    for (const e of perr) violations.push({ kind: 'pageerror', where: '(deepWalk)', detail: e.slice(0, 80), prescription: '런타임 에러 수정' });
  } finally { await ctx.close(); }
}

// ---------- run ----------
const staticRes = await staticScan();
let server = null, base = argBase;
if (!base) { server = await startServer(); base = `http://127.0.0.1:${PORT}`; }
const browser = await chromium.launch();
try {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: VIEWPORT, deviceScaleFactor: 2 }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => { try { localStorage.setItem('lumi:anonId', 'anon_fixed_harness'); localStorage.setItem('lumi:selfBirth', s.birth); localStorage.setItem('lumi:selfName', s.name); localStorage.setItem('lumi:ageConfirmed', s.ageConfirmed); } catch {} }, SEED);
  const page = await ctx.newPage();
  const perr = [];
  page.on('pageerror', (e) => perr.push(String(e && e.message)));
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await sweep(base, page);
  for (const e of perr) violations.push({ kind: 'pageerror', where: '(sweep)', detail: e.slice(0, 80), prescription: '런타임 에러 수정' });
  await ctx.close();
  await deepWalk(browser, base);
  for (const r of deepRows) {
    if (!r.reached || r.shareVisible < 1) violations.push({ kind: 'window-unreached', where: r.surface, detail: `reached=${r.reached} shareVisible=${r.shareVisible}${r.stop ? ` stop=${r.stop}` : ''}`, prescription: '관측 창 문구가 거짓이 된다 — 걸음 ④/ⓒ 도달 경로(선택자·시드)를 고치거나 창 문구를 좁혀라' });
  }
  if (downloads.length) violations.push({ kind: 'download', where: '(deepWalk)', detail: `download 이벤트 ${downloads.length}건: ${downloads.join(',')}`, prescription: '공유 버튼을 눌렀다 — SAFE_TAP 에서 공유 제외 확인' });
} catch (e) { violations.push({ kind: 'harness', where: '(run)', detail: String(e && e.message), prescription: '하네스/타깃 확인' }); }
finally { await browser.close(); if (server) server.close(); }

// ---------- report ----------
const md = [];
md.push('# flow-qa-report — yeona 전환·피드백 순회', '');
md.push(`> 생성: yeona-flow-qa · 대상: ${base} · 뷰포트 430px · 시드(생일 ${SEED.birth}).`, '');
const subjectMismatch = violations.filter((v) => v.kind === 'subject-mismatch');
md.push('## ① 정적 스캔');
md.push(`- 네이티브 다이얼로그(alert/confirm/window.prompt) 위반: **${violations.filter((v) => v.kind === 'native-dialog').length}건** (web/ ${staticRes.filesScanned} 파일)`);
md.push(`- 복구 CTA 부재 후보(advisory·수동 확인): ${staticRes.recoveryCandidates} 파일`, '');
md.push('## ② 전환 매트릭스 (라우트 × {정상·탭·리로드})');
md.push('| route | actionable | 막다른길 | scrollTop | 피드백-탭 | reload actionable | 상태누수 | 주어(격자) |');
md.push('|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  const subj = Array.isArray(r.subjects) && r.subjects.length ? r.subjects.join('/') : '—';
  md.push(`| ${r.route} | ${r.actionable} | ${r.deadEnd ? '⛔' : '✓'} | ${r.scrollTop} | ${r.tap} | ${r.reloadActionable} | ${r.leak ? '⛔' : '✓'} | ${subj} |`);
}
md.push('', `> ${OBSERVATION_WINDOW}`, '', `> 커버리지: 순회 ${ROUTES.length} 라우트 × {정상·탭·리로드}. **미순회(다음 회전): 빈 상태·에러(fetch 차단)·뒤로가기·더블탭·폼보존·시트/다이얼로그 포커스트랩** — 대상 컴포넌트 배선 후 확장.`, '');
md.push('', '### 깊은 걸음 (0356 T5ⓑ · 공유 버튼 도달 · 탭 안 함)', '| 표면 | 도달 | 공유 버튼(가시) | 주어 | 멈춘 자리 |', '|---|---|---|---|---|');
for (const r of deepRows) md.push(`| ${r.surface} | ${r.reached ? '✓' : '⛔'} | ${r.shareVisible} | ${r.subjects.length ? r.subjects.join('/') : '—'} | ${r.stop || '—'} |`);
md.push('', `- download 이벤트(전 순회): **${downloads.length}건**`, '');
md.push('## ③ 주어 격자 판정 (안 A · WARN · SSOT §A/§A-2)');
md.push(`- 주어 불일치(subject-mismatch): **${subjectMismatch.length}건** (WARN — exit 코드 미반영)`);
md.push(`- 라우트별 허용표: ${Object.entries(SUBJECT_GRID).map(([k, v]) => `\`${k}\`=[${v.join('/')}]`).join(' · ')}`);
md.push('- 매핑 라우트에서 관찰된 \`[data-subject]\` 가 허용집합 밖이면 위반. 처분된 V1(오늘 1d)·3b(회사) 관계 요약 행은 \`link\`(본문 아님)로 표기.', '');
md.push('## ④ 위반 목록 (A 정책 처방)');
if (!violations.length) md.push('_위반 0._');
else { md.push('| # | 등급 | 유형 | 위치 | 상세 | 처방(계층) |', '|---|---|---|---|---|---|'); violations.forEach((v, i) => md.push(`| ${i + 1} | ${v.warn ? 'WARN' : 'BLOCK'} | ${v.kind} | \`${v.where}\` | ${v.detail} | ${v.prescription} |`)); }
md.push('');

const outDir = join(ROOT, '_workspace');
await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, 'flow-qa-report.md'), md.join('\n'), 'utf8');

// ★ subject-mismatch = WARN → exit 코드 미반영(BLOCKING 금지). 블로킹 위반만 게이트를 깬다.
const blocking = violations.filter((v) => !WARN_KINDS.has(v.kind));
const warnings = violations.filter((v) => WARN_KINDS.has(v.kind));
if (JSON_OUT) console.log(JSON.stringify({ observationWindow: OBSERVATION_WINDOW, violations, blocking, warnings, rows, deepRows, downloads, staticRes }, null, 2));
else {
  console.log(`flow-qa: ${blocking.length} blocking · ${warnings.length} warn · report → _workspace/flow-qa-report.md`);
  console.log(`  ${OBSERVATION_WINDOW}`);
  console.log(`  깊은 걸음 도달 ${deepRows.filter((r) => r.reached && r.shareVisible >= 1).length}/${deepRows.length} · download ${downloads.length}건`);
  for (const v of blocking) console.log(`  [${v.kind}] ${v.where} — ${v.detail}`);
  for (const v of warnings) console.log(`  [WARN ${v.kind}] ${v.where} — ${v.detail}`);
}
process.exit(blocking.length ? 1 : 0);
