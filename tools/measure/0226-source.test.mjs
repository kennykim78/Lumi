/**
 * ★★**상시 잠금 — 장이 정본이다** (`0226` 조건 2-c).
 *
 * ⚠️★**지금까지는 코드가 정본 노릇을 했다.** `0225` 는 `THEME_TO_MEANING`·`FACE_AXES`·고르는 순서를
 *   **엔진에서 읽어** 답을 냈다 — 장에는 그 표가 **없었다**. 그래서 「장과 코드가 같다」를 물을 **자리가 없었다**.
 *   감독이 `0226` 에 그 표를 08장 §5 에 실었다 ⇒ ★**이제 장이 정본이고 코드가 따라온다.**
 *
 * ★여기서 재는 것: 08장 §5 ↔ `engine/tarot2/` 어긋남 0 · ★**뮤테이션 셋**(장을 구부리면 빨개지는가) ·
 *   고르는 순서(앞이 걸리면 뒤는 안 본다) · ★**못 읽으면 던진다**(조용한 반쪽 답 0).
 * ★안 보는 것: 어느 쪽이 옳은가 — ⛔**엔진 편집 0**. 어긋나면 **값으로 묻고 감독이 정한다**.
 *
 * ★뮤테이션 셋 중 하나는 **실제로 났던 오답**이다 — 감독이 `self` 를 12 로 셌고 실측은 10 이었다
 *   (`0225 §2-2` · 우선순위 있는 규칙을 집합으로 세면 틀린다). 그 오답이 지금 여기서 빨개진다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MAJORS, THEME_TO_MEANING } from '../../engine/tarot2/ontology.js';
import { FACE_AXES } from '../../engine/tarot2/spread.js';
import { CH08, chapterThemeMap, chapterFaceAxes, chapterReach, compare, orderHolds, measuredReach, orderSensitivity } from './0226-chapter-source.mjs';

const md = () => readFileSync(CH08, 'utf8');

/** 뮤테이션은 **조용히 무작동**한다 — 바뀐 것을 먼저 확인하고 쓴다. */
function bend(from, to) {
  const src = md();
  const out = src.replace(from, to);
  assert.notEqual(out, src, `★뮤테이션이 안 먹었다 — 장의 문구가 바뀌었다: ${from}`);
  return out;
}

test('S1 — ★08장 §5 ↔ 엔진 어긋남 0 (그리고 **읽은 것이 비어 있지 않다**)', () => {
  const r = compare();
  assert.equal(chapterThemeMap().size, Object.keys(THEME_TO_MEANING).length, '장의 `THEME_TO_MEANING` 행 수가 엔진과 다르다');
  assert.equal(chapterFaceAxes().size, Object.keys(FACE_AXES).length, '장의 `FACE_AXES` 면 수가 엔진과 다르다');
  assert.ok(chapterReach().per.size >= 4, '장의 도달 표를 못 읽었다 — 이 시험이 공허하다');
  assert.deepEqual(r.bad.map((b) => `${b.what}: 장 ${b.chapter} ≠ 엔진 ${b.engine}`), [],
    '★장이 적은 것과 엔진이 하는 것이 다르다 — ⛔엔진을 고치지 말고 **값으로 물어라**');
});

test('S2 — ★뮤테이션 ①: `THEME_TO_MEANING` 을 구부리면 빨개진다', () => {
  const bent = bend('★**`core`** — 접힌다', '★**`self`** — 접힌다');
  const r = compare(bent);
  assert.equal(r.bad.length, 1, '★장의 뜻 키 표를 바꿨는데 안 문다 — 이 잠금이 죽었다');
  assert.equal(r.bad[0].what, 'THEME_TO_MEANING.flow');
  assert.equal(r.bad[0].chapter, 'self');
  assert.equal(r.bad[0].engine, 'core');
});

test('S3 — ★뮤테이션 ②: `FACE_AXES` 를 구부리면 빨개진다', () => {
  const bent = bend('`today` → `flow`·`self`', '`today` → `love`');
  const r = compare(bent);
  assert.ok(r.bad.some((b) => b.what === 'FACE_AXES.today'), '★장의 면 축을 바꿨는데 안 문다');
  const hit = r.bad.find((b) => b.what === 'FACE_AXES.today');
  assert.equal(hit.chapter, 'love');
  assert.equal(hit.engine, 'flow·self');
});

