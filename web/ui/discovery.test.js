/**
 * CW-C W0 · 발견 헬퍼 3종 스모크(DOM-stub · ReportView.smoke/mascot 스텁 패턴).
 *
 * 잠그는 것:
 *   · 노출 문자열은 전부 **주입값**(모듈 자체 카피 0 · 불변 #2) — 소스에 한글 0 을 직접 검사
 *   · 인라인 style/hex 0(토큰 규약)
 *   · 앵커 A안: 문장 1회 노출(복제 0) · 멱등 · 대상 없으면 graceful null
 *   · 11a~11e 는 컴프 turn-11 확정 정식화 → data-comp-pending 제거(마커 부재를 잠근다)
 *   · 순수 표시: 저장/네트워크/엔진 import 0(정적 검사)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/* ── 최소 DOM 스텁 ─────────────────────────────────────────────── */
class Node {
  constructor(tag) {
    this.tag = tag;
    this.className = '';
    this._text = '';
    this.attrs = {};
    this.children = [];
    this.dataset = {};
    this.open = false;
    this.parentNode = null;
    this.classList = {
      add: (c) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        set.add(c);
        this.className = [...set].join(' ');
      },
      contains: (c) => this.className.split(/\s+/).includes(c),
      // W-A: 칩 선택 토글(is-on)에 필요.
      remove: (c) => {
        this.className = this.className
          .split(/\s+/)
          .filter((x) => x && x !== c)
          .join(' ');
      },
      toggle: (c, on) => {
        if (on) this.classList.add(c);
        else this.classList.remove(c);
      },
    };
    /** W-A: 칩 클릭 시뮬레이션용 최소 이벤트 레지스트리. */
    this._listeners = {};
  }
  addEventListener(type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  }
  click() {
    (this._listeners.click || []).forEach((fn) => fn());
  }
  set textContent(v) {
    this._text = v == null ? '' : String(v);
  }
  get textContent() {
    return this._text;
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  }
  appendChild(n) {
    n.parentNode = this;
    this.children.push(n);
    return n;
  }
  append(...nodes) {
    for (const n of nodes) this.appendChild(n);
  }
  insertBefore(n, ref) {
    n.parentNode = this;
    const i = this.children.indexOf(ref);
    this.children.splice(i < 0 ? this.children.length : i, 0, n);
    return n;
  }
  /** 이 테스트가 쓰는 형태('[data-anchor]')만 지원하는 축약 구현. */
  querySelector(sel) {
    const key = /^\[data-([a-z-]+)\]$/.exec(sel);
    if (!key) return null;
    const prop = key[1].replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    return walk(this).find((n) => n !== this && n.dataset && n.dataset[prop] !== undefined) || null;
  }
}
globalThis.document = { createElement: (tag) => new Node(tag) };

function walk(node, out = []) {
  out.push(node);
  for (const c of node.children) walk(c, out);
  return out;
}
/** 트리 전체 텍스트(중복 노출 검사용). */
function allText(root) {
  return walk(root)
    .map((n) => n._text)
    .filter(Boolean);
}
function byClass(root, cls) {
  return walk(root).filter((n) => n.className.split(/\s+/).includes(cls));
}

const { buildWhyFold, buildTomorrowNote, applyAnchor, buildRecentNote } = await import('./discovery.js');

/* 주입 문자열 — 실제로는 t()/콘텐츠 팩에서 온다(여기선 검출 가능한 마커). */
const L = {
  summary: '[SUMMARY]',
  closing: '[CLOSING]',
  caption: '[CAPTION]',
  rows: [
    { label: '[L1]', text: '[SAW]' },
    { label: '[L2]', text: '[READ]' },
    { label: '[L3]', text: '[WHY]' },
  ],
};

/* ── buildWhyFold (11c) ─────────────────────────────────────────── */

test('buildWhyFold — details/summary + 3줄 + 종결구, 문자열은 전부 주입값', () => {
  const node = buildWhyFold({ summaryLabel: L.summary, rows: L.rows, closing: L.closing, source: 'element' });
  assert.ok(node);
  assert.equal(node.tag, 'details');
  assert.equal(byClass(node, 'why-fold__summary')[0]._text, L.summary);
  assert.equal(byClass(node, 'why-fold__row').length, 3);
  const texts = allText(node);
  for (const s of ['[SAW]', '[READ]', '[WHY]', L.summary, ` ${L.closing}`]) assert.ok(texts.includes(s), s);
  // reason 소스는 data 속성으로만(비노출).
  assert.equal(node.dataset.source, 'element');
  assert.ok(!texts.includes('element'));
});

