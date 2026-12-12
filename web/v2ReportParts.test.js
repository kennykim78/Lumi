/**
 * 리포트 면 **「가리키는 문장 ↔ 부품」** 잠금 — ★판정 `0309 §3-3` 3-b 수락 ①~④ 를 **진짜 브라우저**로 잰다.
 *
 * ★★왜 이 잠금이 생겼나(`0309 §2-1`): 「네 기둥이 모두 섰어요」 아래에 기둥이 없었고,
 *   「오행 분포와 십성·십이운성은 아래에 적었어요」 아래에 아무것도 없었고,
 *   「두 경우를 다 적었어요」인데 대운 줄이 **0** 이었다. 글자 잠금(`v2ReportWords`)은 **글자만** 봤다 —
 *   「문장이 말한 것이 화면에 있나」는 **다른 축**이다(★상위 조항: 관측 대상이 좁으면 통과는 보장이 없다).
 *
 * ★**계산은 팩 문장 쪽에서 한다**(규율: 구현을 베끼지 않는다):
 *   1. 화면의 줄 글자를 **디스크 팩** 틀(자리표시 = 아무 글자)에 맞대어 **어느 키인지** 되찾는다
 *      (⛔화면 코드의 `reportTexts` 를 부르지 않는다 · 되찾기가 하나로 안 떨어지면 터진다).
 *   2. 그 키의 **팩 틀 글자**에 방아쇠(「아래」·「네 기둥」·「세 기둥」·「두 경우」·「비워」)가 있으면,
 *      틀 글자가 **가리키는 것**(시주·대운·용신·오행·십성·십이운성·10년 운)을 틀에서 읽어 요구 부품을 정한다.
 *   3. 부품은 **속성**(`data-report-part`)으로만 찾는다 — 모양·글자·클래스로 안 찾는다.
 *   ⚠️방아쇠가 있는데 가리키는 것을 **모르면 터진다**(조용히 통과시키지 않는다 · 규율 4).
 *
 * ★**표본 다섯**(2026-09-28 · `0311 §5` 3-c) — **뽑음 넷**(시각 있음/없음 × 성별 있음/없음 · 전부 카드 셋) + **안 뽑음 하나**:
 *   · ⚠️뽑음 넷은 **핀을 주입한다** — 앱은 성별을 **안 묻고**(`0164` 처분 · `identity.purgeSelfGender`)
 *     리포트로 카드를 **안 넘긴다**(`openReport` 는 판단자에 카드 없이 부른다) ⇒ 화면 길로는 못 만드는 상태다.
 *     리포트는 **저장된 트레이스를 다시 그리는 면**이라(15장 §0) 주입한 핀은 그 면이 실제로 받는 입력과 **같은 꼴**이다.
 *     ★핀 레코드는 **앱의 `openReport` 가 짓는다**(판단자만 바꾼다 · 손 JSON 0 — 손 핀이 R1 `{when}` 을 만들었다).
 *   · 안 뽑음 하나(시각 있음 · 성별 모름)는 **앱이 스스로 계산한 핀**을 편다(저장소에는 생일·생시만).
 *   · ★비교가 공정해야 층 부재가 결함인지 규칙인지 읽힌다 — 앞 판은 카드가 넷 중 하나에만 있었다(`0311 §2-2 R4`).
 *
 * ⚠️★**이 자가 안 보는 것**: 색·크기·여백(캡처로 사람이 본다) · 궁합 리포트(면이 아직 없다 · `{r_relation}`) ·
 *   vi(스텁) · 「용신」·「지금 대운」을 비우는 문장(`r_judgment.uncertain`·`r_precision.5`)은 **이 다섯 표본에서 안 선다**
 *   (가리키는 부품 규칙은 들어 있다 — 서는 표본이 오면 그대로 문다) · 성별 모름 대운은 **한 줄 + 이유**다(0311 §11 · 방향 둘은 트레이스에만 · 11장 §2 current: null).
 * ⚠️무겁다(브라우저 다섯 판). playwright 가 없으면 **건너뛴다**.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { FAVOR_BANDS } from '../engine/yongshin.js';
import { pinKey, openReport, _resetMemory } from './v2ReportPin.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

/** 디스크 바이트 — ⛔로더를 안 거친다. */
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/report.json'), 'utf8'));
const STEP = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
const TAROT = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const KO = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

const WHEN = '2026-01-02';
const BIRTH = '1990-05-17';
const PICKS = Object.freeze({ spread: 'today-3', picks: ['fool', 'magician', 'sun'] });

/**
 * ★표본 다섯(판정 `0311 §5` 3-c · R4) — **뽑음 넷**(시각 × 성별 네 조합 전부 카드 셋) + **안 뽑음 하나**.
 *   ⚠️앞 판(넷)은 카드가 첫 표본에만 있어 「카드·한 문장 층이 넷 중 하나에만」이 결함인지 규칙인지 안 읽혔다.
 *   `seeded` = 핀 주입 — 앱이 성별도 카드도 리포트로 안 넘긴다(앞 머리) ⇒ 뽑음 넷은 전부 주입이다.
 *   ★주입 핀은 **앱의 `openReport` 가 짓는다**(판단자만 바꾼다) — 손으로 지은 핀이 R1 `{when}` 을 만들었다(`0311 §2-2`).
 *   안 뽑음 하나 = 시각 있음 · 성별 모름 · **앱이 스스로 계산한 핀**(fresh).
 */
export const SAMPLES = Object.freeze([
  { id: 'hour+gender', hour: 10, gender: 'M', tarot: true, seeded: true },
  { id: 'hour-nogender', hour: 10, gender: null, tarot: true, seeded: true },
  { id: 'nohour+gender', hour: undefined, gender: 'F', tarot: true, seeded: true },
  { id: 'nohour-nogender', hour: undefined, gender: null, tarot: true, seeded: true },
  { id: 'hour-nogender-nopick', hour: 10, gender: null, tarot: false, seeded: false },
  /* ★정방향이 낀 뽑음 하나(2026-09-28 · `0313 §3` 리포트-3) — 위 넷은 PICKS 가 이 날 **셋 다 역방향**이라
     정방향 알약을 장으로 못 갈랐다. 덱 순 첫 섞인 셋(`_workspace/0313/report-picks.mjs` · 정·역·정). */
  { id: 'hour+gender-mixed', hour: 10, gender: 'M', tarot: true, seeded: true, picks: ['magician', 'high_priestess', 'empress'] },
]);

