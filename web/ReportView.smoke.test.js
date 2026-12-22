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
    this.dataset = {}; // ActionMentCard el.dataset.category 등 안전 대상
    this.style = {}; // ScoreGauge fill.style.width 등 안전 대상
    this.open = false; // <details> open
    this._html = '';
  }
  set innerHTML(v) {
    // 차트 SVG 문자열 주입(스텁은 파싱 안 함 — 홀더 노드 존재만 검증 대상).
    this._html = v == null ? '' : String(v);
  }
  get innerHTML() {
    return this._html;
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
  // E-2 발신 CTA(ActionMentCard) 가 생성 시 복사 버튼에 click 리스너를 다는데, 스텁은 이벤트를
  //   디스패치하지 않으므로 no-op 로 충분(존재만 하면 크래시 없이 생성됨).
  addEventListener() {}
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
  // W3-1 코치/그룹 라벨 · W3-2 차트 라벨(app.js reportResult 조립 재현).
  coachLabels: {
    eyebrow: tr('report.coach.eyebrow'),
    weekLabel: tr('report.coach.weekLabel'),
    progressAria: tr('report.coach.progressAria'),
    copyLabel: tr('signal.action.copy'),
    copiedLabel: tr('signal.action.copied'),
    copyAriaLabel: tr('signal.action.copyAria'),
  },
  locale: 'ko',
  groupLabels: {
    overview: tr('report.group.overview'),
    strengths: tr('report.group.strengths'),
    phases: tr('report.group.phases'),
    advice: tr('report.group.advice'),
    forecast: tr('report.group.forecast'),
  },
  chartLabels: {
    breakdownAria: tr('report.chart.breakdownAria'),
    elementTitle: tr('report.chart.elementTitle'),
    elementAria: tr('report.chart.elementAria'),
    forecastTitle: tr('report.chart.forecastTitle'),
    forecastAria: tr('report.chart.forecastAria'),
  },
};

/** report.element(aToB/bToA) + facts → elementDiagram 라벨(app.js resolveElementLabels 재현). */
function elementLabelsOf(report) {
  const f = report.facts;
  if (!f) return undefined;
  return {
    a: tr('element.' + f.elementA),
    b: tr('element.' + f.elementB),
    aToB: tr('report.elementRel.' + report.element.aToB),
    bToA: tr('report.elementRel.' + report.element.bToA),
  };
}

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

test('W3-1: 실팩 전 경로 — 코치 TL;DR + 5그룹 아카이브 + 차트 3종 + 슬롯 해소', () => {
  // self(정렬 first 가 되도록 id 작은 쪽) 에 birthHour 부여 → hourHabit emit 조건.
  const a = personFromRaw({ id: 'p:a', birth: '1990-03-21', nickname: '민수' });
  a.birthHour = 9;
  const b = personFromRaw({ id: 'p:b', birth: '1993-07-11', nickname: '지연' });

  const report = generateReport(a, b, 'smoke', { report: pack }, new Date('2026-07-05'));
  assert.ok(report.facts, 'facts present with pack');

  const display = buildDisplay(report);
  const view = ReportView({
    ...OPTS,
    report: display,
    chartLabels: { ...OPTS.chartLabels, elementLabels: elementLabelsOf(display) },
    forecastPoints: [{ value: 40 }, { value: 55 }, { value: 61 }, { value: 48 }, { value: 66 }, { value: 52 }, { value: 70 }],
  });

  // 미해소 슬롯 잔존 0(정의 슬롯 전부 해소).
  const text = allText(view);
  assert.equal(/\{(ZODIAC|ELEMENT|STAR|LIFEPATH)_[AB]\}|\{ELEMENT_DIR\}/.test(text), false, '정의 슬롯 잔존 0');

  // ① 코치 TL;DR 히어로(콤프 1e) = 최상단(점수행 + 요약 문단 + 이번 주 행동 콜아웃).
  assert.equal(byClass(view, 'report-tldr').length, 1, 'TL;DR 카드 1');
  assert.equal(byClass(view, 'report-tldr__score-row').length, 1, 'TL;DR 점수행(밴드닷+점수+등급)');
  assert.equal(byClass(view, 'report-tldr__summary').length, 1, '요약 문단(hero) 1');
  assert.equal(byClass(view, 'report-tldr__callout').length, 1, '이번 주 행동 콜아웃 1');
  assert.ok(text.includes(tr('report.coach.weekLabel')), '이번 주 행동 라벨 노출');
  // TL;DR 이 첫 콘텐츠(렌즈 없을 때 el.children[0]).
  assert.ok(byClass(view, 'report-tldr')[0].id.endsWith('-tldr'), 'TL;DR 카드 id');
  // 3줄 요약(콤프 1e) — 밴드닷 3 + reasons 상위 3 첫 문장.
  assert.equal(byClass(view, 'report-coach-summary')[0].id.endsWith('-summary3'), true, '3줄 요약 카드');
  assert.equal(byClass(view, 'report-coach-summary__row').length, 3, '3줄 요약 행 3');

  // ③ 아카이브 5그룹 <details> — 전 섹션 접근(콤프 1e). 총평·시간의 흐름 기본 펼침.
  const groups = byClass(view, 'report-group');
  assert.equal(groups.length, 5, '5그룹 접기');
  const openCount = groups.filter((g) => g.open === true).length;
  assert.equal(openCount, 2, '기본 2그룹(총평·시간의 흐름) 펼침');
  // 아카이브 hero(전문) 정확히 1개(TL;DR 평결과 클래스 분리 → 중복 카운트 0).
  assert.equal(byClass(view, 'report-view__hero').length, 1, '아카이브 hero 1');

  // 전 섹션 접근 가능(레거시 4섹션 id 전부 트리에 존재).
  const ids = new Set(walk(view).map((n) => n.id).filter(Boolean));
  for (const sid of ['summary', 'strengths', 'frictions', 'advice']) {
    assert.ok([...ids].some((x) => x.endsWith('-' + sid)), `${sid} 섹션 접근 가능`);
  }
  // 국면·예보·hourHabit·numPair·reasons 접근.
  for (const sid of ['phaseLove', 'phaseFriend', 'phaseWork', 'forecastWeek', 'forecastMonth', 'hourHabit', 'numPair', 'reasons']) {
    assert.ok([...ids].some((x) => x.endsWith('-' + sid)), `${sid} 접근 가능`);
  }

  // ② W3-2 차트 3종(sortedBars·elementDiagram·sparkline) 홀더 렌더.
  assert.equal(byClass(view, 'report-view__breakdown').length, 1, 'breakdown(sortedBars) 1');
  assert.equal(byClass(view, 'report-view__element').length, 1, 'elementDiagram 1');
  assert.equal(byClass(view, 'report-view__forecast-chart').length, 1, 'forecast sparkline 1');
  const holders = byClass(view, 'chart-holder');
  assert.ok(holders.length >= 3, '차트 홀더 3종+');
  assert.ok(holders.every((h) => typeof h.innerHTML === 'string' && h.innerHTML.startsWith('<svg')), '홀더에 SVG 문자열 주입');

  // hourHabit(생시 有) 배지.
  assert.ok(text.includes(tr('report.hourHabit.badge')), 'hourHabit 배지 노출');

  // 행동으로 종결(콤프 1e) — TL;DR "이번 주 행동" 콜아웃에 복사 어포던스 1개(별도 최하단 카드 아님).
  //   복사경로 = ActionMentCard(category:'report_coach_send') 그대로 재사용.
  const callout = byClass(view, 'report-tldr__callout');
  assert.equal(callout.length, 1, '이번 주 행동 콜아웃 1');
  const copyBtns = byClass(view, 'action-ment-card__copy');
  assert.equal(copyBtns.length, 1, '복사 버튼 1(콜아웃 내)');
  // 콜아웃은 TL;DR 히어로 안(리포트 최상단) — 복사 버튼이 콜아웃 하위트리에 존재.
  assert.equal(byClass(callout[0], 'action-ment-card__copy').length, 1, '복사 버튼 = 콜아웃 하위');
  // 복사 문장 = 이번 주 행동(forecast.week 우선 · 없으면 dialog.recommend).
  const weekAction = (display.forecast && display.forecast.week) || (display.dialog && display.dialog.recommend);
  assert.ok(allText(callout[0]).includes(weekAction), '콜아웃 복사 문장 = 이번 주 행동');
});

