/* 내 마음 맞히기 screens (job B7): frames 145-156 of the approved mockup, one phone.
 * Observes: mind.js on the real shell, draw and rules against a minimal DOM stand-in, the `ui` words of
 * content/ko/_play/guess-my-mind.json, and the text of play-mind.css.
 * Does not observe: real layout, the shared ending (stubbed), or the wiring. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { bucketsOf, openMind } from './mind.js';
import { setSpicyOptOut } from '../../settingsStore.js';
import { answers } from '../art/mind.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/guess-my-mind.json'));
const close = JSON.parse(read('../../../content/ko/_play/guess-my-mind.close.json'));
const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));
import { strictKeys } from '../../../tools/_strict-keys.mjs';
const label = strictKeys(pack.ui.label, Object.keys(pack.ui.label), 'mind.ui.label');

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

const NAMES = ['지우', '서연', '현우', '민호'];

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
  const doc = { createElement: tag => new Node(tag), createElementNS: (_, tag) => new Node(tag) };
  const host = new Node('div'), backs = [];
  const hide = hider(doc);
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => {} });
  const seen = new Map();
  openMind({
    shell, doc, pack, parts, players: NAMES.slice(0, count).map(name => ({ name })), random: () => 0,
    storage: { getItem: k => seen.get(k) ?? null, setItem: (k, v) => seen.set(k, v) },
    onBack: () => backs.push(1), ...options,
  });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const buttons = () => root().all(n => n.tagName === 'button');
  const button = label => buttons().find(b => b.getAttribute('aria-label') === label || text(b).split('|').includes(label));
  const tap = label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); };
  return {
    hide, shell, backs, cls, text, button, tap, seen,
    heading: () => root().querySelector('h3')?.textContent,
    body: () => text(cls('body')[0]),
    options: () => cls('pics')[0].children,
    next: () => cls('btn')[0].click(),
    back: () => cls('back')[0].click(),
  };
}

/** Main picks option `n`, then confirms. */
function hide(s, n) {
  assert.equal(s.options().length, 4);
  assert.equal(s.cls('btn')[0].disabled, true);
  s.options()[n].click();
  s.next();
}
function receive(s, name) {
  assert.equal(s.heading(), `${name} 님 차례예요`);
  assert.equal(s.cls('pics').length, 0);
  s.next();
}
function answer(s, name, n) {
  receive(s, name);
  assert.ok(s.options().every(o => o.getAttribute('aria-pressed') === 'false'), 'no earlier choice is shown');
  s.options()[n].click();
  s.next();
}

test('frames 145 and 146: start and the rules sheet', () => {
  const s = open({ ending: { best: () => 3 } });
  assert.equal(s.shell.root.querySelector('h2').textContent, '내 마음 맞히기');
  assert.match(s.body(), /첫 주인공은 지우 님이에요/);
  s.tap('놀이 방법 보기');
  assert.match(s.body(), /궁합이 말한 짝이 맞힐지도 걸어요/);
  s.tap('알겠어요');
  assert.equal(s.cls('sheet').length, 0);
  s.back();
  assert.equal(s.backs.length, 1);
});

