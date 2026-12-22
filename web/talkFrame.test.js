import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreTalkState } from './talkFrame.js';

const play = { worry: 'worry', steps: [{ id: 'worry', options: [{ value: 'a' }, { value: 'b' }] }, { id: 'when', options: [{ value: 'x' }] }], tool: { values: [0] } };

test('a later round without a usable worry is dropped, the first one is kept', () => {
  const state = restoreTalkState({ pick: 0, view: 'result', answers: { worry: 'a' }, past: [{ when: 'x' }, { when: 'x' }, { worry: 'b' }] }, play);
  assert.deepEqual(state.past, [{ when: 'x' }, { worry: 'b' }]);
});

test('history is not replayed when the current round lost its worry', () => {
  const state = restoreTalkState({ pick: 0, view: 'result', answers: {}, past: [{ worry: 'a' }] }, play);
  assert.equal(state.past, undefined);
});
