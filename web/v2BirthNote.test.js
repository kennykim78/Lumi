/**
 * v2 생일 칸 네 면의 **안 읽힌 생일 = 그 칸의 fieldError** 잠금 — ★판정 `0366 §16-2` 1 · 1′ · 2 · design.md §10 계층 1(:314 · :324 form-note 흡수).
 *   (앞 판 `daa091e` 의 「「다음」 바로 위 한 줄(v2-step__note)」 꼴은 **철회** — §16-2 1 · D-VN1. 「다음」 위 게이트 B3 · B5b 는 이 판에 없다.)
 *
 *   면 넷 = 궁합 상대 칸(`#/v2/couple`) · 그 사람 보기(`#/v2/curious`) · 보드(`#/v2/board` · 줄마다) · 두 사람 방 손님(`join.html?room=` · 19b).
 *   입력 = 빈칸 · 덜 적음(199502) — 네 면 · 430 · 360 · 제출 단추 **두 번** · N=3 같은 원자료.
 *   + 궁합 · 그 사람 보기 × {없는 날 19950230 · 미래 20990101} = v1 짝 판정(isEligibleBirth(v,{minAge:10}) · app.js isPlausibleBirth) → 없는 날 `birth.invalid` · 미래 `birth.future`(C199).
 *   + 음력 오류 경로(KR 피커 · 궁합 · 방 손님): 일곱 자리 「다음」 → 음력 → 범위 밖 여덟 자리 「다음」.
 *
 *   ⓐ 보이는 오류 문장 = 안 읽힌 칸 수(한 칸 면 = 1 · 보드 = 줄 수 · 칸마다 1) 이고 전부 `.feedback-field-error` · 칸에 aria-describedby = 그 노드 · aria-invalid=true
 *      (그 밖에 새로 보인 글자 잎 = 0 — 옛 노트가 서면 여기서 운다)
 *   ⓑ 그 노드 = 그 칸 **바로 뒤 형제**(피커가 있으면 칸과 피커 사이 — 음력 오류와 같은 자리)
 *   ⓒ 글 = KO `birth.fillAll` (없는 날 = KO `birth.invalid` · 미래 = KO `birth.future` · C199)
 *   ⓓ 그 칸 input 뒤 그 칸 오류 0 · aria-invalid 0 (보드 = 그 줄만 · 다른 줄 오류는 남는다)
 *   ⓔ 360 빈칸 = 노드 전체가 스크롤 0 의 첫 화면 안(docBottom ≤ 창 높이 − 탭바) · 누른 자리 그대로 = 노드 전체가 창 안
 *   ⓕ 음력 경로 = 노드 하나 · 글 = KO `onboarding.lunarOutOfRange` (fillAll 동시 0)
 *   ⓖ 계산된 색 = base.css `.feedback-field-error` 의 color 값(tokens.css :root 로 풀어 rgb) · 아이콘 바탕 = base.css `.feedback-field-error__icon` 값
 *      (v2 면에서 base.css 가 안 닿으면 운다 · 다크 · 리스킨 = 안 본다)
 *   ⓗ 제외 줄 = 「제외 0」(목록 SURFACES 에서 셈 · 리터럴 0)
 *   집계 = 어긋난 자리 **이름** 수(0 이어야 초록 · 원자료는 진단 줄).
 *
 *   제출 단추 = 접근 이름(role button · KO 그 면 단추 글자)으로 집는다 — 못 찾거나 둘 이상이면 **던진다**(OPEN-1 (163)).
 *   새 글자 잎 = 누르기 전 보이던 요소에 표지 → 누른 뒤 보이는 잎 중 표지 없는 것(클래스 · 글자로 고르지 않는다).
 *
 * ⚠️★이 자가 안 보는 것: VN(달력 피커 0 · 이 자는 KR 컨텍스트 하나) · 다크 · 자판 열린 상태 · 낭독기 실물(aria 속성만 본다) ·
 *   방 손님 · 보드의 판정(무엇을 안 읽힘으로 보나 — 이 판에서 손 0 · 없는 날 방 손님은 안 넣는다) · 방 손님 실서버(목 get 한 응답 · page.route) ·
 *   v1 화면(app.js · join.js v1 폼 · 손 0) · 오류가 선 상태의 묶음 간격(수만 · v2CouplePartnerGroups 는 첫 상태를 문다).
 * ⚠️무겁다(브라우저). playwright 가 없으면 건너뛴다. 서버는 `listen(0)` + error→reject. PNG 는 env `LUMI_VN_OUT` 이 있을 때만 그 자리에.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { stillPage } from './stillHarness.js';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const KO = JSON.parse(await readFile(join(ROOT, 'i18n', 'ko.json'), 'utf8'));
const J = (x) => JSON.stringify(x);
const OUT = process.env.LUMI_VN_OUT || '';

let SKIP = false;
try { await import('playwright'); } catch { SKIP = 'playwright 부재 — 실렌더 검사 불가'; }

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf',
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
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', reject);
      resolve({ server, base: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

/* ── ⓖ 기대 색 — base.css 선언을 tokens.css :root(첫 블록 · 밝은 판)로 푼다. ★모르면 터진다(못 풀면 던진다). ── */
const BASE_CSS = await readFile(join(ROOT, 'public', 'assets', 'base.css'), 'utf8');
const TOKENS_CSS = await readFile(join(ROOT, 'public', 'assets', 'tokens.css'), 'utf8');
function ruleDecl(css, selector, prop) {
  const at = css.indexOf(`\n${selector} {`);
  if (at < 0) throw new Error(`base.css 에 규칙 없음 — ${selector}`);
  const body = css.slice(at, css.indexOf('}', at));
  const m = new RegExp(`[\\n;{]\\s*${prop}\\s*:\\s*([^;]+);`).exec(body);
  if (!m) throw new Error(`base.css ${selector} 에 ${prop} 없음`);
  return m[1].trim();
}
function rootVars(css) {
  const at = css.indexOf(':root {');
  if (at < 0) throw new Error('tokens.css :root 없음');
  const body = css.slice(at, css.indexOf('\n}', at));
  const out = {};
  for (const m of body.matchAll(/(--[A-Za-z0-9-]+)\s*:\s*([^;]+);/g)) out[m[1]] = m[2].trim();
  return out;
}
const ROOT_VARS = rootVars(TOKENS_CSS);
function resolveVar(v, depth = 0) {
  if (depth > 8) throw new Error(`var 풀기 깊이 초과 — ${v}`);
  const s = v.trim();
  const m = /^var\(\s*(--[A-Za-z0-9-]+)\s*(?:,\s*([\s\S]*))?\)$/.exec(s);
  if (!m) return s;
  if (Object.prototype.hasOwnProperty.call(ROOT_VARS, m[1])) return resolveVar(ROOT_VARS[m[1]], depth + 1);
  if (m[2] !== undefined) return resolveVar(m[2], depth + 1);
  throw new Error(`tokens.css :root 에 없고 폴백도 없음 — ${m[1]}`);
}
function hexToRgb(hex) {
  const m = /^#([0-9A-Fa-f]{6})$/.exec(hex);
  if (!m) throw new Error(`hex 꼴이 아니다 — ${hex}`);
  const n = parseInt(m[1], 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}
export const WANT_COLOR = hexToRgb(resolveVar(ruleDecl(BASE_CSS, '.feedback-field-error', 'color')));
export const WANT_ICON_BG = hexToRgb(resolveVar(ruleDecl(BASE_CSS, '.feedback-field-error__icon', 'background-color')));

const SEED = {
  'lumi:anonId': 'anon_fixed_0366vn', 'lumi:ageConfirmed': '1', 'lumi:selfBirth': '1990-05-17', 'lumi:selfBirthHour': '10',
  'lumi:flagOverrides': J({ v2CoupleDoor: true }),
};
const GUEST_SEED = { 'lumi:anonId': 'anon_fixed_0366vn_guest' };

/** 면 넷 — 주소 · 생년월일 칸 선택자 · 제출 단추 이름(KO) · 칸 입력 뒤 걷힘을 문다? · 달력 피커(KR)가 있나. */
export const SURFACES = Object.freeze([
  Object.freeze({ id: 'couple', path: '/public/index.html#/v2/couple', births: '#v2c-target', go: KO.v2steps.next, clearsOnInput: true, picker: true }),
  Object.freeze({ id: 'curious', path: '/public/index.html#/v2/curious', births: '#v2cur-target', go: KO.v2steps.next, clearsOnInput: true, picker: false }),
  Object.freeze({ id: 'board', path: '/public/index.html#/v2/board', births: '[id^="v2b-member"]', go: KO.v2steps.boardStart, clearsOnInput: true, picker: false }),
  Object.freeze({ id: 'room', path: '/public/join.html?room=vn2fake', births: '#v2r-guest', go: KO.v2room.joinCta, clearsOnInput: true, picker: true, guest: true }),
]);
const BASE_CASES = Object.freeze([
  Object.freeze({ id: 'short', value: '199502', want: KO.birth.fillAll, clear: '1' }),
  Object.freeze({ id: 'empty', value: '', want: KO.birth.fillAll, clear: '1' }),
]);
/* 없는 날 · 미래 = v1 짝 판정(§16-2 2) — 궁합 · 그 사람 보기만(보드 · 방 손님 판정 손 0). 칸이 꽉 찼으니(maxLength) 걷기는 지우기 한 번. */
const PAIR_CASES = Object.freeze([
  Object.freeze({ id: 'noday', value: '19950230', want: KO.birth.invalidDay.replace('{year}', '1995').replace('{month}', '2').replace('{days}', '28'), clear: ['End', 'Backspace'] }),
  /* C199(판정 0400 §6) — 미래는 제 문장 birth.future(옛 birth.invalid 의 「(미래 날짜는…)」 꼬리가 갈라져 나갔다) · 없는 날은 그대로 birth.invalid. */
  Object.freeze({ id: 'future', value: '20990101', want: KO.birth.future, clear: ['End', 'Backspace'] }),
]);
const PAIR_SURFACES = Object.freeze(['couple', 'curious']);
const SIZES = Object.freeze([[430, 932], [360, 800]]);

for (const s of SURFACES) if (typeof s.go !== 'string' || !s.go) throw new Error(`KO 단추 글자 없음 — ${s.id}`);
for (const k of ['fillAll', 'invalid', 'future']) if (typeof KO.birth[k] !== 'string' || !KO.birth[k]) throw new Error(`KO birth.${k} 없음`);
for (const k of ['lunarOutOfRange', 'calendarLunar']) if (typeof KO.onboarding[k] !== 'string' || !KO.onboarding[k]) throw new Error(`KO onboarding.${k} 없음`);

/** 누르기 전 — **보이는** 요소에 표지(숨어 있다가 선 줄도 「새 줄」 로 잡히게). */
function markBefore() {
  const vis = (el) => {
    const b = el.getBoundingClientRect();
    if (b.height <= 0 || b.width <= 0) return false;
    for (let e = el; e; e = e.parentElement) {
      if (e.hidden) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  for (const el of document.querySelectorAll('body *')) if (vis(el)) el.setAttribute('data-vn-before', '');
  return true;
}

/** 칸마다 오류 노드 · aria · 자리 · 색 + 그 밖 새 글자 잎(페이지 안 · 바깥 변수 0). */
function probe(arg) {
  const { sel, goName } = arg;
  const r1 = (x) => Math.round(x * 10) / 10;
  const vis = (el) => {
    if (!el || !el.isConnected) return false;
    const b = el.getBoundingClientRect();
    if (b.height <= 0 || b.width <= 0) return false;
    for (let e = el; e; e = e.parentElement) {
      if (e.hidden) return false;
      const cs = getComputedStyle(e);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  const tab = document.querySelector('nav.tabbar');
  const tabH = tab && vis(tab) ? tab.getBoundingClientRect().height : 0;
  const firstScreenEnd = innerHeight - tabH;
  const allCaps = [...document.querySelectorAll('.feedback-field-error')].filter(vis);
  const fields = [...document.querySelectorAll(sel)].filter(vis).map((input) => {
    const caps = allCaps.filter((c) => c.parentElement === input.parentElement);
    const cap = caps[0] || null;
    const desc = input.getAttribute('aria-describedby');
    const target = desc ? document.getElementById(desc) : null;
    const b = cap ? cap.getBoundingClientRect() : null;
    const msg = cap ? cap.querySelector('.feedback-field-error__msg') : null;
    const icon = cap ? cap.querySelector('.feedback-field-error__icon') : null;
    return {
      caps: caps.length,
      invalid: input.getAttribute('aria-invalid'),
      points: !!(cap && target === cap),
      describedText: target ? target.textContent : null,
      role: cap ? cap.getAttribute('role') : null,
      adjacent: !!(cap && cap.previousElementSibling === input),
      text: msg ? msg.textContent : null,
      viewTop: b ? r1(b.top) : null, viewBottom: b ? r1(b.bottom) : null,
      docTop: b ? r1(b.top + scrollY) : null, docBottom: b ? r1(b.bottom + scrollY) : null,
      color: cap ? getComputedStyle(cap).color : null,
      iconBg: icon ? getComputedStyle(icon).backgroundColor : null,
    };
  });
  const other = [...document.querySelectorAll('body *')]
    .filter((el) => !el.hasAttribute('data-vn-before') && el.children.length === 0 && el.textContent.trim() && vis(el) && !el.closest('.feedback-field-error') && !el.closest('.birth-picker'))
    .map((el) => el.textContent.trim());
  const goCount = [...document.querySelectorAll('button')].filter((x) => vis(x) && x.textContent.trim() === goName).length;
  return { fields, errNodes: allCaps.length, other, goCount, scrollY: r1(scrollY), tabH: r1(tabH), firstScreenEnd: r1(firstScreenEnd) };
}

/**
 * 한 회차의 어긋난 자리 이름(집계 = 이름 수 · 순수 몸).
 * @param {string} tag
 * @param {{id:string, clearsOnInput:boolean}} surface
 * @param {{fields:object[], errNodes:number, other:string[], firstScreenEnd:number}} after 누른 뒤
 * @param {{fields:object[]}} afterInput 첫 칸 input 뒤
 * @param {number} w 창 너비
 * @param {{id:string, want:string}} c 입력
 */
export function misses(tag, surface, after, afterInput, w, c) {
  const out = [];
  const nF = after.fields.length;
  if (!Number.isInteger(nF) || nF < 1) throw new Error(`${tag}: 칸 ${J(nF)} — 칸을 못 찾았다`);
  if (!afterInput || !Array.isArray(afterInput.fields)) throw new Error(`${tag}: afterInput 원자료가 없다`);
  /* ⓐ 문장 수 = 안 읽힌 칸 수 · 그 밖 새 글자 0 · 칸마다 노드 1 · describedby · aria-invalid */
  if (after.errNodes + after.other.length !== nF) out.push(`${tag} a-count ${after.errNodes + after.other.length}≠${nF}`);
  if (after.other.length) out.push(`${tag} a-other ${J(after.other)}`);
  after.fields.forEach((f, k) => {
    if (f.caps !== 1) out.push(`${tag} a-caps f${k} ${f.caps}`);
    if (f.caps === 1 && !f.points) out.push(`${tag} a-describedby f${k}`);
    if (f.invalid !== 'true') out.push(`${tag} a-invalid f${k} ${J(f.invalid)}`);
    if (f.caps === 1 && f.role !== 'alert') out.push(`${tag} a-role f${k} ${J(f.role)}`);
    /* ⓑ 칸 바로 뒤 형제 */
    if (f.caps === 1 && !f.adjacent) out.push(`${tag} b-place f${k}`);
    /* ⓒ 글 */
    if (f.caps === 1 && f.text !== c.want) out.push(`${tag} c-text f${k} ${J(f.text)}`);
    /* ⓖ 색 */
    if (f.caps === 1 && f.color !== WANT_COLOR) out.push(`${tag} g-color f${k} ${f.color}≠${WANT_COLOR}`);
    if (f.caps === 1 && f.iconBg !== WANT_ICON_BG) out.push(`${tag} g-icon f${k} ${f.iconBg}≠${WANT_ICON_BG}`);
    /* 칸 노드가 없으면 ⓑ ⓒ ⓖ 는 잴 것이 없다 — 「none」 으로 이름을 남긴다(조용히 빠지지 않게). */
    if (f.caps !== 1) out.push(`${tag} b-place f${k} none`, `${tag} c-text f${k} none`, `${tag} g-color f${k} none`);
    /* ⓔ 360 빈칸 */
    if (w === 360 && c.id === 'empty' && f.caps === 1) {
      if (!(f.docBottom <= after.firstScreenEnd) || f.docTop < 0) out.push(`${tag} e-firstScreen f${k} ${f.docTop}..${f.docBottom}>${after.firstScreenEnd}`);
      if (f.viewTop < 0 || f.viewBottom > after.firstScreenEnd) out.push(`${tag} e-view f${k} ${f.viewTop}..${f.viewBottom}>${after.firstScreenEnd}`);
    }
  });
  /* ⓓ 첫 칸 input 뒤 — 그 칸 0 · 다른 칸(보드 줄)은 남음 */
  if (afterInput.fields.length !== nF) out.push(`${tag} d-fields ${afterInput.fields.length}≠${nF}`);
  afterInput.fields.forEach((f, k) => {
    if (k === 0) {
      if (surface.clearsOnInput && (f.caps !== 0 || f.invalid !== null)) out.push(`${tag} d-clear f0 caps ${f.caps} invalid ${J(f.invalid)}`);
    } else if (after.fields[k] && after.fields[k].caps === 1 && f.caps !== 1) out.push(`${tag} d-kept f${k} ${f.caps}`);
  });
  if (surface.clearsOnInput && afterInput.other.length) out.push(`${tag} d-other ${J(afterInput.other)}`);
  return out;
}

/** ★제외 목록(실행 규칙 5) — 칸 입력 뒤 걷힘을 안 무는 면. 수는 목록에서 센다(리터럴 0). */
const EXCLUDED = SURFACES.filter((s) => !s.clearsOnInput).map((s) => s.id);
export const excludedLine = () => `제외 ${EXCLUDED.length} = 칸 입력 뒤 걷힘을 안 무는 면 · 0366 §16-2 1′ (${EXCLUDED.join(',')})`;

test('misses — 순수 몸: 칸마다 노드 1 · 칸 뒤 · 글 · 색 · 입력 뒤 0 · 360 빈칸 첫 화면 · 어긋나면 이름 · ⓗ 제외 0', (t) => {
  t.diagnostic(excludedLine());
  assert.equal(EXCLUDED.length, 0, `★ⓗ ${excludedLine()}`);
  const f = (o = {}) => ({ caps: 1, invalid: 'true', points: true, role: 'alert', adjacent: true, text: KO.birth.fillAll,
    viewTop: 300, viewBottom: 320, docTop: 300, docBottom: 320, color: WANT_COLOR, iconBg: WANT_ICON_BG, ...o });
  const clean = (o = {}) => ({ caps: 0, invalid: null, ...o });
  const empty = { id: 'empty', want: KO.birth.fillAll };
  const ok = { fields: [f()], errNodes: 1, other: [], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[0], ok, { fields: [clean()], other: [] }, 360, empty), []);
  /* 옛 꼴(「다음」 위 노트) — 칸 노드 0 · 새 글자 1 · aria 0 */
  const old = { fields: [{ caps: 0, invalid: null, points: false }], errNodes: 0, other: [KO.birth.fillAll], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[0], old, { fields: [clean()], other: [] }, 430, empty).map((x) => x.split(' ')[1]),
    ['a-other', 'a-caps', 'a-invalid', 'b-place', 'c-text', 'g-color']);
  /* 자리 · 글 · 색 · describedby · role · 360 화면 밖 */
  const bad = { fields: [f({ adjacent: false, text: 'x', color: 'rgb(0, 0, 0)', iconBg: 'rgb(0, 0, 0)', points: false, role: null, docBottom: 900, viewBottom: 900 })],
    errNodes: 1, other: [], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[0], bad, { fields: [clean()], other: [] }, 360, empty).map((x) => x.split(' ')[1]),
    ['a-describedby', 'a-role', 'b-place', 'c-text', 'g-color', 'g-icon', 'e-firstScreen', 'e-view']);
  /* 보드 두 줄 — 첫 줄만 걷히고 둘째는 남아야 */
  const two = { fields: [f(), f()], errNodes: 2, other: [], firstScreenEnd: 700 };
  assert.deepEqual(misses('t', SURFACES[2], two, { fields: [clean(), f()], other: [] }, 430, empty), []);
  assert.deepEqual(misses('t', SURFACES[2], two, { fields: [f(), f()], other: [] }, 430, empty).map((x) => x.split(' ')[1]), ['d-clear']);
  assert.deepEqual(misses('t', SURFACES[2], two, { fields: [clean(), clean()], other: [] }, 430, empty).map((x) => x.split(' ')[1]), ['d-kept']);
  /* 문장 둘(쌓임) */
  assert.deepEqual(misses('t', SURFACES[0], { ...ok, errNodes: 2 }, { fields: [clean()], other: [] }, 430, empty).map((x) => x.split(' ')[1]), ['a-count']);
  assert.throws(() => misses('t', SURFACES[0], { ...ok, fields: [] }, { fields: [], other: [] }, 360, empty), /칸을 못 찾았다/);
  assert.throws(() => misses('t', SURFACES[0], ok, undefined, 360, empty), /원자료가 없다/);
});

/** (170) 대조 생일 — 읽히는 생일. join 몸의 birth 글자에서 숫자만 뽑아 견준다. */
const T170_CONTROL = '19900101';
/** join 요청의 몸에서 birth 숫자열을 읽는다. join 이 아니면 null · 몸을 못 읽으면 '' (= 대조가 아닌 쪽으로 센다). */
function joinBirthOf(req) {
  const u = new URL(req.url());
  if (req.method() !== 'POST' || !/room\.php$/.test(u.pathname) || u.searchParams.get('action') !== 'join') return null;
  try { return String(JSON.parse(req.postData() || '{}').birth || '').replace(/\D/g, ''); } catch { return ''; }
}

/** 컨텍스트 하나 — 시계 고정 · 시드 · 방 손님이면 목 get 한 응답. */
async function openSurface(browser, s, w, h, lang = 'ko') {
  const { fixedContextOptions, fixClock, FIXED_DATE } = await import('../tools/harness-clock.mjs');
  const ctx = await browser.newContext(fixedContextOptions({ viewport: { width: w, height: h }, ...(lang === 'vi' ? { locale: 'vi-VN' } : {}) }));
  await stillPage(ctx);
  await fixClock(ctx);
  await ctx.addInitScript((seed) => {
    if (sessionStorage.getItem('__seeded')) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v);
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    sessionStorage.setItem('__seeded', '1');
  }, { ...(s.guest ? GUEST_SEED : SEED), ...(lang === 'vi' ? { 'lumi:lang': 'vi', 'lumi:flagOverrides': J(OLD_VN_FLAGS) } : {}) });
  if (s.guest) {
    const room = { id: 'vn2fake', code: '123456', hostId: 'h', kind: 'pair', day: FIXED_DATE, nextPollMs: 2500,
      members: [{ id: 'h', nickname: null, birth: '1990-05-17', hour: null, cal: null }] };
    await ctx.route('**/api/room.php?action=get*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: J(room) }));
  }
  /* ★(170) 방 손님 면 = join 요청 기록(POST · action=join) + 목 응답. 요청은 막지 않고 세어 둔다 — 0 이어야 할 때 0 인지를 이름으로 든다. */
  const joins = [];   // [{ birth, t }] — ★몸(생일 글자)으로 센다: 무효 생일 join 과 대조 생일 join 은 몸이 다르다(0372 §2)
  if (s.guest) {
    await ctx.route((u) => /room\.php$/.test(u.pathname) && u.searchParams.get('action') === 'join', (r) => {
      joins.push({ birth: joinBirthOf(r.request()), t: Date.now() });
      return r.fulfill({ status: 200, contentType: 'application/json', body: J({ roomId: 'vn2fake', memberId: 'g_t170' }) });
    });
  }
  const page = await ctx.newPage();
  /* ★0366 VN3: 제출이 오류 칸을 굴린다(revealFieldError) — smooth 굴림 도중을 재면 N=3 이 흔들린다(실측: scrollY 86↔66). 이 파일 전부 reduced-motion(즉시 'auto')로 잰다. */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).split('\n')[0]));
  return { ctx, page, errors, joins };
}

