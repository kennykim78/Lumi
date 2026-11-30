/**
 * ★★**「보냈다」가 아니라 「지워졌다」** — 잠금 (2026-08-31 · 지시 `0128` 조건 2ⓓ).
 *
 * 방침이 「저장한 사람 정보는 **서버에서도 즉시 삭제**됩니다」라고 말한다(감독이 `0120` 에 쓰고
 * Kenny 가 승인한 문장). 그런데 삭제 동기는 `bestEffortSync` 였다 — **성공도 실패도 안 봤다.**
 * ⇒ 실패해도 화면은 조용했고, 사용자는 **지워졌다고 믿는다.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — ① 실패 갈래 **다섯**을 각각 어떻게 분류하나(스텁 `fetch` 로 실제 호출) ·
 *     ② 성공하면 **조용한가**(회귀) · ③ 요청 수가 **안 느는가** ·
 *     ④ 재시도가 **붙잡아 둔 `ownerId`** 를 쓰는가(★새로 발급받으면 남의 것을 지우려 든다) ·
 *     ⑤ `web/app.js` 두 자리가 그 결과를 **실제로 읽는가**(소스 모양) · ⑥ **새 문구 0**.
 *   · ⛔**안 본다** — **실렌더**다. 토스트가 눈에 보이는지는 이 파일이 아니라
 *     `_workspace/0128/delete-sync.txt`(실브라우저)가 근거다.
 *   · ⛔**안 본다** — ★**8초가 실제로 흐른 뒤 abort 되는 것**. 시간을 안 흘린다 —
 *     타임아웃은 **분류**(AbortError → 'timeout')와 **배선**(signal 을 넘기나)으로 나눠서 든다.
 *   · ⛔**안 본다** — **실서버**(`api/save.php`). 서버가 정말 행을 지우는지는 `0121` 실방 검증이 근거다.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { savePerson, deletePerson, flushDeleteSync, retryDeleteSync, deleteSyncNotice, DELETE_SYNC_TIMEOUT_MS } from './savedPeople.js';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');
const SP = readFileSync(pjoin(ROOT, 'web/savedPeople.js'), 'utf8');
const KO = JSON.parse(readFileSync(pjoin(ROOT, 'i18n/ko.json'), 'utf8'));

function makeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    _map: map,
  };
}

/** 갈래별 fetch 스텁. `mode` 하나만 바꿔 다섯 갈래를 만든다. */
function fetchStub(mode) {
  const calls = [];
  const fn = (url, init) => {
    calls.push({ url: String(url), signal: init && init.signal, body: init && init.body ? JSON.parse(init.body) : null });
    if (mode === 'ok') return Promise.resolve({ ok: true, status: 200 });
    if (mode === 'http404') return Promise.resolve({ ok: false, status: 404 });
    if (mode === 'http500') return Promise.resolve({ ok: false, status: 500 });
    if (mode === 'network') return Promise.reject(new TypeError('Failed to fetch'));
    if (mode === 'timeout') { const e = new Error('aborted'); e.name = 'AbortError'; return Promise.reject(e); }
    if (mode === 'shape') return Promise.resolve({});           // ok 도 status 도 없다
    throw new Error(`unknown mode ${mode}`);
  };
  fn.calls = calls;
  return fn;
}

beforeEach(async () => {
  globalThis.localStorage = makeStorage();
  globalThis.fetch = fetchStub('ok');
  await flushDeleteSync();      // 앞 테스트의 잔여를 걷는다(쌓이면 다음 판정이 오염된다)
});

/** 사람 하나 저장하고 지운다 → 그 삭제의 동기 결과. */
async function deleteOne() {
  const p = savePerson({ nickname: '지훈', birth: '1990-01-01' });
  globalThis.fetch.calls.length = 0;        // create 호출은 세지 않는다
  const removed = deletePerson(p.id);
  return { removed, sync: await flushDeleteSync() };
}

test('DS1 ★실패 갈래 다섯을 **각각** 분류한다(스텁 fetch 로 실제 호출)', async () => {
  const want = [
    ['ok', true, null],
    ['http404', false, 'http404'],
    ['http500', false, 'http500'],
    ['network', false, 'network'],
    ['timeout', false, 'timeout'],
    ['shape', false, 'shape'],
  ];
  for (const [mode, ok, reason] of want) {
    globalThis.localStorage = makeStorage();
    globalThis.fetch = fetchStub(mode);
    await flushDeleteSync();
    const { removed, sync } = await deleteOne();
    assert.equal(removed, true, `${mode}: 로컬 삭제는 언제나 성공해야 한다(진실원은 로컬)`);
    assert.equal(sync.total, 1, `${mode}: 삭제 한 건인데 결과가 ${sync.total}건이다`);
    assert.equal(sync.failed.length === 0, ok, `${mode}: 성공 판정이 틀렸다`);
    if (!ok) assert.equal(sync.failed[0].reason, reason, `${mode}: 사유가 '${sync.failed[0].reason}' 로 분류됐다`);
  }
});

