/**
 * **절대수 잠금 규율 잠금**(2026-08-24 · 지시 `0086` 조건 3ⓓ).
 *
 * ★★**잠금은 행동을 바꾼다 — 소음이 되는 잠금은 사람에게 나쁜 습관을 가르친다.**
 *   이 파일은 그 문장을 **기계가 들게** 한다. 주석에만 두면 다음 사람이 안 읽는다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  census, isScanned, COUNT_LOCK_RE, RULE, RELAXED, CONFIRMED_SIGNAL, confirmedSignal, narrowKind, isSelfScan,
  KINDS, locksIn,
} from './count-locks.mjs';
import { execFileSync } from 'node:child_process';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

test('L1 ★원래 결함 — 주석을 쓰면 늘어나는 수를 잠그면 안 된다', () => {
  /* `0085` 에서 산문 지목 67건을 절대수로 잠글 뻔했다. 그 게이트는
   *   「**산문을 쓰지 마라**」를 가르친다 — ★게이트는 사람을 가르친다. */
  const relaxed = RELAXED.find((r) => r.at.includes('position-refs'));
  assert.ok(relaxed, '푼 자리 등재가 사라졌다');
  assert.match(relaxed.now, /바닥만|> 30|ok\(/, '바닥만 남겼다는 사실이 등재에 없다');
  // 실물 확인 — 그 자리가 정말 **바닥**이지 절대수가 아니어야 한다.
  const src = readFileSync(join(ROOT, 'tools/position-refs.test.mjs'), 'utf8');
  assert.match(src, /prose\.length > 30/, '산문 수를 바닥으로 두지 않았다');
  assert.equal(/assert\.equal\(\s*prose\.length,\s*\d+/.test(src), false,
    '★산문 수를 절대수로 다시 잠갔다 — 주석 한 줄마다 게이트가 깨진다');
});

test('L2 ★★규율이 문장으로 잠겨 있다(조건 3ⓓ)', () => {
  /* ★다음 사람이 절대수를 다시 잠그지 않게 **기준을 기계가 든다.** */
  assert.equal(RULE.question, '사람이 정상적으로 일할 때 늘어나는 수인가');
  assert.match(RULE.ifYes, /세되 잠그지 않는다/);
  assert.match(RULE.ifNo, /잠근다/);
  assert.match(RULE.zero, /0 은 언제나 신호/);
  assert.match(RULE.why, /잠금은 행동을 바꾼다/);
});

test('L3 ★세 갈래로 갈라 센다 — 0 은 언제나 신호다', () => {
  const { rows, files } = census();
  assert.ok(files > 30, `훑은 테스트 파일 ${files} — 범위가 줄었다`);
  assert.ok(rows.length > 100, `절대수 잠금 ${rows.length} — 추출기가 죽으면 여기서 터진다`);
  /* ★2026-08-25(지시 0088 조건 4ⓐ) — **셋 → 다섯**. 좁힌 잣대가 `합성입력`·`자기출력` 을
   *   **이름 붙은 칸**으로 뺀다(앞 판은 둘 다 `소음위험` 에 섞여 손 목록으로 걸러야 했다). */
  const kinds = new Set(rows.map((r) => r.kind));
  for (const k of kinds) {
    assert.ok(['불변식', '선언목록', '소음위험', '합성입력', '자기출력'].includes(k), `알 수 없는 분류 ${k}`);
  }
  // ★`0` 은 **훑은 결과라도** 불변식이다 — 정상적으로 일해도 늘지 않는다.
  for (const r of rows.filter((x) => x.n === 0)) {
    assert.equal(r.kind, '불변식', `${r.file}:${r.line}: 0 인데 불변식이 아니다`);
  }
});

test('L4 ★★남는 소음이 0 이다 — 대리가 문 것은 전부 읽어서 확인했다', () => {
  const { rows } = census();
  const risk = rows.filter((r) => r.kind === '소음위험' && !confirmedSignal(r));
  assert.deepEqual(risk.map((r) => `${r.file}:${r.line} ${r.subject}`), [],
    '훑은 결과를 절대수로 잠근 자리가 새로 생겼다 — 바닥으로 바꾸거나 신호임을 등재해라');
  // 대리가 실제로 무언가를 물고 있는지 — 0 이면 이 검사가 죽은 것과 같다.
  assert.ok(rows.some((r) => r.kind === '소음위험'), '대리가 아무것도 안 문다 — 판정기가 죽었는지 봐라');
});

