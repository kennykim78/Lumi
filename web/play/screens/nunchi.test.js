/* One-card guessing screens (job B4): frames 92-105 of the approved mockup, one phone.
 * Observes: nunchi.js on the real shell, parts and rules against a minimal DOM stand-in, the `ui`
 * words of content/ko/_play/nunchi.json, and the text of play-nunchi.css.
 * Does not observe: real layout, the shared ending (job A6, stubbed), or the wiring (job W). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openNunchi } from './nunchi.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/nunchi.json'));
const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));

class Node {
  constructor(tag, doc) { this.tagName = tag; this.doc = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; this.parentNode = null; }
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
function fakeDoc() {
  const doc = {};
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  return doc;
}

const NAMES = ['지우', '서연', '현우', '민호'];
/* Cards of the six rounds, in seat order. With random() = 0.99 every round is a plain one for 8 stars. */
const WALK = [
  [4, 3, 2, 4], // two clash, the second player takes 8
  [1, 1, 5, 5], // all clash: 8 stars stay
  [8, 7, 6, 3], // no clash: the first player takes 16
  [7, 8, 3, 2],
  [6, 6, 7, 8],
  [2, 2, 8, 7],
];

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

function open({ count = 4, ...options } = {}) {
  const doc = fakeDoc(), host = doc.createElement('div'), exits = [], backs = [];
  const hide = hider(doc);
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => exits.push(1) });
  const game = openNunchi({
    shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })),
    random: () => 0.99, onBack: () => backs.push(1), ...options,
  });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const buttons = () => root().all(n => n.tagName === 'button');
  const button = label => buttons().find(b => b.getAttribute('aria-label') === label || text(b).split('|').includes(label));
  const tap = label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); };
  const dom = () => root().all(() => true).map(n => [n.className, n.textContent, n.innerHTML, ...Object.values(n.attrs)].join(' ')).join('\n');
  return {
    game, hide, shell, exits, backs, cls, text, button, tap, buttons, dom,
    heading: () => root().querySelector('h3')?.textContent,
    body: () => text(cls('body')[0]),
    primary: () => cls('btn')[0],
    next: () => cls('btn')[0].click(),
    back: () => cls('back')[0].click(),
    pressed: () => buttons().filter(b => b.getAttribute('aria-pressed') === 'true'),
  };
}

/** The turn screen holds no card; then the player takes the phone, picks a card and hands it in. */
function turn(s, name, card) {
  assert.equal(s.heading(), `${name} 님 차례예요`);
  assert.doesNotMatch(s.dom(), /data-card|번 카드/);
  s.next();
  assert.equal(s.pressed().length, 0, 'no card of an earlier player stays marked');
  assert.equal(s.primary().disabled, true);
  s.tap(`${card}번 카드`);
  assert.equal(s.pressed().length, 1);
  s.next();
}

/** One round up to the turned cards. */
function playRound(s, cards) {
  cards.forEach((card, seat) => turn(s, NAMES[seat], card));
  assert.equal(s.heading(), '모두 냈어요!');
  assert.equal(s.cls('four')[0].children.length, 4);
  assert.doesNotMatch(s.dom(), /data-card|번 카드/, 'no chosen card before frame 95 is turned');
  s.tap('한꺼번에 뒤집을게요!');
}

test('frames 92 and 93: start, the rules sheet, back', () => {
  const s = open();
  assert.equal(s.shell.root.querySelector('h2').textContent, '눈치 한 장');
  assert.equal(s.heading(), '겹치면 둘 다 꽝!');
  assert.equal(s.cls('sheet').length, 0);
  s.tap('놀이 방법 보기');
  assert.equal(s.cls('sheet')[0].attrs.role, 'dialog');
  assert.match(s.body(), /모두 여섯 판이에요/);
  s.tap('알겠어요');
  assert.equal(s.cls('sheet').length, 0);
  s.back();
  assert.equal(s.backs.length, 1);
});