test('a turn of four: frames 147-154, three reveals in order', () => {
  const s = open({ ending: { best: () => 3 } });
  s.next();
  receive(s, '지우');
  hide(s, 3);
  assert.match(s.heading(), /궁합으로는 민호 님이/);
  s.next();
  answer(s, '서연', 3);
  assert.equal(s.heading(), '민호 님이 맞힐까요?');
  s.tap('맞힐 거예요');
  answer(s, '현우', 0);
  s.tap('틀릴 거예요');
  answer(s, '민호', 3);
  assert.notEqual(s.heading(), '민호 님이 맞힐까요?', 'the partner does not bet');
  receive(s, '지우');
  assert.equal(s.heading(), '누가 내 마음을 맞혔을까요?');
  s.tap('서연');
  assert.equal(s.button('서연 님일 거예요!').disabled, false);
  s.next();

  assert.match(s.body(), /지우 님의 진짜 마음이에요/);
  assert.match(s.heading(), /[^.]!$/);
  assert.match(s.body(), /정답!/);
  assert.equal(s.cls('tally').length, 0);
  s.tap('궁합 짝은 맞혔을까요?');
  assert.equal(s.heading(), '궁합이 맞았어요!');
  assert.match(s.body(), /민호 님은 「[^」]*요」를 골랐어요\./);
  assert.match(s.body(), /내기 성공!/);
  assert.equal(s.cls('tally').length, 0);
  s.tap('지우 님의 예상은요?');
  assert.equal(s.heading(), '지우 님은 다 알고 있었어요!');
  assert.equal(s.cls('tally')[0].children.length, 4);
  s.tap('다음 주인공은 서연 님!');
  receive(s, '서연');
  assert.equal(s.cls('pics').length, 1);
});

test('frame 6: only a guesser can rest, and resting passes the phone on', () => {
  const s = open({ ending: { best: () => 3 } });
  s.next();
  assert.equal(s.button('이번에는 쉴게요'), undefined, 'the main player cannot rest');
  receive(s, '지우');
  hide(s, 3);
  s.next();
  assert.equal(s.heading(), '서연 님 차례예요');
  s.tap('이번에는 쉴게요');
  assert.equal(s.heading(), '현우 님 차례예요');
  answer(s, '현우', 3);
  s.tap('맞힐 거예요');
  assert.equal(s.heading(), '민호 님 차례예요');
  s.tap('이번에는 쉴게요'); // the partner rests: the placed bet counts for nothing, no match reveal
  assert.equal(s.heading(), '지우 님 차례예요');
  assert.equal(s.button('이번에는 쉴게요'), undefined);
  s.next();
  s.tap('현우');
  s.next();
  assert.equal(s.button('궁합 짝은 맞혔을까요?'), undefined);
  s.tap('지우 님의 예상은요?');
  assert.equal(s.heading(), '지우 님은 다 알고 있었어요!');
});

test('two players: no partner screen and no bet; frames 155 and 156', () => {
  const painted = [], nexts = [];
  const s = open({
    count: 2,
    ending: { cards: () => 3, best: seat => 1 - seat, onNext: (seat, done) => { nexts.push(seat); done(); }, paint: (_, seat) => painted.push(seat) },
  });
  s.next();
  for (const [main, other] of [['지우', '서연'], ['서연', '지우']]) {
    receive(s, main);
    hide(s, 1);
    answer(s, other, 1);
    assert.doesNotMatch(s.body(), /맞힐까요|궁합/);
    receive(s, main);
    s.tap('맞혔을 거예요');
    s.next();
    s.next();
    assert.doesNotMatch(s.body(), /내기|궁합/);
  }
  assert.equal(s.heading(), '오늘의 짝은 서연 님!');
  assert.equal(s.cls('dots')[0].children.length, 3);
  s.tap('다음 장을 볼게요');
  assert.deepEqual(nexts, [0]);
  assert.match(s.heading(), /^오늘 지우 님 마음은\n서연 님이 알았어요$/);
  assert.equal(s.cls('duo').length, 0);
  assert.deepEqual(painted, [0]);
  s.tap('서연 님 결과');
  assert.deepEqual(painted, [0, 1]);
  s.tap('새 질문으로 한 번 더 할게요!');
  assert.equal(s.shell.root.querySelector('h2').textContent, '내 마음 맞히기');
  assert.equal(s.cls('art').length, 1);
});

test('no birthday: frames 148 and 150 are skipped', () => {
  const s = open({ ending: { best: () => null } });
  s.tap('놀이 방법 보기');
  assert.doesNotMatch(s.body(), /궁합이 말한 짝/);
  s.tap('알겠어요');
  s.next();
  receive(s, '지우');
  hide(s, 0);
  answer(s, '서연', 0);
  answer(s, '현우', 1);
  answer(s, '민호', 2);
  receive(s, '지우');
  s.tap('현우');
  s.next();
  s.tap('지우 님의 예상은요?');
  assert.equal(s.heading(), '예상이 빗나갔어요!');
});

