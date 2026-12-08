/**
 * 오늘 면 「약속하는 말 · 정도를 말하는 부호 칸」 잠금 — 판정 `0315 §2-2` N5·N2 · `§5` 1.
 *
 * ★**P1(N5 · 헌법 제4조)**: 펜듈럼 상태 넷(① 초대 · ② · ②반응 · ③전)의 **화면 글자**에 「예인지」·「아닌지」 0.
 *   엔진은 오늘의 결(좋은 쪽/조심할 쪽)만 낸다 — 사용자가 품은 예/아니오 물음의 **답이 아니다**
 *   (`engine/plan.js` 펜듈럼 주석 · 「화면이 그렇게 읽히면 그때가 위반」).
 *   ★화면 글자는 **진짜 렌더**에서 모은다(`renderV2TodaySteps` · 최소 DOM · 클릭은 진짜 핸들러) — 팩을 바로 grep 하면
 *   화면에 안 나가는 칸까지 세고, 화면이 다른 경로로 내는 글자(i18n 라벨·배지)는 못 본다.
 * ★**P2(N2 · 참)**: 수정구 `REVEALED.year` 두 칸(부호 `+`·`-`)에 정도 낱말(「조금」·「크게」·「아주」) 0.
 *   칸이 **부호**로만 갈리므로(`v2StepKeys.js` REVEALED) 정도를 말하면 밴드와 어긋난다(표본 favor −3 = hard 에 「조금」).
 *
 * ★대조군은 디스크 팩(상수 ⑩) — `readFileSync` 로 따로 읽는다.
 * ⚠️**안 보는 것**: P1 은 **트리 전체**(숨은 노드 포함)의 글자라 「보이는 글자」의 상위집합이다 — 0 이면 화면도 0,
 *   다만 「보이는가」는 안 본다(CSS·가시성 · 진짜 브라우저 아님). 펜듈럼 표본 **하나**(`0278-walk` SAMPLES)의 경로 ·
 *   ③후·④ 는 범위 밖(판정이 정한 상태 넷). P2 는 팩 두 칸 글자만 — `month`·`daeun` 칸은 안 본다(`0315 §4` 밖).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/* ── 최소 DOM(`tools/measure/0278-walk.mjs` 와 같은 꼴 · 클릭 = 진짜 핸들러) ───────────── */
class El {
  constructor(tag) {
    this.tag = tag; this.children = []; this.attrs = {}; this._text = ''; this._listeners = {};
    this.className = ''; this.hidden = false; this.type = '';
    this.style = {};
  }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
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
  appendChild(n) { this.children.push(n); return n; }
  append(...n) { this.children.push(...n); }
  click() {
    const fns = this._listeners.click || [];
    if (!fns.length) return false;
    for (const fn of fns) fn({ type: 'click' });
    return true;
  }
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
}
globalThis.document = { createElement: (tag) => new El(tag) };
globalThis.fetch = async (url) => {
  const p = fileURLToPath(url);
  if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
  const text = readFileSync(p, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text) };
};
delete globalThis.localStorage;

const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { renderV2TodaySteps, INSTRUMENT_ATTR } = await import('./screens/v2-today-steps.js');
const { REVEALED, INVITE_BY_INSTRUMENT } = await import('./v2StepKeys.js');
const { strictKeys } = await import('../tools/_strict-keys.mjs');

const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));

/** 펜듈럼 표본 — `tools/measure/0278-walk.mjs` SAMPLES 의 pendulum 판(결정론). */
const PENDULUM = Object.freeze({ birth: '1990-05-17', hour: 10, when: '2026-01-01' });
const PROMISE = /예인지|아닌지/;
const DEGREE = /조금|크게|아주/;

const has = (n, cls) => typeof n.className === 'string' && n.className.split(' ').includes(cls);
const textsOf = (root) => root.all((n) => Boolean(n._text)).map((n) => n._text);

test('P1 ★★펜듈럼 상태 넷(① 초대 · ② · ②반응 · ③전) 화면 글자에 「예인지」·「아닌지」 0', async () => {
  const root = renderV2TodaySteps({ birth: PENDULUM.birth, hour: PENDULUM.hour }, PENDULUM.when);
  await new Promise((r) => setTimeout(r, 0));
  const got = root.find((n) => n.attrs[INSTRUMENT_ATTR]);
  assert.ok(got, '화면이 비었다(팩이 안 실렸다)');
  assert.equal(got.attrs[INSTRUMENT_ATTR], 'pendulum', '★표본이 펜듈럼 날이 아니다');

  const states = [];
  states.push({ name: '① 초대', texts: textsOf(root) });
  const next = root.find((n) => has(n, 'v2-step__next'));
  assert.ok(next && next.click(), '① → ② 버튼이 없거나 안 눌린다');
  states.push({ name: '②', texts: textsOf(root) });
  const act = root.find((n) => has(n, 'v2-step__act'));
  assert.ok(act && act.click(), '② 행동 버튼이 없거나 안 눌린다');
  states.push({ name: '②반응', texts: textsOf(root) });
  // RC41: the old automatic draw CTA is replaced by seven accessible choices.
  const toCards = root.find((n) => has(n, 'v2-step__to3'));
  assert.ok(toCards && !toCards.hidden && toCards.click(), '② → ③ 카드 선택 문이 안 열렸다');
  assert.equal(root.find((n) => has(n, 'v2-step--3')).hidden, false);
  assert.equal(root.all((n) => has(n, 'rc41-pick')).length, 7, '③전 — 뒷면 일곱 장이 안 섰다');
  states.push({ name: '③전', texts: textsOf(root) });

  /* ★양성 대조 — 초대 글자(디스크 팩)가 ① 화면에 **있다**(없으면 이 자는 0 을 잠근다). */
  const invite = pack[INVITE_BY_INSTRUMENT.pendulum];
  assert.ok(states[0].texts.includes(invite), `★① 화면에 펜듈럼 초대 「${invite}」 가 없다 — 자가 화면을 못 본다`);
  for (const s of states) assert.ok(s.texts.length > 5, `${s.name}: 모은 글자가 ${s.texts.length} 개뿐이다`);

  const hits = new Set();
  for (const s of states) for (const t of s.texts) if (PROMISE.test(t)) hits.add(t);
  assert.deepEqual([...hits], [], `★예/아니오 약속 ${hits.size} 줄 — ${[...hits].join(' | ')}`);
});

test('P2 ★★수정구 올해 칸(+ · −)에 정도 낱말(조금·크게·아주) 0 — 칸은 부호로만 갈린다', () => {
  /* ★없는 칸을 읽으면 터진다(silent-read S6 · 부호 칸 셋 = `+`·`-`·`0`). */
  const year = strictKeys(REVEALED.year, ['+', '-', '0'], 'v2TodayPromise: REVEALED.year');
  const keys = [year['+'], year['-']];
  assert.equal(new Set(keys).size, 2, '올해 칸 키가 둘이 아니다');
  const bad = keys.filter((k) => {
    assert.equal(typeof pack[k], 'string', `팩에 없는 키 — ${k}`);
    return DEGREE.test(pack[k]);
  });
  assert.deepEqual(bad.map((k) => `${k} 「${pack[k]}」`), [], `★정도 낱말 ${bad.length} 칸`);
});
