/**
 * LUMI — **간지 이름**(04장 「간지 표기」 · 판정 `0286` §1-ⓑ)
 *
 * ★**왜 있나** — `0285 §A-4ⓑ` 로 올린 빈칸이다: 리포트 팩 문장이 `{pillar}`·`{dayStem}` 을 요구하는데
 *   **이 저장소 어디에도 간지 이름이 없었다**(팩·i18n·v1 전부 0 · 있는 것은 **번호**와 오행뿐).
 *   04장이 표기를 박았고(한글 · **한자 병기 0**), 그 스물둘을 `content/ko/_v2/ganji.json` 에 앉혔다.
 *
 * ★**규칙 두 줄**(04장 그대로):
 *   · **기둥 `{pillar}` = 천간 + 지지 두 자**(「갑자」)
 *   · **일간 `{dayStem}` = 천간 한 자 + 오행 한 자**(「갑목」) — ★오행 글자는 **i18n 에 이미 있다**
 *     (`element.wood` = 「목」 …) ⇒ ⛔새 문구 0. 오행 자체는 **엔진**이 낸다(`STEM_EL`).
 *
 * ⛔이 파일은 **글자를 만들지 않는다** — 팩과 i18n 에서 가져와 **잇기만** 한다(제4조: 표현은 사실을 옮긴다).
 * @module web/v2Ganji
 */
import { t } from './i18nClient.js';
import { STEM_EL } from '../engine/saju.js';

/** 이 지도가 쓰는 팩 이름 하나. */
export const PACK = 'ganji';

/** 천간 10 · 지지 12 — ⛔이름을 여기 적지 않는다(팩이 든다). 세는 자를 위해 **수만** 든다. */
export const STEM_COUNT = 10;
export const BRANCH_COUNT = 12;

const stemKey = (i) => `ganji.stem.${i}`;
const branchKey = (i) => `ganji.branch.${i}`;

/** 팩에서 한 자를 집는다 — ★모르면 터진다(빈 칸으로 안 때운다). */
function pick(pack, key) {
  const v = pack && pack[key];
  if (typeof v !== 'string' || !v) throw new Error(`v2Ganji: pack key missing '${key}'`);
  return v;
}

/**
 * ★**기둥 두 자** — 「갑자」(04장).
 * @param {Record<string,string>} pack `loadV2Pack('ganji')`
 * @param {{stem:number, branch:number}} pillar 트레이스의 기둥(★번호다)
 */
export function pillarName(pack, pillar) {
  if (!pillar || !Number.isInteger(pillar.stem) || !Number.isInteger(pillar.branch)) {
    throw new TypeError('v2Ganji: pillar needs integer stem/branch');
  }
  return joinName(pick(pack, stemKey(pillar.stem)), pick(pack, branchKey(pillar.branch)));
}

/** Hangul names are written together ("갑자"); Latin-script names take a space ("Giáp Tý"). */
function joinName(head, tail) {
  return /\p{Script=Hangul}/u.test(head) ? head + tail : `${head} ${tail}`;
}

/**
 * ★**일간 = 천간 + 오행** — 「갑목」(04장).
 *
 * ⚠️오행은 **엔진이 정한다**(`STEM_EL`) — ⛔여기서 천간→오행 표를 다시 만들지 않는다.
 * ⚠️★**오행 글자는 주입받는다**(`elementLabel`) — 기본값은 i18n(`element.<오행>`)이고
 *   그 키는 **이미 있던 것**이다(⛔새 문구 0). ★주입으로 둔 이유: `t()` 는 **브라우저 밖에서
 *   키를 그대로 돌려준다**(실측: 「갑element.wood」가 나왔다) ⇒ 시험은 **디스크 i18n** 을 넣어
 *   대조군으로 쓴다(같은 코드로 같은 답을 피한다).
 *
 * @param {Record<string,string>} pack `loadV2Pack('ganji')`
 * @param {number} dayStem 트레이스의 일간(★번호다)
 * @param {(el:string)=>string} [elementLabel] 오행 → 한 자
 */
export function dayStemName(pack, dayStem, elementLabel = (el) => t(`element.${el}`)) {
  if (!Number.isInteger(dayStem)) throw new TypeError('v2Ganji: dayStem must be an integer');
  const el = STEM_EL[dayStem];
  if (!el) throw new Error(`v2Ganji: engine has no element for stem ${dayStem}`);
  const label = elementLabel(el);
  /* ⛔오행 글자가 없거나 **키가 그대로 돌아오면** 번호·키를 쓰지 않는다 — 터뜨린다(조용한 오답 금지). */
  const stem = pick(pack, stemKey(dayStem));
  // Hangul pack: exactly one letter. Other scripts: a word, but never the echoed i18n key.
  const ok = typeof label === 'string' && !!label && label !== `element.${el}`
    && (!/\p{Script=Hangul}/u.test(stem) || [...label].length === 1);
  if (!ok) throw new Error(`v2Ganji: bad element label for '${el}' — got '${label}'`);
  return joinName(stem, label);
}
