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

test('CP3 ★★옛 장과 지금 장은 **세 칸**이 갈린다 — 궁합 25→24(`0253`) · 신호·해석 94→84→85(`0286`·`0317`) · 한 문장 13→14(`0317`) · 걸음 230 → 221', () => {
  /* ★★**이사가 세 번 있었다**(2026-09-22 · `0288` 에서 이 줄을 넓혔다 · 2026-09-29 `0317 §5 A` 에서 또):
       `0253` 이 `{attract}` 를 5 → 4(행 25 → 24 · 걸음 230 → **229**) ·
       `0286` 이 궁합 ① 끌림의 `{signal}`·`{interp}` 열 줄을 접었다(94 → 84 · 229 → **219**) ·
       `0317` 이 uncertain 날 null 칸 둘을 **행 끝에** 붙였다(`{interp}` 오늘 ② +1 · `{final}` open × null +1 · 219 → **221**).
     ⛔「하나만 갈린다」로 두면 **다음 이사를 못 본다** — 그래서 **다 적는다**. */
  const oldRows = rowsOf(CHAPTER09_BEFORE_0253).step;
  const newRows = rowsOf().step;
  assert.equal(oldRows.length, newRows.length, '§2 행 수가 달라졌다');
  const diff = oldRows.map((r, i) => ({ slots: r.slots.join(''), from: r.n, to: newRows[i].n })).filter((d) => d.from !== d.to);
  assert.deepEqual(diff, [
    { slots: '{signal}{interp}', from: 94, to: 85 },
    { slots: '{final}', from: 13, to: 14 },
    { slots: '{attract}{tension}{flow_couple}{understand}{story}', from: 25, to: 24 },
  ]);
  assert.equal(keysOf({ md: CHAPTER09_BEFORE_0253 }).filter((k) => k.startsWith('step.')).length, PIN.stepKeys);
  assert.equal(keysOf().filter((k) => k.startsWith('step.')).length, PIN.stepKeys - 11 + 2,
    '★걸음 키가 230 − 1(0253) − 10(0286) + 2(0317) = 221 이 아니다');
});
