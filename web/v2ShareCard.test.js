/**
 * `web/v2ShareCard.js` 잠금 — 판정 `0352 §10-5 D4-2` · `§10-3 ②③`.
 *
 *   K1 ★기하 상수 = 판 — 재임포트된 판(`_comp-import/incoming/RC24-L-share.dc.html`)의 `data-card` 넷에서 인라인 스타일을
 *      읽어 `CARD` 와 하나씩 댄다(기대값을 이 파일에 베끼지 않는다 · 코드는 디자인을 만들지 않는다 · 비교 칸 수 절대수 출력).
 *   K2 ★물들임 시작색 파서 — 토큰 `--v2-surface-tint` 의 첫 정지 = 판 16c 물들임 시작색 · 읽은 정지 수 출력 ·
 *      꼴 밖 글자(단색 · var · radial · 방향 다름 · 위치 없음 · 반투명 시작 · 괄호 · 정지 1)는 전부 던진다.
 *   K3 궁합 물들임 = `--v2-compat-tint` = 판 16d 시작색(단색 변수 · 파서 안 탐).
 *   K4 ★문장 19 전수 — 오늘 `{final}` 14 · 궁합 `{story}` 5 · 전부 58 자 이하(최장 = 판 3 줄 실측 · 넘으면 빨강 → 감독).
 *      ⚠️실제 줄 수는 노드에 캔버스가 없어 여기서 못 잰다 → D4-5 브라우저 판(`_workspace/0352/D4/`).
 *   K5 4 줄 상한 — 5 줄이 되는 문장은 던진다 · 4 줄은 선다(가짜 measureText · 글자 크기 줄이기 0).
 *   K6 그린 글자 = 라벨 · 문장 줄 · 날짜 · CTA · 워드마크(ye · na) 뿐 · 색 = 변수 이름에서 온 값 · 날짜 '' 면 날짜 줄 0.
 *   K7 변수가 비면 던진다(hex 발명 0) · 모르는 kind 던진다.
 *   K8 날짜 — Intl 연월일 ko = 판 16c 날짜 글자 · 형식 밖 · 잘못된 태그 → ''.
 *   K9 JS hex 0(이 모듈 · qa-gate inline-hex 는 CSS 만 본다 — 그래서 여기서 문다) · `drawWordmark` 는 capture.js 의 export 를 쓴다.
 *
 * ⚠️★이 잠금이 안 보는 것: 실제 픽셀 · 글꼴 래스터 · 실제 줄 수(D4-5) · 버튼 경로(D4-3 시험) · vi 문장(vi `_v2` 팩 없음).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  CARD, parseTintStart, readCardColors, shareDateLabel, layoutV2ShareCard, renderV2ShareCard, wrapKeepAll,
} from './v2ShareCard.js';
import { todayShareSentence } from './v2Share.js';
import * as capture from './capture.js';
import { FINAL_BY_AGREE_BAND } from './v2StepKeys.js';
import { STORY_BY_BAND } from './v2CoupleKeys.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const BOARD_PATH = join(ROOT, '_comp-import/incoming/RC24-L-share.dc.html');
const BOARD = readFileSync(BOARD_PATH, 'utf8');
const TOKENS_V2 = readFileSync(join(ROOT, 'public/assets/tokens-v2.css'), 'utf8');

/** 인라인 스타일 글자 → 표. 칸이 `이름:값` 꼴이 아니면 던진다. */
function styleMap(s) {
  const out = {};
  for (const decl of s.split(';').map((d) => d.trim()).filter(Boolean)) {
    const i = decl.indexOf(':');
    if (i < 1) throw new Error(`style decl without colon: ${decl}`);
    out[decl.slice(0, i).trim()] = decl.slice(i + 1).trim();
  }
  return out;
}
const px = (v) => {
  const m = /^(-?[0-9.]+)px$/.exec(v);
  if (!m) throw new Error(`not px: ${v}`);
  return Number(m[1]);
};
const em = (v) => {
  const m = /^(-?[0-9]*\.?[0-9]+)em$/.exec(v);
  if (!m) throw new Error(`not em: ${v}`);
  return Number(m[1]);
};
const need = (map, key, where) => {
  if (!(key in map)) throw new Error(`${where}: no '${key}'`);
  return map[key];
};

