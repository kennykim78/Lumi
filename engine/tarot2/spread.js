/**
 * Yeona — **스프레드 · 정역 · 조합 T1·T2·T3**(+ 면 축 T4·T5) (포터블 JS · 순수) ★08장 §2~§5
 *
 * ★**자리가 질문을 나눈다.** 한 장 뽑기는 깊이 0 이라 v2 에서 폐기했고(08장 §2),
 *   여기서는 **면이 스프레드를 정하고**(사용자가 고르지 않는다 · §9) 자리마다 카드 하나가 온다.
 *
 * ── 난수 0 ──────────────────────────────────────────────────────────────
 *   카드는 **사용자가 고른다**(제5조-c ⓐ · 사실을 만드는 액션) · 정역은 규칙으로 드러난다
 *   (§3 `hash(cardId, positionId, dayIndex(when), personId) mod 2`). `Math.random` 0 · `Date` 0.
 *
 * ── 미판정 0 ────────────────────────────────────────────────────────────
 *   조합(§4)은 **특수 쌍 → 원소 → 수의 방향 → 극성** 넷을 늘 낸다. 231 쌍 어디에도 빈칸이 없다
 *   (특수 쌍은 있을 때만 붙는 다섯째 칸이고, 없다고 판정이 비지 않는다).
 *
 * ⛔점수 0 · 문장 0 · 정역이 조합 축을 뒤집지 않는다(§4 — 두 규칙이 서로를 안 읽는다).
 *
 * @module engine/tarot2/spread
 */
import { hashSeed, rng } from '../seed.js';
import { dayIndex } from '../element.js';
import { MAJORS, MAJOR_IDS, cardOf, cardFactOf, THEME_TO_MEANING } from './ontology.js';

/** 유파 표기 — 해석은 판단이라 어느 유파인지 적는다(헌법 제2조 · 08장 §3). */
export const METHOD = 'rws-major-22';

/* ★자리 배열은 **이름으로도** 내보낸다 — 다른 파일이 `SPREADS['today-3']` 로 집으면
 *   id 를 바꿀 때 **조용히 `undefined`** 가 된다(`tools/silent-read.mjs` 가 재는 바로 그 부류). */
/** 오늘 걸음 ③ 의 세 자리 — 지금 놓인 것 · 움직이는 것 · 다음에 오는 것(08장 §2). */
export const TODAY_POSITIONS = Object.freeze(['now', 'motion', 'next']);
/** 궁합의 두 자리 — 07장 `directional` 과 **같은 방향 축**이다(A→B · B→A). */
export const PAIR_POSITIONS = Object.freeze(['aToB', 'bToA']);

/** 스프레드 → 자리(08장 §2). ⛔사용자가 고르지 않는다 — **면이 정한다**. */
export const SPREADS = Object.freeze({
  'today-3': TODAY_POSITIONS,
  'pair-2': PAIR_POSITIONS,
});

/**
 * 면 → `theme` 축(08장 §5). 카드의 `theme.primary` 가 이 안에 있으면 **뜻이 진하다**(`strong`).
 * ⚠️`friend`·`couple` 이 `love` 인 것은 07장 `Context` 가 **문구 키만** 가르기 때문이다(§5).
 */
export const FACE_AXES = Object.freeze({
  today: Object.freeze(['flow', 'self']),
  lover: Object.freeze(['love']),
  work: Object.freeze(['work']),
  friend: Object.freeze(['love']),
  couple: Object.freeze(['love']),
});

/** 스프레드의 기본 면 — 부르는 쪽이 면을 안 주면 이것. */
const DEFAULT_FACE = Object.freeze({ 'today-3': 'today', 'pair-2': 'couple' });

/**
 * ⚠️★**둘 다 면 축 밖이면 `flow`(=일반 뜻 `core`)로 떨어진다.**
 * 08장 §5 는 `theme.primary` 가 면과 같을 때의 강도만 정했고 **주·부가 둘 다 빗나갈 때**를
 * 안 정했다 — 그 자리를 「없는 뜻을 지어내지 않고 일반 뜻으로 답한다」로 메운다(빈칸 0).
 * (`today` 면에서 이 폴백에 걸리는 카드 = 5 교황 · 11 정의 · 15 악마 셋.)
 */
