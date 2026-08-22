/**
 * 편중 축 유닛 — **고친 이유를 재는 자가 실제로 잰다**(2026-08-22 · 지시 0074 조건 2·4ⓐ).
 *
 * ★★**바꿔서 아무것도 안 울면, 안전한 게 아니라 잣대가 없는 것이다**(`0072 §1` · 조건 4ⓐ 로 **규율 잠금**).
 *   `0071` 이 실측했다: 선정 규칙을 통째로 갈아도 **깨지는 잠금 0** 인데 **76.7% 가 달라진다.**
 *   ⇒ **「테스트 통과 = 안전」이 아니다.** 통과는 **그 축을 보는 잣대가 있을 때만** 안전을 뜻한다.
 *   이 파일은 그 문장을 **기계가 들게** 한다 — 잣대가 사라지면 여기서 터진다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measure, tieRate, spreadOf, cohort, KINDS, legacyPicks, currentPicks } from './board-fairness.mjs';
import { peopleFromRaw } from '../engine/person.js';
import { allPairs } from '../engine/relationship.js';

/** `allPairs` 는 팩을 받지만 **점수 계산엔 안 쓴다** — 최소 팩으로 점수만 얻는다. */
const PACK_MIN = { chemistry: [] };

const BOARDS = 120;   // 유닛은 짧게(도구 CLI 가 300판 정본)

test('F1 ★편중 잣대가 실제로 값을 낸다 — 다섯 카드 전부', () => {
  const r = measure(BOARDS, [6]);
  assert.equal(r.rows.length, KINDS.length, '다섯 카드를 전부 재야 한다');
  for (const row of r.rows) {
    assert.equal(row.afterCounts.reduce((a, b) => a + b, 0) > 0, true, `${row.kind}: 아무도 안 뽑혔다`);
    assert.ok(Number.isFinite(row.after.max), `${row.kind}: max 가 수가 아니다`);
  }
});

test('F2 ★★교체가 편중을 **줄였다** — breaker·villain 전후', () => {
  /* ★이것이 「고친 이유」다. `breaker` 를 바꾼 명분이 「반복하면 같은 사람이 계속 뽑힌다」였는데
   *   `0073` 까지 **그 반복을 아무도 안 쟀다.** 이제 잰다. */
  const r = measure(BOARDS, [6]);
  for (const kind of ['breaker', 'villain']) {
    const row = r.rows.find((x) => x.kind === kind);
    assert.ok(row.changed, `${kind}: 교체 대상으로 표시돼야 한다`);
    assert.ok(row.after.ratio < row.before.ratio,
      `${kind}: 편중이 안 줄었다 — 전 ${row.before.ratio} → 후 ${row.after.ratio}`);
  }
});

test('F3 ★규칙이 안 바뀐 **둘**은 전후가 같아야 한다(대조군)', () => {
  /* ★대조군이 없으면 F2 의 「줄었다」가 **측정 잡음**과 구별되지 않는다.
   *
   * ⚠️★**2026-08-22 — 대조군이 셋에서 둘로 줄었다.** `moodMaker` 가 `M1` 로 바뀌었기 때문이다.
   *   ★**이 테스트가 그것을 잡아서 울었다**(교체 직후 전 스위트에서 **빨간 것은 이것 하나**였다).
   *   대조군이 제 일을 한 것이다 — 「안 바뀐 것」 목록은 **손으로 유지하는 사실**이라 이렇게 울려야 한다.
   *   ⇒ **대조군이 줄어드는 것 자체를 눈에 보이게 센다**(아래 절대수). 0 이 되면 F2 의 근거가 사라진다. */
  const r = measure(BOARDS, [6]);
  const control = ['mvp', 'leader'];
  assert.equal(r.rows.filter((x) => !x.changed).length, control.length,
    `대조군이 ${control.length}종이어야 한다 — 줄었다면 F2 의 「줄었다」를 받칠 근거가 그만큼 약해진다`);
  for (const kind of control) {
    const row = r.rows.find((x) => x.kind === kind);
    assert.equal(row.changed, false);
    assert.deepEqual(row.afterCounts, row.beforeCounts,
      `${kind}: 규칙이 안 바뀌었는데 분포가 달라졌다 — 재현이 틀렸거나 규칙이 바뀐 것이다`);
  }
});

