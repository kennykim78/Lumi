/**
 * The shared table of a game on several phones (web/play/table.js) against the mock server, in process.
 * The last tests drive the real balloon screen on it. No real network, browser, timer or server file.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { handleMockApi, _play } from '../../tools/mock-api.mjs';
import { mountShell } from './shell.js';
import { openBalloon } from './screens/balloon.js';
import { openTable } from './table.js';
import { DRAW_SCALE } from './rules/balloon-log.js';

async function call(file, body, action = '') {
  let status = 0;
  let payload = null;
  const res = { writeHead(s) { status = s; return res; }, setHeader() {}, end(s) { payload = JSON.parse(s || '{}'); } };
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  req.method = 'POST';
  await handleMockApi(req, res, new URL(`http://x/api/${file}?action=${action}`));
  return { status, body: payload };
}
const post = body => call('play.php', body);

/* What the next step of the game will be: every step takes the first two numbers of a round. */
const CROW = [0, 0];
const stars = n => [Math.round(0.99 * DRAW_SCALE), Math.round(((n - 3) / 8 + 0.001) * DRAW_SCALE)];
let face = stars(5), at = 0;
_play.draw = () => [...face, 0, 0][at++ % 4];
const deal = next => { face = next; };

const NAMES = ['지우', '서연', '현우', '민호'];

async function party(count) {
  const { roomId } = (await call('room.php', { birth: '1990-11-03', nickname: NAMES[0], kind: 'party' }, 'create')).body;
  const ids = [(await call('room.php', { roomId }, 'get')).body.hostId];
  for (let i = 1; i < count; i++) {
    ids.push((await call('room.php', { roomId, birth: `199${i}-01-01`, nickname: NAMES[i] }, 'join')).body.memberId);
  }
  const errors = [];
  /** Phone of member i. `poll` stands in for web/poller.js: nothing runs unless the test asks. */
  const phone = i => openTable({ roomId, memberId: ids[i], key: String(i).repeat(32), seats: () => ids, post,
    poll: () => ({ stop() {}, poke() {} }), onError: error => errors.push(error) });
  return { roomId, ids, phone, errors };
}
/** Two rounds of syncs: what one phone sent reaches all the others. */
async function settle(tables) {
  for (let i = 0; i < 2; i++) for (const table of tables) await table.sync();
}
async function table2(count = 2) {
  const room = await party(count);
  const phones = [...Array(count).keys()].map(room.phone);
  await settle(phones);
  return { ...room, phones };
}
async function play(phones, moves) {
  for (const [seat, value] of moves) {
    if (value === 'next') phones[seat].next(seat);
    else phones[seat].choose(seat, value);
    await phones[seat].sync();
  }
  await settle(phones);
}

test('no view before a start; one start reaches every phone and each sees only its own choice', async () => {
  const { phones } = await table2(2);
  assert.equal(phones[0].view(0), null);
  deal(stars(9));
  phones[0].start(0);
  await settle(phones);
  assert.deepEqual([phones[0].view(0).phase, phones[1].view(1).event], ['choose', { kind: 'stars', n: 9 }]);
  phones[1].start(1); // a game is running: this joins it
  await settle(phones);
  assert.equal(phones[1].view(1).balloon, 1);
  phones[0].choose(0, 'go');
  assert.equal(phones[0].view(0).mine, 'go'); // at once, before the server answers
  await settle(phones);
  assert.equal(phones[0].view(0).mine, 'go');
  assert.equal(phones[1].view(1).mine, null);
});

test('two tables play three balloons to the same end', async () => {
  const { phones, errors } = await table2(2);
  deal(stars(6));
  phones[0].start(0);
  await settle(phones);
  for (let i = 0; i < 40 && phones[0].view(0).phase !== 'over'; i++) {
    const view = phones[0].view(0);
    // the second gets off at once, the last one on board after that
    if (view.phase === 'choose') await play(phones, view.riders.map(seat => [seat, seat === 1 || view.riders.length === 1 ? 'off' : 'go']));
    else await play(phones, [[i % 2, 'next']]);
  }
  assert.equal(phones[0].view(0).phase, 'over');
  assert.deepEqual(phones[0].summary(), phones[1].summary());
  assert.deepEqual(phones[0].view(0).history, phones[1].view(1).history);
  assert.deepEqual(errors, []);
});

