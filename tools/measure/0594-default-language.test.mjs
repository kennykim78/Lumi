import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeDefaultLanguage, DEFAULT_LANGUAGE } from './0594-default-language.mjs';
import { beforeLanguagePicker } from './0595-language-picker.mjs';

const ROOT = new URL('../../', import.meta.url);
const lf = (s) => s.replaceAll('\r\n', '\n');

test('0594 gives back the text before step 6 and rejects unregistered edits', () => {
  for (const [file, pairs] of Object.entries(DEFAULT_LANGUAGE)) {
    const source = beforeLanguagePicker(file, lf(readFileSync(new URL(file, ROOT), 'utf8'))); // 0595 (newer) first
    const old = beforeDefaultLanguage(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeDefaultLanguage(file, old), old, file);
    const edited = source.replace(pairs[0][0], () => 'unregistered\n');
    assert.equal(beforeDefaultLanguage(file, edited), edited, file);
    assert.equal(beforeDefaultLanguage(file, source + ' '), old + ' ', file);
    // eb67b6e1 = the commit before step 6.
    let base;
    try { base = execFileSync('git', ['show', `eb67b6e1:${file}`], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
    catch { continue; } // shallow clone: nothing to compare with
    assert.equal(old, lf(base), file);
  }
  assert.equal(beforeDefaultLanguage('unrelated', 'untouched'), 'untouched');
});
