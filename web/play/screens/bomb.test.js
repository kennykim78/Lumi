/* Bomb screens of the group play (job B2): frames 20-24 and 26-29 of the approved mockup.
 * Observes: bomb.js on the real shell and rules against a minimal DOM stand-in with mocked timers,
 * the `ui` words of content/ko/_play/bomb.json, and the text of play-bomb.css.
 * Does not observe: real layout, real sound or vibration, or the wiring (job W). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountShell } from '../shell.js';
import { openBomb, countWord, PACE } from './bomb.js';
import { inspect, loadBaseline } from '../../../tools/copy-plain.mjs';
import { setSpicyOptOut } from '../../settingsStore.js';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const pack = JSON.parse(read('../../../content/ko/_play/bomb.json'));
const penaltyPack = JSON.parse(read('../../../content/ko/_play/penalty.json'));

class Node {
  constructor(tag, doc) { this.tagName = tag; this.doc = doc; this.children = []; this.attrs = {}; this.listeners = {}; this.className = ''; this.textContent = ''; this.innerHTML = ''; this.disabled = false; this.parentNode = null; }
  appendChild(child) { child.parentNode = this; this.children.push(child); return child; }
  replaceChildren(...next) { this.children = []; next.forEach(n => this.appendChild(n)); }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return this.attrs[name] ?? null; }
  addEventListener(type, fn) { this.listeners[type] = fn; }
  click() { if (!this.disabled) this.listeners.click?.(); }
  focus() { this.doc.focused = this; }
  remove() { const p = this.parentNode; if (p) p.children = p.children.filter(c => c !== this); }
  all(fn) { return [...(fn(this) ? [this] : []), ...this.children.flatMap(c => c.all(fn))]; }
  querySelector(selector) { return this.all(n => n !== this && n.tagName === selector)[0] ?? null; }
}
function fakeDoc() {
  const doc = {};
  doc.listeners = new Map();
  doc.addEventListener = (type, fn) => doc.listeners.set(fn, type);
  doc.removeEventListener = (_, fn) => doc.listeners.delete(fn);
  doc.fire = type => [...doc.listeners].forEach(([fn, on]) => { if (on === type) fn(); });
  doc.createElement = tag => new Node(tag, doc);
  doc.createElementNS = (_, tag) => new Node(tag, doc);
  return doc;
}
const memory = () => { const map = new Map(); return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }; };

const NAMES = ['지우', '서연', '현우', '민호'];
// endMs = 60000 + floor(r * 60001)
const END = 90000;
const R_END = (END - 60000 + 0.5) / 60001;

function open(t, { count = 4, ...options } = {}) {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  let clock = 1000;
  const doc = fakeDoc(), host = doc.createElement('div'), exits = [], backs = [], log = [];
  const shell = mountShell({ host, doc, backLabel: '뒤로 가기', onExit: () => exits.push(1) });
  const effects = { tick: phase => log.push(`tick:${phase}`), bang: () => log.push('bang'), stop: () => log.push('stop'), setMuted: m => log.push(`muted:${m}`) };
  const game = openBomb({
    shell, doc, pack, penaltyPack, players: NAMES.slice(0, count).map(name => ({ name })),
    random: () => R_END, now: () => clock, effects, storage: memory(), seed: 7,
    onBack: () => backs.push(1),
    /* The times of the drawing's demo, so the walks below can name the second. */
    pace: { fastAt: [6000, 6000], fastFor: [4000, 4000], againFor: [6000, 6000] }, ...options,
  });
  const root = () => shell.root;
  const cls = name => root().all(n => n.className.split(' ').includes(name));
  const text = node => node.all(() => true).map(n => n.textContent).filter(Boolean).join('|');
  const buttons = () => root().all(n => n.tagName === 'button');
  const button = label => buttons().find(b => text(b).split('|').includes(label));
  const tap = label => { const b = button(label); assert.ok(b, `button ${label}`); b.click(); };
  /** Moves the clock and the timers together. */
  const pass = ms => { for (let left = ms; left > 0; left -= 100) { clock += Math.min(100, left); t.mock.timers.tick(Math.min(100, left)); } };
  return {
    game, shell, doc, exits, backs, log, cls, text, button, tap, pass, buttons,
    heading: () => root().querySelector('h3')?.textContent,
    title: () => root().querySelector('h2').textContent,
    back: () => cls('back')[0].click(),
    phase: () => root().className.split(' ').find(c => c.startsWith('pc-')),
    word: () => text(cls('word')[0]),
    names: () => cls('name').map(n => text(n)),
    bangs: () => log.filter(x => x === 'bang').length,
    dom: () => root().all(() => true).map(n => [n.className, n.textContent, n.innerHTML, ...Object.values(n.attrs)].join(' ')).join('\n'),
  };
}
const begin = s => s.tap('지우 님부터 시작!');

