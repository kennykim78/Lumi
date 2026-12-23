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
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  declaredOf, pathsIn, faceTokens, branchesOf, orderBy, stepRows, frameRows, faceNames,
  instruments, screenFor, screenRows, material, rule8, asksOf, md09, Q_NAMES, BANNED_COUNT_PHRASE,
} from './0234-step-material.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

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

/* ══ `0236` 조건 3 — 걸음 **세 꼴** · 질문 슬롯 정의 ═══════════════════════ */

test('M13 ★★규약 8 의 세 꼴이 **걸음 안 붙은 행을 남김없이** 덮는다(넷째 통 0)', () => {
  const m = material(400);
  const kinds = rule8();
  assert.equal(kinds.length, 3, '규약 8 의 갈래가 셋이 아니다');
  for (const k of kinds) assert.ok(k.slots.length > 0, `${k.mark} 가 슬롯을 안 적었다`);
  const unseated = m.table.filter((r) => !r.seated);
  assert.ok(unseated.length > 0, '걸음이 안 붙은 행이 0 — 이 확인이 공허하다');
  const byMark = kinds.map((k) => unseated.filter((r) => r.rule8 && r.rule8.mark === k.mark).length);
  const noRule = unseated.filter((r) => !r.rule8);
  assert.deepEqual(noRule.map((r) => r.cell), [], '★규약 8 이 안 적은 칸이 있다 — 감독에게 물어라');
  assert.equal(byMark.reduce((a, b) => a + b, 0), unseated.length, '세 꼴의 합이 전체와 다르다');
  // ⓑ 는 **어디서 읽었는지**를 들고 있어야 한다(추정이 아니라 인용).
  for (const r of unseated.filter((x) => x.rule8 && x.rule8.mark === 'ⓑ')) {
    assert.ok(r.rule8.quote, `ⓑ 인데 읽은 문면이 없다 — ${r.cell}`);
    assert.ok(r.rule8.line > 0, 'ⓑ 인데 09장 줄이 없다');
  }
});

test('M14 ★규약 8 을 못 읽으면 **던진다** — 폴백으로 「미기재」로 안 돌아간다', () => {
  const md = md09();
  assert.throws(() => rule8(md.replace(/^8\. ★\*\*걸음은 세 꼴이다\*\*/m, '8. 걸음 이야기')), /규약 8 을 못 찾았다/);
  // 갈래 표시를 하나 지우면 셋이 아니게 되고, 그때도 던진다.
  assert.throws(() => rule8(md.replace('**ⓒ 걸음이 없는 것이 맞는 것**', 'ⓒ 걸음이 없는 것이 맞는 것')),
    /갈래가 셋이 아니다/);
});

test('M15 ★질문 슬롯은 **슬롯 13 · 갈래 행 16** 이고 발주의 17 은 어느 쪽도 아니다', () => {
  const m = material(400);
  const slots = m.rows.flatMap((r) => r.slots).filter((s) => /^\{q/.test(s));
  const branchRows = m.table.filter((r) => /^\{q/.test(r.slot));
  assert.equal(slots.length, 13);
  assert.equal(branchRows.length, 16);
  assert.notEqual(slots.length, 17, '★17 이 슬롯 수로 나온다면 이 셈법이 바뀐 것이다');
  assert.notEqual(branchRows.length, 17, '★17 이 갈래 행으로 나온다면 이 셈법이 바뀐 것이다');
});

test('M16 ★도구 질문 슬롯은 **§1 ② 의 그 도구 줄**에서 묻는 대상을 읽는다(양성·음성)', () => {
  const m = material(400);
  const rowOf = (s) => m.rows.find((r) => r.slots.includes(s));
  for (const [slot, ko] of [['{q_pend}', '펜듈럼'], ['{q_crystal}', '수정구'], ['{q_almanac}', '만세력']]) {
    const ask = asksOf(slot, rowOf(slot), m);
    assert.match(ask.what, new RegExp(ko), `${slot} 이 그 도구를 안 가리킨다`);
    assert.match(ask.from, /§1/, `${slot} 의 출처가 §1 이 아니다`);
  }
  // ⓑ 음성 — 도구가 아닌 질문 슬롯은 **짝을 안 짓는다**(후보만 낸다).
  const q1 = asksOf('{q1}', rowOf('{q1}'), m, ['today', 'board']);
  assert.match(q1.from, /짝은 09장 미기재/, '★짝을 지어 버렸다(규약 8 ⓐ 위반)');
  assert.ok(q1.candidates.length > 1, '후보를 하나로 좁혔다');
  // ★면 칸의 `all` 을 그대로 믿으면 궁합 걸음까지 후보에 든다(첫 판의 결함).
  assert.ok(!q1.candidates.some((c) => /끌림|긴장/.test(c)), '★`all` 을 믿어 궁합 걸음이 후보에 들었다');
});

test('M17 ★★금지어 「질문 슬롯 수」가 **코드가 가진 곳에 0** 이다(`0238` 조건 3-b)', () => {
  /* ★**쓰는 것**과 **금지어라고 이름을 대는 것**은 다르다 — 뒤쪽은 등재이고 세면 안 된다.
   *   ⇒ 같은 줄에 `금지어`/`BANNED` 가 있으면 **언급**으로 보고 뺀다(제외를 세서 찍는다). */
  const roots = [join(ROOT, 'tools'), join(ROOT, '.claude')];
  const files = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e === '.git' || e === 'worktrees') continue; // worktrees = other checkouts, not this tree
      const p = join(d, e);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(mjs|js|md)$/.test(e)) files.push(p);
    }
  };
  for (const r of roots) if (existsSync(r)) walk(r);
  assert.ok(files.length > 100, `훑은 파일이 ${files.length} 뿐이다 — 이 확인이 공허하다`);
  const used = [];
  let mentioned = 0;
  for (const f of files) {
    for (const [i, line] of readFileSync(f, 'utf8').split('\n').entries()) {
      if (!line.includes(BANNED_COUNT_PHRASE)) continue;
      if (/금지어|BANNED_COUNT_PHRASE/.test(line)) { mentioned += 1; continue; }
      used.push(`${f.replace(ROOT, '')}:${i + 1}`);
    }
  }
  assert.deepEqual(used, [], `★금지어를 **쓰고 있다** — 대신 \`${Q_NAMES.slot}\`/\`${Q_NAMES.branch}\` 를 써라`);
  assert.ok(mentioned > 0, '★등재(금지어라고 이름을 대는 줄)가 0 — 금지어가 어디에도 안 적혀 있다');
  // 못 박은 두 이름은 **서로 다르고** 비어 있지 않다.
  assert.notEqual(Q_NAMES.slot, Q_NAMES.branch);
  for (const v of Object.values(Q_NAMES)) assert.ok(v && v.length > 2);
});

test('M12 ★이웃은 **같은 (면, 걸음)** 에 선 다른 슬롯이다 — 걸음 이름을 따로 지으면 갈라진다', () => {
  const m = material(400);
  const si = m.table.find((r) => r.slot === '{signal}' && r.seats[0].step.includes('②'));
  assert.ok(si, '`{signal}` 의 오늘 ② 행이 있어야 한다');
  // ★`{signal}` 의 걸음 이름은 §1 행 이름이어야 `{flow}` 와 **같은 자리**로 묶인다.
  assert.ok(si.neighbors.includes('{flow}'), `이웃에 {flow} 가 없다 — ${si.neighbors.join(',')}`);
  assert.ok(si.neighbors.includes('{daeun}'), '이웃에 {daeun} 이 없다');
});
