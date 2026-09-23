/**
 * `web/actionStore.js` 잠금 — ★**첫 선택 고정**과 ★**ⓑ 는 아무것도 안 만든다**(10장 §1~§3 · `0280` §1-ⓐ).
 *
 * ⚠️★**안 보는 것**: 진짜 브라우저의 `localStorage`(가짜 저장소로 돈다) · 화면.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgeToday } from '../engine/judge.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
/* ★레코드의 도장 — ⛔시험이 해시를 **베끼지 않는다**(같은 자리에서 다시 부른다). */
import { stampOf } from './selfStamp.js';
import {
  readAction, setPicksOnce, setScene, actionKey, sweep, FACES, KEY_PREFIX, _resetMemory,
} from './actionStore.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

function fakeStorage() {
  const map = new Map();
  return {
    map,
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}
function withStorage(store, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = store;
  _resetMemory();
  try { return fn(); } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetMemory();
  }
}

test('A1 key shape is exactly lumi:action:<face>:<date> (10 §3)', () => {
  assert.equal(actionKey('today', '2026-09-21'), 'lumi:action:today:2026-09-21');
  assert.equal(KEY_PREFIX, 'lumi:action');
  assert.throws(() => actionKey('nope', '2026-09-21'), /unknown face/);
  assert.throws(() => actionKey('today', '20260921'), /YYYY-MM-DD/);
  for (const f of FACES) assert.ok(actionKey(f, '2026-09-21').startsWith(`${KEY_PREFIX}:`));
});

test('A2 ★★first choice is fixed — a second picks does not overwrite (10 §2)', () => {
  withStorage(fakeStorage(), () => {
    const first = setPicksOnce('today', '2026-09-21', { now: 3 });
    assert.equal(first.kept, false);
    assert.deepEqual(first.picks, { now: 3 });
    /* ★두 번째는 **문을 못 넘는다** — 있던 것을 돌려준다(「고른 것이 오늘의 사실」). */
    const second = setPicksOnce('today', '2026-09-21', { now: 7 });
    assert.equal(second.kept, true, '★두 번째 선택이 덮어썼다 — 다시 뽑기가 생겼다');
    assert.deepEqual(second.picks, { now: 3 });
    assert.deepEqual(readAction('today', '2026-09-21').picks, { now: 3 });
  });
});

test('A3 ★a new day is a new seat — yesterday cards do not open today (10 §2)', () => {
  withStorage(fakeStorage(), () => {
    setPicksOnce('today', '2026-09-21', { now: 3 });
    assert.equal(readAction('today', '2026-09-22').picks, null, '★어제 카드가 오늘 자리에 남았다');
    const next = setPicksOnce('today', '2026-09-22', { now: 9 });
    assert.equal(next.kept, false);
    assert.deepEqual(next.picks, { now: 9 });
  });
});

test('A4 ★★ⓑ makes nothing — wiping action state leaves the trace byte-identical (10 §1)', () => {
  /* ★이 모듈의 존재 이유가 **정확성이 아니라 장면 복원**임을 잠근다.
     ⛔액션 상태가 트레이스를 바꾸면 그건 렌즈가 아니라 판단이다(제5조-c 위반). */
  const input = { birth: '1990-05-17', hour: 9, when: '2026-09-21' };
  const before = JSON.stringify(judgeToday(input, {}));
  withStorage(fakeStorage(), () => {
    setScene('today', '2026-09-21', { tool: { rolled: true }, progress: { step: 2 } });
    const withState = JSON.stringify(judgeToday(input, {}));
    assert.equal(withState, before, '★액션 상태가 트레이스를 바꿨다 — ⓑ 가 사실을 만들고 있다');
  });
  const after = JSON.stringify(judgeToday(input, {}));
  assert.equal(after, before, '★상태를 지운 뒤 트레이스가 달라졌다');
});

test('A5 ⓑⓒ is a scene and may be overwritten — but picks cannot ride along', () => {
  withStorage(fakeStorage(), () => {
    setScene('today', '2026-09-21', { progress: { step: 1 } });
    const s = setScene('today', '2026-09-21', { progress: { step: 2 } });
    assert.deepEqual(s.progress, { step: 2 }, '★장면이 안 덮인다 — ⓑⓒ 는 사실이 아니다');
    assert.throws(() => setScene('today', '2026-09-21', { picks: { now: 1 } }),
      /setPicksOnce/, '★picks 가 장면 경로로 들어왔다 — 첫 선택 고정이 뚫린다');
  });
});

