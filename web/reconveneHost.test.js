/**
 * The reconvene card is made from the room's host (by hostId), not from whoever is listed first.
 * Sees: the reconvene block of web/app.js run with stand-ins. Does not render the card or run a browser.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const APP = readFileSync(new URL('./app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const from = APP.indexOf('// FP-V3 재소집 훅');
const to = APP.indexOf('if (sawSavable) children.push(savePeopleSection);', from);

function press(latestRoom) {
  assert.ok(from >= 0 && to > from, 'the reconvene block is found');
  const children = [];
  const sent = [];
  const deps = {
    latestRoom, children,
    el: () => ({ addEventListener(_type, fn) { this.click = fn; } }),
    t: (key) => key, toast: () => {},
    peopleFromRaw: (list) => list,
    shareReconveneCard: async (person, roomId) => { sent.push([person.id, roomId]); },
  };
  new Function(...Object.keys(deps), APP.slice(from, to))(...Object.values(deps));
  children.forEach((button) => button.click());
  return sent;
}
const guest = { id: 'g1', birth: '1991-01-01' };
const host = { id: 'h', birth: '1990-02-02' };

test('host listed after a guest: the card is made from the host', () => {
  assert.deepEqual(press({ id: 'r', hostId: 'h', members: [guest, host] }), [['h', 'r']]);
});

test('no member matches hostId: the first member, as before', () => {
  assert.deepEqual(press({ id: 'r', hostId: 'gone', members: [guest, host] }), [['g1', 'r']]);
});

test('the chosen member has no birth date, or there are no members: no button', () => {
  assert.deepEqual(press({ id: 'r', hostId: 'h', members: [guest, { id: 'h' }] }), []);
  assert.deepEqual(press({ id: 'r', hostId: 'h', members: [] }), []);
  assert.deepEqual(press({ id: 'r', hostId: 'h' }), []);
});