async function goButton(page, s, tag) {
  const go = page.getByRole('button', { name: s.go, exact: true });
  const n = await go.count();
  if (n !== 1) throw new Error(`${tag}: 제출 단추 ${n} 개(1 이어야) — 「${s.go}」`);   // ★모르면 터진다(OPEN-1 (163))
  return go;
}

test('ⓐ~ⓔ ⓖ ★v2 생일 칸 네 면 — 안 읽힌 생일 = 그 칸 fieldError(fillAll · 없는 날/미래 = invalid) · 칸 뒤 · 입력 뒤 걷힘 · 360 빈칸 첫 화면 · 색 · N=3', { skip: SKIP, timeout: 900000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { clockBanner } = await import('../tools/harness-clock.mjs');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  t.diagnostic(clockBanner());
  t.diagnostic(`기대 색 ${WANT_COLOR} · 아이콘 바탕 ${WANT_ICON_BG} (base.css → tokens.css :root)`);
  if (OUT) await mkdir(OUT, { recursive: true });
  const names = [];
  let runs = 0;
  try {
    for (const [w, h] of SIZES) {
      for (const s of SURFACES) {
        const cases = PAIR_SURFACES.includes(s.id) ? [...BASE_CASES, ...PAIR_CASES] : BASE_CASES;
        for (const c of cases) {
          const tag = `${w}-${s.id}-${c.id}`;
          const rounds = [];
          for (let i = 0; i < 3; i += 1) {
            const { ctx, page, errors } = await openSurface(browser, s, w, h);
            try {
              await page.goto(`${base}${s.path}`, { waitUntil: 'domcontentloaded' });
              await page.locator(s.births).first().waitFor({ state: 'visible', timeout: 20000 });
              await page.evaluate(fontsInPage);
              await page.evaluate(() => window.scrollTo(0, 0));
              const go = await goButton(page, s, tag);
              const birthN = await page.locator(s.births).count();
              /* 빈칸 = 칸을 **안 건드리고** 누른다(칸을 누르면 달력 피커가 열려 「다음」 자리가 바뀐다). */
              if (c.value) for (let k = 0; k < birthN; k += 1) await page.locator(s.births).nth(k).fill(c.value);
              await page.evaluate(markBefore);
              await go.click();
              /* 둘째 누름 = 쌓임 검사 — 첫 누름에 폼이 걷혔으면(안 읽혀야 할 생일로 걸음이 섰다) 이름으로 적고 이 판은 끝(던지지 않는다). */
              await page.waitForTimeout(150);
              if (await go.isVisible()) {
                await go.click({ timeout: 3000 }).catch(async (e) => { if (await go.isVisible()) throw e; });   // 누르는 사이 걷혔으면 = 걸음이 섰다(아래 goCount 가 적는다)
              }
              await page.waitForTimeout(150);
              const after = await page.evaluate(probe, { sel: s.births, goName: s.go });
              if (after.goCount !== 1) {
                rounds.push({ advanced: after.goCount, errors: [...errors] });
                runs += 1;
                continue;
              }
              if (OUT && i === 0 && c.id === 'empty') await page.screenshot({ path: join(OUT, `${tag}.png`) });
              for (const key of [].concat(c.clear)) await page.locator(s.births).first().press(key);   // 칸 끝에서 지우기(커서가 앞이면 지우기가 사건을 안 낸다)
              await page.waitForTimeout(50);
              const afterInput = await page.evaluate(probe, { sel: s.births, goName: s.go });
              rounds.push({ after, afterInput: { fields: afterInput.fields.map((f) => ({ caps: f.caps, invalid: f.invalid })), other: afterInput.other }, errors: [...errors] });
              runs += 1;
            } finally {
              await ctx.close();
            }
          }
          assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
          assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
          const m = rounds[0];
          t.diagnostic(`${tag} ${J(m)}`);
          /* pageerror 는 던지지 않고 이름으로(안 읽혀야 할 생일이 엔진까지 간 흔적일 수 있다 — 1fb14f6 미래 2099 = solarterms 범위 밖). */
          for (const e of m.errors) names.push(`${tag} pageerror ${J(e)}`);
          if (m.advanced !== undefined) { names.push(`${tag} a-advanced 제출 단추 ${m.advanced} — 폼이 걷히고 걸음이 섰다`); continue; }
          for (const x of misses(tag, s, m.after, m.afterInput, w, c)) names.push(x);
        }
      }
    }
    t.diagnostic(`판 ${runs} · 어긋난 자리 ${names.length}`);
    t.diagnostic(excludedLine());
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★생일 칸 fieldError 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});

test('ⓕ ★음력 오류 경로(KR 피커 · 궁합 · 방 손님) — 일곱 자리 「다음」 → 음력 → 범위 밖 「다음」 = 노드 하나 · 음력 문장 · fillAll 동시 0 · N=3', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const names = [];
  try {
    for (const [w, h] of SIZES) {
      for (const s of SURFACES.filter((x) => x.picker)) {
        const tag = `${w}-${s.id}-lunar`;
        const rounds = [];
        for (let i = 0; i < 3; i += 1) {
          const { ctx, page, errors } = await openSurface(browser, s, w, h);
          try {
            await page.goto(`${base}${s.path}`, { waitUntil: 'domcontentloaded' });
            await page.locator(s.births).first().waitFor({ state: 'visible', timeout: 20000 });
            const go = await goButton(page, s, tag);
            const field = page.locator(s.births).first();
            await field.fill('1930010');
            await go.click();
            await page.waitForTimeout(50);
            const lunar = page.getByRole('radio', { name: KO.onboarding.calendarLunar, exact: true });
            const ln = await lunar.count();
            if (ln !== 1) throw new Error(`${tag}: 음력 고름 ${ln} 개(1 이어야)`);
            await lunar.click();
            await field.fill('19300101');
            await page.evaluate(markBefore);
            await go.click();
            await page.waitForTimeout(100);
            const after = await page.evaluate(probe, { sel: s.births, goName: s.go });
            const fillAllSeen = await page.evaluate((txt) => document.body.innerText.split(txt).length - 1, KO.birth.fillAll);
            assert.deepEqual(errors, [], `pageerror ${tag}`);
            rounds.push({ after, fillAllSeen });
          } finally {
            await ctx.close();
          }
        }
        assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
        assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
        const m = rounds[0];
        t.diagnostic(`${tag} ${J(m)}`);
        const f0 = m.after.fields[0];
        if (!f0) throw new Error(`${tag}: 칸을 못 찾았다`);
        if (m.after.errNodes !== 1) names.push(`${tag} f-nodes ${m.after.errNodes}`);
        if (f0.caps !== 1) names.push(`${tag} f-caps ${f0.caps}`);
        if (f0.text !== KO.onboarding.lunarOutOfRange) names.push(`${tag} f-text ${J(f0.text)}`);
        if (m.fillAllSeen !== 0) names.push(`${tag} f-fillAll ${m.fillAllSeen}`);
      }
    }
    t.diagnostic(`어긋난 자리 ${names.length}`);
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★음력 경로 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});

/* ══ ⓘ ★0366 VN3 — 제출이 생일 오류를 세운 순간 **그 칸이 창 안으로** 온다(굴리기 + 포커스) · design.md §10 계층 1 · 판정 0366 §17-2 1 ══
 *
 * ★ⓔ(위)가 초록이었는데 WR 걷기(360-199502-next2.png · 430-199502-next2.png)에서 오류 줄이 창 밖이었던 까닭 — **관측 창이 좁았다**
 *   (원인 = 위 코드를 읽은 추정 · ⓔ 본문 외 실측은 이 ⓘ 의 HEAD 빨강):
 *   ① ⓔ 의 「창 안」 단언(misses 의 e-firstScreen · e-view)은 `w === 360 && c.id === 'empty'` 한 칸에만 걸린다 — 199502(short)에는 창 단언이 **없다**.
 *   ② 그 한 칸도 칸을 **안 건드리고**(달력 패널 닫힘) `scrollTo(0,0)` 에서 누른다 → 오류 줄은 처음부터 첫 화면 안이라 **굴리지 않아도 초록**.
 *   ③ 199502 를 치면 달력 패널이 펼쳐져 「다음」 이 칸에서 멀어지고(문서 ~1333), 사람은 「다음」이 보이게 굴려 누른다 → 칸 · 오류 줄은 위로 나간다.
 *   이 ⓘ 는 그 상태(패널 열림 · 「다음」을 창 아래쪽에 두고 누름)를 잰다. 방 손님(칸이 첫 화면 위) · 빈칸 패널 닫힘 = 대조군.
 *   reduced-motion 에뮬(behavior 'auto' = 즉시)로 잰다 — smooth 는 기다림이 필요하다(N=3 같음을 위해).
 *   ⚠️이 자가 안 보는 것: smooth 굴림 중간 프레임 · 자판이 열린 폭 · VN 달력 없는 컨텍스트.
 *   ⚠️음력 오류 · 양력 없는 날 · 미래 = **피커 실시간 갈래**(누르기 전부터 피커가 오류를 세운다) — 이 ⓘ 의 입력({199502 · 빈칸})은 그 갈래를 안 지난다
 *      → 제출 때 reveal(0366 VN3b)은 아래 **ⓙ** 가 잰다 · 입력 중 화면 뜀 0 은 **ⓚ** 가 잠근다 · 보드 첫 오류 줄은 **ⓘ2** 가 잰다.
 */
export const REVEAL_SURFACES = Object.freeze(SURFACES.map((s) => s.id));
export const REVEAL_CASES = Object.freeze([
  Object.freeze({ id: 'short', value: '199502' }),
  Object.freeze({ id: 'empty', value: '' }),
]);

/** 누른 뒤 원자료 → 어긋난 자리 이름(순수 몸). raw = { capCount, viewTop, viewBottom, firstScreenEnd, focusOk, goInViewBefore }. */
export function revealMisses(tag, raw) {
  const out = [];
  if (!raw.goInViewBefore) out.push(`${tag} pre-go-not-in-view`);
  if (raw.capCount !== 1) { out.push(`${tag} i-cap ${raw.capCount}`); return out; }
  if (raw.viewTop < 0) out.push(`${tag} i-above ${raw.viewTop}`);
  if (raw.viewBottom > raw.firstScreenEnd) out.push(`${tag} i-below ${raw.viewBottom}>${raw.firstScreenEnd}`);
  if (!raw.focusOk) out.push(`${tag} i-focus`);
  return out;
}

/** 누르기 전 — 「다음」을 창 아래쪽(탭바 위 8px)에 두도록 최소로 굴린다(사람이 단추가 보이게 굴려 누르는 자리). */
function placeGoAtBottom(arg) {
  const tab = document.querySelector('nav.tabbar');
  const tabH = tab && tab.getBoundingClientRect().height > 0 ? tab.getBoundingClientRect().height : 0;
  const el = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === arg.goName);
  const b = el.getBoundingClientRect();
  const want = innerHeight - tabH - 8;
  window.scrollBy(0, b.bottom - want);
  const a = el.getBoundingClientRect();
  return { inView: a.top >= 0 && a.bottom <= innerHeight - tabH, docH: Math.round(document.documentElement.scrollHeight) };
}

