/* Surprise box screens (job B17): frames 119-131 of the approved mockup.
 * Observes: surprise-box.js on the real shell and rules against a minimal DOM stand-in, the `ui` words of the
 * pack, and the text of play-box.css.
 * Does not observe: real layout, or the wiring (job W). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openSurpriseBox, topPair } from './surprise-box.js';
import { knownBox, pileArt } from './surprise-box-art.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = name => JSON.parse(read(`../../../content/ko/_play/${name}.json`));
const pack = json('surprise-box'), parts = json('parts');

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
  createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag), visibilityState: 'visible', heard: [],
  addEventListener(type, fn) { this.heard.push(fn); }, removeEventListener() {},
  see(state) { this.visibilityState = state; this.heard.forEach(fn => fn()); },
});
const NAMES = ['지우', '서연', '현우', '민호', '하린', '도윤'];

/** random 0 draws the double box, .9 the undo box. */
function open({ count = 3, random = () => 0, ...options } = {}) {
  const doc = fakeDoc(), host = doc.createElement('div');
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => {} });
  const game = openSurpriseBox({ shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })), random, now: () => 0, ...options });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const button = label => root().all(n => n.tagName === 'button').find(b => text(b).split('|').includes(label));
  const s = {
    doc, game, shell, cls, text, button,
    heading: () => root().querySelector('h3')?.textContent,
    sub: () => cls('h')[0].children[1]?.textContent,
    tap: label => { const b = button(label); assert.ok(b, `button ${label} on ${s.heading()}`); b.click(); },
    main: () => cls('foot')[0].children[0].click(),
    markup: () => root().all(() => true).map(n => n.innerHTML).join(''),
    notes: () => cls('piles')[0].children.map(c => c.children[1]?.textContent ?? ''),
    /** The player holding the phone puts down a box of this kind. */
    put(kind) { cls('mybox')[0].children.find(b => text(b) === kind).click(); s.tap('이 상자를 놓을게요!'); },
    /** The first box of everybody, in seat order from the one who starts. */
    first(...kinds) {
      s.main();
      for (const kind of kinds) { s.main(); s.put(kind); }
    },
    /** From the turn page: call n, everybody else passes. */
    call(n, others) { s.tap('숫자를 부를게요'); s.tap(`${n}개`); for (let i = 0; i < others; i += 1) s.tap('빠질게요'); },
  };
  return s;
}
const start = options => { const s = open(options); s.tap('상자를 받을게요!'); return s; };

test('frames 119, 120 and 127: start, the sheet, and the special box of the round', () => {
  const s = open({ count: 4 });
  assert.equal(s.heading(), '내 상자를 믿으세요?');
  s.tap('놀이 방법 보기');
  assert.equal(s.cls('how')[0].children.length, 4);
  s.tap('알겠어요');
  assert.equal(s.cls('sheet').length + s.cls('dim').length, 0);
  s.tap('상자를 받을게요!');
  assert.equal(s.heading(), '이번 판 특별 상자예요');
  assert.deepEqual(s.cls('spec').map(n => n.getAttribute('data-on') ?? ''), ['1', '']);
  assert.ok(s.button('두 배 상자를 걸고 할게요!'));
  const undo = start({ random: () => 0.9 });
  assert.deepEqual(undo.cls('spec').map(n => n.getAttribute('data-on') ?? ''), ['', '1']);
});

test('Back: the sheet closes first, an own hand goes to its handover, and the game can be taken up again', () => {
  const RESUME = '하던 놀이를 이어서 할게요', s = open(), back = () => s.cls('back')[0].click();
  s.tap('놀이 방법 보기');
  back();
  assert.equal(s.cls('sheet').length, 0);
  assert.equal(s.button(RESUME), undefined);
  s.tap('상자를 받을게요!');
  s.first('깜짝', '선물', '선물');
  s.call(1, 2);
  back();
  s.tap(RESUME);
  s.tap('내 상자를 열게요!');
  const burst = s.sub();
  back();
  assert.equal(s.heading(), '내 상자를 믿으세요?');
  s.tap(RESUME);
  assert.equal(s.sub(), burst);
  s.main();
  s.main();
  assert.equal(s.cls('mybox')[0].children.length, 4);
  back();
  assert.equal(s.heading(), '지우 님 차례예요');
  assert.equal(s.cls('mybox').length, 0);
  back();
  s.tap(RESUME);
  assert.equal(s.cls('mybox').length, 0, 'the hand stays behind the handover');
  s.main();
  s.tap('이 상자를 버릴게요!');
  assert.equal(s.heading(), '이번 판 특별 상자예요');
});

