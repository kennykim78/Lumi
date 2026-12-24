import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import { FILE_BASE, launchFileBrowser } from '../tools/measure/0451-browser-files.mjs';
import { afterCoupleCopy, beforeCoupleCopy } from '../tools/measure/0451-couple-copy-expectations.mjs';
import { afterW6Copy } from '../tools/measure/0451-w6-copy.mjs';
import { afterCopy21 } from '../tools/measure/0456-copy21-copy.mjs';
/**
 * 궁합 면 ③ 관계 고르기 — **판 꼴** 잠금 — ★판정 `0334 §2-7` (A) · §3 B3 · `0433 §3-2` 단계 3(F2R) · `0434 §3-1~§3-2`(F2R2 · 갈음은 칸 단위).
 *   ★★**갈음은 칸 단위다**(정본 갈래 ① · 0434): 반입본 7e 는 브리프가 고치라 한 칸(차례 · 캡션색 · 시작 · 사이)만 정본이고, 그 밖 칸(질문 · 줄 · 링크 · 캡션 나머지)의 정본은
 *   갈음 전 판 = **라이브 v2 7e ③**(430)이 그대로다. 어느 칸이 어느 판인지는 이 파일이 안 정한다 — **도구에게 묻는다**(`canonCellSource`) · 반입본 경로 · 판 하드코딩 0.
 *     · 목록 안 칸 = 반입본 7e ↔ 코드, 폭 390 · 360 같은 폭끼리(F1 차례 · F2 값).
 *     · 목록 밖 칸 = 라이브 v2 7e ③(430) ↔ 코드 430 — 라이브 판이 그 칸을 인라인으로 **직접 적은** 값(`margin:6px 0 0` 등)과 잰다.
 *   ★옛 F2 예외 28 → **0**: 28 칸은 코드 결함도 판 결함도 아니라 **반입본이 그리지 않은 칸**이다(0434 §3-2 — 파일 공용 리셋 `h1{line-height:34px}` · `body{font:15px/1.6}` · `margin:0` 과
 *   네이티브 라디오 UA 마진이 그리지 않은 칸에 값을 만들었다). 그 칸은 목록 밖이라 **비교 대상 밖**이고(예외가 아니다 · 값을 못박지 않는다) F2n 이 원인을 분류해 「새 원인」 만 잡는다.
 *
 *   판 ③ = 질문(h1) · 설명 두 줄 · 줄 셋(라디오 점 + 이름 · 친구 · 연인 · 일) · 「걸음 시작」 · 글자 링크 「고르지 않고 볼게요」.
 *
 *   F0 대조군 — 반입본 7e 의 폭 390 프레임(couple-friend-390) · 라이브 7e ③ 430 틀 둘 다 질문 글자(ko `v2steps.faceQuestion`)를 든 틀을 찾았다 · 줄 3 · 링크 · 캡션 · 버튼이 다 있다 ·
 *      판 글자 = ko 키(새 글자 0 · 캡션은 판의 `<br>` 하나 때문에 **공백을 지우고** 비교 — 정규화 1).
 *   F1 ★차례 — 차례 칸의 정본 소스(도구가 판별) 쪽 판 차례 = 코드 고르는 자리의 보이는 자식 차례(질문 → 설명 → 줄 묶음 → 버튼 → 링크 · 반입본이면 390 · 360).
 *   F2 ★값 — 질문 · 줄(고른 것 / 안 고른 것) · 라디오 점 · 링크 · 캡션 · 버튼 · 사이를 **칸마다 정본 소스 쪽 판**을 직접 렌더해 잰 값과 같다(⛔맞는 값은 이 파일에 베끼지 않는다 · 예외 목록 0).
 *   F2n ★비교 대상 밖 칸 — 목록 밖 칸 중 반입본과 값이 갈리는 칸은 전부 「그리지 않은 칸」 원인(공용 리셋 · 상속 · 네이티브 라디오)으로 설명된다 · 설명 못 하는 칸 = 새 원인 = 감독.
 *   F3 ★손 — 줄을 누르면 고르기만 한다(걸음 0 · aria-checked 하나) · 「걸음 시작」 = 고른 면으로 선다(머리 칩 = 고른 면) ·
 *      아무것도 안 고르고 「걸음 시작」 = 고르지 않는 길(머리 칩 0) · 링크 = 바로 고르지 않는 길.
 *   F4 ★저장 불변 — 다섯 길(친구 · 연인 · 일 · 링크 · 안 고르고 시작)의 궁합 액션 레코드(키 · 필드 · picks)가 **서로 같다** ·
 *      면이 든 저장 값 0(면은 저장하지 않는다 · FA 와 같은 규칙) — 시드·카드는 면을 안 본다.
 *   F5 원자료 3 회 동일(시계 · anonId · 생일 고정).
 *   F7 ★소비처 — 이 칸 판별을 쓰는 시험 셋이 반입본 경로를 하드코딩하지 않고 도구에게 묻는다.
 *
 * ★정규화·제외(세고 적는다 — 실행 규칙 5):
 *   정규화 1 — 캡션 글자 공백 제거(판의 html 들여쓰기 공백 · 줄 구조·공백 0 은 F2y 가 따로 든다).
 *   예외 0 — F2 에 값을 못박는 예외 목록이 없다(옛 28 은 비교 대상 밖 칸 · F2n 이 원인 분류로 지킨다).
 *   제외 1 — 판 틀의 머리 줄(‹ 궁합) · 코드 머리는 고르는 자리 밖(공용 머리 · v2CoupleBack 이 든다).
 *   제외 2 — 판의 빈 늘림(`flex:1`) 과 캡션→버튼 사이: 판 틀 min-height 600 에 매달린 값이라 판에서 잴 수 없다.
 *   제외 3 — 폭은 절대값이 아니라 「칸을 꽉 채운다」로 본다(판 `.content` 패딩과 코드 패딩이 달라도 칸 폭을 채우는지만).
 * ⚠️★**이 자가 안 보는 것**: 글꼴 이름(판 = 웹 글꼴 · 코드 = 시스템) · 테두리 굵기 1.5 ↔ 1(이 브라우저는 1.5 를 계산값 1 로
 *   내린다 — v2CoupleReveal 머리 주석 · 색으로만 가른다) · 판의 **네이티브 라디오가 그린 고리·점**(계산값이 말하지 않는다 — 고른 점 색만 accent-color 로 잰다) ·
 *   목록 밖 칸의 **360 값**(라이브 7e 에 360 프레임이 없다 — 목록 밖 칸은 430 하나로만 잰다) · 판의 다른 프레임(couple-direct · 친구 아닌 고름) · vi · 다크 · 포커스 링 ·
 *   「목록 안 칸 이름이 F2 의 칸 경로 접두」 라는 약속(칸 이름 오타는 그 칸이 라이브로 풀려 값이 갈리는 것으로만 드러난다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8')).v2steps;
const RUNS = 3;
const ANON = 'anon_fixed_0334b3';
const SAMPLE = { me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12' };
const FACES = ['friend', 'lover', 'work'];

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2',
};


/**
 * 고르는 자리 한 판 — 반입본 · 라이브 · 코드 **같은 함수**(페이지 안 · 바깥 변수 0).
 *   `comp` = 반입본 7e 의 `couple-friend-<폭>` 프레임 · `live` = 라이브 v2 7e 의 폭 430 틀(질문 글자를 든 틀) · `code` = 보이는 `.v2-steps__picker`. 못 찾으면 `error`.
 */
