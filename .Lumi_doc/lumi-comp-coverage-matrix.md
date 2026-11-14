# 컴프 커버리지 매트릭스 — 아트보드 → 구현 (기계 산출)

> ⚠️ **생성물이다.** 손으로 쓴 내용은 다음 생성 때 지워진다.
> 갱신: `node tools/comp-coverage-matrix.mjs --write` · 상태 선언은 `tools/comp-coverage-matrix.mjs` 의 `ART_STATUS`.
> 사고·판정 기록은 `.Lumi_doc/lumi-comp-extraction-incidents.md` 에.

> **방향이 반대인 표가 하나 더 있다** — `lumi-comp-mirror-map.md`(미러 → 아트보드).
> 한 방향만으로는 "미러 없는 아트보드"와 "아트보드 없는 미러"가 각각 한쪽에서만 보인다. 둘 다 둔다.

**아트보드 74개** — 구현됨 37(미러 32 · 선언 5) · 미이식 23 · **미구현(E버킷) 10** · superseded 3 · 비화면 1

**계약 검토** — 미검토 52 · 통과 20 · **통과(테스트 고정) 1** · **충돌 1** · 합 74/74  ·  **충돌 이력**(직교 축) 총 54 · 닫힘 52 · **열림 2**

> **구현 상태와 다른 축이다** — 구현 상태는 "만들었나", 계약 검토는 "만들어도 되나"를 묻는다.
> 기본값은 `미검토`이고 **이미 구현된 것도 예외가 아니다**(검토를 거친 적이 없다).
> 웨이브 착수 전 그 웨이브 아트보드가 `미검토`면 FAIL — `node tools/comp-coverage-matrix.mjs --wave R2`.

`증거` =이 아트보드의 한글 텍스트 중 i18n 값과 일치하는 것(라벨) / 그중 제품 소스가 실제로 그리는 것.
**분류 근거가 아니다** — 흔한 크롬 단어가 충돌해 미구현 아트보드도 1~2건이 뜬다(실측 최대 2).
선언 부패 감지에만 쓴다(미구현인데 3건 이상 → FAIL).