test('오행 그림 aria: 라벨 치환 뒤 조사 해소 — ko 만(금과 · 화와)', () => {
  const a = personFromRaw({ id: 'p:a', birth: '1990-03-21', nickname: '민수' });
  const b = personFromRaw({ id: 'p:b', birth: '1993-07-11', nickname: '지연' });
  const report = buildDisplay(generateReport(a, b, 'smoke', { report: pack }));
  const ariaOf = (first, locale, template) => {
    const view = ReportView({
      ...OPTS,
      locale,
      report,
      chartLabels: { elementAria: template, elementLabels: { ...elementLabelsOf(report), a: first, b: '목' } },
    });
    const holder = byClass(view, 'report-view__element')[0].children.find((c) => c.className === 'chart-holder');
    return holder.innerHTML.match(/aria-label="([^"]*)"/)[1];
  };
  const template = tr('report.chart.elementAria');
  assert.match(ariaOf('금', 'ko', template), /A 금과 B 목의/);
  assert.match(ariaOf('화', 'ko', template), /A 화와 B 목의/);
  // ko 가 아니면 해소기가 돌지 않는다(글자 그대로).
  assert.equal(ariaOf('Kim', 'vi', 'A {a}와/과 B {b}'), 'A Kim와/과 B 목');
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

test('총평: TL;DR 이 보인 첫 문장은 아카이브 총평에서 빠진다 — 남은 문장 없으면 노드 없음 · 글자 유실 0', () => {
  const textOf = (view, cls) => byClass(view, cls).map((n) => allText(n).trim());
  for (const [first, rest] of [
    ['첫 문장이에요.', '둘째 문장이에요. 셋째 문장이죠!'],
    ['한 문장뿐이에요.', ''],
    ['마침표 없는 총평', ''],
  ]) {
    const hero = rest ? `${first} ${rest}` : first;
    const view = ReportView({ ...OPTS, report: { score: 70, hero, sections: [], reasons: [{ axis: 'element', text: '근거예요.' }] } });
    assert.deepEqual(textOf(view, 'report-tldr__summary'), [first], hero);
    assert.deepEqual(textOf(view, 'report-view__hero'), rest ? [rest] : [], hero);
  }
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

// The core paragraph is picked by score band, so it must not name an element or zodiac relation of its own.
test('band core text claims no element or zodiac relation beyond {ELEMENT_DIR}', () => {
  const found = [];
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node.good?.core && node.caution?.core) {
      for (const band of ['good', 'mid', 'caution']) found.push(...node[band].core);
    } else Object.values(node).forEach(walk);
  };
  walk(pack);
  assert.ok(found.length >= 18, 'band core lines found');
  const claim = /상생|상극|중립적인 관계|억제|돕는 관계|돕거나|합\(合\)|합이나 충|대립하는|자극하는 관계|어울리는 관계/;
  // A line that says the relation cannot be asserted is not a claim.
  const denied = /[^.]*(라고|다고) 단정할 수는 없/g;
  assert.deepEqual(found.filter((line) => claim.test(line.replace(denied, ''))), []);
});
