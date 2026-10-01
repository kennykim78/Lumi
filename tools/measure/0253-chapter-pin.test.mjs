/**
 * `0253` 조건 ① 의 잠금 — ★**옛 발주의 번호는 옛 장으로 읽는다**(사본 · 해시 · 행 차이 하나).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PIN, CHAPTER09_BEFORE_0253, checkPin } from './0253-chapter-pin.mjs';
import { rowsOf, keysOf } from './0214-copy-budget.mjs';

test('CP1 ★사본은 박은 해시·바이트 그대로다 — 한 글자만 바꿔도 던진다', () => {
  const c = checkPin();
  assert.equal(c.sha, PIN.sha256);
  assert.equal(c.bytes, PIN.bytes);
  assert.throws(() => checkPin(`${CHAPTER09_BEFORE_0253} `), /해시가 다르다/, '★사본을 흔들었는데 안 운다');
});

test('CP2 ★git 이 있으면 사본 == 커밋의 블롭(바이트) — 없으면 그 사실을 적고 넘어간다', (t) => {
  let blob;
  try {
    blob = execFileSync('git', ['show', `${PIN.rev}:${PIN.path}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    t.skip(`git 에 ${PIN.rev} 가 없다(얕은 체크아웃) — 해시(CP1)만 든다`);
    return;
  }
  assert.equal(blob, CHAPTER09_BEFORE_0253, '★사본이 옛 커밋의 09장과 다르다');
});

test('CP3 ★★옛 장과 지금 장은 **세 칸**이 갈린다 — 궁합 25→24(`0253`) · 신호·해석 94→84→85→70(`0286`·`0317`·`0332`) · 한 문장 13→14(`0317`) · 걸음 230 → 206', () => {
  /* ★★**이사가 네 번 있었다**(2026-09-22 · `0288` 에서 이 줄을 넓혔다 · 2026-09-29 `0317 §5 A` 에서 또 ·
       2026-10-01 `0332 §3` B3 에서 또):
       `0253` 이 `{attract}` 를 5 → 4(행 25 → 24 · 걸음 230 → **229**) ·
       `0286` 이 궁합 ① 끌림의 `{signal}`·`{interp}` 열 줄을 접었다(94 → 84 · 229 → **219**) ·
       `0317` 이 uncertain 날 null 칸 둘을 **행 끝에** 붙였다(`{interp}` 오늘 ② +1 · `{final}` open × null +1 · 219 → **221**) ·
       `0332` 이 궁합 ②③④ 의 `{signal}` 15 칸을 화면에서 내렸다(85 → **70** · 221 → **206**).
     ⛔「하나만 갈린다」로 두면 **다음 이사를 못 본다** — 그래서 **다 적는다**. */
  /* ★★`0329` — 넷째 이사는 **행 신설**이다: `0328 §4-4` 가 `{cardMeaning}` 행을 `{position}{cardName}` **바로 아래**에
       끼웠다(09장 §2 47행 · 조건 축 = **0**). 옛 판은 **자리(인덱스)로** 짝지어 행 수 같음을 요구했는데,
       행이 중간에 끼면 뒤 행이 전부 한 칸씩 밀려 「§2 행 수가 달라졌다」로 멈췄다(짝짓기가 우연에 기대고 있었다).
       ⇒ **슬롯 이름으로** 짝짓고, 더해진 행 · 빠진 행을 **이름으로 따로** 든다(⛔조용히 건너뛰지 않는다). */
  const oldRows = rowsOf(CHAPTER09_BEFORE_0253).step;
  const newRows = rowsOf().step;
  const keyOf = (r) => r.slots.join('');
  const oldBy = new Map(oldRows.map((r) => [keyOf(r), r]));
  const newBy = new Map(newRows.map((r) => [keyOf(r), r]));
  assert.equal(oldBy.size, oldRows.length, '옛 장 §2 에 같은 슬롯 이름의 행이 둘 — 이름으로 못 짝짓는다');
  assert.equal(newBy.size, newRows.length, '지금 장 §2 에 같은 슬롯 이름의 행이 둘 — 이름으로 못 짝짓는다');
  assert.deepEqual(newRows.filter((r) => !oldBy.has(keyOf(r))).map((r) => ({ slots: keyOf(r), to: r.n })),
    [{ slots: '{cardMeaning}', to: 0 }], '★더해진 행이 `{cardMeaning}`(갈래 0) 하나가 아니다');
  assert.deepEqual(oldRows.filter((r) => !newBy.has(keyOf(r))).map(keyOf), [], '★빠진 행이 있다');
  const diff = oldRows.map((r) => ({ slots: keyOf(r), from: r.n, to: newBy.get(keyOf(r)).n })).filter((d) => d.from !== d.to);
  assert.deepEqual(diff, [
    { slots: '{signal}{interp}', from: 94, to: 70 },
    { slots: '{final}', from: 13, to: 14 },
    { slots: '{attract}{tension}{flow_couple}{understand}{story}', from: 25, to: 24 },
  ]);
  assert.equal(keysOf({ md: CHAPTER09_BEFORE_0253 }).filter((k) => k.startsWith('step.')).length, PIN.stepKeys);
  assert.equal(keysOf().filter((k) => k.startsWith('step.')).length, PIN.stepKeys - 11 + 2 - 15,
    '★걸음 키가 230 − 1(0253) − 10(0286) + 2(0317) − 15(0332) = 206 이 아니다');
});