test('the phone is handed over before every hand, and no other page shows what a closed box holds', () => {
  const s = start();
  const star = 'fill="var(--illus-rose-light)"', jester = 'translate(40 80) scale(1.05)';
  assert.ok(knownBox('gift', 0).includes(star) && knownBox('surprise', 0).includes(jester));
  const secret = () => s.markup().includes(jester) || s.markup().includes(star);
  s.main();
  for (const [i, kind] of ['깜짝', '선물', '선물'].entries()) {
    assert.equal(s.heading(), `${NAMES[i]} 님 차례예요`);
    assert.equal(secret(), false);
    assert.equal(s.cls('mybox').length, 0);
    s.main();
    assert.equal(s.heading(), '어떤 상자를 놓을까요?');
    assert.equal(s.cls('mybox')[0].children.length, 4);
    s.put(kind);
  }
  assert.equal(s.heading(), '지우 님 차례예요');
  assert.equal(secret(), false);
  assert.deepEqual(s.notes(), ['나', '', '']);
  assert.ok(s.cls('piles')[0].children.every(c => /닫힌 상자 1개, 열린 선물 0개/.test(c.getAttribute('aria-label'))));
  s.tap('하나 더 놓을게요');
  assert.equal(s.cls('mybox')[0].children.length, 3, 'the surprise is already down');
  s.cls('back')[0].click();
  assert.equal(s.heading(), '지우 님 차례예요');
});

test('frames 122-124 and 128: calls go up by one, own boxes first, then a win', () => {
  const s = start({ count: 4 });
  s.first('선물', '선물', '선물', '깜짝');
  s.tap('숫자를 부를게요');
  assert.equal(s.cls('calls')[0].children.length, 4);
  s.tap('1개');
  assert.equal(s.heading(), '지우 님이 1개를 불렀어요!');
  assert.deepEqual(s.notes(), ['1개', '나', '', '']);
  s.tap('저는 2개요!');
  s.tap('빠질게요');
  assert.deepEqual(s.notes(), ['1개', '2개', '빠짐', '나']);
  s.tap('빠질게요');
  s.tap('빠질게요');
  assert.equal(s.heading(), '서연 님이 열 차례예요');
  assert.equal(s.cls('names').length, 0);
  s.tap('내 상자를 열게요!');
  assert.equal(s.heading(), '첫 상자는 선물!');
  assert.equal(s.sub(), '하나만 더 열면 이겨요.');
  assert.deepEqual(s.cls('name').map(n => s.text(n)), ['지우', '현우', '민호', '두 배 상자']);
  s.tap('지우');
  assert.equal(s.heading(), '서연 님이 이겼어요!');
  assert.equal(s.sub(), '상자 네 개로 첫 승이에요.');
  assert.deepEqual(s.cls('tally')[0].children.map(c => s.text(c)), ['지우|0승', '서연|1승|+1', '현우|0승', '민호|0승']);
  s.tap('다음 판을 할게요!');
  s.main();
  assert.equal(s.heading(), '서연 님 차례예요', 'the opener starts the next round');
});

test('the double box counts two, the undo box saves the box', () => {
  const s = start();
  s.first('선물', '깜짝', '선물');
  s.call(3, 0); // every box on the table: nobody can say more
  s.tap('내 상자를 열게요!');
  assert.equal(s.sub(), '2개를 더 열면 이겨요.');
  s.tap('두 배 상자');
  assert.equal(s.heading(), '지우 님이 이겼어요!');

  const undo = start({ random: () => 0.9 });
  undo.first('선물', '깜짝', '선물');
  undo.call(3, 0);
  undo.tap('내 상자를 열게요!');
  undo.tap('되돌리기 상자');
  assert.equal(undo.heading(), '되돌리기 상자를 열었어요!');
  assert.equal(undo.button('되돌리기 상자'), undefined);
  undo.tap('서연');
  assert.equal(undo.heading(), '깜짝이야!');
  assert.equal(undo.sub(), '되돌리기 상자 덕분에 잃은 상자는 없어요.');
  undo.tap('휴, 상자를 지켰어요!');
  undo.main();
  undo.main();
  assert.equal(undo.cls('mybox')[0].children.length, 4);
});

