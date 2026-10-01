/**
 * `0248` 조건 2 의 잠금 — ★**「나 = A」를 지키는 자가 살아 있고, 첫 호출이 생기면 운다**.
 *
 * ⚠️보는 것: 지금 제품 호출 **0**(생기면 운다) · ★대조 파일에서 **부르는 줄 둘 · 선언 · 주석**을 갈라 무나 ·
 *    첫 인자를 읽나 · 뒤집히면 같이 뒤집히는 **32** 가 팩에 실제로 있나.
 *    안 보는 것: 첫 인자 이름이 정말 화면의 주인인가(⛔사람이 읽는다) · 동적 호출.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureAll, firstArg, flipsIfB, FLIP_HEADER } from './0248-self-is-a.mjs';

test('A1 ★★제품이 `judgePair` 를 부른다 — 첫 인자가 **나(A)** 인가(`0282` §3 에 첫 줄이 생겼다)', () => {
  const m = measureAll();
  assert.ok(m.live.scanned > 100, `훑은 제품 파일이 ${m.live.scanned} 뿐이다 — 이 0 이 얇다`);
  /* ★★**2026-09-21 — 이 자가 약속대로 울었다.** 궁합 면 뼈대(`0282` §3)가 첫 호출을 만들었다.
     ⇒ 자가 요구한 대로 **읽고 판정했다**:
       판단: 첫 인자는 **화면의 주인(나)** 이다 — `renderV2CoupleSteps(person, …)` 의 `person` 은
         `getSelfBirth()` 에서 오고, 둘째 인자는 **사람이 화면에 넣은 상대 생일**이다.
       근거: 07장 §1-b 「A 의 자로 B 를 잰다」 + 09장 §1 끌림 = `relation.natal.aToB` 「이 사람이 **내게**」
         ⇒ 나 = A 여야 그 문장이 성립한다. 뒤집히면 A3 의 라벨 2 + 문구 30 이 같이 뒤집힌다.
     ⛔0 으로 되돌리지 않는다 — 이 자의 일은 「0 지키기」가 아니라 「생기면 판정받기」였다.
     ★**새 호출이 생기면 여기가 다시 운다**(자리와 첫 인자를 둘 다 절대값으로 든다). */
  /* ⛔줄 번호로 잠그지 않는다 — 한 줄만 움직여도 우는 잠금은 **썩은 잠금**이다. 파일과 **개수**로 든다. */
  assert.deepEqual(m.live.callers.map((c) => c.at.split(':')[0]).sort(),
    ['web/screens/v2-board-lenses.js', 'web/screens/v2-couple-steps.js'],
    '★★`judgePair` 를 부르는 **새 자리**가 생겼다 — 첫 인자가 화면의 주인(나 = A · 07장 §1-b)인지 읽고 판정해라');
  /* ★★**두 자리의 첫 인자는 서로 다르고, 둘 다 옳다**(2026-09-21 · `0282` §3):
       · 궁합 면 = `me` — 쌍이 **나와 상대**라 A 가 나다.
       · 보드 면 = `people[i]` — 쌍이 **구성원 둘**이고 `people[0]` 이 나다. 쌍 (1,2) 처럼
         ★**내가 안 낀 쌍**이 있는 것이 보드의 성질이라 「A = 언제나 나」가 **성립할 수 없다**.
         대신 09장 §4 가 A 를 **입력 순의 앞자리**로 쓴다(역할 합이 자리로 방향을 고른다) ⇒
         화면은 나를 **0 번**으로 넣어 그 규칙 위에 선다.
     ⇒ 이 축이 지키는 것은 「첫 인자가 `me` 라는 글자」가 아니라 **누가 A 인지 화면이 정한다**는 것이다. */
  assert.deepEqual(m.live.callers.map((c) => c.first).sort(), ['me', 'people[i]'],
    '★첫 인자가 달라졌다 — 누가 A 인지 다시 읽어라(뒤집히면 「이 사람이 내게」가 뒤집힌다)');
  assert.ok(m.live.declared > 0, '★선언이 0 — 그러면 「선언을 호출로 안 센다」가 공허하다');
});

test('A2 ★★대조 파일 — 자가 **실제로** 문다(부르는 줄 2 · 선언 1 · 주석 1)', () => {
  const m = measureAll();
  assert.equal(m.fixture.callers.length, 2, '★대조 파일의 부르는 줄을 못 문다 — 이 자의 0 은 잣대가 아니다');
  assert.deepEqual(m.fixture.callers, ['self', 'partner'], '★첫 인자를 못 읽는다');
  assert.equal(m.fixture.declared, 1, '★수입 줄을 호출로 셌다');
  assert.equal(m.fixture.talking, 1, '★주석 줄을 호출로 셌다');
  assert.equal(firstArg('const x = judgePair(me, you, d);'), 'me');
  assert.equal(firstArg('judgePair()'), null, '★인자가 없는데 무언가를 지어냈다');
});

test('A3 ★2-c 「나 = B」로 뒤집히면 같이 뒤집히는 것 — 라벨 2 + 문구 10(살아있는 것) 이 **팩에 있다** · 걷힌 20 은 따로 센다', () => {
  /* ★30 → **10 + 걷힌 20**(2026-10-01 `0332 §3` B3) — `0286`(궁합 ① 10) + `0332`(궁합 ②③ {signal} 10)
     이 걷은 자리는 **팩에 없는 것이 맞다**(조용히 사라진 게 아니라 이사로 떠난 것 — `moves.removed` 로 확인). */
  const f = flipsIfB();
  assert.equal(f.labels.length, 2);
  assert.equal(f.copies.length, 10, `★살아있는 「방향을 타는 궁합 문구」가 10 이 아니다 — ${f.copies.length}`);
  assert.equal(f.retired.length, 20, `★걷힌 자리가 20 이 아니다 — ${f.retired.length}`);
  for (const x of [...f.labels, ...f.copies]) assert.ok(x.text, `★뒤집힐 자리가 팩에 없다 — ${x.key}`);
  for (const x of f.retired) assert.equal(x.key, null, `★걷힌 자리인데 지금 키가 있다 — ${x.oldKey}`);
  assert.equal(new Set([...f.labels, ...f.copies].map((x) => x.key)).size, f.total, '★같은 키가 두 번 세졌다');
  assert.match(FLIP_HEADER, /라벨 2/);
  assert.match(FLIP_HEADER, /문구 \*\*10\*\*/);
});
