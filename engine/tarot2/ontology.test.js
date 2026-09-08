/**
 * 08장 §1·§8 — T0 온톨로지 잠금.
 *
 * ★**규율: 바꿔서 아무것도 안 울면 안전한 게 아니라 잣대가 없는 것이다.**
 *   그래서 여기 단언은 **표를 베끼지 않는다** — 배정을 「원소별 집합」과 「번호별 값」 두 방향으로
 *   따로 적어 서로를 대조한다(한쪽만 고치면 빨개진다).
 *
 * ★안 보는 것: 이 파일은 **골든던 배정이 옳은지**를 못 본다(1차 출처의 문제 · 08장 §8).
 *   여기서 초록인 것은 「08장 §8 표대로 옮겼다」까지다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAJORS, MAJOR_IDS, MEANING_AXES, THEME_TO_MEANING, actOf, polarityOf, cardOf, cardFactOf,
} from './ontology.js';
import { MAJOR_ARCANA } from '../tarot.js';

/** 08장 §8 원소 배정표를 **집합 방향**으로 다시 적는다(ontology 는 번호 방향으로 적혀 있다). */
const ELEMENT_SETS = {
  fire: ['emperor', 'strength', 'wheel', 'temperance', 'tower', 'sun', 'judgement'],
  water: ['high_priestess', 'chariot', 'hanged_man', 'death', 'moon'],
  air: ['fool', 'magician', 'lovers', 'justice', 'star'],
  earth: ['empress', 'hierophant', 'hermit', 'devil', 'world'],
};

test('T0-1 — 22 rows, ids match the old pack order 1:1', () => {
  assert.equal(MAJORS.length, 22);
  assert.deepEqual(MAJOR_IDS, MAJOR_ARCANA, 'new ontology ids must equal the legacy MAJOR_ARCANA array');
  MAJORS.forEach((c, i) => assert.equal(c.number, i, `row ${i} number must equal its index`));
});

test('T0-2 — element assignment cross-checked from the other direction (7/5/5/5)', () => {
  for (const [el, ids] of Object.entries(ELEMENT_SETS)) {
    for (const id of ids) assert.equal(cardOf(id).element, el, `${id} must be ${el}`);
  }
  const counts = MAJORS.reduce((m, c) => ({ ...m, [c.element]: (m[c.element] || 0) + 1 }), {});
  assert.deepEqual(counts, { fire: 7, water: 5, air: 5, earth: 5 });
  const listed = Object.values(ELEMENT_SETS).flat();
  assert.equal(listed.length, 22, 'the cross-check table must cover every card exactly once');
  assert.equal(new Set(listed).size, 22);
});

test('T0-3 — polarity is derived from element, never a separate table (12/10)', () => {
  for (const c of MAJORS) {
    assert.equal(c.polarity, polarityOf(c.element));
    assert.equal(c.polarity, ['fire', 'air'].includes(c.element) ? 'active' : 'receptive');
  }
  const active = MAJORS.filter((c) => c.polarity === 'active').length;
  assert.equal(active, 12);
  assert.equal(MAJORS.length - active, 10);
});

test('T0-4 — three acts split at 0-7 / 8-14 / 15-21', () => {
  assert.equal(actOf(0), 'self');
  assert.equal(actOf(7), 'self');
  assert.equal(actOf(8), 'trial');
  assert.equal(actOf(14), 'trial');
  assert.equal(actOf(15), 'whole');
  assert.equal(actOf(21), 'whole');
  const counts = MAJORS.reduce((m, c) => ({ ...m, [c.act]: (m[c.act] || 0) + 1 }), {});
  assert.deepEqual(counts, { self: 8, trial: 7, whole: 7 });
});

test('T0-5 — 176 meaning keys, all unique, key-shaped only (no sentences)', () => {
  const keys = [];
  for (const c of MAJORS) {
    for (const side of ['upright', 'reversed']) {
      for (const ax of MEANING_AXES) keys.push(c.meaning[side][ax]);
    }
  }
  assert.equal(keys.length, 176);
  assert.equal(new Set(keys).size, 176);
  const shape = /^tarot\.[a-z_]+\.(up|rev)\.(core|love|work|self)$/;
  for (const k of keys) assert.match(k, shape);
  assert.equal(cardOf('fool').meaning.upright.core, 'tarot.fool.up.core');
  assert.equal(cardOf('world').meaning.reversed.self, 'tarot.world.rev.self');
});

test('T0-6 — theme axes are the four of 08 ch. and flow maps onto core', () => {
  for (const c of MAJORS) {
    assert.ok(['love', 'work', 'self', 'flow'].includes(c.theme.primary));
    assert.ok(['love', 'work', 'self', 'flow'].includes(c.theme.secondary));
    assert.notEqual(c.theme.primary, c.theme.secondary, `${c.id} primary and secondary must differ`);
  }
  assert.equal(THEME_TO_MEANING.flow, 'core');
  // spot rows from the 08 ch. table, written out again rather than read from the module
  assert.deepEqual({ ...cardOf('fool').theme }, { primary: 'self', secondary: 'flow' });
  assert.deepEqual({ ...cardOf('lovers').theme }, { primary: 'love', secondary: 'self' });
  assert.deepEqual({ ...cardOf('world').theme }, { primary: 'flow', secondary: 'work' });
});

test('T0-7 — the fact card carries no judgement (no meaning, no theme, no score)', () => {
  const fact = cardFactOf(cardOf('tower'));
  assert.deepEqual(Object.keys(fact), ['id', 'number', 'act', 'element', 'polarity']);
  assert.equal(fact.meaning, undefined);
  assert.equal(fact.theme, undefined);
  for (const c of MAJORS) {
    assert.equal(c.score, undefined, 'ontology must not carry a score');
    assert.equal(c.good, undefined, 'ontology must not carry a good/bad flag');
  }
});
