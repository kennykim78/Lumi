/**
 * `web/planStore.js` 잠금 — ★**저장이 답을 바꾸지 않는가**(10장 §7-2 · 판정 `0269` 4-②).
 *
 * ★**드는 것**: 저장을 비우고 다시 계산해 **바이트 동일** · 키 꼴 · 날짜 경계 청소 · 차단 폴백.
 * ⚠️★**안 보는 것**(상수 ③):
 *   · **실제 브라우저의 `localStorage`** — 가짜 저장소로 돈다. 용량 초과·사생활 모드의 **실동작**은 안 본다.
 *   · ★**「오늘이 며칠인가」** — 이 모듈은 시계를 안 읽고 `when` 을 받는다. **시간대 경계는 부르는 쪽의 일**이고
 *     10장 §7-2 는 그 경계를 `dayIndex` 로만 말한다 ⇒ 여기서 안 잰다.
 *   · **화면** — 부르는 화면이 아직 없다(`0269` 4-④).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { planFor } from '../engine/plan.js';
import { board } from '../tools/measure/0259-plan-fixture.mjs';
import { readPlan, planKey, sweep, FACES, KEY_PREFIX, _resetMemory } from './planStore.js';
/* ★레코드의 도장 — ⛔시험이 해시를 **베끼지 않는다**(같은 자리에서 다시 부른다). */
import { stampOf } from './selfStamp.js';

/** 가짜 `localStorage` — `length`/`key(i)` 까지 흉내 낸다(청소가 그걸 쓴다). */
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

const PERSON = { birth: '1990-05-17', hour: 9 };

test('S1 key shape is exactly lumi:plan:<face>:<date> (10 §7-2)', () => {
  assert.equal(planKey('today', '2026-09-21'), 'lumi:plan:today:2026-09-21');
  assert.equal(KEY_PREFIX, 'lumi:plan');
  /* ★`planKey` 는 접두를 **글자로** 적는다(삭제 그물을 읽는 자가 그 자리를 글자로 읽는다).
     ⇒ 상수와 어긋날 수 있으니 **여기서 붙여 둔다** — 선언 ↔ 출력은 다른 축이다. */
  for (const face of FACES) {
    assert.ok(planKey(face, '2026-09-21').startsWith(`${KEY_PREFIX}:`),
      `planKey('${face}') drifted from KEY_PREFIX — deletion sweeps by that prefix`);
  }
  // ⛔면 우주는 09장 §1 이 정본 — 밖의 값은 던진다(폴백으로 때우지 않는다).
  assert.throws(() => planKey('nope', '2026-09-21'), /unknown face/);
  assert.throws(() => planKey('today', '20260921'), /YYYY-MM-DD/);
  assert.deepEqual([...FACES], ['today', 'couple', 'friend', 'lover', 'work', 'board', 'report']);
});

test('S2 ★★the store never changes the answer — 300 boards through storage are byte-identical', () => {
  /* ★10장 §7-2 픽스처 그대로: 「저장을 비우고 다시 계산해 바이트 동일인가」.
     ⛔저장이 답을 만들지 않는다 — 저장은 답을 되풀이할 뿐이다. */
  /* ⚠️★**사람마다 저장소를 새로 준다 — 한 저장소에 다섯을 올리면 안 된다.**
     키 꼴 `lumi:plan:<face>:<date>` 에는 **사람이 없다**(10장 §7-2 · §3 의 `picks` 도 같은 꼴).
     한 기기에는 「나」가 하나라는 전제이고, §7-6 이 「여러 기기에서 … 저장은 **따로 선다**」로 적는다.
     ⇒ 격자의 사람 다섯 = **기기 다섯**이다. 한 저장소에 몰면 같은 날 다섯이 **한 키**를 다툰다.
     ★이건 장의 전제를 내가 잘못 읽어 처음에 빨갛게 났던 자리다(`0270` 보고 · 실측으로 갈랐다). */
  const b = board();
  let checked = 0;
  for (const person of b.people) {
    withStorage(fakeStorage(), () => {                               // ← 사람 하나 = 기기 하나
      for (const when of b.when) {
        const direct = JSON.stringify(planFor(person, when));        // 저장 없이
        const first = JSON.stringify(readPlan(person, when));        // 저장에 쓰면서
        const second = JSON.stringify(readPlan(person, when));       // 저장에서 읽어서
        assert.equal(first, direct, `stored plan diverged from the engine on ${person.birth}/${when}`);
        assert.equal(second, direct, `re-read plan diverged from the engine on ${person.birth}/${when}`);
        checked += 1;
      }
    });
  }
  assert.equal(checked, b.size, 'board size and checked count disagree');
  assert.equal(checked, 300, 'the board is no longer 300 — the quoted number must move with it');
});

