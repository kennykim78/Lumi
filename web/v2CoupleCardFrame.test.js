/**
 * 궁합 걸음 ②③ **카드 틀** 잠금 — ★판정 `0328 §15-1` 3 · 컴프 `12a`(RC20-H r2 · 5b 이어 판) · 07장 §1-b.
 *
 *   F1 두 틀이 선다 — 왼쪽 = 나 · 오른쪽 = 상대(7e #3 순서 · DOM 차례와 화면 x 둘 다) · 라벨 = 「나」 · 부르는 이름.
 *   F2 ★카드가 **주는 쪽 틀**에 선다 — ② 긴장 = 상대 틀 · ③ 흐름 = 나 틀 · 받는 쪽 = 빈 틀(카드 이름 0).
 *   F3 ★화살표 = 카드 틀 → 받는 틀 — ② ← · ③ →(글자와 화면 x 둘 다).
 *   F4 ★뮤테이션 — ②③ 틀을 맞바꾼 사본(화면 모듈 한 줄)을 같은 하네스로 돌리면 **F2·F3 이 운다**.
 *
 * ★대조군은 코드를 안 거친다(상수 ⑩):
 *   · 주는 쪽 = **자리 글자**에서 읽는다 — 팩 `step.position-cardName.*` 가 「그 사람이 나에게」 / 「내가 그 사람에게」
 *     (07장 §1-b · `0248` 나 = A). 글자 머리가 둘 중 하나가 아니면 **던진다**(모르면 터진다).
 *   · 그리고 판정서 `0328 §15-1 3` 의 표(② = 상대 · ③ = 나)와 **둘이 같은지** 먼저 단언한다(두 출처가 어긋나면 대조군이 썩은 것).
 *   · 화살표 방향 = 두 틀의 **화면 x** 로 다시 계산한다(글자 ←/→ 와 둘 다).
 * ⚠️★**이 자가 안 보는 것**: 픽셀·색(캡처 `_workspace/0328/frame/` 을 사람이 본다) · 뜻 줄(`{cardMeaning}` = §15-1 4 ·
 *   이 파일 M*) · 진행 막대·두 짝 라벨(§5-B 2 몫) · 「받는 자리 · 카드 없음」 글자(컴프 글자인데 i18n 키가 없다 —
 *   새 글자 0 이라 **빈 틀만** 섰다 · 보고에 올림) · vi.
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { POSITION_KEYS } from './v2StepKeys.js';
import { judgePair } from '../engine/judge.js';
import { deckOrder, pairDeckId } from '../engine/tarot2/spread.js';
import { cardTexts } from './screens/v2-couple-steps.js';
import { fontsInPage, parseUnicodeRange, fontCoverageProblems, openPlatformFontProbe, platformFontsFor, platformFontProblems } from './v2FontProbe.js';
/* 0394 SS — 상대 칸 선택 칸(부르는 이름 · 태어난 시)이 접힌 두 행으로 선다(판 RC29-S 20a ⓐ) · 행을 눌러 편 뒤 채운다. */
const OPEN_FOLD = () => { for (const r of [...document.querySelectorAll('[data-act="optRow"]')]) r.click(); if (document.activeElement) document.activeElement.blur(); };   // 편 칸이 가져간 포커스를 놓는다(앞 판 = 처음 포커스 0)

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const SCREEN_REL = '/web/screens/v2-couple-steps.js';
const SCREEN_SRC = readFileSync(join(ROOT, SCREEN_REL), 'utf8');
const TAROT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const WHEN = '2026-08-05';                               // 하네스 시계(tools/harness-clock FIXED_DATE)

/** 표본 — 네 걸음이 다 서는 판(v2CoupleNull base 와 같은 판 · 하네스 시계 2026-08-05). */
const BASE = Object.freeze({ me: { birth: '1990-05-17', hour: 10 }, target: '1985-02-12', name: '민지' });
/** 걸음 → 카드 자리(08장 PAIR_POSITIONS) — 화면 상수를 안 빌린다. */
const POS_OF = Object.freeze({ tension: 'aToB', flow: 'bToA' });

/** ★주는 쪽 = 자리 글자 머리(07장 §1-b). 모르는 머리면 던진다. */
export function giverOfPosition(text) {
  if (/^(그 사람이|상대가) /.test(text)) return 'them';   // 0451 W2 확정 문구: 「그 사람이 나에게」→「상대가 나에게」
  if (/^내가 /.test(text)) return 'me';
  throw new Error(`자리 글자 머리를 모른다: 「${text}」`);
}
/** 판정서 `0328 §15-1 3` 표 — ② = 상대 틀 · ③ = 나 틀. */
const ORDER_TABLE = Object.freeze({ tension: 'them', flow: 'me' });

test('F0 ★대조군 두 출처가 같다 — 자리 글자(07장 §1-b) == 판정서 표(§15-1 3)', () => {
  for (const [step, pos] of Object.entries(POS_OF)) {
    const text = PACK[POSITION_KEYS[pos]];
    assert.equal(typeof text, 'string', `팩에 ${POSITION_KEYS[pos]} 가 없다`);
    assert.equal(giverOfPosition(text), ORDER_TABLE[step], `${step}: 자리 글자 「${text}」 ↔ 판정서 표`);
  }
  assert.throws(() => giverOfPosition('A→B'), /모른다/);
});

