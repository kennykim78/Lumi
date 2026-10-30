---
name: lumi-build
description: Orchestrate any Lumi feature, bugfix, or refactor end-to-end across the specialist agent team (architect → engine/backend/frontend engineers → qa-verifier, with security-auditor & refactorer on demand). Plans, implements, and ADVERSARIALLY verifies every "done" claim against real output (node engine tests, php -l, running web). Use whenever asked to implement, build, add, change, fix, refactor, design a screen, scaffold, or ship anything in Lumi (루미 시간대별 운세→관계 플랫폼, 웹 우선 Cafe24 PHP) — and for follow-ups like "다시/재실행/업데이트/수정/보완", "이전 결과 기반으로", "이번엔 엔진만 다시". Do NOT use for a one-line question, a single trivial edit, or a pure read-only lookup.
---

# Lumi Build Orchestrator (웹 우선)

Lumi 전문 에이전트·도구 스킬을 **생성 → 검증** 파이프라인으로 엮어, 실제 증거 없이는 무엇도 "done"으로 보고되지 않게 한다. 메인 스레드(너)가 오케스트레이터: 분해·디스패치·수집·검증 게이트.

**스택(확정): 웹 먼저(Cafe24 PHP + MySQL) → 네이티브 나중.** 클라이언트 JS(웹) + **포터블 JS 엔진** + 얇은 PHP 백엔드 + Country Layer. 엔진은 JS(브라우저 실행·RN 포팅), PHP는 방·저장·콘텐츠만, 파티는 **PHP REST + 2~3초 폴링**(WebSocket 없음). 광고는 검증기 생략.

**실행 모드: 서브 에이전트(`Agent`).** 독립 병렬은 `run_in_background: true`. 독립 단계는 한 메시지에서 팬아웃, 수집 후 게이트(팬인).

**모델 배정(2026-09-30 Kenny 지시 · Opus 주간 한도로 세 번 도중 종료 실측)** — 기준은 크기가 아니라 **「틀렸을 때 누가 잡느냐」**. `Agent` 호출마다 `model` 을 명시한다.
| `model: "opus"` — 판단이 곧 산출물 | `model: "sonnet"` — 원자료가 이미 있고 따라 하는 일 |
|---|---|
| `lumi-director`(심사석) · `qa-verifier`(거짓 초록 방지) · `lumi-designer` · `security-auditor` · `architect` | 보고서 작성(게이트 원자료 인용만) · 캡처 다시 찍기 · 게이트 두 회차 실행 · 반입·등재(선례 있는 절차) |
| 판정서가 「시험 먼저 빨강 → 설계」를 요구하는 구현 — engine·결정론·시드·새 잠금·정규식/파서/추출기·`api/`·`sql/`·보안 | 작은 이월(주석 한 줄·문구 한 키·도구 안내 줄) · 판정서에 **글자까지 적힌** 옮겨 넣기(생성 사슬) · 이어받기(끊긴 작업 마무리, 설계가 이미 선 것) |
| 애매하면 Opus | — |
★**안전장치**: Sonnet 이 친 코드 커밋(`[live]`·`[door]`)은 웨이브 끝 **Opus `qa-verifier`** 가 반드시 한 번 적대 검증한다. 한도로 끊기면 반쯤 된 작업 트리를 먼저 읽고(`git status`·`git diff`) 이어받는다 — 새로 시작하지 않는다.
⛔**위임 글 머리 한 줄(모든 서브 에이전트 프롬프트 첫머리 · 0334 §2-14 · RULES 18):** 「가드 경로 읽기 = Read/Grep · 셸 인자·문자열 조립·스크립트 파일로 경로 넘기기 0 · 셸 덧붙이기 0 · 체크는 읽기만(push·deploy·서버 쓰기 명령 0) · 막히면 멈추고 보고」.

