/**
 * (205b) 설정 읽기 한 번 — 판정 `0402 §3-2` 행 Q1-205b 잠금 S1~S5 + 부팅 순서 B1·B2.
 *
 * 규칙: `locale/<dir>/config.json` 은 **나라별 한 약속**(`readCountryConfig` · web/flags.js)으로 읽는다.
 *   `loadFlags`(boot) 와 `getMinAge`(온보딩 · 설정 · 손님 문) 가 둘 다 그 약속을 쓴다 → 부팅당 요청 1.
 *   시간 제한 = `FLAGS_FETCH_TIMEOUT_MS`(값 그대로) 이고 **본문 `res.json()` 까지** 그 안이다.
 *   실패 · 시간 초과면 각자 지금 폴백(`DEFAULT_FLAGS` · `fallbackMinAge`).
 * 시간 = node:test mock.timers(실제 3 초를 기다리지 않는다).
 * 기대값은 구현을 베끼지 않는다: 폴백 하한 = `fallbackMinAge`(정의값 잠금은 joinAgeFallback J1) + 숫자 13/16 을 따로 박는다 ·
 *   config 값 = 이 파일이 만든 가짜 config(합성 minAge 15 — 폴백 13/16 과 갈리는 값).
 * 못 보는 것: 실브라우저 요청 수 · 시작 시각 차 · 빈 화면 시간(A1~A6 = 브라우저 층 · `_workspace/0402/Q1-205b/`) ·
 *   join.html 부팅 순서(이 행 밖) · VN 실설정 파일 값.
 * 상한 3,500ms 의 근거(판정 0402 §3-1 · 총괄 §60 수락): 「3초 안」은 탐색 시작(사용자가 보는 빈 화면) 기준이다.
 *   3,500 = 제한 3000 + HEAD 에서 잰 「i18n + 그리기」 몫 443~507ms. 이 파일(노드 층)은 그 시간을 재지 않는다 —
 *   브라우저 실측(qa-Q2: 재방문 최대 3,405ms · 첫 방문 최대 3,324ms · CPU 부하 판 6회 중 1회 3,523ms)은 `_workspace/0402/qa-Q2/`.
 *   제한 값 3000 은 이 상한을 못 지킬 때에도 코드에서 바꾸지 않고 감독에게 올린다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { loadFlags, flag, _resetFlags, FLAGS_FETCH_TIMEOUT_MS } from './flags.js';
import { getMinAge, fallbackMinAge } from './settingsStore.js';
import { initI18n, getCountry } from './i18nClient.js';

/** 보류가 영영 안 끝나는 판(되돌린 구현)은 실제 시간 상한으로 그 이름 빨강(대기로 초록을 만들지 않는다 · 통과 판은 ms 단위). */
const CAP = { timeout: 5000 };
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const isConfig = (u) => String(u).includes('/config.json');
const abortable = (opts, onAbort) => {
  const s = opts && opts.signal;
  if (s) s.addEventListener('abort', onAbort);
};
/** 가짜 config(합성) — 폴백과 갈리게 minAge 15 · 문 켬. */
const CFG = Object.freeze({ minAge: 15, features: { v2CoupleDoor: true } });
const okRes = (cfg = CFG) => ({ ok: true, json: async () => cfg });

/** fetch 를 갈아 끼우고 config 요청만 센다. */
function withFetch(t, impl) {
  const real = globalThis.fetch;
  const seen = [];
  globalThis.fetch = (u, opts = {}) => {
    if (isConfig(u)) seen.push({ u: String(u), opts });
    return impl(u, opts, seen.length);
  };
  t.after(() => { globalThis.fetch = real; _resetFlags(); });
  _resetFlags();
  return seen;
}
const hang = (opts) => new Promise((_, reject) => abortable(opts, () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))));

test('S1 ★동시 두 loadFlags = config 요청 1 · 결과 true 둘(늦은 시간 초과가 앞선 성공을 덮지 않는다)', CAP, async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  // 첫 요청은 바로 성공 · 두 번째 요청이 생기면 영영 보류(signal 로만 끊긴다) — 요청이 둘이면 둘째가 3 초 뒤 기본값으로 덮는다.
  const seen = withFetch(t, (u, opts, n) => (n === 1 ? Promise.resolve(okRes()) : hang(opts)));
  const a = loadFlags('KR');
  const b = loadFlags('KR');
  const ra = await a;
  t.mock.timers.tick(FLAGS_FETCH_TIMEOUT_MS + 1);
  await flush();
  const rb = await b;
  // 값 먼저(덮어쓰기가 있으면 그 문장으로 빨강) · 요청 수 다음.
  assert.equal(ra.v2CoupleDoor, true, '앞 호출 결과');
  assert.equal(rb.v2CoupleDoor, true, '★뒤 호출 결과(시간 초과 폴백 false 로 덮이면 안 된다)');
  assert.equal(flag('v2CoupleDoor'), true, '★캐시(flag) 가 시간 초과 뒤에도 성공 값');
  assert.equal(seen.length, 1, `★config 요청 ${seen.length} — 한 약속이면 1`);
});

test('S2 loadFlags 뒤 getMinAge = config 요청 추가 0 · 값 = config', CAP, async (t) => {
  const seen = withFetch(t, () => Promise.resolve(okRes()));
  await loadFlags('KR');
  const n = await getMinAge('KR');
  assert.equal(seen.length, 1, `★config 요청 ${seen.length} — getMinAge 가 같은 약속을 쓰면 1`);
  assert.equal(n, CFG.minAge);
});

