# LUMI 공유 체계 (Share System) — 표면 인벤토리

> 워크오더 **O8 (공유 체계 문서화)** 산출물. 공유율(`card_share_tap`/`share_complete`)이 최우선 KPI인
> 프로덕트에서, **어떤 공유 표면이 존재하고 각각 무엇을 노출/차단하는지**를 단일 진실원으로 고정한다.
> 이 문서는 코드의 현행 구현을 100% 대조한 인벤토리이며, 기능 스펙이 아니다(설계 근거는 `lumi-plan-v2.md`·`design.md`).

## 규율 (신규 공유물 제작 전 필수)

1. **등재 후 제작.** 새 공유 산출물은 먼저 이 문서의 표에 `목적 × 규격 × 프라이버시 게이트 × GA4 kind` 행으로 등재한 뒤 구현한다.
2. **프라이버시 게이트 불변.** 공유 이미지/링크에 `birth`(생년월일)·raw person `id`·`selfName`(실명)·`selfBirthHour`(생시)·`token`(리포트 claim·완성 초대) **유입 0**. 노출은 **표시명(닉네임/익명 폴백)·점수·구조 인덱스(zodiac/element)만**. 제3자(저장된 사람) 최소 노출·당사자 무통지가 기본.
3. **리포트 공유 = 티저만.** 유료 리포트는 **본문 이미지 캡처를 만들지 않는다**(2인 프라이버시 + 유료 본문 보호). 공유되는 것은 결제 전 **목차 미리보기(reportPreview)** 텍스트 뿐이며, `ReportView`에는 어떤 capture/share 경로도 없다.
4. **하드코딩 0.** 카드에 그리는 모든 문자열은 호출부가 `t()`/콘텐츠로 주입한다(`share.js`·`capture.js`는 조립/렌더만, 문자열 무보유). 색/타입은 `tokens.css` CSS 변수(인라인 hex 금지).
5. **W5-1 상황 액센트.** 카드 외곽 프레임 무드는 `situation`(`bored/bond/party/date/work`) → `--situation-<key>` 토큰으로만 적용된다. **공간(색) 역할 전용 — 점수·band 등 데이터에는 미사용**(`capture.js:situationColor`, `renderShareCard:110`·`renderSeatingCard:237`). 무효/미제공이면 기존 `bg` 폴백(회귀 0).

---

## 공유 표면 5종 (+ 리포트 티저)

