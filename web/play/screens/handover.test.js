/* Observes: the ending receiveText picks for a name, with the two sentences of parts.json.
 * Does not observe: how a reader says a foreign name; Latin words are guessed from their last letters. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { receiveText } from './handover.js';
import { lobbyText } from './lobby.js';

const parts = JSON.parse(readFileSync(new URL('../../../content/ko/_play/parts.json', import.meta.url), 'utf8'));

test('the ending of "I am {name}" follows how the name is read aloud', () => {
  const t = lobbyText(parts);
  const consonant = ['지훈', '지훈 ', '하린!', '이름 없는 친구 1', '친구 3', '친구 10', 'Kim', 'Kim😀', 'Jack', 'Bob', 'Young', 'TOM', '지훈'.normalize('NFD')];
  const vowel = ['지우', '지우 ', '친구 2', '친구 4', '친구 5', '친구 9', 'Amy', 'Mike', 'Peter', 'JK', '😀', ''];
  for (const name of consonant) assert.equal(receiveText(t, name), `제가 ${name.trim()}이에요`, name);
  for (const name of vowel) assert.equal(receiveText(t, name), `제가 ${name.trim()}예요`, name);
});