## 불변 6원칙 (모든 단계가 강제)
1 엔진 국가·로케일 무관 + **포터블 JS**(engine/는 PHP/DOM/네트워크/저장/한글 0) · 2 UI 하드코딩 0 · 3 결정론 시드 · 4 상황 진입 · 5 사람 저장=결과 · 6 러버블 코어(B3) 우선.

> ★**불변 3 각주 — 콘텐츠 풀 증량 표준(2026-07-21):** 픽이 `pool[floor(rand()*pool.length)]`라 **풀 증량(append-only 포함)은 당일 픽을 이동시켜 기존 사용자의 그날 텍스트를 바꾼다.** 결정론(시드/rand)은 유지되나 팩 버전 간 안정성은 없다. **커밋·보고서에 "기존 결과 불변"·"인덱스 보존 → 결과 동일" 표현 금지**(부정확). engine freeze 테스트는 시드/rand를 잠그지 팩 증량 안정성을 검사하지 않는다. 정확한 서술 = "인덱스 순서는 보존되나 픽이 pool.length 의존이라 그날 문구는 바뀐다(엔진 결정론은 유지)".

## 팀 (누가)
| 에이전트 | 역할 | 언제 |
|---|---|---|
| `architect` | 계획·분해·폭발반경 | 멀티파일 변경의 첫 단계 |
| `engine-engineer` | `engine/*.js`(포터블 JS 엔진)·콘텐츠 팩 스키마 | 엔진/데이터 계약 단계 |
| `backend-engineer` | `api/*.php`·`cron/`·`sql/`(방·저장·리포트·콘텐츠·MySQL, 얇게) | PHP 백엔드 단계 |
| `frontend-engineer` | `public/`·`web/`(웹 클라 바닐라 JS·UI·i18nClient·파티 폴링·공유카드) | 웹 클라 단계 |
| `qa-verifier` | 모든 주장의 적대적 검증 | **매** 구현 단계 직후 |
| `security-auditor` | 읽기전용 감사(SQL·결제·방·PII·매운맛) | api/·결제·딥링크 변경 후, 출시 전 |
| `refactorer` | 정리·중복제거(동작 무변경) | 품질 패스만 |
| `lumi-director` | **감독(심사석)** — 장·헌법·화면·제품 철학 관점 재검토·판정·다음 지시·디자인 감독 | 에스컬레이션 · 웨이브 종료 · 디자인 필요/도착 (`lumi-direct`) |
| `lumi-designer` | 클로드 디자인 MCP 직접 조작(시안 작성·캡처) | director 브리프가 있을 때만 (`lumi-design-studio`) |

> ★**2026-09-28 — Cowork 감독 폐지 · 코드 안 감독.** 예전에 "보고서 → Kenny 가 Cowork 로 나름 → 판정 → Kenny 가 나름"이던 자리는 전부 `lumi-direct` 로 간다. **Kenny 에게는 `lumi-direct` §4 Kenny 게이트만 묻는다.** 판정이 나오면 멈추지 말고 `다음:` 을 이어서 실행한다.

## 도구 스킬 (어떻게)
| 스킬 | 용도 |
|---|---|
| `lumi-impact` | 폭발반경(engine/·web/ JS import 그래프) — 공유 엔진/모듈 편집 전 |
| `lumi-contract` | i18n 키 패리티(ko↔vi) + `t()` 커버리지 + 콘텐츠 팩 스키마(fortune·chemistry `{A}{B}`) — 화면/i18n/콘텐츠 변경 후 |
| `lumi-qa` | 전체 게이트(tsc·php -l·tests·정적스캔·엔진 순수·i18n 패리티) — 릴리스 게이트 |
| `lumi-test` | 엔진 JS 유닛테스트(§3.4 최우선) |
| `lumi-run` | 로컬 웹 실행(`php -S`) + 엔드포인트 스모크 |
| `lumi-screens` | Playwright로 로컬 웹 모바일 뷰포트 스크린샷 → design.md 리뷰 |
| `yeona-feedback-kit` | 피드백 계층(design.md §10) 자동 적용 — 입력/에러/완료/선택/파괴 표면에 계층 판정·`web/ui/feedback` 배선·금지패턴(alert·중앙모달·에러단독) 차단 — 화면/피드백 구현·수정 시(frontend 단계) |
| `yeona-flow-qa` | 전환·피드백 기계 순회(정적 alert/confirm/prompt 금지 + Playwright 전환 매트릭스: 막다른길·스크롤·상태누수·무반응탭·시트규율) → `_workspace/flow-qa-report.md` — **UI/전환/피드백 변경 후 qa-verifier 앞단 상비 게이트** |

