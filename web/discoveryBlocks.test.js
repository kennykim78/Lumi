/**
 * CW-C W-B · 발견 경험 블록 조립 계층 유닛(C-2 왜? 접기 · C-6 내일 예고 · 앵커).
 *
 * 잠그는 것(지시서 ★게이트):
 *   ★ **스포일러 금지** — tomorrow 팩 전 셀에 내일의 점수·등급·구체 결과가 없다(기계 스캔)
 *   ★ **근거 일치** — reasonSource 가 낼 수 있는 10종 전부에 대해 why 풀이 비어 있지 않다
 *      (하나라도 비면 그 근거일 때 접기가 통째로 사라져 "죽은 UI" 가 된다)
 *   ★ **리포트 제외** — 유료 리포트 경로가 이 모듈을 import 하지 않는다(정적 증명)
 *   · 내일 예고는 **내일 날짜**의 오행을 쓴다(오늘 값이면 "내일 예고"가 성립하지 않는다)
 *   · 슬롯 미해소 시 셀을 건너뛴다 — `{ELEMENT}` 가 화면에 새지 않는다
 *   · 결정론: 같은 입력 반복 = 같은 문장
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import { fillSlots, whyFoldFor, tomorrowNoteFor, recentNoteFor, UNRESOLVED_SLOT_RE } from './discoveryBlocks.js';
import { REASON_SOURCES } from './reasonSource.js';
import { shiftDate } from './dateUtil.js';
import { dayElement } from '../engine/element.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const readJson = (p) => JSON.parse(read(p));
const KO = readJson('content/ko/discovery.json');

/* ── 최소 DOM 스텁(web/ui/discovery.test.js 패턴) ─────────────────────── */
class Node {
  constructor(tag) {
    this.tag = tag;
    this.className = '';
    this._text = '';
    this.children = [];
    this.dataset = {};
    this.parentNode = null;
    this.open = false;
    this.classList = { add: (c) => { this.className = `${this.className} ${c}`.trim(); } };
  }
  setAttribute() {}
  appendChild(n) { n.parentNode = this; this.children.push(n); return n; }
  append(...ns) { ns.forEach((n) => this.appendChild(n)); }
  insertBefore(n, ref) {
    n.parentNode = this;
    const i = this.children.indexOf(ref);
    this.children.splice(i < 0 ? this.children.length : i, 0, n);
    return n;
  }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
}
globalThis.document = { createElement: (tag) => new Node(tag) };

const walk = (n, out = []) => { out.push(n); n.children.forEach((c) => walk(c, out)); return out; };
const textOf = (root) => walk(root).map((n) => n._text).filter(Boolean).join(' ');

/* ── ★ 스포일러 금지(C-6 규약) ─────────────────────────────────────────── */

/** 내일 예고에 들어가면 안 되는 것들. 숫자 = 점수/등급/날짜 유출의 대표 표층. */
const SPOILER_PATTERNS = [
  { id: 'digit', re: /\d/, why: '숫자(점수·등급·날짜) 노출' },
  { id: 'score', re: /점(수|이|을|은)?\b|\/\s*100/, why: '점수 노출' },
  { id: 'grade', re: /등급|순위|\d+위|최상|최하/, why: '등급·순위 노출' },
  { id: 'band', re: /대박|최악|행운의\s*날|불운/, why: '구체 결과 단정' },
  { id: 'certain', re: /반드시|확실합니다|틀림없|분명히\s*\S+할\s*거예요/, why: '단정(브랜드 §5)' },
  { id: 'event', re: /만나게\s*됩니다|생깁니다|일어납니다|받게\s*됩니다/, why: '구체 사건 예언' },
];

test('★스포일러 금지 — tomorrow 전 셀에 점수·등급·구체 결과가 없다', () => {
  const cells = Object.entries(KO.tomorrow).flatMap(([el, pool]) =>
    pool.map((c) => ({ el, id: c.id, text: c.text }))
  );
  assert.ok(cells.length >= 20, `tomorrow 셀이 너무 적다(${cells.length}) — 스캔이 무의미해진다`);
  for (const cell of cells) {
    for (const p of SPOILER_PATTERNS) {
      assert.ok(
        !p.re.test(cell.text),
        `스포일러(${p.id}: ${p.why}) — tomorrow.${cell.el} ${cell.id}: "${cell.text}"`
      );
    }
  }
});