test('a walk of six rounds to the results', () => {
  const nexts = [], painted = [], decided = [];
  const s = open({
    onDecide: () => decided.push(1),
    ending: {
      cards: 3,
      pairLine: () => '한 줄',
      onNext: (index, done) => { nexts.push(index); done(); },
      paint: (box, index) => painted.push(index),
    },
  });
  s.tap('카드를 받을게요!');

  playRound(s, WALK[0]);
  assert.equal(s.heading(), '4와 4가 부딪혔어요!');
  assert.match(s.body(), /지우 님과 민호 님은 꽝이에요\./);
  assert.equal(s.cls('plays')[0].children.length, 4);
  assert.equal(s.cls('out').length, 2);
  s.tap('별은 누가 가져갈까요?');
  assert.equal(s.heading(), '서연 님이 별 8개!');
  assert.match(s.body(), /3만 내고도 이겼어요\./);
  assert.match(s.body(), /\+8/);
  s.tap('둘째 판으로 갈게요');

  playRound(s, WALK[1]);
  assert.equal(s.heading(), '이번에는 모두 꽝!');
  assert.match(s.body(), /별 8개는 다음 판에 쌓여요\./);
  assert.equal(s.cls('out').length, 4);
  s.tap('별이 쌓인 판으로 갈게요!');

  assert.equal(s.heading(), '지우 님 차례예요');
  s.next();
  assert.equal(s.heading(), '별이 16개나 쌓였어요!');
  assert.equal(s.button('4번 카드').disabled, true, 'a used card is off');
  assert.equal(s.button('8번 카드').disabled, false);
  assert.equal(s.cls('seen')[0].children.length, 3);
  s.tap('8번 카드');
  s.next();
  WALK[2].forEach((card, seat) => { if (seat) turn(s, NAMES[seat], card); });
  s.tap('한꺼번에 뒤집을게요!');
  assert.equal(s.heading(), '지우 님이 별 16개!');
  assert.equal(s.cls('plays').length, 0, 'frame 97 has no row of cards');
  s.next();

  playRound(s, WALK[3]);
  assert.equal(s.heading(), '서연 님이 별 8개!');
  s.next();
  playRound(s, WALK[4]);
  s.tap('별은 누가 가져갈까요?');
  assert.equal(s.heading(), '민호 님이 별 8개!');
  s.tap('여섯째 판으로 갈게요');

  assert.equal(s.heading(), '지우 님 차례예요');
  s.next();
  assert.equal(s.heading(), '마지막 판, 별 8개!');
  assert.equal(s.cls('last')[0].children.length, 3);
  assert.equal(s.cls('tally')[0].children.length, 4);
  s.tap('2번 카드');
  assert.equal(s.primary().textContent, '2를 낼게요!');
  s.next();
  WALK[5].forEach((card, seat) => { if (seat) turn(s, NAMES[seat], card); });
  s.tap('한꺼번에 뒤집을게요!');

  assert.equal(s.heading(), '1등이 2명이에요!');
  assert.match(s.body(), /지우 님과 서연 님은 2에서 또 겹쳤어요\./);
  s.tap('이제 궁합을 볼게요!');
  assert.equal(s.heading(), '한 줄');
  assert.match(s.body(), /지우 님과 서연 님은 세 번이나 겹쳤어요\./);
  assert.equal(s.cls('dots')[0].children.length, 3);
  s.tap('다음 장을 볼게요');
  assert.deepEqual(nexts, [0]);

  assert.equal(s.heading(), '지우 님이 공동 1등이에요!');
  assert.equal(s.cls('mine')[0].children.length, 6);
  assert.equal(s.cls('won').length, 1);
  assert.match(s.body(), /8로 별 16개를 가져왔어요/);
  assert.match(s.body(), /같은 숫자를 가장 많이 냈어요\|지우 님과 서연 님\|3번/);
  s.tap('현우 님 결과');
  assert.equal(s.heading(), '현우 님은 3등이에요');
  assert.deepEqual(painted, [0, 2]);
  assert.equal(s.button('다른 놀이를 고를게요'), undefined);
  s.tap('이어서 할 일을 정할게요');
  assert.deepEqual([decided.length, s.exits.length], [1, 0]);
});

for (const count of [2, 5, 6, 8]) {
  test(`${count} players on one phone: six rounds through to the winner`, () => {
    const names = [...NAMES, '수빈', '하준', '예린', '도윤'].slice(0, count);
    const s = open({ players: names.map(name => ({ name })) });
    s.next();
    for (let round = 0; round < 6; round++) {
      names.forEach((name, seat) => turn(s, name, 1 + (seat + round) % 8));
      while (!/차례예요/.test(s.heading()) && !s.cls('sum').length && !/등/.test(s.heading())) {
        const tally = s.cls('nc-tally')[0];
        if (tally) assert.equal(tally.children.length, count);
        s.next();
      }
    }
    for (let step = 0; step < 4 && !/1등/.test(s.heading()); step++) s.next();
    assert.match(s.heading(), /1등/);
  });
}

