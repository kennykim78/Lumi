// Disk-only DOM/events and real app entry block. No server, DB or persistent chat writes.
// Unverified: real browser layout, screen-reader speech and live room polling.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { strictKeys } from '../tools/_strict-keys.mjs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { FakeNode, walk, serialize } from './boardQueueHarness.js';
import { initI18n, t } from './i18nClient.js';
import { _resetFlags, _setFlagsForTest, flag } from './flags.js';
import { pairDice, pairTopic, closingKey } from './groupPair.js';
import { _resetV2Cache } from './v2Pack.js';
import { beforeGroupPair } from '../tools/measure/0542-group-pair.mjs';
import { beforeNewHome } from '../tools/measure/0546-new-home.mjs';
import { mountGroupTalk } from './screens/v2-group-talk.js';
import { displayPeople } from './boardView.js';
import { beforeFriendGroupTalk } from '../tools/measure/0540-friend-group-talk.mjs';
import { groupPairRows } from '../tools/measure/0542-group-pair.mjs';
import { beforeVietnameseTalk } from '../tools/measure/0541-vietnamese-talk.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const rawPack = JSON.parse(read('content/ko/_talk/group-talk.json'));
const pack = strictKeys(rawPack, Object.keys(rawPack), 'v2GroupTalk.test.pack');
class Node extends FakeNode {
  remove() { if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1); this.parentNode = null; }
  querySelector(selector) {
    const match = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(selector);
    assert.ok(match, 'Only attribute selectors are implemented by this DOM double');
    return walk(this).find(n => match[2] === undefined ? n.getAttribute(match[1]) !== undefined : n.getAttribute(match[1]) === match[2]) || null;
  }
}
const raw = [
  { id: 'host', nickname: '호스트', birth: '1990-05-17' },
  { id: 'a', nickname: '지은', birth: '1991-06-18' },
  { id: 'b', nickname: 'Alex <img onerror=x>', birth: '1992-07-19' },
  { id: 'c', nickname: '', birth: null },
];
const people = () => displayPeople({ members: raw }, t('party.anonymousMember')).map(m => ({ ...m, name: m.id === 'host' ? t('me') : m.nickname }));
const action = (root, id) => walk(root).find(n => n.getAttribute('data-group-action') === id);
const step = root => root.getAttribute('data-group-step');
const visibleText = root => walk(root).filter(n => n.tag !== 'style').map(n => n._text).join('\n');
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
// The talk keeps the opening member list, so name checks look at everything said after it.
const playText = root => {
  const listed = new Set(walk(root).filter(n => n.className === 'v2-group-talk__members').flatMap(n => walk(n)));
  return walk(root).filter(n => n.tag !== 'style' && !listed.has(n)).map(n => n._text).join('\n');
};
async function env(locale = 'ko') {
  installEnv(); document.createElement = tag => new Node(tag); document.createElementNS = (_, tag) => new Node(tag);
  _resetFlags(); _resetV2Cache(); await initI18n(locale);
}
async function mounted(options = {}) {
  await env(); return mountGroupTalk({ host: new Node('main'), members: people(), pack, onBack() {}, ...options });
}

