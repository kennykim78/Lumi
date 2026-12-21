import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeTodayTalk } from './0539-today-talk.mjs';
import { inspect, loadBaseline, sentences } from '../copy-plain.mjs';
import { plainUiRows, plainUiHash, beforePlainUiCopy } from './0537-plain-ui-copy.mjs';

const read = file => beforeTodayTalk(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8'), { ifCurrent: true });
const at = (root, path) => path.split('.').reduce((value, key) => value?.[key], root);
const holders = text => [...text.matchAll(/\{[^{}]+\}/g)].map(match => match[0]);
const FILE = 'i18n/ko.json';
const KEYS = ['install.body', 'birth.fillAll', 'party.shareText',
  'join.codeHint', 'join.mode.codeHint',
  'today.foldNote', 'share.sheet.privacy'];

test('0537 restores exact prior bytes, preserves other leaves, and rejects unregistered edits', () => {
  assert.deepEqual(Object.keys(plainUiRows), [FILE]);
  const row = plainUiRows[FILE], current = read(FILE);
  assert.doesNotMatch(current, /\r/);
  assert.equal(plainUiHash(current), row.afterSha256);
  assert.deepEqual(row.keys.map(([key]) => key), KEYS);
  const old = beforePlainUiCopy(FILE, current);
  assert.equal(plainUiHash(old), row.beforeSha256);
  assert.equal(beforePlainUiCopy(FILE, old), old);
  assert.throws(() => beforePlainUiCopy(FILE, current + ' '), /0537 registered/);
  const parsed = JSON.parse(current), snapshot = structuredClone(parsed);
  const restored = beforePlainUiCopy(FILE, parsed);
  assert.deepEqual(restored, JSON.parse(old));
  assert.deepEqual(parsed, snapshot, 'input is not mutated');
  assert.deepEqual(beforePlainUiCopy(FILE, restored), restored);
  for (const [path, next, previous] of row.keys) {
    const bad = structuredClone(parsed), parts = path.split('.'), key = parts.pop();
    at(bad, parts.join('.'))[key] = next + ' 변경';
    assert.throws(() => beforePlainUiCopy(FILE, bad), /0537 registered copy/);
    assert.deepEqual(holders(next), holders(previous), path);
  }
  assert.equal(beforePlainUiCopy('i18n/vi.json', 'untouched'), 'untouched');
});

test('0537 uses polite complete sentences up to 45 characters and zero violation ceilings', () => {
  const baseline = loadBaseline(), ko = JSON.parse(read(FILE));
  for (const [path, next] of plainUiRows[FILE].keys) {
    assert.equal(at(ko, path), next, path);
    assert.deepEqual(inspect(next, 'sentence', baseline.lexicon), [], path);
    for (const sentence of sentences(next)) {
      assert.match(sentence, /요[.!?]$/, path);
      assert.ok([...sentence].length <= 45, path);
    }
    assert.doesNotMatch(next, /[A-Za-z·→←]|예:/, path);
    assert.equal(baseline.violations.filter(row => row.file === FILE && row.key === '/' + path.replaceAll('.', '/')).length, 0, path);
  }
  assert.equal(ko.situation.dateHint, '설레는 그 사람에게', 'unused home hint stays unchanged');
  assert.equal(ko.numer.namePrompt, '이름을 넣으면 영혼수·사명수까지 열려요', 'unreachable name editor stays unchanged');
});
