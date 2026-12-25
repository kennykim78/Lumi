/* Balloon screens: frames 132, 133, 135-144 of the approved mockup.
 * Observes: balloon.js on the real shell and rules against a minimal DOM stand-in and an in-memory table, the
 * `ui` words of the pack, and the text of play-balloon.css.
 * Does not observe: real layout, a server table (there is none yet), or the wiring into open.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAllSheets, mountShell, useSheet } from '../shell.js';
import { openBalloon } from './balloon.js';
import { openEnding } from './ending.js';
import { buildEnding } from '../ending.js';
import { choose, createGame, next, publicView, save, summary } from '../rules/balloon.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';
import { strictKeys } from '../../../tools/_strict-keys.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = name => JSON.parse(read(`../../../content/ko/_play/${name}.json`));
const pack = json('balloon'), parts = json('parts'), endingPack = json('ending');
const ko = name => JSON.parse(read(`../../../content/ko/${name}.json`));
const gamePacks = {
  board: { chemistry: ko('chemistry'), relationship: ko('relationship') },
  fortune: { fragments: ko('fortune'), actions: ko('actions'), lucky: ko('lucky'), chemistry: ko('chemistry') },
};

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
const NAMES = ['지우', '서연', '현우', '민호'];
const CROW = [0, 0];
const stars = n => [0.99, (n - 3) / 8 + 0.001];
const seq = (...steps) => { const list = steps.flat(); return () => (list.length ? list.shift() : 0.99); };

/** What a server would do: holds the whole state and tells each phone its own part. */
function fakeTable(count, random) {
  const heard = new Set();
  let state = null;
  const set = value => { state = value; heard.forEach(fn => fn()); };
  return {
    get state() { return state; },
    view: me => state && publicView(state, me),
    summary: () => summary(state),
    start: () => set(createGame({ players: NAMES.slice(0, count).map((_, i) => i) }, random)),
    choose: (me, c) => set(choose(state, me, c, random)),
    save: (me, who) => set(save(state, me, who, random)),
    next: () => set(next(state, random)),
    subscribe(fn) { heard.add(fn); return () => heard.delete(fn); },
    /** The other phones: everybody on board who has not chosen, in seat order. */
    others(me, off = []) { for (const id of [...state.riders]) if (id !== me && state.phase === 'choose') this.choose(id, off.includes(id) ? 'off' : 'go'); },
    heard,
  };
}

function open({ count = 4, me = 0, steps = [], ...options } = {}) {
  const doc = fakeDoc(), host = doc.createElement('div');
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => {} });
  const table = fakeTable(count, seq(...steps));
  const game = openBalloon({ shell, doc, pack, parts, table, me, players: NAMES.slice(0, count).map(name => ({ name })), ...options });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const button = label => root().all(n => n.tagName === 'button').find(b => text(b).split('|').includes(label));
  return {
    doc, game, shell, table, cls, text, button,
    heading: () => root().querySelector('h3')?.textContent,
    sub: () => cls('h')[0]?.children[1]?.textContent,
    tap: label => { const b = button(label); assert.ok(b, `button ${label} on ${root().querySelector('h3')?.textContent}`); b.click(); },
    markup: () => root().all(() => true).map(n => n.innerHTML).join(''),
    tally: () => cls('tally')[0].children.map(c => text(c)),
  };
}
const start = options => { const s = open(options); s.tap('풍선에 탈게요!'); return s; };

test('frames 132 and 133: start and the sheet', () => {
  const s = open();
  assert.equal(s.heading(), '어디까지 올라갈까요?');
  assert.equal(s.sub(), '욕심내면 펑! 터져요.');
  s.tap('놀이 방법 보기');
  assert.equal(s.cls('how')[0].children.length, 4);
  s.tap('알겠어요');
  assert.equal(s.cls('sheet').length + s.cls('dim').length, 0);
});

test('frame 135: what I hold and the two tiles; a choice is made once', () => {
  const s = start({ steps: [stars(9)] });
  assert.equal(s.heading(), '별 9개를 만났어요!');
  assert.deepEqual(s.cls('bag')[0].children.map(c => s.text(c)), ['2개|내가 모은 별', '1개|남은 별', '1장|구조권']);
  s.tap('더 갈게요!');
  assert.equal(s.button('더 갈게요!').getAttribute('aria-pressed'), 'true');
  assert.equal(s.button('더 갈게요!').disabled, true);
  assert.equal(s.button('내릴게요').disabled, true);
  assert.equal(s.table.state.choices[0], 'go');
});

