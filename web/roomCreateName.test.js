import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { roomCreateHtml } from './screens/room-create.js';

// The button names itself; the text inside a live region alone left it unnamed in the play test.
test('the room create button has its own accessible name in both states', async () => {
  installEnv();
  await initI18n('ko');
  for (const creating of [false, true]) {
    const button = roomCreateHtml({ creating }).match(/<button data-act="create"[^>]*>/)[0];
    assert.ok(button.includes(`aria-label="${t(creating ? 'party.creating' : 'party.create')}"`), button);
  }
});
