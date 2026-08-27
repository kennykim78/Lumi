/**
 * `hollow-assert` 자기 검사 — ★**실제로 있었던 셋에 대고 잰다.**
 *
 * ★**이 자를 만든 근거가 그 셋이다**(`0104 §2ⓓ` → `0106` 조건 4ⓑ):
 *   `JG4`(늘참) · `S9`(절대수 · N=1) · `H7`(절대수 · N=18).
 * ⇒ **셋을 다 잡는지 git 판본에 대고 확인한다.** 안 그러면 「무언가 92건을 잡는 자」이지
 *   **「이 셋을 잡는 자」가 아니다** — 그리고 실제로 첫 판이 정확히 그 상태였다(셋 다 놓쳤다).
 *
 * ⚠️ 이 파일이 **못 보는 것**: 후보가 **진짜 공허한지**는 안 본다(정적 텍스트라 모른다).
 *   ★「빌 수 있다」와 「비어 있다」는 다르다 — 이 자는 앞쪽만 낸다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { findAlwaysTrue, findFrozenCount, findClosedSample,
  hasTwoArgIndexOfSlice, slicedNames, scan, EXEMPT, CLOSED_NAMES } from './hollow-assert.mjs';

const show = (ref) => execSync(`git show ${ref}`, { encoding: 'utf8', maxBuffer: 1e8 });

/* ── 실물 셋 — 이 자가 존재하는 이유 ─────────────────────────────── */

test('HA1 ★`JG4`(늘참) — 시작보다 앞에서 잘라 늘 통과하던 단언을 잡는다', () => {
  const hits = findAlwaysTrue(show('b5f3d12:web/joinGone.test.js'), 'JG4');
  assert.ok(hits.length >= 1, '★이 자를 만든 세 사례 중 하나를 못 잡는다');
  assert.match(hits[0].text, /room_full/);
});

test('HA2 ★`S9`(절대수 N=1) — 이력을 더 적으면 빨개지던 단언을 잡는다', () => {
  const hits = findFrozenCount(show('c2db13a:tools/snapshot-axes.test.mjs'), 'S9');
  assert.ok(hits.length >= 1, '★`=== 1` 을 임계값으로 잘라 내면 이 사례를 놓친다(첫 판이 그랬다)');
  assert.ok(hits.some((h) => /mis\.length/.test(h.text)));
});

test('HA3 ★`H7`(절대수 N=18) — 보류가 줄면 빨개지던 단언을 잡는다', () => {
  const hits = findFrozenCount(show('c2db13a:tools/hold-gate-material.test.mjs'), 'H7');
  assert.ok(hits.length >= 1, '★단언 줄만 보면 `const split = conditionSplit()` 형태를 놓친다');
  assert.ok(hits.some((h) => h.n >= 5), `잡힌 수: ${hits.map((h) => h.n)}`);
});

test('HA4 ★고친 뒤에는 셋 다 안 잡힌다 — 처방이 실제로 형태를 바꿨나', () => {
  assert.equal(findAlwaysTrue(show('HEAD:web/joinGone.test.js'), 'x').length, 0,
    '`JG4` 를 고쳤는데 아직 잡힌다');
  const s9 = findFrozenCount(show('HEAD:tools/snapshot-axes.test.mjs'), 'x');
  assert.ok(!s9.some((h) => /mis\.length/.test(h.text)), '`S9` 가 아직 절대수다');
  const h7 = findFrozenCount(show('HEAD:tools/hold-gate-material.test.mjs'), 'x');
  assert.ok(!h7.some((h) => /split\.length|cs\.length/.test(h.text)), '`H7` 이 아직 절대수다');
});

/* ── 파서 — 문자열을 구조로 읽는 자리(이 리포 단골 함정) ─────────── */

test('HA5 ★`slice(indexOf(a), indexOf(b))` 를 괄호로 센다 — 정규식은 여기서 틀린다', () => {
  // ★첫 판은 `slice([^)]*,` 였고, 안쪽 `indexOf('…')` 의 닫는 괄호에 먼저 걸려 **쉼표를 못 봤다.**
  assert.equal(hasTwoArgIndexOfSlice("S.slice(S.indexOf('a'), S.indexOf('b'))"), true);
  assert.equal(hasTwoArgIndexOfSlice('S.slice(S.indexOf("a"))'), false, '인자 하나는 이 형태가 아니다');
  assert.equal(hasTwoArgIndexOfSlice('S.slice(0, 10)'), false, '경계가 indexOf 에서 안 왔다');
  assert.deepEqual(slicedNames("const seg = S.slice(S.indexOf('a'), S.indexOf('b'));"), ['seg']);
  assert.deepEqual(slicedNames('const x = S.slice(0, 5);'), []);
});