/** 방아쇠 다섯 — 판정 `0309 §3-3` 수락 ① 의 낫표 그대로. */
/* ★`한 줄`(2026-09-28 · `0313 §4` 리포트-1): 새 `report.r_precision.gender` 「…달라지는 곳은 10년 운 한 줄뿐이에요.」 가
   가리키는 부품 = 시기별 운 층의 **대운 줄 하나**. 옛 「두 경우」(대운 줄 2 — 없는 부품 · KNOWN_FALSE 로 묶였던 거짓)를 갈음한다. */
const TRIGGERS = Object.freeze(['아래', '네 기둥', '세 기둥', '두 경우', '비워', '한 줄']);

/** 그 표본이 화면에 낼 트레이스(사실) — ⛔화면 함수가 아니라 엔진이 짓는다. */
function traceOf(s) {
  const trace = judgeOf(s, { birth: BIRTH, hour: s.hour, when: WHEN });
  trace.when = WHEN;
  return trace;
}

/** 표본의 판단자 — 앱이 넘기는 입력에 성별·카드만 더한다. */
function judgeOf(s, input) {
  const full = { ...input, gender: s.gender };
  const picks = s.picks ? { spread: PICKS.spread, picks: s.picks } : PICKS;
  return s.tarot ? judgeToday(full, { tarot: picks }) : judgeToday(full, {});
}

/* ── 정적 서버(빈 포트) ─────────────────────────────────────────────── */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};
function serve() {
  const server = createServer(async (req, res) => {
    const path = decodeURIComponent((req.url || '/').split('?')[0]);
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    let body;
    try { body = await readFile(file); } catch { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  });
  /* 포트는 OS 할당(0) — 그래도 listen 이 실패하면 reject 해야 부르는 시험이 240초 매달리지 않는다(0309 qa gap 1). */
  return new Promise((r, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => { server.off('error', reject); r(server); });
  });
}

/** 한 섹션의 원자료 — 노드 차례 그대로(줄 · 부품 · 머리). */
async function readPage(page) {
  return page.evaluate(() => {
    const sections = [...document.querySelectorAll('[data-report-section]')].map((sec) => {
      const nodes = [];
      for (const el of sec.querySelectorAll('*')) {
        if (el.classList.contains('v2-report__line')) nodes.push({ kind: 'line', text: el.textContent.trim() });
        else if (el.hasAttribute('data-report-part')) {
          nodes.push({
            kind: 'part',
            part: el.getAttribute('data-report-part'),
            pillar: el.getAttribute('data-pillar'),
            flow: el.getAttribute('data-flow'),
            band: el.getAttribute('data-band'),
            input: el.getAttribute('data-input'),
            unknown: el.getAttribute('data-unknown'),
            row: el.getAttribute('data-row'),
            reason: el.getAttribute('data-reason'),
            empty: el.hasAttribute('data-empty'),
            text: el.textContent.trim(),
          });
        } else if (el.hasAttribute('data-report-head')) nodes.push({ kind: 'head', text: el.textContent.trim() });
      }
      /* 글자 든 잎 — 숫자 검사용(어느 부품 · 줄 안인가). */
      const leaves = [...sec.querySelectorAll('*')]
        .filter((el) => el.children.length === 0 && el.textContent.trim())
        .map((el) => ({
          text: el.textContent.trim(),
          inLine: !!el.closest('.v2-report__line'),
          part: (el.closest('[data-report-part]') || { getAttribute: () => null }).getAttribute('data-report-part'),
        }));
      return { id: sec.getAttribute('data-report-section'), nodes, leaves };
    });
    /* ★대운 줄 **DOM 모양**(0311 §11-2 2) — 태그 · 클래스 · 속성 이름/값 · 자식 차례. 글자는 안 본다.
       ⚠️`data-reason` 은 **값만** 가린다(이유 키만 다르고 모양은 같아야 한다 — 성별 모름 ↔ 시각 모름). */
    const shape = (el) => ({
      tag: el.tagName.toLowerCase(),
      cls: [...el.classList].sort(),
      attrs: [...el.attributes].filter((a) => a.name !== 'class')
        .map((a) => `${a.name}=${a.name === 'data-reason' ? '*' : a.value}`).sort(),
      kids: [...el.children].map(shape),
    });
    const daeunShape = [...document.querySelectorAll('[data-report-part="flow-row"][data-flow="daeun"]')].map(shape);
    return { sections, text: document.body.innerText, daeunShape };
  });
}

/** 틀 → 정규식(자리표시 = 한 글자 이상). ⚠️정규식 특수문자는 문자 목록으로 걷는다. */
const SPECIAL = new Set(['.', '*', '+', '?', '^', '$', '{', '}', '(', ')', '|', '[', ']', String.fromCharCode(92)]);
function templateRegex(tpl) {
  const names = [];
  let src = '';
  for (const part of String(tpl).split(/(\{[^{}]+\})/)) {
    const m = /^\{([^{}]+)\}$/.exec(part);
    if (m) { names.push(m[1]); src += '(.+?)'; continue; }
    for (const ch of part) src += SPECIAL.has(ch) ? String.fromCharCode(92) + ch : ch;
  }
  return { re: new RegExp(`^${src}$`), names };
}
const TEMPLATES = Object.entries(PACK).map(([key, tpl]) => ({ key, tpl, ...templateRegex(tpl) }));

/** 화면 줄 → 팩 키(하나). ⛔못 찾거나 둘이면 터진다. */
function keyOfLine(text) {
  const hits = TEMPLATES.filter((t) => t.re.test(text));
  if (hits.length !== 1) throw new Error(`줄을 팩 키 하나로 못 되찾았다(${hits.length}) — '${text}'`);
  const t = hits[0];
  const got = t.re.exec(text).slice(1);
  return { key: t.key, tpl: t.tpl, values: Object.fromEntries(t.names.map((n, i) => [n, got[i]])) };
}