test('★스포일러 금지 — 렌더된 내일 예고 문자열까지 스캔(접두 포함)', () => {
  // 접두(i18n)까지 붙은 **최종 노출 문자열**을 검사한다 — 셀만 깨끗해도 접두가 더럽히면 무의미.
  for (const date of ['2026-07-20', '2026-02-28', '2026-12-31', '2028-02-28']) {
    const node = tomorrowNoteFor({ pack: KO, date });
    assert.ok(node, `블록 부재: ${date}`);
    const rendered = textOf(node);
    for (const p of SPOILER_PATTERNS) {
      assert.ok(!p.re.test(rendered), `스포일러(${p.id}) in "${rendered}"`);
    }
  }
});

test('★C-4 톤 — recent 풀에 기간 계수·수치 표현이 없다(GUIDE §14)', () => {
  // ★ W-C 에서 정규식 1곳을 조인다: 구 패턴 `/지난\s*\d*\s*(일|주)/` 은 숫자가 **선택**이라
  //   "지난주보다"(비교 화법)까지 잡았다. 그런데 지시서 v7 C-4 는 바로 그 "지난주보다~"를
  //   요구한다(그래프 대신 문장). 금지 대상은 **계수**("지난 7일 동안")이므로 \d+ 로 바꿔
  //   의도를 좁힌다 — 규칙이 느슨해진 게 아니라, 감시 톤 어휘 스캔이 web/recentMemory.test.js
  //   ("★감시 톤 금지")에서 훨씬 넓게(관찰 동사·기록·패턴·며칠째) 추가돼 순증했다.
  const cells = Object.values(KO.recent).flat();
  for (const c of cells) {
    assert.ok(!/\d/.test(c.text), `수치 노출: ${c.id} "${c.text}"`);
    assert.ok(!/지난\s*\d+\s*(일|주|주간|개월)/.test(c.text), `기간 계수 노출: ${c.id}`);
  }
});

test('★C-4 승격 — recentNoteFor 는 추세로 팩을 열고 결정론으로 뽑는다', () => {
  const seedKey = '1994-03-11:2026-07-20:bored';
  for (const trend of ['rising', 'steady', 'falling']) {
    const a = recentNoteFor({ pack: KO, trend, seedKey });
    const b = recentNoteFor({ pack: KO, trend, seedKey });
    assert.ok(a, `블록 부재: ${trend}`);
    assert.equal(textOf(a), textOf(b), '같은 입력 2회 = 같은 문장(결정론)');
    assert.equal(a.dataset.trend, trend, '추세는 data 속성으로만 기록(비노출)');
    // 뽑힌 문장이 실제로 그 추세 풀의 셀이어야 한다(풀을 잘못 열면 "좋아졌다/나빠졌다"가 뒤집힌다).
    assert.ok(KO.recent[trend].some((c) => c.text === textOf(a)), `${trend} 풀 밖 문장`);
  }
  // 추세별로 서로 다른 문장(죽은 UI 아님)
  const texts = ['rising', 'steady', 'falling'].map((tr) => textOf(recentNoteFor({ pack: KO, trend: tr, seedKey })));
  assert.equal(new Set(texts).size, 3);
});

test('C-4 graceful — 팩·추세 부재면 블록을 만들지 않는다(빈 자리 0)', () => {
  const seedKey = 'x:y:z';
  assert.equal(recentNoteFor({ pack: null, trend: 'rising', seedKey }), null);
  assert.equal(recentNoteFor({ pack: KO, trend: null, seedKey }), null);
  assert.equal(recentNoteFor({ pack: KO, trend: 'nope', seedKey }), null);
  assert.equal(recentNoteFor({ pack: { recent: { rising: [] } }, trend: 'rising', seedKey }), null);
});

/* ── ★ 근거 일치 — 리졸버가 낼 수 있는 값이 전부 팩을 연다 ─────────────── */

