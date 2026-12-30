// The plays open in every language: app.js and join.js gate them by feature flag only.
// Both files start the app when imported, so the conditions are read from source instead of mounted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const app = source('./app.js'), join = source('./join.js');
const FLAGS = ['v2TodayTalk', 'v2Play', 'v2PlayInvite', 'v2GroupTalk'];

test('no play flag is tied to a language', () => {
  for (const flag of FLAGS) {
    const lines = `${app}\n${join}`.split('\n').filter(line => line.includes(`flag('${flag}')`));
    assert.ok(lines.length, `${flag}: condition not found`);
    for (const line of lines) assert.doesNotMatch(line, /getLanguage\(\)/, line.trim());
  }
});

test('work, school and one-tap entries have no language condition', () => {
  for (const line of app.split('\n').filter(row => /openWorkTalk\(|SCHOOL_TALKS\)\)/.test(row))) {
    assert.doesNotMatch(line, /getLanguage\(\)/, line.trim());
  }
  assert.ok(!/if \(getLanguage\(\) === 'ko'\) \{\s*for \(const \[key, name\] of Object\.entries\(SCHOOL_TALKS\)/.test(app));
  const birthless = app.match(/function birthlessTalk\(\) \{[^}]*\}/)?.[0];
  assert.ok(birthless);
  assert.doesNotMatch(birthless, /getLanguage/);
});

test('the group play packs of every other language hold no Korean text', () => {
  const words = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(words) : [];
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) for (const name of ['lobby', 'balloon', 'parts', 'ideal-type']) {
    const pack = JSON.parse(source(`../content/${lang}/_play/${name}.json`));
    assert.doesNotMatch(words(pack.buckets).join('\n'), /[가-힣]/u, `${lang} ${name}`);
  }
});
