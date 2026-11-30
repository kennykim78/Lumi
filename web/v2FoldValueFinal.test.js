/**
 * 값 든 접힘 마감 잠금(T-N) — 판정 0397 §2-1 · §2-4 · §3 T-final T-N ①~⑥ (⑦ 은 web/v2Entries.test.js 끝).
 * 각 시험 머리 「죽이는 뮤턴트」 = qa-final 이 사본에서 넣는 이름. 가짜 DOM(브라우저 0) — 진짜 DOM 몫은 T-B(v2FoldValueBrowser).
 *
 * ⚠️이 자가 안 보는 것: 진짜 DOM 의 innerHTML 파서(그래서 FV3 가 구조 스캔을 따로 둔다 — 가짜 DOM 은 innerHTML 을 대입해도
 *   파서가 없어 글자 그대로 남는다 = N1 이 우연히 죽던 이유) · 렌더 높이 · 키보드 · 다크. 온보딩 화면 전체(mountOnboarding)는
 *   innerHTML 마크업이라 못 돌린다 — 온보딩 값 함수 직접 호출 + 호출부 원천 단언으로 좁혔다.
 * 환경: 사본 루트 시험은 이 파일의 위치로 정해진다(C:\tmp\lumi-* 사본에 복사해 돌리면 그 사본 코드를 본다).
 *
 * ★N3 「값이 든 채 화면이 다시 서는 실제 길」 탐색 결과(코드로 확인, 2026-11-02): **실제 길 0**.
 *   foldOptional 호출부는 둘뿐이다 — (a) 온보딩 mountOnboarding: 호스트(web/app.js)가 ctx 를 name '' · hour '' 로 고정(FV6ⓑ 가 잠금) ·
 *   (b) 궁합 상대 칸: 폼이 빈 칸으로 서고(입력 보존 꼴 = 잡아 둔 DOM 을 takeCoupleScene 이 그대로 다시 붙임 = 접힘을 다시 세우지 않는다) ·
 *   ?p= 주입은 접힘이 선 **뒤** 에 칸을 채우고 input 사건을 낸다(→ 부모 리스너가 칠함, FV2/SE1 가 잠금).
 *   그래서 FV4 는 「장래 대비 잠금」 — 칸에 값을 먼저 넣고 접힘을 세우는 가짜 DOM 만으로 마운트 시 refresh 를 잠근다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { stripComments, stripStrings } from '../tools/strip-strings.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const rd = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(rd('i18n/ko.json'));
const note = (s) => process.stdout.write(`${s}
`);

class FakeEl {
  constructor(tag) {
    this.tagName = String(tag).toUpperCase();
    this.childNodes = [];
    this.parentNode = null;
    this.attrs = new Map();
    this.listeners = new Map();
    this.className = '';
    this.hidden = false;
    this.value = '';
    this.style = { cssText: '' };
    this._text = null;
  }
  get children() { return this.childNodes.filter((n) => n instanceof FakeEl); }
  get nextElementSibling() {
    if (!this.parentNode) return null;
    const sib = this.parentNode.children;
    return sib[sib.indexOf(this) + 1] || null;
  }
  get textContent() { return this._text != null ? this._text : this.childNodes.map((n) => n.textContent).join(''); }
  set textContent(v) { for (const c of this.childNodes) c.parentNode = null; this.childNodes = []; this._text = String(v); }
  _detach(n) { if (n.parentNode) { const a = n.parentNode.childNodes; a.splice(a.indexOf(n), 1); n.parentNode = null; } }
  appendChild(n) { this._detach(n); this._text = null; this.childNodes.push(n); n.parentNode = this; return n; }
  append(...ns) { for (const n of ns) this.appendChild(n); }
  insertBefore(n, ref) {
    if (!ref) return this.appendChild(n);
    this._detach(n);
    this._text = null;
    const i = this.childNodes.indexOf(ref);
    if (i < 0) throw new Error('insertBefore: ref not a child');
    this.childNodes.splice(i, 0, n);
    n.parentNode = this;
    return n;
  }
  replaceChildren(...ns) { for (const c of this.childNodes) c.parentNode = null; this.childNodes = []; this._text = null; this.append(...ns); }
  remove() { this._detach(this); }
  after(n) { const p = this.parentNode; const nx = p.childNodes[p.childNodes.indexOf(this) + 1]; if (nx) p.insertBefore(n, nx); else p.appendChild(n); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
  hasAttribute(k) { return this.attrs.has(k); }
  addEventListener(type, fn) { if (!this.listeners.has(type)) this.listeners.set(type, []); this.listeners.get(type).push(fn); }
  dispatchEvent(ev) { let n = this; while (n) { for (const fn of n.listeners.get(ev.type) || []) fn(ev); n = n.parentNode; } return true; }
  click() { this.dispatchEvent({ type: 'click', target: this }); }
  focus() {}
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const alts = sel.split(',').map((x) => x.trim());
    const hit = (e) => alts.some((a) => {
      if (a.startsWith('.')) return e.className.split(' ').includes(a.slice(1));
      if (a.startsWith('[')) { const m = /^\[([^=]+)="([^"]*)"\]$/.exec(a); return !!m && e.getAttribute(m[1]) === m[2]; }
      return e.tagName === a.toUpperCase();
    });
    const out = [];
    const walk = (e) => { for (const c of e.children) { if (hit(c)) out.push(c); walk(c); } };
    walk(this);
    return out;
  }
}
class FakeText { constructor(s) { this.data = String(s); this.parentNode = null; } get textContent() { return this.data; } }

let READY = null;
async function mods() {
  if (!READY) {
    READY = (async () => {
      globalThis.document = { createElement: (tag) => new FakeEl(tag), createTextNode: (s) => new FakeText(s), activeElement: null };
      globalThis.Event = class { constructor(type, o) { this.type = type; this.bubbles = !!(o && o.bubbles); } };
      const prevFetch = globalThis.fetch;
      globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () => JSON.parse(readFileSync(fileURLToPath(url), 'utf8')) });
      const imp = (rel) => import(pathToFileURL(join(ROOT, rel)).href);
      const i18n = await imp('web/i18nClient.js');
      await i18n.initI18n('ko');
      globalThis.fetch = prevFetch;
      return {
        t: i18n.t,
        fold: await imp('web/ui/OptionalFold.js'),
        couple: await imp('web/screens/v2-couple-steps.js'),
        bits: await imp('web/screens/v2-skeleton-bits.js'),
        names: await imp('web/callName.js'),
        onb: await imp('web/screens/onboarding.js'),
      };
    })();
  }
  return READY;
}
const rowOf = (f, key) => f.el.querySelector(`[data-row="${key}"]`);
const valueOf = (row) => (row ? row.children.find((c) => c.className.split(' ').includes('settings-row__value')) || null : null);
const HOUR_FMT = (h) => KO.v2steps.hourValue.replace('{h}', String(h));
const ISO = (digits) => `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6, 8)}`;

function withStore(fn) {
  const store = new Map();
  globalThis.localStorage = { get length() { return store.size; }, key: (i) => [...store.keys()][i] ?? null, getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  return Promise.resolve().then(fn).finally(() => { delete globalThis.localStorage; });
}

/**
 * 상대 칸 꼴 + 달력 고름(피커). readBirth 가 고른 달력대로 양력 키를 낸다 — 음력이면 저장 값 없는 다른 양력(= 실제 앱의 음력→양력 환산이 다른 날을 내는 것).
 * 피커 click 손 = 실제 코드(v2-couple-steps.js)와 같은 차례: 달력 상태를 바꾼 뒤 이름 다시 채움 + 시 다시 채움.
 */