test('frame 105 without a game to go on to offers the other games', () => {
  const others = [], s = open({ count: 2, onOtherGame: () => others.push(1) });
  s.next();
  for (let round = 0; round < 6; round++) {
    ['지우', '서연'].forEach((name, seat) => turn(s, name, WALK[round][seat]));
    while (!/차례예요/.test(s.heading()) && !s.cls('sum').length) s.next();
  }
  assert.equal(s.button('이어서 할 일을 정할게요'), undefined);
  s.tap('다른 놀이를 고를게요');
  assert.equal(others.length, 1);
});

test('a dark cloud takes stars after the winner screen', () => {
  /* rule, kind, value per round: every round is one dark cloud worth 3. */
  let i = 0;
  const s = open({ mix: { cloud: 0.5, reverse: 0, double: 0 }, random: () => [0.9, 0.1, 0.3][i++ % 3] });
  s.tap('카드를 받을게요!');
  playRound(s, [1, 2, 3, 4]);
  assert.equal(s.heading(), '지우 님, 우산 없으세요?');
  assert.match(s.body(), /잃을 별이 없었어요/);
  s.tap('다음 판에 갚아 줄게요!');
  assert.equal(s.heading(), '지우 님 차례예요');
});

test('back during a round starts over with nothing kept', () => {
  const s = open();
  s.tap('카드를 받을게요!');
  turn(s, '지우', 4);
  s.back();
  assert.equal(s.heading(), '겹치면 둘 다 꽝!');
  assert.doesNotMatch(s.dom(), /data-card="4"[^\n]*pressed/);
  s.tap('카드를 받을게요!');
  s.next();
  assert.equal(s.button('4번 카드').disabled, false);
});

test('back: a hand of cards to its handover, the winner to the clash; the game can be taken up again', () => {
  const RESUME = '하던 놀이를 이어서 할게요';
  const s = open();
  assert.equal(s.button(RESUME), undefined);
  s.next();
  s.next();
  s.tap('4번 카드');
  s.back();
  turn(s, '지우', 4);
  s.back();
  s.tap(RESUME);
  turn(s, '서연', 3);
  turn(s, '현우', 2);
  turn(s, '민호', 4);
  s.back();
  s.tap(RESUME);
  assert.equal(s.heading(), '모두 냈어요!');
  s.next();
  const clash = s.body();
  s.next();
  assert.equal(s.heading(), '서연 님이 별 8개!');
  const taken = s.body();
  s.back();
  assert.equal(s.body(), clash);
  s.next();
  assert.equal(s.body(), taken, 'the same stars');
});

test('the words pass the copy rules; no words in the module; styles use tokens only', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['pair.head: metaphor', 'sum.title: metaphor', 'sum.who: metaphor', 'sum.pair.title: metaphor']);
  assert.doesNotMatch(read('./nunchi.js'), /[가-힣]/);
  const css = read('../../../public/assets/play-nunchi.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
  const known = read('../../../public/assets/play-tokens.css') + css;
  for (const [, name] of css.matchAll(/var\((--[\w-]+)/g)) {
    assert.ok(known.includes(`${name}:`) || name === '--w' || name === '--n' || name === '--d', name);
  }
});

test('long nicknames: the score bars wrap, narrow phones stack the pair row', () => {
  assert.match(read('./nunchi.js'), /'bars nc-bars'/);
  assert.match(read('./nunchi.js'), /'rows nc-rows'/);
  const css = read('../../../public/assets/play-nunchi.css');
  assert.match(css, /\.nc-bars b \{[^}]*white-space: normal;[^}]*overflow-wrap: anywhere/);
  assert.match(css.slice(css.indexOf('@media (max-width: 300px)')), /\.rows\.nc-rows li \{ grid-template-columns: 1fr auto; \}/);
});

test('the last line names the winner of the stars when that player is not the only first', () => {
  const s = open({ count: 2 });
  s.next();
  const cards = [[8, 1], [7, 2], [6, 3], [5, 4], [4, 5], [3, 8]];
  cards.forEach((round, i) => {
    round.forEach((card, seat) => turn(s, NAMES[seat], card));
    s.next();
    if (i < cards.length - 1) s.next();
  });
  assert.equal(s.heading(), '지우 님이 1등을 지켰어요!');
  assert.match(s.body(), /서연 님이 별 8개!/);
  assert.doesNotMatch(s.body(), /8을 내서 가져갔어요/);
});

