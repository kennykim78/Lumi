import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * **AGG-W ② 전용 잠금**(감독 0434 §6-2 · §6-3 · §6-4) — 집계 카드의 제목 갈래(A 「많이」 / B 「여러 성향이 섞인 모임이에요」)와
 * 집계 줄 다섯의 글자 · 금지어 · 조사 · 낭독/카드 같은 글자.
 *
 * ★L7(`golden-lint`)은 설계상 WARN 전용이라 이 키들을 **FAIL 로 못 문다**(0434 §6-4) → 이 시험이 그 자리다.
 *   금지어 목록은 `plain-words.md` §1-1 줄에서 **읽는다**(손 사본 0). 줄을 못 찾거나 낱말이 0 이면 **던진다**(0 매치로 조용히 통과 금지).
 *   뮤턴트: ko 값 하나에 「기운」 을 넣으면 W3 가 빨개진다(W3b 가 같은 판정기에 직접 넣어 확인한다).
 *
 * ⚠️ 이 시험이 **안 보는 것**: 픽셀 · 줄 폭 · 실브라우저 · **저장된 기록에서 다시 그리는 세 길** — 22i 히스토리 행 · 14e Replay 타일 · 22h 개봉 카드(`boardView.js` `labels.seal.released`) —
 *   FX-G(0435): 저장 기록 `agg` 가 `{traitKey, n, total, majority}` 로 늘었고 그 세 길은 저장된 `majority` 를 따른다(옛 기록 = 모르면 B · W6) — 그 세 길의 잠금은 `web/boardEventMajority.test.js` G6~G10.
 *   이 시험은 엔진 객체(라이브)에서 오는 길만 본다 ·
 *   vi 의 실제 번역(전부 `[VI-TODO]`) · 금지어의 **변형형**(「흘러」 등은 목록의 어간만 본다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { aggregateCard, topElementTally } from '../engine/aggregate.js';
import { aggregateTexts } from './boardAggregateText.js';
import { recitalPages } from './boardRecital.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const vi = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
const PLAIN = readFileSync(join(ROOT, '.Lumi_doc/spec-v2/plain-words.md'), 'utf8');

const dig = (o, key) => key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), o);
const tr = (key, vars) => {
  let v = dig(ko, key);
  if (v === undefined) return key;
  if (vars && typeof v === 'string') v = v.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? String(vars[n]) : m));
  return v;
};
const leaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]));

/* ── 금지어를 plain-words.md §1-1 에서 읽는다 ───────────────────────────────────── */
/** §1-1 줄 → 금지어 어간 목록. 규칙(기계적): 「 」 안이 있으면 그 안 · `(→ …)` 제거 · 낱말 끝 「다」 는 어간만. */
export function bannedFrom(md) {
  const line = md.split('\n').find((l) => l.startsWith('1-1.'));
  if (!line) throw new Error('plain-words.md 에서 「1-1.」 줄을 못 찾았다(0 매치 = 던짐)');
  const body = line.replace(/^1-1\.\s*금지어\([^)]*\):\s*/, '').replace(/\.\s*$/, '');
  const out = body.split(' · ').map((raw) => {
    let w = raw.replace(/\(→[^)]*\)/g, '').trim();
    const q = /「([^」]+)」/.exec(w);
    if (q) w = q[1];
    w = w.replace(/^~/, '').trim();
    if (w.endsWith('다')) w = w.slice(0, -1);
    return w;
  }).filter(Boolean);
  if (out.length < 8) throw new Error(`금지어 ${out.length} 개 — §1-1 형식이 바뀌었다(던짐)`);
  return out;
}
const BANNED = bannedFrom(PLAIN);
const ELEMENT_NAMES = ['목(木)', '화(火)', '토(土)', '금(金)', '수(水)'];
const HANJA = /[木火土金水]/;
const hits = (text) => [...BANNED.filter((w) => text.includes(w)), ...ELEMENT_NAMES.filter((w) => text.includes(w)), ...(HANJA.test(text) ? ['한자 오행'] : [])];

const AGG = ko.board.aggregate;
const AGG_KEYS = leaves(AGG, 'board.aggregate.');

test('W1 ★금지어는 plain-words.md §1-1 에서 읽는다 — 줄을 읽어 8 개 이상 · 대표 낱말이 들어 있다 · 파서가 가짜 줄에서도 던진다', () => {
  for (const w of ['결', '흐름', '흐르', '마디', '기운', '온도', '갈래', '소리를 내', '문이 열리', '바람', '라 해요']) assert.ok(BANNED.includes(w), `목록에 ${w} 가 없다 — ${BANNED.join(',')}`);
  assert.throws(() => bannedFrom('no such line'), /0 매치/);
  assert.throws(() => bannedFrom('1-1. 금지어(모든 층): 결 · 흐름.'), /형식이 바뀌었다/);
});