/* ── 실렌더 ─────────────────────────────────────────────────────────── */
let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
};
/** @param {Record<string,string>} overrides 경로 → 대신 줄 본문(뮤테이션 사본 · 디스크 무접촉) */
function serve(overrides = {}) {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    if (Object.hasOwn(overrides, path)) {
      res.writeHead(200, { 'content-type': MIME['.js'] });
      res.end(overrides[path]);
      return;
    }
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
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

/*
 * ★2026-10-01(`0329 §3` B3) — `fontsInPage` · `parseUnicodeRange` · 커버리지 판정 몸은
 * **`./v2FontProbe.js` 로 옮겼다**(이 파일 전체를 `import` 하면 아래 모든 `test(...)`(실브라우저
 * 3 회 포함)가 **그대로 돈다** — `node:test` 는 CLI `--test` 없이도 즉시 실행된다(실측).
 * `0329 §3` B3 의 전 셀 측정 도구(`tools/measure/` 아래 신규 · 파일명은 `silent-read` 오탐을
 * 피하려 글자로 안 적는다)가 전 셀 352 개에 **같은 방법**을 써야 해서 시험 파일 자체는 못
 * 불러온다 ⇒ 순수 몸만 공유 모듈로 빼고 **여기서 불러 쓴다**(재구현 0).
 * 이 파일 안의 `fontProblems(f, snap)` **서명·동작·순서는 그대로**다 — 커버리지 판정은
 * `fontCoverageProblems` 위임, 스냅숏 자기검증(`expectedProbeTexts`)은 여기 그대로 남는다
 * (이 스냅숏 모양은 이 파일 전용이라 공유 모듈이 몰라도 된다).
 */

/** ★그려진 글꼴을 묻는 클래스 — `fontsInPage` 의 선택자와 같은 여섯(화살표는 의사 요소라 노드로 못 집는다 · 빠진다).
 *  ⛔손으로 맞춘 사본이다 — 어긋나면 노드 수 ≠ 탐침 수로 운다(FP 시험이 그 어긋남을 든다). */
export const PLATFORM_CLASSES = Object.freeze(['v2-step__position', 'v2-step__pair-label', 'v2-step__card', 'v2-step__upright', 'v2-step__reversed', 'v2-step__mean']);

/** 걸음 원자료가 말하는 **잰 글자** — 탐침(페이지)과 따로, 스냅숏 필드 + i18n 에서 다시 세운다. */
function expectedProbeTexts(snap) {
  const holder = snap.sides.find((s) => s.holds);
  const pill = snap.pill === 'v2-step__reversed' ? KO.v2steps.reversed : KO.tarot.upright;
  return [
    ['v2-step__position', snap.position], ...snap.sides.map((s) => ['v2-step__pair-label', s.label]),
    ['v2-step__card', holder && holder.cardName], [snap.pill, pill],
    ['v2-step__mean', snap.mean && snap.mean.text], ['v2-step__pair-arrow', snap.arrow && snap.arrow.text],
  ];
}

/**
 * ★글꼴 판정 — 원자료만(`fontsInPage` 결과 + 같은 걸음 스냅숏). 문제 목록 + 원자료에 넣을 결정론 요약.
 * 커버리지(글자마다 덮는 면이 loaded 인가)는 `fontCoverageProblems`(`./v2FontProbe.js`)가 재고,
 * 이 함수는 그 위에 **이 파일 전용** 스냅숏 자기검증(잰 글자 집합 · 잰 글자 수)만 얹는다.
 * @param {{family:string, probes:object[], faces:object[]}} f
 * @param {object|null} snap 카드 걸음이면 스냅숏(잰 글자 수 대조) · 아니면 null(덮개만 본다)
 */
export function fontProblems(f, snap) {
  const { problems: p, glyphs, summary } = fontCoverageProblems(f);
  if (snap) {
    const want = expectedProbeTexts(snap);
    const key = (xs) => xs.map(([c, t]) => `${c}=${t}`).sort().join(' | ');
    const got = f.probes.map((x) => [x.cls, x.text]);
    if (key(got) !== key(want)) p.push(`${snap.step}: 잰 글자 ${key(got)} ≠ 원자료 ${key(want)}`);
    const wantGlyphs = want.reduce((n, [, t]) => n + [...(t || '')].length, 0);
    if (!(glyphs > 0) || glyphs !== wantGlyphs) p.push(`${snap.step}: 잰 글자 수 ${glyphs} ≠ 원자료 ${wantGlyphs}`);
  }
  return { problems: p, summary };
}

test('FT ★unicode-range 파서 · 글자별 덮개 판정(순수 · 브라우저 없음)', () => {
  assert.deepEqual(parseUnicodeRange('U+ac00-d7a3, U+20'), [[0xAC00, 0xD7A3], [0x20, 0x20]]);
  assert.deepEqual(parseUnicodeRange('u+4??'), [[0x400, 0x4FF]]);
  assert.deepEqual(parseUnicodeRange('U+0-10FFFF'), [[0, 0x10FFFF]]);
  for (const bad of ['', 'U+', 'U+XYZ', 'U+12?4', 'U+10-5', 'U+4??-5FF', 'AC00-D7A3', 'U+110000', 'U+20,,U+30']) {
    assert.throws(() => parseUnicodeRange(bad), /unicode-range/, `던져야 한다: 「${bad}」`);
  }
  /* 판정 — 표본: 「민」(U+BBFC) · 공백(두 조각이 겹쳐 덮는다). */
  const face = (range, status, weight = '400') => ({ style: 'normal', weight, range, status });
  const probe = { cls: 'v2-step__pair-label', text: '민 ', first: 'Noto Sans KR', style: 'normal', weight: '400', size: '11px' };
  const ok = [face('U+bbf0-bbff', 'loaded'), face('U+20-7e', 'loaded'), face('U+20, U+2e', 'unloaded')];
  const run = (faces) => fontProblems({ family: 'Noto Sans KR', probes: [probe], faces }, null);
  assert.deepEqual(run(ok).problems, []);
  assert.equal(run(ok).summary.glyphs, 2);
  /* 뮤테이션 — 덮는 조각만 404(다른 굵기·다른 조각은 loaded 여도 운다 = 옛 판정의 구멍). */
  const holed = [face('U+bbf0-bbff', 'error'), face('U+bbf0-bbff', 'loaded', '700'), face('U+ac00-bbef', 'loaded'), ...ok.slice(1)];
  assert.ok(run(holed).problems.some((x) => x.startsWith('덮는 면 loaded 0') && x.includes('U+BBFC')), run(holed).problems.join(' / '));
  assert.ok(run(holed).problems.some((x) => x.startsWith('덮는 면 error 1')));
  /* 겹치는 조각 중 하나가 error 면(다른 하나가 loaded 여도) 운다. */
  const overlapErr = [ok[0], ok[1], face('U+20, U+2e', 'error')];
  const oe = run(overlapErr).problems;
  assert.ok(oe.length === 1 && oe[0].startsWith('덮는 면 error 1 — U+0020'), oe.join(' / '));
  /* 덮는 면 0 · 모르는 range 는 던진다. */
  assert.ok(run([ok[1]]).problems.some((x) => x.startsWith('덮는 면 0') && x.includes('U+BBFC')));
  assert.throws(() => run([...ok, face('U+??-FF', 'loaded')]), /unicode-range/);
  /* 잰 글자 수 대조 — 탐침이 하나 빠지면 운다(선택자가 조용히 줄어드는 것). */
  const snap = { step: 'tension', position: 'A', pill: 'v2-step__upright', sides: [{ label: '나', holds: false, cardName: null }, { label: '민 ', holds: true, cardName: 'B' }],
    mean: { text: 'C' }, arrow: { text: '←' } };
  const full = [['v2-step__position', 'A'], ['v2-step__pair-label', '나'], ['v2-step__pair-label', '민 '], ['v2-step__card', 'B'],
    ['v2-step__upright', KO.tarot.upright], ['v2-step__mean', 'C'], ['v2-step__pair-arrow', '←']]
    .map(([cls, text]) => ({ ...probe, cls, text }));
  const all = [face('U+0-10FFFF', 'loaded')];
  assert.deepEqual(fontProblems({ family: 'Noto Sans KR', probes: full, faces: all }, snap).problems, []);
  const short = fontProblems({ family: 'Noto Sans KR', probes: full.filter((x) => x.cls !== 'v2-step__mean'), faces: all }, snap).problems;
  assert.ok(short.some((x) => x.includes('잰 글자 수')), short.join(' / '));
  assert.ok(short.some((x) => x.includes('잰 글자 v2-step')), short.join(' / '));
});

test('FP ★그려진 글꼴 판정(순수 · 브라우저 없음) — 시스템 글꼴 런 · 다른 이름 · 런 0 · 노드 수 어긋남이 운다', () => {
  const noto = (n) => ({ familyName: 'Noto Sans KR Thin', isCustomFont: true, glyphCount: n });
  /* 양성 대조 — 전부 Noto custom 이면 0(대조군이 안 서면 아래는 아무것도 증명 못 한다). */
  const clean = platformFontProblems(['민지', ' ', '나'], [{ runs: [noto(2)] }, { runs: [] }, { runs: [noto(1)] }]);
  assert.deepEqual(clean.problems, []);
  assert.equal(clean.glyphs, 3);
  /* mutF 꼴(qa pf-mutF) — 글꼴은 loaded 인데 일부 글자가 시스템 글꼴로 그려졌다. */
  const mutF = platformFontProblems(['말하지'], [{ runs: [noto(1), { familyName: 'Malgun Gothic', isCustomFont: false, glyphCount: 2 }] }]);
  assert.ok(mutF.problems.length === 1 && mutF.problems[0].includes('Malgun Gothic(system)'), mutF.problems.join(' / '));
  /* mutH 꼴 — 이름이 Noto 로 시작해도 시스템이면 운다 · custom 이어도 이름 머리가 다르면 운다. */
  assert.equal(platformFontProblems(['가'], [{ runs: [{ familyName: 'Noto Sans KR', isCustomFont: false, glyphCount: 1 }] }]).problems.length, 1);
  assert.equal(platformFontProblems(['가'], [{ runs: [{ familyName: 'Pretendard', isCustomFont: true, glyphCount: 1 }] }]).problems.length, 1);
  /* 글자가 있는데 런 0 · 노드 수 어긋남(선택자가 조용히 줄었다). */
  assert.ok(platformFontProblems(['가'], [{ runs: [] }]).problems[0].startsWith('그려진 글꼴 런 0'));
  assert.ok(platformFontProblems(['가', '나'], [{ runs: [noto(1)] }]).problems.some((x) => x.includes('노드 1 ≠ 잰 노드 2')));
  /* ★사본 잠금 — PLATFORM_CLASSES == fontsInPage 선택자의 클래스(어긋나면 실렌더에서 노드 수 ≠ 탐침 수로 운다 · 여기서 먼저 든다). */
  const m = /const sel = '([^']+)'/.exec(String(fontsInPage));
  if (!m) throw new Error('fontsInPage 의 선택자 줄을 못 찾았다 — 형태가 바뀌었다');
  const fromSel = m[1].split(',').map((x) => x.trim());
  assert.ok(fromSel.every((x) => x.startsWith('.')), `클래스 선택자가 아닌 조각 — ${fromSel.join(' | ')}`);
  assert.deepEqual(fromSel.map((x) => x.slice(1)), [...PLATFORM_CLASSES]);
});

