#!/usr/bin/env node
/**
 * 0278 — ★**완주 하네스**(오늘 면 · 도구 넷). 판정 `0278` §3.
 *
 * ★**완주의 정의**(`OPEN-1 §6-b` · `0278` §3): ★**하네스가 대신 눌러 준 것은 완주가 아니다.**
 *   ✅ 하네스가 넣는 것 = **사람이 넣을 입력뿐**(버튼 클릭).
 *   ⛔ 앱 상태 직접 주입 · 시간 초과로 건너뛰기 · 다음 화면으로 직접 이동 = **완주 아님**(「멈춤」으로 센다).
 *
 * ★**한 판** = 그 면의 첫 화면 → **끝 화면**(오늘 면은 걸음 ④ 결론). 못 닿으면 **멈춘 자리**를 적는다.
 * ★**표본 입력은 고정**(아래 `SAMPLES` · 판단: 도구 넷이 **각각 한 번씩** 나오는 (생일, 날짜)를
 *   픽스처 격자에서 **찾아 박았다** — 같은 입력이면 같은 경로다(결정론)).
 *
 * ⚠️★**이 자가 안 보는 것 · 대신 해 준 것**(⛔숨기지 않는다):
 *   · **진짜 브라우저가 아니다** — `document` 를 흉내 낸 최소 DOM 이다. CSS·레이아웃·가시성은 **안 본다**.
 *     ⇒ 「버튼이 화면에 **보이는가**」가 아니라 「버튼이 **있고 눌리면 반응하는가**」까지다.
 *   · ★**`fetch` 는 디스크로 돌린다** — 브라우저라면 HTTP 로 같은 파일을 받는다. **전송만** 대신했고
 *     앱 상태는 **안 건드렸다**(⛔`localStorage`·전역 주입 0 · 클릭은 전부 진짜 핸들러로 간다).
 *   · **시간 초과 건너뛰기 0** — 못 누르면 **멈춤**으로 적는다.
 *
 * 실행: node tools/measure/0278-walk.mjs
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/* ── 최소 DOM — ★클릭을 **진짜 핸들러**에 전달한다(no-op 아님) ───────────────── */
class El {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attrs = {}; this._text = ''; this._listeners = {};
    this.className = ''; this.hidden = false; this.type = '';
    this.style = {};
  }
  set textContent(v) { this._text = v == null ? '' : String(v); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(''); }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  querySelector(selector) {
    if (selector !== '.t-h2') throw new Error(`unsupported selector: ${selector}`);
    for (const child of this.children) {
      const hit = child.find(n => n.className.split(' ').includes('t-h2'));
      if (hit) return hit;
    }
    return null;
  }
  focus(options) { document.activeElement = this; this.focusOptions = options; }
  addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
  appendChild(n) { this.children.push(n); n.parentNode = this; return n; }
  append(...n) { for (const child of n) this.appendChild(child); }
  removeChild(n) {
    const at = this.children.indexOf(n);
    if (at < 0) throw new Error('removeChild: not a child');
    this.children.splice(at, 1); n.parentNode = null; return n;
  }
  /** ★사람의 클릭 — 하네스가 상태를 만지지 않고 **핸들러를 부른다**. */
  click() {
    const fns = this._listeners.click || [];
    if (!fns.length) return false;
    for (const fn of fns) fn({ type: 'click' });
    return true;
  }
  /** 트리 전체에서 조건에 맞는 첫 노드. */
  find(pred) {
    if (pred(this)) return this;
    for (const c of this.children) { const hit = c.find ? c.find(pred) : null; if (hit) return hit; }
    return null;
  }
  all(pred, acc = []) {
    if (pred(this)) acc.push(this);
    for (const c of this.children) if (c.all) c.all(pred, acc);
    return acc;
  }
  get text() { return this.all(() => true).map((n) => n._text).filter(Boolean); }
}

/** 전송만 대신한다 — ⛔앱 상태는 안 건드린다. (export = `walkToday(s, sink)` 를 한 판씩 부르는 잠금용 · `0319 §6 2` L2) */
export function installEnv() {
  globalThis.document = { createElement: (tag) => new El(tag) };
  globalThis.fetch = async (url) => {
    const p = fileURLToPath(url);
    if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
    const text = readFileSync(p, 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(text) };
  };
  /* ⛔`localStorage` 는 **안 깐다** — 그러면 `planStore` 가 in-memory 폴백으로 간다(앱의 정상 경로). */
  delete globalThis.localStorage;
}