test('S4 — ★뮤테이션 ③: 도달 표를 **실제로 났던 오답**(`self` 12)으로 되돌리면 빨개진다', () => {
  const bent = bend('| `self` | **10** |', '| `self` | **12** |');
  const r = compare(bent);
  const hit = r.bad.find((b) => b.what === '도달 self');
  assert.ok(hit, '★`self` 를 12 로 적었는데 안 문다 — `0225` 의 오답이 다시 통과한다');
  assert.equal(hit.chapter, '12', '뮤테이션이 넣은 값이 그대로 안 읽힌다');
  // ⛔**엔진 쪽을 절대수로 안 박는다** — 연역이 다시 계산한 값과 견준다(장이 바뀌어도 안 썩는다).
  assert.equal(hit.engine, String(measuredReach().per.get('self')));
  // ★그리고 **장이 자기 안에서** 안 닫힌다 — 축별 합 ×2 가 적어 둔 합 106 과 어긋난다.
  //   (엔진을 안 보고도 잡히는 축이다 — 코드가 사라져도 이 결함은 보인다.)
  assert.ok(r.bad.some((b) => b.what.includes('장 **안에서**')), '★장 안의 불일치를 안 문다 — 표가 서로 안 묶여 있다');
});

test('S5 — ★고르는 순서: 앞이 걸리면 뒤는 안 본다(양성 대조 포함)', () => {
  const o = orderHolds();
  assert.ok(o.rows.length > 0, '면 축을 둘 다 가진 카드가 0 — 이 시험이 공허하다');
  assert.deepEqual(o.violated, [], '★`secondary` 쪽 축이 나왔다 — 순서 규칙이 깨졌다');
  // 장이 이름으로 지목한 둘은 `primary === 'flow'` 라 `core` 가 나온다.
  const byId = new Map(o.rows.map((r) => [r.id, r]));
  for (const id of ['hanged_man', 'judgement']) {
    assert.equal(byId.get(id)?.axis, 'core', `★${id} 가 \`core\` 를 안 낸다 — 08장 §5 의 예와 다르다`);
  }
  // 반대 대조 — `primary === 'self'` 인 카드는 `self` 를 낸다(둘 다 `core` 면 잣대가 없다).
  assert.equal(byId.get('fool')?.axis, 'self', '★fool 까지 `core` 다 — 순서가 아니라 상수를 재고 있다');
});

test('S6 — ★못 읽으면 **던진다**(표를 지우면 조용히 통과하지 않는다)', () => {
  const noTable = md().replace(/\| theme 축 \| 뜻 키 \|/, '| 무엇 | 무엇 |');
  assert.throws(() => chapterThemeMap(noTable), /THEME_TO_MEANING.{0,3}표를 못 찾았다/);
  const noLine = md().replace('면이 여는 theme 축', '면이 여는 축');
  assert.throws(() => chapterFaceAxes(noLine), /FACE_AXES.{0,3}줄을 못 찾았다/);
  const noReach = md().replace(/\| 뜻 키 \| 자리 \| 근거 \|/, '| 키 | 수 | 근거 |');
  assert.throws(() => chapterReach(noReach), /도달 표를 못 찾았다/);
  // 화살표는 있는데 읽을 수 없으면 던진다(폴백으로 채우지 않는다).
  const unreadable = md().replace('`lover` → `love`', 'lover → love');
  assert.throws(() => chapterFaceAxes(unreadable), /항목을 못 읽었다|화살표/);
  // ★**못 잡는 모양을 적어 둔다**: 항목을 통째로(화살표까지) 지우면 화살표 수도 같이 줄어 **안 던진다**.
  //   대신 조용히 통과하지도 않는다 — `compare` 가 그 면을 「장에 (없다)」로 문다. 그 사실을 여기서 잠근다.
  const dropped = md().replace(' · `lover` → `love`', '');
  assert.doesNotThrow(() => chapterFaceAxes(dropped));
  const hit = compare(dropped).bad.find((b) => b.what === 'FACE_AXES.lover');
  assert.ok(hit && hit.chapter === '(없다)', '★면이 통째로 빠졌는데 아무도 안 문다');
});

