/**
 * ★0437 FX-JOIN — **join.html 손님 기기도 국가 설정 플래그를 읽고 나서 그린다**(판정 `0437` §4-1 · §5 C1).
 *
 * 결함: `web/join.js` 의 `boot` 이 `loadFlags` 를 안 불렀다(호출처 = `web/app.js` 하나뿐). 그래서 손님 기기의
 *   `flag()` 는 전부 **코드 기본값**이었다 — 가지에서 보드 넷을 켜도 손님 보드엔 큐 · 이벤트가 안 섰다.
 * 고침: 호스트(`app.js` boot)와 **대칭** — `initI18n()` 과 `loadFlags(getCountry())` 를 나란히 띄우고 둘 다 기다린 뒤 그린다.
 *
 * ⚠️**이 잠금이 보는 것 / 안 보는 것**(관측 대상 조항):
 *   · **본다** — `boot()` 가 첫 그리기(`document.getElementById('app')`)에 닿는 순간 `isFlagsLoaded()` 가 참인가 ·
 *     그 순간 `flag()` 가 **가짜 config 의 값**(코드 기본값과 반대로 둔 값)을 주는가 · config 요청이 **한 번**인가
 *     (연령 하한 `getMinAge` 와 플래그가 같은 약속을 나눠 쓴다 — 두 번이면 대칭이 아니라 중복이다).
 *   · ⛔**안 본다** — 실렌더 · 실제 화면이 바뀌는지(그건 `tools/measure/0437-join-flags.mjs` 전후 대조 원자료) ·
 *     config 지연/실패 판의 첫 그리기 시각(3 초 상한은 `flags.js` 몫 · 여기서 안 잰다) · `applyFlagOverrides`(join 에 안 넣었다).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boot } from './join.js';
import { flag, isFlagsLoaded, _resetFlags, parseFeatures } from './flags.js';
import { t, getCountry } from './i18nClient.js';

const DEFAULT_FLAGS = parseFeatures(null); // 코드 기본값(설정 없음 판)
const COUNTRY_DIR = { KR: 'kr', VN: 'vn' }; // flags.js 의 나라 → 폴더(독립 재기술 — 읽기 키 직접 색인 0)
const I18N_PROBE = 'app.name'; // ko.json 에 실재하는 키 — 사전이 풀리기 전엔 t() 가 키 자체를 돌려준다

test('J1 — 손님 boot 은 국가 설정 플래그를 읽은 뒤 첫 그리기에 닿는다', async () => {
  _resetFlags();
  /* 기본값과 **반대**로 둔다 — 기본값이 그대로 새면 빨개지게. */
  const FLIP = ['boardQueue', 'boardEvent', 'discoveryWhyEnabled'];
  const configUrls = [];
  /* ★J1-W(0438) — config 응답은 **i18n 사전이 풀린 뒤에** 풀린다(명시적 deferred · 고정 지연/타이머 경주 0).
   *   사전이 풀렸는지는 t() 가 프로브 키를 실제 문장으로 돌려주는지로 본다. 이 확인은 setImmediate 한 바퀴씩(조건 대기)
   *   돌기 때문에, boot 이 await 없이 사전 뒤 곧장 그리기로 넘어가는 판(J-M1)은 그 마이크로태스크 안에서 그리기에 닿아
   *   config 가 아직 안 풀린 채 → 빨강. 제대로 기다리는 판은 gate 가 열릴 때까지 그리기에 안 닿는다. */
  let openGate;
  const gate = new Promise((resolve) => { openGate = resolve; });
  assert.equal(t(I18N_PROBE), I18N_PROBE, '시작 때 사전이 이미 풀려 있다 — 순서 제어 전제가 깨졌다');
  const gateOpener = (async () => {
    for (let spins = 0; t(I18N_PROBE) === I18N_PROBE; spins += 1) {
      if (spins > 100000) throw new Error('i18n 사전이 안 풀린다 — gate 를 못 연다');
      await new Promise((resolve) => setImmediate(resolve));
    }
    openGate();
  })();
  globalThis.fetch = async (input) => {
    const href = String(input instanceof URL ? input.href : input);
    if (/\/locale\/[a-z]+\/config\.json/.test(href)) {
      configUrls.push(href);
      await gate;
      const j = JSON.parse(readFileSync(fileURLToPath(href), 'utf8'));
      j.features = { ...(j.features || {}), ...Object.fromEntries(FLIP.map((k) => [k, !DEFAULT_FLAGS[k]])) };
      return new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (href.startsWith('file:')) return new Response(readFileSync(fileURLToPath(href), 'utf8'), { status: 200 });
    return new Response('', { status: 404 });
  };
  let atDraw = null;
  globalThis.document = {
    documentElement: {},
    getElementById(id) {
      if (id === 'app' && !atDraw) atDraw = { loaded: isFlagsLoaded(), values: Object.fromEntries(FLIP.map((k) => [k, flag(k)])) };
      return null; // 그리기는 여기서 멈춘다(DOM 없음)
    },
  };
  try {
    await boot();
  } finally {
    delete globalThis.document;
  }
  await gateOpener;
  assert.ok(atDraw, 'boot 이 첫 그리기 자리(getElementById app)에 안 닿았다 — 잠금 좌표가 깨졌다');
  assert.equal(atDraw.loaded, true, '첫 그리기 때 플래그가 아직 안 읽혔다(손님 기기 = 코드 기본값)');
  for (const k of FLIP) assert.equal(atDraw.values[k], !DEFAULT_FLAGS[k], `${k}: 국가 설정값이 아니라 코드 기본값이 나왔다`);
  assert.equal(configUrls.length, 1, `config 요청 ${configUrls.length} 회 — 연령 하한과 한 약속을 나눠 써야 한다`);
  /* loadFlags 에 넘긴 나라 = getCountry() — 요청 URL 의 폴더가 그 나라의 폴더여야 한다(하드코딩 · 인자 누락 방지). */
  const country = getCountry();
  assert.ok(COUNTRY_DIR[country], `getCountry()=${country} 가 폴더 표에 없다`);
  assert.ok(
    configUrls[0].endsWith(`/locale/${COUNTRY_DIR[country]}/config.json`),
    `loadFlags 나라 ≠ getCountry()(${country}) — 요청 ${configUrls[0]}`,
  );
});