/**
 * ★★틀 글자 → 요구 부품. 가리키는 낱말은 **틀에서** 읽는다.
 * 돌려주는 것: `[{need, ok}]` — 한 문장이 여러 부품을 요구할 수 있다.
 */
function requirements(tpl, sectionId, byId, lineIndex) {
  const sec = byId[sectionId];
  const partsIn = (id, pred) => (byId[id] ? byId[id].nodes.filter((n) => n.kind === 'part' && pred(n)) : []);
  const pillarCells = (id, empty) => partsIn(id, (n) => n.part === 'pillar' && n.empty === empty);
  const out = [];
  if (tpl.includes('네 기둥')) out.push({ need: '네 기둥 = 찬 기둥 칸 4', ok: pillarCells(sectionId, false).length === 4 });
  if (tpl.includes('세 기둥')) out.push({ need: '세 기둥 = 찬 기둥 칸 3', ok: pillarCells(sectionId, false).length === 3 });
  if (tpl.includes('비워')) {
    let known = 0;
    if (tpl.includes('시주')) {
      known += 1;
      out.push({ need: '시주 비움 = 달력 층의 빈 시주 칸 1',
        ok: partsIn('calendar', (n) => n.part === 'pillar' && n.pillar === 'hour' && n.empty).length === 1 });
    }
    if (tpl.includes('대운')) {
      known += 1;
      /* ★0311 §5 3-b — 빈 배지가 내려가고 그 자리에 **이유 한 줄**이 선다(⛔빈 알약 요소 0). */
      out.push({ need: '대운 비움 = 시기별 운 층의 대운 이유 한 줄',
        ok: partsIn('flow', (n) => n.part === 'daeun-reason').length === 1 });
    }
    if (tpl.includes('용신')) {
      known += 1;
      out.push({ need: '용신 비움 = 어떻게 봤나 층의 빈 배지', ok: partsIn('judgment', (n) => n.part === 'band' && n.empty).length === 1 });
    }
    if (known === 0) throw new Error(`「비워」가 무엇을 비우는지 틀에서 못 읽었다 — '${tpl}'`);
  }
  if (tpl.includes('아래')) {
    const after = sec.nodes.slice(lineIndex + 1).filter((n) => n.kind === 'part');
    out.push({ need: '아래 = 같은 층 카드 안 줄 뒤 부품 ≥1', ok: after.length >= 1 });
    if (tpl.includes('오행')) out.push({ need: '오행 분포 = 오행 칸 5', ok: after.filter((n) => n.part === 'element').length === 5 });
    if (tpl.includes('십성')) out.push({ need: '십성 나열 ≥1', ok: after.filter((n) => n.part === 'tenGod').length >= 1 });
    if (tpl.includes('십이운성')) out.push({ need: '십이운성 나열 ≥1', ok: after.filter((n) => n.part === 'stage').length >= 1 });
  }
  if (tpl.includes('두 경우')) {
    if (!(tpl.includes('10년 운') || tpl.includes('대운'))) throw new Error(`「두 경우」가 무엇의 두 경우인지 못 읽었다 — '${tpl}'`);
    out.push({ need: '두 경우 = 시기별 운 층 대운 줄 2', ok: partsIn('flow', (n) => n.part === 'flow-row' && n.flow === 'daeun').length === 2 });
  }
  if (tpl.includes('한 줄')) {
    if (!(tpl.includes('10년 운') || tpl.includes('대운'))) throw new Error(`「한 줄」이 무엇의 한 줄인지 못 읽었다 — '${tpl}'`);
    out.push({ need: '한 줄 = 시기별 운 층 대운 줄 1', ok: partsIn('flow', (n) => n.part === 'flow-row' && n.flow === 'daeun').length === 1 });
  }
  return out;
}

/* ── 한 번 걷고 넷이 나눠 읽는다 ───────────────────────────────────── */
let walked = null;
function walk() {
  walked ||= (async () => {
    const { chromium } = await import('playwright');
    const server = await serve();
    const port = server.address().port;
    const browser = await chromium.launch();
    const shots = process.env.REPORT_PARTS_SHOTS || '';
    if (shots) mkdirSync(join(ROOT, shots), { recursive: true });
    const out = [];
    try {
      for (const s of SAMPLES) {
        const trace = traceOf(s);
        const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 2, locale: 'ko-KR' });
        const seed = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': BIRTH };
        if (Number.isInteger(s.hour)) seed['lumi:selfBirthHour'] = String(s.hour);
        if (s.seeded) {
          /* ★앱이 핀을 짓는다 — `openReport` 에 판단자(성별·카드)만 주입(⛔레코드 모양을 손으로 안 적는다). */
          _resetMemory();
          const person = { birth: BIRTH, hour: s.hour };
          const opened = openReport(person, WHEN, { judge: (input) => judgeOf(s, input), savedAt: WHEN });
          assert.deepEqual(opened.trace, trace, `★${s.id}: 앱이 지은 핀의 트레이스가 표본 트레이스와 다르다`);
          seed[pinKey(person, WHEN)] = JSON.stringify(opened.pin);
          _resetMemory();
        }
        await ctx.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } catch { /* 차단 */ } }, seed);
        const page = await ctx.newPage();
        await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
        // 0449 §5-6: 동시 3 에서도 goto 시한 초과 — page.goto 만 30초(단언 시한 그대로)
        await page.goto(`http://127.0.0.1:${port}/public/index.html#/v2/report`, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.locator('[data-report-section]').first().waitFor({ state: 'attached', timeout: 20000 });
        await page.waitForTimeout(200);
        const got = await readPage(page);
        const pinState = await page.locator('.v2-report').getAttribute('data-pin');
        if (shots) await page.screenshot({ path: join(ROOT, shots, `report-${s.id}.png`), fullPage: true });
        out.push({ sample: s, trace, pinState, ...got });
        await ctx.close();
      }
    } finally {
      await browser.close();
      server.close();
    }
    return out;
  })();
  return walked;
}

const OPTS = { skip: SKIP, timeout: 240000 };

