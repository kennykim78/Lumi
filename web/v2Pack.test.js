/**
 * `web/v2Pack.js` 잠금 — ★**로더가 나른 것이 디스크에 있는 것과 같은가**(판정 `0273` ■1-②).
 *
 * ★**대조군은 로더를 안 거친다**(상수 ⑩) — `fs.readFileSync` 로 **따로** 읽어 바이트로 댄다.
 *   ⛔로더를 불러 기대값을 만들면 「같은 코드로 같은 답」이라 0 을 잠근다.
 *
 * ★**전송은 stub 이 한다 — 그리고 stub 은 멍청해야 한다.**
 *   Node 의 `fetch` 는 `file:` 을 **안 읽는다**. 그래서 `globalThis.fetch` 를 갈아 끼우는데,
 *   그 stub 은 ★**달라는 경로를 그대로 찾아보고 없으면 404** 만 한다(경로를 고쳐 주지 않는다).
 *   ⇒ 로더가 **경로를 틀리면 stub 이 404 를 주고 로더는 `null` 을 내며 이 잠금이 운다**.
 *   ⛔stub 이 똑똑해지면(확장자 붙이기·폴더 추측) 그 순간 이 잠금은 **경로를 안 보게 된다**.
 *
 * ⚠️★**이 잠금이 안 보는 것**: **진짜 브라우저의 정적 서빙**. `.vercelignore` 가 `content/` 를
 *   **지킨다는 것은 읽어서 확인**했지만(⛔`api/`·`sql/`·`cron/` 만 뺀다), **배포에서 실제로 실리는지는 안 봤다**.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { V2_PACKS, V2_LOCALES, v2PackUrl, loadV2Pack, loadTalkPack, loadKeepPack, loadDecideTalkPack, _resetV2Cache } from './v2Pack.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** ★멍청한 stub — 달라는 경로 그대로 찾아보고, 없으면 404. ⛔고쳐 주지 않는다. */
function diskFetch() {
  const calls = [];
  const fn = async (url) => {
    const p = fileURLToPath(url);
    calls.push(p);
    if (!existsSync(p)) return { ok: false, status: 404, json: async () => null };
    const text = readFileSync(p, 'utf8');
    return { ok: true, status: 200, json: async () => JSON.parse(text) };
  };
  fn.calls = calls;
  return fn;
}

/**
 * ⚠️★**`await fn()` 이어야 한다 — 이 자리에서 하네스가 두 번 거짓말했다**(`0274` 실측).
 * 앞 판은 `try { return fn(); } finally { … }` 였는데, `fn` 이 **async** 라 `finally` 가
 * **promise 를 돌려주는 순간** 돌아 버린다 ⇒ 첫 `await` 뒤에는 stub 이 **이미 걷혀 있었다**.
 * 증상: `V1` 이 `step` 만 통과하고 `report` 부터 `null`(진짜 `fetch` 가 `file:` 을 못 읽는다) ·
 *      `V6` 은 `finally` 의 `_resetV2Cache()` 가 두 호출 **사이**에 끼어 캐시가 빈다.
 * ⇒ ★**로더는 멀쩡했고 자가 틀렸다.** 「빨강 = 대상 결함」이 아니다(상수: 대상이 아니라 측정기가 틀릴 수 있다).
 */
async function withFetch(stub, fn) {
  const prev = globalThis.fetch;
  globalThis.fetch = stub;
  _resetV2Cache();
  try { return await fn(); } finally { globalThis.fetch = prev; _resetV2Cache(); }
}

/** ⛔대조군 — 로더를 **안 거치고** 디스크에서 직접 읽는다. */
function readFromDisk(name, locale = 'ko') {
  return JSON.parse(readFileSync(join(ROOT, 'content', locale, '_v2', `${name}.json`), 'utf8'));
}

test('V1 ★★loader output is byte-identical to a disk read that never touched the loader', async () => {
  const stub = diskFetch();
  await withFetch(stub, async () => {
    for (const locale of V2_LOCALES) for (const name of V2_PACKS) {
      const viaLoader = await loadV2Pack(name, locale);
      assert.ok(viaLoader, `loader returned null for '${name}'`);
      const fromDisk = readFromDisk(name, locale);
      assert.equal(JSON.stringify(viaLoader), JSON.stringify(fromDisk),
        `pack '${name}' differs between the loader and a direct disk read`);
    }
  });
  assert.equal(stub.calls.length, V2_PACKS.length * V2_LOCALES.length, 'the loader did not fetch exactly one file per pack and locale');
});

