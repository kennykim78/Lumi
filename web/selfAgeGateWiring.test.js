/**
 * Q2-207 / K-032 — 「나」 칸 나라 하한(KR 13 · VN 16) 배선 잠금(오늘 폼 · 혼자 궁금해요 · 방 호스트).
 *
 *   배경: 연령 문은 온보딩 · 설정 · 손님 길에만 있었고 위 세 입구의 「나」 칸은 위젯 하한(만 10)만 봤다 →
 *   `ageConfirmed=1` ∧ `selfBirth` 없음(옛 동의 이행 상태)에서 만 10~12 세가 결과 화면 · 방 생성까지 갔다(판정 0402 §3-5).
 *
 *   W1 도우미 `selfAgeNote` — getMinAge(getCountry()) 를 읽고 selfBirthVerdict 로 판정하고 문구는 onboarding.tooYoung{age} (새 키 0).
 *   W2 입구 셋 각각 — 「나」 생일을 쓰는 동작(오늘: getSoloUser · 궁금해요: getSoloUser · 호스트: createRoom) **앞에** 도우미를 await 하고
 *      걸리면 return 한다. (소스 형태 잠금 — 실렌더는 selfAgeGateRender.test.js 가 본다.)
 *   W3 경계 — 같은 판정(selfBirthVerdict)으로 KR 정확 13 = ok · 하루 모자라면 tooYoung · VN 16 에서도(구현 베끼지 않고 날짜 산술로 다시 계산).
 *
 * ⚠️ 안 보는 것: 실제 렌더 · 클릭 · 문구가 화면에 서는지(= selfAgeGateRender.test.js · 무겁다) · 손님 길 · 온보딩 · 설정(각자 기존 시험) ·
 *   peopleAdd · 상대 칸(「나」 아님 · 범위 밖).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { selfBirthVerdict, ageOf } from './ui/birthField.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(join(ROOT, 'web/app.js'), 'utf8');

function slice(from, to, fromAt = 0) {
  const a = APP.indexOf(from, fromAt);
  assert.ok(a >= 0, `장치 오류: 시작 표지를 못 찾았다: ${from}`);
  const b = APP.indexOf(to, a);
  assert.ok(b > a, `장치 오류: 끝 표지를 못 찾았다: ${to}`);
  return APP.slice(a, b + to.length); // 끝 표지(= 「나」 생일을 쓰는 동작)를 포함한다
}

test('W1 도우미 selfAgeNote — getMinAge(getCountry()) + selfBirthVerdict + onboarding.tooYoung{age} · 리터럴 하한 없음', () => {
  const body = slice('async function selfAgeNote(', '\n}\n').slice(0, -3);
  assert.match(body, /selfBirthVerdict\(/, body);
  assert.match(body, /'onboarding\.tooYoung', \{ age: minAge \}/, body);
  assert.ok(!/\b1[0-9]\b/.test(body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), `리터럴 나이가 있다: ${body}`);
  assert.match(APP, /getMinAge\(getCountry\(\)\)/);
});

const gateBefore = (body, action, name) => {
  const g = body.search(/await selfAgeNote\(/);
  const a = body.indexOf(action);
  assert.ok(g >= 0, `${name}: selfAgeNote 를 await 하지 않는다`);
  assert.ok(a >= 0, `장치 오류: ${name} 동작 표지(${action})가 없다`);
  assert.ok(g < a, `${name}: 연령 문이 「나」 생일을 쓰는 동작(${action}) 뒤에 있다`);
  assert.match(body.slice(g, a), /return;/, `${name}: 걸려도 return 하지 않는다`);
};

test('W2a 오늘 폼(doReveal · 폼 모드) — getSoloUser 앞에서 하한 문', () => {
  const body = slice('const doReveal = async (focusTags) => {', 'const user = getSoloUser(birth');
  assert.match(body, /if \(input\)[\s\S]{0,200}await selfAgeNote\(birth\)/, '폼 모드(input)에서만 문을 건다(칩 모드 생일은 저장 때 이미 검증)');
  gateBefore(body, 'getSoloUser', '오늘 폼');
});

test('W2b 혼자 궁금해요(curiousSelfGate) — getSoloUser 앞에서 하한 문', () => {
  const body = slice('function curiousSelfGate(', 'getSoloUser(birth,');
  gateBefore(body, 'getSoloUser(birth,', '궁금해요');
  assert.match(body, /cta\.addEventListener\('click', async/, '문이 async 클릭 핸들러 안에 있어야 한다');
});

test('W2c 방 호스트(renderParty 폼 모드) — createRoom 앞에서 하한 문', () => {
  const start = APP.indexOf('const host = readHost();');
  assert.ok(start >= 0, '장치 오류: 호스트 클릭 핸들러를 못 찾았다');
  const body = slice('const host = readHost();', 'createRoom({', start);
  assert.match(body, /if \(hostInput\)[\s\S]{0,200}await selfAgeNote\(host\.birth\)/, '폼 모드(hostInput)에서만 문을 건다(칩 모드 생일은 이미 검증)');
  gateBefore(body, 'createRoom', '방 호스트');
});

/* W3 — 경계: 기준일에서 만 N 년 전 같은 날 = ok · 다음 날 태어난 사람 = tooYoung. 날짜 산술은 여기서 직접 한다. */
const ASOF = '2026-08-05';
const shiftYears = (iso, y) => `${Number(iso.slice(0, 4)) - y}${iso.slice(4)}`;
const nextDay = (iso) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };

for (const [country, min] of [['KR', 13], ['VN', 16]]) {
  test(`W3 ${country} 하한 ${min} — 정확 ${min} 세 통과 · 하루 모자라면 tooYoung`, () => {
    const ok = shiftYears(ASOF, min);
    const bad = nextDay(ok);
    assert.equal(ageOf(ok, ASOF), min);
    assert.equal(ageOf(bad, ASOF), min - 1);
    assert.equal(selfBirthVerdict(ok, min, ASOF), 'ok');
    assert.equal(selfBirthVerdict(bad, min, ASOF), 'tooYoung');
  });
}

test('W3 대조군 — KR 13 에서 통과인 2013-08-05 는 VN 16 에서 tooYoung', () => {
  assert.equal(selfBirthVerdict('2013-08-05', 13, ASOF), 'ok');
  assert.equal(selfBirthVerdict('2013-08-05', 16, ASOF), 'tooYoung');
});
