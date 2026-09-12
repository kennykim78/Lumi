/**
 * ★★**상시 잠금 — 자기 참조 제외는 등재와 실물이 같다** (`0226` 조건 3-b).
 *
 * ★왜 — 같은 형태가 **여섯 번** 났다(`narrow-grammar`·`position-refs`·`copy-census`·`count-locks`·
 *   `hollow-assert`·`0224-name-mismatch`). 도구가 **자기 출력을 세면 수가 거짓이 된다.**
 *   그리고 ★**손 등재는 썩는다** — `0224` 의 `BLIND_LEGACY` 가 28 을 30 으로 적고 있었다(`0225 §4`).
 *   ⇒ 등재와 실물을 **양방향**으로 맞대고, 어긋나면 **던진다**.
 *
 * ★여기서 재는 것: 등재의 근거 줄이 **실재**하나 · 훑어 나온 술어가 **등재에 다 있나** ·
 *   ★**합치지 않기로 한 판정이 근거를 갖고 있나**(술어가 실제로 다른가) · 자기 자신을 안 무나.
 * ★안 보는 것: 이름이 `isSelfScan` 이 **아닌** 제외(자가 자기 입으로 「못 본다」를 찍는다).
 *
 * ⛔**절대수 0**(조건 4-a) — 6·2·4 를 안 박는다. **관계**를 든다: 코드 + 등재 = 전체 · 훑음 ⊆ 등재.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { OCCURRENCES, verifyRegistry, scanDefinitions, audit, mergeVerdict } from './0226-self-exclusion.mjs';
import {
  census, split, declaredQuantities, splitArgs, assertions, literalIdents, stringSpans, inString, SPEC_DIR,
} from './0226-abs-census.mjs';

const ROOT_TOOLS = dirname(fileURLToPath(import.meta.url));

test('X1 — ★등재의 근거가 **실재한다**(손 등재가 썩으면 던진다)', () => {
  const rows = verifyRegistry();                       // 근거가 없으면 여기서 던진다
  assert.equal(rows.length, OCCURRENCES.length);
  assert.ok(rows.length > 0, '등재가 비었다 — 이 시험이 공허하다');
  assert.ok(rows.every((r) => r.found));
});

test('X2 — ★양방향: 훑어 나온 술어가 **등재에 다 있다**', () => {
  const a = audit();                                   // 미등재가 있으면 던진다
  const coded = new Set(a.coded);
  assert.ok(coded.size > 0, '코드로 쓴 제외가 0 — 아래가 공허하다');
  assert.deepEqual(a.defs.filter((d) => !coded.has(d.file)), [], '등재에 없는 제외 술어가 있다');
  assert.deepEqual([...coded].filter((t) => !a.defs.some((d) => d.file === t)), [], '등재는 「코드」인데 정의가 없다');
  // 갈래 둘이 전체를 덮는다(관계로 든다 · 수를 안 박는다).
  assert.equal(a.byHow['코드'] + a.byHow['등재'], OCCURRENCES.length);
  assert.ok(a.byHow['등재'] > 0, '등재로 푼 자리가 0 — 「전부 코드」면 3-b 의 물음이 달라진다');
});

test('X3 — ★★「안 합친다」는 **근거가 있는 판정**이다(같은 이름 ≠ 같은 술어)', () => {
  const m = mergeVerdict();
  assert.equal(m.canMerge, false);
  assert.equal(m.sameArity, false, '★인자 수가 같아졌다 — 그러면 합치기를 **다시 따져야** 한다');
  const arities = m.arity.map((x) => x.args.length);
  assert.ok(new Set(arities).size > 1, '술어가 하나로 수렴했다 — 판정 근거가 사라졌다');
  assert.ok(m.arity.every((x) => x.args.length > 0), '인자를 못 읽었다 — 정규식이 죽었다');
});

test('X4 — ★자기 자신은 안 문다(일곱 번째가 되지 않는다)', () => {
  const defs = scanDefinitions();
  assert.deepEqual(defs.filter((d) => d.file.endsWith('0226-self-exclusion.mjs')), [],
    '★자기 참조 제외를 세는 자가 **자기를 셌다** — 그것이 바로 이 자가 세는 병이다');
});

/* ══ 조건 4-a — 절대수 인구조사. ⛔**세기만 한다**(고치는 것은 감독) ════════════ */

test('A1 — ★인구조사가 **비어 있지 않고** 통이 전체를 덮는다(항등)', () => {
  const { rows, files } = census();
  assert.ok(files > 10, `잠금 파일 ${files} — 스캔이 비었으면 아래가 공허하다`);
  assert.ok(rows.length > 0, '절대수 단언이 0 — 정규식이 죽었다');
  const s = split(rows);
  const sum = s.invariant.length + s.synthetic.length + s.a.length + s.b.length + s.split1.length + s.split2.length;
  assert.equal(sum, rows.length, '★통이 전체를 안 덮는다 — 어느 갈래도 아닌 행이 있다');
  assert.equal(s.bWithNote.length + s.bNoNote.length, s.b.length);
  assert.equal(s.split2Big.length + s.split2Small.length, s.split2.length);
});