test('frames 125 and 126: the owner draws face down; an own surprise is dropped after a handover', () => {
  const s = start();
  s.first('선물', '깜짝', '선물');
  s.call(2, 2);
  s.tap('내 상자를 열게요!');
  s.tap('서연');
  assert.equal(s.sub(), '서연 님이 시치미를 뚝 뗐네요.');
  s.tap('으악, 상자 하나를 잃었어요');
  assert.equal(s.heading(), '지우 님 상자를 하나 뽑아 주세요');
  const row = s.cls('mybox')[0].children;
  assert.deepEqual(row.map(n => n.getAttribute('aria-label')), [1, 2, 3, 4].map(n => `${n}번째 상자`));
  assert.equal(new Set(row.map(n => n.innerHTML.replace(/--d:-[\d.]+s/g, ''))).size, 1, 'all four look the same');
  assert.ok(row.every(n => s.text(n) === ''));
  s.tap('이걸로 할게요!');
  assert.equal(s.heading(), '이번 판 특별 상자예요');

  const own = start();
  own.first('깜짝', '선물', '선물');
  own.call(1, 2);
  own.tap('내 상자를 열게요!');
  assert.equal(own.sub(), '지우 님이 직접 놓은 상자였어요.');
  own.tap('으악, 상자 하나를 잃었어요');
  assert.equal(own.cls('mybox').length, 0);
  assert.equal(own.heading(), '지우 님 차례예요');
  own.main();
  assert.deepEqual(own.cls('mybox')[0].children.map(n => own.text(n)), ['선물', '선물', '선물', '깜짝']);
  own.tap('이 상자를 버릴게요!');
  own.main();
  own.main();
  assert.equal(own.cls('mybox')[0].children.length, 3);
});

/** Player 0 opens an own surprise until no box is left, then player 1 wins twice. */
function wholeGame(options) {
  const s = start(options);
  for (let i = 0; i < 4; i += 1) {
    s.first('깜짝', '선물', '선물');
    s.call(1, 2);
    s.tap('내 상자를 열게요!');
    s.main();
    s.main();
    s.tap('이 상자를 버릴게요!'); // gifts are first in the row, so the surprise goes last
  }
  assert.equal(s.heading(), '지우 님은 누가 이길 것 같아요?');
  assert.deepEqual(s.cls('name').map(n => s.text(n)), ['서연', '현우']);
  s.tap('서연');
  for (let i = 0; i < 2; i += 1) {
    s.first('선물', '깜짝');
    assert.deepEqual(s.notes(), ['구경', '나', '']);
    s.call(1, 1);
    s.tap('내 상자를 열게요!');
    if (!i) s.tap('다음 판을 할게요!');
  }
  return s;
}

test('frames 129-131: out player, winner, cards, the gathered page and what comes next', () => {
  const calls = [], decided = [];
  const s = wholeGame({
    onDecide: () => decided.push(1),
    ending: { cards: 5, best: () => 2, tieLine: (a, b) => `${a}>${b}`, onNext: (seat, done) => { calls.push(seat); done(); }, paint: (_, seat, redo, mark) => calls.push([seat, mark.seats]) },
  });
  assert.equal(s.heading(), '서연 님 우승!');
  assert.equal(s.sub(), '한 번도 속지 않고 두 번 이겼어요.');
  s.tap('이제 궁합을 볼게요!');
  assert.equal(s.heading(), '가장 잘 맞는 두 분이에요','nobody opened the box of another player');
  assert.equal(s.sub(), '1>2');
  assert.equal(s.cls('dots')[0].children.length, 5);
  s.tap('다음 장을 볼게요');
  assert.deepEqual(calls, [1, [1, []]]);
  assert.equal(s.shell.root.querySelector('h2').textContent, '한눈에 보는 결과');
  assert.deepEqual(s.cls('stats')[0].children.map(n => s.text(n)), ['6판|모두 한 판', '4번|깜짝이 나온 판', '2승|서연 님의 승리']);
  assert.match(s.text(s.cls('rows')[0]), /우승을 맞힌 사람\|지우 님/);
  s.tap('이어서 할 일을 정할게요');
  assert.equal(decided.length, 1);
  s.tap('상자를 다시 채울게요!');
  assert.equal(s.heading(), '이번 판 특별 상자예요');
  s.main();
  s.main();
  assert.equal(s.cls('mybox')[0].children.length, 4);
});

