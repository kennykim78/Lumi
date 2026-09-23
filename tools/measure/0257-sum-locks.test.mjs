/**
 * `0257-sum-locks` 잠금 — ★**이 자가 잰 것이 상수 ⑨ 인지**를 든다.
 *
 * ⛔**수를 박지 않는다.** 「합만 닫는 것 23」 같은 값은 잠금이 일하면 **줄어드는 수**라
 *   절대수로 박으면 다음 사람이 고칠 때마다 빨개진다(`count-locks` 의 「소음위험」과 같은 계열).
 *   ⇒ 여기서 드는 것은 **성질**이다 — 무는가 · 안 무는가 · 등재가 허공인가.
 *
 * ★**첫 판이 못 쓸 자였다**는 사실 자체를 시험이 든다(S3·S4) — 정규식 리터럴과 문자열
 *   이어붙이기를 합으로 세어 `RegExp`·`$`·`d`·`z` 가 「안 물린 통」으로 떴다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditFile, bucketOf, codeOnly, measure, lockFiles,
  READ_OUT, BITTEN_ELSEWHERE, DETERMINED_BY_SUM, OPEN, FIXED, LIMITS,
} from './0257-sum-locks.mjs';

/** 합성 소스 한 벌 — ⛔파일을 안 만든다(`auditFile` 에 본문을 직접 먹인다). */
const src = (...lines) => ['import assert from "node:assert/strict";', ...lines].join('\n');
const rowsOf = (s) => (auditFile('<합성>', s) || { rows: [] }).rows;

test('S1 ★양성 대조 — **합만 닫는 꼴**을 문다(안 물면 이 자는 아무것도 안 본다)', () => {
  const r = rowsOf(src(
    'test("t", () => {',
    '  assert.equal(m.aa.length + m.bb.length, m.total);',
    '  assert.ok(m.total > 0);',
    '});',
  ));
  assert.equal(r.length, 1, '합 단언을 못 찾았다');
  assert.equal(r[0].verdict, '합만닫음');
  assert.deepEqual(r[0].missing.sort(), ['aa', 'bb'], '안 물린 통을 이름으로 못 든다');
});

test('S2 ★반대 방향 — **통마다 닫으면** 안 문다(잣대가 너무 넓지 않다)', () => {
  const r = rowsOf(src(
    'test("t", () => {',
    '  assert.equal(m.aa.length + m.bb.length, m.total);',
    '  assert.deepEqual(m.aa, []);',
    '  assert.equal(m.bb.length, 3);',
    '});',
  ));
  assert.equal(r.length, 1);
  assert.equal(r[0].verdict, '통마다닫음');
  assert.deepEqual(r[0].missing, []);
});

test('S2b ★**한 통만** 안 물려도 잡는다 — 통이 넷이면 통마다 닫아야 한다', () => {
  const r = rowsOf(src(
    'test("t", () => {',
    '  assert.equal(m.aa.length + m.bb.length + m.cc.length, m.total);',
    '  assert.deepEqual(m.aa, []);',
    '  assert.equal(m.cc.length, 3);',
    '});',
  ));
  assert.equal(r[0].verdict, '합만닫음');
  assert.deepEqual(r[0].missing, ['bb'], '가운데 통 하나가 빠진 것을 못 본다');
});

test('S3 ★★첫 판의 병 ① — **정규식 리터럴**의 `+` 는 합이 아니다', () => {
  /* 실물: `/:[0-9]+$/.test(f.file)` 이 「합」으로 잡혀 안 물린 통이 `d`·`$` 로 떴다.
   *   `stripStrings` 는 정규식을 **안 지운다**(그 헤더에 적혀 있다) — 그래서 따로 지운다. */
  const s = src('test("t", () => {', '  assert.equal(/:[0-9]+$/.test(f.file), true);', '});');
  assert.equal(rowsOf(s).length, 0, '정규식 안의 수량자를 더하기로 읽는다');
  assert.equal(codeOnly(s).includes('[0-9]'), false, '정규식이 안 지워졌다');
});

