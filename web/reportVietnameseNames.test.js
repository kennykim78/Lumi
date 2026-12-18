import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fillTemplate } from '../engine/template.js';
import { generateReport } from '../engine/relationship.js';
import { personFromRaw } from '../engine/person.js';
import { maskSelf, unmaskSelf, nameAnswers, reportSentencePair, reportSentenceAnswers } from './reportNames.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const vi = JSON.parse(read('i18n/vi.json'));
const ko = JSON.parse(read('i18n/ko.json'));
const app = read('web/app.js');
function appFunction(name, dependencies) {
  const start = app.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  const end = app.indexOf('\n}', start) + 2;
  return Function(...Object.keys(dependencies), `return (${app.slice(start, end)});`)(...Object.values(dependencies));
}
function labelsFor(language = 'vi', selfName = '', knownPeople = []) {
  const dict = language === 'vi' ? vi : ko;
  const t = key => key.split('.').reduce((v, k) => v?.[k], dict);
  return appFunction('reportNameLabels', {
    getAnonId: () => 'anon_self-1234', selfDisplayName: () => selfName || t('me'),
    t, getLanguage: () => language, getSelfName: () => selfName, listPeople: () => knownPeople,
  })({ sentence: true });
}
const pair = {
  a: { id: 'p:1990-05-17:', birth: '1990-05-17', nickname: vi.me },
  b: { id: 'p:1992-07-16:', birth: '1992-07-16', nickname: vi.couple.partnerBond },
  ctx: '2026-12-18', situation: 'bond',
};

test('vi report uses sentence pronouns for generated names and keeps pair IDs and input intact', () => {
  const labels = labelsFor();
  assert.equal(labels.selfLabel, 'bạn');
  assert.equal(labels.otherLabel, 'người ấy');
  const snapshot = JSON.stringify(pair);
  const display = reportSentencePair(pair, labels);
  assert.equal(display.a.nickname, 'bạn');
  assert.equal(display.b.nickname, 'người ấy');
  assert.equal(display.a.id, pair.a.id);
  assert.equal(display.b.id, pair.b.id);
  assert.equal(JSON.stringify(pair), snapshot);
  const sentence = 'Trong tình yêu, {A} hãy thử lắng nghe. {A} điều tiết {B}.';
  assert.equal(fillTemplate(sentence, display.a, display.b), 'Trong tình yêu, bạn hãy thử lắng nghe. bạn điều tiết người ấy.');
});

test('vi archive replaces known generated labels only; explicit names and pin are preserved', () => {
  const labels = labelsFor();
  const display = reportSentencePair(pair, labels);
  const stored = { report: { score: 71, header: 'Tôi × Bạn bè', sections: [{ text: 'Trong tình yêu, Tôi hãy thử lắng nghe. Tôi khác Bạn bè.' }] } };
  const snapshot = JSON.stringify(stored);
  const out = reportSentenceAnswers(nameAnswers(stored, pair, labels), pair, display, labels);
  assert.equal(out.report.header, 'Bạn × người ấy');
  assert.equal(out.report.sections[0].text, 'Trong tình yêu, bạn hãy thử lắng nghe. Bạn khác người ấy.');
  assert.equal(out.report.score, 71);
  assert.equal(JSON.stringify(stored), snapshot);
});

test('real names including fallback words, substrings and regular-expression characters survive', () => {
  for (const nickname of ['Linh', 'Tôi An', 'Nguyễn Tôi', 'Tôi', 'Bạn bè', 'Người ấy', 'A.(B)+']) {
    const actual = { ...pair, b: { ...pair.b, id: 'named-person', nickname } };
    const labels = labelsFor('vi', '', [actual.b]);
    const display = reportSentencePair(actual, labels);
    assert.equal(display.b, actual.b);
    const out = reportSentenceAnswers({ text: `Gặp ${nickname}.` }, actual, display, labels);
    assert.equal(out.text, `Gặp ${nickname}.`);
    // An existing saved name can be selected through the birth-only entry route.
    const selected = { ...actual, b: { ...actual.b, id: pair.b.id } };
    assert.equal(reportSentencePair(selected, labels).b.nickname, nickname);
  }
  const namedSelf = { ...pair, a: { ...pair.a, nickname: 'linh' } };
  const labels = labelsFor('vi', 'linh');
  const display = reportSentencePair(namedSelf, labels);
  assert.equal(reportSentenceAnswers({ text: 'linh và người ấy.' }, namedSelf, display, labels).text, 'linh và người ấy.');
  const typedSelf = { ...pair, a: { ...pair.a, id: `p:${pair.a.birth}:${vi.me}` } };
  assert.equal(reportSentencePair(typedSelf, labelsFor()).a, typedSelf.a);
  const unnamedForm = { ...pair, a: { ...pair.a, nickname: vi.couple.personA } };
  assert.equal(reportSentencePair(unnamedForm, labelsFor()).a.nickname, 'bạn');
});