/** 보이는 걸음 하나의 카드 틀 원자료(화면이 무엇을 그렸나 — 판정은 밖에서). */
function snapshotInPage() {
  const step = [...document.querySelectorAll('[data-couple-step]')].find((e) => !!e.offsetParent);
  if (!step) return null;
  const pair = step.querySelector('.v2-step__pair');
  const out = { step: step.getAttribute('data-couple-step'), pair: !!pair, sides: [], arrow: null,
    position: (step.querySelector('.v2-step__position') || {}).textContent || null };
  if (!pair) return out;
  for (const s of pair.querySelectorAll('.v2-step__pair-side')) {
    const r = s.getBoundingClientRect();
    const name = s.querySelector('.v2-step__card');
    out.sides.push({
      side: s.getAttribute('data-side'),
      label: (s.querySelector('.v2-step__pair-label') || {}).textContent || null,
      holds: !!s.querySelector('.v2-step__pair-frame'),
      empty: !!s.querySelector('.v2-step__pair-empty'),
      cardName: name ? name.textContent : null,
      x: r.left + r.width / 2,
    });
  }
  const a = pair.querySelector('.v2-step__pair-arrow');
  if (a) out.arrow = { text: getComputedStyle(a, '::before').content.replace(/^"|"$/g, ''), x: a.getBoundingClientRect().left };
  /* ★뜻 줄(§15-1 4) — 든 틀 안 자식 차례 · 뜻 글자 · 접힘 규칙 · 줄 수(글자 상자 줄 머리 수). */
  const frame = pair.querySelector('.v2-step__pair-frame');
  if (frame) {
    out.frameKids = [...frame.children].map((c) => [...c.classList].find((k) => k.startsWith('v2-step__')) || c.className);
    out.pill = (frame.querySelector('.v2-step__upright, .v2-step__reversed') || {}).className || null;
    const m = frame.querySelector('.v2-step__mean');
    if (m) {
      const cs = getComputedStyle(m);
      const r = document.createRange();
      r.selectNodeContents(m);
      /* ★qa ⑤(`0329 §3` B3) — 뜻 줄 계산 스타일(font-size·line-height·color)을 단언하려면
         `--v2-ink-secondary` 의 **해석값**이 필요하다(토큰 리터럴 hex 와 `getComputedStyle().color`
         의 `rgb(...)` 서식이 달라 글자로는 못 맞댄다). 임시 노드로 **같은 변수**를 입혀 브라우저가
         해석한 값을 뜬다 — 토큰 값을 이 시험에 베끼지 않는다(값이 바뀌어도 이 시험은 안 썩는다). */
      const probe = document.createElement('span');
      probe.style.cssText = 'color: var(--v2-ink-secondary)';
      document.body.appendChild(probe);
      const inkSecondaryResolved = getComputedStyle(probe).color;
      probe.remove();
      out.mean = {
        text: m.textContent, wordBreak: cs.wordBreak, textOverflow: cs.textOverflow, whiteSpace: cs.whiteSpace,
        overflow: cs.overflow, lineClamp: cs.webkitLineClamp, overflowing: m.scrollWidth > m.clientWidth || m.scrollHeight > m.clientHeight + 1,
        lines: new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size, width: m.clientWidth,
        fontSize: cs.fontSize, lineHeight: cs.lineHeight, color: cs.color, inkSecondaryResolved,
      };
    } else out.mean = null;
  }
  return out;
}