const FALLBACK_THEME = 'flow';

/* ── §4 조합 · 원소 관계 ──────────────────────────────────────────────── */

/** 상생 쌍(08장 §4) — 불↔공기 · 물↔흙. */
const SUPPORTS = Object.freeze([['fire', 'air'], ['water', 'earth']]);
/** 상극 쌍(08장 §4) — 불↔물 · 공기↔흙. */
const TENSIONS = Object.freeze([['fire', 'water'], ['air', 'earth']]);

const hasPair = (list, x, y) => list.some(([p, q]) => (p === x && q === y) || (p === y && q === x));

/**
 * 원소 신호 — `reinforce` · `support` · `tension` · `neutral` 넷 중 하나(늘 하나).
 * @param {string} a @param {string} b
 */
export function elementSignal(a, b) {
  if (a === b) return 'reinforce';
  if (hasPair(SUPPORTS, a, b)) return 'support';
  if (hasPair(TENSIONS, a, b)) return 'tension';
  return 'neutral';
}

/** 원소 신호의 **부호**(08장 §7 합류 입력) — `+1` · `-1` · `0`. */
export const ELEMENT_SIGN = Object.freeze({ reinforce: 1, support: 1, tension: -1, neutral: 0 });

/**
 * 특수 쌍 12(08장 §8) — **카드 번호 쌍**으로 적는다(번호 작은 쪽 먼저).
 * ⚠️수를 바꾸려면 출처(RWS 통용 표)를 댄다 — 측정으로는 못 바꾼다.
 */
const SPECIAL_NUMBER_PAIRS = Object.freeze([
  [18, 19], // 달 + 태양
  [16, 17], // 탑 + 별
  [6, 15],  // 연인 + 악마
  [13, 20], // 죽음 + 심판
  [0, 21],  // 바보 + 세계
  [1, 2],   // 마법사 + 여사제
  [3, 4],   // 여황제 + 황제
  [9, 19],  // 은둔자 + 태양
  [10, 11], // 운명의 수레바퀴 + 정의
  [12, 13], // 매달린 사람 + 죽음
  [14, 15], // 절제 + 악마
  [7, 8],   // 전차 + 힘
]);

/** 특수 쌍 키 집합 — `combo.<작은번호 id>-<큰번호 id>`(08장 §4 규칙 1). */
export const SPECIAL_PAIRS = Object.freeze(SPECIAL_NUMBER_PAIRS.map(
  ([lo, hi]) => `combo.${MAJORS[lo].id}-${MAJORS[hi].id}`,
));

const SPECIAL_SET = new Set(SPECIAL_PAIRS);

/** 두 카드의 특수 쌍 키(없으면 `null`). @param {object} a @param {object} b */
export function specialOf(a, b) {
  const [lo, hi] = a.number <= b.number ? [a, b] : [b, a];
  const key = `combo.${lo.id}-${hi.id}`;
  return SPECIAL_SET.has(key) ? key : null;
}

/**
 * 수의 방향(자리 순서 기준 · 08장 §4 규칙 3).
 * ★**같은 막이 먼저다** — 안 그러면 `stay` 가 영영 안 나온다(비복원이라 번호는 늘 다르다).
 */
export function directionOf(a, b) {
  if (a.act === b.act) return 'stay';
  return b.number > a.number ? 'forward' : 'return';
}

/** 극성 조합(08장 §4 규칙 4). */
export function polarityPairOf(a, b) {
  if (a.polarity === 'active' && b.polarity === 'active') return 'push';
  if (a.polarity === 'receptive' && b.polarity === 'receptive') return 'hold';
  return 'balance';
}

/* ── §3 정역 · §5 뜻 키 ───────────────────────────────────────────────── */

/**
 * 정·역 — **사실**이다(고른 뒤에 드러난다 · 08장 §3). 난수 0 · 재열람 동일.
 * @param {string} cardId @param {string} positionId @param {string} when 'YYYY-MM-DD'
 * @param {string} personId 사람 id(덱 섞기 자리 · 표현)
 */
