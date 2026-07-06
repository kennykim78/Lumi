/**
 * LUMI — W4-3 완성 초대 딥링크 유닛 테스트 (node --test)
 *
 * 커버:
 *  - requestInviteToken: {ownerId, personId} 만 전송(태그·birth·닉네임 미유입) · token 반환.
 *  - upgradePersonBirth: personId+token 만 전송(ownerId 미유입·HIGH 수정) · {ok} 반환 · 실패 graceful.
 *  - pullMergeBirths: 서버 full birth 로 로컬 L1/L2 의 birth 만 갱신(태그·birthHour 보존) ·
 *      로컬이 이미 full 이면 병합 안 함 · 서버 nickname/relation 은 끌어오지 않음 · throw 0.
 *  - parseCompletePayload / completeUrlFor 라운드트립(페이로드 2요소만·ownerId 미포함).
 *
 * fetch·localStorage 는 전역 스텁(브라우저 API Node 흉내). location 은 URL 헬퍼용 스텁.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  savePerson,
  setPersonLocalFields,
  getPerson,
  requestInviteToken,
  upgradePersonBirth,
  pullMergeBirths,
} from './savedPeople.js';
import { parseCompletePayload } from './join.js';
import { completeUrlFor } from './urls.js';

function makeWorkingStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
    clear: () => map.clear(),
  };
}

/** action 별 응답을 라우팅하는 fetch 스텁(호출 기록). */
function makeRouterFetch(responder) {
  const calls = [];
  const fn = (url, init) => {
    let body = null;
    try {
      body = init && init.body ? JSON.parse(init.body) : null;
    } catch {
      body = init ? init.body : null;
    }
    const u = String(url);
    const action = (u.match(/action=([a-z]+)/) || [])[1] || '';
    calls.push({ url: u, action, method: init && init.method, body });
    const payload = responder(action, body);
    if (payload === '__reject__') return Promise.reject(new Error('network down'));
    return Promise.resolve({ ok: true, json: () => Promise.resolve(payload) });
  };
  fn.calls = calls;
  return fn;
}

beforeEach(() => {
  globalThis.localStorage = makeWorkingStorage();
  globalThis.fetch = makeRouterFetch(() => ({}));
  globalThis.location = { href: 'https://app.example.com/public/index.html' };
});

/* ── ① invite ─────────────────────────────────────────────────────── */

test('requestInviteToken: {ownerId, personId} 만 전송 · 태그·birth·닉네임 미유입', async () => {
  const p = savePerson({ nickname: '완성대상', birth: '1990', relation: 'friend' }); // L2(연도만)
  setPersonLocalFields(p.id, { tags: ['calm'], birthHour: 9 });
  globalThis.fetch = makeRouterFetch((action) =>
    action === 'invite' ? { token: 'a'.repeat(32) } : {}
  );

  const res = await requestInviteToken(p.id);
  assert.equal(res.token, 'a'.repeat(32));

  const call = globalThis.fetch.calls.find((c) => c.action === 'invite');
  assert.ok(call, 'invite 호출 발생');
  assert.equal(call.method, 'POST');
  assert.ok(call.body.ownerId, 'ownerId(anonId) 포함');
  assert.equal(call.body.personId, p.id);
  // ★ 프라이버시: 초대 요청 바디에 태그·birth·nickname·birthHour 절대 미유입.
  assert.equal('tags' in call.body, false);
  assert.equal('birth' in call.body, false);
  assert.equal('nickname' in call.body, false);
  assert.equal('birthHour' in call.body, false);
});

test('requestInviteToken: 네트워크 실패 → {error} (throw 0)', async () => {
  globalThis.fetch = makeRouterFetch(() => '__reject__');
  const res = await requestInviteToken('p_x');
  assert.equal(res.error, 'network');
});

/* ── ② upgrade ────────────────────────────────────────────────────── */

test('upgradePersonBirth: personId+token 만 전송(ownerId 미유입·HIGH 수정) · {ok} 반환', async () => {
  globalThis.fetch = makeRouterFetch((action, body) => {
    if (action !== 'upgrade') return {};
    // 서버 계약 흉내: personId(PK)+token 일치 시 ok(owner 스코프 없음).
    return body.personId === 'p_target' && body.token === 'b'.repeat(32)
      ? { ok: true }
      : { error: 'forbidden' };
  });

  const ok = await upgradePersonBirth({
    personId: 'p_target',
    token: 'b'.repeat(32),
    birth: '1993-04-05',
  });
  assert.equal(ok.ok, true);

  const call = globalThis.fetch.calls.find((c) => c.action === 'upgrade');
  assert.equal(call.body.ownerId, undefined, 'ownerId 미전송(링크·요청에서 제거·deanonymization 차단)');
  assert.equal(call.body.personId, 'p_target', 'personId(PK)로 특정');
  assert.equal(call.body.birth, '1993-04-05');
});

