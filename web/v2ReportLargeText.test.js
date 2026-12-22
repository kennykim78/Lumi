// Report boxes that hold chart text must be able to grow with large text (200%) and at 240px.
// Source check only: the real layout was measured in a browser when this was written.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../public/assets/v2-report.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const bodies = selector => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter(([, names]) => names.split(',').some(name => name.trim() === selector)).map(([, , body]) => body);

test('chart boxes and labels have no fixed height or width', () => {
  for (const name of ['pillar', 'card', 'flow-label', 'input-label', 'natal-rowname', 'natal-label']) {
    const found = bodies(`.v2-report__${name}`);
    assert.ok(found.length, name);
    for (const body of found) for (const rule of body.split(';').map(line => line.trim())) {
      assert.doesNotMatch(rule, /^(?:height|width)\s*:\s*\d/, `${name}: ${rule}`);
    }
  }
});

test('flow and input rows share one label column', () => {
  for (const name of ['flow', 'inputs']) assert.match(bodies(`.v2-report__${name}`)[0], /grid-template-columns:\s*auto minmax\(0, 1fr\)/);
  for (const name of ['flow-row', 'input-row']) assert.match(bodies(`.v2-report__${name}`)[0], /display:\s*contents/);
});
