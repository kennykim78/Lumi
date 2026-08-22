/**
 * `axis-readers` 테스트 — ★**뮤테이션 대조가 본체다**(규율: 정규식·추출기는 결함을 실제로 잡는지 보인다).
 * 실물: `0040` 이 `구현됨` 을 갈랐는데 `qa-gate` 의 읽는 줄이 옛 키를 계속 읽었다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { AXES, AXIS_CAP, bracketKeys, valueMentions, audit, REGISTRY_FILES } from './axis-readers.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

test('A1 ★뮤테이션 — 옛 키를 읽는 줄을 만들면 잡힌다(원래 결함 재현)', () => {
  // 고치기 전 `qa-gate:396` 의 모양 그대로.
  const stale = 'covLine = `아트보드 ${rows.length} · 구현됨 ${c["구현됨"]} · 미이식 ${c["미이식"]}`;';
  assert.ok(bracketKeys(stale).includes('구현됨'), '옛 키를 못 잡으면 이 도구는 값이 없다');
  // 고친 뒤 모양은 안 잡힌다 — 항상 1을 내는 검사가 아니다.
  const fixed = 'const implMirror = c["구현됨(미러)"], implDecl = c["구현됨(선언)"];';
  assert.ok(!bracketKeys(fixed).includes('구현됨'));
  assert.deepEqual(bracketKeys(fixed), ['구현됨(미러)', '구현됨(선언)']);
});

test('A2 ★두 번 좁힌 자리 — 배열 리터럴과 인용은 색인이 아니다(오탐 3건 실물)', () => {
  // ① 한 원소 배열 리터럴 — `retired: ['구현됨']` 이 색인과 글자가 같다.
  assert.deepEqual(bracketKeys("retired: ['구현됨'], since: 'x'"), []);
  assert.deepEqual(bracketKeys("const a = ['통과'];"), []);
  // ② 문자열/코드스팬 안의 인용 — `value-slots` 가 결함을 적은 자리.
  assert.deepEqual(bracketKeys(`readFileSync(p).includes('c["구현됨"]')`), []);
  assert.deepEqual(bracketKeys('note: `c["구현됨"]` 을 읽는다'), []);
  // ③ 진짜 색인은 여전히 잡힌다(좁히다가 다 죽이지 않았다).
  assert.deepEqual(bracketKeys('const n = counts["미검토"] + c["충돌"];'), ['미검토', '충돌']);
});

test('A3 valueMentions — 수입 게이트를 통과한 파일 안에서만 쓰는 넓은 잣대', () => {
  assert.deepEqual(valueMentions("b.source === '토큰'", ['토큰', 'Kenny 지목']), ['토큰']);
  // 템플릿 리터럴 안도 잡는다 — 실제 소비 경로가 거기다(`출처: 토큰 ${n}`).
  assert.deepEqual(valueMentions('`출처: 토큰 ${n}`', ['토큰']), ['토큰']);
});

test('A4 등재 위생 — 축마다 선언 파일·값·폐기 목록이 있다', () => {
  assert.ok(AXES.length >= 10);
  const ids = new Set();
  for (const ax of AXES) {
    assert.ok(ax.id && !ids.has(ax.id), `중복: ${ax.id}`);
    ids.add(ax.id);
    assert.match(ax.declaredIn, /\.mjs$/);
    assert.ok(ax.values.length >= 2, `${ax.id}: 값이 둘 미만이면 축이 아니다`);
    assert.ok(Array.isArray(ax.retired), `${ax.id}: retired 가 없다`);
    assert.ok(ax.since, `${ax.id}: 언제 생긴 축인지 없다`);
  }
  // 폐기 목록이 실제로 채워진 축이 있어야 한다 — 전부 빈 배열이면 이 검사는 아무것도 안 본다.
  assert.ok(AXES.some((a) => a.retired.length > 0), '폐기 키가 하나도 없으면 낡은 읽기를 원리적으로 못 잡는다');
});

test('A5 실측 — 지금은 낡은 읽기 0(조건 1 을 고친 뒤)', () => {
  const a = audit();
  assert.equal(a.staleAll.length, 0, `낡은 읽기: ${JSON.stringify(a.staleAll)}`);
  assert.ok(a.files > 50, `스캔 파일 ${a.files}`);
  // 상한을 넘겼다는 사실을 수로 든다(자르지 않는다).
  assert.equal(a.cap, AXIS_CAP);
  assert.ok(a.rows.length > AXIS_CAP);
  assert.equal(a.over, a.rows.length - AXIS_CAP);
  assert.deepEqual(a.rows.map((r) => r.id).length, AXES.length, '한 축도 조용히 빠지지 않는다');
});

test('A6 「선언 파일 밖에서 안 읽는다」를 수로 든다 — 0 이어도 축을 나열한다', () => {
  const a = audit();
  // 지금 실측 — 셋(`pair.code`·`뿌리 root`·`값 자리 state`)이 상비 요약에 안 올라온다.
  assert.equal(a.orphan.length, 3, `읽는 쪽 0: ${a.orphan.map((r) => r.id)}`);
  assert.deepEqual(a.orphan.map((r) => r.id).sort(), ['pair.code', '값 자리 state', '뿌리 root'].sort());
  // 나머지는 실제로 읽는 파일 이름을 들고 있다(빈 배열이 아니다).
  for (const r of a.rows.filter((x) => x.readerCount)) assert.ok(r.readers.length === r.readerCount);
});

/* ★★**면제는 세고 적는다**(2026-08-22 · `CLAUDE.md` 실행 규칙 5).
 *
 * 실측 사고: `absence-claims.mjs`(등재부)를 새로 만들자 **`값 자리 state` 의 고아 판정이
 * 조용히 뒤집혔다**(고아 3 → 2). 그 파일은 축 이름을 **인용**했을 뿐 값을 **쓰지** 않는다.
 * ★**등재부를 하나 늘렸을 뿐인데 다른 축의 수가 움직였다** — 네 원인 중 **측정기 변경**이다.
 * ⇒ 면제 목록을 **수로 잠근다.** 늘면 여기서 터지고, 그때 「왜 늘었나」를 적게 된다. */
test('A7 ★등재부 면제가 조용히 늘지 않는다 — 늘면 「읽는 쪽 0」이 그만큼 쉬워진다', () => {
  assert.deepEqual([...REGISTRY_FILES].sort(),
    ['tools/absence-claims.mjs', 'tools/axis-readers.mjs'],
    '면제가 바뀌었다 — 늘렸다면 사유를 `REGISTRY_FILES` 주석에 적고 이 수를 갱신해라');
  // ★면제 파일이 **실재**하는지도 본다(경로가 밀리면 면제가 아무것도 안 뺀다 = 조용한 무효화).
  for (const f of REGISTRY_FILES) {
    assert.ok(existsSync(join(ROOT, f)), `면제 대상이 없다: ${f}`);
  }
});
