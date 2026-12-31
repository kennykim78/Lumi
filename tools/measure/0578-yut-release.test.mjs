import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeYutRelease, yutReleaseLayer } from './0578-yut-release.mjs';
import { beforeSilentJudged } from './0582-silent-judged.mjs';
import { beforePrivacySentences } from './0584-privacy-sentences.mjs';
import { beforeAlmanacOn } from './0586-almanac-on.mjs';
import { beforeInviteLine } from './0592-invite-line.mjs';
import { beforeBusinessName } from './0597-business-name.mjs';
import { beforePushOn } from './0598-push-on.mjs';
import { beforeKoGate } from './0599-ko-gate.mjs';
import { beforeLegalTranslation } from './0600-legal-translation.mjs';

test('0578 reverses only the registered changes without introducing new digests', () => {
  for (const [file, row] of Object.entries(yutReleaseLayer.rows)) {
    const current = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.ok(!current.includes('\r'), file);
    const source = beforeSilentJudged(file, beforePrivacySentences(file, beforeAlmanacOn(file, beforeInviteLine(file, beforeBusinessName(file, beforePushOn(file, beforeKoGate(file, beforeLegalTranslation(file, current)))))))); // 0599, 0598, 0597, 0592, 0586, 0584 and 0582 (newer layers) are reversed first.
    const old = beforeYutRelease(file, source);
    assert.notEqual(old, source, file);
    assert.equal(beforeYutRelease(file, old), old, file);
    let restored = old;
    for (const [now, previous] of [...row.reverse].reverse()) {
      assert.equal(restored.split(previous).length, 2, file);
      restored = restored.replace(previous, () => now);
    }
    assert.equal(restored, source, file);
    assert.equal(beforeYutRelease(file, source + ' '), old + ' ', file);
    const edited = source.replace(row.reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeYutRelease(file, edited), edited, file);
    if (row.added || row.addedFeatures) { // Read as an object by older tests.
      assert.deepEqual(beforeYutRelease(file, JSON.parse(source)), JSON.parse(old), file);
      const value = JSON.parse(source);
      const target = row.addedFeatures ? value.features : value;
      const key = Object.keys(row.addedFeatures || row.added)[0];
      target[key] = 'unregistered';
      const reversed = beforeYutRelease(file, value);
      assert.equal((row.addedFeatures ? reversed.features : reversed)[key], 'unregistered');
    }
  }
  assert.equal(beforeYutRelease('unrelated', 'untouched'), 'untouched');
});

test('all existing dice copy bytes remain unchanged after removing the three yut additions', () => {
  const file = 'content/ko/_talk/today-talk.json';
  const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const added = yutReleaseLayer.rows[file].added;
  assert.deepEqual(Object.keys(added), ['yut.nobirth.opening', 'yut.nobirth.fine', 'yut.filled.hello']);
  assert.equal(source.split('\n').filter(line => !line.startsWith('  "yut.')).join('\n'), beforeYutRelease(file, source));
});