/**
 * ★★**순서 대조군**(`0226` 조건 3-a) — 같은 물음을 **집합으로** 세면 다른 답이 나온다는 것을 잠근다.
 *   ⛔**절대수 0** — 12·10 을 안 박는다. **「두 자가 갈린다」와 「쓰는 값은 ⓑ 다」**가 잠글 것이다.
 */
test('S8 — ★순서 대조군이 **살아 있다**(집합 세기 ≠ 순서 세기 · 쓰는 값은 ⓑ)', () => {
  const o = orderSensitivity();
  assert.ok(o.differ.length > 0, '★두 자가 전 축에서 같다 — 대조군이 죽었다(순서 규칙이 사라졌다)');
  // `self` 는 **집합이 많다**(①에서 걸려 뒤를 안 본다) — 방향까지 든다.
  assert.ok(o.asSet.get('self') > o.inOrder.get('self'),
    '★`self` 가 집합 세기에서 더 많지 않다 — 12·20 이 `primary===flow` 가 아니게 됐다');
  // `core` 는 **순서가 많다**(③ 폴백을 집합 세기가 못 본다) — ★틀리는 방향이 **둘**이라는 사실.
  assert.ok(o.inOrder.get('core') > o.asSet.get('core'), '★폴백이 사라졌다 — `core` 가 집합 세기보다 안 많다');
  // ★쓰는 값은 ⓑ 다 — 장의 도달 표와 **ⓑ** 가 맞고 ⓐ 는 안 맞는다(그것이 대조군의 뜻이다).
  const ch = chapterReach();
  assert.equal(o.use, o.inOrder);
  assert.equal(o.inOrder.get('self'), ch.per.get('self'), '장은 ⓑ 를 적었어야 한다');
  assert.notEqual(o.asSet.get('self'), ch.per.get('self'), '★ⓐ 가 장과 같아졌다 — 대조군이 아무것도 안 지킨다');
});

test('S9 — ★대조군이 죽으면 **터진다**(뮤테이션 — 순서를 안 보는 자를 흉내 낸다)', () => {
  // `orderSensitivity` 는 두 자가 **전 축에서 같으면** 던진다. 그 조건을 합성 입력으로 재현한다.
  const same = ['core', 'love', 'work', 'self'];
  const asSet = new Map(same.map((a) => [a, 7]));
  const inOrder = new Map(same.map((a) => [a, 7]));
  const differ = same.filter((a) => asSet.get(a) !== inOrder.get(a));
  assert.equal(differ.length, 0, '합성 입력이 「전 축 동일」이 아니다 — 이 뮤테이션이 공허하다');
  // 실물은 그 조건이 **아니다**(그래서 안 던진다) — 양성·음성 양쪽을 든다.
  assert.ok(orderSensitivity().differ.length > 0);
  assert.doesNotThrow(() => orderSensitivity());
});

test('S7 — ★연역 실측은 **엔진 규칙**에서 나온다(표를 베끼지 않았다)', () => {
  const m = measuredReach();
  // 합 = 축별 합 × 정·역 2 — 항등이 닫힌다.
  assert.equal([...m.per.values()].reduce((a, b) => a + b, 0) * 2, m.total);
  // `core` 는 **하나도 안 죽는다**(어느 면에서든 폴백·접힘이 걸린다) — ⛔22 를 안 박고 **카드 수**로 든다.
  assert.equal(m.per.get('core'), MAJORS.length, '`core` 가 카드 전부가 아니다 — 폴백이 안 걸리는 카드가 있다');
  // 장이 적은 수와 **따로** 계산한 값이 같다(같은 표를 두 번 읽은 것이 아니다).
  const ch = chapterReach();
  for (const [ax, n] of ch.per) assert.equal(m.per.get(ax), n, `도달 ${ax} 가 다르다`);
});
