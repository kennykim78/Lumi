/**
 * **타로 갈래 검산 잠금** (`0224` 조건 1).
 *
 * ★여기서 재는 것: **항등이 닫히나**(도달 + 구조 + 표본 + 못 잼 = 176) ·
 *   구조 판정이 **엔진 규칙에서 연역되나**(표본을 안 보나) · **합성의 전제**(축 ⊥ 창 · 정역 ⊥ 면)가 서나 ·
 *   `flow` 가 **`core` 로 접히나** · ★그리고 **ⓑ 132 중 죽은 키 수**가 잠겨 있나.
 *
 * ★★**잠금은 구현을 베끼지 않는다** — 아래 `T*` 는 `engine/tarot2` 를 **직접 불러** 다시 세고 자의 답과 견준다.
 *
 * ★안 보는 것: 08장이 **옳은가**(감독 자리) · 문장 · 팩이 채워졌나(예산 축).
 * ⛔08장·팩·엔진을 **고치지 않는다**(읽기·호출만).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAJORS, MAJOR_IDS, MEANING_AXES, ORIENTATIONS, THEME_TO_MEANING } from '../../engine/tarot2/ontology.js';
import { FACE_AXES, themeFor, drawSpread } from '../../engine/tarot2/spread.js';
import { audit, keySpace, axesOf, assertIndependence, FACES } from './0224-tarot-branches.mjs';
import { ch08 } from './0228-chapter-nums.mjs';

let _a = null;
const A = () => (_a ||= audit());

test('T1 — 키 공간은 ★**모양**(22 × 정·역 × 축 4)이고 이름 규칙이 `ontology` 를 따른다', () => {
  const ks = keySpace();
  /* ⚠️★★**이 수의 뜻이 `0226` 에 바뀌었다**(`0228 §1-ⓑ` 가 「다시 쓰라」고 했다).
   *   옛 판은 `176` 을 세 번 박아 두고 「키 공간」이라고만 적었다. 지금 08장 §5 는
   *   ★**176 은 「모양」이고 실제로 열리는 「자리」는 106** 이라고 말한다.
   *   ⇒ 이 시험이 드는 것은 **모양**이다(자리는 `T7`·`0226-source` 가 든다).
   *   그리고 모양은 **곱으로 연역**한다 — 절대수를 안 박는다. */
  const shape = MAJOR_IDS.length * ORIENTATIONS.length * MEANING_AXES.length;
  assert.equal(ks.length, shape, '★`keySpace()` 가 22 × 정·역 × 뜻 축 의 곱이 아니다');
  assert.equal(new Set(ks).size, shape, '키가 겹친다');
  /* ★**모양 ≠ 자리** — 08장 §5 가 적은 자리 수가 모양보다 **작다**는 것을 여기서 못 박는다.
   *   (둘이 같아지면 「모양/자리」 구분 자체가 사라진 것이므로 그때 이 줄이 빨개진다.) */
  assert.ok(ch08().seats < shape, `★08장 자리 ${ch08().seats} 가 모양 ${shape} 보다 작지 않다 — 구분이 사라졌다`);
  assert.equal(ch08().shape, shape, '★`0228-chapter-nums` 가 보는 모양과 이 자가 보는 모양이 다르다');
  for (const k of ks) assert.match(k, /^tarot\.[a-z_]+\.(up|rev)\.(core|love|work|self)$/, k);
});

test('T2 — ★★**항등이 닫힌다**: 도달 + 구조 + 표본 + 못 잼 = 176', () => {
  const r = A();
  assert.equal(r.met.length + r.structural.length + r.sampleOnly.length, r.all.length,
    `안 닫힌다 — 도달 ${r.met.length} + 구조 ${r.structural.length} + 표본 ${r.sampleOnly.length}`);
  /* ★분모는 **구조에서** 온다(22 × 2 × 4) — 176 을 숫자로 박으면 `ontology` 가 움직일 때 거짓이 된다.
   *   그 항등은 `T1` 이 든다. 여기서는 **키 공간과 같다**까지만. */
  assert.equal(r.all.length, keySpace().length);
  // 세 갈래가 서로 안 겹친다(뭉치면 답이 거짓이다).
  const s = new Set(r.structural);
  for (const k of r.met) assert.equal(s.has(k), false, `${k} 가 도달이면서 구조 미도달이다`);
});

test('T3 — ★구조 판정은 **엔진 규칙에서 연역**한다(표본을 안 본다 · 정의대로 다시 센다)', () => {
  /* 자를 베끼지 않는다 — `themeFor` 를 직접 돌려 카드별 축 집합을 다시 만든다. */
  const mine = new Map();
  for (const c of MAJORS) {
    const axes = new Set();
    for (const face of FACES) axes.add(themeFor(c, face).axis);
    mine.set(c.id, axes);
  }
  const r = A();
  for (const c of MAJORS) {
    const theirs = new Set([...r.cardAxes.get(c.id).keys()]);
    assert.deepEqual([...theirs].sort(), [...mine.get(c.id)].sort(), `${c.id}: 축 집합이 다르다`);
  }
  // 그리고 구조 미도달은 **그 밖의 축**뿐이다.
  for (const k of r.structural) {
    const [, id, , ax] = k.split('.');
    assert.equal(mine.get(id).has(ax), false, `${k} 가 구조 미도달인데 규칙은 그 축을 연다`);
  }
});