test('S4 ★★첫 판의 병 ② — **문자열 이어붙이기**는 합이 아니다', () => {
  const s = src('test("t", () => {', '  assert.equal("a" + "b", "ab");', '  assert.equal(1 + 2, 3);', '});');
  assert.equal(rowsOf(s).length, 0, '문자열·숫자 이어붙이기를 통의 합으로 센다');
});

test('S4b ★일부만 이름이 없으면 **못 가름**으로 남긴다(⛔0 으로 안 뭉갠다)', () => {
  const r = rowsOf(src('test("t", () => {', '  assert.equal(50 + (50 * 0) / SCALE.withHour, x);', '});'));
  assert.equal(r.length, 1);
  assert.equal(r[0].verdict, '못가름', '사람이 읽을 자리를 조용히 없앤다');
});

test('S5 ★통 이름은 **꼬리 식별자** — `length`·`size` 는 세는 말이라 벗긴다', () => {
  assert.equal(bucketOf('m.bucket.noBoard'), 'noBoard');
  assert.equal(bucketOf('a.differs.length'), 'differs');
  assert.equal(bucketOf('mine.size'), 'mine');
  assert.equal(bucketOf('  42  '), null);
  assert.equal(bucketOf('""'), null);
});

test('S6 ★갈래는 **다른 단언 안**에서만 센다 — 선언·계산은 갈래가 아니다', () => {
  /* ★이 성질이 없으면 `const aa = …` 한 줄로 통이 「물렸다」가 되어 자가 공허해진다. */
  const r = rowsOf(src(
    'test("t", () => {',
    '  const aa = rows.filter((x) => x.ok);',
    '  const bb = rows.filter((x) => !x.ok);',
    '  assert.equal(aa.length + bb.length, rows.length);',
    '});',
  ));
  assert.equal(r[0].verdict, '합만닫음', '선언문을 갈래 단언으로 세고 있다');
});

test('S7 ★합 단언 **자신**은 갈래로 안 센다(첫 판의 오류)', () => {
  const r = rowsOf(src('test("t", () => {', '  assert.equal(m.aa + m.bb, m.total);', '});'));
  assert.deepEqual(r[0].missing.sort(), ['aa', 'bb']);
});

test('S8 ★★전수가 비어 있지 않다 — 절대수로 찍는다(분모가 0 이면 아래가 공허하다)', () => {
  const m = measure();
  assert.ok(lockFiles().length > 100, `잠금 파일 ${lockFiles().length} — 훑기가 비었다`);
  assert.ok(m.sums > 20, `합 단언 ${m.sums} — 잣대가 죽었다`);
  assert.ok(m.closed > 0 && m.sumOnly.length > 0, '한쪽이 0 이면 이 갈래가 공허하다');
});

test('S9 ★★처분이 **전수로 적혀 있다** — 안 적은 자리가 0', () => {
  const m = measure();
  assert.deepEqual(m.unfiled.map((r) => `${r.file}:${r.at}`), [],
    '★합만 닫는데 ⓐ·ⓑ·ⓒ 어느 칸에도 안 적힌 자리가 있다 — 읽고 등재해라');
  assert.equal(m.bitten.length + m.determined.length + m.open.length, m.sumOnly.length,
    '★처분 셋의 합이 「합만 닫음」과 다르다');
  /* ★★**이 자가 자기를 물었다** — 위 한 줄은 **합만 닫는 단언**이라 전수 목록에 스스로 올라왔다.
   *   ⛔면제하지 않는다. **내가 세운 규율을 내 판단에 먼저 적용한다** — 통마다 닫는다.
   *   (`CLAUDE.md` 상위 조항 각주 5 와 같은 형태: 규율을 써 놓고 그 회차의 자기 판단에 안 썼던 실측.) */
  assert.equal(m.bitten.length, BITTEN_ELSEWHERE.length, '★ⓒ 통이 등재와 다르다');
  assert.equal(m.determined.length, DETERMINED_BY_SUM.length, '★ⓑ 통이 등재와 다르다');
  assert.equal(m.open.length, OPEN.length, '★ⓐ 통이 등재와 다르다');
});

