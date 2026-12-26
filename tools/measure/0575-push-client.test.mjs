import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeMovePhone } from './0576-move-phone.mjs';
import { pushClientLayer, pushClientHash, beforePushClient } from './0575-push-client.mjs';

const read = file => beforeMovePhone(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0575 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(pushClientLayer.rows)) {
    const source = read(file), old = beforePushClient(file, source);
    assert.equal(pushClientHash(source), after, file);
    assert.equal(pushClientHash(old), before, file);
    assert.equal(beforePushClient(file, old), old, file);
    assert.notEqual(pushClientHash(beforePushClient(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforePushClient(file, edited), edited, file);
    assert.equal(beforePushClient(file, 'unrelated'), 'unrelated', file);
    if (file.endsWith('.json')) {
      assert.equal(JSON.stringify(beforePushClient(file, JSON.parse(source))), JSON.stringify(JSON.parse(old)), file);
    }
  }
  assert.equal(beforePushClient('engine/seed.js', 'untouched'), 'untouched');
});
