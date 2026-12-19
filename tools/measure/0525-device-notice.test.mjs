import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deviceNoticeRows, deviceNoticeHash, beforeDeviceNoticeCopy } from './0525-device-notice.mjs';

test('0525 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(deviceNoticeRows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeDeviceNoticeCopy(file, current);
    assert.equal(deviceNoticeHash(old), row.beforeSha256, file);
    assert.equal(beforeDeviceNoticeCopy(file, old), old);
    assert.throws(() => beforeDeviceNoticeCopy(file, current + ' '), /0525 registered/);
    assert.deepEqual(beforeDeviceNoticeCopy(file, JSON.parse(current)), JSON.parse(old), file);
  }
  assert.equal(beforeDeviceNoticeCopy('engine/board.js', 'untouched'), 'untouched');
});
