import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadPlayPack } from './pack.js';

test('a loaded pack keeps 」 and the particle after it on one line', async () => {
  const json = { game: 'nunchi', buckets: { a: { next: 2, items: [{ n: 1, text: '「위치」를 「왕」을 「끝」 다음' }] } }, ui: { l: ['「A」', '「B」!'] } };
  const pack = await loadPlayPack('nunchi', { fetch: async () => ({ ok: true, json: async () => json }) });
  assert.equal(pack.buckets.a.items[0].text, '「위치」\u2060를 「왕」\u2060을 「끝」 다음');
  assert.deepEqual(pack.ui.l, ['「A」', '「B」!']);
  assert.equal(pack.buckets.a.items[0].n, 1);
});
