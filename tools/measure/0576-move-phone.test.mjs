import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { movePhoneLayer, movePhoneHash, beforeMovePhone } from './0576-move-phone.mjs';
import { beforeChatShare } from './0577-chat-share.mjs';

// Newer layers come off first.
const read = file => beforeChatShare(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0576 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(movePhoneLayer.rows)) {
    const source = read(file), old = beforeMovePhone(file, source);
    assert.equal(movePhoneHash(source), after, file);
    assert.equal(movePhoneHash(old), before, file);
    assert.equal(beforeMovePhone(file, old), old, file);
    assert.notEqual(movePhoneHash(beforeMovePhone(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeMovePhone(file, edited), edited, file);
    assert.equal(beforeMovePhone(file, 'unrelated'), 'unrelated', file);
    if (file.endsWith('.json')) {
      assert.equal(JSON.stringify(beforeMovePhone(file, JSON.parse(source))), JSON.stringify(JSON.parse(old)), file);
    }
  }
  assert.equal(beforeMovePhone('engine/seed.js', 'untouched'), 'untouched');
});
