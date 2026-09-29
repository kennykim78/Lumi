/**
 * 발주 §2 문구 66 ↔ 새 팩 잠금 (`0216`).
 *
 * ★여기서 재는 것: **옮기다 틀리지 않았나**(바이트) · 키가 08·09장 선언과 맞나 · 08장 §9 금지를
 *   실제 문장이 지키나 · 결정론. ⛔**개수 단언 0**(목록·집합·항등으로만 — 네 번째 회차 규율).
 * ★안 보는 것: 문장이 **좋은가**(감독 자리) · vi(없다) · 오탈자(보이면 값으로 묻는다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
import { orderCopy, ORDER } from './0216-order-copy.mjs';
import { superseded } from './0220-order-copy.mjs';
import { superseded as superseded0222 } from './0222-order-copy.mjs';
import { copy as order0236 } from './0236-order-copy.mjs';
import { buildSkeleton, DIR } from './0216-pack-skeleton.mjs';
import { keyAmendedKeys } from './0295-pack-amend.mjs';

const disk = (name) => JSON.parse(readFileSync(join(DIR, name), 'utf8'));

/* ★★**뒤 회차가 덮어쓴 자리는 이 자의 소유가 아니다** (`0220` §1·§2).
 *   `0220` 이 `{r_judgment}` 둘을 **덮어쓰고** `{r_relation}` 셋을 **지웠다**.
 *   ⇒ S1 은 `0216` 이 **아직 소유한 자리**만 견준다 — 덮어쓴 자리는 `0220-copy.test` 의 `C1` 이 든다.
 *   ⛔목록을 여기 손으로 적지 않는다(사본이 썩는다 · `VERDICTS` 사고) — 각 회차 자에서 **받아 온다**.
 *   ★`0222` 가 넷을 더 가져갔다(마크다운 떼기 — `r_judgment.eokbu` · `r_precision.3·4·5`).
 *   ⇒ 회차가 늘 때마다 **여기에 한 줄씩 잇는다**(목록이 아니라 **출처**를 잇는 것이다). */
const SUPERSEDED = new Set([
  ...superseded().overwritten, ...superseded().removed,
  ...superseded0222(disk('report.json')),
]);

/* ★★**`0236` 이 타로 `core` **20** 을 가져갔다**(축 A = 명사구 종결 · 발주 `0236` §2).
 *   ⇒ 그 스무 자리는 이 자의 소유가 **아니다** — `0236-seat.test` 의 `S3` 가 든다.
 *   ⛔목록을 손으로 적지 않는다 — `0236-order-copy` 에서 **받아 온다**(사본이 썩지 않게). */
const TAKEN_0236 = new Set(order0236().byKey.keys());

/* ★★**키 표가 또 한 무더기를 가져갔다**(2026-09-26 · `0303 §3` 쉬운 말 교체) —
 *   앞 회차(`0301`)의 키 표는 `step.json` 안에서만 놀았는데 `0303` 이 **리포트·타로·보드**로 나갔다.
 *   ⇒ 이 자가 옮긴 문장 가운데 그 키들은 **소유가 넘어갔다** — 「그대로 있다」가 아니라
 *     ★**「바뀌었다」**를 든다(⛔지우지 않고 **통을 하나 더** 판다 · 등재는 **발주 파싱**에서 온다). */
const TAKEN_KEYTABLE = keyAmendedKeys();