/**
 * ★표본 입력 — 도구 넷이 각각 나오는 (생일, 날짜). ⛔무작위가 아니다.
 * `pickSamples()` 가 픽스처 격자에서 **찾아 준 것**을 박았다(같은 입력 = 같은 경로).
 *
 * ★★**생시는 사람이 고를 수 있는 값이어야 한다**(2026-09-21 · `0282` §2 에서 드러났다).
 *   앞 판은 `hour: 9` 였는데, 온보딩의 생시 칸은 **12 시진 대표시각**(`0·2·4…22` ·
 *   `web/app.js HOUR_BRANCH_VALUES`)만 낸다 ⇒ ⛔**9 는 어느 사람도 입력할 수 없는 값**이었다.
 *   진짜 브라우저로 걸으니 `selectOption('9')` 가 30초를 기다리다 멈췄고, 그래서 보였다.
 *   ⇒ `10` 으로 좁혔다. 엔진 시지는 `((h+1)>>1)%12` 라 **9 와 10 이 같은 칸(5)**이고,
 *     실측으로 도구 넷·완주 4/4 가 **그대로**였다(`_workspace/0282/hour-probe.mjs`).
 *   ⚠️이건 **자를 넓힌 것이 아니라 좁힌 것**이다 — 사람이 못 만드는 사람을 걷고 있었다.
 */
export const SAMPLES = Object.freeze([
  { instrument: 'dice', birth: '1990-05-17', hour: 10, when: '2026-01-02' },
  { instrument: 'pendulum', birth: '1990-05-17', hour: 10, when: '2026-01-01' },
  { instrument: 'crystal', birth: '1990-05-17', hour: 10, when: '2026-01-09' },
  { instrument: 'almanac', birth: '1985-12-24', hour: undefined, when: '2026-01-01' },
]);

/** 오늘 면의 걸음 — 끝 화면은 ④(결론). */
export const TODAY_STEPS = Object.freeze(['① 첫 신호', '② 도구', '③ 타로', '④ 결론']);

/**
 * 한 판 — 사람의 입력만 넣고 어디까지 가는지 본다.
 * ★`sink`(선택 · 2026-09-29 `0319 §6 2` L2) — 주면 `sink.root` 에 그린 뿌리를 둔다(DOM **순서**를 원자료로 읽는 잠금용).
 *   ⛔돌려주는 줄의 꼴은 안 바꾼다(W1~W4 · 완주 표 그대로).
 */