| 아트보드 | 상태 | 도착 | 계약 검토 | 미러 | 바인드/구현 | 앵커 | 증거(일치/라벨/텍스트) | 비고 |
|---|---|---|---|---|---|---|---|---|
| `1d` | 구현됨(미러) | — | 미검토 | `today.static.js` | `screens/today.js` | 7 | 37/37/67 | — |
| `1e` | 구현됨(미러) | — | 미검토 | `report-coach.static.js` | `ui/ReportView.js` | 17 | 16/16/26 | — |
| `2a` | 구현됨(미러) | — | 미검토 | `home-warm.static.js` | `screens/home.js` | 17 | 15/15/28 | — |
| `2b` | 비화면 | — | 미검토 | — | `ui/mascot.js` | — | 0/0/15 | 마스코트·폼 일러스트 사양 시트 — 화면이 아니다 |
| `3a` | 구현됨(미러) | — | 미검토 | `friend.static.js` | `screens/friend.js` | 8 | 9/9/24 | — |
| `3b` | 구현됨(미러) | — | 미검토 | `work.static.js` | `screens/work.js` | 8 | 8/8/22 | — |
| `3c` | 구현됨(미러) | — | 미검토 | `dating.static.js` | `screens/dating.js` | 10 | 20/20/28 | — |
| `3d` | 구현됨(미러) | — | 미검토 | `board.static.js` | `boardView.js` | 5 | 5/5/21 | — |
| `4a` | 구현됨(미러) | — | 미검토 | `splash.static.js` | — | 1 | 1/1/1 | — |
| `4b` | 구현됨(미러) | — | 미검토 | `onboarding-info.static.js` | `screens/onboarding.js` | 8 | 12/12/14 | — |
| `4c` | 구현됨(미러) | — | 미검토 | `people-list.static.js` | `screens/people-list.js` | 8 | 9/9/19 | — |
| `4d` | 구현됨(미러) | — | 미검토 | `people-detail.static.js` | `screens/people-detail.js` | 13 | 13/13/28 | — |
| `4e` | 구현됨(미러) | — | 미검토 | `settings.static.js` | `screens/settings.js` | 16 | 18/18/21 | — |
| `4f` | 미이식 | — | 미검토 | — | `capture.js` | — | 2/2/4 | 9:16 공유카드 — 캔버스 렌더라 DOM 미러가 원리적으로 불가 |
| `5a` | 구현됨(미러) | — | 미검토 | `join-form.static.js` | `screens/join-form.js` | 5 | 16/16/20 | — |
| `5a-2` | 구현됨(선언) | 2026-08-26 | 미검토 | — | `screens/join-form.js` | — | 15/15/20 | RC16 ① 신규 프레임(아트보드 73 → 74) — `5a` 합류 폼의 **「이 기기를 돌려 쓰기」 변형**. ★**배선 2026-08-26**(지시 0096 조건 3 · Kenny 「둘 다」): `joinFormHtml` 에 `mode:"code"|"pass"` 를 넣고 **폼 안 2분할 세그먼트**로 오간다(앞 단계 0 · 새 라우트 0). `pass` = 코드 필드 없음 · 순번 `join.pass.ordinal`(**틀** `{n}`) · CTA `다음 사람에게 넘기기` · 두 고지. ★**뒤의 둘은 동작이라 테스트가 든다**(`web/joinPass.test.js` P1~P9): `reset()` 이 앞사람 값을 지우고(P6), 폼이 **브라우저 저장소를 안 쓰며**(P7 스파이), 돌려 쓰기는 `rememberMember` 를 **안 부른다**(P8 — 세션 키는 「이 기기가 누구인가」인데 방금 그 사람은 이 기기의 정체가 아니다). ⚠️**남은 것 하나 — 매운맛 고지 블록**(`이 방은 매운맛 카드를 씁니다`·`좋아요, 같이 할게요`·`나는 빼 주세요`). **`5a` 도 안 그린다**(RC13 미구현 델타 4 · 미러 결손 `5a(8)`)이라 **두 방식 패리티는 성립**하지만, 개인 옵트아웃은 **멤버 단위 상태**가 필요하고 그 자리는 `sql/`·`api/` 뿐이다(이번 회차 **편집 금지**). 게다가 `0076` 이 「옵트아웃이 지목을 만든다」를 **감독 미결**로 세워 뒀다 — 제품 정책을 내가 지어내지 않는다 |
| `5b` | 구현됨(미러) | — | 미검토 | `join-waiting.static.js` | `screens/join-waiting.js` | 6 | 6/6/20 | — |
| `5b-2` | 미이식 | 2026-08-22 | 미검토 | — | `screens/join-waiting.js` | — | 6/6/20 | RC13 ③ 예측 자리 — `5b` 대기 로스터의 **매운맛 「빠져 있음」 변형**. ★**기반 6/8 은 이미 그린다**(합류 완료 · 곧 케미 보드가 열려요 · 잠시만 기다려주세요 · 친구들이 들어오는 중 · 케미 보드 열기 · 내 오늘 케미 보러 가기 — 실측). ⚠️**미구현 델타 2**: 「매운맛 카드 — 나는 빠져 있어요」·「다시 참여할 수 있어요」 — 조건 5 가 `web/` 편집을 조건 4 로 한정해 **이번엔 안 그렸다**. ★예측 `R3`·`R4` 는 도구가 **「없다」로 찍었지만 실제로는 있었다**(하이픈 문법 · 보고 §1) |
| `5c` | 구현됨(미러) | — | 미검토 | `history-detail.static.js` | `screens/history-detail.js` | 10 | 10/10/27 | — |
| `6a` | superseded | — | 미검토 | — | `screens/room-create.js` | — | 11/11/12 | → 8a 가 정본(방 TTL 고지·수정 링크·호스트 배지가 8a 에만 있다) · **컴프 미표시 = RC5-1 미반영 · 우리 선언 근거** |
| `6b` | 구현됨(미러) | — | 미검토 | `room-waiting.static.js` | `screens/room-waiting.js` | 9 | 9/9/18 | — |
| `6c` | 구현됨(미러) | — | 미검토 | `room-solo.static.js` | `screens/room-solo.js` | 9 | 9/9/10 | — |
| `6d` | 구현됨(미러) | — | 미검토 | `room-unlock.static.js` | `screens/room-unlock.js` | 14 | 14/14/17 | — |
| `6e` | 구현됨(미러) | — | 미검토 | `join-pair.static.js` | `screens/join-pair.js` | 2 | 2/2/3 | — |
| `6f` | 구현됨(미러) | — | 미검토 | `curious-result.static.js` | `screens/curious-result.js` | 8 | 8/8/20 | — |
| `6g` | 구현됨(미러) | — | 미검토 | `report-preview.static.js` | `screens/report-preview.js` | 12 | 12/12/16 | — |
| `6h` | 구현됨(미러) | — | 미검토 | `report-archive.static.js` | `ui/ReportView.js` | 13 | 13/13/31 | — |
| `6i` | 미이식 | — | 미검토 | — | `screens/share-sheet.js` | — | 7/7/12 | 공유 시트 |
| `7a` | 구현됨(미러) | — | 미검토 | `home-cold.static.js` | `screens/home.js` | 18 | 17/17/20 | — |
| `7b` | 구현됨(미러) | — | 미검토 | `people-empty.static.js` | `screens/people-list.js` | 11 | 10/10/11 | — |
| `7c` | 구현됨(미러) | — | 미검토 | `daily-people-empty.static.js` | `screens/home.js` | 4 | 4/4/6 | — |
| `7d` | 구현됨(미러) | — | 미검토 | `connection-banner.static.js` | `ui/ConnectionBanner.js` | 2 | 2/2/3 | — |
| `7e` | 구현됨(미러) | — | 미검토 | `loading-skeleton.static.js` | — | 1 | 1/1/1 | — |
| `8a` | 구현됨(미러) | — | 미검토 | `room-create.static.js` | `screens/room-create.js` | 12 | 12/12/14 | — |
| `8b` | 구현됨(미러) | — | 미검토 | `today-entry.static.js` | `screens/today-entry.js` | 11 | 12/12/13 | — |
| `8c` | 구현됨(미러) | — | 미검토 | `friend-entry.static.js` | `screens/friend-entry.js` | 14 | 14/14/16 | — |
| `8c2` | 미이식 | — | 미검토 | — | `screens/friend-entry.js` | — | 9/9/11 | 친구 진입 · **친구와 친구** 모드(친구 A×B) — 8c 의 두 번째 상태 |
| `8d` | 구현됨(미러) | — | 미검토 | `dating-entry.static.js` | `screens/dating-entry.js` | 10 | 11/11/13 | — |
| `8e` | 구현됨(미러) | — | 미검토 | `work-entry.static.js` | `screens/work-entry.js` | 13 | 13/13/15 | — |
| `9a` | 미이식 | — | 미검토 | — | `ui/feedback/toast.js` | — | 1/1/1 | 토스트(피드백 계층) |
| `9b` | 미이식 | — | 미검토 | — | `ui/feedback/bottomSheet.js` | — | 3/3/11 | 바텀시트 — 사람 저장 |
| `9c` | 미이식 | — | 미검토 | — | `ui/feedback/confirmDialog.js` | — | 2/2/5 | 확인 다이얼로그 — 파괴적 액션 |
| `10a` | 미이식 | — | 미검토 | — | `ui/BirthPicker.js` | — | 2/2/2 | 생년월일 · 접힘 |
| `10b` | 미이식 | — | 미검토 | — | `ui/BirthPicker.js` | — | 9/9/11 | 생년월일 · 패널 펼침 |
| `10c` | 미이식 | — | 미검토 | — | `ui/BirthPicker.js` | — | 8/8/11 | 온보딩 생일 패널 |
| `11a` | 미이식 | — | 미검토 | — | `context.js` | — | 6/7/7 | Context 칩(CW-C C-3) |
| `11b` | 미이식 | — | 미검토 | — | `chapter.js` | — | 4/7/7 | 챕터 렌즈 5단(CW-C C-5) — 5단 라벨은 콘텐츠 팩이라 i18n 증거가 2/7 |
| `11c` | 미이식 | — | 미검토 | — | `ui/discovery.js` | — | 6/6/11 | 왜 이렇게 나왔나요 접기(C-2) |
| `11d` | 미이식 | — | 미검토 | — | `ui/discovery.js` | — | 0/0/1 | 내일 예고(C-6) — 문구가 콘텐츠 팩이라 i18n 증거 0 |
| `11e` | 미이식 | — | 미검토 | — | `ui/discovery.js` | — | 1/1/3 | 앵커 문장(C-6) |
| `12a` | 미이식 | — | 미검토 | — | `recentMemory.js` | — | 0/0/4 | 재계산 기억 · 점 있음(C-4) — 본문이 콘텐츠 팩이라 i18n 증거 0 |
| `12b` | 미이식 | — | 미검토 | — | `recentMemory.js` | — | 0/0/2 | 재계산 기억 · 미니(C-4) |
| `13a` | 미이식 | 2026-07-28 | 통과 | — | `screens/ritual-pick.js` | — | 7/7/7 | R2 오늘 리추얼 — 카드 고르기. W3 구현(비복원 추출 `web/ritualDeck.js` · 라우트 `#/ritual`). **의도된 델타**: 스킵 버튼 추가(충돌① 판정 · 컴프에 없음). 상태 승격은 캡처 승인 후 |
| `13b` | 미이식 | 2026-07-28 | 통과 | — | `screens/ritual-card.js` | — | 2/2/9 | R2 — 결과. W3 구현. **의도된 델타**: CTA 1개("이 카드 저장"=R5 이관 · 충돌④ 판정) · 3D 플립 없음(컴프 reduced-motion 규정 채택). 상태 승격은 캡처 승인 후 |
| `13c` | 미이식 | 2026-07-28 | 통과 | — | `screens/ritual-done.js` | — | 5/5/8 | R2 — 재방문·재선택 불가. W3 구현. **재시도 버튼 없음**(컴프 주석 원문). 충돌 ①② 는 컴프가 이미 교정해 소멸(자정 규약·시각 미표시). 상태 승격은 캡처 승인 후 |
| `13d` | 미이식 | 2026-07-28 | 통과(테스트 고정) | — | `leadBlock.js` | — | 5/5/10 | R1 L1 리드 로테이션 — eyebrow **4종** + 이유 1줄(2026-08-07 컴프가 5→4 축소 · 카드=보류) · **W3 C3 에서 1d 삽입 완료**(`web/ui/leadBadge.js` 칩 + `web/leadBlock.js` 조립 + `web/screens/today.js` 배치) · 상태 승격은 캡처 승인 후 |
| `13e` | 미이식 | 2026-07-28 | 통과 | — | `screens/context-stage.js` | — | 6/7/7 | R2 — 결과 직전 질문 스테이지. W3 구현(진입 8b 칩의 **승격** · 신규 표면 0). 칩 2택(`alone`=스킵과 중복이라 미표시·정의는 보존)·지연 없음. 상태 승격은 캡처 승인 후 |
| `13f` | 미이식 | 2026-07-28 | 통과 | — | `screens/room-ritual-wait.js` | — | 5/5/9 | R3 — 두 사람의 카드·상대 대기. 지시 0009 조건 1 착지(**서버 무접촉** — 결정 B 로 slot 미전송 · 상대 카드 미표시). 13a 축 재사용(`room-ritual-wait.test.mjs` 5 test · 새 검사 0). 상태 승격은 캡처 승인 후 |
| `13g` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 0/0/2 | R3 — 3·2·1 동시 플립 |
| `13h` | superseded | 2026-07-28 | 통과 | — | `screens/v2-revisit-card.js` | — | 5/5/10 | R5 L4 Reflection — 저녁 회수(답 3종 · 1탭 종결). ★0428 §5 R5-23a 착지: 컴프 정본은 갈음 판 RC33-W 23a(회수 · 묻기 · 답한 뒤)이고 이 옛 판은 「저녁」 글자 · 시계 가르기가 있어 그대로 옮기지 않았다(09장 §2-g 정정). 선언 부패 FAIL(제품이 이 판 문구 5건을 그린다 · 상한 2)이 미구현을 막았고, 뜻으로는 23a 갈음이라 superseded 로 둔다(0428 qa D3 · 미이식 = 구현은 있으나 미러만 없는 것과 다르다). 플래그 v2Revisit 꺼짐 |
| `13i` | superseded | 2026-07-28 | 통과 | — | `screens/v2-revisit-card.js` | — | 0/0/10 | R5 — 주간 회고 · 30일 변화 서사. ★0429 §3-1 RV5: 컴프 정본은 갈음 판 RC33-W 23b(주간 · 수락 0423) · 23c(30일 · 수락 0425)이고 반입 e77a512 · 착지 247a10f · 31b2f5e. 13h 선례(f226809)와 같은 꼴 — 플래그 v2Revisit 이 꺼져 있어도 구현이 섰고 갈음 판이 정본이면 superseded 다 |
| `13j` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 0/0/12 | R6 보드 2차 — 참여 4소스 |
| `13k` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 0/0/21 | R6 — 취향 입력 시트 |
| `14a` | 구현됨(선언) | 2026-07-28 | 통과 | — | `boardQueue.js` | — | 9/9/13 | R4 보드 1차 — 3막 · 프로그레스 · Secret Queue. ★0429 §4 행 8 R4-14a 착지: 옛 파티 보드 `web/boardView.js` 가 `labels.queue` 가 있을 때만 `web/boardQueue.js` 의 큐 패널을 세운다(플래그 `boardQueue` 기본 꺼짐 · KR · VN 설정 미기재 · 켜기 0 · 꺼짐 = 보드 DOM 직렬화 sha 가 HEAD 와 같다). 잠금 `web/boardQueue.test.js` Q1~Q13 — 큐 상태 두 값(전부 덮음 · 전부 엶)에서 generateBoard · computeBoard 산출 바이트 동일 · 요청 0 · 저장 0 · 게이트는 기존 closeFriends · spicyOptOut 가 만든 villain 카드만 가린다 · 예측(G-2) 0 · 서버 새 칸 0. 픽셀 비교 아님 · 실렌더 캡처 360 · 390 은 웨이브 G 몫(CSS 막대 · 색 · 폭은 이 선언이 안 본다) |
| `14b` | 구현됨(선언) | 2026-07-28 | 통과 | — | `boardFlip.js` | — | 0/0/3 | R4 — 플립 3박자(모션 사양). ★0429 §4 행 9 R4-14b 착지(22a 환호 박자 포함): 옛 파티 보드 `web/boardView.js` 의 큐 경로(`labels.queue`)가 새로 열린 카드에 `web/boardFlip.js` 의 3박자(0.6 / 0.4 / 0.5 s · 색종이 6 · reduced-motion 은 박자 유지 + 180ms 크로스페이드)를 건다(플래그 `boardQueue` 기본 꺼짐 · 켜기 0 · 새 ko 키 0). 잠금 `web/boardFlip.test.js` F1~F9. 픽셀 비교 아님 · 색종이 색(반입본 #E4C55E · #D9564C)은 토큰이 없어 기존 토큰으로 대신 · 실렌더 캡처 360 · 390 은 웨이브 G 몫 |
| `14c` | 구현됨(선언) | 2026-07-28 | 통과 | — | `boardEcho.js` | — | 1/1/6 | R4 — Echo 캡션. ★0429 §4 행 10 R4-14c 착지(22b 풀 셋 포함): 옛 파티 보드 큐 경로가 `web/boardEcho.js` 의 한 줄을 세운다(공개 3~5 s 뒤 · 판마다 1 · 탭 소멸 · 다음 카드 소멸 · 풀 선택 = 기존 `board.seed` 의 순수 함수)(플래그 `boardQueue` 기본 꺼짐 · 켜기 0 · 새 ko 키 4). 잠금 `web/boardEcho.test.js` E1~E10. 픽셀 비교 아님 · 실렌더 캡처 360 · 390 은 웨이브 G 몫 |
| `14c-2` | 구현됨(선언) | 2026-08-22 | 통과 | — | `boardView.js` | — | 2/2/5 | ★**예측 밖 도착** — 빈 자리 카드(「오늘은 이 카드가 없어요」/「빠진 사람이 많은 날엔 건너뛰어요」). ⚠️ 감독은 이것을 **RC14 발신 대기**(Kenny)로 적었는데 **디자인이 먼저 그려 보냈고 내용이 같았다** — `0078 §1ⓒ` 로 **RC14 발신 취소**. ★**두 트랙이 독립적으로 같은 답에 도달한 것은 그 답이 자연스럽다는 교차 증거다.** ★★**규칙과 화면이 같은 사건의 두 얼굴이다**: 후보 풀 하한(`tools/aggregate-card-rule.mjs` `canShowPointingCard`)이 「후보가 모자라면 안 낸다」이고, **그때 사용자가 보는 것이 이 장**이다. 2026-08-22 배선 — `engine/board.js` 가 `skipped:[{kind,reason:"no_candidates"}]` 를 내고 `boardView.renderEmptySlotCard` 가 그 자리를 지킨다(유닛 `web/boardEmptySlot.test.js` E1~E5). ⚠️ **팩 부재로 없는 카드에는 안 뜬다** — 그건 콘텐츠 문제라 조용히 넘기는 게 맞다(`E4` 가 잠근다) |
| `14d` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 0/0/12 | R6 — Event(틀 1 + 내용 교체) · 3종 변형은 14j 로 도착 |
| `14e` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 2/2/12 | R6 — Replay 홈 버전 · 히스토리 행은 14i 로 도착 |
| `14f` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 0/0/6 | R6 — Completion · 봉인(2026-08-19 지시 0048 §1 감독 판정으로 R4→R6 · 동결 :188 G-3) |
| `14g` | **미구현(E)** | 2026-07-28 | 통과 | — | — | — | 0/0/7 | R4 — 낭독 모드(우상단 "작게 보기" 토글) |
| `14h` | **미구현(E)** | 2026-07-28 | **충돌** | — | — | — | 2/2/18 | R6 — 로스터 · 소스 배지 |
| `14i` | **미구현(E)** | 2026-08-05 | 통과 | — | — | — | 1/1/7 | R6 — Replay 히스토리 목록 행(권유 톤 없음) · 14e 의 대기분 |
| `14j` | **미구현(E)** | 2026-08-05 | 통과 | — | — | — | 0/0/10 | R6 — Event 카드 3종(같은 틀 · 문구만 교체) · 14d 의 대기분 |

**FAIL 0.**

> 관측 창: 라이브 스냅샷 `_comp-import/live-Yeona-Redesign.dc.html` · **456,850 B** · 아트보드 74.
> 라이브가 갱신되면 재임포트 후 이 표를 다시 생성해야 한다 — 스냅샷 밖의 신규 아트보드는 이 표에도 없다.
