/* Mafia screens (jobs B10 and B11): frames 30-58 of the approved mockup, one phone.
 * Observes: mafia.js, mafia-day.js and mafia-end.js on the real shell and rules against a minimal DOM stand-in:
 * words, order of screens, the shape of each screen, listeners left behind; the `ui` words of mafia.json;
 * the text of play-mafia.css.
 * Does not observe: real layout, colours or motion, the real shared ending (a stand-in here), or the wiring. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openMafia, SCENE_MS } from './mafia.js';
import { HOLD_OPEN_MS } from './hold.js';
import { CAUGHT_LINES, openDay, WRONG_LINES } from './mafia-day.js';
import { createGame, listClues, MAX_ROUNDS, resolveNight } from '../rules/mafia.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/mafia.json'));
const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));
import { strictKeys } from '../../../tools/_strict-keys.mjs';
const buckets = strictKeys(pack.buckets, Object.keys(pack.buckets), 'mafia.buckets');

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { this.listeners.click?.({}); }
  focus() { Node.focused = this; }
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); }
  all(fn) { return [...(fn(this) ? [this] : []), ...this.children.flatMap(c => c.all(fn))]; }
  querySelector(selector) { return this.all(n => n !== this && n.tagName === selector)[0] ?? null; }
}

const NAMES = ['지우', '태오', '서연', '민호', '하나', '유나', '도윤', '세아'];
const QUESTIONS = ['trust', 'together', 'thanks', 'imagine', 'tonight'].flatMap(b => pack.buckets[b].items.map(i => i.text));

/** A fixed random source. */
function dice(seed) {
  let x = seed;
  return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
}

/** Lets a fake document hear visibilitychange. hide() hides and shows again; hide.see(state) does one half. */
function hider(doc) {
  const heard = new Set(), add = doc.addEventListener, remove = doc.removeEventListener;
  doc.visibilityState = 'visible';
  doc.addEventListener = (type, fn) => { if (type === 'visibilitychange') heard.add(fn); add?.(type, fn); };
  doc.removeEventListener = (type, fn) => { if (type === 'visibilitychange') heard.delete(fn); remove?.(type, fn); };
  const see = state => { doc.visibilityState = state; [...heard].forEach(fn => fn()); };
  const hide = () => { see('hidden'); see('visible'); };
  hide.see = see;
  return hide;
}

function open({ count = 6, seed = 7, ...options } = {}) {
  const heard = {};
  const doc = {
    createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag),
    addEventListener: (type, fn) => (heard[type] ??= new Set()).add(fn),
    removeEventListener: (type, fn) => heard[type]?.delete(fn),
  };
  const backs = [], seen = new Map();
  const hide = hider(doc);
  const shell = mountShell({ host: new Node('div'), doc, backLabel: '뒤로 가기', onExit: () => {} });
  openMafia({
    shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })), random: dice(seed),
    storage: { getItem: k => seen.get(k) ?? null, setItem: (k, v) => seen.set(k, v) },
    onBack: () => backs.push(1), ...options,
  });
  const cls = name => shell.root.all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const s = {
    hide, shell, backs, cls, text, heard,
    heading: () => shell.root.querySelector('h3')?.textContent,
    title: () => shell.root.querySelector('h2').textContent,
    body: () => text(cls('body')[0]),
    foot: () => text(cls('foot')[0]),
    listeners: () => Object.values(heard).reduce((n, set) => n + set.size, 0),
    tap(label) {
      const found = shell.root.all(n => n.tagName === 'button').find(b => text(b).split('|').includes(label));
      assert.ok(found, `button ${label}`);
      found.click();
    },
    press(id = 1) { cls('hold')[0].listeners.pointerdown({ button: 0, pointerId: id, preventDefault() {} }); },
    release(id = 1) { for (const fn of [...(heard.pointerup ?? [])]) fn({ pointerId: id }); },
    /** Tag and class of every element of the body, without words. */
    shape: () => cls('body')[0].all(() => true).map(n => `${n.tagName}.${n.className}`).join(' '),
  };
  return s;
}

const receive = (s, name) => { assert.equal(s.heading(), `${name} 님 차례예요`); s.cls('btn')[0].click(); };

/** From frame 30 to the first night; returns each player's card as read on the phone. */
function deal(s, names) {
  s.tap('시작할게요!');
  s.tap('건너뛸게요');
  assert.equal(s.heading(), '역할이 정해졌어요');
  s.cls('btn')[0].click();
  const cards = names.map((name, at) => {
    if (at) receive(s, name);
    const closed = s.body();
    assert.equal(closed, '꾹 누르면 내 역할이 보여요');
    s.press();
    const card = { role: s.heading(), text: s.body(), shape: s.shape() };
    s.release();
    assert.equal(s.body(), closed, 'the card goes with the finger');
    s.tap('다 봤어요');
    return card;
  });
  assert.equal(s.listeners(), 0, 'no page listener stays');
  return cards;
}

/** One night. choose(name, names, s) returns the tapped name. */
function night(s, names, choose) {
  return names.map(name => {
    receive(s, name);
    const pick = { ask: s.heading(), title: s.title(), body: s.body(), shape: s.shape(), foot: s.foot() };
    const options = s.cls('name').map(n => s.text(n));
    s.tap(choose(name, options, s));
    const after = { heading: s.heading(), shape: s.shape(), text: s.body() };
    s.tap('다 봤어요');
    return { name, options, pick, after };
  });
}

