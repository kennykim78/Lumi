/**
 * `web/v2ReportPin.js` 잠금 — ★★**얼린 답이 안 녹는다**(15장 §0-1 · 판정 `0290` §2-①).
 *
 * ★★**대조군은 「값」이 아니라 「호출」과 「바깥의 변화」다**(15장 §0-1-2 가 못 박았다):
 *   > 「재열람이 엔진을 안 부른다」는 **값으로 못 잡는다** — 같은 값이 나와도 재계산이면 v2 가 아니다.
 *   ⇒ 잠금 둘: ① **엔진 호출 수 0** ② **엔진 쪽 값을 흔들어도 저장본이 안 움직인다**(+ 새 리포트는 움직인다).
 *
 * ⚠️★**이 자가 못 보는 것**: 진짜 브라우저의 `localStorage`(가짜 저장소로 돈다) · DOM·CSS ·
 *   **진짜 엔진 모듈의 상수를 바꾸는 판**(그건 셸 뮤테이션 축이고 보고 `§A` 에 따로 적는다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { judgeToday } from '../engine/judge.js';
import { ENGINE_VERSION } from '../engine/version.js';
import { reportTexts } from './screens/v2-report-sections.js';
import {
  openReport, readPin, savePinOnce, pinKey, packHash, KEY_PREFIX, _resetMemory,
} from './v2ReportPin.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const REPORT_PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/report.json'), 'utf8'));
const GANJI_PACK = JSON.parse(readFileSync(join(ROOT, 'content/ko/_v2/ganji.json'), 'utf8'));
const I18N = JSON.parse(readFileSync(join(ROOT, 'i18n/ko.json'), 'utf8'));
const EL = (el) => I18N.element[el];

const ME = { birth: '1990-05-17', hour: 10 };
const WHEN = '2026-01-02';

function fakeStorage() {
  const map = new Map();
  return {
    map,
    get length() { return map.size; },
    key(i) { return [...map.keys()][i] ?? null; },
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
  };
}
function withStorage(store, fn) {
  const had = Object.prototype.hasOwnProperty.call(globalThis, 'localStorage');
  const prev = globalThis.localStorage;
  globalThis.localStorage = store;
  _resetMemory();
  try { return fn(); } finally {
    if (had) globalThis.localStorage = prev; else delete globalThis.localStorage;
    _resetMemory();
  }
}

/** 화면 글자 전체의 지문 — ⛔키가 아니라 **글자**를 댄다(키를 대면 당연한 것만 잡힌다). */
function glyphHash(trace, pin) {
  const rows = reportTexts(REPORT_PACK, trace, GANJI_PACK, EL, pin);
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex');
}

/** 엔진 자리에 **스파이**를 끼운다 — 부른 횟수를 센다(⛔값으로 안 묻는다). */
function spyJudge(impl = judgeToday) {
  const calls = [];
  const fn = (input, opts) => { calls.push(input); return impl(input, opts); };
  fn.calls = calls;
  return fn;
}

test('RP1 ★키 꼴은 `lumi:v2report:<생일>[:h<생시>]:<날짜>` — ⛔`lumi:` 를 벗어나지 않는다(삭제가 잡는다)', () => {
  assert.equal(pinKey(ME, WHEN), 'lumi:v2report:1990-05-17:h10:2026-01-02');
  assert.equal(pinKey({ birth: '1985-12-24' }, WHEN), 'lumi:v2report:1985-12-24:2026-01-02');
  assert.equal(KEY_PREFIX, 'lumi:v2report');
  assert.ok(pinKey(ME, WHEN).startsWith('lumi:'), '★삭제가 훑는 접두를 벗어났다');
  /* ★사람이 키에 **들어 있다** ⇒ `plan`·`action` 의 (104) 부채가 여기엔 애초에 없다. */
  assert.notEqual(pinKey(ME, WHEN), pinKey({ birth: '1985-12-24' }, WHEN));
  assert.notEqual(pinKey(ME, WHEN), pinKey({ birth: ME.birth }, WHEN), '★생시가 키에서 빠졌다');
  assert.throws(() => pinKey({ birth: 'nope' }, WHEN), /birth must be/);
  assert.throws(() => pinKey(ME, '20260102'), /when must be/);
});