async function coupleWithPicker(savedHour) {
  const m = await mods();
  const form = new FakeEl('div');
  const birth = new FakeEl('input');
  form.appendChild(birth);
  const picker = new FakeEl('div');                        // 달력 고름(양력/음력) 상자 — 접힘 부모 안의 형제
  form.appendChild(picker);
  const nameGroup = new FakeEl('div');
  const name = new FakeEl('input');
  nameGroup.appendChild(name);
  form.appendChild(nameGroup);
  const hour = m.couple.hourCell('fv');
  form.appendChild(hour.el);
  const cal = { mode: 'solar' };
  const readBirth = (text) => (cal.mode === 'lunar' ? '2001-01-01' : ISO(text));   // 음력 = 저장 값 없는 다른 양력
  const refreshName = m.bits.wireNameRefill(birth, name, readBirth);
  const refillHour = () => hour.refill(savedHour.get(readBirth(birth.value).replace(/-/g, '')) ?? null);
  birth.addEventListener('input', refillHour);
  picker.addEventListener('click', () => { refreshName(); refillHour(); });
  const f = m.fold.foldOptional([
    { key: 'name', label: m.t('onboarding.nameRow'), optional: m.t('common.optional'), field: nameGroup, value: () => m.fold.textFieldValue(name) },
    { key: 'hour', label: m.t('onboarding.hourRow'), optional: m.t('common.optional'), field: hour.el, value: hour.foldValue },
  ]);
  const typeBirth = (v) => { birth.value = v; birth.dispatchEvent(new Event('input', { bubbles: true })); };
  const pick = (mode) => { cal.mode = mode; picker.click(); };
  return { m, birth, name, hour, f, typeBirth, pick };
}

