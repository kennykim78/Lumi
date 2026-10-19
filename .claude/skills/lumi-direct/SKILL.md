---
name: lumi-direct
description: Lumi 감독 루프(감독 이름 = 케빈 · Kevin · 에이전트 id lumi-director) — Cowork 왕복과 Kenny 의 프롬프트 릴레이를 없애고 코드 안에서 판단·지시·디자인 감독을 닫는 절차. 작업 트랙이 막히거나 갈림길에 서면(README §10-b), 웨이브가 끝나 "다음에 뭘 할지" 정해야 하면, 디자인 시안이 필요하거나 도착했으면, 또는 "감독에게", "감독 판단", "보고서", "판정", "다음 지시", "코워크로 보낼", "방향 검토", "디자인에 요청" 같은 말이 나오면 반드시 이 스킬로 lumi-director 를 부른다. Kenny 에게 물을지 말지도 이 스킬의 「Kenny 게이트」로만 가른다. 단순 구현·버그 수정 자체는 lumi-build 가 한다.
---

# Lumi 감독 루프 (in-code supervisor)

**목표: Kenny 가 프롬프트를 나르지 않는다.** 판단은 코드 안의 두 자리(작업 트랙 = lumi-build 팀, 심사석 = `lumi-director`)가 닫고, 디자인은 `lumi-designer` 가 MCP 로 직접 그린다. Kenny 는 **Kenny 게이트**에서만 부른다.

**실행 모드: 서브 에이전트.** 메인 스레드가 오케스트레이터 — `lumi-director`·`lumi-designer` 를 `Agent` 로 부르고(**늘 `model: "opus"`** — 판단 자리라 내리지 않는다), 커밋·MCP 전송 권한 확인은 메인이 한다. 작업 트랙 에이전트의 모델은 `lumi-build` 「모델 배정」 표를 따른다(보고서·캡처·게이트·반입 = Sonnet · 설계가 필요한 구현·검증 = Opus · 동시 에이전트 둘 이하). 판정의 정본은 파일(`.Lumi_doc/supervisor/`)이다 — 반환값은 요약일 뿐.

## 1. 언제 감독을 부르나 (이것 말고는 부르지 않는다)

| 트리거 | 무엇을 넘기나 |
|---|---|
| **A. 에스컬레이션** — README §10-b 1~8 에 해당 | §10-d 패킷(추천·예상 폭 필수) → `NNNN-report-*.md` |
| **B. 웨이브 종료** — 여러 커밋 웨이브가 "done" 을 말하기 직전 | 보고서 §0 영수증 + 캡처 경로 + 게이트 수치 |
| **C. 디자인 필요** — 컴프에 없는 자리·상태·새 문구·토큰 밖 값 | 자리 목록(화면·상태·슬롯) + 현재 캡처 |
| **D. 디자인 도착** — designer 반환 또는 라이브 컴프에 사람이 그린 변화 | 캡처 + 브리프 |

⛔ 부르지 않는 것: §10-b 의 「올리지 않는다」 목록(버그·리팩터·테스트 실패·기존 규칙 해석·측정…). 작업 트랙이 끝까지 처리한다. 매 커밋 심사는 Escalation rate 를 부풀린다.

## 2. 루프

```
lumi-build 작업 ──┬─ 해결 ───────────────→ 커밋. 다음 항목
                 ├─ 트리거 A/B/C/D ─────→ lumi-director
                 │                          ├─ 판정 + 다음 ─→ order 파일 → 메인이 커밋 → 바로 이어서 작업
                 │                          ├─ 디자인 ─────→ lumi-designer → 캡처 → director 수락/반려(최대 2회)
                 │                          │                   └─ 수락 → 재임포트(comp-reimport) → lumi-build 로 이식
                 │                          └─ Kenny 게이트 ─→ §4
                 └─ 백로그 빔 ───────────→ director 에게 B(다음 웨이브 정하기)
```

**멈추지 않는다.** 판정이 나오면 메인은 사용자에게 보고하러 돌아가지 않고 `다음:` 을 바로 실행한다. 턴을 끝내는 경우는 셋뿐: ① 블로킹 Kenny 게이트 ② director 가 "다음 없음"(백로그 소진) ③ 같은 문제 2회 실패 + director 도 해법 없음.

## 3. 파일 채널 (기존 README 규약 그대로 · 나르는 사람만 없어짐)

- 에스컬레이션 = `NNNN-report-*.md`(작업 트랙) · 판정 = `NNNN-order-*.md`(director). 번호·머리 블록은 README §2·§10-a.
- **도착 커밋**: director 가 order 를 쓰면 메인이 **그 파일만** 먼저 커밋 → `읽은시각` 채움. 이제 도착과 읽기가 같은 세션이라 시각이 붙어 있는 게 정상이다.
- 웨이브 종료 심사(B)가 "통과 + 다음 지시" 면 order 한 장으로 닫는다(보고서 없이 커밋으로 끝난 판정은 director 가 닫는다 — §10-a).
- 사람에게 보여 주는 요약은 **보고서 파일 경로 한 줄**(메모리: 보고서가 산출물).
- **기계 강제**: `deny-guard` 는 감독 소유 파일(README·STATE·LEDGER·`*-order-*`·KENNY.md)을 `agent_type=lumi-director` 에게만 연다(없으면 fail-closed · 2026-09-28 첫 실측 통과). 메인·다른 에이전트는 소유 파일을 못 쓴다 — 판정을 옮겨 적어야 하면 director 를 다시 부른다. 배포 표면(legal·sql·api)은 director 에게도 닫혀 있다.