test('frames 136, 137: the crow, then who got off', () => {
  const s = start({ steps: [stars(9), CROW, stars(8)] });
  s.tap('더 갈게요!');
  s.table.others(0);
  assert.equal(s.heading(), '까마귀가 나타났어요!');
  assert.equal(s.sub(), '한 마리 더 오면 터져요.');
  assert.equal(s.cls('bag').length, 0);
  s.tap('더 갈게요!');
  s.table.others(0, [1]);
  assert.equal(s.heading(), '서연 님이 내렸어요!');
  assert.equal(s.sub(), '모은 별 2개에 남은 별 1개까지!');
  assert.deepEqual(s.tally(), ['지우|2', '서연|3|내림', '현우|2', '민호|2']);
  s.tap('우리는 더 가요!');
  assert.equal(s.heading(), '별 8개를 만났어요!');
});

test('one who got off watches without tiles', () => {
  const s = start({ steps: [stars(9), stars(8)] });
  s.tap('내릴게요');
  s.table.others(0);
  s.tap('우리는 더 가요!');
  assert.equal(s.heading(), '별 8개를 만났어요!');
  assert.equal(s.cls('two').length, 0);
});

test('frames 138-140: the pop, a plea, a ticket, the save', () => {
  const s = start({ steps: [stars(8), CROW, CROW, stars(4)], me: 0 });
  s.tap('더 갈게요!'); s.table.others(0);
  s.tap('더 갈게요!'); s.table.others(0);
  assert.equal(s.heading(), '펑! 까마귀가 또 왔어요!');
  assert.equal(s.sub(), '모은 별 2개가 날아가요.');
  s.tap('살려 주세요!');
  assert.equal(s.heading(), '누구를 구할까요?');
  assert.equal(s.cls('names')[0].children.length, 3);
  assert.equal(s.cls('names')[0].children[0].getAttribute('aria-pressed'), 'true');
  s.cls('names')[0].children[1].click();
  s.tap('현우 님을 구할게요!');
  s.table.save(1, null); s.table.save(2, null); s.table.save(3, null);
  assert.equal(s.heading(), '지우 님이 현우 님을 구했어요!');
  assert.equal(s.sub(), '현우 님은 별 1개를 지켰어요.');
  assert.deepEqual(s.tally(), ['지우|1|+1', '서연|0', '현우|1|+1', '민호|0']);
  s.tap('다시 띄울게요!');
  assert.equal(s.heading(), '별 4개를 만났어요!');
});

test('one who did not fall goes to the picking page after a moment, and may keep the ticket', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = start({ steps: [stars(8), CROW, CROW, stars(4)], me: 0 });
  s.tap('내릴게요'); s.table.others(0);
  s.tap('우리는 더 가요!');
  s.table.others(0);
  assert.equal(s.heading(), '펑! 까마귀가 또 왔어요!');
  assert.equal(s.button('살려 주세요!'), undefined);
  t.mock.timers.tick(2200);
  assert.equal(s.heading(), '누구를 구할까요?');
  s.tap('아껴 둘게요');
  assert.equal(s.heading(), '펑! 까마귀가 또 왔어요!');
});

test('frame 141: the last one on board takes all, and gets off', () => {
  const s = start({ steps: [stars(8), stars(8), stars(4)] });
  s.tap('더 갈게요!');
  s.table.others(0, [1, 2, 3]);
  s.tap('우리는 더 가요!');
  assert.equal(s.heading(), '지우 님 혼자 남았어요!');
  assert.equal(s.sub(), '별 8개를 혼자 다 가져요.');
  assert.equal(s.tally()[0], '지우|10|+8');
  s.tap('이제 내릴게요!');
  assert.equal(s.heading(), '지우 님이 내렸어요!');
  s.tap('다시 띄울게요!');
  assert.equal(s.heading(), '별 4개를 만났어요!');
});

/* One parachute per drawing of its canopy. */
const chutes = s => s.markup().split('M-10 26a37').length - 1;

test('frame 141 draws everybody who got off still floating down', () => {
  const s = start({ steps: [stars(8), stars(8), stars(4)] });
  s.tap('더 갈게요!');
  s.table.others(0, [1, 2, 3]);
  s.tap('우리는 더 가요!');
  assert.equal(chutes(s), 3);
});

