/**
 * Yeona — 관계 다축 집계 (포터블 JS · 국가·로케일 무관) ★ P1 R1~R5
 *
 * 두 사람의 생년월일만으로 5개 설명 축(띠합·오행방향·사주합·별자리원소·관계타로)을
 * 각각 계산하고, content/{locale}/relation-axes.json 풀에서 시드로 라인을 뽑아 붙인다.
 * 기존 generatePairwise/generateReport/generateBoard 의 산식·시드는 절대 건드리지 않는다 —
 * 텍스트 픽 스트림은 'relaxes:'+ctx, 타로 스트림은 'reltarot:'+ctx 로 완전히 분리(불변 #3·회귀0).
 *
 * 순수·결정론·대칭: id 로 정렬해 (a,b)==(b,a). 텍스트·한글 0(pack 이 소유). 팩 없으면 text=''.
 *
 * @module engine/relationAxes
 * @typedef {import('./types').Person} Person
 * @typedef {import('./types').RelationAxis} RelationAxis
 * @typedef {import('./types').RelationAxesResult} RelationAxesResult
 * @typedef {import('./types').RelationAxesPack} RelationAxesPack
 */

import { pairSeed, rng, withSituation } from './seed.js';
import { personFromRaw } from './person.js';
import { elementDirection } from './element.js';
import { zodiacHarmony } from './zodiacHarmony.js';
import { starSign, starElementRelation } from './starsign.js';
import { drawPairTarot } from './tarot.js';
import { sajuProfile } from './saju.js';
import { fillTemplate } from './template.js';

/**
 * 두 사주 프로필의 오행 상보성(R3). dominant/lacking 을 맞대어 보완/증폭을 판정.
 * 대칭: a/b 를 바꿔도 같은 키(complement/amplify 는 자명 대칭, partial 은 OR).
 * @param {ReturnType<typeof sajuProfile>} pa 정렬상 A 사주 프로필
 * @param {ReturnType<typeof sajuProfile>} pb 정렬상 B 사주 프로필
 * @returns {{key:'complement'|'partialComplement'|'amplify'|'neutral', aDominant:string, bDominant:string}} 합 키
 */
function sajuComplement(pa, pb) {
  const aDom = pa.dominant;
  const bDom = pb.dominant;
  const aLack = pa.lacking;
  const bLack = pb.lacking;

  const aFillsB = bLack === aDom; // A 의 강점이 B 의 약점을 채운다
  const bFillsA = aLack === bDom; // B 의 강점이 A 의 약점을 채운다

  let key;
  if (aFillsB && bFillsA) key = 'complement';
  else if (aFillsB || bFillsA) key = 'partialComplement';
  else if (aDom === bDom) key = 'amplify';
  else key = 'neutral';

  return { key, aDominant: aDom, bDominant: bDom };
}

/**
 * pack['relation-axes'][axis][key] 풀에서 시드로 한 라인을 뽑아 {A}{B} 치환.
 * 풀이 없거나 비면 '' (하위호환·크래시0).
 * @param {() => number} rand 축별 순차 소비 난수
 * @param {object|null} axesPack pack['relation-axes']
 * @param {string} axis 축 키('zodiac'|'element'|'saju'|'star'|'tarot')
 * @param {string} poolKey 관계 키(그 축의 하위 풀 키)
 * @param {Person} a 정렬상 A
 * @param {Person} b 정렬상 B
 * @returns {string} 치환된 라인('' 폴백)
 */
function pickAxisText(rand, axesPack, axis, poolKey, a, b) {
  const byAxis = (axesPack && axesPack[axis]) || null;
  const pool = byAxis && Array.isArray(byAxis[poolKey]) ? byAxis[poolKey] : null;
  if (!pool || pool.length === 0) return '';
  const tpl = pool[Math.floor(rand() * pool.length)];
  return fillTemplate(tpl, a, b);
}

