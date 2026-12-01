/**
 * `0242` 조건 1 의 잠금 — ★**갈아 끼우기는 「채우기」와 다른 일이다**.
 *
 * `0238`·`0240` 은 **빈 자리**를 채웠고 여기는 **값이 있는 자리**를 바꾼다.
 *   ⇒ 이 잠금이 드는 것은 「빈 자리에만 들어갔나」가 아니라
 *   ★**「옛 글자가 발주가 적은 것과 같았나 · 그 밖은 바이트 동일인가」**이다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { patchRows, patchStep, plain, buildPatched, duplicatePairs, DIR } from './0242-pack-patch.mjs';
import { measure as posMeasure, POSITION_NOTE } from './0242-position-note.mjs';
import { stepKeys } from './0238-order-copy.mjs';
import { keyMoves } from './0253-pack-seat.mjs';
import { keyAmendRows, diskHandoff } from './0295-pack-amend.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';

const ROWS = patchRows();
const PATCH = buildPatched();
const stepOf = () => JSON.parse(PATCH.files.find((f) => f.path === 'step.json').body);

test('P1 ★발주 §2 를 파싱한다 — 셋 · 옛≠새 · 번호 중복 0', () => {
  assert.equal(ROWS.length, 3, `갈아 끼울 행이 3 이 아니다 — ${ROWS.length}`);
  for (const r of ROWS) {
    assert.ok(r.from && r.to && r.from !== r.to, `옛/새가 비었거나 같다 — #${r.n}`);
    assert.ok(r.slot.includes('{'), `슬롯 이름이 안 보인다 — #${r.n} ${r.slot}`);
    /* ⚠️「〃」도 사유다(윗줄과 같다) — 첫 판이 길이로 물었다가 `#63` 에서 빨개졌다.
     *   ★**빈 칸**만 막는다. 그리고 **적어도 하나는 진짜 문장**이어야 등재가 공허하지 않다. */
    assert.ok(r.why.length > 0, `왜 칸이 비었다 — #${r.n}`);
  }
  assert.deepEqual(ROWS.map((r) => r.n).sort((a, b) => a - b), [22, 62, 63]);
  assert.ok(ROWS.filter((r) => r.why.length > 5).length >= 2, '★사유가 전부 「〃」다 — 그러면 왜 칸이 공허하다');
});

test('P2 ★★표 서식만 벗긴다 — 가운데 글자는 안 건드리고, **남으면 던진다**', () => {
  // 양성 — 감독이 쓴 꼴.
  assert.equal(plain('★**그 사람이 나에게**'), '그 사람이 나에게');
  assert.equal(plain('**내가 그 사람에게**'), '내가 그 사람에게');
  // 음성 — 서식이 없으면 그대로.
  assert.equal(plain('알고 나면 무엇을 해 보고 싶어요?'), '알고 나면 무엇을 해 보고 싶어요?');
  // ★모르면 터진다 — 부분 강조는 **벗기지 않고 던진다**(가운데를 손대야 하므로).
  assert.throws(() => plain('앞 **가운데** 뒤'), /서식이 남았다/);
  assert.throws(() => plain('`코드`'), /서식이 남았다/);
  // ★그리고 팩에 실제로 서식이 0 이다.
  assert.deepEqual(markupIn(stepOf()), [], '★걸음 값에 서식이 들어갔다 — 팩 값은 화면에 그대로 나간다');
});

test('P3 ★갈아 끼운 자리 **3** · ⛔그 밖에 바뀐 키 **0** · 413 바이트 동일', () => {
  const before = PATCH.before;
  const after = stepOf();
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), '걸음 키가 늘거나 줄었다');
  const moved = Object.keys(after).filter((k) => after[k] !== before[k]);
  assert.equal(moved.length, 3, `움직인 자리가 3 이 아니다 — ${moved.join(', ')}`);
  const keys = stepKeys();
  for (const r of ROWS) {
    assert.equal(before[keys[r.n - 1]], r.from, `옛 글자가 팩과 다르다 — #${r.n}`);
    assert.equal(after[keys[r.n - 1]], r.to, `새 글자가 안 들어갔다 — #${r.n}`);
  }
  assert.equal(PATCH.untouched, 413, `바이트 동일한 자리가 413 이 아니다 — ${PATCH.untouched}`);
});

