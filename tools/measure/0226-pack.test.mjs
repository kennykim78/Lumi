/**
 * ★★**상시 잠금 — 새 팩의 항등이 닫힌다** (`0226` 조건 2-a·2-b).
 *
 * ★왜 — 감독이 **ⓐ 채택**(죽은 70 을 키 공간에서 뺀다)을 판정했다. 뺐다는 말은
 *   **뺀 것이 정확히 그 70 이고 나머지는 안 움직였다**는 뜻이라야 참이다.
 *   ⇒ 「키가 416 이 됐다」로는 모자란다 — **어느 키가 값을 들고 어느 키가 비었는지**가 닫혀야 한다.
 *
 * ★여기서 재는 것: 항등 ①~④ · ★**값 124 와 빈 292 를 집합으로** 확인(수만 맞는 것은 우연일 수 있다) ·
 *   뺀 것이 **정확히 죽은 키 집합**(더한 것 0 · 값 바뀐 것 0) · 걸음·리포트 파일 **바이트 불변** ·
 *   ★**장의 예**(12·20 은 `self` 를 못 쓴다)가 실제로 팩에 반영됐나.
 * ★안 보는 것: 문장이 **좋은가**(감독 자리) · 타로 문장 내용(아직 빈 자리다) · `vi`(뼈대 없음).
 *
 * ⚠️★**절대수를 안 박는다** — 44·62·106 은 전부 `ontology`·08장에서 **끌어온다**.
 *   (절대수 잠금이 세 회차 연속으로 썩었다 · `0225` 각주.)
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { MAJOR_IDS, MEANING_AXES, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { buildSkeleton, liveMeaningKeys, deadMeaningKeys, DIR } from './0226-pack-skeleton.mjs';
import { buildSkeleton as build0222 } from './0222-pack-skeleton.mjs';
import { chapterReach } from './0226-chapter-source.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
/* ★생성물↔디스크를 **키마다** 댄다(키 표가 가져간 자리는 갈라서) — `0303 §3`. */
import { diskHandoff } from './0295-pack-amend.mjs';

const parse = (r, name) => JSON.parse(r.files.find((f) => f.path === name).body);
const built = () => {
  const r = buildSkeleton();
  return { r, step: parse(r, 'step.json'), report: parse(r, 'report.json'), tarot: parse(r, 'tarot.json') };
};

const CORE = MAJOR_IDS.length * ORIENTATIONS.length;             // 뜻 `core` 자리 = 22 × 정·역
const isCore = (k) => k.endsWith('.core');
const isDisplay = (k) => k.includes('.display.');

test('P1 — ★항등 ①: 키 = 값 + 빈 (그리고 **집합으로** 갈린다)', () => {
  const { r, step, report, tarot } = built();
  const all = { ...step, ...report, ...tarot };
  assert.equal(Object.keys(all).length, r.keys, '파일 사이에 같은 키가 있다 — 합이 못 믿을 값이 된다');
  const filled = Object.keys(all).filter((k) => all[k] !== '');
  const empty = Object.keys(all).filter((k) => all[k] === '');
  assert.equal(filled.length + empty.length, r.keys);
  assert.equal(filled.length, r.filled);
  // ★집합 동일 — 수가 같은 것으로는 모자란다.
  const wantFilled = new Set([...Object.keys(report), ...Object.keys(tarot).filter((k) => isCore(k) || isDisplay(k))]);
  assert.deepEqual(new Set(filled), wantFilled, '★값이 든 자리가 「리포트 + core + display」와 다르다');
  const wantEmpty = new Set([...Object.keys(step), ...Object.keys(tarot).filter((k) => !isCore(k) && !isDisplay(k))]);
  assert.deepEqual(new Set(empty), wantEmpty, '★빈 자리가 「걸음 + 타로 ⓑ」와 다르다');
});

test('P2 — ★항등 ②③: 값 = 리포트 + core + display · 빈 = 걸음 + ⓑ', () => {
  const { r, step, report, tarot } = built();
  const core = Object.keys(tarot).filter(isCore);
  const display = Object.keys(tarot).filter(isDisplay);
  const b = Object.keys(tarot).filter((k) => !isCore(k) && !isDisplay(k));
  assert.equal(core.length, CORE, '`core` 자리 수가 22 × 정·역 이 아니다');
  assert.equal(display.length, MAJOR_IDS.length * 2, '`display` 자리 수가 22 × 2 가 아니다');
  assert.equal(Object.keys(report).length + core.length + display.length, r.filled, '★항등 ② 가 안 닫힌다');
  assert.equal(Object.keys(step).length + b.length, r.keys - r.filled, '★항등 ③ 이 안 닫힌다');
  // core·display 는 **전부** 차 있고 ⓑ 는 **전부** 비어 있다(이것이 ②③ 의 뜻이다).
  assert.deepEqual(core.filter((k) => tarot[k] === ''), [], '`core` 에 빈 자리가 있다');
  assert.deepEqual(display.filter((k) => tarot[k] === ''), [], '`display` 에 빈 자리가 있다');
  assert.deepEqual(b.filter((k) => tarot[k] !== ''), [], 'ⓑ 에 값이 든 자리가 있다 — 코드가 문장을 만들었다는 뜻이다');
  assert.deepEqual(Object.keys(step).filter((k) => step[k] !== ''), [], '걸음에 값이 든 자리가 있다');
});