test('buildWhyFold — 종결구는 마지막 줄에 1회만 붙는다(SSOT)', () => {
  const node = buildWhyFold({ summaryLabel: L.summary, rows: L.rows, closing: L.closing });
  const closings = byClass(node, 'why-fold__closing');
  assert.equal(closings.length, 1);
  assert.equal(closings[0].parentNode, byClass(node, 'why-fold__text')[2]);
});

test('buildWhyFold — 빈 줄 생략 · 줄 0/라벨 부재면 null(graceful)', () => {
  const node = buildWhyFold({ summaryLabel: L.summary, rows: [L.rows[0], { label: '[X]', text: '' }] });
  assert.equal(byClass(node, 'why-fold__row').length, 1);
  assert.equal(buildWhyFold({ summaryLabel: L.summary, rows: [] }), null);
  assert.equal(buildWhyFold({ summaryLabel: '', rows: L.rows }), null);
  assert.equal(buildWhyFold(), null);
});

test('buildWhyFold — 기본 접힘 · open 옵션으로 펼침 · 정식화(comp-pending 제거)', () => {
  assert.equal(buildWhyFold({ summaryLabel: L.summary, rows: L.rows }).open, false);
  assert.equal(buildWhyFold({ summaryLabel: L.summary, rows: L.rows, open: true }).open, true);
  // 11c 컴프 turn-11 확정 → 마커 제거(정식화). 재부착 회귀를 잠근다.
  assert.equal(buildWhyFold({ summaryLabel: L.summary, rows: L.rows }).dataset.compPending, undefined);
});

/* ── buildTomorrowNote (11d) ────────────────────────────────────── */

test('buildTomorrowNote — 1줄 + 장식 도트(aria-hidden) · CTA 없음', () => {
  const node = buildTomorrowNote({ text: '[TOMORROW]' });
  assert.ok(node);
  // 11d 정식화 → 마커 제거.
  assert.equal(node.dataset.compPending, undefined);
  assert.equal(byClass(node, 'tomorrow-note__text')[0]._text, '[TOMORROW]');
  assert.equal(byClass(node, 'tomorrow-note__dot')[0].getAttribute('aria-hidden'), 'true');
  // CTA 아님 — 버튼/링크 노드 0.
  assert.equal(walk(node).filter((n) => n.tag === 'button' || n.tag === 'a').length, 0);
});

test('buildTomorrowNote — 빈 텍스트면 null(블록 자체 미노출)', () => {
  assert.equal(buildTomorrowNote({ text: '' }), null);
  assert.equal(buildTomorrowNote(), null);
});

/* ── applyAnchor (11e · A안) ────────────────────────────────────── */

function rootWithAnchor() {
  const root = document.createElement('div');
  const hero = document.createElement('p');
  hero.textContent = '[HERO SENTENCE]';
  hero.dataset.anchor = 'hero';
  root.appendChild(hero);
  const other = document.createElement('p');
  other.textContent = '[OTHER]';
  root.appendChild(other);
  return { root, hero };
}

test('applyAnchor — in-place 강조 + 캡션 삽입, 문장 복제 0(A안 · §I-8)', () => {
  const { root, hero } = rootWithAnchor();
  const res = applyAnchor(root, { caption: L.caption });
  assert.ok(res);
  assert.equal(res.target, hero);
  assert.equal(res.captionPlaced, true);
  assert.ok(hero.classList.contains('anchor-mark'));
  // 히어로 문장은 트리에 정확히 1회만 존재(전용 카드 복제 = B안 아님).
  assert.equal(allText(root).filter((s) => s === '[HERO SENTENCE]').length, 1);
  // 캡션은 대상 **앞**에 삽입.
  const caps = byClass(root, 'anchor-caption');
  assert.equal(caps.length, 1);
  assert.ok(root.children.indexOf(caps[0]) < root.children.indexOf(hero));
  // 11e 정식화 → 마커 제거(강조는 anchor-mark 클래스로만).
  assert.equal(hero.dataset.compPending, undefined);
});

