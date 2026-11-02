/**
 * (187)ⓐ 보강 — 손님 연령 문 폴백 하한을 **정의대로** 잠근다(qa-JG 판정 채택 · 구현에서 기대값을 빌리지 않는다).
 * joinConfigHang.test.js 는 min 을 fallbackMinAge(getCountry()) 로 구해 자기참조라 폴백 완화(13→10)·나라 무시·KR 고정을 못 잡았다.
 * 여기선 KR 13 · VN 16 · 모르는 나라 13 을 리터럴로 박고, locale/{kr,vn} config 의 minAge 를 파일에서 읽어 대조한다.
 *   J1 폴백 정의값 · J2 불변식(폴백 ≥ 각 나라 config minAge — 어긋나면 응답 전 문이 느슨해져 제출 결과가 뒤집힌다) ·
 *   J3 VN config 보류 중 15세 막힘·17세 통과(나라 무시/KR 고정 잡음) · J4 KR 늦은 config 전후 경계 판정 동일.
 * 못 보는 것: 단추 disabled DOM · 안내 줄 · 실서버(브라우저 층).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fallbackMinAge } from './settingsStore.js';
import { initI18n, getCountry } from './i18nClient.js';
// join.js 는 하한 약속(_guestMinAgeReady)을 모듈에 캐시한다 — 칸마다 새 사본으로 읽어 서로 오염시키지 않는다.
let _n = 0;
const freshJoin = () => import('./join.js?jaf=' + (++_n));

const cfgRaw = (dir) => JSON.parse(readFileSync(fileURLToPath(new URL(`../locale/${dir}/config.json`, import.meta.url)), 'utf8'));
const cfgMin = (dir) => cfgRaw(dir).minAge;
const settle = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); };
const iso = (age) => { const d = new Date(); return `${d.getFullYear() - age - 1}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ymd = (age, delta) => { const d = new Date(); d.setFullYear(d.getFullYear() - age); d.setDate(d.getDate() + delta); return d.toISOString().slice(0, 10); };

test('J1 폴백 하한 정의값 — KR 13 · VN 16 · 모르는 나라/미정 13', () => {
  assert.equal(fallbackMinAge('KR'), 13);
  assert.equal(fallbackMinAge('VN'), 16);
  for (const c of [undefined, null, '', 'XX', 'kr', 'vn']) assert.equal(fallbackMinAge(c), 13, String(c));
});

test('J2 불변식 — 폴백 하한 ≥ 각 나라 config minAge (config 정의값 KR 13 · VN 16 도 박는다)', () => {
  assert.equal(cfgMin('kr'), 13, 'locale/kr minAge');
  assert.equal(cfgMin('vn'), 16, 'locale/vn minAge');
  assert.ok(fallbackMinAge('KR') >= cfgMin('kr'), `KR 폴백 ${fallbackMinAge('KR')} < config ${cfgMin('kr')}`);
  assert.ok(fallbackMinAge('VN') >= cfgMin('vn'), `VN 폴백 ${fallbackMinAge('VN')} < config ${cfgMin('vn')}`);
});

test('J3 VN config 보류 — 만 15세 막힘 · 만 17세 통과', async () => {
  globalThis.fetch = async (u) => {
    if (String(u).includes('/config.json')) return new Promise(() => {});
    return { ok: true, json: async () => ({}) };
  };
  await initI18n('vi');
  const { guestAgeNote, primeGuestMinAge } = await freshJoin();
  assert.equal(getCountry(), 'VN');
  primeGuestMinAge();
  let a = null; guestAgeNote(iso(14)).then((v) => { a = { v }; });
  await settle();
  assert.ok(a, 'settle');
  assert.notEqual(a.v, null, 'VN 만 15세는 막혀야 한다');
  let b = null; guestAgeNote(iso(16)).then((v) => { b = { v }; });
  await settle();
  assert.ok(b && b.v === null, 'VN 만 17세 통과');
});

test('J4 KR 늦은 config — 경계(만 13 통과 · 만 12 막힘) 판정이 도착 전후 같다', async () => {
  await initI18n('ko');
  const { guestAgeNote, primeGuestMinAge } = await freshJoin();
  assert.equal(getCountry(), 'KR');
  const realKr = cfgRaw('kr');
  let release;
  globalThis.fetch = (u) => new Promise((r) => { release = () => r({ ok: true, json: async () => realKr }); });
  primeGuestMinAge();
  const cases = [ymd(13, -2), ymd(13, 2), ymd(12, -2)];
  const before = [];
  for (const c of cases) { let s = null; guestAgeNote(c).then((v) => { s = { v }; }); await settle(); assert.ok(s, 'settle'); before.push(s.v === null); }
  release(); await settle();
  const after = [];
  for (const c of cases) after.push((await guestAgeNote(c)) === null);
  assert.deepEqual(before, [true, false, false], '도착 전');
  assert.deepEqual(after, [true, false, false], '도착 후');
});
