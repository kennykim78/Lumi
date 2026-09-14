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
import { findAlwaysTrue, findFrozenCount, findClosedSample, findLifecycleBound,
  hasTwoArgIndexOfSlice, slicedNames, scan, EXEMPT, CLOSED_NAMES, LIFECYCLE_NAMES }
  from './hollow-assert.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');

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

/* ══ 형태 4 — ★**넷째가 왔다**(2026-08-28 · 지시 `0108` 조건 2) ═══════════════
 * `G7`·`G8` 이 「예외가 **살아 있음**」을 들다가, 감독이 약속대로 지우자 빨개졌다.
 * ★**원인이 둘 다 달랐다**(`0107` 에서 셋의 원인이 달랐던 것과 같은 형태):
 *   · `G7` — 절대수 규칙이 **있었는데 내가 넣은 면제가 껐다**(「한시」를 「고정」으로 적었다)
 *   · `G8` — 규칙이 **없었다**. 「닫힌 이름」이 아니라 **닫힐 것이 정해진 대상**이라 셋째와 다른 축이다
 * ══════════════════════════════════════════════════════════════════════ */

test('HA11 ★`G7`·`G8`(0107 판본)을 잡는다 — 넷째 형태의 첫 실전 시험', () => {
  const src = show('43133bd:tools/deny-guard.test.mjs');
  const life = findLifecycleBound(src, 'x');
  assert.ok(life.some((h) => /roundAllowed\('api\/room\.php'\), true/.test(h.text)),
    '★`G8`(예외가 살아 있음을 든 단언)을 못 잡는다');
  assert.ok(life.some((h) => /a\.count, 2/.test(h.text)) || findFrozenCount(src, 'x').some((h) => /a\.count/.test(h.text)),
    '★`G7`(한시 목록의 절대수)을 못 잡는다 — 면제가 다시 껐는지 봐라');
  // ★고친 뒤에는 안 잡힌다(처방이 실제로 형태를 바꿨나 · `HA4` 와 같은 규율).
  const now = readFileSync(pjoin(ROOT, 'tools/deny-guard.test.mjs'), 'utf8');
  assert.deepEqual(findLifecycleBound(now, 'x').map((h) => h.line), [],
    '★생애주기 인식으로 다시 썼는데 아직 잡힌다');
});

test('HA12 ★넷째 형태의 경계 — 목록을 도는 안쪽과 따옴표 안 이름은 후보가 아니다', () => {
  // ① 「없다」를 드는 단언은 소멸 뒤에도 참이다 — 후보가 아니다.
  assert.equal(findLifecycleBound('assert.equal(ROUND_ALLOW.length, 0);', 'x').length, 0);
  assert.equal(findLifecycleBound('assert.ok(ROUND_ALLOW.length <= 2);', 'x').length, 0);
  // ② 살아 있음을 드는 단언은 후보다.
  assert.equal(findLifecycleBound('assert.equal(ROUND_ALLOW.length, 2);', 'x').length, 1);
  // ③ 목록을 도는 안쪽 — 비면 0바퀴라 안 돈다(오탐 2).
  const inLoop = ['for (const r of ROUND_ALLOW) {', '  assert.equal(roundAllowed(s), true);', '}'].join('\n');
  assert.equal(findLifecycleBound(inLoop, 'x').length, 0, '★목록을 도는 안쪽까지 잡으면 못 고친다');
  // ④ 따옴표 안의 이름은 이름이 아니다(오탐 1).
  const inString = ['const d = src.slice(src.indexOf("export const ROUND_ALLOW"));',
    'assert.ok(d.length > 100);'].join('\n');
  assert.equal(findLifecycleBound(inString, 'x').length, 0, '★글자 찾기를 목록 사용으로 읽었다');
  // ⑤ 등재가 비면 이 형태는 **아무것도 안 본다** — 그 사실을 든다.
  assert.ok(LIFECYCLE_NAMES.length >= 1, '★생애주기 등재가 비면 넷째 형태는 죽은 규칙이다');
  for (const n of LIFECYCLE_NAMES) assert.ok(n.why && n.why.length > 20, `${n.name}: 사유가 없다`);
});

