import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boardLensTexts, standsNotText } from './screens/v2-board-lenses.js';
import { roleOf } from './v2BoardKeys.js';
import { strictKeys } from '../tools/_strict-keys.mjs';
const read = name => JSON.parse(readFileSync(new URL('../content/ko/_v2/' + name + '.json', import.meta.url), 'utf8'));
const step = read('step');
const rawBoard = read('board');
const board = strictKeys(rawBoard, Object.keys(rawBoard), 'v2BoardRoleUnavailable.board');
const favor = value => value === null ? null : { value, band: 'good' };
const pair = (a, b, leapUnknownOf = []) => ({ i: 0, j: 1, leapUnknownOf, relation: {
  directional: { aToB: favor(a), bToA: favor(b) },
  current: { a: favor(1), b: favor(1) }, natal: { aToB: { count: 1 }, bToA: { count: 1 } },
} });
test('W2 역할: 실제 차이 0만 동점; 판정 불가와 윤달 사유 구분', () => {
  for (const [a, b, leap, reason] of [
    [1, 1, [], 'zeroDifference'], [null, 1, [], 'unavailable'],
    [1, 1, [0], 'zeroDifference'], [1, null, [], 'unavailable'], [null, null, [], 'unavailable'],
    [null, 1, [0], 'leapUnknown'], [1, null, [1], 'unavailable'],
  ]) {
    const p = pair(a, b, leap);
    assert.equal(roleOf(p).value, a === null || b === null ? null : 0);
    const row = boardLensTexts(step, [p], board).find(r => r.lens === 'role');
    assert.equal(row.standsNot, reason, JSON.stringify([a, b, leap]));
    assert.equal(standsNotText(row, board), board[{zeroDifference:'board.roleEven', leapUnknown:'board.roleLeapUnknown', unavailable:'board.roleUnavailable'}[reason]]);
    for (const key of ['body', 'band', 'signal', 'interp']) assert.equal(row[key], null);
  }
  for (const [a,b,role] of [[2,1,'give'],[1,2,'receive']]) {
    const row = boardLensTexts(step, [pair(a,b)], board).find(r => r.lens === 'role');
    assert.equal(row.role, role); assert.equal(row.standsNot, null);
  }
  assert.equal(boardLensTexts(step, [], board).find(r=>r.lens==='role').standsNot, 'noPairWithMe');
});
test('W2 판정 불가 안내: 누락된 팩 키는 실패하고 알 수 없는 상태는 문구를 만들지 않는다', () => {
  assert.equal(typeof board['board.roleUnavailable'], 'string');
  assert.throws(() => standsNotText({standsNot:'unavailable'}, {}), /pack key missing/);
  assert.equal(standsNotText({standsNot:'noPairWithMe'}, board), null);
});