test('★C-2 근거 일치 — reasonSource 10종 전부에 why.saw/read 풀이 비어 있지 않다', () => {
  for (const source of REASON_SOURCES) {
    const block = KO.why[source];
    assert.ok(block, `why.${source} 블록 부재 — 이 근거일 때 접기가 사라진다`);
    assert.ok(Array.isArray(block.saw) && block.saw.length > 0, `why.${source}.saw 비어 있음`);
    assert.ok(Array.isArray(block.read) && block.read.length > 0, `why.${source}.read 비어 있음`);
  }
});

test('★C-2 근거 일치 — 10종 전부로 실제 접기가 렌더된다(빈 폴백 0)', () => {
  for (const source of REASON_SOURCES) {
    const node = whyFoldFor({
      pack: KO,
      source,
      seedKey: 'fixed:2026-07-20',
      slots: { ELEMENT: '토', PERSONAL_DAY: 5 },
    });
    assert.ok(node, `접기 미생성: ${source}`);
    assert.equal(node.dataset.source, source, 'data-source 로 근거 추적 가능해야 한다');
    const rendered = textOf(node);
    assert.ok(rendered.length > 20, `본문이 비었다: ${source}`);
    assert.ok(!UNRESOLVED_SLOT_RE.test(rendered), `미해소 슬롯 노출: ${source} → ${rendered}`);
  }
});

test('셀 스키마 — 신규 셀의 reason 은 10종 안 · tags 는 1~2개', () => {
  const cells = [
    ...Object.values(KO.why).flatMap((b) => [...b.saw, ...b.read]),
    ...Object.values(KO.recent).flat(),
    ...Object.values(KO.tomorrow).flat(),
  ];
  for (const c of cells) {
    assert.ok(REASON_SOURCES.includes(c.reason), `reason 10종 밖: ${c.id} = ${c.reason}`);
    assert.ok(Array.isArray(c.tags) && c.tags.length >= 1 && c.tags.length <= 2, `tags 위반: ${c.id}`);
  }
});

/* ── 슬롯 해소 ─────────────────────────────────────────────────────────── */

test('fillSlots — 값이 있으면 치환 · 없으면 null(문장 대신 셀을 버린다)', () => {
  assert.equal(fillSlots('{ELEMENT} 쪽 결', { ELEMENT: '토' }), '토 쪽 결');
  assert.equal(fillSlots('{PERSONAL_DAY}에 놓임', { PERSONAL_DAY: 7 }), '7에 놓임');
  assert.equal(fillSlots('{ELEMENT} 쪽 결', {}), null);
  assert.equal(fillSlots('{ELEMENT} 쪽 결', { ELEMENT: '' }), null);
  assert.equal(fillSlots('{ELEMENT} 쪽 결', { ELEMENT: null }), null);
  assert.equal(fillSlots('슬롯 없음', {}), '슬롯 없음'); // 슬롯 없는 문장은 그대로
  assert.equal(fillSlots('', {}), null);
});

test('whyFoldFor — 슬롯 값이 없어도 미해소 슬롯이 화면에 새지 않는다', () => {
  // element 풀은 {ELEMENT} 셀과 슬롯 없는 셀이 섞여 있다 → 슬롯 없이도 해소 가능한 셀을 고른다.
  const node = whyFoldFor({ pack: KO, source: 'element', seedKey: 'no-slots', slots: {} });
  if (node) assert.ok(!UNRESOLVED_SLOT_RE.test(textOf(node)));
});

/* ── 결정론 ─────────────────────────────────────────────────────────────── */

test('결정론 — 같은 (source, seedKey) 는 언제나 같은 문장', () => {
  const make = () => textOf(whyFoldFor({ pack: KO, source: 'date', seedKey: 'a:b:c', slots: {} }));
  const first = make();
  for (let i = 0; i < 5; i += 1) assert.equal(make(), first);
});

test('결정론 — seedKey 가 다르면 (풀이 충분하면) 문장이 갈린다', () => {
  const at = (k) => textOf(whyFoldFor({ pack: KO, source: 'date', seedKey: k, slots: {} }));
  const seen = new Set(['k1', 'k2', 'k3', 'k4', 'k5', 'k6'].map(at));
  assert.ok(seen.size > 1, '모든 seedKey 가 같은 문장 → 죽은 픽');
});

