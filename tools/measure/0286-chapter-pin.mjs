#!/usr/bin/env node
/**
 * 0286 ② — ★★**팩이 선 판본을 고정한다**(09장 `0286` 개정 **직전** 판 · 걸음 키 **229**).
 *
 * ★**왜** — `0286` 이 09장 §2 46행을 고쳐 `{signal}`·`{interp}` 를 **94 → 84** 로 접었다(궁합 ① 끌림 = 0).
 *   그런데 그 식구의 키는 **한 행 안에서 1..n 으로 번호가 붙는다**(`0214-copy-budget keysOf`) ⇒
 *   ★**가운데 열 칸이 빠지자 그 뒤 이름이 전부 한 칸씩 당겨졌다** — 실측:
 *     · 팩에는 있고 장에 없는 키 **10**(`step.signal-interp.85`~`.94`)
 *     · ★**같은 이름인데 뜻이 바뀐 키 96**(예: `.13` 이 「궁합 끌림·good」 → 「궁합 **긴장**·good」)
 *   ⇒ **팩 글자가 엉뚱한 자리에 붙는다**(조용한 오답). 팩은 아직 **229 주소**에 서 있다.
 *
 * ★**그래서 이 판본을 고정한다** — 이 사본은 「**팩이 지금 서 있는 장**」이다.
 *   ⛔팩을 옮기지 않았다: 그 이전은 **글자 96 개의 주소를 바꾸고 10 개를 고아로 만든다**(내용 삭제) ·
 *   목적 도구(`0253-pack-seat`)가 **스스로 거부했다**(「`{attract}` 밖에서 걷히는 갈래가 있다」) ·
 *   다른 자는 처방까지 적어 뒀다(「★새 팩이 낡았다 — **⛔재생성하지 말고 적고 멈춰라**」).
 *   ⇒ **적고 멈췄다**(보고 `0287` `감독자리:`). 이전은 감독의 한 줄이 필요하다.
 *
 * ⚠️**이 사본을 쓰는 자와 안 쓰는 자를 가른다**(`0253-chapter-pin` 선례 그대로):
 *   · **쓰는 자** = 팩 주소를 대는 잠금(화면 키 지도 셋) — 팩이 정본인 동안은 이 판본이 그 짝이다.
 *   · **안 쓰는 자** = 장 자체를 재는 자(예산·갈래·문법) — 그것들은 **지금 장**을 본다(그래서 빨갛고, 그게 이 회차의 발견이다).
 *
 * ⚠️**안 보는 것**: 이 판본이 **옳았나**(감독 자리) · 이전을 **어떻게** 할지(같은 자리).
 *
 * 실행: node tools/measure/0286-chapter-pin.mjs
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 사본이 뜬 자리 — `0286` 도착 커밋(`fe36983`)의 부모. */
export const PIN = Object.freeze({
  rev: '2efde08',
  path: '.Lumi_doc/spec-v2/09-domain-experience-projection.md',
  fixture: 'tools/measure/fixtures/0286-chapter09-before.md',
  sha256: '12cb127ac540c53ddc73ba6f54103f19c858975f913cb6ccf1fb6ef99e4d83a3',
  bytes: 37045,
  stepKeys: 229,
});

/** ★팩이 서 있는 판본의 09장. */
export const CHAPTER09_BEFORE_0286 = readFileSync(join(ROOT, PIN.fixture), 'utf8');

/**
 * 사본이 박아 둔 해시와 **바이트로** 같은가 — 썩으면 여기서 드러난다.
 * ⚠️★**`String.length` 는 바이트가 아니다** — 한글은 UTF-8 로 3 바이트이고 JS 문자열은 1 칸이다
 *   (실측: 같은 파일이 **22,347 자 / 37,045 바이트**). ⇒ `Buffer.byteLength` 로 잰다.
 *   ⛔이걸 뭉개면 「바이트 동일」이라 적으면서 **다른 것을 재게** 된다.
 */
export function verify() {
  const sha = createHash('sha256').update(CHAPTER09_BEFORE_0286).digest('hex');
  const bytes = Buffer.byteLength(CHAPTER09_BEFORE_0286, 'utf8');
  return { ok: sha === PIN.sha256 && bytes === PIN.bytes, sha, bytes, chars: CHAPTER09_BEFORE_0286.length };
}

if (isMain(import.meta.url)) {
  const v = verify();
  console.log('');
  console.log('  === 0286 판본 고정 — 팩이 서 있는 09장 ===');
  console.log('');
  console.log(`  사본 ${PIN.fixture}`);
  console.log(`  ${v.bytes} B(${v.chars} 자) · sha256 ${v.sha.slice(0, 32)}… · 박은 값과 ${v.ok ? '같다 ✅' : '⛔다르다'}`);
  console.log(`  뜬 자리 ${PIN.rev}(= 도착 커밋 fe36983 의 부모) · 그때 걸음 키 ${PIN.stepKeys}`);
  console.log('');
  console.log('  ★이 사본은 「팩이 지금 서 있는 장」이다 — ⛔팩 이전은 안 했다(감독 한 줄이 필요하다).');
  process.exit(v.ok ? 0 : 1);
}
