import test from 'node:test';
import assert from 'node:assert/strict';
import { beforeDeleteAllCopy } from './0519-ko-delete-all-copy.mjs';
import { readFileSync } from 'node:fs';
import { displayRows, displayHash, beforeViChipCaption } from './0505-vi-chip-caption.mjs';
import { beforeViNight } from './0504-vi-night.mjs';
import { installEnv } from './0278-walk.mjs';
import { initI18n } from '../../web/i18nClient.js';
import { groupPeopleChips } from '../../web/pairGroupResult.js';
import { seatingRing } from '../../web/ui/charts.js';
import { beforeSeatRing } from './0580-seat-ring.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('0505 restores exact prior bytes and rejects unregistered edits', () => {
  for (const [file, row] of Object.entries(displayRows)) {
    const current = read(file);
    assert.doesNotMatch(current, /\r/, file);
    const old = beforeViChipCaption(file, current);
    assert.equal(displayHash(old), row.beforeSha256, file);
    assert.equal(beforeViChipCaption(file, old), old);
    assert.throws(() => beforeViChipCaption(file, current + ' '), /0505 registered/);
    if (row.leaves) {
      assert.deepEqual(beforeViChipCaption(file, JSON.parse(current)), JSON.parse(old));
      const changed = JSON.parse(current);
      changed.result.group.personZodiac += '!';
      assert.throws(() => beforeViChipCaption(file, changed), /0505 registered copy/);
    }
  }
  assert.equal(beforeViChipCaption('engine/board.js', 'untouched'), 'untouched');
  assert.equal(beforeViChipCaption('web/ui/charts.js', 'older layer', { ifCurrent: true }), 'older layer');
  assert.ok(beforeViNight('i18n/vi.json', read('i18n/vi.json')));
});

test('0505 seating label boxes stay inside the SVG for long ko/vi names (not a font/pixel check)', () => {
  for (const size of [200, 240, 320, 390]) for (const count of [2, 3, 4, 5, 6, 12]) {
    const names = ['남궁아주긴이름입니다', 'Nguyễn Thị Minh Anh', 'NguyễnThịMinhAnh'];
    const seats = Array.from({ length: count }, (_, i) => ({ label: names[i % names.length] }));
    const svg = seatingRing({ seats, size, ariaLabel: 'seats' });
    const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
    const boxes = [...svg.matchAll(/<foreignObject x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)];
    assert.equal(boxes.length, count);
    for (const [, x, y, width, height] of boxes.map(parts => parts.map(Number))) {
      assert.ok(x >= 0 && y >= 0 && x + width <= w && y + height <= h);
    }
    for (const { label } of seats) assert.ok(svg.includes(label), 'full name retained');
  }
});

test('0505 fitting names retain pre-0505 SVG bytes; only long names wrap', async () => {
  const before = beforeViChipCaption('web/ui/charts.js', read('web/ui/charts.js'));
  const old = await import('data:text/javascript;base64,' + Buffer.from(before).toString('base64'));
  const reversed = beforeSeatRing('web/ui/charts.js', read('web/ui/charts.js'));
  const unringed = await import('data:text/javascript;base64,' + Buffer.from(reversed).toString('base64'));
  for (const size of [200, 240, 240.5, 320, 390]) for (const count of [0, 1, 2, 3, 4, 5, 6, 12]) {
    const names = ['민수', '지영', 'Linh', 'Minh', 'A&B', '<이름>'];
    const seats = Array.from({ length: count }, (_, i) => ({ label: names[i % names.length] }));
    for (const highlight of [null, { seats: [0, 1] }]) {
      const args = { seats, size, highlight, ariaLabel: 'A&B' };
      // 0580 changes the ring for 7+ seats; those compare with its change reversed.
      const now = count >= 7 ? unringed : { seatingRing };
      assert.equal(now.seatingRing(args), old.seatingRing(args), `${size}/${count}`);
    }
  }
  const mixed = seatingRing({ seats: ['민수', 'Nguyễn Thị Minh Anh', '', '지영'].map(label => ({ label })) });
  assert.equal((mixed.match(/<foreignObject/g) || []).length, 1);
  assert.ok(mixed.includes('>민수</text>') && mixed.includes('>지영</text>'));
});

test('0505 vi identifies the person before their zodiac; ko stays byte-identical', async () => {
  installEnv();
  const people = [{ id: 'a', zodiac: 11 }, { id: 'b', zodiac: 6 }, { id: 'c' }, { id: 'd', zodiac: -1 }];
  const names = { a: 'Linh', b: 'Minh', c: 'Nguyễn Thị Minh Anh', d: '이름' };
  for (const locale of ['ko', 'vi']) {
    await initI18n(locale);
    const chips = groupPeopleChips({ subjectIds: people.map(p => p.id) }, people, id => names[id]);
    const labels = chips.children.map(chip => chip.textContent);
    assert.deepEqual(labels, locale === 'vi'
      ? ['Linh · tuổi Lợn', 'Minh · tuổi Ngựa', names.c, names.d]
      : ['돼지 Linh', '말 Minh', names.c, names.d]);
    // Korean dictionary differs only by the new template reproducing the old concatenation.
    if (locale === 'ko') {
      const current = JSON.parse(beforeDeleteAllCopy('i18n/ko.json', read('i18n/ko.json'), { ifCurrent: true }));
      delete current.result.group.personZodiac;
      assert.deepEqual(current, JSON.parse(beforeViChipCaption('i18n/ko.json', read('i18n/ko.json'))));
    }
  }
});
