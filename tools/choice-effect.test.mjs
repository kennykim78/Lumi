/**
 * `tools/choice-effect.mjs` 잠금 (지시 `0160` 조건 3).
 *
 * ★**이 회차에 이 자가 한 번 거짓말을 했다.** 한 페이지에서 `localStorage` 만 갈아 끼우고
 *   같은 해시로 다시 `goto` 했더니 **리로드가 안 일어나** 「안 바뀌는 축 8」이 나왔다.
 *   실제로는 5였다. 그래서 **A/B 격리 방식**을 문장이 아니라 테스트로 잠근다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHOICES, charDelta, wordDelta } from './choice-effect.mjs';

const SRC = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'choice-effect.mjs'), 'utf8');

test('C1 ★A/B 는 **새 컨텍스트**로 격리한다 — 같은 페이지 재사용 금지', () => {
  assert.match(SRC, /browser\.newContext/, '컨텍스트를 새로 안 연다');
  assert.match(SRC, /addInitScript/, '시드를 초기 스크립트로 안 심는다(로드 후 심으면 이미 늦다)');
  assert.doesNotMatch(SRC, /localStorage\.clear\(\);[\s\S]{0,80}page\.goto/,
    '★같은 페이지에서 저장소만 갈아 끼우는 방식이 돌아왔다 — 해시가 같으면 리로드가 없다');
});

test('C2 ★등재 목록이 곧 분모 — 모든 행이 근거(where)와 라우트를 든다', () => {
  // ⚠️ 상한이 아니라 **하한**이다. `0164` 에서 성별 6행이 빠졌다(그 컨트롤이 화면에서 사라져
  //    이 자의 대상이 아니게 됐다 — 「목록이 줄면 조용히 사라진다」의 예외를 **여기 적어 둔다**).
  assert.ok(CHOICES.length >= 10, `등재 ${CHOICES.length}개 — 목록이 줄면 분모가 줄어 「안 바뀌는 축」이 조용히 사라진다`);
  for (const c of CHOICES) {
    assert.ok(c.id && c.where, `근거 없는 행: ${JSON.stringify(c)}`);
    assert.match(c.route, /^#\//, `라우트 형식이 아니다: ${c.id}`);
  }
  const ids = CHOICES.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length, '중복 id 가 있다(같은 축을 두 번 센다)');
  // Kenny 가 지목한 축 중 **아직 화면에 있는 것**은 반드시 목록에 있어야 한다.
  //   「성별」은 `0164` 에서 **컨트롤 자체를 없앴다** ⇒ 이 자의 대상이 아니고,
  //   대신 `web/gender-removed.test.js` 가 「없어진 채로 남아 있나」를 잠근다.
  for (const must of ['관계', '이름'])
    assert.ok(ids.some((x) => x.startsWith(must)), `Kenny 가 지목한 축 「${must}」가 목록에 없다`);
  assert.ok(!ids.some((x) => x.startsWith('성별')),
    '성별 축이 목록에 남아 있다 — 없앤 컨트롤을 재면 「0자」가 결함처럼 다시 올라온다');
});

test('C3 차이 계산 — 같으면 0, 다르면 양수', () => {
  assert.equal(charDelta('가나다', '가나다'), 0);
  assert.equal(wordDelta('가나다 라마바', '가나다 라마바'), 0);
  assert.ok(charDelta('오늘의 나', '오늘의 너') > 0);
  // 숫자만 바뀐 경우: 문자차는 있고 어절차는 0 → 「수치만 바뀐다」 판정의 근거.
  assert.ok(charDelta('점수 39점', '점수 71점') > 0);
  assert.equal(wordDelta('점수 39점', '점수 71점'), 0);
});