/* ── FV1 ① MX-NOCLICK ───────────────────────────────────────────────── */

test('FV1 ★MX-NOCLICK ①: 다시 채움(SY · 9시)이 접힌 채 행 값에 선 뒤 「음력」 클릭 → 두 행 값이 걷힌다 · 값이 칸과 늘 같다 (죽이는 뮤턴트: OptionalFold 사건 목록에서 click 제거)', async () => {
  await withStore(async () => {
    const c = await coupleWithPicker(new Map([['19970715', 9]]));
    c.m.names._resetMemory();
    c.m.names.saveCallName('1997-07-15', 'SY');
    c.typeBirth('19970715');
    /* 대조군 — 다시 채움이 실제로 섰고 행 값도 섰다(안 서면 이 시험은 아무것도 안 잰다) · 행은 접힌 채(OPEN_FOLD 없음). */
    assert.equal(c.name.value, 'SY', '대조군 — 이름 다시 채움');
    assert.equal(c.hour.value(), 9, '대조군 — 시 다시 채움');
    assert.equal(valueOf(rowOf(c.f, 'name')).textContent, 'SY');
    assert.equal(valueOf(rowOf(c.f, 'hour')).textContent, HOUR_FMT(9));
    assert.equal(c.f.isOpen('name') || c.f.isOpen('hour'), false, '접힌 채여야 한다');
    /* 음력 클릭(피커 click) → 다시 채움이 칸을 비운다 → 행 값도 걷혀야 한다. */
    c.pick('lunar');
    assert.equal(c.name.value, '', '음력에서 이름 칸이 비워진다(실제 wireNameRefill)');
    assert.equal(c.hour.value(), null, '음력에서 시 칸이 비워진다(실제 hour.refill)');
    assert.equal(valueOf(rowOf(c.f, 'name')), null, 'MX-NOCLICK — 음력 클릭 뒤 이름 행에 낡은 값이 남았다');
    assert.equal(valueOf(rowOf(c.f, 'hour')), null, 'MX-NOCLICK — 음력 클릭 뒤 시 행에 낡은 값이 남았다');
    /* 불변식 — 양력으로 돌아와도 행 값 == 칸 값(되살아남 여부는 실제 다시 채움이 정한다: 칸이 비었고 저장 값이 있으면 다시 채운다 · 행은 따라간다).
       ★0397 §2-1 은 「빈 채」 로 적었으나 실제 손은 같은 생일로 돌아오면 다시 채운다 — 정의는 「행 == 칸」 이라 그쪽을 잠그고 관측을 보고에 적는다. */
    c.pick('solar');
    const nv = valueOf(rowOf(c.f, 'name'));
    assert.equal(nv ? nv.textContent : '', c.name.value.trim(), '양력 복귀 — 이름 행 값 ≠ 이름 칸');
    const hv = valueOf(rowOf(c.f, 'hour'));
    assert.equal(hv ? hv.textContent : '', c.hour.value() == null ? '' : HOUR_FMT(c.hour.value()), '양력 복귀 — 시 행 값 ≠ 시 칸');
    note(`# FV1 음력 클릭 → 행 값 0/2 · 양력 복귀 → 이름 「${c.name.value}」 · 시 ${c.hour.value()} (행 == 칸)`);
    c.m.names._resetMemory();
  });
});

