// Final result data and continuation contracts. No browser/layout assertions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installEnv, SAMPLES } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { loadFortunePack, clearPackCache } from './contentClient.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetFlags, loadFlags, flag } from './flags.js';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';
import { _resetMemory, setPicksOnce, setScene, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { renderV2TodaySteps, stepFourTexts, stepThreeTexts } from './screens/v2-today-steps.js';
import { generateDaily } from '../engine/fortune.js';
import { judgeToday } from '../engine/judge.js';
import { zodiacIndex } from '../engine/zodiac.js';
import { elementOf } from '../engine/element.js';
import { readFileSync } from 'node:fs';

const has = (node, cls) => node.className?.split(' ').includes(cls);
const one = (root, cls) => root.find(node => has(node, cls));
const all = (root, cls) => root.all(node => has(node, cls));
const disk = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const picks = { spread: 'today-3', cards: ['star', 'strength', 'world'] };
const sample = SAMPLES[0];
const person = { birth: sample.birth, hour: sample.hour };
const when = sample.when;
const flush = () => new Promise(resolve => setTimeout(resolve, 0));

async function env(locale = 'ko', missing = []) {
  installEnv();
  const create = document.createElement;
  document.createElement = tag => {
    const el = create(tag);
    el.classList = { add: (...names) => { el.className = [...new Set([...el.className.split(' '), ...names])].filter(Boolean).join(' '); } };
    const query = el.querySelector.bind(el);
    el.querySelector = selector => selector === 'summary' ? el.find(n => n.tag === 'summary') : query(selector);
    return el;
  };
  const entries = new Map();
  globalThis.localStorage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key),
  };
  _resetMemory(); _resetV2Cache(); _resetFlags(); clearPackCache();
  const read = globalThis.fetch;
  globalThis.fetch = (url, opts) => missing.some(name => String(url).endsWith(`/${name}.json`))
    ? Promise.resolve({ ok: false, status: 404 }) : read(url, opts);
  await initI18n(locale);
  // The old vn screens stay covered: the flags as they were before 0601.
  if (locale === 'vi') localStorage.setItem('lumi:flagOverrides', JSON.stringify(OLD_VN_FLAGS));
  await loadFlags(locale === 'vi' ? 'VN' : 'KR');
  return entries;
}

async function mount(p = person, progress = 3) {
  const self = stampOf(p, p.cal);
  setPicksOnce('today', when, picks, null, self);
  setScene('today', when, { progress: { step: progress, card: 2 } }, null, self);
  const root = renderV2TodaySteps(p, when);
  // The screen loads its modules first; how many turns that takes depends on the Node version.
  const ready = progress === 4 ? 'v2-step--4' : 'v2-step__to4';
  for (let i = 0; i < 50 && !one(root, ready); i += 1) await flush();
  if (progress !== 4) one(root, 'v2-step__to4').click();
  const final = one(root, 'v2-step--4');
  assert.equal(final.hidden, false);
  return { root, final };
}

test('scores, sentences, chips, time flow and lucky tiles equal existing engine outputs', async () => {
  await env();
  const pack = await loadFortunePack('ko');
  const expected = generateDaily({ ...person, mode: 'general' }, when, pack);
  const before = JSON.stringify(expected);
  const { final } = await mount();
  const meters = final.all(n => n.getAttribute('role') === 'meter');
  assert.deepEqual(meters.map(n => Number(n.getAttribute('aria-valuenow'))),
    ['overall', 'work', 'money', 'love', 'health'].map(k => expected.scores[k]).concat(expected.timeline.map(s => s.score)));
  for (const meter of meters) {
    assert.equal(meter.children[0].style.width, `${meter.getAttribute('aria-valuenow')}%`);
    assert.ok(meter.getAttribute('aria-label'));
  }
  const domains = all(final, 'v2-today-result__domain');
  assert.deepEqual(domains.map(n => n.getAttribute('data-domain')), ['work', 'money', 'love', 'health']);
  for (const card of domains) assert.equal(card.children.at(-1).textContent, expected.fragments[card.getAttribute('data-domain')]);
  assert.equal(one(final, 'v2-today-result__hero').children.at(-1).textContent, expected.fragments.overall);
  assert.deepEqual(all(final, 'v2-today-result__chip').map(n => n.textContent),
    [t(`zodiac.${zodiacIndex(person.birth)}`), t(`element.${elementOf(person.birth)}`)]);
  assert.deepEqual(all(final, 'v2-today-result__slot').map(n => n.getAttribute('data-slot')), ['morning', 'afternoon', 'evening', 'night']);
  for (const item of all(final, 'v2-today-result__slot')) {
    assert.equal(item.children.at(-1).textContent, expected.timeline.find(s => s.slot === item.getAttribute('data-slot')).fragment);
  }
  const best = [...expected.timeline].sort((a, b) => b.score - a.score)[0];
  assert.deepEqual(all(final, 'v2-today-result__lucky-value').map(n => n.textContent),
    [expected.lucky.colors.join(', '), t(`today.slot.${best.slot}`), expected.lucky.numbers.join(', '), expected.lucky.menus.join(', ')]);
  assert.equal(JSON.stringify(expected), before, 'rendering must not mutate the daily result');
});

