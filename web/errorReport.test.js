/**
 * ★★**무엇을 안 보내나 — 그것이 이 잠금의 전부다**(2026-08-28 · 지시 `0112` 조건 2ⓔ).
 *
 * 에러 보고는 「막히면 우리가 안다」를 얻는 대신 **사용자 값이 새 나갈 표면**을 하나 연다.
 * ⇒ 생년월일 · 이름 · 방 코드 · id · 쿼리스트링은 **안 나간다**를 기계가 든다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — 정제 함수의 **행동**(실제로 불러서) · 상한 · 전역 배선(멱등).
 *   · ⛔**안 본다** — GA4 에 **실제로 도착하는지**(그건 실서버·계정 자리 · `0111` §C 13).
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');

/* GA4 스니펫이 없으면 `track()` 은 무음이라, 여기서는 **정제 결과**를 직접 본다. */
const { sanitize, reportError, _resetErrorReport, sentCount, MAX_PER_SESSION, installErrorReporting } =
  await import('./errorReport.js');

beforeEach(() => _resetErrorReport());

test('ER1 ★생년월일·방 코드·id 는 **숫자가 통째로 사라진다**', () => {
  for (const [raw, must] of [
    ['birth 1990-11-03 invalid', '1990'],
    ['room code 482619 not found', '482619'],
    ['member 4907e4d57f28 missing', '4907'],
  ]) {
    const out = sanitize(raw);
    assert.ok(!out.includes(must), `★「${must}」 가 그대로 나간다: ${out}`);
    assert.ok(!/\d/.test(out), `★숫자가 남았다: ${out}`);
  }
});

test('ER2 ★사람이 넣은 한글은 안 나간다(이름·별명)', () => {
  const out = sanitize('Cannot read 예나 of undefined');
  assert.ok(!out.includes('예나'), `★이름이 나간다: ${out}`);
  assert.match(out, /Cannot read/, '우리 코드 메시지까지 지우면 진단이 안 된다');
});

test('ER3 ★URL 은 **쿼리·해시를 버리고 마지막 조각만**', () => {
  const out = sanitize('failed at http://x.test/public/join.html?room=abc123&code=482619');
  assert.ok(!out.includes('room='), `★쿼리가 나간다: ${out}`);
  assert.ok(!out.includes('482619'), '★방 코드가 나간다');
  assert.match(out, /<url:join\.html>/, `URL 을 알아볼 수 없게 뭉갰다: ${out}`);
});

test('ER4 ★깎고 나서 아무것도 안 남으면 **안 보낸다**', () => {
  assert.equal(sanitize(''), '');
  assert.equal(sanitize('1990-11-03'), '#### ## ##'.replace(/ /g, '-'), '숫자만이면 자리표시만 남는다');
  assert.equal(reportError({ message: '' }), false, '빈 메시지를 보냈다');
  assert.equal(reportError({ message: '예나' }), false, '★한글만 있는 메시지를 보냈다(깎으면 빈다)');
  assert.equal(sentCount(), 0);
});

test('ER5 ★한 판에 상한이 있다 — 폭주하면 배터리·요금이 나간다', () => {
  for (let i = 0; i < MAX_PER_SESSION + 5; i += 1) reportError({ message: 'boom' });
  assert.equal(sentCount(), MAX_PER_SESSION, `상한 ${MAX_PER_SESSION} 을 넘겼다`);
});

test('ER6 ★전역 배선은 **멱등**이고, 두 축을 다 건다', () => {
  const listeners = [];
  const fake = { addEventListener: (n) => listeners.push(n) };
  assert.equal(installErrorReporting(fake), true);
  assert.deepEqual(listeners, ['error', 'unhandledrejection']);
  assert.equal(installErrorReporting(fake), false, '두 번 걸면 리스너가 둘이 된다');
  assert.deepEqual(listeners, ['error', 'unhandledrejection'], '리스너가 늘었다');
});

test('ER7 ★새 제3자 수집기를 안 붙였다 — 이미 있는 GA4 안에서만', () => {
  const src = readFileSync(pjoin(ROOT, 'web/errorReport.js'), 'utf8');
  assert.match(src, /from '\.\/analytics\.js'/, 'GA4 경로를 안 쓴다');
  /* ★새 엔드포인트·새 SDK 가 붙으면 **개인정보 제3자 목록**이 바뀐다(legal = 감독 자리).
   *   그래서 이 파일에는 `fetch`·`XMLHttpRequest`·`sendBeacon`·외부 도메인이 **없어야** 한다. */
  for (const bad of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'https://']) {
    assert.ok(!src.includes(bad), `★${bad} 가 들어왔다 — 제3자 축을 건드린다`);
  }
});

test('ER8 sends message, file name, line number and screen name (privacy sentence)', () => {
  const calls = [];
  const prev = { window: globalThis.window, location: globalThis.location };
  globalThis.window = { gtag: (...a) => calls.push(a) };
  Object.defineProperty(globalThis, 'location', { value: { hash: '#/today?room=abc123' }, configurable: true, writable: true });
  try {
    reportError({ message: 'boom', source: 'http://x.test/web/app.js?v=3', line: 42 });
  } finally {
    globalThis.window = prev.window;
    globalThis.location = prev.location;
  }
  const sent = calls[0][2];
  assert.equal(sent.message, 'boom');
  assert.match(sent.source, /app\.js/);
  assert.equal(sent.line, 42);
  assert.equal(sent.route, '#/today');
});