test('group default is off, kr on, vn off', () => {
  _resetFlags(); assert.equal(flag('v2GroupTalk'), false);
  for (const [country, on] of [['kr', true], ['vn', false]]) assert.equal(JSON.parse(read(`locale/${country}/config.json`)).features.v2GroupTalk, on);
});
test('coworkers: same first, counts only, both outcomes, tied answers, next notice and return', async context => {
  let backed = 0; const root = await mounted({ onBack: () => backed++ });
  context.mock.timers.enable({ apis: ['setTimeout'] });
  action(root, 'new').click(); assert.equal(step(root), 'kind');
  assert.equal(walk(root).find(n => n.getAttribute('data-recommended')).getAttribute('data-group-action'), 'same');
  action(root, 'same').click();
  for (const up of [0, 4, 2]) {
    assert.equal(step(root), 'question');
    for (const m of raw) if (m.nickname) assert.ok(!playText(root).includes(m.nickname));
    action(root, 'countStart').click(); assert.equal(step(root), 'countdown');
    context.mock.timers.tick(700); context.mock.timers.tick(700); context.mock.timers.tick(700);
    assert.equal(step(root), 'vote'); assert.equal(walk(root).filter(n => /member-/.test(n.getAttribute('data-group-action'))).length, 0);
    const select = walk(root).find(n => n.tag === 'select'); assert.equal(select.children.length, 5); select.value = String(up);
    action(root, 'allDone').click(); assert.equal(step(root), 'result');
    assert.ok(visibleText(root).includes(pack.votes.replace('{count}', String(up))));
    for (const m of raw) if (m.nickname) assert.ok(!playText(root).includes(m.nickname));
    if (up === 2) assert.ok(visibleText(root).includes(pack.sameMiss));
    else action(root, 'again').click();
  }
  assert.ok(visibleText(root).includes('3번 가운데'));
  action(root, 'nextGame').click(); assert.ok(visibleText(root).includes(pack.next)); action(root, 'return').click(); assert.equal(backed, 1);
});
test('calm praise, nameless and untrusted names, tie, repeat rotation, skips and remount reset', async context => {
  const root = await mounted(); context.mock.timers.enable({ apis: ['setTimeout'] });
  action(root, 'calm').click(); action(root, 'praise').click();
  assert.ok(visibleText(root).includes(pack['q.praise.calm.text']));
  const seen = [];
  for (let round = 0; round < 4; round++) {
    action(root, 'countStart').click(); for (let n = 0; n < 3; n++) context.mock.timers.tick(700);
    assert.equal(action(root, 'member-0').textContent, t('me'));
    assert.equal(action(root, 'member-2').textContent, raw[2].nickname);
    assert.equal(action(root, 'member-3').textContent, t('party.anonymousMember'));
    action(root, round === 0 ? 'member-3' : 'tie').click();
    const names = walk(root).filter(n => n.tag === 'strong').map(n => n.textContent);
    seen.push(names.at(-1)); assert.notEqual(names.at(-1), t('party.anonymousMember'));
    assert.ok(!visibleText(root).includes(t('party.anonymousMember') + '님'));
    assert.equal(walk(root).some(n => n.tag === 'img'), false);
    action(root, 'again').click();
  }
  assert.equal(new Set(seen.slice(0, 3)).size, 3);
  action(root, 'pass').click(); assert.equal(step(root), 'question');
  root.dispose(); const fresh = await mounted(); assert.equal(step(fresh), 'mood');
  action(fresh, 'pass').click(); action(fresh, 'pass').click(); assert.equal(step(fresh), 'question'); fresh.dispose();
});
test('talk is append-only: earlier lines stay, my answers are added, only current controls remain', async () => {
  const root = await mounted();
  const mine = () => walk(root).filter(n => n.className === 'v2-group-talk__me').map(n => n.textContent);
  const lit = () => walk(root).filter(n => n.tag === 'i' && n.getAttribute('data-on') !== undefined).length;
  assert.equal(lit(), 1);
  action(root, 'calm').click(); assert.equal(lit(), 2);
  assert.equal(action(root, 'calm'), undefined);
  action(root, 'praise').click(); assert.equal(lit(), 3);
  assert.equal(action(root, 'praise'), undefined);
  assert.deepEqual(mine(), [pack['mood.calm.label'], pack['kind.praise.label']]);
  assert.ok(playText(root).includes(pack.open)); assert.ok(playText(root).includes(pack['mood.calm.echo']));
  root.dispose();
});
test('no chat storage or network; back during countdown cancels timer; missing birth fallback', async context => {
  await env(); const oldFetch = globalThis.fetch, oldStorage = globalThis.localStorage;
  globalThis.fetch = () => { throw Error('unexpected request'); };
  globalThis.localStorage = { getItem() { throw Error('storage read'); }, setItem() { throw Error('storage write'); } };
  context.mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const host = new Node('main'); let backed = 0;
    const root = await mountGroupTalk({ host, pack, members: people().map((m, i) => ({ ...m, birth: i === 0 ? m.birth : null })), onBack: () => backed++ });
    action(root, 'easy').click(); action(root, 'praise').click(); action(root, 'countStart').click();
    for (let i = 0; i < 3; i++) context.mock.timers.tick(700);
    action(root, 'tie').click(); assert.ok(visibleText(root).includes(pack.unknown));
    action(root, 'again').click(); action(root, 'countStart').click(); action(root, 'back').click();
    context.mock.timers.tick(5000); assert.equal(step(root), 'countdown'); assert.equal(backed, 1);
  } finally { globalThis.fetch = oldFetch; globalThis.localStorage = oldStorage; }
});
test('invalid pack does not mount any chat DOM', async () => {
  await env(); const host = new Node('main');
  assert.equal(await mountGroupTalk({ host, members: people(), onBack() {}, pack: {} }), null); assert.equal(host.children.length, 0);
});