test('A6 ★sweep drops older days only — never the future, never other modules', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    store.map.set(actionKey('today', '2026-09-19'), '{"picks":{"now":1}}');
    store.map.set(actionKey('couple', '2026-09-20'), '{"picks":{"now":1}}');
    store.map.set(actionKey('today', '2026-09-21'), '{"picks":{"now":1}}');
    store.map.set(actionKey('work', '2026-09-22'), '{"picks":{"now":1}}');
    store.map.set('lumi:plan:today:2026-09-19', 'untouched');
    assert.equal(sweep('2026-09-21'), 2);
    assert.equal(store.map.has(actionKey('today', '2026-09-21')), true, '★오늘을 지웠다');
    assert.equal(store.map.has(actionKey('work', '2026-09-22')), true, '★앞날을 지웠다');
    assert.equal(store.map.get('lumi:plan:today:2026-09-19'), 'untouched', '★남의 키를 건드렸다');
  });
});

test('A8 ★★궁합 키에 **쌍**이 든다 — 같은 날 다른 상대는 다른 키 · A/B 뒤집어도 같은 키(10장 §3 개정)', () => {
  /* ★대조군은 **장**이다(상수 ⑩) — 키 꼴을 10장 §3 표의 글자에서 읽어 와서 댄다.
     ⚠️★이 자가 **못 보는 것**: 화면이 그 키로 정말 쓰는지(그건 `v2CoupleSteps` P7·브라우저 판 몫). */
  const ch10 = readFileSync(join(ROOT, '.Lumi_doc/spec-v2/10-action-state-and-seed.md'), 'utf8');
  assert.ok(ch10.includes('lumi:action:couple:<pairId>:<date>'), '★10장 §3 에 궁합 키 꼴이 없다 — 장이 움직였다');

  const A = 'p:1990-05-17';
  const B = 'p:1985-12-24';
  const C = 'p:1993-11-02';
  const ab = pairDeckId(A, B);
  /* ★`pairId` 는 08장 `pairDeckId` 와 **같은 정렬 이음**이다 — ⛔여기서 따로 만들지 않는다. */
  assert.equal(ab, pairDeckId(B, A), '★08장 이음이 대칭이 아니다 — 픽스처 전제가 깨졌다');
  assert.equal(actionKey('couple', '2026-09-22', ab), `lumi:action:couple:${ab}:2026-09-22`);

  /* ⓐ 같은 날 **다른 상대 → 다른 키**(앞사람 카드가 뜨던 자리). */
  assert.notEqual(actionKey('couple', '2026-09-22', ab),
    actionKey('couple', '2026-09-22', pairDeckId(A, C)), '★상대가 달라도 같은 키다');
  /* ⓑ **A/B 뒤집어도 같은 키** — 누가 열어도 한 자리다. */
  assert.equal(actionKey('couple', '2026-09-22', pairDeckId(B, A)),
    actionKey('couple', '2026-09-22', ab), '★여는 쪽이 바뀌면 자리가 갈린다');
  /* ⓒ 쌍은 **궁합만** · 꼴이 아니면 **던진다**(⛔비슷한 키로 안 때운다 · 제3조). */
  assert.throws(() => actionKey('today', '2026-09-22', ab), /only for 'couple'/);
  assert.throws(() => actionKey('couple', '2026-09-22', 'p:1990-05-17'), /sorted join/);
  assert.throws(() => actionKey('couple', '2026-09-22', 'a b|c'), /sorted join/);
  /* ⓓ 쌍이 없으면 **옛 꼴 그대로**다(오늘 면 키에 사람이 없는 (104) 부채는 장이 그대로 뒀다). */
  assert.equal(actionKey('couple', '2026-09-22'), 'lumi:action:couple:2026-09-22');
});

test('A9 ★★첫 선택 고정이 **쌍마다** 선다 — 그리고 청소가 쌍 키를 놓치지 않는다', () => {
  const ab = pairDeckId('p:1990-05-17', 'p:1985-12-24');
  const ac = pairDeckId('p:1990-05-17', 'p:1993-11-02');
  const store = fakeStorage();
  withStorage(store, () => {
    const first = setPicksOnce('couple', '2026-09-22', { spread: 'pair-2', cards: [1, 2] }, ab);
    assert.equal(first.kept, false);
    /* ★다른 상대는 **빈 자리**다 — 앞사람 카드가 안 뜬다. */
    assert.equal(readAction('couple', '2026-09-22', ac).picks, null, '★다른 상대 자리에 앞사람 카드가 있다');
    const other = setPicksOnce('couple', '2026-09-22', { spread: 'pair-2', cards: [7, 8] }, ac);
    assert.equal(other.kept, false, '★다른 상대인데 첫 선택이 이미 있다고 한다');
    /* ★그런데 **같은 쌍의 두 번째**는 여전히 못 넘는다(10장 §2). */
    const again = setPicksOnce('couple', '2026-09-22', { spread: 'pair-2', cards: [9, 9] }, ab);
    assert.equal(again.kept, true, '★같은 쌍에서 다시 뽑기가 생겼다');
    assert.deepEqual(again.picks.cards, [1, 2]);
    assert.deepEqual(readAction('couple', '2026-09-22', ac).picks.cards, [7, 8], '★두 쌍이 서로를 덮었다');
  });

  /* ★★청소 — `pairId` 안에 `:` 가 있어서 **되읽기가 탐욕적**이어야 한다.
     ⛔`[^:]+` 로 두면 궁합 키가 청소에서 **빠져** 그날이 지나도 남는다(그게 이 단언의 뜻이다). */
  const store2 = fakeStorage();
  withStorage(store2, () => {
    store2.map.set(actionKey('couple', '2026-09-20', ab), '{"picks":{"cards":[1,2]}}');
    store2.map.set(actionKey('couple', '2026-09-22', ab), '{"picks":{"cards":[3,4]}}');
    assert.equal(sweep('2026-09-22'), 1, '★어제의 쌍 키가 청소에서 빠졌다');
    assert.equal(store2.map.has(actionKey('couple', '2026-09-22', ab)), true, '★오늘의 쌍 키를 지웠다');
  });
});