test('P0 표본 다섯이 섰다 — 주입 표본은 주입한 핀을 폈다(stored) · 계산 표본은 새로 박았다(fresh)', OPTS, async (tc) => {
  const rows = await walk();
  assert.equal(rows.length, SAMPLES.length);
  for (const r of rows) {
    assert.ok(r.sections.length > 0, `${r.sample.id}: 섹션 0`);
    assert.equal(r.pinState, r.sample.seeded ? 'stored' : 'fresh', `${r.sample.id}: 핀 상태가 표본 조건과 다르다`);
    /* ★성별이 트레이스에 실렸는가 — 주입 표본의 전제. */
    const genderUnknown = r.sections.some((sec) => sec.nodes.some((n) => n.kind === 'line' && n.text === PACK['report.r_precision.gender']));
    assert.equal(genderUnknown, r.sample.gender === null, `${r.sample.id}: 성별 문장 유무가 표본과 다르다`);
  }
});

test('P1 ★★가리키는 문장 ↔ 부품 — 방아쇠 문장마다 그 층 카드에 대응 부품이 있다(표본 전부 · 절대수)', OPTS, async (tc) => {
  const rows = await walk();
  const table = [];
  let crying = [];
  const triggeredKeys = new Set();
  let shown = 0;
  let triggered = 0;
  for (const r of rows) {
    const byId = Object.fromEntries(r.sections.map((sec) => [sec.id, sec]));
    let sShown = 0; let sTrig = 0; let sCry = 0;
    for (const sec of r.sections) {
      sec.nodes.forEach((n, i) => {
        if (n.kind !== 'line') return;
        sShown += 1;
        const { key, tpl } = keyOfLine(n.text);
        if (!TRIGGERS.some((w) => tpl.includes(w))) return;
        sTrig += 1;
        triggeredKeys.add(key);
        const reqs = requirements(tpl, sec.id, byId, i);
        const bad = reqs.filter((q) => !q.ok);
        if (bad.length) { sCry += 1; crying.push(`${r.sample.id} · ${key} · ${bad.map((b) => b.need).join(' / ')}`); }
      });
    }
    shown += sShown; triggered += sTrig;
    table.push(`${r.sample.id.padEnd(16)} 선 줄 ${sShown} · 방아쇠 줄 ${sTrig} · 우는 줄 ${sCry}`);
  }
  /* ★예외 0(2026-09-28 · `0313 §3` 리포트-1 — KNOWN_FALSE 를 풀었다): 옛 `report.r_precision.gender`
     「…두 경우를 다 적었어요」는 없는 부품(대운 줄 2)을 가리켰고 1 키 예외로 묶여 **거짓을 초록으로 가렸다**.
     새 글자는 「10년 운 한 줄」 = 대운 줄 1 을 가리키고 그 부품은 선다 ⇒ 예외 없이 다른 문장과 같은 잣대. */
  const cryKeys = new Set(crying.map((c) => c.split(' · ')[1]));
  tc.diagnostic(`[P1] 표본 ${rows.length} · 선 줄 ${shown} · 방아쇠 줄 ${triggered} · 우는 줄 ${crying.length} · 우는 팩 키 ${cryKeys.size} · 예외 0`);
  for (const l of table) tc.diagnostic(`[P1]   ${l}`);
  for (const c of crying) tc.diagnostic(`[P1]   우는 줄: ${c}`);
  /* ★양성 대조 — 이 네 표본이 방아쇠 문장 다섯 키를 **실제로 세운다**(0 이면 이 잠금은 공허하다). */
  const mustTrigger = ['report.r_calendar.1', 'report.r_calendar.2', 'report.r_natal.1',
    'report.r_precision.birthTime', 'report.r_precision.gender'];
  for (const k of mustTrigger) assert.ok(triggeredKeys.has(k), `★표본에서 ${k} 가 안 섰다 — 표본이 좁아졌다`);
  assert.deepEqual(crying, [], `★문장이 가리키는 부품이 없다 ${crying.length} 줄(팩 키 ${cryKeys.size})`);
});

test('P2 층 머리 줄 = §2-2 글자(번호 0) · 머리/핀 층엔 머리 없음 · 「판단」「정밀도」「年柱」 0', OPTS, async (tc) => {
  const rows = await walk();
  const LAYER = KO.v2steps.reportLayer;
  let heads = 0;
  for (const r of rows) {
    for (const sec of r.sections) {
      const hs = sec.nodes.filter((n) => n.kind === 'head').map((n) => n.text);
      if (sec.id === 'head' || sec.id === 'pin') { assert.deepEqual(hs, [], `${r.sample.id} ${sec.id}: 머리 줄이 없어야 한다`); continue; }
      assert.deepEqual(hs, [LAYER[sec.id]], `★${r.sample.id} ${sec.id}: 층 머리 줄이 §2-2 글자가 아니다`);
      assert.equal(/[0-9]/.test(hs[0]), false, `★${r.sample.id} ${sec.id}: 층 머리에 숫자`);
      heads += 1;
    }
    for (const w of ['판단', '정밀도', '年柱']) assert.equal(r.text.includes(w), false, `★${r.sample.id}: 화면에 「${w}」`);
  }
  tc.diagnostic(`[P2] 층 머리 줄 ${heads}`);
  assert.ok(heads > 0);
});

test('P3 점수 숫자 0 — 숫자는 팩 틀 글자 · 사실 자리(생일·날·나이·판·저장 시각·받은 것) · 오행 개수에만', OPTS, async (tc) => {
  const rows = await walk();
  const FACT = new Set(['birthDate', 'when', 'startAge', 'endAge', 'engineVersion', 'savedAt', '받은 항목']);
  const bad = [];
  let digitLeaves = 0;
  for (const r of rows) {
    for (const sec of r.sections) {
      for (const n of sec.nodes.filter((x) => x.kind === 'line')) {
        const { tpl, values } = keyOfLine(n.text);
        void tpl;
        for (const [name, v] of Object.entries(values)) {
          if (/[0-9]/.test(v) && !FACT.has(name)) bad.push(`${r.sample.id} · 줄 자리 {${name}} = '${v}'`);
        }
      }
      for (const leaf of sec.leaves) {
        if (leaf.inLine || !/[0-9]/.test(leaf.text)) continue;
        digitLeaves += 1;
        /* ★0311 3-b 로 는 둘 — 받은 것 줄(입력 그대로 = 사실 · 「받은 항목」과 같은 자리) ·
           이유 한 줄(팩 step.daeun 문장 **그대로**일 때만 = 팩 틀 글자). */
        if (leaf.part === 'input-row') continue;
        if (leaf.part === 'daeun-reason' && Object.values(STEP).includes(leaf.text)) continue;
        if (leaf.part !== 'element-count') bad.push(`${r.sample.id} · ${sec.id} · 부품 ${leaf.part} = '${leaf.text}'`);
      }
    }
  }
  tc.diagnostic(`[P3] 줄 밖 숫자 잎 ${digitLeaves} · 위반 ${bad.length}`);
  assert.deepEqual(bad, []);
});