test('applyAnchor — 멱등: 두 번 호출해도 캡션이 쌓이지 않는다', () => {
  const { root } = rootWithAnchor();
  applyAnchor(root, { caption: L.caption });
  const second = applyAnchor(root, { caption: L.caption });
  assert.equal(second.captionPlaced, false);
  assert.equal(byClass(root, 'anchor-caption').length, 1);
});

test('applyAnchor — 대상 없음/루트 없음이면 null(graceful · 결과 렌더 무영향)', () => {
  const empty = document.createElement('div');
  assert.equal(applyAnchor(empty, { caption: L.caption }), null);
  assert.equal(applyAnchor(null, { caption: L.caption }), null);
  assert.equal(applyAnchor(), null);
});

test('applyAnchor — target 직접 지정 · 캡션 없으면 강조만(captionPlaced=false)', () => {
  const { root, hero } = rootWithAnchor();
  const res = applyAnchor(root, { target: hero });
  assert.equal(res.target, hero);
  assert.equal(res.captionPlaced, false);
  assert.ok(hero.classList.contains('anchor-mark'));
  assert.equal(byClass(root, 'anchor-caption').length, 0);
});

/* ── 소스 정적 규약 ─────────────────────────────────────────────── */

const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'discovery.js'), 'utf8');
/** 주석(문서)은 한글 허용 — 코드 라인만 검사한다. */
const CODE_LINES = SRC.split(/\r?\n/).filter((l) => {
  const s = l.trim();
  return s && !s.startsWith('*') && !s.startsWith('/*') && !s.startsWith('//');
});

test('불변 #2 — 코드 라인에 한글 리터럴 0(전부 주입)', () => {
  const hits = CODE_LINES.filter((l) => /[가-힣]/.test(l));
  assert.deepEqual(hits, []);
});

test('토큰 규약 — 인라인 hex · style 대입 0', () => {
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(CODE_LINES.join('\n')), false);
  assert.equal(/\.style\s*\./.test(CODE_LINES.join('\n')), false);
});

test('순수 표시 — import 0 · 저장/네트워크/엔진 호출 0', () => {
  assert.equal(/^\s*import\s/m.test(SRC), false, 'discovery.js 는 의존성이 없어야 한다');
  for (const banned of ['localStorage', 'sessionStorage', 'fetch(', 'XMLHttpRequest', 'generateDaily', 'hashSeed']) {
    assert.equal(SRC.includes(banned), false, banned);
  }
});

/* ── W-A: buildChipGroup (11a/11b) · buildContextSwitch (After Context) ────── */

const { buildChipGroup, buildContextSwitch } = await import('./discovery.js');

const CHIPS = [
  { key: 'meet', label: '[MEET]' },
  { key: 'alone', label: '[ALONE]' },
  { key: 'busy', label: '[BUSY]' },
];

test('buildChipGroup — 칩 3개·미선택 시작·aria-pressed 전부 false', () => {
  const node = buildChipGroup({ title: '[TITLE]', hint: '[HINT]', chips: CHIPS });
  assert.ok(node);
  const btns = byClass(node, 'discovery-chip');
  assert.equal(btns.length, 3);
  assert.deepEqual(btns.map((b) => b.getAttribute('aria-pressed')), ['false', 'false', 'false']);
  assert.deepEqual(btns.map((b) => b._text), ['[MEET]', '[ALONE]', '[BUSY]']);
  // 11a 정식화 → 마커 제거.
  assert.equal(node.dataset.compPending, undefined);
  // 그룹 시맨틱(a11y)
  assert.equal(byClass(node, 'discovery-chips__row')[0].getAttribute('role'), 'group');
});

test('buildChipGroup — 선택 시 콜백 key · aria-pressed 는 1개만 true', () => {
  const seen = [];
  const node = buildChipGroup({ chips: CHIPS, onSelect: (k) => seen.push(k) });
  const btns = byClass(node, 'discovery-chip');
  btns[2].click();
  assert.deepEqual(seen, ['busy']);
  assert.deepEqual(btns.map((b) => b.getAttribute('aria-pressed')), ['false', 'false', 'true']);
  assert.ok(btns[2].classList.contains('is-on'));
});

test('buildChipGroup — 재선택 = 해제(미선택 허용 → freeze 경로 복귀)', () => {
  const seen = [];
  const node = buildChipGroup({ chips: CHIPS, onSelect: (k) => seen.push(k) });
  const btns = byClass(node, 'discovery-chip');
  btns[0].click();
  btns[0].click();
  assert.deepEqual(seen, ['meet', null], '두 번째 탭은 null(해제)을 돌려줘야 한다');
  assert.deepEqual(btns.map((b) => b.getAttribute('aria-pressed')), ['false', 'false', 'false']);
});