async function walk(browser, base, s) {
  const { fixedContextOptions, fixClock } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: 430, height: 932 } }));
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__0328f')) return;
    sessionStorage.setItem('__0328f', '1');
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
  }, {
    'lumi:anonId': 'anon_fixed_0328f', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': s.me.birth,
    ...(typeof s.me.hour === 'number' ? { 'lumi:selfBirthHour': String(s.me.hour) } : {}),
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  try {
    await page.goto(`${base}/public/index.html#/v2/couple`, { waitUntil: 'domcontentloaded' });
    await page.locator('#v2c-target').waitFor({ state: 'visible', timeout: 20000 });
    await page.evaluate(OPEN_FOLD);
    await page.locator('#v2c-target').click();
    await page.locator('#v2c-target').type(s.target.replace(/-/g, ''), { delay: 5 });
    if (s.name) await page.locator('#v2c-target-name').fill(s.name);
    await page.locator('.v2-skeleton__go').click();
    await page.locator('[data-face="none"]').first().click({ timeout: 20000 });
    await page.waitForTimeout(300);
    const snaps = [];
    const loadedFaces = [];                              // 진단 전용(비교 밖) — 아래 각주
    const platform = [];                                 // 진단 전용(비교 밖) — 그려진 글꼴 노드·런·글리프 수
    const cdp = await openPlatformFontProbe(page);
    for (let i = 0; i < 4; i += 1) {
      const fonts = await page.evaluate(fontsInPage);
      const snap = await page.evaluate(snapshotInPage);
      if (snap && snap.step !== fonts.step) throw new Error(`글꼴 탐침 걸음 ${fonts.step} ≠ 스냅숏 걸음 ${snap.step}`);
      const judged = fontProblems(fonts, snap && POS_OF[snap.step] && snap.pair ? snap : null);
      if (judged.problems.length) throw new Error(`글꼴 적재 실패(재기 전) — ${judged.problems.join(' / ')}`);
      /* ★★그려진 글꼴(0329 §3 B3 qa 구멍 mutF · mutH) — 선언 층(위)이 맞아도 렌더 층이 시스템 글꼴일 수 있다.
         같은 걸음 · 같은 클래스(화살표 의사 요소 제외)를 같은 차례로 CDP 에 묻고, 노드 수가 탐침 수와 같아야 한다. */
      const nodeProbes = fonts.probes.filter((x) => x.cls !== 'v2-step__pair-arrow');
      if (fonts.step) {
        const sel = `[data-couple-step="${fonts.step}"] :is(${PLATFORM_CLASSES.map((c) => `.${c}`).join(', ')})`;
        const nodes = await platformFontsFor(cdp, sel);
        const pf = platformFontProblems(nodeProbes.map((x) => x.text), nodes, nodeProbes.map((x) => `${fonts.step} ${x.cls}`));
        if (pf.problems.length) throw new Error(`그려진 글꼴 실패(재기 전) — ${pf.problems.join(' / ')}`);
        platform.push(`${fonts.step}:${nodes.length}노드/${pf.runs}런/${pf.glyphs}글리프`);
      } else if (nodeProbes.length) throw new Error('걸음 없이 탐침만 있다 — 그려진 글꼴을 물을 자리를 모른다');
      /* 원자료(3 회 비교)에는 **텍스트로 정해지는** 요약만 넣는다 — 탐침 수 · 잰 글자 수.
       * ★`loadedFaces`(페이지 전체에서 loaded 인 Noto 면 수)는 뺐다: 조각은 쓰일 때만 게으르게 내려받으므로
       * 이 수는 「잰 글자」가 아니라 화면 전체 글자와 적재 시점에 달린다(같은 판 두 걸음에서 54 · 58 로 이미 달랐다).
       * 이 시험의 주장(잰 글자마다 덮는 면 loaded)과 다른 축이라 비교에 넣으면 부하에 흔들리는 새 소스만 된다.
       * 대신 진단 줄(FONTS 회차 · 비교 밖)에 찍는다. */
      snaps.push(snap && { ...snap, fonts: judged.summary });
      loadedFaces.push(`${fonts.step}:${fonts.faces.filter((x) => x.status === 'loaded').length}/${fonts.faces.length}`);
      /* ★걸음 ① 은 굴린 뒤에 「다음」이 선다(0332 §9-1 D3 · 13b) — 사람처럼 굴린다. */
      const roll = page.locator('.v2-step:not([hidden]) .v2-step__act:visible');
      if (await roll.count()) await roll.first().click();
      const next = page.locator('.v2-step:not([hidden]) .v2-step__next');
      if (!(await next.count())) break;
      await next.first().click();
      await page.waitForTimeout(100);
    }
    return { snaps: snaps.filter((x) => x && POS_OF[x.step]), errors, loadedFaces, platform };
  } finally {
    await ctx.close();
  }
}

