/**
 * 예산 v2 ↔ 뼈대 잠금 (`0214` 조건 1).
 *
 * ★**개수 단언을 쓰지 않는다**(세 번째 규율 · `0208`·`0210`·`0212` 에서 `count-locks` 가 세 번 물었다) —
 *   잠그는 것은 **무엇을**이다: 행 목록 · 키 목록 · `?` 가 하나도 없다는 사실.
 * ★안 보는 것: 갈래가 **옳은 수인가**(09장 §2·§2-a 가 정본 · 자는 읽고 검산만 한다) · 문장 품질 · vi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { rowsOf, keysOf, declaredN, recheck, tarotSplit, reportNames } from './0214-copy-budget.mjs';
import { buildSkeleton, DIR } from './0214-pack-skeleton.mjs';

test('Q1 — every row of 09 ch. §2 and §2-d declares its own N (no `?` left)', () => {
  const { step, report } = rowsOf();
  assert.deepEqual(step.filter((r) => r.n === null).map((r) => r.slots.join(' ')), [],
    '09장 §2 에 `= **N**` 이 없는 행이 있다');
  assert.deepEqual(report.filter((r) => r.n === null).map((r) => r.slots.join(' ')), [],
    '09장 §2-d 에 `= **N**` 이 없는 행이 있다');
  // and the rows really were parsed — an empty table would also satisfy the two above
  // ★row identity is pinned on purpose (a parse slip would still close any count) — `{cardMeaning}` added by
  //   09 ch. §2 line 47 (`0328 §4-4` · `0329`), directly under `{position}{cardName}`.
  assert.deepEqual(step.map((r) => r.slots[0]), [
    '{signal0}', '{q1}', '{invite}', '{flow}', '{q_pend}', '{revealed}', '{pillar_y}',
    '{position}', '{cardMeaning}', '{signal}', '{final}', '{score}', '{precisionNote}', '{attract}',
    '{q_couple1}', '{boardPair}', '{p1}', '{daeun}',
  ]);
  assert.deepEqual(report.map((r) => r.slots[0]), [
    '{r_head}', '{r_input}', '{r_calendar}', '{r_natal}', '{r_judgment}', '{r_flow}',
    '{r_today}', '{r_tarot}', '{r_final}', '{r_relation}', '{r_precision}', '{r_pin}',
  ]);
});

test('Q2 — the tool reads N, it does not multiply (and it rechecks what it can)', () => {
  assert.equal(declaredN('`a` 5 × `b` 4 = **20**'), 20);
  assert.equal(declaredN('말만 있고 수가 없다'), null, '`= **N**` 이 없으면 읽지 않는다');
  // 곱셈 칸은 다시 곱해 본다
  assert.deepEqual(recheck('`a` 5 × `b` 4(w·x·y·z) = **20**'), { factors: [5, 4], product: 20 });
  // 합·서술은 검산 대상이 아니다 — 못 하는 것을 하는 척하지 않는다
  assert.equal(recheck('공용 4 + 면별 3 = **7**'), null);
  assert.equal(recheck('머리 한 줄 = **1**'), null);
  // 실제 표에서 곱이 어긋난 칸은 없어야 한다(있으면 09장 산수가 틀린 것 — 고치지 말고 보고)
  const { step, report } = rowsOf();
  const bad = [...step, ...report].filter((r) => r.check && r.check.product !== r.n);
  assert.deepEqual(bad.map((r) => `${r.slots.join(' ')} ${r.check.product}!==${r.n}`), []);
  assert.ok([...step, ...report].some((r) => r.check), '검산한 칸이 0 이면 위 단언이 공허하다');
});

test('Q3 — the skeleton keys are exactly the budget places, row-scoped', () => {
  const keys = keysOf();
  assert.equal(new Set(keys).size, keys.length, '키가 겹친다');
  /* 이름 규칙: 걸음은 행 슬러그 + 자리번호 · 타로는 08장 키 꼴.
   * ★★**리포트는 2026-09-15(`0244` 조건 3-a)부터 팩이 정본이다** — 자리값(`.1`)이 아니라 **뜻**(`.align`)이다.
   *   ⛔감독 판정 `0244 §1-ⓐ`: **자리값은 문구가 아니다.** 09장 §2-d 는 갈래 **수**만 주고 이름을 안 준다. */
  for (const k of keys) {
    // ⚠️행 슬러그에는 대문자가 있다(`position-cardName`) — 슬롯 이름을 그대로 쓰기 때문이다.
    assert.match(k, /^step\.[A-Za-z0-9_-]+\.\d+$|^report\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$|^tarot\.[a-z_]+\.(up|rev)\.(core|love|work|self)$/, k);
  }
  /* ★**리포트 이름이 정말 팩에서 왔나** — ⛔「꼴이 맞다」와 「팩과 같다」는 다른 물음이다. */
  const rn = reportNames();
  assert.equal(rn.from, '팩', `리포트 이름을 팩에서 못 읽었다 — ${rn.from}`);
  assert.deepEqual(keys.filter((k) => k.startsWith('report.')).sort(), [...rn.keys].sort());
  /* ★그리고 **자리값 이름이 남아 있지 않다** — 하나라도 남으면 절반만 고친 것이다. */
  assert.deepEqual(keys.filter((k) => /^report\..+\.\d+$/.test(k) && !rn.keys.includes(k)), []);
  /* 행 하나를 값으로 든다 — `{signal0}`.
   * ⚠️★**수를 박지 않는다**(2026-09-10 · `0222`): 옛 판은 **20** 이라 적어 뒀는데 감독이 09장을
   *   고쳐 **16** 이 됐다(`favor===null` ⟺ `strength==='uncertain'` 항등 · 곱이 안 선다).
   *   ⇒ **09장이 선언한 수**를 읽어 그만큼의 자리가 있는지 본다 — 장이 움직이면 시험이 따라간다. */
  const sigRow = rowsOf().step.find((r) => r.slots.includes('{signal0}'));
  assert.ok(sigRow && sigRow.n > 0, '`{signal0}` 행을 09장에서 못 읽었다');
  const sig = keys.filter((k) => k.startsWith('step.signal0.'));
  assert.deepEqual(sig, Array.from({ length: sigRow.n }, (_, i) => `step.signal0.${i + 1}`));
  // ⛔`{p1..5}` 는 0 이라 자리가 없다(이름은 입력이지 문구가 아니다 · §2-a 규약 6)
  assert.deepEqual(keys.filter((k) => k.startsWith('step.p1-')), []);
});

