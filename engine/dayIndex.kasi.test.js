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
 * ★**2026-09-05 회차 `0182` — 창을 넓혔다**: 1975~2009(12,784일) → **1940~2030(33,238일)**.
 *   새로 받은 20,454일의 어긋남 분포는 `0/0` **한 종류 100%** 였다 ⇒ 위상은 91년 구간에서 상수다.
 *   ⚠️★넓힌 이유는 「더 많으면 좋아서」가 아니라 **「어느 해에서 갈리나」를 보려는 것**이었다.
 *     안 갈렸다는 것이 결과고, **안 갈렸다는 사실도 재야 알 수 있다.**
 *
 * ⚠️ **이 잠금이 못 보는 것**: 1940~2030 **밖**(KASI 는 1391~2050 을 준다) ·
 *   시주(그 API 는 시주를 안 준다) · ★**월주**(별도 픽스처 `kasi-solarterms-2000-2028.json` ·
 *   그쪽은 지금 **100% 불일치**고 교정은 `0184` 다 — 이 파일은 그것을 **안 본다**).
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
const FIXTURE = join(ROOT, 'tests/fixtures/external/kasi-ilju-1940-2030.json');
const fx = JSON.parse(readFileSync(FIXTURE, 'utf8'));
/* ★옛 픽스처도 계속 읽는다 — 넓힌 합본이 그 값을 **정말로 안고 있는지** 보기 위해(K5).
 *   합본을 만들 때 옛 구간은 재호출하지 않고 옮겨 담았다. 그 옮김이 옳은지는 **재야** 안다. */
const OLD = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-ilju-1975-2009.json'), 'utf8'));

test('K1 fixture is the one we recorded — source, range, count', () => {
  assert.match(fx.source, /LrsrCldInfoService/, 'fixture must come from the KASI lunar-calendar API');
  assert.equal(fx.range, '1940-01-01..2030-12-31');
  assert.equal(fx.count, 33238, 'record count');
  assert.equal(fx.days.length, fx.count, 'count must match the array length');
});