export async function walkToday(sample, sink = null) {
  /* ⛔속성 이름을 글자로 안 적는다 — **화면이 선언한 상수를 수입한다**(silent-read 규약). */
  const { renderV2TodaySteps, INSTRUMENT_ATTR } = await import('../../web/screens/v2-today-steps.js');
  const person = { birth: sample.birth, hour: sample.hour };
  const root = renderV2TodaySteps(person, sample.when);
  if (sink) sink.root = root;
  await new Promise((r) => setTimeout(r, 0));          // 팩 promise 한 틱(⛔건너뛰기 아님)

  const got = root.find((n) => n.attrs[INSTRUMENT_ATTR]);
  if (!got) return { ...sample, reached: 0, stop: '걸음 ① — 팩이 안 실렸다(화면이 비었다)' };
  const actual = got.attrs[INSTRUMENT_ATTR];
  if (actual !== sample.instrument) {
    return { ...sample, reached: 0, stop: `표본이 틀렸다 — ${sample.instrument} 를 기대했는데 ${actual}` };
  }

  const next = root.find((n) => n.className && n.className.includes('v2-step__next'));
  if (!next || !next.click()) return { ...sample, reached: 1, stop: '걸음 ① → ② 버튼이 없거나 안 눌린다' };

  const act = root.find((n) => n.className && n.className.includes('v2-step__act'));
  if (!act || !act.click()) return { ...sample, reached: 2, stop: '걸음 ② 행동 버튼이 없거나 안 눌린다' };

  const react = root.find((n) => n.className === 'v2-step__reaction');
  if (!react || react.hidden) return { ...sample, reached: 2, stop: '걸음 ② 반응이 안 열린다' };

  /* ── 걸음 ③ 타로 — ★**뽑기를 실제로 누른다**(자리가 있는 것으로는 안 센다) ─────────
     ⚠️앞 판은 `.v2-step--3` 이 **있는지**만 봤다. 걸음 ③ 이 배선되자 그 노드는 **숨은 채로도 존재**해서
     ⛔**누르지 않고 4/4 가 나왔다**(거짓 완주). ⇒ 「보이나 + 내용이 찼나」까지 본다(`OPEN-1 §6`). */
  /* ★★주사위는 반응 뒤 「다음」이 먼저다(2026-09-28 · 컴프 `8a` 굴린 뒤) — 있으면 **누른다**(사람의 입력).
     ⚠️다른 셋은 이 손이 숨어 있다(반응 자리에 뽑기가 선다 · 컴프 `4b`~`4d` ④). */
  const has = (n, cls) => typeof n.className === 'string' && n.className.split(' ').includes(cls);
  const to3 = root.find((n) => has(n, 'v2-step__to3'));
  if (to3 && !to3.hidden && !to3.click()) return { ...sample, reached: 2, stop: '걸음 ②→③ 「다음」이 안 눌린다' };
  const draw = root.find((n) => n.className && n.className.includes('v2-step__draw'));
  if (!draw || draw.hidden) return { ...sample, reached: 2, stop: '걸음 ③ 뽑기 버튼이 없거나 숨어 있다' };
  if (!draw.click()) return { ...sample, reached: 2, stop: '걸음 ③ 뽑기 버튼이 안 눌린다' };

  const s3 = root.find((n) => n.className && n.className.includes('v2-step--3'));
  if (!s3 || s3.hidden) return { ...sample, reached: 2, stop: '걸음 ③ 이 안 열린다(뽑기 뒤에도 숨어 있다)' };
  const cards = s3.all((n) => n.className && n.className.includes('v2-step__card'));
  if (cards.length !== 3) {
    return { ...sample, reached: 3, stop: `걸음 ③ 카드가 ${cards.length} 장(셋이어야 한다)` };
  }
  if (cards.some((c) => !c.textContent)) return { ...sample, reached: 3, stop: '걸음 ③ 카드 이름이 비었다' };

  /* ── 걸음 ④ 결론 — ★따로 선 끝 화면(컴프 `8b`) · ③ 의 「다음」을 **누른다**. 한 문장과 ④ 신호가 **찼나**.
     ⚠️`{score}` 는 오늘 면에 없다(09장 §2 `{score}` 면 = couple · `8b` 점수 0) — 앞 판은 배지를 물었다. */
  const to4 = root.find((n) => has(n, 'v2-step__to4'));
  if (!to4 || to4.hidden) return { ...sample, reached: 3, stop: '걸음 ③→④ 「다음」이 없거나 숨어 있다' };
  if (!to4.click()) return { ...sample, reached: 3, stop: '걸음 ③→④ 「다음」이 안 눌린다' };
  const s4 = root.find((n) => n.className && n.className.includes('v2-step--4'));
  if (!s4 || s4.hidden) return { ...sample, reached: 3, stop: '걸음 ④(결론)가 안 열린다' };
  if (!s3.hidden) return { ...sample, reached: 3, stop: '걸음 ④ 인데 걸음 ③ 이 아직 서 있다(한 장 · 0309 §1 ⓕ)' };
  const fin = s4.find((n) => has(n, 'v2-step__final'));
  const sig = s4.find((n) => has(n, 'v2-step__signal'));
  if (!fin || !fin.textContent) return { ...sample, reached: 3, stop: '걸음 ④ 한 문장이 비었다' };
  if (!sig || !sig.textContent) return { ...sample, reached: 3, stop: '걸음 ④ 신호(오늘과 카드)가 비었다' };

  return { ...sample, reached: 4, stop: null };
}

export async function walkAll(samples = SAMPLES) {
  installEnv();
  const rows = [];
  for (const s of samples) rows.push(await walkToday(s));
  return rows;
}

if (isMain(import.meta.url)) {
  const rows = await walkAll();
  const done = rows.filter((r) => r.reached === 4).length;
  console.log('');
  console.log('  === 완주 표 — 오늘 면(문 뒤 `#/v2/today`) ===');
  console.log('');
  console.log('  | 도구 | 표본(생일 · 날짜) | 닿은 걸음 | 끝까지 | 멈춘 자리 |');
  console.log('  |---|---|---|---|---|');
  for (const r of rows) {
    console.log(`  | ${r.instrument} | ${r.birth} · ${r.when} | ${r.reached} / 4 `
      + `| ${r.reached === 4 ? '✅' : '⛔'} | ${r.stop || '—'} |`);
  }
  console.log('');
  console.log(`  끝까지 **${done} / ${rows.length}** · 멈춤 **${rows.length - done}**`);
  console.log('');
  console.log('  ⚠️이 자가 대신 해 준 것: **전송(fetch)만** 디스크로 돌렸다. 클릭은 전부 진짜 핸들러다.');
  console.log('  ⚠️안 본 것: 진짜 브라우저·CSS·가시성. 「있고 눌리면 반응하는가」까지다.');
  process.exit(0);
}