// Execute the exact app insertion with only dynamic module loading replaced by a spy.
const app = read('web/app.js');
// Checked inside tests, so a stale registration fails its own cases instead of the whole file.
const beforeG2 = () => beforeFriendGroupTalk('web/app.js', app);
const anchor = '    boardSlot.replaceChildren(...children.filter(Boolean));\n';
const finish = '    // 보드 열었으니 CTA';
const fragment = source => source.slice(source.indexOf(anchor), source.indexOf(finish, source.indexOf(anchor)));
const delta = fragment(app).slice(anchor.length);
test('only the single G2 hunk changes app source', () => {
  // Later registered changes outside the insertion (e.g. the saved-person screen) are reversed before comparing.
  const outside = groupPairRows['web/app.js'].reverse.reduce((source, [next, old]) =>
    delta.includes(next) ? source : source.replace(next, () => old), beforeNewHome('web/app.js', app));
  assert.equal(outside.replace(fragment(outside).slice(anchor.length), ''), beforeG2());
});
async function entry({ enabled = true, pair = false, locale = 'ko', roster = raw, fail = false, defer = false, old = false } = {}) {
  await env(locale); _setFlagsForTest({ v2GroupPair: pair });
  const boardSlot = new Node('div'), board = new Node('section'), hidden = new Node('aside'); hidden.hidden = true;
  const children = [board, hidden], cleanups = []; let imports = 0, resolveLoad;
  const el = (tag, cls, value = '') => Object.assign(new Node(tag), { className: cls, textContent: value });
  const loadGroupModule = async () => {
    imports++;
    if (defer) await new Promise(resolve => { resolveLoad = resolve; });
    return { mountGroupTalk: options => fail ? null : mountGroupTalk({ ...options,
      pack: JSON.parse(read(`content/${locale}/_talk/group-talk.json`)) }) };
  };
  const source = fragment(old ? beforeG2() : app).replace("import('./screens/v2-group-talk.js')", 'loadGroupModule()');
  // The same stretch also loads the board's "why" block (not under test) and checks the group-play switch.
  const guards = []; // history entries the talk pushed for the phone's Back
  const backGuard = onClose => { const guard = { onClose, released: [] }; guards.push(guard); return keep => guard.released.push(!!keep); };
  new Function('boardSlot', 'children', 'flag', 'getLanguage', 'latestRoom', 'el', 't', 'chainCleanup', 'displayPeople', 'loadGroupModule', 'boardDate', 'loadDiscoveryPack', 'playOn', 'focusScreen', 'backGuard', source)(
    boardSlot, children, () => enabled, () => locale, { members: roster, hostId: 'host' }, el, t, cb => cleanups.push(cb), displayPeople, loadGroupModule, '2026-12-22',
    () => new Promise(() => {}), false, () => {}, backGuard);
  return { boardSlot, board, hidden, cleanups, guards, imports: () => imports, release: () => resolveLoad(), button: boardSlot.children[2] };
}
test('actual board insertion: flag off is byte-identical; locale and birth gates make zero imports', async () => {
  for (const options of [{ enabled: false }, { enabled: false, locale: 'vi' }, { roster: raw.slice(0, 2) }, { roster: raw.map(m => ({ ...m, birth: null })) }]) {
    const current = await entry(options), old = await entry({ ...options, old: true });
    assert.deepEqual(serialize(current.boardSlot), serialize(old.boardSlot)); assert.equal(current.imports(), 0); assert.equal(current.cleanups.length, 0);
  }
});