test('P3 — ★항등 ④: 타로 = 뜻 + 표시 · 그리고 **뜻 자리 수는 08장이 정한다**', () => {
  const { tarot } = built();
  const live = liveMeaningKeys();
  const display = Object.keys(tarot).filter(isDisplay);
  assert.equal(live.length + display.length, Object.keys(tarot).length, '★항등 ④ 가 안 닫힌다');
  // ★코드가 아니라 **장**이 정본이다 — 08장 §5 도달 표의 합과 같아야 한다.
  const { total } = chapterReach();
  assert.equal(live.length, total, `★뜻 자리 ${live.length} 가 08장 §5 도달 표 합 ${total} 과 다르다`);
});

test('P4 — ★뺀 것이 **정확히 죽은 키**다(더한 것 0 · 값 바뀐 것 0)', () => {
  const before = JSON.parse(build0222().files.find((f) => f.path === 'tarot.json').body);
  const { tarot: after } = built();
  const removed = Object.keys(before).filter((k) => !(k in after));
  const added = Object.keys(after).filter((k) => !(k in before));
  const changed = Object.keys(after).filter((k) => k in before && before[k] !== after[k]);
  assert.deepEqual(added, [], '★키를 더했다 — 이 회차는 **빼기만** 한다');
  assert.deepEqual(changed, [], '★값을 바꿨다 — 이 회차는 **빼기만** 한다');
  assert.deepEqual(new Set(removed), new Set(deadMeaningKeys()), '★뺀 집합이 죽은 키 집합과 다르다');
  // 뺀 것의 성질 — core·display·값이 든 자리는 **하나도** 안 빠진다.
  assert.deepEqual(removed.filter(isCore), [], '`core` 를 뺐다 — `core` 는 안 죽는다(08장 §5)');
  assert.deepEqual(removed.filter(isDisplay), [], '`display` 를 뺐다');
  assert.deepEqual(removed.filter((k) => before[k] !== ''), [], '★값이 든 자리를 뺐다 — 문장을 잃었다');
  // 모양 176 = 자리 + 죽음 (항등이 닫힌다)
  const shape = MAJOR_IDS.length * ORIENTATIONS.length * MEANING_AXES.length;
  assert.equal(liveMeaningKeys().length + removed.length, shape, '★모양 = 자리 + 죽음 이 안 닫힌다');
});

test('P5 — ★걸음·리포트 파일은 **바이트 불변**(타로만 건드렸다)', () => {
  const base = build0222();
  const now = buildSkeleton();
  for (const name of ['step.json', 'report.json']) {
    const a = base.files.find((f) => f.path === name).body;
    const b = now.files.find((f) => f.path === name).body;
    assert.equal(b, a, `★${name} 이 바뀌었다 — 이 회차는 타로 키 공간만 줄인다`);
  }
});

/**
 * ★★**디스크의 주인은 이제 이 회차다** — `0216`·`0220`·`0222` 의 「디스크 == 내 산출」 단언에서
 *   `tarot.json`·`README.md` 를 **뺐다**(소유자가 옮겨 갔다). ⛔그 주장을 **버린 것이 아니다** — 여기서 든다.
 *   ⚠️뺄 때마다 이 줄을 안 쓰면 「아무도 안 드는 주장」이 하나씩 생긴다.
 */