test('frame 20: title, starter, sound switch, no close-friend row without its flag', t => {
  const s = open(t);
  assert.equal(s.title(), '내마음 폭탄');
  assert.equal(s.heading(), '터지기 전에 넘기세요!');
  assert.equal(s.cls('spicy').length, 0);
  s.tap('소리와 떨림 끄기');
  assert.ok(s.log.includes('muted:true'));
  assert.ok(s.button('소리와 떨림 켜기'));
  s.back();
  assert.equal(s.backs.length, 1);
});

/** Stands in for WebAudio: a new context is suspended, as on iOS. */
function fakeAudio(t) {
  const made = [];
  class Context {
    constructor() { this.state = 'suspended'; this.currentTime = 0; this.resumes = 0; this.tones = 0; made.push(this); }
    resume() { this.resumes++; this.state = 'running'; return Promise.resolve(); }
    close() { this.state = 'closed'; return Promise.resolve(); }
    createOscillator() { return { frequency: {}, connect() {}, start: () => { this.tones++; }, stop() {} }; }
    createGain() { return { gain: {}, connect() {} }; }
  }
  const before = globalThis.AudioContext;
  globalThis.AudioContext = Context;
  t.after(() => { globalThis.AudioContext = before; });
  return made;
}

test('sound: the context is made and resumed inside the taps, and closed on exit', t => {
  const made = fakeAudio(t);
  const s = open(t, { effects: undefined });
  assert.equal(made.length, 0);
  begin(s);
  assert.deepEqual([made.length, made[0].state, made[0].resumes], [1, 'running', 1]);
  s.pass(1000);
  assert.ok(made[0].tones > 0);
  made[0].state = 'interrupted';
  s.tap('서연');
  assert.deepEqual([made.length, made[0].resumes], [1, 2]);
  s.shell.exit();
  assert.equal(made[0].state, 'closed');
});

test('sound off: no context at all', t => {
  const made = fakeAudio(t);
  const s = open(t, { effects: undefined });
  s.tap('소리와 떨림 끄기');
  begin(s);
  s.pass(END);
  assert.equal(made.length, 0);
});

test('sound switched on after a muted start is ready as soon as the round is taken up again', t => {
  const made = fakeAudio(t);
  const s = open(t, { effects: undefined, muted: true, parts: JSON.parse(read('../../../content/ko/_play/parts.json')) });
  begin(s);
  s.back();
  s.tap('소리와 떨림 켜기');
  assert.deepEqual([made.length, made[0]?.state], [1, 'running']);
  made[0].state = 'interrupted';
  s.tap('하던 놀이를 이어서 할게요');
  assert.deepEqual([made.length, made[0].state], [1, 'running']);
});

test('frame 20: the close-friend switch with the flag and its pack', t => {
  const closePack = JSON.parse(read('../../../content/ko/_play/bomb.close.json'));
  const s = open(t, { flags: { v2PlayClose: true }, closePack });
  const toggle = s.shell.root.all(n => n.attrs.role === 'switch')[0];
  assert.equal(toggle.getAttribute('aria-checked'), 'false');
  toggle.click();
  assert.equal(toggle.getAttribute('aria-checked'), 'true');
});

test('frames 21-24: holder, question, the others, and the three paces of the demo script', t => {
  assert.deepEqual(PACE, { fastAt: [4000, 9000], fastFor: [3000, 6000], againFor: [4000, 9000] });
  const s = open(t);
  begin(s);
  assert.equal(s.cls('tag--who')[0].getAttribute('aria-label'), '지우 님이 들고 있어요');
  assert.deepEqual(s.names(), ['서연', '현우', '민호']);
  assert.equal(s.cls('ask')[0].textContent, '누구에게 넘길까요?');
  const question = s.heading();
  assert.ok(Object.values(pack.buckets).some(b => b.items.some(i => i.text.replace(/\.$/, '') === question)));
  assert.ok(!question.endsWith('.'));
  assert.equal(s.phase(), 'pc-slow');
  assert.equal(s.word(), '째깍… 째깍…');
  s.pass(6000);
  assert.equal(s.phase(), 'pc-fast');
  assert.equal(s.word(), '째깍|째깍|째깍|째깍!');
  s.pass(4000);
  assert.equal(s.phase(), 'pc-again');
  assert.equal(s.word(), '어라, 다시 느려졌어요');
  s.pass(6000);
  assert.equal(s.phase(), 'pc-slow');
  s.tap('다른 질문으로 바꿀게요');
  assert.notEqual(s.heading(), question);
  assert.equal(s.cls('tag--who')[0].getAttribute('aria-label'), '지우 님이 들고 있어요');
  s.tap('현우');
  assert.equal(s.cls('tag--who')[0].getAttribute('aria-label'), '현우 님이 들고 있어요');
  assert.deepEqual(s.names(), ['지우', '서연', '민호']);
  assert.equal(s.phase(), 'pc-slow');
});

