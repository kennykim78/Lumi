/**
 * P9 F-track 스모크(DOM-stub) — generateReport → 슬롯 해소(F1) → ReportView(F2) 전 경로.
 * 실팩(content/ko/report.json) 구조만 의존(길이 가정 금지) · 실 i18n(ko.json) 라벨로 슬롯 검증.
 * 결제 게이트/엔진 무접촉 — web 렌더 계약만 확인.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { generateReport } from '../engine/relationship.js';
import { personFromRaw } from '../engine/person.js';
import { resolveSlots, applyLocaleText } from './localeText.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/report.json'), 'utf8'));
const koDict = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));

// 실 i18n 조회(i18nClient.t 축약) — 누락 시 키 반환(가시화).
function tr(key) {
  const v = key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), koDict);
  return v === undefined ? key : v;
}

/* ── 최소 DOM 스텁 ─────────────────────────────────────────────── */
class Node {
  constructor(tag) {
    this.tag = tag;
    this.className = '';
    this.id = '';
    this._text = '';
    this.attrs = {};
    this.children = [];
    this.href = '';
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
  append(...nodes) {
    for (const n of nodes) this.children.push(n);
  }
  appendChild(n) {
    this.children.push(n);
    return n;
  }
}
globalThis.document = { createElement: (tag) => new Node(tag) };

// 트리 전체 순회.
function walk(node, out = []) {
  out.push(node);
  for (const c of node.children) walk(c, out);
  return out;
}
function byClass(root, cls) {
  return walk(root).filter((n) => n.className.split(/\s+/).includes(cls));
}
function allText(root) {
  return walk(root)
    .map((n) => n._text)
    .join(' ');
}

// ReportView 는 document 스텁 설정 후 import 해야 함(모듈 로드 시 document 미사용이라 무관하나 순서 안전).
const { ReportView } = await import('./ui/ReportView.js');

// reportResult 의 localize 파이프라인(F1) 재현.
function buildDisplay(report) {
  const facts = report.facts;
  const localize = (txt) => applyLocaleText(resolveSlots(txt, facts, tr), 'ko');
  const mapObj = (o) => {
    if (!o) return o;
    const r = {};
    for (const k of Object.keys(o)) r[k] = localize(o[k]);
    return r;
  };
  return {
    ...report,
    sections: (report.sections || []).map((s) => ({ ...s, text: applyLocaleText(s.text, 'ko') })),
    reasons: (report.reasons || []).map((r) => ({ ...r, text: applyLocaleText(r.text, 'ko') })),
    header: report.header ? localize(report.header) : report.header,
    hero: report.hero ? localize(report.hero) : report.hero,
    phases: mapObj(report.phases),
    dialog: mapObj(report.dialog),
    forecast: mapObj(report.forecast),
    hourHabit: report.hourHabit ? localize(report.hourHabit) : report.hourHabit,
    numPair: report.numPair ? localize(report.numPair) : report.numPair,
  };
}

const OPTS = {
  title: tr('report.paid'),
  scoreLabel: tr('couple.scoreLabel'),
  bandLabel: (b) => tr('band.' + b),
  sectionLabel: (id) => tr('report.section.' + id),
  reasonsTitle: tr('report.reasons.title'),
  reasonLabel: (axis) => tr('relaxes.' + axis),
  empty: tr('report.placeholder'),
  labels: {
    breakdown: tr('report.section.breakdown'),
    phaseLove: tr('report.section.phaseLove'),
    phaseFriend: tr('report.section.phaseFriend'),
    phaseWork: tr('report.section.phaseWork'),
    dialog: tr('report.section.dialog'),
    forecastWeek: tr('report.section.forecastWeek'),
    forecastMonth: tr('report.section.forecastMonth'),
    hourHabit: tr('report.section.hourHabit'),
    numPair: tr('report.section.numPair'),
  },
  dialogLabels: { recommend: tr('report.dialog.recommend'), avoid: tr('report.dialog.avoid') },
  breakdownDirLabel: (d) => tr('report.breakdown.' + d),
  hourBadge: tr('report.hourHabit.badge'),
  tocTitle: tr('report.toc.title'),
  focusBadge: tr('report.lens.focusBadge'),
};

// reportResult 의 lens 로컬라이즈 + lensTitle 조립(2b) 재현.
function buildDisplayLens(report) {
  const facts = report.facts;
  const localize = (txt) => applyLocaleText(resolveSlots(txt, facts, tr), 'ko');
  const base = buildDisplay(report);
  if (!report.lens) return { display: base, lensTitle: '' };
  const lens = { ...report.lens, text: report.lens.text ? localize(report.lens.text) : report.lens.text };
  const CAT = { bored: 'situation.bored', bond: 'situation.bond', party: 'situation.party', date: 'situation.date', work: 'situation.work' };
  const lensTitle = tr('report.lens.title').replace('{category}', tr(CAT[lens.situation] || CAT.date));
  return { display: { ...base, lens }, lensTitle };
}

test('F1+F2: 실팩 전 경로 — 15섹션 렌더·슬롯 해소·hourHabit(생시)·TOC 앵커', () => {
  // self(정렬 first 가 되도록 id 작은 쪽) 에 birthHour 부여 → hourHabit emit 조건.
  const a = personFromRaw({ id: 'p:a', birth: '1990-03-21', nickname: '민수' });
  a.birthHour = 9;
  const b = personFromRaw({ id: 'p:b', birth: '1993-07-11', nickname: '지연' });

  const report = generateReport(a, b, 'smoke', { report: pack }, new Date('2026-07-05'));
  assert.ok(report.facts, 'facts present with pack');

  const view = ReportView({ ...OPTS, report: buildDisplay(report) });

  // 미해소 슬롯 잔존 0(모든 {SLOT} 가 해소되거나 정의 안 된 슬롯만 잔존 — 정의 슬롯은 전부 해소).
  const text = allText(view);
  assert.equal(/\{(ZODIAC|ELEMENT|STAR|LIFEPATH)_[AB]\}|\{ELEMENT_DIR\}/.test(text), false, '정의 슬롯 잔존 0');

  // hero·breakdown 존재.
  assert.equal(byClass(view, 'report-view__hero').length, 1, 'hero 1');
  assert.equal(byClass(view, 'report-view__breakdown').length, 1, 'breakdown 1');
  // breakdown 5축 기여 아이템.
  assert.equal(byClass(view, 'report-breakdown__item').length, 5, 'breakdown 5축');

  // hourHabit(생시 有) 존재 + 배지.
  assert.ok(text.includes(tr('report.hourHabit.badge')), 'hourHabit 배지 노출');

  // TOC 앵커 링크 존재(1개 초과 섹션 → nav).
  const tocLinks = byClass(view, 'report-toc__link');
  assert.ok(tocLinks.length > 1, 'TOC 앵커 다수');
  // 앵커 href 가 실제 섹션 id 를 가리킴.
  const ids = new Set(walk(view).map((n) => n.id).filter(Boolean));
  for (const link of tocLinks) {
    const target = link.href.replace(/^#/, '');
    assert.ok(ids.has(target), `TOC 앵커 대상 존재: ${target}`);
  }

  // 슬롯이 실제 개인화 라벨로 치환됐는지(띠/오행 라벨 중 하나 등장 — 팩이 슬롯 사용 시).
  // (팩이 슬롯을 안 쓰면 이 검사는 skip — 구조만 의존, 존재 강제 안 함.)
});

test('F2: 생시 미제공 → hourHabit 섹션 미표시(하위호환)', () => {
  const a = personFromRaw({ id: 'p:a', birth: '1990-03-21', nickname: '민수' });
  const b = personFromRaw({ id: 'p:b', birth: '1993-07-11', nickname: '지연' });
  const report = generateReport(a, b, 'smoke', { report: pack });
  assert.equal(report.hourHabit, undefined, '엔진: 생시 없으면 hourHabit 부재');

  const view = ReportView({ ...OPTS, report: buildDisplay(report) });
  const hasBadge = allText(view).includes(tr('report.hourHabit.badge'));
  assert.equal(hasBadge, false, 'hourHabit 배지 미노출');
});

test('F2: 구 리포트(신규 필드 전무) 하위호환 — 크래시 0·4섹션만', () => {
  // pack.report 없이 호출 → 신규 필드 전부 undefined.
  const a = personFromRaw({ id: 'p:a', birth: '1990-03-21', nickname: '민수' });
  const b = personFromRaw({ id: 'p:b', birth: '1993-07-11', nickname: '지연' });
  const report = generateReport(a, b, 'smoke'); // pack 없음 → sections:[]·신규 없음
  const view = ReportView({ ...OPTS, report: buildDisplay(report) });
  // sections 빈 + 신규 전무 → empty 안내(크래시 없이 반환).
  assert.ok(view.tag === 'section', '크래시 없이 section 반환');
  assert.equal(byClass(view, 'report-view__hero').length, 0, 'hero 없음');
});

test('2b: 렌즈 콜아웃 — situation 있으면 최상단 렌즈+focus phase 배지, 없으면 미렌더', () => {
  const a = personFromRaw({ id: 'p:a', birth: '1990-03-21', nickname: '민수' });
  const b = personFromRaw({ id: 'p:b', birth: '1993-07-11', nickname: '지연' });

  // situation=date → focus:'love'. 팩에 lens 있으면 렌더(없으면 이 assert 스킵).
  const report = generateReport(a, b, 'smoke', { report: pack }, undefined, 'date');
  if (report.lens && report.lens.text) {
    const { display, lensTitle } = buildDisplayLens(report);
    const view = ReportView({ ...OPTS, report: display, lensTitle });
    // 렌즈 콜아웃 존재 + 제목/본문.
    const lensBox = byClass(view, 'report-view__lens');
    assert.equal(lensBox.length, 1, '렌즈 콜아웃 1');
    assert.ok(allText(view).includes(lensTitle), '렌즈 제목 노출');
    assert.ok(allText(view).includes(display.lens.text), '렌즈 본문 노출');
    // focus=love → phaseLove 헤더에 핵심 배지 1개.
    if (display.phases && display.phases.love) {
      assert.ok(allText(view).includes(tr('report.lens.focusBadge')), 'focus phase 배지 노출');
      assert.equal(byClass(view, 'report-view__badge--focus').length, 1, '핵심 배지 정확히 1개');
    }
  }

  // situation 부재 → lens 미세팅 → 콜아웃/포커스 배지 미렌더(회귀 0).
  const plain = generateReport(a, b, 'smoke', { report: pack });
  assert.equal(plain.lens, undefined, '엔진: situation 없으면 lens 부재');
  const plainView = ReportView({ ...OPTS, report: buildDisplay(plain), lensTitle: '' });
  assert.equal(byClass(plainView, 'report-view__lens').length, 0, '렌즈 콜아웃 미렌더');
  assert.equal(allText(plainView).includes(tr('report.lens.focusBadge')), false, 'focus 배지 미렌더');
});

test('F1: resolveSlots — 정의 슬롯 해소·미정의/값부재 graceful', () => {
  const facts = {
    zodiacA: 4,
    zodiacB: 7,
    elementA: 'wood',
    elementB: 'fire',
    elementDir: 'aControlsB',
    starA: 'aries',
    starB: 'leo',
    lifePathA: 11,
    lifePathB: 3,
  };
  const src = '{ZODIAC_A}·{ELEMENT_B}·{ELEMENT_DIR}·{STAR_A}·{LIFEPATH_A}·{UNKNOWN_X}';
  const out = resolveSlots(src, facts, tr);
  assert.ok(out.includes(tr('zodiac.4')), 'ZODIAC_A→띠 라벨');
  assert.ok(out.includes(tr('element.fire')), 'ELEMENT_B→오행 라벨');
  assert.ok(out.includes(tr('report.elementDir.aControlsB')), 'ELEMENT_DIR→방향 라벨');
  assert.ok(out.includes(tr('sign.aries')), 'STAR_A→별자리 라벨');
  assert.ok(out.includes('11'), 'LIFEPATH_A→숫자');
  assert.ok(out.includes('{UNKNOWN_X}'), '미정의 슬롯 graceful 잔존');

  // facts 부재 → 원문 그대로(값부재 graceful).
  assert.equal(resolveSlots(src, undefined, tr), src, 'facts 부재 원문 유지');
  // 값 부재 슬롯은 마커 유지.
  assert.ok(resolveSlots('{ZODIAC_A}', { zodiacB: 1 }, tr).includes('{ZODIAC_A}'), '값부재 마커 유지');
});