function probeReveal(arg) {
  const tab = document.querySelector('nav.tabbar');
  const tabH = tab && tab.getBoundingClientRect().height > 0 ? tab.getBoundingClientRect().height : 0;
  const fields = [...document.querySelectorAll(arg.sel)];
  const target = fields[fields.length - 1];
  const caps = [...document.querySelectorAll('.feedback-field-error')].filter((c) => c.parentElement === target.parentElement);
  const b = caps[0] ? caps[0].getBoundingClientRect() : null;
  return {
    capCount: caps.length,
    viewTop: b ? Math.round(b.top * 10) / 10 : null,
    viewBottom: b ? Math.round(b.bottom * 10) / 10 : null,
    firstScreenEnd: innerHeight - tabH,
    focusOk: document.activeElement === target,
  };
}

test('ⓘ revealMisses — 순수 몸: 창 위 · 창 아래 · 포커스 · 노드 수 · 단추가 안 보이던 전제 — 어긋나면 이름', () => {
  const ok = { capCount: 1, viewTop: 300, viewBottom: 320, firstScreenEnd: 700, focusOk: true, goInViewBefore: true };
  assert.deepEqual(revealMisses('t', ok), []);
  assert.deepEqual(revealMisses('t', { ...ok, viewTop: -40, viewBottom: -20 }).map((x) => x.split(' ')[1]), ['i-above']);
  assert.deepEqual(revealMisses('t', { ...ok, viewTop: 900, viewBottom: 920 }).map((x) => x.split(' ')[1]), ['i-below']);
  assert.deepEqual(revealMisses('t', { ...ok, focusOk: false }).map((x) => x.split(' ')[1]), ['i-focus']);
  assert.deepEqual(revealMisses('t', { ...ok, capCount: 0 }).map((x) => x.split(' ')[1]), ['i-cap']);
  assert.deepEqual(revealMisses('t', { ...ok, goInViewBefore: false }).map((x) => x.split(' ')[1]), ['pre-go-not-in-view']);
});

