/**
 * `web/screens/v2-couple-steps.js` 뼈대 잠금 — ★**가볍게**(`0278` §4 꼬리).
 *
 * 뼈대 단계의 잠금은 셋이면 된다: 「글자가 팩과 같다」 + 「임시가 세어진다」 + 「완주 표」.
 * ⇒ 여기서는 **앞 둘**을 든다(완주 표는 하네스 몫).
 *
 * ★**대조군은 화면을 안 거친다**(상수 ⑩) — 팩을 **디스크에서 직접 읽어** 댄다.
 *   ⛔화면이 쓴 값을 화면으로 확인하면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *
 * ⚠️★**이 자가 못 보는 것**: 그 글자가 **그 자리에 옳은지**(09장 §1 배치는 사람이 읽는다) ·
 *   진짜 브라우저·CSS·가시성(그건 `0282-browser-walk` 축이다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { judgePair } from '../engine/judge.js';
import { deckOrder, pairDeckId } from '../engine/tarot2/spread.js';
import {
  coupleStepTexts, attractKeyOf, understandBand, pickTwo, cardTexts, SPREAD,
} from './screens/v2-couple-steps.js';
import {
  COUPLE_STEPS, ATTRACT, TENSION_BY_BAND, UNDERSTAND_BY_BAND, STORY_BY_BAND, SCORE_BY_BAND,
} from './v2CoupleKeys.js';
import { POSITION_KEYS } from './v2StepKeys.js';
import { SKELETON_TEMPS } from './skeletonTemp.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
/** ⛔로더를 안 거친다 — 디스크 바이트가 대조군이다. */
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/step.json'), 'utf8'));
/** 카드 이름만 다른 팩에서 온다 — 이것도 **디스크 바이트**다. */
const TAROT_PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/tarot.json'), 'utf8'));
const SCREEN = readFileSync(join(ROOT, 'web/screens/v2-couple-steps.js'), 'utf8');
/** 표지 꼴은 **공용 조각**이 든다 — 면마다 갈리면 세는 자가 면마다 달라진다. */
const BITS = readFileSync(join(ROOT, 'web/screens/v2-skeleton-bits.js'), 'utf8');

/** 두 사람 — 픽스처 격자에서 고른 고정 입력(⛔무작위 0 · 같은 입력이면 같은 값). */
const ME = { birth: '1990-05-17', hour: 10 };
const YOU = { birth: '1985-12-24' };
const WHEN = '2026-01-02';

test('P1 ★★걸음 넷의 글자가 **디스크 팩 값**과 바이트 동일', () => {
  const { relation } = judgePair(ME, YOU, WHEN, null);
  const rows = coupleStepTexts(PACK, relation);
  assert.deepEqual(rows.map((r) => r.step), [...COUPLE_STEPS], '★걸음 차례가 09장 §1 과 다르다');

  /* 끌림 — 밴드가 아니라 **용신 有無 × 희신 有無**(09장 §2-a 규약 5). */
  const attractKey = attractKeyOf(relation.natal.aToB);
  assert.equal(rows[0].body, PACK[ATTRACT[attractKey]], '{attract} 가 팩 값이 아니다');
  assert.equal(rows[0].band, null, '★끌림에 밴드가 붙었다 — 여는 층에 밴드가 없다(규약 5)');

  /* 긴장 — 여는 층은 `directional.aToB` 하나다. */
  assert.equal(rows[1].band, relation.directional.aToB.band);
  assert.equal(rows[1].body, PACK[TENSION_BY_BAND[relation.directional.aToB.band]]);

  /* 이해 — **07장 §4-1-2 규칙**(나쁜 쪽)으로 다시 계산해서 댄다. ⛔화면 값을 안 베낀다. */
  const d = relation.directional;
  const worse = d.aToB.value <= d.bToA.value ? d.aToB.band : d.bToA.band;
  assert.equal(rows[3].band, worse, '★이해 밴드가 「나쁜 쪽」이 아니다(07장 §4-1-2)');
  assert.equal(rows[3].body, PACK[UNDERSTAND_BY_BAND[worse]]);
  assert.equal(rows[3].story, PACK[STORY_BY_BAND[worse]], '★{story} 가 같은 걸음의 밴드를 안 쓴다');

  /* 공허 방지 — 모든 줄에 글자가 실제로 찼는지 절대수로 본다. */
  assert.equal(rows.filter((r) => r.q && r.body).length, 4, '★비어 있는 걸음이 있다');
});

