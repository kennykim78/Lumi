/* Mind-scale screens (job B6): frames 106-118 of the approved mockup, one phone.
 * Observes: gauge.js on the real shell, parts and rules against a minimal DOM stand-in, the `ui`
 * words of content/ko/_play/gauge.json, and the text of play-gauge.css.
 * Does not observe: real layout, tapping on the scale picture, the shared ending (stubbed), or the wiring. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { dealScales, openGauge } from './gauge.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';
import { strictKeys } from '../../../tools/_strict-keys.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('frames 115, 117 and 118: the faces sway as everywhere else, no result hop', () => {
  assert.doesNotMatch(read('../../../public/assets/play-gauge.css'), /\.mv[^{}]*\{[^}]*play-hop/);
});
const pack = JSON.parse(read('../../../content/ko/_play/gauge.json'));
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
  const keys = new Set();
  const doc = {
    keys,
    addEventListener: (type, fn) => { if (type === 'keydown') keys.add(fn); },
    removeEventListener: (type, fn) => { if (type === 'keydown') keys.delete(fn); },
    press: key => [...keys].forEach(fn => fn({ key, preventDefault() {} })),
  };
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  return doc;
}

const NAMES = ['지우', '서연', '현우', '민호'];
const memory = () => { const data = new Map(); return { data, getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }; };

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
  const doc = fakeDoc(), host = doc.createElement('div'), backs = [];
  const hide = hider(doc);
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => {} });
  openGauge({
    shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })),
    random: () => 0, storage: memory(), seed: 5, onBack: () => backs.push(1), ...options,
  });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const buttons = () => root().all(n => n.tagName === 'button');
  const button = label => buttons().find(b => b.getAttribute('aria-label') === label || text(b).split('|').includes(label));
  const tap = label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); };
  const dom = () => root().all(() => true).map(n => [n.className, n.textContent, n.innerHTML, ...Object.values(n.attrs)].join(' ')).join('\n');
  /** Every pin in the picture as [who, step]. */
  const pins = () => [...dom().matchAll(/data-pin="(\w+)" data-step="(\d+)"/g)].map(m => [m[1], Number(m[2])]);
  return {
    hide, shell, doc, backs, cls, text, button, tap, buttons, dom, pins,
    heading: () => root().querySelector('h3')?.textContent,
    body: () => text(cls('body')[0]),
    foot: () => cls('foot')[0],
    primary: () => cls('btn')[0],
    next: () => cls('btn')[0].click(),
    back: () => cls('back')[0].click(),
  };
}

const press = (s, key, times = 1) => { for (let i = 0; i < times; i++) s.doc.press(key); };
/** Moves the pin of the screen from `from` to `to` with the arrow keys. */
const steer = (s, from, to) => press(s, to > from ? 'ArrowRight' : 'ArrowLeft', Math.abs(to - from));
function receive(s, name) {
  assert.equal(s.heading(), `${name} 님 차례예요`);
  assert.deepEqual(s.pins(), [], 'the handover screen shows no pin');
  s.next();
}
const noMain = (s, target) => {
  assert.ok(s.pins().every(([who, step]) => who !== 'main' && step !== target), 'main pin in the DOM');
  assert.doesNotMatch(s.dom(), /data-pin="main"/);
};

/** A turn where every pin stays in the middle: each guesser can only hold. */
function middleTurn(s, main) {
  const others = NAMES.filter(n => n !== main);
  receive(s, main);
  s.next();
  for (const name of others) { receive(s, name); s.next(); }
  receive(s, main);
  assert.equal(s.buttons().filter(b => b.parentNode.className === 'lr').length, 1);
  s.tap('딱 가운데예요');
  for (const name of others) {
    receive(s, name);
    assert.equal(s.button('옮길게요').disabled, true);
    s.tap('버틸게요');
  }
  assert.equal(s.heading(), `${main} 님의 진짜 자리는?`);
  assert.doesNotMatch(s.dom(), /data-pin/);
  s.tap('열어 주세요!');
}

