/**
 * `output-hygiene` 테스트 — ★**원래 결함을 첫 케이스로**(지시 0052 조건 3ⓒ).
 * 실물: `qa-gate` 요약이 `구현됨 undefined` 를 여러 회차 동안 찍고 있었다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scan, stripQuoted, LEAK_TOKENS, EMPTY_SHAPES } from './output-hygiene.mjs';

test('H1 ★원래 결함 — `구현됨 undefined` 를 잡는다(첫 테스트 케이스)', () => {
  const real = '[PASS] ✓ comp coverage   아트보드 71 · 구현됨 undefined · 미이식 22 · 합 71/71';
  const r = scan(real, 'qa-gate');
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0].kind, '누출');
  assert.equal(r.findings[0].token, 'undefined');
  assert.equal(r.findings[0].line, 1);
  // 고친 뒤 모양은 통과한다 — 「항상 1을 내는 검사」가 아니다.
  const fixed = '[PASS] ✓ comp coverage   아트보드 71 · 구현됨 32(미러 32 · **선언 0**) · 미이식 22';
  assert.equal(scan(fixed).findings.length, 0);
});

test('H2 ★인용과 출력값을 백틱이 가른다 — 임계를 낮추지 않고 대상을 좁혔다', () => {
  // `value-slots` 가 이 결함을 **인용**한다 — 백틱 안이라 결함이 아니다.
  const quoted = '게이트 줄은 옛 키를 그대로 읽어 `구현됨 undefined` 를 찍고 있다';
  const r = scan(quoted);
  assert.equal(r.findings.length, 0, '인용을 결함으로 세면 등재 문서가 매번 빨개진다');
  assert.equal(r.stripped, 1, '지운 인라인 코드 개수를 센다 — 제외는 세고 적는다');
  // 백틱 밖으로 꺼내면 다시 잡힌다(고착 아님).
  assert.equal(scan(quoted.replace(/`/g, '')).findings.length, 1);
});

test('H3 누출 토큰 전수 · 낱말 경계 — `nullable` 은 아니다', () => {
  assert.deepEqual([...LEAK_TOKENS], ['undefined', 'NaN', '[object Object]', 'Infinity', 'null']);
  for (const t of LEAK_TOKENS) {
    assert.equal(scan(`값 ${t} 끝`).findings.length, 1, `${t} 를 못 잡는다`);
  }
  // 붙은 낱말은 오탐이다.
  assert.equal(scan('nullable 필드 · undefinedLike · NaNo').findings.length, 0);
});

test('H4 빈 값은 **정해진 모양**만 본다 — 자유형은 못 본다(범위 선언)', () => {
  assert.equal(EMPTY_SHAPES.length, 3);
  assert.equal(scan('요약 ****  끝').findings.filter((f) => f.kind === '빈 값').length, 1);
  assert.equal(scan('요약 · · 끝').findings.filter((f) => f.kind === '빈 값').length, 1);
  assert.equal(scan('요약 () 끝').findings.filter((f) => f.kind === '빈 값').length, 1);
  // ★오탐으로 확인된 형태는 **넣지 않았다** — 임계를 낮추는 대신 목록에서 뺐다.
  assert.equal(scan('노출 문자열 t() 경유 · counts() 가 센다').findings.length, 0, '함수 표기는 빈 괄호가 아니다');
  assert.equal(scan('안 보는 축(이미 적은 것):').findings.length, 0, '소제목의 콜론은 빈 값이 아니다');
  // 그리고 **못 보는 것**을 적어 둔다 — 라벨만 있고 수가 없는 줄은 통과한다(원리적 한계).
  assert.equal(scan('미이식  · 미구현 15').findings.length, 0);
});

test('H5 stripQuoted — 지운 개수를 돌려준다', () => {
  const { out, stripped } = stripQuoted('a `x` b `y` c');
  assert.equal(stripped, 2);
  assert.ok(!out.includes('x') && !out.includes('y'));
});

test('H6 줄 번호와 원문을 같이 준다 — 수만 주면 다시 찾아야 한다', () => {
  const r = scan(['첫 줄', '둘째 undefined 줄', '셋째'].join('\n'), 'src');
  assert.equal(r.lines, 3);
  assert.equal(r.findings[0].line, 2);
  assert.equal(r.findings[0].source, 'src');
  assert.match(r.findings[0].text, /둘째/);
});
