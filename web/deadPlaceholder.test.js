// The unused "coming soon" screen helper and its four locale keys stay removed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');

test('dead placeholder screen and keys are gone', () => {
  assert.equal(read('web/app.js').includes('placeholderScreen'), false);
  for (const locale of ['ko', 'vi']) {
    const dict = JSON.parse(read(`i18n/${locale}.json`));
    for (const section of ['today', 'couple', 'party', 'settings']) {
      assert.equal(Object.hasOwn(dict[section], 'placeholder'), false, `${locale} ${section}.placeholder`);
    }
  }
});