## 워크플로우

### Phase 0 — 컨텍스트 확인 (항상 먼저)
`_workspace/`와 요청으로 모드 결정: 없음→**초기 실행**; 있음+부분요청→**부분 재실행**(영향 에이전트만, 이전 산출물 먹임); 있음+새 작업→**새 실행**(`_workspace/`→`_workspace_prev/`). 중간물 `_workspace/{step}_{agent}_{artifact}.md`.

**그린필드:** `public/`·`web/`·`engine/`·`api/`가 생기기 전 초기 실행은 스캐폴딩(B1: Cafe24 PHP+MySQL+웹 스켈레톤+engine JS 모듈). lumi-plan-v2 §9 B0~B8(엔진 B2는 화면 B4와 병렬, **러버블 코어 B3 최우선**).

### Phase 1 — 계획 (architect)
공유 엔진/콘텐츠/계약 접촉 시 `lumi-impact` 먼저 → `architect` 디스패치 → 번호 계획(`done=<관측가능>`) → `_workspace/01_architect_plan.md`. 명확하면 진행. 크거나 모호하면 사용자가 아니라 **`lumi-director` 에게 먼저**(`lumi-direct` 트리거 A) — Kenny 게이트에 걸릴 때만 사람에게 간다.

### Phase 2 — 구현 (engine / backend / frontend)
3-트랙 라우팅: `engine-engineer`(engine JS) ∥ `backend-engineer`(api PHP) ∥ `frontend-engineer`(public/web 클라). **독립 단계 병렬**(`run_in_background`), 의존(api 응답 계약 ↔ 클라 fetch ↔ engine 입력 shape)은 순서. UI는 design.md 토큰(인라인 hex 금지), 엔진은 한글·DOM·PHP 누수 금지, PHP는 PDO prepared·얇게. 각자 검증 명령(엔진 node 테스트 / `php -l` / `tsc`) + `file:line` 보고. 빨간 상태는 done 아님. `_workspace/02_{agent}_{step}.md`.

> ★**컴프 아트보드를 착지시켰으면 같은 커밋에서 셋을 같이 옮긴다** (2026-08-11 절차 신설):
> ① `tools/comp-coverage-matrix.mjs` 의 `ART_STATUS` 선언(`미구현 → 미이식` + `impl` 경로)
> ② `comp-coverage-matrix.test.mjs` 의 **절대수**(미구현/미이식/E버킷/착지분) — **갱신 사유를 주석에**
> ③ 그 아트보드의 `conflicts[]` — **착지한 것만** `closed: true`(판정만 한 것은 열어 둔다)
> 그리고 **새 라우트를 만들었으면 상시 하네스 경로에 넣는다**(`render-coverage` FAIL 축).
>
> **왜 절차인가** — `13d`·`13a`·`13c·13e` **세 번 연속** 매트릭스가 「선언 부패」로 먼저 잡았다.
> 지금은 절차가 없어서 **검사가 매번 1번 타자**다. 검사는 그대로 두되,
> **검사가 잡는 것이 「갱신을 잊은 경우」가 되게** 한다 — 그게 검사의 제자리다.

### Phase 3 — 검증 (yeona-flow-qa → qa-verifier) — 게이트