test('ⓘ ★v2 생일 칸 네 면 — 달력 패널이 펼쳐진 채 「다음」을 눌러도 오류 줄이 창 안 · 그 칸에 포커스(reduced-motion 즉시 굴림) · 360/430 × {199502 · 빈칸} · N=3', { skip: SKIP, timeout: 900000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const names = [];
  try {
    for (const [w, h] of SIZES) {
      for (const s of SURFACES) {
        for (const c of REVEAL_CASES) {
          const tag = `${w}-${s.id}-${c.id}`;
          const rounds = [];
          for (let i = 0; i < 3; i += 1) {
            const { ctx, page, errors } = await openSurface(browser, s, w, h);
            try {
              await page.goto(`${base}${s.path}`, { waitUntil: 'domcontentloaded' });
              await page.locator(s.births).first().waitFor({ state: 'visible', timeout: 20000 });
              await page.evaluate(() => window.scrollTo(0, 0));
              const go = await goButton(page, s, tag);
              const loc = page.locator(s.births);
              const n = await loc.count();
              /* 보드 = 앞 줄은 읽히는 생일 · 마지막 줄만 입력값(둘째 줄만 빈칸/덜 적음). 나머지 면 = 한 칸에 입력값(빈칸은 안 건드림). */
              for (let k = 0; k < n - 1; k += 1) await loc.nth(k).fill('19900101');
              if (c.value) await loc.nth(n - 1).fill(c.value);
              await page.waitForTimeout(100);
              /* ★글꼴 적재 대기 — 고정 안 한 상태 변수였다(0366 VN3 FT5 실측: 360-room-short docH 1207↔1203 = 폴백 글꼴 줄높이 4px · 글꼴 1.5초 지연 재현에서 1203, 대기 뒤 1207).
                 칸을 채우면 달력 패널이 새 글자를 부르므로 **채운 뒤**에 기다린다(굴림 · 측정 전). */
              await page.evaluate(fontsInPage);
              const placed =await page.evaluate(placeGoAtBottom, { goName: s.go });
              await go.click();
              await page.waitForTimeout(100);
              const raw = await page.evaluate(probeReveal, { sel: s.births });
              rounds.push({ ...raw, goInViewBefore: placed.inView, docH: placed.docH, errors: [...errors] });
            } finally {
              await ctx.close();
            }
          }
          assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
          assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
          t.diagnostic(`${tag} ${J(rounds[0])}`);
          for (const e of rounds[0].errors) names.push(`${tag} pageerror ${J(e)}`);
          for (const x of revealMisses(tag, rounds[0])) names.push(x);
        }
      }
    }
    t.diagnostic(`어긋난 자리 ${names.length}`);
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★제출 때 오류 칸 창 안 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});

/* ══ ⓙ ★0366 VN3b — **피커가 실시간으로 세운 오류**도 제출 때 그 칸이 창 안으로 온다(굴리기 + 포커스) · 판정 0366 §19-2 D1′ ══
 *
 * ⓘ(위)는 입력 {199502 · 빈칸} 이라 「누르기 **전**부터 피커가 오류를 세운」 갈래(양력 없는 날 · 미래 · 음력 범위 밖 · 음력 없는 날)를 안 지난다
 *   (qa-VN3 덧 ①②: 창 밖 KR 15 · VN 2 · 포커스 어긋남 KR 16 · VN 4). 이 ⓙ 는 그 갈래만 잰다.
 *   면 = 피커가 있는 곳 셋(KR 궁합 · KR 방 손님 · VN 방 손님) × 360/430 × {19950230 · 20990101 · 음력 19300101 · 음력 19950231}.
 *   VN 은 음력 고름이 없다(radio 0) → 그 두 칸은 NA 로 세어 진단 줄에 찍는다(이름 아님).
 *   창 안 = 오류 노드(.feedback-field-error) 전체가 viewTop ≥ 0 ∧ viewBottom ≤ innerHeight − 탭바(ⓘ 의 식 그대로) · 포커스 = 그 칸.
 *   누르기 전에 피커 오류 노드가 **이미 서 있어야** 한다(전제 pre-no-rt-cap · 안 서 있으면 이 자가 갈래를 못 지난 것).
 * ⚠️이 자가 안 보는 것: smooth 굴림 중간 프레임 · 자판 열린 폭 · 다크 · 실기기.
 */
export const J_SURFACES = Object.freeze([
  Object.freeze({ key: 'couple', lang: 'ko' }),
  Object.freeze({ key: 'room', lang: 'ko' }),
  Object.freeze({ key: 'room', lang: 'vi' }),
]);
export const J_CASES = Object.freeze([
  Object.freeze({ id: '19950230', value: '19950230', lunar: false }),
  Object.freeze({ id: '20990101', value: '20990101', lunar: false }),
  Object.freeze({ id: 'L19300101', value: '19300101', lunar: true }),
  Object.freeze({ id: 'L19950231', value: '19950231', lunar: true }),
]);
const VI = JSON.parse(await readFile(join(ROOT, 'i18n', 'vi.json'), 'utf8'));
const surfaceOf = (key, lang) => {
  const s = SURFACES.find((x) => x.id === key);
  if (!s) throw new Error(`면 없음 — ${key}`);
  return lang === 'vi' ? { ...s, go: VI.v2room.joinCta, lunarName: VI.onboarding.calendarLunar } : { ...s, lunarName: KO.onboarding.calendarLunar };
};

/**
 * ★(170) 무효 생일 제출 = join 요청 0 · 대조(읽히는 생일 19900101) = join 1 — 순수 몸. raw = { joinsInvalid, joinsControl }.
 * 대조가 1 이 아니면 이 자가 「요청이 나가는 길」 을 못 본 것(공허) — 이름으로 적는다.
 */
export function joinCountMisses(tag, raw) {
  const out = [];
  if (raw.joinsInvalid !== 0) out.push(`${tag} t170-join-invalid ${raw.joinsInvalid}≠0`);
  if (raw.joinsControl !== 1 || raw.controlFail) {
    /* 대조가 1 이 아니면 까닭을 이름으로 가른다 — request = 대조 응답 사건(route 핸들러가 push 뒤 fulfill)이 상한 안에 안 옴 · hidden/fill/click = 그 단계에서 먼저 멈춤(controlFail = { step, err, ms }). */
    const cf = raw.controlFail;
    /* ★(182) N3 — 셈 1 인데 실패 단계 request = 응답 술어가 대조를 못 알아봄(또는 응답이 상한을 넘김) — 0380 덧 2 */
    if (cf && cf.step === 'request' && raw.joinsControl === 1) out.push(`${tag} t170-control-predicate-miss (셈 1 · ${cf.err} ${cf.ms}ms)`);
    else if (cf && cf.step === 'request') out.push(`${tag} t170-join-control-absent ${raw.joinsControl}≠1 (${cf.err} ${cf.ms}ms)`);
    else if (cf) out.push(`${tag} t170-control-step:${cf.step} ${raw.joinsControl === 1 ? '셈 1' : `${raw.joinsControl}≠1`} (${cf.err} ${cf.ms}ms)`);   // 셈이 1 이면 「1≠1」 은 거짓 문장 — 「셈 1」 로 적는다(qa-0381 N4 · 이름은 그대로)
    else if (raw.seenAt != null && raw.joinsControl === 0) out.push(`${tag} t170-control-count-race (seen→push ${raw.pushDeltaMs == null ? `미도착 · 창 ${raw.windowMs}ms` : `+${raw.pushDeltaMs}ms`})`);   // 지킴이 — 응답 사건(= 핸들러 push 뒤)을 봤는데 셈이 0 이면 셈 기준이 다시 push 앞 사건으로 돌아간 것. 괄호 값은 회차가 끝난 뒤(finalizeT170)에 잰 실측 — +NNms = 늦게 도착 · 미도착 = seen 부터 finalize 까지의 창(ms) 안에 안 옴
    else out.push(`${tag} t170-join-control ${raw.joinsControl}≠1`);
  }
  return out;
}

/** 제출 뒤 원자료 → 어긋난 자리 이름(순수 몸). raw = { capsBefore, capCount, viewTop, viewBottom, firstScreenEnd, focusOk, goInViewBefore }. */
export function submitRevealMisses(tag, raw) {
  const out = [];
  if (!raw.goInViewBefore) out.push(`${tag} pre-go-not-in-view`);
  if (raw.capsBefore !== 1) out.push(`${tag} pre-no-rt-cap ${raw.capsBefore}`);
  if (raw.capCount !== 1) { out.push(`${tag} j-cap ${raw.capCount}`); return out; }
  if (raw.viewTop < 0) out.push(`${tag} j-above ${raw.viewTop}`);
  if (raw.viewBottom > raw.firstScreenEnd) out.push(`${tag} j-below ${raw.viewBottom}>${raw.firstScreenEnd}`);
  if (!raw.focusOk) out.push(`${tag} j-focus`);
  return out;
}

test('ⓙ submitRevealMisses — 순수 몸: 창 위 · 창 아래 · 포커스 · 노드 수 · 전제(실시간 노드 · 단추 보임) — 어긋나면 이름', () => {
  const ok = { capsBefore: 1, capCount: 1, viewTop: 300, viewBottom: 320, firstScreenEnd: 700, focusOk: true, goInViewBefore: true };
  assert.deepEqual(submitRevealMisses('t', ok), []);
  assert.deepEqual(submitRevealMisses('t', { ...ok, viewTop: -3, viewBottom: 17 }).map((x) => x.split(' ')[1]), ['j-above']);
  assert.deepEqual(submitRevealMisses('t', { ...ok, viewTop: 690, viewBottom: 710 }).map((x) => x.split(' ')[1]), ['j-below']);
  assert.deepEqual(submitRevealMisses('t', { ...ok, focusOk: false }).map((x) => x.split(' ')[1]), ['j-focus']);
  assert.deepEqual(submitRevealMisses('t', { ...ok, capCount: 0 }).map((x) => x.split(' ')[1]), ['j-cap']);
  assert.deepEqual(submitRevealMisses('t', { ...ok, capsBefore: 0 }).map((x) => x.split(' ')[1]), ['pre-no-rt-cap']);
  assert.deepEqual(submitRevealMisses('t', { ...ok, goInViewBefore: false }).map((x) => x.split(' ')[1]), ['pre-go-not-in-view']);
});

/* ⓙ 칸 이름 — 재는 고리와 NA 기대 목록(0366 §21 F2)이 같은 식을 쓴다(베끼지 않는다). */
const jTag = (w, js, c) => `${w}-${js.lang}-${js.key}-${c.id}`;

function capsBeforeProbe(sel) {
  const f = document.querySelector(sel);
  return [...document.querySelectorAll('.feedback-field-error')].filter((c) => c.parentElement === f.parentElement).length;
}

test('ⓙ joinCountMisses — 순수 몸(170): 무효 join ≠ 0 · 대조 join ≠ 1 — 어긋나면 이름', () => {
  assert.deepEqual(joinCountMisses('t', { joinsInvalid: 0, joinsControl: 1 }), []);
  assert.deepEqual(joinCountMisses('t', { joinsInvalid: 1, joinsControl: 1 }).map((x) => x.split(' ')[1]), ['t170-join-invalid']);
  const nm = (raw) => joinCountMisses('t', raw).map((x) => x.split(' ')[1]);
  const cf = (step) => ({ step, err: 'TimeoutError', ms: 5000 });
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 0, controlFail: cf('request') }), ['t170-join-control-absent']);
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 0, controlFail: cf('hidden') }), ['t170-control-step:hidden']);
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 0, controlFail: cf('fill') }), ['t170-control-step:fill']);
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 0, controlFail: cf('click') }), ['t170-control-step:click']);
  assert.deepEqual(nm({ joinsInvalid: 1, joinsControl: 0, controlFail: cf('hidden') }), ['t170-join-invalid', 't170-control-step:hidden']);
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 0, controlFail: null, seenAt: 1000, pushDeltaMs: null, windowMs: 5000 }), ['t170-control-count-race']);   // 응답 사건은 봤는데 셈이 0 = 셈 기준이 push 앞으로 돌아감(지킴이)
  /* 괄호 값 = 실측 — 늦게 도착(+NNms)과 끝내 안 옴(미도착 · 창 NNms)이 다른 글자열이어야 한다(「늦게 왔다」를 「안 왔다」로 읽게 하지 않는다) · 미도착엔 그 관측 창이 붙는다(회차마다 창이 다르다). */
  const race = (pushDeltaMs, windowMs = null) => joinCountMisses('t', { joinsInvalid: 0, joinsControl: 0, controlFail: null, seenAt: 1000, pushDeltaMs, windowMs })[0];
  assert.match(race(20), /\(seen→push \+20ms\)$/);
  assert.match(race(null, 5000), /\(seen→push 미도착 · 창 5000ms\)$/);
  assert.notEqual(race(null, 5000), race(null, 20));
  assert.notEqual(race(20), race(null, 20));
  assert.doesNotMatch(race(null, 5000), /atClose/);
  /* 옛 이름 = 실패 기록이 없고, 대조 셈이 2 이상이거나 seenAt 이 없는 0 (0 이면서 seenAt 이 있으면 count-race). */
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 2 }), ['t170-join-control']);
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 2, seenAt: 1000 }), ['t170-join-control']);
  /* ★(182) N3 — 셈 1 인데 실패 단계 request = 응답 술어가 대조를 못 알아봄(또는 응답이 상한을 넘김) — 0380 덧 2. 셈 1 이어도 다른 단계는 단계 이름. */
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 1, controlFail: cf('request') }), ['t170-control-predicate-miss']);
  assert.deepEqual(nm({ joinsInvalid: 0, joinsControl: 1, controlFail: cf('click') }), ['t170-control-step:click']);
  /* qa-0381 N4 — 셈이 1 이면 괄호에 「1≠1」 같은 거짓 문장을 찍지 않는다(이름은 그대로 · 글자만). 셈이 1 이 아닐 때의 「N≠1」 은 그대로. */
  assert.doesNotMatch(joinCountMisses('t', { joinsInvalid: 0, joinsControl: 1, controlFail: cf('click') })[0], /1≠1/);
  assert.match(joinCountMisses('t', { joinsInvalid: 0, joinsControl: 0, controlFail: cf('click') })[0], /^t t170-control-step:click 0≠1 \(/);
});