test('S10 ★등재는 **근거를 확인**한다 — 허공을 가리키면 `measure` 가 던진다', () => {
  /* 사본이 썩는 것을 막는 유일한 길이다(`0232`·`narrow-grammar` 와 같은 규약). */
  for (const list of [READ_OUT, BITTEN_ELSEWHERE, DETERMINED_BY_SUM, OPEN, FIXED]) {
    assert.ok(list.length > 0, '등재가 비었다');
    /* ★★**주소가 아니라 합 식으로 가리킨다**(2026-09-23 · `0295`) — 줄번호로 짝지으면
       위에 한 줄만 끼어도 등재가 허공을 가리킨다(네 회차 연속 실물). ⛔`at` 이 되살아나면 여기서 운다. */
    for (const e of list) {
      assert.ok(e.file && e.expr, `등재에 자리가 없다: ${JSON.stringify(e)}`);
      assert.equal(e.at, undefined, `★등재에 줄번호가 되살아났다 — 썩는 쪽이다: ${e.file}`);
    }
  }
  for (const e of BITTEN_ELSEWHERE) assert.ok(e.bites && e.why, '★무는 줄을 안 적으면 확인할 수 없다');
  for (const e of DETERMINED_BY_SUM) assert.ok(e.pinned && e.why, '★못 박은 줄을 안 적으면 확인할 수 없다');
  for (const e of FIXED) assert.ok(e.how && e.note, '★어떻게 닫았는지가 없으면 「고쳤다」가 빈말이다');
  for (const e of OPEN) assert.ok(e.buckets, '★안 물린 통 이름이 없으면 다음 사람이 못 꺼내 간다');
});

test('S12 ★★내용으로 가리키는 잣대의 **한계를 잰다** — 한 파일에 같은 합 식이 둘이면 등재가 모호하다', () => {
  /* ★이 시험이 없으면 「주소 대신 내용」이 **조용히 두 자리를 가리키는 날**이 온다.
     ⛔지금 0 이라는 것이 아니라, **0 이 아니게 되는 날 울게** 두는 것이 요점이다. */
  const seen = new Map();
  const dup = [];
  for (const f of lockFiles()) {
    const a = auditFile(f);
    if (!a) continue;
    for (const r of a.rows) {
      /* ⛔가름자를 **타이핑하지 않는다** — 편집기가 백슬래시-u-0001 꼴을 **진짜 0x01 바이트로 굳힌다**
         (2026-09-23 실측 · 이 파일에 두 번 박혔다 — 두 번째는 **이 주석 자신**이었다 ·
          메모리 `bash-korean-quoting-traps` 다섯째 실물). ⇒ 꼴 자체를 글자로 풀어 적는다. */
      const k = `${a.file}${String.fromCharCode(1)}${r.expr}`;
      if (seen.has(k)) dup.push(`${a.file} 「${r.expr}」 — ${seen.get(k)} · ${r.at}`);
      else seen.set(k, r.at);
    }
  }
  assert.deepEqual(dup, [], '★한 파일 안에 같은 합 식이 둘이다 — 등재가 어느 쪽인지 말하지 못한다');
  /* 대조군 — 잣대가 살아 있다(합성 입력으로 **문다**). */
  const twice = 'import assert from "node:assert";\n'
    + 'test("x", () => { assert.equal(a.p.length + a.q.length, 1); });\n'
    + 'test("y", () => { assert.equal(a.p.length + a.q.length, 2); });\n';
  const rows = auditFile('<합성>', twice).rows;
  assert.equal(new Set(rows.map((r) => r.expr)).size, 1, '★합성 입력이 같은 식 둘을 못 만들었다 — 대조군이 죽었다');
  /* ⛔수를 **변수로 받아** 잠그지 않는다 — `count-locks` 가 「훑은 결과를 절대수로 잠갔다」로 문다.
     ★입력이 이 줄의 **리터럴**임이 보여야 「코드를 써도 안 느는 수」라는 것이 기계에도 보인다. */
  assert.equal(auditFile('<합성>', twice).rows.length, 2);
});

test('S11 ★한계가 **한 상수**에서 나온다(헤더·출력이 두 벌로 갈리지 않는다)', () => {
  assert.ok(LIMITS.length >= 4, '한계가 너무 적다 — 이 자는 어림이 많다');
  const rep = String(auditFile('<합성>', src('x')) === null);
  assert.equal(rep, 'true', '합 단언 없는 파일은 null 이어야 한다');
});