**3-0. 전환·피드백 상비 게이트 (UI/전환/피드백 변경이면 qa-verifier 앞단 필수).** `yeona-flow-qa` 1회전 실행 → `_workspace/flow-qa-report.md`: 정적 `alert/confirm/prompt` 금지(§A) + 전환 매트릭스(막다른길·스크롤 위치·상태 누수·무반응 탭·시트/다이얼로그 규율). 위반은 **`yeona-feedback-kit`** 처방(계층 판정 → `web/ui/feedback` 배선)으로 수선 후 재순회 0 위반까지. (엔진/시드/퍼널 무접촉 — 전환·표시 계층만. 순수 엔진·백엔드 전용 변경이면 스킵.)

**3-1. 적대적 검증 (qa-verifier).** **비협상·점진적**: 각 구현 단계 직후. 재현(테스트/`php -l`/실행 웹) + 실제 `file:line` + **경계면 교차**(엔진 출력↔클라 소비, PHP 응답 JSON↔클라 fetch↔엔진 입력). `{claim,verified,evidence,gaps}`. `verified:false`→Phase 2 복귀(자동 재시도 1회). i18n/콘텐츠/화면 변경 시 `lumi-contract`. `_workspace/03_qa_{step}.md`.

### Phase 4 — 전문가 (조건부)
api/·결제·딥링크·sql 변경 → `security-auditor`(SQL 인젝션·결제 무결성·방 접근·PII·매운맛). 정리 → `refactorer`(한 관심사), 이후 재검증.

### Phase 5 — 릴리스 게이트 & 보고
`lumi-qa` 전체 게이트 → UI 변경엔 `lumi-run`+`lumi-screens` → 보고(`file:line`·증거·gap). 빨간 상태 done 금지. 하네스 변경은 `_archive/202610/CLAUDE_변경이력.md` 맨 아래 표에(CLAUDE.md 에는 포인터만).

### Phase 6 — 감독 심사 & 다음 (`lumi-direct`)
- **갈림길(README §10-b)을 만나면** Phase 도중이라도 §10-d 패킷을 쓰고 `lumi-director` 를 부른다 — Kenny 에게 먼저 묻지 않는다.
- **디자인이 필요하면**(컴프에 없는 자리·새 문구·토큰 밖 값) 직접 짓지 말고 director 브리프 → `lumi-designer` → 수락 → 재임포트 → 이식.
- **웨이브가 끝나면** 사용자에게 돌아가기 전에 director 웨이브 종료 심사(트리거 B). 판정의 `다음:` 이 있으면 **이어서 실행**한다. 턴을 끝내는 건 블로킹 Kenny 게이트·백로그 소진·2회 실패뿐.
- 턴 끝 보고: 보고서/판정 경로 + `KENNY.md` 쌓인 질문 + 지표 한 줄(`lumi-direct` §6).
- ★**보고 커밋 직전 `node --test tools/measure/0228-guard.test.mjs` 한 번**(전수 아님 · 1초대 · `0323 §3 ⑧`·§6-B ⑩) — 보고 파일은 **자기 게이트 뒤에** 들어온다(게이트가 그 파일을 못 본다 · W1 실물 `0320`·`9cb88b8`). 보고서에 실행 줄(`ℹ pass N / fail 0` · 시각)을 한 줄 적는다.

