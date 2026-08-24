/**
 * **문법 인구조사 뮤테이션 잠금**(2026-08-22 · 지시 `0078` 조건 2ⓓ).
 *
 * ★**이 도구 자신이 「문자열을 구조로 해석하는 코드」다**(`CLAUDE.md` 규율) — 정규식으로
 *   정규식을 찾는다. 그래서 **조용한 오답**이 나오기 가장 쉬운 부류이고, 뮤테이션이 필수다.
 *
 * ★**두 방향 다 잠근다**: ① 좁은 문법을 **잡는가** ② 넓은 문법을 **안 잡는가**(오탐 0).
 *   한쪽만 잠그면 「전부 통과」와 「전부 잡음」이 구별되지 않는다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bites, classifyRegex, literalRegexes, census, ID_KINDS,
  CONFIRMED_FALSE_POSITIVES, INTENTIONAL_NARROW, IDENTITY_PAIRS, covers,
} from './narrow-grammar.mjs';
import { ARTBOARD_ID_BODY } from './comp-mirror-diff.mjs';

test('W1 ★원래 결함 — 좁은 아트보드 문법을 잡는다(두 판 다)', () => {
  // 첫 번째 좁음(`8c2`) 과 두 번째 좁음(`5b-2`) 을 각각 재현한다.
  const first = classifyRegex('<span id="(\\d+[a-z])"', '');
  assert.ok(first, '`\\d+[a-z]` 는 `8c2`·`5b-2` 를 못 문다 — 잡혀야 한다');
  const missed1 = first.find((h) => h.kind === 'artboard').missed.map((m) => m.v);
  assert.deepEqual(missed1.sort(), ['14c-2', '5b-2', '8c2']);

  const second = classifyRegex('<span id="(\\d+[a-z]\\d*)"', '');
  assert.ok(second, '`\\d+[a-z]\\d*` 는 하이픈 파생을 못 문다 — 잡혀야 한다');
  const missed2 = second.find((h) => h.kind === 'artboard').missed.map((m) => m.v);
  assert.deepEqual(missed2.sort(), ['14c-2', '5b-2'], '`8c2` 는 이 판본이 물으므로 빠져야 한다');
});

test('W2 ★반대 방향 — 현행(넓힌) 문법은 안 잡힌다(오탐 0)', () => {
  assert.equal(classifyRegex(`<span id="(${ARTBOARD_ID_BODY})"`, ''), null,
    '정본 문법이 잡히면 이 도구는 「전부 잡음」이라 아무것도 안 말한다');
});

test('W3 ★맥락을 요구하는 문법도 잰다 — 맨 표본만 대면 통째로 놓친다', () => {
  /* 실측: `request-probe` 의 `/id="(…)"/` 는 `id="` 를 요구해서 **첫 판 인구조사가 놓쳤다.**
   *   ★재려는 대상보다 잣대가 좁았다 — 이 도구가 고치려는 바로 그 병을 이 도구가 갖고 있었다. */
  assert.equal(bites('id="(\\d+[a-z]\\d*)"', '', '3d'), true, '맥락으로 감싸야 물린다');
  assert.equal(bites('id="(\\d+[a-z]\\d*)"', '', '5b-2'), false, '하이픈 파생은 못 문다');
  const hit = classifyRegex('id="(\\d+[a-z]\\d*)"', '');
  assert.ok(hit && hit.some((h) => h.kind === 'artboard'), '맥락 요구 문법도 목록에 올라야 한다');
});

test('W4 ★부분 매치를 「물었다」로 치지 않는다', () => {
  // `\d+[a-z]\d*` 자체는 `5b-2` 안의 `5b` 를 문다 — 그것을 성공으로 세면 결함이 숨는다.
  assert.equal(bites('(\\d+[a-z]\\d*)', '', '5b-2'), false,
    '부분만 문 것을 통과시키면 정확히 그 결함을 못 본다');
  assert.equal(bites(`(${ARTBOARD_ID_BODY})`, '', '5b-2'), true);
});

test('W5 ★추출기가 주석 속 정규식을 코드로 세지 않는다', () => {
  const src = [
    '// 설명: /<span id="(\\d+[a-z])"/ 가 좁았다',
    ' * 옛 문법 /\\d+[a-z]/ 를 쓰지 마라',
    'const re = /<span id="(\\d+[a-z])"/;',
  ].join('\n');
  const { out } = literalRegexes(src);
  assert.equal(out.length, 1, `주석 두 줄이 코드로 세어졌다(${out.length}건) — 목록이 부풀면 신호가 묻힌다`);
  assert.equal(out[0].line, 3);
});

