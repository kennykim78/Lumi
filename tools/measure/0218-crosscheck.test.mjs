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
  crosscheck, collectionRows, sectionOf, itemsOf, splitTop,
  lcsRatio, coverage, near, norm, ORIGIN_HEADINGS, NOT_A_CHAPTER, SAME, CLOSE, MIN_COVER,
} from './0218-notbuild-crosscheck.mjs';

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

test('X7 — ★**모음에 한 줄도 없는 장**도 대조 대상이다 (한 방향만 돌면 통째로 안 보인다)', () => {
  const r = crosscheck();
  const inCollection = new Set(collectionRows().map((x) => x.ch));
  const missingCh = Object.keys(ORIGIN_HEADINGS).filter((ch) => !inCollection.has(String(ch)));
  assert.ok(missingCh.length >= 1, '전제 확인 — 모음에 없는 장이 하나는 있다(실측 10장)');
  for (const ch of missingCh) {
    assert.ok(r.chapters.includes(String(ch)), `${ch}장이 대조에서 빠졌다 — 원본 쪽 목록으로 돌아야 한다`);
    assert.ok(r.b.some((x) => x.ch === String(ch)), `${ch}장 항목이 ⓑ 에 하나도 없다 — 통째로 빠진 장을 못 본 것이다`);
  }
});

test('X8 — 정규화가 무엇을 지우는지 **적혀 있다**', () => {
  assert.equal(norm('**가**·(주) `나`'), '가나');
});
