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

/* ★★**구간을 자르는 자를 먼저 잠근다**(2026-08-27 · `0104` 조건 2ⓑ 를 하다 발견).
 *   `0103` 의 `JG4` 는 `SRC.slice(indexOf('onJoin: async'), indexOf('trackRoomJoin'))` 로 잘랐는데
 *   `trackRoomJoin` 은 **파일 맨 위 import 줄(404)** 에 먼저 나온다 → 시작(23,125)보다 앞이라
 *   **자른 구간이 빈 문자열**이었다. 그런데 단언이 **부정형**(`!regex`)이라 빈 문자열에서 **늘 통과**했다.
 *   ⇒ ★**공허한 단언을, 공허한 단언을 다루는 회차에 내가 직접 만들었다.**
 *   ⇒ 구간을 자를 때는 **시작 뒤에서** 끝을 찾고, **구간이 비면 그 자체로 터뜨린다.** */
function onJoinSegment() {
  const from = SRC.indexOf('onJoin: async');
  assert.ok(from > 0, 'onJoin 핸들러를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const to = SRC.indexOf('trackRoomJoin(', from);          // ★반드시 `from` **뒤에서** 찾는다
  assert.ok(to > from, '구간 끝을 시작 뒤에서 못 찾았다 — 빈 구간은 무엇이든 통과시킨다');
  return SRC.slice(from, to);
}

test('JG1 — 사라짐 분기가 폼 안내보다 먼저 온다(순서가 곧 동작이다)', () => {
  const gone = SRC.indexOf('if (isRoomGone(res)) return void renderRoomGone(root, roomId, res.error);');
  const note = SRC.indexOf('isError(res) ? joinErrorMessage(res) : t(\'join.failed\')');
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
  for (const key of ['join.mode.code', 'common.goHome']) {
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

/* ★★**빚을 갚았다 — 그래서 단언을 뒤집는다**(2026-08-27 · 지시 `0104` 조건 2ⓑ).
 *   `0103` 은 이 자리를 **「아직 길이 없다」로 잠가** 두었다. 길을 내면 울도록 세운 형태였고,
 *   실제로 울었다. ⇒ 이제는 **길이 있다**를 잠근다.
 *   ⚠️★**사라짐 화면으로 보내는 것은 답이 아니다** — 방은 살아 있다. 그 구별을 같이 든다. */
test('JG4 — `room_full` 에는 되돌아갈 길이 있다(그리고 사라짐 화면이 아니다)', () => {
  const seg = onJoinSegment();
  assert.match(seg, /room_full/, '`room_full` 분기가 사라졌다');
  assert.match(seg, /common\.goHome/, '★`room_full` 에서 갈 수 있는 곳이 없다 — 막다른 길로 되돌아갔다');
  /* ⚠️★**주석을 코드로 읽지 않는다.** 첫 판은 원문에 그대로 정규식을 댔고, 바로 위 주석의
   *   「`room_full` 은 여기 안 든다 … 사라짐 화면으로 보내면 거짓말이다」가 걸려 **가짜 위반**이 났다.
   *   (이 리포의 단골 함정 — 문자열을 구조로 읽는 코드.) ⇒ 주석을 걷고 잰다. */
  const code = seg.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
  assert.ok(!/room_full[\s\S]{0,200}renderRoomGone/.test(code),
    '★`room_full` 을 사라짐 화면으로 보내면 **거짓말**이다 — 방은 있고 자리가 없을 뿐이다');
});

/* ★★**JG6 — 사라짐 화면의 문단 구조를 실행해서 잰다**(0443 UX A · qa N1).
 *   JG3 은 키가 **소스에 있나**만 봐서 두 문단의 개수·순서·합침·중복·본문 삭제를 하나도 못 봤다
 *   (사본 변형 5종 전부 초록 · 실측). ⇒ `renderRoomGone` 함수 본문을 **이 소스에서 잘라 실제로 돌리고**
 *   (구간 = `function renderRoomGone` ~ `function memberInitial` · 비면 터진다), 최소 DOM 스텁에 그려진
 *   자식 목록을 **리터럴 기대값**과 비교한다.
 *   ⚠️**보는 것 / 안 보는 것**: 본다 — 자식 순서·태그·문구(ko 팩 값). 안 본다 — 클래스·스타일·실브라우저
 *   렌더·vi 팩(키 패리티는 `lumi-contract` 소관) · (클릭 동작은 JG7b 가 본다). 함수가 이 구간 밖 이름을 새로
 *   쓰면 ReferenceError 로 터진다(모르면 터진다 — 스텁으로 덮지 않는다). */
function runRoomGone(errorCode) {
  const from = SRC.indexOf('function renderRoomGone(');
  assert.ok(from > 0, 'renderRoomGone 을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const to = SRC.indexOf('function memberInitial', from);
  assert.ok(to > from, '구간 끝을 시작 뒤에서 못 찾았다 — 빈 구간은 무엇이든 통과시킨다');
  const elFrom = SRC.indexOf('function el(tag, className, text) {');
  assert.ok(elFrom > 0, 'el() 헬퍼를 못 찾았다');
  const elTo = SRC.indexOf('\n}\n', elFrom);
  assert.ok(elTo > elFrom, 'el() 헬퍼 끝을 못 찾았다');
  const src = SRC.slice(elFrom, elTo + 2) + '\n' + SRC.slice(from, to);
  const mk = (tag) => ({
    tag, className: '', textContent: undefined, children: [], href: undefined, type: undefined,
    appendChild(n) { this.children.push(n); return n; },
    addEventListener() {},
    replaceChildren(...ns) { this.children = ns; },
  });
  const documentStub = { createElement: mk };
  const lookup = (key) => {
    const v = key.split('.').reduce((n, p) => (n == null ? undefined : n[p]), KO);
    assert.equal(typeof v, 'string', `${key} 가 ko 팩에 없다`);
    return v;
  };
  // eslint-disable-next-line no-new-func
  const factory = new Function('document', 't', 'renderForm', 'appUrlFor', 'resetPassState', 'history', 'location', 'Mascot',
    '"use strict";\n' + src + '\nreturn renderRoomGone;');
  const fn = factory(documentStub, lookup, () => {}, (h) => 'app' + h,
    () => {}, { replaceState() {} },
    { href: 'https://x.test/public/join.html?room=ROOM1' },
    ({ kind, size }) => ({ tag: 'svg', kind, size, classList: { add() {} } }));
  const root = mk('div');
  fn(root, 'ROOM1', errorCode);
  assert.equal(root.children.length, 1, '루트에 section 하나가 아니다');
  // The approved moon stands first (mock 12/25 screen 2); the words and buttons after it are what JG6/JG7 lock.
  const [face, ...kids] = root.children[0].children;
  assert.deepEqual([face.tag, face.kind, face.size], ['svg', 'moon', 96]);
  return kids;
}

/* 리터럴 기대값 — 구현에서 복사하지 않고 정본 구조(h1 → 고지 p → 다음 행동 p → 버튼 → 홈 링크)를 손으로 적었다. */
// RC39 5a-r1: 없는 방/만료는 일반 TTL. 두 문단과 복구 동작 잠금은 그대로 유지.
const TTL_LITERAL = '방은 만든 뒤 6시간이 지나면 사라져요.';
const BODY_LITERAL = '친구들과 함께노는 궁합을 보는 방이에요. 이미 닫혔을 수 있어요. 보낸 사람에게 새 링크를 받아 주세요.';

for (const [code, h1Key] of [['room_expired', 'join.error.expired'], ['room_not_found', 'join.error.notFound']]) {
  test(`JG6 — 사라짐 화면(${code}): h1 뒤 정확히 두 문단 — 고지 다음 행동, 합침·중복·삭제 0`, () => {
    const kids = runRoomGone(code);
    assert.deepEqual(kids.map((n) => n.tag), ['h1', 'p', 'p', 'button', 'a'],
      '자식 순서/개수가 정본(h1 · p · p · button · a)이 아니다 — 문단이 빠졌거나 합쳐졌거나 늘었다');
    assert.equal(kids[0].textContent, KO.join.error[h1Key.split('.')[2]], 'h1 문구가 에러 코드와 안 맞는다');
    assert.equal(kids[1].textContent, TTL_LITERAL, '첫 문단은 일반 6시간 고지(join.ttlGeneral)여야 한다');
    assert.equal(kids[2].textContent, BODY_LITERAL, '둘째 문단은 다음 행동(join.gone.body) 그대로여야 한다');
    assert.ok(!kids[2].textContent.includes('6시간'), '둘째 문단에 6시간 문장이 있다 — 고지 중복');
    assert.equal(kids.filter((n) => typeof n.textContent === 'string' && n.textContent.includes('6시간')).length, 1,
      '6시간 고지는 화면에 정확히 한 번');
    // 리터럴이 팩과 어긋나면(팩 문구 개정) 여기서 먼저 운다 — 구조 결함과 문구 개정을 가른다.
    assert.equal(KO.join.ttlGeneral, TTL_LITERAL, 'ko join.ttlGeneral 문구가 바뀌었다 — 리터럴을 같이 고쳐라');
    assert.equal(KO.join.gone.body, BODY_LITERAL, 'ko join.gone.body 문구가 바뀌었다 — 리터럴을 같이 고쳐라');
  });
}

/* ★JG7 — 0442 C-2: 사라짐 화면의 1차 버튼은 「코드로 들어가기」다(죽은 방에 다시 붙는 「다시 시도」 아님).
 *   누르면 ① 판 상태 리셋(_passMode 가 pass 로 남으면 roomId 없는 폼이 돌려 쓰기로 그려진다)
 *   ② 주소에서 room 파라미터 제거(replaceState) ③ renderForm(root, null) = 코드 칸 있는 폼.
 *   ⚠️안 보는 것: 실브라우저 렌더 · 폼 안의 코드 칸 실제 표시(showCodeInput: !roomId 는 join.js 소스 단언으로만). */
test('JG7 — 사라짐 화면 1차 버튼: 문구=join.mode.code · 누르면 상태 리셋 · 주소 room 제거 · renderForm(root, null)', () => {
  const kids = runRoomGone('room_expired');
  const btn = kids[3];
  assert.equal(btn.tag, 'button');
  assert.equal(btn.textContent, KO.join.mode.code, '1차 버튼 문구가 join.mode.code 가 아니다');
  assert.notEqual(btn.textContent, KO.common.retry, '「다시 시도」가 남았다');
  const g0 = SRC.indexOf('function renderRoomGone(');
  const g1 = SRC.indexOf('function memberInitial', g0);
  assert.ok(g0 > 0 && g1 > g0, 'renderRoomGone 구간을 못 찾았다 — 빈 구간은 부정 단언을 늘 통과시킨다');
  const src = SRC.slice(g0, g1);
  assert.ok(!/renderForm\(root, roomId\)/.test(src), '죽은 방(roomId)으로 폼을 다시 그리는 길이 남았다');
});

test('JG7b — 클릭 실행: reset → replaceState(room 없음 · 나머지 보존) → renderForm(root, null)', () => {
  const calls = [];
  const handlers = [];
  const from = SRC.indexOf('function renderRoomGone(');
  const to = SRC.indexOf('function memberInitial', from);
  const elFrom = SRC.indexOf('function el(tag, className, text) {');
  const elTo = SRC.indexOf('\n}\n', elFrom);
  const src = SRC.slice(elFrom, elTo + 2) + '\n' + SRC.slice(from, to);
  const mk = (tag) => ({
    tag, children: [], appendChild(n) { this.children.push(n); return n; },
    addEventListener(ev, fn) { if (ev === 'click') handlers.push(fn); },
    replaceChildren(...ns) { this.children = ns; },
  });
  const lookup = (key) => key.split('.').reduce((n, p) => n[p], KO);
  // eslint-disable-next-line no-new-func
  const f = new Function('document', 't', 'renderForm', 'appUrlFor', 'resetPassState', 'history', 'location', 'Mascot',
    '"use strict";\n' + src + '\nreturn renderRoomGone;');
  const root = mk('div');
  f({ createElement: mk }, lookup, (r, id) => calls.push(['renderForm', r === root, id]), (h) => h,
    () => calls.push(['reset']),
    { replaceState: (s, ti, url) => calls.push(['replace', String(url)]) },
    { href: 'https://x.test/public/join.html?room=ROOM1&utm=a#/h' },
    () => ({ classList: { add() {} } }))(root, 'ROOM1', 'room_not_found');
  assert.equal(handlers.length, 1, '클릭 핸들러가 정확히 하나여야 한다');
  handlers[0]();
  assert.deepEqual(calls[0], ['reset'], '판 상태(_passMode)를 먼저 리셋해야 한다');
  assert.equal(calls[1][0], 'replace');
  assert.ok(!/[?&]room=/.test(calls[1][1]), `주소에 room 이 남았다: ${calls[1][1]}`);
  assert.ok(calls[1][1].includes('utm=a'), '다른 파라미터까지 지웠다');
  assert.deepEqual(calls[2], ['renderForm', true, null], 'renderForm(root, null) 이 아니다');
});

/* ⚠️JG7c 가 보는 것 / 안 보는 것(0442 C-2 qa): 본다 — 코드 칸 조건 소스 + resetPassState 가 code/2 를 **낸다**(import 실패는 터진다).
 *   안 본다 — 「pass 였다가 리셋으로 code 가 된다」 전이: pass 로 만드는 setter 가 export 돼 있지 않아 이 파일에서 만들 수 없다
 *   (리셋이 몸통 비움이어도 초기 상태가 code/2 라 초록 · 뮤턴트 생존으로 실측). 그 전이의 근거 = qa 실브라우저 실행(B 경로)뿐이다. */
test('JG7c — roomId 없이 폼이 그려질 때: 코드 칸 조건 + resetPassState 뒤 code/2 (전이는 안 봄 · 위 주석)', async () => {
  assert.match(SRC, /showCodeInput: !roomId/, 'roomId 없을 때 코드 칸 조건이 바뀌었다');
  const mod = await import('./join.js');
  mod.resetPassState();
  assert.deepEqual(mod.passState(), { mode: 'code', ordinal: 2 }, 'resetPassState 뒤 상태가 code/2 가 아니다');
});

/* ★폼 모듈이 그 길을 **실제로 낼 수 있나** — 문구 슬롯만 있고 링크 슬롯이 없으면 위 단언은 공허하다. */
test('JG5 — 폼에 빠져나갈 길 슬롯이 있고, 안 주면 안 보인다(회귀 0)', () => {
  const form = readFileSync(pjoin(ROOT, 'web/screens/join-form.js'), 'utf8');
  assert.match(form, /data-role="note-escape"/, '빠져나갈 길 슬롯이 없다');
  assert.match(form, /if \(!escape[^\n]*\{ slot\.hidden = true; return; \}/,
    '★안 넘겼을 때 숨기지 않으면 **모든 에러 화면에 빈 칸**이 생긴다(회귀)');
});