test('K2 ★day pillar matches the primary source on ALL 33,238 days', () => {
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

test('K5 ★the widened fixture still carries the old one — byte-for-byte on the shared span', () => {
  /* ★합본은 1975~2009 를 **재호출 없이** 옮겨 담았다(0182). 그 옮김이 값을 바꿨다면
   *   「같은 기준」이라는 말이 거짓이 된다. ⇒ 겹치는 구간을 **한 날씩** 대조한다.
   *   ⚠️이것은 K2 와 다른 축이다: K2 는 「우리가 기준과 맞나」, K5 는 「기준이 그대로 옮겨졌나」다. */
  const byDate = new Map(fx.days.map((d) => [d.date, d]));
  let checked = 0;
  for (const o of OLD.days) {
    const n = byDate.get(o.date);
    assert.ok(n, `merged fixture is missing ${o.date} from the old one`);
    assert.equal(n.stem, o.stem, `${o.date}: stem changed while merging`);
    assert.equal(n.branch, o.branch, `${o.date}: branch changed while merging`);
    assert.equal(n.wolgeon, o.wolgeon, `${o.date}: wolgeon changed while merging`);
    checked++;
  }
  assert.equal(checked, OLD.count, 'every old day must be present in the merged fixture');
  assert.equal(OLD.count, 12784);
});

test('K6 ★empty wolgeon means leap month — the blank is data, not a gap', () => {
  /* 조건 4 (0182). ★KASI 는 **윤달에 월건을 비워서** 보낸다. 그 사실을 테스트가 들게 한다 —
   *   안 적어 두면 다음 사람이 `wolgeon === ''` 를 「응답 결손」으로 읽고 다시 받으려 한다.
   *   ⚠️`leap` 필드는 **새로 받은 구간에만** 있다(옛 구간은 그 칸을 저장하지 않았다) —
   *   그래서 이 잠금의 관측 창은 1940~1974 · 2010~2030 이다. 그 사실을 수로 든다. */
  /* ⚠️엔진 파일은 코드에 한글을 못 쓴다(불변 #1) — KASI 의 값은 한글 두 종류다.
   *   ⇒ 리터럴을 박는 대신 **빈도로** 가른다: 흔한 쪽이 평달, 드문 쪽이 윤달.
   *   ★이 편이 오히려 낫다 — 출처가 표기를 바꿔도(한자·영문) 이 잠금은 계속 산다. */
  const withLeap = fx.days.filter((d) => typeof d.leap === 'string' && d.leap !== '');
  assert.ok(withLeap.length > 20000, `leap flag should cover the newly fetched span (got ${withLeap.length})`);
  const freq = new Map();
  for (const d of withLeap) freq.set(d.leap, (freq.get(d.leap) || 0) + 1);
  assert.equal(freq.size, 2, 'the flag should have exactly two values (plain / leap)');
  const [plain, rare] = [...freq].sort((a, b) => b[1] - a[1]).map(([v]) => v);
  assert.ok(freq.get(plain) > freq.get(rare) * 10, 'leap months must be the rare value');
  const leap = withLeap.filter((d) => d.leap === rare);
  const blank = withLeap.filter((d) => !d.wolgeon);
  assert.equal(leap.length, 585, 'leap-month days in the newly fetched span');
  assert.deepEqual(
    blank.map((d) => d.date),
    leap.map((d) => d.date),
    'the set of blank-wolgeon days must be exactly the set of leap-month days',
  );
  /* ★옛 구간은 **이 파일의 자로는** 못 본다 — 그 사실도 값으로 남긴다(0 이 아니라 378 이라는 것).
   *   ⇒ 2026-09-05(회차 `0184` 조건 3): 전 구간을 음력 필드까지 다시 받아 **K8 이 그 378 을 관측으로 올렸다.** */
  const oldBlank = fx.days.filter((d) => !d.wolgeon && (d.leap === undefined || d.leap === ''));
  assert.equal(oldBlank.length, 378, 'old span blanks are known but NOT verified as leap here (see K8)');
});

/* ── ★0184 조건 3 — 음력 필드까지 담은 재수집본 ────────────────────────────
 *   `kasi-lunar-1940-2030.json` 은 **옛 파일을 대체하지 않는다.** 둘 다 남긴다:
 *   옛 파일은 「그때의 기준」이고, 새 파일은 「음력 축까지 보는 기준」이다.
 *   ★두 파일이 겹치는 칸에서 값이 다르면 **출처가 움직였다**는 뜻이고, 그건 사건이다(K7). */
const LUNAR = JSON.parse(readFileSync(join(ROOT, 'tests/fixtures/external/kasi-lunar-1940-2030.json'), 'utf8'));

test('K7 ★the refetch reproduces the old fixture exactly — the source did not move', () => {
  assert.equal(LUNAR.count, 33238);
  assert.equal(LUNAR.days.length, LUNAR.count);
  const by = new Map(LUNAR.days.map((d) => [d.date, d]));
  let checked = 0;
  for (const o of fx.days) {
    const n = by.get(o.date);
    assert.ok(n, `refetch is missing ${o.date}`);
    assert.equal(n.stem, o.stem, `${o.date}: stem`);
    assert.equal(n.branch, o.branch, `${o.date}: branch`);
    assert.equal(n.secha, o.secha, `${o.date}: secha`);
    assert.equal(n.wolgeon, o.wolgeon, `${o.date}: wolgeon`);
    checked++;
  }
  assert.equal(checked, 33238, 'every day of the 1940..2030 fixture must be reproduced');
});

test('K8 ★the old span is now OBSERVED as leap, not inferred — 963 blanks = 963 leap days', () => {
  /* 0183 은 옛 구간 378 을 「같은 모양이니 같은 원인」으로 **추론**했고, 그것이 추론임을 적었다.
   *   이제 그 칸이 관측이다. ★추론과 관측을 같은 글씨로 쓰지 않기 위해 이 잠금이 있다. */
  // 한글 리터럴 금지(불변 #1) ⇒ K6 과 같은 방법: 값의 빈도로 평달/윤달을 가른다.
  const freq = new Map();
  for (const d of LUNAR.days) freq.set(d.lunLeapmonth, (freq.get(d.lunLeapmonth) || 0) + 1);
  assert.equal(freq.size, 2, 'the leap flag must have exactly two values');
  const [plain, rare] = [...freq].sort((a, b) => b[1] - a[1]).map(([v]) => v);
  assert.ok(freq.get(plain) > freq.get(rare) * 10, 'leap days must be the rare value');

  const leapDates = LUNAR.days.filter((d) => d.lunLeapmonth === rare).map((d) => d.date);
  const blankDates = LUNAR.days.filter((d) => !d.wolgeon).map((d) => d.date);
  assert.equal(leapDates.length, 963, 'leap days across 1940..2030');
  assert.deepEqual(blankDates, leapDates, 'blank wolgeon must be exactly the leap days (Jaccard 1.0)');

  // ★옛 구간(1975~2009)만 따로 — 여기가 「추론 378」이 있던 자리다.
  const inOld = (d) => d.date >= '1975-01-01' && d.date <= '2009-12-31';
  const oldLeap = LUNAR.days.filter((d) => inOld(d) && d.lunLeapmonth === rare).length;
  const oldBlank = LUNAR.days.filter((d) => inOld(d) && !d.wolgeon).length;
  assert.equal(oldLeap, 378);
  assert.equal(oldBlank, 378);

  // 윤달은 **달 단위 덩어리**다 — 33 개 달. (일 단위로만 세면 덩어리 구조를 안 본다.)
  const monthsSet = new Set(LUNAR.days.filter((d) => d.lunLeapmonth === rare)
    .map((d) => `${d.lunYear}-${String(d.lunMonth).padStart(2, '0')}`));
  assert.equal(monthsSet.size, 33, 'leap months (not days) across the span');
});

test('K9 ★the lunar fields are complete — an empty cell would silently become a wrong date', () => {
  /* 음력→양력 변환표의 자격은 「빈 칸이 없다」이다(02장 §4). 비면 그 날은 변환 불가고,
   *   그것을 모르고 쓰면 **조용히 다른 날**이 된다. */
  const bad = LUNAR.days.filter((d) => !d.lunYear || !d.lunMonth || !d.lunDay);
  assert.deepEqual(bad.map((d) => d.date).slice(0, 5), []);
  assert.equal(bad.length, 0);
  // 표의 창 — 이 범위 밖은 `calendar: unknown` 이다(02장 §4). 창을 값으로 든다.
  assert.equal(LUNAR.days[0].date, '1940-01-01');
  assert.equal(LUNAR.days[LUNAR.days.length - 1].date, '2030-12-31');
});