test('W2 ★새 글자는 §6-3 표 그대로 — 집계 줄 다섯 + 제목 둘(A 기존 · B 새 키) · 글자 그대로 일치', () => {
  assert.deepEqual(AGG.line, {
    wood: '{count}이 앞장서는 편이에요',
    fire: '{count}이 분위기를 밝히는 편이에요',
    earth: '{count}이 든든히 챙기는 편이에요',
    metal: '{count}이 깔끔히 정리하는 편이에요',
    water: '{count}이 마음을 잘 읽는 편이에요',
  });
  assert.equal(AGG.title, '비슷한 사람이 많이 모였어요');
  assert.equal(AGG.titleMixed, '여러 성향이 섞인 모임이에요');
  assert.equal(AGG_KEYS.length, 18, `board.aggregate.* 리프 ${AGG_KEYS.length} — 라벨 1 · 제목 2 · 줄 5 · 수 9 · 안내 1(0451③)`);
});

test('W3 ★전용 잠금 — board.aggregate.* ko 17 값 전부에 금지어 0 · 오행 이름(목(木) 화(火) 토(土) 금(金) 수(水)) 0 · 한자 오행 0', () => {
  for (const [k, v] of AGG_KEYS) assert.deepEqual(hits(String(v)), [], `${k} = 「${v}」 에 금지어/오행 이름`);
});

test('W3b ★뮤턴트 — 판정기에 「기운」 · 「화(火)」 · 「흐름」 을 넣으면 각각 잡힌다(잠금이 울릴 수 있다)', () => {
  assert.ok(hits('앞장서는 기운이에요').includes('기운'));
  assert.ok(hits('셋이 화(火)예요').includes('화(火)'));
  assert.ok(hits('모임의 흐름').includes('흐름'));
  assert.deepEqual(hits('여러 성향이 섞인 모임이에요'), []);
});

test('W4 ★조사 — 줄 틀은 「{count}이 …」 · 고유어 수 둘~열 전부 받침이 있어 「이」 가 맞는다(받침을 유니코드로 계산) · 제목 B 「모임이에요」 도 받침(임)', () => {
  const jong = (ch) => (ch.codePointAt(0) - 0xac00) % 28;
  for (const [n, w] of leaves(AGG.count)) assert.notEqual(jong(w[w.length - 1]), 0, `수 ${n} 「${w}」 받침 없음 — 「이」 가 틀리다`);
  assert.equal(AGG_KEYS.filter(([k]) => k.startsWith('board.aggregate.count.')).length, 9);
  for (const [k, v] of leaves(AGG.line, 'board.aggregate.line.')) {
    assert.match(String(v), /^\{count\}이 /, `${k} 틀이 「{count}이 」 가 아니다`);
    assert.match(String(v), /편이에요$/, `${k} 끝맺음`);
  }
  const mixed = AGG.titleMixed;
  const m = mixed.indexOf('모임이에요');
  assert.ok(m > 0 && jong(mixed[m - 1]) !== 0, '「모임」 의 ㅁ 받침 + 「이에요」');
});

test('W5 ★vi 패리티 — 키 집합 동일 · 값은 [VI-TODO] + ko 값(규칙 그대로) 17 전부', () => {
  const v = leaves(vi.board.aggregate, 'board.aggregate.');
  assert.deepEqual(v.map(([k]) => k).sort(), AGG_KEYS.map(([k]) => k).sort());
  const byKo = new Map(AGG_KEYS);
  for (const [k, val] of v) assert.equal(val, `[VI-TODO] ${byKo.get(k)}`, `${k}`);
});

/* ── 제목 갈래 ─────────────────────────────────────────────────────────────── */
const T_A = '비슷한 사람이 많이 모였어요';
const T_B = '여러 성향이 섞인 모임이에요';

test('W6 ★aggregateTexts — majority 참 = A · 거짓 = B · 없음(저장된 옛 agg) = B(FX-G · 모르면 「많이」 를 말하지 않는다) · 줄은 갈래와 무관', () => {
  const base = { traitKey: 'wood', n: 3 };
  assert.equal(aggregateTexts({ ...base, majority: true }, tr).title, T_A);
  assert.equal(aggregateTexts({ ...base, majority: false }, tr).title, T_B);
  assert.equal(aggregateTexts(base, tr).title, T_B, '저장된 옛 agg({traitKey, n})는 majority 가 없다 — 모르면 B(FX-G 0435 §3-3 · 엔진의 「모르면 거짓」 과 같은 쪽)');
  assert.equal(aggregateTexts({ ...base, majority: false }, tr).line, aggregateTexts({ ...base, majority: true }, tr).line);
  assert.equal(aggregateTexts({ ...base, majority: false }, tr).line, '셋이 앞장서는 편이에요');
});

