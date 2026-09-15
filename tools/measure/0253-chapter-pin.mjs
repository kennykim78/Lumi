#!/usr/bin/env node
/**
 * 0253 조건 ① — ★★**옛 발주의 번호는 그 발주가 읽은 장의 차례다**(09장 `0253` 개정 직전 판을 고정한다).
 *
 * ★**왜** — 새 팩(`content/ko/_v2/`)은 발주 `0216`~`0242` 를 **차례로 다시 틀어** 만든다(재생 사슬).
 *   그 발주들이 적은 `#N` 은 **그때의 09장 §2 표 차례**(걸음 230)였다. `0253` 이 `{attract}` 5 → 4 로 줄이자
 *   **지금 장**으로 읽으면 `#191` 이 **다른 자리**를 가리킨다(실측: 도착 트리에서 사슬 자 30 이 빨갰다 ·
 *   「`step.*` 키가 230 이 아니다 — 229」).
 *   ⇒ ★**사슬은 옛 장으로 번호를 매긴다**(이 파일) · **지금 장은 `0253-pack-seat` 가 읽는다**(걷고 · 밀고 · 앉힌다).
 *   ⛔자를 넓힌 것이 아니다 — 옛 발주의 `#` 를 **그 발주가 본 장**에 되돌려 놓은 것이다(대상을 옛것으로 · 측정기는 그대로).
 *
 * ★**왜 사본인가(git 이 아니고)** — CI 는 `actions/checkout@v4` 깊이 1 이라 `git show <옛 커밋>` 이 **없다**.
 *   ⇒ 사본을 두고 **해시를 박는다**. git 이 있으면 시험이 커밋의 블롭과 **바이트로** 견준다.
 *
 * ⚠️**안 보는 것**: 옛 장이 **옳았나**(감독 자리) · 이 사본 밖 장(07·08장 — 사슬이 번호로 안 쓴다).
 *
 * 실행: node tools/measure/0253-chapter-pin.mjs
 */
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/** 사본이 뜬 자리 — `0253` 도착 커밋(`925f241`)의 부모. */
export const PIN = Object.freeze({
  rev: 'bdddaed',
  path: '.Lumi_doc/spec-v2/09-domain-experience-projection.md',
  fixture: 'tools/measure/fixtures/0253-chapter09-before.md',
  sha256: '8666e942393540a675f794fc2534f209c87a090ee7f7f191bf3c9a032d42c594',
  bytes: 28214,
  stepKeys: 230,
});

export const CHAPTER09_BEFORE_0253 = readFileSync(join(ROOT, PIN.fixture), 'utf8');

/**
 * ★★**등재 — 지금 장 안의 앞↔뒤**(코드는 장을 못 고친다 · 감독 소유). ⛔자를 넓히지 않는다 — 글자 그대로 맞을 때만 넘긴다.
 *   등재마다: **무엇** · **어느 시험이 드나** · **내려갈 조건**(장이 고쳐지면 그 시험이 운다).
 */
export const CHAPTER_NOTES = Object.freeze([
  Object.freeze({
    test: 'V6',
    id: '09장 §2 총 예산 식이 옛 걸음 230 을 들고 있다(한 장 안 앞↔뒤)',
    seen: '총 예산 = 걸음 **230** + 리포트 **36**',
    step: 229,
    what: '`0253` 개정이 §2 표와 「걸음 슬롯 예산 **229**」는 고쳤지만 바로 뒤 「총 예산 = 걸음 **230** + 리포트 **36** + 타로 **162** = **428** · '
      + '키 자리 = 230 + 36 + 220 = **486**」은 안 고쳤다.',
    retireWhen: '감독이 그 식을 229 로 고치면 `0222-branch.test V6` 가 운다 — 이 등재를 내려라.',
  }),
]);

/** 사본이 박은 해시와 같은가 — ⛔다르면 던진다(누가 사본을 고쳤다는 뜻이다). */
export function checkPin(text = CHAPTER09_BEFORE_0253) {
  const sha = createHash('sha256').update(Buffer.from(text, 'utf8')).digest('hex');
  if (sha !== PIN.sha256) throw new Error(`0253-chapter-pin: 사본 해시가 다르다 — ${sha}`);
  return { sha, bytes: Buffer.byteLength(text, 'utf8') };
}

if (isMain(import.meta.url)) {
  const c = checkPin();
  console.log(`0253 chapter pin · ${PIN.rev}:${PIN.path}`);
  console.log(`  사본 ${PIN.fixture} · ${c.bytes} B · sha256 ${c.sha.slice(0, 16)}…`);
  for (const n of CHAPTER_NOTES) {
    console.log('');
    console.log(`⚠️★★**등재 — ${n.id}**`);
    console.log(`   ${n.what}`);
    console.log(`   내려갈 때: ${n.retireWhen}`);
  }
  console.log('');
  console.log(`PASS(등재 ${CHAPTER_NOTES.length})`);
}
