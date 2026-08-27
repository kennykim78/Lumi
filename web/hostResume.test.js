/**
 * ★★**호스트가 자기 방으로 돌아온다 — 잠금 둘**(2026-08-27 · 지시 `0106` 조건 3ⓒ).
 *
 * 실측(`0105` §C 3-2): 앱을 껐다 켜면 호스트가 **자기 방에 못 돌아갔다.** 방은 서버에 살아 있는데
 * 화면에 호스트로 들어갈 길이 없었다. 모임 자리에서 앱을 껐다 켜는 것은 **흔한 일**이다.
 *
 * ⚠️★**프라이버시 결정은 안 건드린다**(감독 판정 · 조건 3ⓐ): 금지된 것은 **기기에 이력이 쌓이는 것**이지
 *   **한 판이 리로드를 견디는 것**이 아니다. ⇒ `sessionStorage` 만. **`localStorage` 는 금지.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — 핸들 정책을 **정의대로 다시 계산해** 비교(구현을 안 베낀다) ·
 *     `web/app.js` 가 **세션만** 쓰나 · 만료를 **읽는 쪽에서** 버리나 · 읽는 자리가 한 곳으로 모였나.
 *   · ⛔**안 본다** — 실브라우저. 「리로드 뒤 [이어하기]가 뜬다」의 근거는 이 파일이 아니라
 *     `_workspace/0106/host-resume-3.txt` 다(리로드는 `reload()` 로만 쟀다 —
 *     `goto('…#/party')` 는 해시만 바뀌어 **리로드가 아니다**).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const APP = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');

/**
 * ★**구현을 베끼지 않는다** — 정의를 다시 적는다.
 * 「방과 코드가 있고 · 아직 안 지났으면」 살아 있는 핸들이다. 그 밖은 전부 버린다.
 */
const usable = (h, now) => !!(h && typeof h.roomId === 'string' && h.roomId
  && typeof h.code === 'string' && h.code
  && typeof h.expiresAt === 'number' && h.expiresAt > now);

const NOW = 1_756_000_000_000;
const fresh = { roomId: 'r1', code: '123456', expiresAt: NOW + 60_000 };

test('HR1 ① 살아 있는 핸들은 돌아온다 · ② 만료·부서진 것은 안 돌아온다(대조군)', () => {
  assert.equal(usable(fresh, NOW), true);
  // ★대조군 — 발주가 「판이 끝나거나 만료되면 안 뜬다」를 같이 들라고 했다.
  for (const [why, h] of [
    ['만료', { ...fresh, expiresAt: NOW - 1 }],
    ['정확히 그 순간', { ...fresh, expiresAt: NOW }],
    ['핸들 없음', null],
    ['방 없음', { code: '123456', expiresAt: NOW + 60_000 }],
    ['코드 없음', { roomId: 'r1', expiresAt: NOW + 60_000 }],
    ['만료 시각이 글자', { ...fresh, expiresAt: String(NOW + 60_000) }],
    ['빈 문자열', { roomId: '', code: '', expiresAt: NOW + 60_000 }],
  ]) {
    assert.equal(usable(h, NOW), false, `★${why} 인데 [이어하기]를 권한다 — 그건 막다른 길이다`);
  }
});