test('S1 — every sentence in the pack is byte-identical to the order (nothing was retyped)', () => {
  const c = orderCopy();
  const tarot = disk('tarot.json');
  const report = disk('report.json');
  let takenTable = 0;
  for (const [k, v] of c.tarot) {
    if (TAKEN_0236.has(k)) { assert.notEqual(tarot[k], v, `${k} 는 \`0236\` 이 가져간 자리인데 옛 문장 그대로다`); continue; }
    if (TAKEN_KEYTABLE.has(k)) {
      assert.notEqual(tarot[k], v, `${k} 는 키 표가 가져간 자리인데 옛 문장 그대로다`);
      takenTable += 1;
      continue;
    }
    assert.equal(tarot[k], v, `§2-a ${k} 가 발주와 다르다`);
  }
  /* ★★`display.head` 도 키 표가 가져간다(2026-09-29 · `0319 §4-2` `tarot.lovers.display.head` — 머리 칸 첫 소유 이동).
     ⇒ 위 `c.tarot` 과 같은 통으로 든다(「바뀌었다」 · 센다). 글자 값은 새 소유자 `0295-amend` A18 이 문다. */
  for (const [k, v] of c.heads) {
    if (TAKEN_KEYTABLE.has(k)) {
      assert.notEqual(tarot[k], v.text, `${k} 는 키 표가 가져간 자리인데 옛 문장 그대로다`);
      takenTable += 1;
      continue;
    }
    assert.equal(tarot[k], v.text, `§2-b ${k} 가 발주와 다르다`);
  }
  /* ★면제가 **공허하지 않다** — 가져간 자리가 이 팩에 실제로 있어야 한다(위 39줄과 같은 규율). */
  assert.ok([...c.tarot.keys()].some((k) => TAKEN_0236.has(k)), '`0236` 면제 목록이 이 팩과 안 맞물린다');
  // ★뒤 회차가 가져간 자리가 **실제로 있다**(0 이면 이 면제가 공허하고, 그건 그것대로 신호다)
  assert.ok([...c.report.keys()].some((k) => SUPERSEDED.has(k)), '면제 목록이 이 팩과 안 맞물린다');
  /* ★**지운 자리**는 없어야 하고 **덮어쓴 자리**는 있어야 한다 — 접두로 어림하지 않고 **집합으로** 가른다.
   *   (첫 판은 `k.startsWith('report.r_judgment.')` 로 어림했다가, `0222` 가 `r_precision` 셋을
   *   덮어쓰자 「덮어썼는데 없어야 한다」로 뒤집혔다.) */
  const REMOVED = new Set(superseded().removed);
  for (const [k, v] of c.report) {
    if (REMOVED.has(k)) { assert.equal(k in report, false, `${k} 는 지운 자리인데 아직 있다`); continue; }
    if (SUPERSEDED.has(k)) { assert.equal(k in report, true, `${k} 는 덮어쓴 자리인데 사라졌다`); continue; }
    if (TAKEN_KEYTABLE.has(k)) {
      assert.notEqual(report[k], v, `${k} 는 키 표가 가져간 자리인데 옛 문장 그대로다`);
      takenTable += 1;
      continue;
    }
    assert.equal(report[k], v, `§2-d ${k} 가 발주와 다르다`);
  }
  /* ★통이 **공허하지 않다** — 키 표가 이 팩에서 실제로 가져간 자리가 있어야 한다(상수 ⑨). */
  assert.ok(takenTable > 0, '★키 표가 가져갔다고 센 자리가 0 — 이 통이 공허하다');
  // 그리고 그 문장들이 **발주 파일 안에 그대로** 있다(파서가 지어내지 않았다)
  const md = readFileSync(ORDER, 'utf8');
  for (const v of [...c.tarot.values(), ...[...c.heads.values()].map((x) => x.text), ...c.report.values()]) {
    assert.ok(md.includes(v), `발주 원문에 없는 문장이 팩에 있다: ${v.slice(0, 30)}`);
  }
});

test('S1b — the superseded seats are gone or rewritten (nothing silently kept the old text)', () => {
  const c = orderCopy();
  const report = disk('report.json');
  for (const k of superseded().removed) assert.equal(k in report, false, `${k} 가 아직 팩에 있다`);
  for (const k of superseded().overwritten) {
    assert.ok(k in report, `${k} 가 사라졌다 — 덮어쓰기지 삭제가 아니다`);
    assert.notEqual(report[k], c.report.get(k), `${k} 가 아직 \`0216\` 원문이다 — 덮어쓰기가 안 돌았다`);
  }
});

