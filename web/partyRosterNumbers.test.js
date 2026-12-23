/**
 * Unnamed members can be told apart in the waiting lists, with the same numbers the board uses.
 * Observes: toPartyRosterMembers + partyRosterRow against displayPeople. Does not observe: a rendered screen.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toPartyRosterMembers, partyRosterRow } from './ui/partyRoster.js';
import { displayPeople } from './boardView.js';
import { t } from './i18nClient.js';

const raw = [
  { id: 'm9', nickname: '', birth: '1990-01-01' },
  { id: 'm2', nickname: '하나', birth: '1991-02-02' },
  { id: 'm1', nickname: '  ', birth: '1992-03-03' },
  { id: 'm5', birth: '1993-04-04' },
];

test('several unnamed members get the board numbers and the row shows them', () => {
  const label = t('party.anonymousMember');
  const board = new Map(displayPeople({ members: raw.map((m) => ({ ...m, nickname: (m.nickname || '').trim() })) }, label).map((p) => [p.id, p.nickname]));
  const roster = toPartyRosterMembers(raw, 'm2');
  assert.deepEqual(roster.map((m) => m.name), raw.map((m) => board.get(m.id)));
  assert.equal(new Set(roster.map((m) => m.name)).size, raw.length);
  assert.ok(partyRosterRow(roster[0], 0, { host: 'H' }).includes(`>${roster[0].name}<`));
});

test('equal names are numbered alike in the waiting lists, the ranking and the seats', () => {
  const label = t('party.anonymousMember');
  const room = [
    { id: 'm3', nickname: '지민', birth: '1990-01-01' },
    { id: 'm1', nickname: '지민', birth: '1991-02-02' },
    { id: 'm2', nickname: '하나', birth: '1992-03-03' },
    { id: 'm5', nickname: '남궁하늘', birth: '1993-04-04' },
    { id: 'm4', nickname: '남궁하늘', birth: '1994-05-05' },
  ];
  const stored = structuredClone(room);
  const expected = ['지민 2', '지민 1', '하나', '2 남궁하늘', '1 남궁하늘'];
  assert.deepEqual(toPartyRosterMembers(room, 'm3').map((m) => m.name), expected);
  assert.deepEqual(displayPeople({ members: room }, label).map((p) => p.nickname), expected);
  assert.deepEqual(room, stored);
});

test('a single unnamed member keeps the plain label', () => {
  const [only] = toPartyRosterMembers([raw[0], raw[1]], 'm2');
  assert.equal(only.name, t('party.anonymousMember'));
});