| # | 표면 | 목적 | 규격 | 조립 (share.js) | 렌더 (capture.js) | 노출(허용) | 프라이버시 게이트(차단) | GA4 kind / event |
|---|------|------|------|-----------------|-------------------|-----------|------------------------|------------------|
| 1 | **9:16 결과 카드** | Party / Result | 9:16 (1080×1920) Canvas PNG | `buildShareData` (`share.js:50`) | `renderShareCard` (`capture.js:108`) | 브랜드·제목(kind 라벨)·점수·band·headline/sub·재초대 QR | birth·raw id·selfName 유입 0 (표시명·점수만). F1a 소환 주입은 zodiac/element **인덱스만**(`share.js:85`) | `card_share_tap`/`share_complete` (kind, surface). kind = 카드 kind 또는 `'all'` |
| 2 | **좌석맵** | Party | 9:16 Canvas PNG (원형 좌석 링) | `buildSeatingShareData` (`share.js:112`) | `renderSeatingCard` (`capture.js:235`) | 브랜드·제목·좌석 번호·표시명·headline·재초대 QR | `plan`(id 배열) → `names = plan.map(nameOf)`로 **표시명만** 매핑, 내부 id·생일 유입 0 (`share.js:114`). plan<2 → `null`(미렌더) | `card_share_tap`/`share_complete` (`'seating'`, surface) |
| 3 | **소환 (Summon)** | Invite / Story | 9:16 Canvas PNG (점수 없음) | `buildSummonShareData` (`share.js:134`) | `renderShareCard` | 브랜드·제목·소환 headline/sub·(모임=방 QR) | `summonType`=zodiac/element **인덱스/키만**, person 원시 필드·birth 미참조. 소개팅(date)은 방/QR 없음 → 당사자 노출 0, 상대 무통지(일방향) | 대기실: `summon_share`/`_done` (surface=`wait`). 소개팅: `date_share`/`_done` (surface=`couple`) |
| 4 | **재소집 (Reconvene)** | Invite | 9:16 Canvas PNG (소환 재사용) | `buildSummonShareData` (재사용) | `renderShareCard` | 브랜드·제목·재소집 headline/sub·방 QR | 소환과 동일. 익명이라 멤버 자동복원 불가 → **재입장 벡터(방 링크)만** 제공(정직). 호스트 전용 | `reconvene_share`/`_done` (surface=`board`) |
| 5 | **방 QR (Room QR)** | Invite | QR 매트릭스 (이미지 캡처 없음) | — (`qr.js toMatrix`) | 카드 푸터 임베드 `drawFooter` (`capture.js:337`); 독립 QR = `ui/RoomCode.js` | 무설치 합류 딥링크 `join.html?room=<id>` (`urls.js joinUrlFor`) | QR 내용 = roomId 딥링크 **뿐**. 표시명/생일/토큰 없음. 독립 공유는 `navigator.share({url})`/clipboard(이미지 아님) | — (링크 공유는 kind 미부착; 합류는 `room_join` via) |
| 6 | **v2 오늘 카드** | Result (v2 오늘 면 끝) | 9:16 (1080×1920) · 이미지 하나 · 서버 기록 0 | `buildV2TodayShare` (`web/v2Share.js` · 0340 D0-2 · 배선 0) | 판 대기 (RC24-L `16c`) | 머리 라벨 「오늘 한 문장」 · 그날의 `{final}` 한 문장(판 8b ① 그 글자) · 날짜(그날 · 연월일) · 워드마크 · 아래 줄 「나도 보기 →」 | ⛔생년월일 · 태어난 시 · 내 이름(부르는 이름 포함) · 점수·밴드 배지 · 도구 이름 · 타로 카드 이름 · 「오늘과 카드」·「풀이」 줄 · QR · 방 링크 | 없음 — K-016 전 (`today_share` 재사용 금지 · 0338 §9-3 4) · 상태 = 판 대기(RC24-L) |
| 7 | **v2 궁합 카드** | Result (v2 궁합 면 ④ ⓒ 끝) | 9:16 (1080×1920) · 이미지 하나 · 서버 기록 0 | `buildV2CoupleShare` (`web/v2Share.js` · 0340 D0-2 · 배선 0) | 판 대기 (RC24-L `16d`) | 머리 라벨(새 글자 · §4) · 그날의 `{story}` 한 문장(13d ⓒ 그 글자) · 날짜 · 워드마크 · 아래 줄 「나도 보기 →」 | ⛔위 왼쪽(#6) 전부 + **상대의 무엇이든**: 상대 이름 · 생일 · 태어난 시 · 「{상대 이름}의 오늘」 틀 · 고른 면(친구·연인·일 — 관계 종류가 곧 상대에 대한 정보다) · 카드 쌍(긴장·흐름) · `{understand}` · 풀이 · 「나의 오늘」 배지 | 없음 — K-016 전 · 상태 = 판 대기(RC24-L) |
| — | **리포트 (Report)** | Report | **티저 텍스트만** | — | — (**capture 경로 없음**) | 결제 전 **목차 미리보기**(`reportCta:2464` → `reportPreview`) | 유료 본문·2인 관계 리포트 **이미지화 금지**. `ReportView`에 share/capture 0 | `report_purchase` 퍼널(공유 아님) |

---

## 표면별 배선 위치 (host = app.js / guest = join.js)

| 표면 | 호스트(app.js) | 게스트(join.js) |
|------|----------------|-----------------|
| 9:16 결과 카드 | `renderShare` 조립 `app.js:3462`, 공유 탭 `app.js:3003` | `guestShareSection` `join.js:131` |
| 좌석맵 | `shareSeatingCard` `app.js:3030` (surface=`app`) | `shareGuestSeating` `join.js:181` (surface=`web`) |
| 소환 | `shareSummonCard` `app.js:3060` (대기실) | — |
| 재소집 | `shareReconveneCard` `app.js:3088` | — |
| 방 QR | `mountHostRoom` → `RoomCode` `app.js:3241` | 카드 푸터 QR(`buildShareData joinUrl`) |

> 공유 산출 공통 경로: `shareOrDownload(canvas, opts)` (`share.js:147`) — `navigator.share(files)` 우선, 미지원/실패 시
> `downloadCard` 다운로드 폴백. 결과(`'shared'|'downloaded'|'cancelled'`)로 `share_complete` 계측(취소는 미발화).

## GA4 계측 규약

- **표준 이벤트**(공유율 KPI): `card_share_tap`(kind, surface) / `share_complete`(kind, surface) — 상수 `analytics.js EVENTS` (`analytics.js:18`), 헬퍼 `trackCardShareTap`/`trackShareComplete` (`analytics.js:69`).
  - **kind** 값: 보드 카드 kind(`bestMatch·villain·whoPays·seating·mvp·leader·game·moodMaker·breaker·missionPair·missionRole` — `CARD_KIND_KEY`), 또는 전체 카드 `'all'`, 좌석맵 `'seating'`.
  - **surface** 값: `'app'`(호스트) · `'web'`(게스트/SPA) · `'wait'`(대기실 소환) · `'board'`(재소집) · `'couple'`(소개팅 신호).
- **커스텀 이벤트**(kind 미부착, surface만): `summon_share`/`summon_share_done` · `reconvene_share`/`reconvene_share_done` · `date_share`/`date_share_done`. (스키마 문서화는 P8 부채 항목 — 이 표가 그 근거.)

## 프라이버시 게이트 요약

- **birth·raw id·selfName·selfBirthHour·token 유입 0** — 5종 전 표면 공통. 노출은 표시명·점수·구조 인덱스(zodiac/element)만.
- 좌석맵: `names = plan.map(nameOf)`로 id→표시명 변환 후에만 캡처(원시 id는 카드에 도달 불가).
- 소환/소개팅: `summonType`은 zodiac/element 인덱스라 개인 식별 불가 + 소개팅은 방/QR 없음 → 상대 무통지(일방향).
- 방 QR: 딥링크(roomId)만 인코딩. 재소집은 익명 한계상 재입장 벡터만(멤버 자동복원 불가).
- 리포트: **이미지 공유 표면 없음** — 티저(목차)만, 유료 본문·2인 프라이버시 보호.

## 변경 이력

| 날짜 | 변경 | 사유 |
|------|------|------|
| 2026-07-06 | 최초 인벤토리(O8) — 5 표면 + 리포트 티저 규율, 코드 100% 대조 | 공유율 KPI 표면 단일 진실원 |
| 2026-10-09 | #6 v2 오늘 카드 · #7 v2 궁합 카드 등재(코드 0 · 판 대기) — 담는 것/안 담는 것 = `_workspace/design/RC24-L/brief.md` §2 (글자 그대로 · 「§4」 = 그 브리프 §4) | 규율 1 「등재 후 제작」 · 0340 §3 D0-1 · Kenny K-014 답 ② |