test('F3b ★★`moodMaker` 는 실제로 **달라졌다** — 바뀐 비율을 수로 낸다', () => {
  /* ★「깨진 잠금 0」은 **바뀐 비율이 있어야** 공허하지 않다(`CLAUDE.md` 규율 2).
   *   교체 전후를 **나란히** 낸다 — `legacyPicks` 는 옛 규칙을 독립 재현하고
   *   `currentPicks` 는 엔진에서 실물을 읽는다. */
  const raw = cohort(6, 'c6_');
  const members = peopleFromRaw(raw).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let diff = 0;
  for (let i = 0; i < BOARDS; i += 1) {
    const room = { id: `fair-6-${i}`, members: raw };
    const before = legacyPicks(members, room.id).moodMaker[0];
    const after = currentPicks(room).moodMaker[0];
    if (before !== after) diff += 1;
  }
  // ★절대수로 찍는다. 「대부분 바뀌었다」가 아니라 **전부**여야 한다 —
  //   옛 픽은 정의상 `bestMatch` 안이고 새 픽은 정의상 밖이라 **겹칠 수 없다.**
  assert.equal(diff, BOARDS, `moodMaker 가 바뀐 판 ${diff}/${BOARDS} — 전부여야 한다(두 규칙은 겹칠 수 없다)`);
});

test('F4 ★★peak 1위 동점은 **여전히 항상**이다 — 사라진 것은 그 동점의 **효력**이다', () => {
  /* 전체 최고 페어 (a,b) 는 **둘 다의 peak** 이라 1위가 항상 둘이다. **그 사실은 안 바뀌었다** —
   *   구조가 그렇게 생겼기 때문이다(수학이지 규칙이 아니다).
   *
   * ★★**바뀐 것은 「그 동점이 픽을 정하느냐」다.** `M1` 이 `bestMatch` 두 사람을 **후보에서 빼므로**
   *   동점 1위 둘은 애초에 후보가 아니고, 타이브레이크가 그들 사이에서 고를 일이 없다.
   *   ⇒ **같은 수(300/300)가 이제 다른 뜻이다** — 앞 판엔 「이 카드가 종속됐다」의 증거였고
   *   지금은 「이 카드는 그 둘을 안 본다」의 배경이다.
   * ★**수를 지우지 않고 뜻을 갱신한다** — 지우면 다음 사람이 왜 M1 이 필요했는지 못 읽는다. */
  for (const size of [5, 6, 8]) {
    const t = tieRate(BOARDS, size);
    assert.equal(t.peakTie, BOARDS,
      `${size}명: peak 1위 동점 ${t.peakTie}/${BOARDS} — 구조라서 여전히 항상이어야 한다`);
    assert.ok(t.sumTie < BOARDS * 0.1, `${size}명: 합 동점은 드물어야 한다(${t.sumTie})`);
    assert.equal(t.varTie, 0, `${size}명: 분산 동점 ${t.varTie}`);
  }
});

test('F4b ★그 동점이 더는 픽을 정하지 않는다 — 픽은 **항상 페어 밖**이다', () => {
  /* F4 가 「동점은 그대로」라고만 말하면 **교체가 무의미해 보인다.** 효력이 사라졌다는 것을 따로 잰다. */
  const raw = cohort(6, 'c6_');
  const members = peopleFromRaw(raw).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  let outside = 0;
  for (let i = 0; i < BOARDS; i += 1) {
    const room = { id: `fair-6-${i}`, members: raw };
    // ★최고 페어는 **엔진에서 읽지 않고 정의대로 다시 구한다**(베끼면 아무것도 안 잠근다).
    const best = [...allPairs(members, room.id, PACK_MIN)]
      .sort((x, y) => y.score - x.score)[0];
    const mood = currentPicks(room).moodMaker[0];
    if (mood !== best.a.id && mood !== best.b.id) outside += 1;
  }
  assert.equal(outside, BOARDS, `페어 밖 픽 ${outside}/${BOARDS} — 전부여야 한다`);
});

