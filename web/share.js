/**
 * LUMI — 공유 산출 (web glue · 빌드리스 ESM) ★ KPI: 공유율
 *
 * 보드/궁합 결과 → 9:16 공유카드 데이터 조립 + 이미지 산출(navigator.share / 다운로드).
 * capture.js(9:16 Canvas 렌더)·qr.js(재초대 QR)를 조합. 색/타입은 tokens.css(capture 내부).
 * 노출 문자열 전부 호출부가 t()/콘텐츠로 넘긴다(하드코딩 0). 이 모듈은 조립/산출만.
 *
 * @module web/share
 */
import { toBlob, toDataURL } from './capture.js';
import { toMatrix as qrToMatrix } from './qr.js';
import { memo } from './engineCache.js';
import { bestChemistryType } from '../engine/summon.js';

/** Chat results share their first sentence, never the conversation or a result object. */
export function chatShareSentence(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  const sentence = trimmed.match(/^(.+?[.!?。！？]+[”’"'」』)]*)(?:\s|$)/su)?.[1] || trimmed;
  // A missing substitution or a date is not a shareable result sentence.
  if (/[{}]/u.test(sentence) || /\d{4}\s*(?:[-./년])\s*\d{1,2}\s*(?:[-./월])\s*\d{1,2}/u.test(sentence)) return '';
  return sentence;
}

/** score → band(캡처 색 매핑용). 엔진 score.js 와 동일 경계(good 67+·caution 33-). */
function bandOf(score) {
  if (score >= 67) return 'good';
  if (score <= 33) return 'caution';
  return 'mid';
}

/**
 * 소환(최고 케미) 유형 산출 — 결정론이므로 memo 캐시(같은 zodiac·element → 동일 유형·재계산 0).
 * 엔진 bestChemistryType 은 순수(rng 미소비)이라 캐시 안전.
 * @param {import('../engine/types.d.ts').Person} person zodiac·element 보유
 * @returns {{zodiac:number, element:string}} 인덱스/키만(라벨은 호출부 summonLabel 소유)
 */
function summonTypeOf(person) {
  return memo(`summon:${person.zodiac}:${person.element}`, () => bestChemistryType(person));
}

/**
 * 보드 + 라벨 → capture.renderShareCard 데이터 조립.
 * bestMatch 카드를 headline, game 카드를 sub 로(없으면 첫 카드). 재초대 QR 포함.
 * @param {object} params
 * @param {object} params.board ChemistryBoard(cards·pairScores)
 * @param {object} [params.card] 특정 카드 공유(미지정=전체=bestMatch 대표)
 * @param {string} params.brand 브랜드(t('share.brand'))
 * @param {string} params.title 카드 제목(t())
 * @param {string} params.cta 재초대 CTA(t('share.cta'))
 * @param {string} params.joinUrl 재초대 딥링크(<origin>/join.html?room=<id>)
 * @param {(kind:string)=>string} params.kindLabel kind → 라벨(t())
 * @param {import('../engine/types.d.ts').Person[]} [params.people] 소환 유형 산출용 로스터
 *   (peopleFromRaw 결과 · zodiac/element 보유). 대표 페어 첫 멤버로 bestChemistryType 산출.
 * @param {(type:{zodiac:number,element:string})=>{headline?:string,sub?:string}} [params.summonLabel]
 *   소환 유형 → 표시 문자열(t('summon.line')·tail). 라벨/t() 는 전부 호출부 소유(하드코딩 0).
 *   people·summonLabel 이 모두 있고 대표 멤버를 찾으면 headline/sub 를 소환 라인으로 대체(F1a).
 * @returns {object} renderShareCard(canvas, data) 입력
 */
export function buildShareData({ board, card, brand, title, cta, joinUrl, kindLabel, people, summonLabel, situation }) {
  const cards = (board && Array.isArray(board.cards)) ? board.cards : [];
  const best = cards.find((c) => c.kind === 'bestMatch');
  const game = cards.find((c) => c.kind === 'game');

  // 대표 카드: 지정 카드 → bestMatch → 첫 카드.
  const primary = card || best || cards[0] || null;
  const headline = primary ? primary.line : '';
  const sub = game && (!card || game !== card) ? game.line : '';

  // 점수: 대표 페어의 pairScores(있으면). 카드 단위 공유 시 subjectIds 로 페어 점수 조회.
  let score = '';
  let band = 'mid';
  if (primary && Array.isArray(primary.subjectIds) && primary.subjectIds.length >= 2) {
    const key = [primary.subjectIds[0], primary.subjectIds[1]].sort().join('-');
    const s = board.pairScores && board.pairScores[key];
    if (typeof s === 'number') {
      score = s;
      band = bandOf(s);
    }
  }

  const data = {
    brand,
    title: primary && kindLabel ? kindLabel(primary.kind) : title,
    score,
    band,
    headline,
    sub,
    cta,
    situation, // W5-1 카테고리 공간색(카드 외곽 무드 · 데이터 아님)
  };

  // F1a 소환 카드 주입: 대표 페어 첫 멤버의 최고 케미 유형 → headline/sub 를 소환 라인으로.
  // people·summonLabel 이 있고 대표 멤버(zodiac/element)를 찾을 때만(없으면 기존 카드 라인 유지 → 회귀 0).
  if (Array.isArray(people) && typeof summonLabel === 'function' && primary && Array.isArray(primary.subjectIds) && primary.subjectIds.length) {
    const rep = people.find((p) => p && p.id === primary.subjectIds[0]);
    if (rep && typeof rep.zodiac === 'number' && rep.element) {
      const summon = summonLabel(summonTypeOf(rep));
      if (summon && summon.headline) data.headline = summon.headline;
      if (summon && summon.sub) data.sub = summon.sub;
    }
  }

  if (joinUrl) data.qrMatrix = qrToMatrix(joinUrl);
  return data;
}

/**
 * FP-V1 좌석맵 공유 데이터 조립(순수) — renderSeatingCard 입력 shape.
 * names 는 plan(person id 배열)을 표시명으로만 매핑(내부 id·생일 유입 0 · 제3자 최소).
 * plan 2 미만이면 null(호출부가 미렌더). DOM 미의존(Node 스모크 가능).
 * @param {object} params
 * @param {string[]} params.plan board.seatingPlan(정렬된 좌석 순서 person id 배열)
 * @param {(id:string)=>string} params.nameOf id → 표시명(displayPeople 파생 · 익명 폴백)
 * @param {string} params.brand 브랜드(t('share.brand'))
 * @param {string} params.title 제목(t('seat.title'))
 * @param {string} [params.headline] 핵심 라인(t('seat.shareHeadline'))
 * @param {string} params.cta 재초대 CTA(t('share.cta'))
 * @param {string} [params.joinUrl] 재초대 딥링크(join.html?room=<id>)
 * @returns {object|null} renderSeatingCard(canvas, data) 입력(2인 미만이면 null)
 */
export function buildSeatingShareData({ plan, nameOf, brand, title, headline, cta, joinUrl, situation }) {
  if (!Array.isArray(plan) || plan.length < 2) return null;
  const names = plan.map((id) => nameOf(id));
  const data = { brand, title, headline, names, cta, situation };
  if (joinUrl) data.qrMatrix = qrToMatrix(joinUrl);
  return data;
}

/**
 * FP-V2/V3 소환·재소집 공유 데이터 조립(순수) — renderShareCard 입력 shape(점수 없음).
 * summonLabel(summonType) → {headline, sub} 로 라인 산출(라벨/t() 는 호출부 소유 · 하드코딩 0).
 * 제3자 데이터 유입 0(summonType=인덱스/키만 · person 원시 필드 미참조). DOM 미의존.
 * @param {object} params
 * @param {{zodiac:number,element:string}} params.summonType summonTypeOf 결과(bestChemistryType)
 * @param {(type:{zodiac:number,element:string})=>{headline?:string,sub?:string}} params.summonLabel
 *   소환 유형 → 표시 문자열(t('summon.line')·tail 또는 재소집 문구).
 * @param {string} params.brand 브랜드(t('share.brand'))
 * @param {string} params.title 제목(t('summon.title')·t('party.title'))
 * @param {string} params.cta CTA(t('summon.cta')·t('share.cta'))
 * @param {string} [params.joinUrl] 재초대 딥링크(join.html?room=<id>)
 * @returns {object} renderShareCard(canvas, data) 입력
 */
export function buildSummonShareData({ summonType, summonLabel, brand, title, cta, joinUrl, situation }) {
  const label = (typeof summonLabel === 'function' ? summonLabel(summonType) : summonLabel) || {};
  const data = { brand, title, headline: label.headline || '', sub: label.sub || '', cta, situation };
  if (joinUrl) data.qrMatrix = qrToMatrix(joinUrl);
  return data;
}

/**
 * canvas 이미지를 navigator.share(files) 로 공유, 미지원이면 다운로드 폴백.
 * @param {HTMLCanvasElement} canvas 렌더된 9:16 카드
 * @param {{fileName?:string, shareTitle?:string, shareText?:string}} [opts]
 * @returns {Promise<'shared'|'downloaded'|'cancelled'>} 결과(계측용)
 */
export async function shareOrDownload(canvas, opts = {}) {
  const fileName = opts.fileName || 'lumi-card.png';
  const blob = await toBlob(canvas, 'image/png');

  // Web Share API(파일) 지원 시 우선.
  if (
    blob &&
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File === 'function'
  ) {
    const file = new File([blob], fileName, { type: 'image/png' });
    const payload = { files: [file], title: opts.shareTitle, text: opts.shareText };
    const canShareFiles =
      typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] });
    if (canShareFiles) {
      try {
        await navigator.share(payload);
        return 'shared';
      } catch (e) {
        // 사용자 취소(AbortError) → 폴백 없이 종료(계측만).
        if (e && e.name === 'AbortError') return 'cancelled';
        // 그 외 실패 → 다운로드 폴백.
      }
    }
  }

  downloadCard(canvas, fileName, blob);
  return 'downloaded';
}

/**
 * canvas → 이미지 다운로드(<a download>). blob 있으면 objectURL, 없으면 dataURL.
 * @param {HTMLCanvasElement} canvas
 * @param {string} [fileName]
 * @param {Blob|null} [blob] 이미 만든 blob(재사용)
 */
export function downloadCard(canvas, fileName = 'lumi-card.png', blob = null) {
  if (typeof document === 'undefined') return;
  const a = document.createElement('a');
  a.download = fileName;
  let objectUrl = null;
  if (blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    objectUrl = URL.createObjectURL(blob);
    a.href = objectUrl;
  } else {
    a.href = toDataURL(canvas, 'image/png');
  }
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (objectUrl && typeof URL.revokeObjectURL === 'function') {
    // 다음 tick 에 해제(다운로드 트리거 후).
    setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
  }
}
