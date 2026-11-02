/**
 * (187)ⓐ — config 무응답이어도 손님 합류 연령 문이 멈추지 않는다(판정 0393 §3-2 · 0394 행 JG).
 * 규칙: 제출 때 하한(locale config)이 아직 안 왔으면 `settingsStore` 폴백 하한으로 판정한다(새 상수 0 · 시간 상한 0).
 * 정정(0395 T-JG): 폴백 하한 == config minAge(KR 13 · VN 16)라 이 시험은 「폴백으로 판정」과 「config 를 기다림」을 결과로 못 가른다 —
 *   그 구멍은 `joinAgeFallback.test.js` J2(폴백 ≥ 각 나라 config minAge)가 정의값으로 잠근다(이 시험의 min 은 구현 호출 자기참조).
 * 본 범위: 문 함수 `guestAgeNote` 의 settle 여부와 판정(node · 브라우저 0). 못 보는 것: 단추 disabled DOM · 안내 줄 · 실서버 — RW 뒤 확인.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { guestAgeNote, primeGuestMinAge } from './join.js';
import { fallbackMinAge } from './settingsStore.js';
import { getCountry } from './i18nClient.js';

const settleWindow = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };

test('config 가 영영 안 끝나도 문이 settle 하고 폴백 하한으로 판정', async () => {
  globalThis.fetch = () => new Promise(() => {}); // 영영 보류
  primeGuestMinAge();
  const min = fallbackMinAge(getCountry());
  const d = new Date(); const y = d.getFullYear() - (min - 1);
  const young = `${y}-01-01`; const ok = `${d.getFullYear() - min - 1}-01-01`;
  let settled = null;
  guestAgeNote(young).then((v) => { settled = { v }; });
  await settleWindow();
  assert.ok(settled, '문이 settle 해야 한다(config 보류 중)');
  assert.notEqual(settled.v, null, '하한 미달 생일은 막힌다');
  let s2 = null;
  guestAgeNote(ok).then((v) => { s2 = { v }; });
  await settleWindow();
  assert.ok(s2 && s2.v === null, '하한 이상은 통과');
});
