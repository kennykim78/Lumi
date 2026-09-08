/**
 * Yeona — **타로 온톨로지 T0** (포터블 JS · 순수) ★08장 §1 · §8 정본
 *
 * ★**카드는 사실이다.** 이 파일에는 22행의 축 넷(`number` · `act` · `element` · `theme`)만 있고
 *   **점수도 좋음/나쁨도 없다**(08장 §1 ⛔ — 「좋은 카드」는 판단이고 자리·질문이 정한다).
 *   문장도 없다 — `meaning.*` 은 **문구 키**이고 문장은 13장 팩이 채운다.
 *
 * ⚠️★**여기 수는 측정값이 아니라 통용 규약이다**(08장 §8) — 원소 배정표는 골든던 점성 배정,
 *   특수 쌍 12 는 RWS 통용. **「재 보니 낫더라」로는 못 바꾼다 · 바꾸려면 출처를 댄다.**
 *   (05장 §8 의 `k` 와 다르고 07장 §8 의 `0.5` 와 같은 부류다.)
 *
 * ⛔옛 `engine/tarot.js`(한 장 뽑기 · 깊이 0)는 **무접촉**이다 — 옛 화면이 그것을 쓴다.
 *   id 22 개는 옛 팩(`content/{ko,vi}/tarot.json`)과 **같은 슬러그**를 쓴다(1:1 · 13장이 대조한다).
 *
 * @module engine/tarot2/ontology
 */

/** 3막 이름 — 바보의 여정(08장 §1 `act`). 경계는 `0~7` · `8~14` · `15~21`. */
export const ACTS = Object.freeze(['self', 'trial', 'whole']);

/** 원소 넷 — 골든던 점성 배정(08장 §8 · 출처 = RWS 통용 표). */
export const ELEMENTS = Object.freeze(['fire', 'water', 'air', 'earth']);

/** 극성 — ★원소에서 **유도**한다(별도 표 없음 · 08장 §1). 불·공기 = 능동 · 물·흙 = 수용. */
export const ACTIVE_ELEMENTS = Object.freeze(['fire', 'air']);

/** `theme` 축 넷 — 면(face)이 이 축으로 뜻을 고른다(08장 §5). */
export const THEMES = Object.freeze(['love', 'work', 'self', 'flow']);

/**
 * ★`theme` 축 → `meaning` 축 — `flow` 는 뜻 칸이 따로 없고 **일반 뜻(`core`)** 이 그 자리다.
 * (`meaning` 은 `{core, love, work, self}` 넷 · `theme` 은 `{love, work, self, flow}` 넷 —
 *  겹치지 않는 하나가 `flow`↔`core` 다.)
 */
export const THEME_TO_MEANING = Object.freeze({ love: 'love', work: 'work', self: 'self', flow: 'core' });

/** `meaning` 축 — 키 176 의 마지막 마디. 순서가 곧 바이트다. */
export const MEANING_AXES = Object.freeze(['core', 'love', 'work', 'self']);

/** 정·역 마디 — 키 꼴 `tarot.<id>.up.core` / `tarot.<id>.rev.core`(08장 §1). */
export const ORIENTATIONS = Object.freeze(['up', 'rev']);

/* ── 08장 §8 표 — 옮겨 적는 것이 전부다(고치지 마라 · 틀려 보이면 보고) ───────── */

/** 원소 배정표(골든던) — 불 7 · 물 5 · 공기 5 · 흙 5. 키 = 카드 번호. */
const ELEMENT_BY_NUMBER = Object.freeze({
  4: 'fire', 8: 'fire', 10: 'fire', 14: 'fire', 16: 'fire', 19: 'fire', 20: 'fire',
  2: 'water', 7: 'water', 12: 'water', 13: 'water', 18: 'water',
  0: 'air', 1: 'air', 6: 'air', 11: 'air', 17: 'air',
  3: 'earth', 5: 'earth', 9: 'earth', 15: 'earth', 21: 'earth',
});