export function isReversed(cardId, positionId, when, personId) {
  return hashSeed(`${cardId}:${positionId}:${dayIndex(when)}:${personId}`) % 2 === 1;
}

/**
 * ★★**덱을 늘어놓는 순서**(08장 「입력」 + `0282` 가 박은 못 둘 · 10장 §4 「표현」).
 *
 * **시드 = 사람 id + `dayIndex(when)`** — `isReversed` 와 **같은 소스**(`hashSeed` · 난수 0).
 *
 * ★**못 ①** — 섞기는 **이 둘 말고 아무것도 보지 않는다.** `today.favor`·용신·판단 값을 보고
 *   배치를 바꾸면 그때 **표현이 사실을 고른다**(제5조 위반). ⇒ 이 함수의 인자는 **둘뿐**이고
 *   트레이스를 받지 않는다 — ★**받을 수 없게 만든 것이 잠금의 절반**이다.
 * ★**못 ②** — 같은 사람 같은 날이면 **같은 배치**다(다시 섞지 않는다).
 *
 * ⚠️**이것은 표현이지 사실이 아니다** — 어느 카드가 어느 자리에 **놓이는가**는 사용자가 고르고,
 *   정·역은 `isReversed` 가 낸다. 이 함수는 **무엇을 어떤 차례로 내놓나**만 정한다.
 *
 * @param {string} personId 사람 id
 * @param {string} when 'YYYY-MM-DD'
 * @returns {string[]} 22 장의 카드 id — 그 사람 그 날의 배치
 */
export function deckOrder(personId, when) {
  if (!when) throw new TypeError('deckOrder: `when` is required — this engine never reads the clock');
  const next = rng(hashSeed(`deck:${String(personId ?? '')}:${dayIndex(when)}`));
  const out = [...MAJOR_IDS];
  /* Fisher–Yates — ⛔`Math.random` 0. 시드 하나에서만 뽑는다(불변 #3). */
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    const t = out[i]; out[i] = out[j]; out[j] = t;
  }
  return out;
}

/**
 * ★★**두 사람 덱(`pair-2`)의 id**(08장 덱 줄 다음 · 판정 `0284 §1` `coupleCards`).
 *
 * 08장 그대로: 「**두 사람 id 를 정렬해 이은 것**」 + `dayIndex(when)`.
 * ⇒ ★**누가 열어도 같은 쌍 같은 날은 같은 배치**다 — A 폰에서 B 를 고르든 B 폰에서 A 를 고르든.
 *   정렬이 그 대칭을 만든다(⛔부르는 쪽의 차례에 기대지 않는다).
 *
 * ⚠️★**이것은 `deckOrder` 의 인자일 뿐**이다 — 섞기 자체는 그대로고 **못 ①②도 그대로**다
 *   (판단 값을 안 본다 · 같은 쌍 같은 날이면 다시 안 섞인다).
 * ⚠️한 사람 덱과 **다른 경로**다 — `pairDeckId(a, b) !== a` 이므로 오늘 면 배치는 흔들리지 않는다.
 *
 * @param {string} idA @param {string} idB
 * @returns {string} 쌍의 덱 id
 */
export function pairDeckId(idA, idB) {
  const a = String(idA ?? '');
  const b = String(idB ?? '');
  if (!a || !b) throw new TypeError('pairDeckId: two person ids are required');
  /* ⛔`localeCompare` 를 안 쓴다 — 로케일이 차례를 바꾸면 **기기마다 다른 배치**가 된다(불변 #1). */
  return a <= b ? `${a}|${b}` : `${b}|${a}`;
}

/**
 * 면 × 카드 → 뜻 축 + 강도(08장 §5 · T4·T5).
 * @returns {{theme:string, axis:string, weight:'strong'|'plain'}}
 */
export function themeFor(card, face) {
  const axes = FACE_AXES[face] || FACE_AXES.today;
  if (axes.includes(card.theme.primary)) {
    return { theme: card.theme.primary, axis: THEME_TO_MEANING[card.theme.primary], weight: 'strong' };
  }
  const theme = axes.includes(card.theme.secondary) ? card.theme.secondary : FALLBACK_THEME;
  return { theme, axis: THEME_TO_MEANING[theme], weight: 'plain' };
}