test('RP2 ★★첫 열람이 박고 · 재열람은 **엔진을 안 부른다**(호출 0 · 15장 §0-1 ③)', () => {
  withStorage(fakeStorage(), () => {
    const judge = spyJudge();
    const first = openReport(ME, WHEN, { judge, packs: { report: REPORT_PACK }, savedAt: WHEN });
    assert.equal(first.fresh, true);
    assert.equal(first.engineCalls, 1, '★첫 열람이 계산을 안 했다');
    assert.equal(judge.calls.length, 1);

    const again = openReport(ME, WHEN, { judge });
    assert.equal(again.fresh, false, '★재열람인데 새로 박았다');
    assert.equal(again.engineCalls, 0, '★재열람이 엔진을 불렀다 — 그건 v2 가 아니다');
    assert.equal(judge.calls.length, 1, `★엔진 호출이 ${judge.calls.length} — 재열람에서 늘었다`);
    /* ★박힌 것: 엔진 판 · 트레이스 통째 · 지문(판 번호는 **없다** — 팩에 그 정본이 없다). */
    assert.equal(again.pin.engineVersion, ENGINE_VERSION);
    assert.ok(again.pin.trace && again.pin.trace.judgment, '★트레이스가 통째로 안 박혔다');
    assert.equal(again.pin.packVersions, null, '★없는 판 번호를 지어냈다');
    assert.equal(again.pin.packHash.report, packHash(REPORT_PACK));
  });
});

test('RP3 ★★★엔진 값을 흔들어도 **저장본은 안 움직인다** · 새 리포트는 **움직인다**(대조군)', () => {
  withStorage(fakeStorage(), () => {
    /* ⓐ 진짜 엔진으로 한 번 박는다. */
    const pinned = openReport(ME, WHEN, { judge: spyJudge(), packs: { report: REPORT_PACK }, savedAt: WHEN });
    const before = glyphHash(pinned.trace, pinned.pin);

    /* ⓑ ★**엔진 쪽 값을 흔든다** — 같은 입력에 **다른 답**을 내는 자를 끼운다(뮤테이션 대역).
       ⛔트레이스를 손으로 만들지 않는다: 진짜 트레이스를 받아 **판단 한 층**을 뒤집는다. */
    const bent = (input, opts) => {
      const t = judgeToday(input, opts);
      t.today.favor = { ...t.today.favor, band: t.today.favor.band === 'hard' ? 'good' : 'hard' };
      return t;
    };

    /* ⓒ 재열람 — **엔진이 흔들렸어도** 글자가 같다. */
    const reopened = openReport(ME, WHEN, { judge: spyJudge(bent) });
    assert.equal(reopened.engineCalls, 0, '★재열람이 흔들린 엔진을 불렀다');
    assert.equal(glyphHash(reopened.trace, reopened.pin), before, '★★얼린 답이 녹았다 — 핀이 아니다');

    /* ⓓ ★**대조군** — 아직 안 박힌 날(새 리포트)은 흔들린 엔진을 타서 **달라진다**.
       ⛔이게 없으면 ⓒ 의 「같다」는 「자가 아무것도 안 본다」와 구별되지 않는다. */
    const other = '2026-01-03';
    const fresh = openReport(ME, other, { judge: spyJudge(bent), packs: { report: REPORT_PACK }, savedAt: other });
    const straight = judgeToday({ ...ME, when: other }, {});
    straight.when = other;
    assert.equal(fresh.engineCalls, 1);
    assert.notEqual(glyphHash(fresh.trace, fresh.pin), glyphHash(straight, fresh.pin),
      '★엔진을 흔들었는데 새 리포트가 그대로다 — 뮤테이션이 무작동이다');
  });
});

