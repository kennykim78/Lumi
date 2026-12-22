/**
 * **층 ④ — 착지한 화면 모듈이 라우터에 닿는가** (2026-08-12 신설 · 지시 `0014` 조건 2).
 *
 * ★왜 — `render-coverage` 의 ①③(라우트가 도는가 · 진입 링크가 있는가)은 **라우트 목록**을 돈다.
 *   **라우트가 없는 화면은 목록에 안 들어오니 셀 대상 자체가 아니다** → `13f` 가 착지했는데 초록이었다.
 *   `13a~13e` 때 **「진입점 0」** 을 마감 직전에 발견한 그 자리를, 이번엔 **배선 전에** 막는다.
 *
 * ⚠️ 보는 것: `ART_STATUS.impl` 이 `web/screens/*.js` 인 **착지 화면**이 `web/app.js` 에서 **import 되는가**.
 *    안 보는 것: 어느 라우트여야 하는지(설계) · 조건부로만 쓰이는 경우 · 라우트 없이 조립되는 컴포넌트.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { ART_STATUS } from './comp-coverage-matrix.mjs';
import { PATH_CASES, assertCharClassAgnostic, CASE_COUNT } from './_path-fixtures.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/**
 * 착지 화면 = `impl` 이 `web/screens/*.js` 인 아트보드.
 * ★첫 판은 `[\w-]+` 였는데 **`\w` 가 한글을 안 받는다** — 뮤테이션(한글 파일명)이 그 자리에서 걸렸다.
 *   **글롭이 ASCII 를 전제하면 그 전제 밖 파일은 「없는 것」이 된다**(표 ② 계열).
 *   → `/` 와 `.js` 만 보고 **문자 종류를 안 가린다**.
 */
export function landedScreens(status = ART_STATUS) {
  return status.filter((a) => a.impl
    && a.impl.startsWith('web/screens/')
    && a.impl.endsWith('.js')
    && !a.impl.slice('web/screens/'.length, -3).includes('/'));
}

/**
 * ★★**진입점이 하나가 아니다**(2026-08-22 · `5b-2` 도착이 드러냈다).
 *
 * 앞 판은 **`web/app.js` 만** 읽었다. 그런데 이 제품의 진입 모듈은 **셋**이다 —
 *   `web/app.js`(`index.html`) · **`web/join.js`(`join.html` · 게스트)** · `web/landing.js`(`c.html`).
 * ★게스트 화면(`join-waiting.js` 등)은 **`join.js` 가 라우팅**하므로 `app.js` 만 보면
 *   **「라우터가 모르는 화면」으로 잘못 뜬다.** 실측: `5b-2` 를 등재하자마자 그 오탐이 났다.
 *
 * ⇒ **진입 모듈 전부**를 읽는다. ⚠️ **여기가 또 좁아질 수 있다** — 진입점이 늘면 이 목록에 더해야 하고,
 *   그래서 **목록을 상수로 두고 이름을 댄다**(조용히 하나만 보는 일이 다시 생기지 않게).
 */
export const ROUTER_SOURCES = Object.freeze(['web/app.js', 'web/join.js', 'web/landing.js']);

/**
 * ★★**진입 모듈에서 정적으로 닿는 모듈 전체**(2026-11-13 · 웨이브 G 고침 · `13h` 가 드러냈다).
 *
 * 앞 판은 **진입 모듈 텍스트에 파일명이 있는가**만 봤다. 그런데 `13h`(`v2-revisit-card.js`)는 라우트가 없는
 * **v2 오늘 갈래 안에 끼는 카드**라 `web/app.js` → `./screens/v2-today-steps.js` → `./v2-revisit-card.js` 로 **한 단 건너서** 닿는다 —
 * 사용자는 `#/today` 로 가면 그 카드를 만난다(그러니 「URL 로도 못 간다」가 아니다). 직접 이름만 보면 **간접으로 닿는 부분 화면이 전부 오탐**이 된다.
 * ⇒ **정적 import 폐포**로 넓힌다. ⚠️**좁힘 명시 — 이 판이 안 보는 것:** ① 런타임 조립 경로(`import(변수)`·템플릿) ② 폐포 안에 있어도
 * **조건 분기로 안 불리는** 모듈(플래그 꺼짐 · `v2Revisit` 기본 false 처럼) — 「닿는다」는 **import 가 있다**이지 **지금 보인다**가 아니다.
 * ★**모르면 터진다:** 읽을 수 없는 상대 경로 import 는 조용히 건너뛰지 않고 예외를 던진다(폐포가 조용히 좁아지는 것을 막는다).
 * @returns {Set<string>} `web/…` 꼴(슬래시) 경로 집합(진입 모듈 포함)
 */
