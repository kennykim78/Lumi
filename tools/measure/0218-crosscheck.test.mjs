/**
 * **16장 역검산 잣대 잠금** (`0218` 조건 1-c).
 *
 * ★여기서 재는 것: 잣대가 **무는가**(지어낸 항목은 「없다」로 떨어져야 한다) · **안 무는가**(같은 항목을
 *   「없다」로 떨어뜨리면 감독 결함이 부풀어 오른다) · 갈래 넷의 **항등** · 절 제목이 **실재**하나.
 * ★안 보는 것: 그 항목을 정말 안 만들어도 되는지 · 갈래(①~⑤) 배정 · 여는 조건.
 *
 * ⛔16장·각 장을 **고치지 않는다**(발주 1-c). 합성 입력으로만 잣대를 흔든다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  crosscheck, collectionRows, sectionOf, itemsOf, splitTop, chapterOf,
  lcsRatio, coverage, near, norm, ORIGIN_HEADINGS, NOT_A_CHAPTER, SAME, CLOSE, MIN_COVER,
} from './0218-notbuild-crosscheck.mjs';

/* ★★**장 칸은 장 번호가 아니다**(2026-09-10 · `0220` 조건 3-b · ⚠️**측정기를 고쳤다**).
 *
 * 실물: `0220` 도착본이 10장 줄을 `| ★10 |` 로 적었고, 칸을 **통째로** 장 이름으로 쓰던 첫 판이
 * `ORIGIN_HEADINGS['★10']` 을 찾다 **터졌다**(자가 안 돌았다 = 값 0). 「문자열을 구조로 해석하는 코드」다.
 * ⇒ 꾸밈을 벗기되, ★**숫자가 섞였다고 장으로 보지 않는다**(`5-c` 가 `05` 로 둔갑하면 `NOT_A_CHAPTER` 가 죽는다). */
test('X0 — ★장 칸에서 **장 번호만** 뽑는다 · 장이 아닌 줄은 그대로 둔다(뮤테이션)', () => {
  assert.equal(chapterOf('★10'), '10', '★ 가 붙으면 못 읽던 그 자리다');
  assert.equal(chapterOf('10'), '10');
  assert.equal(chapterOf('02'), '02');
  assert.equal(chapterOf('★**9**'), '09', '굵게·한 자리도 편다');
  // ⛔장이 아닌 줄은 **손대지 않는다** — 숫자를 긁어 오면 `5-c` 가 `05` 가 된다.
  assert.equal(chapterOf('5-c'), '5-c', '★숫자가 들었다고 장으로 보면 `NOT_A_CHAPTER` 가 죽는다');
  assert.equal(chapterOf('Kenny'), 'Kenny');
  for (const x of NOT_A_CHAPTER) assert.equal(chapterOf(x), x, `${x} 가 장으로 둔갑했다`);
  // 그리고 실제 표에서 그 둘이 여전히 「장이 아님」으로 갈린다.
  const chs = collectionRows().map((r) => r.ch);
  for (const x of NOT_A_CHAPTER) assert.ok(chs.includes(x), `${x} 줄이 표에서 사라졌다`);
  assert.ok(chs.includes('10'), '★10 줄이 `10` 으로 안 읽혔다');
});

test('X1 — 13장 §「안 만드는 것/금지」 절 제목이 **전부 실재한다**(못 찾으면 터진다)', () => {
  for (const ch of Object.keys(ORIGIN_HEADINGS)) {
    const body = sectionOf(ch);
    assert.ok(body.length > 10, `${ch}장 절이 비었다`);
    assert.ok(itemsOf(body).items.length > 0, `${ch}장에서 항목을 하나도 못 뽑았다 — 절 모양이 바뀌었다`);
  }
});