test('DS2 ★★성공하면 **지금과 같다** — 조용하다(회귀)', async () => {
  const { sync } = await deleteOne();
  assert.deepEqual(sync, { total: 1, failed: [] }, '성공했는데 실패로 잡힌다 — 멀쩡한 삭제에 경고가 뜬다');
});

test('DS3 ★요청 수가 **안 는다** — 결과를 보는 것이지 한 번 더 보내는 게 아니다', async () => {
  await deleteOne();
  const deleteCalls = globalThis.fetch.calls.filter((c) => /action=delete/.test(c.url));
  assert.equal(deleteCalls.length, 1,
    `삭제 한 건에 delete 요청이 ${deleteCalls.length}건이다 — 결과를 보려고 요청을 얹으면 안 된다`);
});

test('DS4 ★★재시도는 **붙잡아 둔 ownerId** 를 쓴다(새로 발급받으면 남의 것을 지우려 든다)', async () => {
  globalThis.fetch = fetchStub('http500');
  const { sync } = await deleteOne();
  assert.equal(sync.failed.length, 1);
  const firstOwner = sync.failed[0].body.ownerId;
  assert.ok(firstOwner, '실패 결과가 body 를 안 들고 있다 — 재시도가 무엇으로 지울지 모른다');

  /* ★「내 데이터 삭제」는 `clearAllLocal()` 이 `lumi:anonId` 까지 지운다 → 다음 `getAnonId()` 는
     **새 익명 id 를 발급**한다. 그 상태를 그대로 만든다. */
  globalThis.localStorage.removeItem('lumi:anonId');
  globalThis.fetch = fetchStub('ok');
  const again = await retryDeleteSync(sync.failed);
  assert.equal(again.total, 1, '재시도가 안 나갔다');
  const sent = globalThis.fetch.calls.find((c) => /action=delete/.test(c.url));
  assert.equal(sent.body.ownerId, firstOwner,
    '재시도가 **새 익명 id** 로 나갔다 — 그 주인의 행은 서버에 없어서 영영 안 지워진다');
  assert.equal(again.failed.length, 0);
});

test('DS5 타임아웃은 **분류**와 **배선**으로 나눠 든다(시간은 안 흘린다)', async () => {
  /* 배선 — signal 을 실제로 넘기나. */
  globalThis.fetch = fetchStub('ok');
  await deleteOne();
  const call = globalThis.fetch.calls.find((c) => /action=delete/.test(c.url));
  assert.ok(call.signal, 'AbortSignal 을 안 넘긴다 — 응답이 영영 안 오면 결과도 영영 안 온다');
  assert.equal(call.signal.aborted, false, '보내자마자 abort 돼 있다');
  /* 상수 — 사용자가 화면 앞에 있는 동작이라 짧아야 한다. */
  assert.ok(DELETE_SYNC_TIMEOUT_MS > 0 && DELETE_SYNC_TIMEOUT_MS <= 15000,
    `타임아웃 ${DELETE_SYNC_TIMEOUT_MS}ms — 사용자가 기다리는 자리다`);
  /* 분류는 DS1 의 'timeout' 갈래가 든다(AbortError → 'timeout'). */
  assert.match(SP, /name === 'AbortError'/, 'abort 를 타임아웃으로 분류하는 자리가 사라졌다');
});

test('DS6 ★★두 삭제 자리가 결과를 **실제로 읽는다**(소스 모양 · 배선이 끊기면 운다)', () => {
  assert.match(APP, /async function reportDeleteSync\(\)/, 'reportDeleteSync 가 없다');
  const uses = [...APP.matchAll(/await reportDeleteSync\(\)/g)].length;
  assert.equal(uses, 2,
    `결과를 읽는 자리가 ${uses}곳이다 — 사람 하나 삭제와 「내 데이터 삭제」 **둘 다** 읽어야 한다`);
  /* 순서 — 화면을 먼저 넘기고 나서 읽는다(앞 단계를 안 늘린다). */
  const at = APP.indexOf('await reportDeleteSync()');
  const nav = APP.lastIndexOf("location.hash = '#/people'", at);
  assert.ok(nav > 0 && nav < at, '첫 자리에서 화면 전환보다 **먼저** 기다린다 — 사용자를 세워 둔다');
});