/* ── T1 · 뽑기 ────────────────────────────────────────────────────────── */

/**
 * ★**스프레드 하나** — 자리마다 카드 하나 + 자리 쌍마다 조합 하나.
 *
 * @param {object} p
 * @param {'today-3'|'pair-2'} p.spread 면이 정한다(§2)
 * @param {string[]} p.picks 사용자가 고른 카드 id — 자리 순서와 같은 길이 · **비복원**
 * @param {string} p.when 'YYYY-MM-DD' — ⛔기본값 없음(`Date` 를 안 쓴다)
 * @param {string} p.personId 사람 id
 * @param {string} [p.face] 면(`today`·`lover`·`work`·`friend`·`couple`) — 없으면 스프레드 기본
 * @param {string|null} [p.question] 09장 `{q3}` 문구 키 — **여기서 만들지 않는다**(받아서 싣기만)
 * @param {string|null} [p.pickedAt] 고른 시각 ISO — ⛔엔진이 시계를 안 읽는다(부르는 쪽이 준다)
 * @returns {object} 08장 §6 `trace.tarot`
 */
export function drawSpread({ spread, picks, when, personId, face, question = null, pickedAt = null }) {
  const positionIds = SPREADS[spread];
  if (!positionIds) throw new TypeError(`drawSpread: unknown spread \`${spread}\``);
  if (!when) throw new TypeError('drawSpread: `when` is required — this engine never reads the clock');
  if (!Array.isArray(picks) || picks.length !== positionIds.length) {
    throw new TypeError(`drawSpread: \`picks\` must have ${positionIds.length} cards for \`${spread}\``);
  }
  if (new Set(picks).size !== picks.length) {
    throw new TypeError('drawSpread: a spread never holds the same card twice (no replacement)');
  }

  const usedFace = face || DEFAULT_FACE[spread];
  const person = String(personId ?? '');

  const cards = picks.map((id) => {
    const card = cardOf(id);
    if (!card) throw new TypeError(`drawSpread: unknown card \`${id}\``);
    return card;
  });

  const positions = positionIds.map((id, i) => {
    const card = cards[i];
    const reversed = isReversed(card.id, id, when, person);
    const { theme, axis, weight } = themeFor(card, usedFace);
    return {
      id,
      card: cardFactOf(card),
      reversed,
      // ★뜻은 **키**다 — 문장은 13장 팩이 채운다(엔진에 한글 0).
      meaningKey: card.meaning[reversed ? 'reversed' : 'upright'][axis],
      theme,
      weight,
    };
  });

  const combos = [];
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const special = specialOf(cards[i], cards[j]);
      const combo = { between: [positionIds[i], positionIds[j]] };
      // 특수 쌍은 **있을 때만** 붙는 칸이다 — 없다고 판정이 비지 않는다(§4).
      if (special) combo.special = special;
      combo.element = elementSignal(cards[i].element, cards[j].element);
      combo.direction = directionOf(cards[i], cards[j]);
      combo.polarity = polarityPairOf(cards[i], cards[j]);
      combos.push(combo);
    }
  }

  return {
    spread,
    face: usedFace,
    question,
    positions,
    combos,
    method: METHOD,
    /* 5-b **첫 선택 고정** — 두 번째 선택은 여기 못 들어온다(10장이 저장 · 잠금은 `judge.js` 함수 수준). */
    picked: { by: 'user', at: pickedAt, locked: true },
  };
}

/** 합류(§7)가 읽는 조합 — 오늘은 `motion↔next` · 궁합은 `aToB↔bToA`. */
export const FINAL_COMBO = Object.freeze({ 'today-3': ['motion', 'next'], 'pair-2': ['aToB', 'bToA'] });

/**
 * 스프레드에서 합류용 조합 하나를 집는다(없으면 `null`).
 * @param {object} tarot `drawSpread` 결과
 */
export function finalComboOf(tarot) {
  const want = FINAL_COMBO[tarot.spread];
  if (!want) return null;
  return tarot.combos.find((c) => c.between[0] === want[0] && c.between[1] === want[1]) || null;
}