function pickerInPage({ mode, k }) {
  const round = (v) => Math.round(v * 100) / 100;
  const vis = (el) => !!el && !!el.offsetParent && getComputedStyle(el).display !== 'none';
  const txt = (el) => (el ? el.textContent.trim() : null);
  let frame; let q; let group; let rows; let link; let caption; let button; let order;
  /* 차례 — 틀 자식 중 머리 줄(제외 1) · 빈 늘림(제외 2)을 뺀 것. */
  const compOrder = () => [...frame.children].map((c) => {
    if (c === q) return 'q';
    if (c === group) return 'rows';
    if (c === link) return 'link';
    if (c === caption) return 'caption';
    if (c === button) return 'start';
    if (c.style.flex === '1 1 0%' || c.style.flex === '1') return null;   // 제외 2
    if (c.textContent.includes(k.head)) return null;                          // 제외 1
    return `?${c.tagName}`;
  }).filter(Boolean);
  if (mode === 'comp') {
    const board = document.getElementById(k.board);
    if (!board) return { error: `no ${k.board}` };
    /* 반입본 판 = 프레임(`.screen[data-width]`) 하나당 `.content` 하나 — 폭이 코드 뷰포트와 같고 「친구를 고른」 프레임(`couple-friend-<폭>`). */
    const screens = [...board.querySelectorAll('.screen')].filter((d) => d.getAttribute('data-width') === String(k.width)
      && d.getAttribute('data-capture') === `couple-friend-${k.width}`);
    if (screens.length !== 1) return { error: `${k.board} 폭 ${k.width} 프레임 ${screens.length}` };
    const frames = [...screens[0].querySelectorAll('.content')].filter((d) => [...d.querySelectorAll('h1')].some((h) => h.textContent.trim() === k.q));
    if (frames.length !== 1) return { error: `${k.board} ③ frames ${frames.length}` };
    frame = frames[0];
    q = [...frame.querySelectorAll('h1')].find((h) => h.textContent.trim() === k.q);
    caption = frame.querySelector('.face-note');
    group = frame.querySelector('fieldset.choices');
    rows = group ? [...group.children] : [];
    link = [...frame.children].find((c) => c.tagName === 'BUTTON' && c.textContent.trim() === k.skip) || null;
    button = frame.querySelector('button[data-start]');
    order = compOrder();
  } else if (mode === 'live') {
    const board = document.getElementById(k.board);
    if (!board) return { error: `no ${k.board}` };
    const frames = [...board.querySelectorAll('div')].filter((d) => d.style.width === `${k.width}px`
      && [...d.querySelectorAll('h1')].some((h) => h.textContent.trim() === k.q));
    if (frames.length !== 1) return { error: `${k.board} live ③ frames ${frames.length}` };
    frame = frames[0];
    q = [...frame.querySelectorAll('h1')].find((h) => h.textContent.trim() === k.q);
    group = q.nextElementSibling;
    rows = group ? [...group.children] : [];
    link = [...frame.children].find((c) => c.textContent.trim() === k.skip) || null;
    caption = link ? link.nextElementSibling : null;
    button = frame.querySelector('button');
    order = compOrder();
  } else {
    frame = [...document.querySelectorAll('.v2-steps__picker')].find(vis);
    if (!frame) return { error: 'no visible picker' };
    q = frame.querySelector('.v2-steps__face-q');
    group = frame.querySelector('.v2-steps__faces');
    rows = [...frame.querySelectorAll('.v2-steps__face')];
    link = frame.querySelector('.v2-steps__face-skip');
    caption = frame.querySelector('.v2-steps__face-note');
    button = frame.querySelector('.v2-steps__face-start');
    order = [...frame.children].filter(vis).map((c) => {
      if (c === q) return 'q';
      if (c === group) return 'rows';
      if (c === link) return 'link';
      if (c === caption) return 'caption';
      if (c === button) return 'start';
      if (c.classList.contains('v2-steps__face')) return 'row';   // 줄이 묶음 없이 바로 서면(HEAD 칩 꼴)
      return `?${c.className}`;
    });
  }
  const fcs = getComputedStyle(frame);
  const colW = frame.clientWidth - parseFloat(fcs.paddingLeft) - parseFloat(fcs.paddingRight);
  const R = (el) => el.getBoundingClientRect();
  const fills = (el) => Math.abs(R(el).width - colW) < 0.6;
  const font = (el) => {
    const cs = getComputedStyle(el);
    return { size: cs.fontSize, weight: cs.fontWeight, line: cs.lineHeight, track: cs.letterSpacing, color: cs.color };
  };
  const out = { order, texts: {}, error: null, qInline: q ? q.getAttribute('style') : null };
  // 새 문구의 자연 높이를 독립 복제 요소에서 잰다. 실제 칸이 잘리면 높이 비교가 실패한다.
  if (mode === 'code') {
    const clone = caption.cloneNode(true);
    clone.style.cssText += ';position:fixed;visibility:hidden;height:auto;max-height:none;overflow:visible;-webkit-line-clamp:unset;';
    clone.style.width = R(caption).width + 'px';
    caption.parentElement.appendChild(clone);
    out.captionNaturalHeight = round(R(clone).height);
    clone.remove();
  }
  if (mode !== 'code') {
    /* 판의 점 = 네이티브 라디오인가 · 그 UA 기본 마진 · accent-color(칠한 점 색) — F2n 의 근거(계산값 비교가 못 보는 자리). 라이브 판은 점을 직접 그려 `null`. */
    const inp = rows[0] && rows[0].querySelector('input[type="radio"]');
    const ics = inp ? getComputedStyle(inp) : null;
    out.native = inp ? { margin: ics.margin, accent: ics.accentColor, appearance: ics.appearance, checked: rows.map((r) => !!r.querySelector('input:checked')) } : null;
  }
  if (!q || !group || rows.length !== 3 || !link || !caption || !button) {
    out.error = `${mode}: q ${!!q} group ${!!group} rows ${rows.length} link ${!!link} caption ${!!caption} button ${!!button}`;
    return out;
  }
  out.texts = {
    q: txt(q), rows: rows.map((r) => txt(r)), link: txt(link),
    caption: caption.textContent.replace(/\s+/g, ''),     // 정규화 1
    start: txt(button),
  };
  /* 15f — 캡션의 줄 구조: `<br>` 수 · 글자 마디(줄) · 이은 원문(공백이 끼었는지). */
  out.captionLines = {
    br: caption.querySelectorAll('br').length,
    lines: [...caption.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).filter(Boolean),
    raw: caption.textContent,
  };
  const gap = (a, b) => round(R(b).top - R(a).bottom);
  /* 줄 하나 — 점 = 줄 안 첫 요소 · 이름 = 글자 든 요소. */
  const row = (r) => {
    const cs = getComputedStyle(r);
    const dot = r.firstElementChild;
    const label = [...r.querySelectorAll('*')].find((e) => e.children.length === 0 && e.textContent.trim()) || r;
    const dcs = dot ? getComputedStyle(dot) : null;
    const rr = R(r);
    return {
      h: round(rr.height), minH: cs.minHeight, fills: fills(r), bg: cs.backgroundColor, borderColor: cs.borderTopColor,
      radius: cs.borderTopLeftRadius, padL: round(R(dot || label).left - rr.left - parseFloat(cs.borderLeftWidth)),
      label: font(label),
      dot: dot ? { w: round(R(dot).width), h: round(R(dot).height), border: dcs.borderTopWidth, borderColor: dcs.borderTopColor,
        bg: dcs.backgroundColor, radius: dcs.borderTopLeftRadius, toLabel: round(R(label).left - R(dot).right),
        midY: round((R(dot).top + R(dot).bottom) / 2 - (rr.top + rr.bottom) / 2) } : null,
    };
  };
  const center = (el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const tr = range.getBoundingClientRect();
    return round((tr.left + tr.right) / 2 - (R(el).left + R(el).right) / 2);
  };
  const qcs = getComputedStyle(q);
  const bcs = getComputedStyle(button);
  out.dress = {
    q: { ...font(q), marginTop: qcs.marginTop, fills: fills(q) },
    rowsGap: [gap(rows[0], rows[1]), gap(rows[1], rows[2])],
    rows: rows.map(row),
    link: { ...font(link), h: round(R(link).height), center: center(link), fills: fills(link) },
    caption: { ...font(caption), h: round(R(caption).height), fills: fills(caption) },
    start: { size: bcs.fontSize, weight: bcs.fontWeight, color: bcs.color, bg: bcs.backgroundColor, radius: bcs.borderTopLeftRadius,
      h: round(R(button).height), minH: bcs.minHeight, padTop: bcs.paddingTop, fills: fills(button), borderStyle: bcs.borderTopStyle },
    /* 차례 이름(질문 → 설명 → 선택지 → 시작 → 건너뛰기) — 반입본·코드 같은 쌍을 잰다(라이브 차례에선 뜻이 없다 — 칸 `gaps` 는 반입본 칸이다). */
    gaps: { qToNote: gap(q, caption), noteToRows: gap(caption, group), rowsToStart: gap(group, button), startToLink: gap(button, link) },
  };
  return out;
}

