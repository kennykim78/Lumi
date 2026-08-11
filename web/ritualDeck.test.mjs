/**
 * **컴프 캡션이 문자 그대로 참인가** — 13a `셋 다 같은 뒷면이에요. 고른 순서만 오늘의 것이 돼요`.
 *
 * 캡션은 **카피가 아니라 계약이다.** 세 부분으로 갈라 각각 잰다.
 *   ① `셋 다 같은 뒷면` — 뒷면이 동일한가 → **DOM 검사**(여긴 안 본다 · 렌더 스모크 소관)
 *   ② `고른 순서만` — 자리가 **실제로** 결과를 가르는가(죽은 컨트롤 아님)
 *   ③ `오늘의 것이 돼요` — `(birth,date)` 로 고정인가(같은 날 다시 열면 같은 후보)
 *
 * ★**②가 이 파일의 본체다.** 독립 salt 3픽이면 같은 카드가 겹치는 날이 생기고
 *   그 날은 어느 자리를 골라도 같은 결과 = **캡션이 거짓**이 된다.
 *
 * ⚠️ 안 보는 것: 뒷면 마크업(①) · 하루 고정(`ritualStore` 소관) · 카드 텍스트 품질(사람).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawDeck, drawLine, shuffleIndices, DECK_PICKS } from './ritualDeck.js';
import { hashSeed, rng } from '../engine/seed.js';

const DECK = 22;                      // content/ko/ritual.json cards
const BIRTHS = [];
for (let y = 1980; y < 2008; y += 3) for (const md of ['-01-07', '-05-19', '-11-28']) BIRTHS.push(`${y}${md}`);
const DATES = [];
for (let d = 1; d <= 28; d += 1) DATES.push(`2026-08-${String(d).padStart(2, '0')}`);

test('① 비복원 — 후보 3장이 서로 다르다(전수 · 대상 N 을 찍는다)', () => {
  let n = 0;
  for (const b of BIRTHS) for (const d of DATES) {
    const deck = drawDeck(b, d, DECK);
    assert.equal(deck.length, DECK_PICKS);
    assert.equal(new Set(deck).size, DECK_PICKS, `중복 발생 ${b}/${d}: ${deck}`);
    assert.ok(deck.every((i) => i >= 0 && i < DECK));
    n += 1;
  }
  assert.equal(n, BIRTHS.length * DATES.length);
  console.log(`   대상 N = ${n} person-day · 중복 0`);
});

test('② 「고른 순서만」 — 자리를 바꾸면 결과가 바뀐다(죽은 컨트롤 반증)', () => {
  let both = 0;
  for (const b of BIRTHS) for (const d of DATES) {
    const deck = drawDeck(b, d, DECK);
    const out = deck.map((card, slot) => `${card}#${drawLine(b, d, card, slot, 8)}`);
    assert.equal(new Set(out).size, 3, `자리별 결과가 겹쳤다 ${b}/${d}: ${out}`);
    assert.equal(new Set(deck).size, 3);            // 카드 층에서도 갈린다
    both += 1;
  }
  console.log(`   대상 N = ${both} · 자리 3개가 항상 서로 다른 결과`);
});

test('③ 「오늘의 것」 — 같은 (birth,date) 는 같은 후보 · 다른 날은 갈린다', () => {
  for (const b of BIRTHS.slice(0, 6)) {
    assert.deepEqual(drawDeck(b, '2026-08-11', DECK), drawDeck(b, '2026-08-11', DECK));
  }
  const changed = BIRTHS.filter((b) =>
    String(drawDeck(b, '2026-08-11', DECK)) !== String(drawDeck(b, '2026-08-12', DECK)));
  assert.equal(changed.length, BIRTHS.length, '날짜가 바뀌었는데 후보가 같은 생일이 있다');
});

test('시드 격리 — ritual: 스트림이 기존 스트림과 겹치지 않는다', () => {
  const others = ['daily:', 'couple:', 'reporthero:', 'saju:d/l:', 'date:temp:', 'lead:', 'friend:trait:'];
  const mine = ['ritual:deck:', 'ritual:line:'];
  for (const m of mine) for (const o of others) {
    assert.ok(!m.startsWith(o) && !o.startsWith(m), `${m} ↔ ${o} 접두 충돌`);
  }
});

/* ── 뮤테이션 — **단형 금지**(실패 모드 ④). 결함을 세 가지 형태로 주입한다 ── */

test('뮤테이션 A — 독립 salt 3픽(원래 사양)이면 중복이 실제로 난다', () => {
  let dup = 0, n = 0;
  for (const b of BIRTHS) for (const d of DATES) {
    const picks = [0, 1, 2].map((k) => Math.floor(rng(hashSeed(`ritual:tarot:pick${k}:${b}:${d}`))() * DECK));
    if (new Set(picks).size < 3) dup += 1;
    n += 1;
  }
  assert.ok(dup > 0, `독립 salt 인데 중복이 0 이면 이 검사는 무효다 (${dup}/${n})`);
  console.log(`   독립 salt 중복 ${dup}/${n} = ${(100 * dup / n).toFixed(2)}% — 비복원이 이걸 0 으로 만든다`);
});

test('뮤테이션 B — 셔플이 항등이면(교환 0회) 후보가 매일 같아진다', () => {
  const identity = shuffleIndices(DECK, () => 0.999999);   // 항상 j=i → 자기교환
  assert.deepEqual(identity.slice(0, 3), [0, 1, 2], '항등 셔플이 섞이면 뮤테이션이 성립하지 않는다');
  const real = new Set(BIRTHS.map((b) => String(drawDeck(b, '2026-08-11', DECK))));
  assert.ok(real.size > 1, '실제 셔플이 생일에 무반응이면 항등과 구별되지 않는다');
});

test('뮤테이션 C — 자리를 시드에서 빼면 같은 카드가 같은 줄을 준다(②가 죽는다)', () => {
  const noSlot = (b, d, card) => Math.floor(rng(hashSeed(`ritual:line:${card}::${b}:${d}`))() * 8);
  const b = BIRTHS[0], d = DATES[0];
  assert.equal(noSlot(b, d, 5), noSlot(b, d, 5), '자리 없는 시드는 자리에 무반응이어야 뮤테이션이다');
  assert.notEqual(drawLine(b, d, 5, 0, 8) === drawLine(b, d, 5, 1, 8) && drawLine(b, d, 5, 1, 8) === drawLine(b, d, 5, 2, 8),
    true, '자리가 결과에 안 닿으면 캡션이 거짓이다');
});

test('가드 — 비복원이 불가능한 요청은 폴백하지 않고 터진다', () => {
  assert.throws(() => drawDeck('1990-01-01', '2026-08-11', 2, 3), /비복원/);
  assert.throws(() => drawDeck('1990-01-01', '2026-08-11', 0), /deckSize/);
  assert.throws(() => drawLine('1990-01-01', '2026-08-11', 1, 0, 0), /lineCount/);
});