test('frames 106 and 107: start, the rules sheet, back', () => {
  const s = open();
  assert.equal(s.shell.root.querySelector('h2').textContent, '마음 눈금');
  assert.equal(s.heading(), '내 마음은 어디쯤일까요?');
  s.tap('놀이 방법 보기');
  assert.equal(s.cls('sheet')[0].attrs.role, 'dialog');
  assert.match(s.body(), /버텨서 맞으면 점수가 두 배예요/);
  s.tap('알겠어요');
  assert.equal(s.cls('sheet').length, 0);
  s.back();
  assert.equal(s.backs.length, 1);
});

test('arrow keys move the pin, stop at the ends and stop working on the next screen', () => {
  const s = open();
  s.next();
  receive(s, '지우');
  assert.deepEqual(s.pins(), [['own', 5]]);
  press(s, 'ArrowRight');
  assert.deepEqual(s.pins(), [['own', 6]]);
  assert.match(s.dom(), /role="img" aria-label="[^"]+ 7\/11"/, 'the picture tells the place of the pin');
  press(s, 'ArrowLeft', 2);
  assert.deepEqual(s.pins(), [['own', 4]]);
  press(s, 'ArrowLeft', 9);
  assert.deepEqual(s.pins(), [['own', 0]]);
  press(s, 'ArrowRight', 19);
  assert.deepEqual(s.pins(), [['own', 10]]);
  press(s, 'a');
  assert.deepEqual(s.pins(), [['own', 10]]);
  s.tap('핀을 왼쪽으로');
  assert.deepEqual(s.pins(), [['own', 9]]);
  s.next();
  assert.equal(s.doc.keys.size, 0, 'no key listener survives the screen');
});

test('the scale is a slider that says where the pin is', () => {
  const s = open();
  s.next();
  receive(s, '지우');
  const slider = () => s.shell.root.all(n => n.attrs.role === 'slider');
  assert.equal(slider().length, 1);
  const [node] = slider();
  const names = ['role', 'tabindex', 'aria-label', 'aria-valuemin', 'aria-valuemax', 'aria-valuenow', 'aria-valuetext'];
  const attrs = () => strictKeys(node.attrs, names, 'gauge.test slider');
  const spoken = () => names.slice(3).map(a => attrs()[a]);
  assert.equal(attrs().tabindex, '0');
  assert.equal(attrs()['aria-label'], '눈금');
  assert.deepEqual(spoken(), ['0', '10', '5', '5']);
  press(s, 'ArrowRight');
  assert.deepEqual(spoken(), ['0', '10', '6', '6']);
  s.tap('핀을 왼쪽으로');
  assert.deepEqual(spoken(), ['0', '10', '5', '5']);
});