/** 저장소 원자료 — 궁합 액션 레코드 + 면이 든 값(FA 와 같은 꼴). */
function storeInPage() {
  const recs = [];
  const faceHits = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    const v = localStorage.getItem(key);
    if (key.startsWith('lumi:action:couple:')) {
      const o = JSON.parse(v);
      recs.push({ key, fields: Object.keys(o).sort(), picks: o.picks });
    }
    if (/"face"|lover|friend|"work"/.test(v) || /face/.test(key)) faceHits.push(key);
  }
  return { recs: recs.sort((a, b) => (a.key < b.key ? -1 : 1)), faceHits: faceHits.sort() };
}

/* ★비교 판은 **칸마다 도구가 고른다**(`canonCellSource` · 경로·판 하드코딩 0) — 갈음 선언이 (live-Lumi-v2, 7e) 를 처분한 반입 항목의 파일 = 목록 안 칸의 판 ·
   목록 밖 칸의 판 = 갈음 전 라이브 정본. 판 프레임 폭 = 코드 뷰포트 — 목록 안 칸 390 · 360(반입본에 있는 폭) · 목록 밖 칸 430(라이브 7e 에 있는 폭). 같은 폭 프레임이 없으면 시험이 던진다(만들어 맞추지 않는다 — 감독). */
const BOARD_ID = '7e';
const CANON_V2 = 'live-Lumi-v2.dc.html';
const NEW_WIDTHS = [390, 360];
const LIVE_WIDTH = 430;
const CODE_WIDTHS = [390, 360, 430];
const CODE_FACE = Object.freeze({ 390: 'friend', 360: 'friend', 430: 'lover' }); /* 짝 판이 고른 줄: 반입본 = 첫째(친구) · 라이브 = 둘째(연인) */
const { INCOMING_KNOWN, INCOMING_REL, canonCellSource } = await import('../tools/_comp-incoming.mjs');
const DECLARED = INCOMING_KNOWN.filter((k) => (k.canonSupersedes || []).some((x) => x.id === BOARD_ID && x.canon === CANON_V2));
if (DECLARED.length !== 1) throw new Error(`갈음 선언이 (${CANON_V2}, ${BOARD_ID}) 를 처분한 반입 항목이 ${DECLARED.length} 개 — 정확히 1 개여야 한다(감독)`);
const COMP_FILE = DECLARED[0].file;
const NEW_URL = `/${INCOMING_REL}/${COMP_FILE}`;
const LIVE_URL = `/_comp-import/${CANON_V2}`;
/** 칸 경로 → 정본 소스(`{source:'incoming'|'live', file}`) — 도구가 판별한다. */
const SRC = (path) => canonCellSource(BOARD_ID, CANON_V2, path);
const OLD_KO = beforeCoupleCopy('i18n/ko.json', JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'))).v2steps;
// 컴프 탐색은 검증된 이전 글자, 제품 글자 대조는 afterCoupleCopy를 쓴다.
const K = { q: OLD_KO.faceQuestion, skip: OLD_KO.faceSkip, head: OLD_KO.coupleTitle, board: BOARD_ID };

async function codeContext(browser, width) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false, v2CoworkerTalk: false, v2LoverTalk: false }));
  }, { 'lumi:anonId': ANON, 'lumi:ageConfirmed': '1', 'lumi:selfBirth': SAMPLE.me.birth, 'lumi:selfBirthHour': String(SAMPLE.me.hour) });
  return ctx;
}