test('S3 ★머리는 바로 · 본문이 4 초 늦으면 제한 시각(3 초)에 폴백(본문 읽기도 제한 안)', CAP, async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const seen = withFetch(t, (u, opts) => Promise.resolve({
    ok: true,
    json: () => new Promise((resolve, reject) => {
      setTimeout(() => resolve(CFG), 4000);
      abortable(opts, () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })));
    }),
  }));
  let settled = null;
  loadFlags('KR').then((v) => { settled = { v }; }, (e) => { settled = { e }; });
  await flush();
  assert.equal(seen.length, 1);
  t.mock.timers.tick(FLAGS_FETCH_TIMEOUT_MS - 1);
  await flush();
  assert.equal(settled, null, '제한 전엔 기다린다');
  t.mock.timers.tick(1);
  await flush();
  assert.ok(settled, '★제한 시각에 끝나야 한다(본문 읽기가 무보호면 4 초까지 빈 화면)');
  assert.equal(settled.e, undefined, '던지지 않는다');
  assert.equal(settled.v.v2CoupleDoor, false, '시간 초과 = 기본값(문 꺼짐 · v1)');
  t.mock.timers.tick(2000); // 본문이 뒤늦게 와도
  await flush();
  assert.equal(flag('v2CoupleDoor'), false, '늦은 본문이 판을 뒤집지 않는다');
  assert.equal(await getMinAge('KR'), fallbackMinAge('KR'), '같은 약속 = 시간 초과 → 하한도 폴백');
});

for (const [country, want] of [['KR', 13], ['VN', 16]]) {
  test(`S4 ★시간 초과 뒤 getMinAge(${country}) = ${want}(폴백) · config 요청 추가 0`, CAP, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const seen = withFetch(t, (u, opts) => hang(opts));
    const p = loadFlags(country);
    await flush();
    t.mock.timers.tick(FLAGS_FETCH_TIMEOUT_MS);
    await flush();
    await p;
    const n = await getMinAge(country);
    assert.equal(n, want, `${country} 폴백 하한`);
    assert.equal(n, fallbackMinAge(country), '폴백 = settingsStore 폴백(새 기본값 사본 0)');
    assert.equal(seen.length, 1, `★config 요청 ${seen.length} — 시간 초과 뒤 다시 읽지 않는다(부팅당 1)`);
  });
}

test('S5 정상 판 getMinAge 단독 = config 값 · 뒤 loadFlags 도 요청 추가 0', CAP, async (t) => {
  const seen = withFetch(t, () => Promise.resolve(okRes()));
  assert.equal(await getMinAge('KR'), CFG.minAge, '★config minAge(15) — 폴백 13 이면 config 를 안 읽은 것');
  const f = await loadFlags('KR');
  assert.equal(f.v2CoupleDoor, true);
  assert.equal(seen.length, 1);
});

test('S6 나라별 약속 — KR 과 VN 은 따로 읽는다 · _resetFlags 가 약속을 비운다', CAP, async (t) => {
  const seen = withFetch(t, () => Promise.resolve(okRes()));
  await loadFlags('KR');
  await getMinAge('VN');
  assert.deepEqual(seen.map((s) => /\/locale\/(\w+)\/config\.json/.exec(s.u)[1]), ['kr', 'vn']);
  _resetFlags();
  await getMinAge('KR');
  assert.equal(seen.length, 3, '초기화 뒤엔 새로 읽는다(시험끼리 안 샌다)');
});

/* ── 부팅 순서(판정 §3-2 ②) ─────────────────────────────────────────────
 * boot 는 「initI18n() 호출(await 안 함) → getCountry() → 설정 읽기 시작 → 둘 다 await」.
 * 이 순서는 getCountry 가 initI18n 의 **첫 await 전 동기 구간**에서 정해질 때만 맞다 → B1 이 그 사실을 문다.
 */
test('B1 ★initI18n 을 부른 직후(await 전) getCountry = await 뒤 getCountry', CAP, async (t) => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
  t.after(() => { globalThis.fetch = real; });
  let prev = null;
  for (const lang of ['vi', 'ko', 'vi', 'ko', undefined]) {
    const p = initI18n(lang);
    const early = getCountry();
    await p;
    assert.equal(early, getCountry(), `${lang}: 동기 구간 나라 ${early} ≠ init 뒤 ${getCountry()}`);
    if (lang && prev) assert.notEqual(early, prev, `${lang}: 바로 앞 판 값이 남은 게 아니다(동기 구간에서 새로 정해짐)`);
    prev = early;
  }
});

/** boot() 머리(applyFlagOverrides 앞) — 주석을 지운 코드만. */
function bootHead() {
  const src = readFileSync(fileURLToPath(new URL('./app.js', import.meta.url)), 'utf8');
  const s = src.indexOf('export async function boot() {');
  assert.ok(s >= 0, 'boot() 시작 표지 없음');
  const e = src.indexOf('applyFlagOverrides(', s);
  assert.ok(e > s, 'boot() 머리 끝 표지(applyFlagOverrides) 없음');
  return src.slice(s, e).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/[^\n]*$/gm, '');
}

test('B2 ★boot: 설정 읽기는 initI18n 을 기다리기 전에 시작하고 둘을 함께 기다린다', CAP, () => {
  const head = bootHead();
  const iI = head.indexOf('initI18n(');
  const iL = head.indexOf('loadFlags(getCountry())');
  assert.ok(iI >= 0 && iL >= 0, `표지 없음 initI18n=${iI} loadFlags=${iL}`);
  assert.ok(iI < iL, 'initI18n 호출이 설정 읽기보다 앞(나라가 먼저 정해져야 한다)');
  assert.doesNotMatch(head.slice(0, iL), /\bawait\b/, '★설정 읽기 시작 전에 await 가 있다(i18n 을 다 기다린 뒤 읽기 = 순서 되돌림)');
  assert.match(head.slice(iL), /await\s+Promise\.all\(/, '둘을 함께 기다린다');
});