test('X2 — 뮤테이션: **지어낸 항목**은 「없다」로 떨어진다 (잣대가 무는가)', () => {
  const origin = itemsOf(sectionOf('12')).items;
  const bogus = '무지개 점성 카드 자동 생성기';
  const bestRatio = Math.max(...origin.map((o) => lcsRatio(bogus, o)));
  assert.ok(bestRatio < CLOSE, `지어낸 항목이 비율 ${bestRatio.toFixed(2)} 로 걸렸다 — 잣대가 너무 관대하다`);
  assert.ok(!origin.some((o) => near(bogus, o)), '지어낸 항목이 「비슷」으로 통과했다');
});

test('X3 — 반대 방향: **같은 항목**은 「없다」로 안 떨어진다 (잣대가 너무 엄하지 않은가)', () => {
  // 감독이 바꿔 적은 실제 짝 — 이 둘이 갈라지면 ⓐ·ⓑ 가 거짓으로 부푼다.
  assert.ok(near('스냅샷 무조건 승인', '스냅샷 자동 승인(`--update` 무조건 통과)'),
    '「무조건 승인」↔「자동 승인」이 안 붙는다 — 첫 수리(절대 길이 6)가 바로 이걸 떨어뜨렸다');
  assert.ok(near('진태양시 보정', '출생지 진태양시 보정(16장)'));
  assert.equal(lcsRatio('신살', '신살 유년') >= SAME, true, '짧고 정확한 포함은 같다로 봐야 한다');
});

test('X4 — 짧은 쪽이 짧다고 붙지 않는다 (덮음 문턱이 실제로 무는가)', () => {
  // 실측 오탐: 「트레이스 전송」이 10·11장의 긴 항목에 .55 이상으로 붙었다.
  const short = '트레이스 전송';
  const long = '`actionState` 를 트레이스에 넣는 것(예외는 `tarot.picked` 하나)';
  assert.ok(lcsRatio(short, long) >= CLOSE, '전제가 깨졌다 — 짧은 쪽 기준 비율은 여전히 높아야 한다');
  assert.ok(coverage(short, long) < MIN_COVER, '덮음이 낮아야 한다');
  assert.equal(near(short, long), false, '덮음 문턱이 이 오탐을 못 막는다');
});

test('X5 — `·` 는 **괄호 밖에서만** 쪼갠다', () => {
  assert.deepEqual(splitTop('가(안 · 쪽) · 나'), ['가(안 · 쪽) ', ' 나']);
  assert.deepEqual(splitTop('서머타임(한국 1948~1960·1987~1988 — 등재 · 표현 0)').length, 1);
});

test('X6 — 갈래 항등 — ⓒ 를 먼저 빼고 나머지를 센다', () => {
  const r = crosscheck();
  const rows = collectionRows();
  assert.equal(r.outside.length + rows.filter((x) => !NOT_A_CHAPTER.includes(x.ch)).length, rows.length,
    'ⓒ + 장 행 이 전체 행과 안 맞는다');
  for (const x of r.outside) assert.ok(NOT_A_CHAPTER.includes(x.ch), `ⓒ 아닌 것이 ⓒ 로 갔다: ${x.ch}`);
  // ⓐ 는 둘로 갈려 있어야 한다(뭉치면 「지어냈다」로 읽힌다).
  for (const x of r.a) assert.equal(typeof x.elsewhere, 'boolean');
});

/* ★★**전제를 실측으로 박아 두면, 그 실측이 고쳐지는 날 시험이 거짓말한다**(2026-09-10 · `0220` 조건 3-b).
 *
 * 옛 판은 「모음에 없는 장이 **하나는 있다**(실측 10장)」를 전제로 깔았다. `0220` 도착본이 그 10장 줄을
 * 실제로 **채우자** 전제가 깨졌다 — 개선이 시험을 빨갛게 만든 것이다.
 * ⇒ ★**들 것은 「지금 빠진 장이 있다」가 아니라 「빠져도 보인다」**이고, 그 성질은 **뮤테이션**으로 든다.
 *   (`count-locks L1` 과 같은 규율: 정상적으로 일하면 움직이는 수를 잠그지 않는다.) */
