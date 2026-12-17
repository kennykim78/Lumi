import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { viFortuneFix, beforeViFortuneFix } from './0503-vi-fortune-wording.mjs';

const read = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('0503 vi fortune: no won amounts or stock phrase; the layer restores the previous bytes', () => {
  const now = read(viFortuneFix.path);
  assert.doesNotMatch(now, /\bwon\b/);
  assert.ok(!now.includes('Phần diễn giải theo con số cá nhân'));
  beforeViFortuneFix(viFortuneFix.path, now);
  assert.match(beforeViFortuneFix(viFortuneFix.version.path, read(viFortuneFix.version.path)), /"fortune": 2,/);
  assert.throws(() => beforeViFortuneFix(viFortuneFix.path, now + ' '));
  assert.equal(beforeViFortuneFix('content/ko/fortune.json', 'x'), 'x');
});