test('a game of four: the main pin is not in the DOM before frame 112; hint, move, reveal, results', () => {
  const painted = [], nexts = [], decided = [];
  const s = open({
    onDecide: () => decided.push(1),
    ending: {
      cards: 3, best: () => 3,
      onNext: (index, done) => { nexts.push(index); done(); },
      paint: (box, index) => painted.push(index),
    },
  });
  s.next();
  receive(s, '지우');
  assert.equal(s.heading(), '지우 님은 어느 쪽이에요?');
  steer(s, 5, 9);
  s.tap('여기에 숨길게요!');
  noMain(s, 9);
  for (const [name, to] of [['서연', 2], ['현우', 7], ['민호', 5]]) {
    receive(s, name);
    assert.equal(s.heading(), '지우 님은 어디쯤일까요?');
    assert.deepEqual(s.pins(), [['own', 5]], 'only the own pin, no earlier guess');
    noMain(s, 9);
    steer(s, 5, to);
    s.tap('여기에 꽂을게요!');
  }
  receive(s, '지우');
  assert.equal(s.heading(), '의견이 확 갈렸어요!');
  assert.deepEqual(s.pins().map(p => p[1]).sort((a, b) => a - b), [2, 5, 7]);
  noMain(s, 9);
  assert.equal(s.button('더 왼쪽이에요').disabled, true);
  s.tap('더 오른쪽이에요');

  receive(s, '서연');
  assert.match(s.body(), /지우 님은 더 오른쪽이래요!/);
  noMain(s, 9);
  s.tap('버틸게요');
  receive(s, '현우');
  s.tap('옮길게요');
  noMain(s, 9);
  assert.equal(s.primary().disabled, true, 'moving means at least one step');
  press(s, 'ArrowLeft', 3);
  assert.deepEqual(s.pins(), [['own', 7]], 'only the hinted way');
  press(s, 'ArrowRight');
  assert.deepEqual(s.pins(), [['own', 8]]);
  s.next();
  receive(s, '민호');
  noMain(s, 9);
  s.tap('버틸게요');

  assert.equal(s.heading(), '지우 님의 진짜 자리는?');
  assert.equal(s.shell.root.className, 'play-root phone--night');
  assert.doesNotMatch(s.dom(), /data-pin/);
  s.tap('열어 주세요!');

  assert.equal(s.heading(), '여기였어요!');
  assert.deepEqual(s.pins().filter(p => p[0] === 'main'), [['main', 9]]);
  assert.equal(s.cls('tally')[0].children.length, 4);
  assert.match(s.dom(), /role="img" aria-label="11칸 가운데 지우 님은 10번째예요\. 서연 님은 3번째 칸에 핀을 꽂았어요\. 현우 님은 9번째 칸에 핀을 꽂았어요\. 민호 님은 6번째 칸에 핀을 꽂았어요\."/);
  s.tap('다음 주인공은 서연 님!');
  assert.equal(s.heading(), '서연 님은 길 잃은 나침반!');
  assert.match(s.dom(), /4명/, 'frame 114 keeps the people tag');
  s.tap('다음에는 맞힐게요!');

  middleTurn(s, '서연');
  s.next();
  middleTurn(s, '현우');
  s.next();
  assert.equal(s.heading(), '마지막은 모두 두 배!');
  assert.match(s.body(), /민호 님 자리를 맞혀 보세요/);
  const scores = s.cls('tally')[0].children.map(cell => Number(cell.all(n => n.tagName === 'b')[0].textContent));
  assert.equal(scores.filter(n => n === Math.max(...scores)).length, 1, 'this game has one leader');
  assert.deepEqual(s.cls('tally')[0].children.map(cell => cell.className === 'hot'),
    scores.map(n => n === Math.max(...scores)), 'frame 115 marks the leader');
  s.tap('마지막 판을 할게요!');
  middleTurn(s, '민호');

  assert.match(s.body(), /지우 님이 1등을 지켰어요!/);
  assert.equal(s.cls('tally')[0].children.length, 4);
  s.tap('이제 궁합을 볼게요!');
  assert.equal(s.shell.root.querySelector('h2').textContent, '지우 님의 궁합');
  assert.equal(s.heading(), '궁합은 다른 말을 해요');
  assert.match(s.body(), /현우 님이 지우 님 마음을 가장 잘 알아요/);
  assert.equal(s.cls('dots')[0].children.length, 3);
  s.tap('다음 장을 볼게요');
  assert.deepEqual(nexts, [0]);
  assert.match(s.heading(), /지우 님 마음은\n현우 님이 알았어요/);
  assert.match(s.body(), /궁합은 민호 님이라고 했어요/);
  assert.match(s.body(), /눈금이 말한 분\|현우 님/);
  assert.deepEqual(s.pins().filter(p => p[0] === 'main'), [['main', 9]]);
  assert.deepEqual(painted, [0]);
  s.tap('서연 님 결과');
  assert.deepEqual(painted, [0, 1]);
  assert.equal(s.button('다른 놀이를 고를게요'), undefined);
  s.tap('이어서 할 일을 정할게요');
  assert.equal(decided.length, 1);
  s.tap('새 눈금으로 한 번 더 할게요!');
  assert.equal(s.heading(), '내 마음은 어디쯤일까요?');
});

