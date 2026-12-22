/* Mafia screens (job B10): frames 30-44, 50, 51 and 54 of the approved mockup, one phone.
 * Observes: mafia.js on the real shell and rules against a minimal DOM stand-in: words, order of screens,
 * the shape of each screen, listeners left behind; the `ui` words of mafia.json; the text of play-mafia.css.
 * Does not observe: real layout, colours or motion, the day screens (job B11), or the wiring. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openMafia, SCENE_MS } from './mafia.js';
import { HOLD_OPEN_MS } from './hold.js';
import { MAX_ROUNDS, resolveVote } from '../rules/mafia.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/mafia.json'));
const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));

class Node {
  constructor(tag) { this.tagName = tag; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { this.listeners.click?.({}); }
  focus() {}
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

function open({ count = 6, seed = 7, ...options } = {}) {
  const heard = {};
  const doc = {
    createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag),
    addEventListener: (type, fn) => (heard[type] ??= new Set()).add(fn),
    removeEventListener: (type, fn) => heard[type]?.delete(fn),
  };
  const backs = [], days = [], seen = new Map();
  const shell = mountShell({ host: new Node('div'), doc, backLabel: '뒤로 가기', onExit: () => {} });
  openMafia({
    shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })), random: dice(seed),
    storage: { getItem: k => seen.get(k) ?? null, setItem: (k, v) => seen.set(k, v) },
    onBack: () => backs.push(1), onMorning: day => days.push(day), ...options,
  });
  const cls = name => shell.root.all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const s = {
    shell, backs, days, cls, text, heard,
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
    assert.equal(s.cls('head')[0].children[2].attrs['aria-label'], `${count}명`);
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
  assert.equal(s.days.length, 1);
  assert.deepEqual(s.days[0].news, { night: 1, out: null });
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

/** Nobody is voted out: every living player suspects nobody. */
function quietDay(state) {
  const alive = state.players.filter(id => !state.out.some(o => o.id === id));
  return resolveVote(state, Object.fromEntries(alive.map(id => [id, { trust: alive.find(o => o !== id), suspect: null }])));
}

test('frames 50, 51 and 54: later nights, the refused names, the turn of those who are out', () => {
  const s = open(), names = NAMES.slice(0, 6), roles = deal(s, names).map(c => c.role);
  const of = role => names.filter((_, i) => roles[i] === role);
  const [m1, m2] = of('마피아'), [doctor] = of('의사'), [victim] = of('시민'), other = of('시민')[1];
  night(s, names, (_, options) => options[0]);
  s.days[0].nextNight(quietDay(s.days[0].state));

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
  assert.deepEqual(s.days[1].news, { night: 2, out: { id: names.indexOf(victim), mafia: false } });

  s.days[1].nextNight(quietDay(s.days[1].state));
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
  assert.equal(s.days[2].state.nights[2].guesses[names.indexOf(victim)], names.indexOf(out.options[0]));
});

test('4 to 8 players and a chosen seat order; no day yet means back to the start', () => {
  for (let count = 4; count <= 8; count++) {
    const order = NAMES.slice(0, count).map((_, i) => (i + 2) % count), names = order.map(i => NAMES[i]);
    const s = open({ count, order, onMorning: null });
    const roles = deal(s, names).map(c => c.role);
    assert.equal(roles.filter(r => r === '마피아').length, count < 6 ? 1 : 2);
    const turns = night(s, names, (_, options) => options[0]);
    assert.ok(turns.every(turn => turn.options.length === count - 1));
    assert.equal(turns[0].pick.shape.includes('names--3'), count > 5);
    assert.equal(s.heading(), '이 안에 마피아가 있어요');
  }
});

test('before the end the code reads the role table only for the phone holder and the detective', () => {
  const uses = read('./mafia.js').split('\n').filter(line => /\.roles\b/.test(line)).map(line => line.trim());
  assert.equal(uses.length, 7, uses.join('\n'));
  assert.doesNotMatch(read('./mafia.js'), /summary/);
});

test('plain copy, and a title for every night', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  assert.deepEqual(hits, []);
  for (let n = 1; n <= MAX_ROUNDS; n++) assert.ok(pack.ui.label[`night.${n}`]);
});

test('no words or colours in the code; the style uses known tokens', () => {
  const code = read('./mafia.js') + read('./mafia-art.js');
  assert.doesNotMatch(code, /[가-힣]/);
  const css = read('../../../public/assets/play-mafia.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css + code, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl\(/);
  const known = read('../../../public/assets/play-tokens.css') + css;
  for (const [, name] of (css + code).matchAll(/var\((--[\w-]+)\)/g)) {
    assert.ok(name === '--d' || known.includes(`${name}:`), name);
  }
});
