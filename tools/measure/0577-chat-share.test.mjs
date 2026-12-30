import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chatShareLayer, chatShareHash, beforeChatShare } from './0577-chat-share.mjs';
import { beforeCiStatic } from './0583-ci-static.mjs';
import { beforeLongNames } from './0585-long-names.mjs';
import { beforeEmptyCells } from './0590-empty-cells.mjs';
import { beforeKoGate } from './0599-ko-gate.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

test('0577 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(chatShareLayer.rows)) {
    const source = beforeCiStatic(file, beforeLongNames(file, beforeEmptyCells(file, beforeKoGate(file, read(file))))), old = beforeChatShare(file, source);
    assert.equal(chatShareHash(source), after, file);
    assert.equal(chatShareHash(old), before, file);
    assert.equal(beforeChatShare(file, old), old, file);
    assert.notEqual(chatShareHash(beforeChatShare(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeChatShare(file, edited), edited, file);
    assert.equal(beforeChatShare(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeChatShare('engine/seed.js', 'untouched'), 'untouched');
});