async function toPicker(page, base) {
  await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
  await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
  await page.locator('#v2c-target').click();
  await page.locator('#v2c-target').type(SAMPLE.target.replace(/-/g, ''), { delay: 5 });
  await page.locator('.v2-skeleton__go').click();
  await page.locator('.v2-steps__picker [data-face="none"]').first().waitFor({ state: 'visible', timeout: 20000 });
}

const stepsCount = (page) => page.evaluate(() => document.querySelectorAll('.v2-steps__steps > *').length);
const headChip = (page) => page.evaluate(() => {
  const c = document.querySelector('.v2-steps__head .v2-step__face-chip');
  return c ? c.getAttribute('data-face') : null;
});
const checked = (page) => page.evaluate(() => [...document.querySelectorAll('.v2-steps__picker [data-face]')]
  .filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.getAttribute('data-face')));

/** 한 길 — `how` = 면 이름(줄 → 걸음 시작) · 'skip'(링크) · 'bare'(안 고르고 걸음 시작). 폭 390. */
async function onePath(browser, base, how) {
  const ctx = await codeContext(browser, 390);
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  const r = { how, errors };
  try {
    await toPicker(page, base);
    if (how === 'skip') {
      await page.locator('.v2-steps__picker [data-face="none"]').first().click();
    } else {
      if (how !== 'bare') {
        await page.locator(`.v2-steps__picker [data-face="${how}"]`).first().click();
        await page.waitForTimeout(80);
        r.afterRowClick = { steps: await stepsCount(page), checked: await checked(page),
          pickerVisible: await page.locator('.v2-steps__picker').isVisible() };
      }
      const start = page.locator('.v2-steps__picker .v2-steps__face-start');
      r.hasStart = (await start.count()) === 1;
      if (r.hasStart) await start.click();
    }
    try { await page.locator('[data-couple-step]').first().waitFor({ state: 'attached', timeout: 8000 }); } catch { /* 안 서면 단언이 운다 */ }
    r.stepsAfter = await stepsCount(page);
    r.headChip = await headChip(page);
    r.store = await page.evaluate(storeInPage);
  } finally {
    await ctx.close();
  }
  return r;
}

async function oneRun(browser, base) {
  const run = { new: {}, live: null, code: {} };
  // RC39 7e-r2가 바꾼 캡션 높이는 새 정본에서 직접 잰다. 나머지 칸의 정본 선택은 유지.
  const rc = await browser.newContext();
  const rp = await rc.newPage();
  await rp.goto(`${base}/tests/fixtures/design/RC39/RC39-couple.dc.html`);
  run.rc39 = await rp.locator('[data-vp="face-none-390"] .fn').evaluate(n => ({
    height: Math.round(n.getBoundingClientRect().height * 100) / 100, text: n.textContent,
  }));
  await rc.close();
  /* 반입본 7e — 한 페이지에서 폭 390 · 360 프레임을 차례로 잰다. */
  const nctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const npage = await nctx.newPage();
  await npage.goto(`${base}${NEW_URL}`, { waitUntil: 'load' });
  await npage.evaluate(() => document.fonts.ready);
  for (const w of NEW_WIDTHS) run.new[w] = await npage.evaluate(pickerInPage, { mode: 'comp', k: { ...K, width: w } });
  await nctx.close();
  /* 라이브 v2 7e ③ — 폭 430 틀. */
  const lctx = await browser.newContext({ viewport: { width: 1600, height: 1200 } });
  const lpage = await lctx.newPage();
  await lpage.goto(`${base}${LIVE_URL}`, { waitUntil: 'load' });
  await lpage.evaluate(() => document.fonts.ready);
  run.live = await lpage.evaluate(pickerInPage, { mode: 'live', k: { ...K, width: LIVE_WIDTH } });
  await lctx.close();

  /* 코드 판 — 판 프레임이 「친구」를 고른 꼴(couple-friend)이라 코드도 「친구」를 고른 뒤 잰다(뷰포트 390 · 360 · 430). */
  run.codeErrors = {};
  for (const w of CODE_WIDTHS) {
    const ctx = await codeContext(browser, w);
    const page = await ctx.newPage();
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
    await toPicker(page, base);
    await page.evaluate(() => document.fonts.ready);
    /* 반입본 프레임(couple-friend)은 첫째(친구)를 고른 꼴 · 라이브 7e ③ 틀은 **둘째(연인)** 를 고른 꼴 — 코드도 같은 줄을 고른 뒤 같은 짝으로 잰다. */
    const face = page.locator(`.v2-steps__picker [data-face="${CODE_FACE[w]}"]`).first();
    await face.click();
    await page.waitForTimeout(80);
    run.code[w] = (await page.locator('.v2-steps__picker').isVisible()) ? await page.evaluate(pickerInPage, { mode: 'code', k: K }) : { error: 'row click left the picker' };
    run.codeErrors[w] = errors;
    await ctx.close();
  }

  run.paths = {};
  for (const how of [...FACES, 'skip', 'bare']) run.paths[how] = await onePath(browser, base, how);
  return run;
}

let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const base = FILE_BASE;
    const browser = await launchFileBrowser();
    try {
      const runs = [];
      for (let i = 0; i < RUNS; i += 1) runs.push(await oneRun(browser, base));
      return runs;
    } finally {
      await browser.close();
      
    }
  })();
  return walked;
}

const flat = (o, p = '') => ((o && typeof o === 'object')
  ? Object.entries(o).flatMap(([k, v]) => flat(v, p ? `${p}.${k}` : k)) : [[p, o]]);
/** 한 측정 → 칸 경로 → 값(`order` 는 차례를 `>` 로 이은 한 칸). */
const flatOf = (m) => new Map(flat({ order: m.order.join('>'), ...m.dress }));
// W3: 문구 길이가 달라지며 Range 중심이 -0.01px/0px로 갈린다.
// 중앙 정렬만 Chromium의 1/64 CSS px 양자화 한 칸을 허용하고, 다른 칸은 정확 대조한다.
const sameMetric = (path, a, b) => a === b || (path === 'link.center'
  && typeof a === 'number' && typeof b === 'number' && Math.abs(a-b) <= 1/64);
