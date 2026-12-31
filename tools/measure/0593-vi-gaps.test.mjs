import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeViGaps, LOADER, VI_TALK } from './0593-vi-gaps.mjs';
import { beforeLegalTranslation } from './0600-legal-translation.mjs';

const read = file => beforeLegalTranslation(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));

test('0593 takes exactly the appended vi lines back and rejects any other shape', () => {
  const source = read(VI_TALK.file), old = beforeViGaps(VI_TALK.file, source);
  const now = JSON.parse(source), before = JSON.parse(old);
  assert.equal(Object.keys(now).length - Object.keys(before).length, VI_TALK.count);
  assert.deepEqual(Object.entries(now).slice(0, Object.keys(before).length), Object.entries(before));
  assert.ok(source.startsWith(old.slice(0, -'\n}\n'.length)));
  assert.equal(beforeViGaps(VI_TALK.file, old), old);
  for (const edited of [
    source.replace('\n}\n', ',\n  "extra": "x"\n}\n'),
    source.replace(`  "${VI_TALK.first}": `, '  "other": '),
    source.replace(`  "${VI_TALK.last}": `, '  "other": '),
  ]) {
    assert.notEqual(edited, source);
    assert.equal(beforeViGaps(VI_TALK.file, edited), edited);
  }
  assert.deepEqual(beforeViGaps(VI_TALK.file, now), before);
  assert.deepEqual(beforeViGaps(VI_TALK.file, { ...now, unrelated: 1 }), { ...before, unrelated: 1 });
});

test('0593 reverses the loader blocks exactly', () => {
  for (const [file, pairs] of Object.entries(LOADER)) {
    const source = read(file), old = beforeViGaps(file, source);
    assert.notEqual(old, source, file);
    let restored = old;
    for (const [now, previous] of [...pairs].reverse()) {
      assert.equal(restored.split(previous).length, 2, file);
      restored = restored.replace(previous, () => now);
    }
    assert.equal(restored, source, file);
    const edited = source.replace(pairs[0][0], () => 'unregistered\n');
    assert.equal(beforeViGaps(file, edited), edited, file);
  }
  assert.equal(beforeViGaps('unrelated', 'untouched'), 'untouched');
});