test('frames 130 and 131: who tricked whom, with the owner of the surprise first', () => {
  const marks = [];
  const s = start({ ending: { tieLine: () => '현우 님이 힘을 보태 줘요', paint: (_, seat, redo, mark) => marks.push(mark.seats) } });
  s.first('선물', '깜짝', '선물');
  s.call(2, 2);
  s.tap('내 상자를 열게요!');
  s.tap('현우');
  s.tap('다음 판을 할게요!');
  s.first('선물', '깜짝', '선물');
  s.call(3, 0); // every box on the table: nobody can say more
  s.tap('내 상자를 열게요!');
  s.tap('현우');
  s.tap('서연');
  s.main();
  s.tap('이걸로 할게요!');
  s.first('선물', '선물', '선물');
  s.call(1, 2);
  s.tap('내 상자를 열게요!');
  assert.equal(s.sub(), '한 번 속고 두 번 이겼어요.');
  s.main();
  assert.equal(s.heading(), '가장 많이 속인 사이예요');
  assert.equal(s.shell.root.querySelector('h2').textContent, '서연 님의 궁합');
  assert.equal(s.sub(), '그래도 현우 님이 힘을 보태 줘요.'); // frame 130
  s.main();
  const rows = s.text(s.cls('rows')[0]);
  assert.match(rows, /가장 믿은 사이\|지우 님과 현우 님\|현우 님 상자는 모두 선물이었어요\.\|2번/);
  assert.match(rows, /가장 속인 사이\|서연 님과 지우 님\|서연 님 상자에서 한 번 깜짝!\|1번/);
  assert.deepEqual(marks, [[0]]);
  assert.ok(s.button('다른 놀이를 고를게요'));
});

test('several winners when the time is up; six players sit in rows of three', () => {
  let time = 0;
  const s = start({ count: 6, now: () => time });
  s.first('깜짝', ...Array(5).fill('선물'));
  assert.equal(s.cls('piles')[0].attrs.style, '--n:3');
  s.call(1, 5);
  s.tap('내 상자를 열게요!');
  s.main();
  s.main();
  time = 15 * 60 * 1000;
  s.tap('이 상자를 버릴게요!');
  assert.match(s.heading(), /^지우 님, 서연 님, .* 함께 우승!$/);
  assert.equal(s.cls('crowns')[0].children.length, 6);
  s.main();
  s.main();
  assert.match(s.text(s.cls('shead')[0]), /이 함께 우승이에요!/);
});

test('the 15 minutes count play time only: not the start page, another screen or a hidden page', () => {
  const MIN = 60 * 1000;
  let time = 1000;
  const s = start({ now: () => time });
  const wait = minutes => { time += minutes * MIN; };
  s.first('깜짝', '선물', '선물');
  s.call(1, 2);
  s.cls('back')[0].click(); // paused on the start page
  wait(16);
  s.tap('하던 놀이를 이어서 할게요');
  s.doc.see('hidden'); // the phone is locked
  wait(16);
  s.doc.see('visible');
  s.shell.show({ paint() {} }); // left for the list of games
  s.doc.see('hidden');
  s.doc.see('visible');
  wait(16);
  assert.equal(s.game.reopen(), true);
  s.tap('하던 놀이를 이어서 할게요');
  s.tap('내 상자를 열게요!');
  s.main();
  s.main();
  s.tap('이 상자를 버릴게요!');
  assert.equal(s.heading(), '이번 판 특별 상자예요', 'the next round starts');

  s.first('선물', '선물', '선물');
  s.call(1, 2);
  wait(15);
  s.tap('내 상자를 열게요!');
  assert.match(s.heading(), /우승/, '15 minutes of play end the game');
});

