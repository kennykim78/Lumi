// Job 168: the partner/friend birth text inputs keep a 44px minimum height (vi one was 37px at 360px).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

for (const f of ['friend-entry.js', 'dating-entry.js']) {
  test(f + ' birth input has min-height 44px', () => {
    const src = readFileSync(new URL('./screens/' + f, import.meta.url), 'utf8');
    const m = src.match(/<input type="text"[^>]*data-role="(?:partnerBirth|\$\{role\})"[^>]*>/);
    assert.ok(m, 'birth input found');
    assert.match(m[0], /min-height:44px/);
  });
}
