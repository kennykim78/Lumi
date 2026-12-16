import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * **옛 파티 보드 집계 카드 글자 잠금**(0429 §4 행 6 · R4-B2 · 반입본 `22a`~`22c` + 감독 확정 「B2 글자」).
 *
 * 제목 1 + 부연 5(원소별 통째) + 고유어 수 9(둘~열) = 새 ko 키 **15**. 옛 `title`·`trait`·`detail`·`ratio` 는 지운다.
 *
 * ⚠️★**범위 n 2~10 은 숫자를 베끼지 않고 정의대로 다시 계산한다** —
 *   `aggregateVerdict`(양쪽 ≥ `MIN_EITHER_SIDE`) × `api/room.php` 의 `PARTY_MAX_MEMBERS`(파일에서 읽는다).
 *   상수가 바뀌면 여기가 빨개지고, 범위 밖 n 이면 렌더가 **터진다**(폴백 0 — 모르면 터진다).
 * ⚠️안 보는 것: 픽셀·색 · 실브라우저 · 부연이 정말 한 줄로 접히는 폭 · vi 문구(전부 `[VI-TODO]`).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateBoard } from '../engine/board.js';
import { aggregateVerdict, MIN_EITHER_SIDE } from '../engine/aggregate.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ko = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const vi = beforeViFill('i18n/vi.json', JSON.parse(readFileSync(join(ROOT, 'i18n/vi.json'), 'utf8')));
const roomPhp = readFileSync(join(ROOT, 'api/room.php'), 'utf8');

const dig = (o, key) => key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), o);
const tr = (key, vars) => {
  let v = dig(ko, key);
  if (v === undefined) return key;
  if (vars && typeof v === 'string') v = v.replace(/\{(\w+)\}/g, (m, n) => (n in vars ? String(vars[n]) : m));
  return v;
};

class Node {
  constructor(tag) { this.tag = tag; this.className = ''; this._text = ''; this.attrs = {}; this.children = []; this.dataset = {}; this.style = {}; }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html || ''; }
  set textContent(v) { this._text = v == null ? '' : String(v); }
  get textContent() { return this._text; }
  setAttribute(k, v) { this.attrs[k] = v; }
  addEventListener() {}
  append(...ns) { for (const n of ns) this.children.push(n); }
  appendChild(n) { this.children.push(n); return n; }
}
globalThis.document = { createElement: (tag) => new Node(tag) };
const { BoardView } = await import('./boardView.js');

const walk = (n, out = []) => { out.push(n); for (const c of n.children) walk(c, out); return out; };
const byClass = (root, cls) => walk(root).filter((n) => String(n.className).split(/\s+/).includes(cls));

const roomOf = (n, id) => ({
  id,
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});
const baseBoard = generateBoard(roomOf(6, 'r-agg-copy'), {
  chemistry: [
    { id: 'b', kind: 'bestMatch', tone: 'positive', template: 'best {A} {B}' },
    { id: 'm', kind: 'mvp', tone: 'positive', template: 'mvp {A}' },
    { id: 'o', kind: 'moodMaker', tone: 'positive', template: 'mood {A}' },
  ],
}, { closeFriends: true });
const renderAgg = (traitKey, n, total = 12) => BoardView(
  { ...baseBoard, aggregate: { shown: true, traitKey, n, total, code: 'ok', majority: true } },
  { t: tr, title: tr('board.title'), shareAll: tr('board.shareAll'), empty: tr('board.empty'), locale: 'ko' },
);

/* ── 정의대로 다시 계산 ───────────────────────────────────────────────── */
const partyMax = Number(/const\s+PARTY_MAX_MEMBERS\s*=\s*(\d+)/.exec(roomPhp)[1]);
/** 집계 카드가 **뜰 수 있는** 해당 인원 n 의 집합 — 방 인원 0..PARTY_MAX 전부에서 `aggregateVerdict` 를 직접 물어 모은다. */
const reachableNs = () => {
  const s = new Set();
  for (let total = 0; total <= partyMax; total++) {
    for (let n = 0; n <= total; n++) if (aggregateVerdict(n, total).ok) s.add(n);
  }
  return [...s].sort((a, b) => a - b);
};
const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const NATIVE = { 2: '둘', 3: '셋', 4: '넷', 5: '다섯', 6: '여섯', 7: '일곱', 8: '여덟', 9: '아홉', 10: '열' };
const LINE = {
  wood: '이 앞장서는 편이에요', fire: '이 분위기를 밝히는 편이에요', earth: '이 든든히 챙기는 편이에요', metal: '이 깔끔히 정리하는 편이에요', water: '이 마음을 잘 읽는 편이에요',
};