/**
 * 판에서 카드 하나의 기하를 읽는다 — 카드 열린 태그부터 다음 카드(또는 끝)까지의 조각.
 * ★모르면 터진다: 역할 하나라도 못 찾으면 던진다.
 */
function cardsFromBoard(html) {
  const starts = [...html.matchAll(/<div data-card="(today|couple)" style="([^"]*)">/g)];
  if (!starts.length) throw new Error('board: no data-card');
  return starts.map((m, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].index : html.length;
    const chunk = html.slice(m.index, end);
    const role = (r) => {
      const hit = [...chunk.matchAll(new RegExp(`data-role="${r}" style="([^"]*)"`, 'g'))];
      if (hit.length !== 1) throw new Error(`board card ${i}: role ${r} x${hit.length}`);
      return styleMap(hit[0][1]);
    };
    const divs = [...chunk.matchAll(/<div style="([^"]*)">/g)].map((x) => styleMap(x[1]));
    const column = divs.filter((d) => d.flex === '1');
    const footer = divs.filter((d) => d.gap && d['align-items'] === 'center' && d.flex !== '1');
    if (column.length !== 1) throw new Error(`board card ${i}: column x${column.length}`);
    if (footer.length !== 1) throw new Error(`board card ${i}: footer x${footer.length}`);
    return {
      kind: m[1], card: styleMap(m[2]), column: column[0], footer: footer[0],
      quote: role('quote'), label: role('label'), sentence: role('sentence'), date: role('date'),
      cta: role('cta'), wordmark: role('wordmark'),
    };
  });
}

function geometryOf(c) {
  const pad = need(c.card, 'padding', 'card').split(/\s+/).map(px);
  if (pad.length !== 3) throw new Error(`card padding arity ${pad.length}`);
  const tint = /rgba\([^()]*\)\s+([0-9]+)px\)/.exec(need(c.card, 'background', 'card'));
  if (!tint) throw new Error('card background: no tint length');
  const qpad = need(c.quote, 'padding', 'quote').split(/\s+/).map(px);
  if (qpad.length !== 2) throw new Error(`quote padding arity ${qpad.length}`);
  return {
    width: px(need(c.card, 'width', 'card')),
    height: px(need(c.card, 'height', 'card')),
    padTop: pad[0], padSide: pad[1], padBottom: pad[2],
    tintLength: Number(tint[1]),
    columnGap: px(need(c.column, 'gap', 'column')),
    quoteBorder: px(need(c.quote, 'border', 'quote').split(/\s+/)[0]),
    quoteRadius: px(need(c.quote, 'border-radius', 'quote')),
    quotePadY: qpad[0], quotePadX: qpad[1],
    quoteGap: px(need(c.quote, 'gap', 'quote')),
    labelSize: px(need(c.label, 'font-size', 'label')),
    labelWeight: Number(need(c.label, 'font-weight', 'label')),
    labelTracking: em(need(c.label, 'letter-spacing', 'label')),
    sentenceSize: px(need(c.sentence, 'font-size', 'sentence')),
    sentenceWeight: Number(need(c.sentence, 'font-weight', 'sentence')),
    sentenceLineHeight: Number(need(c.sentence, 'line-height', 'sentence')),
    sentenceTracking: em(need(c.sentence, 'letter-spacing', 'sentence')),
    dateSize: px(need(c.date, 'font-size', 'date')),
    dateWeight: Number(need(c.date, 'font-weight', 'date')),
    dateTracking: em(need(c.date, 'letter-spacing', 'date')),
    footerGap: px(need(c.footer, 'gap', 'footer')),
    ctaSize: px(need(c.cta, 'font-size', 'cta')),
    ctaWeight: Number(need(c.cta, 'font-weight', 'cta')),
    wordmarkSize: px(need(c.wordmark, 'font-size', 'wordmark')),
    wordmarkWeight: Number(need(c.wordmark, 'font-weight', 'wordmark')),
    wordmarkLineHeight: Number(need(c.wordmark, 'line-height', 'wordmark')),
  };
}

