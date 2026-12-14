/**
 * LUMI — 궁합 면 문장 번갈아 고르기(2026-12-14 · design_1213b (f))
 *
 * 판정 하나에 문장이 하나뿐이라 날이 바뀌어도 같은 글자가 섰다. 걸음 팩의 원래 문장에 다른 표현
 * (`content/ko/_v2/couplealt.json` · 손으로 앉힌 팩)을 더해 날마다 하나씩 차례로 고른다.
 *
 * - 고르기는 화면 층의 일이다. 엔진 · 점수 · 시드 · 캐시키를 읽지도 바꾸지도 않는다(hashSeed 는 빌려 쓰는 문자열 해시).
 * - 소금 = 정렬한 두 사람 값(pairId) + 팩 키. 날짜는 해시에 넣지 않고 날 번호를 더한다
 *   → 후보가 N 개면 이어진 N 일 동안 겹치는 문장이 없다.
 * - 원래 문장은 후보 0번으로 남는다. 다른 표현이 없는 키(또는 팩을 못 실은 날)는 원래 문장이 선다.
 * @module web/v2CoupleRotate
 */
import { hashSeed } from '../engine/seed.js';

/** 다른 표현 팩 이름(web/v2Pack.js V2_PACKS). */
export const ALT_PACK = 'couplealt';

/** 다른 표현의 키 — n 은 1부터 빈틈 없이. */
export function altKey(key, n) {
  return `${ALT_PACK}.${key}.${n}`;
}

/** 'YYYY-MM-DD' → 1970-01-01 부터 센 날 번호. 꼴 밖이면 던진다(모르면 터진다). */
export function dayNumberOf(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
  if (!m) throw new Error(`v2CoupleRotate: bad date '${date}'`);
  return Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

/** 후보 count 개 중 그 날의 자리(0..count-1). */
export function rotationIndex(pairId, key, date, count) {
  if (typeof pairId !== 'string' || !pairId) throw new Error('v2CoupleRotate: pairId is required');
  if (!Number.isInteger(count) || count < 1) throw new Error(`v2CoupleRotate: bad count '${count}'`);
  return (hashSeed(`couple-copy:${pairId}:${key}`) + dayNumberOf(date)) % count;
}

/**
 * 그 날 설 문장 하나.
 * @param {string} base 걸음 팩의 원래 문장
 * @param {string} key 걸음 팩 키
 * @param {{alt:Record<string,string>|null, pairId:string, date:string}|null} rotation null 이면 원래 문장
 * @returns {string}
 */
export function rotateLine(base, key, rotation) {
  if (!rotation || !rotation.alt) return base;
  const lines = [base];
  for (let n = 1; typeof rotation.alt[altKey(key, n)] === 'string'; n += 1) lines.push(rotation.alt[altKey(key, n)]);
  return lines[rotationIndex(rotation.pairId, key, rotation.date, lines.length)];
}
