/**
 * DW-2R R1 W3 C3 + C5-b — **오늘 1d 리드 블록 실렌더 검증**(430px).
 *
 * ★원자료(재현성 비교 대상) = **stdout 의 JSON 블록**(각 시나리오의 DOM 추출값).
 *   PNG 는 픽셀 바이트를 비교하지 않는다 — 폰트 래스터라이즈가 환경마다 다르다.
 *   캡처는 **산출 개수·치수**만 비교 대상이고, 판정은 위 JSON 이 한다(규칙: CLAUDE.md 실행 규칙 2).
 *
 * ★고정한 상태 변수 6종(안 고정하면 "N회 동일"이 창 밖에서 깨진다):
 *   ① 날짜/TZ/locale  `tools/harness-clock.mjs`(2026-08-05 · Asia/Seoul · ko-KR)
 *   ② `lumi:anonId`    시드 고정(`getSelfPerson()` 이 person id 로 써서 궁합 시드에 진입한다)
 *   ③ 목 API `randomUUID` `LUMI_MOCK_DETERMINISTIC=1`
 *   ④ 방 id            같은 서버 프로세스 반복에서 증가 — 1d 는 방을 만들지 않지만 같은 서버를 쓰므로 함께 고정
 *   ⑤ **생시 유무**(§1-2 의 여섯 번째 변수) — 시나리오로 **명시 분기**한다
 *   ⑥ 저장된 사람      시드에 넣지 않는다(0명 고정 · "오늘 만나면 좋을 사람"이 흔들리지 않게)
 *
 * ★이 하네스가 **안 보는 것**: 색의 시각적 대비 · 폰트 렌더 · 컴프와의 픽셀 차이(사람이 캡처로 본다) ·
 *   vi 로케일(조사 경로는 ko 전용).
 *
 *   node tools/verify-w3-lead.mjs [--repeat=3]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { fixedContextOptions, fixClock, clockBanner, FIXED_DATE } from './harness-clock.mjs';
/* ★`0323` §3 1 (나) — W3 리드는 v1 1d 결과다. `#/today?s=bored` 가 v2 오늘 면이면 **던진다**. */
import { expectShell } from './_today-shell-guard.mjs';
// ★정본에서 수입한다 — 이 표를 손으로 적으면 정본이 움직일 때 조용히 거짓이 된다(`0080 §2ⓑ`).
import { LEAD_REASON } from '../web/reasonSource.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const OUT = join(ROOT, '_workspace');
const PORT = 5231;
const BASE = `http://127.0.0.1:${PORT}`;
const REPEAT = Number((process.argv.find((a) => a.startsWith('--repeat=')) || '--repeat=3').split('=')[1]);

/** 시나리오 — 생일은 `FIXED_DATE` 에서 **원하는 리드 엔진이 나오도록** 미리 계산해 박았다(난수 0). */
const SCENARIOS = [
  // 1985-02-04 = FIXED_DATE 에서 사주 리드(무규칙일)이고, situation='bored' salt 에서 생시 有 픽이
  //   정확히 **조건 셀**("시각까지 알면…")로 떨어지는 생일이다(격자 스캔으로 골랐다 · 난수 0).
  { id: 'saju-nohour', birth: '1985-02-04', hour: null, why: '사주 리드(무규칙일) · 생시 **없음** → identity 5풀 · 조건 셀 미노출' },
  { id: 'saju-hour', birth: '1985-02-04', hour: '13', why: '같은 사람·같은 날 · 생시 **있음** → 6풀 · 조건 셀 노출' },
  { id: 'starsign', birth: '1990-03-03', hour: null, why: '별자리 리드 → 접미 "가 먼저"' },
  { id: 'element', birth: '1988-01-15', hour: null, why: '오행 리드 → 접미 "이 먼저"' },
];

const seedFor = (s) => {
  const seed = {
    'lumi:anonId': 'anon_fixed_harness',
    'lumi:selfBirth': s.birth,
    'lumi:selfName': '예시',
    'lumi:selfGender': 'male',
    'lumi:ageConfirmed': '1',
  };
  if (s.hour != null) seed['lumi:selfBirthHour'] = s.hour;
  return seed;
};