test('a reload in the middle of a round restores the state and my choice', async () => {
  const { phones, phone } = await table2(3);
  deal(stars(9));
  phones[0].start(0);
  await settle(phones);
  await play(phones, [[0, 'go'], [1, 'off'], [2, 'go']]);
  await play(phones, [[0, 'next']]);
  phones[0].choose(0, 'off');
  await settle(phones);
  const back = phone(0);
  await back.sync();
  assert.deepEqual(back.view(0), phones[0].view(0));
  assert.equal(back.view(0).mine, 'off');
});

test('a restart does not pull the others off their results; their start joins the new game', async () => {
  const { phones } = await table2(2);
  deal(stars(4));
  phones[0].start(0);
  await settle(phones);
  for (let i = 0; i < 40 && phones[0].view(0).phase !== 'over'; i++) {
    const view = phones[0].view(0);
    await play(phones, view.phase === 'choose' ? view.riders.map(seat => [seat, 'off']) : [[0, 'next']]);
  }
  const results = phones[1].summary();
  deal(stars(7));
  phones[0].start(0);
  assert.equal(phones[0].view(0), null); // the new game is not there yet
  await settle(phones);
  assert.equal(phones[0].view(0).phase, 'choose');
  assert.equal(phones[1].view(1).phase, 'over');
  assert.deepEqual(phones[1].summary(), results);
  phones[1].choose(1, 'go'); // nothing to choose on a result page
  phones[1].start(1);
  await settle(phones);
  assert.deepEqual(phones[1].view(1), { ...phones[0].view(0), me: 1 });
});

test('a server without the play file: no view, the error is told', async () => {
  process.env.LUMI_MOCK_NO_PLAY = '1';
  try {
    const { ids, roomId } = await party(2);
    const errors = [];
    const table = openTable({ roomId, memberId: ids[0], key: '0'.repeat(32), seats: () => ids, post,
      poll: () => ({ stop() {}, poke() {} }), onError: error => errors.push(error.message) });
    table.start(0);
    await table.sync().catch(() => {});
    assert.equal(table.view(0), null);
    assert.ok(errors.length > 0 && errors.every(message => message.includes('404')), errors.join());
  } finally { delete process.env.LUMI_MOCK_NO_PLAY; }
});

/* ── the real balloon screen on the shared table ── */
const json = name => JSON.parse(readFileSync(new URL(`../../content/ko/_play/${name}.json`, import.meta.url), 'utf8'));
const pack = json('balloon'), parts = json('parts');

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  focus() {}
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); }
  all(fn) { return [...(fn(this) ? [this] : []), ...this.children.flatMap(c => c.all(fn))]; }
  querySelector(selector) { return this.all(n => n !== this && n.tagName === selector)[0] ?? null; }
}
const fakeDoc = () => ({
  createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag), visibilityState: 'visible',
  addEventListener() {}, removeEventListener() {},
});

function screenOn(table, count) {
  const doc = fakeDoc(), host = doc.createElement('div');
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => {} });
  openBalloon({ shell, doc, pack, parts, table, me: 0, players: NAMES.slice(0, count).map(name => ({ name })) });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const button = label => root().all(n => n.tagName === 'button').find(b => text(b).split('|').includes(label));
  return {
    cls, text, button,
    heading: () => root().querySelector('h3')?.textContent,
    sub: () => cls('h')[0]?.children[1]?.textContent,
    tap: async label => {
      const b = button(label);
      assert.ok(b, `button ${label} on ${root().querySelector('h3')?.textContent}`);
      b.click();
      await table.sync();
    },
    tally: () => cls('tally')[0].children.map(c => text(c)),
    dispose: () => shell.dispose(),
  };
}

test('on the shared table: the pop, a plea, a ticket, the save (frames 138-140)', async () => {
  const { phones } = await table2(4);
  const s = screenOn(phones[0], 4);
  const others = async (value, off = []) => {
    await settle(phones);
    for (const seat of [1, 2, 3]) {
      if (!phones[seat].view(seat).riders.includes(seat)) continue;
      phones[seat].choose(seat, off.includes(seat) ? 'off' : value);
      await phones[seat].sync();
    }
    await settle(phones);
  };
  deal(stars(8));
  await s.tap('풍선에 탈게요!');
  assert.equal(s.heading(), '별 8개를 만났어요!');
  deal(CROW);
  await s.tap('더 갈게요!'); await others('go');
  assert.equal(s.heading(), '까마귀가 나타났어요!');
  await s.tap('더 갈게요!'); await others('go');
  assert.equal(s.heading(), '펑! 까마귀가 또 왔어요!');
  await s.tap('살려 주세요!');
  s.cls('names')[0].children[1].click();
  await s.tap('현우 님을 구할게요!');
  deal(stars(4));
  for (const seat of [1, 2, 3]) { await phones[seat].sync(); phones[seat].save(seat, null); await phones[seat].sync(); }
  await settle(phones);
  assert.equal(s.heading(), '지우 님이 현우 님을 구했어요!');
  assert.deepEqual(s.tally(), ['지우|1|+1', '서연|0', '현우|1|+1', '민호|0']);
  await s.tap('다시 띄울게요!');
  await settle(phones);
  assert.equal(s.heading(), '별 4개를 만났어요!');
  s.dispose();
});

