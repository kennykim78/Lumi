/**
 * ★★**돌려 쓰기(정본 `5a-2`) 배선 잠금** (2026-08-26 · 지시 `0096` 조건 3ⓑ).
 *
 * 발주가 못 박았다: **뒤의 둘은 문구가 아니라 동작이다.**
 *   ① 넣은 값은 다음 사람에게 **안 보인다**
 *   ② 이 기기에만 남고 **판이 끝나면 지워진다**
 *
 * ⚠️ **이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다):
 *   · **본다** — 폼 마크업에 앞사람 값이 실리나 · `reset()` 이 실제로 비우나 ·
 *     폼이 **브라우저 저장소를 쓰나**(스파이) · 합류 뒤 계획(`afterJoinPlan`).
 *   · **안 본다** — 실브라우저 렌더·픽셀 · 서버가 방에 무엇을 담는가(그건 `api/` 소관이고
 *     `join.privacyNote` 가 말한다) · 사람이 화면을 훔쳐보는 것.
 *   ★**「원격 전송 0」의 뜻을 좁혀 적는다**: 돌려 쓰기는 **기존 `join` 말고 새 전송을 안 만든다**.
 *     합류 자체(생일)는 방으로 간다 — 그게 케미 계산의 입력이고 컴프도 같은 고지를 유지한다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const ko = JSON.parse(readFileSync(pjoin(ROOT, 'i18n/ko.json'), 'utf8'));
const tr = (key) => {
  const v = key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), ko);
  return v === undefined ? key : v;
};

/* ── 최소 DOM — `innerHTML` 문자열을 실제로 파싱하지 않는다. 대신 폼 모듈이 쓰는
 *   `querySelector`/`querySelectorAll` 만 **마크업 문자열에서 유추**해 노드를 만든다.
 *   ★모자란 자를 숨기지 않는다 — 그래서 마크업 단언과 동작 단언을 **갈라** 둔다. */
class El {
  constructor(tag) {
    this.tag = tag; this.value = ''; this.disabled = false; this.hidden = false;
    this._text = ''; this.attrs = {}; this._on = new Map(); this.children = [];
    this.style = {}; this.dataset = {};
  }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return this.attrs[k]; }
  removeAttribute(k) { delete this.attrs[k]; }
  hasAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k); }
  remove() { this.removed = true; }
  addEventListener(type, fn) { this._on.set(type, fn); }
  dispatchEvent(ev) { const f = this._on.get(ev.type); if (f) f(ev); return true; }
  appendChild(n) { this.children.push(n); return n; }
  append(...ns) { for (const n of ns) this.children.push(n); }
  replaceChildren(...ns) { this.children = ns; }
  closest() { return null; }        // 생일 피커가 조상 카드를 찾을 때 — 스텁엔 조상이 없다
  querySelector() { return null; }
  querySelectorAll() { return []; }
  focus() { this.focused = true; }
}
class Container extends El {
  constructor() { super('div'); this._nodes = new Map(); }
  set innerHTML(v) {
    this._html = String(v == null ? '' : v);
    this._nodes = new Map();
    // 마크업에 실제로 있는 훅만 노드로 만든다 — 없는 훅은 `querySelector` 가 null 을 준다.
    for (const m of this._html.matchAll(/data-(role|act|birth-picker)="([^"]+)"/g)) {
      this._nodes.set(`[data-${m[1]}="${m[2]}"]`, new El('input'));
    }
    for (const m of this._html.matchAll(/data-mode="([^"]+)"/g)) {
      const n = new El('button');
      n.setAttribute('data-mode', m[1]);
      this._nodes.set(`[data-mode="${m[1]}"]`, n);
    }
  }
  get innerHTML() { return this._html || ''; }
  querySelector(sel) { return this._nodes.get(sel) || null; }
  querySelectorAll(sel) {
    if (sel === '[data-act="mode"]') {
      return [...this._nodes].filter(([k]) => /data-mode=/.test(k)).map(([, v]) => v);
    }
    const one = this._nodes.get(sel);
    return one ? [one] : [];
  }
}
/* ⚠️ `join.js` 는 모듈 최상단에서 부팅을 시도한다 — `getElementById` 가 `null` 을 주면
 *   부팅이 조용히 멈춘다(그게 이 스텁이 노리는 것이다). 없으면 `TypeError` 로 파일 전체가 죽는다. */
globalThis.document = {
  createElement: (tag) => new El(tag),
  getElementById: () => null,
  querySelector: () => null,
  addEventListener: () => {},
};
globalThis.Event = class { constructor(type) { this.type = type; } };

/* ★`t()` 를 살린다 — `joinFormHtml` 은 `i18nClient.t` 를 직접 쓴다.
 *   `initI18n` 은 `fetch` 로 `i18n/<locale>.json` 을 읽으므로 **파일을 그대로 돌려주는 스텁**을 건다.
 *   ⚠️ 사전을 손으로 지어내지 않는다 — **정본 파일**을 읽는다(사본을 만들면 그게 또 갈린다). */