const viRoster = raw.map((m, i) => ({ ...m, nickname: ['Minh', 'An', 'Alex <img onerror=x>', ''][i] }));
const assertVietnamese = root => assert.doesNotMatch(walk(root).filter(n => n.tag !== 'style').flatMap(n =>
  [n._text, n.getAttribute('aria-label'), n.getAttribute('title')]).filter(Boolean).join('\n'),
  /\p{Script=Hangul}|\{\w+\}|v2grouptalk\./u);

test('Vietnamese group loads its pack and every kind stays Vietnamese through countdown, vote and result', async context => {
  await env('vi'); const requests = [], readFetch = fetch;
  globalThis.fetch = async (url, options) => { requests.push(String(url)); return readFetch(url, options); };
  const root = await mountGroupTalk({ host: new Node('main'), members: displayPeople({ members: viRoster }, t('party.anonymousMember')), onBack() {} });
  assert.equal(step(root), 'mood'); assertVietnamese(root);
  assert.ok(requests.some(url => url.includes('/content/vi/_talk/group-talk.json')));
  assert.ok(requests.every(url => !url.includes('/content/ko/')));
  context.mock.timers.enable({ apis: ['setTimeout'] });
  action(root, 'new').click(); assertVietnamese(root);
  for (const kind of ['praise', 'habit', 'odd', 'same']) {
    action(root, kind).click(); assertVietnamese(root);
    action(root, 'countStart').click(); assertVietnamese(root);
    for (let i = 0; i < 3; i++) { context.mock.timers.tick(700); assertVietnamese(root); }
    assert.equal(step(root), 'vote');
    action(root, kind === 'same' ? 'allDone' : 'member-0').click();
    assert.equal(step(root), 'result'); assertVietnamese(root);
    assert.ok(visibleText(root).includes(JSON.parse(read('content/vi/_talk/group-talk.json')).note));
    action(root, 'changeKind').click(); assertVietnamese(root);
  }
  action(root, 'praise').click(); action(root, 'countStart').click();
  for (let i = 0; i < 3; i++) context.mock.timers.tick(700);
  action(root, 'tie').click(); assertVietnamese(root);
  action(root, 'nextGame').click(); assertVietnamese(root); root.dispose();
});

test('Vietnamese group enters from the actual board and returns with translated labels', async () => {
  const e = await entry({ locale: 'vi', roster: viRoster }); assertVietnamese(e.boardSlot);
  e.button.click(); await flush();
  const root = walk(e.boardSlot).find(n => n.className === 'v2-group-talk');
  assert.equal(step(root), 'mood'); assertVietnamese(e.boardSlot);
  action(root, 'back').click(); assert.equal(e.board.hidden, false); assertVietnamese(e.boardSlot);
});