/**
 * ★판정 — 원자료만 받는다(화면 코드를 안 부른다). 문제 목록을 돌려준다(빈 목록 = 맞다).
 * @param {{snaps:object[], errors:string[]}} w
 */
export function frameProblems(w, name) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  const steps = w.snaps.map((x) => x.step);
  if (steps.join(',') !== 'tension,flow') p.push(`카드 걸음 ${steps.join(',') || '0'} — tension,flow 여야 한다`);
  for (const x of w.snaps) {
    if (!x.pair) { p.push(`${x.step}: 두 틀(.v2-step__pair) 0`); continue; }
    const order = x.sides.map((s) => s.side).join(',');
    if (order !== 'me,them') p.push(`${x.step}: 틀 차례 ${order} — me,them(왼쪽 = 나)`);
    if (x.sides.length === 2 && !(x.sides[0].x < x.sides[1].x)) p.push(`${x.step}: 화면에서 나 틀이 왼쪽이 아니다`);
    const me = x.sides.find((s) => s.side === 'me');
    const them = x.sides.find((s) => s.side === 'them');
    if (!me || me.label !== KO.me) p.push(`${x.step}: 나 틀 라벨 「${me && me.label}」 ≠ 「${KO.me}」`);
    if (!them || them.label !== name) p.push(`${x.step}: 상대 틀 라벨 「${them && them.label}」 ≠ 「${name}」`);
    const giver = giverOfPosition(PACK[POSITION_KEYS[POS_OF[x.step]]]);
    const holders = x.sides.filter((s) => s.holds).map((s) => s.side);
    if (holders.join(',') !== giver) p.push(`${x.step}: 카드 틀 = ${holders.join(',') || '0'} — ${giver} 여야 한다(07장 §1-b)`);
    const recv = x.sides.find((s) => s.side !== giver);
    if (recv && (!recv.empty || recv.cardName !== null)) p.push(`${x.step}: 받는 틀이 비어 있지 않다`);
    const giverSide = x.sides.find((s) => s.side === giver);
    if (giverSide && giverSide.cardName === null) p.push(`${x.step}: 카드 틀에 카드 이름이 없다`);
    const want = giver === 'them' ? '←' : '→';
    if (!x.arrow || x.arrow.text !== want) p.push(`${x.step}: 화살표 「${x.arrow && x.arrow.text}」 ≠ 「${want}」`);
    if (giverSide && recv && x.arrow) {
      const geo = giverSide.x > recv.x ? '←' : '→';
      if (geo !== x.arrow.text) p.push(`${x.step}: 화살표 글자 ${x.arrow.text} 가 화면 방향 ${geo}(카드 틀 → 받는 틀)와 다르다`);
    }
  }
  return p;
}

/** ★②③ 틀 맞바꾼 사본 — 화면 모듈의 주는 쪽 표 **한 줄**만 바꾼다(없거나 둘 이상이면 던진다 · 고착 방지). */
export function swapHolders(src) {
  const from = "export const CARD_HOLDER_OF = Object.freeze({ tension: 'them', flow: 'me' });";
  const to = "export const CARD_HOLDER_OF = Object.freeze({ tension: 'me', flow: 'them' });";
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`뮤테이션 자리 ${n} 곳 — 한 곳이어야 한다`);
  const out = src.replace(from, to);
  assert.notEqual(out, src, '고착 — 뮤테이션이 사본을 안 바꿨다');
  return out;
}

/** 서버 하나 · 브라우저 하나로 `n` 회 걷는다. ★사본은 **다른 서버(다른 오리진)** 로 돈다 — 모듈 캐시가 진짜를 되돌려 주지 않게. */
async function walkOn(overrides, samples) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const s = await serve(overrides);
  try {
    const out = [];
    for (const x of samples) out.push(await walk(browser, s.base, x));
    return out;
  } finally {
    s.server.close();
    await browser.close();
  }
}

let runs = null;
const realRuns = () => (runs ||= walkOn({}, [BASE, BASE, BASE]));

