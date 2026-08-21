/**
 * ★**표현된 거부가 도착하는가** — 매운맛 옵트아웃 전수 유닛(지시 0072 조건 1).
 *
 * ★★**동의가 없는 것보다 나쁜 것은, 표현된 거부가 도착하지 않는 것이다.**
 *   앞은 미비이고 **뒤는 배신**이다(`0072 §1`).
 *
 * 실사고: `lumi:spicyOptOut` 은 `web/app.js` 에서만 읽혔고 **`web/join.js` 는
 *   `settingsStore` 를 수입조차 안 했다.** 게스트가 자기 기기에서 껐는데
 *   **게스트 화면의 `villain` 은 안 꺼졌다.** 설정 카피는 「**어디서도** 나오지 않아요」라고 약속한다.
 *
 * 잠그는 것:
 *   ① `computeBoard` 가 **거부를 존중한다** — 방 플래그가 켜져 있어도 이 기기에서 꺼져 있으면 `villain` 0
 *   ② **캐시가 거부를 덮지 않는다** — 같은 방·같은 멤버라도 옵트아웃 상태가 다르면 다른 결과
 *   ③ **거부는 방 플래그를 못 켜는 것이 아니라 내 화면에 안 뜨게 하는 것**이다(호스트 화면은 별개 기기)
 *
 * ⚠️ **이 유닛이 안 보는 것**: 실제 DOM 렌더·서버 플래그 왕복은 안 본다(`computeBoard` 반환값까지).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/chemistry.json'), 'utf8'));

/* ── localStorage 목 — `settingsStore` 가 `globalThis.localStorage` 를 본다. ── */
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const { computeBoard } = await import('./boardView.js');
const { setSpicyOptOut, isSpicyOptedOut } = await import('./settingsStore.js');

const room = (n, id) => ({
  id,
  closeFriends: true,      // ★방 플래그는 **켜져 있다**(호스트가 켰다)
  members: Array.from({ length: n }, (_, i) => ({
    id: `m${i}`, nickname: `P${i}`, birth: `199${i % 10}-0${(i % 9) + 1}-1${i % 9}`,
  })),
});
const pack = { chemistry: PACK };
const villainsIn = (b) => b.cards.filter((c) => c.kind === 'villain').length;

test('S1 ★거부 안 했으면 방 플래그대로 — `villain` 이 뜬다(대조군)', () => {
  setSpicyOptOut(false);
  assert.equal(isSpicyOptedOut(), false);
  const b = computeBoard(room(6, 'r-optout-1'), pack, { closeFriends: true });
  assert.equal(villainsIn(b), 1, '거부가 없으면 방 플래그를 따른다 — 이게 안 뜨면 이 유닛이 무의미하다');
});

test('S2 ★★거부했으면 **내 화면엔 안 뜬다** — 방 플래그가 켜져 있어도', () => {
  setSpicyOptOut(true);
  assert.equal(isSpicyOptedOut(), true);
  const b = computeBoard(room(6, 'r-optout-2'), pack, { closeFriends: true });
  assert.equal(villainsIn(b), 0,
    '★표현된 거부가 도착하지 않았다 — 설정은 「어디서도 나오지 않아요」라고 약속한다');
  // 나머지 카드는 그대로다 — 거부는 **매운맛만** 끈다(보드를 죽이지 않는다).
  assert.ok(b.cards.some((c) => c.kind === 'mvp'), '거부가 보드 전체를 끄면 안 된다');
  assert.ok(b.cards.some((c) => c.kind === 'breaker'));
});

test('S3 ★캐시가 거부를 덮지 않는다 — 같은 방을 끄기 전/후로 계산', () => {
  const r = room(6, 'r-optout-3');
  setSpicyOptOut(false);
  const on = computeBoard(r, pack, { closeFriends: true });
  setSpicyOptOut(true);
  const off = computeBoard(r, pack, { closeFriends: true });
  assert.equal(villainsIn(on), 1);
  assert.equal(villainsIn(off), 0, '★memo 키에 옵트아웃이 안 들어가면 껐는데 옛 결과가 나온다');
});

test('S4 ★거부는 `closeFriends:false` 와 **같은 결과**를 낸다(별도 분기 아님)', () => {
  const r = room(6, 'r-optout-4');
  setSpicyOptOut(false);
  const plain = computeBoard(r, pack, { closeFriends: false });
  setSpicyOptOut(true);
  const refused = computeBoard(r, pack, { closeFriends: true });
  assert.deepEqual(refused.cards.map((c) => c.kind), plain.cards.map((c) => c.kind),
    '거부한 화면은 매운맛을 안 켠 화면과 같아야 한다 — 제3의 상태를 만들지 않는다');
});

test('S5 ★전수 — `settingsStore` 를 읽는 진입 모듈(정적 증명)', () => {
  /* 조건 1ⓓ. 진입 모듈은 셋이다: `web/app.js`(index.html) · `web/join.js`(join.html) ·
   *   `web/landing.js`(c.html). ★**각 화면이 무엇을 읽어야 하는지는 화면마다 다르다** —
   *   연령 게이트는 게스트 **면제**가 선언돼 있고(W6 「join 게스트 온보딩 면제」),
   *   매운맛 거부는 **면제가 없다**(카피가 「어디서도」라고 약속한다). */
  const read = (p) => readFileSync(join(ROOT, p), 'utf8');
  const boardView = read('web/boardView.js');
  assert.match(boardView, /isSpicyOptedOut/,
    '★`computeBoard` 가 깔때기다 — 여기서 읽으면 호스트·게스트 양쪽이 한 번에 덮인다');
  // ★`landing.js` 는 보드를 안 그린다 — **대상이 아니라는 것을 수로 남긴다**(0 이 「안 봤다」가 되지 않게).
  const landing = read('web/landing.js');
  assert.equal(/villain|closeFriends|computeBoard/.test(landing), false,
    '`landing.js` 가 보드를 그리기 시작하면 이 축에 들어온다');
});