test('a turn where nobody scores highlights nobody', () => {
  const s = open({ count: 2 });
  s.next();
  receive(s, '지우');
  steer(s, 5, 0);
  s.tap('여기에 숨길게요!');
  receive(s, '서연');
  s.tap('여기에 꽂을게요!');
  receive(s, '지우');
  s.tap('더 왼쪽이에요');
  receive(s, '서연');
  s.tap('버틸게요');
  s.tap('열어 주세요!');
  assert.equal(s.cls('tally')[0].children.length, 2);
  assert.equal(s.cls('hot').length, 0);
});

test('with no ending: frame 117 speaks of the scale only; two players count turns', () => {
  const s = open({ count: 2 });
  s.next();
  receive(s, '지우');
  assert.match(s.dom(), /지우 님 차례, 4판 가운데 1번째 판/);
});

test('frames 109 and 111: a guesser is counted among the guessers', () => {
  for (const count of [4, 2]) {
    const s = open({ count });
    const tag = () => [s.cls('tag--who')[0].getAttribute('aria-label'), s.cls('tag--who')[0].children[1].textContent];
    s.next();
    receive(s, '지우');
    s.next();
    for (const [i, name] of NAMES.slice(1, count).entries()) {
      receive(s, name);
      assert.deepEqual(tag(), [`${name} 님 차례, ${count - 1}명 가운데 ${i + 1}번째`, `${i + 1} / ${count - 1}`]);
      s.next();
    }
  }
});

test('back: a private screen to its handover, a result to the one before, and the game can be taken up again', () => {
  const RESUME = '하던 놀이를 이어서 할게요';
  const s = open();
  s.next();
  receive(s, '지우');
  steer(s, 5, 9);
  s.back();
  receive(s, '지우');
  assert.deepEqual(s.pins(), [['own', 5]]);
  steer(s, 5, 9);
  s.next();
  receive(s, '서연');
  s.back();
  assert.equal(s.heading(), '서연 님 차례예요');
  s.back();
  s.tap(RESUME);
  for (const [name, to] of [['서연', 2], ['현우', 7], ['민호', 5]]) {
    receive(s, name);
    steer(s, 5, to);
    s.next();
  }
  receive(s, '지우');
  s.tap('더 오른쪽이에요');
  for (const name of ['서연', '현우', '민호']) { receive(s, name); s.tap('버틸게요'); }
  s.next();
  const reveal = s.body();
  s.next();
  assert.equal(s.heading(), '서연 님은 길 잃은 나침반!');
  s.back();
  assert.equal(s.body(), reveal, 'the same scores');
  s.back();
  assert.ok(s.button(RESUME));
  s.next();
  s.back();
  s.tap(RESUME);
  receive(s, '지우');
  assert.deepEqual(s.pins(), [['own', 5]], 'the new game, not the left one');
});

test('romance scales only with the flag', () => {
  const kinds = flags => {
    const storage = memory(), seen = new Set();
    for (let seed = 1; seed <= 20; seed += 1) Object.keys(dealScales(pack, 8, { storage, seed, ...flags }).scales).forEach(k => seen.add(k));
    return seen;
  };
  assert.ok(!kinds({}).has('romance'));
  assert.ok(!kinds({ flags: { v2PlayRomance: false } }).has('romance'));
  assert.ok(kinds({ flags: { v2PlayRomance: true } }).has('romance'));
});