test('on the shared table: the winner and the gathered page (frames 142-144)', async () => {
  const { phones } = await table2(2);
  const s = screenOn(phones[0], 2);
  const other = async value => { await settle(phones); phones[1].choose(1, value); await settle(phones); };
  deal(stars(4));
  await s.tap('풍선에 탈게요!');
  for (let k = 0; k < 2; k += 1) {
    await s.tap('내릴게요'); await other('off');
    deal(k ? stars(10) : stars(4));
    await s.tap('다시 띄울게요!'); await settle(phones);
  }
  await s.tap('더 갈게요!'); await other('off');
  deal(stars(10));
  await s.tap('우리는 더 가요!'); await settle(phones);
  await s.tap('이제 내릴게요!'); await settle(phones);
  await s.tap('이제 내릴게요!'); await settle(phones);
  assert.equal(s.heading(), '지우 님이 1등이에요!');
  await s.tap('이제 궁합을 볼게요!');
  await s.tap('다음 장을 볼게요');
  assert.equal(s.cls('bars')[0].children.length, 2);
  s.dispose();
});

/* ── a game this phone cannot replay, and values that are not moves ── */
const raw = (roomId, ids, i, extra) => post({ roomId, memberId: ids[i], key: String(i).repeat(32), game: 1, since: 0, ...extra });
/* A round the rules do not ask for: they wait for both seats, this one waits for one, and its move closes it. */
const narrow = (roomId, ids) => raw(roomId, ids, 0, { open: { n: 0, wait: [0], need: 1, secs: 60 }, move: { n: 0, value: 'go' } });

async function recovers(phones, phone, errors) {
  await phones[1].sync().catch(() => {});
  await phones[1].sync().catch(() => {});
  assert.equal(errors.length, 1, 'told once');
  assert.deepEqual([phones[1].info().running, phones[1].view(1)], [false, null]);
  const back = phone(0); // reloaded: it knows no game number
  deal(stars(9));
  back.start(0);
  await back.sync();
  assert.deepEqual([back.info().game, back.info().running, back.view(0)?.phase], [2, true, 'choose']);
  phones[1].start(1);
  await phones[1].sync();
  assert.deepEqual([phones[1].info().game, phones[1].view(1).phase], [2, 'choose']);
}

test('a round the rules do not ask for ends that game only: the next start makes game 2', async () => {
  const { phones, phone, errors, roomId, ids } = await table2(2);
  deal(stars(9));
  assert.equal((await raw(roomId, ids, 0, { start: { seats: ids, rules: 1 } })).status, 200); // before any phone opens round 0
  assert.equal((await narrow(roomId, ids)).status, 200);
  await recovers(phones, phone, errors);
});

test('a game of other rules in a live room: not running here, the next start makes game 2', async () => {
  const { phones, phone, errors, roomId, ids } = await table2(2);
  assert.equal((await raw(roomId, ids, 0, { start: { seats: ids, rules: 2 } })).status, 200);
  await recovers(phones, phone, errors);
});

test('a move value holding markup reaches no page', async () => {
  const { phones, errors, roomId, ids } = await table2(2);
  const s = screenOn(phones[0], 2);
  deal(stars(8));
  await s.tap('풍선에 탈게요!');
  await settle(phones);
  await s.tap('더 갈게요!');
  assert.equal((await raw(roomId, ids, 1, { move: { n: 0, value: '<b>x' } })).status, 200);
  await settle(phones);
  const marked = s.cls('balloon-game')[0].all(n => `${n.textContent}${n.innerHTML}${Object.values(n.attrs)}`.includes('<b>x'));
  assert.equal(marked.length, 0);
  assert.ok(!JSON.stringify({ ...phones[1].view(1), mine: null }).includes('<b>x'));
  assert.deepEqual(errors, []);
  s.dispose();
});
