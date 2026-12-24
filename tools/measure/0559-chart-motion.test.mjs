import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chartMotionLayer, motionHash, beforeChartMotion } from './0559-chart-motion.mjs';
import { beforeToolMotion } from './0560-tool-motion.mjs';

const read = file => beforeToolMotion(file, readFileSync(new URL('../../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n')); // newer layers (0560, 0561) are reversed first.

test('0559 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, { before, after, reverse }] of Object.entries(chartMotionLayer.rows)) {
    const source = read(file), old = beforeChartMotion(file, source);
    assert.equal(motionHash(source), after, file);
    assert.equal(motionHash(old), before, file);
    assert.equal(beforeChartMotion(file, old), old, file);
    assert.notEqual(motionHash(beforeChartMotion(file, source + ' ')), before, file);
    const edited = source.replace(reverse[0][0], () => 'unregistered\n');
    assert.equal(beforeChartMotion(file, edited), edited, file);
    assert.equal(beforeChartMotion(file, 'unrelated'), 'unrelated', file);
  }
  assert.equal(beforeChartMotion('engine/seed.js', 'untouched'), 'untouched');
});