export function routerClosure(sources = ROUTER_SOURCES) {
  const seen = new Set();
  const stack = sources.map((s) => s.replace(/\\/g, '/'));
  const RE = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"\n]+)['"]/g;
  while (stack.length) {
    const rel = stack.pop();
    if (seen.has(rel)) continue;
    seen.add(rel);
    if (!rel.endsWith('.js')) continue;
    const src = readFileSync(join(ROOT, rel), 'utf8');
    RE.lastIndex = 0;
    let m;
    while ((m = RE.exec(src))) {
      const target = normalize(join(dirname(join(ROOT, rel)), m[1])).replace(/\\/g, '/');
      const root = ROOT.replace(/\\/g, '/') + '/';
      if (!target.startsWith(root)) throw new Error(`routerClosure: ${rel} 의 import "${m[1]}" 가 저장소 밖을 가리킨다`);
      const r = target.slice(root.length);
      if (!/\.m?js$/.test(r)) continue;   // json·css 등 비모듈은 폐포 밖(읽지 않는다)
      try { readFileSync(join(ROOT, r)); } catch { throw new Error(`routerClosure: ${rel} 의 import "${m[1]}" → ${r} 를 읽을 수 없다(모르면 터진다)`); }
      stack.push(r);
    }
  }
  return seen;
}

export function unrouted(status = ART_STATUS, sources = ROUTER_SOURCES) {
  const src = sources.map((p) => readFileSync(join(ROOT, p), 'utf8')).join('\n');
  const reach = routerClosure(sources);
  return landedScreens(status)
    .filter((a) => !reach.has(a.impl) && !src.includes(a.impl.replace('web/', './')) && !src.includes(a.impl.split('/').pop()))
    .map((a) => `${a.art} → ${a.impl}`);
}

test('층 ④ — 착지한 화면이 전부 라우터에 닿는다(대상 N)', () => {
  const landed = landedScreens();
  assert.ok(landed.length >= 5, `착지 화면 ${landed.length} — 글롭이 좁아졌는지 확인해라`);
  const bad = unrouted();
  assert.deepEqual(bad, [],
    `착지했는데 **라우터가 모르는 화면** — 사용자는 URL 로도 못 간다: ${bad.join(' · ')}`);
  console.log(`   대상 N = 착지 화면 ${landed.length} · 라우터 미연결 0`);
});

test('뮤테이션 — 없는 모듈을 착지로 선언하면 잡힌다(두 형태)', () => {
  // ★2026-08-22 — 두 번째 인자가 **소스 문자열 → 진입 모듈 경로 목록**으로 바뀌었다(진입점이 셋이라서).
  // 두 형태 — ASCII 이름과 **비ASCII 이름**(글롭이 문자 종류를 안 가리는지 같이 본다).
  const fakeA = [{ art: 'XX', impl: 'web/screens/no-such-screen.js' }];
  assert.deepEqual(unrouted(fakeA), ['XX → web/screens/no-such-screen.js']);
  const fakeB = [{ art: 'YY', impl: 'web/screens/없는화면.js' }];
  assert.deepEqual(unrouted(fakeB), ['YY → web/screens/없는화면.js'],
    '비ASCII 파일명을 글롭이 떨구면 그 화면은 영영 미관측이 된다');
  // 반대 방향 — 라우터가 아는 모듈은 안 잡힌다(오탐 0).
  for (const real of landedScreens()) {
    assert.deepEqual(unrouted([real]), [], `${real.impl} 는 라우터가 아는데 잡히면 오탐이다`);
  }
  /* ★★**진입점을 하나로 좁히면 게스트 화면이 오탐으로 뜬다** — 이번에 실제로 그랬다.
   *   그 좁음을 **뮤테이션으로 못 박는다**: `app.js` 만 보면 게스트 화면(join-pair)이 「라우터가 모르는 화면」이 된다.
   *   (join-waiting 은 room-waiting 이 SEAT_CSS 를 가져오며 app.js 폐포에 들어와 12/23 에 바꿨다.) */
  const guest = { art: 'guest', impl: 'web/screens/join-pair.js' };
  assert.deepEqual(unrouted([guest], ['web/app.js']), ['guest → web/screens/join-pair.js'],
    '★`app.js` 만 보면 게스트 화면이 오탐으로 뜬다 — 그래서 진입 모듈 전부를 읽는다');
  assert.deepEqual(unrouted([guest]), [], '진입 모듈 전부를 읽으면 오탐 0');
});

