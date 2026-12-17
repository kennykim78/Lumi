import test from 'node:test';
import assert from 'node:assert/strict';
import { SavePersonRow } from './ui/SavePersonRow.js';

const node = () => ({ children: [], textContent: '', appendChild(c) { this.children.push(c); return c; }, append(...c) { this.children.push(...c); }, setAttribute() {}, addEventListener() {} });

test('unnamed guest row shows the display label; a real nickname wins', () => {
  const before = globalThis.document;
  globalThis.document = { createElement: node, createTextNode: node };
  try {
    const name = person => SavePersonRow({ person, relationOptions: [], onSave() {} }).children[0].textContent;
    assert.equal(name({ nickname: '', birth: '2000-01-01', displayName: 'guest 1' }), 'guest 1');
    assert.equal(name({ nickname: 'Mi', birth: '2000-01-01', displayName: 'guest 1' }), 'Mi');
    assert.equal(name({ birth: '2000-01-01' }), '');
  } finally { globalThis.document = before; }
});