test('the remaining time is never in the DOM', t => {
  const s = open(t);
  begin(s);
  for (let elapsed = 0; elapsed < END - 1000; elapsed += 1000) {
    const dom = s.dom().replace(/<svg[\s\S]*?<\/svg>/g, '');
    const left = END - elapsed;
    for (const secret of [String(END), String(left), `${Math.ceil(left / 1000)}초`]) assert.ok(!dom.includes(secret), secret);
    assert.ok(!/[0-9]+\s*(초|:[0-9])/.test(dom), 'no clock on screen');
    s.pass(1000);
  }
});

test('the bomb goes off once, on the holder, and every timer ends with it', t => {
  const s = open(t);
  begin(s);
  s.tap('서연');
  s.pass(END - 100);
  assert.equal(s.bangs(), 0);
  s.pass(100);
  assert.equal(s.bangs(), 1);
  assert.equal(s.heading(), '펑! 서연 님, 걸렸어요');
  const ticks = s.log.filter(x => x.startsWith('tick')).length;
  s.pass(60000);
  assert.equal(s.bangs(), 1);
  assert.equal(s.log.filter(x => x.startsWith('tick')).length, ticks);
});

test('a tap after the end time does not pass the bomb', t => {
  const s = open(t);
  begin(s);
  let clockOnly = END + 5;
  const stale = s.button('서연');
  s.shell.current.stop();
  s.pass(clockOnly);
  stale.click();
  assert.equal(s.heading(), '펑! 지우 님, 걸렸어요');
  stale.click();
  assert.equal(s.bangs(), 1);
});

test('back during the fuse leaves no timer and no bang', t => {
  const s = open(t);
  begin(s);
  s.pass(2000);
  s.back();
  assert.equal(s.heading(), '터지기 전에 넘기세요!');
  assert.equal(s.phase(), undefined);
  const logged = s.log.length;
  s.pass(200000);
  assert.equal(s.log.length, logged);
  assert.equal(s.heading(), '터지기 전에 넘기세요!');
  begin(s);
  s.shell.dispose();
  s.pass(200000);
  assert.equal(s.bangs(), 0);
});

const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));
const see = (s, state) => { s.doc.visibilityState = state; s.doc.fire('visibilitychange'); };

test('the fuse stands still while the phone is hidden', t => {
  const s = open(t);
  begin(s);
  s.pass(2000);
  see(s, 'hidden');
  const logged = s.log.length;
  s.pass(200000);
  assert.equal(s.bangs(), 0);
  assert.equal(s.log.length, logged, 'no tick while hidden');
  see(s, 'visible');
  s.tap('서연');
  s.pass(END - 2100);
  assert.equal(s.bangs(), 0);
  s.pass(100);
  assert.equal(s.bangs(), 1);
});

test('a fuse lit on a hidden phone waits until it is seen', t => {
  const s = open(t);
  s.doc.visibilityState = 'hidden';
  begin(s);
  s.pass(200000);
  assert.equal(s.bangs(), 0);
  see(s, 'visible');
  s.pass(END);
  assert.equal(s.bangs(), 1);
});

test('back pauses the round and it is taken up again where it was', t => {
  const s = open(t, { parts });
  const again = '하던 놀이를 이어서 할게요';
  assert.equal(s.button(again), undefined);
  begin(s);
  s.tap('현우');
  s.pass(2000);
  const question = s.heading();
  s.back();
  s.pass(200000);
  see(s, 'hidden');
  see(s, 'visible');
  assert.equal(s.bangs(), 0);
  s.tap(again);
  assert.equal(s.heading(), question);
  assert.equal(s.cls('tag--who')[0].getAttribute('aria-label'), '현우 님이 들고 있어요');
  s.pass(END - 2100);
  assert.equal(s.bangs(), 0);
  s.pass(100);
  assert.equal(s.bangs(), 1);
});

