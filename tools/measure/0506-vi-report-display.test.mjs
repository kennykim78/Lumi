import test from 'node:test';
import {beforeDayRotationSource} from './0543-day-rotation.mjs';
import assert from 'node:assert/strict';
import { beforeDeleteAllCopy } from './0519-ko-delete-all-copy.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { beforeViReportDisplay, reportDisplay, reportDisplayHash } from './0506-vi-report-display.mjs';
import { sortedBars } from '../../web/ui/charts.js';
import { beforeLegalTranslation } from './0600-legal-translation.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const json = file => JSON.parse(read(file));

test('0506 reversal preserves prior digests; rejects unregistered edits; all edits use LF', () => {
  for (const [file, row] of Object.entries(reportDisplay.files)) {
    const current = read(file);
    assert.doesNotMatch(current, /\r/, file);
    const before = beforeViReportDisplay(file, current);
    assert.equal(reportDisplayHash(before), row.beforeSha256, file);
    assert.equal(beforeViReportDisplay(file, before), before);
    assert.throws(() => beforeViReportDisplay(file, current + ' '), /0506 registered/);
    if (row.leaves) {
      assert.deepEqual(beforeViReportDisplay(file, JSON.parse(beforeLegalTranslation(file, current))), JSON.parse(before)); // 0600 (newer) first
      const changed = JSON.parse(current);
      const path = row.leaves[0].path;
      const parent = path.slice(0, -1).reduce((v, k) => v[k], changed);
      parent[path.at(-1)] = 'unregistered';
      assert.throws(() => beforeViReportDisplay(file, changed), /0506 registered copy/);
    }
  }
});

test('0506 Korean dictionaries/content and engine sources remain byte-identical', () => {
  for (const [file, digest] of Object.entries(reportDisplay.unchanged)) {
    const source = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
    assert.equal(reportDisplayHash(beforeDeleteAllCopy(file, beforeDayRotationSource(file, source), { ifCurrent: true })), digest, file);
  }
});

test('33 tomorrow introduction explicitly frames all 20 suggestions as tomorrow', () => {
  const prefix = json('i18n/vi.json').discovery.tomorrow.prefix;
  assert.equal(prefix, 'Hãy đọc gợi ý này và nghĩ về việc bạn muốn làm vào ngày mai.');
  const cells = Object.values(json('content/vi/discovery.json').tomorrow).flat();
  assert.equal(cells.length, 20);
  for (const cell of cells) {
    assert.match(cell.text, /^Hãy /, cell.id);
    assert.doesNotMatch(prefix + ' ' + cell.text, /Hôm nay đến đây thôi/);
  }
});

test('34 overflowing factor tags have a separate row; fitting ko tags retain exact prior bytes', async () => {
  const before = beforeViReportDisplay('web/ui/charts.js', read('web/ui/charts.js'));
  const old = await import('data:text/javascript;base64,' + Buffer.from(before).toString('base64'));
  for (const locale of ['ko', 'vi']) {
    const dict = json(`i18n/${locale}.json`);
    for (const width of [240, 320, 390]) for (const direction of ['up', 'flat', 'down']) {
      const items = Object.values(dict.relaxes).map(label => ({ label, direction, keyLabel: dict.report.breakdown[direction] }));
      const svg = sortedBars({ items, width, ariaLabel: 'report' });
      if (locale === 'ko' && width >= 320) {
        assert.equal(svg, old.sortedBars({ items, width, ariaLabel: 'report' }));
        assert.equal((svg.match(/<tspan/g) || []).length, items.length);
        continue;
      }
      assert.doesNotMatch(svg, /<tspan/, 'factor must not extend the axis text');
      const texts = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)<\/text>/g)];
      assert.equal(texts.length, items.length * 3);
      for (let i = 0; i < items.length; i++) {
        const [, x, y, label] = texts[i * 3 + 1];
        const [, fx, fy, factor] = texts[i * 3 + 2];
        assert.equal(label, items[i].label);
        assert.equal(factor, items[i].keyLabel);
        assert.equal(Number(x), 28);
        assert.equal(fx, x);
        assert.ok(Number(fy) - Number(y) >= 20, 'factor on a separate line');
        assert.ok(width - Number(fx) >= 212, 'factor no longer squeezed after the bar and axis');
      }
      assert.ok(svg.includes('▲') || svg.includes('■') || svg.includes('▼'));
    }
  }
  // A roomy chart keeps even Vietnamese tags inline; locale alone is not a switch.
  const dict = json('i18n/vi.json');
  const items = Object.values(dict.relaxes).map(label => ({ label, direction: 'up', keyLabel: dict.report.breakdown.up }));
  const args = { items, width: 1000, ariaLabel: 'roomy' };
  assert.equal(sortedBars(args), old.sortedBars(args));
});

test('34 charts without factor tags keep the old Korean SVG bytes; label escaping is preserved', async () => {
  const before = beforeViReportDisplay('web/ui/charts.js', read('web/ui/charts.js'));
  const old = await import('data:text/javascript;base64,' + Buffer.from(before).toString('base64'));
  const items = Object.values(json('i18n/ko.json').relaxes).map(label => ({ label, direction: 'up' }));
  assert.equal(sortedBars({ items, ariaLabel: 'same' }), old.sortedBars({ items, ariaLabel: 'same' }));
  const svg = sortedBars({ items: [{ label: '<X>', keyLabel: 'A&B', direction: 'up' }] });
  assert.ok(svg.includes('&lt;X&gt;') && svg.includes('A&amp;B'));
});

test('36 all ten Vietnamese friend sentence breaks have punctuation; no equivalent prose breaks elsewhere', () => {
  let breaks = 0;
  const walk = (v, path = []) => {
    if (typeof v === 'string' && !path.some(k => k.startsWith('_'))) {
      for (const line of v.split('\n').slice(0, -1)) {
        breaks++;
        assert.match(line, /[.!?]$/, path.join('.'));
      }
    } else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) walk(x, [...path, k]);
    }
  };
  for (const file of readdirSync(new URL('../../content/vi/', import.meta.url)).filter(f => f.endsWith('.json'))) {
    walk(json('content/vi/' + file), [file]);
  }
  assert.equal(breaks, 10);
});

test('37 all Vietnamese Life Path body occurrences use the heading terminology', () => {
  const report = read('content/vi/report.json');
  assert.doesNotMatch(report, /số đường đời/iu);
  assert.equal((report.match(/số chủ đạo/giu) || []).length, 31);
  assert.match(json('i18n/vi.json').report.section.numPair, /^Số chủ đạo/);
  assert.equal(json('content/vi/_versions.json').report, 10);
  assert.equal(json('content/vi/_versions.json').scenario, 14);
});
