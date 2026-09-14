/**
 * `0234` 조건 1 의 자 잠금 — ★**뮤테이션 대조**(CLAUDE.md 「문자열을 구조로 해석하는 코드」 규율 1).
 *
 * 이 자는 **09장 문면을 구조로 읽는다**(표 칸 · 괄호 목록 · 백틱 경로). 그 부류는
 * **문법적으로 성공하고 의미적으로 틀린다** ⇒ 고치기 전에 **잡는 것을 보이고** 고친 뒤 0 을 보인다.
 *
 * ★잠그는 것은 **값이 아니라 성질**이다(절대수는 입력에서 끌어온다 · `0226` 4-a 규율).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  declaredOf, pathsIn, faceTokens, branchesOf, orderBy, stepRows, frameRows, faceNames,
  instruments, screenFor, screenRows, material,
} from './0234-step-material.mjs';

const FRAMES = frameRows();
const NAMES = faceNames(FRAMES);
const INST = instruments();
const ROWS = stepRows();
const cell = (key) => ROWS.find((r) => r.slots.join('') === key) || assert.fail(`칸 \`${key}\` 이 없다`);

/** 최소 어휘 — 값 이름만 필요한 시험에는 코퍼스를 안 돌린다(자가 느려지면 안 돈다). */
const V = {
  favor: ['good', 'smooth', 'neutral', 'caution', 'hard'],
  strength: ['balanced', 'strong', 'uncertain', 'weak'],
  agree: ['align', 'cross', 'open'],
  branch: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  daeunFavor: ['good', 'smooth', 'neutral', 'caution', 'hard'],
  daeunReason: ['gender-unknown', 'hour-unknown', 'before-first'],
  relation: ['good', 'smooth', 'neutral', 'caution', 'hard'],
  position: ['now', 'motion', 'next', 'aToB', 'bToA'],
};
const CTX = { vocab: V, inst: INST, frames: FRAMES, names: NAMES };

test('M1 ★칸마다 선언 N 과 같은 수를 낸다 — 열일곱 칸 전수(절대수는 09장에서 끌어온다)', () => {
  let sum = 0;
  for (const r of ROWS) {
    const got = branchesOf(r, CTX).length;
    assert.equal(got, r.declared, `\`${r.slots.join('')}\` — 선언 ${r.declared} ≠ ${got}`);
    sum += r.declared;
  }
  assert.equal(sum, ROWS.reduce((a, r) => a + r.declared, 0));
});

test('M2 ★선언 N 을 하나 흔들면 그 칸이 **던진다**(조용히 안 넘어간다)', () => {
  for (const key of ['{signal0}', '{flow}', '{revealed}', '{final}', '{daeun}']) {
    const r = { ...cell(key) };
    r.declared += 1;                                   // ⛔장은 안 고친다 — 사본의 선언만 흔든다
    /* ★어느 자리에서 우는지는 칸마다 다르다(`{final}` 은 **검산**이 먼저 문다) —
     *   잠그는 것은 「**어떤 말로** 우나」가 아니라 「**운다**」이다. */
    assert.throws(() => branchesOf(r, CTX), /갈래가 선언|검산 실패/, `\`${key}\` 가 안 울었다`);
  }
});

test('M3 ★`{final}` 의 구조적 불가는 「언제나」 **앞**만 읽는다 — 뒤의 네 쌍은 살아남는다', () => {
  const r = cell('{final}');
  const got = branchesOf(r, CTX).map((b) => b.name);
  assert.equal(got.length, r.declared);
  assert.ok(!got.includes('align × neutral'), '구조적 불가를 뺐어야 한다');
  assert.ok(!got.includes('cross × neutral'), '구조적 불가를 뺐어야 한다');
  // ★비고 뒤쪽의 「표본에만 없던 넷」은 **선언에 남는 갈래**다 — 빼면 안 된다.
  for (const keep of ['align × caution', 'align × hard', 'cross × good', 'cross × smooth']) {
    assert.ok(got.includes(keep), `${keep} 는 남아야 한다`);
  }
  // 뮤테이션: 「언제나」를 지우면 **던진다**(폴백으로 0 개를 빼지 않는다).
  assert.throws(() => branchesOf({ ...r, note: r.note.replace('언제나', '늘') }, CTX), /언제나/);
});

test('M4 ★꼬리 `.*` 는 글롭이라 떼고 본다 — 안 떼면 `{pillar_*}` 의 걸음이 사라진다', () => {
  assert.deepEqual(pathsIn('`calendar.pillars.*`'), ['calendar.pillars']);
  assert.deepEqual(pathsIn('`today.favor.band` + `judgment.strength.band`'),
    ['today.favor.band', 'judgment.strength.band']);
  // ★경로가 아닌 백틱은 버린다(`plan.instrument{id, why}` · `{signal0}`).
  assert.deepEqual(pathsIn('§3 로테이션 결과 `plan.instrument{id, why}`'), []);
  assert.deepEqual(pathsIn('없음(`{signal0}` = 화면 소유)'), []);
});