test('ⓙ ★v2 피커 면(KR 궁합 · KR 방 손님 · VN 방 손님) — 피커가 실시간으로 세운 오류(없는 날 · 미래 · 음력 둘)도 「다음」/「들어가기」 뒤 오류 줄이 창 안 · 그 칸에 포커스 · 360/430 · N=3', { skip: SKIP, timeout: 900000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const names = [];
  const na = [];
  let cells = 0;
  let t170Cells = 0;
  const t170Pending = new WeakMap();   // t170 → { joins, seenAbs, t0 } — 회차가 끝난 뒤 늦게 온 push 까지 읽기 위한 참조(대기·상한 추가 없이)
  /** 회차 끝(문맥을 닫은 뒤)에 괄호 값을 잰다: seenAt = 상대 ms · pushDeltaMs = seenAt 대비 첫 대조 push 의 Δ(없으면 null = 미도착) · windowMs = seen 부터 지금(finalize)까지 = 「미도착」 의 관측 창. */
  const finalizeT170 = (x) => {
    const m = x && t170Pending.get(x);
    if (!m) return;
    const j = m.joins.find((q) => q.birth === T170_CONTROL);
    x.seenAt = m.seenAbs == null ? null : m.seenAbs - m.t0;
    x.pushDeltaMs = j && m.seenAbs != null ? j.t - m.seenAbs : null;
    x.windowMs = m.seenAbs == null ? null : Date.now() - m.seenAbs;
    t170Pending.delete(x);
  };
  const t170Rounds = [];   // 모든 회차의 t170 원자료 — 진단 줄이 실측 합을 낸다
  try {
    for (const [w, h] of SIZES) {
      for (const js of J_SURFACES) {
        const s = surfaceOf(js.key, js.lang);
        for (const c of J_CASES) {
          const tag = jTag(w, js, c);
          const rounds = [];
          let notApplicable = false;
          for (let i = 0; i < 3; i += 1) {
            const { ctx, page, errors, joins } = await openSurface(browser, s, w, h, js.lang);
            let t170 = null;   // 방 손님 × 양력 무효 둘에서만 선다 — 괄호 값은 셀이 끝난 뒤 finalizeT170 이 채운다
            try {
              await page.goto(`${base}${s.path}`, { waitUntil: 'domcontentloaded' });
              await page.locator(s.births).first().waitFor({ state: 'visible', timeout: 20000 });
              await page.evaluate(() => window.scrollTo(0, 0));
              const go = await goButton(page, s, tag);
              const field = page.locator(s.births).first();
              if (c.lunar) {
                const radio = page.getByRole('radio', { name: s.lunarName, exact: true });
                const rn = await radio.count();
                if (js.lang === 'vi') { if (rn !== 0) throw new Error(`${tag}: VN 음력 고름 ${rn} 개(0 이어야 — NA 가정이 깨졌다)`); notApplicable = true; break; }
                if (rn !== 1) throw new Error(`${tag}: 음력 고름 ${rn} 개(1 이어야)`);
                await radio.click();
              }
              await field.fill(c.value);
              await page.waitForTimeout(100);
              await page.evaluate(fontsInPage);   // 글꼴 적재 대기 — 칸을 채우면 패널이 새 글자를 부른다(ⓘ 와 같은 까닭 · 굴림 전)
              const capsBefore = await page.evaluate(capsBeforeProbe, s.births);
              const placed = await page.evaluate(placeGoAtBottom, { goName: s.go });
              await go.click();
              await page.waitForTimeout(100);
              const raw = await page.evaluate(probeReveal, { sel: s.births });
              /* ★(170) 방 손님 × 양력 무효 둘: 제출 뒤 join 요청 0 → 같은 문맥·같은 칸에 읽히는 19900101 로 다시 제출 = join 1(대조). 새 문맥 0. */
              if (s.guest && !c.lunar) {
                /* 대조 = 같은 문맥·같은 칸에 읽히는 19900101 로 다시 제출. 도착은 **응답 사건**(page 기본 상한)으로 기다린다 — 고정 대기 0.
                   ★(182) 셈 기준 = 응답 사건: route 핸들러(:310)가 push 한 **뒤** fulfill 하므로 응답 사건이 서면 push 는 이미 끝났다.
                   요청 사건은 핸들러보다 먼저 서서, 그 직후 동기 셈이 push 앞을 세는 경합이 있었다(0379 X1 · m-handler20 이 HEAD 에서 24/24 count-race).
                   무효 join 이 나가 폼이 걷혔으면 칠 칸이 없다(던지지 않는다 — 아래 몸 셈이 이름으로 적는다). 대조가 안 나가면 사건 상한 뒤 0 으로 센다. */
                let controlFail = null;   // 대조가 멈춘 단계 { step, err, ms } — 상한·재시도는 그대로 두고 원인만 적는다
                let stepAt = Date.now();
                const t0 = Date.now();   // 이 대조 구간 시작 — seenAt 을 상대 ms 로 적는 기준
                let seenAt = null;   // `await seen`(응답 사건) 이 풀린 절대 시각 — joins[].t 와 같은 시계(Date.now). 원자료엔 상대 ms 로 바꿔 둔다(finalizeT170)
                if (await field.isVisible()) {
                  const seen = page.waitForResponse((rs) => joinBirthOf(rs.request()) === T170_CONTROL);
                  seen.catch(() => {});
                  let step = 'fill';
                  try {
                    await field.fill(T170_CONTROL);
                    step = 'click'; stepAt = Date.now();
                    await go.click();
                    step = 'request'; stepAt = Date.now();
                    await seen;
                    seenAt = Date.now();
                  } catch (e) { controlFail = { step, err: (e && e.name) || 'Error', ms: Date.now() - stepAt }; /* 대조가 못 나감 = joinsControl 0 으로 센다 */ }
                } else {
                  controlFail = { step: 'hidden', err: 'NotVisible', ms: Date.now() - stepAt };
                }
                /* 몸으로 센다 — 문맥 닫기 직전까지의 전부. ★늦은 무효 join 은 대조가 도착하고 문맥이 닫히기 전까지만 본다 — 그보다 늦은 것은 원리적으로 못 본다. */
                t170 = {
                  joinsInvalid: joins.filter((j) => j.birth !== T170_CONTROL).length,
                  joinsControl: joins.filter((j) => j.birth === T170_CONTROL).length,
                  controlFail,
                  seenAt: null,
                  pushDeltaMs: null,
                  windowMs: null,
                };
                t170Pending.set(t170, { joins, seenAbs: seenAt, t0 });
              }
              rounds.push({ ...raw, capsBefore, goInViewBefore: placed.inView, docH: placed.docH, errors: [...errors], t170 });
            } finally {
              await ctx.close();
            }
          }
          if (notApplicable) { na.push(tag); continue; }
          rounds.forEach((r) => finalizeT170(r.t170));
          cells += 1;
          /* (170) 은 회차마다 이름으로 판정한다(아래) — N=3 동일 비교에선 뺀다(늦은 join 이 회차마다 걸려도 N=3 불일치 그림자가 아니라 t170 이름으로 운다). */
          const noJoin = (r) => J({ ...r, t170: undefined });
          assert.equal(noJoin(rounds[1]), noJoin(rounds[0]), `★N=3 둘째 회차 ${tag}`);
          assert.equal(noJoin(rounds[2]), noJoin(rounds[0]), `★N=3 셋째 회차 ${tag}`);
          t.diagnostic(`${tag} ${J(rounds[0])}`);
          for (const e of rounds[0].errors) names.push(`${tag} pageerror ${J(e)}`);
          for (const x of submitRevealMisses(tag, rounds[0])) names.push(x);
          if (rounds[0].t170) {
            t170Cells += 1;
            rounds.forEach((r) => t170Rounds.push(r.t170));
            rounds.forEach((r, i) => { for (const x of joinCountMisses(`${tag}@r${i + 1}`, r.t170)) names.push(x); });
          }
        }
      }
    }
    const nWin = names.filter((x) => / j-(above|below) /.test(x)).length;
    const nFocus = names.filter((x) => / j-focus$/.test(x)).length;
    t.diagnostic(`칸 ${cells} · NA ${na.length} (${na.join(',')}) · 창 밖 이름 ${nWin} · 포커스 이름 ${nFocus} · 어긋난 자리 ${names.length}`);
    for (const n of names) t.diagnostic(`  ${n}`);
    /* ★0366 §21 F2 — NA 가 **목록으로 못 박힌다**(vi × 음력만 · 기대 4). 합만 닫는 아래 단언은 이 목록 단언에 기대
     *   (cells = 면 × 폭 × 경우 − na) — `0257-sum-locks` DETERMINED_BY_SUM 등재. 목록은 상수에서 다시 세운다(na 를 베끼지 않는다). */
    const naExpected = SIZES.flatMap(([w]) => J_SURFACES.filter((js) => js.lang === 'vi')
      .flatMap((js) => J_CASES.filter((c) => c.lunar).map((c) => jTag(w, js, c))));
    assert.equal(naExpected.length, 4, 'NA 기대 목록 = vi × 음력 4');
    assert.deepEqual(na, naExpected, '★NA = vi × 음력 목록(그 밖에서 NA 가 서면 재는 칸이 몰래 준다)');
    assert.equal(cells + na.length, SIZES.length * J_SURFACES.length * J_CASES.length, '고정 목록 개수');
    /* ★(170) join 잠금 칸 수 = 방 손님 면(ko·vi) × 폭 × 양력 무효 둘 — 목록에서 다시 센다(0 이면 공허). */
    const t170Expected = SIZES.length * J_SURFACES.filter((j) => j.key === 'room').length * J_CASES.filter((c) => !c.lunar).length;
    assert.equal(t170Cells, t170Expected, '(170) join 잠금 칸 수');
    {
      const t170All = t170Rounds.filter(Boolean);
      const sumInv = t170All.reduce((a, r) => a + r.joinsInvalid, 0);
      const sumCtl = t170All.reduce((a, r) => a + r.joinsControl, 0);
      const dist = {};
      for (const r of t170All) if (r.controlFail) dist[r.controlFail.step] = (dist[r.controlFail.step] || 0) + 1;
      t.diagnostic(`(170) join 잠금 칸 ${t170Cells} · 회차 관측 ${t170All.length} · 무효 합 ${sumInv} · 대조 합 ${sumCtl} · 대조 실패 단계 ${JSON.stringify(dist)}`);
    }
    assert.deepEqual(names, [], `★피커 실시간 오류 칸 제출 때 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});

/* ══ ⓘ2 ★보드 — 두 줄 다 안 읽힘이면 **첫 줄** 칸이 창 안 · 포커스(뮤턴트 findLastIndex 가 이름으로 빨강) · 판정 0366 §19-2 D2′ ══ */
export const BOARD_BOTH_CASES = Object.freeze([
  Object.freeze({ id: 'both-empty', value: '' }),
  Object.freeze({ id: 'both-short', value: '199502' }),
]);

function probeBoardFirst(arg) {
  const tab = document.querySelector('nav.tabbar');
  const tabH = tab && tab.getBoundingClientRect().height > 0 ? tab.getBoundingClientRect().height : 0;
  const fields = [...document.querySelectorAll(arg.sel)];
  const first = fields[0];
  const caps = [...document.querySelectorAll('.feedback-field-error')].filter((c) => c.parentElement === first.parentElement);
  const b = caps[0] ? caps[0].getBoundingClientRect() : null;
  const invalid = fields.map((f) => f.getAttribute('aria-invalid'));
  return {
    rows: fields.length, invalid,
    capCount: caps.length,
    viewTop: b ? Math.round(b.top * 10) / 10 : null,
    viewBottom: b ? Math.round(b.bottom * 10) / 10 : null,
    firstScreenEnd: innerHeight - tabH,
    focusIdx: fields.indexOf(document.activeElement),
  };
}

/** 순수 몸 — raw = probeBoardFirst 결과 + goInViewBefore. 두 줄 이상이 전부 안 읽힘이어야 이 자가 선다(전제). */
export function boardFirstMisses(tag, raw) {
  const out = [];
  if (!raw.goInViewBefore) out.push(`${tag} pre-go-not-in-view`);
  if (!(raw.rows >= 2) || raw.invalid.some((x) => x !== 'true')) out.push(`${tag} pre-not-all-invalid ${J(raw.invalid)}`);
  if (raw.capCount !== 1) { out.push(`${tag} i2-cap ${raw.capCount}`); return out; }
  if (raw.viewTop < 0) out.push(`${tag} i2-above ${raw.viewTop}`);
  if (raw.viewBottom > raw.firstScreenEnd) out.push(`${tag} i2-below ${raw.viewBottom}>${raw.firstScreenEnd}`);
  if (raw.focusIdx !== 0) out.push(`${tag} i2-focus-row ${raw.focusIdx}≠0`);
  return out;
}

test('ⓘ2 boardFirstMisses — 순수 몸: 첫 줄 포커스 · 창 · 전제(두 줄 다 오류) — 어긋나면 이름', () => {
  const ok = { rows: 2, invalid: ['true', 'true'], capCount: 1, viewTop: 100, viewBottom: 120, firstScreenEnd: 700, focusIdx: 0, goInViewBefore: true };
  assert.deepEqual(boardFirstMisses('t', ok), []);
  assert.deepEqual(boardFirstMisses('t', { ...ok, focusIdx: 1 }).map((x) => x.split(' ')[1]), ['i2-focus-row']);
  assert.deepEqual(boardFirstMisses('t', { ...ok, focusIdx: -1 }).map((x) => x.split(' ')[1]), ['i2-focus-row']);
  assert.deepEqual(boardFirstMisses('t', { ...ok, viewTop: -5, viewBottom: 15 }).map((x) => x.split(' ')[1]), ['i2-above']);
  assert.deepEqual(boardFirstMisses('t', { ...ok, invalid: ['true', null] }).map((x) => x.split(' ')[1]), ['pre-not-all-invalid']);
  assert.deepEqual(boardFirstMisses('t', { ...ok, goInViewBefore: false }).map((x) => x.split(' ')[1]), ['pre-go-not-in-view']);
});

test('ⓘ2 ★보드 두 줄 다 안 읽힘(빈칸 · 199502) — 「시작」 뒤 포커스 = 첫 줄 · 첫 줄 오류 줄이 창 안 · 360/430 · N=3', { skip: SKIP, timeout: 600000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const names = [];
  try {
    const s = SURFACES.find((x) => x.id === 'board');
    for (const [w, h] of SIZES) {
      for (const c of BOARD_BOTH_CASES) {
        const tag = `${w}-board-${c.id}`;
        const rounds = [];
        for (let i = 0; i < 3; i += 1) {
          const { ctx, page, errors } = await openSurface(browser, s, w, h);
          try {
            await page.goto(`${base}${s.path}`, { waitUntil: 'domcontentloaded' });
            await page.locator(s.births).first().waitFor({ state: 'visible', timeout: 20000 });
            await page.evaluate(() => window.scrollTo(0, 0));
            const go = await goButton(page, s, tag);
            const loc = page.locator(s.births);
            const n = await loc.count();
            if (c.value) for (let k = 0; k < n; k += 1) await loc.nth(k).fill(c.value);
            await page.waitForTimeout(100);
            await page.evaluate(fontsInPage);
            const placed = await page.evaluate(placeGoAtBottom, { goName: s.go });
            await go.click();
            await page.waitForTimeout(100);
            const raw = await page.evaluate(probeBoardFirst, { sel: s.births });
            rounds.push({ ...raw, goInViewBefore: placed.inView, errors: [...errors] });
          } finally {
            await ctx.close();
          }
        }
        assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
        assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
        t.diagnostic(`${tag} ${J(rounds[0])}`);
        for (const e of rounds[0].errors) names.push(`${tag} pageerror ${J(e)}`);
        for (const x of boardFirstMisses(tag, rounds[0])) names.push(x);
      }
    }
    t.diagnostic(`어긋난 자리 ${names.length}`);
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★보드 첫 오류 줄 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});

/* ══ ⓚ ★0366 VN3b — **입력 중에는 화면이 안 뛴다**(실시간 경로에 reveal 0) · 판정 0366 §19-2 D3′ ══
 *
 * reveal 을 fieldError 본체로 옮기면(뮤턴트 m3) 제출 판은 그대로라 ⓙ 가 안 운다 — 실시간으로 오류가 서는 **여덟째 글자**에서만 화면이 뛴다(qa-VN3 ⑥: 151→0 · 172→0 8/8).
 * 일곱 자리 이하에서는 피커가 fieldError(null) 만 부르므로 일곱 자리 자는 m3 를 원리적으로 못 잡는다(0366 §19-1 V2 · 공허) → 이 자는 **여덟째 글자**를 잰다.
 * 칸을 창 위 20px 에 두고 한 글자씩 → scrollY 가 첫 글자 뒤 값에서 한 번도 안 변해야 한다. 전제: 그 값 > 0 (0 이면 뛸 자리가 없는 공허 자) · 여덟째 뒤 오류 노드 1.
 * 면 = KR 궁합 · KR 방 손님 × 360/430 × {양력 19950230 · 음력 고른 뒤 19300101}.
 */
export const K_SURFACES = Object.freeze(['couple', 'room']);
export const K_CASES = Object.freeze([
  Object.freeze({ id: 'solar-19950230', value: '19950230', lunar: false }),
  Object.freeze({ id: 'lunar-19300101', value: '19300101', lunar: true }),
]);

/** ys = 글자마다 scrollY(창 위 20px 에 둔 뒤부터 ys[0]) · capAfter = 여덟째 뒤 오류 노드 수. 순수 몸. */
export function liveJumpMisses(tag, ys, capAfter) {
  const out = [];
  if (ys.length !== 8) { out.push(`${tag} k-len ${ys.length}`); return out; }
  if (!(ys[0] > 0)) out.push(`${tag} k-pre-no-scroll ${ys[0]}`);
  if (capAfter !== 1) out.push(`${tag} k-pre-no-cap ${capAfter}`);
  ys.slice(1, 7).forEach((y, i) => { if (y !== ys[0]) out.push(`${tag} k-jump-at${i + 2} ${ys[0]}→${y}`); });
  if (ys[7] !== ys[6]) out.push(`${tag} k-jump-at8 ${ys[6]}→${ys[7]}`);
  return out;
}

test('ⓚ liveJumpMisses — 순수 몸: 여덟째 뜀 · 중간 뜀 · 스크롤 0 전제 · 노드 전제 — 어긋나면 이름', () => {
  assert.deepEqual(liveJumpMisses('t', [150, 150, 150, 150, 150, 150, 150, 150], 1), []);
  assert.deepEqual(liveJumpMisses('t', [150, 150, 150, 150, 150, 150, 150, 0], 1), ['t k-jump-at8 150→0']);
  assert.deepEqual(liveJumpMisses('t', [150, 150, 140, 150, 150, 150, 150, 150], 1), ['t k-jump-at3 150→140']);
  assert.deepEqual(liveJumpMisses('t', [0, 0, 0, 0, 0, 0, 0, 0], 1).map((x) => x.split(' ')[1]), ['k-pre-no-scroll']);
  assert.deepEqual(liveJumpMisses('t', [150, 150, 150, 150, 150, 150, 150, 150], 0).map((x) => x.split(' ')[1]), ['k-pre-no-cap']);
  assert.deepEqual(liveJumpMisses('t', [150, 150], 1).map((x) => x.split(' ')[1]), ['k-len']);
});

test('ⓚ ★입력 중 화면 안 뜀 — KR 궁합 · 방 손님 × 양력 19950230 · 음력 19300101 · 칸을 창 위 20px 에 두고 한 글자씩 · 여덟째 글자에서 scrollY 불변(reveal 이 fieldError 본체에 있으면 운다) · 360/430 · N=3', { skip: SKIP, timeout: 900000 }, async (t) => {
  const { chromium } = await import('playwright');
  const { fontsInPage } = await import('./v2FontProbe.js');
  const { server, base } = await serve();
  const browser = await chromium.launch();
  const names = [];
  try {
    for (const [w, h] of SIZES) {
      for (const key of K_SURFACES) {
        const s = surfaceOf(key, 'ko');
        for (const c of K_CASES) {
          const tag = `${w}-${key}-${c.id}`;
          const rounds = [];
          for (let i = 0; i < 3; i += 1) {
            const { ctx, page, errors } = await openSurface(browser, s, w, h);
            try {
              await page.goto(`${base}${s.path}`, { waitUntil: 'domcontentloaded' });
              const field = page.locator(s.births).first();
              await field.waitFor({ state: 'visible', timeout: 20000 });
              await page.evaluate(fontsInPage);
              if (c.lunar) {
                const radio = page.getByRole('radio', { name: s.lunarName, exact: true });
                const rn = await radio.count();
                if (rn !== 1) throw new Error(`${tag}: 음력 고름 ${rn} 개(1 이어야)`);
                await radio.click();
              }
              await field.click();
              await page.keyboard.type(c.value[0]);
              await page.waitForTimeout(80);
              await page.evaluate(fontsInPage);
              await page.evaluate((sel) => { const el = document.querySelector(sel); window.scrollBy(0, el.getBoundingClientRect().top - 20); }, s.births);
              await page.waitForTimeout(80);
              const ys = [await page.evaluate(() => Math.round(scrollY))];
              for (const ch of c.value.slice(1)) {
                await page.keyboard.type(ch);
                await page.waitForTimeout(80);
                ys.push(await page.evaluate(() => Math.round(scrollY)));
              }
              const capAfter = await page.evaluate(capsBeforeProbe, s.births);
              rounds.push({ ys, capAfter, errors: [...errors] });
            } finally {
              await ctx.close();
            }
          }
          assert.equal(J(rounds[1]), J(rounds[0]), `★N=3 둘째 회차 ${tag}`);
          assert.equal(J(rounds[2]), J(rounds[0]), `★N=3 셋째 회차 ${tag}`);
          t.diagnostic(`${tag} ${J(rounds[0])}`);
          for (const e of rounds[0].errors) names.push(`${tag} pageerror ${J(e)}`);
          for (const x of liveJumpMisses(tag, rounds[0].ys, rounds[0].capAfter)) names.push(x);
        }
      }
    }
    t.diagnostic(`어긋난 자리 ${names.length}`);
    for (const n of names) t.diagnostic(`  ${n}`);
    assert.deepEqual(names, [], `★입력 중 화면 뜀 어긋난 자리 ${names.length}`);
  } finally {
    await browser.close();
    server.close();
  }
});