test('a new fuse after back starts from zero', t => {
  const s = open(t, { parts });
  begin(s);
  s.pass(50000);
  s.back();
  begin(s);
  s.pass(END - 100);
  assert.equal(s.bangs(), 0);
  s.pass(100);
  assert.equal(s.bangs(), 1);
});

test('dispose during the fuse stays silent and leaves no page listener', t => {
  const s = open(t);
  begin(s);
  s.shell.dispose();
  see(s, 'hidden');
  see(s, 'visible');
  s.pass(200000);
  assert.equal(s.bangs(), 0);
  assert.equal(s.doc.listeners.size, 0);
});

function explode(t, options, passes = ['서연', '지우', '서연', '지우', '현우', '지우', '민호', '지우', '민호', '지우', '민호', '지우']) {
  const s = open(t, options);
  begin(s);
  for (const name of passes) s.tap(name);
  s.pass(END);
  return s;
}

test('frame 26: counted in words, one penalty draw, then the results', t => {
  const s = explode(t);
  assert.equal(s.heading(), '펑! 지우 님, 걸렸어요');
  assert.ok(s.text(s.shell.root).includes('열두 번 만에 터졌어요.'));
  assert.ok(s.button('벌칙 없이 결과를 볼게요'));
  s.tap('지우 님 벌칙을 뽑을게요!');
  assert.equal(s.doc.focused.className, 'say', 'focus moves to the drawn penalty');
  assert.equal(s.doc.focused.attrs.tabindex, '-1');
  const drawn = s.cls('say')[0].textContent;
  const allowed = ['body', 'act', 'sound', 'each-other', 'until-next', 'draw', 'talk'];
  assert.ok(allowed.some(k => penaltyPack.buckets[k].items.some(i => i.text === drawn)));
  assert.equal(s.button('지우 님 벌칙을 뽑을게요!'), undefined);
  assert.equal(s.bangs(), 1);
  s.tap('결과를 볼게요');
  assert.equal(s.title(), '폭탄이 지나간 길');
});

test('frames 27-28: the path of the bomb, then the loser and who got it most', t => {
  const s = explode(t);
  s.tap('벌칙 없이 결과를 볼게요');
  assert.equal(s.heading(), '지우 님과 민호 님이\n여섯 번이나 주고받았어요');
  const flows = s.cls('flow').map(f => s.text(f));
  assert.equal(flows.length, 3);
  assert.equal(flows[0], '3번');
  s.tap('내 궁합을 볼게요');
  assert.equal(s.title(), '지우 님의 궁합');
  assert.equal(s.heading(), '떠넘겨도 잘 맞는 사이예요');
  assert.ok(s.text(s.shell.root).includes('민호 님에게 세 번 넘겼어요.'));
  assert.equal(s.cls('dots').length, 0, 'no dots without the shared cards');
  s.tap('다음 장을 볼게요');
  assert.equal(s.title(), '한눈에 보는 결과');
});

test('frame 28: the shared ending plugs in after it', t => {
  const seen = [];
  const s = explode(t, { ending: { cards: 5, pairLine: () => '함께면 든든해요', onNext: (loser, done) => { seen.push(loser); done(); }, paint: (_, who) => seen.push(who) } });
  s.tap('벌칙 없이 결과를 볼게요');
  s.tap('내 궁합을 볼게요');
  assert.equal(s.heading(), '함께면 든든해요');
  assert.equal(s.cls('dots')[0].children.length, 5);
  assert.equal(s.cls('dots')[0].getAttribute('aria-label'), '5장 가운데 1번째');
  s.tap('다음 장을 볼게요');
  assert.deepEqual(seen, [0, 0]);
});

test('frame 29: one record per person, replay and another game', t => {
  let other = 0;
  const s = explode(t, { onOtherGame: () => other++ });
  s.tap('벌칙 없이 결과를 볼게요');
  s.tap('내 궁합을 볼게요');
  s.tap('다음 장을 볼게요');
  const all = () => s.text(s.shell.root);
  assert.equal(s.heading(), '지우 님, 펑!');
  assert.deepEqual(s.cls('stats')[0].children.map(c => s.text(c)), ['12번|모두 넘긴 횟수', '6번|내가 넘겼어요', '6번|내가 받았어요']);
  assert.deepEqual(s.cls('bars')[0].children.map(c => s.text(c)), ['민호|3번', '서연|2번', '현우|1번']);
  assert.ok(all().includes('지우 님과 민호 님'));
  assert.ok(all().includes('서로 세 번씩 넘겼어요'));
  s.cls('whos')[0].children[2].click();
  assert.equal(s.heading(), '현우 님, 살았어요!');
  assert.equal(s.cls('whos')[0].children[2].getAttribute('aria-pressed'), 'true');
  s.tap('다른 놀이를 고를게요');
  assert.equal(other, 1);
  s.tap('폭탄을 한 번 더 돌릴게요!');
  assert.equal(s.heading(), '터지기 전에 넘기세요!');
});