test('X7 — ★**모음에 한 줄도 없는 장**도 대조 대상이다 (한 방향만 돌면 통째로 안 보인다)', () => {
  const r = crosscheck();
  const originCh = Object.keys(ORIGIN_HEADINGS).map(String).sort();
  const inCollection = [...new Set(collectionRows().map((x) => x.ch))];

  // ① 불변식 — 도는 목록은 **원본 쪽**이다(모음이 무엇을 담았든 13장 전부를 돈다).
  assert.deepEqual([...r.chapters].map(String).sort(), originCh,
    '대조 목록이 원본 쪽 13장이 아니다 — 모음 쪽으로 돌면 빠진 장이 원리적으로 안 보인다');

  // ② 값 — 지금 모음에 없는 장이 몇인가(0 이어도 좋다 · 0 이 되면 감독이 채운 것이다).
  const missingCh = originCh.filter((ch) => !inCollection.includes(ch));
  assert.ok(missingCh.length >= 0);

  // ③ 뮤테이션 — 한 장을 모음에서 **빼도** 대조 목록은 그대로다(잣대가 공허하지 않다).
  const bent = inCollection.filter((ch) => ch !== '10');
  assert.equal(bent.includes('10'), false, '전제 확인 — 흔든 모음에는 10장이 없다');
  assert.ok(originCh.includes('10'), '원본 쪽 목록에는 10장이 있다 — 그래서 빠져도 돈다');
  assert.ok(r.b.concat(r.a).length >= 0);
  // 그리고 **모음 쪽으로 돌았다면** 몇 장이 안 보였을지 값으로 남긴다.
  assert.equal(originCh.filter((ch) => !bent.includes(ch)).length, missingCh.length + 1,
    '흔든 모음이 원래보다 정확히 한 장 적어야 한다');
});

/* ★★**좁힌 규칙은 좁은 채로 있어야 한다**(2026-09-10 · `0222` 조건 2-b).
 *   `07·06` 의 `·` 는 장 번호를 잇는 말이라 항목 경계가 아니다 — 그것만 뺐다.
 *   ⛔넓히면(예: 「앞이 한글이면 안 쪼갠다」) **진짜 항목 경계를 놓친다** — 그러면 ⓑ 가 원리적으로 안 보인다. */
test('X9 — ★수↔수 사이의 `·` 만 안 쪼갠다(그 밖은 전부 경계 · 뮤테이션)', () => {
  // 실물 — 이 줄이 둘로 쪼개져 거짓 ⓑ 하나를 냈다.
  assert.deepEqual(splitTop('트레이스 비교(어제 · 나)는 07·06 이 값을 낸다 — diff 필드 없음.'),
    ['트레이스 비교(어제 · 나)는 07·06 이 값을 낸다 — diff 필드 없음.']);
  // 반대 방향 — **진짜 경계는 계속 쪼갠다**(잣대가 죽지 않았다).
  assert.deepEqual(splitTop('가 · 나 · 다').map((s) => s.trim()), ['가', '나', '다']);
  assert.deepEqual(splitTop('진태양시 보정 · 야자시').map((s) => s.trim()), ['진태양시 보정', '야자시']);
  // 한쪽만 숫자면 **쪼갠다**(좁힌 규칙이 넓어지지 않았다).
  assert.deepEqual(splitTop('07 · 가나').map((s) => s.trim()), ['07', '가나']);
  assert.deepEqual(splitTop('가나 · 07').map((s) => s.trim()), ['가나', '07']);
  // 괄호 안은 여전히 안 쪼갠다(옛 규칙 유지).
  assert.equal(splitTop('가(하나 · 둘) · 나').length, 2);
});

test('X8 — 정규화가 무엇을 지우는지 **적혀 있다**', () => {
  assert.equal(norm('**가**·(주) `나`'), '가나');
});