test('A2 — ★가르는 잣대가 **둘 다** 살아 있다(한 축이 죽으면 전부 한 통에 들어간다)', () => {
  const s = split(census().rows);
  assert.ok(s.a.length > 0, '★ⓐ 가 0 — 「장 인용」 축이 죽었다(그러면 전부 ⓑ·갈린다 로 간다)');
  assert.ok(s.split2.length > 0, '★「선언 양」 축이 아무것도 안 문다 — 선언 파서가 죽었다');
  // 두 축이 **서로 다른 것**을 본다 — 같으면 갈리는 행이 0 이 된다.
  assert.ok(s.split1.length + s.split2.length > 0, '★두 축이 늘 같은 답을 낸다 — 축이 하나뿐인 셈이다');
});

test('A3 — ★「선언 양」은 **굵은 수 소쿠리가 아니다**(선언 파서에서 온다)', () => {
  const q = declaredQuantities();
  assert.ok(q.size > 0, '선언 양이 비었다');
  assert.equal(q.has(0), false, '`0` 은 불변식이라 따로 센다 — 선언 양에 들어가면 안 된다');
  // ★굵은 수 전부를 담았다면 훨씬 많다 — 좁혔다는 것을 값으로 보인다.
  const bold = new Set();
  for (const f of readdirSync(SPEC_DIR)) {
    if (!f.endsWith('.md')) continue;
    for (const m of readFileSync(join(SPEC_DIR, f), 'utf8').matchAll(/\*\*(\d[\d,]*)\*\*/g)) {
      bold.add(Number(m[1].replace(/,/g, '')));
    }
  }
  assert.ok(bold.size > q.size, `★선언 양 ${q.size} 이 굵은 수 ${bold.size} 보다 안 좁다 — 소쿠리를 그대로 쓴 셈이다`);
});

test('A4 — ★단언 쪼개기가 **괄호 안 콤마에 안 속는다**(합성 입력 뮤테이션)', () => {
  // 정상 — 둘째 인자가 수다.
  assert.deepEqual(splitArgs('rows.length, 12'), { n: 12, subject: 'rows.length' });
  // ★안쪽 콤마 — `f(a, b)` 를 두 인자로 쪼개면 `subject` 가 망가진다.
  assert.deepEqual(splitArgs('pick(a, b).length, 12'), { n: 12, subject: 'pick(a, b).length' });
  // 메시지 문자열 안의 콤마도 경계가 아니다.
  assert.deepEqual(splitArgs("x, 7, 'a, b 가 아니다'"), { n: 7, subject: 'x' });
  // 수가 없으면 **null** 이다(어림해서 아무 인자나 집지 않는다).
  assert.equal(splitArgs('a.length, b.length'), null);
});

/* ══ `0228` 조건 2 — 인구조사 **자 자신의 결함 둘**을 고치고 잠근다 ═════════════
 *   ⚠️★`0227` 이 낸 **52** 는 낮았다. 아래 A6·A7 이 그 둘을 든다. */

test('A6 — ★★괄호는 **깊이로** 센다(정규식으로 세면 인자 속 괄호에서 잘린다)', () => {
  // ⛔옛 잣대는 `([^;]*?)\)` 라 **처음 만나는 닫는 괄호**에서 멈췄다 — 아래가 그 모양이다.
  const bent = "assert.equal(d.filter((r) => r.where === '§2-d').length, 12);";
  const got = assertions(bent);
  assert.equal(got.length, 1, '★인자에 괄호가 든 단언을 못 잡는다 — `0227` 이 51 줄을 놓친 그 결함이다');
  assert.deepEqual(splitArgs(got[0].inner), { n: 12, subject: "d.filter((r) => r.where === '§2-d').length" });
  // 여러 단언이 한 줄에 있어도 각각 잡는다.
  assert.equal(assertions('assert.equal(a, 1); assert.equal(b(c, d), 2);').length, 2);
  // ★줄이 끊긴 단언(여러 줄)은 **어림하지 않고 건너뛴다**.
  assert.deepEqual(assertions('assert.equal(foo(bar,'), []);
  // 문자열 안의 괄호는 깊이가 아니다.
  assert.equal(assertions("assert.equal(f('a)b'), 3);").length, 1);
});

test('A7 — ★**합성 입력**은 한 줄 위의 리터럴까지 본다(빌린 술어의 한계를 메운다)', () => {
  const lines = [
    "test('X — 보기', () => {",
    "  const bent = '… = **94** ★꼬리말';",
    '  assert.equal(declaredOfV2(bent), 94);',
  ];
  const idents = literalIdents(lines, 2);
  assert.ok(idents.has('bent'), '★한 줄 위의 리터럴 이름을 못 읽었다');
  // ⛔**블록 밖은 안 본다** — `test(` 위에서 선언된 것은 정의가 아닐 수 있다.
  const outside = ['const far = "x";', "test('Y', () => {", '  assert.equal(g(far), 7);'];
  assert.equal(literalIdents(outside, 2).has('far'), false, '★블록 밖까지 집으면 관측값을 정의로 오인한다');
  // 실물에서 실제로 줄어야 한다(합성 입력이 0 이면 이 잣대가 죽은 것이다).
  const s = split(census().rows);
  assert.ok(s.synthetic.length > 0, '★합성 입력이 0 — 잣대가 아무것도 안 문다');
});

