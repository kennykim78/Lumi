# LUMI — 전역 상태 누수 전수 감사 (W7-2)

> 작성: 2026-07-06 · 대상: `web/app.js`·`web/join.js` 모듈 전역 가변 변수 · **감사 전용(코드 수정 0)**
> 근거: 작업지시서 `.Lumi_doc/lumi-workorder-v3.md` §W7-2 · 코드 직접 감사(HEAD)
> 판정: 모듈 전역 **9개**(app.js 8 + join.js 1) · 누수 **HIGH 1 · LOW 2(무해 포함) · 폴러 누수 0**

---

## 1. 전역 3열 표 (설정 / 소비 / 클리어)

### web/app.js (8)

| # | 전역(선언) | 설정 지점(쓰기) | 소비 지점(읽기) | 클리어 지점(null/리셋) | 판정 |
|---|-----------|----------------|----------------|----------------------|------|
| 1 | `_activeCleanup` (`app.js:106`) | `setCleanup` `:108` · `chainCleanup` `:124` (호출: 소프트잠금 `:1836`·호스트방 `:3530`·리포트 `:2990`) | `runCleanup` `:111-113` | `runCleanup` `:117`(매 `mount()` 시작 `:5049`) · `setCleanup(null)` `:108` | **무해** — 폴러 정리 seam, 매 mount에서 무조건 실행 |
| 2 | `_pendingDropOff` (`app.js:137`) | `armDropOff` `:139`(today `:1399`·couple `:1956`·party `:3255`) | `flushDropOff` `:145` | `markCoreComplete` `:142`(reveal 도달 `:1552`·`:1952`·`:2243`·`:3546`) · `flushDropOff` `:147`(매 `mount()` `:5050`) | **무해** — 계측 전용, 매 mount flush |
| 3 | `_shareContext` (`app.js:156`) | `goShare` `:3119`(직후 `location.hash='#/share'` `:3121`) | `renderShare` `:3647` | `renderShare` `:3648`(진입 시 무조건, 직접 진입 포함) | **무해** — 설정↔소비 원자적, 진입 무조건 null |
| 4 | `_activeParty` (`app.js:170`) | `setActiveParty` `:172`(파티 create 성공 `:3427`) | `renderParty` `:3257`(→ `renderPartyResume` `:3268`) | `clearActiveParty` `:175`(만료 resume `:3289`·새 모임 `:3305`) · 덮어쓰기 `:3427` · 새로고침(비영속) | **LOW(설계상 지속)** — §2.3 참조 |
| 5 | `_todayEmphasis` (`app.js:195`) | 홈 onSelect `:336`(**#/today 라우트로 가드**) · resolve today `:5013`(q.s 有) | `renderToday` `:1401` | `renderToday` `:1402`(진입 무조건) | **무해** — 설정이 #/today로 가드돼 stale 불가('work'만 값 有→항상 ?s로 today 소비) |
| 6 | `_situation` (`app.js:202`) | 홈 onSelect `:337`(**전 상황 무가드**) · resolve today `:5012` · resolve couple `:5020`(q.s 有) | `renderToday` `:1403` · `renderCouple` `:1958` | 두 소비 지점 진입 무조건 null `:1404`·`:1959` | **HIGH 누수** — §2.1 |
| 7 | `_curiousOrigin` (`app.js:209`) | 홈 people 카드 `:377` · today bored 진입 `:1562` · people 목록 `:3783`(모두 직후 `#/curious` 이동) | `renderCurious` `:2265` | `renderCurious` `:2266`(진입 무조건) | **LOW(무해)** — §2.2 |
| 8 | `_tabbarEl` (`app.js:4933`) | `mountTabBar` `:4952`(온보딩 통과 후 1회, `if(_tabbarEl)return` 가드 `:4935`) | `updateTabBar` `:4958-4960` | 없음(앱 수명 싱글턴) | **무해** — 화면 상태 아님, 영속 UI 셸 |

### web/join.js (1)

| # | 전역(선언) | 설정 지점(쓰기) | 소비 지점(읽기) | 클리어 지점(null/리셋) | 판정 |
|---|-----------|----------------|----------------|----------------------|------|
| 9 | `_guestPoll` (`join.js:49`) | `renderJoinedParty` startPolling 결과 대입 `:315` | `stopGuestPoll` `:51-52` | `stopGuestPoll` `:54`(재진입 前 `:314` · 보드 reveal `:328` · `pagehide` `:405`) | **무해** — 폴러 누수 0(§3) |

---

## 2. 누수 분석 (심각도·재현·수정 방향)

### 2.1 `_situation` "party 지뢰" — 상황 핸드오프가 궁합 결과를 오염 · **[HIGH · 오렌더 + 결정론 위반]**

**근본 원인:** 홈 `onSelect`가 `_situation`을 **모든 상황에 대해 무조건** 설정한다(`app.js:337`).
그러나 소비자는 `renderToday`·`renderCouple` **둘뿐**이고, 🍺 party(`situation='party'`)의 라우트는
`#/party`라 `?s=`를 싣지 않으며(`carries=false` `:340-341`) `renderParty`는 `_situation`을 **소비하지 않는다**.
→ party 클릭 후 `_situation='party'`가 **소거되지 않고 잔존**한다.
(대조: `_todayEmphasis`는 `:336`에서 `s.route==='#/today'`로 가드돼 같은 지뢰가 없다.)

**재현 경로 (세션 내, 인앱 링크만으로 도달):**
1. 홈 → 🍺 **모임(party)** 탭 → `#/party`. 이 시점 `_situation='party'`(잔존).
2. 하단 탭 → 👥 **People**(`#/people`) → 사람 1명 탭 → `#/people/:id`(`renderPersonDetail`).
3. 사람 상세의 **"궁합" 링크**(`coupleLink.href = '#/couple?p=<id>'` `:4275`) 탭.
4. `resolve` couple: `q.s`가 null(`?p`만) → `if(q.s)` 거짓 `:5020` → `_situation` **미덮어씀**.
5. `renderCouple`이 `situation='party'`(stale)로 진입 `:1958`.

**영향 (2중):**
- **결정론 오염(불변 #3 위반 체감):** `situation`이 엔진으로 흘러
  `generatePairwise(pa,pb,ctx,pack,'party')` `:2164` + 캐시 키 `couple:${sortedKey}:${ctx}:party` `:2163`.
  → 상황 salt(`ctx:sit:party`)가 붙어 **같은 페어·같은 날인데 점수·내용이 clean 진입(situation=null, 레거시 바이트)과 달라진다.**
  사용자에겐 "직전에 party를 눌렀는지"에 따라 궁합 결과가 바뀌는 비결정 현상.
- **시각 오렌더:** `screenHeader(title,'party')` `:1965`가 `data-situation='party'`(VALID_SITUATIONS 통과 `:273`)로
  궁합 화면을 **모임 무드색**으로 칠하고, 렌즈 분기(`titleKey`/`introKey` `:1960-1963`)는 'party'가
  date/bond 아님이라 기본 couple 문구로 떨어져 무드색과 텍스트가 불일치.

**수정 방향 (승인 후):** 홈 `onSelect`에서 `_situation`을 **소비 라우트에서만** 설정.
`app.js:337`을 `_situation = (s.route === '#/today' || s.route === '#/couple') ? s.situation : null;`로
가드(=`_todayEmphasis` `:336`과 동형). 대안: `renderParty`/`renderPartyCreate` 진입 시 `_situation=null`,
또는 `mount()`가 비소비 라우트 진입 시 `_situation`·`_todayEmphasis`를 클리어. **홈 onSelect 가드가 최소·국소.**

> 참고: `#/today` 직접 진입(bare, `?s` 없음)도 같은 뿌리로 stale 'party'를 읽어
> `generateDaily(...,'party')` `:1507`를 오염시킬 수 있으나, **bare `#/today`로 가는 인앱 링크가 없어**
> (탭바에 today 없음·상황 카드는 항상 `?s` 동반) 수동 URL 편집에서만 도달 → 도달성 낮음. 근본 수정은 동일.

### 2.2 `_curiousOrigin` — 계측 귀속 잔존 가능성 · **[LOW · 무해(analytics only)]**

세 설정 지점(`:377`·`:1562`·`:3783`) 모두 **직후 `location.hash='#/curious'`로 이동**하고,
`renderCurious`는 진입 시 **무조건** 소비·null(`:2265-2266`). 값은 `trackCuriousOpen(origin)` 계측에만 쓰임(`:2267`).
설정↔소비가 사실상 원자적이라 실사용 stale 창이 없다. 만에 하나 잔존해도 **다음 curious 진입에서 즉시 클리어**되고
영향은 `curious_open` origin 라벨 1회 오귀속뿐(결과·프라이버시 무영향). **수정 불요(관찰 대상).**

### 2.3 `_activeParty` — 죽은 방 핸들 지속 · **[LOW · 설계상 의도(문서화됨)]**

`_activeParty`는 라우트 이탈에도 **의도적으로 지속**되는 호스트 파티 재개 핸들(선언 주석 `:158-168`).
읽는 곳은 `renderParty` **한 곳뿐**이라 다른 화면으로 새지 않는다(cross-screen bleed 0).
파티 종료/TTL 만료 후에도 사용자가 "이어하기"를 누르기 전까지 죽은 `roomId`를 가리킬 수 있으나,
resume 시 `getRoom` 에러 → `clearActiveParty` `:3289`로 회수된다. 모듈 변수(비영속)라 새로고침 시 소멸.
pair(소프트잠금) 방은 여기 저장 안 됨(`startSoftLock`은 `setActiveParty` 미호출 — grep 확인). **누수 아님.**

---

## 3. 폴러 누수 0 확인

| 폴러 | 시작 | 정지 seam | 이탈 시 보장 |
|------|------|-----------|-------------|
| 호스트 방(`mountHostRoom`) | `startPolling` `:3512` | `setCleanup(handle.stop)` `:3530` · reveal `handle.stop()` `:3542` | 매 `mount()`의 `runCleanup` `:5049`가 stop |
| 소프트잠금(`startSoftLock`) | `startPolling` `:1826` | `setCleanup(handle.stop)` `:1836` · reveal 시 `handle.stop()` `:1831` | 동일 `runCleanup` |
| 게스트(`join.js renderJoinedParty`) | `startPolling` `:315`→`_guestPoll` | `stopGuestPoll` `:314`(재진입)·`:328`(reveal)·`pagehide` `:405` | join.html은 단일 문서(라우터 없음), pagehide로 정지 |

- 두 앱 폴러 모두 `startPolling` **직후 동기적으로** `setCleanup` 등록 — 사이에 `await`/조기 return 없음 → 등록 누락 경로 없음.
- `renderPartyResume` 재개는 `mountHostRoom` 직접 호출이나 그 안에서 `setCleanup` 재등록되고, resume 버튼은 첫 클릭 시 `disabled`(`:3283`)로 중복 방지.
- `renderCouple` 소프트잠금은 `softStarted` 가드(`:2082`·`:2095`·`:2103`)로 중복 방 생성·고아 poller 차단.
- **결론: 기존 "폴러 누수 0" 보장 유지 (앱·게스트 모두).**

---

## 4. 요약 (top 위험)

1. **[HIGH] `_situation` party 지뢰** — 🍺모임 클릭 후 `#/couple?p=`(사람 상세 "궁합" 링크) 진입 시
   stale `'party'`가 `generatePairwise` salt+캐시 키를 오염 → 같은 페어·날의 궁합 결과가 비결정적으로 바뀜 + 헤더 무드색 오렌더.
   수정: 홈 onSelect `:337`을 today/couple 라우트에서만 설정(가드).
2. **[LOW/무해] `_curiousOrigin`** — 원자적 설정↔소비라 실사용 stale 창 없음, 최악 계측 1회 오귀속. 관찰만.
3. **[LOW/설계] `_activeParty`** — 재개 핸들로 의도적 지속, 소비처 단일(renderParty), resume-error로 회수. 누수 아님.

**폴러 누수: 0 (확인).** · **수정 필요 실누수: 1건(§2.1 HIGH).**

---

# W7-3 UX 매트릭스 (진입×상태 스윕)

> 작성: 2026-07-06 · 대상: `web/app.js`·`web/join.js` 화면 ~12개 × 상태(정상/빈/로딩/에러/직접진입/리로드)
> 근거: 작업지시서 `.Lumi_doc/lumi-workorder-v3.md` §W7-3 · 코드 직접 감사 · 최소 기준: 빈 상태 다음행동 1 · 에러 재시도 · 뒤로가기 자연 · self 재질문 0
> 판정: **심각(막다른 길) 2건 수정** · self 재질문 잔존 0 · 직접진입 크래시 0 · 에러 재시도 부재 0 · 경미 3건(문서 기록만)

## 1. 전역 완충 장치(공통)

- **상시 탭바**(`app.js:4938 mountTabBar`)는 `document.body`에 append돼 **#app 밖에 상주** → 매 `mount()`의 `replaceChildren`에도 소멸 안 함. 온보딩 통과 후 전 SPA 화면에 홈/사람/설정 3탈출구가 항상 존재(전역 막다른 길 방어). join.html(게스트)은 단일 문서라 탭바 없음(원칙 4 온보딩 면제 · 자체 폼 재시도로 충족).
- **직접진입/리로드**: `boot()`가 항상 `proceed()` 경유 → 라우터·탭바 정상. 미상 해시는 `renderNotFound`(default). 게스트 딥링크 `#/party/:id`는 온보딩 면제 후 join 리다이렉트.

## 2. 화면 × 상태 매트릭스

| 화면(라우트) | 정상 | 빈 상태(다음행동) | 로딩 | 에러(재시도) | 직접진입/리로드 | self 재질문 | 판정 |
|---|---|---|---|---|---|---|---|
| 홈 `#/` | 상황 그리드 | 최근/저장 비어도 **상황 카드=주행동 상시** `:326` | — | — | OK | 없음 | ✓ |
| 오늘 `#/today` | TodayCard | 미입력 시 폼/칩 + reveal | 결과 슬롯 스켈레톤 `:1492` · 팩 graceful | 팩 404→빈 fragment 폴백(하드에러 없음) | bare 진입=기본순서 OK | **selfChip** `:1420`(재질문 0) | ✓ |
| 궁합 `#/couple` | 5축 결과 | A=칩·B=폼(항상 입력 가능) | 결과 슬롯 | 소프트잠금 방생성 실패→note+CTA 재활성 | `?p=badid`→프리필 skip(크래시 0) | **selfChip A** `:2009` | ✓ |
| 궁금 `#/curious` | 일방향 카드 | 저장0명→즉석 생일 입력 picker `:2355` | — | — | bare 진입 OK(self 게이트) | self 게이트는 self 부재 시만(재질문 0) | ✓ |
| 파티(호스트) `#/party` | 방 코드+QR+로스터 | 로스터 빈→"2명+" 게이트 안내 `:3500` | 폴링 로스터 | createRoom 실패→note(rate/일반)+CTA 재활성 `:3418` | 활성 방 있으면 [이어하기]/[새 모임] `:3261` | **hostChip** `:3336` | ✓ |
| 파티(게스트) `#/party/:id` | join 리다이렉트 | — | "이동 중" 안내 `:3254` | — | `location.replace(join)` OK | — | ✓ |
| join.html(게스트) | 코드+생일 폼 | 딥링크 없으면 코드 입력 노출 | — | joinErrorMessage 코드별 분기+CTA 재활성 `:476` | ?room=badid→join 실패 안내+재시도 | 게스트 면제(원칙 4) | ✓ |
| 완성 초대 `?complete=` | 생일 입력 | — | — | completeErrorMessage+CTA 재활성 `:554` | payload 파싱 실패→일반 폼 폴백 | 당사자 최소입력 | ✓ |
| 사람 `#/people` | 카드 목록 | `people.empty` + **헤더 (+) 추가** `:3733` | — | pullMerge best-effort(throw 0) `:3803` | OK | — | ✓ |
| 사람 상세 `#/people/:id` | 대시보드 | — | 비동기 슬롯 | — | 없는 id→안내+**"목록으로" 링크** `:3939` | — | ✓ |
| 지난 모임 `#/history/:id` | 스냅샷 | 스냅샷 부재→안내+**홈 링크(신규)** | replay 슬롯 loading `:4868` | replay 재계산 불가→안내(replayEmpty) | **badid/TTL 소멸→홈 링크(수정 전 막다른 길)** | — | ✓(수정) |
| 설정 `#/settings` | 내정보 편집 | — | — | — | OK(로컬 읽기·크래시 0) | 자기 편집(재질문 아님) | ✓ |
| 공유 `#/share` | 9:16 카드 | 핸드오프 부재→placeholder+**홈 링크(W1-3)** `:3662` | — | — | 직접진입=홈 폴백 OK | — | ✓ |
| 처방 `#/legal/privacy` | 팩 본문 | 팩 부재→`legal.unavailable` `:4780` | `common.loading` 슬롯 `:4761` | graceful | **"뒤로"(설정) 링크** `:4753` | — | ✓ |
| 404 `#/*`·`#/legal/foo` | — | 제목만→**홈 링크(신규)** | — | — | **미상 해시→홈 링크(수정 전 막다른 길)** | — | ✓(수정) |
| 온보딩 | 스플래시→내정보 | — | — | — | self/연령 있으면 skip `:5089` | 최초 1회(유일 입력) | ✓ |

## 3. 발견 심각 항목 (2건 · 전부 수정)

1. **[막다른 길] `renderNotFound`(`app.js:4740`)** — 미상 라우트(직접 URL 편집·`#/legal/foo`·오래된 링크)가 **제목 1줄만** 렌더, 콘텐츠 내 다음 행동 0. 탭바는 있으나 화면 자체가 dead-end.
   → **수정**: 홈 링크 버튼 추가(`t('common.goHome')`, `href='#/'`). `web/app.js:4744-4747`.
2. **[막다른 길] `renderHistory` 스냅샷 부재(`app.js:4831`)** — `#/history/badid` 직접진입·리로드·TTL 소멸·localStorage 삭제 시 안내 텍스트만, 다음 행동 0.
   → **수정**: 안내 아래 홈 링크 버튼 추가. `web/app.js:4834-4839`.

**신규 i18n**: `common.goHome`(ko "홈으로" · vi "Về trang chủ") — `i18n/ko.json:27`·`i18n/vi.json:27`. 패리티 유지(536키 match).

## 4. 경미 항목 (문서 기록만 · 과잉수정 금지)

- **[경미] 호스트/게스트 폴링 지속 실패 무표면** — `getRoom` 반복 에러 시 `onUpdate` early-return(`app.js:3519`·`join.js:318`)만, "연결이 불안정" 표면 없음. 로스터는 마지막 스냅샷 유지·QR 상존이라 막다른 길 아님. 배포 하드닝 후보(문구 추가). 미수정.
- **[경미] `people.empty` 카피가 (+) 버튼 미언급** — 다음 행동(헤더 + 추가)은 상존하나 빈 텍스트가 버튼을 명시 안내하지 않음. 발견성 minor. 미수정.
- **[경미] `#/today` bare 직접진입 시 `today.retry` 라벨** — 재-reveal용 라벨이지 에러 재시도 아님(팩 graceful). 오해 소지 낮음. 미수정.

## 5. self 재질문 잔존 = 0 (재확인)

W6-2 selfChip이 오늘(`:1420`)·궁합 A(`:2009`)·파티 호스트(`:3336`)·궁금(self 게이트는 self 부재 시만)에 배선 → self 프로필 보유 시 내 생일 재입력 요구 화면 **0**. curious/report/history/people 상세는 self 입력 표면 자체가 없음(재사용). **재질문 잔존 0 확인.**

## 6. 회귀·검증

- `node --check web/app.js`·`web/join.js` OK · `node --test` **454 pass 0 fail** · `node tests/e2e/run.mjs` PASS(age gate·couple reveal·console 0) · `qa-gate --fast` 5 PASS 0 FAIL(**hex 0**·i18n parity **536 match**) · `contract` parity gap **0**(used-but-undefined 14는 전부 동적 키 prefix 기존 false-positive — `common.goHome` 아님).
- **engine/·api/·sql/ 미변경**(불변 #1). W1-3(share 홈 폴백)·W1-2(딥링크)·W6(온보딩·나칩) 충돌·회귀 0.