test('B1 ★ko 키는 정확히 18 — 라벨 1(0431 AGG-L) · 제목 2(AGG-W 갈래 A · B) · 부연 5 · 수 9 · 안내 1(0451③) (옛 넷은 없다)', () => {
  const agg = ko.board.aggregate;
  const flat = [];
  const go = (o, p) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? go(v, `${p}.${k}`) : flat.push(`${p}.${k}`)); };
  go(agg, 'board.aggregate');
  assert.equal(flat.length, 18, `board.aggregate.* 리프 ${flat.length} — ${flat.join(' ')}`);
  assert.equal(agg.label, '모임 성향', '라벨 = 반입본 22c·22d 글자(0431 §3 ⓘ)');
  assert.ok(typeof agg.title === 'string');
  assert.deepEqual(Object.keys(agg.line).sort(), [...ELEMENTS].sort(), '부연 다섯 = 엔진 원소 키 그대로');
  assert.deepEqual(Object.keys(agg.count).map(Number).sort((a, b) => a - b), reachableNs(), '수 키 = 정의대로 다시 잰 범위');
  for (const old of ['trait', 'detail', 'ratio']) assert.equal(agg[old], undefined, `옛 ${old} 가 남았다`);
  const viKeys = []; const goV = (o, p) => { for (const [k, v] of Object.entries(o)) (typeof v === 'object' ? goV(v, `${p}.${k}`) : viKeys.push([`${p}.${k}`, v])); };
  goV(vi.board.aggregate, 'board.aggregate');
  assert.deepEqual(viKeys.map((x) => x[0]).sort(), flat.sort(), 'vi 키 = ko 키(패리티)');
  assert.equal(viKeys.filter(([, v]) => String(v).startsWith('[VI-TODO]')).length, 18, 'vi 18 전부 [VI-TODO]');
});

test('B2 ★범위: 집계 카드가 뜰 수 있는 n 은 MIN_EITHER_SIDE ~ PARTY_MAX−MIN_EITHER_SIDE(= 2~10) — 정의대로 다시 계산', () => {
  const ns = reachableNs();
  assert.equal(ns[0], MIN_EITHER_SIDE);
  assert.equal(ns[ns.length - 1], partyMax - MIN_EITHER_SIDE);
  assert.deepEqual(ns, [2, 3, 4, 5, 6, 7, 8, 9, 10], '범위가 바뀌었다 — 고유어 수 키(아홉 개)를 다시 정해야 한다');
  assert.equal(Object.keys(NATIVE).length, ns.length, '시험의 고유어 표도 같은 범위여야 한다');
});

test('B3 ★원소 5 × 수 9 전부 — 제목 1 + 부연 1 · 부연 = 「{고유어}{이/예요 통째}」 · 키가 새지 않는다', () => {
  for (const traitKey of ELEMENTS) {
    for (const n of reachableNs()) {
      const el = renderAgg(traitKey, n);
      const cards = byClass(el, 'board-card--aggregate');
      assert.equal(cards.length, 1, `${traitKey}/${n}: 집계 카드 하나`);
      const [labelRow, ...kids] = cards[0].children;   // 0431 AGG-L — 맨 위 라벨 행(모임 성향) 뒤로 제목 1 + 부연 1
      assert.equal(labelRow.className, 'board-card__head', `${traitKey}/${n}: 맨 위 = 라벨 행`);
      assert.equal(kids.length, 3, `${traitKey}/${n}: 라벨 행 뒤 DOM 줄 = 제목 1 + 부연 1 + 안내 1 (찾은 ${kids.length})`);
      assert.equal(kids[2]._text, ko.board.aggregate.help);
      assert.equal(kids[0]._text, '비슷한 사람이 많이 모였어요');
      assert.equal(kids[1]._text, `${NATIVE[n]}${LINE[traitKey]}`);
      assert.equal(byClass(el, 'board-card__ratio').length, 0, 'ratio 줄 0');
      for (const k of kids) {
        assert.equal(/board\.aggregate|\{|\}|\d/.test(k._text), false, `${traitKey}/${n}: 키·자리표시·숫자 노출 — ${k._text}`);
      }
    }
  }
});

test('B4 ★범위 밖 n · 모르는 원소는 폴백 없이 터진다', () => {
  for (const n of [0, 1, 11, 12, -1, 2.5, NaN]) {
    assert.throws(() => renderAgg('wood', n), `n=${n} 이 터지지 않았다`);
  }
  assert.throws(() => renderAgg('', 3), '빈 원소가 터지지 않았다');
  assert.throws(() => renderAgg('stone', 3), '모르는 원소가 터지지 않았다');
});

test('B5 ★제목에 오행→성격 옮기기 0 · 분모(총인원) 0 · 임계값 0 — 부연층만 정통 어휘', () => {
  const agg = ko.board.aggregate;
  assert.equal(/목|화|토|금|수|木|火|土|金|水|기운|성향/.test(agg.title), false, '제목은 원소 무관');
  for (const n of reachableNs()) for (const e of ELEMENTS) {
    assert.equal(/\/|중|전체|이상|최소/.test(renderAgg(e, n).children.flatMap((c) => walk(c)).map((x) => x._text).join(' ')), false);
  }
});