test('RP4 ★핀은 **한 번만** 박힌다 — 두 번째 열람이 덮어쓰지 않는다(리포트는 기록이다)', () => {
  withStorage(fakeStorage(), () => {
    const first = savePinOnce(ME, WHEN, { mark: 'first', judgment: {} }, { savedAt: WHEN });
    assert.equal(first.kept, false);
    const second = savePinOnce(ME, WHEN, { mark: 'second', judgment: {} }, { savedAt: WHEN });
    assert.equal(second.kept, true, '★두 번째가 덮어썼다 — 그때의 계산이 아니게 된다');
    assert.equal(second.pin.trace.mark, 'first');
    assert.equal(readPin(ME, WHEN).trace.mark, 'first');
    /* ★다른 날·다른 사람은 **다른 레코드**다. */
    assert.equal(readPin(ME, '2026-01-03'), null);
    assert.equal(readPin({ birth: '1985-12-24' }, WHEN), null);
  });
});

test('RP5 ★★핀 줄의 갈래 둘 — 엔진 판이 있으면 「그때의 계산」 · 없으면 **옛 레코드**(15장 §0-1 ④)', () => {
  withStorage(fakeStorage(), () => {
    const pinned = openReport(ME, WHEN, { judge: spyJudge(), packs: { report: REPORT_PACK }, savedAt: WHEN });
    const rows = reportTexts(REPORT_PACK, pinned.trace, GANJI_PACK, EL, pinned.pin);
    const pin = rows.find((r) => r.id === 'pin');
    assert.equal(pin.skipped, false, '★핀이 있는데 핀 줄이 안 섰다');
    assert.equal(pin.lines[0].key, 'report.r_pin.1');
    /* ★자리표시가 **레코드 값**으로 찼다 — ⛔지금 값이 아니다. */
    assert.deepEqual(pin.lines[0].unfilled, [], `★핀 줄에 빈 자리가 남았다 — ${pin.lines[0].text}`);
    assert.ok(pin.lines[0].text.includes(ENGINE_VERSION), '★엔진 판이 글자에 안 들어갔다');

    /* ⓑ 엔진 판이 **없던** 레코드 — 갈래가 갈린다(⛔재계산 0). */
    const legacy = { ...pinned.pin, engineVersion: null };
    const legacyRows = reportTexts(REPORT_PACK, pinned.trace, GANJI_PACK, EL, legacy);
    assert.equal(legacyRows.find((r) => r.id === 'pin').lines[0].key, 'report.r_pin.2');

    /* ⓒ 핀이 **아예 없으면** 섹션째 없다 — ⛔「저장했다」를 지어내지 않는다. */
    const none = reportTexts(REPORT_PACK, pinned.trace, GANJI_PACK, EL, null);
    assert.equal(none.find((r) => r.id === 'pin').skipped, true);
  });
});

test('RP6 ★가득 차거나 막히면 **말한다** — ⛔오래된 리포트를 조용히 안 지운다(15장 §0-1-1)', () => {
  /* ⚠️★**탐침은 통과시키고 진짜 쓰기에서만 터뜨린다** — 다 막으면 「차단」과 「가득 참」이 **구별되지 않는다**
     (첫 판이 그래서 「storage blocked」를 냈다 · 자가 두 사실을 한 통에 넣던 자리다). */
  const full = {
    get length() { return 0; }, key() { return null; }, getItem() { return null; },
    setItem(k) {
      if (String(k).startsWith('lumi:v2report')) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
    },
    removeItem() {},
  };
  withStorage(full, () => {
    const out = openReport(ME, WHEN, { judge: spyJudge(), packs: { report: REPORT_PACK }, savedAt: WHEN });
    assert.equal(out.saved, false, '★저장이 안 됐는데 됐다고 한다');
    assert.equal(out.reason, 'QuotaExceededError', '★왜 못 저장했는지를 안 말한다');
    /* ★그래도 **화면은 선다** — 트레이스는 손에 있다(⛔빈 화면이 되지 않는다). */
    assert.ok(out.trace && out.trace.judgment);
  });
  /* ⛔깨진 값은 **고쳐 쓰지 않는다**(버린다). */
  const broken = fakeStorage();
  withStorage(broken, () => {
    broken.map.set(pinKey(ME, WHEN), 'not json');
    assert.equal(readPin(ME, WHEN), null);
    broken.map.set(pinKey(ME, WHEN), '{"engineVersion":"1.0.0"}');
    assert.equal(readPin(ME, WHEN), null, '★트레이스 없는 레코드를 핀으로 읽었다');
  });
});
