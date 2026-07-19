---
name: yeona-flow-qa
description: Machine-sweep yeona's screen-transition and feedback quality (design.md §10). Use to audit flow correctness — dead-ends, prev-screen state leaks, scroll position, dead taps (no visual feedback), banned native dialogs, and sheet/dialog discipline — across routes × states. Runs a static scan + a Playwright transition matrix and writes _workspace/flow-qa-report.md with per-cell verdicts and A-policy prescriptions. Run after any flow/feedback change and as a standing gate before qa-verifier.
---

# yeona flow QA (전환·피드백 기계 순회)

플로우 전환의 잘못된 부분을 **기계 순회**로 색출한다. 정책 SSOT = `design.md §10`, 처방 = `yeona-feedback-kit`.

## Run it
```bash
node .claude/skills/yeona-flow-qa/flow-qa.mjs            # 로컬 정적서버(내장) + 시드 프로필로 순회
node .claude/skills/yeona-flow-qa/flow-qa.mjs --base https://lumi-three-pi.vercel.app   # 배포 대상
node .claude/skills/yeona-flow-qa/flow-qa.mjs --json
```
산출: `_workspace/flow-qa-report.md`(셀×판정 표 + 위반별 A 정책 계층 처방). exit 비0 = 위반 존재.

## 검사 항목 (§C-2)

1. **정적 grep** — `alert(`·`confirm(`·`window.prompt(` 사용 0(파일:라인 보고, PWA `deferred.prompt()` 제외) · 에러 문구 키가 복구 CTA(`retry`/`돌아가기`) 없이 쓰인 경로 후보.
2. **전환 매트릭스(Playwright)** — 라우트 × {정상·리로드·뒤로가기}(+빈 상태·에러 fetch-차단 = best-effort):
   - ⓐ **막다른 길**: 화면에 행동 가능 요소(보이는 버튼/링크/입력) 0 → FAIL.
   - ⓑ **상태 누수**: 전환 후 이전 화면 잔재(`_situation`/열린 시트/폼값)가 남는가.
   - ⓒ **스크롤 위치**: 전환 직후 `scrollTop===0`(최상단) 인가.
   - ⓓ **더블탭 중복 제출**: 제출 버튼 2연타가 중복 요청/렌더를 만드는가.
   - ⓔ **폼 보존**: 결과→"다시 보기" 복귀 시 입력값 보존.
3. **피드백 존재성** — 안전 버튼(복사·저장·공유·보기) 탭 후 **1초 내 시각 변화**(DOM 변이/토스트/시트/다이얼로그) 존재. 무반응 탭 = FAIL.
4. **시트/다이얼로그 규율** — 열림 시 배경 스크롤 잠금·포커스 트랩·백버튼=닫기(라우트 이탈 아님).

## 커버리지 정직성

한 회전이 순회한 (라우트×상태) 셀과 **건너뛴 셀을 리포트에 명시**한다(무음 절단 금지). 파괴 버튼(삭제·나가기)은 피드백-탭 검사에서 제외(비가역).

## 위반 처방

각 위반은 A 정책 계층으로 처방한다 — 예: `alert()` → 계층 2/3/4 컴포넌트, 막다른 길 → 복구 CTA(계층 1/2), 무반응 탭 → 토스트(계층 2). 일괄 수선은 **`yeona-feedback-kit`** 으로.

## 게이트 편입

`lumi-build` 웨이브의 상비 게이트로 **qa-verifier 앞 단**에 둔다(전환·피드백은 유닛테스트가 못 잡음). 엔진·시드·퍼널 무접촉 — 표시/전환 계층만 검사.