test('frames 30 and 31: start and the rules sheet with the role counts', () => {
  for (const [count, roles] of [[6, '마피아|2명|형사|1명|의사|1명|시민|2명'], [5, '마피아|1명|형사|1명|시민|3명'], [8, '마피아|2명|형사|1명|의사|1명|시민|4명']]) {
    const s = open({ count });
    assert.equal(s.title(), '내 안의 마피아');
    assert.equal(s.cls('head')[0].children[2].getAttribute('aria-label'), `${count}명`);
    assert.equal(s.heading(), '이 안에 마피아가 있어요');
    s.tap('놀이 방법 보기');
    assert.equal(s.text(s.cls('rolecount')[0]), roles);
    assert.match(s.body(), /첫날 밤에는 아무도 나가지 않아요/);
    s.tap('알겠어요');
    assert.equal(s.cls('sheet').length + s.cls('dim').length, 0);
    s.cls('back')[0].click();
    assert.equal(s.backs.length, 1);
  }
});

test('frames 32-34: the scenes go on by themselves, by a tap, or are skipped', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = open();
  s.tap('시작할게요!');
  assert.equal(s.heading(), '어두운 밤,\n마피아가 찾아왔어요');
  assert.match(s.shell.root.className, /phone--night pm-bare/);
  t.mock.timers.tick(SCENE_MS - 1);
  assert.match(s.heading(), /^어두운 밤/);
  t.mock.timers.tick(1);
  assert.equal(s.heading(), '쉿!\n모두 숨으세요');
  s.cls('body')[0].click();
  assert.equal(s.heading(), '역할이 정해졌어요');
  assert.match(s.body(), /지우 님부터 몰래 보세요/);
  t.mock.timers.tick(SCENE_MS * 3);
  assert.equal(s.heading(), '역할이 정해졌어요', 'the old scene timer is gone');
  assert.equal(s.foot(), '제가 지우예요');
});

test('frames 35-39: every role on the same card; the mafia learn each other', () => {
  const s = open(), names = NAMES.slice(0, 6), cards = deal(s, names);
  const roles = cards.map(c => c.role);
  assert.deepEqual([...roles].sort(), ['마피아', '마피아', '시민', '시민', '의사', '형사']);
  const [a, b] = names.filter((_, i) => roles[i] === '마피아');
  for (const [i, card] of cards.entries()) {
    if (card.role === '마피아') assert.match(card.text, new RegExp(`${names[i] === a ? b : a} 님과 한편이에요`));
    else assert.doesNotMatch(card.text, /님/);
    // the partner's small face is the only difference the mockup allows
    assert.equal(card.shape.replace('p. span. span.', 'p. span.'), cards[0].shape.replace('p. span. span.', 'p. span.'));
  }
});

test('the card also opens for five seconds, and closes when the page is hidden', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = open();
  s.tap('시작할게요!');
  s.tap('건너뛸게요');
  s.cls('btn')[0].click();
  assert.equal(s.foot(), '누르기 어려우면 5초만 열게요');
  s.tap('누르기 어려우면 5초만 열게요');
  assert.equal(s.cls('rcard').length, 1);
  t.mock.timers.tick(HOLD_OPEN_MS);
  assert.equal(s.cls('rcard').length, 0);
  s.press(3);
  s.release(4);
  assert.equal(s.cls('rcard').length, 1, 'another finger does not close it');
  for (const fn of [...s.heard.visibilitychange]) fn();
  assert.equal(s.cls('rcard').length, 0);
});

test('frames 40-44: the first night has one shape and one tap count for every role', () => {
  const s = open(), names = NAMES.slice(0, 6), roles = deal(s, names).map(c => c.role);
  const turns = night(s, names, (_, options) => options[0]);
  const mafia = names.filter((_, i) => roles[i] === '마피아');
  for (const [i, turn] of turns.entries()) {
    assert.equal(turn.pick.title, '첫째 날 밤');
    assert.deepEqual(turn.options, names.filter(n => n !== turn.name));
    assert.equal(turn.pick.shape, turns[0].pick.shape);
    assert.equal(turn.pick.foot, '');
    assert.equal(turn.after.shape, turns[0].after.shape);
    if (roles[i] === '마피아') assert.equal(turn.pick.ask, '가장 잘 속을 것 같은 사람은?');
    else if (roles[i] === '형사') assert.equal(turn.pick.ask, '누구의 정체를 알아볼까요?');
    else assert.ok(QUESTIONS.includes(turn.pick.ask), turn.pick.ask);
    assert.equal(turn.after.heading, roles[i] !== '형사' ? '잘 골랐어요'
      : mafia.includes(turn.options[0]) ? '마피아가 맞아요' : '마피아가 아니에요');
    assert.match(turn.after.text, new RegExp(`${turn.options[0]} 님`));
  }
  assert.equal(s.heading(), '첫날 밤은 모두 무사해요');
});

test('the detective reads both answers', () => {
  const seen = new Set();
  for (let seed = 1; seed < 40 && seen.size < 2; seed++) {
    const s = open({ seed }), names = NAMES.slice(0, 6), roles = deal(s, names).map(c => c.role);
    const turns = night(s, names, (_, options) => options.at(-1)), at = roles.indexOf('형사');
    const checked = roles[names.indexOf(turns[at].options.at(-1))];
    assert.equal(turns[at].after.heading, checked === '마피아' ? '마피아가 맞아요' : '마피아가 아니에요');
    seen.add(checked === '마피아');
  }
  assert.equal(seen.size, 2);
});