test('selected art, review, do text, shared conclusion and lower controls survive restoration', async () => {
  const entries = await env();
  const trace = judgeToday({ ...person, when }, { tarot: { spread: picks.spread, picks: picks.cards } });
  const step = disk('content/ko/_v2/step.json');
  const cards = stepThreeTexts(step, disk('content/ko/_v2/tarot.json'), trace);
  const { final } = await mount();
  assert.equal(one(final, 'v2-step__final').textContent, stepFourTexts(step, trace).final);
  assert.equal(one(final, 'rc41-do-today').textContent, cards[1].meaning);
  const review = one(final, 'v2-step__card-review');
  assert.equal(review.getAttribute('open'), null);
  assert.deepEqual(all(review, 'v2-step__mean').map(n => n.textContent), cards.map(c => c.meaning));
  assert.equal(all(final, 'v2-step__mini').length, 3);
  const roles = final.children.map(n => n.getAttribute('data-role')).filter(Boolean);
  assert.ok(roles.includes('share'));
  assert.ok(roles.includes('doneLine'));
  assert.ok(roles.includes('tomorrow'));
  assert.ok(roles.includes('calendar'));
  assert.ok(roles.includes('goHome'));
  const saved = () => [...entries].filter(([key]) => /^lumi:(action|plan):today:/.test(key));
  const before = saved();
  const root = renderV2TodaySteps(person, when);
  await flush();
  const restored = one(root, 'v2-step--4');
  assert.equal(restored.children[1], one(restored, 'v2-today-result__hero'));
  assert.equal(one(restored, 'rc41-why').getAttribute('open'), null);
  assert.ok(restored.children.indexOf(one(restored, 'rc41-revisit')) > restored.children.indexOf(one(restored, 'rc41-together')));
  assert.deepEqual(saved(), before, 'reopening must retain action and plan records');
  assert.equal(readAction('today', when, null, stampOf(person)).progress.step, 4);
});

test('missing timeline and lucky packs omit those sections without fabricating values', async () => {
  await env('ko', ['timeline', 'lucky']);
  const { final } = await mount();
  assert.equal(one(final, 'v2-today-result__timeline'), null);
  assert.equal(one(final, 'v2-today-result__lucky'), null);
  assert.equal(all(final, 'v2-today-result__domain').length, 4);
  assert.ok(one(final, 'rc41-do-today'));
  assert.ok(one(final, 'rc41-why'));
});

test('two possible lunar birthdays omit daily values instead of choosing a candidate', async () => {
  await env();
  const p = { birth: '1995-09-09', calendar: 'lunar', leapMonth: null,
    lunarDate: '1995-08-15', birthCandidates: ['1995-09-09', '1995-10-09'] };
  const { final } = await mount(p);
  assert.equal(final.all(n => n.getAttribute('role') === 'meter').length, 0);
  assert.equal(one(final, 'v2-today-result__domains'), null);
  assert.equal(one(final, 'v2-today-result__timeline'), null);
  assert.equal(one(final, 'v2-today-result__lucky'), null);
  assert.equal(one(final, 'v2-today-result__chips'), null);
  assert.ok(one(final, 'v2-step__final').textContent);
  assert.equal(all(final, 'v2-step__mini').length, 3);
});

test('Vietnamese packs render with country flags off and no Korean labels; tomorrow note comes from the vi pack', async () => {
  await env('vi');
  const { final } = await mount();
  assert.equal(flag('v2Share'), false);
  assert.equal(flag('v2Calendar'), false);
  assert.equal(final.find(n => n.getAttribute('data-role') === 'share'), null);
  assert.ok(final.find(n => n.getAttribute('data-role') === 'tomorrow'));
  assert.equal(one(final, 'v2-cal-btn'), null);
  assert.equal(/[가-힣]/.test(final.textContent), false);
  assert.equal(/today\.|domain\.|element\.|v2steps\.|personDetail\./.test(final.textContent), false);
  assert.ok(final.textContent.includes(disk('i18n/vi.json').today.goodTime));
  assert.deepEqual(all(final, 'v2-today-result__lucky-tile').map(n => n.getAttribute('data-lucky')), ['color', 'time', 'number', 'menu'],
    'Vietnamese lucky values come from the vi pack (no Hangul, checked above)');
});
