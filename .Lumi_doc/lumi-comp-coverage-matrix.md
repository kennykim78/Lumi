# 컴프 커버리지 매트릭스 — 아트보드 → 구현 (기계 산출)

> ⚠️ **생성물이다.** 손으로 쓴 내용은 다음 생성 때 지워진다.
> 갱신: `node tools/comp-coverage-matrix.mjs --write` · 상태 선언은 `tools/comp-coverage-matrix.mjs` 의 `ART_STATUS`.
> 사고·판정 기록은 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에.

> **방향이 반대인 표가 하나 더 있다** — `lumi-comp-mirror-map.md`(미러 → 아트보드).
> 한 방향만으로는 "미러 없는 아트보드"와 "아트보드 없는 미러"가 각각 한쪽에서만 보인다. 둘 다 둔다.

**아트보드 71개** — 구현됨 32 · 미이식 16 · **미구현(E버킷) 21** · superseded 1 · 비화면 1

**계약 검토** — 미검토 70 · 통과 0 · **통과(테스트 고정) 1** · **충돌 0** · 합 71/71  ·  **충돌 이력**(직교 축) 총 3 · 닫힘 3 · **열림 0**

> **구현 상태와 다른 축이다** — 구현 상태는 "만들었나", 계약 검토는 "만들어도 되나"를 묻는다.
> 기본값은 `미검토`이고 **이미 구현된 것도 예외가 아니다**(검토를 거친 적이 없다).
> 웨이브 착수 전 그 웨이브 아트보드가 `미검토`면 FAIL — `node tools/comp-coverage-matrix.mjs --wave R2`.

`증거` =이 아트보드의 한글 텍스트 중 i18n 값과 일치하는 것(라벨) / 그중 제품 소스가 실제로 그리는 것.
**분류 근거가 아니다** — 흔한 크롬 단어가 충돌해 미구현 아트보드도 1~2건이 뜬다(실측 최대 2).
선언 부패 감지에만 쓴다(미구현인데 3건 이상 → FAIL).

