// Real event handlers and captured pre-F1/F2 sources, disk-only requests.
// Unverified here: browser layout, real clipboard permissions and visual fidelity.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { FakeNode, walk, byClass, serialize } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetFlags, _setFlagsForTest, flag, V2_ART_ANIMALS } from './flags.js';
import { _resetV2Cache } from './v2Pack.js';
import { _resetMemory, setScene, readAction, clearActions } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { pairDeckId } from '../engine/tarot2/spread.js';
import { renderV2CoupleSteps, coupleStepTexts, judgeCouple } from './screens/v2-couple-steps.js';
import { mountFriendTalk } from './screens/v2-friend-talk.js';
import { throwDice, friendScore, friendSet, diceFaces, friendKey, starTurn } from './friendTalk.js';
import { Mascot } from './ui/mascot.js';
import { loadFriendTalkPack } from './v2Pack.js';
import { resultBasis } from './resultBasis.js';
import { beforeFriendGroupTalk } from '../tools/measure/0540-friend-group-talk.mjs';
import { beforeVietnameseTalk } from '../tools/measure/0541-vietnamese-talk.mjs';

class Node extends FakeNode {
  constructor(tag) { super(tag); this.value = ''; this.id = ''; }
  dispatchEvent(event) { for (const fn of this.listeners[event.type] || []) fn(event); return true; }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1);
    this.parentNode = null;
  }
  appendChild(child) { child.remove?.(); return super.appendChild(child); }
  append(...children) { for (const child of children) this.appendChild(child); }
  insertBefore(child, reference) {
    child.remove?.();
    const index = this.children.indexOf(reference);
    this.children.splice(index < 0 ? this.children.length : index, 0, child);
    child.parentNode = this;
    return child;
  }
  replaceChild(child, old) { this.insertBefore(child, old); old.remove(); return old; }
  removeChild(child) { child.remove(); return child; }
  hasAttribute(key) { return this.getAttribute(key) !== undefined; }
  get nextSibling() { return this.parentNode?.children[this.parentNode.children.indexOf(this) + 1] || null; }
  get nextElementSibling() { return this.nextSibling; }
  get firstChild() { return this.children[0] || null; }
  matches(selector) {
    const attr = [...selector.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)];
    if (attr.some(([, key, value]) => value === undefined ? !this.hasAttribute(key) : (this.getAttribute(key) ?? this[key]) !== value)) return false;
    selector = selector.replace(/\[[^\]]*\]/g, '');
    const id = selector.match(/#([\w-]+)/)?.[1];
    if (id && this.id !== id) return false;
    const classes = [...selector.matchAll(/\.([\w-]+)/g)].map(m => m[1]);
    if (classes.some(cls => !this.className.split(' ').includes(cls))) return false;
    const tag = selector.split(/[.#\[:\s>+~]/)[0] || undefined;
    return !tag || this.tag === tag;
  }
  querySelectorAll(selector) {
    const direct = selector.startsWith(':scope > ');
    return (direct ? this.children : walk(this).slice(1)).filter(n => n.matches(selector.replace(':scope > ', '')));
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  closest(selector) { return this.matches(selector) ? this : this.parentNode?.closest(selector); }
}


const disk = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const person = { birth: '1990-05-17', hour: 10 }, partner = { birth: '1985-12-24', name: '지훈' }, when = '2026-12-21';
const self = stampOf(person, person.cal), pairId = pairDeckId(`p:${person.birth}`, `p:${partner.birth}`);
const one = (root, cls) => byClass(root, cls)[0];
const act = (root, id) => walk(root).find(n => n.getAttribute('data-friend-action') === id);
const chat = root => one(root, 'v2-friend-talk');
const step = root => chat(root)?.getAttribute('data-friend-step');
const flush = () => new Promise(resolve => setTimeout(resolve, 0));
const saved = (date = when) => readAction('couple', date, pairId, self);
const requests = [];
async function env({ on = true, locale = 'ko', entry = false, failPack = false, blocked = false } = {}) {
  installEnv();
  document.createElement = tag => new Node(tag);
  document.createElementNS = (_, tag) => new Node(tag);
  document.createTextNode = value => Object.assign(new Node('#text'), { textContent: value });
  globalThis.location = { hash: '' };
  if (blocked) globalThis.localStorage = { getItem() { throw Error('blocked'); }, setItem() { throw Error('blocked'); } };
  _resetFlags(); _resetV2Cache(); _resetMemory();
  _setFlagsForTest({ v2FriendTalk: on, v2Category4: entry, v2EntryScreens: entry });
  await initI18n(locale);
  const read = fetch; requests.length = 0;
  globalThis.fetch = async (url, options) => {
    requests.push({ url: String(url), options });
    return failPack && String(url).includes('friend-talk.json') ? { ok: false } : read(url, options);
  };
}
async function mount({ face = 'friend', room = false, entry = false, date = when, render = renderV2CoupleSteps, friend = partner } = {}) {
  const root = render(person, date, { partner: friend, face, ...(room ? { room: { resumeFace: face || 'none', onLeave() {} } } : {}) });
  await flush(); await flush();
  if (chat(root)) return root;               // opened again on the same day: today's chat stands first
  if (entry) {
    one(root, 'entry-couple__dice').click();
    for (const card of byClass(root, 'entry-couple__card')) card.click();
    one(root, 'entry-couple__view').click();
  } else if (!room) {
    if (face === 'work') walk(root).find(n => n.getAttribute('data-face') === 'work').click();
    one(root, 'v2-steps__face-start').click();
  }
  await flush(); await flush(); return root;
}

test('friend talk: code default off, kr on, vn off', async () => {
  _resetFlags(); assert.equal(flag('v2FriendTalk'), false);
  for (const [country, on] of [['kr', true], ['vn', false]]) assert.equal(disk(`locale/${country}/config.json`).features.v2FriendTalk, on);
});
test('a nameless friend gets copy sentences that do not address the placeholder', async () => {
  await env(); const root = renderV2CoupleSteps(person, when, { partner: { birth: partner.birth }, face: 'friend' });
  await flush(); one(root, 'v2-steps__face-start').click(); await flush(); await flush();
  act(root, 'seeNow').click();
  const pack = disk('content/ko/_talk/friend-talk.json');
  for (const index of [0, 1, 2]) assert.equal(act(root, `msg-${index}`).textContent, pack[friendKey(`msgPlain.${index}`, when)]);
});
test('flag off produces byte-identical DOM and action records to captured earlier source', async () => {
  const file = 'web/screens/v2-couple-steps.js';
  const previous = beforeFriendGroupTalk(file, readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  const base = new URL('./screens/v2-couple-steps.js', import.meta.url);
  const resolved = previous.replace(/(['"])(\.\.?\/[^'"\n]+\.js)\1/g, (_, quote, path) => quote + new URL(path, base).href + quote);
  const old = await import('data:text/javascript;base64,' + Buffer.from(resolved).toString('base64'));
  for (const entry of [false, true]) for (const face of ['friend', 'lover', ...(entry ? [] : ['work']), null]) {
    await env({ on: false, entry }); const current = await mount({ face, entry });
    const dom = JSON.stringify(serialize(current)), record = JSON.stringify(saved());
    assert.equal(chat(current), undefined); assert.ok(requests.every(r => !r.url.includes('friend-talk.json')));
    await env({ on: false, entry }); const earlier = await mount({ face, entry, render: old.renderV2CoupleSteps });
    assert.equal(JSON.stringify(serialize(earlier)), dom, `${face}/${entry}`); assert.equal(JSON.stringify(saved()), record);
  }
});
test('only supported solo friend can enter, including the existing entry screen', async () => {
  for (const options of [{ face: 'lover' }, { face: 'work' }, { face: null }, { room: true }]) {
    await env(options); const root = await mount(options);
    assert.equal(chat(root), undefined, JSON.stringify(options)); assert.ok(requests.every(r => !r.url.includes('friend-talk.json')));
  }
  await env({ entry: true }); const root = await mount({ entry: true }); assert.equal(step(root), 'kind');
  assert.equal(requests.filter(r => r.url.includes('friend-talk.json')).length, 1);
});

const assertVietnamese = root => {
  const copy = walk(root).filter(n => n.tag !== 'style').flatMap(n =>
    [n._text, n.getAttribute('aria-label'), n.getAttribute('aria-valuetext'), n.getAttribute('title')]).filter(Boolean).join('\n');
  assert.doesNotMatch(copy, /\p{Script=Hangul}|\{\w+\}|v2friendtalk\./u);
};

test('friend mounts through both entries in every other language and has no Korean at any stage or result', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) for (const entry of [false, true]) for (const name of ['Minh', '']) {
    await env({ locale: lang, entry });
    const root = await mount({ entry, friend: { ...partner, name } });
    assert.equal(step(root), 'kind', lang); assertVietnamese(root);
    assert.ok(requests.some(r => r.url.includes(`/content/${lang}/_talk/friend-talk.json`)), lang);
    assert.ok(requests.every(r => !r.url.includes('/content/ko/')));
    for (const id of ['new', 'ok', 'no', 'throw', 'keep-1', 'keepOk']) {
      act(root, id).click(); assertVietnamese(root);
    }
    assert.equal(step(root), 'result');
    const pack = disk(`content/${lang}/_talk/friend-talk.json`);
    assert.ok(chat(root).textContent.includes(pack.disagree));
    for (const i of [0, 1, 2]) assert.equal(act(root, `msg-${i}`).textContent,
      name ? pack[friendKey(`msg.${i}`, when)].replace('{name}', name) : pack[friendKey(`msgPlain.${i}`, when)]);
    assert.deepEqual(saved().talk.dice, throwDice(pairId, when));
    assert.equal(one(root, 'v2-friend-talk__ring').textContent, String(friendScore(judgeCouple(person, partner, when)).value));
  }
});

test('lover and coworker chats open from the couple steps in every other language', async () => {
  for (const lang of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) for (const [face, file, first] of [['lover', 'lover-talk', 'heart'], ['work', 'coworker-talk', 'boss']]) {
    await env({ locale: lang });
    _setFlagsForTest({ v2LoverTalk: true, v2CoworkerTalk: true });
    const root = await mount({ face, friend: { ...partner, name: 'Minh' } });
    const opened = () => walk(root).some(n => n.getAttribute('data-talk-action') === first);
    for (let i = 0; i < 100 && !opened(); i += 1) await new Promise(done => setTimeout(done, 10));
    assert.ok(opened(), `${lang} ${face}`);
    assert.ok(requests.some(r => r.url.includes(`/content/${lang}/_talk/${file}.json`)), `${lang} ${face}`);
    assert.ok(requests.every(r => !r.url.includes('/content/ko/')), `${lang} ${face}`);
    assertVietnamese(root);
  }
});

test('Vietnamese friend quick result and pack failure keep localized copy', async () => {
  await env({ locale: 'vi' });
  const root = await mount({ friend: { ...partner, name: 'Minh' } });
  act(root, 'seeNow').click(); assert.equal(step(root), 'result'); assertVietnamese(root);
  await env({ locale: 'vi', failPack: true });
  const fallback = await mount({ friend: { ...partner, name: 'Minh' } });
  assert.equal(chat(fallback), undefined); assertVietnamese(fallback);
});

test('Korean friend DOM and saved records remain byte-identical to pre-V1 throughout the chat', async () => {
  const file = 'web/screens/v2-couple-steps.js', base = new URL('./screens/v2-couple-steps.js', import.meta.url);
  const previous = beforeVietnameseTalk(file, readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  const resolved = previous.replace(/(['"])(\.\.?\/[^'"\n]+\.js)\1/g, (_, quote, path) => quote + new URL(path, base).href + quote);
  const old = await import('data:text/javascript;base64,' + Buffer.from(resolved).toString('base64'));
  for (const entry of [false, true]) {
    const capture = async render => {
      await env({ entry }); const root = await mount({ entry, render });
      const snapshots = [], take = () => snapshots.push([JSON.stringify(serialize(root)), JSON.stringify(saved())]);
      take();
      for (const id of ['new', 'ok', 'no', 'throw', 'keep-1', 'keepOk']) { act(root, id).click(); take(); }
      return snapshots;
    };
    assert.deepEqual(await capture(renderV2CoupleSteps), await capture(old.renderV2CoupleSteps));
  }
});
test('full flow restores every stage and keeps score/cards fixed; disagreement changes only order', async () => {
  await env(); let root = await mount(); const picks = structuredClone(saved().picks);
  act(root, 'new').click(); root = await mount(); assert.equal(step(root), 'talk');
  const slider = one(root, 'v2-friend-talk__slider'); slider.value = '4'; slider.dispatchEvent({ type: 'input' });
  root = await mount(); assert.equal(one(root, 'v2-friend-talk__slider').value, '4');
  act(root, 'ok').click(); root = await mount(); assert.equal(step(root), 'guess');
  act(root, 'no').click(); root = await mount(); assert.equal(step(root), 'dice');
  act(root, 'throw').click(); const dice = structuredClone(saved().talk.dice);
  assert.deepEqual(dice, throwDice(pairId, when)); assert.equal(saved().tool.rolled, true);
  act(root, 'keep-1').click(); root = await mount(); assert.equal(step(root), 'keep'); assert.equal(saved().talk.keep, 1);
  act(root, 'keepOk').click(); root = await mount(); assert.equal(step(root), 'result');
  assert.deepEqual(saved().picks, picks); assert.deepEqual(saved().talk.dice, dice);
  const blocks = walk(chat(root)).filter(n => n.getAttribute('data-friend-block')).map(n => n.getAttribute('data-friend-block'));
  assert.deepEqual(blocks, ['dice', 'scene', 'score', 'chart-elements', 'need', ...(stays(when) ? ['stair'] : []), 'why', 'kept', 'messages', 'arrows', 'bToA', 'aToB', 'talk', 'match', 'today']);
  assert.ok(chat(root).textContent.includes(disk('content/ko/_talk/friend-talk.json').disagree));
  const paired = judgeCouple(person, partner, when), rows = coupleStepTexts(disk('content/ko/_v2/step.json'), paired.relation, null, null, 'friend',
    { alt: disk('content/ko/_v2/couplealt.json'), pairId, date: when });
  for (const [block, row] of [['aToB', 'tension'], ['bToA', 'flow']]) {
    assert.ok(walk(chat(root)).find(n => n.getAttribute('data-friend-block') === block).textContent.includes(rows.find(r => r.step === row).body));
  }
  // The heading must name the true direction: aToB is what the friend gives me.
  const headings = disk('i18n/ko.json').v2friendtalk, rawNames = disk('content/ko/_talk/friend-talk.json');
  const names = strictKeys(rawNames, Object.keys(rawNames), 'v2FriendTalk: friend-talk.ko headings');
  assert.ok(names['head.aToB'].startsWith('{name}') && headings.bToA !== headings.aToB);
  assert.ok(!names['head.bToA'].startsWith('{name}'));
  assert.ok(one(root, 'v2-friend-talk__ring').textContent.includes(String(friendScore(paired).value)));
  assert.equal(walk(root).find(n => n.getAttribute('href') === '#/party').tag, 'a');
  const axes = byClass(chat(root), 'v2-friend-talk__axis');
  assert.deepEqual(axes.map(n => n.getAttribute('data-axis')), ['zodiac', 'element', 'saju', 'star']);
  for (const row of axes) assert.ok(row.children[2].textContent && ['85%', '60%', '40%'].includes(row.children[1].children[0].style.width));
  root = await mount({ date: '2026-12-22' }); assert.equal(step(root), 'kind');
});
test('same-day reload opens today\'s lover chat again, not for another relation or day', async () => {
  const reload = async (date = when, opts = {}) => { const root = renderV2CoupleSteps(person, date, opts); await flush(); await flush(); await flush(); return root; };
  const talking = root => walk(root).some(n => n.getAttribute('data-talk-action'));
  for (const entry of [false, true]) {
    await env({ entry }); _setFlagsForTest({ v2FriendTalk: true, v2LoverTalk: true, v2Category4: entry, v2EntryScreens: entry });
    let root = await mount({ face: 'lover', entry });
    if (!entry) { walk(root).find(n => n.getAttribute('data-face') === 'lover').click(); }
    await flush(); await flush();
    walk(root).find(n => /^(?!back)/.test(n.getAttribute('data-talk-action') || '') && n.getAttribute('data-talk-action')).click();
    const talk = JSON.stringify(saved().progress.talk.lover);
    root = await reload(); assert.ok(talking(root), 'lover chat reopens'); assert.equal(JSON.stringify(saved().progress.talk.lover), talk);
    assert.ok(talking(await reload(when, { face: 'lover' })));
    assert.equal(talking(await reload(when, { face: 'friend' })), false);
    assert.equal(talking(await reload('2026-12-23')), false);
  }
});
test('same-day reload without a partner opens today\'s chat first, mid-chat and finished; back still leads to the start', async () => {
  const reload = async (date = when, opts = {}) => { const root = renderV2CoupleSteps(person, date, opts); await flush(); await flush(); await flush(); return root; };
  for (const entry of [false, true]) {
    await env({ entry });
    assert.equal(chat(await reload()), undefined);
    let root = await mount({ entry }); act(root, 'new').click();
    root = await reload(); assert.equal(step(root), 'talk');
    for (const id of ['ok', 'no', 'throw', 'keep-1', 'keepOk']) act(root, id).click();
    const score = one(root, 'v2-friend-talk__ring').textContent, talk = JSON.stringify(saved().talk);
    root = await reload(); assert.equal(step(root), 'result');
    assert.equal(one(root, 'v2-friend-talk__ring').textContent, score); assert.equal(JSON.stringify(saved().talk), talk);
    assert.ok(chat(root).textContent.includes(disk('content/ko/_talk/friend-talk.json').again));
    // Only the pair key the action store already has is kept: no name, no hour.
    const kept = readAction('friend', when, null, self);
    assert.deepEqual(kept.progress, { pairId });
    act(root, 'back').click(); assert.equal(chat(root), undefined);
    assert.equal(entry ? one(root, 'entry-screen').hidden : one(root, 'v2-skeleton__target').hidden, false);
    assert.equal(one(root, 'v2-skeleton__target-input').value.replace(/\D/g, ''), pairId.split('|').find(id => id !== 'p:' + person.birth).slice(2).replaceAll('-', ''), 'the other birth survives reload + back');
    // Another person, another relation or another day does not open this chat.
    for (const opts of [{ face: 'lover' }, { partner: { birth: '1991-03-02' } }]) assert.equal(chat(await reload(when, opts)), undefined);
    assert.equal(chat(await reload('2026-12-22')), undefined);
  }
  await env(); let root = await mount(); act(root, 'new').click();
  await mount({ face: 'work', friend: { birth: '1991-03-02' } });
  assert.equal(chat(await reload()), undefined, 'the relation seen last was not a friend');
  await env(); root = await mount(); act(root, 'new').click();
  _setFlagsForTest({ v2FriendTalk: false }); assert.equal(chat(await reload()), undefined);
});
test('one bar as in the mock: head row steps aside, six dots follow the step, its back button leaves the chat', async () => {
  await env(); const root = await mount();
  const head = one(root, 'v2-steps__head'), on = () => one(root, 'v2-friend-talk__dots').children.filter(n => n.getAttribute('data-on') === 'true').length;
  assert.equal(head.hidden, true); assert.equal(one(root, 'v2-friend-talk__dots').children.length, 6);
  const counts = [on()];
  for (const id of ['new', 'ok', 'no', 'throw', 'keep-1', 'keepOk']) { act(root, id).click(); counts.push(on()); }
  assert.deepEqual(counts, [1, 2, 3, 4, 4, 4, 6]);
  // No button to the old screen: the steps stay only as the fallback for a pack that fails to load.
  assert.equal(act(root, 'legacy'), undefined);
  const again = await mount(); act(again, 'back').click();
  assert.equal(one(again, 'v2-steps__head').hidden, false); assert.equal(chat(again), undefined);
});
test('every question skips; see now seeds first die; talk now preserves picks and dice', async () => {
  for (const stage of ['kind', 'talk', 'guess', 'dice', 'keep']) {
    await env(); const root = await mount();
    for (const current of ['kind', 'talk', 'guess', 'dice']) {
      if (step(root) === stage) break;
      act(root, current === 'dice' ? 'throw' : 'skip').click();
    }
    assert.equal(step(root), stage); act(root, 'seeNow').click(); assert.equal(step(root), 'result');
    assert.equal(saved().talk.keep, 0); assert.deepEqual(saved().talk.dice, throwDice(pairId, when));
    const record = structuredClone(saved()); act(root, 'talkNow').click(); assert.equal(step(root), 'kind');
    act(root, 'skip').click(); act(root, 'skip').click(); act(root, 'skip').click();
    // As in the approved mock, the dice steps have no skip of their own.
    assert.equal(step(root), 'dice'); assert.equal(act(root, 'skip'), undefined);
    act(root, 'throw').click(); assert.equal(act(root, 'skip'), undefined);
    act(root, 'keep-0').click(); act(root, 'keepOk').click();
    assert.equal(step(root), 'result'); assert.deepEqual(saved().talk.dice, record.talk.dice); assert.deepEqual(saved().picks, record.picks);
  }
});
test('local state merges with tool, clipboard only, arbitrary names remain text, blocked storage works', async () => {
  await env({ blocked: true }); setScene('couple', when, { tool: { revealed: true, custom: 7 } }, pairId, self);
  const root = await mount(); act(root, 'seeNow').click();
  assert.deepEqual(saved().tool, { rolled: true, revealed: true, custom: 7 });
  // Node 20 (CI) has no global navigator.
  const addedNavigator = !globalThis.navigator;
  if (addedNavigator) Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  const copied = [], oldClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async value => copied.push(value) } });
  try {
    act(root, 'msg-0').click(); await flush();
    assert.deepEqual(copied, [disk('content/ko/_talk/friend-talk.json')[friendKey('msg.0', when)].replace('{name}', '지훈')]); assert.equal(saved().talk.msg, 0);
    assert.ok(chat(root).textContent.includes(t('v2friendtalk.copied')));
    navigator.clipboard.writeText = async () => { throw Error('denied'); };
    act(root, 'msg-1').click(); await flush(); assert.ok(chat(root).textContent.includes(t('v2friendtalk.copyFailed')));
    assert.equal(saved().talk.msg, 0);
    // Denied clipboard but the textarea fallback works (some in-app browsers): the pick is copied and saved.
    const create = document.createElement, oldExec = document.execCommand;
    document.createElement = tag => Object.assign(create.call(document, tag), tag === 'textarea' ? { select() {} } : {});
    document.execCommand = () => true;
    const oldBody = document.body; document.body = { appendChild() {}, removeChild() {} };
    try {
      act(root, 'msg-2').click(); await flush();
      assert.equal(saved().talk.msg, 2);
    } finally { document.createElement = create; document.execCommand = oldExec; document.body = oldBody; }
  } finally { if (oldClipboard) Object.defineProperty(navigator, 'clipboard', oldClipboard); else delete navigator.clipboard; if (addedNavigator) delete globalThis.navigator; }
  assert.ok(requests.every(r => new URL(r.url).protocol === 'file:' && !new URL(r.url).search && !r.options?.body));
  assert.doesNotMatch(JSON.stringify(saved().talk), /지훈|birth|name/);
  clearActions(); assert.equal(saved().talk, undefined);
});
test('pack failure preserves legacy route; no numeric score renders no ring', async () => {
  await env({ failPack: true }); const root = await mount();
  assert.equal(chat(root), undefined); assert.ok(walk(root).some(n => n.getAttribute('data-couple-step')));
  await env(); const paired = judgeCouple(person, partner, when); paired.relation.natal.aToB = null;
  setScene('couple', when, { talk: { step: 'result' } }, pairId, self);
  const body = document.createElement('div');
  mountFriendTalk({ body, steps: [], paired, labels: { me: '나', them: '<img onerror=x>' }, pairId, when, self,
    scene: {}, onLegacy() {}, pack: disk('content/ko/_talk/friend-talk.json') });
  assert.equal(one(body, 'v2-friend-talk__ring'), undefined);
  assert.ok(body.textContent.includes(disk('content/ko/_talk/friend-talk.json').scoreUnknown));
  assert.equal(walk(body).filter(n => n.tag === 'img').length, 0);
  assert.ok(act(body, 'msg-0').textContent.startsWith('<img onerror=x>, '));
});
test('malformed pack falls back before mounting; late pack cannot reopen a screen after back', async () => {
  await env(); const original = fetch;
  globalThis.fetch = async (url, options) => String(url).includes('friend-talk.json') ? { ok: true, json: async () => ({}) } : original(url, options);
  const broken = await mount(); assert.equal(chat(broken), undefined); assert.ok(broken.textContent.includes(t('v2friendtalk.unavailable')));
  assert.ok(walk(broken).some(n => n.getAttribute('data-couple-step')));
  await env(); const read = fetch; let release;
  globalThis.fetch = async (url, options) => String(url).includes('friend-talk.json')
    ? new Promise(resolve => { release = () => resolve({ ok: true, json: async () => disk('content/ko/_talk/friend-talk.json') }); }) : read(url, options);
  const root = await mount(); assert.ok(release); one(root, 'v2-steps__back').click(); release(); await flush();
  assert.equal(chat(root), undefined); assert.equal(saved().talk, undefined);
});
test('each day shows its wording set on re-entry; a record saved without a set keeps the first wording and jobs', async () => {
  const raw = disk('content/ko/_talk/friend-talk.json');
  const pack = strictKeys(raw, Object.keys(raw), 'v2FriendTalk: friend-talk.ko');
  for (const date of ['2026-12-21', '2026-12-22']) {
    await env(); let root = await mount({ date });
    const prefix = friendSet(date) === 'b' ? 'b.' : '';
    assert.ok(chat(root).textContent.includes(pack[`${prefix}question.kind`]), date);
    act(root, 'new').click(); act(root, 'ok').click();
    assert.equal(act(root, 'no').textContent, prefix ? pack['b.answer.no'] : t('v2friendtalk.no'));
    act(root, 'no').click(); act(root, 'throw').click();
    const before = chat(root).textContent; root = await mount({ date });
    assert.equal(chat(root).textContent, before); assert.equal(saved(date).talk.set, friendSet(date));
  }
  const date = ['2026-12-21', '2026-12-22'].find(d => friendSet(d) === 'b');
  await env();
  setScene('couple', date, { talk: { step: 'keep', kind: 'new', talk: 1, guess: 'no', dice: throwDice(pairId, date), keep: 0 } }, pairId, self);
  const root = await mount({ date });
  assert.ok(chat(root).textContent.includes(pack['question.keep']));
  assert.ok(!chat(root).textContent.includes(pack['b.question.keep']));
  const faces = diceFaces('new', null);
  for (const [i, face] of saved(date).talk.dice.entries()) assert.equal(act(root, `keep-${i}`).textContent, pack[faces[face]]);
  assert.equal(saved(date).talk.set, undefined);
});
test('share and tomorrow extras stay local and result-only; opening again retains the chat', async () => {
  await env(); _setFlagsForTest({ v2Share: true, v2FriendTalk: true });
  let root = await mount(); assert.equal(walk(chat(root)).some(n => n.getAttribute('data-role') === 'share'), false);
  act(root, 'seeNow').click(); assert.ok(walk(chat(root)).some(n => n.getAttribute('data-role') === 'share'));
  root = await mount(); assert.equal(step(root), 'result');
  assert.ok(requests.every(r => !r.options?.body && !new URL(r.url).search));
});

test('friend result: both zodiac circles show the existing art of that birth year', async () => {
  await env(); _setFlagsForTest({ v2FriendTalk: true, v2Art: true });
  const root = await mount(); act(root, 'seeNow').click();
  const circles = byClass(chat(root), 'v2-relationship-result__zodiac');
  assert.deepEqual(circles.map(c => c.children[0]?.getAttribute('src').match(/zodiac-([a-z]+)\.svg/)[1]),
    [person, partner].map(p => V2_ART_ANIMALS[(Number(p.birth.slice(0, 4)) - 4) % 12]));
});

const blockOf = (from, key) => walk(from).find(n => n.getAttribute('data-friend-block') === key);
test('friend result in the mock order: dice, clouds, score, to-do; messages and the rest open on a tap', async () => {
  await env(); const root = await mount();
  for (const id of ['new', 'ok', 'no', 'throw', 'keep-1', 'keepOk']) act(root, id).click();
  await flush(); await flush();   // the fold's title comes with the today pack
  const card = one(root, 'v2-friend-talk__card');
  assert.deepEqual(card.children.map(n => n.getAttribute('data-friend-block')).filter(key => ['dice', 'scene', 'score', 'kept', 'messages'].includes(key)),
    ['dice', 'scene', 'score', 'kept', 'messages']);
  const dice = blockOf(card, 'dice').children;
  assert.deepEqual(dice.map(n => n.getAttribute('data-die')), ['kept', 'other']);
  assert.deepEqual(dice.map(n => n.children.length), [saved().talk.dice[1] + 1, saved().talk.dice[0] + 1]);
  assert.equal(walk(blockOf(card, 'scene')).filter(n => String(n.getAttribute('class')).includes('mascot--cloud')).length, 2);
  const messages = blockOf(card, 'messages'), fold = card.children.find(n => n.className === 'v2-friend-talk__fold');
  for (const [el, title] of [[messages, t('v2friendtalk.messages')], [fold, disk('content/ko/_talk/today-talk.json')['fold.more']]]) {
    assert.equal(el.tag, 'details'); assert.ok(!el.open);
    assert.equal(el.children[0].tag, 'summary'); assert.equal(el.children[0].textContent, title);
  }
  assert.ok(blockOf(fold, 'talk').textContent.startsWith(t('v2friendtalk.talkTitle')));
});
// ORDERS 12-23 23:25: the mock's titles and sentences are approved as written; they draw only where true.
const RESULT = () => disk('content/ko/_talk/friend-result.json');
const CHART_BLOCKS = ['chart-saju', 'chart-elements', 'chart-numbers', 'arrows', 'chart-zodiac', 'chart-star', 'need', 'stair'];
async function charts(date, { drop = [], edit, them = '지훈', talk = { step: 'result' } } = {}) {
  await env(); const paired = judgeCouple(person, partner, date); edit?.(paired);
  setScene('couple', date, { talk }, pairId, self);
  const body = document.createElement('div'), pack = { ...disk('content/ko/_talk/friend-talk.json'), ...RESULT() };
  for (const key of drop) delete pack[key];
  mountFriendTalk({ body, steps: [], paired, labels: { me: '나', them }, pairId, when: date, self, onLegacy() {}, pack });
  const card = one(body, 'v2-friend-talk__card');
  const drawn = walk(card).map(n => n.getAttribute('data-friend-block')).filter(key => CHART_BLOCKS.includes(key));
  const svg = key => walk(blockOf(body, key)).map(n => n.innerHTML || '').join('');
  return { body, card, paired, drawn, svg };
}
const DAYS = Array.from({ length: 80 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));
const flowOf = date => judgeCouple(person, partner, date).relation.flowStep;
const dayWith = (basis, test = () => true) => DAYS.find(date => resultBasis(date, 'friend') === basis && test(date));
const stays = date => flowOf(date).from === flowOf(date).to;
const enough = p => [p.relation.natal.aToB, p.relation.natal.bToA].every(s => s.count * 2 >= s.total);

test('friend result words: the approved mock sentences are in the pack and pass the copy check', async () => {
  const words = RESULT();
  for (const sentence of ['서로에게 필요한 기운을 두 사람이 가지고 있어요.', '두 사람의 오행', '필요한 기운을 상대가 얼마나 가졌나요',
    '두 사람 모두 상대에게 필요한 기운을 절반 이상 가지고 있어요.', '서로에게 주는 기운', '화살표가 굵을수록 주는 기운이 커요.',
    '오늘은 두 사람의 오행을 먼저 보는 날이에요.', '주사위를 바꾸어 남겨도 두 사람의 점수와 그래프는 바뀌지 않아요.', '시작하기']) {
    assert.ok(Object.values(words).includes(sentence), sentence);
  }
  // Endings, length and the word list are the repository copy check's job (tools/copy-plain.mjs).
  for (const [key, value] of Object.entries(words)) assert.doesNotMatch(value, /\}(?:은|는|이|가|을|를|과|와)|·/, key);
  const merged = await (async () => { await env(); return loadFriendTalkPack('ko'); })();
  for (const key of Object.keys(words)) assert.equal(merged[key], words[key], key);
});
test('friend charts: the elements day draws the answer, wheels, cells, stair, arrows, reasons and tag', async () => {
  const date = dayWith('elements', d => stays(d));
  const { body, card, paired, drawn, svg } = await charts(date);
  assert.deepEqual(drawn, ['chart-elements', 'need', 'stair', 'arrows']);
  assert.equal(blockOf(body, 'scene').textContent, enough(paired) ? RESULT()['result.big'] : '');
  const line = blockOf(body, 'chart-elements').textContent;
  assert.match(line, /나는 .+(이|가) 가장 많고, 지훈 님은 .+(이|가) 많아요\./);
  assert.ok(blockOf(body, 'stair').textContent.startsWith('오늘의 움직임, 내가 지훈에게'));
  assert.match(blockOf(body, 'stair').textContent, /내가 지훈 님에게 주는 기운은 오늘도 (어려움|주의|보통|순조|좋음) 칸에 그대로 있어요\./);
  const need = blockOf(body, 'need').textContent;
  assert.match(need, new RegExp(`지훈이 ${paired.relation.natal.aToB.count}칸 가지고 있어요`));
  assert.match(need, new RegExp(`내가 ${paired.relation.natal.bToA.count}칸 가지고 있어요`));
  assert.match(need, /나에게 필요한 (나무와|불과|흙과|금속과|물과) /);
  assert.equal(need.includes(RESULT()['need.both']), enough(paired));
  assert.ok(svg('arrows').includes('지훈이 나에게 ') && svg('arrows').includes('내가 지훈에게 '), svg('arrows'));
  const why = blockOf(body, 'why').textContent;
  for (const key of ['why.first.elements', 'why.same']) assert.ok(why.includes(RESULT()[key]), key);
  assert.ok(blockOf(body, 'kept').textContent.includes('시작하기'));
  const fold = walk(card).find(n => n.className === 'v2-friend-talk__fold');
  assert.equal(fold.children[1].children[0].getAttribute('data-friend-block'), 'arrows');
});
test('friend charts: a sentence that would be false is left out', async () => {
  // The step moved: the mock words only say that it stayed.
  const moved = dayWith('elements', d => !stays(d));
  assert.deepEqual((await charts(moved)).drawn, ['chart-elements', 'need', 'arrows'], moved);
  // Less than half on one side: neither the big answer nor the both-sides line.
  const date = dayWith('elements');
  const short = await charts(date, { edit: p => { p.relation.natal.aToB = { ...p.relation.natal.aToB, count: 1 }; } });
  assert.equal(blockOf(short.body, 'scene').textContent, '');
  assert.ok(!blockOf(short.body, 'need').textContent.includes(RESULT()['need.both']));
});
test('friend charts: the other four days draw charts and titles only', async () => {
  const raw = RESULT();
  const words = strictKeys(raw, Object.keys(raw), 'v2FriendTalk: friend-result.ko');
  const days = [['saju', 'chart-saju'], ['numbers', 'chart-numbers'], ['monthYear', 'arrows'], ['star', 'chart-star'], ['star', 'chart-zodiac']];
  for (const [basis, chart] of days) {
    const date = dayWith(basis, d => stays(d) && (basis !== 'star' || starTurn(d) === (chart === 'chart-star')));
    const { body, drawn } = await charts(date);
    assert.deepEqual(drawn, chart === 'arrows' ? ['arrows', 'need', 'stair'] : [chart, 'need', 'stair', 'arrows'], chart);
    assert.equal(blockOf(body, 'scene').textContent, '', chart);
    assert.ok(!blockOf(body, 'why').textContent.includes(t('v2talk.why')), chart);
    const shown = drawn.map(name => blockOf(body, name).textContent).join(' ');
    for (const sentence of [words['arrows.line'], words['need.both'], '칸에 그대로 있어요']) {
      assert.ok(!shown.includes(sentence), `${chart}: ${sentence}`);
    }
    const title = { 'chart-saju': 'bars.title', 'chart-numbers': 'numbers.title', 'chart-star': 'star.title', arrows: 'arrows.title' }[chart];
    if (title) assert.ok(blockOf(body, chart).textContent.startsWith(words[title]), chart);
  }
});
test('friend result: the clouds smile at half or more on every day, else keep the usual face', async () => {
  const faces = body => walk(blockOf(body, 'scene')).filter(n => String(n.getAttribute?.('class')).includes('mascot--cloud'))
    .map(n => n.innerHTML);
  const fill = count => p => { for (const side of ['aToB', 'bToA']) p.relation.natal[side] = { ...p.relation.natal[side], count, total: 6 }; };
  for (const basis of ['saju', 'elements', 'numbers', 'monthYear', 'star']) {
    const date = dayWith(basis);
    const half = faces((await charts(date, { edit: fill(3) })).body), less = faces((await charts(date, { edit: fill(2) })).body);
    await env();
    const svg = face => Mascot({ kind: 'cloud', size: 58, face }).innerHTML;
    assert.deepEqual(half, [svg('good'), svg('good')], basis);
    assert.deepEqual(less, [svg(), svg()], basis);
  }
});
test('friend charts: particles follow the name, a missing word or name leaves the block out', async () => {
  const date = dayWith('elements', stays);
  assert.match(blockOf((await charts(date, { them: '준호' })).body, 'need').textContent, /준호가 \d칸/);
  assert.deepEqual((await charts(date, { drop: ['need.count'] })).drawn, ['chart-elements', 'stair', 'arrows']);
  await env(); const placeholder = t('v2steps.namePlaceholder');
  const nameless = await charts(date, { them: placeholder });
  assert.deepEqual(nameless.drawn, []);
});

test('friend result: a nameless elements day draws no chart, so it never says the five elements come first', async () => {
  const date = dayWith('elements', stays), first = RESULT()['why.first.elements'], same = RESULT()['why.same'];
  await env(); const them = t('v2steps.namePlaceholder');
  const nameless = await charts(date, { them });
  // No graph at all: neither reason is left, so the block is not drawn.
  assert.deepEqual(nameless.drawn, []);
  assert.equal(blockOf(nameless.body, 'why'), undefined);
  // A nameless day that still draws a graph keeps the line about the score and the graph.
  const other = await charts(dayWith('saju', stays), { them });
  assert.ok(other.drawn.includes('chart-saju'), String(other.drawn));
  const why = blockOf(other.body, 'why').textContent;
  assert.ok(why.includes(same) && !why.includes(first), why);
});

// Mock 2026-12-23-2200_result-friend: cream-yellow result dice, a gap above the first message, flat zodiac circles.
test('friend result: dice colours, message gap and zodiac circles follow the mock through tokens', async () => {
  const tokens = readFileSync(new URL('../public/assets/tokens.css', import.meta.url), 'utf8');
  for (const [name, value] of [['face', 'FFF6E8'], ['shade', 'F6DDB8'], ['edge', 'DDB78A']]) assert.match(tokens, new RegExp(`--v2-die-${name}:\\s*#${value};`));
  await env(); const root = await mount(); act(root, 'seeNow').click();
  const style = walk(chat(root)).find(n => n.tag === 'style').textContent;
  const rule = selector => style.split('\n').find(l => l.startsWith(selector + ' {')) || '';
  const die = rule('.v2-friend-talk__result .v2-friend-talk__pip');
  assert.match(die, /linear-gradient\(150deg, var\(--v2-die-face\), var\(--v2-die-shade\)\)/);
  assert.match(die, /box-shadow:0 5px 0 var\(--v2-die-edge\);/);
  assert.match(rule('.v2-friend-talk__block[data-friend-block="messages"] .v2-friend-talk__choices'), /margin-top:/);
  assert.match(rule('.v2-friend-talk .v2-relationship-result__person .v2-relationship-result__zodiac'), /box-shadow:none;/);
  assert.match(rule('.v2-friend-talk .v2-relationship-result__person > .t-label'), /font-weight:400;/);
});

test('friend chat bubbles pop in order as in the 12/21 mock', () => {
  const css = readFileSync(new URL('../public/assets/v2-today.css', import.meta.url), 'utf8');
  const say = [...css.matchAll(/data-friend-motion="say"\] [^{]*\{ animation: v2-ft-pop ([^;]+?) ease-out both; \}/g)].map(found => found[1].split(' '));
  assert.equal(say.length, 3);
  const delays = say.map(parts => parseInt(parts[1] ?? '0', 10));
  assert.ok(delays[0] < delays[1] && delays[1] < delays[2]);
  assert.match(css, /@keyframes v2-ft-pop \{ 0%[^\n]*scale: \.92;/);
});