/* ── FV2 ② OPEN_FOLD 없이 ────────────────────────────────────────────── */

test('FV2 ★② 다시 채움 두 길(이름 · 시)을 OPEN_FOLD 없이(접힌 채) — 행 값 글자 = 저장 값 · 칸은 hidden (죽이는 뮤턴트: refresh 가 접힌 행을 안 칠함)', async () => {
  await withStore(async () => {
    const c = await coupleWithPicker(new Map([['19970715', 14]]));
    c.m.names._resetMemory();
    c.m.names.saveCallName('1997-07-15', '하늘');
    c.typeBirth('19970715');
    for (const k of ['name', 'hour']) {
      assert.equal(rowOf(c.f, k).getAttribute('aria-expanded'), 'false', `${k}: 접힌 채`);
      assert.equal(c.f.isOpen(k), false);
    }
    assert.equal(c.name.parentNode.hidden, true, '이름 칸은 hidden(열지 않았다)');
    assert.equal(c.hour.el.hidden, true, '시 칸은 hidden(열지 않았다)');
    assert.ok(valueOf(rowOf(c.f, 'name')), '이름 행에 값 칸 0 — 접힌 채 안 칠해진다');
    assert.equal(valueOf(rowOf(c.f, 'name')).textContent, '하늘', '이름 행 글자 = 저장 값');
    assert.ok(valueOf(rowOf(c.f, 'hour')), '시 행에 값 칸 0 — 접힌 채 안 칠해진다');
    assert.equal(valueOf(rowOf(c.f, 'hour')).textContent, HOUR_FMT(14), '시 행 글자 = 저장 값(v2steps.hourValue 표기)');
    note('# FV2 접힌 채 이름 「하늘」 · 시 「' + HOUR_FMT(14) + '」');
    c.m.names._resetMemory();
  });
});

/* ── FV3 ③ 구조 스캔 ─────────────────────────────────────────────────── */

const HTML_SINK = /\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/g;
const sinksIn = (src, label) => (stripStrings(stripComments(src, label)).match(HTML_SINK) || []).length;

test('FV3 ★N1s ③ OptionalFold.js 는 HTML 문자열 대입 계열 0 — 주석 · 인용 제외 개수 출력 · 대조군 포함 (죽이는 뮤턴트: 값 칠하기 textContent → innerHTML)', () => {
  /* 대조군 — 스캐너가 실제로 센다 / 말하는 줄은 안 센다(둘 다 보여야 0 이 공허하지 않다). */
  assert.equal(sinksIn('el.innerHTML = x;', 'c1'), 1, '대조군 — 하는 줄을 못 센다');
  assert.equal(sinksIn('a.insertAdjacentHTML("beforeend", y); b.outerHTML = z; c.innerHTML += w;', 'c2'), 3, '대조군 — 세 계열을 못 센다');
  assert.equal(sinksIn('// el.innerHTML = x\n/* outerHTML */ const s = "innerHTML"; const q = \'insertAdjacentHTML\';', 'c3'), 0, '대조군 — 주석 · 인용을 센다(말하는 줄 ≠ 하는 줄)');
  assert.equal(sinksIn('const s = `${el.innerHTML}`;', 'c4'), 1, '대조군 — 템플릿 `${}` 안 하는 줄을 놓친다');
  const src = rd('web/ui/OptionalFold.js');
  const rawMentions = (src.match(HTML_SINK) || []).length;
  const n = sinksIn(src, 'web/ui/OptionalFold.js');
  note(`# FV3 OptionalFold.js 주석·인용 제외 innerHTML 계열 ${n} (원문 낱말 ${rawMentions} · 길이 ${src.length}B)`);
  assert.equal(n, 0, `★OptionalFold.js 에 HTML 문자열 대입 계열 ${n} 개 — 이름 값은 사용자 입력이다(textContent 만)`);
  assert.match(stripComments(src, 'of'), /s\.val\.textContent\s*=\s*v\.text/, '값은 textContent 로 칠한다(긍정 확인)');
});

