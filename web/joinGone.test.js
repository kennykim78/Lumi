/**
 * ★**방이 사라졌을 때 갈 데가 있나** — 잠금 (2026-08-27 · 지시 `0102` 조건 3ⓑ).
 *
 * 실측이 시켰다: 만료된 딥링크로 들어가면 폼이 **정상으로 보이고**, 생일을 넣고 누른 뒤에야
 * 「방을 찾을 수 없어요」가 폼 안 한 줄로 뜬다. 그런데 **딥링크 폼에는 코드 입력칸도 홈 링크도 없다** —
 * 거기서 갈 데가 없었다. `renderRoomGone`(재입장 경로용)이 이미 있어서 **잇기만** 했다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — `join.js` 소스에서 **가는 길이 실제로 이어져 있나**(사라짐 분기가 폼 안내보다
 *     **먼저** 오나) · `room_full` 이 **사라짐 집합에 안 들어 있나** · 복구 화면이 무엇을 내놓나(키).
 *   · ⛔**안 본다** — **실렌더**다. 이 파일은 브라우저를 안 띄운다.
 *     ⇒ 「사람이 실제로 그 두 버튼을 본다」의 근거는 이 테스트가 아니라
 *        `_workspace/0103/errors-3.txt`(만료 방 → 「다시 시도」·「홈으로」)다.
 *        **초록을 그 근거로 오독하지 마라.**
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = readFileSync(pjoin(ROOT, 'web/join.js'), 'utf8');
const KO = JSON.parse(readFileSync(pjoin(ROOT, 'i18n/ko.json'), 'utf8'));

test('JG1 — 사라짐 분기가 폼 안내보다 먼저 온다(순서가 곧 동작이다)', () => {
  const gone = SRC.indexOf('if (isRoomGone(res)) return void renderRoomGone(root, roomId, res.error);');
  const note = SRC.indexOf("form.showError(isError(res) ? joinErrorMessage(res)");
  assert.ok(gone > 0, '합류 실패에서 renderRoomGone 으로 가는 길이 없다 — 만료 방이 막다른 길로 돌아간다');
  assert.ok(note > 0, '폼 안내 경로가 사라졌다 — 이 잠금의 전제가 깨졌다');
  assert.ok(gone < note, '사라짐 분기가 폼 안내 **뒤**에 있으면 영영 안 닿는다(return 이 앞서 먹는다)');
});

test('JG2 — `room_full` 은 사라짐이 아니다(방은 살아 있다)', () => {
  const m = SRC.match(/const ROOM_GONE_ERRORS = new Set\(\[([^\]]*)\]\)/);
  assert.ok(m, 'ROOM_GONE_ERRORS 를 못 찾았다 — 이름이 바뀌었으면 이 잠금을 같이 고쳐라');
  const codes = m[1].split(',').map((s) => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
  assert.ok(codes.includes('room_not_found') && codes.includes('room_expired'),
    '만료·삭제가 사라짐 집합에서 빠졌다');
  assert.ok(!codes.includes('room_full'),
    '`room_full` 을 사라짐으로 다루면 **거짓말**이다 — 방은 있고 자리가 없을 뿐이다');
});

test('JG3 — 복구 화면은 「다시 시도」와 「홈으로」를 내놓는다(문구가 실재한다)', () => {
  const body = SRC.slice(SRC.indexOf('function renderRoomGone'), SRC.indexOf('function memberInitial'));
  for (const key of ['common.retry', 'common.goHome']) {
    /* ⚠️★바늘을 **조각으로 조립한다** — 번역 호출 모양을 소스에 그대로 적으면
     *   `lumi-contract` 의 정적 스캐너가 **이 테스트 파일까지 읽어** 「없는 키를 쓴다」로 센다.
     *   ★그리고 **이 주석 자체가 두 번째 사례다**: 처음엔 그 모양을 주석에 적어 설명했다가
     *   46→47 을 다시 만들었다(같은 함정에 같은 회차에 두 번). 잣대가 잣대를 오염시키지 않게 한다. */
    const needle = 't' + '(' + "'" + key + "'" + ')';
    assert.ok(body.includes(needle), `복구 화면에 ${key} 가 없다 — 갈 데가 다시 사라진다`);
    const v = key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), KO);
    assert.ok(typeof v === 'string' && v.trim(), `${key} 가 ko 팩에 비어 있다`);
  }
});

/* ★**아직 막다른 길인 것을 테스트가 들고 있는다** — 고친 척하지 않기 위해서다.
 *   `room_full` 은 폼 안 한 줄로 끝나고, 딥링크 폼에는 코드 입력칸도 홈 링크도 없다.
 *   이 단언은 **현 상태를 잠그는 것이 아니라 빚을 들고 있는 것**이다 — 길을 내면 여기가 울고,
 *   그때 이 테스트를 「길이 있다」로 뒤집어라. */
test('JG4 — 빚: `room_full` 에는 아직 되돌아갈 길이 없다', () => {
  const seg = SRC.slice(SRC.indexOf('onJoin: async'), SRC.indexOf('trackRoomJoin'));
  assert.ok(!/room_full[\s\S]{0,200}(goHome|renderRoomGone)/.test(seg),
    '`room_full` 에 길을 냈다면 축하한다 — 이 단언을 뒤집어 「길이 있다」로 고쳐라(0103 §목록 3-2)');
});
