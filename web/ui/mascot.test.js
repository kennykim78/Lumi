/**
 * Mascot 스모크(DOM-stub) — 5종 마스코트 생성 계약.
 * 검증: (1) 각 kind 가 엘리먼트 반환 (2) role="img" (3) 직렬화 출력에 raw hex 0(전부 var(...)).
 * 스텁은 createElementNS 미지원 → mascot.js 의 createElement 폴백 경로를 탄다(ReportView.smoke 패턴).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

/* ── 최소 DOM 스텁(ReportView.smoke.test.js 와 동형) ── */
class Node {
  constructor(tag) {
    this.tag = tag;
    this.attrs = {};
    this._html = '';
  }
  set innerHTML(v) {
    this._html = v == null ? '' : String(v);
  }
  get innerHTML() {
    return this._html;
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  getAttribute(k) {
    return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null;
  }
}
// createElementNS 를 제공하지 않음 → mascot.js 는 createElement 폴백을 사용.
globalThis.document = { createElement: (tag) => new Node(tag) };

const { Mascot, MASCOT_KINDS, mascotForSituation } = await import('./mascot.js');

/** 엘리먼트를 직렬화(태그 속성 + 내부 SVG 문자열)해 hex 검사용 문자열 생성. */
function serialize(elm) {
  const attrs = Object.entries(elm.attrs)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
  return `<${elm.tag} ${attrs}>${elm.innerHTML}</${elm.tag}>`;
}

const HEX_RE = /#[0-9a-fA-F]{3,8}\b/;

test('MASCOT_KINDS = 5종(moon·cloud·heart·block·sun)', () => {
  assert.deepEqual([...MASCOT_KINDS].sort(), ['block', 'cloud', 'heart', 'moon', 'sun']);
});

test('각 kind: 엘리먼트 반환 · role="img" · 직렬화 hex 0(전부 var())', () => {
  for (const kind of MASCOT_KINDS) {
    const el = Mascot({ kind, size: 54, label: 'x' });
    assert.ok(el, `${kind} 엘리먼트 반환`);
    assert.equal(el.tag, 'svg', `${kind} 는 svg`);
    assert.equal(el.getAttribute('role'), 'img', `${kind} role=img`);
    assert.equal(el.getAttribute('viewBox'), '0 0 54 54', `${kind} viewBox`);
    const s = serialize(el);
    assert.equal(HEX_RE.test(s), false, `${kind} 직렬화 출력에 raw hex 0`);
    assert.ok(s.includes('var(--mascot-'), `${kind} 마스코트 토큰 사용`);
  }
});

test('label 있으면 aria-label · 없으면 aria-hidden(장식)', () => {
  const withLabel = Mascot({ kind: 'moon', label: '오늘' });
  assert.equal(withLabel.getAttribute('aria-label'), '오늘');
  assert.equal(withLabel.getAttribute('aria-hidden'), null);

  const deco = Mascot({ kind: 'moon' });
  assert.equal(deco.getAttribute('aria-hidden'), 'true');
  assert.equal(deco.getAttribute('aria-label'), null);
});

test('size 반영 · 미지의 kind 는 moon 폴백', () => {
  const big = Mascot({ kind: 'sun', size: 96 });
  assert.equal(big.getAttribute('width'), '96');
  assert.equal(big.getAttribute('height'), '96');

  const fallback = Mascot({ kind: 'nope' });
  assert.ok(fallback.getAttribute('class').includes('mascot--moon'), '미지 kind → moon');
});

test('faces: moon, cloud, heart, block have three of their own · no face or unknown face = the usual one', () => {
  for (const kind of ['moon', 'cloud', 'heart', 'block']) {
    const usual = Mascot({ kind }).innerHTML;
    const faces = ['good', 'normal', 'caution'].map((face) => Mascot({ kind, face }).innerHTML);
    assert.equal(new Set(faces).size, 3, `${kind} faces differ from each other`);
    assert.ok(faces.every((s) => s.includes(`var(--mascot-${kind}-body)`) && !HEX_RE.test(s)), `${kind} body colour, no hex`);
    assert.notEqual(faces[0], usual);
    assert.notEqual(faces[2], usual);
    assert.equal(Mascot({ kind, face: 'nope' }).innerHTML, usual);
  }
  assert.equal(Mascot({ kind: 'sun', face: 'good' }).innerHTML, Mascot({ kind: 'sun' }).innerHTML, 'sun has no result faces');
});

test('mascotForSituation 매핑(bored→moon·bond→cloud·date→heart·work→block·party→sun)', () => {
  assert.equal(mascotForSituation('bored'), 'moon');
  assert.equal(mascotForSituation('bond'), 'cloud');
  assert.equal(mascotForSituation('date'), 'heart');
  assert.equal(mascotForSituation('work'), 'block');
  assert.equal(mascotForSituation('party'), 'sun');
  assert.equal(mascotForSituation('unknown'), 'moon');
});