test('F8 중앙 정렬 양자화만 허용; 0.02px 및 1px 이동과 다른 칸 차이는 검출', () => {
  assert.equal(sameMetric('link.center', -0.01, 0), true);
  assert.equal(sameMetric('link.center', 0.02, 0), false);
  assert.equal(sameMetric('link.center', 1, 0), false);
  assert.equal(sameMetric('link.h', 0.01, 0), false);
});

/** 정본 소스별 비교 쌍 — 목록 안 칸 = 반입본 390 · 360 ↔ 코드 같은 폭 · 목록 밖 칸 = 라이브 430 ↔ 코드 430. */
const PAIRS = Object.freeze({
  incoming: [['new-390', 'code-390'], ['new-360', 'code-360']],
  live: [['live-430', 'code-430']],
});
function measureAll(r) {
  const maps = { 'new-390': flatOf(r.new[390]), 'new-360': flatOf(r.new[360]), 'live-430': flatOf(r.live),
    'code-390': flatOf(r.code[390]), 'code-360': flatOf(r.code[360]), 'code-430': flatOf(r.code[430]) };
  for (const [c, d] of [...PAIRS.incoming, ...PAIRS.live]) assert.deepEqual([...maps[d].keys()], [...maps[c].keys()], `${c} ↔ ${d} 칸 목록이 다르다(구조가 달라졌다)`);
  const diffs = []; const compared = { incoming: 0, live: 0 }; const outOfScope = [];
  for (const p of maps['code-390'].keys()) {
    if (p === 'caption.h') {
      for (const w of CODE_WIDTHS) assert.equal(maps[`code-${w}`].get(p), r.code[w].captionNaturalHeight, `W2 캡션 자연 높이 ${w}`);
      continue;
    }
    const src = SRC(p).source;
    for (const [c, d] of PAIRS[src]) {
      compared[src] += 1;
      if (!sameMetric(p, maps[c].get(p), maps[d].get(p))) diffs.push(`${p} [${c} ↔ ${d}]: 판 ${maps[c].get(p)} ↔ 코드 ${maps[d].get(p)}`);
    }
    /* 목록 밖 칸이 반입본에서도 코드와 갈리면 = 반입본이 그 칸에 만든 값(그리지 않은 칸) — 비교 대상 밖(F2n 이 원인을 분류한다). */
    if (src === 'live' && !sameMetric(p, maps['new-390'].get(p), maps['code-390'].get(p))) outOfScope.push(p);
  }
  return { maps, diffs, compared, outOfScope, paths: maps['code-390'].size };
}

const OPTS = { skip: SKIP, timeout: 900000 };

test('F0 대조군 — 반입본 7e ③ · 라이브 7e ③ 틀을 찾았다 · 판 글자 = ko 키(새 글자 0)', OPTS, async (t) => {
  const [r] = await walk();
  t.diagnostic(`NEW390 ${JSON.stringify(r.new[390])}`);
  t.diagnostic(`LIVE430 ${JSON.stringify(r.live)}`);
  for (const [name, m, chosen] of [['반입본 390', r.new[390], 0], ['반입본 360', r.new[360], 0], ['라이브 430', r.live, 1]]) {
    assert.equal(m.error, null, `${name} 7e ③ 대조군이 썩었다: ${m.error}`);
    assert.deepEqual(m.texts, {
      q: OLD_KO.faceQuestion, rows: [KO.faceFriend, KO.faceLover, KO.faceWork], link: OLD_KO.faceSkip,
      caption: (OLD_KO.faceNote1 + '오늘 하루는 그대로예요.').replace(/\s+/g, ''), start: OLD_KO.faceStart,
    }, `${name} 글자`);
    /* 판 프레임의 「고른 줄」 — 반입본(couple-friend) = 첫째(친구) · 라이브 7e ③ = 둘째(연인) 하나. 코드도 같은 줄을 고른 판과 잰다(CODE_FACE). */
    const bgs = m.dress.rows.map((x) => x.bg);
    const others = bgs.filter((_, i) => i !== chosen);
    assert.ok(others[0] === others[1] && bgs[chosen] !== others[0], `${name} 판의 고른 줄이 ${chosen + 1}째가 아니다: ${JSON.stringify(bgs)}`);
  }
});

/* ★F1 차례 — 차례 칸의 정본 소스는 **도구가 고른다**: 반입본 RC36-Z 7e(질문 → 설명 두 줄 → 선택지 → 시작 → 건너뛰기)이면 390 · 360 둘 다 코드와 같아야 하고,
   목록에서 차례가 빠져 라이브로 풀리면 라이브 7e ③(질문 → 줄 → 링크 → 캡션 → 시작)과 재므로 코드와 갈려 빨개진다(뮤턴트 대조).
   차례 자체를 다른 시험이 따로 잰다: `web/b5CoupleOrder.test.js`(반입본 텍스트에서 다시 뽑아 360 · 390 실렌더). */
const WANT_ORDER = Object.freeze(['q', 'caption', 'rows', 'start', 'link']);
// RC39에서 개정한 두 글자 칸은 새 정본 잠금(rc39Couple7eR2 C1/C2)이 직접 대조한다.

const rc39Texts = old => ({ ...old, q: afterCoupleCopy('v2steps.faceQuestion', old.q), link: afterCoupleCopy('v2steps.faceSkip', old.link), caption: KO.faceNote1.replace(/\s+/g, ''), start: KO.coupleStart });
test('F1 ★차례 — 차례 칸의 정본 소스 쪽 판 = 코드 = 질문 → 설명 → 선택지 → 시작 → 건너뛰기 · 코드 글자 = 판 글자', OPTS, async (t) => {
  const [r] = await walk();
  t.diagnostic(`CODE390 ${JSON.stringify(r.code[390])}`);
  for (const w of CODE_WIDTHS) assert.equal(r.code[w].error, null, `코드 고르는 자리를 못 쟀다(${w}): ${r.code[w].error}`);
  const o = SRC('order');
  if (o.source === 'incoming') {
    for (const w of NEW_WIDTHS) {
      assert.equal(r.new[w].error, null, `판을 못 쟀다(${w}): ${r.new[w].error}`);
      assert.deepEqual(r.new[w].order, WANT_ORDER, `판 차례가 바뀌었다(${w}) — 판 읽기를 다시(감독)`);
      assert.deepEqual(r.code[w].order, r.new[w].order, `코드 차례 ≠ 판 차례(${w})`);
      assert.deepEqual(r.code[w].texts, rc39Texts(r.new[w].texts));
    }
  } else {
    /* 차례 칸이 반입본 목록에서 빠졌다 = 라이브 7e ③ 이 정본 — 코드가 그 차례를 따라야 한다(안 따르면 이 단언이 운다). */
    assert.deepEqual(r.code[LIVE_WIDTH].order, r.live.order, `차례 칸의 정본이 ${o.file}(라이브)인데 코드 차례 ≠ 라이브 차례`);
    assert.deepEqual(r.code[LIVE_WIDTH].texts, rc39Texts(r.live.texts));
  }
  for (const w of CODE_WIDTHS) assert.deepEqual(r.codeErrors[w], [], `pageerror(${w})`);
});