test('K1 기하 상수 = 판 data-card 넷(칸마다 · 절대수)', (t) => {
  const cards = cardsFromBoard(BOARD);
  assert.equal(cards.length, 4, `판 카드 수 ${cards.length}`);
  assert.deepEqual(cards.map((c) => c.kind), ['today', 'today', 'couple', 'couple']);
  let compared = 0;
  const mismatch = [];
  for (const [i, c] of cards.entries()) {
    const g = geometryOf(c);
    for (const [k, v] of Object.entries(g)) {
      compared += 1;
      if (CARD[k] !== v) mismatch.push(`card${i}.${k}: board ${v} ≠ CARD ${CARD[k]}`);
    }
  }
  const fromBoard = Object.keys(geometryOf(cards[0]));
  const constOnly = Object.keys(CARD).filter((k) => !fromBoard.includes(k));
  t.diagnostic(`[K1] 판 카드 4 · 비교 칸 ${compared} = ${fromBoard.length} × 4 · 어긋남 ${mismatch.length} · 판에서 안 온 상수 ${constOnly.length}(${constOnly.join(' · ')})`);
  assert.deepEqual(mismatch, []);
  assert.deepEqual(constOnly, ['sentenceMaxLines']);   // 판 주석 「줄 수 상한 4 줄」 — 인라인 스타일 칸이 아니다
  assert.match(BOARD, /줄 수 상한 4 줄/);
  assert.equal(CARD.sentenceMaxLines, 4);
});