test('L5 ★대리는 대리다 — 이름으로 세면 이름에 속는다', () => {
  /* ⚠️★`narrow-grammar`·`copy-census` 에 이어 **세 번째** 같은 실패다:
   *   `rows`·`all`·`hits` 는 **선언 목록과 훑은 결과 양쪽**에 쓰인다. */
  assert.equal(isScanned('rows'), true);
  assert.equal(isScanned('GAPS'), false, '대문자 등재 이름은 훑은 결과가 아니다');
  assert.equal(isScanned('COMP_STRINGS'), false);
  // 그래서 **읽어서 확인한 목록**이 따로 있어야 한다.
  assert.ok(CONFIRMED_SIGNAL.length >= 5, '읽어서 확인한 등재가 너무 적다 — 대리만 믿는 것이다');
  for (const c of CONFIRMED_SIGNAL) {
    assert.ok(c.at && c.subject && c.why.length > 20, `${c.at}: 사유가 없다`);
  }
});

test('L7 ★★잣대를 이름에서 형태·경로로 좁혔다(지시 0088 조건 4ⓐ)', () => {
  /* ⚠️★이름 잣대가 **11건을 잘못 물었다**(`rows`·`all`·`hits` 가 양쪽에 쓰인다).
   *   좁힌 잣대는 **리터럴 인자**(합성 입력)와 **자기 출력**을 **따로 이름 붙여** 뺀다. */
  const { rows } = census();
  const byNarrow = {}; const byName = {};
  for (const r of rows) {
    byNarrow[r.kind] = (byNarrow[r.kind] || 0) + 1;
    byName[r.kindByName] = (byName[r.kindByName] || 0) + 1;
  }
  assert.ok(byNarrow['소음위험'] < byName['소음위험'],
    `좁힌 잣대 ${byNarrow['소음위험']} ≥ 이름 잣대 ${byName['소음위험']} — 좁히지 못했다`);
  // ★합성 입력·자기 출력이 **이름 붙은 칸**으로 나온다(손 목록에 숨지 않는다).
  assert.ok(byNarrow['합성입력'] > 0, '합성 입력을 못 가른다');
  assert.ok(byNarrow['자기출력'] > 0, '자기 출력을 못 가른다 — 도구가 자기 수를 부풀린다');
  // 판정 함수 자체 — 형태로 가르는지.
  assert.equal(narrowKind({ subject: "scan('요약 끝')", n: 1 }), '합성입력');
  assert.equal(narrowKind({ subject: 'COMP_STRINGS', n: 7 }), '선언목록');
  assert.equal(narrowKind({ subject: 'rows', n: 0 }), '불변식');
});

test('L8 ★★잔여 오탐 0 — 좁힌 뒤에도 손 등재가 필요한 만큼만(조건 4ⓒ)', () => {
  const { rows } = census();
  const risk = rows.filter((r) => r.kind === '소음위험');
  const residual = risk.filter((r) => !confirmedSignal(r));
  assert.deepEqual(residual.map((r) => `${r.file}:${r.line} ${r.subject}`), [],
    '좁힌 잣대로도 안 갈리는 자리가 새로 생겼다 — 등재하거나 잣대를 더 좁혀라');
  // ★손 등재가 **줄어야** 좁힌 보람이 있다 — 다만 새 도구가 늘 수도 있으니 바닥이 아니라 **상한**을 둔다.
  assert.ok(CONFIRMED_SIGNAL.length <= 10,
    `손 등재 ${CONFIRMED_SIGNAL.length} — 늘기만 하면 잣대가 아니라 목록으로 푸는 것이다`);
});

test('L9 ★★자기 파일 제외가 규율이다(조건 4ⓑ)', () => {
  /* ★도구가 **자기 출력을 물면 수가 거짓이 된다.** 우리 반복 실물 넷:
   *   `narrow-grammar`·`copy-census`·`position-refs`·`count-locks`. */
  assert.equal(isSelfScan('tools/count-locks.test.mjs', 'const { rows } = census();'), true);
  assert.equal(isSelfScan('tools/count-locks.mjs', 'census()'), false, '테스트 파일이 아니면 자기 스캔이 아니다');
  assert.equal(isSelfScan('tools/other.test.mjs', 'const x = [1,2].length'), false);
  // 반복 실물이 사유에 남아 있어야 한다 — 지우면 다음 사람이 또 만든다.
  const selfEntries = CONFIRMED_SIGNAL.filter((c) => /합성|자기/.test(c.why));
  assert.ok(selfEntries.length >= 3, '자기 참조 오탐의 반복 기록이 사라졌다');
});

