/**
 * ★★**자 없던 약속 넷에 자를 세운다**(2026-08-31 · 지시 `0132` 조건 3ⓐ).
 *
 * `0131` 이 「자 없음 4」로 이름을 댔다 — 닉네임 선택 · 계정 미수집 · 기기 변경 미이전 ·
 * 새 익명 id 라 결과가 달라짐. **넷 다 세울 수 있다**고 적었으니 세운다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — ① 닉네임 **없이 합류가 되나**(목 백엔드 실제 호출) · ② 화면 입력 필드의
 *     **타입 전수**(전화·이메일·비밀번호가 0인가) · ③ 새 익명 id 에서 **저장한 사람이 비나** ·
 *     ④ 익명 id 가 **궁합 시드에 실제로 들어가나**(그래서 바뀌면 결과가 달라진다).
 *   · ⛔**안 본다** — **실서버**(`api/save.php`·`room.php`) · **실렌더** · `vi` 로케일.
 *   · ⛔**안 본다** — ④ 는 **시드가 갈린다**까지다. 「사용자가 체감할 만큼 결과가 다르다」는
 *     별개 축이고 여기서 안 잰다(★**갈린다 ≠ 달라 보인다**).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { Readable } from 'node:stream';
import { handleMockApi } from '../tools/mock-api.mjs';
import { pairSeed } from '../engine/seed.js';
import { getAnonId, clearSelfMemory } from './identity.js';
import { listPeople, savePerson } from './savedPeople.js';
import { callsNotice, checkPolicyNotices } from '../.claude/skills/lumi-qa/policy-notices.mjs';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(pjoin(ROOT, p), 'utf8');

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
  };
}
beforeEach(() => { globalThis.localStorage = makeStorage(); clearSelfMemory(); });

test('policy notice check: a notice may give way only to the blocked-storage message', () => {
  assert.deepEqual(checkPolicyNotices(ROOT), []);
  assert.ok(callsNotice("t('a.b')", 'a.b'));
  assert.ok(callsNotice("t(isStorageBlocked() ? 'error.storageBlocked' : 'a.b')", 'a.b'));
  for (const src of ["t(isStorageBlocked() ? 'error.storageBlocked' : 'a.c')", "t(off ? 'error.storageBlocked' : 'a.b')",
    "t(isStorageBlocked() ? 'other' : 'a.b')", "t(!isStorageBlocked() ? 'error.storageBlocked' : 'a.b')", "'a.b'"]) {
    assert.ok(!callsNotice(src, 'a.b'), src);
  }
});

/* 목 백엔드를 실제로 부른다(shape 을 손으로 짓지 않는다). */
function fakeRes() {
  const out = { status: 0, body: '' };
  return { out, writeHead(s) { out.status = s; return this; }, setHeader() {}, end(b) { out.body = b == null ? '' : String(b); } };
}
async function callMock(action, body) {
  const url = new URL(`http://x/api/room.php?action=${action}`);
  const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]),
    { method: 'POST', headers: {}, url: String(url) });
  const res = fakeRes();
  const ok = await handleMockApi(req, res, url);
  assert.ok(ok, `목이 ${action} 을 안 받았다 — 이 잠금의 좌표가 깨졌다`);
  return { status: res.out.status, json: res.out.body ? JSON.parse(res.out.body) : null };
}

test('PC1 ★「닉네임(선택) — 입력하지 않아도 이용할 수 있습니다」', async () => {
  const room = await callMock('create', { kind: 'party', birth: '1990-11-03', nickname: '예나' });
  assert.equal(room.status, 200, '방 생성이 안 됐다 — 이 잠금의 전제가 깨졌다');
  /* ★닉네임을 **아예 안 보낸다**(빈 문자열이 아니라 부재). */
  const joined = await callMock('join', { roomId: room.json.roomId, birth: '1990-01-01' });
  assert.equal(joined.status, 200,
    `닉네임 없이 합류가 ${joined.status} 로 막혔다 — 방침이 「입력하지 않아도 이용할 수 있습니다」라고 말한다`);
  assert.ok(joined.json.memberId, '합류는 됐는데 멤버가 안 생겼다');
  /* 대조군 — 생일은 **없으면 막혀야** 한다(선택이 아니다). */
  const noBirth = await callMock('join', { roomId: room.json.roomId, nickname: '지훈' });
  assert.notEqual(noBirth.status, 200,
    '생일 없이도 합류가 된다 — 그러면 「닉네임만 선택」이라는 구별이 사라진다(대조군)');
});