test('Q4 — tarot keys carry only what must be written (ⓐ is a migration, not a write)', async () => {
  const t = tarotSplit();
  const keys = keysOf().filter((k) => k.startsWith('tarot.'));
  /* ★★2026-09-15(`0246` 조건 3-a) — **죽은 면별 뜻 70 을 내렸다**(08장 항등 · 감독 `0246 §1-ⓕ`).
   *   ⇒ 써야 하는 자리 = ⓑ + ⓒ **− 죽은 것**. 옛 모양(ⓑ + ⓒ)은 `keysOf({ dropDead: false })` 가 그대로 낸다.
   *   항등과 세 길은 ★`0246-tarot-identity.test.mjs` 소유. */
  const { deadMeaningKeys } = await import('./0226-pack-skeleton.mjs');
  assert.equal(keys.length, t.b + t.c - deadMeaningKeys().length);
  assert.equal(keysOf({ dropDead: false }).filter((k) => k.startsWith('tarot.')).length, t.b + t.c, '★옛 선언을 다시 못 낸다 — 옛 인용(140)을 재현할 길이 끊겼다');
  // ⓐ 인 `up.core`/`rev.core` 는 대부분 빠지고, ⓒ 여덟만 남는다
  const cores = keys.filter((k) => k.endsWith('.core'));
  assert.deepEqual(cores.sort(), [
    'tarot.wheel.up.core', 'tarot.devil.rev.core', 'tarot.emperor.up.core', 'tarot.hermit.rev.core',
    'tarot.justice.up.core', 'tarot.star.up.core', 'tarot.sun.up.core', 'tarot.temperance.up.core',
  ].sort(), 'ⓒ 여덟만 core 자리로 남아야 한다');
});

/* ★★2026-09-09(`0216`) — **디스크 대조를 여기서 뺐다.**
 *   08장에 `display` 44 가 생겨 타로 자리가 176 → 220 이 됐고, 발주 §2 의 문구 66 이 값으로 들어갔다.
 *   ⇒ `content/ko/_v2/` 의 주인은 `0216-pack-skeleton.mjs` 다. 이 파일은 **`0214` 판 자의 내부
 *   일관성**만 잠근다(그 자와 371 은 `0215` 가 인용한다 · `0199 §6` 규율 · `0212` 때와 같은 처분).
 *   ⇒ 디스크 잠금은 `0216-copy.test.mjs S6` 로 옮겼다. */
test('Q5 — this ruler still builds its own 371-place space (the disk is 0216 now)', () => {
  const { files } = buildSkeleton();
  assert.deepEqual(files.map((f) => f.path).sort(), ['README.md', 'report.json', 'step.json', 'tarot.json']);
  for (const f of files) {
    if (!f.path.endsWith('.json')) continue;
    for (const [k, v] of Object.entries(JSON.parse(f.body))) assert.equal(v, '', `${k} 에 값이 들어 있다`);
  }
  assert.ok(existsSync(DIR), '뼈대 디렉터리 자체는 있어야 한다(주인이 0216 으로 바뀌었을 뿐)');
  assert.notEqual(readFileSync(join(DIR, 'tarot.json'), 'utf8'), files.find((f) => f.path === 'tarot.json').body,
    '디스크가 아직 0214 판이면 0216 재생성이 안 돈 것이다');
});

test('Q6 — moving a declared N moves the budget (else Q1 proves nothing)', () => {
  /* 뮤테이션: 선언을 손으로 바꿔 넣으면 자리 수가 따라 움직여야 한다.
   * ⛔실제 09장을 고치지 않는다 — 파싱 함수에 **합성 입력**을 먹인다. */
  assert.equal(declaredN('… = **20**'), 20);
  assert.equal(declaredN('… = **21**'), 21);
  assert.notEqual(declaredN('… = **20**'), declaredN('… = **21**'));
});