test('P4 없는 층은 노드 0 · 대운 줄 = 1(성별 모름도 · §11) · 배지 = 트레이스 밴드 · 카드 = 뽑은 수', OPTS, async (tc) => {
  const rows = await walk();
  const bandText = (band) => {
    const i = FAVOR_BANDS.findIndex((b) => b.band === band);
    assert.ok(i >= 0, `모르는 밴드 ${band}`);
    return STEP[`step.score.${i + 1}`];
  };
  for (const r of rows) {
    const t = r.trace;
    const ids = r.sections.map((s) => s.id);
    assert.equal(ids.includes('tarot'), !!t.tarot, `${r.sample.id}: 카드 층 유무`);
    assert.equal(ids.includes('final'), !!t.tarot, `${r.sample.id}: 한 문장 층 유무`);
    assert.equal(ids.includes('relation'), false, `${r.sample.id}: 혼자 리포트에 관계 층`);
    const byId = Object.fromEntries(r.sections.map((sec) => [sec.id, sec]));
    const parts = (id) => (byId[id] ? byId[id].nodes.filter((n) => n.kind === 'part') : []);
    /* 대운 줄 = **늘 한 줄**(0311 §11-1 판정 B · 09장 `{daeun}` — 성별 모름도 한 줄 · 방향 둘은 트레이스에만). */
    const flowRows = parts('flow').filter((n) => n.part === 'flow-row');
    assert.equal(flowRows.filter((n) => n.flow === 'daeun').length, 1, `★${r.sample.id}: 대운 줄 수`);
    for (const f of ['year', 'month', 'day']) {
      assert.equal(flowRows.filter((n) => n.flow === f).length, 1, `${r.sample.id}: ${f} 줄`);
      const badge = parts('flow').filter((n) => n.part === 'band' && n.flow === f);
      const fav = t.flow[f].favor;
      assert.equal(badge.length, 1, `${r.sample.id}: ${f} 배지`);
      if (fav) assert.equal(badge[0].text, bandText(fav.band), `★${r.sample.id}: ${f} 배지 글자 ≠ 트레이스 밴드`);
      else assert.equal(badge[0].empty, true, `${r.sample.id}: ${f} 밴드 없는데 배지가 찼다`);
    }
    const dBadges = parts('flow').filter((n) => n.part === 'band' && n.flow === 'daeun');
    if (t.flow.daeun.current) {
      assert.deepEqual(dBadges.map((b) => b.text), [bandText(t.flow.daeun.current.favor.band)], `★${r.sample.id}: 대운 배지`);
    } else {
      /* ★0311 §5 3-b — 지금 대운이 없으면 배지가 **없다**(빈 알약 0) · 이유 한 줄이 대신 선다(P5). */
      assert.deepEqual(dBadges, [], `★${r.sample.id}: 지금 대운이 없는데 대운 배지가 섰다`);
    }
    /* 기둥 칸 = 넷(시주 없으면 그 칸은 빈 칸). */
    const cells = parts('calendar').filter((n) => n.part === 'pillar');
    assert.equal(cells.length, 4, `${r.sample.id}: 기둥 칸 수`);
    assert.equal(cells.filter((c) => c.empty).length, t.calendar.pillars.hour ? 0 : 1, `${r.sample.id}: 빈 기둥 칸 수`);
    /* 카드 세 장 — 뽑은 것만. */
    const cards = parts('tarot').filter((n) => n.part === 'card');
    assert.equal(cards.length, t.tarot ? t.tarot.positions.length : 0, `${r.sample.id}: 카드 수`);
    if (t.tarot) {
      t.tarot.positions.forEach((p, i) => {
        const name = TAROT[`tarot.${p.card.id}.display.name`];
        assert.ok(cards[i].text.startsWith(name), `${r.sample.id}: 카드 ${i} 이름`);
      });
    }
  }
});

/**
 * ★★P9 — 리포트 카드 방향 알약(판정 `0313 §3` 리포트-3 · 오늘 면 T3 와 같은 고침) — 카드마다 정·역 한 알약.
 *   기대 = **트레이스**(`positions[].reversed`) + 디스크 i18n(`tarot.upright` · `v2steps.reversed`) · 화면 상수 수입 0.
 *   ⛔한 방향으로만 초록 금지 — 표본에 정방향 카드 ≥1 · 역방향 카드 ≥1 을 먼저 단언한다.
 */
test('P9 ★★리포트 카드 방향 알약 — 카드마다 하나(정방향도) · 정·역 = 트레이스', OPTS, async (tc) => {
  const rows = await walk();
  const UP = KO.tarot.upright;
  const REV = KO.v2steps.reversed;
  let up = 0; let rev = 0; const bad = [];
  for (const r of rows) {
    if (!r.trace.tarot) continue;
    const byId = Object.fromEntries(r.sections.map((sec) => [sec.id, sec]));
    const cards = (byId.tarot ? byId.tarot.nodes : []).filter((n) => n.kind === 'part' && n.part === 'card');
    r.trace.tarot.positions.forEach((p, i) => {
      const name = TAROT[`tarot.${p.card.id}.display.name`];
      const want = `${name}${p.reversed ? REV : UP}`;
      if (p.reversed) rev += 1; else up += 1;
      if (!cards[i] || cards[i].text !== want) bad.push(`${r.sample.id} #${i} 「${cards[i] ? cards[i].text : '(없음)'}」 ≠ 「${want}」`);
    });
  }
  tc.diagnostic(`[P9] 카드 정방향 ${up} · 역방향 ${rev} · 어긋남 ${bad.length}`);
  assert.ok(up >= 1 && rev >= 1, `★표본에 정·역이 다 없다(정 ${up} · 역 ${rev})`);
  assert.deepEqual(bad, [], `★방향 알약이 트레이스와 다르다 ${bad.length}`);
});

