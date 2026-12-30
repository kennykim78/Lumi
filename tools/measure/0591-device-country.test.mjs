import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeDeviceCountry, deviceCountryLayer } from './0591-device-country.mjs';

const ROOT = new URL('../../', import.meta.url);

test('0591 reverses exact blocks, rejects unregistered edits and adds no digests', () => {
  for (const [file, row] of Object.entries(deviceCountryLayer.rows)) {
    assert.deepEqual(Object.keys(row), ['reverse']);
    const source = readFileSync(new URL(file, ROOT), 'utf8').replaceAll('\r\n', '\n');
    const old = beforeDeviceCountry(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeDeviceCountry(file, old), old, file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeDeviceCountry(file, edited), edited, file);
    assert.equal(beforeDeviceCountry(file, source + ' '), old + ' ', file);
  }
  assert.equal(beforeDeviceCountry('unrelated', 'untouched'), 'untouched');
});