test('unnamed legacy IDs use vi pronouns before display and never leak', () => {
  const labels = labelsFor();
  const unnamed = { a: { id: 'anon_old-1234' }, b: { id: 'member-12345' } };
  const display = reportSentencePair(unnamed, labels);
  const out = reportSentenceAnswers(nameAnswers({ text: 'anon_old-1234 khác member-12345.' }, unnamed, labels), unnamed, display, labels);
  assert.equal(out.text, 'Bạn khác người ấy.');
  const mixed = { a: unnamed.a, b: pair.b };
  const mixedOut = reportSentenceAnswers(nameAnswers({ text: 'anon_old-1234 khác Bạn bè. {ZODIAC_A}.' }, mixed, labels), mixed, reportSentencePair(mixed, labels), labels);
  assert.equal(mixedOut.text, 'Bạn khác người ấy. {ZODIAC_A}.');
});

test('every vi report advice template substitutes the corrected names', () => {
  const labels = labelsFor();
  const display = reportSentencePair(pair, labels);
  const pack = JSON.parse(read('content/vi/report.json'));
  const leaves = value => typeof value === 'string' ? [value]
    : value && typeof value === 'object' ? Object.values(value).flatMap(leaves) : [];
  const advice = leaves(pack).filter(text => /\{[AB]\} hãy/.test(text));
  assert.equal(advice.length, 69);
  for (const text of advice) {
    const rendered = fillTemplate(text, display.a, display.b);
    assert.doesNotMatch(rendered, /Tôi hãy|Bạn bè hãy|\{[AB]\}/);
    assert.match(rendered, /(?:bạn|người ấy) hãy/);
  }
});

test('vi report generation keeps numeric engine results while fixing fresh name substitutions', () => {
  const labels = labelsFor();
  const raw = { ...pair, a: personFromRaw(pair.a), b: personFromRaw(pair.b) };
  const display = reportSentencePair(raw, labels);
  const pack = { report: JSON.parse(read('content/vi/report.json')) };
  const old = generateReport(raw.a, raw.b, raw.ctx, pack, undefined, raw.situation);
  const fresh = unmaskSelf(generateReport(maskSelf(display.a, labels, { mine: true }), maskSelf(display.b, labels), raw.ctx, pack, undefined, raw.situation), labels);
  const numbers = value => typeof value === 'number' ? value
    : Array.isArray(value) ? value.map(numbers)
      : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, numbers(v)])) : null;
  assert.deepEqual(numbers(fresh), numbers(old));
  assert.doesNotMatch(JSON.stringify(fresh), /Tôi|Bạn bè/);
});

test('ko names and serialized answers retain the original exact output', () => {
  const labels = labelsFor('ko');
  const koreanPair = { a: { id: 'anon_self-1234' }, b: { id: 'member-12345', nickname: '김 나' } };
  assert.equal(reportSentencePair(koreanPair, labels), koreanPair);
  const original = nameAnswers({ text: 'anon_self-1234이/가 김 나와/과' }, koreanPair, labels);
  const out = reportSentenceAnswers(original, koreanPair, koreanPair, labels);
  assert.equal(out, original);
  assert.equal(JSON.stringify(out), JSON.stringify(original));
  // A nameless partner inside Korean report sentences is 「상대」 (「이름 없음님」 read as a name).
  assert.deepEqual(labels, { selfId: 'anon_self-1234', selfLabel: ko.me, otherLabel: ko.v2steps.namePlaceholder, pronoun: ko.me });
});