test('a last round with some cards the same says one sentence about them (frame 103)', () => {
  const s = open();
  s.tap('카드를 받을게요!');
  WALK.forEach((cards, i) => {
    playRound(s, cards);
    if (i < WALK.length - 1) while (!/차례예요/.test(s.heading())) s.next();
  });
  assert.match(s.body(), /지우 님과 서연 님은 \d에서 (또 )?겹쳤어요\./);
  assert.doesNotMatch(s.body(), /가져갔어요/);
  assert.equal(s.cls('plays').length, 0);
});

test('a last round with no same cards also says who lost stars to the dark cloud', () => {
  const s = open({ mix: { cloud: 0.5, reverse: 0, double: 1 }, random: bothKinds([...Array(5).fill([4, 0]), [8, 2]]) });
  s.tap('카드를 받을게요!');
  [...WALK.slice(0, 5), [3, 5, 4, 6]].forEach((cards, i) => {
    playRound(s, cards);
    if (i < 5) while (!/차례예요/.test(s.heading())) s.next();
  });
  assert.doesNotMatch(s.body(), /꽝/);
  assert.match(s.body(), /님은 먹구름 때문에 별 \d+개를 잃었어요\.|님이 먹구름을 가져갔지만 잃을 별이 없었어요\./);
});

test('a pile with no star in it does not say stars are piled up', () => {
  const s = open({ count: 2, mix: { cloud: 1, reverse: 0, double: 0 } });
  s.next();
  [5, 5].forEach((card, seat) => turn(s, NAMES[seat], card));
  s.next();
  assert.equal(s.heading(), '이번에는 모두 꽝!');
  assert.equal(s.button('별이 쌓인 판으로 갈게요!'), undefined);
  assert.ok(s.button('둘째 판으로 갈게요'));
});

test('opening again keeps only a paused game', () => {
  const s = open({ count: 2 });
  assert.equal(s.game.reopen(), false, 'nothing was left');
  s.next();
  s.back();
  assert.equal(s.game.reopen(), true);
  assert.ok(s.button('하던 놀이를 이어서 할게요'), 'still offered the second time');
  s.tap('하던 놀이를 이어서 할게요');
  for (let round = 0; round < 6; round++) {
    ['지우', '서연'].forEach((name, seat) => turn(s, name, WALK[round][seat]));
    while (!/차례예요/.test(s.heading()) && !s.cls('sum').length) s.next();
  }
  s.back();
  assert.equal(s.game.reopen(), false, 'a finished game starts fresh');
  s.game.showStart();
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});

/* A double round per entry: [star, cloud] values. Draws per round: rule, then kind and value of each prize. */
const bothKinds = rounds => {
  const draws = rounds.flatMap(([star, cloud]) => [0, 0.9, (star - 1) / 8, cloud ? 0.1 : 0.9, ((cloud || 1) - 1) / 8]);
  let i = 0;
  return () => draws[i++ % draws.length];
};

test('one player takes both the stars and the dark cloud: the stars won, then the stars lost', () => {
  const art = s => s.cls('art')[0].innerHTML || s.dom();
  for (const [star, cloud] of [[3, 5], [3, 3], [5, 2]]) {
    const s = open({ mix: { cloud: 0.5, reverse: 0, double: 1 }, random: bothKinds([[4, 0], [star, cloud]]) });
    s.tap('카드를 받을게요!');
    playRound(s, [2, 2, 5, 2]); // the third player takes the stars of a round without a cloud
    s.next();
    s.next();
    playRound(s, [6, 6, 4, 6]); // the third player is the only one left
    s.next(); // past the clash screen
    assert.equal(s.heading(), `현우 님이 별 ${star}개!`);
    assert.match(art(s), new RegExp(`>\\+${star}<`), `badge for ${star} stars and ${cloud} clouds`);
    s.tap('결과를 볼게요!');
    assert.equal(s.heading(), '현우 님, 우산 없으세요?');
    assert.match(s.body(), new RegExp(`별 ${cloud}개를 잃었어요`));
    s.back();
    assert.equal(s.heading(), `현우 님이 별 ${star}개!`);
  }
});

test('a hidden phone puts the hand of cards back behind the pass page of the same player', () => {
  const s = open();
  s.next();
  s.next();
  s.tap('4번 카드');
  s.hide();
  turn(s, '지우', 4);
  assert.equal(s.heading(), '서연 님 차례예요');
});
