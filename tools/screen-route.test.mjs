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

export function unrouted(status = ART_STATUS, appSrc = readFileSync(join(ROOT, 'web/app.js'), 'utf8')) {
  return landedScreens(status)
    .filter((a) => !appSrc.includes(a.impl.replace('web/', './')) && !appSrc.includes(a.impl.split('/').pop()))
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
  const src = readFileSync(join(ROOT, 'web/app.js'), 'utf8');
  // 두 형태 — ASCII 이름과 **비ASCII 이름**(글롭이 문자 종류를 안 가리는지 같이 본다).
  const fakeA = [{ art: 'XX', impl: 'web/screens/no-such-screen.js' }];
  assert.deepEqual(unrouted(fakeA, src), ['XX → web/screens/no-such-screen.js']);
  const fakeB = [{ art: 'YY', impl: 'web/screens/없는화면.js' }];
  assert.deepEqual(unrouted(fakeB, src), ['YY → web/screens/없는화면.js'],
    '비ASCII 파일명을 글롭이 떨구면 그 화면은 영영 미관측이 된다');
  // 반대 방향 — 라우터가 아는 모듈은 안 잡힌다(오탐 0).
  const real = landedScreens()[0];
  assert.deepEqual(unrouted([real], src), [], `${real.impl} 는 라우터가 아는데 잡히면 오탐이다`);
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