test('HA6 ★잘린 값을 **보는** 단언만 든다 — 문맥에 있다고 다 잡으면 오탐이 난다', () => {
  const bleed = [
    "const seg = SRC.slice(SRC.indexOf('a'), SRC.indexOf('b'));",
    'assert.ok(!/x/.test(other));',            // ← seg 를 안 본다
  ].join('\n');
  assert.equal(findAlwaysTrue(bleed, 'x').length, 0, '★문맥 오염 — 다른 값을 보는 단언까지 걸렸다');
  const real = [
    "const seg = SRC.slice(SRC.indexOf('a'), SRC.indexOf('b'));",
    'assert.ok(!/x/.test(seg));',
  ].join('\n');
  assert.equal(findAlwaysTrue(real, 'x').length, 1);
});

test('HA7 ★빈 구간을 막는 가드가 있으면 후보가 아니다(그 가드가 곧 처방이다)', () => {
  const guardedByLength = [
    "const seg = SRC.slice(SRC.indexOf('a'), SRC.indexOf('b'));",
    "assert.ok(seg.length > 200, '구간이 비었다');",
    'assert.ok(!/x/.test(seg));',
  ].join('\n');
  assert.equal(findAlwaysTrue(guardedByLength, 'x').length, 0);
  // ★같은 잘린 값에 **긍정 단언**이 있으면 비어 있을 때 그쪽이 먼저 터진다(실측: `leadBlock.test.js`).
  const guardedByPositive = [
    "const chips = pool.slice(pool.indexOf('a'), pool.indexOf('b'));",
    "assert.equal((chips.match(/y/g) || []).length, 4, '칩 4개');",
    'assert.ok(!/x/.test(chips));',
  ].join('\n');
  assert.equal(findAlwaysTrue(guardedByPositive, 'x').length, 0);
});

test('HA8 ★닫힌 이름 표본 — 그 항목이 닫히면 죽는 단언', () => {
  const hits = findClosedSample("assert.equal(v['13j'], '산출처');", 'x');
  assert.equal(hits.length, 1);
  assert.equal(hits[0].name, '13j');
  assert.ok(CLOSED_NAMES.length >= 3, '닫힌 이름 목록이 비면 이 형태를 못 본다');
});

test('HA9 ★면제는 사유를 들고, 약한 채널은 **세어서** 남는다(눈감기가 아니다)', () => {
  for (const e of EXEMPT) {
    assert.ok(e.why && e.why.length > 10, '사유 없는 면제는 면제가 아니라 은폐다');
  }
  const r = scan();
  assert.ok(r.files > 50, `훑은 파일 ${r.files} — 범위가 무너졌다`);
  /* ★**약한 채널을 지우지 않는다.** `=== 1` 절대수는 정적으로 못 가르는데, `S9` 가 그 모양으로
   *   틀렸다. 강한 후보만 인용하면 이만큼이 **안 본 것**이 된다 — 그래서 수로 남긴다. */
  assert.ok(Array.isArray(r.weak), '약한 채널이 사라졌다');
  assert.equal(r.all, r.findings.length + r.weak.length, '★강·약을 더하면 전체여야 한다(새는 것 0)');
  // ★자기 표본을 뺀 사실도 **수로** 남는다 — 조용히 빼면 그건 예외가 아니라 은폐다.
  assert.equal(r.skipped, 1, `안 센 파일 ${r.skipped} — 자기 표본 하나여야 한다`);
});

/* ★★**자기 자신에게 먼저 적용한다**(우리 조항 · 4회 발생).
 *   실측: 이 회차에 만든 `web/hostResume.test.js` 를 **이 자가 잡았고**(구간이 빌 수 있었다),
 *   그 자리를 고쳤다. ⇒ 내 파일이 후보에 남아 있으면 여기서 운다. */
test('HA10 ★이 회차가 만든 잠금은 스스로 통과한다 — 안 그러면 자를 만든 손이 자를 안 받은 것이다', () => {
  const mine = ['web/hostResume.test.js', 'web/guestFollow.test.js', 'web/joinGone.test.js',
    'tools/deny-guard.test.mjs', 'tools/hollow-assert.test.mjs'];
  const r = scan();
  const hit = r.findings.filter((f) => mine.includes(f.file));
  assert.deepEqual(hit.map((h) => `${h.file}:${h.line}`), [],
    '★내가 만든 잠금이 후보에 있다 — 고치거나, 왜 아닌지 소스에 적어라');
});