test('Korean group DOM remains byte-identical to pre-V1 from mount through result', async context => {
  const file = 'web/screens/v2-group-talk.js', base = new URL('./screens/v2-group-talk.js', import.meta.url);
  const previous = beforeVietnameseTalk(file, read(file));
  const load = source => import('data:text/javascript;base64,' + Buffer.from(source.replace(/(['"])(\.\.?\/[^'"\n]+\.js)\1/g,
    (_, quote, path) => quote + new URL(path, base).href + quote)).toString('base64'));
  const old = await load(previous);
  // Compare with the V1 layer itself: later layers (0542 onward) may change the Korean screen on purpose.
  const v1 = await load(beforeGroupPair(file, read(file), { ifCurrent: true }));
  const capture = async mount => {
    await env(); const root = await mount({ host: new Node('main'), members: people(), onBack() {} });
    context.mock.timers.enable({ apis: ['setTimeout'] });
    const snapshots = [], take = () => snapshots.push(JSON.stringify(serialize(root)));
    take();
    for (const id of ['calm', 'praise', 'countStart']) { action(root, id).click(); take(); }
    for (let i = 0; i < 3; i++) { context.mock.timers.tick(700); take(); }
    action(root, 'member-0').click(); take();
    action(root, 'nextGame').click(); take(); assert.ok(visibleText(root).includes(pack.next));
    action(root, 'return').click(); take(); root.dispose(); context.mock.timers.reset(); return snapshots;
  };
  assert.deepEqual(await capture(v1.mountGroupTalk), await capture(old.mountGroupTalk));
});
test('actual entry hides/restores existing board; back starts fresh; load failure retries; departure cancels mount', async () => {
  const e = await entry(); assert.equal(e.imports(), 0); e.button.click(); e.button.click(); await flush();
  assert.equal(e.imports(), 1); assert.equal(e.board.hidden, true); assert.equal(e.hidden.hidden, true);
  let root = walk(e.boardSlot).find(n => n.className === 'v2-group-talk'); assert.equal(step(root), 'mood');
  action(root, 'back').click(); assert.equal(e.board.hidden, false); assert.equal(e.hidden.hidden, true); assert.equal(document.activeElement, e.button);
  e.button.click(); await flush(); root = walk(e.boardSlot).find(n => n.className === 'v2-group-talk'); assert.equal(step(root), 'mood');
  e.cleanups.forEach(fn => fn());
  const bad = await entry({ fail: true }); bad.button.click(); await flush(); assert.equal(bad.board.hidden, false); assert.equal(bad.button.disabled, false);
  assert.equal(bad.button.textContent, t('v2grouptalk.unavailable')); bad.button.click(); await flush(); assert.equal(bad.imports(), 2);
  const left = await entry({ defer: true }); left.button.click(); left.cleanups.forEach(fn => fn()); left.release(); await flush();
  assert.equal(left.boardSlot.children.length, 3); assert.equal(left.board.hidden, false);
});

test('phone Back closes the talk and keeps the board; its own return and leaving the screen release the entry', async () => {
  const e = await entry(); const open = async () => { e.button.click(); await flush(); return walk(e.boardSlot).find(n => n.className === 'v2-group-talk'); };
  await open(); e.guards[0].onClose();
  assert.equal(e.board.hidden, false); assert.equal(document.activeElement, e.button);
  assert.equal(walk(e.boardSlot).some(n => n.className === 'v2-group-talk'), false);
  action(await open(), 'back').click(); assert.deepEqual(e.guards[1].released, [false]);
  await open(); e.cleanups.forEach(fn => fn()); assert.deepEqual(e.guards[2].released, [true]);
});

const DAY = '2026-12-22';
async function pairMount(options = {}) {
  await env(); _setFlagsForTest({ v2GroupPair: true });
  return mountGroupTalk({ host: new Node('main'), members: people().filter(m => m.birth), when: DAY, pack, onBack() {}, ...options });
}
function toPair(root, context) {
  action(root, 'easy').click(); action(root, 'praise').click(); action(root, 'countStart').click();
  for (let i = 0; i < 3; i++) context.mock.timers.tick(700);
  action(root, 'tie').click(); action(root, 'nextGame').click();
}
function toTopic(root, order = [0, 1]) {
  for (const index of order) action(root, `pair-member-${index}`).click();
  action(root, 'pair-start').click();
  action(root, 'pair-roll-0').click(); action(root, 'pair-roll-1').click();
}
const mockPairClock = context => context.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });

test('pair defaults off in code and is on in kr only', () => {
  _resetFlags(); assert.equal(flag('v2GroupPair'), false);
  assert.equal(JSON.parse(read('locale/kr/config.json')).features.v2GroupPair, false); // Kenny rejected this game 12/22
  assert.notEqual(JSON.parse(read('locale/vn/config.json')).features.v2GroupPair, true);
});

test('pair volunteers pick two; third tap replaces second; selected tap deselects; skip returns to kinds', async context => {
  const root = await pairMount(); mockPairClock(context); toPair(root, context);
  assert.equal(step(root), 'pick'); assert.equal(action(root, 'pair-start').disabled, true);
  action(root, 'pair-member-0').click(); assert.equal(action(root, 'pair-start').disabled, true);
  action(root, 'pair-member-1').click(); assert.equal(action(root, 'pair-start').disabled, false);
  action(root, 'pair-member-2').click();
  assert.equal(action(root, 'pair-member-0').getAttribute('aria-pressed'), 'true');
  assert.equal(action(root, 'pair-member-1').getAttribute('aria-pressed'), 'false');
  assert.equal(action(root, 'pair-member-2').getAttribute('aria-pressed'), 'true');
  assert.equal(document.activeElement, action(root, 'pair-member-2'));
  assert.equal(action(root, 'pair-member-2').textContent, raw[2].nickname);
  assert.equal(walk(root).some(n => n.tag === 'img'), false);
  action(root, 'pair-member-2').click(); assert.equal(action(root, 'pair-start').disabled, true);
  action(root, 'pair-skip').click(); assert.equal(step(root), 'kind');
  assert.equal(walk(root).some(n => n.tag === 'style' && n.textContent.includes('[data-pair]')), false);
  root.dispose();
});