test('F1~F3 ★★실렌더 × 3 — 왼쪽 나 · 오른쪽 상대 · ② 상대 틀 ← · ③ 나 틀 → · 받는 틀 빈 칸 · pageerror 0', { skip: SKIP }, async (tc) => {
  const real = await realRuns();
  /* ★원자료를 판정 전에 찍는다(0330 §3-3 · 요약 줄이 아니라 원자료 전체) — 흔들리면 어느 필드인지 보인다. */
  for (const [i, w] of real.entries()) tc.diagnostic(`RAW 회차 ${i + 1} ${JSON.stringify(w.snaps)}`);
  for (const [i, w] of real.entries()) tc.diagnostic(`FONTS 회차 ${i + 1} (비교 밖) loaded/전체 ${w.loadedFaces.join(' ')}`);
  for (const [i, w] of real.entries()) tc.diagnostic(`PLATFORM 회차 ${i + 1} (비교 밖) ${w.platform.join(' ') || '0'}`);
  for (const w of real) assert.ok(w.platform.some((x) => x.startsWith('tension:')) && w.platform.some((x) => x.startsWith('flow:')), '그려진 글꼴을 카드 걸음에서 한 번도 안 물었다 — 하네스가 조용히 무작동');
  for (const [i, w] of real.entries()) assert.deepEqual(frameProblems(w, BASE.name), [], `회차 ${i + 1}`);
  /* 원자료 3 회 동일(요약이 아니라 원자료 전체). */
  assert.deepEqual(real[1].snaps, real[0].snaps, '회차 2 원자료 ≠ 회차 1');
  assert.deepEqual(real[2].snaps, real[0].snaps, '회차 3 원자료 ≠ 회차 1');
});

test('F4 ★뮤테이션 — ②③ 틀 맞바꾼 사본은 두 걸음 다 운다(카드 틀 · 화살표)', { skip: SKIP }, async () => {
  const [mutant] = await walkOn({ [SCREEN_REL]: swapHolders(SCREEN_SRC) }, [BASE]);
  const p = frameProblems(mutant, BASE.name);
  for (const step of ['tension', 'flow']) {
    assert.ok(p.some((x) => x.startsWith(`${step}: 카드 틀`)), `${step}: 카드 틀 문제를 못 잡았다 — ${p.join(' / ')}`);
    assert.ok(p.some((x) => x.startsWith(`${step}: 화살표 「`)), `${step}: 화살표 문제를 못 잡았다 — ${p.join(' / ')}`);
  }
});

/* ══ M — `{cardMeaning}` 이식 (판정 `0328 §15-1` 4 · 09장 §2-e · 컴프 12a 틀 안 뜻 한 줄) ══════════════════
 *   M1 뜻 = 트레이스 `positions[].meaningKey` 의 팩 글자 — 대조군 = **엔진을 직접 불러** 다시 뽑은 트레이스(화면 안 거침).
 *   M2 ★뮤테이션 — meaningKey 를 **지운 사본** · 팩에 없는 키 사본 → 던진다(폴백 문장 0 · 「모르면 터진다」).
 *   M3 실렌더 — 든 틀 안 차례 = 자리 → 이름 → 정역 알약 → 뜻 · keep-all · 말줄임 0 · 넘침 0 · 줄 ≤ 3(기준 2).
 *   M4 실렌더 — **같은 카드**가 같은 자리(② aToB)에서 정 한 판 · 역 한 판 → 뜻 글자가 다르다(카드가 말을 한다 · 0328 M4).
 * ★표본 PAIR(엔진 읽기로 찾음 · `_workspace/0328/frame/find-pair.raw.txt`): 상대 1985-02-12 · 날 2026-08-05 ·
 *   나 1970-01-07 h10 = 전차 정 · 나 1970-01-04 h10 = 전차 역(정역은 카드·자리·날·사람으로 정해진다 — 나를 바꿨다).
 * ⚠️안 보는 것: 뜻 **글자의 참**(0329 글자 표 몫) · 면(친구·연인·일)이 뜻 축을 바꾸는가 — 이 파일은 고르지 않는 길
 *   (`none` = 기본 면 `couple`)만 걷는다 · 면 축은 옆 파일 `v2CoupleFace` 잠금(0329 §3 B2 · 고른 면이 judgePair 에 간다) · vi. */
const traceOf = (me, target) => judgePair(me, { birth: target }, WHEN, null,
  { tarot: { spread: 'pair-2', picks: deckOrder(pairDeckId(`p:${me.birth}`, `p:${target}`), WHEN).slice(0, 2) } }).tarot;
const PAIR_UP = Object.freeze({ me: { birth: '1970-01-07', hour: 10 }, target: '1985-02-12', name: '민지' });
const PAIR_REV = Object.freeze({ me: { birth: '1970-01-04', hour: 10 }, target: '1985-02-12', name: '민지' });

test('M1 ★뜻 = 트레이스 meaningKey 의 팩 글자(엔진을 직접 불러 댄다)', () => {
  const tr = traceOf(BASE.me, BASE.target);
  const out = cardTexts(PACK, TAROT, tr);
  for (const p of tr.positions) {
    assert.equal(typeof TAROT[p.meaningKey], 'string', `팩에 ${p.meaningKey} 가 없다`);
    assert.equal(out[p.id].meaning, TAROT[p.meaningKey], `${p.id}: 뜻 ≠ 팩[${p.meaningKey}]`);
  }
});

test('M2 ★뮤테이션 — meaningKey 를 지운 사본 · 팩에 없는 키 사본은 던진다(폴백 0)', () => {
  const tr = traceOf(BASE.me, BASE.target);
  const noKey = structuredClone(tr);
  delete noKey.positions[0].meaningKey;
  assert.notDeepEqual(noKey, tr, '고착 — 사본이 안 바뀌었다');
  assert.throws(() => cardTexts(PACK, TAROT, noKey), /meaning/);
  const badKey = structuredClone(tr);
  badKey.positions[1].meaningKey = 'tarot.nope.up.love';
  assert.throws(() => cardTexts(PACK, TAROT, badKey), /tarot\.nope\.up\.love/);
});

