// ORDERS 12/19 16:58: docs-only pushes must not deploy (shared Hobby account, 100 deploys/day).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));

test('vercel ignoreCommand: within the 256-char limit and watches every served folder', () => {
  const c = cfg.ignoreCommand;
  assert.equal(typeof c, 'string');
  assert.ok(c.length <= 256, `length ${c.length}`);
  const watched = c.split(' -- ')[1] || '';
  for (const p of ['public', 'web', 'engine', 'i18n', 'content', 'locale', 'sw.js', 'vercel.json']) {
    assert.ok(watched.split(' ').includes(p), `pathspec ${p} missing`);
  }
  assert.ok(!/docs|_workspace|\.md/.test(watched), 'docs paths must not be watched');
});

test('vercel ignoreCommand: an empty diff exits 0 (skip)', () => {
  const cmd = cfg.ignoreCommand.replace(/\$\{VERCEL_GIT_PREVIOUS_SHA:-HEAD\^\}/, 'HEAD');
  assert.ok(!cmd.includes('VERCEL_GIT_PREVIOUS_SHA'), 'previous-sha placeholder not replaced');
  const out = execSync(cmd, { shell: 'bash', stdio: 'pipe' });
  assert.equal(out.length, 0); // exit 0 = no served-file change = Vercel skips the build
});

// Vercel clones 10 commits deep: the previous good sha can be missing. That must build (1), not fail (128).
test('vercel ignoreCommand: an unknown previous sha exits 1 (build)', () => {
  const cmd = cfg.ignoreCommand.replace(/\$\{VERCEL_GIT_PREVIOUS_SHA:-HEAD\^\}/, '0'.repeat(40));
  assert.throws(() => execSync(cmd, { shell: 'bash', stdio: 'pipe' }), e => e.status === 1);
});
