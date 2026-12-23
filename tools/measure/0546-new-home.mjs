// New home, one-tap age and birth-less today (2026-12-23): reversed before 0542 and every older
// ledger, so their digests stay unchanged. The old bytes come from git at the fixture's base
// commit (CI checks out the full history). No screen check.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { beforeKennyCopy } from './0548-kenny-copy.mjs';

export const newHomeHash = source => createHash('sha256').update(source).digest('hex');
export const newHome = JSON.parse(readFileSync(new URL('./fixtures/0546-new-home.json', import.meta.url), 'utf8'));
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const lf = text => text.replaceAll('\r\n', '\n');
const isTree = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const cache = new Map(), patches = new Map();
// The last commit holding this layer's registered state: the blocks below are its diff to base.
const REGISTERED = '18a46344';

function oldText(file) {
  if (!cache.has(file)) {
    const text = lf(execFileSync('git', ['show', `${newHome.base}:${file}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }));
    assert.equal(newHomeHash(text), newHome.rows[file][0], '0546 base file: ' + file);
    cache.set(file, text);
  }
  return cache.get(file);
}

// Parsed JSON: undo only values that are exactly what this layer registered.
function reverse(value, now, old) {
  if (!isTree(value) || !isTree(now) || !isTree(old)) return isDeepStrictEqual(value, now) ? structuredClone(old) : value;
  const copy = { ...value };
  for (const key of new Set([...Object.keys(now), ...Object.keys(old)])) {
    if (isDeepStrictEqual(now[key], old[key])) continue;
    if (!(key in old)) { if (isDeepStrictEqual(copy[key], now[key])) delete copy[key]; }
    else if (key in copy) copy[key] = reverse(copy[key], now[key], old[key]);
    else if (!(key in now)) copy[key] = structuredClone(old[key]);
  }
  return copy;
}

// The registered change as [current, before] blocks, each with three lines of context.
function hunks(file) {
  if (!patches.has(file)) {
    const diff = lf(execFileSync('git', ['diff', '--no-color', '--no-ext-diff', '-U3', newHome.base, REGISTERED, '--', file], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }));
    patches.set(file, diff.split(/^@@.*\n/m).slice(1).map(block => {
      let now = '', old = '';
      for (const row of block.split('\n')) {
        if (row[0] === '+' || row[0] === ' ') now += row.slice(1) + '\n';
        if (row[0] === '-' || row[0] === ' ') old += row.slice(1) + '\n';
      }
      return [now, old];
    }));
  }
  return patches.get(file);
}

export function beforeNewHome(file, source) {
  source = beforeKennyCopy(file, source); // 0548 (newer layer) is reversed first.
  const row = newHome.rows[file];
  if (!row) return source;
  if (typeof source === 'string') {
    const text = lf(source);
    if (newHomeHash(text) === row[1]) return oldText(file);
    if (newHomeHash(text) === row[0]) return source;
  } else if (!file.endsWith('.json')) return source;
  const current = lf(beforeKennyCopy(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8')));
  if (newHomeHash(current) !== row[1]) return source;
  if (typeof source !== 'string') return reverse(source, JSON.parse(current), JSON.parse(oldText(file)));
  // A test's in-memory edit elsewhere in the file stays in place for the older ledgers to judge;
  // an edit inside a registered block leaves the source untouched.
  let before = lf(source);
  for (const [now, old] of hunks(file)) {
    if (before.split(now).length !== 2) return source;
    before = before.replace(now, () => old);
  }
  return before;
}