/**
 * 뜻 줄 판정 — 원자료만.
 * @param {{enforceLineCap?:boolean}} [opts] `enforceLineCap=false` 면 줄 수 상한(≤3)은 **안 재고 안 세운다**
 *   — M4 는 「정 ≠ 역 글자」만 대는 시험이라 내용 길이는 이 시험의 주장이 아니다(아래 실측 각주).
 */
export function meaningProblems(w, sample, { enforceLineCap = true } = {}) {
  const p = [];
  if (w.errors.length) p.push(`pageerror ${w.errors.join(' | ')}`);
  const tr = traceOf(sample.me, sample.target);
  for (const x of w.snaps) {
    const pos = tr.positions.find((q) => q.id === POS_OF[x.step]);
    const want = TAROT[pos.meaningKey];
    const kids = (x.frameKids || []).join(',');
    const pill = pos.reversed ? 'v2-step__reversed' : 'v2-step__upright';
    if (kids !== `v2-step__position,v2-step__card,${pill},v2-step__mean`) p.push(`${x.step}: 틀 안 차례 ${kids}`);
    if (!x.mean) { p.push(`${x.step}: 뜻 줄 0`); continue; }
    if (x.mean.text !== want) p.push(`${x.step}: 뜻 「${x.mean.text}」 ≠ 팩[${pos.meaningKey}]`);
    if (x.mean.wordBreak !== 'keep-all') p.push(`${x.step}: word-break ${x.mean.wordBreak}`);
    if (x.mean.textOverflow === 'ellipsis' || x.mean.whiteSpace === 'nowrap' || x.mean.overflowing) p.push(`${x.step}: 말줄임·넘침`);
    if (x.mean.lineClamp && x.mean.lineClamp !== 'none') p.push(`${x.step}: line-clamp ${x.mean.lineClamp}`);
    /* ★qa ⑤(`0329 §3` B3) — 뜻 줄 계산 스타일 단언(실값 판 = 12a · `v2-couple.css` `.v2-step__pair-frame .v2-step__mean`).
       색은 토큰 리터럴과 안 맞대고 **해석값**(스냅숏이 같은 노드에서 뜬 `inkSecondaryResolved`)과 맞댄다. */
    if (x.mean.fontSize !== '13px') p.push(`${x.step}: 뜻 줄 font-size ${x.mean.fontSize} ≠ 13px`);
    if (x.mean.lineHeight !== '19.5px') p.push(`${x.step}: 뜻 줄 line-height ${x.mean.lineHeight} ≠ 19.5px`);
    if (x.mean.color !== x.mean.inkSecondaryResolved) p.push(`${x.step}: 뜻 줄 color ${x.mean.color} ≠ --v2-ink-secondary(${x.mean.inkSecondaryResolved})`);
    if (enforceLineCap && !(x.mean.lines >= 1 && x.mean.lines <= 3)) p.push(`${x.step}: 줄 ${x.mean.lines}(기준 2 ≤ 3)`);
  }
  return p;
}

test('M3 ★실렌더 — 든 틀 안 뜻 한 줄 · 차례 · keep-all · 말줄임 0 · 줄 ≤ 3', { skip: SKIP }, async () => {
  const real = await realRuns();
  for (const [i, w] of real.entries()) assert.deepEqual(meaningProblems(w, BASE), [], `회차 ${i + 1}`);
});

/*
 * ★정정(판정 `0329 §2-3` · B1 거터 커밋) — 앞 판 주석의 「150px = `.v2-step__pair-frame` 실 폭 · 196px = 오늘 면 폭」은
 *   **둘 다 오기**였다. 150 은 틀이 아니라 **뜻 줄 `.v2-step__mean` 의 clientWidth**(그때 틀은 172)이고, 196 은 오늘 면이
 *   아니라 **컴프 RC20-H `12a`(궁합 걸음 ②·③ 카드 틀) 의 뜻 줄 상자 폭**이다(`_comp-import/incoming/RC20-H-couple.dc.html` 을
 *   430 으로 그려 잰 값 · 원자료 `_workspace/0329/gutter/frame-geometry-comp-vs-code.txt`).
 * ★거터 뒤 기하(430 · 같은 원자료): 코드 틀 **220** · 뜻 줄 **198** ↔ 컴프 12a 틀 **218** · 뜻 줄 상자 **196**.
 *   남은 2px 는 컴프 **아트보드 테두리 1px × 2**(컴프 걸음 줄 380 ↔ 코드 382)다 — 셈: 틀 = 줄 − 빈 틀 118 − 틈 12 × 2 − 화살표 20 ·
 *   뜻 줄 = 틀 − 안쪽 여백 10 × 2 − 테두리. (컴프 뜻 상자는 슬롯 칩이라 제 여백 6 · 테두리 1 을 더 먹는다 — 글자 폭 182 · 코드는 칩 옷 0.)
 *   거터 전(334 폭) 값은 틀 172 · 뜻 줄 150 이었다 — 폭 +48 이 틀에 그대로 간다(빈 틀·화살표는 고정 폭).
 * 아래 줄 수 표는 **거터 전 150px 로 잰 값**이다(역사 기록 · 이 파일은 다시 안 잰다 — 거터 뒤 전 셀 줄 수는 `0329 §3` B3 몫):
 * 그 폭으로 **couple 면이 실제로 닿는 44 셀**(메이저 22 x 정/역 · `couple` 축 = `love` 아니면
 * 폴백 `core`)을 전수 재서 보니 **3 줄 29/44**(기존 3 줄 후보 3 개와 다른 표 — 폭이 다르면 후보도 다르다)
 * · **4 줄(기준 위반) 1 개** — `tarot.chariot.rev.core`(44자 「애쓰고는 있는데 어디로 가는지가
 * 분명하지 않아요. 속도를 줄이면 방향이 보여요.」). 0329 글자 표 정정 몫으로 **새로 보고**(이 시험은
 * 고치지 않는다 — 「모르면 터진다」의 반대쪽, 「글자 값은 여기서 안 짓는다」). 스크립트는
 * `_workspace/0328/frame/tmp-measure-mean-lines.mjs`(일회성 · 커밋 안 함).
 * ⇒ M4 표본(전차)의 **역방향 칸이 바로 그 4 줄 셀**이라 `enforceLineCap:false` 로 재고, 실측 줄 수는
 * 진단으로만 남긴다(§14 「고치지 않는다」와 같은 자리 — 정 · 역 다름을 대는 시험이 내용 길이로 안 운다).
 *   ★거터 뒤(뜻 줄 198) 이 진단은 정 **3→2 줄** · 역 **4→3 줄**이다(`_workspace/0329/gutter/cardframe-HEAD.txt` ↔ `cardframe-after.txt`).
 *   `enforceLineCap:false` 는 그대로 둔다 — 사유가 「이 칸이 4 줄이라서」가 아니라 「M4 의 주장은 정 ≠ 역 글자뿐」이라서다.
 */