test('T4 — ★합성의 전제: 축은 `when`·`person` 에, 정·역은 **면**에 안 흔들린다', () => {
  assert.equal(assertIndependence(), true);
  // 뮤테이션 — 전제가 깨지면 던진다는 것을 실제 호출로 확인한다.
  const a = drawSpread({ spread: 'today-3', picks: MAJOR_IDS.slice(0, 3), when: '2026-01-01', personId: 'x', face: 'today' });
  const b = drawSpread({ spread: 'today-3', picks: MAJOR_IDS.slice(0, 3), when: '2030-12-31', personId: 'zzz', face: 'today' });
  const ax = (t) => t.positions.map((p) => p.meaningKey.split('.').pop()).join(',');
  assert.equal(ax(a), ax(b), '축이 창에 흔들린다 — 합성이 성립하지 않는다');
  const or = (t) => t.positions.map((p) => (p.reversed ? 'rev' : 'up')).join(',');
  assert.notEqual(or(a), or(b), '★정·역이 창에 **안** 흔들리면 창을 흔든 의미가 없다(대조군 확인)');
});

test('T5 — ★`flow` 는 **`core` 로 접힌다**(그래서 `meaning` 에 `flow` 키가 없다)', () => {
  assert.equal(THEME_TO_MEANING.flow, 'core');
  assert.equal(MEANING_AXES.includes('flow'), false, '`flow` 가 뜻 축이면 이 접힘이 성립하지 않는다');
  assert.deepEqual([...FACE_AXES.today], ['flow', 'self']);
  // `today` 면이 실제로 여는 **뜻 축**은 `core`·`self` 둘이다.
  const opened = new Set(MAJORS.map((c) => themeFor(c, 'today').axis));
  assert.deepEqual([...opened].sort(), ['core', 'self']);
});

test('T6 — `today` 면에서 `core` 로 가는 길 **셋의 합이 맞는다**(이름이 모자라지 않다)', () => {
  const g1 = MAJORS.filter((c) => c.theme.primary === 'flow');
  const g2 = MAJORS.filter((c) => c.theme.primary !== 'flow' && !FACE_AXES.today.includes(c.theme.primary)
    && c.theme.secondary === 'flow');
  const g3 = MAJORS.filter((c) => !FACE_AXES.today.includes(c.theme.primary)
    && !FACE_AXES.today.includes(c.theme.secondary));
  const core = MAJORS.filter((c) => themeFor(c, 'today').axis === 'core');
  assert.equal(g1.length + g2.length + g3.length, core.length, '★합이 안 맞는다 — 길에 이름이 하나 모자라다');
  // ★08장 §5 가 적은 폴백 셋과 ③ 이 **정확히 같다**(§5 는 틀리지 않았다).
  assert.deepEqual(g3.map((c) => c.number).sort((a, b) => a - b), [5, 11, 15]);
});

test('T7 — ★★**ⓑ 중 죽은 키**가 잠겨 있다 — 수는 **08장에 매단다**(모양 − 자리)', () => {
  const r = A();
  const isCore = (k) => k.endsWith('.core');
  const b = r.all.filter((k) => !isCore(k));
  const bDead = b.filter((k) => r.structural.includes(k));
  /* ★**수를 08장에 매단다**(`0228` 조건 2) — 옛 판은 `132`·`70`·`62` 를 박아 뒀다.
   *   장이 정본이므로(`0226` 2-c) 죽음은 **모양 − 자리**이고, ⓑ 는 **자리 − `core`** 다. */
  const { shape, seats, coreSeats } = ch08();
  assert.equal(b.length, shape - coreSeats, 'ⓑ 가 「모양 − `core`」가 아니다');
  assert.equal(bDead.length, shape - seats, '★죽은 키 수가 08장이 적은 「모양 − 자리」와 다르다');
  assert.equal(b.length - bDead.length, seats - coreSeats, '실제로 쓸 자리 = 「자리 − `core`」');
  // ★`core` 44 는 **하나도 안 죽는다**(ⓐ 36 · ⓒ 8 이 헛일이 아니었다).
  assert.equal(r.structural.filter(isCore).length, 0, '`core` 가 죽으면 이식·수리가 헛일이 된다');
  assert.ok(bDead.length / b.length > 0.5, '감독의 「절반이 죽은 키일 수 있다」가 참인지');
});

test('T8 — 축별 카드 수(연역) — 감독 §8 셈과 견줄 값', () => {
  const per = new Map(MEANING_AXES.map((a) => [a, 0]));
  for (const c of MAJORS) for (const ax of axesOf(c).keys()) per.set(ax, per.get(ax) + 1);
  assert.equal(per.get('core'), 22, '`core` 는 22 전부(폴백이 어느 면에서든 걸린다)');
  assert.equal(per.get('love'), 11);
  assert.equal(per.get('work'), 10);
  assert.equal(per.get('self'), 10, '★감독 §8 셈은 12 였다 — 실측 10');
  // 도달 = (합) × 정·역 2.
  const sum = [...per.values()].reduce((a, b) => a + b, 0);
  assert.equal(sum * 2, A().met.length, '축 합 × 2 가 도달과 다르다');
});