test('M5 ★`= **N**` 은 **마지막** 것이 총계다(꼬리말에 안 속는다 · `0222` 실측)', () => {
  assert.equal(declaredOf('`agree` 3 × `favor` 5 = 15 **− 구조적 불가 2** = **13**'), 13);
  assert.equal(declaredOf('… 합 **47**(…) × 슬롯 2 = **94**'), 94);
  assert.throws(() => declaredOf('꼬리만 **94** 있고 등호가 없다'), /선언 수를 못 읽었다/);
});

test('M6 ★`all` 은 면 셋의 **이름**이지 수가 아니다(§2-a 규약 3)', () => {
  assert.deepEqual(faceTokens('all'), ['today', 'couple', 'board']);
  assert.deepEqual(faceTokens('today · couple(상대 보기)'), ['today', 'couple']);
  assert.throws(() => faceTokens('리포트'), /면을 못 읽었다/);
});

test('M7 ★값 차례는 엔진이 정한다 — 집합이 다르면 **던진다**(조용히 안 맞춘다)', () => {
  const canon = ['good', 'smooth', 'neutral', 'caution', 'hard'];
  assert.deepEqual(orderBy(['hard', 'good', 'neutral'], canon, 'x'), ['good', 'neutral', 'hard']);
  assert.throws(() => orderBy(['good', '★없는밴드'], canon, 'x'), /집합이 다르다/);
});

test('M8 ★갈래 0 인 슬롯은 표에 **행이 없다**(자리값은 문구가 아니다 · §2-a 규약 6)', () => {
  const p = cell('{p1}{p2}{p3}{p4}{p5}');
  assert.equal(p.declared, 0);
  assert.equal(branchesOf(p, CTX).length, 0);
});

test('M9 ★모르는 칸이 오면 **던진다** — 폴백으로 빈 목록을 내지 않는다', () => {
  assert.throws(() => branchesOf({ slots: ['{새슬롯}'], axis: '= **3**', declared: 3, source: '', note: '' }, CTX),
    /펴는 법을 모르는 칸/);
});

test('M10 ★§2-b 는 「슬롯 있나 ✅」인 행만 화면이다 — ⛔없는 화면을 지어내지 않는다', () => {
  const screens = screenRows();
  assert.ok(screenFor('today', screens).includes('오늘'));
  assert.ok(screenFor('couple', screens).includes('궁합'));
  // ⛔`✅` 가 아닌 행(리포트·시간대·수비학)은 화면 이름이 되면 안 된다.
  const picked = ['today', 'couple', 'board'].map((f) => screenFor(f, screens)).join(' ');
  assert.ok(!picked.includes('시간대'), '⛔슬롯 없는 화면을 집었다');
  assert.ok(!picked.includes('수비학'), '⛔슬롯 없는 화면을 집었다');
});

test('M11 ★걸음은 규칙으로 붙고, 안 붙은 자리는 **미기재로 남는다**(⛔추정 금지)', () => {
  const m = material(400);
  assert.equal(m.table.length, ROWS.reduce((a, r) => a + r.declared, 0));
  const seatOf = (slot, face) => (m.table.find((r) => r.slot === slot && r.seats.some((s) => s.face === face)) || {})
    .seats.find((s) => s.face === face);
  // R1 — §1 이 이름을 글자로 적은 자리는 **그 걸음**이다.
  assert.match(seatOf('{signal0}', 'today').step, /①/);
  assert.equal(seatOf('{signal0}', 'today').how, 'R1 이름');
  assert.match(seatOf('{understand}', 'couple').step, /이해/);
  // R2 — 경로가 덮는 자리.
  assert.match(seatOf('{position}', 'today').step, /③/);
  assert.match(seatOf('{pillar_y}', 'today').step, /②/);
  // 미기재 — ⛔채우지 않았다.
  assert.equal(seatOf('{score}', 'couple').step, null);
  assert.equal(seatOf('{q1}', 'today').step, null);
});

test('M12 ★이웃은 **같은 (면, 걸음)** 에 선 다른 슬롯이다 — 걸음 이름을 따로 지으면 갈라진다', () => {
  const m = material(400);
  const si = m.table.find((r) => r.slot === '{signal}' && r.seats[0].step.includes('②'));
  assert.ok(si, '`{signal}` 의 오늘 ② 행이 있어야 한다');
  // ★`{signal}` 의 걸음 이름은 §1 행 이름이어야 `{flow}` 와 **같은 자리**로 묶인다.
  assert.ok(si.neighbors.includes('{flow}'), `이웃에 {flow} 가 없다 — ${si.neighbors.join(',')}`);
  assert.ok(si.neighbors.includes('{daeun}'), '이웃에 {daeun} 이 없다');
});