test('S2 — the repaired eight are exactly the ⓒ set, and the old text is gone', () => {
  const tarot = disk('tarot.json');
  const cKeys = CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`).sort();
  const c = orderCopy();
  assert.deepEqual([...c.tarot.keys()].sort(), cKeys, '§2-a 가 고친 키가 ⓒ 집합과 다르다');
  // 옛 원문의 「날」 구절이 남아 있으면 수리가 안 된 것이다
  const old = JSON.parse(readFileSync(join(DIR, '..', 'tarot.json'), 'utf8')).cards;
  for (const [id, axis] of CONFIRMED_C) {
    const key = `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`;
    assert.notEqual(tarot[key], old[id][axis], `${key} 가 아직 옛 원문이다`);
  }
});

test('S3 — display keys are one per card, and carry no day-defining words (08 ch. §9)', () => {
  const tarot = disk('tarot.json');
  assert.deepEqual(MAJOR_IDS.map((id) => `tarot.${id}.display.head`).filter((k) => k in tarot).sort(),
    MAJOR_IDS.map((id) => `tarot.${id}.display.head`).sort(), 'display.head 가 카드마다 하나가 아니다');
  assert.deepEqual(MAJOR_IDS.map((id) => `tarot.${id}.display.name`).filter((k) => k in tarot).sort(),
    MAJOR_IDS.map((id) => `tarot.${id}.display.name`).sort(), 'display.name 이 카드마다 하나가 아니다');
  /* ★08장 §1·§9 — `display.head` 에 **날을 규정하는 말**을 넣지 않는다.
   *   `날` 은 앞이 한글이면 낱말 속이다(`벗어날` · `0215 §6-①` 규율) — 경계를 먼저 정한다. */
  const dayWord = /(?<![가-힣])날|하루|오늘/;
  for (const id of MAJOR_IDS) {
    const head = tarot[`tarot.${id}.display.head`];
    if (head === '') continue;
    assert.equal(dayWord.test(head), false, `display.head(${id}) 에 날을 규정하는 말이 있다: ${head}`);
  }
  // 그리고 그 잣대가 실제로 문다 — 옛 리추얼 `name` 은 22/22 가 걸려야 한다
  const ritual = JSON.parse(readFileSync(join(DIR, '..', 'ritual.json'), 'utf8')).cards;
  assert.deepEqual(ritual.filter((c) => !dayWord.test(c.name)).map((c) => c.id), [],
    '옛 리추얼 name 이 이 잣대에 안 걸리면 잣대가 죽은 것이다');
});

test('S4 — the repaired tarot eight also drop the day words', () => {
  const tarot = disk('tarot.json');
  const dayWord = /(?<![가-힣])날|하루|오늘/;
  for (const [id, axis] of CONFIRMED_C) {
    const key = `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`;
    assert.equal(dayWord.test(tarot[key]), false, `${key} 에 날을 규정하는 말이 남았다: ${tarot[key]}`);
  }
});

test('S5 — report keys follow 09 ch. §2-d slots, named where the order names them', () => {
  const report = disk('report.json');
  const slots = [...new Set(Object.keys(report).map((k) => k.split('.')[1]))].sort();
  assert.deepEqual(slots, [
    'r_calendar', 'r_final', 'r_flow', 'r_head', 'r_input', 'r_judgment',
    'r_natal', 'r_pin', 'r_precision', 'r_relation', 'r_tarot', 'r_today',
  ]);
  // 발주가 백틱으로 이름을 준 자리는 그 이름을 쓴다
  for (const n of ['eokbu', 'johu', 'jeonwang-strong', 'jeonwang-weak', 'uncertain']) {
    assert.ok(`report.r_judgment.${n}` in report, `r_judgment.${n} 이 없다`);
  }
  for (const n of ['align', 'cross', 'open']) assert.ok(`report.r_final.${n}` in report);
  // `{r_today}` 는 엔진 밴드 id(발주가 지정한 예외)
  for (const n of ['good', 'smooth', 'neutral', 'caution', 'hard']) assert.ok(`report.r_today.${n}` in report);
});

test('S6 — deterministic, and what is on disk is what the generator makes', { skip: !existsSync(DIR) && '뼈대 미생성' }, () => {
  const a = buildSkeleton('copy').files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSkeleton('copy').files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b);
  /* ★**디스크의 주인은 이제 `0226` 이다**(`0226` 조건 2-a: 타로 뜻 키 176 → 자리 106).
   *   ⛔여기서 「디스크 == 0216 산출」을 견주면 뒤 회차가 키 공간을 줄일 때마다 이 줄이 빨개진다.
   *   ⇒ 이 자는 **자기 것**만 든다: ★**0216 이 옮긴 문장은 디스크에 그대로 있다**(바이트 동일).
   *     「디스크 == 생성물」 전체는 **지금 소유자**의 시험(`0226-pack.test P7`)이 든다. */
  const mine = JSON.parse(buildSkeleton('full').files.find((f) => f.path === 'tarot.json').body);
  const onDisk = JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8'));
  const filled = Object.keys(mine).filter((k) => mine[k] !== '');
  assert.ok(filled.length > 0, '0216 이 넣은 문장이 0 — 이 단언이 공허하다');
  /* ★**소유권이 또 한 조각 옮겨갔다**(`0236` 조건 1 · 타로 `core` 20).
   *   그 스무 자리는 이제 `0236-pack-seat` 의 것이다 ⇒ 여기서는 **바뀌었는지**만 든다
   *   (⛔「그대로 있다」를 요구하면 뒤 회차가 문장을 고칠 때마다 이 줄이 빨개진다). */
  /* ★★**통이 셋이 됐다**(2026-09-26 · `0303 §3`) — 키 표가 타로 `love`·`core` 열넷을 갈았다.
     ⛔지우지 않고 **한 통 더** 판다 · 통마다 **따로 문다**(상수 ⑨ · 합만 닫으면 뒤바뀌어도 초록이다). */
  const kept = filled.filter((k) => !TAKEN_0236.has(k) && !TAKEN_KEYTABLE.has(k));
  const taken = filled.filter((k) => TAKEN_0236.has(k));
  const takenTable = filled.filter((k) => !TAKEN_0236.has(k) && TAKEN_KEYTABLE.has(k));
  assert.ok(kept.length > 0, '0216 이 아직 가진 문장이 0 — 이 단언이 공허하다');
  assert.ok(taken.length > 0, '`0236` 이 가져간 자리가 이 팩에 0 — 면제가 공허하다');
  assert.ok(takenTable.length > 0, '★키 표가 가져간 자리가 이 팩에 0 — 이 통이 공허하다');
  assert.equal(kept.length + taken.length + takenTable.length, filled.length, '★세 통의 합이 채운 자리와 다르다');
  for (const k of takenTable) {
    assert.notEqual(onDisk[k], mine[k], `★키 표가 가져간 자리인데 옛 문장 그대로다: ${k}`);
  }
  for (const k of kept) {
    assert.equal(onDisk[k], mine[k], `★0216 이 옮긴 문장이 디스크에서 사라지거나 바뀌었다: ${k}`);
  }
  for (const k of taken) {
    assert.notEqual(onDisk[k], mine[k], `★\`0236\` 이 가져간 자리인데 옛 문장 그대로다: ${k}`);
  }
});

test('S7 — the copy stage never writes what the migration stage owns', () => {
  const copy = Object.fromEntries(buildSkeleton('copy').files.filter((f) => f.path === 'tarot.json')
    .map((f) => [f.path, JSON.parse(f.body)]))['tarot.json'];
  const full = Object.fromEntries(buildSkeleton('full').files.filter((f) => f.path === 'tarot.json')
    .map((f) => [f.path, JSON.parse(f.body)]))['tarot.json'];
  const cKeys = new Set(CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`));
  for (const k of Object.keys(copy)) {
    if (copy[k] === '') continue;
    assert.equal(full[k], copy[k], `${k} 가 걸음 사이에 바뀌었다 — 두 번 쓰고 있다`);
  }
  // 이식 걸음에서만 차는 자리가 실제로 있다(없으면 두 걸음이 같은 것이다)
  const added = Object.keys(full).filter((k) => copy[k] === '' && full[k] !== '');
  assert.ok(added.length > 0, '이식 걸음이 아무것도 안 채운다');
  for (const k of added) assert.match(k, /\.(up|rev)\.core$|\.display\.name$/, `이식이 엉뚱한 자리를 채운다: ${k}`);
});
