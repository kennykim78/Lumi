/**
 * 「나」의 음력 메타 `lumi:selfBirthCal` — 저장 · 읽기 · 도장 · v2 입력(판정 `0360` §3 O1 · §9 Q-4 · §11-5 · L1 ⓒ ⓕ).
 *
 *   B1 ★양력 사용자는 키를 안 만든다 — 메타 없음/양력 메타 저장 = 키 0(L1 ⓕ 2 · 키 집합이 HEAD 와 같다).
 *   B2 음력 메타 = 로컬 JSON 하나 · 읽으면 같은 값 · 저장된 양력(`lumi:selfBirth`)과 짝이 안 맞으면 버린다(읽기만 · 지우지 않음).
 *   B3 `clearSelfMemory` 가 메모리 폴백까지 지운다(삭제 = `lumi:` 접두 · 폴백은 이 함수).
 *   B4 ★`selfStamp()` — 메타 없음 = 옛 두 칸 도장(바이트 동일 · 정의로 다시 계산) · 음력 메타 = `stampOf(person, meta)`.
 *   B5 v2 「나」 입력 — 메타 없음 = `{birth, hour}` 그대로(키 집합까지) · 음력 = `judgeInputOf` 꼴 + `cal`
 *      · 윤달 몰라요(두 후보) = `birthCandidates` · 덱 시드에 쓰는 `birth` = 저장 양력(평달 후보 · D-3).
 *   B6 서버로 나가는 생일 = 양력 하나 — 메타는 `getSelfBirth()` / `getSelfPerson()` 를 안 바꾼다.
 * ⚠️안 보는 것: 화면(`web/selfBirthField.test.js`) · 저장소가 막힌 브라우저(폴백 경로는 B3 만).
 */
import test from 'node:test';
import assert from 'node:assert/strict';

/* ── 가짜 저장소(모듈 적재 전에 세운다) ───────────────────────────── */
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => { store.set(k, String(v)); },
  removeItem: (k) => { store.delete(k); },
  clear: () => store.clear(),
  key: (i) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
};

const identity = await import('./identity.js');
const { selfStamp, stampOf } = await import('./selfStamp.js');
const { readBirthEntry, lunarTableFor, v2PersonOf } = await import('./lunarCalendar.js');
const { hashSeed } = await import('../engine/seed.js');

const KEY = 'lumi:selfBirthCal';
const TABLE = lunarTableFor('KR');
const oldStamp = (birth, hour) => hashSeed([birth ?? '-', Number.isInteger(hour) ? String(hour) : '-']
  .join(String.fromCharCode(0))).toString(36);
const reset = () => { store.clear(); identity.clearSelfMemory(); };
const saveSelf = (birth) => identity.getSoloUser(birth, { today: '2026-08-05' });

test('B1 solar users never create the key', () => {
  reset();
  saveSelf('1990-05-17');
  identity.setSelfBirthCal(null);
  identity.setSelfBirthCal({ v: 1, cal: 'solar' });
  assert.equal(store.has(KEY), false);
  assert.deepEqual([...store.keys()].filter((k) => k.startsWith('lumi:')).sort(), ['lumi:anonId', 'lumi:selfBirth']);
  assert.equal(identity.getSelfBirthCal(), null);
});

test('B2 a lunar meta is stored as one local JSON · dropped on read when the stored solar no longer matches', () => {
  reset();
  const r = readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap: null }, TABLE);
  saveSelf(r.birth);
  identity.setSelfBirthCal(r.meta);
  assert.deepEqual(JSON.parse(store.get(KEY)), r.meta);
  assert.deepEqual(identity.getSelfBirthCal(), r.meta);
  // 다른 길(v1 폼)이 양력을 바꿨다 → 메타는 낡았다 — 읽지 않는다(지우지도 않는다 · 읽기만)
  saveSelf('1990-05-17');
  assert.equal(identity.getSelfBirthCal(), null);
  assert.ok(store.has(KEY));
  // 고친 꼴 · 깨진 JSON = 없음
  store.set(KEY, '{not json');
  saveSelf(r.birth);
  assert.equal(identity.getSelfBirthCal(), null);
  // 양력으로 다시 고르면 키를 지운다
  identity.setSelfBirthCal(r.meta);
  identity.setSelfBirthCal(null);
  assert.equal(store.has(KEY), false);
});

test('B3 clearSelfMemory wipes the memory fallback too', () => {
  reset();
  const r = readBirthEntry({ text: '1990.03.15', cal: 'lunar', leap: false }, TABLE);
  saveSelf(r.birth);
  identity.setSelfBirthCal(r.meta);
  store.clear();                      // 저장소가 지워졌다(삭제) — 폴백만 남는다
  identity.clearSelfMemory();
  assert.equal(identity.getSelfBirthCal(), null);
});

test('B4 selfStamp — no meta = the old two-cell stamp · lunar meta = stampOf(person, meta)', () => {
  reset();
  saveSelf('1990-05-17');
  identity.setSelfBirthHour(10);
  assert.equal(selfStamp(), oldStamp('1990-05-17', 10));
  const r = readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap: true }, TABLE);
  saveSelf(r.birth);
  identity.setSelfBirthCal(r.meta);
  assert.equal(selfStamp(), stampOf({ birth: r.birth, hour: 10 }, r.meta));
  assert.notEqual(selfStamp(), oldStamp(r.birth, 10));
});

test('B5 the v2 self input — solar = {birth, hour} as is · lunar = judgeInputOf shape + cal', () => {
  assert.deepEqual(v2PersonOf({ birth: '1990-05-17', hour: 10, cal: null }), { birth: '1990-05-17', hour: 10 });
  assert.deepEqual(Object.keys(v2PersonOf({ birth: '1990-05-17', hour: undefined, cal: null })), ['birth', 'hour']);
  const unk = readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap: null }, TABLE);
  const p = v2PersonOf({ birth: unk.birth, hour: undefined, cal: unk.meta });
  assert.equal(p.birth, unk.birth, '덱 시드 = 저장 양력(평달 후보)');
  assert.equal(p.calendar, 'lunar');
  assert.equal(p.leapMonth, null);
  assert.equal(p.lunarDate, '1995-08-15');
  assert.equal(p.birthCandidates.length, 2);
  assert.equal(p.birthCandidates[0], unk.birth);
  assert.deepEqual(p.cal, unk.meta);
  const yes = readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap: true }, TABLE);
  const q = v2PersonOf({ birth: yes.birth, hour: 3, cal: yes.meta });
  assert.equal(q.leapMonth, true);
  assert.equal(q.birthCandidates, undefined);
});

test('B6 the birth that leaves the device stays one solar date', () => {
  reset();
  const r = readBirthEntry({ text: '1995.08.15', cal: 'lunar', leap: null }, TABLE);
  saveSelf(r.birth);
  identity.setSelfBirthCal(r.meta);
  assert.equal(identity.getSelfBirth(), r.birth);
  assert.equal(identity.getSelfPerson().birth, r.birth);
  assert.equal(JSON.stringify(identity.getSelfPerson()).includes('lunar'), false);
});