test('M4 ★실렌더 — 같은 카드(② 전차) 정 · 역 두 판의 뜻 글자가 다르다', { skip: SKIP }, async (tc) => {
  const up = traceOf(PAIR_UP.me, PAIR_UP.target).positions[0];
  const rev = traceOf(PAIR_REV.me, PAIR_REV.target).positions[0];
  assert.equal(up.card.id, rev.card.id, '표본이 썩었다 — 같은 카드가 아니다');
  assert.deepEqual([up.reversed, rev.reversed], [false, true], '표본이 썩었다 — 정 · 역이 아니다');
  const [wu, wr] = await walkOn({}, [PAIR_UP, PAIR_REV]);
  assert.deepEqual(meaningProblems(wu, PAIR_UP, { enforceLineCap: false }), []);
  assert.deepEqual(meaningProblems(wr, PAIR_REV, { enforceLineCap: false }), []);
  const t2 = (w) => w.snaps.find((x) => x.step === 'tension');
  assert.equal(t2(wu).sides.find((s) => s.holds).cardName, t2(wr).sides.find((s) => s.holds).cardName, 'DOM 카드 이름이 같아야 한다');
  assert.notEqual(t2(wu).mean.text, t2(wr).mean.text, '★정 · 역 뜻이 DOM 에서 같다');
  tc.diagnostic(`M4 — ${up.card.id} 정 「${t2(wu).mean.text}」(${t2(wu).mean.lines}줄) / 역 「${t2(wr).mean.text}」(${t2(wr).mean.lines}줄 — 0329 후보)`);
});

/**
 * M5 ★뮤테이션(순수 · 브라우저 없음) — qa ⑤(`0329 §3` B3) 스타일 단언이 **한 값만** 틀려도 운다.
 * 실브라우저를 다시 안 띄운다 — 올바른 스냅숏 하나를 손으로 지어(값은 M3 가 실측으로 보증) 한 필드씩
 * 흔든 사본을 먹인다. 양성 대조(흔들기 전 = 문제 0)가 먼저 서야 뮤테이션이 뜻을 가진다.
 */
test('M5 ★뮤테이션 — 뜻 줄 스타일(font-size·line-height·color) 한 값을 바꾸면 운다', () => {
  const tr = traceOf(BASE.me, BASE.target);
  const pos = tr.positions.find((q) => q.id === POS_OF.tension);
  const text = TAROT[pos.meaningKey];
  const pill = pos.reversed ? 'v2-step__reversed' : 'v2-step__upright';
  const okColor = 'rgb(110, 106, 99)';
  const good = {
    step: 'tension',
    frameKids: ['v2-step__position', 'v2-step__card', pill, 'v2-step__mean'],
    mean: {
      text, wordBreak: 'keep-all', textOverflow: 'clip', whiteSpace: 'normal', overflow: 'visible',
      lineClamp: 'none', overflowing: false, lines: 2, width: 198,
      fontSize: '13px', lineHeight: '19.5px', color: okColor, inkSecondaryResolved: okColor,
    },
  };
  const w = (snap) => ({ errors: [], snaps: [snap] });
  /* 양성 대조 — 흔들기 전엔 문제 0(대조군이 안 서면 아래 뮤테이션은 아무것도 증명 못 한다). */
  assert.deepEqual(meaningProblems(w(good), BASE), []);
  const bad = (patch) => ({ ...good, mean: { ...good.mean, ...patch } });
  const fontSizeBad = meaningProblems(w(bad({ fontSize: '14px' })), BASE);
  assert.ok(fontSizeBad.some((x) => x.includes('font-size 14px ≠ 13px')), fontSizeBad.join(' / '));
  const lineHeightBad = meaningProblems(w(bad({ lineHeight: '21px' })), BASE);
  assert.ok(lineHeightBad.some((x) => x.includes('line-height 21px ≠ 19.5px')), lineHeightBad.join(' / '));
  const colorBad = meaningProblems(w(bad({ color: 'rgb(1, 2, 3)' })), BASE);
  assert.ok(colorBad.some((x) => x.includes(`color rgb(1, 2, 3) ≠ --v2-ink-secondary(${okColor})`)), colorBad.join(' / '));
  /* 토큰이 바뀌어도(해석값이 같이 움직이면) 안 운다 — 리터럴이 아니라 해석값과 맞대는 설계를 잠근다. */
  const tokenMoved = meaningProblems(w(bad({ color: 'rgb(9, 9, 9)', inkSecondaryResolved: 'rgb(9, 9, 9)' })), BASE);
  assert.deepEqual(tokenMoved, []);
});