test('S3 second read comes from storage, not a recompute', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    const when = '2026-09-21';
    readPlan(PERSON, when);
    const key = planKey('today', when);
    assert.ok(store.map.has(key), 'nothing was written to storage');
    /* ★저장된 값을 **손으로 바꿔** 두면, 다음 읽기가 그것을 돌려줘야 저장 경유가 증명된다.
       ⛔제품이 이러면 안 된다는 뜻이 아니라, **경로를 드러내는** 시험이다. */
    /* ★레코드 꼴이 `{self, plan}` 이 됐다(2026-09-23 · `0290` §2-② · (104)) — 도장이 맞아야 읽힌다. */
    store.map.set(key, JSON.stringify({
      self: stampOf(PERSON),
      plan: { instrument: { id: 'crystal', why: { candidates: [], rule: 'x', picked: 'crystal' } } },
    }));
    assert.equal(readPlan(PERSON, when).instrument.id, 'crystal', 'the second read recomputed instead of reading storage');
  });
});

test('S4 a broken stored value is discarded, not repaired', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    const when = '2026-09-21';
    const key = planKey('today', when);
    for (const junk of ['not json', '{}', '{"instrument":{}}', 'null', '{"instrument":{"id":1,"why":{}}}']) {
      store.map.set(key, junk);
      const got = readPlan(PERSON, when);
      assert.equal(JSON.stringify(got), JSON.stringify(planFor(PERSON, when)), `junk '${junk}' was not discarded`);
    }
  });
});

test('S5 ★sweep drops older days only — by dayIndex, and never the future', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    store.map.set(planKey('today', '2026-09-19'), '{"instrument":{"id":"dice","why":{}}}');
    store.map.set(planKey('couple', '2026-09-20'), '{"instrument":{"id":"dice","why":{}}}');
    store.map.set(planKey('today', '2026-09-21'), '{"instrument":{"id":"dice","why":{}}}');
    store.map.set(planKey('work', '2026-09-22'), '{"instrument":{"id":"dice","why":{}}}');
    store.map.set('lumi:reports', 'untouched');                     // ⛔남의 키는 안 건드린다
    const dropped = sweep('2026-09-21');
    assert.equal(dropped, 2, 'sweep dropped the wrong number of keys');
    assert.equal(store.map.has(planKey('today', '2026-09-19')), false);
    assert.equal(store.map.has(planKey('couple', '2026-09-20')), false);
    assert.equal(store.map.has(planKey('today', '2026-09-21')), true, 'sweep ate today');
    assert.equal(store.map.has(planKey('work', '2026-09-22')), true, 'sweep ate a future key');
    assert.equal(store.map.get('lumi:reports'), 'untouched', 'sweep touched another module key');
  });
});

test('S6 reading also sweeps — the cleanup rule rides on open (10 §3)', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    store.map.set(planKey('today', '2026-09-01'), '{"instrument":{"id":"dice","why":{}}}');
    readPlan(PERSON, '2026-09-21');
    assert.equal(store.map.has(planKey('today', '2026-09-01')), false,
      'the old key survived a read — the cleanup rule is not on the open path');
  });
});

test('S7 blocked storage falls back in memory and still returns the same answer', () => {
  const blocked = { get length() { return 0; }, key() { return null; },
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('blocked'); },
    removeItem() { throw new Error('blocked'); } };
  withStorage(blocked, () => {
    const when = '2026-09-21';
    const a = JSON.stringify(readPlan(PERSON, when));
    const b = JSON.stringify(readPlan(PERSON, when));
    assert.equal(a, JSON.stringify(planFor(PERSON, when)), 'blocked storage changed the answer');
    assert.equal(b, a, 'blocked storage is not stable within the process');
  });
});