test('with the ending on, the partner of 156 stands beside today\'s pair', () => {
  const paints = [], decided = [];
  const s = open({
    count: 3, onDecide: () => decided.push(1),
    ending: { best: () => 2, pairTitle: seat => `title ${seat}`, paint: (_, ...rest) => paints.push(rest) },
  });
  s.next();
  for (let turn = 0; turn < 3; turn++) {
    const main = NAMES[turn];
    receive(s, main);
    hide(s, 0);
    if (main !== '현우') s.next();
    else assert.doesNotMatch(s.body(), /현우 님이/);
    for (const name of NAMES.slice(0, 3).filter(n => n !== main)) {
      answer(s, name, name === '서연' ? 0 : 1);
      if (s.button('맞힐 거예요')) s.tap('맞힐 거예요');
    }
    receive(s, main);
    s.tap(NAMES.slice(0, 3).find(n => n !== main));
    s.next();
    while (!s.cls('tally').length) s.next();
    s.next();
  }
  assert.equal(s.shell.root.querySelector('h2').textContent, 'title 0', 'frame 155 is titled by the shared ending');
  s.next();
  assert.equal(s.cls('duo').length, 1);
  assert.match(s.body(), /궁합과 오늘/);
  assert.match(s.body(), /지우 님과 현우 님/);
  assert.match(s.body(), /지우 님과 서연 님/);
  const [seat, redo, mark] = paints.at(-1);
  assert.equal(seat, 0);
  assert.deepEqual(mark, {
    seats: [2], text: '오늘은 살짝 빗나갔어요.', near: { seats: [1], text: '마음도 맞혔어요!' },
  }, 'the partner was wrong, and today\'s best guesser is marked too');
  redo();
  assert.equal(paints.length, 2);
  s.tap('이어서 할 일을 정할게요');
  assert.equal(decided.length, 1);
});

test('back walks the reveals one by one, scores the turn once and never shows a sent answer', () => {
  const s = open({ ending: { best: () => 3 } });
  s.next();
  receive(s, '지우');
  hide(s, 3);
  s.next();
  receive(s, '서연');
  s.back();
  answer(s, '서연', 3);
  s.back();
  receive(s, '서연');
  assert.equal(s.heading(), '민호 님이 맞힐까요?', 'the sent guess is not asked again');
  s.tap('맞힐 거예요');
  answer(s, '현우', 0);
  s.tap('틀릴 거예요');
  answer(s, '민호', 3);
  receive(s, '지우');
  s.tap('서연');
  s.next();
  const seen = [s.body()];
  s.next();
  seen.push(s.body());
  s.next();
  const last = s.body();
  for (const text of [seen[1], seen[0]]) {
    s.back();
    assert.equal(s.body(), text);
  }
  s.next();
  s.next();
  assert.equal(s.body(), last, 'the same scores');
});

test('a game left by back can be taken up again, but not after starting anew', () => {
  const RESUME = '하던 놀이를 이어서 할게요';
  const s = open();
  s.next();
  receive(s, '지우');
  hide(s, 1);
  s.back();
  assert.match(s.heading(), /우리가 맞을까요\?/);
  s.tap(RESUME);
  receive(s, '서연');
  s.back();
  s.back();
  s.next();
  receive(s, '지우');
  s.back();
  s.back();
  s.tap(RESUME);
  receive(s, '지우');
  assert.ok(s.options().every(o => o.getAttribute('aria-pressed') === 'false'));
});

