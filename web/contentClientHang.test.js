/** A content fetch that never answers must end as a failed load (null), so the screen can offer a retry. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPack } from './contentClient.js';

test('a stalled pack and manifest give null after 18s, and the next call fetches again', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const realFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = realFetch; });
  let packCalls = 0;
  let stall = true;
  const never = (signal) => new Promise((_, reject) => {
    signal?.addEventListener('abort', () => reject(new Error('aborted')));
  });
  globalThis.fetch = async (url, init) => {
    const manifest = String(url).includes('_versions');
    if (!manifest) packCalls++;
    if (!stall) return { ok: true, json: async () => (manifest ? {} : { fine: true }) };
    // The manifest never answers; the pack sends headers and then stalls on the body.
    if (manifest) return never(init.signal);
    return { ok: true, json: () => never(init.signal) };
  };

  let result = 'pending';
  loadPack('xx', 'scenario').then((v) => { result = v; });
  for (let i = 0; i < 3 && result === 'pending'; i++) {
    for (let n = 0; n < 20; n++) await null;
    t.mock.timers.tick(18000);
    await new Promise((r) => setImmediate(r));
  }
  assert.equal(result, null);

  stall = false;
  assert.deepEqual(await loadPack('xx', 'scenario'), { fine: true });
  assert.equal(packCalls, 2);
});
