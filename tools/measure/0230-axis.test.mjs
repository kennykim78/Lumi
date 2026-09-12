/**
 * ★★**상시 잠금 — 「하는 줄 ↔ 말하는 줄」 축** (`0230` 조건 3).
 *
 * ★왜 — `0229 §4-c` 가 두 자의 **같은 눈먼 자리**를 지적했다. 그 축을 만들 수 있나를 연다.
 *   ⛔**못 만들면 「못 만든다」가 답이다**(`0225` 4-b 가 한 그것) — 그리고 **왜 못 보는지**를 적는다.
 *
 * ★여기서 재는 것: 술어가 **낱말이 아니라 구조·식별자**인가(뮤테이션) · **전부 판정되나**(미정 0) ·
 *   ★**②는 못 가른다는 것**이 값으로 서는가 · ★★**인용된 코드**(가짜 단언)를 무는가 ·
 *   등재한 장 읽개가 **실재**하는가.
 * ★안 보는 것: T 안에서 **무엇을 말하는가**(문장 해석) — 이 축 밖이다(그 사실을 잠근다).
 *
 * ⛔절대수 0 — 29·2·56 을 안 박고 **관계**로 든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyLine, codeOf, applyToCensus, applyToShell, verifyReaders, CHAPTER_READERS, BUCKETS,
} from './0230-doing-vs-talking.mjs';

test('X1 — ★술어는 **구조**다: 문서는 실행될 수 없고 주석은 코드가 아니다', () => {
  assert.equal(classifyLine({ file: '.Lumi_doc/supervisor/0229-report-x.md', text: 'ch09() 를 부른다' }).bucket, 'T1 문서',
    '★`.md` 는 코드가 아니다 — 글자가 코드처럼 보여도 실행될 수 없다');
  assert.equal(classifyLine({ file: 'tools/x.mjs', text: '  // ch09() 를 부른다' }).bucket, 'T2 주석');
  assert.equal(classifyLine({ file: 'tools/x.mjs', text: '  const a = ch09().stepSlots;' }).bucket, 'D 하는 줄');
});

test('X2 — ★★**낱말이 아니다**(①이 틀린 그 지점 · 뮤테이션)', () => {
  // ①축은 「09장」이라는 **글자**를 보고 「장을 인용한다」고 셌다 — 부정문도 걸렸다.
  const denies = { file: 'tools/x.mjs', text: "  assert.equal(n, 16, '09장이 적은 적이 없다');" };
  assert.notEqual(classifyLine(denies).bucket, 'D 하는 줄',
    '★「09장」이라는 글자만 보고 「하는 줄」로 셌다 — 이 축이 ①과 같아졌다');
  // 반대로 **부르면** D 다(글자가 없어도).
  const calls = { file: 'tools/x.mjs', text: '  assert.equal(d.length, ch09().reportSlots);' };
  assert.equal(classifyLine(calls).bucket, 'D 하는 줄', '★부르는데 안 문다 — 식별자 축이 죽었다');
  // 문자열 안의 읽개 이름은 **부르는 것이 아니다**.
  assert.notEqual(classifyLine({ file: 'tools/x.mjs', text: "  msg('ch09 를 써라');" }).bucket, 'D 하는 줄');
});

test('X3 — ★`codeOf` 는 **문자열을 지운다**(따옴표 셋 다 · 이스케이프 포함)', () => {
  assert.equal(/ch09/.test(codeOf("f('ch09')")), false);
  assert.equal(/ch09/.test(codeOf('f("ch09")')), false);
  assert.equal(/ch09/.test(codeOf('f(`ch09`)')), false);
  assert.equal(/ch09/.test(codeOf("f('a\\'ch09')")), false, '이스케이프된 따옴표에서 새어 나온다');
  assert.equal(/ch09/.test(codeOf('ch09()')), true, '★코드를 지워 버렸다 — 너무 넓다');
});

test('X4 — ★★**인용된 단언은 단언이 아니다**(T4 · 인구조사의 오탐을 문다)', () => {
  // 실물 모양 — 시험이 합성 입력으로 써 둔 **문자열 안의 단언**.
  const quoted = { file: 'tools/x.test.mjs', text: "  '  assert.equal(declaredOfV2(bent), 94);',", n: 94 };
  assert.equal(classifyLine(quoted).bucket, 'T4 인용된 코드', '★인용된 단언을 진짜 단언으로 센다');
  // 진짜 단언은 T4 가 아니다(음성 대조).
  const real = { file: 'tools/x.test.mjs', text: '  assert.equal(x.length, 94);', n: 94 };
  assert.notEqual(classifyLine(real).bucket, 'T4 인용된 코드', '★진짜 단언을 인용으로 몬다 — 너무 넓다');
  /* ★★**뒤집었다**(`0232` 조건 4-a · ⛔지우지 않았다).
   *
   * `0231` 에 이 자리는 **「실물에서도 잡힌다(> 0)」**를 들었다 — 그때 인구조사가
   * **문자열 안의 단언을 진짜로 세고 있었기** 때문이다(오탐 **2**).
   * `0232` 4-a 가 그 병을 **근원에서** 고쳤다: `assertions()` 가 **그 `assert.` 가 문자열 안인지**를
   * **자리로** 묻고 아예 안 센다 ⇒ 인구조사가 T4 행을 **더는 안 내보낸다**.
   *
   * ⇒ ★**실물 0 이 이제 「고쳐졌다」의 증거다**(옛 판에서는 「잣대가 공허하다」의 증거였다).
   *   ⛔그래서 **수를 뒤집어 든다** — 그 자리가 언제 어떻게 닫혔는지가 기록에 남아야 한다.
   *   ★**잣대가 죽은 것이 아니다** — 위 두 줄(양성·음성)이 **합성 입력으로** 여전히 든다.
   */
  const found = applyToCensus().filter((r) => r.bucket === 'T4 인용된 코드');
  assert.deepEqual(found.map((r) => `${r.file}:${r.line}`), [],
    '★실물에 인용된 코드가 다시 생겼다 — `0226-abs-census` 의 `assertions()` 가 자리를 안 묻는다');
});

