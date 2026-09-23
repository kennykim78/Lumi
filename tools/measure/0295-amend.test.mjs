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

/**
 * ★**제 눈으로 읽는다** — 그 판정 §1 표의 43행 세 번째 칸. ⛔생성기 파서 수입 0.
 * ★★**어느 발주인가는 사슬의 끝**이다(2026-09-23 · `0297`) — ⛔`'0295'` 를 글자로 박아 두면
 *   다음 정정이 와도 **옛 발주를 계속 읽어** 잠금이 조용히 거짓이 된다.
 */
function glyphFromOrderFile(seq = AMEND_ORDERS[AMEND_ORDERS.length - 1]) {
  const md = readFileSync(orderPath(seq), 'utf8');
  /* ⛔「하나다」를 **절대수로 잠그지 않는다**(`count-locks` L4) — 구조로 말한다.
     ★이쪽이 더 정확하기도 하다: 「1 이다」가 아니라 **「하나뿐이다」**가 조건이다. */
  const [only, ...extra] = md.split('\n')
    .map((line) => /^\|\s*43\s*\|\s*`\{q_pend\}`\s*\|\s*(\S.*?)\s*\|\s*$/.exec(line))
    .filter(Boolean);
  assert.ok(only && !extra.length, `판정 ${seq} 에서 「43 · {q_pend}」 행을 하나로 못 찾았다`);
  return only[1];
}

const diskStep = () => JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));

test('A1 — ★**바뀐 자리는 하나 · 사슬은 발주 수만큼**(`0295 §1` · `0297 §1`)', () => {
  const r = buildAmended();
  /* ★자리는 **하나뿐**이다 — 「1 이다」가 아니라 구조로 말한다. */
  const [onlyKey, ...extraKeys] = [...new Set(r.amended.map((a) => a.key))];
  assert.ok(onlyKey === PACK_KEY && !extraKeys.length, '★바뀐 자리가 하나가 아니다');
  assert.equal(r.places, 1);
  /* ★★사슬은 **가운데를 안 건너뛴다** — 발주마다 한 줄씩이고 차례가 `AMEND_ORDERS` 다. */
  assert.deepEqual(r.amended.map((a) => a.order), [...AMEND_ORDERS]);
  assert.deepEqual(amendRows().map((a) => a.order), [...AMEND_ORDERS]);
  /* ★그리고 **이어져 있다** — 앞 줄의 `to` 가 뒷 줄의 `from` 이다(끊기면 덮인 사실이 사라진다). */
  for (let i = 1; i < r.amended.length; i += 1) {
    assert.equal(r.amended[i].from, r.amended[i - 1].to, `★사슬이 끊겼다 — ${r.amended[i].order}`);
  }
});

test('A2 — ★상수 ⑩: 디스크 팩의 `{q_pend}` == **사슬 끝** 판정 파일의 표 글자(따로 읽어 대조)', () => {
  const want = glyphFromOrderFile();
  assert.equal(diskStep()[PACK_KEY], want);
  /* ★대조군 — 옛 글자는 **더 이상 어디에도 없다**(덮였다는 것을 값으로 낸다). */
  assert.notEqual(want, build0242().step[stepKeys()[42]]);
  /* ★★사슬 가운데 발주의 글자도 **지금 값이 아니다** — 뒤가 이겼다는 것을 값으로 낸다. */
  for (const seq of AMEND_ORDERS.slice(0, -1)) {
    assert.notEqual(diskStep()[PACK_KEY], glyphFromOrderFile(seq), `★${seq} 글자가 아직 팩에 있다`);
  }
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
  /* 대조군 — 안 건드린 재료표로는 **선다**(이 시험이 늘 던지는 게 아니라는 증거).
     ⛔수를 박지 않는다 — 사슬은 발주가 늘면 는다(`0297` 에서 실제로 늘었다). */
  assert.deepEqual(amendRows(AMEND_ORDERS, table).map((a) => a.order), [...AMEND_ORDERS]);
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
