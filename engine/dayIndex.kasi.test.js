/**
 * **일주 위상 잠금 — 1차 출처 전수 대조**(2026-09-05 · 지시 `0180` 조건 1 · spec-v2 02장 §1).
 *
 * ★**이것이 `tests/fixtures/external/` 의 첫 소비자다.**
 *   그 값은 한국천문연구원 음양력 API 의 `간지-일진` 이고, **우리가 고칠 수 없는 값**이다
 *   (`tests/fixtures/external/README.md`). ⇒ ★**다르면 우리가 틀린 것이다.**
 *
 * ⚠️★**이 파일이 지키는 것은 상수 하나가 아니라 「위상」이다.**
 *   `SEXAGENARY_EPOCH_SHIFT` 를 손으로 조정해 초록을 만들 수 없다 — 12,784일이 **전부** 맞아야 한다.
 *
 * ⚠️ **이 잠금이 못 보는 것**: 1975~2009 **밖**(KASI 는 1391~2050 을 준다 · 우리는 그 구간만 받았다) ·
 *   시주(그 API 는 시주를 안 준다) · 월주 경계(별도 · 조건 4).
 *
 * ⚠️엔진 파일이라 **코드에 한글을 안 쓴다**(불변 #1 · edit-guard). 설명은 주석에만.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { dayIndex } from './element.js';
import { sajuProfile } from './saju.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE = join(ROOT, 'tests/fixtures/external/kasi-ilju-1975-2009.json');
const fx = JSON.parse(readFileSync(FIXTURE, 'utf8'));

test('K1 fixture is the one we recorded — source, range, count', () => {
  assert.match(fx.source, /LrsrCldInfoService/, 'fixture must come from the KASI lunar-calendar API');
  assert.equal(fx.range, '1975-01-01..2009-12-31');
  assert.equal(fx.count, 12784, 'record count');
  assert.equal(fx.days.length, fx.count, 'count must match the array length');
});

test('K2 ★day pillar matches the primary source on ALL 12,784 days', () => {
  let mismatch = 0;
  let firstBad = null;
  for (const row of fx.days) {
    const p = sajuProfile(row.date).pillars.day;
    if (p[0] !== row.stem || p[1] !== row.branch) {
      mismatch++;
      if (!firstBad) firstBad = { date: row.date, kasi: [row.stem, row.branch], ours: p };
    }
  }
  assert.equal(mismatch, 0,
    `day pillar diverges from KASI on ${mismatch}/${fx.days.length} days` +
    (firstBad ? ` — first: ${firstBad.date} KASI [${firstBad.kasi}] vs ours [${firstBad.ours}]` : ''));
});

test('K3 ★dayIndex and sajuProfile agree — one source of truth, not two', () => {
  /* 두 파일이 같은 함수를 쓰는지 **값으로** 확인한다 — 한쪽만 고치면 여기서 갈라진다. */
  let checked = 0;
  for (const row of fx.days) {
    const i = dayIndex(row.date);
    const p = sajuProfile(row.date).pillars.day;
    assert.equal(((i % 10) + 10) % 10, p[0], `${row.date}: dayIndex stem vs sajuProfile`);
    assert.equal(((i % 12) + 12) % 12, p[1], `${row.date}: dayIndex branch vs sajuProfile`);
    checked++;
  }
  assert.equal(checked, fx.count);
});

test('K4 ★the shift is a real lock — a wrong phase would fail EVERY day', () => {
  /* ★뮤테이션의 값을 **테스트가 들게** 한다: 위상이 하루라도 어긋나면 12,784일이 전부 깨진다.
   *   (`+8` 로 바꿔 보는 실험은 `_workspace/0180/` 에 있다 — 여기서는 그 성질을 단언한다.) */
  /* ⚠️★첫 판에 `10` 을 넣었다가 이 단언이 빨개졌다 — `+10` 은 천간 주기와 같아
   *   **stem 이 하나도 안 바뀐다.** 「전부 깨져야 한다」는 **주기와 서로소인 오프셋**에서만 참이다.
   *   ⇒ 10 의 배수를 뺐다. 그 사실 자체가 이 잠금이 무엇을 재는지 말해 준다. */
  const sample = fx.days.slice(0, 500);
  for (const off of [1, -1, 5, 9]) {
    let wrong = 0;
    for (const row of sample) {
      const stem = ((((dayIndex(row.date) + off) % 10) + 10) % 10);
      if (stem !== row.stem) wrong++;
    }
    assert.equal(wrong, sample.length,
      `offset ${off} must break EVERY sampled day (got ${wrong}/${sample.length}) — ` +
      'if some still pass, the phase is not actually locked');
  }
});
