/**
 * `tests/fixtures/` **등재와 무결** — 세는 자(판정 `0269` 3).
 *
 * ★**왜 이 자가 생겼나** — `0267` 에서 `tools/measure/fixtures/` 에 세는 자를 세웠더니
 *   ★**같은 병이 한 폴더 건너에 서 있었다**(`0268 §4-6`): 여기는 **등재(README)는 이미 있는데
 *   세는 자만 없었다.** 사람이 README 를 고치는 것에 기대고 있었다.
 *
 * ★★**여기는 축이 하나 더 있다 — 「목록에서 빠짐」보다 「내용이 바뀜」이 위험하다.**
 *   `external/` 은 **우리가 고칠 수 없는 값**(KASI 1차 출처)이고, 그 README 가 이미 행마다 `sha256` 을 든다.
 *   그 README 스스로 적어 뒀다: 「값만 바꾸고 표를 안 고치면 그건 갱신이 아니라 **은폐**다」.
 *   ⇒ 이 자가 그 문장을 **기계로** 만든다.
 *
 * ★★**두 통을 가른다**(상수 ⑨ — 합이 아니라 통마다):
 *
 * | 통 | 무엇 | 무는 것 |
 * |---|---|---|
 * | `external/` | 우리가 **고칠 수 없는** 값 | ★**행 존재 + `sha256` 일치** |
 * | `derived/` | 우리 코드가 **계산한** 값 | **행 존재만** — ⚠️재생성하면 **정당하게 바뀐다** |
 *
 * ⛔`derived/` 에 해시를 걸면 **정당한 재생성이 빨개진다** ⇒ 다음 사람이 자를 넓혀서 끈다.
 *   ★그러면 `external/` 쪽 해시까지 같이 죽는다 — **한 자에 두 통을 같은 잣대로 담으면 약한 쪽으로 무너진다.**
 *
 * ⚠️★**이 자가 못 보는 것**(수를 적기 전에 적는다 · 상수 ③):
 *   · **범위는 `tests/fixtures/external/` 과 `tests/fixtures/derived/` 둘뿐**이다.
 *     ⛔`tests/fixtures/` **직하**의 `REASON-*.md` 아홉과 `tests/golden/` 은 **안 본다** — 성격이 다르다
 *     (근거 문서지 고정 입력이 아니다). 그 통을 열려면 **먼저 통을 가르는 것**이 일이다.
 *   · ★**행의 내용이 참인지는 안 본다** — 출처·라이선스·「받은 날」이 틀려도 초록이다. 드는 것은
 *     **행의 유무**와 **`sha256` 문자열의 일치**뿐이다.
 *   · **`derived/` 의 값이 옳은지는 원리적으로 안 본다** — 그 자격은 `external/` 대조 게이트가 준다
 *     (그 폴더 README). ⛔우리가 만든 값으로 우리를 검증하지 않는다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const EXTERNAL = join(ROOT, 'tests', 'fixtures', 'external');
const DERIVED = join(ROOT, 'tests', 'fixtures', 'derived');

/** ★제외는 **목록으로 적고 센다**(실행 규칙 5) — 지금 하나(`README.md` = 그 통의 등재 자리). */
const NOT_A_FIXTURE = ['README.md'];

/** 그 통의 고정 입력 파일 이름들(등재 자리 `README.md` 는 뺀다). */
function fixturesIn(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isFile() && !NOT_A_FIXTURE.includes(e.name))
    .map((e) => e.name)
    .sort();
}

function sha256Of(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

test('F1 external/ — 파일 전부가 README 행에 있다', () => {
  const readme = readFileSync(join(EXTERNAL, 'README.md'), 'utf8');
  const files = fixturesIn(EXTERNAL);
  assert.ok(files.length > 0, '★그 통이 비었다 — 셀 것이 없으면 이 단언은 공허하다');
  for (const name of files) {
    assert.ok(readme.includes(name), `★등재 없는 외부 기준값: ${name} — external/README.md 에 행을 더해라`);
  }
});

test('F2 ★★external/ — README 의 sha256 과 **파일 해시가 같다**(은폐 금지)', () => {
  /* ★그 README 가 스스로 적어 둔 문장을 기계로 만든다:
     「값만 바꾸고 표를 안 고치면 그건 갱신이 아니라 **은폐**다」. */
  const readme = readFileSync(join(EXTERNAL, 'README.md'), 'utf8');
  const files = fixturesIn(EXTERNAL);
  let checked = 0;
  for (const name of files) {
    const actual = sha256Of(join(EXTERNAL, name));
    assert.ok(readme.includes(actual),
      `★${name} 의 sha256 이 README 에 없다 — 파일이 바뀌었는데 표를 안 고쳤거나(은폐) 행이 낡았다\n`
      + `    실제 ${actual}`);
    checked += 1;
  }
  assert.equal(checked, files.length, '★훑은 수와 통의 수가 어긋난다');
  /* ⛔「0 개를 검사하고 통과」를 막는다 — 분모를 단언에 박지 않고 **있다는 것**만 본다. */
  assert.ok(checked >= 4, `★external 파일이 ${checked} — 통이 줄었다. 지웠다면 README 도 같이 봐라`);
});

test('F3 derived/ — **행 존재만** 본다(재생성하면 정당하게 바뀐다)', () => {
  const readme = readFileSync(join(DERIVED, 'README.md'), 'utf8');
  const files = fixturesIn(DERIVED);
  assert.ok(files.length > 0, '★그 통이 비었다 — 셀 것이 없으면 이 단언은 공허하다');
  for (const name of files) {
    assert.ok(readme.includes(name), `★등재 없는 파생값: ${name} — derived/README.md 에 행을 더해라`);
  }
});

test('F4 ★두 통을 **같은 잣대로 담지 않았다**(상수 ⑨ · 약한 쪽으로 무너지는 것 방지)', () => {
  /* ⛔`derived/` 에 해시를 걸면 정당한 재생성이 빨개지고, 그러면 자를 넓혀서 끄게 된다.
     ★그 사실을 **문장으로** 잠근다 — 다음 사람이 「왜 여긴 해시를 안 거나」로 되돌리지 않게. */
  const derivedReadme = readFileSync(join(DERIVED, 'README.md'), 'utf8');
  assert.match(derivedReadme, /우리가 만든 값으로 우리를 검증/,
    '★derived/README 에서 「우리가 만든 값으로 우리를 검증하지 않는다」가 사라졌다 — F3 이 약한 이유가 그 문장이다');
  assert.deepEqual(NOT_A_FIXTURE, ['README.md'], '★제외 목록이 늘었다 — 목록과 이유를 같이 적어라');
});
