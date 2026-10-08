---
name: lumi-test
description: Scaffold and run automated tests for Lumi — portable engine unit tests (Node's built-in node --test, zero deps) first, then PHP API tests and web client tests. Use when asked to add tests, set up a test suite, write a unit/integration test, or check the engine determinism contract. The project currently has ZERO real tests (greenfield).
---

# Testing Lumi (웹 우선)

현재: **테스트 인프라 없음**(그린필드). 실제 스위트 전까지 "테스트 통과"는 유효 증거가 아니다 — `qa-verifier`는 실행 출력 + 읽은 코드에 의존.

## 엔진 유닛테스트가 최우선 (`node --test` — 무의존)

Lumi에서 가장 높은 리스크·가장 순수한 로직은 **포터블 엔진**(`engine/*.js`)이다. 결정론이 깨지면 결과가 폴링/재진입마다 바뀌어 신뢰가 붕괴된다(비즈니스 핵심). 엔진은 순수 JS·무의존이라 **Node 내장 러너**로 충분(번들러·jest 불필요):

```bash
npm test                        # ★전수 — tools/suite-run.mjs(잠금 + git 이 아는 시험만 · ignored 제외 개수·이름 출력)
node --test engine/fortune.test.js   # 단독 확인 — 파일을 꼭 준다
```

⛔**경로 인자 없는 `node --test` 를 전수로 쓰지 않는다**(2026-10-08 Kenny 결정 · `0336`) — Node 24 기본 탐색은 `.gitignore` 를 몰라 `_workspace` 증거 사본까지 돈다(가짜 빨강 RB1~RB5). `_workspace` 에 남기는 시험 사본은 `.txt` 로.

테스트는 `engine/__tests__/` 또는 `engine/<name>.test.js`. `import` ESM(엔진과 동일).

**엔진 계약(lumi-plan-v2 §3.4) — 먼저, 깨질 때 실패하게:**
- **결정론:** `generateDaily(u,'2026-07-01',pack)` 100회 → `deepEqual`. `generateBoard(room)` 동일 방 100회 동일.
- **대칭:** `generatePairwise(a,b,ctx)` == `generatePairwise(b,a,ctx)`(정렬 시드).
- **오행 매핑:** 목-화=generate, 목-토=control, 목-목=same.
- **띠 현지화:** birth 1999(卯) → zodiac 인덱스 동일, KR 'rabbit' / VN 'cat'(locale 분기).
- **band 경계:** 33/34/66/67 → caution/mid/mid/good.
- **보드 안전:** 인원 2~10 가변 throw 0, 빌런 카드는 **친한친구 모드만**.
- **clamp:** 모든 score ∈ [1,100].
- **순수성:** 더미 팩(구조만, 텍스트 0)으로 전 경로 동작 — 엔진에 한글/DOM/fetch/`Math.random`/`Date.now` 0.

## PHP API 테스트 (api/ — php 필요)

엔드포인트는 `php -S`로 띄우고 `curl`/스크립트로 계약 검증: `room.php` create→join→get 폴링이 `Room`/`Person` shape(§2)을 반환, prepared statement(인젝션 입력으로 오류 없이 거부), TTL 정리, 결제(`report.php`) 멱등. (php 부재 환경은 `lumi-run` 대안 참조.)

## 웹 클라이언트 테스트 (web/)

화면 로직(라우팅·상황 분기·폴링 클라·공유카드)·`t()` 키 렌더. 무거운 프레임워크 없이 DOM 단위 검증(예: jsdom + node --test) 또는 Playwright(`lumi-screens`)로 흐름.

## Rule

실제 행동을 단언하지 않는 테스트는 없느니만 못하다. 모든 테스트는 덮는 동작이 깨지면 실패해야 한다. 통과 **그리고** 망가뜨렸을 때 실패함을 둘 다 보인 뒤 커버리지 선언. 엔진 결정론은 특히 — "같은 입력 동일" 테스트를 해피패스보다 먼저.
