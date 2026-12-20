// Job 171: corrupt localStorage items are dropped at read time (no crash, no blank home).
import test from 'node:test';
import assert from 'node:assert/strict';

function installStorage(map) {
  const data = new Map(Object.entries(map));
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
}

test('saved people: null and non-object items are dropped', async () => {
  installStorage({ 'lumi:people': JSON.stringify([null, 5, 'x', { id: 'p1', name: 'A', birth: '1990-01-01' }]) });
  const sp = await import('./savedPeople.js');
  const list = sp.listPeople();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'p1');
});

test('history: null and non-object items are dropped', async () => {
  installStorage({ 'lumi:history': JSON.stringify([null, 7, { roomId: 'r1' }]) });
  const h = await import('./history.js');
  const fn = h.listHistory || h.getHistory || h.readHistory;
  assert.equal(typeof fn, 'function');
  const rows = fn();
  assert.ok(rows.every((r) => r && typeof r === 'object'));
});

test('self birth: garbage and out-of-range years read as none', async () => {
  const id = await import('./identity.js');
  for (const [raw, want] of [['garbage', null], ['2999-01-01', null], ['1899-12-31', null], ['1996-04-12', '1996-04-12']]) {
    installStorage({ 'lumi:selfBirth': raw });
    assert.equal(id.getSelfBirth(), want, raw);
  }
});
