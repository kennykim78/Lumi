import test from 'node:test';
import assert from 'node:assert/strict';
import { named, nameAnswers } from './reportNames.js';

const L = { selfId: 'anon_now-0000', selfLabel: '나', otherLabel: '익명' };

test('닉네임 있는 사람은 그대로(같은 객체)', () => {
  const p = { id: 'x', nickname: 'SY' };
  assert.equal(named(p, L), p);
});
test('닉네임 없는 self = 내 표시명 · id 불변 · 옛 anon id 도 self', () => {
  assert.deepEqual(named({ id: 'anon_now-0000' }, L), { id: 'anon_now-0000', nickname: '나' });
  assert.equal(named({ id: 'anon_old-9999' }, L).nickname, '나');
  assert.equal(named({ id: 'member-12345' }, L).nickname, '익명');
});
test('저장 답: 중첩 문자열의 id 를 바꾸고 원본은 안 고친다', () => {
  const answers = { report: { sections: [{ text: 'anon_now-0000은/는 SY와/과' }], score: 71 } };
  const out = nameAnswers(answers, { a: { id: 'anon_now-0000' }, b: { id: 'p2', nickname: 'SY' } }, L);
  assert.equal(out.report.sections[0].text, '나은/는 SY와/과');
  assert.equal(out.report.score, 71);
  assert.match(answers.report.sections[0].text, /anon_/);
});
test('짧은 id 는 건드리지 않는다', () => {
  const answers = { report: { header: 'banana' } };
  assert.equal(nameAnswers(answers, { a: { id: 'a' } }, L), answers);
});