test('DS8 ★★말할지 말지의 판정 — **정의대로 다시 계산**해 비교한다', () => {
  /* 정의 — 실패가 하나라도 있으면 말한다. 없으면(또는 결과가 없으면) 조용하다. */
  const cases = [
    [null, false], [undefined, false],
    [{ total: 0, failed: [] }, false],
    [{ total: 1, failed: [] }, false],
    [{ total: 1, failed: [{ reason: 'http500', body: { id: 'a' } }] }, true],
    [{ total: 3, failed: [{ reason: 'network', body: { id: 'a' } }, { reason: 'timeout', body: { id: 'b' } }] }, true],
  ];
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
  const known = new Set(flat(KO));
  for (const [input, speaks] of cases) {
    const n = deleteSyncNotice(input);
    assert.equal(!!n, speaks, `판정이 정의와 다르다: ${JSON.stringify(input)}`);
    if (!n) continue;
    assert.ok(known.has(n.messageKey), `★새 문구다: '${n.messageKey}'`);
    assert.ok(known.has(n.actionKey), `★새 문구다: '${n.actionKey}'`);
    assert.equal(n.failed.length, input.failed.length, '재시도가 실패 목록을 다 못 받는다');
  }
});

test('DS9 ★★**실패하면 조용하지 않다** — 이른 반환은 전부 조건부여야 한다', () => {
  /* ★뮤테이션이 가르쳐 준 구멍: `if (!notice) return;` 을 `return;` 으로 바꿔 **아무 말도 안 하게**
     만들어도 아무도 안 울었다. 판정은 맞는데 **입이 막힌** 상태다. ⇒ 그 모양을 직접 든다. */
  const from = APP.indexOf('async function reportDeleteSync()');
  const to = APP.indexOf('function clearAllLocal()', from);
  assert.ok(from > 0 && to > from, '구간을 못 잘랐다 — 빈 구간은 무엇이든 통과시킨다');
  const seg = APP.slice(from, to);
  assert.match(seg, /deleteSyncNotice\(/, '판정을 안 쓴다 — 말할지 말지를 이 함수가 제멋대로 정한다');
  const speaks = seg.indexOf('toast(');
  assert.ok(speaks > 0, '실패해도 **아무 말도 안 한다** — 그게 이 회차가 고치는 결함이다');
  /* ★말하는 자리 **앞의** 모든 `return` 은 조건부여야 한다 — 아니면 그 아래는 영영 안 닿는다.
     ⚠️`catch { return; }` 는 조건부다(그 갈래로만 온다) — 그걸 위반으로 세면 잘못된 자를 만든다. */
  for (const line of seg.slice(0, speaks).split('\n')) {
    if (!/\breturn\b/.test(line)) continue;
    assert.ok(/\bif\s*\(/.test(line) || /\bcatch\b/.test(line) || /=>/.test(line),
      `말하는 자리 앞에 **조건 없는 반환**이 있다 — 그 아래가 영영 안 닿는다: «${line.trim()}»`);
  }
  /* 그리고 그 조건은 **판정 결과**여야 한다(제멋대로 끄면 안 된다). */
  assert.match(seg, /if \(!notice\) return;/, '말할지 말지가 판정 결과에 안 걸려 있다');
});

test('DS7 ★**새 문구 0** — 있는 문장만 쓴다', () => {
  const from = APP.indexOf('async function reportDeleteSync()');
  const to = APP.indexOf('function clearAllLocal()', from);
  assert.ok(from > 0 && to > from, '구간을 못 잘랐다 — 빈 구간은 무엇이든 통과시킨다');
  const seg = APP.slice(from, to);
  const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${p}${k}.`) : [`${p}${k}`]));
  const known = new Set(flat(KO));
  /* ⓐ 이 자리에 **직접 박은** 키가 있으면 전부 실재해야 한다.
     ⚠️판정을 순수 함수로 꺼낸 뒤로 여기 직접 박힌 키는 **0개**다 — 그래서 이 단언만으로는
     공허하다. 그 사실을 적고, 실제 잠금은 ⓑ 와 `DS8` 이 든다. */
  const literal = [...seg.matchAll(/t\('([^']+)'\)/g)].map((m) => m[1]);
  for (const k of literal) assert.ok(known.has(k), `★새 문구다: '${k}' — 조건 5 「새 문구 0」 위반`);
  /* ⓑ 문구는 **판정이 고른 키**로만 들어간다 — 사람이 여기서 문장을 지어 넣을 자리가 없다. */
  assert.match(seg, /t\(notice\.messageKey\)/, '메시지를 판정이 고른 키로 안 쓴다');
  assert.match(seg, /t\(notice\.actionKey\)/, '버튼 라벨을 판정이 고른 키로 안 쓴다');
  assert.ok(!/toast\(\s*['"`]/.test(seg), '★문장을 **직접 박았다** — 조건 5 「새 문구 0」 위반');
  assert.equal(literal.length, 0,
    `이 자리에 직접 박힌 키가 ${literal.length}개다 — 있으면 위 ⓐ 가 들지만, 지금 계약은 **판정 경유**다`);
});