test('PC2 ★「계정·전화번호·실명 등을 수집하지 않으며 로그인을 요구하지 않습니다」 — 입력 필드 전수', () => {
  /* 화면이 그리는 `input` 의 **타입과 이름 전수**. 수집하지 않는다면 그런 필드가 **없어야** 한다. */
  const files = [
    'web/app.js', 'web/join.js', 'web/boardView.js',
    ...readdirSync(pjoin(ROOT, 'web/screens')).filter((f) => /\.js$/.test(f) && !/\.static\./.test(f)).map((f) => `web/screens/${f}`),
    ...readdirSync(pjoin(ROOT, 'web/ui')).filter((f) => /\.js$/.test(f) && !/\.test\./.test(f)).map((f) => `web/ui/${f}`),
  ];
  const types = new Set(); const names = new Set();
  for (const f of files) {
    const src = read(f);
    for (const m of src.matchAll(/type\s*=\s*["']([a-z]+)["']/g)) types.add(m[1]);
    for (const m of src.matchAll(/\.type\s*=\s*['"]([a-z]+)['"]/g)) types.add(m[1]);
    for (const m of src.matchAll(/autocomplete\s*=\s*["']([^"']+)["']/g)) names.add(m[1]);
  }
  const BANNED = ['password', 'tel', 'email'];
  for (const b of BANNED) {
    assert.ok(!types.has(b),
      `★입력 타입 '${b}' 가 화면에 있다 — 방침은 그것을 수집하지 않는다고 말한다(파일 ${files.length}개 훑음)`);
  }
  for (const n of names) {
    assert.ok(!/(username|current-password|new-password|tel|email)/.test(n),
      `★autocomplete='${n}' 가 계정 입력을 가리킨다`);
  }
  assert.ok(types.size > 0, `입력 타입을 하나도 못 찾았다 — 자가 아무것도 안 보고 있다(파일 ${files.length}개)`);
});

test('policy "정확한 위치는 수집하지 않습니다": no shipped web file asks the browser for a location', () => {
  // Sees source text only. Not seen: the Android shell (own branch), what Google Analytics works out from the address.
  const files = ['web', 'engine', 'public'].flatMap((d) => readdirSync(pjoin(ROOT, d), { recursive: true })
    .map((f) => `${d}/${String(f).replaceAll('\\', '/')}`).filter((f) => /\.(js|mjs|html)$/.test(f) && !/\.test\./.test(f)));
  const asks = (src) => /geolocation/i.test(src);
  assert.ok(files.includes('web/app.js') && files.includes('public/index.html'), `the file list is broken (${files.length})`);
  assert.ok(asks('navigator.geolocation.getCurrentPosition(f)'), 'the check itself is blind');
  assert.deepEqual(files.filter((f) => asks(read(f))), []);
});

test('PC3 ★「기기를 변경하거나 저장소를 초기화하면 저장한 사람이 새 기기로 이전되지 않습니다」', () => {
  savePerson({ nickname: '지훈', birth: '1990-01-01' });
  assert.equal(listPeople().length, 1, '저장이 안 됐다 — 전제가 깨졌다');
  const before = getAnonId();
  globalThis.localStorage = makeStorage();      // 새 기기 흉내(저장소 초기화)
  clearSelfMemory();
  assert.equal(listPeople().length, 0, '저장소를 비웠는데 저장한 사람이 남아 있다');
  assert.notEqual(getAnonId(), before, '새 기기인데 같은 익명 id 다 — 그러면 서버가 옛 데이터를 준다');
  /* ⛔여기까지다 — 「서버가 새 주인에게 옛 데이터를 안 준다」는 `api/` 잠김이라 못 든다.
     대신 **클라가 주인을 항상 실어 보내는지**(그래서 주인이 갈리면 목록도 갈리는지)를 소스로 든다. */
  assert.match(read('web/savedPeople.js'), /ownerId:\s*getAnonId\(\)/,
    '서버 호출이 주인을 안 싣는다 — 그러면 「새 기기는 새 주인」이 서버에서 뜻을 잃는다');
});

test('PC4 ★「새 익명 식별자가 발급되므로 결과가 이전과 달라질 수 있습니다」 — 시드가 갈린다', () => {
  /* 궁합 시드는 **정렬 페어 id** 로 만들어지고, self 의 id 가 익명 id 다(`CLAUDE.md` 불변 #3 각주).
     ⇒ 익명 id 가 바뀌면 **시드가 갈린다**. 그것을 정의대로 다시 계산해 비교한다. */
  const target = 'p:1990-11-03:지훈';
  const a = pairSeed('anon_aaaa', target, '2026-08-31');
  const b = pairSeed('anon_bbbb', target, '2026-08-31');
  assert.notEqual(a, b, '익명 id 가 달라도 시드가 같다 — 그러면 방침의 「달라질 수 있습니다」가 거짓이다');
  /* 대조군 — 같은 id 면 같아야 한다(결정론). */
  assert.equal(pairSeed('anon_aaaa', target, '2026-08-31'), a, '같은 입력에 시드가 흔들린다(결정론 위반)');
  /* ★그리고 그 id 가 **실제로 익명 id 에서 온다**는 배선을 든다(소스 모양). */
  assert.match(read('web/identity.js'), /id:\s*getAnonId\(\)/,
    'self 의 person id 가 익명 id 에서 안 온다 — 그러면 이 잠금이 엉뚱한 것을 잠근다');
});