/* ── C-6 내일 예고: "내일" 이어야 한다 ──────────────────────────────────── */

test('tomorrowNoteFor — 오늘이 아니라 **내일** 날짜의 오행 풀에서 뽑는다', () => {
  // 일간 오행은 이틀에 한 번 바뀌므로(천간 10 → 오행 5) 오늘/내일이 같은 날도 있다.
  // 구분이 가능한 날짜(= 오행이 갈리는 날)만 골라 검증한다.
  let checked = 0;
  for (let i = 0; i < 14; i += 1) {
    const date = shiftDate('2026-07-20', i);
    const next = shiftDate(date, 1);
    const todayEl = dayElement(date);
    const nextEl = dayElement(next);
    if (todayEl === nextEl) continue;

    const rendered = textOf(tomorrowNoteFor({ pack: KO, date }));
    assert.ok(
      KO.tomorrow[nextEl].some((c) => rendered.includes(c.text)),
      `내일(${next}·${nextEl}) 오행 풀의 문장이어야 한다 — ${date}`
    );
    assert.ok(
      !KO.tomorrow[todayEl].some((c) => rendered.includes(c.text)),
      `오늘(${date}·${todayEl}) 풀에서 뽑혔다 — "내일 예고"가 아니다`
    );
    checked += 1;
  }
  assert.ok(checked >= 3, `구분 가능한 날짜가 부족하다(${checked})`);
});

test('tomorrowNoteFor — 팩·날짜 부재는 graceful null(결과 화면은 그대로 뜬다)', () => {
  assert.equal(tomorrowNoteFor({ pack: null, date: '2026-07-20' }), null);
  assert.equal(tomorrowNoteFor({ pack: KO, date: '' }), null);
  assert.equal(tomorrowNoteFor({}), null);
  assert.equal(whyFoldFor({ pack: null, source: 'element', seedKey: 'x' }), null);
  assert.equal(whyFoldFor({ pack: KO, source: 'nope', seedKey: 'x' }), null);
});

/* ── ★ 리포트 제외 증명(정적) ───────────────────────────────────────────── */

test('★유료 리포트 경로는 발견 블록을 import 하지 않는다(C-2/C-6 제외 · 계획 R5)', () => {
  const REPORT_FILES = [
    'web/ui/ReportView.js',
    'web/screens/report-archive.js',
    'web/screens/report-preview.js',
  ];
  for (const f of REPORT_FILES) {
    const src = read(f);
    for (const banned of ['discoveryBlocks', 'reasonSource', 'ui/discovery.js']) {
      assert.ok(
        !src.includes(banned),
        `${f} 가 ${banned} 를 참조한다 — 리포트는 C-2/C-6 스코프 제외(15섹션 freeze · 아카이브 "내일" 의미 붕괴)`
      );
    }
    // 접기/내일/앵커 클래스가 리포트 마크업에 직접 박히는 경로도 차단.
    for (const cls of ['why-fold', 'tomorrow-note', 'anchor-mark']) {
      assert.ok(!src.includes(cls), `${f} 에 ${cls} 마크업이 있다`);
    }
  }
});

test('★모임 보드(3d)는 앵커 미적용 — join.js 가 anchorIn 을 쓰지 않는다', () => {
  // 주석은 제거하고 실제 코드만 검사(주석에 "anchorIn 은 쓰지 않는다"고 적을 수 있어야 한다).
  const join = read('web/join.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.ok(join.includes('whyFoldFor'), 'guest 보드에도 왜? 접기는 있어야 한다');
  assert.ok(join.includes('tomorrowNoteFor'), 'guest 보드에도 내일 예고는 있어야 한다');
  assert.ok(!/\banchorIn\b/.test(join), '보드 앵커 미적용(Kenny 확정)');
});

test('불변 #2 — discoveryBlocks.js 소스에 한글 리터럴 0(문자열은 전부 t()/팩)', () => {
  const src = read('web/discoveryBlocks.js').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  assert.ok(!/[가-힣]/.test(src), '주석 밖에 한글 리터럴이 있다');
});