test('HA8 ★닫힌 항목 표본 — **한정 키**로만 문다(이름이 같은 것은 그것이 아니다)', () => {
  /* ⚠️★첫 판은 맨이름 `['13j','13k','7c','8e']` 을 물어 **12건을 냈고 12건 다 살아 있었다**
   *   (`0110` 실측 · 뮤테이션으로 11건이 울었다). 닫힌 것은 **`tension:13j`**(보류 한 가닥)이고
   *   `'13j'` 는 **살아 있는 아트보드 id** 다 — ★**같은 낱말이 두 자를 가리켰다.** */
  assert.equal(findClosedSample("assert.equal(v['tension:13j'], '산출처');", 'x').length, 1);
  assert.equal(findClosedSample("assert.equal(v['13j'], '산출처');", 'x').length, 0,
    '★맨 아트보드 이름을 물면 살아 있는 잠금을 흔든다');
  // ★**닫힘을 드는 단언은 후보가 아니다** — 다시 열리면 우는, 지켜야 할 쪽이다.
  assert.equal(findClosedSample(
    "assert.equal(rows.find((r) => r.id === 'tension:13j'), undefined, '돌아왔다');", 'x').length, 0,
  '★「닫힌 채로 있다」를 드는 단언까지 물면 「없었다」와 「닫혔다」를 가를 수 없게 된다');
  // ★반대는 문다 — 닫힌 것을 **살아 있는 표본으로** 쓰는 형태.
  assert.equal(findClosedSample("assert.equal(byId['tension:13j'].state, '열림');", 'x').length, 1);
  assert.ok(CLOSED_NAMES.length >= 1, '닫힌 항목 등재가 비면 이 형태를 못 본다');
  assert.ok(CLOSED_NAMES.every((n) => n.includes(':')),
    '★한정자 없는 이름이 등재에 들어왔다 — 그러면 이름이 같은 것까지 문다');
});

/* ══ ★★**오탐 12건을 첫 케이스로 넣는다**(2026-08-28 · 지시 `0112` 조건 3ⓒ) ══════════
 * 우리 조항: **새 검사를 만들면 그것을 만들게 한 원래 결함을 첫 케이스로 넣는다.**
 * 여기서 「원래 결함」은 **탐지기 자신의 오탐**이다 — 맨이름 `'13j'` 를 물어 12건을 냈고
 * 뮤테이션으로 재니 **12건 다 살아 있었다**(`0111` §D). ⇒ 그 12자리를 **표본으로 박아 둔다.**
 * ══════════════════════════════════════════════════════════════════════ */

/** `0110` 판본 탐지기가 물었던 자리들 — **다시 물면 안 된다**(살아 있는 잠금이다). */
export const FALSE_POSITIVES_0111 = Object.freeze([
  { file: 'tools/citation-deps.test.mjs', n: 3, why: '라이브 컴프의 아트보드 id(`arrivalSweep`)' },
  { file: 'tools/comp-artboard-slice.test.mjs', n: 1, why: '컴프에서 잘라 낸 값' },
  { file: 'tools/comp-coverage-matrix.test.mjs', n: 5, why: '웨이브 선언 잠금(이력)' },
  { file: 'tools/comp-mirror-gen.test.mjs', n: 1, why: '라이브 컴프에서 계산한 보호 대상' },
  { file: 'tools/order-conflict.test.mjs', n: 1, why: '합성 입력(파서에 먹이는 리터럴)' },
  { file: 'tools/pending-audit.test.mjs', n: 1, why: '닫힘을 드는 단언(다시 열리면 운다)' },
]);

