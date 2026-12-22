// Seven days with the same answers: what a returning person reads in the friend, presentation, exam
// and lover results. Lines that only repeat the person's own answer, name a score or head a block are
// facts, not advice; they may repeat and are listed in FACTS.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateDaily } from '../engine/fortune.js';
import { judgePair } from '../engine/judge.js';
import { FRIEND_KINDS, TALK_LEVELS, dayWording, diceFaces, friendKey, friendPackReady, friendRules } from './friendTalk.js';
import { WANT, OFTEN, PICKS, loverModel } from './loverTalk.js';
import { WHO, WORRIES, WHEN, READY, autoSlip, daySticks, presentKey, presentModel } from './presentTalk.js';
import { KINDS, DAYS, SIZES, examFace, examKey, examModel, howKey } from './examTalk.js';

const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const packOf = (name, lang = 'ko') => disk(`content/${lang}/_talk/${name}-talk.json`);
const fortune = Object.fromEntries([['fragments', 'fortune'], ['actions', 'actions'], ['lucky', 'lucky'], ['chemistry', 'chemistry'], ['timeline', 'timeline']]
  .map(([key, name]) => [key, disk(`content/ko/${name}.json`)]));
const FACTS = /^(?:why\.|best\.(?:am|pm|eve|night)$|word\.\w+\.lead$|talkLine\.unknown$)/;
const WEEKS = ['2026-12-22', '2026-12-29', '2027-02-26'];
const week = from => Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${from}T00:00:00Z`) + i * 864e5).toISOString().slice(0, 10));
const BIRTHS = ['1990-05-17', '1975-01-02', '2001-11-30'];
const flat = value => value.flat().filter(Boolean);
const forecasts = new Map();
const forecast = (birth, when) => {
  const id = birth + when;
  if (!forecasts.has(id)) forecasts.set(id, generateDaily({ birth, hour: 10, mode: 'general' }, when, fortune));
  return forecasts.get(id);
};

/** `advice` = keys shown that day before the wording is chosen. No sentence may return on the next day. */
function checkWeek(pack, keyOf, days, advice, label) {
  const shown = days.map(when => new Set(advice(when).filter(key => !FACTS.test(key)).map(key => {
    const text = pack[keyOf(key, when)];
    assert.equal(typeof text, 'string', `${label} ${when} ${key}`);
    return text;
  })));
  for (let i = 1; i < 7; i += 1) for (const text of shown[i]) assert.ok(!shown[i - 1].has(text), `${label} ${days[i]} repeats: ${text}`);
  const counts = {};
  for (const text of shown.flatMap(set => [...set])) counts[text] = (counts[text] || 0) + 1;
  for (const [text, count] of Object.entries(counts)) assert.ok(count <= 3, `${label} ${count} times: ${text}`);
}

test('presentation: no advice two days in a row, and the daily slip is new on each of seven days', () => {
  const pack = packOf('present');
  for (const birth of BIRTHS) for (const days of WEEKS.map(week)) {
    assert.equal(new Set(days.map(when => pack[`slip.${autoSlip(birth, when)}.text`])).size, 7);
    assert.equal(new Set(days.flatMap(when => daySticks(birth, when))).size, 21);
    for (const at of [undefined, ...WHEN]) for (const worry of [undefined, ...WORRIES]) for (const who of [undefined, ...WHO]) for (const ready of [null, ...READY]) {
      checkWeek(pack, presentKey, days, when => {
        const model = presentModel({ when: at, worry, who, ready }, forecast(birth, when));
        return flat([model.answer, model.why, model.best, model.reason, model.rest, model.word, model.todo]);
      }, `${birth} ${at} ${worry} ${who} ${ready}`);
    }
  }
});

test('exam: no advice two days in a row, and the study method is new on each of seven days', () => {
  const pack = packOf('exam');
  for (const birth of BIRTHS) for (const days of WEEKS.map(week)) {
    for (const kind of KINDS) assert.equal(new Set(days.map(when => pack[howKey(kind, examFace(birth, when))])).size, 7, `${birth} ${kind} ${days[0]}`);
    for (const day of [undefined, ...DAYS]) for (const size of [null, ...SIZES]) {
      checkWeek(pack, examKey, days, when => {
        const model = examModel({ day, size }, forecast(birth, when));
        return flat([model.answer, model.why, model.best, model.rest, model.word, model.todo]);
      }, `${birth} ${day} ${size}`);
    }
  }
});

test('friend: no advice or message two days in a row, and no dice job returns within seven days', () => {
  for (const lang of ['ko', 'vi']) {
    const pack = packOf('friend', lang);
    assert.equal(friendPackReady(pack), true); // as the screen does; vi has three wordings
    for (const birth of BIRTHS) for (const days of WEEKS.map(week)) {
      const pairs = new Map(days.map(when => [when, judgePair({ birth: '1988-08-08' }, { birth }, when, null)]));
      const jobs = days.flatMap(when => diceFaces('new', null, { pairId: birth, when }).slice(1).map(key => pack[key]));
      assert.equal(new Set(jobs).size, 35, birth);
      for (const kind of FRIEND_KINDS) for (const talk of [null, ...TALK_LEVELS]) {
        checkWeek(pack, friendKey, days, when => {
          const model = friendRules({ kind, talk }, pairs.get(when));
          return flat([model.meaning, model.talkLine, model.today, [0, 1, 2].flatMap(i => [`msg.${i}`, `msgPlain.${i}`])]);
        }, `${lang} ${birth} ${kind} ${talk}`);
        checkWeek(pack, key => key, days, when => diceFaces(kind, null, { pairId: birth, when }), `${lang} dice ${kind}`);
      }
    }
  }
});

// The two card meanings (card.N.me, card.N.you) say what a card is, like its name, so they are not listed here.
test('lover: no advice two days in a row, even when the same two cards come again', () => {
  const pack = packOf('lover');
  const scores = [null, 'good', 'caution'].map(band => band && { relation: { natal: {}, directional: { a: { band, value: 80 } } } });
  for (const days of WEEKS.map(week)) for (const paired of scores) for (const pick of PICKS) {
    for (const want of [undefined, ...WANT]) for (const often of [undefined, ...OFTEN]) {
      checkWeek(pack, key => key, days, when => {
        const model = loverModel({ want, often }, pick, paired, when);
        return flat([model.answer, model.why, model.pair, model.differ, model.todo]);
      }, `lover ${pick} ${want} ${often}`);
    }
  }
});

test('friend, presentation and exam: seven days show seven different sentences for every varied line', () => {
  for (const [name, keyOf, total] of [['friend', friendKey, 18], ['present', presentKey, 26], ['exam', examKey, 13]]) {
    const pack = packOf(name);
    const bases = Object.keys(pack).filter(key => key.endsWith('.w2')).map(key => key.slice(0, -3));
    assert.equal(bases.length, total, name);
    for (const key of bases) for (const days of WEEKS.map(week)) {
      const texts = days.map(when => pack[keyOf(key, when)]);
      assert.equal(new Set(texts).size, 7, `${name} ${key} ${days[0]}`);
      assert.equal(new Set(texts.map(text => (text.match(/\{\w+\}/g) || []).join())).size, 1, key);
    }
    assert.ok(pack[keyOf(bases[0], '1969-12-30')], name);
  }
  assert.equal(presentKey('fixed', '2026-12-22'), 'fixed');
});

test('lover keeps three wordings of a line that differ at any day index', () => {
  for (const [pack, keyOf] of [[packOf('lover'), dayWording]]) {
    const bases = Object.keys(pack).filter(key => key.endsWith('.w2')).map(key => key.slice(0, -3));
    assert.ok(bases.length > 10);
    for (const key of bases) {
      const texts = ['2026-12-22', '2026-12-23', '2026-12-24'].map(when => pack[keyOf(key, when)]);
      assert.equal(new Set(texts).size, 3, key);
      assert.equal(new Set(texts.map(text => (text.match(/\{\w+\}/g) || []).join())).size, 1, key);
      assert.ok(pack[keyOf(key, '1969-12-30')], key);
    }
    assert.ok(!Object.keys(pack).some(key => key.endsWith('.w4')));
  }
});