test('frames 121 and 128 with one or two boxes left: a shorter hand, then the comeback', () => {
  for (const [third, hand, count] of [[false, ['선물', '깜짝'], '두'], [true, ['선물'], '한']]) {
    const s = start();
    const drop = kind => {
      s.first('깜짝', '선물', '선물');
      s.call(1, 2);
      s.tap('내 상자를 열게요!');
      s.main();
      s.main();
      s.cls('mybox')[0].children.find(b => s.text(b) === kind).click();
      s.tap('이 상자를 버릴게요!');
    };
    drop('선물');
    drop('선물');
    if (third) drop('깜짝');
    s.main();
    s.main();
    assert.deepEqual(s.cls('mybox')[0].children.map(b => s.text(b)), hand);
    assert.equal(s.cls('mybox')[0].children[0].getAttribute('aria-pressed'), 'true');
    s.put('선물');
    for (let i = 0; i < 2; i += 1) { s.main(); s.put('선물'); }
    s.call(1, 2);
    s.tap('내 상자를 열게요!');
    assert.equal(s.heading(), '지우 님이 살아났어요!');
    assert.equal(s.sub(), `상자 ${count} 개로 첫 승이에요.`);
    assert.deepEqual(s.cls('tally')[0].children.map(c => s.text(c)), ['지우|1승|+1', '서연|0승', '현우|0승']);
  }
});

test('small parts: the largest pair, and a stack of four stays in its picture', () => {
  assert.equal(topPair({}), null);
  assert.deepEqual(topPair({ 0: { 1: 1, 2: 3 }, 2: { 1: 3 } }), [0, 2, 3]);
  for (let n = 1; n <= 4; n += 1) {
    const ys = [...pileArt(n, 0, 0).matchAll(/translate\(33 (\d+)\)/g)].map(m => Number(m[1]));
    assert.equal(ys.length, n);
    assert.ok(Math.min(...ys) - 35 >= 0);
  }
});

test('the words pass the copy rules; no words in the modules; styles use tokens only', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['sum.title: metaphor', 'sum.who: metaphor', 'sum.trust: metaphor', 'sum.trick: metaphor', 'open.nth.1: ending',
    'open.nth: ending', 'open.nth.many: ending', 'burst.head: ending', 'end.one: ending', 'end.many: ending', 'pair.trick: metaphor',
    'sum.trick.sub: ending']);
  const tokens = read('../../../public/assets/play-tokens.css');
  const css = read('../../../public/assets/play-box.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsl\(/);
  const art = read('./surprise-box-art.js'), screen = read('./surprise-box.js');
  for (const source of [art, screen]) assert.doesNotMatch(source, /[가-힣]/);
  assert.doesNotMatch(art, /(fill|stroke)="#/);
  // --d is the delay in the art, --n the number of columns
  for (const [, name] of (css + art).matchAll(/var\((--[\w-]+)/g)) assert.ok(['--d', '--n'].includes(name) || tokens.includes(`${name}:`), name);
});

test('very narrow phones stack the special box, the record and the rows', () => {
  const css = read('../../../public/assets/play-box.css').split('@media (max-width: 300px)')[1];
  for (const part of ['.spec {', '.stats {', '.rows li {', '.shead {']) assert.ok(css.includes(part), part);
  // a two-digit count and its unit stay on one line of a four-column number button
  assert.match(css, /\.calls button \{[^}]*white-space: nowrap;/);
});

test('a hidden phone covers the boxes of the player who is putting one down', () => {
  const s = start();
  s.main();
  s.main();
  assert.equal(s.cls('mybox').length, 1);
  s.doc.see('hidden');
  s.doc.see('visible');
  assert.equal(s.cls('mybox').length, 0);
  assert.equal(s.heading(), '지우 님 차례예요');
});