/**
 * ★★P5 — 판정 `0311 §5` 3-b 수락(R2 · R3 · 3b-1 · 3b-3). 값은 **트레이스**(사실)와 **디스크** 글자로 다시 잰다.
 * ⚠️이유 한 줄의 갈래는 **팩 문장의 뜻**으로 가른다(⛔지도 `DAEUN_REASON` 을 안 부른다 — 같은 코드로 같은 답 금지).
 */
test('P5 ★★0311 3-b · §11-2 2 — 대운 한 줄(남성이라면·여성이라면 0 · 성별 모름 알약 0) · 빈 알약 0 · 간지 열 0 · 이유 한 줄 · 받은 것 넷 · 모르는 것 칩 · 십성/십이운성 줄 이름', OPTS, async (tc) => {
  const rows = await walk();
  const V2 = KO.v2steps;
  /* 이유 갈래 → 팩 문장이 **말하는 것**(성별 · 태어난 시각 · 첫). 11-3m(0478)이 step.daeun.7 의 「태어난 때」를 「태어난 시각」으로 풀어 썼다. */
  const REASON_WORD = { 'gender-unknown': '성별', 'hour-unknown': '태어난 시각', 'before-first': '첫' };
  const stat = [];
  for (const r of rows) {
    const t = r.trace;
    const byId = Object.fromEntries(r.sections.map((sec) => [sec.id, sec]));
    const parts = (id) => (byId[id] ? byId[id].nodes.filter((n) => n.kind === 'part') : []);
    const flow = parts('flow');
    /* R2 · §11-2 2 — 대운 줄 = 1(성별 모름도) · 줄 이름 = 「대운」 그대로 · 「남성이라면」·「여성이라면」 0(3b-5 무효). */
    const daeunRows = flow.filter((n) => n.part === 'flow-row' && n.flow === 'daeun');
    assert.equal(daeunRows.length, 1, `★${r.sample.id}: 대운 줄 ${daeunRows.length}`);
    assert.ok(daeunRows[0].text.startsWith(V2.reportFlow.daeun), `★${r.sample.id}: 대운 줄 이름이 「${V2.reportFlow.daeun}」가 아니다`);
    for (const w of ['남성이라면', '여성이라면']) assert.equal(r.text.includes(w), false, `★${r.sample.id}: 화면에 「${w}」(3b-5 무효 글자)`);
    /* 성별 모름 — 대운 알약 0 · 이유 = gender-unknown 1(수는 아래 3b-4 에서 · 여기선 갈래). */
    const daeunPills = flow.filter((n) => n.part === 'band' && n.flow === 'daeun');
    if (t.input.gender === null) {
      assert.equal(daeunPills.length, 0, `★${r.sample.id}: 성별 모름인데 대운 알약 ${daeunPills.length}`);
      assert.equal(flow.filter((n) => n.part === 'daeun-reason' && n.reason === 'gender-unknown').length, 1, `★${r.sample.id}: data-reason="gender-unknown" 가 1 이 아니다`);
    }
    /* ⛔빈 알약 요소 0 — 시기별 운 층 · ⛔간지 열 나열 0. */
    const emptyPills = flow.filter((n) => n.part === 'band' && n.empty);
    assert.deepEqual(emptyPills.map((n) => n.flow), [], `★${r.sample.id}: 시기별 운에 빈 알약 요소`);
    assert.equal(flow.filter((n) => n.part === 'daeun-seq').length, 0, `★${r.sample.id}: 간지 열 나열이 남았다`);
    /* 3b-4 — 지금 대운이 없으면 이유 한 줄 1 · 있으면 0. */
    const reasons = flow.filter((n) => n.part === 'daeun-reason');
    const cr = t.flow.daeun.currentReason;
    if (t.flow.daeun.current) {
      assert.equal(reasons.length, 0, `${r.sample.id}: 지금 대운이 있는데 이유 줄`);
    } else {
      assert.equal(reasons.length, 1, `★${r.sample.id}: 이유 한 줄이 ${reasons.length}`);
      assert.equal(reasons[0].reason, cr, `★${r.sample.id}: 이유 갈래가 트레이스와 다르다`);
      const want = Object.entries(STEP).filter(([k, v]) => /^step\.daeun\.[678]$/.test(k) && v.includes(REASON_WORD[cr]));
      assert.equal(want.length, 1, `★「${REASON_WORD[cr]}」을 말하는 이유 문장이 팩에 하나가 아니다(${want.length})`);
      assert.equal(reasons[0].text, want[0][1], `★${r.sample.id}: 이유 글자가 팩 ${want[0][0]} 가 아니다`);
    }
    /* 3b-1 — 받은 것 줄 넷 · 값 = 입력 · 모르면 「모름」. */
    const inputs = parts('input').filter((n) => n.part === 'input-row');
    assert.deepEqual(inputs.map((n) => n.input), ['birth', 'hour', 'place', 'calendar'], `★${r.sample.id}: 받은 것 줄 차례`);
    const valueOf = (k) => { const n = inputs.find((x) => x.input === k); return n.text.slice(V2.reportInput[k].length).trim(); };
    for (const k of ['birth', 'hour', 'place', 'calendar']) assert.ok(inputs.find((x) => x.input === k).text.startsWith(V2.reportInput[k]), `${r.sample.id}: ${k} 라벨`);
    assert.equal(valueOf('birth'), t.input.birthDate, `★${r.sample.id}: 생일 값`);
    assert.equal(valueOf('hour') === V2.reportInput.unknown, t.input.birthTime === null, `★${r.sample.id}: 시각 「모름」 유무`);
    assert.equal(valueOf('place'), V2.reportInput.unknown, `★${r.sample.id}: 곳 값(앱이 안 받는다)`);
    assert.equal(valueOf('calendar'), V2.reportCalendarValue[t.input.calendar], `★${r.sample.id}: 달력 값`);
    /* 3b-3 — 모르는 것 칩 = confidence 가 unknown 인 시각·곳(층이 설 때). */
    const chips = parts('precision').filter((n) => n.part === 'unknown-chip');
    if (byId.precision) {
      const want = [['hour', t.input.confidence.birthTime], ['place', t.input.confidence.birthPlace]].filter(([, c]) => c === 'unknown').map(([k]) => V2.reportUnknown[k]);
      assert.deepEqual(chips.map((n) => n.text), want, `★${r.sample.id}: 모르는 것 칩`);
    }
    /* R3 — 줄 이름 둘. */
    const rowNames = parts('natal').filter((n) => n.part === 'natal-row').map((n) => n.text);
    assert.deepEqual(rowNames, [V2.reportNatalRow.tenGod, V2.reportNatalRow.stage], `★${r.sample.id}: 십성·십이운성 줄 이름`);
    stat.push(`${r.sample.id} 대운줄 ${daeunRows.length} · 대운알약 ${daeunPills.length} · 빈알약 ${emptyPills.length} · 이유 ${reasons.length} · 받은것 ${inputs.length} · 칩 ${chips.length} · 줄이름 ${rowNames.length}`);
  }
  for (const s of stat) tc.diagnostic(`[P5] ${s}`);
  /* ★양성 대조 — 표본 안에 성별 모름 · 시각 모름이 둘 다 있다(0 이면 이 잠금은 공허하다). */
  assert.ok(rows.some((r) => r.trace.input.gender === null), '★성별 모름 표본이 없다');
  assert.ok(rows.some((r) => r.trace.input.birthTime === null), '★시각 모름 표본이 없다');
});