test('P4 ★★항등은 **한 칸도** 안 움직인다 — 416 = 416 + 0 · 빈 자리가 안 생겼다', () => {
  assert.equal(PATCH.keys, 416);
  assert.equal(PATCH.filled, 416);
  assert.equal(PATCH.empty, 0, '★갈아 끼우기가 빈 자리를 만들었다');
  assert.equal(PATCH.keys - 58, 358, '예산이 움직였다');
  const tarot = JSON.parse(PATCH.files.find((f) => f.path === 'tarot.json').body);
  assert.deepEqual(liveMeaningKeys().filter((k) => tarot[k] === ''), [], '타로 뜻 자리에 빈 것이 생겼다');
});

test('P5 ★**모르면 던진다** — 옛 글자가 다르면 안 바꾼다(그 사이에 누가 고쳤다는 뜻이다)', () => {
  const keys = stepKeys();
  const one = [{ n: 1, slot: '{x}', from: '옛', to: '새', why: 'w' }];
  assert.throws(() => patchStep({}, one, keys), /팩에 없는 키/);
  assert.throws(() => patchStep({ [keys[0]]: '' }, one, keys), /빈 자리/);
  assert.throws(() => patchStep({ [keys[0]]: '딴 글자' }, one, keys), /옛 글자가 다르다/);
  // 양성 — 옛 글자가 같으면 바뀐다.
  const step = { [keys[0]]: '옛' };
  assert.equal(patchStep(step, one, keys).length, 1);
  assert.equal(step[keys[0]], '새');
});

test('P6 ★★1-d 전수 — 앉은 **416** 안에 글자가 같은 쌍 **0**', () => {
  const d = duplicatePairs(PATCH);
  assert.equal(d.scanned, 416, `★훑은 값이 416 이 아니다 — ${d.scanned}(이 0 이 얇다)`);
  assert.deepEqual(d.pairs.map((p) => `${p.keys.join('↔')} ${p.text}`), [],
    '★글자가 같은 쌍이 남았다 — 목록으로 적어라(⛔고치지는 마라)');
  /* ★뮤테이션 — 일부러 같게 만들면 **걸려야** 한다(안 걸리면 이 0 은 잣대가 아니다). */
  const faked = { ...PATCH, files: PATCH.files.map((f) => {
    if (f.path !== 'step.json') return f;
    const o = JSON.parse(f.body);
    const ks = Object.keys(o);
    o[ks[1]] = o[ks[0]];
    return { ...f, body: JSON.stringify(o) };
  }) };
  assert.equal(duplicatePairs(faked).pairs.length, 1, '★같게 만들었는데 안 걸린다 — 이 자는 잣대가 아니다');
});

test('P7 ★★1-c 등재 — **아무도 「나」를 안 정했다**(선언을 호출로 안 센다)', () => {
  const m = posMeasure();
  assert.ok(m.scanned > 100, `훑은 제품 파일이 ${m.scanned} 뿐이다 — 이 0 이 얇다`);
  /* ★★**2026-09-21 `0282` §3 — 「아무도 안 정했다」가 **끝났다**.**
     궁합 면 뼈대가 `judgePair` 를 부르면서 제품이 **처음으로 「나」를 정했다**(첫 인자 = 화면의 주인).
     판단은 `0248-self-is-a` A1 에 적혀 있다(나 = A · 07장 §1-b) — ⛔여기서 두 번 판정하지 않는다.
     ⇒ 이 줄은 **개수와 자리**만 든다: 부르는 곳이 늘거나 옮겨 가면 **다시 운다**.
     ⚠️`POSITION_NOTE`(1-c 등재)는 **그대로 살아 있다** — 그 등재가 묻는 것은 「자리 이름 둘이
     **13장 전에** 뒤집힐 수 있나」이고, 그건 호출이 생겼다고 닫히지 않는다. */
  /* ★`0282` §3 로 자리가 **둘**이 됐다(궁합 · 보드) — 판단은 `0248-self-is-a` A1 한 곳에 적었다. */
  assert.deepEqual(m.callers.map((c) => c.file).sort(),
    ['web/screens/v2-board-lenses.js', 'web/screens/v2-couple-steps.js'],
    `★\`judgePair\` 를 부르는 제품 코드가 달라졌다 — ${m.callers.map((c) => `${c.file}:${c.line}`).join(' · ')}`);
  /* ★★**선언을 호출로 세면 0 을 잃는다** — 첫 판이 그랬다. 그 갈래가 **0 이 아니어야** 이 축이 산다. */
  assert.ok(m.declared.length > 0, '★선언 갈래가 0 — 그러면 「선언을 뺐다」가 공허하다');
  assert.equal(m.labels[0].value, '상대가 나에게');
  assert.equal(m.labels[1].value, '내가 상대에게');
  assert.ok(POSITION_NOTE.retireWhen.includes('13장'), '★등재에 **내려갈 조건**이 없다 — 그러면 영원히 남는다');
  assert.equal(POSITION_NOTE.alsoOnIt, 30, '같이 걸린 궁합 문구가 30 이 아니다');
});

