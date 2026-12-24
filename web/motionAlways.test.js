// Kenny 12/24: every screen moves whatever the phone's reduce-motion setting says.
// No app file may branch on that setting again (design.md A6-1).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const appFiles = dir => readdirSync(join(root, dir), { withFileTypes: true }).flatMap(entry => {
  const path = `${dir}/${entry.name}`;
  if (entry.isDirectory()) return appFiles(path);
  return /\.(js|mjs|css|html)$/.test(entry.name) && !/(\.test\.|Harness\.|\/_)/.test(path) ? [path] : [];
});

test('no app file reads the reduce-motion setting', () => {
  const files = [...appFiles('web'), ...appFiles('public')];
  assert.ok(files.length > 50, 'the walk found the app files');
  const found = files.filter(path => {
    // Comments may still name the old setting; only code counts.
    const text = readFileSync(join(root, path), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    return /@media[^{]*prefers-reduced-motion|\(prefers-reduced-motion[^)]*\)['"`]|reducedMotion/.test(text);
  });
  assert.deepEqual(found, []);
});