test('G2 — ★생성기는 **결정론**이다 · 디스크는 ★**이제 `0230` 소유**다', () => {
  const a = buildSkeleton().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  const b = buildSkeleton().files.map((f) => `${f.path}\n${f.body}`).join(' ');
  assert.equal(a, b, '두 번 만들면 다른 바이트가 나온다');
  const files = buildSkeleton().files;
  assert.ok(files.length >= 4, `산출 ${files.length} — 비었으면 아래가 공허하다`);
  /* ★**소유자가 또 옮겨 갔다**(`0220` → `0222` → `0226` → **`0230`**) — `0230` 이 감독 문구 **62** 를 앉혔다.
   *   ⛔여기서 견주면 뒤 회차가 값을 채울 때마다 빨개진다. 「디스크 == 생성물」은 **지금 소유자**의
   *   시험(`0230-copy.test C10`)이 든다. ⇒ 이 자는 **자기 것**만 든다:
   *   ★**내가 만든 키 공간이 그대로다**(자리 106 · 죽은 70 이 안 돌아왔다) — **더 좁고 안 썩는 주장**이다. */
  const onDisk = JSON.parse(readFileSync(join(DIR, 'tarot.json'), 'utf8'));
  const mine = JSON.parse(files.find((f) => f.path === 'tarot.json').body);
  assert.deepEqual(Object.keys(onDisk).sort(), Object.keys(mine).sort(),
    '★디스크의 타로 키 공간이 `0226` 이 세운 것과 다르다(죽은 키가 돌아왔거나 자리가 빠졌다)');
  /* ★★**`0238` 이 걸음 115 를 채웠다** — 「`step.json` 이 안 움직였다」는 **그때의 사실**이었다.
   *   ⇒ 걸음은 **키 공간**만 들고(값의 주인은 `0238-pack-seat`), 리포트는 그대로 바이트로 든다. */
  /* ★★**`0253` 이 디스크 걸음 키 공간을 움직였다**(230 → 229 · 그 주장은 `0253-seat.test`) — 이 자는 **옛 장**으로 편다.
   *   ⇒ ★**「내 걸음 키 = 옛 장의 선언」**만 든다. */
  const stepMine = JSON.parse(files.find((f) => f.path === 'step.json').body);
  assert.deepEqual(Object.keys(stepMine).sort(), keysOf({ md: CHAPTER09_BEFORE_0253 }).filter((k) => k.startsWith('step.')).sort(),
    '★`0226` 의 걸음 키 공간이 옛 장 선언과 다르다');
  assert.deepEqual(Object.values(stepMine).filter((v) => v !== ''), [],
    '★`0226` 이 걸음에 값을 넣은 적이 있다면 이 좁힘이 틀렸다');
  /* ★★**리포트도 통째 바이트를 놓았다**(2026-09-26 · `0303 §3`) — 키 표가 `step.json` 밖으로 나가
     리포트 **열** 자리를 갈았다. ⛔통째로 물면 소유권 이동이 **결함처럼** 보인다 ⇒ **키마다** 댄다. */
  const h = diskHandoff(files, { dir: DIR, skip: ['tarot.json', 'step.json', 'README.md'] });
  assert.ok(h.compared > 0, '★견줄 파일이 0 — 이 줄이 공허한 초록이 됐다');
  assert.deepEqual(h.diff, [], '★리포트가 움직였다 — `0230` 은 타로 값만 넣는다');
  assert.ok(h.held.length > 0, '★이 자가 아직 든 리포트 자리가 0 — 이 줄이 통째로 넘어갔다');
  assert.ok(h.handed.length > 0, '★키 표에 넘긴 자리가 0 — 그 통이 공허하다');
  for (const x of h.handed) assert.notEqual(x.now, x.was, `★넘긴 자리인데 옛 글자 그대로다 — ${x.key}`);
  /* 디스크에 **뼈대에 없는 파일**이 남아 있지 않다(지운 것이 실제로 지워졌나).
     ★★**둘은 예외이고 그 둘을 적는다**(2026-09-22 · `0286` §1-ⓑ·ⓒ · 실행 규칙 5 「예외는 세고 적는다」):
       `ganji.json` — 04장 **간지 표기**(천간 10 + 지지 12) · `board.json` — 09장 §4 **후보 0 문구** 한 줄.
     ⇒ 둘 다 **생성기 산출이 아니다**(이 뼈대는 슬롯 팩 셋만 만든다) · **손으로 앉힌 팩**이고
       감독 승인 글자다. ⛔목록을 비우지 않는다 — **셋째가 생기면 여기가 운다**.
     ★셋째 = `couplealt.json`(2026-12-14 · design_1213b (f)) — 궁합 화면의 다른 표현 팩. 손으로 앉혔고
       출처는 `docs/copy-couplealt-1214.md`(`0218-pack-source` 가 든다). 넷째가 생기면 여기가 운다. */
  const HAND_SEATED = ['board.json', 'couplealt.json', 'ganji.json'];
  assert.deepEqual(readdirSync(DIR).filter((p) => !files.some((f) => f.path === p)).sort(), HAND_SEATED,
    '★`_v2` 에 뼈대에도 없고 등재에도 없는 파일이 있다 — 누가 앉혔나(⛔목록만 늘리지 마라)');
});

test('P6 — ★장의 예가 팩에 있다: 12·20 은 `self` 를 못 쓰고 `core` 를 쓴다', () => {
  const { tarot } = built();
  // 08장 §5 가 이름으로 지목한 카드 — `primary === 'flow'` 라 ①에서 걸린다.
  for (const id of ['hanged_man', 'judgement']) {
    assert.ok(Object.keys(tarot).some((k) => k.startsWith(`tarot.${id}.`)), `카드 ${id} 가 팩에 없다 — 이 시험이 공허하다`);
    for (const o of ORIENTATIONS) {
      assert.equal(`tarot.${id}.${o}.self` in tarot, false, `★${id} 에 \`self\` 자리가 살아 있다 — 순서 규칙이 안 걸렸다`);
      assert.equal(`tarot.${id}.${o}.core` in tarot, true, `★${id} 에 \`core\` 자리가 없다`);
    }
  }
  // 반대 대조 — 0 fool 은 `primary === 'self'` 라 `self` 가 **산다**(둘 다 죽으면 잣대가 없다).
  for (const o of ORIENTATIONS) assert.equal(`tarot.fool.${o}.self` in tarot, true, '★fool 의 `self` 까지 죽었다 — 너무 많이 뺐다');
});