globalThis.fetch = async (url) => {
  const body = readFileSync(fileURLToPath(url), 'utf8'); // ★POSIX 의 앞 `/` 를 지키고 퍼센트 인코딩을 푼다(손 변환은 리눅스에서 `/` 를 잃었다)
  return { ok: true, status: 200, json: async () => JSON.parse(body) };
};

const { initI18n } = await import('./i18nClient.js');
await initI18n('ko');
const { joinFormHtml, mountJoinForm } = await import('./screens/join-form.js');
const { afterJoinPlan, resetPassState, passState } = await import('./join.js');

/* ══ ① 마크업 — 무엇이 있고 무엇이 없나 ═══════════════════════════════ */

test('P1 ★돌려 쓰기에는 코드 필드가 **없다**(정본 5a-2 「코드 입력 없음」)', () => {
  const pass = joinFormHtml({ mode: 'pass', ordinal: 2, showModes: true, showCodeInput: true });
  assert.equal(/data-role="code"/.test(pass), false, '돌려 쓰기에서 코드 입력이 뜨면 안 된다');
  assert.equal(pass.includes(tr('join.codeInput')), false);
  // 대조군 — 코드 방식에서는 뜬다(이 잠금이 「전부 없음」을 보는 게 아니라는 증거).
  const code = joinFormHtml({ mode: 'code', showModes: true, showCodeInput: true });
  assert.ok(/data-role="code"/.test(code));
});

test('P2 세그먼트 넷이 전부 `t()` 경유다 — 리터럴 0(불변 #2)', () => {
  const html = joinFormHtml({ mode: 'pass', ordinal: 2, showModes: true });
  // RC39 5a-r1: 기기 세그먼트만 새 키. 사라짐 화면의 join.mode.code는 보존한다.
  for (const k of ['join.mode.device', 'join.mode.codeHint', 'join.mode.pass', 'join.mode.passHint']) {
    assert.ok(html.includes(tr(k)), `${k} 가 안 보인다`);
    assert.notEqual(tr(k), k, `${k}: i18n 키가 비었다`);
  }
  // 앞 단계를 안 늘린다 — 세그먼트는 **폼 안**이라 폼 마크업 하나에 다 있다.
  assert.ok(html.includes('data-role="modes"'));
});

test('P2b ★★방을 모르면 세그먼트를 안 낸다 — 고르면 넣을 방이 없다(막다른 길)', () => {
  /* ★★2026-08-26 `round-walk` 가 잡은 결함. 첫 판은 `c.showModes || c.mode` 였고,
   *   호출부가 `mode` 를 **늘 넘기므로**(기본 `'code'`) `showModes` 가 무시됐다.
   *   ⇒ 코드 수동 입력 화면(방을 모르는 상태)에도 「이 기기를 돌려 쓰기」가 떴고,
   *   그걸 고르면 **코드 필드가 사라지는데 넣을 방이 없다.**
   *   ★한 판을 끝까지 걸어 보기 전에는 **정적 축 어디에도 안 걸렸다.** */
  const noRoom = joinFormHtml({ showCodeInput: true, mode: 'code' });   // showModes 없음
  assert.equal(/data-role="modes"/.test(noRoom), false, '방을 모르는데 세그먼트가 떴다');
  assert.equal(noRoom.includes(tr('join.mode.pass')), false);
  // 대조군 — 방을 알면(딥링크) 뜬다.
  const known = joinFormHtml({ mode: 'code', showModes: true });
  assert.ok(/data-role="modes"/.test(known));
});

test('P2c ★★매운맛 고지 — **두 방식 모두**에 뜨고, 옵트아웃 버튼은 **안 그린다**', () => {
  /* 지시 0098 조건 3. ★고지는 **말**이고 옵트아웃은 **상태**다 — 이번 것은 말뿐이다.
   *   Kenny 결정(2026-08-26) = 개인 옵트아웃 **보류 유지** ⇒ 버튼 둘은 안 만든다.
   *   ⚠️**죽은 버튼도 안 그린다**(`design.md §10` 무반응 탭 금지) — 그래서 4문구가 아니라 **2문구**다. */
  for (const mode of ['code', 'pass']) {
    const on = joinFormHtml({ mode, showModes: true, spicy: true, ordinal: 2 });
    assert.ok(on.includes(tr('join.spicy.title')), `${mode}: 고지 제목이 없다`);
    assert.ok(on.includes(tr('join.spicy.body')), `${mode}: 고지 본문이 없다`);
    assert.equal(on.includes('좋아요, 같이 할게요'), false, `${mode}: ★옵트아웃 버튼을 그렸다`);
    assert.equal(on.includes('나는 빼 주세요'), false, `${mode}: ★옵트아웃 버튼을 그렸다`);
  }
  // 매운맛이 아닌 방에는 안 뜬다 — 「이 방은 …」이라 방을 알아야 참이 된다.
  const off = joinFormHtml({ mode: 'code', showModes: true });
  assert.equal(off.includes(tr('join.spicy.title')), false);
});