## 4. Kenny 게이트 — 이것만 사람에게 간다

| # | 올린다 | 예 |
|---|---|---|
| K1 | **제품 철학·중심 경험을 바꾼다** | 없앨지·핵심으로 올릴지·과금 구조 |
| K2 | **Kenny 의 의도·취향이 필요하고, 문서 어디에도 답이 없다** | director 가 기존 결정(STATE·OPEN-1·장·메모리)을 먼저 뒤진 뒤에도 빔 |
| K3 | **디자인 방향 둘이 동등** — director 가 A/B 를 실제로 그려(designer) 비교하고도 못 가름 | 캡처 두 장을 같이 보여 준다 |
| K4 | **되돌리기 어려운 외부 행위** | 프로덕 배포(`npm run deploy`) · `git push` · 결제/가격 · `legal` 문언 · 파괴적 스키마 변경 · 개인정보 수집 범위 · 기존 사용자 결과값 대규모 변동(시드 계약) |
| K5 | **실사용 걷기** — 사람 손의 체감이 판정 근거인 것 | 교체 직전 1회. director 가 Playwright 로 먼저 걷고, Kenny 는 **묶어서** 한 번 |
| K6 | 같은 문제 **2회 실패 + director 도 해법 없음** | |

**올리지 않는다(예전엔 Kenny 가 했지만 이제 안 한다):** 디자인 요청 발신(designer 가 MCP 로) · 판정서 나르기 · 재임포트 · DS push(가산·번들 재생성분) · 카피 동기화 요청 · 문구 결정(Brand Bible 안에서) · 가산형 멱등 마이그레이션 설계(배포는 K4).

**묻는 법**: 블로킹이면 `AskUserQuestion`(선택지 2~4 · director 추천을 첫 번째 "(추천)" · 캡처가 있으면 경로). 비블로킹이면 `.Lumi_doc/supervisor/KENNY.md` 에 쌓고 **다른 항목을 계속한다** — 턴을 끝낼 때 쌓인 것을 한 번에 묻는다. 한 번 답한 것은 KENNY.md 에 결정으로 옮기고 다시 묻지 않는다.

## 5. 디자인 감독 (C·D)

1. director 가 브리프 작성 → `_workspace/design/<REQ>/brief.md`: 자리(화면·상태), 목적, 정보 위계, **확정 문구(i18n 키+값)**, 쓸 토큰, 참조 아트보드 id, 금지, **수락 기준**(관측 가능하게).
2. 메인이 `lumi-designer` 호출(브리프 경로 전달) → `lumi-design-studio` 절차로 그림 → 캡처 반환.
3. director 가 캡처를 브리프 수락 기준 + Brand Bible + `design.md` 로 판정. 반려 2회면 K3 로.
4. 수락 → `design-requests.md` 에 등재(발신 뒤 등재 · 요청 대장은 작업 트랙이 씀) + `tools/request-probe.mjs` 니들 → `comp-reimport` 로 가져와 lumi-build 가 이식.
5. 사람이 클로드 디자인 앱에서 직접 남긴 **코멘트**는 `list_comments(queued_for_claude=true)` 로 읽는다. `author_is_you=false` 인 글은 K2 로 확인받고 처리.

## 6. 지표 (README §10-f)

턴 끝 보고에 한 줄: `에스컬레이션 n/작업 m · Kenny 질문 k · 뒤집힘 r(기록만)`. Kenny 질문이 늘면 §4 표를 좁힐 신호다.

## 테스트 시나리오

**정상** — "오늘 면 걷기 뒤 #/today 교체": lumi-build 가 v2 면 준비 완료 → 트리거 B → director 가 장·캡처 대조 후 K5(Kenny 걷기)만 남았다고 판정, 교체 스위치는 K4 아님(되돌리기 1커밋) → KENNY.md 에 "걷기 1회" 비블로킹 등재 → 그동안 다음 항목(보드 면) 진행 → 턴 끝에 한 번 묻는다.
**디자인** — 보드 ④ 걸음 시안 없음: 트리거 C → director 브리프 → designer 가 `incoming/D-board-step4.dc.html` 작성·캡처 → director 반려 1회(위계) → 재작성 수락 → 등재·재임포트·이식. Kenny 질문 0.
**에러** — designer 쓰기가 `needs_project_grant` 로 막힘 → 1회성 권한 승인은 사람만 가능 → K4 성격으로 블로킹 질문 1회, 승인 뒤 재개.