/**
 * ★★**「시험이 초록인 자」와 「돌아가는 자」는 다른 축이다** (`0228` 조건 3-a).
 *
 * 이 자의 **CLI 가 첫 행에서 터지고 있었다** — `narrowKind` 가 `0088` 에 갈래 둘(`합성입력`·`자기출력`)을
 * 더했는데 CLI 의 통은 셋 그대로라 `by[r.kind].push` 가 `undefined.push` 였다.
 * ★모듈도 아래 L1~L6 도 **전부 초록**이었다 — 아무도 **돌려 보지 않았기** 때문이다.
 * ⇒ 여기서부터는 **돌려 본다**.
 */
test('L10 ★★CLI 가 **실제로 돈다**(모듈 초록과 다른 축)', () => {
  const out = execFileSync('node', [join(ROOT, 'tools/count-locks.mjs')], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /절대수 잠금/, 'CLI 가 요약을 안 찍는다');
  // ★터지지 않는 것만으로는 모자라다 — **갈래마다 수를 찍는지**까지 본다(통이 좁으면 갈래가 빠진다).
  for (const k of KINDS) assert.match(out, new RegExp(`${k}\\s+\\d+`), `CLI 출력에 갈래 \`${k}\` 가 없다`);
});

test('L11 ★CLI 통은 `narrowKind` 의 **치역 전부**를 덮는다(새 갈래가 생기면 빨개진다)', () => {
  const { rows } = census();
  assert.ok(rows.length > 0, '인구조사가 비었다 — 이 시험이 공허하다');
  const seen = new Set(rows.map((r) => r.kind));
  for (const k of seen) assert.ok(KINDS.includes(k), `★실측에 나온 갈래 \`${k}\` 가 \`KINDS\` 에 없다 — CLI 가 터진다`);
  // 합성 입력으로 **치역 전부**를 한 번씩 만들어 본다(실측에 안 나오는 갈래도 덮는지).
  const made = new Set([
    narrowKind({ n: 0, subject: 'x', selfScan: false }),                 // 불변식
    narrowKind({ n: 3, subject: "scan('a')", selfScan: false }),          // 합성입력
    narrowKind({ n: 3, subject: 'GAPS', selfScan: false }),               // 선언목록
    narrowKind({ n: 3, subject: 'rows', selfScan: true }),                // 자기출력
    narrowKind({ n: 3, subject: 'rows', selfScan: false }),               // 소음위험
  ]);
  assert.deepEqual([...made].sort(), [...KINDS].sort(), '★`KINDS` 가 `narrowKind` 의 치역과 다르다');
});

test('L6 ★추출기가 바닥·상한을 잠금으로 세지 않는다', () => {
  /* `assert.ok(x.length > 3)` 는 **애초에 잠금이 아니다** — 물면 목록이 부푼다. */
  const hit = (s) => [...s.matchAll(new RegExp(COUNT_LOCK_RE.source, 'g'))].length;
  assert.equal(hit('assert.equal(rows.length, 7);'), 1);
  assert.equal(hit('assert.ok(rows.length > 7);'), 0, '바닥을 잠금으로 세면 안 된다');
  assert.equal(hit('assert.ok(rows.length < 7);'), 0);
  assert.equal(hit('  // assert.equal(rows.length, 7);'), 1, '한 줄만 보면 주석인지 모른다(census 가 거른다)');
});

/* ══ `0234` 조건 3-c — ★★**인용된 단언은 단언이 아니다** ═══════════════════════
 *   ⚠️**이 자가 그 병을 앓았다**(`0233` 4-b 목록). `0226-guard.test.mjs` 의 합성 입력
 *   `const real = '…assert.equal(rows.length, 94);…'` 를 **진짜 잠금으로 셌고**, 그 회차가
 *   자기 시험을 **비켜 써야** 했다(`` `${'assert'}.equal(…)` ``).
 *   ⇒ 아래가 **양성·음성을 둘 다** 든다. 되돌린 그 줄이 통과하는 것이 고침의 증거다. */

