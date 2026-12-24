/* Lobby of the group play (job A4): frames 1-5 and 134 of the approved mockup.
 * Observes: lobby.js on the real shell against a minimal DOM stand-in, content/ko/_play/lobby.json,
 * and the text of play.css. Does not observe: real layout (captures cover that) or the wiring (job W). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openLobby, lobbyText, LOBBY_GAMES } from './lobby.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';
import { setSpicyOptOut } from '../../settingsStore.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/lobby.json'));

class Node {
  constructor(tag, doc) { this.tagName = tag; this.doc = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  insertBefore(child, before) {
    if (!before) return this.appendChild(child);
    child.parentNode = this; this.children.splice(this.children.indexOf(before), 0, child); return child;
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  focus() {}
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); }
  all(fn) { return [...(fn(this) ? [this] : []), ...this.children.flatMap(c => c.all(fn))]; }
  querySelector(selector) { return this.all(n => n !== this && n.tagName === selector)[0] ?? null; }
}
function fakeDoc() {
  const doc = {};
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  return doc;
}

const NAMES = ['지우', '서연', '현우', '민호', '하늘', '도윤', '수아', '예준', '지안'];
const ALL = LOBBY_GAMES.map(g => g.id);
function open({ count = 4, built = ALL, flags, onInvite } = {}) {
  const doc = fakeDoc(), host = doc.createElement('div'), started = [], exits = [];
  const t = lobbyText(pack);
  const shell = mountShell({ host, doc, backLabel: t('back'), onExit: () => exits.push(1) });
  const players = NAMES.slice(0, count).map(name => ({ name }));
  const games = Object.fromEntries(built.map(id => [id, setup => started.push(setup)]));
  openLobby({ shell, doc, pack, players, games, flags, onInvite });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const words = node => node.all(() => true).map(n => n.textContent).filter(Boolean);
  const button = label => root().all(n => n.tagName === 'button' && words(n).includes(label))[0];
  const tap = label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); };
  return {
    shell, started, exits, cls, words, button, tap,
    heading: () => root().querySelector('h3')?.textContent,
    title: () => root().querySelector('h2').textContent,
    back: () => cls('back')[0].click(),
    card: name => cls('game').find(c => words(c).includes(name)),
    cards: () => cls('game').map(c => words(c)),
  };
}
const LIST = '어떤 놀이를 할까요?', PHONES = '휴대폰을 어떻게 쓸까요?', SEATS = '앉은 순서대로 눌러 주세요', MOOD = '어떤 분위기로 할까요?';

test('frame 1: seven games on top, two three-minute games, in the order of the mockup', () => {
  const s = open();
  assert.equal(s.title(), '모임 놀이');
  assert.equal(s.heading(), LIST);
  assert.equal(s.cls('tag')[0].getAttribute('aria-label'), '4명');
  const [top, short] = s.cls('games');
  assert.deepEqual(top.children.map(c => s.words(c)[0]), ['내마음 폭탄', '내 안의 마피아', '우리 모두 이상형', '눈치 한 장', '마음 눈금', '깜짝 상자', '풍선 어디까지']);
  assert.deepEqual(short.children.map(c => s.words(c)[0]), ['내 마음 맞히기', '같이 할 일 정하기']);
  assert.equal(s.cls('tier')[0].textContent, '3분 놀이');
  assert.deepEqual(s.words(s.card('내마음 폭탄')), ['내마음 폭탄', '들고 있으면 펑!', '2~8명']);
  assert.deepEqual(s.words(s.card('풍선 어디까지')), ['풍선 어디까지', '더 갈까, 내릴까?', '2~8명', '각자']);
  assert.ok(top.children.every(c => c.className === 'game game--top' && !c.disabled && c.innerHTML.startsWith('<svg')));
  assert.ok(short.children.every(c => c.className === 'game'));
});

test('frame 2: count limits per game', () => {
  const two = open({ count: 2 });
  for (const [name, min] of [['내 안의 마피아', 4], ['우리 모두 이상형', 3], ['깜짝 상자', 3]]) {
    const card = two.card(name);
    assert.equal(card.disabled, true, name);
    assert.ok(two.words(card).includes(`${min}명부터 할 수 있어요`), name);
    card.click();
    assert.equal(two.heading(), LIST);
  }
  assert.equal(two.cls('game').filter(c => c.disabled).length, 3);
  const seven = open({ count: 7 });
  assert.ok(seven.words(seven.card('깜짝 상자')).includes('6명까지 할 수 있어요'));
  // This game is played on one phone only, up to eight players, with invite on as well.
  assert.equal(seven.card('눈치 한 장').disabled, false);
  assert.equal(open({ count: 8, flags: { v2PlayInvite: true } }).card('눈치 한 장').disabled, false);
  assert.ok(seven.words(seven.card('눈치 한 장')).includes('2~8명'));
  assert.ok(open({ count: 9 }).cls('game').every(c => !c.disabled)); // nine or more pick who plays
});

test('a game that is not built has no card, so it cannot be started', () => {
  const s = open({ built: ['bomb'] });
  assert.deepEqual(s.cards().map(w => w[0]), ['내마음 폭탄', '풍선 어디까지']);
  assert.equal(s.cls('tier').length, 0);
  assert.equal(s.cls('games').length, 1);
  assert.deepEqual(open({ built: ['bomb'], flags: { v2PlayInvite: true } }).cards().map(w => w[0]), ['내마음 폭탄']);
});

test('frame 134: the balloon asks for own phones while invite is off', () => {
  let invited = 0;
  const s = open({ built: [], onInvite: () => invited++ });
  s.card('풍선 어디까지').click();
  assert.equal(s.title(), '풍선 어디까지');
  assert.equal(s.heading(), '각자 휴대폰이 필요해요');
  assert.equal(s.cls('hop').length, 1);
  s.tap('친구를 초대할게요');
  assert.equal(invited, 1);
  s.tap('다른 놀이를 고를게요');
  assert.equal(s.heading(), LIST);
  assert.deepEqual(s.started, []);
  const none = open();
  none.card('풍선 어디까지').click();
  assert.equal(none.button('친구를 초대할게요'), undefined);
});

test('frame 3 is skipped while invite is off', () => {
  const s = open();
  s.card('마음 눈금').click();
  assert.equal(s.heading(), SEATS);
});

test('frame 3 with invite on: asked once, not for the bomb, own phones skip the seats', () => {
  const s = open({ flags: { v2PlayInvite: true } });
  s.card('내마음 폭탄').click();
  assert.equal(s.heading(), SEATS);
  s.back(); s.card('마음 눈금').click();
  assert.equal(s.heading(), PHONES);
  assert.equal(s.cls('tile').length, 2);
  s.tap('각자 자기 것으로 할게요');
  assert.deepEqual(s.started.map(x => [x.game, x.phones, x.order]), [['mindGauge', 'each', null]]);
  s.back(); s.card('내 안의 마피아').click();
  assert.equal(s.started[1].phones, 'each');
  // Own phones are never offered for the notice-card game.
  s.card('눈치 한 장').click();
  assert.notEqual(s.heading(), PHONES);
});

test('frame 4: the tap order is the seat order, asked once', () => {
  const s = open();
  s.card('마음 눈금').click();
  const confirmBtn = () => s.button('이 순서가 맞아요');
  assert.deepEqual(s.cls('name').map(n => s.words(n)[0]), NAMES.slice(0, 4));
  assert.equal(confirmBtn().disabled, true);
  s.tap('서연'); s.tap('지우');
  s.tap('다시 누를게요');
  assert.ok(!s.words(s.cls('names')[0]).some(w => /번$/.test(w)));
  s.tap('현우'); s.tap('현우'); s.tap('지우'); s.tap('민호');
  assert.equal(confirmBtn().disabled, true);
  s.tap('서연');
  assert.equal(confirmBtn().disabled, false);
  assert.deepEqual(s.cls('name').map(n => s.words(n)[1]), ['2번', '4번', '1번', '3번']);
  s.tap('이 순서가 맞아요');
  assert.deepEqual(s.started[0], { game: 'mindGauge', phones: 'one', order: [2, 0, 3, 1], mood: null, close: false });
  s.back(); s.card('내마음 폭탄').click();
  assert.deepEqual(s.started[1].order, [2, 0, 3, 1]);
});

function toMood(options) {
  const s = open(options);
  s.card('내 마음 맞히기').click();
  for (const name of NAMES.slice(0, 4)) s.tap(name);
  s.tap('이 순서가 맞아요');
  return s;
}

test('frame 5: the mood of a game with questions; back goes one step at a time', () => {
  const s = toMood();
  assert.equal(s.title(), '내 마음 맞히기');
  assert.equal(s.heading(), MOOD);
  assert.equal(s.cls('spicy').length, 0, 'close-friend mode is parked');
  s.back();
  assert.equal(s.heading(), SEATS);
  assert.equal(s.button('이 순서가 맞아요').disabled, false, 'the order is still there');
  s.back();
  assert.equal(s.heading(), LIST);
  s.card('내 마음 맞히기').click();
  assert.equal(s.heading(), MOOD);
  s.tap('놀리기');
  assert.deepEqual([s.started[0].mood, s.started[0].close], ['tease', false]);
  s.tap('연아가 골라 주세요');
  assert.equal(s.started[1].mood, 'auto');
  s.back(); s.back();
  assert.equal(s.exits.length, 1);
});

test('frame 5: the close-friend switch, only with its flag', () => {
  const s = toMood({ flags: { v2PlayClose: true } });
  const toggle = s.shell.root.all(n => n.attrs.role === 'switch')[0];
  assert.equal(toggle.getAttribute('aria-checked'), 'false');
  assert.equal(toggle.getAttribute('aria-label'), '친한친구 모드');
  toggle.click();
  assert.equal(toggle.getAttribute('aria-checked'), 'true');
  assert.match(toggle.children[0].className, /\bon\b/);
  s.tap('가볍게');
  assert.deepEqual([s.started[0].mood, s.started[0].close], ['fun', true]);
});

test('games that arrive later are added in their places; the cards already there stay', () => {
  const doc = fakeDoc(), host = doc.createElement('div'), t = lobbyText(pack);
  const shell = mountShell({ host, doc, backLabel: t('back'), onExit: () => {} });
  const games = { mafia: () => {} };
  let returned = 0;
  const lobby = openLobby({ shell, doc, pack, players: NAMES.slice(0, 4).map(name => ({ name })), games,
    flags: { v2PlayInvite: true }, onReturn: () => { returned++; } });
  const cards = () => shell.root.all(n => n.className.split(' ').includes('game'));
  const names = () => cards().map(c => c.all(n => n.tagName === 'b')[0].textContent);
  const mafia = cards()[0];
  Object.assign(games, { bomb: () => {}, decide: () => {} });
  lobby.refresh();
  assert.deepEqual(names(), ['bomb', 'mafia', 'decide'].map(id => t(`game.${id}`)));
  assert.equal(cards()[1], mafia);
  assert.equal(returned, 0, 'the first showing is not a return');
  lobby.showList();
  assert.equal(returned, 1);
  assert.equal(cards().length, 3);
});

test('the lobby words pass the copy rules of their bucket', () => {
  const { lexicon } = loadBaseline();
  const hits = Object.entries(pack.buckets).flatMap(([kind, bucket]) =>
    bucket.items.flatMap(item => inspect(item.text, kind, lexicon).map(hit => `${item.key}: ${hit.rule}`)));
  assert.deepEqual(hits, []);
});

test('no words in the screen module; every motion class of the art has a rule', () => {
  assert.doesNotMatch(read('./lobby.js'), /[가-힣]/);
  const css = read('../../../public/assets/play.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const name of ['mv', 'eye', 'hop', 'beat', 'rock', 'spin', 'turn', 'wig', 'flick', 'spark', 'look']) {
    assert.match(css, new RegExp(`\\.play-root \\.${name}\\s*\\{[^}]*animation:`), name);
  }
  assert.doesNotMatch(css, /prefers-reduced-motion/);
});

test('nine or more: who plays is tapped in seat order for each game; eight or fewer stay as they were', () => {
  const s = open({ count: 9 });
  assert.equal(s.card('내 안의 마피아').disabled, false);
  s.card('내 안의 마피아').click();
  const cards = () => s.cls('name');
  const okButton = () => s.cls('btn')[0];
  const tap = i => cards()[i].click();
  assert.equal(s.heading(), '누가 할까요?');
  assert.equal(okButton().disabled, true);
  [2, 0, 1].forEach(tap);
  assert.equal(okButton().textContent, '1명을 더 골라 주세요');
  tap(0); // taken out again, the numbers behind it move up
  assert.deepEqual(s.words(cards()[1]).slice(1), ['2번']);
  [0, 3, 4, 5, 6, 7].forEach(tap);
  assert.equal(okButton().textContent, '이 8명으로 할게요');
  assert.equal(cards()[8].disabled, true);
  okButton().click();
  assert.deepEqual(s.started[0].order, [2, 1, 0, 3, 4, 5, 6, 7]);

  s.shell.show({ title: '', paint() {} });
  const again = open({ count: 9 });
  again.card('내 안의 마피아').click();
  [0, 1, 2, 3, 4, 5, 6, 7].forEach(i => again.cls('name')[i].click());
  again.back();
  again.card('깜짝 상자').click();
  assert.equal(again.cls('btn')[0].textContent, '2명을 빼 주세요');
  assert.equal(again.cls('btn')[0].disabled, true);
  assert.equal(again.cls('name')[8].disabled, true);

  const eight = open({ count: 8 });
  eight.card('내 안의 마피아').click();
  assert.equal(eight.heading(), '앉은 순서대로 눌러 주세요');
});

test('opted out of spicy content: no close-friend switch, and no game is opened with it on', t => {
  t.after(() => setSpicyOptOut(false));
  const s = open({ flags: { v2PlayClose: true, v2PlayInvite: false } });
  const toMood = () => {
    s.card('내 마음 맞히기').click();
    if (s.heading() === SEATS) {
      NAMES.slice(0, 4).forEach(name => s.tap(name));
      s.tap('이 순서가 맞아요');
    }
    assert.equal(s.heading(), MOOD);
  };
  toMood();
  s.cls('togb')[0].click();
  setSpicyOptOut(true);
  s.tap('연아가 골라 주세요');
  assert.equal(s.started.at(-1).close, false, 'a switch turned on before the opt-out counts no more');
  s.back(); // to the seats
  s.back(); // to the list
  toMood();
  assert.equal(s.cls('spicy').length, 0);
  s.tap('연아가 골라 주세요');
  assert.equal(s.started.at(-1).close, false);
});
