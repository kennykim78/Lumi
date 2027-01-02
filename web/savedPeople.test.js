/**
 * LUMI — savedPeople 유닛 테스트 (node --test) ★ B6 #C
 *
 * 커버: save→list 반영 · 멱등 병합(nickname+birth → 기존 id·relation 갱신) · delete ·
 *   best-effort 서버 동기가 create 에 클라 id 를 body 로 전송(#A 계약) · delete 에 동일 id 전송 ·
 *   fetch 실패해도 로컬 유지·throw 0 · localStorage 차단 시 in-memory 폴백.
 *
 * fetch·localStorage 는 전역 스텁으로 대체(브라우저 API 를 Node 에서 흉내).
 * savedPeople.js 는 호출 시점마다 전역을 새로 읽으므로 각 테스트 앞에서 전역만 재설정하면 된다.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  listPeople,
  savePerson,
  deletePerson,
  setPersonLocalFields,
  getPerson,
  PERSON_TAGS,
  savedRelationOf,
} from './savedPeople.js';

/* ── 전역 스텁 ─────────────────────────────────────────────────────── */

/** 동작하는 localStorage 스텁(Map 기반). */
function makeWorkingStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => {
      map.set(k, String(v));
    },
    removeItem: (k) => {
      map.delete(k);
    },
    clear: () => map.clear(),
  };
}

/** 항상 throw 하는 차단 localStorage 스텁(safeStorage 가 null 반환 → in-memory 폴백 경로). */
function makeBlockedStorage() {
  return {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('blocked');
    },
    removeItem: () => {
      throw new Error('blocked');
    },
  };
}

/** fetch 호출을 기록하는 스텁. shouldReject=true 면 reject(불안정 네트워크). */
function makeFetchStub(shouldReject = false) {
  const calls = [];
  const fn = (url, init) => {
    let body = null;
    try {
      body = init && init.body ? JSON.parse(init.body) : null;
    } catch {
      body = init ? init.body : null;
    }
    calls.push({ url: String(url), method: init && init.method, body });
    if (shouldReject) return Promise.reject(new Error('network down'));
    return Promise.resolve({ ok: true, json: () => Promise.resolve({ id: 'server_hex_id' }) });
  };
  fn.calls = calls;
  return fn;
}

beforeEach(() => {
  // 각 테스트 격리: 새 localStorage(비어 있음) + 성공 fetch 기본.
  globalThis.localStorage = makeWorkingStorage();
  globalThis.fetch = makeFetchStub(false);
});

/* ── 테스트 ─────────────────────────────────────────────────────────── */

test('save → list 에 반영(부산물 누적)', () => {
  const saved = savePerson({ nickname: '지훈', birth: '1990-05-05', relation: 'friend' });
  assert.ok(saved.id, 'id 가 부여됨');
  assert.match(saved.id, /^p_/, '클라 정본 id 는 p_ 접두');

  const list = listPeople();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, saved.id);
  assert.equal(list[0].birth, '1990-05-05');
  assert.equal(list[0].relation, 'friend');
});

test('멱등 병합: 동일 nickname+birth → 기존 id 유지, relation 갱신', () => {
  const first = savePerson({ nickname: '서연', birth: '1992-03-03', relation: 'friend' });
  const second = savePerson({ nickname: '서연', birth: '1992-03-03', relation: 'partner' });

  assert.equal(second.id, first.id, '동일 키는 기존 id 재사용(새 id 생성 안 함)');
  assert.equal(second.relation, 'partner', 'relation 은 새 값으로 갱신');

  const list = listPeople();
  assert.equal(list.length, 1, '중복 행 누적 없음');
  assert.equal(list[0].relation, 'partner');
});

test('멱등: relation 미지정 재저장은 기존 relation 유지', () => {
  const first = savePerson({ nickname: '민수', birth: '1988-08-08', relation: 'work' });
  const second = savePerson({ nickname: '민수', birth: '1988-08-08' });
  assert.equal(second.id, first.id);
  assert.equal(second.relation, 'work', '새 relation 없으면 기존 유지');
});

test('화이트리스트 밖 relation 은 undefined 로 정규화', () => {
  const saved = savePerson({ nickname: '테스트', birth: '2000-01-01', relation: 'lover' });
  assert.equal(saved.relation, undefined);
});

test('delete → 로컬에서 제거', () => {
  const a = savePerson({ nickname: 'A', birth: '1991-01-01', relation: 'friend' });
  savePerson({ nickname: 'B', birth: '1991-02-02', relation: 'group' });
  assert.equal(listPeople().length, 2);

  const removed = deletePerson(a.id);
  assert.equal(removed, true);

  const list = listPeople();
  assert.equal(list.length, 1);
  assert.equal(list[0].nickname, 'B');
});