test('A10 ★★(104) 옛 「나」를 잊는다 — 나를 바꾸면 그날 고름이 **다시 선다** · 같은 값이면 **안 지운다**', () => {
  /* ★★`OPEN-1 §10` 의 되열림 신호는 「`S9` 가 운다」였고, 그 자리(`planStore`)에서 울렸다.
     여기는 **같은 병의 다른 자리**(`picks`)다 — 키 꼴은 **그대로**이고 무효화는 **레코드의 도장**이 한다. */
  const A = stampOf({ birth: '1990-05-17', hour: 10 });
  const B = stampOf({ birth: '1993-11-02', hour: 14 });
  assert.notEqual(A, B, '★두 사람 도장이 같다 — 이 잠금이 공허해진다');
  const store = fakeStorage();
  withStorage(store, () => {
    const first = setPicksOnce('today', '2026-09-23', { now: 3 }, null, A);
    assert.equal(first.kept, false);
    /* ⓐ ★**같은 값 재저장** — 도장이 같으니 **안 지워진다**(첫 선택 고정을 지킨다). */
    const same = setPicksOnce('today', '2026-09-23', { now: 9 }, null, stampOf({ birth: '1990-05-17', hour: 10 }));
    assert.equal(same.kept, true, '★같은 사람인데 고름이 날아갔다');
    assert.deepEqual(readAction('today', '2026-09-23', null, A).picks, { now: 3 });
    /* ⓑ ★**나를 바꿨다** — 옛 사람의 고름은 **안 나온다**(자리째 비고 다시 고를 수 있다). */
    assert.equal(readAction('today', '2026-09-23', null, B).picks, null, '★옛 「나」의 카드가 남았다 — (104)');
    const again = setPicksOnce('today', '2026-09-23', { now: 7 }, null, B);
    assert.equal(again.kept, false, '★새 사람인데 첫 선택이 이미 있다고 한다');
    assert.deepEqual(readAction('today', '2026-09-23', null, B).picks, { now: 7 });
    /* ⓒ ★키 꼴은 **그대로**다 — 사람마다 자리가 생긴 것이 아니다(`0271`). */
    assert.equal(store.map.size, 1, `★키가 ${store.map.size} 개 — 꼴이 바뀌었다`);
    assert.ok(store.map.has('lumi:action:today:2026-09-23'));
  });
});

test('A11 ★상대만 바꾸면 **오늘 면 키는 안 건드린다** — 도장은 「나」만 본다', () => {
  const ME = stampOf({ birth: '1990-05-17', hour: 10 });
  const ab = pairDeckId('p:1990-05-17', 'p:1985-12-24');
  const ac = pairDeckId('p:1990-05-17', 'p:1993-11-02');
  const store = fakeStorage();
  withStorage(store, () => {
    setPicksOnce('today', '2026-09-23', { now: 3 }, null, ME);
    setPicksOnce('couple', '2026-09-23', { cards: [1, 2] }, ab, ME);
    /* 상대를 바꿔 다른 쌍을 연다 — ★내 도장은 그대로다. */
    setPicksOnce('couple', '2026-09-23', { cards: [7, 8] }, ac, ME);
    assert.deepEqual(readAction('today', '2026-09-23', null, ME).picks, { now: 3 }, '★상대를 바꿨는데 오늘 카드가 날아갔다');
    assert.deepEqual(readAction('couple', '2026-09-23', ab, ME).picks, { cards: [1, 2] }, '★앞 쌍의 카드가 날아갔다');
    assert.equal(store.map.size, 3, '★자리 셋(오늘 · 쌍 둘)이 아니다');
  });
});

test('A7 broken or blocked storage degrades without throwing', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    store.map.set(actionKey('today', '2026-09-21'), 'not json');
    assert.equal(readAction('today', '2026-09-21').picks, null, '★깨진 값을 고쳐 썼다');
  });
  const blocked = { get length() { return 0; }, key() { return null; },
    getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); } };
  withStorage(blocked, () => {
    const a = setPicksOnce('today', '2026-09-21', { now: 3 });
    assert.equal(a.kept, false);
    assert.deepEqual(readAction('today', '2026-09-21').picks, { now: 3 }, '★차단 시 폴백이 안 산다');
  });
});
