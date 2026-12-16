import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
/**
 * **EV5 전용 잠금**(감독 0434 §6-3 · §6-4 · 반입본 RC37-Z 22f) — 14d 「이번 모임 구성」 카드의 제목 다섯(원소별) · 구성 줄 「{total}명 중 {n}명이에요」 ·
 * 캡션 삭제 · 옛 키 `board.event.count`·`caption` 삭제 · 원소 다섯 모두에서 카드가 선다(`EVENT_TRAIT` → 다섯) · 금지어/오행 이름 0.
 *
 * ★L7(`golden-lint`)은 설계상 WARN 전용이라 `board.event.*` 를 FAIL 로 못 문다(0434 §6-4) → 이 시험이 그 자리다.
 *   금지어 목록은 `plain-words.md` §1-1 줄에서 **읽는다**(손 사본 0 · 줄을 못 찾거나 낱말 8 미만이면 던진다).
 *   뮤턴트: ko 값 하나에 「기운」 을 넣으면 `boardSurfacePlainWords.test.js` PW2 가 빨개진다(0435 F5 — 옛 P3 의 7 글자 한정은 지웠다 · P3b 가 같은 판정기에 직접 넣어 확인한다).
 *
 * ⚠️ 안 보는 것: 픽셀 · 줄 폭(360 · 390) · 실브라우저 · 실기기 · vi 의 실제 번역(전부 `[VI-TODO]`) · 금지어의 변형형(어간만) ·
 *   저장 기록에서 다시 그리는 길(FX-G 가 `snap.agg` 에 `total` · `majority` 를 더했다 — 그 길의 잠금은 boardEventMajority.test.js G6~G9).
 */
import {afterW10Copy} from '../tools/measure/0451-w10-copy.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { installFakeDom, walk, makeT } from './boardQueueHarness.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const KO = JSON.parse(read('i18n/ko.json'));
const VI = beforeViFill('i18n/vi.json', JSON.parse(read('i18n/vi.json')));
const PLAIN = read('.Lumi_doc/spec-v2/plain-words.md');
const t = makeT(KO);

installFakeDom();
const { createEventCard } = await import('./boardEvent.js');

const leaves = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v !== null ? leaves(v, `${p}${k}.`) : [[`${p}${k}`, v]]));

/** plain-words.md §1-1 줄 → 금지어 어간(boardAggregateTitle.test.js 와 같은 규칙 · 줄을 읽는다). */
function bannedFrom(md) {
  const line = md.split('\n').find((l) => l.startsWith('1-1.'));
  if (!line) throw new Error('plain-words.md 에서 「1-1.」 줄을 못 찾았다(0 매치 = 던짐)');
  const body = line.replace(/^1-1\.\s*금지어\([^)]*\):\s*/, '').replace(/\.\s*$/, '');
  const out = body.split(' · ').map((raw) => {
    let w = raw.replace(/\(→[^)]*\)/g, '').trim();
    const q = /「([^」]+)」/.exec(w);
    if (q) w = q[1];
    w = w.replace(/^~/, '').trim();
    if (w.endsWith('다')) w = w.slice(0, -1);
    return w;
  }).filter(Boolean);
  if (out.length < 8) throw new Error(`금지어 ${out.length} 개 — §1-1 형식이 바뀌었다(던짐)`);
  return out;
}
const BANNED = bannedFrom(PLAIN);
const ELEMENT_NAMES = ['목(木)', '화(火)', '토(土)', '금(金)', '수(水)'];
const HANJA = /[木火土金水]/;
const hits = (text) => [...BANNED.filter((w) => text.includes(w)), ...ELEMENT_NAMES.filter((w) => text.includes(w)), ...(HANJA.test(text) ? ['한자 오행'] : [])];

const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];
const TITLES = {
  wood: '오늘은 앞장서는\n사람이 많은 날',
  fire: '오늘은 분위기를 밝히는\n사람이 많은 날',
  earth: '오늘은 든든히 챙기는\n사람이 많은 날',
  metal: '오늘은 깔끔히 정리하는\n사람이 많은 날',
  water: '오늘은 마음을 잘 읽는\n사람이 많은 날',
};
const EV = KO.board.event;
const EV_KEYS = leaves(EV, 'board.event.');
const textOf = (n) => walk(n).map((x) => x._text).join('|');

test('P1 ★금지어는 plain-words.md §1-1 에서 읽는다 — 8 개 이상 · 대표 낱말 · 가짜 줄에서 던진다', () => {
  for (const w of ['결', '흐름', '기운', '온도', '갈래']) assert.ok(BANNED.includes(w), `목록에 ${w} 가 없다`);
  assert.throws(() => bannedFrom('no such line'), /0 매치/);
  assert.throws(() => bannedFrom('1-1. 금지어(모든 층): 결 · 흐름.'), /형식이 바뀌었다/);
});