test('frames 137, 141 and 144 keep the mockup spacing, weight and bar timing', () => {
  const css = read('../../../public/assets/play-balloon.css');
  const rule = selector => css.match(new RegExp(`\\.balloon-game ${selector} \\{([^}]*)\\}`))[1];
  assert.doesNotMatch(rule('\\.tally'), /margin/);
  assert.match(rule('\\.bars em'), /font-weight: 600/);
  assert.match(rule('\\.bars i::before'), /play-balloon-grow 1\.1s ease-out/);
});

/* Kenny 12/25 decision 7: the last one on board may also stay on (not drawn in frame 141). */
test('the last one on board may go on instead of getting off', () => {
  const s = start({ steps: [stars(8), stars(8), stars(4), stars(5)] });
  s.tap('더 갈게요!');
  s.table.others(0, [1, 2, 3]);
  s.tap('우리는 더 가요!');
  assert.equal(s.button('더 갈게요!').className, 'quiet');
  s.tap('더 갈게요!');
  assert.equal(s.heading(), '지우 님 혼자 남았어요!');
  assert.equal(s.sub(), '별 4개를 혼자 다 가져요.');
});

/* Three balloons; seat 0 rides longest on the last one. */
function finished(options) {
  const s = start({ count: 2, ...options, steps: [stars(4), stars(4), stars(10)] });
  const others = NAMES.map((_, i) => i).slice(1, options?.count ?? 2);
  for (let k = 0; k < 2; k += 1) {
    s.tap('내릴게요'); s.table.others(0, others);
    s.tap('다시 띄울게요!');
  }
  s.tap('더 갈게요!'); s.table.others(0, others);
  s.tap('우리는 더 가요!');
  s.tap('이제 내릴게요!');
  s.tap('이제 내릴게요!');
  return s;
}

test('frames 142-144: the winner, the pair card, the gathered page', () => {
  let again = 0, decided = 0;
  const s = finished({ onDecide: () => { decided += 1; again += 1; } });
  assert.equal(s.heading(), '지우 님이 1등이에요!');
  assert.equal(s.sub(), '마지막 풍선에서 모두 따라잡았어요.');
  s.tap('이제 궁합을 볼게요!');
  assert.equal(s.heading(), '끝까지 같이 간 사이예요');
  assert.match(s.sub(), /^서연 님과 (한|두|세|네) 칸을 함께 탔어요\.$/);
  s.tap('다음 장을 볼게요');
  assert.equal(s.cls('sum').length, 1);
  assert.equal(s.heading(), '지우 님이 1등이에요!');
  assert.equal(s.cls('bars')[0].children.length, 2);
  assert.equal(s.cls('rows').length, 1); // nobody used a ticket: only the longest ride
  s.cls('whos')[0].children[1].click();
  assert.equal(s.cls('whos')[0].children[1].getAttribute('aria-pressed'), 'true');
  s.tap('이어서 할 일을 정할게요');
  assert.equal(decided, 1);
  s.tap('풍선을 다시 띄울게요!');
  assert.equal(s.cls('two').length, 1);
  assert.equal(again, 1);
});

test('the pair card and the gathered page use the shared ending when there is one', () => {
  const calls = [];
  const s = finished({ ending: { cards: 3, pairTitle: () => '둘의 궁합', onNext: (seat, done) => { calls.push(seat); done(); },
    paint: (box, seat, redo, mark) => calls.push(mark.seats.join()) } });
  s.tap('이제 궁합을 볼게요!');
  assert.equal(s.cls('dots')[0].children.length, 3);
  s.tap('다음 장을 볼게요');
  assert.deepEqual(calls, [0, '1']);
});

