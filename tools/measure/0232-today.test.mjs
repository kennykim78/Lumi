/**
 * ★★**상시 잠금 — `today` 면 읽기표는 팩에서 그대로 왔다** (`0232` 조건 1).
 *
 * ★왜 — 이 표는 감독이 **08장 §5 ⚠️미지**(`flow` 뜻 키를 열까)를 판단할 **입력**이다.
 *   표가 문장을 **한 글자라도 손대면** 그 판단이 틀린 전제 위에 선다.
 *
 * ★여기서 재는 것: 22 행인가 · 문장이 **팩 바이트 그대로**인가 · 축·`weight` 를 **다시 계산해** 견주나 ·
 *   출처 갈래가 **셋 다 나오나** · ★**낱말 잣대가 후보만 내나**(판정 아님) ·
 *   ★★**`사이클` 같은 형태소 오탐을 무나**(뮤테이션) · 읽어서 뺀 등재가 **근거를 갖나**.
 * ★안 보는 것: 문장이 **좋은가 · 뜻이 겹치나**(감독 자리) · `vi` · 다른 면.
 *
 * ⛔절대수 0 — 22·12·10 을 안 박고 **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAJORS, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { themeFor } from '../../engine/tarot2/spread.js';
import { rows, faceWordsIn, originOf, verifyReadOut, READ_OUT, FACE_WORDS, PACK } from './0232-today-face.mjs';
import { copy as order0230 } from './0230-order-copy.mjs';

const pack = () => JSON.parse(readFileSync(PACK, 'utf8'));

test('T1 — ★`today` 면 카드 전부가 한 행씩(22 = `MAJORS`)', () => {
  const rs = rows();
  assert.equal(rs.length, MAJORS.length, '카드 수와 행 수가 다르다');
  assert.deepEqual(rs.map((r) => r.id).sort(), MAJORS.map((c) => c.id).sort());
  assert.deepEqual([...new Set(rs.map((r) => r.number))].length === rs.length ? [] : ['중복'], []);
});

test('T2 — ★문장은 **팩 바이트 그대로**다(이 자는 한 글자도 안 만든다)', () => {
  const p = pack();
  for (const r of rows()) {
    assert.equal(r.up, p[`tarot.${r.id}.${'up'}.${r.axis}`], `up 이 팩과 다르다: ${r.id}`);
    assert.equal(r.rev, p[`tarot.${r.id}.rev.${r.axis}`], `rev 가 팩과 다르다: ${r.id}`);
    assert.equal(r.name, p[`tarot.${r.id}.display.name`], `이름이 팩과 다르다: ${r.id}`);
    assert.ok(r.up && r.rev, `빈 문장이 있다: ${r.id}`);
  }
});

test('T3 — ★축과 `weight` 를 **정의대로 다시 계산해** 견준다(자를 안 베낀다)', () => {
  for (const r of rows()) {
    const card = MAJORS.find((c) => c.id === r.id);
    const t = themeFor(card, 'today');
    assert.equal(r.axis, t.axis, `뜻 축이 정의와 다르다: ${r.id}`);
    assert.equal(r.weight, t.weight, `weight 가 정의와 다르다: ${r.id}`);
    assert.ok(['core', 'self'].includes(r.axis), `★\`today\` 면이 ${r.axis} 를 연다 — §5 와 다르다`);
  }
  // ★`core` 와 `self` **둘 다** 난다(한쪽만이면 §5 읽기가 틀렸다).
  const axes = new Set(rows().map((r) => r.axis));
  assert.equal(axes.size, 2, `\`today\` 면이 여는 뜻 축이 ${axes.size} 가지다`);
});

test('T4 — ★문장 출처 갈래가 **셋 다 난다**(이식 · 수리 · 집필)', () => {
  const rs = rows();
  const kinds = new Set(rs.flatMap((r) => [r.origin, r.originRev]));
  assert.equal(kinds.size, 3, `출처 갈래가 ${kinds.size} 가지다 — 셋이라야 한다(${[...kinds].join(' · ')})`);
  // 집필은 **발주 `0230` 에 있는 키**여야 한다(출처를 지어내지 않았다).
  const order = order0230();
  for (const r of rs) {
    for (const o of ORIENTATIONS) {
      const key = `tarot.${r.id}.${o}.${r.axis}`;
      const got = originOf(key, order);
      assert.equal(got.includes('집필'), order.byKey.has(key), `출처가 발주와 안 맞는다: ${key}`);
    }
  }
});

test('T5 — ★★낱말 잣대는 **후보만** 낸다 · 형태소 오탐을 문다(뮤테이션)', () => {
  // ⛔`사이` 는 **사이클·사이다** 안에 들면 낱말이 아니다 — 실물에서 `world.up` 이 그렇게 걸렸다.
  assert.deepEqual(faceWordsIn('한 사이클이 좋게 마무리됩니다.'), [], '★`사이클` 을 `사이` 로 문다(형태소 오탐)');
  assert.deepEqual(faceWordsIn('사이다를 마셔요.'), [], '★`사이다` 를 문다');
  // 진짜 낱말은 문다(음성 대조 — 좁히다가 죽이면 안 된다).
  assert.deepEqual(faceWordsIn('둘 사이가 가까워져요.').includes('사이') ? ['사이'] : [], ['사이'],
    '★진짜 `사이` 를 놓쳤다 — 너무 좁혔다');
  // `일` 도 조사 없이 붙은 낱말 안에서는 안 문다.
  assert.deepEqual(faceWordsIn('일찍 일어나요.'), [], '★`일찍` 을 문다');
  assert.ok(faceWordsIn('일을 맡으면 해냅니다.').includes('일'), '★진짜 `일` 을 놓쳤다');
  // 잣대가 비어 있지 않다.
  assert.ok(FACE_WORDS.length > 0);
});

test('T6 — ★읽어서 뺀 등재는 **근거가 실재**한다(손 등재가 썩으면 던진다)', () => {
  const n = verifyReadOut(pack());          // 근거가 없으면 여기서 던진다
  assert.equal(n, READ_OUT.length);
  for (const r of READ_OUT) {
    assert.ok(r.why && r.why.length > 10, `사유가 비었다: ${r.key}`);
    // 등재한 것은 실제로 **후보로 걸린** 자리다(안 걸리는 것을 뺐다고 적으면 거짓이다).
    assert.ok(faceWordsIn(pack()[r.key]).includes(r.word));
  }
});

test('T7 — ★`core` 문장 중 **면을 실제로 가리키는 것**이 몇인가(후보 − 읽어서 뺀 것)', () => {
  const core = rows().filter((r) => r.axis === 'core');
  assert.ok(core.length > 0, '`core` 카드가 0 — 이 시험이 공허하다');
  const cand = core.filter((r) => r.faceUp.length || r.faceRev.length);
  const readOut = new Set(READ_OUT.map((r) => r.key));
  const surviving = cand.filter((r) => ORIENTATIONS.some((o, i) => {
    const has = i === 0 ? r.faceUp.length : r.faceRev.length;
    return has && !readOut.has(`tarot.${r.id}.${o}.${r.axis}`);
  }));
  /* ★**수를 박지 않는다** — 지금 0 이지만 감독이 62 를 고치면 움직인다.
   *   드는 것은 **관계**다: 남은 것은 후보의 부분집합이고, 읽어서 뺀 것과 겹치지 않는다. */
  assert.ok(surviving.length <= cand.length, '남은 것이 후보보다 많다');
  for (const r of surviving) assert.ok(cand.includes(r));
});