test('P1-b ★★카드 둘 — **쌍의 덱**에서 오고, 누가 열어도 같다(08장 · `0284`)', () => {
  const picks = pickTwo(ME.birth, YOU.birth, WHEN);
  assert.equal(picks.length, 2, '★`pair-2` 인데 카드가 둘이 아니다');
  /* ★**대조군은 화면 밖**이다 — 엔진의 `pairDeckId`·`deckOrder` 로 **다시 계산**해서 댄다. */
  assert.deepEqual(picks, deckOrder(pairDeckId(`p:${ME.birth}`, `p:${YOU.birth}`), WHEN).slice(0, 2));
  /* ★A·B 를 바꿔 열어도 같은 카드 — 08장의 「정렬해 이음」이 그 대칭을 만든다. */
  assert.deepEqual(pickTwo(YOU.birth, ME.birth, WHEN), picks, '★여는 쪽이 바뀌면 카드가 바뀐다');
  /* 한 사람을 바꾸면 움직인다 — 안 움직이면 위 단언이 「항상 같다」를 잠근다. */
  assert.notDeepEqual(pickTwo(ME.birth, '1993-11-02', WHEN), picks, '★상대를 바꿔도 카드가 그대로다');

  const paired = judgePair(ME, YOU, WHEN, null, { tarot: { spread: SPREAD, picks } });
  const cards = cardTexts(PACK, TAROT_PACK, paired.tarot);
  const rows = coupleStepTexts(PACK, paired.relation, cards);
  /* ★긴장 = 위치 `aToB` · 흐름 = 위치 `bToA`(09장 §1 「카드 위치가 방향」). */
  assert.equal(rows[1].card.position, PACK[POSITION_KEYS.aToB], '★긴장의 자리 글자가 팩 값이 아니다');
  assert.equal(rows[2].card.position, PACK[POSITION_KEYS.bToA], '★흐름의 자리 글자가 팩 값이 아니다');
  assert.ok(rows[1].card.cardName && rows[2].card.cardName, '★카드 이름이 비었다');
  /* 끌림·이해에는 카드가 **없다**(09장 §1) — 없어야 위 둘이 뜻을 갖는다. */
  assert.equal(rows[0].card, null, '★끌림에 카드가 붙었다');
  assert.equal(rows[3].card, null, '★이해에 카드가 붙었다');
});

test('P2 ★★끌림 걸음에는 신호·해석이 **서지 않는다**(09장 §2-a 규약 5 꼬리 · `0284`)', () => {
  /* ⚠️앞 회차는 이것을 **임시**(`attractBand`)로 뒀다 — 「밴드를 못 고른다」였다.
     이제 장이 답했다: 그 걸음의 내용은 `{q_couple1}` + `{attract}` **뿐**이다 ⇒ **규칙**이다. */
  const { relation } = judgePair(ME, YOU, WHEN, null);
  const rows = coupleStepTexts(PACK, relation);
  assert.equal(rows[0].signal, undefined, '★끌림이 {signal} 필드를 들고 있다 — 걷힌 필드다');
  assert.equal(rows[0].interp, null, '★끌림이 {interp} 를 골랐다');
  /* 나머지 셋은 **{interp} 만** 골랐어야 한다 — 안 그러면 위 단언이 「아무것도 안 고른다」를 잠근다. */
  for (const r of rows.slice(1)) {
    assert.ok(r.interp, `★${r.step} 걸음이 해석을 못 골랐다`);
  }
});

test('P2-b ★★★궁합 걸음 전체에 `{signal}` 이 **없다**(2026-10-01 · `0332 §3` B3) — `{interp}` 만 선다', () => {
  /* ★`0329 §3` B8 은 「값은 계산하되 렌더만 안 한다」였다 — 이제 계산 자체를 걷었다.
     ⇒ 네 걸음 **전부**에서 `r.signal` 필드 자체가 없어야 한다(⛔`null` 로 남기는 것도 「아직 고른다」는 흔적이다). */
  const { relation } = judgePair(ME, YOU, WHEN, null);
  const rows = coupleStepTexts(PACK, relation);
  assert.equal(rows.length, 4, '★걸음이 넷이 아니다');
  for (const r of rows) {
    assert.equal(Object.hasOwn(r, 'signal'), false, `★${r.step} 걸음이 아직 {signal} 필드를 든다 — 계산이 안 걷혔다`);
  }
  /* ⛔화면 소스에도 `COUPLE_SIGNAL`·`signal:` 계산이 없어야 한다(주석을 걷고 **따옴표/식별자**로 본다). */
  const code = SCREEN.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.equal(code.includes('COUPLE_SIGNAL'), false, '★화면이 아직 COUPLE_SIGNAL 을 불러온다');
  assert.equal(/\bsignal\s*:/.test(code), false, '★화면이 아직 signal: 계산 줄을 갖고 있다');
});

