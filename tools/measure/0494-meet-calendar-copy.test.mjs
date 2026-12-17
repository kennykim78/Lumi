import {beforeViNight} from './0504-vi-night.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { meetCalendarRows, beforeMeetCalendar, beforeMeetCalendarSource } from './0494-meet-calendar-copy.mjs';
import { leaves, audit, loadBaseline, readDocuments } from '../copy-plain.mjs';
const read = path => beforeViNight(path, readFileSync(new URL('../../' + path, import.meta.url), 'utf8'));
const json = path => JSON.parse(read(path));

test('0494 registered ko/vi keys, placeholders, strict classification and banned wording', () => {
  const ko = leaves(meetCalendarRows['i18n/ko.json']);
  const vi = leaves(meetCalendarRows['i18n/vi.json']);
  assert.deepEqual(ko.map(r => r.key), vi.map(r => r.key));
  for (const file of Object.keys(meetCalendarRows)) {
    assert.deepEqual(json(file).meetCalendar, meetCalendarRows[file]);
    for (const row of leaves(meetCalendarRows[file])) {
      assert.doesNotMatch(row.value, /평소|thường ngày|compared with usual|나쁜\s*날|흉|불길|최악|길일|대박|행운의\s*날|lucky\s*day|ngày\s*(xấu|may mắn)|·|[\uFFFD]/iu);
    }
  }
  for (let i = 0; i < ko.length; i++) {
    const tokens = text => [...text.matchAll(/\{([^{}]+)\}/g)].map(m => m[1]).sort();
    assert.deepEqual(tokens(ko[i].value), tokens(vi[i].value), ko[i].key);
    assert.ok(loadBaseline().files['i18n/ko.json']['/meetCalendar' + ko[i].key]);
  }
  assert.equal(meetCalendarRows['i18n/ko.json'].band.caution, '조심해서 만나면 좋은 날');
  assert.equal(meetCalendarRows['i18n/ko.json'].band.good, '만나기 좋은 날');
  assert.equal(meetCalendarRows['i18n/ko.json'].band.mid, '보통인 날');
  assert.deepEqual(Object.values(meetCalendarRows['i18n/ko.json'].weekdayShort), ['일', '월', '화', '수', '목', '금', '토']);
  assert.deepEqual(Object.values(meetCalendarRows['i18n/vi.json'].weekdayShort), ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']);
  assert.equal(audit(readDocuments(), loadBaseline()).ok, true);
});

test('0494 copy reversal is idempotent, preserves unrelated leaves and rejects mutation', () => {
  for (const file of Object.keys(meetCalendarRows)) {
    const data = json(file);
    const before = beforeMeetCalendar(file, data);
    assert.equal(before.meetCalendar, undefined);
    assert.deepEqual(beforeMeetCalendar(file, before), before);
    assert.deepEqual({ ...before, meetCalendar: data.meetCalendar }, data);
    const bad = structuredClone(data);
    bad.meetCalendar.title += '!';
    assert.throws(() => beforeMeetCalendar(file, bad), /0494 registered copy/);
  }
});

test('0494 source additions reverse to original hashes; mutations are not accepted', () => {
  for (const [file, row] of Object.entries(json('tools/measure/fixtures/0494-meet-calendar-source.json'))) {
    const source = read(file);
    const before = beforeMeetCalendarSource(file, source);
    assert.equal(createHash('sha256').update(before).digest('hex'), row.beforeSha256, file);
    assert.deepEqual(beforeMeetCalendarSource(file, before), before);
    const pairs = json('tools/measure/fixtures/0494-meet-calendar-wiring.json')[file];
    const mutated = pairs
      ? source.replace(pairs.at(-1)[0], pairs.at(-1)[0].replace('\n', '\n// unregistered mutation\n'))
      : source.replace('v2MeetCalendar: false', 'v2MeetCalendar: true').replace('"v2MeetCalendar": false', '"v2MeetCalendar": true');
    assert.notEqual(mutated, source);
    assert.throws(() => beforeMeetCalendarSource(file, mutated), /0494 registered (source|wiring)/);
  }
});
