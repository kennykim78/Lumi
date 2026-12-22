/**
 * ★★**없는 방은 폼을 띄우기 전에 말한다** — 잠금 (2026-08-30 · 지시 `0124` 조건 2ⓒ).
 *
 * 실측이 시켰다(`_workspace/0124/boot-probe.before.txt`): 없는/만료된 방 딥링크로 들어가면
 * 폼이 **0.4초에 정상으로 뜨고 2.2초에도 그대로**였다. 생일을 넣고 누른 **뒤에야** 사라짐 화면이 떴다.
 * ⇒ 헛수고이고, **필요 없는 생년월일**을 받아 간다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — 판정(`probeVerdict`)을 **정의대로 다시 계산해** 비교한다(구현을 안 베낀다) ·
 *     **목 백엔드의 실제 응답**을 그 판정에 먹인다(`handleMockApi` 호출 · shape 을 지어내지 않는다) ·
 *     `boot` 이 딥링크를 **폼보다 먼저** 확인으로 보내나(소스 순서) ·
 *     폼 쪽 `getRoom` 이 `_roomProbed` 로 꺼지나(**요청 수 불변**의 소스 쪽 근거).
 *   · ⛔**안 본다** — **실렌더**다. 이 파일은 브라우저를 안 띄운다.
 *     ⇒ 「폼이 실제로 안 뜬다」·「느린 네트워크에서 『불러오는 중…』이 보인다」의 근거는 이 초록이
 *        아니라 `_workspace/0124/boot-probe.after.txt` 다. **초록을 그 근거로 오독하지 마라.**
 *   · ⛔**안 본다** — **실서버(`api/room.php`)**. 목과 실서버가 만료 방에 같은 코드를 주는지는
 *     `_workspace/0124/php-get-expired.txt` 가 근거다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';
import { Readable } from 'node:stream';
import { handleMockApi, _stores } from '../tools/mock-api.mjs';
import { probeVerdict } from './join.js';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = readFileSync(pjoin(ROOT, 'web/join.js'), 'utf8');

/* ── 목 백엔드를 **실제로 부른다**(shape 을 손으로 짓지 않는다 · guestFollow 선례) ── */
function fakeRes() {
  const out = { status: 0, body: '' };
  return {
    out,
    writeHead(s) { out.status = s; return this; },
    setHeader() {},
    end(b) { out.body = b == null ? '' : String(b); },
  };
}
async function callMock(action, params = {}, body = null) {
  const url = new URL(`http://x/api/room.php?action=${action}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const req = body
    ? Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { method: 'POST', headers: {}, url: String(url) })
    : Object.assign(Readable.from([]), { method: 'GET', headers: {}, url: String(url) });
  const res = fakeRes();
  const handled = await handleMockApi(req, res, url);
  assert.ok(handled, `목이 ${action} 을 안 받았다 — 이 잠금의 좌표가 깨졌다`);
  return { status: res.out.status, json: res.out.body ? JSON.parse(res.out.body) : null };
}

test('BP1 — 판정을 정의대로 다시 계산한다(구현을 안 베낀다)', () => {
  /* 정의 — ①서버가 사라졌다고 **말했을 때만** gone ②살아 있으면 form ③**못 읽었으면 form**. */
  const expect = (room) => {
    const code = room && typeof room.error === 'string' ? room.error : '';
    const gone = ['room_not_found', 'room_expired', 'notFound', 'expired'].includes(code);
    // The notice needs the board to be open with the friend card on (ruling 0454 §3-4).
    return { screen: gone ? 'gone' : 'form', spicy: !gone && !!room && !code && room.closeFriends === true && !!room.openedAt };
  };
  const cases = [
    { error: 'room_not_found' },
    { error: 'room_expired' },
    { error: 'notFound' },
    { error: 'expired' },
    { error: 'room_full' },          // ★방은 살아 있다 — 사라짐이 아니다
    { error: 'rate_limited' },
    { id: 'r1', closeFriends: false },
    { id: 'r1', closeFriends: true },
    { id: 'r1', closeFriends: true, openedAt: 1 },
    { id: 'r1' },                     // ★플래그가 **없는** 방 — 뮤테이션이 여기서만 갈린다
    { id: 'r1', closeFriends: 1 },    // ★truthy 지만 true 가 아니다(고지는 명시일 때만)
    null,                             // ★못 읽음
    undefined,
  ];
  for (const room of cases) {
    assert.deepEqual(probeVerdict(room), expect(room),
      `판정이 정의와 다르다: ${JSON.stringify(room)}`);
  }
});

test('BP2 — ★못 읽은 것을 「없다」로 말하지 않는다(네트워크가 흔들려도 방은 산다)', () => {
  for (const room of [null, undefined, { error: 'network' }, { error: 'db_error' }]) {
    assert.equal(probeVerdict(room).screen, 'form',
      '읽기 실패를 사라짐으로 처리하면 멀쩡한 방이 죽었다고 나온다');
  }
});

test('BP3 — 목이 **실제로 돌려준 응답**을 먹여도 같은 판정이다', async () => {
  const created = await callMock('create', {}, { kind: 'party', birth: '1990-11-03', nickname: '예나' });
  assert.equal(created.status, 200, '방 생성이 안 됐다 — 이 잠금의 전제가 깨졌다');

  const alive = await callMock('get', { roomId: created.json.roomId });
  assert.equal(alive.status, 200);
  assert.equal(probeVerdict(alive.json).screen, 'form', '살아 있는 방인데 사라짐으로 갔다(대조군)');

  const missing = await callMock('get', { roomId: 'nope-nope-nope' });
  assert.equal(missing.status, 404);
  assert.equal(probeVerdict(missing.json).screen, 'gone', '없는 방인데 폼으로 갔다');

  /* 만료 — TTL 을 옮겨서 만든다(상수를 읽어 계산하지 않는다). */
  _stores.rooms.get(created.json.roomId).expiresAt = Date.now() - 1000;
  const dead = await callMock('get', { roomId: created.json.roomId });
  assert.equal(probeVerdict(dead.json).screen, 'gone', '만료된 방인데 폼으로 갔다');
  /* ★만료와 없음이 **같은 코드로 온다**(목의 lazy cleanup 이 행을 지우고 404). 그걸 적어 둔다 —
     화면 문구가 같은 것은 **버그가 아니라 서버 계약**이다(`0124` 조건 2ⓓ). */
  assert.equal(dead.json.error, 'room_not_found',
    '만료 코드가 바뀌었다 — 만료↔없음 문구 분기(renderRoomGone)를 다시 재라');
});

test('BP4 — 딥링크는 폼보다 **먼저** 확인으로 간다(순서가 곧 동작이다)', () => {
  const bootAt = SRC.indexOf('export async function boot()');
  assert.ok(bootAt > 0, 'boot 을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const body = SRC.slice(bootAt);
  const probe = body.indexOf('probeRoomThenRender(root, roomId)');
  const form = body.indexOf('renderForm(root, roomId);', bootAt > 0 ? 0 : 0);
  assert.ok(probe > 0, 'boot 이 딥링크를 선확인으로 안 보낸다 — 없는 방이 다시 조용해진다');
  assert.ok(form > probe,
    '폼이 선확인보다 먼저 오면 없는 방에서도 폼이 뜬다(return 이 앞서 먹는다)');
});

test('BP5 — 확인한 뒤에는 폼이 방을 **다시 안 읽는다**(요청 수가 안 는다)', () => {
  assert.match(SRC, /if \(roomId && !_roomSpicy && !_roomProbed\)/,
    '폼 쪽 getRoom 게이트에서 _roomProbed 가 빠졌다 — 딥링크 부팅 요청이 1 → 2 로 는다');
  assert.ok(!/_roomProbed = false;[\s\S]{0,80}_passOrdinal/.test(SRC),
    'resetPassState 가 _roomProbed 를 지우면 판을 리셋할 때마다 방을 다시 읽는다');
});

test('BP7 — 판정과 그것을 쓰는 곳이 **같은 말을 쓴다**(배선이 끊기면 운다)', () => {
  /* ★뮤테이션이 가르쳐 준 구멍: `plan.screen === 'never'` 로 바꿔도 아무도 안 울었다.
     판정은 맞는데 **아무도 안 듣는** 상태다. ⇒ 쓰는 쪽이 비교하는 말이 판정이 **낼 수 있는 말**인지 본다
     (구현을 베끼는 게 아니라 **두 쪽을 맞대 본다**). */
  const vFrom = SRC.indexOf('export function probeVerdict');
  const vTo = SRC.indexOf('function renderProbing');
  assert.ok(vFrom > 0 && vTo > vFrom, 'probeVerdict 구간을 못 잘랐다 — 좌표가 깨졌다');
  const screens = new Set([...SRC.slice(vFrom, vTo).matchAll(/screen: '([a-z]+)'/g)].map((m) => m[1]));
  assert.ok(screens.size >= 2, `판정이 내는 말이 ${screens.size}가지뿐이다 — 갈래가 사라졌다`);

  const cFrom = SRC.indexOf('async function probeRoomThenRender');
  const cTo = SRC.indexOf('export async function boot()');
  assert.ok(cFrom > 0 && cTo > cFrom, 'probeRoomThenRender 구간을 못 잘랐다');
  const consumer = SRC.slice(cFrom, cTo);
  const compared = [...consumer.matchAll(/plan\.screen === '([a-z]+)'/g)].map((m) => m[1]);
  assert.ok(compared.length > 0, '판정을 읽고도 **안 쓴다** — 사라짐 화면으로 가는 길이 없다');
  for (const word of compared) {
    assert.ok(screens.has(word),
      `쓰는 쪽이 '${word}' 를 기다리는데 판정은 그 말을 낸 적이 없다 — 배선이 끊겼다`);
  }
  assert.ok(consumer.indexOf('renderRoomGone(') < consumer.indexOf('renderForm('),
    '사라짐 분기가 폼보다 뒤에 있으면 영영 안 닿는다');
});

test('BP6 — 기다리는 동안 **보이는 것이 있다**(빈 화면 0 · 새 문구 0)', () => {
  const from = SRC.indexOf('function renderProbing');
  assert.ok(from > 0, 'renderProbing 이 없다 — 느린 네트워크에서 빈 화면이 오래 뜬다');
  const body = SRC.slice(from, SRC.indexOf('export function probeVerdict') > from
    ? SRC.indexOf('export function probeVerdict') : from + 900);
  assert.match(body, /t\('common\.loading'\)/,
    '기다리는 화면에 문장이 없다 — 회색 박스만 있으면 스크린리더는 아무 말도 못 듣는다');
  assert.ok(!/t\('(?!common\.loading)[^']+'\)/.test(body),
    '★새 문구가 들어왔다 — 조건 5 「새 문구 0」 위반(있는 문장만 쓴다)');
});