| 아트보드 | 상태 | 도착 | 계약 검토 | 미러 | 바인드/구현 | 앵커 | 증거(일치/라벨/텍스트) | 비고 |
|---|---|---|---|---|---|---|---|---|
| `1d` | 구현됨 | — | 미검토 | `today.static.js` | `screens/today.js` | 7 | 36/36/67 | — |
| `1e` | 구현됨 | — | 미검토 | `report-coach.static.js` | `ui/ReportView.js` | 17 | 16/16/26 | — |
| `2a` | 구현됨 | — | 미검토 | `home-warm.static.js` | `screens/home.js` | 17 | 15/15/28 | — |
| `2b` | 비화면 | — | 미검토 | — | `ui/mascot.js` | — | 0/0/15 | 마스코트·폼 일러스트 사양 시트 — 화면이 아니다 |
| `3a` | 구현됨 | — | 미검토 | `friend.static.js` | `screens/friend.js` | 8 | 13/13/24 | — |
| `3b` | 구현됨 | — | 미검토 | `work.static.js` | `screens/work.js` | 8 | 8/8/22 | — |
| `3c` | 구현됨 | — | 미검토 | `dating.static.js` | `screens/dating.js` | 10 | 20/20/28 | — |
| `3d` | 구현됨 | — | 미검토 | `board.static.js` | `boardView.js` | 5 | 5/5/21 | — |
| `4a` | 구현됨 | — | 미검토 | `splash.static.js` | — | 1 | 1/1/1 | — |
| `4b` | 구현됨 | — | 미검토 | `onboarding-info.static.js` | `screens/onboarding.js` | 11 | 10/10/14 | — |
| `4c` | 구현됨 | — | 미검토 | `people-list.static.js` | `screens/people-list.js` | 8 | 9/9/19 | — |
| `4d` | 구현됨 | — | 미검토 | `people-detail.static.js` | `screens/people-detail.js` | 13 | 13/13/28 | — |
| `4e` | 구현됨 | — | 미검토 | `settings.static.js` | `screens/settings.js` | 18 | 18/18/21 | — |
| `4f` | 미이식 | — | 미검토 | — | `capture.js` | — | 2/2/4 | 9:16 공유카드 — 캔버스 렌더라 DOM 미러가 원리적으로 불가 |
| `5a` | 구현됨 | — | 미검토 | `join-form.static.js` | `screens/join-form.js` | 5 | 10/10/12 | — |
| `5b` | 구현됨 | — | 미검토 | `join-waiting.static.js` | `screens/join-waiting.js` | 6 | 6/6/18 | — |
| `5c` | 구현됨 | — | 미검토 | `history-detail.static.js` | `screens/history-detail.js` | 10 | 10/10/27 | — |
| `6a` | superseded | — | 미검토 | — | `screens/room-create.js` | — | 11/11/12 | → 8a 가 정본(방 TTL 고지·수정 링크·호스트 배지가 8a 에만 있다) · **컴프 미표시 = RC5-1 미반영 · 우리 선언 근거** |
| `6b` | 구현됨 | — | 미검토 | `room-waiting.static.js` | `screens/room-waiting.js` | 9 | 9/9/18 | — |
| `6c` | 구현됨 | — | 미검토 | `room-solo.static.js` | `screens/room-solo.js` | 9 | 9/9/10 | — |
| `6d` | 구현됨 | — | 미검토 | `room-unlock.static.js` | `screens/room-unlock.js` | 14 | 14/14/17 | — |
| `6e` | 구현됨 | — | 미검토 | `join-pair.static.js` | `screens/join-pair.js` | 2 | 2/2/3 | — |
| `6f` | 구현됨 | — | 미검토 | `curious-result.static.js` | `screens/curious-result.js` | 8 | 7/7/20 | — |
| `6g` | 구현됨 | — | 미검토 | `report-preview.static.js` | `screens/report-preview.js` | 12 | 12/12/16 | — |
| `6h` | 구현됨 | — | 미검토 | `report-archive.static.js` | `ui/ReportView.js` | 13 | 13/13/31 | — |
| `6i` | 미이식 | — | 미검토 | — | `screens/share-sheet.js` | — | 7/7/12 | 공유 시트 |
| `7a` | 구현됨 | — | 미검토 | `home-cold.static.js` | `screens/home.js` | 18 | 17/17/20 | — |
| `7b` | 구현됨 | — | 미검토 | `people-empty.static.js` | `screens/people-list.js` | 11 | 11/11/11 | — |
| `7c` | 구현됨 | — | 미검토 | `daily-people-empty.static.js` | `screens/daily-people-empty.js` | 4 | 4/4/6 | — |
| `7d` | 구현됨 | — | 미검토 | `connection-banner.static.js` | `ui/ConnectionBanner.js` | 2 | 2/2/3 | — |
| `7e` | 구현됨 | — | 미검토 | `loading-skeleton.static.js` | — | 1 | 1/1/1 | — |
| `8a` | 구현됨 | — | 미검토 | `room-create.static.js` | `screens/room-create.js` | 12 | 12/12/14 | — |
| `8b` | 구현됨 | — | 미검토 | `today-entry.static.js` | `screens/today-entry.js` | 11 | 11/11/13 | — |
| `8c` | 구현됨 | — | 미검토 | `friend-entry.static.js` | `screens/friend-entry.js` | 14 | 13/13/16 | — |
| `8c2` | 미이식 | — | 미검토 | — | `screens/friend-entry.js` | — | 9/9/11 | 친구 진입 · **친구와 친구** 모드(친구 A×B) — 8c 의 두 번째 상태 |
| `8d` | 구현됨 | — | 미검토 | `dating-entry.static.js` | `screens/dating-entry.js` | 11 | 11/11/13 | — |
| `8e` | 구현됨 | — | 미검토 | `work-entry.static.js` | `screens/work-entry.js` | 13 | 13/13/15 | — |
| `9a` | 미이식 | — | 미검토 | — | `ui/feedback/toast.js` | — | 1/1/1 | 토스트(피드백 계층) |
| `9b` | 미이식 | — | 미검토 | — | `ui/feedback/bottomSheet.js` | — | 3/3/11 | 바텀시트 — 사람 저장 |
| `9c` | 미이식 | — | 미검토 | — | `ui/feedback/confirmDialog.js` | — | 2/2/5 | 확인 다이얼로그 — 파괴적 액션 |
| `10a` | 미이식 | — | 미검토 | — | `ui/BirthPicker.js` | — | 2/2/2 | 생년월일 · 접힘 |
| `10b` | 미이식 | — | 미검토 | — | `ui/BirthPicker.js` | — | 9/9/11 | 생년월일 · 패널 펼침 |
| `10c` | 미이식 | — | 미검토 | — | `ui/BirthPicker.js` | — | 8/8/11 | 온보딩 생일 패널 |
| `11a` | 미이식 | — | 미검토 | — | `context.js` | — | 7/7/7 | Context 칩(CW-C C-3) |
| `11b` | 미이식 | — | 미검토 | — | `chapter.js` | — | 4/7/7 | 챕터 렌즈 5단(CW-C C-5) — 5단 라벨은 콘텐츠 팩이라 i18n 증거가 2/7 |
| `11c` | 미이식 | — | 미검토 | — | `ui/discovery.js` | — | 7/7/11 | 왜 이렇게 나왔나요 접기(C-2) |
| `11d` | 미이식 | — | 미검토 | — | `ui/discovery.js` | — | 0/0/1 | 내일 예고(C-6) — 문구가 콘텐츠 팩이라 i18n 증거 0 |
| `11e` | 미이식 | — | 미검토 | — | `ui/discovery.js` | — | 1/1/3 | 앵커 문장(C-6) |
| `12a` | 미이식 | — | 미검토 | — | `recentMemory.js` | — | 0/0/4 | 재계산 기억 · 점 있음(C-4) — 본문이 콘텐츠 팩이라 i18n 증거 0 |
| `12b` | 미이식 | — | 미검토 | — | `recentMemory.js` | — | 0/0/2 | 재계산 기억 · 미니(C-4) |
| `13a` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 1/1/6 | R2 오늘 리추얼 — 카드 덱 |
| `13b` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/9 | R2 — 플립 → 결과 |
| `13c` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 1/1/8 | R2 — 재방문 · 재선택 불가 |
| `13d` | **미구현(E)** | 2026-07-28 | 통과(테스트 고정) | — | — | — | 1/1/10 | R1 L1 리드 로테이션 — eyebrow **4종** + 이유 1줄(2026-08-07 컴프가 5→4 축소 · 카드=보류) |
| `13e` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/8 | R2 — 질문 칩 + 건너뛰기 |
| `13f` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/9 | R3 카테고리 리추얼 — 두 사람의 카드 · 대기 |
| `13g` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/2 | R3 — 3·2·1 동시 플립 |
| `13h` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/10 | R5 L4 Reflection — 저녁 회수(답 3종 · 1탭 종결) |
| `13i` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/10 | R5 — 주간 회고 · 30일 변화 서사 |
| `13j` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/12 | R6 보드 2차 — 참여 4소스 |
| `13k` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/21 | R6 — 취향 입력 시트 |
| `14a` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/9 | R4 보드 1차 — 3막 · 프로그레스 · Secret Queue |
| `14b` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/3 | R4 — 플립 3박자(모션 사양) |
| `14c` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/6 | R4 — Echo 캡션 |
| `14d` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/12 | R6 — Event(틀 1 + 내용 교체) · 3종 변형은 14j 로 도착 |
| `14e` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 2/2/12 | R6 — Replay 홈 버전 · 히스토리 행은 14i 로 도착 |
| `14f` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/6 | R4 — Completion · 봉인 |
| `14g` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 0/0/7 | R4 — 낭독 모드(우상단 "작게 보기" 토글) |
| `14h` | **미구현(E)** | 2026-07-28 | 미검토 | — | — | — | 2/2/18 | R6 — 로스터 · 소스 배지 |
| `14i` | **미구현(E)** | 2026-08-05 | 미검토 | — | — | — | 1/1/7 | R6 — Replay 히스토리 목록 행(권유 톤 없음) · 14e 의 대기분 |
| `14j` | **미구현(E)** | 2026-08-05 | 미검토 | — | — | — | 0/0/10 | R6 — Event 카드 3종(같은 틀 · 문구만 교체) · 14d 의 대기분 |

**FAIL 0.**

> 관측 창: 라이브 스냅샷 `_comp-import/live-Yeona-Redesign.dc.html` · **434,544 B** · 아트보드 71.
> 라이브가 갱신되면 재임포트 후 이 표를 다시 생성해야 한다 — 스냅샷 밖의 신규 아트보드는 이 표에도 없다.