/* ── FV4 ④ 마운트 시 refresh ─────────────────────────────────────────── */

test('FV4 ★N3 ④ (실제 길 0 — 장래 대비 잠금) 값이 든 채 접힘이 서면 마운트 직후 행 값이 이미 서 있다 (죽이는 뮤턴트: 마운트 시 refresh() 삭제)', async () => {
  const m = await mods();
  const form = new FakeEl('div');
  const nameBlock = new FakeEl('div');
  const nameEl = new FakeEl('input');
  nameBlock.appendChild(nameEl);
  const hourBlock = new FakeEl('div');
  const hourEl = new FakeEl('select');
  hourBlock.appendChild(hourEl);
  form.append(nameBlock, hourBlock);
  nameEl.value = '  SY ';        // 칸에 값이 먼저 든다 — 사건은 아직 한 번도 안 났다
  hourEl.value = 'unknown';
  const f = m.fold.foldOptional([
    { key: 'name', label: 'n', optional: 'o', field: nameBlock, value: () => m.onb.onbFoldValue('name', nameEl) },
    { key: 'hour', label: 'h', optional: 'o', field: hourBlock, value: () => m.onb.onbFoldValue('hour', hourEl) },
  ]);
  assert.ok(valueOf(rowOf(f, 'name')), 'N3 — 마운트 직후 이름 행 값 0(사건 없이는 안 칠해진다)');
  assert.equal(valueOf(rowOf(f, 'name')).textContent, 'SY');
  assert.ok(valueOf(rowOf(f, 'hour')), 'N3 — 마운트 직후 시 행 값 0');
  assert.equal(valueOf(rowOf(f, 'hour')).textContent, KO.saju.hourUnknown);
  /* 대조군 — 빈 칸으로 서면 값 0(마운트 refresh 가 값을 지어내지 않는다). */
  const nb = new FakeEl('div'); const ne = new FakeEl('input'); nb.appendChild(ne);
  const hb = new FakeEl('div'); const he = new FakeEl('select'); hb.appendChild(he);
  new FakeEl('div').append(nb, hb);
  const g = m.fold.foldOptional([
    { key: 'name', label: 'n', optional: 'o', field: nb, value: () => m.onb.onbFoldValue('name', ne) },
    { key: 'hour', label: 'h', optional: 'o', field: hb, value: () => m.onb.onbFoldValue('hour', he) },
  ]);
  assert.equal(valueOf(rowOf(g, 'name')), null);
  assert.equal(valueOf(rowOf(g, 'hour')), null);
  note('# FV4 실제 길 0 — 가짜 DOM(칸 값 먼저 → 접힘) 마운트 직후 이름 「SY」 · 시 「' + KO.saju.hourUnknown + '」 · 대조군 빈 칸 0');
});

/* ── FV5 ⑤ aria-hidden ───────────────────────────────────────────────── */

test('FV5 ★N4 ⑤ 값 칸에 aria-hidden 없음 · 행 접근 이름(텍스트 합)에 값 포함 · 꺾쇠만 aria-hidden (죽이는 뮤턴트: 값 칸에 aria-hidden)', async () => {
  await withStore(async () => {
    const c = await coupleWithPicker(new Map([['19970715', 9]]));
    c.m.names._resetMemory();
    c.m.names.saveCallName('1997-07-15', 'SY');
    c.typeBirth('19970715');
    for (const [k, want] of [['name', 'SY'], ['hour', HOUR_FMT(9)]]) {
      const row = rowOf(c.f, k);
      const v = valueOf(row);
      assert.ok(v, `${k}: 값 칸이 없다`);
      assert.equal(v.hasAttribute('aria-hidden'), false, `N4 — ${k} 값 칸에 aria-hidden(값은 정보다 · 스크린리더가 못 읽는다)`);
      for (let p = v.parentNode; p && p !== c.f.el; p = p.parentNode) assert.equal(p.hasAttribute('aria-hidden'), false, `${k}: 조상에 aria-hidden`);
      assert.ok(row.textContent.includes(want), `${k}: 행 접근 이름 「${row.textContent}」 에 값 「${want}」 없음`);
      const chev = row.children.find((x) => x.className.split(' ').includes('settings-row__chevron'));
      assert.equal(chev.getAttribute('aria-hidden'), 'true', '대조군 — 꺾쇠는 장식(aria-hidden)');
    }
    c.m.names._resetMemory();
  });
});