test('P3 ★★규칙이 없으면 **던진다** — 비슷한 값으로 안 채운다(제3조)', () => {
  assert.throws(() => attractKeyOf(null), /does not stand/,
    '★용신이 없는데 끌림 갈래를 만들어 냈다(09장 §2-a 규약 7)');
  assert.throws(() => understandBand({ aToB: null, bToA: null }), /does not stand/,
    '★방향이 둘 다 없는데 이해 밴드를 만들어 냈다(07장 §4-1-2)');
  /* 한쪽만 없으면 **남은 쪽**을 쓴다(그 장이 값으로 적었다). */
  assert.equal(understandBand({ aToB: null, bToA: { value: -3, band: 'hard' } }), 'hard');
  assert.equal(understandBand({ aToB: { value: 2, band: 'smooth' }, bToA: null }), 'smooth');
  /* 나쁜 쪽을 고르는지 **양쪽 차례**로 본다(한 줄만 보면 `aToB` 고정과 구별이 안 된다). */
  assert.equal(understandBand({ aToB: { value: 3, band: 'good' }, bToA: { value: -1, band: 'caution' } }), 'caution');
  assert.equal(understandBand({ aToB: { value: -1, band: 'caution' }, bToA: { value: 3, band: 'good' } }), 'caution');
});

test('P6 ★★`{score}` 는 **A(나)의 오늘 favor** — A 를 바꾸면 움직이고 B 를 바꾸면 안 움직인다(09장 §2 48행)', () => {
  /* ★대조군은 **화면 밖**이다 — 밴드는 엔진에서 받고, 키는 `SCORE_BY_BAND` 지도에서 다시 짚는다.
     ⚠️★이 자가 보는 것은 **둘**이다: ① 순수 함수가 받은 밴드로 고르는지 ② 화면 배선이 `a` 를 넘기는지.
        ⛔②는 **글자로** 본다(주석 걷은 코드) — 브라우저에서 실제로 그 값이 흐르는지는 ⑤ 브라우저 판 몫이다. */
  const A_BAND = 'caution';                                   // 1990-05-17 의 그날 favor
  const pairedWith = (bBirth) => judgePair(ME, { birth: bBirth }, WHEN, null);
  const p1 = pairedWith(YOU.birth);
  assert.equal(p1.a.today.favor.band, A_BAND, '★A 의 밴드가 픽스처와 다르다 — 격자가 움직였다');
  /* ★**B 의 밴드가 A 와 다른 표본**이어야 「A 를 봤다」가 뜻을 갖는다. */
  assert.notEqual(p1.b.today.favor.band, A_BAND, '★두 사람 밴드가 같은 표본이라 대조가 죽는다');

  const scoreOf = (paired) => coupleStepTexts(PACK, paired.relation, null,
    paired.a.today.favor.band).find((r) => r.step === 'understand').score;
  assert.equal(scoreOf(p1), PACK[SCORE_BY_BAND[A_BAND]], '★{score} 가 A 의 밴드 글자가 아니다');
  assert.notEqual(scoreOf(p1), PACK[SCORE_BY_BAND[p1.b.today.favor.band]], '★{score} 가 **B** 의 밴드다');

  /* ⓐ B 를 바꾼다 — 관계는 바뀌지만 배지는 **안 움직인다**. */
  const p2 = pairedWith('1993-11-02');
  assert.notEqual(JSON.stringify(p2.relation), JSON.stringify(p1.relation), '★상대를 바꿨는데 관계가 같다');
  assert.equal(scoreOf(p2), scoreOf(p1), '★B 를 바꿨는데 배지가 움직였다 — 나의 날이 아니다');

  /* ⓑ A 를 바꾼다 — **움직인다**(안 움직이면 위 단언이 「항상 같다」를 잠근다). */
  const p3 = judgePair({ birth: '1985-12-24', hour: 10 }, YOU, WHEN, null);
  assert.notEqual(scoreOf(p3), scoreOf(p1), '★A 를 바꿨는데 배지가 그대로다');

  /* ⓒ 모르는 밴드는 **던진다** · 밴드가 없으면 배지가 **안 선다**(⛔0 등급으로 안 때운다). */
  assert.throws(() => coupleStepTexts(PACK, p1.relation, null, 'nope'), /no \{score\}/);
  assert.equal(coupleStepTexts(PACK, p1.relation, null, null)
    .every((r) => r.score === null), true, '★밴드 없이도 배지가 섰다');

  /* ⓓ ★배선 — 화면이 넘기는 것이 `a` 다(⛔`b` 가 아니다). 주석을 걷고 본다. */
  const wiring = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  assert.match(wiring, /paired\.a\.today\.favor/, '★화면이 A 의 오늘을 안 읽는다');
  assert.equal(/paired\.b\.today\.favor/.test(wiring), false, '★화면이 B 의 오늘을 읽는다');
});