/** 정의대로(엔진을 베끼지 않는다): 서는 판 · 가장 큰 무리 하나뿐 · 수 × 2 ≥ 인원 → A. */
const FIVE = ['wood', 'fire', 'earth', 'metal', 'water'];
const compositions = (total) => {
  const out = [];
  const go = (i, left, acc) => { if (i === 4) { out.push([...acc, left]); return; } for (let x = 0; x <= left; x++) go(i + 1, left - x, [...acc, x]); };
  go(0, total, []);
  return out;
};
const titleByDefinition = (counts) => {
  const total = counts.reduce((a, b) => a + b, 0);
  const max = Math.max(...counts);
  const shown = max >= 2 && total - max >= 2;
  if (!shown) return null;
  return counts.filter((c) => c === max).length === 1 && max * 2 >= total ? T_A : T_B;
};

test('W7 ★엔진 → 글자 전 구간 — 원소 조성 6182 칸(인원 2~12) 전부에서 aggregateTexts 의 제목이 정의대로 다시 계산한 A/B 와 같다 · 낭독 페이지 제목도 같다', () => {
  let cells = 0, shown = 0, a = 0, b = 0;
  for (let total = 2; total <= 12; total++) {
    for (const counts of compositions(total)) {
      cells += 1;
      const members = counts.flatMap((c, i) => Array.from({ length: c }, () => ({ element: FIVE[i] })));
      const agg = aggregateCard(topElementTally(members), total);
      const want = titleByDefinition(counts);
      assert.equal(agg.shown, want !== null, `counts=${counts}`);
      if (want === null) continue;
      shown += 1;
      if (want === T_A) a += 1; else b += 1;
      assert.equal(aggregateTexts(agg, tr).title, want, `counts=${counts}`);
      const page = recitalPages({ aggregate: agg }, tr)[0];
      assert.equal(page.title, want, `낭독 제목 counts=${counts}`);
    }
  }
  assert.equal(cells, 6182);
  assert.ok(a > 0 && b > 0, `갈래 한쪽이 안 나왔다 A=${a} B=${b}`);
  assert.equal(shown, a + b);
});

/* ── 카드 · 낭독이 같은 글자 ──────────────────────────────────────────────── */
class Node {
  constructor(tag) { this.tag = tag; this.className = ''; this._text = ''; this.attrs = {}; this.children = []; this.dataset = {}; this.style = {}; }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html || ''; }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = v; }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener() {}
  append(...ns) { for (const n of ns) this.children.push(n); }
  appendChild(n) { this.children.push(n); return n; }
  get classList() { const s = this; return { add: (c) => { s.className = `${s.className} ${c}`.trim(); }, remove() {}, contains: (c) => s.className.split(/\s+/).includes(c), toggle() {} }; }
}
globalThis.document = { createElement: (tag) => new Node(tag) };
const { BoardView } = await import('./boardView.js');
const walk = (n, out = []) => { out.push(n); for (const c of n.children) walk(c, out); return out; };
const byClass = (root, cls) => walk(root).filter((n) => String(n.className).split(/\s+/).includes(cls));

const roomOf = (n, id) => ({ id, members: Array.from({ length: n }, (_, i) => ({ id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}` })) });
const PACK = { chemistry: [{ id: 'b', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' }, { id: 'm', kind: 'mvp', tone: 'positive', template: 'mvp {A}' }, { id: 'o', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' }] };
const base = generateBoard(roomOf(6, 'r-agg-title'), PACK, { closeFriends: true });
const labels = { t: tr, title: tr('board.title'), shareAll: tr('board.shareAll'), empty: tr('board.empty'), locale: 'ko' };

test('W8 ★카드와 낭독이 같은 글자 — A · B 두 갈래 × 원소 다섯에서 카드 제목 · 줄 = 낭독 페이지 제목 · 줄(한 곳 aggregateTexts) · 카드 글자에 금지어 0', () => {
  let cases = 0;
  for (const majority of [true, false]) {
    for (const traitKey of FIVE) {
      const aggregate = { shown: true, traitKey, n: 3, total: 6, code: 'ok', majority };
      const view = BoardView({ ...base, aggregate }, labels);
      const card = byClass(view, 'board-card--aggregate')[0];
      const [, title, line] = card.children;
      const page = recitalPages({ aggregate }, tr)[0];
      assert.equal(title._text, majority ? T_A : T_B);
      assert.equal(title._text, page.title);
      assert.equal(line._text, page.line);
      assert.deepEqual(hits(`${title._text} ${line._text}`), [], `${traitKey}/${majority}`);
      cases += 1;
    }
  }
  assert.equal(cases, 10);
});

test('W9 ★B 갈래는 둘째 줄(무리 고름)을 안 바꾼다 — 같은 원소 · 같은 수면 A 와 B 의 줄이 같다(5 원소 × 9 수 = 45 칸)', () => {
  for (const traitKey of FIVE) for (const n of [2, 3, 4, 5, 6, 7, 8, 9, 10]) {
    assert.equal(aggregateTexts({ traitKey, n, majority: false }, tr).line, aggregateTexts({ traitKey, n, majority: true }, tr).line);
  }
});