test('P8 ★결정론 + ★★**`0242` 가 갈아 끼운 셋은 디스크에 그대로다**(소유권은 `0253` 으로 넘어갔다)', () => {
  const a = buildPatched().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildPatched().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  /* ★★**주장을 넘겼다**(2026-09-15 · `0253` 조건 ①) — `step.json`·`README.md` 는 이제 `0253-pack-seat` 가 만든다
   *   (`{attract}` 5 → 4 · 키 공간이 움직였다). ⛔지우지 않는다 — 이 자가 드는 것은
   *   ★**「내가 갈아 끼운 셋은 디스크에 그 글자로 있다」**(자리는 `0253` 옮김표로 찾는다) + 나머지 파일 바이트. */
  /* ★★**「나머지 파일 바이트」가 끝났다**(2026-09-26 · `0303 §3`) — 키 표가 `step.json` 밖
     (리포트 · 타로)으로 나갔다. ⇒ **키마다** 대고 넘긴 것·든 것을 따로 센다. */
  const h = diskHandoff(PATCH.files, { dir: DIR, skip: ['step.json', 'README.md'] });   // ★`0253` 소유
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다(소유를 다시 적어라)');
  assert.deepEqual(h.diff, [], '디스크가 생성물과 다르다');
  assert.ok(h.held.length > 0, '★아직 든 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  const onDisk = JSON.parse(readFileSync(join(DIR, 'step.json'), 'utf8'));
  const moves = keyMoves();
  const keys = stepKeys();
  /* ★★**주장이 좁아졌다**(2026-09-24 · `0301 §3` 쉬운 말 교체 · **키 표**) —
     그 판정이 내 셋 중 하나를 다시 갈았다. ⛔지우지 않고 **갈라서** 든다(등재는 발주 파싱에서 온다).
     ⚠️`0301` 은 **새 키 공간**으로 적혀 있어 옮김표로 옮긴 뒤 대야 한다. */
  const keyAmended = new Map(keyAmendRows().map((r) => [r.key, r]));
  const heldKeys = [];
  const handed01Keys = [];
  for (const r of ROWS) {
    const now = moves.to.get(keys[r.n - 1]);
    assert.ok(now, `★갈아 끼운 #${r.n} 이 \`0253\` 에서 걷혔다 — 그러면 이 주장을 다시 좁혀라`);
    if (keyAmended.has(now)) { handed01Keys.push(now); continue; }
    assert.equal(onDisk[now], r.to, `★갈아 끼운 #${r.n} 이 디스크에서 바뀌었다`);
    heldKeys.push(now);
  }
  /* ★★**통마다 따로 문다**(상수 ⑨) — 합만 닫으면 둘이 뒤바뀌어도 초록이다.
     · 넘긴 것: 디스크 값이 **`0301` 표 글자**다(내 글자가 아니라). · 들고 있는 것: 내 글자 그대로. */
  for (const k of handed01Keys) {
    assert.equal(onDisk[k], keyAmended.get(k).text, `★\`0301\` 에 넘긴 자리가 표 글자가 아니다 — ${k}`);
  }
  // 0451③ 이 셋을 모두 다시 썼다: `heldKeys` 는 0 이어도 되고, 아래 합계 항등식이 전체를 든다.
  /* ⛔넘긴 통도 **단언 안에서** 이름을 든다(상수 ⑨ — 루프 안 검사는 자가 못 본다). */
  assert.deepEqual(handed01Keys.filter((k) => !keyAmended.has(k)), [],
    '★`0301` 에 넘겼다고 센 자리가 키 표에 없다 — 통이 새고 있다');
  assert.equal(heldKeys.length + handed01Keys.length, ROWS.length, '★들고 있는 것과 넘긴 것의 합이 갈아 끼운 수와 다르다');
  assert.equal(heldKeys.length, 0, '★`0242` 글자가 되살아났다');
});