test('S8 faces are kept apart — the same day on two faces uses two keys', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    const when = '2026-09-21';
    readPlan(PERSON, when, 'today');
    readPlan(PERSON, when, 'couple');
    assert.ok(store.map.has(planKey('today', when)));
    assert.ok(store.map.has(planKey('couple', when)));
    /* ⚠️★값은 **같다** — `plan` 은 면을 안 본다(10장 §7-1 의 입력은 사람·날짜뿐).
       면이 키에 있는 것은 **장이 그렇게 정했기 때문**이고, 면마다 다른 값을 내라는 뜻이 아니다.
       ⇒ 면이 값을 가르게 하려면 그건 **장을 고치는 일**이다. */
    assert.equal(store.map.get(planKey('today', when)), store.map.get(planKey('couple', when)));
  });
});

test('S9 ★★(104) 닫힘 — 「나」가 바뀌면 그날의 `plan` 이 **새 사람 기준**으로 다시 선다(`0290` §2-②)', () => {
  /* ★★**이 줄은 앞 판에 「부채를 눈에 보이게 박아 둔」 자리였다** — 키에 사람이 없어서
     「나」를 바꿔도 **옛 사람의 계획**이 그날 내내 나왔다(`OPEN-1 §10` · 되열림 신호 = 「`S9` 가 운다」).
     ⇒ 2026-09-23 에 **울렸고**, 이제 **뒤집어** 든다: 키 꼴은 **그대로**이고(감독의 장 · `0271`)
     무효화는 **레코드의 도장**이 한다(`web/selfStamp.js`).
     ⛔주장을 지운 게 아니다 — 「사람이 바뀌면 답도 바뀐다」를 **같은 자리에서** 잠근다. */
  const store = fakeStorage();
  withStorage(store, () => {
    const when = '2026-03-01';
    const a = { birth: '1990-05-17', hour: 9 };
    const b = { birth: '1993-11-02', hour: 14 };
    assert.notEqual(JSON.stringify(planFor(a, when)), JSON.stringify(planFor(b, when)),
      'the two people must differ for this lock to mean anything');
    const first = JSON.stringify(readPlan(a, when));
    /* ⓐ 「나」가 바뀌었다 — ★**새 사람의 계획**이어야 한다(⛔옛 계획이 남지 않는다). */
    const afterSelfChanged = JSON.stringify(readPlan(b, when));
    assert.notEqual(afterSelfChanged, first, '★「나」를 바꿨는데 옛 사람의 계획이 나온다 — (104) 가 안 닫혔다');
    assert.equal(afterSelfChanged, JSON.stringify(planFor(b, when)), '★새 사람의 계획이 아니다');
    /* ⓑ ★**같은 사람을 다시 읽어도 안 흔들린다** — 비교는 **값**이다(객체가 아니다). */
    assert.equal(JSON.stringify(readPlan({ ...b }, when)), afterSelfChanged, '★같은 값인데 다시 골랐다');
    /* ⓒ ★키 꼴은 **그대로**다 — 무효화로 닫았지 주소를 바꾼 것이 아니다(`0271`). */
    assert.equal(planKey('today', when), `lumi:plan:today:${when}`);
    assert.equal(store.map.size, 1, `★키가 ${store.map.size} 개 — 사람마다 자리가 생겼다면 꼴이 바뀐 것이다`);
  });
});

test('S10 ★도장이 없는 옛 레코드는 **남의 것으로 친다** — ⛔「아마 내 것」으로 안 넘긴다(제3조)', () => {
  const store = fakeStorage();
  withStorage(store, () => {
    const when = '2026-03-02';
    const key = planKey('today', when);
    /* (104) 시절의 꼴 — 도장이 없다(계획만 통째로 들어 있었다). */
    store.map.set(key, JSON.stringify({ instrument: { id: 'crystal', why: { candidates: [], rule: 'x', picked: 'crystal' } } }));
    const got = readPlan(PERSON, when);
    assert.equal(JSON.stringify(got), JSON.stringify(planFor(PERSON, when)), '★옛 꼴 레코드를 그대로 먹었다');
    const back = JSON.parse(store.map.get(key));
    assert.equal(back.self, stampOf(PERSON), '★다시 쓴 레코드에 도장이 없다');
  });
});