test('P3 ★순번은 **틀**이다 — 리터럴 「2번째」를 박지 않는다', () => {
  const two = joinFormHtml({ mode: 'pass', ordinal: 2 });
  const five = joinFormHtml({ mode: 'pass', ordinal: 5 });
  assert.ok(two.includes('(2번째 사람)'));
  assert.ok(five.includes('(5번째 사람)'), '순번이 안 따라오면 그건 값으로 박은 것이다');
  assert.ok(tr('join.pass.ordinal').includes('{n}'), '★등재가 틀이 아니면 화면도 틀일 수 없다');
});

test('P4 두 고지가 돌려 쓰기에만 뜬다 · CTA 가 「다음 사람에게 넘기기」다', () => {
  const pass = joinFormHtml({ mode: 'pass', ordinal: 2 });
  assert.ok(pass.includes(tr('join.pass.intro')));
  assert.ok(pass.includes(tr('join.pass.localOnly')));
  assert.ok(pass.includes(tr('join.pass.submit')));
  const code = joinFormHtml({ mode: 'code', showCodeInput: true });
  assert.equal(code.includes(tr('join.pass.localOnly')), false);
  assert.ok(code.includes(tr('join.submit')));
});

test('P5 ★마크업에 앞사람 값이 실릴 자리가 없다 — 입력은 `value=` 를 안 갖는다', () => {
  const html = joinFormHtml({ mode: 'pass', ordinal: 3 });
  const inputs = html.match(/<input[^>]*>/g) || [];
  assert.ok(inputs.length >= 2, `입력이 ${inputs.length}개 — 폼이 비었나`);
  for (const i of inputs) {
    assert.equal(/\svalue=/.test(i), false, `★입력에 값이 박혀 있다: ${i.slice(0, 80)}`);
  }
});

/* ══ ② 동작 — 넘기면 지워지나 · 저장소를 쓰나 ═══════════════════════ */

test('P6 ★★`reset()` 이 넣은 값을 실제로 지운다(넣은 값은 다음 사람에게 안 보인다)', () => {
  const c = new Container();
  const form = mountJoinForm(c, { mode: 'pass', ordinal: 2 }, {});
  const birth = c.querySelector('[data-role="birth"]');
  const nick = c.querySelector('[data-role="nick"]');
  birth.value = '1997.03.15';
  nick.value = '민수';
  assert.equal(form.read().nickname, '민수', '전제: 읽히고 있어야 지워지는 것을 잴 수 있다');

  form.reset();

  assert.equal(birth.value, '', '앞사람 생일이 남았다');
  assert.equal(nick.value, '', '앞사람 이름이 남았다');
  assert.equal(form.read().nickname, '');
  assert.equal(form.read().birth, '');
});

test('P7 ★★폼은 브라우저 저장소를 **안 쓴다** — 이 기기에만 남고 판이 끝나면 지워진다', () => {
  const writes = [];
  const spy = {
    setItem: (k, v) => writes.push(['set', k, v]),
    getItem: () => null,
    removeItem: (k) => writes.push(['remove', k]),
  };
  const prevL = globalThis.localStorage; const prevS = globalThis.sessionStorage;
  globalThis.localStorage = spy; globalThis.sessionStorage = spy;
  try {
    const c = new Container();
    const form = mountJoinForm(c, { mode: 'pass', ordinal: 2 }, {});
    c.querySelector('[data-role="birth"]').value = '1997.03.15';
    c.querySelector('[data-role="nick"]').value = '민수';
    form.read();
    form.reset();
  } finally {
    globalThis.localStorage = prevL; globalThis.sessionStorage = prevS;
  }
  assert.deepEqual(writes, [], `★폼이 저장소에 썼다: ${JSON.stringify(writes)}`);
});

test('P8 ★★합류 뒤 계획 — 돌려 쓰기는 `rememberMember` 를 **안 부른다**', () => {
  /* 세션 키는 「이 기기가 누구인가」다. 돌려 쓰기의 방금 그 사람은 **이 기기의 정체가 아니다** —
   *   덮어쓰면 재입장 dedup 이 마지막 사람을 이 기기로 착각한다(A3 계약). */
  assert.deepEqual(afterJoinPlan('pass'),
    { remember: false, clearForm: true, advance: true, goJoined: false });
  // 대조군 — 기존 코드 방식은 **그대로**다(회귀 0).
  assert.deepEqual(afterJoinPlan('code'),
    { remember: true, clearForm: false, advance: false, goJoined: true });
  assert.deepEqual(afterJoinPlan(undefined), afterJoinPlan('code'), '미지정은 기존 동작이다');
});

test('P9 ★판이 끝나면 순번이 지워진다 — 잔여 0', () => {
  resetPassState();
  assert.deepEqual(passState(), { mode: 'code', ordinal: 2 });
  // 상태가 **모듈 변수**라 탭을 닫으면 같이 사라진다 — 저장소에 안 쓴다는 것이 P7 이다.
});
