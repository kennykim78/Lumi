// A failed action must not show the green check (Kenny 12/25, option A).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { strictKeys } from '../tools/_strict-keys.mjs';

function fakeNode(tag) {
  return {
    tag, className: '', textContent: '', children: [], attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; },
    appendChild(c) { this.children.push(c); return c; },
    remove() {}, addEventListener() {},
    classList: { add() {} },
    getBoundingClientRect: () => ({ height: 24 }),
  };
}
const body = Object.assign(fakeNode('body'), { contains: () => false });
globalThis.document = { body, createElement: fakeNode };
globalThis.requestAnimationFrame = () => {};
globalThis.getComputedStyle = () => ({ lineHeight: '24px' });

const { toast, clearToasts } = await import('./ui/feedback/toast.js');

function shownIcon(message, opts) {
  body.children.length = 0;
  clearToasts();
  toast(message, opts);
  const icon = body.children.at(-1).children.at(-1).children[0];
  clearToasts();
  return icon;
}

test('failure toast shows the "!" mark instead of the check', () => {
  const icon = shownIcon('x', { failed: true });
  assert.equal(icon.textContent, '!');
  assert.match(icon.className, /\bfeedback-toast__icon--fail\b/);
  assert.equal(strictKeys(icon.attrs, Object.keys(icon.attrs), 'toastFailMark icon attributes')['aria-hidden'], 'true');
});

test('success toast keeps the check', () => {
  const icon = shownIcon('x');
  assert.equal(icon.textContent, '');
  assert.equal(icon.className, 'feedback-toast__icon');
});

// Every place that reports a failure with this toast passes the flag.
const SITES = {
  'app.js': 12,
  'boardEvent.js': 1,
  'join.js': 3,
  'screens/v2-share-button.js': 1,
  'screens/v2-room-view.js': 1,
};
const FAILURE = /(?:toast|say)\(t\((?:'(?:error\.saveFailed|error\.generic|share\.failed|signal\.invite\.copyFailed)'|notice\.messageKey)\)|toast\(t\(copied \?/;

for (const [file, count] of Object.entries(SITES)) {
  test(`failure call sites pass failed: ${file}`, () => {
    const lines = readFileSync(new URL(file, import.meta.url), 'utf8').split('\n');
    const hits = lines.map((line, i) => [line, i]).filter(([line]) => FAILURE.test(line));
    assert.equal(hits.length, count, hits.map(([, i]) => i + 1).join(','));
    for (const [line, i] of hits) {
      // An options object may start on the failure line and name the flag on the next one.
      const call = line.trimEnd().endsWith('{') && !line.includes('failed:') ? `${line}\n${lines[i + 1]}` : line;
      assert.match(call, /failed:/, `${file}:${i + 1}`);
    }
  });
}

test('the failure mark uses tokens, no raw colour', () => {
  const css = readFileSync(new URL('../public/assets/base.css', import.meta.url), 'utf8');
  const rule = css.match(/\.feedback-toast__icon--fail \{[^}]*\}/)?.[0] ?? '';
  assert.match(rule, /var\(--situation-bored\)/);
  assert.match(rule, /var\(--color-text\)/);
  assert.doesNotMatch(rule, /#[0-9a-fA-F]{3}/);
  assert.match(css, /\.feedback-toast__icon--fail::after \{[^}]*content: none/);
});