test('P4 ★★★궁합 면 임시가 **0** 이다 — 7판이 글자를 다 덮었다(`0293`)', () => {
  const couple = SKELETON_TEMPS.filter((t) => t.face === 'couple');
  /* ★7 → 5(`0286`) → ★★**0**(2026-09-23 · `0293` · 7판 7e·7f 도장):
     `coupleChrome`(머리·다음) · `coupleTarget`(상대 칸 글자) · `coupleFace`(면 고르는 자리) ·
     경로 둘(`curiousChrome`·`curiousTarget`) 이 한꺼번에 내려갔다.
     ⇒ ★이 면과 그 경로에는 **표지가 한 개도 없다** — 화면 둘에 `mark(` 가 0 이어야 한다. */
  assert.equal(couple.length, 0, `★궁합 임시가 ${couple.length} — 7판이 덮은 칸인지 다시 보라`);
  const CURIOUS = readFileSync(join(ROOT, 'web/screens/v2-curious-steps.js'), 'utf8');
  for (const [name, src] of [['v2-couple-steps.js', SCREEN], ['v2-curious-steps.js', CURIOUS]]) {
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
    assert.equal(/\bmark\(/.test(code), false, `★${name} 에 표지가 남았다 — 목록엔 없는데 화면엔 있다`);
  }
  /* ⛔내려간 다섯이 화면에 **남아 있지 않다** — 표지가 남으면 사용자가 정본으로 읽는다.
     ★**주석을 걷고 묻는다**(말하는 줄 ≠ 하는 줄) — 「내려갔다」고 적은 주석이 걸리면 자가 거짓으로 운다. */
  const codeOnly = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  /* ⚠️★**따옴표 안**으로 묻는다 — 벗은 이름으로 물으면 **지역 변수** `flowBand` 가 걸린다
     (T6 식별자 · 표지는 글자 `'id'` 로 서고 변수는 그렇지 않다). */
  for (const gone of ['attractBand', 'flowBand', 'coupleCards', 'couplePicksStore', 'coupleScore']) {
    assert.equal(codeOnly.includes(`'${gone}'`), false, `★내려간 임시 ${gone} 의 표지가 화면에 남았다`);
  }
  /* ⛔표지는 **문구가 아니다** — 슬롯 이름 꼴이어야 한다(`0278` §4 · 공용 조각이 든다). */
  assert.match(BITS, /\[\{\$\{slot\}\}\]/, '★표지가 슬롯 이름 꼴이 아니다');
});

test('P5 ⛔새 문구 0 — 화면에 **노출 한글 리터럴**이 없다', () => {
  /* 주석을 걷어내고 **따옴표 안**만 본다(말하는 줄 ≠ 하는 줄). */
  const code = SCREEN
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
  const strings = code.match(/'[^']*'|"[^"]*"|`[^`]*`/g) || [];
  const hangul = strings.filter((s) => /[가-힣]/.test(s));
  assert.deepEqual(hangul, [], `★화면이 한글을 **직접** 들고 있다 ${hangul.length} 개 — 글자는 팩에서 온다`);
  /* 공허 방지 — 따옴표를 하나도 못 뽑았으면 위가 저절로 참이다. */
  assert.ok(strings.length >= 20, `★문자열 ${strings.length} 개 — 훑기가 비었다`);
});
