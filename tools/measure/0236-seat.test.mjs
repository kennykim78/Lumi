/**
 * `0236` 조건 1 의 잠금 — ★**20 이 제대로 앉았나**(⛔절대수는 발주·팩에서 끌어온다).
 *
 * ★이 회차는 **값이 있는 자리를 덮어쓴다** — `0230` 의 「값 있으면 던진다」와 **다른 자리**다.
 *   그래서 잠금이 드는 것은 「빈 자리였나」가 아니라 ★**딱 20 만 움직였나**이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { copy, copyTables, headingCounts, setCheck, namingCensus, orderPath } from './0236-order-copy.mjs';
import { buildSeated, seatCore, DIR } from './0236-pack-seat.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { rows as coreRows } from './0234-core-voice.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
/* ★키 표가 가져간 자리 · 생성물↔디스크 대조 — ⛔목록을 손으로 적지 않는다(`0303 §3`). */
import { keyAmendedKeys, diskHandoff } from './0295-pack-amend.mjs';

const TAKEN_KEYTABLE = keyAmendedKeys();

const ORDER = copy();
const SEAT = buildSeated();
const tarot = () => JSON.parse(SEAT.files.find((f) => f.path === 'tarot.json').body);

test('S1 ★절 제목의 수와 **표를 센 수**가 둘 다 같다(⛔하나만 세지 않는다)', () => {
  const tables = copyTables();
  const heads = headingCounts();
  assert.equal(tables.length, 2);
  assert.equal(heads.length, tables.length, '절 제목과 표의 수가 다르다');
  heads.forEach((h, i) => assert.equal(tables[i].rows.length, h.said,
    `★${h.section} — 절 제목 ${h.said} ≠ 표 ${tables[i].rows.length}`));
  assert.equal(ORDER.rows.length, heads.reduce((n, h) => n + h.said, 0));
});

test('S2 ★키 20 이 **고치기 전** `core` 44 의 A 와 집합으로 같다(⛔수로 말고 집합)', () => {
  /* ⚠️★**사후에는 물을 수 없는 물음이다** — 앉히고 나면 A 가 0 이라 집합이 빈다.
   *   ⇒ **고치기 전 팩**(`SEAT.before`)에 같은 자를 댄다. 첫 판이 디스크를 봐서 빨개졌고, 그 사실이 값이다. */
  const s = setCheck(ORDER.byKey, coreRows(SEAT.before));
  assert.deepEqual(s.onlyOrder, [], '발주에만 있는 키');
  assert.deepEqual(s.onlyAxis, [], '축에만 있는 키');
  assert.equal(s.got.size, ORDER.rows.length);
});

test('S3 ★**딱 20 만 움직였다** — 더한 것 0 · 지운 것 0 · 발주 밖 0', () => {
  const before = SEAT.before;
  const after = tarot();
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), '키가 늘거나 줄었다');
  const moved = Object.keys(after).filter((k) => after[k] !== before[k]);
  assert.equal(moved.length, ORDER.rows.length, `움직인 자리가 ${ORDER.rows.length} 이 아니다`);
  assert.deepEqual(moved.sort(), [...ORDER.byKey.keys()].sort(), '발주 밖의 자리가 움직였다');
  for (const [k, v] of ORDER.byKey) assert.equal(after[k], v, `발주 문장과 다르다 — ${k}`);
});

test('S4 ★타로 뜻 자리가 **전부 값**이고 항등이 불변이다', () => {
  const after = tarot();
  const live = liveMeaningKeys();
  assert.deepEqual(live.filter((k) => after[k] === ''), [], '뜻 자리에 빈 것이 생겼다');
  assert.equal(SEAT.filled + (SEAT.keys - SEAT.filled), SEAT.keys, '항등이 안 닫힌다');
  // ★값이 든 자리 수는 **안 움직여야** 한다(바꾸는 일이지 더하는 일이 아니다).
  const filledBefore = Object.values(SEAT.before).filter((v) => v !== '').length;
  const filledAfter = Object.values(after).filter((v) => v !== '').length;
  assert.equal(filledAfter, filledBefore, '값이 든 자리 수가 움직였다');
});

test('S5 ★팩 값에 **마크다운 서식 0**(팩 값은 화면에 그대로 나간다)', () => {
  assert.deepEqual(markupIn(tarot()), [], '팩 값에 서식이 들어갔다');
});

test('S6 ★20 안에 **같은 문장 0**', () => {
  const texts = [...ORDER.byKey.values()];
  const dup = texts.filter((t, i) => texts.indexOf(t) !== i);
  assert.deepEqual([...new Set(dup)], [], '20 안에 같은 문장이 있다');
});

test('S7 ★★**62 와 겹치는 문장 0** — 같은 카드의 다른 축까지 본다(1 이상이면 감독이 놓친 것)', () => {
  const after = tarot();
  const mine = new Map([...ORDER.byKey].map(([k, v]) => [v, k]));
  const clash = [];
  for (const [k, v] of Object.entries(after)) {
    if (ORDER.byKey.has(k) || v === '') continue;
    if (mine.has(v)) clash.push(`${mine.get(v)} ↔ ${k}`);
  }
  assert.deepEqual(clash, [], '★새 문장이 팩의 다른 자리와 글자 그대로 같다');
  // ★같은 카드 안에서도 따로 본다(축이 달라도 같은 카드면 한 화면에 같이 설 수 있다).
  const perCard = [];
  for (const [key, text] of ORDER.byKey) {
    const id = key.split('.')[1];
    for (const [k, v] of Object.entries(after)) {
      if (k === key || !k.startsWith(`tarot.${id}.`) || v === '') continue;
      if (v === text) perCard.push(`${key} ↔ ${k}`);
    }
  }
  assert.deepEqual(perCard, [], '★같은 카드의 다른 축과 문장이 같다');
});