test('F5 ★편중의 원인이 타이브레이크인 카드와 아닌 카드를 **가른다**', () => {
  /* 감독 예상 「가」는 원인을 **타이브레이크**로 짚었다. 실측은 **카드마다 다르다**:
   *   `mvp`·`breaker` 는 아니다(동점 <10%). ★`moodMaker` 는 **앞 판엔 맞았고 지금은 아니다** —
   *   peak 동점은 여전히 100% 지만 그 둘이 후보에서 빠져 **픽을 못 정한다**(F4b).
   *   ★**수는 맞는데 이유가 카드마다 갈리고, 같은 카드도 회차에 따라 갈린다.** */
  const t = tieRate(BOARDS, 6);
  assert.equal(t.peakTie, BOARDS, 'peak 축 동점은 구조다 — 남아 있어야 한다');
  assert.ok(t.sumTie / BOARDS < 0.1, 'mvp/leader 축(합) — 타이브레이크가 원인이 아니다');
  assert.equal(t.varTie, 0, 'breaker 축(분산) — 타이브레이크가 원인이 아니다');
});

test('F6 ★잣대 자체의 성질 — 0회가 있으면 비는 ∞ 이고 그걸 따로 센다', () => {
  const ids = ['a', 'b', 'c'];
  const even = spreadOf(new Map([['a', 10], ['b', 10], ['c', 10]]), ids);
  assert.equal(even.ratio, 1);
  assert.equal(even.zero, 0);
  assert.equal(even.skew, 0);
  const skewed = spreadOf(new Map([['a', 30], ['b', 0], ['c', 0]]), ids);
  assert.equal(skewed.ratio, Infinity, '0회가 있으면 비가 ∞ 다 — 그래서 zero 를 따로 센다');
  assert.equal(skewed.zero, 2);
  assert.ok(skewed.skew > 1, '★비가 ∞ 로 포화돼도 skew 는 크기를 말한다');
});

test('F7 ★★규율 잠금 — 「바꿔서 아무것도 안 울면 잣대가 없는 것이다」', () => {
  /* 조건 4ⓐ. **다음 사람이 「테스트 통과 = 안전」으로 읽지 않게** 문장을 기계가 들게 한다.
   *   ⇒ 이 축의 도구가 **실제로 전후를 나란히 내는지**를 단언한다. 한쪽만 내면 비교가 아니다. */
  const raw = cohort(6, 'lock_');
  const members = peopleFromRaw(raw).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const room = { id: 'lock-1', members: raw };
  const cur = currentPicks(room);
  const old = legacyPicks(members, room.id);
  for (const k of KINDS) {
    assert.ok(Array.isArray(cur[k]) && cur[k].length, `${k}: 현행 픽이 비었다`);
    assert.ok(Array.isArray(old[k]) && old[k].length, `${k}: 옛 픽이 비었다 — 전후를 나란히 못 낸다`);
  }
  // ★교체된 둘은 **적어도 어떤 판에서는 달라야** 한다 — 안 다르면 대조기가 죽은 것이다.
  let diff = 0;
  for (let i = 0; i < 40; i += 1) {
    const r2 = { id: `lock-${i}`, members: raw };
    const c = currentPicks(r2), l = legacyPicks(members, r2.id);
    if (c.breaker.join() !== l.breaker.join() || c.villain.join() !== l.villain.join()) diff += 1;
  }
  assert.ok(diff > 0, '★대조기가 차이를 하나도 못 내면 그건 잣대가 아니다');
});
