/**
 * ★★**Kenny 결정을 코드가 지킨다 — 「1차 오픈은 과금 없이」**(2026-08-28 · 지시 `0112` 조건 1ⓓ).
 *
 * ★**결정을 적어 두는 것과 결정이 적용되는 것은 다르다.** `OPEN-1 §2-b` 에 「과금 = 범위 밖」이라
 *   적혀 있었는데 `locale/kr/config.json` 은 **`true`** 였다. 이 파일이 그 간극을 막는다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — KR 설정값 · **VN 대조군**(안 변했나) · `flags.js` **기본값 불변** ·
 *     소개팅 모듈이 라벨 없이 **버튼을 안 그리나**(빈 원색 버튼 방지).
 *   · ⛔**안 본다** — 실렌더. 「CTA 가 사라졌다 · GA4 가 멎었다」의 근거는 이 파일이 아니라
 *     `_workspace/0112/ga4-before.txt` ↔ `ga4-after.txt` 다(★**눌러서** 쟀다 — 렌더만 보면 0 은 언제나 0 이다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (p) => JSON.parse(readFileSync(pjoin(ROOT, p), 'utf8'));

test('PO1 ① KR 은 과금이 꺼져 있다 — Kenny 결정(2026-08-26)이 정본이다', () => {
  const kr = readJson('locale/kr/config.json');
  assert.equal(kr.features.premiumEnabled, false,
    '★1차 오픈은 **과금 없이 광고**다 — 켜면 검증 안 된 결제로 오픈하게 된다');
});

test('PO2 ② VN 은 안 변했다(대조군 · 회귀 0)', () => {
  const vn = readJson('locale/vn/config.json');
  assert.equal(vn.features.premiumEnabled, false, 'VN 은 원래 false 였다 — 이 회차가 바꾼 것이 아니다');
  // ★다른 스위치까지 건드리지 않았나 — 「한 곳만」이 이 회차의 계약이다.
  const kr = readJson('locale/kr/config.json');
  for (const k of ['spicyDefault', 'lunarCalendar', 'installPrompt']) {
    assert.equal(typeof kr.features[k], 'boolean', `${k} 가 사라졌다`);
  }
  assert.equal(kr.features.installPrompt, true, '★KR 설치 유도까지 껐다 — 범위 밖이다');
  assert.equal(kr.features.spicyDefault, false, 'spicyDefault 가 바뀌었다');
});

test('PO3 ③ `flags.js` **기본값은 불변**이다 — 안전측 true 는 다른 지역의 것이다', () => {
  const src = readFileSync(pjoin(ROOT, 'web/flags.js'), 'utf8');
  const i = src.indexOf('DEFAULT_FLAGS');
  assert.ok(i > 0, 'DEFAULT_FLAGS 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const block = src.slice(i, src.indexOf('}', i));
  assert.ok(block.length > 20, '구간이 비었다 — 빈 구간은 무엇이든 통과시킨다');
  assert.match(block, /premiumEnabled:\s*true/,
    '★기본값을 false 로 내렸다 — 끄는 자리는 `locale/kr/config.json` **한 곳**이다(감독 판정 §3ⓐ)');
});

test('PO4 ★라벨이 비면 **버튼을 안 그린다** — 빈 원색 버튼을 남기지 않는다', () => {
  const dating = readFileSync(pjoin(ROOT, 'web/screens/dating.js'), 'utf8');
  /* 실측(`0112`): 게이트가 `ctaBox`·친목 라벨에만 걸려 있어서, 과금을 꺼도 소개팅 CTA 가
   *   **그대로 떴다**(VN 도 1개 — 원래부터 안 걸린 자리였다). 라벨만 비우면 **글자 없는 원색 버튼**이 남는다. */
  const i = dating.indexOf('data-act="report"');
  assert.ok(i > 0, '소개팅 리포트 CTA 를 못 찾았다');
  const around = dating.slice(Math.max(0, i - 400), i);
  /* ⚠️첫 판은 `[^\n]*` 로 **한 줄 안**을 봤는데 삼항이 줄바꿈으로 갈려 있어 빗나갔다 —
   *   형태는 맞는데 자가 짧았다. 줄바꿈을 넘어 본다. */
  assert.match(around, /reportCtaLabel[\s\S]*\?/,
    '★라벨 유무로 그릴지 말지를 안 가른다 — 빈 버튼이 남는다');
});

test('PO5 ★두 마운트 자리에 **같은 게이트**가 걸렸다(경로에 따라 갈리면 안 된다)', () => {
  /* ★★2026-09-07(지시 `0202` · Kenny) — **뜻이 뒤집혔다.** 리포트는 유료가 아니라 최종이라
   *   「과금이 꺼지면 CTA 를 숨긴다」는 게이트 자체가 **없어졌다**. 이 자를 지우지 않고 **방향만 바꾼다** —
   *   지키려던 것은 「과금」이 아니라 **「두 경로가 갈리지 않는다」**였고, 그건 지금도 지켜야 한다.
   *   ⇒ 이제 **두 자리 다 게이트가 0** 이어야 한다(한쪽에만 남아 있으면 경로에 따라 갈린다). */
  const app = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');
  const gates = app.match(/premium \? baseDatingCtx : \{ \.\.\.baseDatingCtx, reportCtaLabel: '' \}/g) || [];
  assert.equal(gates.length, 0,
    `소개팅 마운트에 옛 과금 게이트가 ${gates.length}곳 남았다 — 해제(0202)가 한쪽만 됐다`);
  /* 그리고 두 자리 다 **같은 모양**으로 만들어졌는지 값으로 든다(문자열이 아니라 개수로). */
  const mounts = app.match(/const datingCtx = buildDatingCtx\(\{ pairwise, rax, sortedKey, ctx \}\);/g) || [];
  assert.equal(mounts.length, 2,
    `소개팅 마운트가 ${mounts.length}곳 — 두 자리(3c 기본 경로·소프트잠금 해금 경로)가 같은 모양이어야 한다`);
  // ⛔`premiumEnabled` 를 **읽는 곳이 0** 이다(플래그 자체는 flags.js 에 남아 있다 · 발주 §1 「해제 ≠ 삭제」).
  assert.equal(/flag\('premiumEnabled'\)/.test(app), false, 'app.js 가 아직 premiumEnabled 를 읽는다');
});