test('V2 the packs are flat string maps, and the counts are what the pack README says', () => {
  // ★수를 여기 박는 이유: 팩이 통째로 갈리면 배관만 초록인 채 내용이 바뀐 것을 못 본다.
  //   ⚠️이 수가 움직이면 **팩이 다시 생성된 것**이고, 그때 09장·08장 키 공간을 같이 읽어야 한다.
  /* ★★**슬롯 팩 셋 ↔ 손으로 앉힌 둘**(2026-09-22 · `0286`): 아래 셋은 `0253-pack-seat` **생성물**이고
     `ganji`(04장 이름 표 스물둘) · `board`(09장 §4 문구 한 줄)는 **슬롯 예산 밖**이다.
     ⇒ 「자리 **405**」 항등은 **셋의 합**으로만 성립한다 — 폴더를 통째로 세면 조용히 428 이 된다
     (`0255-budget-units` 의 `SLOT_PREFIXES`·`nonSlot` 과 **같은 가름**). */
  /* ★step **229 → 219**(2026-09-22 · `0288` 마이그레이션) — 09장이 궁합 ① 끌림 열 줄을 접었고
     팩이 **장의 주소로 옮겨 왔다**. ⇒ 슬롯 합 415 → **405**(장 §2 72행이 적은 그 수). */
  /* ★board **1 → 2**(2026-09-26 · `0303 §2` 3) — 보드 렌즈 ② 「기울지 않았다」 줄이 들어왔다
     (차 0 은 「없음」이 아니라 **기울지 않았다는 사실**이다 · 09장 §2-e). 슬롯 예산 밖은 그대로다. */
  /* ★ganji **22 → 44**(2026-09-28 · `0309 §3 3-a`) — 04장 §2·§3 의 십성 10 · 십이운성 12 이름이 들어왔다
     (글자 대조는 `web/v2ReportWords.test.js` W3 이 04장과 댄다). */
  /* ★step **219 → 221**(2026-09-29 · `0317 §5 A`) — 09장 §2 가 uncertain null 칸 둘을 **행 끝에** 붙였다
     (`step.signal-interp.85` · `step.final.14` · 기존 키 번호 이동 0) ⇒ 슬롯 합 405 → **407**(장 §2 72행).
     ★step **221 → 206**(2026-10-01 · `0332 §3` B3) — 09장 §2 49행이 궁합 ②③④ 의 `{signal}` 15 칸을
     화면에서 내렸다(`step.signal-interp.13~27`) ⇒ 슬롯 합 407 → **392**(장 §2 74행).
     ★step **206 → 207** · report **36 → 38**(2026-10-20 · 09장 §2 :75 · `0364 §11`) — `{daeun}` 행 끝 leap-unknown 한 칸
     (`step.daeun.9`) + 리포트 `r_calendar.3` · `r_judgment.leap` ⇒ 슬롯 합 392 → **395**. */
  /* ★board **2 → 3**(2026-11-02 · `0393 §2-4` C (135)) — 보드 렌즈 ② 윤달 몰라요 사유 문장 한 줄(손으로 앉힌 팩 · 슬롯 예산 밖 그대로). */
  // W2: 판정 불가를 동점과 구분하는 board.roleUnavailable 1키 추가(독립 전후표).
  const added = JSON.parse(readFileSync(new URL('../tools/measure/fixtures/0451-couple-copy.json', import.meta.url), 'utf8'))
    .filter(r=>r.file==='content/ko/_v2/board.json' && r.before===null);
  assert.deepEqual(added.map(r=>r.key), ['board.roleUnavailable']);
  // 0451③ 검토 지적 반영으로 뒤 회차가 이 줄을 다시 썼다.
  assert.equal(readFromDisk('board')[added[0].key], '입력한 정보로는 서로의 사주를 기준으로 궁합을 비교하기 어려워요. 궁합이 나쁘다는 뜻은 아니에요. 생일 정보를 확인하거나 다른 항목을 살펴봐요.');
  /* ★couplealt(2026-12-14 · design_1213b (f)) — 궁합 면 문장의 다른 표현. 손으로 앉힌 팩 · 슬롯 예산 밖.
     질문 7 칸 × 2 = 14. */
  const ALT_COUNT = 248;
  const want = { step: 207, report: 38, tarot: 150, ganji: 44, board: 3 + added.length, couplealt: ALT_COUNT };
  const SLOT_PACKS = ['step', 'report', 'tarot'];
  let total = 0;
  let nonSlot = 0;
  for (const name of V2_PACKS) {
    const pack = readFromDisk(name);
    assert.equal(Array.isArray(pack), false, `'${name}' is an array — expected a flat map`);
    for (const [k, v] of Object.entries(pack)) {
      assert.equal(typeof k, 'string');
      assert.equal(typeof v, 'string', `'${name}' key '${k}' is not a string value`);
    }
    assert.equal(Object.keys(pack).length, want[name], `'${name}' key count moved`);
    /* ★키 이름의 접두가 팩 이름과 같아야 **가름이 뜻을 갖는다**(⛔`board` 안에 `step.` 키가 있으면 안 된다). */
    for (const k of Object.keys(pack)) {
      assert.ok(k.startsWith(`${name}.`), `'${name}' holds a foreign key '${k}'`);
    }
    if (SLOT_PACKS.includes(name)) total += Object.keys(pack).length;
    else nonSlot += Object.keys(pack).length;
  }
  assert.equal(total, 395, 'total v2 slot key count moved from 395 — re-read the pack README and 09/08장');
  assert.equal(nonSlot, 47 + added.length + ALT_COUNT, '슬롯 밖 팩 수 — 간지 44 + 기존 보드 3 + W2 판정 불가 1 + 궁합 다른 표현');
});