test('20 games of eight on one phone: a scale that was shown does not come back; one not shown may', () => {
  const storage = memory(), shown = [];
  for (let game = 1; game <= 20; game += 1) {
    const { scales, mark } = dealScales(pack, 8, { storage, seed: game });
    const dealt = Object.entries(scales).flatMap(([kind, ids]) => ids.map(id => ({ kind, id })));
    assert.equal(dealt.length, 8);
    // the last one is left before it is shown
    for (const scale of dealt.slice(0, 7)) { mark(scale); shown.push(`${scale.kind} ${scale.id}`); }
  }
  assert.equal(new Set(shown).size, shown.length);
});

test('the screen keeps numbers only, and the next game has another scale', () => {
  const storage = memory(), scales = [];
  for (let seed = 1; seed <= 6; seed += 1) {
    const s = open({ storage, seed });
    s.next();
    receive(s, '지우');
    scales.push(s.text(s.cls('ends')[0]));
  }
  assert.equal(new Set(scales).size, 6);
  assert.doesNotMatch([...storage.data.values()].join(''), /[가-힣]/);
});

test('plain copy', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Wording of the mockup that the gate reports; to be registered as caps in tools/copy-plain.play.json.
  assert.deepEqual(hits, ['sum.title: metaphor', 'sum.who: metaphor', 'stay.head: ending', 'drum.head: ending', 'lost.head: ending',
    'last.head: ending', 'pair.agree: ending', 'sum.knows: ending', 'sum.knew: ending', 'sum.agree: ending', 'sum.differ: ending']);
});

test('no words or colours in the code; the style uses known tokens', () => {
  assert.doesNotMatch(read('./gauge.js'), /[가-힣]/);
  const css = read('../../../public/assets/play-gauge.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
  const known = read('../../../public/assets/play-tokens.css') + css;
  for (const [, name] of (css + read('./gauge.js')).matchAll(/var\((--[\w-]+)\)/g)) assert.ok(known.includes(`${name}:`), name);
  assert.match(css, /\.ends[^}]*flex-wrap: wrap/);
});

test('long nicknames: the score bars wrap', () => {
  assert.match(read('./gauge.js'), /'bars gg-bars'/);
  const css = read('../../../public/assets/play-gauge.css');
  assert.match(css, /\.gg-bars b \{[^}]*min-width: 0;[^}]*white-space: normal;[^}]*overflow-wrap: anywhere/);
});

test('frames 108-113: the two ends are 15px pills, 14px only inside a result box', () => {
  const css = read('../../../public/assets/play-gauge.css');
  assert.match(css, /\.play-root \.ends \{[^}]*font-size: 15px/);
  assert.match(css, /\.play-root \.ends b \{[^}]*border-radius: 999px/);
  assert.match(css, /\.play-root \.box \.ends \{[^}]*font-size: 14px/);
});

test('a tie for closest: the summary names the same player as the compatibility', () => {
  const s = open({ ending: { cards: 1, best: () => 2 } });
  s.next();
  for (let i = 0; i < 20 && !/마지막은|지우 님 차례/.test(s.heading()); i++) s.next();
  for (const main of NAMES.slice(0, 4)) {
    for (let i = 0; i < 6 && s.heading() !== `${main} 님 차례예요`; i++) s.next();
    middleTurn(s, main);
  }
  for (let i = 0; i < 6 && !s.button('이제 궁합을 볼게요!'); i++) s.next();
  s.tap('이제 궁합을 볼게요!');
  assert.equal(s.heading(), '눈금도 궁합도 현우 님!');
  assert.match(s.body(), /지우 님 마음을 가장 잘 알아요/); // frame 117
  assert.doesNotMatch(s.body(), /현우 님이 지우 님 마음을/);
  s.tap('다음 장을 볼게요');
  assert.equal(s.heading(), '지우 님 마음은\n현우 님이 잘 알아요');
});

test('a hidden phone covers the pin of the main player and of a guesser', () => {
  const s = open();
  s.next();
  receive(s, '지우');
  press(s, 'ArrowRight', 2);
  s.hide();
  receive(s, '지우');
  s.next();
  receive(s, '서연');
  press(s, 'ArrowLeft');
  s.hide();
  receive(s, '서연');
});