test('pair rolls once in order, selects the seeded topic and closes after exactly sixty seconds', async context => {
  let backs = 0; const root = await pairMount({ onBack: () => backs++ }); mockPairClock(context); toPair(root, context);
  action(root, 'pair-member-0').click(); action(root, 'pair-member-1').click(); action(root, 'pair-start').click();
  assert.equal(step(root), 'dice'); assert.equal(action(root, 'pair-roll-1').disabled, true);
  action(root, 'pair-roll-1').click(); assert.equal(step(root), 'dice');
  const firstRoll = action(root, 'pair-roll-0'); firstRoll.click(); firstRoll.click();
  assert.equal(step(root), 'dice'); assert.equal(action(root, 'pair-roll-0'), undefined);
  const faces = pairDice(['host', 'a'], DAY);
  assert.ok(visibleText(root).includes(pack['pair.face'].replace('{count}', String(faces[0] + 1))));
  action(root, 'pair-roll-1').click(); assert.equal(step(root), 'topic');
  assert.ok(visibleText(root).includes(pack[pairTopic(faces)]));
  assert.ok(visibleText(root).includes(pack['pair.seconds'].replace('{seconds}', '60')));
  const start = action(root, 'pair-timer-start'); start.click(); start.click();
  const live = walk(root).find(n => n.getAttribute('data-pair-seconds') !== undefined);
  assert.equal(live.getAttribute('role'), 'status'); assert.equal(live.getAttribute('aria-live'), 'polite');
  context.mock.timers.tick(1000); assert.equal(live.textContent, pack['pair.seconds'].replace('{seconds}', '59'));
  context.mock.timers.tick(58000); assert.equal(step(root), 'topic'); assert.equal(live.textContent, pack['pair.seconds'].replace('{seconds}', '1'));
  context.mock.timers.tick(1000); assert.equal(step(root), 'close');
  assert.ok(visibleText(root).includes(pack[closingKey(people()[0].element, people()[1].element)]));
  assert.ok(visibleText(root).includes(pack['pair.note']));
  assert.ok(!visibleText(root).includes(pack.soFar));
  action(root, 'pair-board').click(); assert.equal(backs, 1);
});

test('early stop clears the timer, another pair starts empty, same pair reversed has the same topic', async context => {
  const root = await pairMount(); mockPairClock(context); toPair(root, context); toTopic(root);
  const topic = pack[pairTopic(pairDice(['host', 'a'], DAY))];
  action(root, 'pair-timer-start').click(); context.mock.timers.tick(4000); action(root, 'pair-stop').click();
  assert.equal(step(root), 'close');
  action(root, 'pair-another').click(); assert.equal(step(root), 'pick'); assert.equal(action(root, 'pair-start').disabled, true);
  context.mock.timers.tick(60000); assert.equal(step(root), 'pick');
  toTopic(root, [1, 0]); assert.ok(visibleText(root).includes(topic));
  assert.ok(visibleText(root).includes(pack['pair.seconds'].replace('{seconds}', '60')));
  action(root, 'pair-timer-start').click(); action(root, 'pair-stop').click(); action(root, 'pair-kinds').click();
  assert.equal(step(root), 'kind'); action(root, 'habit').click(); assert.equal(step(root), 'question'); root.dispose();
});

test('different pairs in one sitting never repeat a topic, and a repeated pair keeps its own', async context => {
  const root = await pairMount(); mockPairClock(context); toPair(root, context);
  const seen = [];
  for (const pick of [[0, 1], [0, 2], [1, 2], [0, 1]]) {
    toTopic(root, pick);
    seen.push(Array.from({ length: 6 }, (_, i) => pack[`pair.topic.${i}`]).find(line => visibleText(root).includes(line)));
    action(root, 'pair-timer-start').click(); action(root, 'pair-stop').click(); action(root, 'pair-another').click();
  }
  assert.equal(new Set(seen.slice(0, 3)).size, 3);
  assert.equal(seen[3], seen[0]);
  root.dispose();
});

