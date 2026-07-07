/**
 * O6 행동 카드 파일럿 — 조건 멘트 셀 순수 선택(DOM 없음·테스트 가능·AI 호출 0).
 *
 * freeze-safe: `mentWhen`(교차 신호 조건 풀) + `signals` 가 함께 주어질 때만 격리 스트림으로
 * composer.pickConditional 매치·픽. 매치 없음(null)/mentWhen 부재/signals 부재 → 기존 base
 * `ment` 인덱스 픽(바이트 동일 폴백). ★ 순수 규칙 조합뿐 — 모델 호출 없음.
 *
 * 불변 #1(엔진 미변경 — composer/seed 는 읽기만) · #2(텍스트는 콘텐츠 팩) · #3(격리 salt 결정론).
 *
 * @module web/actionMent
 */
import { pickConditional } from '../engine/composer.js';
import { rng, hashSeed } from '../engine/seed.js';

/**
 * 카테고리 행동 카드 셀 1개 선택(순수·결정론).
 *
 * @param {'bored'|'work'|'friend'} cat 카테고리 키(scenarioPack[cat]).
 * @param {object} scenarioPack loadScenarioPack 결과.
 * @param {number} seed base ment 인덱스 시드(=hashSeed(...)). 조건 스트림은 이 seed 로부터
 *   `mentwhen:<cat>:<seed>` 격리 파생(base 픽과 다른 스트림 → 상호 불간섭).
 * @param {object} [signals] 현재 축 키맵({zodiac,element,saju,star,tarot}+band).
 *   부재 → 조건 픽 생략 → 항상 base(freeze).
 * @returns {{line?:string, copy?:string}|null} 선택 셀(원본 참조) 또는 null(ment 부재).
 */
export function pickActionMentCell(cat, scenarioPack, seed, signals) {
  const block = scenarioPack && scenarioPack[cat] ? scenarioPack[cat] : null;
  if (!block) return null;

  // 조건 픽: mentWhen 풀 + signals 둘 다 있을 때만(격리 스트림). 매치 시 그 셀 반환.
  if (signals && Array.isArray(block.mentWhen) && block.mentWhen.length) {
    const rand = rng(hashSeed('mentwhen:' + cat + ':' + seed));
    const cell = pickConditional(rand, block.mentWhen, signals);
    if (cell) return cell;
  }

  // 폴백(freeze): 기존 base ment 인덱스 픽 — 바이트 동일.
  const ment = Array.isArray(block.ment) ? block.ment : [];
  if (ment.length === 0) return null;
  const idx = ((seed % ment.length) + ment.length) % ment.length;
  return ment[idx] || {};
}