/* ★F2 값 — 칸마다 정본 소스(도구가 판별) 쪽 판을 **직접 렌더해 잰** 값과 같다. 예외 목록 0 · 값을 베끼지 않는다. 어긋나면 코드 결함인지 판 결함인지 적어 감독에게(지어서 맞추지 않는다). */
test('F2 ★값 — 질문 · 줄 · 라디오 점 · 링크 · 캡션(높이 포함) · 버튼 · 사이 = 칸마다 정본 소스 판을 렌더해 잰 값(반입본 390·360 / 라이브 430 · 예외 0)', OPTS, async (t) => {
  const [r] = await walk();
  for (const w of CODE_WIDTHS) assert.equal(r.code[w].error, null, `코드 고르는 자리를 못 쟀다(${w}): ${r.code[w].error}`);
  for (const w of NEW_WIDTHS) assert.equal(r.new[w].error, null, `반입본을 못 쟀다(${w}): ${r.new[w].error}`);
  assert.equal(r.live.error, null, `라이브를 못 쟀다: ${r.live.error}`);
  const m = measureAll(r);
  assert.deepEqual(m.diffs, [], '정본 소스 판과 다른 칸이 있다 — 코드 결함인지 판 결함인지 적어 감독에게(지어서 맞추지 않는다 · 목록에 칸을 옮겨 초록 만들기 0)');
  assert.ok(m.compared.incoming > 0 && m.compared.live > 0, `한쪽 정본 소스가 0 칸이다: ${JSON.stringify(m.compared)}`);
  t.diagnostic(`VALUES 칸 ${m.paths} 중 반입본 쪽 ${m.compared.incoming / NEW_WIDTHS.length}칸 × ${NEW_WIDTHS.length} 폭 = ${m.compared.incoming} 비교 · 라이브 쪽 ${m.compared.live}칸 × 1 폭 = ${m.compared.live} 비교 · 별도 RC39 캡션 높이 1칸 × ${CODE_WIDTHS.length}폭 비교 · 예외 0 · 반입본이 그리지 않은 칸(비교 대상 밖) ${m.outOfScope.length}`);
});

/* ★F2n — 비교 대상 밖 칸. 근거(`0434 §3-2`): 반입본 7e 는 파일 공용 `<style>`(h1{font-size:26px;line-height:34px} · h1,h2,h3,p,figure{margin:0} · body{font:15px/1.6 …})을 쓰는 10 판 중 하나이고,
   h1 에 인라인이 0 이며 점을 그리지 않고(네이티브 라디오) 줄높이를 안 적었다 — 그래서 **판이 그리지 않은 칸**에 파일 공용 값 · 상속 값 · 브라우저 기본값이 생겼다.
   라이브 v2 7e ③ 은 그 칸을 인라인으로 직접 적었다(`h1 style="margin:6px 0 0;letter-spacing:-0.02em;line-height:1.4"` · `:70`). ⇒ 그 칸의 정본은 갈음 전 라이브 판이다.
   이 시험은 값을 못박지 않고 **원인으로 분류**한다 — 분류에 안 드는 칸이 생기면 「새 원인」 이라 운다(옛 예외 28 은 전부 아래 넷에 든다). */