/* ★★**소유권이 한 회차 만에 또 넘어갔다**(`0236` → **`0238`** · 걸음 115).
 *   ⛔지우지 않고 좁힌다 — 「`0236` 이 앉힌 **타로 20** 은 디스크에 그대로다」가 이 자의 몫이고,
 *   「디스크 == 생성물」 **전체**는 지금 소유자(`0238-seat T10`)가 든다. */
test('S8 ★★`0236` 이 앉힌 20 은 디스크에 그대로다 · 결정론 (소유권은 `0238` 로 넘어갔다)', () => {
  const a = buildSeated().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSeated().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  /* ★★**파일째를 놓았다**(2026-09-26 · `0303 §3`) — 키 표가 `step.json` 밖(리포트 · 타로)으로 나갔다.
     ⇒ **키마다** 대고 넘긴 것·든 것을 따로 센다(⛔통째 바이트는 소유권 이동을 결함으로 읽는다). */
  const h = diskHandoff(SEAT.files, { dir: DIR, skip: ['step.json', 'README.md'] });   // ★`0238` 소유
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다');
  assert.deepEqual(h.diff, [], '디스크가 생성물과 다르다');
  assert.ok(h.held.length > 0, '★아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  const onDisk = JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8'));
  /* ★앉힌 20 도 같은 잣대로 가른다 — 키 표가 가져간 자리는 **바뀌었는지**만 든다. */
  let held = 0;
  let handedTable = 0;
  for (const [k, v] of ORDER.byKey) {
    if (TAKEN_KEYTABLE.has(k)) {
      assert.notEqual(onDisk[k], v, `★키 표가 가져간 자리인데 옛 글자 그대로다 — ${k}`);
      handedTable += 1;
      continue;
    }
    assert.equal(onDisk[k], v, `0236 이 앉힌 문장이 디스크에서 바뀌었다: ${k}`);
    held += 1;
  }
  /* ★★**통째로 넘어갔다**(2026-09-29 · `0317 §4-3`) — 키 표가 `core` 스물 중 남은 자리까지 다 갈았다(든 자리 0).
     ⇒ 「든 자리 > 0」 단언은 이제 거짓이라 내린다 — 이 잠금이 드는 것은 **넘긴 자리가 전부 옛 글자가 아니다**(위 루프)와
     **두 통의 합 = 20**(아래)뿐이다. 글자 값은 새 소유자 `0295-amend` A14·A16(표 == 디스크)이 문다. */
  assert.equal(held, 0, `★\`0236\` 이 든 자리가 다시 생겼다(${held}) — 키 표가 되돌렸나`);
  assert.ok(handedTable > 0, '★키 표에 넘긴 `core` 자리가 0 — 그 통이 공허하다');
  assert.equal(held + handedTable, ORDER.byKey.size, '★두 통의 합이 앉힌 20 과 다르다');
});

test('S9 ★**모르면 던진다** — 없는 키 · 빈 자리 · `core` 밖은 앉히지 않는다', () => {
  const base = { 'tarot.fool.up.core': '옛 문장.' };
  assert.throws(() => seatCore({ ...base }, { byKey: new Map([['tarot.없는카드.up.core', 'x']]) }), /팩에 없는 키/);
  assert.throws(() => seatCore({ 'tarot.fool.up.love': '옛' }, { byKey: new Map([['tarot.fool.up.love', 'x']]) }), /`core` 가 아닌 자리/);
  assert.throws(() => seatCore({ 'tarot.fool.up.core': '' }, { byKey: new Map([['tarot.fool.up.core', 'x']]) }), /빈 자리/);
  // 양성 — 값이 있는 `core` 자리는 **바뀐다**(이 회차는 덮어쓰기가 맞다).
  const ok = { ...base };
  const r = seatCore(ok, { byKey: new Map([['tarot.fool.up.core', '새 문장.']]) });
  assert.equal(r.moved.length, 1);
  assert.equal(ok['tarot.fool.up.core'], '새 문장.');
});

/* ★★**이 잠금의 뜻이 `0238` 에서 뒤집혔다** — ⛔지우지 않고 **뜻을 뒤집는다**
 *   (`0233` 이 `E2`·`E4`·`X4` 에 한 그대로 · 지우면 **「한때 규약 밖이었다」는 사실**이 사라진다).
 *   `0236` 때: 규약 밖 **1**(그 발주 자신) ⇒ 세 자가 그 파일을 통째로 건너뛰었다.
 *   `0238` 조건 1-a 가 `git mv` 로 고쳤다 ⇒ 이제 참인 것은 ★**규약 밖 0** 이다. */
test('S10 ★★규약 밖 파일이 **0** 이다(`0236` 때는 1 이었고 `0238` 이 고쳤다)', () => {
  const n = namingCensus();
  assert.deepEqual(n.off, [], '★규약 밖 회차 파일이 다시 생겼다 — 세 자가 그 파일을 못 본다');
  assert.equal(n.all, n.strict, '분모와 규약대로가 안 맞는다');
  assert.ok(n.all > 200, `회차 꼴 파일이 ${n.all} 뿐이다 — 이 확인이 공허하다`);
  // ★그리고 **좁은 규칙으로도** 그 발주를 찾을 수 있어야 한다(이름이 고쳐졌다는 증거).
  assert.ok(orderPath('0236').includes('0236-order-'), '★이름이 아직 규약 밖이다');
});