const NOBODY = '아무도 의심하지 않을게요';

/** One round of taps by the living, up to the opened drum. choose(name, others) returns [trust, suspect or null]. */
function vote(s, alive, choose) {
  s.cls('btn')[0].click();
  const turns = alive.map((name, at) => {
    receive(s, name);
    const options = s.cls('name').map(n => s.text(n)), [trust, suspect] = choose(name, options);
    const first = { ask: s.heading(), title: s.title(), shape: s.shape(), foot: s.foot(), text: s.body() };
    assert.match(s.cls('tag--who')[0].getAttribute('aria-label'), new RegExp(`${name} 님 차례, ${alive.length}명 가운데 ${at + 1}번째`));
    assert.doesNotMatch(s.shell.root.className, /phone--night/);
    s.tap(trust);
    const second = { ask: s.heading(), options: s.cls('name').map(n => s.text(n)), shape: s.shape() };
    s.tap(suspect ?? NOBODY);
    return { name, options, first, second };
  });
  openDrum(s);
  return turns;
}

/** The second round after a tie. choose(name) returns a tied name or null. */
function revote(s, alive, choose) {
  const seen = alive.map(name => {
    receive(s, name);
    const screen = { heading: s.heading(), text: s.body(), shape: s.shape() };
    s.tap(choose(name) ?? NOBODY);
    return screen;
  });
  openDrum(s);
  return seen;
}

function openDrum(s) {
  assert.equal(s.heading(), '두구두구두구!');
  assert.equal(s.body(), '두구두구두구!|가장 의심받은 사람은 누구일까요?', 'the drum gives nothing away');
  s.tap('누구인지 열게요!');
}

/** Nobody is voted out, and the next night begins. */
function quietDay(s, alive) {
  vote(s, alive, (_, options) => [options[0], null]);
  assert.equal(s.heading(), '아무도 의심받지 않았어요');
  assert.match(s.body(), /오늘은 아무도 나가지 않아요/);
  assert.equal(s.cls('faces').length, 0);
  s.cls('btn')[0].click();
}

/** Taps with which one night ends as wished: mafia on `victim`, the doctor on `saved`. */
const taps = ({ mafia, doctor }, victim, saved) => (name, options) => (mafia.includes(name) ? victim
  : name === doctor ? saved : options[0]);

/** A dealt game of 6 or of `count`, with the names behind every role. */
function dealt(options = {}) {
  const s = open(options), names = NAMES.slice(0, options.count ?? 6), roles = deal(s, names).map(c => c.role);
  const of = role => names.filter((_, i) => roles[i] === role);
  return { s, names, mafia: of('마피아'), detective: of('형사')[0], doctor: of('의사')[0], citizens: of('시민') };
}

test('frames 50, 51 and 54: later nights, the refused names, the turn of those who are out', () => {
  const s = open(), names = NAMES.slice(0, 6), roles = deal(s, names).map(c => c.role);
  const of = role => names.filter((_, i) => roles[i] === role);
  const [m1, m2] = of('마피아'), [doctor] = of('의사'), [victim] = of('시민'), other = of('시민')[1];
  night(s, names, (_, options) => options[0]);
  quietDay(s, names);

  let refusals = 0;
  const refused = (name, wanted, safe, words) => {
    const button = s.cls('name').find(n => s.text(n) === wanted), before = JSON.stringify([button.attrs, button.className]);
    s.tap(wanted);
    assert.equal(s.cls('name').length > 0, true, 'the screen stays');
    assert.match(s.body(), words);
    assert.equal(JSON.stringify([button.attrs, button.className]), before, 'the refused name looks the same');
    const once = s.body();
    s.tap(wanted);
    assert.equal(s.body(), once, 'said once');
    refusals++;
    return safe;
  };
  const second = night(s, names, (name, options) => {
    if (name === m1) return refused(name, m2, victim, /한편인 사람은 고를 수 없어요/);
    if (name === m2) return victim;
    return name === doctor ? other : options[0];
  });
  assert.equal(second[0].pick.title, '둘째 날 밤');
  assert.ok(second.every(turn => turn.pick.shape === second[0].pick.shape && !/고를 수 없어요|지킨/.test(turn.pick.body)));
  assert.equal(second[names.indexOf(m2)].pick.ask, '오늘 밤 누구를 내보낼까요?');
  assert.equal(second[names.indexOf(doctor)].pick.ask, '누구를 지켜 줄까요?');
  assert.equal(s.heading(), `${victim} 님이 사라졌어요`);
  assert.match(s.body(), /마피아는 아니었어요/);

  quietDay(s, names.filter(name => name !== victim));
  const third = night(s, names, (name, options) => {
    if (name === doctor) return refused(name, other, m1, /어젯밤에 지킨 사람이에요/);
    return [m1, m2].includes(name) ? other : options[0];
  });
  assert.equal(refusals, 2);
  assert.equal(third.length, 6, 'the player who is out keeps the turn');
  const out = third[names.indexOf(victim)];
  assert.equal(out.pick.ask, '남은 마피아는 누구일까요?');
  assert.match(out.pick.body, /맞히면 복수 성공이에요/);
  assert.equal(out.options.length, 5);
  assert.equal(out.after.heading, '잘 골랐어요', 'a guess is not answered');
  assert.ok(third.filter(turn => turn !== out).every(turn => turn.options.length === 4 && !turn.options.includes(victim)));
});