/* ── FV6 ⑥ 온보딩 값 배선 · 도달 불가 ──────────────────────────────────── */

test('FV6 ★N5·N9 ⑥ⓐ 온보딩 값 함수 — 이름 = 이름 칸 · 시 = 시 칸(채운 주입) + 호출부가 제 칸을 넘긴다 (죽이는 뮤턴트: N5 이름 행에 hourEl · N9 시 값 () => null)', async () => {
  const m = await mods();
  const nameEl = { value: '  SY ' };
  const hourEl = { value: 'unknown' };
  /* 두 칸이 다른 값이라야 서로 바꿔 꽂은 배선을 가른다. */
  assert.deepEqual(m.onb.onbFoldValue('name', nameEl), { text: 'SY' }, 'N9 — 이름 값 = 이름 칸(앞뒤 공백만 뺌)');
  assert.deepEqual(m.onb.onbFoldValue('hour', hourEl), { text: KO.saju.hourUnknown, unset: true }, 'N9 — 시 모름 값 = saju.hourUnknown · unset');
  assert.equal(m.onb.onbFoldValue('name', hourEl).text, 'unknown', '대조군 — 함수는 받은 칸을 읽는다(칸 바꿔 꽂으면 값이 바뀐다)');
  assert.throws(() => m.onb.onbFoldValue('nope', nameEl), /unknown fold row/, '모르면 터진다');
  /* 호출부 — mountOnboarding 은 innerHTML 마크업이라 못 돌린다: 원천에서 접힘 호출 안의 두 행이 제 칸을 넘기는지 읽는다. */
  const src = stripComments(rd('web/screens/onboarding.js'), 'onboarding.js');
  const call = src.slice(src.indexOf('foldOptional(['), src.indexOf(']);', src.indexOf('foldOptional([')));
  assert.match(call, /key:\s*'name'[^\n]*value:\s*\(\)\s*=>\s*onbFoldValue\('name',\s*nameEl\)/, 'N5 — 이름 행이 이름 칸(nameEl)을 안 넘긴다');
  assert.match(call, /key:\s*'hour'[^\n]*value:\s*\(\)\s*=>\s*onbFoldValue\('hour',\s*hourEl\)/, 'N5 — 시 행이 시 칸(hourEl)을 안 넘긴다');
  note('# FV6ⓐ 온보딩 값 함수 직접 호출 2 + 호출부 원천 2 (name→nameEl · hour→hourEl)');
});

test('FV6b ★시 잠금 ⑥ⓑ 온보딩 birth·name 은 합류 프리필 · hour 는 계속 \'\' (뮤턴트: app.js 프리필 식 변경 · hour 에 값)', () => {
  // 0449 §5-4: birth·name 은 합류 프리필 · hour 는 계속 '' (총괄 12/01 05:3x 승인)
  const app = stripComments(rd('web/app.js'), 'app.js');
  const at = app.indexOf('mountOnboarding(\n');
  assert.ok(at >= 0, 'mountOnboarding 호출을 못 찾았다');
  const ctx = app.slice(at, app.indexOf('{ onStart }', at));
  assert.match(ctx, /birth:\s*prefill\s*\?\s*isoToDisplay\(prefill\.birth\)\s*:\s*'',\s*name:\s*prefill\s*\?\s*prefill\.nickname\s*:\s*'',\s*hour:\s*'',/, '★이게 바뀌면 온보딩 시 값 표기(`saju.hourOptions`(「진시 (07–09시)」) ≠ 판 「9시」) 결정이 다시 선다 — 0397 §2-6');
  assert.equal((app.match(/mountOnboarding\(/g) || []).length, 1, '호출부가 둘 이상 — 또 다른 프리필 길이 생겼다');
  note('# FV6b 온보딩 합류 프리필 birth = prefill ? isoToDisplay(prefill.birth) : \'\' · name = prefill ? prefill.nickname : \'\' · hour \'\' 잠금 (호출부 1)');
});