test('V3 ★unknown name or locale throws — it does not fall back to something plausible', () => {
  /* ★「모르면 터진다」(CLAUDE.md 규율 4) — 추측으로 채운 폴백이 조용한 오답을 만든다. */
  assert.throws(() => v2PackUrl('nope'), /unknown pack/);
  assert.throws(() => v2PackUrl('step', 'fr'), /unknown locale/);
  assert.throws(() => loadV2Pack('step', 'fr'), /unknown locale/);
  assert.throws(() => loadV2Pack('README'), /unknown pack/);        // 같은 폴더지만 팩이 아니다
  assert.deepEqual([...V2_LOCALES], ['ko', 'vi', 'en', 'ja', 'ru', 'zh-Hans']);
  /* ★둘이 늘었다(`0286`) — `ganji` 는 04장 간지 표기 · `board` 는 09장 §4 후보 0 문구. */
  assert.deepEqual([...V2_PACKS], ['step', 'report', 'tarot', 'ganji', 'board', 'couplealt']);
});

test('V4 the built path is exactly content/<locale>/_v2/<name>.json', () => {
  const p = fileURLToPath(v2PackUrl('step'));
  assert.equal(normalize(p), normalize(join(ROOT, 'content', 'ko', '_v2', 'step.json')));
  const vi = fileURLToPath(v2PackUrl('step', 'vi'));
  assert.equal(normalize(vi), normalize(join(ROOT, 'content', 'vi', '_v2', 'step.json')));
});

test('V5 a missing file yields null — environment failure is not a throw', async () => {
  /* ★stub 이 무조건 404 → 로더는 `null`. ⛔던지면 부르는 쪽이 빈 화면을 고를 수 없다. */
  const always404 = async () => ({ ok: false, status: 404, json: async () => null });
  await withFetch(always404, async () => {
    assert.equal(await loadV2Pack('step'), null);
  });
  const badJson = async () => ({ ok: true, status: 200, json: async () => { throw new Error('bad json'); } });
  await withFetch(badJson, async () => {
    assert.equal(await loadV2Pack('step'), null);
  });
  const notAMap = async () => ({ ok: true, status: 200, json: async () => [1, 2, 3] });
  await withFetch(notAMap, async () => {
    assert.equal(await loadV2Pack('step'), null, 'an array was accepted as a pack');
  });
});

test('V6 the same pack is fetched once — the cache is a cache, not a second path', async () => {
  const stub = diskFetch();
  await withFetch(stub, async () => {
    const a = await loadV2Pack('step');
    const b = await loadV2Pack('step');
    assert.equal(stub.calls.length, 1, 'the loader fetched twice for one pack');
    assert.equal(a, b, 'the two calls returned different objects');
  });
});

test('V7 cache entries are separate for Korean and Vietnamese packs', async () => {
  const stub = diskFetch();
  await withFetch(stub, async () => {
    const ko = await loadV2Pack('step');
    const vi = await loadV2Pack('step', 'vi');
    assert.deepEqual(ko, readFromDisk('step', 'ko'));
    assert.deepEqual(vi, readFromDisk('step', 'vi'));
    assert.notDeepEqual(ko, vi);
    assert.equal(await loadV2Pack('step', 'vi'), vi);
    assert.equal(stub.calls.length, 2);
  });
});

test('V8 a pack the language does not have comes from Korean; a server error does not', async () => {
  const disk = diskFetch();
  const without = async (url) => (fileURLToPath(url).includes(join('content', 'vi'))
    ? { ok: false, status: 404, json: async () => null } : disk(url));
  await withFetch(without, async () => {
    assert.deepEqual(await loadV2Pack('step', 'vi'), readFromDisk('step'));
    assert.deepEqual(await loadTalkPack('vi'), await loadTalkPack('ko'));
    assert.deepEqual(await loadKeepPack('vi'), await loadKeepPack('ko'));
    assert.deepEqual(await loadDecideTalkPack('vi'), await loadDecideTalkPack('ko'));
  });
  const calls = [];
  const broken = async (url) => { calls.push(url); return { ok: false, status: 500, json: async () => null }; };
  await withFetch(broken, async () => {
    assert.equal(await loadV2Pack('step', 'vi'), null);
    assert.equal(await loadKeepPack('vi'), null);
  });
  assert.equal(calls.length, 2, 'a server error must not be answered with another language');
});

test('V9 a language that has the pack gets its own file', async () => {
  const stub = diskFetch();
  await withFetch(stub, async () => {
    for (const locale of ['en', 'ja', 'ru', 'zh-Hans', 'vi']) {
      assert.ok(await loadTalkPack(locale), locale);
      assert.ok(stub.calls.at(-1).includes(join('content', locale, '_talk')), locale);
    }
    await loadKeepPack('en');
    assert.ok(stub.calls.at(-1).endsWith(join('content', 'en', '_talk', 'keep.json')));
  });
});