test('frames 45-49: the first morning, two taps each, the drum and the result', () => {
  const { s, names, mafia: [m1, m2], doctor, detective } = dealt();
  night(s, names, (_, options) => options[0]);
  assert.equal(s.title(), '둘째 날 아침');
  assert.equal(s.cls('tag')[0].getAttribute('aria-label'), '6명');
  assert.match(s.body(), /하지만 마피아가 숨어 있어요/);
  assert.doesNotMatch(s.body(), /의사|형사|지켜/);
  const clue = s.text(s.cls('clue')[0]);
  assert.match(clue, /님 (가운데|바로 옆자리에)/);
  assert.equal(s.foot(), '마피아를 찾을게요!');

  const turns = vote(s, names, (name, options) => (name === m1 ? [options[0], null] : [options.find(o => o !== m1), m1]));
  for (const { name, options, first, second } of turns) {
    assert.deepEqual(options, names.filter(n => n !== name));
    assert.deepEqual([first.ask, first.title, first.foot, second.ask], ['누구를 믿나요?', '둘째 날 낮', '단서를 다시 볼게요', '누가 마피아 같나요?']);
    assert.deepEqual(second.options, options, 'the trusted name is not hidden or marked');
    assert.equal(first.shape, turns[0].first.shape);
    assert.equal(second.shape, turns[0].second.shape);
    assert.doesNotMatch(first.text, /의사|형사/);
  }
  assert.equal(s.title(), '둘째 날 낮');
  assert.match(s.body(), new RegExp(`^${m1} 님은 마피아였어요!\\|아직 한 명이 남았어요.\\|5표$`));
  assert.deepEqual(s.cls('faces')[0].children.map(n => n.getAttribute('aria-label')), names.filter(n => n !== m1).map(n => `${n} 님`));
  assert.equal(s.foot(), '두 번째 밤으로 갈게요|누가 누구를 골랐는지 볼게요');
  s.tap('누가 누구를 골랐는지 볼게요');
  assert.equal(s.cls('flow').length, 6);
  assert.match(s.body(), /의심한 사람이 없어요/);
  s.tap('결과로 돌아갈게요');
  assert.equal(s.heading(), `${m1} 님은 마피아였어요!`);
  s.tap('두 번째 밤으로 갈게요');

  // the doctor keeps the chosen player in: nobody is named
  const alive = names.filter(n => n !== m1);
  night(s, names, taps({ mafia: [m2], doctor }, detective, detective));
  assert.equal(s.title(), '셋째 날 아침');
  assert.match(s.body(), /^아무도 사라지지 않았어요\|의사가 지켜 냈어요\./);
  assert.equal(s.cls('tag')[0].getAttribute('aria-label'), '5명');

  // the last mafia: the game is over, and only now the roles
  vote(s, alive, name => (name === m2 ? [alive.find(n => n !== m2), null] : [alive.find(n => n !== name && n !== m2), m2]));
  assert.equal(s.heading(), `${m2} 님은 마피아였어요!`);
  assert.doesNotMatch(s.body(), /아직 한 명/);
  assert.match(s.foot(), /^모두의 역할을 볼게요/);
  s.tap('모두의 역할을 볼게요');
  assert.equal(s.heading(), '시민 편이 이겼어요!');
});

test('the same person twice, and the clue again', () => {
  const { s, names } = dealt();
  night(s, names, (_, options) => options[0]);
  const clue = s.text(s.cls('clue')[0]);
  s.tap('마피아를 찾을게요!');
  receive(s, names[0]);
  assert.equal(s.cls('clue').length, 0);
  s.tap('단서를 다시 볼게요');
  assert.equal(s.text(s.cls('clue')[0]), clue);
  assert.equal(s.foot(), '');
  assert.equal(Node.focused, s.cls('clue')[0], 'focus moves to the clue');
  s.tap(names[1]);
  const chosen = s.cls('name')[0], before = JSON.stringify([chosen.attrs, chosen.className]);
  s.tap(names[1]);
  s.tap(names[1]);
  assert.equal(s.heading(), '누가 마피아 같나요?');
  assert.equal(s.body().match(/방금 믿는다고 고른 사람이에요/g).length, 1);
  assert.equal(JSON.stringify([chosen.attrs, chosen.className]), before);
  s.tap(names[2]);
  assert.equal(s.heading(), `${names[1]} 님 차례예요`);
});

