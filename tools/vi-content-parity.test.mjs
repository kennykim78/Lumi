// Guard: content/vi keeps the shape of content/ko and carries no Korean text or currency.
// It checks structure and script only, not translation quality.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../content/', import.meta.url);
const list = dir => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? list(dir + entry.name + '/')
    : entry.name.endsWith('.json') ? [dir + entry.name] : []);
const allPacks = locale => list(locale + '/').map(path => path.slice(locale.length + 1)).sort();
// Vietnam paused by Kenny 12/22; remove entries on resume.
const KO_ONLY = ['_talk/couple-start.json', '_talk/exam-talk.json', '_talk/frame-talk.json', '_talk/today-cards.json', '_talk/lover-talk.json', '_talk/present-talk.json', '_talk/friend-result.json', '_talk/decide-talk.json', '_talk/focus-talk.json',
  '_talk/class-talk.json', '_talk/project-talk.json', '_talk/schoolmate-talk.json', '_talk/collab-talk.json', '_talk/coworker-talk.json',
  '_talk/school-result.json', '_talk/work-days.json', '_talk/keep.json', '_talk/today-extras.json', '_talk/p1-tools.json',
  '_talk/wordings.json'];
// Group play packs are shown in Korean only; the whole folder is Korean-only.
const packs = locale => allPacks(locale).filter(name => !KO_ONLY.includes(name) && !name.startsWith('_play/'));
const load = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const kind = value => Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;

// Packs whose list sizes already differ from Korean. The number is today's count of
// differences: it may go down (lower it here), never up.
const KNOWN_GAPS = {
  'chemistry.json': 9, 'numerology.json': 32, 'party.json': 2,
  'relation-axes.json': 26, 'starsign.json': 12,
  // The two draft review notices left the ko text (Kenny 12/25 item 8); the parked vi text keeps them.
  'legal.json': 2,
  // Day-rotation lines added in ko only (schoolLine + 12 focus lists); Vietnam paused 12/22.
  'scenario.json': 13,
  // Day-rotation wordings (.w2/.w3) added in ko only; vi falls back to the base key.
  // Plus 15 approved-mock lines (sizeSay, sizeEcho, sizeDay, auto, fold): vi keeps the old screen.
  // Plus 14 result chart lines (13 chart.* and why.saju), ko only; Vietnam paused 12/22.
  // Plus 8 today number and star chart lines (chart.numbers.*, chart.star.* and their titles), ko only.
  // Plus 7 to-do tag lines (todo.tag.* and the care-first chart sentences), ko only.
  '_talk/today-talk.json': 166,
};
// Places where Korean characters are expected: machine values, a placeholder name,
// and the legal sections that still wait for translation.
const HANGUL_OK = [
  /^actions\.json \[\d+\]\.timeHint$/,
  /^ritual\.json \.cards\[\d+\]\.orthodox$/,
  /^legal\.json \.privacy\.sections\[\d+\]\.body$/,
  /^_v2\/report\.json \.report\.r_input\.1$/,
];
const HANGUL = /\p{Script=Hangul}/u;
const KOREAN_MONEY = /₩|\bKRW\b|\d\s*원|\bwon\b/u;

function compare(ko, vi, path, gaps) {
  if (kind(ko) !== kind(vi)) { gaps.push(path + ' type'); return; }
  if (kind(ko) === 'array') {
    if (ko.length !== vi.length) gaps.push(path + ' length');
    ko.slice(0, vi.length).forEach((item, i) => compare(item, vi[i], path + '[' + i + ']', gaps));
  } else if (kind(ko) === 'object') {
    for (const key of new Set([...Object.keys(ko), ...Object.keys(vi)])) {
      if (key.startsWith('_comment')) continue;
      if (key in ko && key in vi) compare(ko[key], vi[key], path + '.' + key, gaps);
      else gaps.push(path + '.' + key + (key in ko ? ' missing' : ' extra'));
    }
  }
}

function strings(value, path, out) {
  if (typeof value === 'string') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((item, i) => strings(item, path + '[' + i + ']', out));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (!key.startsWith('_comment')) strings(item, path + '.' + key, out);
    }
  }
  return out;
}

test('each Korean-only pack exists in ko and has no vi pack yet', () => {
  const ko = allPacks('ko'), vi = allPacks('vi');
  for (const name of KO_ONLY) {
    assert.ok(ko.includes(name), name + ': listed but not in content/ko');
    assert.ok(!vi.includes(name), name + ': has a vi pack now, remove it from KO_ONLY');
  }
});

test('vi has every Korean content pack', () => {
  assert.deepEqual(packs('vi').filter(name => name !== '_todo-manifest.json'), packs('ko'));
});

test('friend/group translations retain placeholders and every machine value', () => {
  for (const name of ['friend-talk', 'group-talk']) {
    const ko = load(`ko/_talk/${name}.json`), vi = load(`vi/_talk/${name}.json`);
    for (const [key, value] of Object.entries(ko)) {
      assert.deepEqual((vi[key].match(/\{[^{}]+\}/g) || []).sort(), (value.match(/\{[^{}]+\}/g) || []).sort(), key);
      if (/\.element$|\.guess\.(wood|fire|earth|metal|water)$/.test(key)) assert.equal(vi[key], value, key);
      assert.doesNotMatch(vi[key], /\p{Sc}|\b(?:VND|KRW|USD|đồng|won)\b/u, key);
    }
  }
});

test('vi keys and list lengths match Korean, known gaps do not grow', () => {
  for (const name of packs('ko')) {
    const gaps = [];
    const ko = load('ko/' + name);
    const vi = load('vi/' + name);
    compare(ko, vi, '', gaps);
    const allowed = KNOWN_GAPS[name] ?? 0;
    assert.ok(gaps.length <= allowed,
      name + ': ' + gaps.length + ' differences, allowed ' + allowed + ': ' + gaps.slice(0, 5).join(' | '));
  }
});

test('vi strings carry no Korean text or Korean money outside the listed places', () => {
  const bad = [];
  for (const name of packs('ko')) {
    for (const [path, text] of strings(load('vi/' + name), '', [])) {
      const where = name + ' ' + path;
      if (HANGUL.test(text) && !HANGUL_OK.some(rule => rule.test(where))) bad.push('hangul ' + where);
      if (KOREAN_MONEY.test(text)) bad.push('money ' + where);
    }
  }
  assert.deepEqual(bad, []);
});