test('delete 존재하지 않는 id → false, 목록 불변', () => {
  savePerson({ nickname: 'C', birth: '1993-03-03', relation: 'friend' });
  const removed = deletePerson('p_nonexistent-0000-0000-0000-000000000000');
  assert.equal(removed, false);
  assert.equal(listPeople().length, 1);
});

/* ── #A 계약: create/delete best-effort 가 클라 id 를 서버로 전송 ─────── */

test('create best-effort POST 는 클라 id 를 body 로 전송(#A 서버 삭제 전파)', () => {
  const saved = savePerson({ nickname: '케빈', birth: '1995-06-06', relation: 'friend' });

  const createCall = globalThis.fetch.calls.find((c) => /action=create/.test(c.url));
  assert.ok(createCall, 'create 동기 호출 발생');
  assert.equal(createCall.method, 'POST');
  assert.equal(createCall.body.id, saved.id, '서버로 보낸 id 가 로컬 정본 id 와 일치');
  assert.equal(createCall.body.birth, '1995-06-06');
  assert.equal(createCall.body.relation, 'friend');
  assert.ok(createCall.body.ownerId, 'ownerId(anonId) 포함');
});

test('delete best-effort POST 는 동일 로컬 id 를 서버로 전송(서버 행 일치 삭제)', () => {
  const saved = savePerson({ nickname: '델', birth: '1996-07-07', relation: 'friend' });
  globalThis.fetch = makeFetchStub(false); // create 호출 기록 리셋
  deletePerson(saved.id);

  const deleteCall = globalThis.fetch.calls.find((c) => /action=delete/.test(c.url));
  assert.ok(deleteCall, 'delete 동기 호출 발생');
  assert.equal(deleteCall.body.id, saved.id, 'delete id 는 create 와 동일(서버 PK 일치 → 실제 삭제)');
  assert.ok(deleteCall.body.ownerId, 'ownerId 포함');
});

test('a name-only person is kept on the device and no create is sent', () => {
  const saved = savePerson({ nickname: '이름만', birth: '', relation: 'friend' });
  assert.ok(listPeople().some((p) => p.id === saved.id));
  assert.equal(globalThis.fetch.calls.filter((c) => /action=create/.test(c.url)).length, 0);
});

/* ── best-effort throw 0: fetch 실패해도 로컬 진실원 유지 ─────────────── */

test('fetch reject 해도 savePerson throw 0 · 로컬 저장 유지', async () => {
  globalThis.fetch = makeFetchStub(true); // 항상 reject
  let saved;
  assert.doesNotThrow(() => {
    saved = savePerson({ nickname: '네트워크', birth: '1997-09-09', relation: 'friend' });
  });
  assert.ok(saved.id);
  assert.equal(listPeople().length, 1, '서버 실패와 무관하게 로컬 성공');
  // 삼켜진 rejection 이 unhandled 로 새지 않도록 microtask flush.
  await Promise.resolve();
});

test('fetch reject 해도 deletePerson throw 0 · 로컬 삭제 유지', async () => {
  const saved = savePerson({ nickname: '삭제', birth: '1998-10-10', relation: 'friend' });
  globalThis.fetch = makeFetchStub(true);
  let removed;
  assert.doesNotThrow(() => {
    removed = deletePerson(saved.id);
  });
  assert.equal(removed, true);
  assert.equal(listPeople().length, 0);
  await Promise.resolve();
});

test('fetch 미정의(비-함수)여도 throw 0', () => {
  globalThis.fetch = undefined;
  assert.doesNotThrow(() => {
    savePerson({ nickname: '노페치', birth: '1999-11-11', relation: 'group' });
  });
  assert.equal(listPeople().length, 1);
});

/* ── localStorage 차단 → in-memory 폴백(throw 0) ─────────────────────── */

/* ── W4-2 setPersonLocalFields: 로컬 전용(tags·birthHour) · bestEffortSync 미호출 ─── */

