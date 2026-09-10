/**
 * ★★**상시 잠금 — 정규식 안의 제어문자는 다시 들어오지 않는다** (`0220` 조건 4-b).
 *
 * ★왜 상시인가 — **세 번 났다**(golden-lint · `0216-ds-display-reach` · `room-ritual-wait.test`).
 *   세 번이면 버릇이고, 버릇은 **회귀로** 잡는다. 이 파일이 빨개지면 누가 또 바이트를 박은 것이다.
 *
 * ★여기서 재는 것: 결함 후보 **0** · 잣대가 **무는가**(합성 입력) · 면제가 **세어져 있나** ·
 *   그리고 ★**고친 그 자리가 다시 죽지 않았나**(`room-ritual-wait` 니들 셋).
 * ★안 보는 것: 정규식 리터럴의 정밀 파싱(줄 단위 어림 · 자 헤더에 적혀 있다) · `.json`·`.md`.
 *
 * ⚠️★★**이 파일이 스스로 같은 사고를 두 번 냈다** — 기대값을 **글자로 적으려다** 그 글자가
 *   리터럴 바이트가 됐다. ⇒ ★**철자가 아니라 성질로 잰다**(「무엇으로 쓰였나」가 아니라 「무엇을 하나」).
 *   제어문자가 필요하면 **`String.fromCharCode` 로 만든다** — 소스에는 인쇄 가능한 글자만 둔다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  scan, isControl, showControls, looksRegex, INTENDED, intendedFile, EXCLUDED_CODES, CTRL_RE_SOURCE,
} from './0220-ctrlchar-scan.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const BS = String.fromCharCode(8);
const ctrlCount = (s) => [...s].map((c) => c.charCodeAt(0)).filter(isControl).length;

test('K1 — ★결함 후보 **0** (정규식 안에 박힌 제어문자가 없다)', () => {
  const r = scan();
  assert.ok(r.files > 300, `훑은 파일 ${r.files} — 스캔이 비었으면 이 시험이 공허하다`);
  assert.deepEqual(r.defects.map((h) => `${h.file}:${h.line} ${h.codes.join(' ')}`), [],
    '★정규식·소스에 제어문자가 다시 들어왔다 — 네 번째다');
});

test('K2 — 뮤테이션: 잣대가 **문다**(합성 입력에 바이트를 심으면 잡는다)', () => {
  // 합성 입력 — 파일에 안 쓴다. `\b` 를 쓰려다 바이트가 박힌 그 모양 그대로.
  const bent = `for (const re of [/${BS}birth${BS}/]) {`;
  assert.equal(ctrlCount(bent), 2, '심은 바이트가 둘이 아니다 — 대조군이 안 섰다');
  assert.equal(looksRegex(bent), true, '정규식 줄로 안 읽힌다');
  assert.match(showControls(bent), /<0x08>/, '보이게 만드는 자가 0x08 을 안 드러낸다');
  // 반대 방향 — 멀쩡한 줄은 안 문다.
  assert.equal(ctrlCount('for (const re of [/\\bbirth\\b/]) {'), 0);
});

test('K3 — 면제는 **세어져 있다**(의도된 NUL 구분자 셋 · 목록 밖은 결함)', () => {
  const r = scan();
  assert.equal(INTENDED.length, 3, '등재가 늘었다 — 늘었으면 읽어서 확인하고 사유를 적어라');
  for (const f of INTENDED) {
    assert.ok(f.why && f.why.length > 5, `${f.file}: 사유가 비었다`);
    assert.ok(r.intended.some((h) => h.file === f.file),
      `${f.file}: 등재됐는데 **실제로 제어문자가 없다** — 면제가 공허하다(지워라)`);
  }
  assert.equal(intendedFile('tools/output-hygiene.mjs') !== null, true);
  assert.equal(intendedFile('tools/measure/0220-ctrlchar-scan.mjs'), null, '자기 자신을 면제로 빼면 안 된다');
});

test('K4 — 뺀 것을 **적어 뒀다**(탭·개행·CR 은 다른 축)', () => {
  assert.deepEqual([...EXCLUDED_CODES].sort((a, b) => a - b), [0x09, 0x0a, 0x0d]);
  for (const c of EXCLUDED_CODES) assert.equal(isControl(c), false, `0x${c.toString(16)} 을 안 뺐다`);
  for (const c of [0x00, 0x01, 0x08, 0x1b, 0x7f]) assert.equal(isControl(c), true);
});

test('K5 — ★자 자신이 **범위를 문자열로** 세운다(리터럴로 쓰면 자기를 문다)', () => {
  // ① 범위 문자열에 **인쇄 불가능한 글자가 하나도 없다**(전부 ASCII 이스케이프로 적혔다).
  assert.equal(ctrlCount(CTRL_RE_SOURCE), 0, '★범위가 **리터럴 바이트**로 적혔다 — 이 자가 자기를 문다');
  // ② 그런데도 **실제로 제어문자를 문다**(①만 있으면 「빈 범위」도 통과한다).
  for (const c of [0x00, 0x08, 0x1b, 0x7f]) {
    assert.equal(new RegExp(CTRL_RE_SOURCE).test(String.fromCharCode(c)), true, `0x${c.toString(16)} 을 안 문다`);
  }
  assert.equal(new RegExp(CTRL_RE_SOURCE).test('abc 가나다'), false, '멀쩡한 글자를 문다 — 잣대가 너무 넓다');
  // ③ 자 자신에 제어문자 0.
  assert.equal(ctrlCount(readFileSync(join(ROOT, 'tools/measure/0220-ctrlchar-scan.mjs'), 'utf8')), 0,
    '자 자신에 제어문자가 있다');
  // ④ 이 시험 파일도 마찬가지다 — ★기대값을 글자로 적다 두 번 밟은 자리다.
  assert.equal(ctrlCount(readFileSync(join(ROOT, 'tools/measure/0220-ctrlchar.test.mjs'), 'utf8')), 0,
    '★시험 파일이 자기 손으로 바이트를 넣었다');
});

test('K6 — ★고친 자리가 **다시 죽지 않았다**(`room-ritual-wait` 니들 셋)', () => {
  const src = readFileSync(join(ROOT, 'web/screens/room-ritual-wait.test.mjs'), 'utf8');
  assert.equal(ctrlCount(src), 0, '★0x08 이 돌아왔다 — PII 가드의 절반이 다시 죽는다');
  /* 그리고 **낱말 경계 문법**으로 서 있다. ⛔기대값을 정규식 리터럴로 적지 않는다 —
   *   `'\\b'` 는 두 글자 ASCII 라 바이트가 박힐 자리가 없다(위 ⚠️). */
  const wb = '\\b';
  assert.ok(src.includes(`/${wb}\\d{4}-\\d{2}-\\d{2}${wb}/`), '날짜 니들이 낱말 경계로 안 서 있다');
  assert.ok(src.includes(`/${wb}birth${wb}/`), '`birth` 니들이 낱말 경계로 안 서 있다');
  // ★그 셋이 **실제로 무는지**는 그 파일의 양성 대조가 든다 — 여기서는 **살아 있는 문법**까지다.
  assert.ok(src.includes('양성 대조'), '양성 대조가 사라졌다 — 죽은 니들을 다시 못 본다');
});
