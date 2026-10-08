---
name: lumi-qa
description: Run the full Lumi QA gate (engine JS purity, php -l, tests, design-token/console scans, i18n key parity, dup-dep) as ONE deterministic command that prints a compact pass/fail summary. Token-efficient — use this instead of reading source files when asked to QA, health-check, run checks, or gate a commit/release for Lumi (web-first PHP).
---

# Lumi QA Gate (web-first, token-efficient)

요점은 **토큰 경제**: 스크립트가 무거운 일을 하고 ~30줄 요약을 반환하므로 소스/로그를 읽지 않는다. 한 명령, 한 작은 보고서. 이 게이트는 **edit-guard 훅(`.claude/hooks/edit-guard.mjs`)의 규칙 단일 진실원**이다(같은 규칙 → 훅과 어긋날 수 없음).

## Run it
```bash
node .claude/skills/lumi-qa/qa-gate.mjs          # full
node .claude/skills/lumi-qa/qa-gate.mjs --fast   # skip tests (scans + lint)
node .claude/skills/lumi-qa/qa-gate.mjs --json
```
FAIL이 하나라도 있으면 exit 비0 — 프리커밋 게이트로 안전.

## What it checks (web-first 구조 `engine/`·`web/`·`public/`·`api/`·`i18n/`)
| Check | 의미 |
|---|---|
| eslint | 설정 생기기 전 auto-SKIP |
| tsc --noEmit | tsconfig 있을 때만(engine types.d.ts/checkJs) |
| **php -l** | `api/`·`cron/` PHP 파스(php PATH에 있을 때; 없으면 SKIP) |
| tests | 전수 `npm test`(= `tools/suite-run.mjs` · 잠금 + git 이 아는 시험 목록 · ignored 제외 개수·이름 출력). 경로 인자 없는 `node --test` 는 전수가 아니다(`.gitignore` 를 몰라 `_workspace` 사본까지 돈다) |
| inline hex | `web/`·`public/`의 토큰 밖 `#rrggbb` — design.md 토큰(`public/assets`) 사용 |
| console.log | engine/web 프로덕션 로그 누수 |
| **engine hangul** | ★불변 #1 — `engine/`에 한글 리터럴 = 로케일 누수 |
| **engine purity** | ★불변 #1·#3 — `engine/`에 DOM/fetch/localStorage/`Math.random`/`Date.now` = 포팅/결정론 누수 |
| i18n parity | ★불변 #2 — `i18n/{ko,vi}.json` 키 불일치 |
| **token role** | 의미 토큰 **교차 참조** 금지(§2.13 · DW-2R 배지 계약 `--engine-* ↔ --element-*` 양방향). **두 축**: ① **선언** — 의미 토큰 값은 팔레트/리터럴만 참조 · ② **소비(스코프 한정)** — `CONSUMER_SCOPES` 등재 클래스 블록(리드 배지/풀 칩) 안에서는 허용 축(`engine`) 밖 역할 토큰 금지. **전역 금지가 아니다**(오행 도넛은 `--element-*` 를 써야 맞다). 단독 실행 `node .claude/skills/lumi-qa/token-role-lint.mjs [--list]` · 검출력 증명 `…/token-role-lint.selftest.mjs`. **스코프 밖 소비처·JS 조립 토큰명·인라인 style 은 안 본다**(개수만 출력) |
| TODO/FIXME | 미해결 마커 |

## How to use
1. 빠른 읽기 `--fast` 먼저; QA 완료 선언 전 전체.
2. FAIL 섹션만 로그 꼬리 출력 → 그것만 읽고 고치고 재실행. 통과한 파일은 안 연다.
3. 정적 게이트가 못 잡는 것:
   - **엔진 결정론(§3.4)** → `qa-verifier` + `lumi-test`(전수 `npm test` · 단독 `node --test <파일>`).
   - **실행 웹 / design.md 시각** → `lumi-run`(`php -S`/정적) + `lumi-screens`(Playwright).
   - **SQL 인젝션 / 결제 / 방 프라이버시** → `security-auditor`.
   - **i18n 키 커버리지 / 콘텐츠 팩 스키마** → `lumi-contract`.

## Greenfield
`engine/`·`web/`·`api/`·테스트·`i18n/`가 생기기 전엔 정직하게 SKIP(부재 감지). 툴체인이 자라면 각 SKIP이 실게이트로 자동 전환. **php가 PATH에 없으면 php -l은 SKIP**(미검사 파일 수 표기).

## Token rule
소스 재독보다 게이트 요약 우선. FAIL이 지목한 파일만 연다.
