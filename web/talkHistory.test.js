/**
 * "Read again with another worry" history: a long history is shortened without losing the first round,
 * which the conversation shows as the original question and answer turns.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { restoreTalkState } from './talkFrame.js';

const play = {
  worry: 'worry', // a later round exists only after a worry was chosen
  steps: [{ id: 'worry', kind: 'choice', options: Array.from({ length: 12 }, (_, i) => ({ value: `w${i}` })) }],
  tool: { values: ['a'] },
};

test('the first round survives any number of later rounds', () => {
  const past = Array.from({ length: 10 }, (_, i) => ({ worry: `w${i}` }));
  const state = restoreTalkState({ pick: 'a', at: 1, view: 'result', answers: { worry: 'w10' }, past }, play);
  assert.deepEqual(state.past.map((row) => row.worry), ['w0', 'w5', 'w6', 'w7', 'w8', 'w9']);
});

test('a short history is kept whole', () => {
  const past = Array.from({ length: 6 }, (_, i) => ({ worry: `w${i}` }));
  assert.deepEqual(restoreTalkState({ pick: 'a', answers: { worry: 'w6' }, past }, play).past, past);
});
