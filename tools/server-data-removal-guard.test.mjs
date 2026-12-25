import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { assertThrowawayTarget } from './server-data-removal-guard.mjs';

const tmpRoot = join(tmpdir(), 'lumi-srvdata-db-abc123');
const ok = { host: '127.0.0.1', port: 3307, db: 'lumi_hsrv', tmpRoot, datadir: join(tmpRoot, 'mdb') + '\\' };

test('the throwaway target is accepted', () => {
  assert.doesNotThrow(() => assertThrowawayTarget(ok));
  assert.doesNotThrow(() => assertThrowawayTarget({ ...ok, db: 'lumi_hsrv_fresh', datadir: undefined }));
});

test('anything else is refused', () => {
  for (const change of [
    { host: 'localhost' },
    { host: 'db.example.com' },
    { port: 3306 },
    { db: 'lumi' },
    { datadir: join(tmpdir(), 'other', 'mdb') },
    { datadir: tmpRoot + '-evil' },
    { datadir: '' },
    { tmpRoot: join(tmpdir(), 'other'), datadir: join(tmpdir(), 'other', 'mdb') },
  ]) {
    assert.throws(() => assertThrowawayTarget({ ...ok, ...change }), /refused/, JSON.stringify(change));
  }
});