test('frame 53: one more round after a tie, and only one', () => {
  const { s, names, mafia: [m1], citizens: [c1] } = dealt();
  night(s, names, (_, options) => options[0]);
  const split = (name, options) => {
    const suspect = name === c1 ? m1 : name === m1 ? c1 : names.filter(n => n !== c1 && n !== m1).indexOf(name) % 2 ? c1 : m1;
    return [options.find(o => o !== suspect), suspect];
  };
  vote(s, names, split);
  assert.equal(s.heading(), `${names[0]} 님 차례예요`);
  // a tied player sees both names too; their own only says to choose another
  receive(s, names[0]);
  assert.deepEqual(s.cls('tile').map(n => s.text(n)), names.filter(n => n === c1 || n === m1));
  assert.equal(s.heading(), '세 표씩 똑같아요!');
  assert.doesNotMatch(s.body(), /또 똑같아요|오늘은 아무도/);
  s.cls('back')[0].click();
  assert.equal(s.heading(), `${names[0]} 님 차례예요`);

  const again = dealt();
  night(again.s, names, (_, options) => options[0]);
  vote(again.s, names, split);
  const seen = revote(again.s, names, name => split(name, names)[1]);
  assert.ok(seen.every(({ heading, shape }) => heading === '세 표씩 똑같아요!' && shape === seen[0].shape));
  assert.equal(again.s.heading(), '또 똑같아요');
  assert.match(again.s.body(), /오늘은 아무도 나가지 않아요/);
  assert.match(again.s.foot(), /^두 번째 밤으로 갈게요/, 'no third round');

  const out = dealt();
  night(out.s, names, (_, options) => options[0]);
  vote(out.s, names, split);
  revote(out.s, names, name => (name === c1 ? m1 : c1));
  assert.match(out.s.body(), new RegExp(`^${c1} 님은 마피아가 아니었어요\\|.*5표$`));
  const wrong = pack.buckets['day-out'].items.filter(i => WRONG_LINES.includes(i.n)).map(i => i.text.replace('{name}', c1));
  assert.ok(wrong.some(text => out.s.body().includes(text)));
});

test('Back: a private screen goes to its handover, a choice made stays made, and the game can be taken up again', () => {
  const RESUME = '하던 놀이를 이어서 할게요', s = open(), names = NAMES.slice(0, 6);
  const back = () => s.cls('back')[0].click();
  s.tap('놀이 방법 보기');
  assert.equal(s.cls('btn').length, 1, 'only the picture is behind the sheet');
  back();
  assert.equal(s.cls('sheet').length, 0);
  assert.equal(s.heading(), '이 안에 마피아가 있어요');
  assert.equal(s.backs.length, 0);
  s.tap('시작할게요!');
  s.tap('건너뛸게요');
  s.cls('btn')[0].click();
  s.press();
  const role = s.heading();
  back();
  assert.equal(s.heading(), '지우 님 차례예요');
  assert.ok(!s.body().includes(role));
  back();
  assert.equal(s.heading(), '이 안에 마피아가 있어요');
  s.tap(RESUME);
  for (const name of names) { receive(s, name); s.press(); s.release(); s.tap('다 봤어요'); }

  receive(s, '지우');
  const ask = s.heading();
  back();
  receive(s, '지우');
  assert.equal(s.heading(), ask, 'the same question');
  s.cls('name')[0].click();
  const picked = s.body();
  back();
  assert.equal(s.heading(), '지우 님 차례예요');
  s.cls('btn')[0].click();
  assert.equal(s.body(), picked, 'no second choice');
  s.tap('다 봤어요');
  night(s, names.slice(1), (_, options) => options[0]);
  const morning = s.body();
  back();
  s.tap(RESUME);
  assert.equal(s.body(), morning, 'the same clue');
  s.cls('btn')[0].click();
  receive(s, '지우');
  s.cls('name')[0].click();
  assert.equal(s.heading(), '누가 마피아 같나요?');
  back();
  assert.equal(s.cls('name').length, 5);
  back();
  assert.equal(s.heading(), '지우 님 차례예요');
  back();
  s.tap('시작할게요!');
  back();
  assert.doesNotMatch(s.body(), /님 차례예요/);
  s.tap(RESUME);
  assert.equal(s.heading(), '어두운 밤,\n마피아가 찾아왔어요', 'the new game, not the left one');
});

test('a tied player who taps their own name chooses again; three tied names', () => {
  const { s, names } = dealt();
  night(s, names, (_, options) => options[0]);
  const target = { [names[0]]: names[1], [names[1]]: names[2], [names[2]]: names[0] };
  vote(s, names, (name, options) => [options.find(o => o !== target[name]), target[name] ?? null]);
  receive(s, names[0]);
  assert.equal(s.heading(), '한 표씩 똑같아요!');
  assert.deepEqual(s.cls('name').map(n => s.text(n)), names.slice(0, 3));
  s.tap(names[0]);
  assert.match(s.body(), /나를 고를 수는 없어요/);
  s.tap(NOBODY);
  assert.equal(s.heading(), `${names[1]} 님 차례예요`);
});

