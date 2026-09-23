/**
 * 0295 조건 ① 잠금 — ★**뒤 발주가 앞 발주를 대체한다**(`0295 §1`).
 *
 * ★★**상수 ⑩ — 잠그는 것 밖의 글자와 댄다.** 잠그는 것은 **디스크 팩**이다 ⇒ 대조 글자는
 *   **판정 파일 `0295` 의 표**에서 온다. 그리고 그 표를 ⛔**생성기의 파서로 읽지 않는다** —
 *   이 시험은 **제 눈(정규식 한 줄)** 으로 같은 줄을 읽는다. 파서가 틀리면 둘이 같이 틀릴 테니까.
 *
 * ⚠️**안 보는 것**: 문장이 **좋은가**(감독 자리) · 화면 배선(13장) · `vi` ·
 *   발주가 **적어야 했는데 안 적은** 정정(적힌 것만 잰다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPatched as build0242 } from './0242-pack-patch.mjs';
import { buildAmended, amendRows, amendTables, applyAmend, AMEND_ORDERS, DIR } from './0295-pack-amend.mjs';
import { orderPath, stepKeys } from './0238-order-copy.mjs';
import { material } from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';

const PACK_KEY = 'step.q_pend-q_crystal-q_almanac.1';

/** ★**제 눈으로 읽는다** — 판정 `0295 §1` 표의 43행 세 번째 칸. ⛔생성기 파서 수입 0. */
function glyphFromOrderFile() {
  const md = readFileSync(orderPath('0295'), 'utf8');
  /* ⛔「하나다」를 **절대수로 잠그지 않는다**(`count-locks` L4) — 구조로 말한다.
     ★이쪽이 더 정확하기도 하다: 「1 이다」가 아니라 **「하나뿐이다」**가 조건이다. */
  const [only, ...extra] = md.split('\n')
    .map((line) => /^\|\s*43\s*\|\s*`\{q_pend\}`\s*\|\s*(\S.*?)\s*\|\s*$/.exec(line))
    .filter(Boolean);
  assert.ok(only && !extra.length, '판정 0295 에서 「43 · {q_pend}」 행을 하나로 못 찾았다');
  return only[1];
}

const diskStep = () => JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));

test('A1 — 대체 행이 정확히 1 이다(`0295 §1` 잠금)', () => {
  assert.equal(amendRows().length, 1);
  assert.equal(buildAmended().amended.length, 1);
});

test('A2 — ★상수 ⑩: 디스크 팩의 `{q_pend}` == 판정 파일의 표 글자(따로 읽어 대조)', () => {
  const want = glyphFromOrderFile();
  assert.equal(diskStep()[PACK_KEY], want);
  /* ★대조군 — 옛 글자는 **더 이상 어디에도 없다**(덮였다는 것을 값으로 낸다). */
  assert.notEqual(want, build0242().step[stepKeys()[42]]);
});

test('A3 — ★옛 글자가 팩에서 사라졌다 · 09장 ⛔YES/NO 금칙과 맞는다', () => {
  const v = diskStep()[PACK_KEY];
  for (const banned of ['예 아니오', '예/아니오', 'YES', 'NO', '?']) {
    assert.ok(!v.includes(banned), `팩 글자에 ⛔「${banned}」 가 남아 있다 — 「${v}」`);
  }
});

test('A4 — ★열쇠는 번호 **와** 슬롯 둘 다다(뮤테이션: 슬롯만 틀리면 던진다)', () => {
  const table = material(400, CHAPTER09_BEFORE_0253).table;
  /* 번호는 맞고 슬롯만 다른 행 — 「번호만 보는」 생성기는 **조용히 다른 행을 덮는다**. */
  const wrong = [{ n: 43, slot: '{signal}', text: '어떤 글자', line: 0, order: 'TEST' }];
  assert.throws(() => applyAmend({}, wrong, stepKeys()), /팩에 없는 키|번호/);
  const bad = table.map((r, i) => (i === 42 ? { ...r, slot: '{signal}' } : r));
  assert.throws(() => amendRows(AMEND_ORDERS, bad), /번호와 슬롯이 안 맞는다/);
  /* 대조군 — 안 건드린 재료표로는 **선다**(이 시험이 늘 던지는 게 아니라는 증거). */
  assert.equal(amendRows(AMEND_ORDERS, table).length, 1);
});

test('A5 — ⛔조용한 덮기 0: 글자가 이미 같으면 · 빈 자리면 **던진다**', () => {
  const keys = stepKeys();
  const rows = amendRows();
  assert.throws(() => applyAmend({ [keys[42]]: rows[0].text }, rows, keys), /덮을 것이 없다/);
  assert.throws(() => applyAmend({ [keys[42]]: '' }, rows, keys), /빈 자리/);
});

test('A6 — ★그 밖은 한 글자도 안 움직였다(앞 층과 키 대 키로 댄다)', () => {
  const before = build0242().step;
  const after = buildAmended().step;
  assert.equal(Object.keys(after).length, Object.keys(before).length);
  const moved = Object.keys(after).filter((k) => after[k] !== before[k]);
  assert.deepEqual(moved, [stepKeys()[42]]);
});

test('A7 — 정정 표를 **표 머리로** 집는다(절 제목을 안 믿는다)', () => {
  const md = readFileSync(orderPath('0295'), 'utf8');
  const [only, ...extra] = amendTables(md).flatMap((t) => t.rows);
  assert.ok(only && !extra.length, '정정 표 행이 하나가 아니다');
  /* 머리가 다른 표는 **안 집힌다** — `0238` 의 문구 표(`# · 갈래 · 문장`)를 먹으면 안 된다. */
  assert.equal(amendTables(readFileSync(orderPath('0238'), 'utf8')).length, 0);
});