test('setPersonLocalFields tags → 화이트리스트 교집합만 저장 · 로컬 반영', () => {
  const p = savePerson({ nickname: '태그', birth: '1990-05-05', relation: 'friend' });
  globalThis.fetch = makeFetchStub(false); // create 호출 기록 리셋

  const updated = setPersonLocalFields(p.id, { tags: ['calm', 'warm', 'evil', 'calm'] });
  assert.deepEqual(updated.tags, ['calm', 'warm'], '화이트리스트 밖(evil)·중복 제거');
  assert.equal(getPerson(p.id).tags.length, 2);

  // ★ 프라이버시: tags 갱신은 서버 동기(create/delete)를 절대 발생시키지 않는다.
  assert.equal(globalThis.fetch.calls.length, 0, 'setPersonLocalFields 는 bestEffortSync 미호출');
});

test('setPersonLocalFields 빈 tags → 태그 필드 제거', () => {
  const p = savePerson({ nickname: '빈태그', birth: '1991-01-01', relation: 'friend' });
  setPersonLocalFields(p.id, { tags: ['active'] });
  const cleared = setPersonLocalFields(p.id, { tags: [] });
  assert.equal('tags' in cleared, false, '빈 배열이면 tags 키 삭제');
});

test('setPersonLocalFields birthHour → 0..23 만 저장, 그 외 제거', () => {
  const p = savePerson({ nickname: '생시', birth: '1992-02-02', relation: 'friend' });
  globalThis.fetch = makeFetchStub(false);

  const ok = setPersonLocalFields(p.id, { birthHour: 9 });
  assert.equal(ok.birthHour, 9);
  assert.equal(globalThis.fetch.calls.length, 0, '생시 저장도 서버 미전송(로컬 전용)');

  const removed = setPersonLocalFields(p.id, { birthHour: null });
  assert.equal('birthHour' in removed, false, 'null → 3주 폴백(필드 제거)');
  const oob = setPersonLocalFields(p.id, { birthHour: 99 });
  assert.equal('birthHour' in oob, false, '범위 밖 → 제거');
});

test('setPersonLocalFields — 존재하지 않는 id → null(무변경)', () => {
  assert.equal(setPersonLocalFields('p_missing', { tags: ['calm'] }), null);
});

test('savePerson 재저장 시 로컬 전용 tags/birthHour 유지 · 서버 payload 엔 미포함', async () => {
  const p = savePerson({ nickname: '보존', birth: '1993-03-03', relation: 'friend' });
  setPersonLocalFields(p.id, { tags: ['meticulous'], birthHour: 14 });
  globalThis.fetch = makeFetchStub(false);

  // 멱등 병합 재저장(relation 변경).
  savePerson({ nickname: '보존', birth: '1993-03-03', relation: 'work' });
  const after = getPerson(p.id);
  assert.deepEqual(after.tags, ['meticulous'], '재저장 후에도 tags 로컬 유지');
  assert.equal(after.birthHour, 14, '재저장 후에도 birthHour 로컬 유지');

  await new Promise((r) => setImmediate(r)); // the second create waits for the first one's answer
  // ★ create best-effort payload 에 tags·birthHour 가 절대 실리지 않는다(프라이버시).
  const createCall = globalThis.fetch.calls.find((c) => /action=create/.test(c.url));
  assert.ok(createCall, 'create 동기 발생');
  assert.equal('tags' in createCall.body, false, 'sync payload 에 tags 미유입');
  assert.equal('birthHour' in createCall.body, false, 'sync payload 에 birthHour 미유입');
});

test('PERSON_TAGS 화이트리스트 고정(자유입력 금지 대상)', () => {
  assert.deepEqual(PERSON_TAGS, ['cheerful', 'calm', 'meticulous', 'active', 'warm']);
});

test('localStorage 차단 시 in-memory 폴백으로 save/list/delete 동작', () => {
  globalThis.localStorage = makeBlockedStorage();
  globalThis.fetch = makeFetchStub(false);

  let saved;
  assert.doesNotThrow(() => {
    saved = savePerson({ nickname: '폴백', birth: '2001-01-01', relation: 'friend' });
  });
  assert.ok(saved.id);

  const list = listPeople();
  assert.equal(list.length, 1, '차단 환경에서도 in-memory 로 조회 가능');
  assert.equal(list[0].nickname, '폴백');

  const removed = deletePerson(saved.id);
  assert.equal(removed, true);
  assert.equal(listPeople().length, 0);
});

test('savedRelationOf: the stored relation of the same person, else friend', () => {
  globalThis.localStorage = makeWorkingStorage();
  savePerson({ nickname: '둘째', birth: '1995-03-15', relation: 'partner' }, { local: true });
  assert.equal(savedRelationOf('둘째', '1995-03-15'), 'partner');
  assert.equal(savedRelationOf('둘째', '1995-03-16'), 'friend');
  assert.equal(savedRelationOf('셋째', '1995-03-15'), 'friend');
});