const OUT_OF_SCOPE_RULE = '목록 밖 칸 = 반입본이 그리지 않은 칸 — 파일 공용 리셋 · 상속 · 네이티브 라디오 UA 값은 판 값이 아니다 · 정본은 갈음 전 라이브 판(0434 §3-1 · §3-2)';
const LEAKS = Object.freeze([
  { name: 'h1 파일 공용 리셋', re: /^q\.(line|track|marginTop)$/,
    proof: (r) => r.new[390].qInline === null && /margin:\s*6px 0 0/.test(r.live.qInline || '') },
  { name: 'body 줄높이 1.6 상속', re: /^(link\.line|rows\.\d\.label\.line)$/,
    proof: (r, p) => {
      const [grp, i] = p.startsWith('link') ? ['link', null] : ['label', Number(p.split('.')[1])];
      const d = grp === 'link' ? r.new[390].dress.link : r.new[390].dress.rows[i].label;
      return Math.abs(parseFloat(d.line) / parseFloat(d.size) - 1.6) < 0.01 && (grp === 'link' ? r.code[390].dress.link.line : r.code[390].dress.rows[i].label.line) === 'normal';
    } },
  { name: '네이티브 라디오 UA 마진', re: /^rows\.\d\.(padL|dot\.toLabel|dot\.midY)$/,
    proof: (r) => !!r.new[390].native && r.new[390].native.appearance === 'auto' },
  { name: '판이 점을 안 그림(네이티브 라디오)', re: /^rows\.\d\.dot\.(border|borderColor|bg|radius)$/,
    proof: (r) => !!r.new[390].native && r.new[390].native.appearance === 'auto' },
]);
test('F2n ★비교 대상 밖 칸 — 반입본이 그리지 않은 칸은 원인(공용 리셋 · 상속 · 네이티브 라디오)으로 설명된다 · 새 원인 0', OPTS, async (t) => {
  const [r] = await walk();
  const m = measureAll(r);
  const byCause = {}; const unexplained = [];
  for (const p of m.outOfScope) {
    const hit = LEAKS.find((l) => l.re.test(p));
    if (!hit) { unexplained.push(`${p}: 설명 없는 값 차이`); continue; }
    if (!hit.proof(r, p)) { unexplained.push(`${p}: 원인 「${hit.name}」 의 증거가 없다`); continue; }
    byCause[hit.name] = (byCause[hit.name] || 0) + 1;
  }
  assert.deepEqual(unexplained, [], `비교 대상 밖 칸 중 새 원인이 있다 — 반입본이 그 칸을 직접 그린 것인지 감독이 정한다(${OUT_OF_SCOPE_RULE})`);
  /* 네이티브 라디오 UA 마진 산수 — 판이 커스텀 점으로 바뀌면 여기서 운다(그 칸이 목록 칸이 돼야 하는지 다시 판단). */
  const n = r.new[390].native;
  assert.ok(n && n.appearance === 'auto', '판의 점이 네이티브 라디오가 아니다 — 점 칸을 목록에 올려야 하는지 다시 판단(감독)');
  assert.deepEqual(n.checked, [true, false, false], '판 프레임의 고른 줄이 첫째(친구)가 아니다');
  assert.equal(r.live.native, null, '라이브 7e ③ 은 점을 직접 그린다(네이티브 라디오 0)');
  const [mt, mr, mb, ml] = n.margin.split(' ').map(parseFloat);
  for (const i of [0, 1, 2]) {
    const cr = r.new[390].dress.rows[i]; const dr = r.code[390].dress.rows[i];
    assert.equal(cr.padL - dr.padL, ml, `줄 ${i + 1} padL 차 ≠ 판 UA 왼쪽 마진 ${ml}`);
    assert.equal(cr.dot.toLabel - dr.dot.toLabel, mr, `줄 ${i + 1} 점→이름 차 ≠ 판 UA 오른쪽 마진 ${mr}`);
    assert.equal(cr.dot.midY - dr.dot.midY, (mt - mb) / 2, `줄 ${i + 1} 점 세로 어긋남 ≠ (위-아래 마진)/2`);
  }
  /* 고른 줄의 점 색 — 계산값 비교가 못 보는 칸의 대용(판 accent-color = 코드 6px 고리 색). */
  assert.equal(n.accent, r.code[390].dress.rows[0].dot.borderColor, '판 accent-color ≠ 코드 고른 점 색');
  t.diagnostic(`${OUT_OF_SCOPE_RULE} · 반입본이 그리지 않은 칸 ${m.outOfScope.length} = ${Object.entries(byCause).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
});

/* ★F2z — 갈음 선언이 7e 를 처분했고(0433 CN) 그 선언이 **칸 목록**을 가졌다(0434 CN2) · 칸 판별이 목록 안 = 반입본 · 밖 = 라이브 · 비교 판은 선언이 고른 반입본.
   (옛 F2z 는 CN 뒤에도 초록이었다: 옛 단언이 `supersedes` 만 보고 `canonSupersedes` 를 못 봤다 — 관측 대상 < 재려는 것.) 칸 목록은 선언에서 읽고 **여기에 베낀 기대 목록**과 같아야 한다 —
   목록이 바뀌면(칸이 빠지거나 `q.line` 같은 칸이 오르면) 이 줄과 F1 · F2 가 같이 운다. */
const LISTED = Object.freeze(['order', 'caption.color', 'start', 'gaps']);
test('F2z ★갈음 선언이 7e 를 칸 단위로 처분했다 · 비교 판 = 선언이 고른 반입본 · 목록 밖 칸은 라이브로 풀린다', async (t) => {
  const { canonIdOverlap, canonDisposition, knownOf } = await import('../tools/_comp-incoming.mjs');
  const k = knownOf(COMP_FILE);
  assert.ok(k && k.boards.includes(BOARD_ID), `반입본 ${COMP_FILE} 에 ${BOARD_ID} 판이 없다(등재 변경)`);
  const disp = canonDisposition([{ req: k.req, boards: k.boards }], [k], ROOT, {}, []);
  assert.deepEqual(disp.problems, [], '갈음 선언 처분에 문제가 있다');
  const rep = disp.replaced.filter((x) => x.id === BOARD_ID);
  assert.deepEqual(rep.map((x) => `${x.req}:${x.id}@${x.tag}`), [`${k.req}:${BOARD_ID}@v2`], '선언이 (live-Lumi-v2, 7e) 쌍을 갈음으로 처분하지 않았다');
  assert.match(rep[0].sha256, /^[0-9a-f]{64}$/, '갈음 선언에 판 구간 sha256 이 없다');
  assert.equal(rep[0].cellInfo.mode, 'cells', '7e 갈음은 칸 단위여야 한다(통째 선언이면 모든 칸이 반입본 — 감독)');
  assert.deepEqual([...rep[0].cellInfo.names].sort(), [...LISTED].sort(), '7e 갈음 칸 목록이 기대와 다르다 — 칸이 빠졌거나 올랐다(감독)');
  /* 같은 id 의 v1 7e 는 **다른 판**(로딩 스켈레톤)이다 — 갈음이 아니라 동명이판으로 처분됐다. */
  assert.deepEqual(disp.sameName.filter((x) => x.id === BOARD_ID).map((x) => x.tag), ['v1'], 'v1 7e 가 동명이판으로 처분되지 않았다');
  /* 라이브 v2 에 7e 는 아직 있다 — 목록 밖 칸의 정본이다(이 시험은 그 판을 430 으로 읽는다). */
  assert.ok(canonIdOverlap([BOARD_ID])[0].in.includes('v2'), '라이브 v2 7e 가 사라졌다 — 목록 밖 칸의 정본이 없다(감독)');
  for (const name of LISTED) assert.deepEqual([SRC(name).source, SRC(name).file], ['incoming', COMP_FILE], `칸 ${name} 의 정본이 반입본이 아니다`);
  for (const name of ['q.line', 'q.track', 'q.marginTop', 'link.line', 'rows.0.padL', 'rows.2.dot.border', 'caption.line', 'caption.h', 'rowsGap.0']) {
    assert.deepEqual([SRC(name).source, SRC(name).file], ['live', CANON_V2], `칸 ${name} 의 정본이 라이브 7e 가 아니다(목록 밖 칸)`);
  }
  assert.ok(NEW_URL.startsWith(`/${INCOMING_REL}/`) && !NEW_URL.includes('live-') && LIVE_URL.includes('live-'), '비교 판 경로 짝이 어긋났다');
  t.diagnostic(`갈음 선언이 7e 를 칸 단위로 처분했다(${k.req} · sha ${rep[0].sha256.slice(0, 12)}… · 칸 ${rep[0].cellInfo.names.length} = ${rep[0].cellInfo.names.join('·')} · 라이브 판에만 남은 글자 ${rep[0].cellInfo.liveOnly}) · 반입본 폭 ${NEW_WIDTHS.join('·')} · 라이브 폭 ${LIVE_WIDTH} · 예외 0`);
});

test('F2y RC39 캡션 한 줄 — 새 판 높이·첫 문장·br 0, 옛 판 두 줄은 역사 대조군', OPTS, async () => {
  const [r] = await walk();
  /* RC39가 캡션 높이·문구를 갈음했다. 줄높이는 그대로, 옛 판 두 줄은 역사 대조군으로 보존. */
  const line = parseFloat(r.live.dress.caption.line);
  assert.equal(parseFloat(r.code[LIVE_WIDTH].dress.caption.line), line);
  assert.ok(Math.abs(r.live.dress.caption.h - 2 * line) < 0.6, `라이브 캡션이 2 줄이 아니다: ${r.live.dress.caption.h}`);
  assert.equal(afterCopy21('v2steps.faceNote1', afterW6Copy('v2steps.faceNote1', afterCoupleCopy('v2steps.faceNote1', r.rc39.text))), KO.faceNote1);
  for (const w of CODE_WIDTHS) assert.equal(r.code[w].dress.caption.h, r.code[w].captionNaturalHeight, `새 문구 전체 높이 ${w}`);
  for (const w of NEW_WIDTHS) assert.ok(Math.abs(r.new[w].dress.caption.h - 2 * parseFloat(r.new[w].dress.caption.line)) < 0.6, `반입본 캡션이 2 줄이 아니다(${w}): ${r.new[w].dress.caption.h}`);
  for (const w of CODE_WIDTHS) {
    assert.equal(r.code[w].captionLines.br, 0, `코드 캡션 br 수(${w})`);
    assert.deepEqual(r.code[w].captionLines.lines, [KO.faceNote1], `코드 캡션 첫 줄(${w})`);
    assert.equal(r.code[w].captionLines.raw, KO.faceNote1);
    assert.ok(r.code[w].dress.caption.h <= 3 * parseFloat(r.code[w].dress.caption.line) + 0.6, `W2 설명 3줄 초과: ${w}`);
  }
  for (const m of [r.live, r.new[390], r.new[360]]) {
    assert.equal(m.captionLines.br, 1, '판 캡션 `<br>` 수');
    assert.deepEqual(m.captionLines.lines, [OLD_KO.faceNote1, '오늘 하루는 그대로예요.'], '옛 판 대조군 변조');
  }
});

test('F6 RC39 첫 설명 보존(ko·vi) · faceNote2/옛 faceNote 삭제', () => {
  const VI = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8'))).v2steps;
  assert.equal(KO.faceNote1, afterCopy21('v2steps.faceNote1', afterW6Copy('v2steps.faceNote1', afterCoupleCopy('v2steps.faceNote1', '고른 관계에 따라 첫 질문이 달라져요.'))));
  assert.equal(VI.faceNote1, '[VI-TODO] Câu hỏi đầu đổi theo quan hệ đã chọn.');
  assert.ok(!('faceNote2' in KO) && !('faceNote2' in VI));
  assert.ok(!('faceNote' in KO) && !('faceNote' in VI), '옛 키 faceNote 가 남아 있다');
});

test('F3 ★손 — 줄 = 고르기만 · 걸음 시작 = 고른 면 · 안 고르고 시작 = 고르지 않는 길 · 링크 = 바로', OPTS, async () => {
  const [r] = await walk();
  for (const face of FACES) {
    const p = r.paths[face];
    assert.deepEqual(p.errors, [], `${face}: pageerror`);
    assert.deepEqual(p.afterRowClick, { steps: 0, checked: [face], pickerVisible: true }, `${face}: 줄을 누르면 고르기만 해야 한다`);
    assert.ok(p.hasStart, `${face}: 「걸음 시작」 버튼이 없다`);
    assert.ok(p.stepsAfter > 0, `${face}: 걸음 시작 뒤 걸음이 안 섰다`);
    assert.equal(p.headChip, face, `${face}: 머리 칩이 고른 면이 아니다`);
  }
  assert.ok(r.paths.bare.hasStart && r.paths.bare.stepsAfter > 0, '안 고르고 걸음 시작 — 걸음이 안 섰다(막다른 길)');
  assert.equal(r.paths.bare.headChip, null, '안 고르고 시작 = 고르지 않는 길(칩 0)');
  assert.ok(r.paths.skip.stepsAfter > 0, '링크 — 걸음이 안 섰다');
  assert.equal(r.paths.skip.headChip, null, '링크 = 고르지 않는 길(칩 0)');
});

test('F4 ★저장 불변 — 다섯 길의 궁합 액션 레코드가 같다 · 면이 든 저장 값 0', OPTS, async (t) => {
  const [r] = await walk();
  const ref = r.paths.skip.store;
  t.diagnostic(`STORE skip ${JSON.stringify(ref)}`);
  assert.equal(ref.recs.length, 1, '링크 길에 궁합 액션 레코드가 하나가 아니다');
  assert.ok(Array.isArray(ref.recs[0].picks?.cards) && ref.recs[0].picks.cards.length === 2, 'picks 두 장이 아니다');
  for (const how of [...FACES, 'bare']) assert.deepEqual(r.paths[how].store, ref, `${how}: 저장이 링크 길과 다르다`);
  for (const how of [...FACES, 'skip', 'bare']) assert.deepEqual(r.paths[how].store.faceHits, [], `${how}: 면이 저장됐다`);
});

test('F5 원자료 3 회 동일', OPTS, async () => {
  const runs = await walk();
  assert.equal(runs.length, RUNS);
  for (let i = 1; i < runs.length; i += 1) assert.deepEqual(runs[i], runs[0], `회차 ${i + 1} 원자료가 1 회차와 다르다`);
});

/* ★F7 소비처 — 칸 판별(`canonCellSource`)을 쓰는 시험 셋이 반입본 경로를 **하드코딩하지 않고** 도구에게 묻는다(0434 §3-3 경로 하드코딩 1 제거).
   ⚠️글자 스캔이다(하는 줄 vs 말하는 줄 구별 0): 파일 어디에도(주석 포함) 반입본 파일 이름 글자가 없고 도구 함수 이름이 있는지만 본다 — 반입본 이름을 쓰고 싶은 주석은 「반입본 7e」 로 적는다. */
test('F7 ★소비처 — 7e·4a 칸 정본을 읽는 시험 셋(FacePicker · b5CoupleOrder · v2CompGlyphs)은 반입본 경로를 하드코딩하지 않고 canonCellSource 로 묻는다', () => {
  const files = ['web/v2CoupleFacePicker.test.js', 'web/b5CoupleOrder.test.js', 'web/v2CompGlyphs.test.js'];
  for (const f of files) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    assert.ok(src.includes('canonCellSource'), `${f}: 칸 판별(canonCellSource)을 안 쓴다`);
    assert.ok(!src.includes(COMP_FILE) && !src.includes(COMP_FILE.replace(/\.dc\.html$/, '')), `${f}: 반입본 파일 이름을 하드코딩한다(${COMP_FILE})`);
  }
});