test("frame 29: the second button goes to the game list", t => {
  let listed = 0;
  const s = explode(t, { onOtherGame: () => listed++ });
  s.tap('벌칙 없이 결과를 볼게요');
  s.tap('내 궁합을 볼게요');
  s.tap('다음 장을 볼게요');
  assert.ok(!s.text(s.shell.root).includes('이어서 할 일을 정할게요'));
  s.tap('다른 놀이를 고를게요');
  assert.equal(listed, 1);
});

test('nothing passed: no made-up partner, the path card goes straight to the results', t => {
  const s = explode(t, { count: 2 }, []);
  assert.ok(s.text(s.shell.root).includes('한 번도 안 넘기고 터졌어요.'));
  s.tap('벌칙 없이 결과를 볼게요');
  s.tap('내 궁합을 볼게요');
  assert.equal(s.title(), '한눈에 보는 결과');
});

test('counts in words', () => {
  const words = pack.ui.label;
  const t = key => words[key];
  assert.deepEqual([1, 2, 3, 6, 10, 12, 20, 21, 47].map(n => countWord(t, n)), ['한', '두', '세', '여섯', '열', '열두', '스무', '스물한', '마흔일곱']);
  assert.equal(countWord(t, 100), '100');
});

test('the words pass the copy rules; no words in the module; styles use tokens only', () => {
  const { lexicon } = loadBaseline();
  const hits = ['label', 'sentence'].flatMap(kind => Object.entries(pack.ui[kind])
    .flatMap(([key, value]) => inspect(value, kind, lexicon).map(hit => `${key}: ${hit.rule}`)));
  // Mockup wording the gate reports; to be registered as caps in tools/copy-plain.play.json, nothing else may hit.
  assert.deepEqual(hits, ['sum.title: metaphor', 'sum.who: metaphor', 'boom.head: ending', 'path.head: ending', 'match.head: metaphor', 'sum.out: ending']);
  assert.doesNotMatch(read('./bomb.js'), /[가-힣]/);
  const css = read('../../../public/assets/play-bomb.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b|rgb\(|hsl\(/);
  const known = read('../../../public/assets/play-tokens.css') + css;
  for (const [, name] of css.matchAll(/var\((--[\w-]+)/g)) {
    assert.ok(known.includes(`${name}:`), name);
  }
});

test('frames 27 and 28: the arrow slides as drawn (-2px to 5px), not with the glance of the eyes', () => {
  const css = read('../../../public/assets/play-bomb.css');
  assert.match(css, /\.play-root \.slide \{[^}]*animation: play-bomb-slide 1\.3s ease-in-out infinite;/);
  assert.ok(css.includes('@keyframes play-bomb-slide { 0%, 100% { transform: translateX(-2px); } 50% { transform: translateX(5px); } }'));
});

test('long nicknames: the header tag and the bars wrap, narrow phones get fewer columns', t => {
  const s = open(t, { count: 4 });
  begin(s);
  assert.equal(s.cls('bm-who').length, 1);
  const css = read('../../../public/assets/play-bomb.css');
  assert.match(css, /\.bm-who \{[^}]*min-width: 0;[^}]*max-width: 60%/);
  assert.match(css, /\.bm-who > span:last-child \{[^}]*white-space: normal;[^}]*overflow-wrap: anywhere/);
  assert.match(css, /\.bm-bars b \{[^}]*white-space: normal;[^}]*overflow-wrap: anywhere/);
  const narrow = css.slice(css.indexOf('@media (max-width: 300px)'));
  assert.match(narrow, /\.names\.bm-names \{ grid-template-columns: 1fr 1fr; \}/);
  assert.match(narrow, /\.rows\.bm-rows li \{ grid-template-columns: 1fr auto; \}/);
});