/**
 * J2 — 손님은 플래그를 읽게 돼도 **봉인 카드 · 다시 보기 카드를 안 그린다**(판정 0437 §5 C1 「손님 봉인 · 리플레이 0 잠금」).
 *   봉인은 호스트 기기 로컬(boardSeal.test S2 가 join.js 의 봉인 낱말 0 을 이미 잠근다) · 다시 보기 카드는 app 홈 몫.
 *   여기서는 join.js 가 BoardView 에 `seal:` 키를 안 넘기고 `boardReplay.js`(카드 그리기 모듈)를 안 부르는지를 본다.
 *   ⛔못 보는 것: 손님 기기가 나중에 같은 출처의 앱 홈을 열 때 — join 이 저장한 스냅샷(replay · openedAt)으로 홈에 다시 보기 카드가 설 수 있다.
 *     그건 이 시험의 관측 밖이다(0437 FX-report 에 0438 관측 항목으로 적었다).
 */
const guestSealReplayHits = (src) => [
  ...(/(?<![\w$.])seal\s*:/.test(src) ? ['seal 키'] : []),
  ...(/from\s+['"]\.\/boardReplay\.js['"]/.test(src) ? ['boardReplay.js import'] : []),
  ...(/from\s+['"]\.\/boardSeal\.js['"]/.test(src) ? ['boardSeal.js import'] : []),
];

test('J2 — 손님 보드는 봉인 · 다시 보기 카드를 안 그린다(소스 · 자기 뮤테이션 대조)', () => {
  const src = readFileSync(new URL('./join.js', import.meta.url), 'utf8');
  assert.deepEqual(guestSealReplayHits(src), []);
  /* 잣대가 우는지 — 같은 판정기에 위반을 심은 사본을 먹인다(울지 않으면 잠금이 아니다). */
  assert.deepEqual(guestSealReplayHits(`${src}\nx({ seal: { sealed: false } });`), ['seal 키']);
  assert.deepEqual(guestSealReplayHits(`import { ReplayCard } from './boardReplay.js';\n${src}`), ['boardReplay.js import']);
  assert.deepEqual(guestSealReplayHits(`import { createSealCard } from './boardSeal.js';\n${src}`), ['boardSeal.js import']);
});