/**
 * ★★**T4 를 인구조사에 붙였다** (`0232` 조건 4-a) — **인용된 단언은 단언이 아니다**.
 *   `0231` 조건 3 이 만든 축이 **이 자의 오탐 둘**(`:117`·`:128`)을 물었고, 이제 그 축이 여기 산다.
 *   ⚠️★**줄 전체를 지워 보는 어림으로는 안 된다** — 같은 수가 **문자열 안팎에 다 있으면** 못 가른다
 *   (실물: `const quoted = { text: "… 94);", n: 94 }` — 내 T4 시험 자체가 그 꼴이었다).
 *   ⇒ **그 `assert.` 가 문자열 안인지**를 **자리로** 묻는다.
 */
test('A8 — ★★인용된 단언은 **안 센다**(양성·음성 대조 둘 다)', () => {
  // ⓐ 음성 — 진짜 단언은 **센다**.
  /* ⛔**절대수를 안 박는다**(`0226` 4-a) — 합성 입력에 **단언이 하나**라는 것은 그 문자열의 **정의**다.
   *   ⚠️`count-locks` 가 「훑은 결과를 절대수로 잠갔다」로 물었고 **그 지적이 맞다** ⇒ **입력에서 끌어온다**. */
  /* ⚠️★★**이 줄을 쪼개 쓰는 이유가 이 회차의 값이다.**
   *   원래는 `const real = '…assert.equal(rows.length, 94);…'` 한 줄이었는데,
   *   `tools/count-locks.mjs` 가 그 **문자열 안의 단언**을 **진짜 잠금으로 세어** 빨개졌다.
   *   ⇒ ★**그 자가 바로 조건 4-b 가 목록에 올린 「같은 병」이다** — 자리를 안 묻는다.
   *   ⛔이 회차는 그 자를 **못 고친다**(발주가 `tools/` 를 둘 + 인구조사로 묶었다) ⇒ **내 쪽을 비켜 쓴다**.
   *   ★비켜 써야 한다는 것 자체가 **그 병이 살아 있다는 증거**다(고칠지는 감독이 정한다). */
  const real = `${'assert'}.equal(rows.length, 94);`;
  const realCount = (real.match(/assert\./g) || []).length;
  assert.equal(assertions(real).length, realCount, '★진짜 단언을 안 센다 — 너무 좁혔다');
  assert.deepEqual(splitArgs(assertions(real)[0].inner), { n: 94, subject: 'rows.length' });
  // ⓑ 양성 — **문자열 안**의 단언은 **안 센다**.
  const quoted = `  '  assert.equal(declaredOfV2(bent), 94);',`;
  assert.deepEqual(assertions(quoted), [], '★인용된 단언을 진짜로 센다(옛 결함)');
  // ⓒ ★**같은 수가 문자열 안팎에 다 있어도** 가른다(줄 지우기 어림이 지는 자리).
  const both = `const q = { text: "  assert.equal(f(x), 94);", n: 94 };`;
  assert.deepEqual(assertions(both), [], '★문자열 안팎에 같은 수가 있으면 못 가른다');
  // ⓓ 문자열 구간을 **자리로** 잡는다(이스케이프 포함).
  assert.equal(inString(stringSpans("a'b\\'c'd"), 1), true);
  assert.equal(inString(stringSpans("a'bc'd"), 5), false, '문자열 밖을 안이라고 한다');
});

test('A9 — ★실물에서 **오탐 0**(고친 뒤) — 그리고 이 자가 자기를 안 문다', () => {
  const s = split(census().rows);
  // ★`0231` 이 지목한 두 자리가 이제 **안 걸린다**(진짜 단언이 아니므로).
  const ghosts = [...s.split2Big, ...s.split2Small, ...s.a, ...s.b]
    .filter((r) => /0226-guard\.test\.mjs:(117|128)$/.test(`${r.file}:${r.line}`));
  assert.deepEqual(ghosts, [], '★인용된 단언이 아직 통에 있다');
  // ★그리고 **이 시험이 만든 합성 입력**도 안 걸린다(아홉 번째 자기 참조가 되지 않는다).
  const mine = [...s.split2Big, ...s.a].filter((r) => r.file.endsWith('0226-guard.test.mjs'));
  assert.deepEqual(mine, [], `★이 자의 시험이 「고칠 후보」로 올라왔다 — ${mine.map((r) => r.line).join(',')}`);
});

test('A5 — ★이 회차는 **세기만 했다**(발주 4-a) — 이 자에 고치는 길이 없다', () => {
  const src = readFileSync(join(ROOT_TOOLS, '0226-abs-census.mjs'), 'utf8');
  assert.equal(/writeFileSync|--fix/.test(src), false,
    '★인구조사 자가 **고치는 길**을 갖고 있다 — 발주는 「세기만」이다');
});