test('L12 ★★문자열 안의 단언은 **안 센다** — 양성·음성 둘 다', () => {
  // ⓐ 양성 — 진짜 단언은 **센다**(너무 좁히면 여기가 운다).
  assert.equal(locksIn('  assert.equal(rows.length, 94);').length, 1);
  assert.deepEqual(locksIn('assert.equal(rows.length, 94);')[0], { subject: 'rows', n: 94, index: 0 });
  // ⓑ 음성 — **인용된** 단언은 **안 센다**. 세 따옴표 전부.
  for (const q of ["'", '"', '`']) {
    assert.equal(locksIn(`const real = ${q}assert.equal(rows.length, 94);${q}`).length, 0,
      `★${q} 안의 단언을 진짜로 셌다`);
  }
  // ⓒ ★**같은 수가 안팎에 다 있으면** 줄 전체를 지워 보는 어림으로는 못 가른다 — 자리로 물어야 갈린다.
  const both = `assert.equal(rows.length, 94); const quoted = 'assert.equal(x.length, 94);';`;
  assert.equal(locksIn(both).length, 1, '★안팎이 섞인 줄에서 진짜만 세야 한다');
  assert.equal(locksIn(both)[0].subject, 'rows');
});

test('L13 ★인구조사가 낸 행은 **하나도 빠짐없이 문자열 밖**이다(실물 불변식)', () => {
  /* ⛔절대수를 안 박는다(`0226` 4-a) — **행마다 그 줄을 다시 읽어** 자리로 확인한다. */
  const rows = census().rows;
  assert.ok(rows.length > 0, '아무것도 안 세면 이 확인이 공허하다');
  const cache = new Map();
  const lineAt = (f, n) => {
    if (!cache.has(f)) cache.set(f, readFileSync(join(ROOT, f), 'utf8').split('\n'));
    return cache.get(f)[n - 1];
  };
  /* ★★**구현을 베끼지 않는다** — `locksIn` 을 다시 부르면 「같은 코드로 같은 답」이라
   *   **0 을 잠그는 것**이 된다(CLAUDE.md 2026-08-22 규율). ⇒ **정의대로 다시 센다**:
   *   그 자리 앞에 **닫히지 않은 따옴표**가 있으면 문자열 안이다(이스케이프를 넘긴다). */
  const openQuoteBefore = (line, at) => {
    let q = null;
    for (let i = 0; i < at && i < line.length; i += 1) {
      const c = line[i];
      if (q) { if (c === '\\') i += 1; else if (c === q) q = null; continue; }
      if (c === "'" || c === '"' || c === '`') q = c;
    }
    return q !== null;
  };
  const bad = [];
  for (const r of rows) {
    const line = lineAt(r.file, r.line);
    const at = line.indexOf(`assert.equal(${r.subject}.length, ${r.n}`);
    const at2 = at >= 0 ? at : line.indexOf(`${r.subject}.length, ${r.n}`);
    if (at2 >= 0 && openQuoteBefore(line, at2)) bad.push(`${r.file}:${r.line}`);
  }
  assert.deepEqual(bad, [], '★인용된 단언이 인구조사에 들어왔다');
});

test('L14 ★고침의 크기 — 옛 잣대(자리를 안 묻는다)와 **나란히** 잰다(실물에서 갈리나)', () => {
  /* ★차이를 **절대수로 잠그지 않는다** — 「차이 = 인용된 자리의 수」라는 **항등**을 든다.
   *   ⇒ 인용이 늘거나 줄어도 안 울고, **잣대가 어긋나면** 운다. */
  const files = [...new Set(census().rows.map((x) => x.file))];
  let naive = 0;
  let real = 0;
  let quoted = 0;
  for (const f of files) {
    for (const l of readFileSync(join(ROOT, f), 'utf8').split('\n')) {
      if (/^\s*(\/\/|\*|\/\*)/.test(l)) continue;
      const all = [...l.matchAll(new RegExp(COUNT_LOCK_RE.source, 'g'))].length;
      const kept = locksIn(l).length;
      naive += all;
      real += kept;
      quoted += all - kept;
    }
  }
  assert.ok(real <= naive, '자리를 묻는 쪽이 더 많이 셀 수는 없다');
  /* ★★**실물에서 갈리는 자리가 있어야 이 고침이 무언가를 한다.**
   *   ⛔「차이 = 인용 수」는 정의라서 **공허하다**(그렇게 적었다가 지웠다).
   *   여기서 드는 것은 **관측**이다 — 0 이 되면 이 축은 **아무것도 안 보고 초록**이 된다. */
  assert.ok(quoted > 0,
    '★실물에 인용된 단언이 하나도 없다 — 이 고침이 지금 **아무것도 안 한다**. 잣대가 죽었는지 먼저 본다');
});