test('the large face reacts to the screen, never to the hidden answer', () => {
  const moments = answerAt => {
    const s = open({ count: 3 }), seen = [];
    const look = () => seen.push(s.cls('art')[0].className);
    s.next(); look();
    s.next(); look();
    s.options()[answerAt].click(); look();
    s.next(); look();
    s.next(); look();
    return seen;
  };
  assert.deepEqual(moments(0), ['art m-hide', 'art m-peek', 'art m-peek', 'art m-hide', 'art m-hide']);
  for (const n of [1, 2, 3]) assert.deepEqual(moments(n), moments(0));
});

test('close-friend and romance questions only with their flags', () => {
  const names = (flags, extra) => Object.keys(bucketsOf(pack, extra, flags));
  assert.deepEqual(names({}, close), ['inner', 'seen', 'if', 'likes', 'number']);
  assert.ok(names({ v2PlayRomance: true }, close).includes('romance'));
  assert.ok(names({ v2PlayClose: true }, close).includes('close'));
});

test('a shown question goes to the seen list', () => {
  const s = open();
  s.next();
  receive(s, '지우');
  assert.match(s.seen.get('lumi:play:seen:v1'), /guess-my-mind\./);
});

test('plain copy', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Known and kept: "결과" read as the metaphor "결" (also listed one by one in tools/copy-plain.play.json).
  assert.deepEqual(hits.sort(), ['sum.title: metaphor', 'sum.who: metaphor']);
});

