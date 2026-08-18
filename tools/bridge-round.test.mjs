/**
 * 회차 합본 — **뮤테이션 대조**(문자열을 구조로 해석하는 코드 §1).
 *
 * ★이 검사가 존재하는 이유는 실사고다: `frontMatter` 의 정규식을 템플릿 리터럴에 넣으면서
 *   `\s` 가 이스케이프로 먹혀 **`s*` 가 됐다.** 문법은 통과했고 예외도 안 났고 **조용히 `null`** 을 냈다.
 *   「모르면 터진다」 덕에 폴백을 안 채워서 **에러로 드러났다** — 폴백을 채웠으면 엉뚱한 짝을 합쳤다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { frontMatter, buildMerge, findOne, DIR, BANNER_HEAD } from './bridge-round.mjs';

test('M1 frontMatter — 공백 폭이 달라도 읽는다(정규식이 죽으면 여기서 터진다)', () => {
  const t = '---\nseq:       0030\n다음보고:    0031\n상태:       열림\n---\n본문\n';
  assert.equal(frontMatter(t, '다음보고'), '0031');
  assert.equal(frontMatter(t, 'seq'), '0030');
  assert.equal(frontMatter(t, '없는키'), null);
  // ★실사고 재현 — `\s` 가 `s` 로 먹힌 정규식은 이걸 못 읽는다.
  assert.equal(new RegExp('^다음보고s*:s*(S+)', 'm').test(t), false, '망가진 형태가 실제로 못 읽는 것을 보인다');
});

test('M2 디자인 계열(D-NNNN)은 합본 대상이 아니다 — **조용히 건너뛰지 않고 말한다**', () => {
  assert.throws(() => buildMerge('D0001'), /디자인 계열/);
  assert.throws(() => buildMerge('D0001'), /짝이 되는 보고가 없다/);
});

test('M3 번호 형식이 아니면 터진다(추측 금지)', () => {
  for (const bad of ['30', '0030a', '', 'abc']) assert.throws(() => buildMerge(bad), /번호 형식이 아니다|파일이 없다/);
});

test('M4 짝이 없으면 폴백을 채우지 않고 터진다', () => {
  assert.throws(() => findOne('9999', DIR, 'order'), /파일이 없다/);
});

test('M5 실물 합본 — 배너가 원본 둘의 경로·바이트·sha 를 갖는다(도구가 자기 규칙을 지킨다)', () => {
  const order = existsSync(DIR) && findOne('0028', DIR, 'order');
  if (!order) return;
  const m = buildMerge('0028', new Date('2026-08-18T00:00:00Z'));
  assert.ok(m.body.startsWith(BANNER_HEAD), '생성 배너가 머리에 없다');
  assert.match(m.body, /만든 명령.*bridge-round\.mjs --merge 0028/);
  assert.match(m.body, /원본 ①.*0028-order/);
  assert.match(m.body, /원본 ②.*0029-report/);
  assert.match(m.body, /sha256 [0-9a-f]{16}…/);
  // 합본은 **원본 두 개의 본문을 다 담는다**(잘라 붙이지 않는다).
  const o = readFileSync(m.orderPath, 'utf8'), r = readFileSync(m.reportPath, 'utf8');
  assert.ok(m.body.includes(o.trim().slice(-80)), '지시 본문 끝이 합본에 없다');
  assert.ok(m.body.includes(r.trim().slice(-80)), '보고 본문 끝이 합본에 없다');
  assert.ok(Buffer.byteLength(m.body, 'utf8') > m.orderBytes + m.reportBytes, '합본이 원본 합보다 작다 — 잘렸다');
});