test('W6 ★표본은 실물이다 — 등재된 까다로운 표본이 실제로 도착한 것인가', () => {
  const art = ID_KINDS.find((k) => k.id === 'artboard');
  const vals = art.hard.map((h) => h.v);
  // 이 셋은 전부 **실제로 온 것**이다(8c2 · 5b-2 · 14c-2). 상상한 형태를 넣으면 목록이 거짓이 된다.
  assert.deepEqual(vals.sort(), ['14c-2', '5b-2', '8c2']);
  for (const k of ID_KINDS) {
    assert.ok(k.easy.length && k.hard.length, `${k.id}: 표본이 한쪽만 있으면 판정이 성립 안 한다`);
    for (const h of k.hard) assert.ok(h.why && h.why.length > 4, `${k.id}/${h.v}: 사유가 없다`);
  }
});

test('W7 ★면제는 세고 적는다 — 오탐·의도적 좁음이 사유를 갖는다', () => {
  for (const f of [...CONFIRMED_FALSE_POSITIVES, ...INTENTIONAL_NARROW]) {
    assert.match(f.file, /^[\w./-]+$/, `면제 항목에 파일이 없다: ${JSON.stringify(f)}`);
    assert.ok(f.has && f.has.length > 3, `${f.file}: 문법 조각이 없다 — 파일만으로는 자리를 못 짚는다`);
    assert.ok(f.why && f.why.length > 10, `${f.file}: 사유가 없다 — 사유 없는 면제는 은폐다`);
  }
  // 두 목록은 겹치지 않는다 — 겹치면 어느 쪽으로 세는지 모르게 된다.
  const a = new Set(CONFIRMED_FALSE_POSITIVES.map((f) => `${f.file}|${f.has}`));
  for (const f of INTENTIONAL_NARROW) {
    assert.equal(a.has(`${f.file}|${f.has}`), false, `${f.file} 가 양쪽에 있다`);
  }
});

test('W7b ★★면제를 **줄 번호로** 못 박지 않는다 — 줄이 밀리면 조용히 빗나간다', () => {
  /* 실사고(2026-08-23): 같은 회차에 `qa-gate.mjs` 위쪽에 줄을 더하자 면제 `:784` 가 **795 로 밀려**
   *   ① 그 자리가 **새 좁음**으로 잡히고 ② 옛 면제는 **미아**가 됐다.
   *   ★**줄 번호는 그 파일이 소유한 것을 우리가 베낀 값**이다 — 정본이 움직이면 거짓이 된다.
   *   ⇒ 파일 + 문법 본문 조각으로 못 박는다. 이 성질을 기계가 들게 한다. */
  for (const f of [...CONFIRMED_FALSE_POSITIVES, ...INTENTIONAL_NARROW]) {
    assert.equal(/:\d+$/.test(f.file), false, `${f.file}: 줄 번호를 키로 쓰면 편집 한 번에 빗나간다`);
  }
  // 매칭이 줄 위치와 무관한지 — 같은 행을 줄만 바꿔 대 봐도 덮여야 한다.
  const e = CONFIRMED_FALSE_POSITIVES[0];
  assert.equal(covers(e, { file: e.file, line: 1, body: `x${e.has}y` }), true);
  assert.equal(covers(e, { file: e.file, line: 9999, body: `x${e.has}y` }), true, '줄이 달라도 덮어야 한다');
  assert.equal(covers(e, { file: 'other.mjs', line: 1, body: e.has }), false, '다른 파일까지 덮으면 안 된다');
});

test('W8 ★★전수 — 면제를 뺀 **진짜 좁음이 0** 이다(절대수로 찍는다)', () => {
  const { rows, files, regexes } = census();
  assert.ok(files > 100 && regexes > 100, `표본이 너무 작다(파일 ${files} · 정규식 ${regexes})`);
  const exempt = [...CONFIRMED_FALSE_POSITIVES, ...INTENTIONAL_NARROW];
  const real = rows.filter((r) => !exempt.some((e) => covers(e, r)));
  assert.deepEqual(real.map((r) => `${r.file}:${r.line}`), [],
    '면제에 없는 좁은 문법이 새로 생겼다 — 넓히거나, 사유를 붙여 등재해라');
  // ★면제 목록이 **실재하는 자리**를 가리키는지도 본다 — 안 걸리면 이미 고쳐진 것이니 등재를 지운다.
  //   ⚠️ 앞 판은 이걸 **줄 번호**로 봐서, 위쪽에 줄만 더해도 미아가 됐다(`W7b` 가 그 성질을 잠근다).
  for (const e of exempt) {
    assert.ok(rows.some((r) => covers(e, r)),
      `면제 ${e.file}(${e.has}) 가 더는 걸리지 않는다 — 이미 고쳐졌으면 등재를 지워라`);
  }
});

test('W9 ★항등 짝이 등재돼 있다 — 문법을 넓힐 때 대조 축을 같이 둔다(조건 2ⓑ)', () => {
  assert.ok(IDENTITY_PAIRS.length >= 2);
  for (const p of IDENTITY_PAIRS) {
    assert.ok(p.grammar && p.pair && p.note, `짝 등재가 비어 있다: ${JSON.stringify(p)}`);
    assert.equal(p.has, true, `${p.grammar}: 짝이 없는 문법은 다음에 또 조용하다`);
  }
});