test('no words or colours in the code; the style uses known tokens', () => {
  assert.doesNotMatch(read('./mind.js'), /[가-힣]/);
  assert.doesNotMatch(read('../rules/mind.js'), /[가-힣]/);
  const css = read('../../../public/assets/play-mind.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
  const known = read('../../../public/assets/play-tokens.css') + css;
  for (const [, name] of (css + read('./mind.js')).matchAll(/var\((--[\w-]+)\)/g)) assert.ok(known.includes(`${name}:`), name);
});

test('the icons of the rules sheet nudge one after another, as in the mockup', () => {
  const css = read('../../../public/assets/play-mind.css');
  assert.ok(css.includes('.play-root .mind .how svg { flex: none; animation: play-nudge 6s ease-in-out infinite; }'));
  for (const [row, delay] of [[2, '1s'], [3, '2s']]) assert.ok(css.includes(`.how li:nth-child(${row}) svg { animation-delay: ${delay}; }`));
});

test('frame 152: the answer picture is 140px', () => {
  const css = read('../../../public/assets/play-mind.css');
  assert.ok(css.includes('.play-root .mind .m-pic > svg { width: 140px; height: 140px; }'));
});

test('frame 152: the answer picture rocks, whatever grid it was drawn on', () => {
  const css = read('../../../public/assets/play-mind.css');
  assert.ok(css.includes('.play-root .mind .m-pic > svg { width: 140px; height: 140px; animation: play-rockabit 4s ease-in-out infinite; }')
    || css.includes('.play-root .mind .m-pic > svg { animation: play-rockabit 4s ease-in-out infinite; }'));
});

test('frame 152: the first reveal sways, it does not hop', () => {
  assert.doesNotMatch(read('./mind.js'), /m-hop/);
});

test('240px and large text: the score bar gets a line of its own and the last badge stays inside', () => {
  const css = read('../../../public/assets/play-mind.css');
  assert.ok(css.includes('.play-root .mind .tally > span:last-child em { right: 0; }'));
  assert.ok(css.includes('.play-root .mind .box { container-type: inline-size; }'));
  assert.match(css, /@container \(max-width: 14em\) \{\s*\.play-root \.mind \.bars > div \{ grid-template-columns: 34px 1fr auto; \}/);
});

test('frames 147 and 149: the answers of a drawn question carry the same pictures when hiding and guessing', () => {
  const [only, other] = pack.buckets.inner.items;
  const two = { ...pack, buckets: { inner: { ...pack.buckets.inner, items: [only, other] } } };
  const started = seed => {
    const s = open({ count: 2, pack: two, random: () => seed });
    s.tap(label['start.button']);
    s.next();
    return s;
  };
  const s = Array.from({ length: 20 }, (_, i) => started(i / 20)).find(game => game.heading() === only.text);
  assert.ok(s, 'a seed that asks question 1 first');
  const pictures = () => s.options().map(tile => tile.innerHTML);
  const hidden = pictures();
  assert.deepEqual(hidden, answers('inner', 1));
  assert.equal(answers('inner', 3).length, 4, 'the question of frames 147 and 149 has its four pictures');
  hide(s, 0);
  s.next();
  assert.deepEqual(pictures(), hidden);
});

test('a hidden phone covers the answer of the main player and of a guesser', () => {
  const s = open();
  s.next();
  receive(s, '지우');
  s.options()[2].click();
  s.hide();
  receive(s, '지우');
  hide(s, 2);
  receive(s, '서연');
  s.options()[1].click();
  s.hide();
  answer(s, '서연', 1);
});

test('two players, the friend rests: no right or wrong page and no point', () => {
  const s = open({ count: 2 });
  s.next();
  for (const [main, last] of [['지우', false], ['서연', true]]) {
    receive(s, main);
    hide(s, 1);
    s.tap('이번에는 쉴게요');
    assert.equal(s.button('맞혔을 거예요'), undefined);
    assert.match(s.body(), /아무도 못 맞혔어요/);
    assert.doesNotMatch(s.body(), /\+\d/);
    s.tap(last ? '이제 오늘의 짝을 볼게요!' : '다음 주인공은 서연 님!');
  }
  assert.equal(s.heading(), '오늘은 아무도 못 맞혔어요.');
});

test('three players, all guessers rest: no call page and no point', () => {
  const s = open({ count: 3, ending: { best: () => null } });
  s.next();
  for (const [main, next] of [['지우', '서연'], ['서연', '현우'], ['현우', null]]) {
    receive(s, main);
    hide(s, 1);
    for (const name of NAMES.slice(0, 3).filter(other => other !== main)) {
      assert.equal(s.heading(), `${name} 님 차례예요`);
      s.tap('이번에는 쉴게요');
    }
    assert.notEqual(s.heading(), '누가 내 마음을 맞혔을까요?');
    assert.match(s.body(), /아무도 못 맞혔어요/);
    assert.doesNotMatch(s.body(), /\+\d/);
    s.tap(next ? `다음 주인공은 ${next} 님!` : '이제 오늘의 짝을 볼게요!');
  }
  assert.equal(s.heading(), '오늘은 아무도 못 맞혔어요.');
});

test('three players, one rests: the call page is still asked', () => {
  const s = open({ count: 3, ending: { best: () => null } });
  s.next();
  receive(s, '지우');
  hide(s, 1);
  s.tap('이번에는 쉴게요');
  answer(s, '현우', 1);
  receive(s, '지우');
  assert.equal(s.heading(), '누가 내 마음을 맞혔을까요?');
});

test('opted out of spicy content: the close-friend questions are not taken', t => {
  t.after(() => setSpicyOptOut(false));
  let reads = 0;
  const watched = { get buckets() { reads += 1; return close.buckets; } };
  open({ flags: { v2PlayClose: true }, close: watched });
  assert.ok(reads > 0);
  reads = 0;
  setSpicyOptOut(true);
  open({ flags: { v2PlayClose: true }, close: watched });
  assert.equal(reads, 0);
});

test('opted out on the start screen itself: resume does not bring the dealt close game back', t => {
  t.after(() => setSpicyOptOut(false));
  const RESUME = '하던 놀이를 이어서 할게요';
  const s = open({ flags: { v2PlayClose: true }, close });
  s.next();
  receive(s, '지우');
  hide(s, 1);
  s.back();
  setSpicyOptOut(true);
  s.tap(RESUME);
  assert.match(s.heading(), /우리가 맞을까요\?/);
  assert.equal(s.button(RESUME), undefined);
});