/** The shared ending, plugged in the way open.js does it for every game. */
function withShared(count) {
  const BIRTHS = ['1995-03-14', '1996-07-02', '1994-11-23', '1993-01-30'];
  const playing = NAMES.slice(0, count).map((name, i) => ({ id: `p${i + 1}`, name, birth: BIRTHS[i] }));
  const data = buildEnding({ room: { id: 'room-balloon' }, players: playing, date: '2026-12-25', packs: gamePacks });
  let shared = null;
  const ending = {
    cards: seat => shared.count(seat),
    pairTitle: seat => `${NAMES[seat]} 님의 궁합`,
    onNext: (seat, done, back) => shared.showCards(seat, { done, back }),
    paint: (...args) => shared.paint(...args),
  };
  const s = finished({ ending, count });
  shared = openEnding({ shell: s.shell, doc: s.doc, pack: endingPack, parts, ending: data, auto: false, again: { run() {} } });
  s.tap('이제 궁합을 볼게요!');
  return s;
}
const cardsToSum = s => {
  for (let k = 0; k < 9 && !s.cls('sum').length; k += 1) {
    s.tap(s.button('결과를 한눈에 볼게요!') ? '결과를 한눈에 볼게요!' : '다음 장을 볼게요');
  }
};

for (const count of [2, 4]) {
  test(`frames 143-144 with the real shared ending, ${count} players`, () => {
    const s = withShared(count);
    const total = s.cls('dots')[0].children.length;
    assert.ok(total > 1);
    s.tap('다음 장을 볼게요');
    assert.equal(s.cls('dots')[0].children.length, total);
    s.cls('back')[0].click();
    assert.equal(s.heading(), '끝까지 같이 간 사이예요');
    s.tap('다음 장을 볼게요');
    cardsToSum(s);
    assert.equal(s.cls('box').length, 4);
    assert.equal(s.cls('privy').length, count >= 4 ? 1 : 0);
    assert.equal(s.cls('luck').length, 1);
    assert.ok(s.text(s.shell.root).includes('사주로 보는 우리 사이'));
    assert.ok(s.text(s.shell.root).includes('오늘 운세'));
    assert.ok(s.button('풍선을 다시 띄울게요!'));
  });
}

test('Back goes to the start page, which offers the running game again; updates do not pull back', () => {
  const s = start({ steps: [stars(9)] });
  s.cls('back')[0].click();
  assert.equal(s.heading(), '어디까지 올라갈까요?');
  s.table.others(0);
  assert.equal(s.heading(), '어디까지 올라갈까요?');
  s.tap('하던 놀이를 이어서 할게요');
  assert.equal(s.heading(), '별 9개를 만났어요!');
  s.shell.dispose();
  assert.equal(s.table.heard.size, 0);
});

test('the balloon sheet is one of the game sheets, so another game turns it off', () => {
  const links = [], head = {
    appendChild: link => links.push(link), insertBefore: (link, later) => links.splice(links.indexOf(later), 0, link),
    querySelectorAll: () => links,
  };
  const sheetName = l => strictKeys(l.attrs, Object.keys(l.attrs), 'balloon.test sheet link')['data-play-style'];
  const doc = {
    head, createElement: () => ({ attrs: {}, setAttribute(n, v) { this.attrs[n] = v; }, getAttribute(n) { return this.attrs[n]; } }),
    querySelector: q => links.find(l => q.includes(`"${sheetName(l)}"`)) ?? null,
  };
  loadAllSheets(doc);
  const at = name => links.findIndex(l => sheetName(l) === name);
  assert.ok(at('play-balloon.css') > at('play.css'), 'the game sheet comes after the base sheets');
  useSheet('play-bomb.css', doc);
  assert.equal(links[at('play-balloon.css')].media, 'not all');
  useSheet('play-balloon.css', doc);
  assert.equal(links[at('play-balloon.css')].media, '');
});

test('the words pass the copy rules; no words in the modules; styles use tokens only', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['sum.who: metaphor', 'sum.long: metaphor', 'start.sub: ending', 'off.sub: ending', 'pop.head: ending',
    'pair.title: ending', 'pair.head: metaphor', 'sum.title: ending', 'sum.title: metaphor', 'sum.long.pair: ending']);
  const tokens = read('../../../public/assets/play-tokens.css');
  const css = read('../../../public/assets/play-balloon.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl\(/);
  assert.doesNotMatch(css, /prefers-reduced-motion/);
  const art = read('./balloon-art.js'), screen = read('./balloon.js');
  for (const source of [art, screen]) assert.doesNotMatch(source, /[가-힣]/);
  assert.doesNotMatch(art, /(fill|stroke)="#/);
  // --d is the delay in the art, --n the number of columns, --w the width of a bar
  for (const [, name] of (css + art).matchAll(/var\((--[\w-]+)/g)) assert.ok(['--d', '--n', '--w'].includes(name) || tokens.includes(`${name}:`), name);
});
