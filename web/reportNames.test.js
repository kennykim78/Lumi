import test from 'node:test';
import assert from 'node:assert/strict';
import { maskSelf, unmaskSelf, nameAnswers } from './reportNames.js';
import { fillTemplate } from '../engine/template.js';
import { resolveParticles } from '../locale/ko/particles.js';

const L = { selfId: 'anon_now-0000', selfLabel: '나', otherLabel: '익명', pronoun: '나' };
const TPL = '{A}이/가 먼저, {B}이/가 다음. {A}은/는';

/** 화면까지의 길 그대로: 가림 → 엔진 치환 → 되돌림 → 조사 해소. */
function shown(a, b, labels = L) {
  const text = fillTemplate(TPL, maskSelf(a, labels, { mine: true }), maskSelf(b, labels));
  return resolveParticles(unmaskSelf(text, labels));
}

test('이름 없는 본인만 「내가」 — 옛 anon id 포함 · id 불변', () => {
  assert.equal(shown({ id: 'anon_now-0000' }, { id: 'p2', nickname: 'SY' }), '내가 먼저, SY가 다음. 나는');
  assert.equal(shown({ id: 'anon_old-9999' }, { id: 'p2', nickname: 'SY' }), '내가 먼저, SY가 다음. 나는');
  assert.equal(maskSelf({ id: 'anon_now-0000' }, L).id, 'anon_now-0000');
});
test('코드가 닉네임으로 준 「나」(내 자리)도 「내가」', () => {
  assert.equal(shown({ id: 'p:1993-05-21:', nickname: '나' }, { id: 'p2', nickname: 'SY' }), '내가 먼저, SY가 다음. 나는');
});
test('상대 닉네임 「나」·「김 나」·「2나」·「J.나」는 「…나가」 그대로', () => {
  for (const name of ['나', '김 나', '2나', 'J.나']) {
    assert.equal(shown({ id: 'anon_now-0000' }, { id: 'p2', nickname: name }), `내가 먼저, ${name}가 다음. 나는`);
    // 내 저장 이름이 그 꼴이어도 바꾸지 않는다.
    if (name !== '나') {
      assert.equal(shown({ id: 'anon_now-0000', nickname: name }, { id: 'p2', nickname: 'SY' }, { ...L, selfLabel: name }),
        `${name}가 먼저, SY가 다음. ${name}는`);
    }
  }
});
test('닉네임 있는 사람은 그대로(같은 객체) · 닉네임 없는 상대는 익명', () => {
  const p = { id: 'x', nickname: 'SY' };
  assert.equal(maskSelf(p, L, { mine: true }), p);
  assert.equal(maskSelf({ id: 'member-12345' }, L).nickname, '익명');
});
test('저장 답: 중첩 문자열의 id 를 바꾸고 원본은 안 고친다 · 주격은 「내가」', () => {
  const answers = { report: { sections: [{ text: 'anon_now-0000은/는 SY와/과' }, { text: 'anon_now-0000이/가' }], score: 71 } };
  const out = nameAnswers(answers, { a: { id: 'anon_now-0000' }, b: { id: 'p2', nickname: 'SY' } }, L);
  assert.equal(out.report.sections[0].text, '나은/는 SY와/과');
  assert.equal(out.report.sections[1].text, '내가');
  assert.equal(out.report.score, 71);
  assert.match(answers.report.sections[0].text, /anon_/);
});
test('저장 답: 코드가 준 「나」가 pair 에 남은 옛 기록 — 상대 이름이 「나」로 끝나지 않을 때만', () => {
  const answers = { report: { header: '나이/가 먼저' } };
  const a = { id: 'p:1993-05-21:', nickname: '나' };
  assert.equal(nameAnswers(answers, { a, b: { id: 'p2', nickname: 'SY' } }, L).report.header, '내가 먼저');
  for (const name of ['나', '김 나']) {
    assert.equal(nameAnswers(answers, { a, b: { id: 'p2', nickname: name } }, L), answers);
  }
  // 내 자리가 「나」가 아니면 손대지 않는다.
  assert.equal(nameAnswers(answers, { a: { id: 'x', nickname: '김 나' }, b: { id: 'p2', nickname: 'SY' } }, L), answers);
});
test('저장 답: 「나」로 끝나는 다른 낱말(유나이/가 · 김 나 아닌 붙은 글자)은 안 바꾼다', () => {
  const pair = { a: { id: 'p:1993-05-21:', nickname: '나' }, b: { id: 'p2', nickname: 'SY' } };
  const header = '유나이/가 먼저, 2나이/가, J.na나이/가 · 나이/가 뒤 · (나이/가) 나이/가';
  assert.equal(nameAnswers({ header }, pair, L).header, '유나이/가 먼저, 2나이/가, J.na나이/가 · 내가 뒤 · (내가) 내가');
});
test('짧은 id 는 건드리지 않는다', () => {
  const answers = { report: { header: 'banana' } };
  assert.equal(nameAnswers(answers, { a: { id: 'a' } }, L), answers);
});
