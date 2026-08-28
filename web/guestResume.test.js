/**
 * ★★**코드로 들어온 게스트도 자기 방으로 돌아온다 — 잠금 셋**(2026-08-28 · 지시 `0108` 조건 1ⓒ).
 *
 * 실측(`0107` §D): 딥링크 게스트는 남고 **코드 게스트는 못 돌아왔다.**
 * ★**같은 사람이 어떤 문으로 들어왔느냐로 다르게 대접받는 것은 설계가 아니다**(감독 판정 `0108 §2ⓑ`).
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — 핸들 정책을 **실제 함수에 대고**(`roomClient` 를 그대로 불러) 확인한다 ·
 *     저장소가 **세션인가**(가짜 저장소로 관측) · `join.js` 배선(소스 모양).
 *   · ⛔**안 본다** — 실브라우저. 「세 갈래가 리로드 뒤 다 돌아온다」의 근거는 이 파일이 아니라
 *     `_workspace/0108/three-roles-1.txt` 다(`reload()` 로만 쟀다).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

/* ── 가짜 저장소 — **어느 저장소를 썼는지까지** 본다(그게 프라이버시 결정의 축이다) ── */
const mkStore = () => {
  const m = new Map();
  return {
    _m: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    get length() { return m.size; },
  };
};
globalThis.sessionStorage = mkStore();
globalThis.localStorage = mkStore();

const { rememberActiveRoom, recallActiveRoom, forgetActiveRoom } = await import('./roomClient.js');

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const JOIN = readFileSync(pjoin(ROOT, 'web/join.js'), 'utf8');
const CLIENT = readFileSync(pjoin(ROOT, 'web/roomClient.js'), 'utf8');

beforeEach(() => {
  globalThis.sessionStorage = mkStore();
  globalThis.localStorage = mkStore();
});

test('GR1 ① 적어 두면 리로드에서 찾아온다', () => {
  rememberActiveRoom('room-abc');
  assert.equal(recallActiveRoom(), 'room-abc');
  // 적은 적이 없으면 없다 — 「아무 방이나」로 데려가지 않는다.
  forgetActiveRoom();
  assert.equal(recallActiveRoom(), null);
});

test('GR2 ② 만료·부서진 것은 안 돌아온다(대조군) — 그리고 **읽는 쪽이 버린다**', () => {
  rememberActiveRoom('room-abc');
  // 만료시킨다 — 탭이 6시간 넘게 열려 있던 경우.
  const raw = JSON.parse(sessionStorage.getItem('lumi:activeRoom'));
  sessionStorage.setItem('lumi:activeRoom', JSON.stringify({ ...raw, expiresAt: Date.now() - 1 }));
  assert.equal(recallActiveRoom(), null, '★만료된 방으로 데려간다 — 그건 막다른 길이다');
  assert.equal(sessionStorage.getItem('lumi:activeRoom'), null,
    '★읽는 쪽이 안 버리면 다음 읽기에서 또 만난다');

  for (const bad of ['{', 'null', '{"roomId":""}', '{"roomId":"r"}', '{"expiresAt":1}',
    JSON.stringify({ roomId: 'r', expiresAt: '9999999999999' })]) {
    sessionStorage.setItem('lumi:activeRoom', bad);
    assert.equal(recallActiveRoom(), null, `★모양이 깨진 값(${bad})에 화면이 깨진다`);
  }
  // 판이 끝나거나 방이 사라지면 지운다.
  rememberActiveRoom('room-x');
  forgetActiveRoom();
  assert.equal(recallActiveRoom(), null);
});

test('GR3 ③ ★세션에만 남는다 — `localStorage` 방 흔적 0(프라이버시 결정 유지)', () => {
  rememberActiveRoom('room-abc');
  assert.ok(sessionStorage.getItem('lumi:activeRoom'), '세션에 안 남기면 리로드를 못 견딘다');
  /* ★★**키 전수 스캔**(`0107` 이 한 그대로) — 「안 썼다」를 이름 하나로 재지 않는다. */
  const leaked = [...localStorage._m.keys()].filter((k) => /room|party|member|active/i.test(k));
  assert.deepEqual(leaked, [], '★방 흔적이 기기에 영속으로 남았다 — 프라이버시 결정 위반');
  assert.ok(!/localStorage[^\n]*ACTIVE_ROOM_KEY/.test(CLIENT), '★소스에서도 영속 저장을 쓰면 안 된다');
});

test('GR4 ★호스트와 **같은 형태**다 — 같은 결정이 같게 적용되는가', () => {
  const APP = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');
  /* ★코드 재사용이 목적이 아니라 **같은 결정이 같게 적용되는 것**이 목적이다(감독 판정).
   *   그래서 「같은 함수를 쓴다」가 아니라 **「같은 성질을 갖는다」**를 잠근다. */
  for (const [what, re] of [
    ['세션 저장', /sessionStorage\.setItem\(ACTIVE_(PARTY|ROOM)_KEY/],
    ['세션 삭제', /sessionStorage\.removeItem\(ACTIVE_(PARTY|ROOM)_KEY/],
    ['만료 동봉', /expiresAt: Date\.now\(\) \+ ACTIVE_(PARTY|ROOM)_TTL_MS/],
    ['읽는 쪽 만료', /expiresAt > Date\.now\(\)/],
  ]) {
    assert.match(APP, re, `호스트에 ${what} 이 없다`);
    assert.match(CLIENT, re, `게스트에 ${what} 이 없다 — ★두 역할에 다르게 적용되면 그건 결정이 아니라 우연이다`);
  }
  // 수명도 같아야 한다 — 방 TTL(6h)에 맞춘다.
  const ttl = (s) => (s.match(/ACTIVE_(?:PARTY|ROOM)_TTL_MS = ([^;]+);/) || [])[1];
  assert.equal(ttl(APP), ttl(CLIENT), `수명이 다르다: 호스트 ${ttl(APP)} ↔ 게스트 ${ttl(CLIENT)}`);
});

test('GR5 ★배선 — 합류에 적고, 방이 사라지면 지우고, 부팅에서 꺼낸다', () => {
  const i = JOIN.indexOf('export async function boot()');
  assert.ok(i > 0, 'boot 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const boot = JOIN.slice(i);
  assert.ok(boot.length > 300, '구간이 비었다 — 빈 구간은 무엇이든 통과시킨다');
  assert.match(boot, /recallActiveRoom\(\)/, '★부팅이 세션의 방을 안 꺼낸다 — 코드 게스트가 못 돌아온다');
  assert.match(boot, /recallMember\(last\)/,
    '★방만 알고 `memberId` 를 안 보면 **다시 합류**시켜야 하는데 대기 화면으로 보낸다');
  assert.match(JOIN, /rememberActiveRoom\(res\.roomId\)/, '합류에서 안 적는다');
  assert.match(JOIN, /forgetActiveRoom\(\)/, '★방이 사라져도 안 지운다 — 다음 리로드가 죽은 방으로 간다');
  /* ⚠️★**돌려 쓰기에서는 적지 않는다** — 그 사람은 이 기기의 정체가 아니다(A3 계약).
   *   `plan.advance` 가 위에서 `return` 하므로 `rememberActiveRoom` 뒤에 온다. */
  const advance = JOIN.indexOf('if (plan.advance)');
  const remember = JOIN.indexOf('rememberActiveRoom(res.roomId)');
  assert.ok(advance > 0 && remember > advance,
    '★돌려 쓰기 분기보다 앞에서 적으면 앞사람 방이 이 기기의 방이 된다');
});
