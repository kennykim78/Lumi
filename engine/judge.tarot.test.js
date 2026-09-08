/**
 * 08장 §6·§7 — T6 트레이스 층 + 합류 잠금 (`judgeToday` · `judgePair`).
 *
 * ★여기서 지키는 것 셋
 *   ① **인자 하나로 부르면 옛 여섯 층 그대로**다 — `tarot: null` 조차 안 붙는다(옛 골든 보존).
 *   ② **타로가 사주를 못 건드린다** — `today` 가 타로 유무·선택 내용에 바이트 동일.
 *   ③ **첫 선택 고정** — `previous` 가 있으면 두 번째 `picks` 는 문을 못 넘는다(5-b).
 *
 * ★안 보는 것: `agree` 규칙이 **좋은 규칙인지**(08장 §7 이 정한 규약 · 재서 못 바꾼다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeToday, judgePair, TRACE_LAYERS } from './judge.js';

const IN = { birth: '1990-05-05', hour: 9, when: '2026-03-03' };
const PICKS = ['fool', 'tower', 'sun'];

test('JT1 — one argument keeps exactly the six layers of ch.11', () => {
  const t = judgeToday(IN);
  assert.deepEqual(Object.keys(t), [...TRACE_LAYERS]);
  assert.equal('tarot' in t, false, 'a legacy call must not grow a tarot key');
  assert.equal('final' in t, false, 'a legacy call must not grow a final key');
});

test('JT2 — the options argument appends tarot and final, in that order', () => {
  const t = judgeToday(IN, { tarot: { spread: 'today-3', picks: PICKS, personId: 'p' } });
  assert.deepEqual(Object.keys(t), [...TRACE_LAYERS, 'tarot', 'final']);
  assert.equal(t.tarot.spread, 'today-3');
  assert.equal(t.tarot.positions.length, 3);
  assert.deepEqual(Object.keys(t.final), ['sajuBand', 'tarotSignal', 'agree']);

  // no selection yet (step 3 not taken): tarot is null and the merge stays open
  for (const opt of [{ tarot: null }, { tarot: { spread: 'today-3', picks: [] } }]) {
    const none = judgeToday(IN, opt);
    assert.equal(none.tarot, null);
    assert.equal(none.final.tarotSignal, null);
    assert.equal(none.final.agree, 'open');
  }
});

test('JT3 — tarot never moves `today` (byte for byte, across many selections)', () => {
  const plain = JSON.stringify(judgeToday(IN).today);
  const ids = ['fool', 'magician', 'high_priestess', 'empress', 'emperor', 'hierophant',
    'lovers', 'chariot', 'strength', 'hermit', 'wheel', 'justice'];
  let checked = 0;
  for (let i = 0; i + 2 < ids.length; i++) {
    const t = judgeToday(IN, { tarot: { spread: 'today-3', picks: ids.slice(i, i + 3), personId: `p${i}` } });
    assert.equal(JSON.stringify(t.today), plain, 'today changed when the cards changed');
    checked++;
  }
  assert.ok(checked >= 10, 'the sweep must actually run');
});

test('JT4 — agree follows the sign rule of ch.08 §7, recomputed from the definition', () => {
  // the two sign tables written out again, straight from the chapter
  const bandSign = { good: 1, smooth: 1, neutral: 0, caution: -1, hard: -1 };
  const elSign = { reinforce: 1, support: 1, tension: -1, neutral: 0 };
  const seen = { align: 0, cross: 0, open: 0 };
  const iso = (n) => new Date(Date.UTC(1970, 0, 1) + n * 86400000).toISOString().slice(0, 10);
  const pairs = [];
  for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) pairs.push([i, j]);
  const ids = ['fool', 'magician', 'high_priestess', 'empress', 'emperor', 'hierophant',
    'lovers', 'chariot', 'strength', 'hermit', 'wheel', 'justice', 'hanged_man', 'death',
    'temperance', 'devil', 'tower', 'star', 'moon', 'sun', 'judgement', 'world'];

  for (let k = 0; k < 300; k++) {
    const when = iso(20454 + k * 7);
    const [m, x] = pairs[k % pairs.length];
    let now = (k * 5) % 22;
    while (now === m || now === x) now = (now + 1) % 22;
    const t = judgeToday({ birth: '1988-11-17', hour: 4, when },
      { tarot: { spread: 'today-3', picks: [ids[now], ids[m], ids[x]], personId: 'p' } });
    const s = t.final.sajuBand === null ? 0 : bandSign[t.final.sajuBand];
    const e = t.final.tarotSignal === null ? 0 : elSign[t.final.tarotSignal];
    const want = s === 0 || e === 0 ? 'open' : (s === e ? 'align' : 'cross');
    assert.equal(t.final.agree, want, `k=${when} band=${t.final.sajuBand} signal=${t.final.tarotSignal}`);
    // the merge reads motion<->next, never now<->motion
    assert.equal(t.final.tarotSignal, t.tarot.combos.find((c) => c.between[0] === 'motion').element);
    seen[t.final.agree]++;
  }
  for (const [k, v] of Object.entries(seen)) assert.ok(v > 0, `\`${k}\` never happened — this proves nothing`);
});

test('JT5 — the first pick is locked: a second selection cannot get in', () => {
  const first = judgeToday(IN, { tarot: { spread: 'today-3', picks: PICKS, personId: 'p' } });
  assert.equal(first.tarot.picked.locked, true);
  const second = judgeToday(IN, {
    tarot: { spread: 'today-3', picks: ['moon', 'death', 'world'], personId: 'p', previous: first.tarot },
  });
  assert.equal(JSON.stringify(second.tarot), JSON.stringify(first.tarot));
  assert.deepEqual(second.final, first.final);
  // without `previous` the second selection does land — otherwise the lock above proves nothing
  const unlocked = judgeToday(IN, { tarot: { spread: 'today-3', picks: ['moon', 'death', 'world'], personId: 'p' } });
  assert.notEqual(JSON.stringify(unlocked.tarot), JSON.stringify(first.tarot));
});

test('JT6 — judgePair carries one spread between the two, and both bands', () => {
  const a = { birth: '1990-05-05', hour: 9 };
  const b = { birth: '1992-08-21', hour: null };
  const legacy = judgePair(a, b, '2026-03-03', 'couple');
  assert.deepEqual(Object.keys(legacy), ['a', 'b', 'relation']);

  const withT = judgePair(a, b, '2026-03-03', 'couple', { tarot: { spread: 'pair-2', picks: ['lovers', 'devil'], personId: 'pair' } });
  assert.deepEqual(Object.keys(withT), ['a', 'b', 'relation', 'tarot', 'final']);
  assert.equal(withT.tarot.spread, 'pair-2');
  assert.equal(withT.tarot.combos[0].special, 'combo.lovers-devil');
  // the spread lives between the two — it never descends into either person's trace
  assert.deepEqual(Object.keys(withT.a), [...TRACE_LAYERS]);
  assert.deepEqual(Object.keys(withT.b), [...TRACE_LAYERS]);
  assert.equal(JSON.stringify(withT.a), JSON.stringify(legacy.a));
  assert.equal(JSON.stringify(withT.b), JSON.stringify(legacy.b));
  // ch.08 §7 leaves the saju side of a pair undecided -> both are given, neither is erased
  assert.deepEqual(Object.keys(withT.final), ['a', 'b']);
  assert.equal(withT.final.a.sajuBand, withT.a.today.favor.band);
  assert.equal(withT.final.b.sajuBand, withT.b.today.favor.band);
  assert.equal(withT.final.a.tarotSignal, withT.final.b.tarotSignal, 'one spread, one tarot signal');
});

test('JT7 — the merge is a read, not a write: favor object is the same instance', () => {
  const t = judgeToday(IN, { tarot: { spread: 'today-3', picks: PICKS, personId: 'p' } });
  assert.equal(t.today.favor, t.flow.day.favor, 'today.favor must still be the day pillar favor itself');
  assert.equal(t.final.sajuBand, t.today.favor.band);
  assert.equal('favor' in t.tarot.positions[0].card, false, 'a fact card must not carry a judgement');
});