test('P2 ★글자 = 반입본 RC37-Z 22f — 제목 다섯(원소별) · 구성 줄 · 반입본 글자에도 그대로 있다', () => {
  assert.deepEqual(EV.title, Object.fromEntries(Object.entries(TITLES).map(([key,value])=>[key,afterW10Copy('i18n/ko.json','board.event.title.'+key,value)])));
  assert.equal(EV.composition, '{total}명 중 {n}명이에요');
  const c = read('_comp-import/incoming/RC37-Z-codex-r4.dc.html');
  const f = c.slice(c.indexOf('id="22f"'));
  for (const [el, s] of Object.entries(TITLES)) assert.ok(f.includes(`data-element="${el}"`) && f.includes(s.replace('\n', '\n')), `반입본 22f 에 ${el} 제목이 없다`);
  assert.ok(f.includes('6명 중 4명이에요'));
});

/* ★P3(옛 「EV5 가 바꾼 7 글자 한정」 금지어 잠금)은 0435 F5 에서 지웠다 — `web/boardSurfacePlainWords.test.js` PW2 가 **보드 면 i18n 전 키**(`board.*` · `party.*` · `seat.*` · `board.event.*` 전부 포함)에
 *   같은 §1-1 금지어 + 오행 이름 + 한자 오행을 FAIL 로 문다(면제 낱말은 거기 상수). 7 글자 한정은 `board.event.rounds.1.caption` 에 「기운」 을 넣어도 안 울던 좁은 잣대였다(qa-F I-1). */
test('P3 ★리프 수 하한 — board.event 리프 16 이상(범위가 줄면 PW2 의 0 매치 방지가 아니라 여기서 먼저 운다)', () => {
  assert.ok(EV_KEYS.length >= 16, `리프 ${EV_KEYS.length}`);
});

test('P3b ★뮤턴트 — 판정기에 「기운」 · 「목(木)」 · 「흐름」 을 넣으면 잡히고 새 글자는 0', () => {
  assert.ok(hits('나무 기운이 4명이에요').includes('기운'));
  assert.ok(hits('목(木)이 많은 날').includes('목(木)'));
  assert.ok(hits('모임의 흐름').includes('흐름'));
  for (const s of Object.values(TITLES)) assert.deepEqual(hits(s), []);
  const mutated = { ...EV, title: { ...EV.title, fire: '오늘은 기운이 밝은\n사람이 많은 날' } };
  assert.ok(leaves(mutated, 'board.event.').some(([, v]) => hits(String(v)).length > 0), '뮤턴트가 안 잡힌다');
});

test('P4 ★옛 키 삭제 — board.event.count · caption 이 ko · vi 에 없고 web/ 소스(시험 제외)에 사용처 0', () => {
  for (const [name, dict] of [['ko', KO], ['vi', VI]]) {
    assert.equal(Object.hasOwn(dict.board.event, 'count'), false, `${name} count 남음`);
    assert.equal(Object.hasOwn(dict.board.event, 'caption'), false, `${name} caption 남음`);
  }
  const files = readdirSync(join(ROOT, 'web')).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js'));
  assert.ok(files.length > 20);
  for (const f of files) assert.equal(/board\.event\.(count|caption)\b/.test(read(`web/${f}`)), false, `${f} 가 옛 키를 쓴다`);
});

test('P5 ★vi 패리티 — 키 집합 동일 · 값 = [VI-TODO] + ko', () => {
  const v = leaves(VI.board.event, 'board.event.');
  assert.deepEqual(v.map(([k]) => k).sort(), EV_KEYS.map(([k]) => k).sort());
  const byKo = new Map(EV_KEYS);
  for (const [k, val] of v) assert.equal(val, `[VI-TODO] ${byKo.get(k)}`, k);
});

test('P6 ★카드가 원소 다섯 전부에서 선다 · 제목 = 그 원소 글자 · 구성 줄 = 「{total}명 중 {n}명이에요」 · 캡션 요소 0', () => {
  for (const el of ELEMENTS) {
    const card = createEventCard(t, { shown: true, traitKey: el, n: 4, total: 6, code: 'ok', majority: true });
    assert.ok(card, `${el} 판에서 카드가 안 선다`);
    const all = textOf(card);
    assert.ok(all.includes(afterW10Copy('i18n/ko.json','board.event.title.'+el,TITLES[el])), `${el} 제목`);
    assert.ok(all.includes('6명 중 4명이에요'), `${el} 구성 줄`);
    assert.equal(walk(card).some((x) => /caption/.test(String(x.className || ''))), false, `${el} 캡션 요소`);
    const shown = [...walk(card)].filter((x) => /board-event__(badge|count|title)$/.test(String(x.className || ''))).map((x) => x._text).join('|');
    assert.deepEqual(hits(shown), [], `${el} 렌더 글자에 금지어/오행 이름`);
  }
});

test('P7 ★선 조건 불변 — 집계 안 뜸 · n<2 · 모르는 원소 · total 이 정수 아님/n 보다 작음 = null (새 문턱 0)', () => {
  assert.equal(createEventCard(t, { shown: false, traitKey: 'fire', n: 4, total: 6, majority: true }), null);
  assert.equal(createEventCard(t, { shown: true, traitKey: 'fire', n: 1, total: 6, majority: true }), null);
  assert.equal(createEventCard(t, { shown: true, traitKey: 'wind', n: 4, total: 6, majority: true }), null);
  assert.equal(createEventCard(t, { shown: true, traitKey: 'fire', n: 4, majority: true }), null);
  assert.equal(createEventCard(t, { shown: true, traitKey: 'fire', n: 4, total: 3, majority: true }), null);
});