test('back after the bang keeps the result; the bang and the penalty are not repeated', t => {
  const again = '하던 놀이를 이어서 할게요';
  const s = explode(t, { parts });
  s.tap('지우 님 벌칙을 뽑을게요!');
  const drawn = s.cls('say')[0].textContent;
  s.back();
  s.tap(again);
  assert.equal(s.heading(), '펑! 지우 님, 걸렸어요');
  assert.equal(s.cls('say')[0].textContent, drawn);
  assert.equal(s.button('지우 님 벌칙을 뽑을게요!'), undefined);
  assert.equal(s.bangs(), 1);
  s.tap('결과를 볼게요');
  const path = s.heading();
  s.back();
  s.tap(again);
  assert.equal(s.heading(), path);
  s.tap('내 궁합을 볼게요');
  s.back();
  assert.equal(s.heading(), path);
  s.tap('내 궁합을 볼게요');
  s.tap('다음 장을 볼게요');
  s.back();
  assert.equal(s.title(), '지우 님의 궁합');
  s.tap('다음 장을 볼게요');
  s.tap('폭탄을 한 번 더 돌릴게요!');
  assert.equal(s.button(again), undefined, 'a finished round is not offered again');
  begin(s);
  s.back();
  s.tap(again);
  assert.equal(s.cls('tag--who')[0].getAttribute('aria-label'), '지우 님이 들고 있어요');
});

test('back from the results without a pass goes to the path', t => {
  const s = explode(t, { count: 2 }, []);
  s.tap('벌칙 없이 결과를 볼게요');
  const path = s.heading();
  s.tap('내 궁합을 볼게요');
  s.back();
  assert.equal(s.heading(), path);
});

test('opened with the sound off: it stays off, and a change is reported', t => {
  const told = [];
  const s = open(t, { muted: true, onMute: value => told.push(value) });
  assert.deepEqual(s.log, ['muted:true']);
  s.tap('소리와 떨림 켜기');
  assert.deepEqual(told, [false]);
});

test('the close-friend switch changed after Back: the paused question is not offered again', t => {
  const closePack = JSON.parse(read('../../../content/ko/_play/bomb.close.json'));
  const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));
  const s = open(t, { flags: { v2PlayClose: true }, closePack, close: true, parts });
  const toggle = () => s.shell.root.all(n => n.attrs.role === 'switch')[0];
  begin(s);
  s.back();
  assert.ok(s.button('하던 놀이를 이어서 할게요'));
  toggle().click();
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
  // Opened again from the list: the same game, with the switch still off and still no offer.
  assert.equal(s.game.reopen(), true);
  assert.equal(toggle().getAttribute('aria-checked'), 'false');
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});

test('opted out of spicy content: no close-friend switch and no close question', t => {
  setSpicyOptOut(true);
  t.after(() => setSpicyOptOut(false));
  const closePack = JSON.parse(read('../../../content/ko/_play/bomb.close.json'));
  const close = new Set(Object.values(closePack.buckets).flatMap(b => b.items.map(i => i.text.replace(/\.$/, ''))));
  const s = open(t, { flags: { v2PlayClose: true }, closePack, close: true });
  assert.equal(s.cls('spicy').length, 0);
  begin(s);
  for (let i = 0; i < 80; i += 1) {
    assert.ok(!close.has(s.heading()), s.heading());
    s.tap('다른 질문으로 바꿀게요');
  }
});

test('opted out while a game with the switch on is paused: its question is not offered again', t => {
  t.after(() => setSpicyOptOut(false));
  const closePack = JSON.parse(read('../../../content/ko/_play/bomb.close.json'));
  const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));
  const s = open(t, { flags: { v2PlayClose: true }, closePack, close: true, parts });
  begin(s);
  s.back();
  assert.ok(s.button('하던 놀이를 이어서 할게요'));
  setSpicyOptOut(true);
  assert.equal(s.game.reopen(), true);
  assert.equal(s.cls('spicy').length, 0);
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});

test('opted out on the start screen itself: resume does not bring the close question back', t => {
  t.after(() => setSpicyOptOut(false));
  const closePack = JSON.parse(read('../../../content/ko/_play/bomb.close.json'));
  const parts = JSON.parse(read('../../../content/ko/_play/parts.json'));
  const s = open(t, { flags: { v2PlayClose: true }, closePack, close: true, parts });
  begin(s);
  s.back();
  setSpicyOptOut(true);
  s.tap('하던 놀이를 이어서 할게요');
  assert.ok(s.button('지우 님부터 시작!'), 'still the start screen');
  assert.equal(s.cls('spicy').length, 0);
  assert.equal(s.button('하던 놀이를 이어서 할게요'), undefined);
});
