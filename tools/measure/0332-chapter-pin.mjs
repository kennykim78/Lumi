#!/usr/bin/env node
/**
 * 0332 ② — ★★**팩이 지금 서 있는 판본을 고정한다**(09장 `0332` 개정 **직전** 판 · 걸음 키 **221**).
 *
 * ★**왜** — `0332 §3-a`(director)가 09장 §2 49행을 고쳐 궁합 걸음 ②③④ 의 `{signal}` 15 칸을
 *   화면에서 내린다(걸음 85 → **70**). 그 식구(`step.signal-interp`)의 키는 **한 행 안에서 1..n 으로
 *   번호가 붙는다**(`0214-copy-budget keysOf`) ⇒ **가운데 열다섯 칸이 빠지면 그 뒤 이름이 당겨진다**.
 *
 * ★**그래서 이 판본을 고정한다** — 이 사본은 「**팩이 지금(0332 직전) 서 있는 장**」이다.
 *   `0286-chapter-pin` 과 **같은 이유 · 같은 꼴**(그 머리 참조) — ★**이 사본이 필요한 자리는
 *   하나뿐**: `0253-pack-seat.mjs retiredRows()` 가 **이번 회차에 내려가는 갈래의 「지금 디스크 주소」**를
 *   찾을 때 `0286` 판본(그때 서 있던 장)만 보면 **옛 좌표**(궁합 ① 이 아직 있던 자리)를 돌려줘
 *   틀린 디스크키가 나온다 — ⇒ **최신(0332) 판본을 먼저 보고, 거기 없으면 0286 판본으로 내려간다**
 *   (디스크 핀 사슬 — `tools/measure/0253-pack-seat.mjs` `DISK_PINS`).
 *
 * ⚠️**안 보는 것**: 이 판본이 **옳았나**(감독 자리) · 이전을 **어떻게** 할지(같은 자리).
 *
 * 실행: node tools/measure/0332-chapter-pin.mjs
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 사본이 뜬 자리 — `0332` 도착 커밋의 부모(지금 HEAD). */
export const PIN = Object.freeze({
  rev: 'aa4f390',
  path: '.Lumi_doc/spec-v2/09-domain-experience-projection.md',
  fixture: 'tools/measure/fixtures/0332-chapter09-before.md',
  sha256: '440a08448ddc3124b9515c6ec5700b51a9209d956b55a2a1159c80be134c0923',
  bytes: 52857,
  stepKeys: 221,
});

/** ★팩이 서 있는(`0332` 직전) 판본의 09장. */
export const CHAPTER09_BEFORE_0332 = readFileSync(join(ROOT, PIN.fixture), 'utf8');

/**
 * ★★**글자 값 사본**(2026-10-01 · `0332` — 장 사본만으론 글자가 안 나온다).
 *
 * ⚠️`material()`(재료표)는 **구조**만 편다 — 자리마다 무슨 **문장**이 있었는지는 안 들고 있다.
 *   `retiredRows()` 가 「이번 회차에 내려가는 갈래」의 **실제(= 지금 라이브) 문장**을 적으려면
 *   `--write` 가 디스크를 **먼저 덮어쓰기 전**의 `content/ko/_v2/step.json` 사본이 있어야 한다
 *   (`buildSeated()` 내부 `beforeStep` 은 **키 표(0301~0319) 정정 이전** 생성 사슬이라 이미 고쳐진
 *   문장을 못 담는다 — 실측: 「궁합 흐름 · smooth」가 `beforeStep` 에선 옛 문장, 디스크에선 다른 문장).
 * ⇒ **이번 핀이 가리키는 자리만** 이 사본에서 글자를 집는다(더 옛 핀은 기존 `beforeStep` 그대로).
 */
export const STEP_BEFORE_0332_PATH = 'tools/measure/fixtures/0332-step-before.json';
export const STEP_BEFORE_0332 = JSON.parse(readFileSync(join(ROOT, STEP_BEFORE_0332_PATH), 'utf8'));
export const STEP_BEFORE_0332_SHA256 = 'b6550229a5aacfc60db9a6aa909915c1c4b53f69e20ab5f586f27e587397bbc6';

/**
 * 사본이 박아 둔 해시와 **바이트로** 같은가 — 썩으면 여기서 드러난다.
 * ⚠️★`String.length` 는 바이트가 아니다 — `Buffer.byteLength` 로 잰다(`0286-chapter-pin` 과 같은 규율).
 */
export function verify() {
  const sha = createHash('sha256').update(CHAPTER09_BEFORE_0332).digest('hex');
  const bytes = Buffer.byteLength(CHAPTER09_BEFORE_0332, 'utf8');
  const stepSha = createHash('sha256').update(readFileSync(join(ROOT, STEP_BEFORE_0332_PATH))).digest('hex');
  return {
    ok: sha === PIN.sha256 && bytes === PIN.bytes && stepSha === STEP_BEFORE_0332_SHA256,
    sha, bytes, chars: CHAPTER09_BEFORE_0332.length, stepSha,
  };
}

if (isMain(import.meta.url)) {
  const v = verify();
  console.log('');
  console.log('  === 0332 판본 고정 — 팩이 서 있는 09장 ===');
  console.log('');
  console.log(`  사본 ${PIN.fixture}`);
  console.log(`  ${v.bytes} B(${v.chars} 자) · sha256 ${v.sha.slice(0, 32)}… · 박은 값과 ${v.ok ? '같다 ✅' : '⛔다르다'}`);
  console.log(`  뜬 자리 ${PIN.rev} · 그때 걸음 키 ${PIN.stepKeys}`);
  console.log('');
  console.log('  ★이 사본은 「팩이 지금(0332 직전) 서 있는 장」이다 — ⛔팩 이전은 안 했다.');
  process.exit(v.ok ? 0 : 1);
}