const tokenValue = (name) => {
  const m = new RegExp(`^\\s*${name}:\\s*([^;]*);`, 'm').exec(TOKENS_V2);
  if (!m) throw new Error(`token ${name} not found`);
  return m[1].trim();
};
const boardTintStart = (kind) => {
  const c = cardsFromBoard(BOARD).find((x) => x.kind === kind);
  const m = /^linear-gradient\(([^,]+),/.exec(c.card.background);
  if (!m) throw new Error(`board ${kind} background form`);
  return m[1].trim();
};

test('K2 물들임 시작색 파서 — 토큰 첫 정지 = 판 16c 시작색 · 꼴 밖은 전부 던진다', (t) => {
  const r = parseTintStart(tokenValue('--v2-surface-tint'));
  const want = boardTintStart('today');
  t.diagnostic(`[K2] 토큰 정지 ${r.stops}개 읽음 · 시작색 ${r.start} · 판 ${want}`);
  assert.equal(r.stops, 2);
  assert.equal(r.start.toLowerCase(), want.toLowerCase());
  assert.deepEqual(parseTintStart('  linear-gradient(180deg,   rgb(1, 2, 3) 0px , rgba(1,2,3,0) 40%) '), { start: 'rgb(1, 2, 3)', stops: 2 });
  const bad = [
    'rgb(1,2,3)',
    'var(--x)',
    'radial-gradient(180deg, rgb(1,2,3) 0, rgba(1,2,3,0) 200px)',
    'linear-gradient(to bottom, rgb(1,2,3) 0, rgba(1,2,3,0) 200px)',
    'linear-gradient(180deg, rgb(1,2,3), rgba(1,2,3,0) 200px)',
    'linear-gradient(180deg, rgba(1,2,3,0.5) 0, rgba(1,2,3,0) 200px)',
    'linear-gradient(180deg, rgb(1,2,3) 10px, rgba(1,2,3,0) 200px)',
    'linear-gradient(180deg, rgb(1,2,3) 0)',
    'linear-gradient(180deg, rgb(1,2,3 0, rgba(1,2,3,0) 200px)',
    'linear-gradient(180deg, hsl(1,2%,3%) 0, rgba(1,2,3,0) 200px)',
    'linear-gradient(180deg, rgb(1,2,3) 0, rgba(1,2,3,0) far)',
    '',
    42,
  ];
  let thrown = 0;
  for (const b of bad) { assert.throws(() => parseTintStart(b), Error, `조용히 지나감: ${String(b)}`); thrown += 1; }
  t.diagnostic(`[K2] 꼴 밖 ${bad.length}개 · 던진 것 ${thrown}개`);
});

test('K3 궁합 물들임 = --v2-compat-tint = 판 16d 시작색(단색 변수)', () => {
  assert.equal(tokenValue('--v2-compat-tint').toLowerCase(), boardTintStart('couple').toLowerCase());
});

test('K4 문장 19 전수 — 오늘 {final} 14 · 궁합 {story} 5 · 전부 40 자 이하', (t) => {
  const pack = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
  const finals = [...new Set(Object.values(FINAL_BY_AGREE_BAND).flatMap((row) => Object.values(row)))];
  const stories = [...new Set(Object.values(STORY_BY_BAND))];
  assert.equal(finals.length, 14);
  assert.equal(stories.length, 5);
  const rows = [...finals, ...stories].map((k) => {
    if (typeof pack[k] !== 'string') throw new Error(`pack key missing ${k}`);
    const sentence = finals.includes(k) ? todayShareSentence(pack[k]) : pack[k];
    {
      const { ctx } = fakeCanvas();
      const layout = layoutV2ShareCard(ctx, { sentence }, { label: 'L', cta: 'C', date: 'D' }, 'f');
      assert.ok(layout.lines.length <= 4, k);
      assert.ok(finals.includes(k) ? pack[k].startsWith(sentence + ' ') : pack[k] === sentence, '공유 문장이 화면에 있어야 한다');
    }
    return { k, n: [...sentence].length };
  });
  const over = rows.filter((r) => r.n > 40);
  const max = Math.max(...rows.map((r) => r.n));
  t.diagnostic(`[K4] 문장 ${rows.length} · 최장 ${max}자(${rows.filter((r) => r.n === max).map((r) => r.k).join(' · ')}) · 40 초과 ${over.length}`);
  assert.equal(rows.length, 19);
  assert.deepEqual(over, []);
});

/** 가짜 2D 문맥 — 글자 폭 = 글자 수 × 크기(ctx.font 에서 읽음). 그린 것을 적는다. */
function fakeCanvas() {
  const calls = [];
  const ctx = {
    font: '400 10px sans', letterSpacing: '0px', fillStyle: '', strokeStyle: '', lineWidth: 1,
    textAlign: 'start', textBaseline: 'alphabetic', globalCompositeOperation: 'source-over',
    measureText(text) {
      const size = Number(/([0-9.]+)px/.exec(this.font)[1]);
      return { width: [...String(text)].length * size, fontBoundingBoxAscent: size * 0.88, fontBoundingBoxDescent: size * 0.25 };
    },
    fillText(text, x, y) { calls.push({ op: 'fillText', text, fill: this.fillStyle, font: this.font, x, y }); },
    fillRect(...a) { calls.push({ op: 'fillRect', fill: this.fillStyle, comp: this.globalCompositeOperation, a }); },
    createLinearGradient() { return { addColorStop() {} }; },
    beginPath() {}, moveTo() {}, arcTo() {}, closePath() {}, arc() {},
    fill() { calls.push({ op: 'fill', fill: this.fillStyle }); },
    stroke() { calls.push({ op: 'stroke', stroke: this.strokeStyle, w: this.lineWidth }); },
    save() {}, restore() {},
  };
  return { canvas: { width: 0, height: 0, getContext: () => ctx }, ctx, calls };
}

test('K5 4 줄 상한 — 5 줄 문장은 던지고 4 줄은 선다(글자 크기 줄이기 0)', () => {
  const { ctx } = fakeCanvas();
  // 문장 칸 폭 = 1080 − 96·2 − 4·2 − 56·2 = 768 · 가짜 폭 = 글자 수 × 52 → 한 줄 14 글자.
  const word = '가나다라마바사';                       // 7 글자 · 두 어절이 한 줄(7 + 1 + 7 = 15 > 14 → 한 어절씩)
  const four = Array(4).fill(word).join(' ');
  const five = Array(5).fill(word).join(' ');
  const L = layoutV2ShareCard(ctx, { sentence: four }, { label: 'L', cta: 'C', date: 'D' }, 'f');
  assert.equal(L.lines.length, 4);
  assert.throws(() => layoutV2ShareCard(ctx, { sentence: five }, { label: 'L', cta: 'C', date: 'D' }, 'f'), /5 lines/);
  assert.deepEqual(wrapKeepAll(ctx, '하나 둘 셋', 10_000), ['하나 둘 셋']);
});

const VARS = Object.freeze({
  '--v2-surface-page': 'rgb(10,10,10)', '--v2-surface-card': 'rgb(11,11,11)', '--v2-ink-primary': 'rgb(16,16,16)',
  '--v2-ink-tertiary': 'rgb(48,48,48)', '--v2-ink-secondary': 'rgb(32,32,32)', '--color-primary': 'rgb(64,64,64)', '--font-family': 'system-ui, sans-serif',
  '--v2-surface-tint': 'linear-gradient(180deg, rgb(9, 8, 7) 0, rgba(9,8,7,0) 200px)',
  '--v2-cta-bg': 'rgb(80,80,80)', '--v2-signal-label': 'rgb(96,96,96)',
  '--v2-compat-tint': 'rgb(112,112,112)', '--v2-compat-accent': 'rgb(128,128,128)', '--v2-compat-ink': 'rgb(144,144,144)',
});
const read = (name) => VARS[name] || '';

test('K6 그린 글자 = 라벨 · 문장 · 날짜 · CTA · 워드마크 뿐 · 색 = 변수 값 · 날짜 빈 글자면 날짜 줄 0', () => {
  for (const kind of ['today', 'couple']) {
    const { canvas, calls } = fakeCanvas();
    renderV2ShareCard(canvas, { kind, labelKey: 'x', sentence: '첫 어절 둘째 어절', date: '2026-10-12' },
      { label: 'LBL', cta: 'CTA', date: 'DATE' }, { read });
    assert.equal(canvas.width, 1080);
    assert.equal(canvas.height, 1920);
    const texts = calls.filter((c) => c.op === 'fillText');
    assert.deepEqual(texts.map((c) => c.text), ['LBL', '첫 어절 둘째 어절', 'DATE', 'CTA', 'ye', 'na']);
    const fillOf = (s) => texts.find((c) => c.text === s).fill;
    assert.equal(fillOf('LBL'), kind === 'today' ? 'rgb(96,96,96)' : 'rgb(144,144,144)');
    assert.equal(fillOf('첫 어절 둘째 어절'), 'rgb(16,16,16)');
    assert.equal(fillOf('DATE'), 'rgb(48,48,48)');
    assert.equal(fillOf('CTA'), 'rgb(32,32,32)');
    assert.equal(fillOf('ye'), 'rgb(16,16,16)');
    assert.equal(calls.find((c) => c.op === 'stroke').stroke, kind === 'today' ? 'rgb(80,80,80)' : 'rgb(128,128,128)');
    assert.equal(calls.find((c) => c.op === 'fillRect').fill, kind === 'today' ? 'rgb(9, 8, 7)' : 'rgb(112,112,112)');
    assert.ok(calls.some((c) => c.op === 'fillRect' && c.comp === 'destination-over' && c.fill === 'rgb(10,10,10)'));
    assert.ok(calls.some((c) => c.op === 'fill' && c.fill === 'rgb(64,64,64)'), '워드마크 달이 --color-primary 가 아니다');
  }
  const { canvas, calls } = fakeCanvas();
  renderV2ShareCard(canvas, { kind: 'today', sentence: 'S', date: '2026-10-12' }, { label: 'L', cta: 'C', date: '' }, { read });
  assert.deepEqual(calls.filter((c) => c.op === 'fillText').map((c) => c.text), ['L', 'S', 'C', 'ye', 'na']);
});

test('K7 변수가 비면 던진다 · 모르는 kind · 빈 라벨 던진다', () => {
  for (const name of Object.keys(VARS)) {
    const r = (n) => (n === name ? '' : read(n));
    const kind = name.startsWith('--v2-compat') ? 'couple' : 'today';
    assert.throws(() => readCardColors(kind, r), Error, `${name} 비었는데 지나감`);
  }
  const { canvas } = fakeCanvas();
  assert.throws(() => renderV2ShareCard(canvas, { kind: 'friend', sentence: 'S' }, { label: 'L', cta: 'C', date: '' }, { read }));
  assert.throws(() => renderV2ShareCard(canvas, { kind: 'today', sentence: 'S' }, { label: '', cta: 'C', date: '' }, { read }));
});

test('K10 G1 색·글꼴 꼴 검사 — 꼴 밖은 던진다(캔버스는 잘못된 fillStyle 을 조용히 무시한다) · 올바른 꼴은 통과', (t) => {
  const withVar = (name, val) => (n) => (n === name ? val : read(n));
  const bad = [];
  // 색 변수 하나씩 망가뜨린다 — 오늘 면 · 궁합 면 모두(궁합 틴트 포함).
  const colorVars = [
    ['today', '--v2-surface-page'], ['today', '--v2-surface-card'], ['today', '--v2-ink-primary'],
    ['today', '--v2-ink-tertiary'], ['today', '--v2-ink-secondary'], ['today', '--color-primary'],
    ['today', '--v2-cta-bg'], ['today', '--v2-signal-label'],
    ['couple', '--v2-compat-tint'], ['couple', '--v2-compat-accent'], ['couple', '--v2-compat-ink'],
  ];
  const H = (s) => ['#', s].join('');
  const junk = ['notacolor', 'rgba(1,2,3)', 'rgb(1,2,3,0.5)', 'rgb(1,2)', 'rgb(256,0,0)', 'rgba(1,2,3,1.5)', H('12'), H('12345'), H('gggggg'),
    'linear-gradient(180deg, ' + H('111111') + ' 0, ' + H('222222') + ' 9px)', 'rgb(1,2,x)'];
  for (const [kind, name] of colorVars) {
    for (const j of junk) {
      bad.push(`${kind} ${name} ${j}`);
      assert.throws(() => readCardColors(kind, withVar(name, j)), Error, `조용히 지나감: ${name} = ${j}`);
    }
  }
  // 큐에이 프로브 3종(그대로).
  assert.throws(() => readCardColors('couple', withVar('--v2-compat-tint', 'linear-gradient(180deg,' + H('000') + ' 0,' + H('fff') + ' 1px)')), Error);
  assert.throws(() => readCardColors('today', withVar('--v2-cta-bg', 'notacolor')), Error);
  assert.throws(() => parseTintStart('linear-gradient(180deg, ' + H('F9E8D6') + ' 0, rgba(1,2,3) 200px)'), Error);
  // 글꼴: 비면(K7) · 서체 이름이 없거나 명령 문자가 섞이면 던진다.
  // (줄바꿈은 던지지 않고 공백으로 접는다 — K11 실토큰 · 0352 D4 qa G1 fix.)
  for (const f of ['12', '   ', 'a;b', 'serif; color:red', 'a{b', 'a}b']) {
    assert.throws(() => readCardColors('today', withVar('--font-family', f)), Error, `글꼴 조용히 지나감: ${JSON.stringify(f)}`);
  }
  // 올바른 꼴은 그대로 통과(렌더 불변).
  const good = [H('fff'), H('F9E8D6'), 'rgb(1, 2, 3)', 'rgba(9,8,7,0)', 'rgba(1,2,3,0.5)', 'rgb(0,255,0)'];
  for (const g of good) {
    assert.equal(readCardColors('couple', withVar('--v2-compat-tint', g)).tint, g);
    assert.equal(readCardColors('today', withVar('--v2-cta-bg', g)).border, g);
  }
  assert.equal(readCardColors('today', withVar('--font-family', '"Pretendard Variable", system-ui, sans-serif')).font, '"Pretendard Variable", system-ui, sans-serif');
  // 조립된 font 속기도 검사 — setFont 가 px 크기 없는 글자를 못 만든다.
  const { ctx } = fakeCanvas();
  assert.throws(() => layoutV2ShareCard(ctx, { sentence: 'S' }, { label: 'L', cta: 'C', date: '' }, '12'), Error);
  assert.throws(() => layoutV2ShareCard(ctx, { sentence: 'S' }, { label: 'L', cta: 'C', date: '' }, ''), Error);
  t.diagnostic(`[K10] 망가뜨린 변수·값 ${bad.length}개 모두 던짐 · 통과 꼴 ${good.length}개`);
});

test('K11 실토큰 글꼴 — tokens.css 의 --font-family(두 줄 · 줄바꿈째) 가 그대로 읽혀도 통과 · 공백은 하나로 접힌다', (t) => {
  // 실브라우저 getPropertyValue 는 선언 글자를 줄바꿈째 돌려준다(qa-D4-G1 프로브). 픽스처가 한 줄이라 K6/K7/K10 이 못 봤다.
  const css = readFileSync(join(ROOT, 'public', 'assets', 'tokens.css'), 'utf8');
  const m = /--font-family:([^;]*);/.exec(css);
  if (!m) throw new Error('K11: tokens.css 에 --font-family 선언이 없다');
  const raw = m[1];
  assert.ok(/[\r\n]/.test(raw), 'K11 전제: 실토큰이 줄바꿈을 품어야 이 시험이 뜻이 있다(한 줄로 바뀌었으면 시험을 다시 본다)');
  const expect = raw.replace(/\s+/g, ' ').trim();
  assert.ok(!/[\r\n]/.test(expect) && /sans-serif$/.test(expect));
  const withFont = (n) => (n === '--font-family' ? raw : read(n));
  for (const kind of ['today', 'couple']) {
    assert.equal(readCardColors(kind, withFont).font, expect, `${kind}: 실토큰 글꼴이 정규화되지 않았다`);
    const { canvas, calls } = fakeCanvas();
    renderV2ShareCard(canvas, { kind, labelKey: 'x', sentence: '첫 어절 둘째 어절', date: '2026-10-12' },
      { label: 'LBL', cta: 'CTA', date: 'DATE' }, { read: withFont });
    const fonts = calls.filter((c) => c.op === 'fillText').map((c) => c.font);
    assert.equal(fonts.length, 6);
    for (const f of fonts) assert.ok(!/[\r\n]/.test(f) && f.endsWith(expect), `${kind}: 캔버스 font 에 줄바꿈 · ${JSON.stringify(f)}`);
  }
  // 줄바꿈·탭 섞인 글꼴도 접혀 통과 · ; { } 는 여전히 던진다(K10).
  assert.equal(readCardColors('today', (n) => (n === '--font-family' ? '"A B",\n\t  serif' : read(n))).font, '"A B", serif');
  t.diagnostic(`[K11] 실토큰 줄바꿈 ${(raw.match(/\n/g) || []).length}개 · 정규화 길이 ${expect.length}`);
});

/**
 * 실 Chromium 캔버스가 조용히 거절하는 서체 글자 — 전부 HEAD 의 꼴 검사(assertFont)를 통과한다.
 * 캔버스는 거절하면 전 값을 그대로 두므로 카드가 다른 글꼴로 나가도 아무것도 안 운다.
 *   QA_REJECTED  = 0352 qa 가 찾은 12(`_workspace/0352/qa-D4-G1-fix/probe-7da1846.json` · 거절∧꼴 통과 행 그대로).
 *   MORE_REJECTED = 0354 W1 재측정에서 더 나온 7(`_workspace/0354/W1/probe-candidates-HEAD.txt`).
 */
const QA_REJECTED = Object.freeze([
  'serif,', ', serif', 'inherit', 'initial', 'var(--x)', 'Arial !important',
  'a / b', '"A" "B"', '3d serif', 'serif) x', 'Ar(ial', 'sans-serif x',
]);
const MORE_REJECTED = Object.freeze(['serif,,sans-serif', 'default', '12abc, serif', '"a" "b"', 'serif !important', 'serif / 2', 'calc(1px)']);
const CANVAS_REJECTED_FAMILIES = Object.freeze([...QA_REJECTED, ...MORE_REJECTED]);

/** 거절을 흉내 내는 가짜 문맥 — 서체 부분이 거절 목록이면 font 를 안 바꾼다(실캔버스와 같이 전 값 유지 · 던지지 않음). */
function rejectingCanvas() {
  const f = fakeCanvas();
  let cur = '10px sans-serif';
  Object.defineProperty(f.ctx, 'font', {
    get: () => cur,
    set: (v) => {
      const fam = String(v).replace(/^[0-9]{3} [0-9.]+px /, '');
      if (!CANVAS_REJECTED_FAMILIES.includes(fam)) cur = String(v);
    },
  });
  return f;
}

test('K12 글꼴 되읽기 — 캔버스가 조용히 거절한 서체는 던진다(qa 12 + 재측정 7 전수) · 받은 서체는 그대로 그린다', (t) => {
  assert.equal(QA_REJECTED.length, 12);
  assert.equal(MORE_REJECTED.length, 7);
  assert.equal(new Set(CANVAS_REJECTED_FAMILIES).size, 19);
  // 가짜가 정말 거절하는지 먼저 본다(공허한 잣대 방지).
  const probe = rejectingCanvas().ctx;
  probe.font = '500 52px serif';
  probe.font = '500 52px inherit';
  assert.equal(probe.font, '500 52px serif', '가짜 문맥이 거절을 흉내 내지 않는다');
  let caught = 0;
  let caughtQa = 0;
  const silent = [];
  for (const fam of CANVAS_REJECTED_FAMILIES) {
    const { canvas } = rejectingCanvas();
    const r = (n) => (n === '--font-family' ? fam : read(n));
    assert.doesNotThrow(() => readCardColors('today', r), `전제: 꼴 검사는 ${JSON.stringify(fam)} 를 통과한다`);
    try {
      renderV2ShareCard(canvas, { kind: 'today', sentence: 'S', date: '2026-10-12' }, { label: 'L', cta: 'C', date: 'D' }, { read: r });
      silent.push(fam);
    } catch (e) {
      if (/font rejected by canvas/.test(e.message)) {
        caught += 1;
        if (QA_REJECTED.includes(fam)) caughtQa += 1;
      } else silent.push(`${fam} (다른 오류: ${e.message})`);
    }
  }
  t.diagnostic(`[K12] 거절 값 ${caughtQa}/${QA_REJECTED.length} 잡음 · 재측정 포함 ${caught}/${CANVAS_REJECTED_FAMILIES.length}`);
  assert.deepEqual(silent, [], `조용히 지나감: ${JSON.stringify(silent)}`);
  // 받은 서체(실토큰 꼴)는 거절 문맥에서도 그대로 — 되읽기가 거짓 경보를 내지 않는다.
  const { canvas, calls } = rejectingCanvas();
  renderV2ShareCard(canvas, { kind: 'couple', sentence: 'S', date: '2026-10-12' }, { label: 'L', cta: 'C', date: 'D' }, { read });
  assert.equal(calls.filter((c) => c.op === 'fillText').length, 6);
  // 기준값의 몫 — 문맥의 font 가 이미 첫 쓰기 값(문장 500 52px)과 같아도 거짓 경보 0(기준값 없이 「바뀌었는가」만 보면 운다).
  const primed = rejectingCanvas();
  primed.ctx.font = '500 52px system-ui, sans-serif';
  assert.equal(primed.ctx.font, '500 52px system-ui, sans-serif');
  renderV2ShareCard(primed.canvas, { kind: 'today', sentence: 'S', date: '2026-10-12' }, { label: 'L', cta: 'C', date: 'D' }, { read });
  assert.equal(primed.calls.filter((c) => c.op === 'fillText').length, 6);
});

test('K8 날짜 — Intl 연월일 ko = 판 16c 날짜 글자 · 형식 밖 / 잘못된 태그 → 빈 글자', (t) => {
  const boardDate = /data-role="date" style="[^"]*">([^<]*)</.exec(BOARD)[1];
  const ko = shareDateLabel('2026-10-12', 'ko-KR');
  const vi = shareDateLabel('2026-10-12', 'vi-VN');
  t.diagnostic(`[K8] ko 「${ko}」 · 판 「${boardDate}」 · vi 「${vi}」`);
  assert.equal(ko, boardDate);
  assert.ok(vi && vi !== ko);
  assert.equal(shareDateLabel('2026-1-2', 'ko-KR'), '');
  assert.equal(shareDateLabel(null, 'ko-KR'), '');
  assert.equal(shareDateLabel('2026-10-12', 'zz-!!-bad'), '');
  // 지역 날짜 — 1 월 1 일이 전날로 밀리지 않는다(UTC 파싱이면 서쪽 시간대에서 밀린다).
  assert.match(shareDateLabel('2026-01-01', 'ko-KR'), /1월 1일$/);
});

test('K9 JS hex 0 · drawWordmark = capture.js export 재사용', () => {
  const src = readFileSync(join(ROOT, 'web/v2ShareCard.js'), 'utf8');
  const hexes = src.match(/#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z_])/g) || [];
  assert.deepEqual(hexes, []);
  assert.equal(typeof capture.drawWordmark, 'function');
  assert.equal(capture.drawWordmark.length, 5);
  assert.match(src, /import \{ drawWordmark \} from '\.\/capture\.js';/);
});