/**
 * ★P7 — 판정 `0311 §11-2 2` **성별 모름 대운 줄 DOM 모양 == 시각 모름 대운 줄 DOM 모양**(이유 키 값만 다름)
 *   + `§10-3` 세기 배지 줄(8e ① · ② 「못 가름 · strength 4 · uncertain」)을 **안 그린다**.
 * ★구조 비교다 — 태그 · 클래스 · 속성 · 자식 차례를 통째로 대고(`readPage` 의 `daeunShape`), 글자는 안 본다.
 *   ⛔§10-2 「두 줄 알약 끝 x 동일」은 **지웠다**(잴 두 줄이 없다 — §11-1 · 값이 올 일도 없다).
 */
test('P7 ★0311 §11-2 2 — 성별 모름 대운 줄 모양 == 시각 모름 대운 줄 모양(구조 비교) · 세기 배지 줄 0', OPTS, async (tc) => {
  const rows = await walk();
  const hourUnknown = rows.filter((r) => r.trace.flow.daeun.currentReason === 'hour-unknown');
  const genderUnknown = rows.filter((r) => r.trace.flow.daeun.currentReason === 'gender-unknown');
  /* ★양성 대조 — 비교할 두 갈래가 표본에 다 있다(없으면 비교가 공허하다). */
  assert.ok(hourUnknown.length >= 1, '★시각 모름(hour-unknown) 대운 표본이 없다');
  assert.ok(genderUnknown.length >= 2, `★성별 모름(gender-unknown) 대운 표본이 ${genderUnknown.length}`);
  const ref = hourUnknown[0];
  assert.equal(ref.daeunShape.length, 1, `★${ref.sample.id}: 대운 줄 모양 ${ref.daeunShape.length}`);
  for (const r of genderUnknown) {
    assert.equal(r.daeunShape.length, 1, `★${r.sample.id}: 대운 줄 모양 ${r.daeunShape.length}`);
    assert.deepEqual(r.daeunShape[0], ref.daeunShape[0], `★${r.sample.id}: 성별 모름 대운 줄 DOM 모양이 시각 모름(${ref.sample.id})과 다르다`);
  }
  tc.diagnostic(`[P7] 기준 = ${ref.sample.id}(hour-unknown) · 대 본 성별 모름 ${genderUnknown.length}: ${genderUnknown.map((r) => r.sample.id).join(', ')} · 모양 = ${JSON.stringify(ref.daeunShape[0])}`);
  for (const r of rows) {
    /* §10-3 — 세기 배지 줄 0: 판단 층에는 부품이 없거나(용신 있음) 빈 용신 배지 하나뿐이다 · 「strength」·「uncertain」 글자 0. */
    const judgment = r.sections.find((s) => s.id === 'judgment');
    const jParts = judgment ? judgment.nodes.filter((n) => n.kind === 'part') : [];
    const wantJ = r.trace.judgment.yongshin ? 0 : 1;
    assert.equal(jParts.length, wantJ, `★${r.sample.id}: 판단 층 부품 ${jParts.length}(세기 배지가 섰나)`);
    for (const w of ['strength', 'uncertain']) assert.equal(r.text.includes(w), false, `★${r.sample.id}: 화면에 「${w}」`);
  }
});

/**
 * ★★P8 — 잠금 「성별 모름이면 화면에 대운 밴드가 서지 않는다」(판정 `0311 §11-2 3` · 성별 모름 표본 전부 · 시각 있음·없음).
 * ⚠️★HEAD 에서도 초록이다(지금도 알약이 없다) ⇒ 초록만으로는 잠금이 아니다 — **울릴 것을 같은 시험 안에서 만든다**:
 *   성별 모름 트레이스에 **방향별 가짜 `current`**(성별 M · F 로 엔진이 낸 진짜 지금 대운 — 가정 방향 둘)를
 *   주입해 같은 앱 경로(`openReport` → 핀 → 화면)로 그리면 **매 변이마다** 울어야 한다(검출 수 = 변이 수를 단언).
 *   ⛔판정 자를 화면 코드에서 빌리지 않는다 — 부품 속성(`data-report-part="band"` · `data-flow="daeun"`)만 센다.
 * ⚠️안 보는 것: 알약 **밖**의 밴드 표현(글자 속 「좋아요」 등 — 이유 한 줄은 P5 가 팩 글자와 대조한다).
 */
function daeunBandsWhenGenderUnknown(rows) {
  const out = [];
  for (const r of rows) {
    if (r.trace.input.gender !== null) continue;
    const flow = r.sections.find((s) => s.id === 'flow');
    const n = flow ? flow.nodes.filter((x) => x.kind === 'part' && x.part === 'band' && x.flow === 'daeun').length : 0;
    if (n > 0) out.push(`${r.sample.id}${r.mutant ? `+${r.mutant}` : ''}: 대운 알약 ${n}`);
  }
  return out;
}