test('X5 — ★①에 대면 **전부 판정된다**(미정 0)', () => {
  const rows = applyToCensus();
  assert.ok(rows.length > 0, '대 볼 줄이 0 — 이 시험이 공허하다');
  for (const r of rows) assert.ok(BUCKETS.includes(r.bucket), `모르는 갈래 ${r.bucket}`);
  assert.deepEqual(rows.filter((r) => !r.why), [], '사유 없는 판정이 있다');
});

test('X6 — ★★②는 **못 가른다** — 전부 `T1 문서`이고 그것이 답이다', () => {
  const rows = applyToShell();
  assert.ok(rows.length > 0);
  const t1 = rows.filter((r) => r.bucket === 'T1 문서');
  assert.equal(t1.length, rows.length,
    '★②에 `.md` 가 아닌 줄이 생겼다 — 그러면 이 판정을 다시 써라(값이다)');
  assert.deepEqual(rows.filter((r) => r.bucket === 'D 하는 줄'), [],
    '★보고·발주가 실행된다고 판정했다 — 구조가 틀렸다');
  /* ★**이것이 「못 만든다」의 내용이다**: 그 줄들은 하나도 실행되지 않으므로
   *   「하는 줄 ↔ 말하는 줄」 축에서는 **한 통**이다. 4-c 가 물은 것은
   *   **「이 말하는 줄이 어떤 행위를 보고하나」**였고 그것은 **문장 해석**이다. */
});

test('X7 — ★등재한 **장 읽개가 실재**한다(손 등재가 썩으면 던진다)', () => {
  const n = verifyReaders();
  assert.equal(n, CHAPTER_READERS.length);
  assert.ok(n > 0);
  // 등재에 없는 이름은 D 를 못 만든다(잣대가 등재에 매여 있다는 것을 값으로).
  assert.notEqual(classifyLine({ file: 'tools/x.mjs', text: '  neverHeardOf();' }).bucket, 'D 하는 줄');
});
