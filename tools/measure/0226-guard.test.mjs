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
import { census, split, declaredQuantities, splitArgs, SPEC_DIR } from './0226-abs-census.mjs';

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

test('A5 — ★이 회차는 **세기만 했다**(발주 4-a) — 이 자에 고치는 길이 없다', () => {
  const src = readFileSync(join(ROOT_TOOLS, '0226-abs-census.mjs'), 'utf8');
  assert.equal(/writeFileSync|--fix/.test(src), false,
    '★인구조사 자가 **고치는 길**을 갖고 있다 — 발주는 「세기만」이다');
});