test('buildChipGroup — list 변형(11b 챕터)은 별도 클래스(정식화·마커 제거)', () => {
  const node = buildChipGroup({ chips: CHIPS, variant: 'list' });
  assert.equal(node.dataset.compPending, undefined);
  assert.ok(node.classList.contains('discovery-chips--list'));
});

test('buildChipGroup — 빈 목록/무효 칩이면 null(graceful)', () => {
  assert.equal(buildChipGroup({ chips: [] }), null);
  assert.equal(buildChipGroup({ chips: [{ key: 'x' }, { label: 'y' }] }), null);
  assert.equal(buildChipGroup(), null);
});

test('buildContextSwitch — 현재 라벨 표시 + 피커는 기본 접힘(aria-expanded)', () => {
  const node = buildContextSwitch({
    prefixLabel: '[PREFIX]',
    currentLabel: '[NONE]',
    changeLabel: '[CHANGE]',
    chips: CHIPS,
  });
  assert.ok(node);
  assert.equal(byClass(node, 'context-switch__current')[0]._text, '[NONE]');
  const btn = byClass(node, 'context-switch__change')[0];
  assert.equal(btn.getAttribute('aria-expanded'), 'false');
  const picker = byClass(node, 'context-switch__picker')[0];
  assert.equal(picker.hidden, true);
  btn.click();
  assert.equal(picker.hidden, false);
  assert.equal(btn.getAttribute('aria-expanded'), 'true');
});

test('buildContextSwitch — 피커에서 고르면 onSelect(key) 로 재계산 요청', () => {
  const seen = [];
  const node = buildContextSwitch({ chips: CHIPS, onSelect: (k) => seen.push(k) });
  byClass(node, 'discovery-chip')[1].click();
  assert.deepEqual(seen, ['alone']);
});

/* ── C4: buildRecentNote (컴프 turn-12 12a/12b 정식화) ────────────────────── */

test('buildRecentNote — 정식화(comp-pending 제거) · 뮤트 보조 카드 · 텍스트 주입', () => {
  const node = buildRecentNote({ text: '[RECENT]', trend: 'falling' });
  assert.ok(node);
  assert.equal(node.dataset.compPending, undefined, 'turn-12 확정 → 마커 제거');
  assert.equal(node.dataset.trend, 'falling', 'trend 는 data 속성으로만(비노출)');
  assert.equal(byClass(node, 'recent-note__card').length, 1, '뮤트 보조 카드 래핑');
  assert.equal(byClass(node, 'recent-note__text')[0]._text, '[RECENT]');
});

test('buildRecentNote — 12a: samples≥1 이면 (과거+오늘) 점 · 오늘만 강조 · 창 7 상한', () => {
  const n3 = buildRecentNote({ text: '[R]', samples: 3 });
  const dots3 = byClass(n3, 'recent-note__dot');
  assert.equal(dots3.length, 4, 'samples 3 → 과거 3 + 오늘 1 = 4 점');
  assert.equal(byClass(n3, 'recent-note__dot--today').length, 1, '오늘 점 1개만 강조');
  assert.ok(dots3[dots3.length - 1].classList.contains('recent-note__dot--today'), '마지막이 오늘');
  // 창 상한 7
  const nBig = buildRecentNote({ text: '[R]', samples: 20 });
  assert.equal(byClass(nBig, 'recent-note__dot').length, 7, '창 7 상한');
  // 점은 장식(값·기간 미노출) → aria-hidden
  assert.equal(byClass(n3, 'recent-note__dots')[0].getAttribute('aria-hidden'), 'true');
});

test('buildRecentNote — 12b: samples 0/미지정이면 점 없음(미니 변형)', () => {
  const n0 = buildRecentNote({ text: '[R]', samples: 0 });
  assert.equal(byClass(n0, 'recent-note__dot').length, 0, 'samples 0 → 점 없음');
  const nU = buildRecentNote({ text: '[R]' });
  assert.equal(byClass(nU, 'recent-note__dot').length, 0, '미지정 → 점 없음');
});

test('buildRecentNote — 빈 텍스트면 null(graceful)', () => {
  assert.equal(buildRecentNote({ text: '' }), null);
  assert.equal(buildRecentNote({}), null);
});