test('upgradePersonBirth: 토큰 불일치(403) → {error} graceful', async () => {
  globalThis.fetch = makeRouterFetch(() => ({ error: 'forbidden' }));
  const res = await upgradePersonBirth({ personId: 'p_t', token: 'c'.repeat(32), birth: '1990-01-01' });
  assert.equal(res.error, 'forbidden');
});

/* ── ③ pull-merge ─────────────────────────────────────────────────── */

test('pullMergeBirths: 서버 full birth 로 로컬 L2 의 birth 만 갱신(태그·birthHour 보존)', async () => {
  const p = savePerson({ nickname: '동기화', birth: '1991', relation: 'friend' }); // L2(연도만)
  setPersonLocalFields(p.id, { tags: ['warm'], birthHour: 14 });
  assert.equal(getPerson(p.id).birth, '1991');

  globalThis.fetch = makeRouterFetch((action) =>
    action === 'list'
      ? { people: [{ id: p.id, nickname: '서버닉', birth: '1991-06-07', relation: 'partner' }] }
      : {}
  );

  const merged = await pullMergeBirths();
  assert.equal(merged, 1, '1명 병합');

  const after = getPerson(p.id);
  assert.equal(after.birth, '1991-06-07', 'birth 는 서버 full 로 갱신');
  assert.deepEqual(after.tags, ['warm'], '태그는 로컬 보존');
  assert.equal(after.birthHour, 14, 'birthHour 는 로컬 보존');
  // ★ birth 만 갱신 — 서버 nickname/relation 은 끌어오지 않음(로컬 우선).
  assert.equal(after.nickname, '동기화', '로컬 nickname 유지');
  assert.equal(after.relation, 'friend', '로컬 relation 유지');
});

test('pullMergeBirths: 로컬이 이미 full 이면 병합 안 함', async () => {
  const p = savePerson({ nickname: '이미풀', birth: '1990-05-05', relation: 'friend' }); // L3
  globalThis.fetch = makeRouterFetch((action) =>
    action === 'list' ? { people: [{ id: p.id, birth: '1988-01-01' }] } : {}
  );
  const merged = await pullMergeBirths();
  assert.equal(merged, 0, '로컬 full → 서버로 덮지 않음');
  assert.equal(getPerson(p.id).birth, '1990-05-05', 'birth 불변');
});

test('pullMergeBirths: 서버 birth 도 부분(연도만)이면 병합 안 함', async () => {
  const p = savePerson({ nickname: '부분', birth: '1992', relation: 'friend' }); // L2
  globalThis.fetch = makeRouterFetch((action) =>
    action === 'list' ? { people: [{ id: p.id, birth: '1992' }] } : {}
  );
  const merged = await pullMergeBirths();
  assert.equal(merged, 0, '서버도 full 아니면 병합 없음');
});

test('pullMergeBirths: 네트워크 실패 → 0 (throw 0)', async () => {
  savePerson({ nickname: '실패', birth: '1990', relation: 'friend' });
  globalThis.fetch = makeRouterFetch(() => '__reject__');
  let merged;
  await assert.doesNotReject(async () => {
    merged = await pullMergeBirths();
  });
  assert.equal(merged, 0);
});

/* ── 페이로드 라운드트립(§7.7 프라이버시: 3요소만) ─────────────────── */

test('completeUrlFor → parseCompletePayload 라운드트립(ownerId·태그·birth·닉네임 부재·HIGH 수정)', () => {
  const ownerId = 'anon_9f8a7b6c-1234-4a5b-8c9d-0123456789ab';
  const personId = 'p_1a2b3c4d-1234-4a5b-8c9d-0123456789ab';
  const token = 'deadbeefdeadbeefdeadbeefdeadbeef';

  const url = completeUrlFor(personId, token);
  assert.ok(url.includes('join.html'), 'join.html 랜딩');
  assert.ok(url.includes('complete='), 'complete 파라미터');
  // 페이로드에 birth·닉네임·태그·ownerId 가 없다(2요소만·deanonymization 차단).
  assert.ok(!/1990|nickname|tags|birth/.test(url), '페이로드에 PII/태그 미포함');
  assert.ok(!url.includes(ownerId), 'ownerId(anon id) 링크 미유출 — action=list 로스터 열람 차단');

  const search = '?' + url.split('?')[1];
  const parsed = parseCompletePayload(search);
  assert.deepEqual(parsed, { personId, token }, '2요소(personId·token) 복원');
});

test('parseCompletePayload: 부재·형식오류 → null', () => {
  assert.equal(parseCompletePayload('?room=abc'), null, 'complete 없음');
  assert.equal(parseCompletePayload('?complete=onlyone'), null, '2분할 아님(1요소)');
  assert.equal(parseCompletePayload('?complete=a.b.c'), null, '2분할 아님(3요소·구형)');
  assert.deepEqual(parseCompletePayload('?complete=p_x.tok'), { personId: 'p_x', token: 'tok' }, '2요소 정상');
  assert.equal(parseCompletePayload('?complete=.c'), null, '빈 personId');
});