/**
 * 두 사람의 관계 5축 "키"만 산출(텍스트·pack·rng 無). 순수·결정론·정렬대칭.
 * 축 순서 고정: zodiac·element·saju·star·tarot. tarot 은 card·reversed 도 함께 반환.
 * 이 키셋이 유료 리포트(generateReport reasons)와 무료(relationAxes text)의 단일 진실원 —
 * content/{locale}/report.json reasons·relation-axes.json 풀 키가 여기에 의존한다.
 * leaf 모듈(zodiacHarmony·elementDirection·starElementRelation/starSign·sajuComplement·
 * drawPairTarot)만 소비 → relationship.js 와 순환 없음(불변 #1·P4 D5).
 *
 * @param {Person} a 한쪽 사람(RawMember 도 방어 파생)
 * @param {Person} b 다른쪽 사람
 * @param {string} [ctx] 컨텍스트(타로 키 스트림용; 미지정도 결정론)
 * @returns {Array<{axis:string, key:string, card?:string, reversed?:boolean}>} 축 순서 고정 키 목록
 */
export function relationAxisKeys(a, b, ctx) {
  const pa = personFromRaw(a);
  const pb = personFromRaw(b);

  // 정렬로 대칭(generatePairwise·relationAxes 와 동일 규약): A/B 순서 고정.
  const [first, second] = [pa, pb].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));

  const zh = zodiacHarmony(first.zodiac, second.zodiac); // R1 띠합
  const ed = elementDirection(first.element, second.element); // R2 오행 방향
  // R3 사주 합 — self 가 생시(birthHour) 보유 시 4주로 정밀화(부재 시 undefined → 3주 동결).
  const sc = sajuComplement(sajuProfile(first.birth, first.birthHour), sajuProfile(second.birth, second.birthHour));
  const sr = starElementRelation(starSign(first.birth), starSign(second.birth)); // R4 별자리 원소
  const tarot = drawPairTarot(first.id, second.id, ctx); // R5 관계 타로(reltarot: 스트림)

  return [
    { axis: 'zodiac', key: zh.key },
    { axis: 'element', key: ed.key },
    { axis: 'saju', key: sc.key },
    { axis: 'star', key: sr.key },
    { axis: 'tarot', key: tarot.reversed ? 'reversed' : 'upright', card: tarot.card, reversed: tarot.reversed },
  ];
}

/**
 * 두 사람의 관계 5축 집계. 생년월일만으로 전 축 결정론·대칭.
 * 축 키는 relationAxisKeys 로 확정(DRY·단일 진실원), 그 위에 pack 텍스트를 얹는다.
 * @param {Person} a 한쪽 사람(RawMember 도 방어 파생)
 * @param {Person} b 다른쪽 사람
 * @param {string} ctx 컨텍스트(roomId·date 또는 임의 문자열)
 * @param {object} [pack] 로드된 content/{locale} 콘텐츠 팩(pack['relation-axes'] 사용)
 * @param {import('./types').Situation} [situation] (optional) 상황 축 — 텍스트/타로 픽 salt 에만
 *   반영(withSituation). 구조적 등급(띠합·오행방향·사주합·별자리원소 = birth-fact)은 상황 무관 불변.
 *   부재 → relaxes:/reltarot: salt 문자열 레거시와 동일(freeze).
 * @returns {RelationAxesResult} 축 목록
 */
export function relationAxes(a, b, ctx, pack, situation) {
  const pa = personFromRaw(a);
  const pb = personFromRaw(b);

  // 정렬로 대칭(generatePairwise 와 동일 규약): A/B 순서 고정.
  const [first, second] = [pa, pb].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0));

  // situation 을 ctx 접미 salt 로 병합 — 부재 → ctx 그대로(freeze).
  // 텍스트 픽(relaxes:)·타로 픽(reltarot: via relationAxisKeys)만 분기, 구조 키는 birth-fact 불변.
  const sctx = withSituation(ctx, situation);

  // 텍스트 픽 전용 독립 스트림 — 기존 rng 소비(궁합·리포트·보드)에 불간섭.
  // 축 순서대로 순차 소비하므로 relationAxisKeys 순서와 반드시 일치(출력 불변).
  const rand = rng(pairSeed(first.id, second.id, `relaxes:${sctx}`));

  const axesPack = (pack && pack['relation-axes']) || null;

  return {
    axes: relationAxisKeys(first, second, sctx).map((k) => {
      const text = pickAxisText(rand, axesPack, k.axis, k.key, first, second);
      return k.axis === 'tarot'
        ? { axis: 'tarot', key: k.key, card: k.card, reversed: k.reversed, text }
        : { axis: k.axis, key: k.key, text };
    }),
  };
}