test('pair missing copy fails closed for every key without hiding the original group', async context => {
  mockPairClock(context);
  const incomplete = Object.keys(pack).filter(key => key.startsWith('pair.')).map(key => ({ ...pack, [key]: '' }));
  for (const candidate of incomplete) {
    const root = await pairMount({ pack: candidate }); toPair(root, context);
    assert.equal(step(root), 'next'); assert.ok(visibleText(root).includes(candidate.next));
    assert.equal(action(root, 'pair-start'), undefined); root.dispose();
  }
});

test('pair makes no new requests or storage writes and leaving prevents timer updates or restart', async context => {
  const root = await pairMount(); mockPairClock(context);
  const previousFetch = globalThis.fetch, previousStorage = globalThis.localStorage;
  globalThis.fetch = () => { throw Error('pair request'); };
  globalThis.localStorage = { getItem() { throw Error('pair storage read'); }, setItem() { throw Error('pair storage write'); } };
  const originalTimeout = globalThis.setTimeout, originalClear = globalThis.clearTimeout, pending = new Set();
  globalThis.setTimeout = (fn, ms) => { const id = originalTimeout(() => { pending.delete(id); fn(); }, ms); pending.add(id); return id; };
  globalThis.clearTimeout = id => { pending.delete(id); originalClear(id); };
  try {
    toPair(root, context); toTopic(root); const start = action(root, 'pair-timer-start'); start.click();
    assert.equal(pending.size, 1); action(root, 'back').click(); assert.equal(pending.size, 0);
    const snapshot = serialize(root); start.click(); context.mock.timers.tick(70000);
    assert.deepEqual(serialize(root), snapshot); assert.equal(pending.size, 0);
  } finally {
    root.dispose(); globalThis.fetch = previousFetch; globalThis.localStorage = previousStorage;
    globalThis.setTimeout = originalTimeout; globalThis.clearTimeout = originalClear;
  }
});

test('actual board passes its day, restores the board, and route cleanup stops an active pair timer', async context => {
  const e = await entry({ pair: true }); e.button.click(); await flush();
  let root = walk(e.boardSlot).find(n => n.className === 'v2-group-talk');
  mockPairClock(context); toPair(root, context); toTopic(root);
  assert.ok(visibleText(root).includes(pack[pairTopic(pairDice(['host', 'a'], DAY))]));
  action(root, 'pair-timer-start').click(); action(root, 'pair-stop').click(); action(root, 'pair-board').click();
  assert.equal(e.board.hidden, false); assert.equal(e.hidden.hidden, true); assert.equal(document.activeElement, e.button);
  e.button.click(); await flush(); root = walk(e.boardSlot).find(n => n.className === 'v2-group-talk');
  toPair(root, context); toTopic(root); action(root, 'pair-timer-start').click();
  e.cleanups.forEach(fn => fn()); const snapshot = serialize(root); context.mock.timers.tick(70000);
  assert.deepEqual(serialize(root), snapshot);
});

// P4 sound page: every die that stops sounds, the group pair dice too.
test('each pair die sounds and vibrates once when it stops, only with v2Sound on', async context => {
  for (const sound of [true, false]) {
    const root = await pairMount(); _setFlagsForTest({ v2GroupPair: true, v2Sound: sound });
    const buzzes = [];
    // Node 20 has no global navigator.
    if (!globalThis.navigator) Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
    Object.defineProperty(globalThis.navigator, 'vibrate', { configurable: true, value: ms => buzzes.push(ms) });
    mockPairClock(context); toPair(root, context);
    action(root, 'pair-member-0').click(); action(root, 'pair-member-1').click(); action(root, 'pair-start').click();
    action(root, 'pair-roll-0').click();
    assert.equal(buzzes.length, sound ? 1 : 0, `sound ${sound}`);
    action(root, 'pair-roll-1').click();
    assert.equal(buzzes.length, sound ? 2 : 0, `sound ${sound}`);
    delete globalThis.navigator.vibrate; context.mock.timers.reset();
  }
});
