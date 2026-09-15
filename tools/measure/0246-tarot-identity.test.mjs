/**
 * `0246` 조건 3 의 잠금 — ★**죽은 70 을 내렸고, 항등이 닫히고, 어긋나는 세 길을 각각 문다**.
 *
 * ⚠️보는 것: 내린 키가 **전부 죽은 축**인가 · 항등 `팩 = 선언 + 표시 + ⓐ` · ★세 길이 **서로 섞이지 않고** 우나 ·
 *    ★**합만 보면 못 보는 뮤테이션**을 길 자가 무나 · 이름 축의 상태.
 *    안 보는 것: 뜻이 좋은가 · `vi` · 08장 표가 옳은가.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { identity, dropped, nameAxis, aCoreKeys } from './0246-tarot-identity.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { deadMeaningKeys } from './0226-pack-skeleton.mjs';
import { packKeys } from './0242-wiring-denominator.mjs';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
import { MAJORS } from '../../engine/tarot2/ontology.js';

const isTarot = (k) => k.startsWith('tarot.');

test('I1 ★3-a 죽은 축만 내렸다 — 내린 키는 전부 죽은 축 · 되살아난 것 0 · 남은 = 옛 − 내린', () => {
  const d = dropped();
  assert.ok(d.gone > 0, '★내린 키가 0 — 선언이 아직 죽은 축을 들고 있다');
  assert.equal(d.before - d.gone, d.after, '★옛 − 내린 ≠ 남은');
  assert.deepEqual(d.goneNotDead, [], '★죽은 축이 아닌 키를 내렸다');
  assert.deepEqual(d.addedBack, [], '★내리면서 새 키가 들었다');
  /* ★`liveMeaningKeys` 축으로 갈랐다면 내린 수 = 죽은 키 수다(손 목록이면 어긋날 수 있다). */
  assert.equal(d.gone, deadMeaningKeys().length, '★내린 수가 죽은 키 수와 다르다');
  assert.ok(!d.goneAxes.includes('core'), '★core 를 내렸다 — 뜻 자리 한가운데를 뺐다');
});

test('I2 ★★항등 `팩 = 선언 + 표시 + ⓐ` 가 닫힌다 · 세 길이 전부 닫혀 있다', () => {
  const id = identity();
  assert.equal(id.closes, true, `★항등이 안 닫힌다 — 팩 ${id.pack} 인데 합 ${id.sum}`);
  assert.deepEqual(id.pathsOpen, [], '★열린 길이 있다');
  assert.deepEqual(id.declaredOnly, [], '★팩에 없는 선언 키가 있다');
  assert.equal(id.declaredInPack, id.declared);
  assert.ok(id.display > 0 && id.aCore > 0, '★표시나 ⓐ 가 0 — 항등의 두 항이 공허하다');
  assert.equal(aCoreKeys().length + CONFIRMED_C.length, MAJORS.length * 2, '★ⓐ + ⓒ 가 core 전체가 아니다');
});

test('I3 ★★세 길을 **각각** 문다 — 한 길을 열면 **그 길만** 열린다(뮤테이션)', () => {
  const declared = keysOf().filter(isTarot);
  const pack = packKeys().filter(isTarot);
  const cases = [
    ['deadRevived', deadMeaningKeys()[0]],
    ['displayAsMeaning', pack.find((k) => k.split('.')[2] === 'display')],
    ['aInBudget', aCoreKeys()[0]],
  ];
  for (const [path, extra] of cases) {
    assert.ok(extra, `뮤테이션 재료가 없다 — ${path}`);
    const r = identity({ declared: [...declared, extra], pack });
    assert.deepEqual(r.pathsOpen, [path], `★${path} 를 열었는데 [${r.pathsOpen.join(', ')}] 가 열렸다`);
    assert.equal(r.closes, false, `★${path} 를 열었는데 합이 닫힌다`);
  }
});

test('I4 ★★합만 보면 못 본다 — 산 키 하나를 빼고 죽은 키 하나를 넣으면 **합은 닫히고 길 ①이 운다**', () => {
  const declared = keysOf().filter(isTarot);
  const pack = packKeys().filter(isTarot);
  const r = identity({ declared: [...declared.slice(1), deadMeaningKeys()[0]], pack });
  assert.equal(r.closes, true, '합이 안 닫힌다 — 이 뮤테이션의 전제가 깨졌다');
  assert.deepEqual(r.pathsOpen, ['deadRevived'], '★합이 닫혀도 길 ①이 울어야 한다 — 안 울면 항등만으로 잠근 것이다');
});

test('I5 ★3-c 이름 축 — 선언에만 0 · 팩에만 = 표시 + ⓐ · 선언과 팩이 같은 뿌리를 수입한다', () => {
  const n = nameAxis();
  assert.equal(n.declaredOnly, 0, '★선언에만 있는 타로 키가 생겼다');
  assert.equal(n.packOnlyIsDisplayPlusA, true, '★팩에만 있는 것이 표시 + ⓐ 가 아니다');
  assert.equal(n.sameRoot, true, '★선언이 `liveMeaningKeys` 를 수입하지 않는다 — 그러면 손 목록이다');
});