test('★폐포 — 13h(v2-revisit-card.js)는 app.js 에서 한 단 건너 닿고, 진입 모듈이 바뀌면 안 닿는다(2026-11-13 뮤테이션)', () => {
  const card = 'web/screens/v2-revisit-card.js';
  const all = routerClosure();
  assert.ok(all.has('web/screens/v2-today-steps.js') && all.has(card), '폐포가 한 단 건너 카드까지 안 간다');
  // 직접 이름은 진입 모듈에 없다 — 이 시험이 **간접 도달**을 재는 것을 못 박는다(직접 이름이 생기면 이 전제가 깨졌으니 알려라).
  const direct = ROUTER_SOURCES.filter((p) => readFileSync(join(ROOT, p), 'utf8').includes('v2-revisit-card'));
  assert.deepEqual(direct, [], '진입 모듈이 카드를 직접 import 한다 — 이 시험의 「한 단 건너」 전제가 낡았다');
  // 뮤테이션 ① 진입 모듈을 `join-waiting.js`(12/17: join.js 는 보드 결과를 거쳐 카드에 닿게 됐다) 로만 좁히면 카드는 「라우터가 모르는 화면」으로 뜬다(폐포가 아무 것이나 통과시키지 않는다).
  assert.ok(!routerClosure(['web/screens/join-waiting.js']).has(card), '`join.js` 만으로 카드에 닿는다 — 폐포가 너무 넓다(아무 것이나 통과)');
  const cardRow = [{ art: '13h', impl: card }];
  assert.deepEqual(unrouted(cardRow, ['web/screens/join-waiting.js']), [`13h → ${card}`], '닿지 않는 진입 모듈 조합에서 카드가 안 잡힌다');
  assert.deepEqual(unrouted(cardRow), [], '진짜 진입 모듈 셋에서는 카드가 닿는다');
  // 뮤테이션 ② 존재하지 않는 진입 모듈은 조용히 0 이 아니라 터진다(모르면 터진다).
  assert.throws(() => routerClosure(['web/no-such-entry.js']), /ENOENT|no such file/);
  console.log(`   폐포 크기 = 진입 ${ROUTER_SOURCES.length} → 정적 import 폐포 ${all.size} 모듈 · 카드 도달 1`);
});

test('★공용 픽스처 — 글롭이 문자 종류에 무관하다(지시 0016 조건 2)', () => {
  // `landedScreens` 의 판정부만 떼어 같은 규칙으로 잰다.
  const isScreen = (file) => {
    const impl = `web/screens/${file}`;
    return impl.startsWith('web/screens/') && impl.endsWith('.js')
      && !impl.slice('web/screens/'.length, -3).includes('/');
  };
  const got = assertCharClassAgnostic(isScreen, assert, 'landedScreens 글롭');
  assert.equal(got.length, CASE_COUNT);
  console.log(`   공용 픽스처 ${CASE_COUNT}케이스 · 전부 동일 판정 (${PATH_CASES.map((c) => c.name).join(' ')})`);
});