/** `theme` 배정(주/부) — 08장 §8 표 그대로. 키 = 카드 번호 · 값 = `[primary, secondary]`. */
const THEME_BY_NUMBER = Object.freeze({
  0: ['self', 'flow'], 1: ['work', 'self'], 2: ['self', 'love'], 3: ['love', 'flow'],
  4: ['work', 'self'], 5: ['work', 'love'], 6: ['love', 'self'], 7: ['work', 'flow'],
  8: ['self', 'love'], 9: ['self', 'work'], 10: ['flow', 'work'], 11: ['work', 'love'],
  12: ['flow', 'self'], 13: ['flow', 'love'], 14: ['love', 'flow'], 15: ['love', 'work'],
  16: ['flow', 'work'], 17: ['self', 'love'], 18: ['love', 'self'], 19: ['self', 'flow'],
  20: ['flow', 'self'], 21: ['flow', 'work'],
});

/**
 * 메이저 22 슬러그 — **번호 순서**(0 fool … 21 world).
 * ⚠️옛 `engine/tarot.js MAJOR_ARCANA` 와 **같은 배열**이어야 한다(id 1:1 · 13장 대조).
 * 여기서 다시 적는 이유는 옛 모듈을 import 하지 않기 위해서다(08장: 옛 타로 무접촉).
 */
export const MAJOR_IDS = Object.freeze([
  'fool', 'magician', 'high_priestess', 'empress', 'emperor', 'hierophant',
  'lovers', 'chariot', 'strength', 'hermit', 'wheel', 'justice',
  'hanged_man', 'death', 'temperance', 'devil', 'tower', 'star',
  'moon', 'sun', 'judgement', 'world',
]);

/** 번호 → 막(3막 경계는 08장 §1). @param {number} n @returns {'self'|'trial'|'whole'} */
export function actOf(n) {
  if (n <= 7) return 'self';
  if (n <= 14) return 'trial';
  return 'whole';
}

/** 원소 → 극성(유도 · 별도 표 없음). @param {string} el @returns {'active'|'receptive'} */
export function polarityOf(el) {
  return ACTIVE_ELEMENTS.includes(el) ? 'active' : 'receptive';
}

/** 문구 키 넷씩 둘 = 카드당 8(`tarot.<id>.up.core` 꼴 · **값은 여기 없다**). */
function meaningKeysOf(id) {
  const side = (o) => MEANING_AXES.reduce((acc, ax) => {
    acc[ax] = `tarot.${id}.${o}.${ax}`;
    return acc;
  }, {});
  return Object.freeze({ upright: Object.freeze(side('up')), reversed: Object.freeze(side('rev')) });
}

/**
 * ★**온톨로지 22행** — 축 넷 + 문구 키 176. 순서 = 번호 순(바이트 고정).
 * @type {ReadonlyArray<{id:string,number:number,act:string,element:string,polarity:string,
 *   theme:{primary:string,secondary:string},meaning:{upright:object,reversed:object}}>}
 */
export const MAJORS = Object.freeze(MAJOR_IDS.map((id, number) => {
  const element = ELEMENT_BY_NUMBER[number];
  const [primary, secondary] = THEME_BY_NUMBER[number];
  return Object.freeze({
    id,
    number,
    act: actOf(number),
    element,
    polarity: polarityOf(element),
    theme: Object.freeze({ primary, secondary }),
    meaning: meaningKeysOf(id),
  });
}));

/** id → 행(모르는 id 는 `undefined` — 부르는 쪽이 입력 오류로 다룬다). */
const BY_ID = Object.freeze(MAJORS.reduce((acc, c) => {
  acc[c.id] = c;
  return acc;
}, Object.create(null)));

/** @param {string} id @returns {object|undefined} */
export const cardOf = (id) => BY_ID[id];

/**
 * 트레이스에 싣는 **사실만의 카드**(08장 §6 `positions[].card`).
 * ⛔`meaning`·`theme` 은 빼고 넣지 않는다 — 그건 판단 쪽(`meaningKey`·`weight`)이 든다.
 * @param {object} card
 */
export const cardFactOf = (card) => ({
  id: card.id,
  number: card.number,
  act: card.act,
  element: card.element,
  polarity: card.polarity,
});