## 제약
- **포팅 경계:** 운세/궁합/보드 로직은 `engine/` JS에만 — `web/`·`api/`로 새지 않게. PHP 얇게.
- **디자인** = `.Lumi_doc/design.md`. 인라인 hex·토큰 발명 금지(토큰은 `public/assets`).
- **Cafe24:** WebSocket 없음(폴링), cron 제약(TTL cron+lazy), 트래픽 한계. 익명·무로그인·방 TTL·제3자 데이터 최소화. 광고 검증기 생략.
- **BMAD는 기획 전용**(`docs/bmad/`). 구현+QA는 이 하네스.
- ★**전수 = `npm test`**(2026-10-08 Kenny 결정 · `0336`). 실체 `tools/suite-run.mjs` — 잠금(A7 · 겹치면 「겹침」 75)을 잡고, 인자가 없으면 `git ls-files --cached --others --exclude-standard` 를 Node 기본 패턴으로 거른 목록을 **명시**해 넘긴다(「제외한 ignored 매치 N개」와 이름을 찍는다). ⛔**경로 인자 없는 `node --test` 를 전수로 쓰지 않는다** — Node 24 기본 탐색은 `.gitignore` 를 몰라 `_workspace` 증거 사본까지 돈다(실물: `_workspace/0336/qa-fix-a8rb2/old-runbook-test.mjs` → 가짜 빨강 RB1~RB5). 단독 확인은 `node --test <파일>` 그대로. `_workspace` 에 남기는 시험 사본은 `.txt` 로.
- **병렬 에이전트 위생(2026-09-28 실측):** ① `git worktree` 는 **저장소 밖**(`C:\tmp\…`·세션 스크래치)에 만든다 — `_workspace/` 안에 두면 경로 인자 없는 `node --test` 가 그 안 시험까지 발견해 전수가 두 배(4577개·829초 → qa-gate 600초 상한 초과)가 되고 옛 코드 빨강이 섞인다(지금 `npm test` 는 ignored 라 안 돈다 — 그래도 밖에 둔다). 지울 때 node_modules 정션부터 푼다. ② 서버 띄우는 시험은 `listen(0)` + error→reject(고정 포트 = 동시 실행 시 매달림). ③ 전수(`npm test`)와 qa-gate 를 동시에 돌리지 않는다(같은 잠금이 막는다). ④ `git add` 는 파일 이름으로만. ⑤ 게이트 창(전수 `npm test`·qa·완주·면·극부하)이 도는 동안 **같은 에이전트도** 저장소 안에 쓰지 않는다 — 보고 초안·스크래치는 세션 스크래치(저장소 밖). 창 시작·끝 `git status --short` 0 을 같이 찍는다(실물 `0318` r1: 초안을 `.Lumi_doc/supervisor/` 에 58초 둔 사이 `0240-count-shape` 가 ENOENT). ⑥ 동시 에이전트는 둘 이하(세션 사용량 한도로 두 번 도중 종료 — 2026-09-28·29). ★**2026-10-19 Kenny: 병렬 여부와 모델 배분은 케빈(감독)이 정한다** — 현행 상한 = `.Lumi_doc/supervisor/README.md §11-e`(셋 · Opus ≤ 2 · 셋째는 Sonnet·저장소 쓰기 0·게이트 창 밖 · 한도로 끊기면 그 회차부터 둘). 메인은 판정서의 병렬·model 표를 그대로 띄운다.

## 데이터 전달
반환값 기반(주) + 파일 기반(`_workspace/`, 감사 추적). 에러: 1회 재시도 후 누락 명시; 상충은 출처 병기·증거가 결정; 검증 2회 실패는 블로커 보고·중단(거짓 verified 최악).

## 테스트 시나리오
**정상** — "케미 보드에 '오늘 술값' 카드 추가": Phase 0 → `lumi-impact`(engine/board.js) → `architect` → `engine-engineer`가 `whoPays` 결정론 추출 ∥ `frontend-engineer`가 BoardCard UI를 design.md 토큰·`t()`로 ∥ (필요시)`backend-engineer` 방 응답 shape → `tsc`/node 테스트/`php -l` → `qa-verifier`가 결정론(같은 방 동일)+엔진출력↔카드 shape+i18n 패리티 → `lumi-contract` → `lumi-qa` → 보고.
**에러** — 엔지니어는 done인데 `qa-verifier`가 engine/board.js에서 `Math.random()`(폴링마다 보드 변동) 또는 PHP 응답 `member_birth`↔엔진 `birth` 불일치 발견 → `verified:false` → 정확한 gap으로 복귀 → 재검증 → 1회 후 실패면 블로커 보고·중단.