test('the lines for who is out fit mafia and not mafia', () => {
  const text = n => pack.buckets['day-out'].items.find(i => i.n === n)?.text;
  assert.deepEqual(CAUGHT_LINES.map(text), ['{name} 님의 연기는 여기까지였어요.', '딱 맞혔어요. {name} 님이 박수를 치며 나가요.',
    '이번에는 마을 사람들의 생각이 맞았어요.', '{name} 님은 이제 숨지 않아도 돼요.', '{name} 님, 그동안 어떻게 속였는지 이야기해 주세요.',
    '{name} 님은 마지막까지 잘 숨어 있었어요.', '{name} 님도 잘했지만 마을 사람들이 더 잘 찾았어요.',
    '숨어 있던 {name} 님을 마을이 찾아냈어요.', '{name} 님, 이제 편하게 구경해 주세요.', '{name} 님의 비밀이 드디어 밝혀졌어요.',
    '마을 사람들의 눈이 정확했어요.', '{name} 님, 속이느라 정말 애썼어요.', '이번 추리는 아주 훌륭했어요.', '{name} 님이 멋쩍게 웃으며 나가요.']);
  assert.deepEqual(WRONG_LINES.map(text), ['{name} 님이 억울한 얼굴로 떠났어요. 진짜 억울했어요.', '미안해요, {name} 님. 다들 눈빛이 수상하다고 했어요.',
    '{name} 님에게 미안하다고 말해 주세요.', '{name} 님의 말이 맞았어요. 이번에는 잘못 골랐어요.', '마피아는 아직 마을에 남아 있어요.',
    '마피아는 지금 조용히 웃고 있을 거예요.', '{name} 님은 마을 편이었어요.', '이번에는 잘못이 없는 사람을 골랐어요.',
    '다음에는 {name} 님의 말을 더 잘 들어 주세요.', '의심받은 {name} 님에게 다 같이 박수를 쳐 주세요.',
    '{name} 님은 조용히 마을을 지키고 있었어요.', '진짜 마피아는 다른 곳에 있어요.', '{name} 님, 믿어 주지 못해서 미안해요.',
    '{name} 님이 결백을 안고 떠났어요.', '이번 추리는 아쉽게 빗나갔어요.', '{name} 님에게 위로의 말을 건네 주세요.',
    '마피아가 속으로 안심하고 있을지도 몰라요.', '{name} 님의 빈자리가 벌써 크게 느껴져요.', '다음에는 조금 더 천천히 골라 주세요.',
    '{name} 님, 남은 판을 편하게 지켜봐 주세요.', '마을은 다시 마피아를 찾아야 해요.']);
});

test('games on one phone: the first-night line and the words for who is out do not come back', () => {
  const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const lines = buckets['first-night'].items.map(i => i.text), heard = [], out = [];
  for (let game = 0; game < Math.max(lines.length, WRONG_LINES.length); game++) {
    const { s, names, mafia, citizens } = dealt({ seed: game + 1, storage });
    if (game < lines.length) heard.push(lines.find(l => s.body().includes(l)));
    if (out.length === WRONG_LINES.length) continue;
    night(s, names, (_, options) => options[0]);
    vote(s, names, (name, options) => {
      const target = name === citizens[0] ? mafia[0] : citizens[0];
      return [options.find(o => o !== target), target];
    });
    const wrong = pack.buckets['day-out'].items.filter(i => WRONG_LINES.includes(i.n));
    out.push(wrong.find(i => s.body().includes(i.text.replace('{name}', citizens[0])))?.n);
  }
  assert.equal(new Set(heard).size, lines.length);
  assert.deepEqual([...out].sort((a, b) => a - b), WRONG_LINES);
  assert.ok(NAMES.every(name => ![...data.values()].join('').includes(name)), 'no name is kept');
});

test('a first-night line is heard once, on the first night only', () => {
  const lines = buckets['first-night'].items.map(i => i.text), heard = [];
  const { s, names, mafia, doctor, detective } = dealt();
  const pass = () => { if (lines.some(l => s.body().includes(l))) heard.push(s.title()); };
  pass();
  night(s, names, (_, options) => { pass(); return options[0]; });
  quietDay(s, names);
  pass();
  night(s, names, (name, options) => { pass(); return taps({ mafia, doctor }, detective, detective)(name, options); });
  assert.deepEqual(heard, ['첫째 날 밤']);
});

test('frames 56-58: roles, the pair and the results; guesses of those who are out', () => {
  const seen = [];
  const { s, names, mafia: [m1, m2], doctor, detective, citizens: [c1] } = dealt({
    onOtherGame: () => seen.push('other'),
    ending: { cards: () => 5, pairTitle: seat => `제목 ${seat}`, bondLine: (a, b) => `사이 ${a} ${b}`,
      onNext: (seat, done, back) => { seen.push(['next', seat, typeof back]); done(); },
      paint: (_, seat, redo, mark) => seen.push(['paint', seat, mark]) },
  });
  const against = target => (name, options) => (name === target ? [options[0], null] : [options.find(o => o !== target), target]);
  night(s, names, (_, options) => options[0]);
  quietDay(s, names);
  night(s, names, taps({ mafia: [m1, m2], doctor }, c1, detective));
  let alive = names.filter(n => n !== c1);
  vote(s, alive, against(m1));
  s.cls('btn')[0].click();
  night(s, names, (name, options) => (name === c1 ? m2 : taps({ mafia: [m2], doctor }, detective, m2)(name, options)));
  alive = alive.filter(n => n !== m1 && n !== detective);
  assert.equal(s.heading(), `${detective} 님이 사라졌어요`);
  vote(s, alive, against(m2));
  s.tap('모두의 역할을 볼게요');

  assert.equal(s.title(), '놀이가 끝났어요');
  assert.equal(s.cls('reveal')[0].children.length, 6);
  assert.match(s.text(s.cls('reveal')[0]), new RegExp(`${m1}\\|마피아`));
  s.tap('궁합을 볼게요');
  assert.equal(s.title(), '제목 0');
  assert.match(s.body(), /사이 0 \d/);
  assert.equal(s.cls('dots')[0].children.length, 5);
  s.tap('다음 장을 볼게요');
  assert.equal(s.title(), '한눈에 보는 결과');
  assert.deepEqual(seen[0], ['next', 0, 'function']);
  assert.equal(seen[1][2].text, '가장 많이 믿은 분이기도 해요!');
  assert.equal(seen[1][2].seats.length, 1);
  assert.equal(s.text(s.cls('tl')[0]), ['첫째 날 밤', '모두 무사했어요', '둘째 날 낮', '아무도 의심받지 않았어요',
    '둘째 날 밤', `${c1} 님이 사라졌어요`, '셋째 날 낮', `마피아 ${m1} 님을 잡았어요`,
    '셋째 날 밤', `${detective} 님이 사라졌어요`, '넷째 날 낮', `마피아 ${m2} 님도 잡았어요`].join('|'));
  // the mark is the seat of the "doubted most" row, for each player whose page is opened
  for (let seat = 0; seat < names.length; seat++) {
    s.cls('whos')[0].children[seat].click();
    const shown = /(?:^|\|)가장 많이 의심한 분\|([^|]+) 님/.exec(s.body());
    assert.equal(seen.at(-1)[2].doubt, shown ? names.indexOf(shown[1]) : null, `doubt of seat ${seat}`);
  }
  assert.ok(seen.some(([kind, , mark]) => kind === 'paint' && mark.doubt !== null));
  s.cls('whos')[0].children[names.indexOf(c1)].click();
  assert.match(s.body(), new RegExp(`나간 뒤에 마피아로 고른 분\\|${m2} 님\\|딱 맞혔어요. 복수 성공이에요!`));
  assert.match(s.body(), new RegExp(`${c1} 님은 시민이었어요`));
  s.cls('whos')[0].children[names.indexOf(m2)].click();
  assert.match(s.body(), /나를 가장 많이 의심한 분/);
  s.tap('다른 놀이를 고를게요');
  assert.ok(seen.includes('other'));
  s.tap('새 역할로 한 번 더 할게요!');
  assert.equal(s.heading(), '이 안에 마피아가 있어요');
});