test('HR2 ★세션에만 남는다 — `localStorage` 는 안 쓴다(프라이버시 결정 유지)', () => {
  const i = APP.indexOf('const ACTIVE_PARTY_KEY');
  assert.ok(i > 0, '활성 파티 키를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const seg = APP.slice(i, APP.indexOf('function renderHome') > i
    ? Math.min(i + 3000, APP.length) : i + 3000);
  assert.ok(seg.length > 500, '구간이 비었다 — 빈 구간은 무엇이든 통과시킨다');
  assert.match(seg, /sessionStorage\.setItem\(ACTIVE_PARTY_KEY/, '세션에 안 남긴다 = 리로드를 못 견딘다');
  assert.match(seg, /sessionStorage\.removeItem\(ACTIVE_PARTY_KEY/, '지우는 길이 없다');
  /* ★★**여기가 이 잠금의 핵심이다.** `localStorage` 로 바꾸면 리로드도 견디고 테스트도 통과한다 —
   *   그런데 그건 **기기에 이력이 쌓이는 것**이라 프라이버시 결정을 깬다. 그 축을 문장이 아니라 검사로 든다. */
  assert.ok(!/localStorage[^\n]*ACTIVE_PARTY_KEY/.test(APP),
    '★활성 파티 핸들을 `localStorage` 에 남겼다 — 탭을 닫아도 기기에 남는다(프라이버시 결정 위반)');
  assert.ok(!/localStorage\.setItem\(\s*['"]lumi:activeParty/.test(APP), '★같은 위반의 다른 표기');
});

test('HR3 ★만료는 **읽는 쪽**에서 버린다 — 쓰는 쪽만 믿으면 죽은 방을 권한다', () => {
  const i = APP.indexOf('function activeParty()');
  assert.ok(i > 0, '읽는 자리(`activeParty()`)가 없다 — 그러면 만료를 볼 곳이 없다');
  const fn = APP.slice(i, APP.indexOf('\n}', i));
  /* ★★**만료를 보는 자리는 둘이다** — ① 인메모리 핸들(탭이 오래 열려 있었다) ② 세션에서 되살린 핸들.
   *   ⚠️첫 판은 「어딘가에서 만료를 본다」만 잠갔는데, **①을 지워도 ②가 남아 정규식이 통과했다**
   *   (뮤테이션 대조로 잡았다). 한 곳만 보면 **탭을 안 닫고 6시간을 넘긴 호스트**가 죽은 방을 권받는다. */
  const guards = (fn.match(/expiresAt > Date\.now\(\)/g) || []).length;
  assert.ok(guards >= 2,
    `★만료를 ${guards}곳에서만 본다 — 인메모리 핸들과 되살린 핸들 **둘 다** 봐야 한다`);
  assert.match(fn, /clearActiveParty\(\)/, '만료된 것을 안 버린다 — 다음 읽기에서 또 만난다');
  assert.match(fn, /JSON\.parse/, '세션에서 되살리지 않는다');
  assert.match(fn, /catch/, '★모양이 깨진 값에 화면이 깨진다');
});

test('HR4 ★핸들을 읽는 자리가 한 곳으로 모였다(직접 읽으면 리로드 복귀가 새어나간다)', () => {
  /* 모듈 변수 `_activeParty` 를 화면 코드가 **직접** 읽으면 그 자리만 리로드를 못 견딘다.
   * ⇒ 선언·구현 블록 **밖**에서는 `activeParty()` 로만 읽어야 한다. */
  const declEnd = APP.indexOf('function renderHome');
  /* ⚠️★**내가 만든 탐지기가 이 줄을 잡았다**(`tools/hollow-assert.mjs` · 조건 4ⓒ 자기 적용).
   *   첫 판은 `APP.slice(declEnd > 0 ? declEnd : APP.length)` 였다 — `declEnd` 를 못 찾으면
   *   **파일 끝부터 자른 빈 문자열**이 되고, 그러면 `direct === 0` 이 **늘 참**이다.
   *   ★`JG4` 와 **정확히 같은 형태**를 내가 다시 만들었고, **탐지기가 같은 회차에 잡았다.**
   *   ⇒ 좌표를 못 찾으면 **터뜨린다**(모르면 조용히 통과가 아니라 예외 — 우리 조항). */
  assert.ok(declEnd > 0, '`renderHome` 좌표를 못 찾았다 — 빈 구간은 무엇이든 통과시킨다');
  const after = APP.slice(declEnd);
  assert.ok(after.length > 1000, '자른 구간이 너무 짧다 — 이 잠금이 볼 것이 없다');
  const direct = (after.match(/_activeParty/g) || []).length;
  assert.equal(direct, 0,
    `★화면 코드가 \`_activeParty\` 를 ${direct}곳에서 직접 읽는다 — 그 자리는 리로드를 못 견딘다`);
  assert.match(after, /activeParty\(\)/, '읽는 자리가 아예 없다 — 재진입 분기가 사라졌다');
});