test('P8 ★★잠금 — 성별 모름이면 대운 밴드 0 · 방향별 가짜 current 변이는 전부 운다(검출력)', { ...OPTS, timeout: 360000 }, async (tc) => {
  const rows = await walk();
  const real = daeunBandsWhenGenderUnknown(rows);
  const gNull = rows.filter((r) => r.trace.input.gender === null);
  assert.ok(gNull.some((r) => r.trace.input.birthTime === null) && gNull.some((r) => r.trace.input.birthTime !== null),
    '★성별 모름 표본이 시각 있음·없음 둘 다를 안 덮는다');
  assert.deepEqual(real, [], `★성별 모름인데 대운 밴드가 섰다: ${real.join(' / ')}`);
  /* 변이 — 방향별 가짜 current(M · F). 시각 있는 진짜 지금 대운을 빌려 시각 없는 표본에도 꽂는다(가짜라서 된다). */
  const fake = {};
  for (const g of ['M', 'F']) {
    fake[g] = judgeToday({ birth: BIRTH, hour: 10, when: WHEN, gender: g }, {}).flow.daeun.current;
    assert.ok(fake[g] && fake[g].favor && fake[g].favor.band, `★성별 ${g} 트레이스에 지금 대운이 없다 — 변이를 못 만든다`);
  }
  const mutants = await walkMutants(SAMPLES.filter((s) => s.gender === null), fake);
  const caught = daeunBandsWhenGenderUnknown(mutants);
  tc.diagnostic(`[P8] 실표본 성별 모름 ${gNull.length} · 대운 알약 선 표본 ${real.length} · 변이 ${mutants.length} · 운 변이 ${caught.length}`);
  for (const c of caught) tc.diagnostic(`[P8]   운 변이: ${c}`);
  assert.equal(mutants.length, gNull.length * 2, '★변이 수 = 성별 모름 표본 × 방향 2');
  assert.equal(caught.length, mutants.length, `★변이 ${mutants.length} 중 ${caught.length} 만 울었다 — 잠금이 눈멀었다`);
});

/** 성별 모름 표본 × 방향(M·F) — 트레이스에 그 방향의 가짜 current 를 꽂은 핀을 **앱 경로**로 그린다. */
async function walkMutants(samples, fake) {
  const { chromium } = await import('playwright');
  const server = await serve();
  const port = server.address().port;
  const browser = await chromium.launch();
  const out = [];
  try {
    for (const s of samples) {
      for (const g of ['M', 'F']) {
        const judge = (input) => {
          const tr = judgeOf(s, input);
          tr.flow.daeun.current = structuredClone(fake[g]);
          return tr;
        };
        const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, locale: 'ko-KR' });
        const seed = { 'lumi:anonId': 'anon_fixed_harness', 'lumi:selfBirth': BIRTH };
        if (Number.isInteger(s.hour)) seed['lumi:selfBirthHour'] = String(s.hour);
        _resetMemory();
        const person = { birth: BIRTH, hour: s.hour };
        const opened = openReport(person, WHEN, { judge, savedAt: WHEN });
        assert.ok(opened.trace.flow.daeun.current, `★${s.id}+${g}: 변이가 핀에 안 실렸다`);
        seed[pinKey(person, WHEN)] = JSON.stringify(opened.pin);
        _resetMemory();
        await ctx.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); } catch { /* 차단 */ } }, seed);
        const page = await ctx.newPage();
        await page.clock.setFixedTime(new Date(`${WHEN}T09:00:00`));
        await page.goto(`http://127.0.0.1:${port}/public/index.html#/v2/report`, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await page.locator('[data-report-section]').first().waitFor({ state: 'attached', timeout: 20000 });
        await page.waitForTimeout(200);
        const got = await readPage(page);
        out.push({ sample: s, mutant: g, trace: opened.trace, ...got });
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
  return out;
}

/**
 * ★P6 — 판정 `0311 §5` 3-c(R4) 표본 맞춤: **뽑음 넷**(시각 × 성별 네 조합)은 카드 층·한 문장 층이 **넷 다** 서고,
 * **안 뽑음 하나**는 둘 다 **섹션째 없다**(규칙 · 09장 §2-d). ⛔한쪽만 서면 층 부재가 결함인지 규칙인지 안 읽힌다.
 */
test('P6 ★0311 3-c — 뽑음 넷 = 카드·한 문장 층 넷 다 · 안 뽑음 하나 = 둘 다 없음(네 조합 전부)', OPTS, async (tc) => {
  const rows = await walk();
  const picked = rows.filter((r) => r.sample.tarot);
  const notPicked = rows.filter((r) => !r.sample.tarot);
  /* ★뽑음 넷 → **다섯**(2026-09-28 · `0313 §3` 리포트-3 — 정방향이 낀 뽑음 `hour+gender-mixed` 하나 더 · P9 가 쓴다). */
  assert.equal(picked.length, 5, `★뽑음 표본이 ${picked.length}`);
  assert.equal(notPicked.length, 1, `★안 뽑음 표본이 ${notPicked.length}`);
  /* 뽑음이 시각 × 성별 네 조합을 **다** 덮는다(다섯째는 hour+gender 조합의 다른 뽑음이다). */
  const combos = new Set(picked.map((r) => `${r.trace.input.birthTime !== null}|${r.trace.input.gender !== null}`));
  assert.equal(combos.size, 4, '★뽑음이 네 조합을 다 안 덮는다');
  for (const r of rows) {
    const ids = r.sections.map((s) => s.id);
    const has = ['tarot', 'final'].map((id) => ids.includes(id));
    tc.diagnostic(`[P6] ${r.sample.id.padEnd(22)} 카드 층 ${has[0] ? 1 : 0} · 한 문장 층 ${has[1] ? 1 : 0} · 핀 ${r.pinState}`);
    assert.deepEqual(has, [r.sample.tarot, r.sample.tarot], `★${r.sample.id}: 카드·한 문장 층 유무가 뽑음과 다르다`);
  }
});