test('the mafia win in the night: from the morning straight to the end, with no clue', () => {
  const { s, names, mafia, detective, citizens } = dealt({ count: 4 });
  night(s, names, (_, options) => options[0]);
  quietDay(s, names);
  night(s, names, (name, options) => (name === mafia[0] ? detective : options[0]));
  let alive = names.filter(n => n !== detective);
  quietDay(s, alive);
  night(s, names, (name, options) => (name === mafia[0] ? citizens[0] : options[0]));
  assert.equal(s.heading(), `${citizens[0]} 님이 사라졌어요`);
  assert.equal(s.cls('clue').length, 0);
  assert.equal(s.foot(), '모두의 역할을 볼게요');
  s.tap('모두의 역할을 볼게요');
  assert.match(s.body(), /^마피아 편이 이겼어요!\|시민의 수가 마피아보다 많지 않아서/);
  s.tap('궁합을 볼게요');
  assert.match(s.heading(), /님을 (가장 많이 믿었어요|한 번 의심했어요|.+ 번이나 의심했어요)$/);
  assert.equal(s.cls('dots').length, 0);
  s.tap('다음 장을 볼게요');
  assert.equal(s.cls('tl')[0].children.length, 5);
});

test('a day on which no clue is left: no box, no button to read it again', () => {
  const random = dice(3), ids = [0, 1, 2, 3];
  let state = createGame({ players: ids, onePhone: true }, random);
  state = resolveNight(state, { 0: 1, 1: 0, 2: 0, 3: 0 }, random);
  for (let list; (list = listClues(state)).length;) state = { ...state, clues: [...state.clues, ...list.map(clue => ({ ...clue, round: 0 }))] };
  const el = (tag, cls = '', words = '') => Object.assign(new Node(tag), { className: cls, textContent: words });
  const add = (box, ...kids) => { kids.forEach(kid => box.appendChild(kid)); return box; };
  let body, foot;
  const paintOn = paint => { body = el('div'); foot = el('div'); paint(body, foot, {}); };
  openDay({
    shell: { show: ({ paint }) => paintOn(paint) }, pack, parts, seats: ids, name: id => NAMES[id], faceName: () => 'heart', random, el, add,
    t: key => key, p: key => key, countTag: () => null, doc: null, leave: () => () => {}, labelled: node => node, noteIn: () => () => {},
    drawn: (tag, cls) => el(tag, cls), head: (...words) => el('div', 'h', words.join('|')),
    button: (_, cls, words, fn) => { const b = el('button', cls, words); b.addEventListener('click', fn); return b; },
    nameButton: () => el('button', 'name'), showPass: (_, __, next) => next(), showTurn: (_, __, paint) => paintOn(paint),
  }, state, { onNight() {}, onOver() {} });
  const has = (box, cls) => box.all(n => n.className === cls).length;
  assert.equal(has(body, 'clue'), 0);
  foot.children[0].click();
  assert.equal(has(body, 'name'), 3);
  assert.equal(foot.children.length, 0);
});