test('HA13 ★★오탐 12건 — 다시 물지 않는다(탐지기를 만들게 한 그 결함)', () => {
  const total = FALSE_POSITIVES_0111.reduce((s, r) => s + r.n, 0);
  // ⚠️백틱을 문자열 안에 쓰지 않는다 — 템플릿 리터럴이 끊긴다(이 리포 단골 함정 · 이번 회차 2회째).
  assert.equal(total, 12, `표본이 ${total} — 0111 실측은 12자리였다`);
  const r = scan();
  for (const row of FALSE_POSITIVES_0111) {
    const hit = r.findings.filter((f) => f.file === row.file && f.kind === '닫힌표본');
    assert.deepEqual(hit.map((h) => h.line), [],
      `★${row.file} 를 다시 문다 — ${row.why}. 이 자리는 **살아 있다**(뮤테이션에서 울었다)`);
  }
  // ★그리고 **맨이름을 등재에 다시 넣으면** 이 시험이 운다(뿌리를 막는다).
  assert.ok(CLOSED_NAMES.every((n) => n.includes(':')),
    '★한정자 없는 이름이 등재에 들어왔다 — 12건이 다시 살아난다');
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

/* ══ `0234` 조건 3-c — ★★**인용된 단언은 단언이 아니다** ═══════════════════════
 *   ⚠️**이 자가 그 병을 앓았다**(`0233` 4-b 목록) — 검출기 넷이 전부 줄에서 `assert.` 를 물고
 *   **자리를 안 물었다**. 아래가 **양성·음성을 둘 다** 든다(검출기마다). */

test('HA11 ★★문자열 안의 단언은 **검출기 넷 모두** 안 센다 — 양성·음성 둘 다', () => {
  /* ⓐ 늘참 — 잘린 구간 + 음성 단언(진짜 형태). */
  const alwaysTrue = [
    "const seg = src.slice(src.indexOf('a'), src.indexOf('b'));",
    'assert.equal(seg.length, 0);',
  ].join('\n');
  assert.equal(findAlwaysTrue(alwaysTrue, 'x').length, 1, '★진짜를 놓쳤다 — 너무 좁혔다');
  const quotedAlways = [
    "const seg = src.slice(src.indexOf('a'), src.indexOf('b'));",
    "const sample = 'assert.equal(seg.length, 0);';",
  ].join('\n');
  assert.equal(findAlwaysTrue(quotedAlways, 'x').length, 0, '★인용된 단언을 진짜로 셌다');

  /* ⓑ 절대수 — 살아 있는 값을 센 수. */
  const frozen = ['const rows = census();', 'assert.equal(rows.length, 12);'].join('\n');
  assert.equal(findFrozenCount(frozen, 'x').length, 1, '★진짜를 놓쳤다');
  const quotedFrozen = ['const rows = census();', "const s = 'assert.equal(rows.length, 12);';"].join('\n');
  assert.equal(findFrozenCount(quotedFrozen, 'x').length, 0, '★인용된 단언을 진짜로 셌다');

  /* ⓒ 닫힌 표본 — ★**닫힌 이름은 문자열 안이어야 정상**이다(무는 것은 `assert.` 쪽이다).
   *   ⚠️★**템플릿 리터럴을 안 쓴다** — 따옴표 바로 뒤에 `${…}` 가 오면 `stripComments` 가
   *   「문자열이 안 닫힌다」로 터진다(실측: 이 시험을 처음 쓴 판이 `qa` 의 `tests` 를 빨갛게 했다).
   *   ★**도구가 읽는 파일에 글자를 넣을 때는 그 도구의 파서를 먼저 읽는다**(CLAUDE.md 규율 3). */
  const closed = "assert.equal(v['" + CLOSED_NAMES[0] + "'], '산출처');";
  assert.equal(findClosedSample(closed, 'x').length, 1, '★닫힌 이름을 인자에서 찾는 것은 맞다');
  assert.equal(findClosedSample('const s = "' + closed.replace(/"/g, "'") + '";', 'x').length, 0,
    '★단언 전체가 인용된 줄을 진짜로 셌다');

  /* ⓓ 생애주기 — 등재 이름을 긍정형으로 든 단언. */
  const name = LIFECYCLE_NAMES[0].name;
  assert.equal(findLifecycleBound('assert.equal(' + name + '.length, 2);', 'x').length, 1, '★진짜를 놓쳤다');
  assert.equal(findLifecycleBound("const s = 'assert.equal(" + name + ".length, 2);';", 'x').length, 0,
    '★인용된 단언을 진짜로 셌다');
});
