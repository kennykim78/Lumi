import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { beforeLanguagePicker, LANGUAGE_PICKER } from './0595-language-picker.mjs';
import { beforeKoGate } from './0599-ko-gate.mjs';
import { beforeLegalTranslation } from './0600-legal-translation.mjs';

const ROOT = new URL('../../', import.meta.url);
const lf = (s) => s.replaceAll('\r\n', '\n');

test('0595 gives back the text before step 7 and rejects unregistered edits', () => {
  for (const [file, pairs] of Object.entries(LANGUAGE_PICKER)) {
    // 0599 (newer layer) changed app.js lines, so it is reversed first.
    const source = beforeKoGate(file, beforeLegalTranslation(file, lf(readFileSync(new URL(file, ROOT), 'utf8'))));
    const old = beforeLanguagePicker(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeLanguagePicker(file, old), old, file);
    const edited = source.replace(pairs[0][0], () => 'unregistered\n');
    assert.equal(beforeLanguagePicker(file, edited), edited, file);
    assert.equal(beforeLanguagePicker(file, source + ' '), old + ' ', file);
    // 1e448e12 = the commit before step 7.
    let base;
    try { base = execFileSync('git', ['show', `1e448e12:${file}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); }
    catch { continue; } // shallow clone: nothing to compare with
    assert.equal(old, lf(base), file);
  }
  assert.equal(beforeLanguagePicker('unrelated', 'untouched'), 'untouched');
});