test('ten rounds with nobody out: the end comes from the cap', () => {
  const { s, names, mafia, doctor, citizens } = dealt();
  for (let round = 1; round <= MAX_ROUNDS; round++) {
    const saved = [names.find(n => n !== doctor && !mafia.includes(n)), citizens.at(-1)][round % 2];
    night(s, names, taps({ mafia, doctor }, saved, saved));
    assert.equal(s.heading(), round === 1 ? '첫날 밤은 모두 무사해요' : '아무도 사라지지 않았어요');
    const clue = s.cls('clue').length;
    const turns = vote(s, names, (_, options) => [options[0], null]);
    assert.ok(turns.every(({ first }) => first.foot === (clue ? '단서를 다시 볼게요' : '')));
    if (round < MAX_ROUNDS) s.cls('btn')[0].click();
  }
  s.tap('모두의 역할을 볼게요');
  assert.match(s.body(), /^마피아 편이 이겼어요!\|열 번째 밤이 지나도록/);
});

test('4 to 8 players and a chosen seat order', () => {
  for (let count = 4; count <= 8; count++) {
    const order = NAMES.slice(0, count).map((_, i) => (i + 2) % count), names = order.map(i => NAMES[i]);
    const s = open({ count, order });
    const roles = deal(s, names).map(c => c.role);
    assert.equal(roles.filter(r => r === '마피아').length, count < 6 ? 1 : 2);
    const turns = night(s, names, (_, options) => options[0]);
    assert.ok(turns.every(turn => turn.options.length === count - 1));
    assert.equal(turns[0].pick.shape.includes('names--3'), count > 5);
    assert.equal(s.heading(), '첫날 밤은 모두 무사해요');
    quietDay(s, names);
    assert.equal(s.title(), '둘째 날 밤');
  }
});

test('before the end the code reads the role table only for the phone holder and the detective', () => {
  const uses = read('./mafia.js').split('\n').filter(line => /\.roles\b/.test(line)).map(line => line.trim());
  assert.equal(uses.length, 7, uses.join('\n'));
  assert.doesNotMatch(read('./mafia.js'), /summary/);
  assert.doesNotMatch(read('./mafia-day.js'), /\broles\b|summary/);
  assert.doesNotMatch(read('./mafia-end.js'), /state\.\w/);
});

test('plain copy, and a title for every night', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording and line breaks the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['sum.title: metaphor', 'sum.who: metaphor',
    'clue.one-of-three: ending', 'clue.answered: ending', 'clue.next-to: ending']);
  for (let n = 1; n <= MAX_ROUNDS; n++) assert.ok(pack.ui.label[`night.${n}`]);
});

test('long names: the header pictures keep their size, the result names stay centred, two columns at 240', () => {
  const css = read('../../../public/assets/play-mafia.css');
  assert.match(css, /:is\(\.shead, \.box > h4\) > span:first-child \{ flex: none; \}/);
  assert.match(css, /:is\(\.reveal, \.line6\) > span \{ min-width: 0; text-align: center; \}/);
  assert.match(css, /@media \(max-width: 300px\) \{ \.play-root :is\(\.reveal, \.line6\) \{ grid-template-columns: 1fr 1fr; \} \}/);
});

test('the rules rows keep their gap after another game has loaded its sheet style', () => {
  // gauge and nunchi style every `.sheet li` (two classes and a type) and their links stay in the page
  const css = read('../../../public/assets/play-mafia.css');
  assert.match(css, /^\.play-root \.mafia-game \.how li \{[^}]*gap: 14px;/m);
  for (const other of ['gauge', 'nunchi']) assert.match(read(`../../../public/assets/play-${other}.css`), new RegExp(`^\\.play-root \\.${other}-game \\.sheet li \\{`, "m"));
});

test('no words or colours in the code; the style uses known tokens', () => {
  const code = ['mafia', 'mafia-day', 'mafia-end', 'mafia-art', 'mafia-day-art'].map(file => read(`./${file}.js`)).join('');
  assert.doesNotMatch(code, /[가-힣]/);
  const css = read('../../../public/assets/play-mafia.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css + code, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl\(/);
  const known = read('../../../public/assets/play-tokens.css') + css;
  for (const [, name] of (css + code).matchAll(/var\((--[\w-]+)\)/g)) {
    assert.ok(name === '--d' || known.includes(`${name}:`), name);
  }
});

test('a role card: focus goes to the card on opening and back to the hold button on closing', () => {
  const s = open();
  s.tap('시작할게요!');
  s.tap('건너뛸게요');
  s.cls('btn')[0].click();
  s.press();
  assert.equal(Node.focused, s.shell.root.querySelector('h3'));
  s.release();
  assert.equal(Node.focused, s.cls('hold')[0]);
});

test('a hidden phone covers the night pick and what the pick showed', () => {
  const s = open(), names = NAMES.slice(0, 6), roles = deal(s, names).map(c => c.role);
  for (const [at, name] of names.entries()) {
    receive(s, name);
    const ask = s.heading();
    s.hide();
    receive(s, name);
    assert.equal(s.heading(), ask);
    s.cls('name')[0].click();
    const shown = s.body();
    s.hide();
    receive(s, name);
    assert.equal(s.body(), shown, roles[at]);
    s.tap('다 봤어요');
  }
});

test('a night scene waits while the phone is hidden', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = open();
  s.tap('시작할게요!');
  s.hide.see('hidden');
  t.mock.timers.tick(SCENE_MS * 3);
  assert.match(s.heading(), /^어두운 밤/);
  s.hide.see('visible');
  t.mock.timers.tick(SCENE_MS - 1);
  assert.match(s.heading(), /^어두운 밤/);
  t.mock.timers.tick(1);
  assert.equal(s.heading(), '쉿!\n모두 숨으세요');
});