const dev = spawn(process.execPath, [join(ROOT, 'tools', 'dev-server.mjs'), '--port', String(PORT)], {
  env: { ...process.env, LUMI_MOCK_DETERMINISTIC: '1' },
  cwd: ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((r) => dev.stdout.on('data', (b) => String(b).includes(String(PORT)) && r()));

/** 결과 화면에서 리드 블록을 **DOM 순서 그대로** 추출한다. */
const EXTRACT = () => {
  const root = document.querySelector('[data-subject="self"]');
  if (!root) return { error: 'no-root' };
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
  const badge = root.querySelector('.lead-badge-row .lead-badge');
  const suffix = root.querySelector('.lead-badge-row .lead-badge-suffix');
  const reason = root.querySelector('.lead-reason');
  const h1 = root.querySelector('h1[data-anchor="hero"]');
  const body = h1 && h1.nextElementSibling && !h1.nextElementSibling.querySelector('span')
    ? h1.nextElementSibling
    : null;
  const pool = root.querySelector('.lead-pool');
  const chips = pool ? [...pool.querySelectorAll('.lead-badge')] : [];
  // 문서 순서 인덱스 — "①②③④" 를 문자열 비교가 아니라 **DOM 순서**로 잰다.
  const all = [...root.querySelectorAll('*')];
  const idx = (el) => (el ? all.indexOf(el) : -1);
  const scoreRow = h1 ? h1.parentElement.querySelector('div[style*="baseline"]') : null;
  const donut = root.querySelector('div[style*="conic-gradient"]');
  return {
    badgeEngine: badge ? badge.getAttribute('data-engine') : null,
    badgeLabel: txt(badge),
    badgeEmphasis: badge ? badge.getAttribute('data-emphasis') : null,
    badgeSuffix: txt(suffix),
    reasonLine: txt(reason),
    hero: txt(h1),
    body: txt(body),
    poolCaption: txt(pool ? pool.querySelector('.lead-pool__caption') : null),
    poolChips: chips.map((c) => `${c.getAttribute('data-engine')}:${c.textContent.trim()}`),
    poolEmphasisCount: chips.filter((c) => c.getAttribute('data-emphasis')).length,
    order: {
      badge: idx(badge && badge.parentElement),
      reason: idx(reason),
      hero: idx(h1),
      body: idx(body),
      score: idx(scoreRow),
      pool: idx(pool),
      donut: idx(donut),
    },
    // `--element-*` 가 배지/풀에 새지 않았는지 실렌더 computed 로 확인(양방향 금지의 화면 판).
    badgeColor: badge ? getComputedStyle(badge).color : null,
    badgeBg: badge ? getComputedStyle(badge).backgroundColor : null,
    // C3-3 배선의 **화면 판** — 상단 배지가 가리키는 엔진과 하단 "왜?" 접기의 data-source 가
    //   같은 축인가(LEAD_REASON: saju→hour · starsign→zodiac · numerology·element 는 동명).
    //   그리고 solo 변형이 실제로 열렸는가(2인 서술 "두 사람"이 솔로 화면에 0회).
    whySource: (() => { const f = document.querySelector('details.why-fold'); return f ? f.dataset.source : null; })(),
    whyText: (() => {
      const f = document.querySelector('details.why-fold');
      if (!f) return null;
      f.open = true;
      return f.textContent.replace(/\s+/g, ' ').trim();
    })(),
  };
};

/**
 * §1 — **어절 중간 줄바꿈**을 기계로 잰다.
 *
 * "사람이 캡처를 봐야 안다"고 넘기면 다음 회차에 또 놓친다. 라인박스는 잴 수 있다:
 * 텍스트 노드의 각 문자에 `Range` 를 걸어 `getClientRects().top` 이 바뀌는 지점 = **줄 시작 인덱스**.
 * 그 앞 문자가 공백이 아니면 **낱말 한가운데서 끊긴 것**이다.
 *
 * 안 세는 것(오탐 차단 — 좁힌 범위를 적는다): ① 노드 첫 문자(= `<br>`·블록 경계라 의도된 줄바꿈)
 * ② 한글이 한 글자도 없는 노드(라틴·숫자는 원래 공백에서만 끊긴다)
 * ③ 공백이 아예 없는 문자열(URL·이름 조합 — 쪼갤 수밖에 없는 예외)
 * ④ **경계 한쪽이 구두점인 분리**(`의료/·법률` · `저장소/(local` · `LEGAL-/REVIEW`) —
 *    UAX-14 가 허용하는 정상 줄바꿈이라 결함이 아니다. 신고된 결함은 **한글 음절끼리** 갈라진 것이다.
 * 반환은 위반 목록 그대로(개수만 주면 무엇이 걸렸는지 안 보인다).
 */
const LINEBREAK_AUDIT = () => {
  const root = document.querySelector('[data-subject="self"]') || document.body;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const HAN = (c) => /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(c);
  const hits = [];
  let n;
  while ((n = walker.nextNode())) {
    const s = n.nodeValue;
    if (!/[가-힣]/.test(s)) continue;      // ②
    if (!/\s/.test(s)) continue;           // ③
    const r = document.createRange();
    let prevTop = null;
    for (let i = 0; i < s.length; i += 1) {
      if (/\s/.test(s[i])) continue;
      r.setStart(n, i);
      r.setEnd(n, i + 1);
      const rect = r.getClientRects()[0];
      if (!rect) continue;
      const top = Math.round(rect.top);
      if (prevTop !== null && top > prevTop) {
        // 새 줄의 첫 글자 = i. 앞뒤가 **둘 다 한글 음절**이면 어절이 잘린 것.
        if (i > 0 && !/\s/.test(s[i - 1]) && HAN(s[i - 1]) && HAN(s[i])) {   // ①(i>0) ④
          hits.push({
            where: (n.parentElement && n.parentElement.tagName.toLowerCase()) || '?',
            broke: `${s.slice(Math.max(0, i - 6), i)} / ${s.slice(i, i + 6)}`,
          });
        }
      }
      if (prevTop === null || top > prevTop) prevTop = top;
    }
  }
  return hits;
};

/**
 * §5 — 풀페이지 캡처에서 **고정 크롬이 본문을 가리는** 문제.
 *
 * Chromium 의 `fullPage` 캡처는 `position:fixed` 요소를 **뷰포트 좌표 그대로** 굽는다 →
 * 하단 탭바가 페이지 중간(`오행 밸런스` 카드 한가운데)에 박혀 5행 중 2~3행을 덮었다.
 * Kenny 는 그 캡처로 판정 6건을 냈고 **덮인 자리는 판정하지 못했다**(상위 조항 ①).
 *
 * ★택한 방식 = **`visibility:hidden` 으로 고정 요소만 끄고 한 장으로 캡처**.
 *   · `position:static` 으로 되돌리면 요소가 **흐름에 끼어들어** 페이지 높이·본문 위치가 바뀐다 →
 *     사람이 보는 레이아웃이 실제와 달라진다. fixed 는 애초에 흐름 밖이라
 *     `visibility` 만 끄면 **레이아웃은 바이트 그대로**고 페인트만 사라진다(최소 개입).
 *   · 뷰포트 분할 캡처는 이어붙이는 순간 경계에서 다시 크롬이 찍히고, 스티칭 오차가
 *     "잘린 글자"를 만들어 §1 판정(어절 잘림)을 오염시킨다. 그래서 안 쓴다.
 *   · 대신 **무엇을 껐는지 목록으로 찍는다**(탭바는 상시 크롬이라 캡처에서 사라진 게 결함이 아님을 명시).
 *
 * ★기계 판정: 끄기 전 가시 fixed 요소 수 = before, 끈 뒤 = after.
 *   after 가 0 이어야 `가림 없음`. 0 이 아니면 그 수를 그대로 출력한다(조용히 통과 금지).
 */
const HIDE_FIXED = () => {
  const vis = () =>
    [...document.querySelectorAll('body *')].filter((el) => {
      const cs = getComputedStyle(el);
      if (cs.position !== 'fixed') return false;
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  const before = vis();
  const list = before.map((el) => {
    const r = el.getBoundingClientRect();
    return `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.trim().split(/\s+/).join('.')}` : ''} ${Math.round(r.width)}x${Math.round(r.height)}`;
  });
  for (const el of before) el.style.visibility = 'hidden';
  return { before: before.length, after: vis().length, list };
};

async function runOnce(browser, scenario, shot) {
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((s) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
  }, seedFor(scenario));
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console:${m.text()}`));
  await page.goto(`${BASE}/public/index.html#/today?s=bored`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForTimeout(600);
  await expectShell(page, 'v1', `verify-w3-lead ${scenario}`);
  const submit = page.locator('[data-act="submit"]');
  if (await submit.count()) await submit.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForSelector('[data-subject="self"] h1[data-anchor="hero"]', { timeout: 15000 });
  await page.waitForTimeout(500);
  const data = await page.evaluate(EXTRACT);
  // ★ 원자료(`data`) 와 **분리**해서 담는다 — 라인박스는 폰트 래스터에 의존하는 측정값이라
  //   재현성 비교(N회 동일)에 섞으면 판정과 측정이 뭉개진다(실행 규칙 1).
  const wordBreaks = await page.evaluate(LINEBREAK_AUDIT);
  let shotSize = null;
  let occl = null;
  if (shot) {
    // ★ 순서 고정: 원자료(EXTRACT) 를 먼저 뽑고 → 고정 크롬을 끈 뒤 → 캡처.
    //   숨김은 `visibility` 만 건드리므로 위 원자료에도, 페이지 높이에도 영향이 없다.
    occl = await page.evaluate(HIDE_FIXED);
    const p = join(OUT, `w3-${scenario.id}.png`);
    await page.screenshot({ path: p, fullPage: true });
    shotSize = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, h: document.documentElement.scrollHeight }));
  }
  await ctx.close();
  return { data, errors, shotSize, occl, wordBreaks };
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
console.log(`${clockBanner()} · 생시 유무 = 시나리오 축(6번째 상태 변수)`);
console.log(`반복 ${REPEAT}회 · 뷰포트 430x932 · 관측 창 = 같은 날(${FIXED_DATE})·같은 프로세스\n`);

let fail = 0;
const runs = [];
for (let r = 0; r < REPEAT; r += 1) {
  const one = {};
  for (const s of SCENARIOS) one[s.id] = await runOnce(browser, s, r === 0);
  runs.push(one);
}
await browser.close();
dev.kill();

for (const s of SCENARIOS) {
  const raws = runs.map((r) => JSON.stringify(r[s.id].data));
  const same = raws.every((x) => x === raws[0]);
  const errs = runs.flatMap((r) => r[s.id].errors);
  const d = runs[0][s.id].data;
  if (!same) fail += 1;
  if (errs.length) fail += 1;
  console.log(`── ${s.id}  (${s.why})`);
  console.log(`   원자료 ${REPEAT}회 ${same ? '동일 ✓' : '**상이 ✗**'} · pageerror ${errs.length}`);
  console.log(`   배지   [${d.badgeEngine}] "${d.badgeLabel}" + "${d.badgeSuffix}"  (emphasis=${d.badgeEmphasis} · color ${d.badgeColor} / bg ${d.badgeBg})`);
  console.log(`   이유   ${d.reasonLine}`);
  console.log(`   히어로 ${d.hero}`);
  console.log(`   본문   ${d.body}`);
  console.log(`   풀     ${d.poolChips.length}칩 [${d.poolChips.join(' · ')}] · 강조 ${d.poolEmphasisCount} · 캡션 "${d.poolCaption}"`);
  const o = d.order;
  const ordered = o.badge < o.reason && o.reason < o.hero && o.hero < o.body && o.body < o.score && o.score < o.pool && o.pool < o.donut;
  if (!ordered) fail += 1;
  console.log(`   DOM순서 배지 ${o.badge} < 이유 ${o.reason} < h1 ${o.hero} < 본문 ${o.body} < 점수 ${o.score} < 풀 ${o.pool} < 도넛 ${o.donut}  → ${ordered ? '컴프 13d 일치 ✓' : '**어긋남 ✗**'}`);
  /* ★★**사본이었다**(2026-08-23 · 지시 0080 조건 1). 이 자리에 `LEAD_REASON` 과 **같은 표**를
   *   손으로 적어 뒀는데, 정본(`web/reasonSource.js`)의 주석은 **「복사 금지 — 두 곳에 두면 드리프트한다」**
   *   라고 **명시**하고 있었다. ★**금지를 적어 둔 것만으로는 안 막힌다** — 기계가 막아야 한다.
   *   ⚠️ 미등재 엔진은 `undefined` 로 두고 터지게 한다(정본의 규약 그대로 · 폴백 금지). */
  const wantSource = LEAD_REASON[d.badgeEngine];
  const srcOk = d.whySource === wantSource;
  const pairLeak = /두 사람|서로를|상대/.test(d.whyText || '');
  if (!srcOk) fail += 1;
  if (pairLeak) fail += 1;
  console.log(`   왜?접기 data-source=${d.whySource} (기대 ${wantSource}) ${srcOk ? '✓' : '**✗**'} · 2인 서술 유입 ${pairLeak ? '**있음 ✗**' : '0 ✓'}`);
  console.log(`   왜?본문 ${d.whyText}`);
  if (!same) for (const [i, raw] of raws.entries()) console.log(`     run${i + 1} ${raw}`);
  if (errs.length) for (const e of errs) console.log(`     ERROR ${e}`);
  // §1 — 어절 중간 줄바꿈(전 회차 합산: 한 회차만 보면 흔들리는 걸 못 본다).
  const wb = runs.flatMap((r) => r[s.id].wordBreaks || []);
  if (wb.length) fail += 1;
  console.log(`   어절   ${REPEAT}회 합산 어절 중간 줄바꿈 ${wb.length}건 ${wb.length ? '**✗**' : '✓'}${wb.length ? ` → ${wb.slice(0, 6).map((h) => `<${h.where}> "${h.broke}"`).join(' · ')}` : ''}`);
  console.log(`   캡처   _workspace/w3-${s.id}.png  ${runs[0][s.id].shotSize ? `${runs[0][s.id].shotSize.w}x${runs[0][s.id].shotSize.h}` : '-'}`);
  // §5 — 캡처가 판정할 수 있는 범위를 캡처 자체가 선언한다.
  const oc = runs[0][s.id].occl;
  if (!oc) {
    console.log('   가림   판정불가(이 회차는 캡처 안 함)');
  } else {
    if (oc.after !== 0) fail += 1;
    console.log(`   가림   캡처 직전 가시 fixed ${oc.before}개 → 숨김 → 잔여 ${oc.after}개  → **${oc.after === 0 ? '가려진 영역 없음' : '가려진 영역 있음'}**`);
    console.log(`          숨긴 고정 크롬: ${oc.list.length ? oc.list.join(' · ') : '(없음)'}  ← 상시 크롬이라 캡처 부재는 결함 아님`);
  }
  console.log('');
}

// 교차 판정 — 같은 사람·같은 날에서 **생시 유무만** 바꿨을 때 이유 줄이 갈리는가(§1-2 기계 확인).
const a = runs[0]['saju-nohour'].data;
const b = runs[0]['saju-hour'].data;
const hourOk = a.hero === b.hero && a.badgeEngine === b.badgeEngine && a.reasonLine !== b.reasonLine;
if (!hourOk) fail += 1;
console.log('── §1-2 교차: 생시 유무만 다른 두 상태');
console.log(`   배지 동일 ${a.badgeEngine === b.badgeEngine} · 히어로 동일 ${a.hero === b.hero} · 이유 줄 상이 ${a.reasonLine !== b.reasonLine} → ${hourOk ? 'PASS' : '**FAIL**'}`);
console.log(`   없음: ${a.reasonLine}`);
console.log(`   있음: ${b.reasonLine}`);

// ★ `일회성검증` 은 한계를 **출력에** 적는다(`tools/check-inventory.mjs BLINDSPOT_PLACE`) —
//   헤더는 안 읽히고 출력은 보고서에 복사되기 때문이다.
console.log('\n⚠️ 이 하네스가 **안 보는 것**:');
console.log('   · 픽셀·폰트·컴프와의 시각 차이 — PNG 는 비교 대상이 아니다(개수·치수만).');
console.log('   · 줄바꿈은 **어절 잘림 여부만** 잰다(위 "어절" 행). 몇 줄로 떨어지는지·리듬이 예쁜지·');
console.log('     고아 단어(마지막 줄 1어절)는 안 잰다 — 그건 사람이 캡처를 봐야 한다.');
console.log('   · 캡처는 고정 크롬(탭바 등)을 끈 상태다(위 "가림" 행) — 크롬 자체의 배치는 이 PNG 로 판정 못 한다.');
console.log('   · numerology 리드 — 고정 날짜에서 위 4 생일이 numerology 를 안 낸다. 4엔진 전수는');
console.log('     `web/leadBlock.test.js` T2(12 births × 365일) 가 본다. **여기서는 3엔진만 봤다.**');
console.log('   · vi 로케일 · 다크 모드 · Context 칩 선택 후 재계산 화면(칩 경로는 유닛만).');
console.log('   · 관측 창 = **같은 날 · 같은 서버 프로세스**. 날짜를 바꾸면 문장이 바뀐다(고정값은 위 배너).');

writeFileSync(join(OUT, 'w3-lead-raw.json'), JSON.stringify(runs, null, 2));
console.log(`\n원자료 전량 → _workspace/w3-lead-raw.json`);
console.log(`${fail ? `**${fail} FAIL**` : '0 FAIL'}`);
process.exit(fail ? 1 : 0);
