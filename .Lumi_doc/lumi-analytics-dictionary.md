# LUMI — Analytics Event Dictionary (이벤트 SSOT)

> 작성: 2026-07-06 · 근거: `lumi-workorder-v4.md` **O2** · 상태: **문서 신설(코드 무변경)**
> 단일 진실원(SSOT): 이 문서가 GA4 이벤트의 정본 목록이다. 코드(`web/analytics.js`·`web/app.js`·`web/join.js`)와 100% 대조(아래 표의 `발화 지점` file:line은 커밋 시점 실코드 인용).
> 계측 채널: 웹 = GA4(gtag). 네이티브 전환 시 Firebase Analytics 로 **동일 이벤트명 재사용**. 측정 ID는 `window.LUMI_CONFIG.gaId`(하드코딩 0), 미설정이면 `track()` 무음.

---

## 1. 규약 (Conventions)

- **명명:** 이벤트명·파라미터명 모두 `snake_case`. 오타/드리프트 방지를 위해 이벤트명은 `analytics.js`의 `EVENTS` 상수를 단일 출처로 한다.
- **공통 파라미터 어휘** `{situation, country, locale, kind, surface, premium}` — 이벤트가 해당 축을 가질 때 **이 이름으로만** 실는다(자유 명명 금지). 아래는 정의:
  | 파라미터 | 값 도메인 | 의미 |
  |---|---|---|
  | `situation` | `bored`·`bond`·`party`·`date`·`work`(+`''`) | 진입 카테고리(불변 #4). 부재 시 미부착. |
  | `country` | `KR`·`VN` | 국가 레이어(규제/달력 라우팅). |
  | `locale` | `ko`·`vi` | 콘텐츠 로케일. |
  | `kind` | 카드 종류(`all`·`seating`·chemistry card kind…) | 공유/카드 이벤트의 대상. |
  | `surface` | `web`·`app` | 발화 화면 표면(무설치 게스트=web / 호스트 앱=app). |
  | `premium` | `true`·`false` | 유료 표면 노출/전환 여부. |
- **PII 금지:** 닉네임·생년월일·생시·이름·원시 id·태그 **미유입**. 관계는 enum(`relation`), 페어는 결정론 해시(`pair_key`), 저장 인원은 버킷(`saved_count`)만.
- **신규 이벤트 게이트:** 새 이벤트는 **이 딕셔너리에 먼저 등재한 뒤** 코드 반입한다. 향후 `lumi-qa` 훅으로 강제 예정 — `analytics.js`의 이벤트명(및 `app.js`/`join.js`의 raw `track('…')` 문자열)이 이 딕셔너리에 없으면 **WARN**. (이번 O2는 문서만; 훅은 후속.)

### 규약 준수 현황 (100% 대조 결과)

- **명명 규약:** live 22개 이벤트 전부 `snake_case` — 위반 0.
- **드리프트 발견 (D1):** 4개 이벤트(`teaser_unlock_tap`·`report_reopen`·`person_detail_view`·`person_invite_create`)가 `EVENTS` 상수를 우회해 raw 문자열 `track('…')`로 발화된다. 명명은 규약 준수이나 **SSOT(상수) 미등재** — O2 후속에서 `EVENTS`로 승격 권장(아래 §3 표시).
- **드리프트 발견 (D2):** `report_purchase.step`의 코드 실제 값은 `intent·initiated·pending·completed·failed`(5종)이나 `analytics.js` 헤더 주석은 4종(`pending` 누락)으로 기술. 본 딕셔너리는 **실코드 기준 5종**을 정본으로 한다.
- **공통 파라미터 미부착 (D3):** `country`·`locale`·`premium`은 규약 어휘로 정의되나 현재 call site에서 **거의 부착 안 됨**(부팅 `session_start`에 `language`만). 완전 부착은 후속 배선 대상(향후 gtag `config`/공통 파라미터 주입 seam 권장). 이 문서는 목표 규약을 명문화하고 현행 갭을 D3로 표시.

---

## 2. Live 이벤트 인벤토리 — `EVENTS` 상수 (18)

정의: `web/analytics.js:14-33`. 헬퍼 시그니처: 같은 파일 `trackXxx()`.

| # | 이벤트 (event_name) | 파라미터 (실제) | 의미 / KPI | 발화 지점 (file:line) |
|---|---|---|---|---|
| 1 | `session_start` | `{language}` · join: `{language, via:'web_join'}` | 세션 부팅 1회(중복 가드) | `app.js:4537` · `join.js:529` |
| 2 | `situation_select` | `{situation}` | 상황 카드 선택(불변 #4 진입) | `app.js:314` |
| 3 | `board_generate` | `{member_count}` | 케미 보드 생성 | `app.js:3336` · `join.js:281` |
| 4 | `card_share_tap` | `{kind, surface}` | ★공유율 — 공유 버튼 탭 | `app.js:3003,3042` · `join.js:147,158,193,340` |
| 5 | `share_complete` | `{kind, surface}` | ★공유율 — 공유/저장 완료 | `app.js:3050,3486,3491` · `join.js:154,160,201` |
| 6 | `person_save` | `{relation, situation?}` | ★저장률(불변 #5) + W5-4 카테고리 귀속 | `app.js:1570` |
| 7 | `room_join` | `{via:'app'\|'web'}` | 방 생성(app=호스트)·합류(web=무설치 게스트) | `app.js:1718,3221` · `join.js:436` |
| 8 | `fortune_reveal` | `{}` | 데일리 운세 공개 | `app.js:1488` |
| 9 | `report_purchase` | `{step, pair_key, lens?}` | ★유료 리포트 퍼널(전환율) | `app.js:2505,2518,2523,2532,2540,2549,2560` |
| 10 | `drop_off` | `{screen}` | 이탈 지점(pending drop-off flush) | `app.js:146` |
| 11 | `party_to_save` | `{relation}` | ★북극성 퍼널 — 파티(보드)→사람 저장 | `app.js:1571` |
| 12 | `save_to_return` | `{days_away}` | ★리텐션 — 저장 보유자 익일+ 재방문 | `app.js:239` |
| 13 | `history_view` | `{}` | 지난 모임 상세(스냅샷) 조회 1회 | `app.js:4305` |
| 14 | `curious_open` | `{origin:'today'\|'people'\|'direct'}` | P7 일방향 관계 카드 진입 | `app.js:2155` |
| 15 | `curious_result` | `{}` | P7 일방향 결과 도달(마운트당 1회) | `app.js:2182` |
| 16 | `report_scroll_depth` | `{depth:25\|50\|75\|100, pair_key?}` | W5-4 리포트 완독률(임계당 1회) | `app.js:4802`(`instrumentReportView`) · 호출 `:4379`(구매 직후)·`:4721`(#/report 재열람) |
| 17 | `section_expand` | `{group, pair_key?}` | W5-4 리포트 그룹(<details>) 펼침 | `app.js:4802`(`instrumentReportView`) · 호출 `:4379`·`:4721` |
| 18 | `people_view` | `{}` | W5-4 사람(관계 대시보드) 목록 진입율 | `app.js:3513` |

**파라미터 값 도메인 상세**
- `report_purchase.step` ∈ `intent`(2505) · `initiated`(2523) · `pending`(2532) · `completed`(2560) · `failed`(2518,2540,2549). `pair_key`=결정론 정렬페어 해시(원시 생년 금지). `lens`=완료 시 상황 렌즈(존재 시만).
- `card_share_tap`/`share_complete.kind` ∈ `all` · `seating` · chemistry card kind(보드 카드 종류) · **`link`**(6i 공유 시트 딥링크 복사) · **`couple`**(6i 시트 9:16 카드 이미지 저장). `.surface` ∈ `web`(게스트/무설치) · `app`(호스트) · **`share_sheet`**(6i 시트 · 결과 3a/3c 상단 [공유]) · 좌석 공유는 호출부가 surface 주입. ★ 신규 이벤트 없음 — 기존 2 이벤트의 파라미터 값 도메인만 확장(공유율 KPI 동일 집계).
- `person_save.relation`/`party_to_save.relation` ∈ `friend`·`partner`·`work`·`group`(= `sql/schema.sql saved_people.relation` enum).
- `section_expand.group` ∈ `overview`·`strengths`·`phases`·`advice`·`forecast`(리포트 그룹 키).
- ★**`section_expand` 는 아카이브 모드(#/report)에서 사실상 미발화한다**(2026-07-29 · 컴프 6h "15섹션 펼침" 정합). 재열람은 5그룹 전부 `openByDefault=true` 로 열려 있어 사용자가 토글할 것이 남지 않는다. **최초 열람(1e · 구매 직후)에서는 현행대로 3그룹이 접혀 있어 지표가 살아 있다.**
  나중에 이 이벤트 수치가 낮게 보이면 유입 감소가 아니라 **이 모드 정책** 때문일 수 있다 — 모드별로 나눠 볼 것(구매 직후 호출 `:4379` vs 재열람 호출 `:4721`).
- ★**`report_scroll_depth` 는 모드 간 비교가 깨진다**(같은 개정) — 아카이브는 전면 펼침이라 문서가 길어져 25/50/75/100% 임계의 **물리적 스크롤 거리**가 최초 열람보다 크다. 같은 완독률 수치가 같은 독서량을 뜻하지 않는다. **모드를 섞어 집계하지 말 것**(호출 지점으로 분리 가능).
- ★★**`report_scroll_depth` 는 `0202`(2026-09-07) 전후가 「다른 모집단」이다 — 섞지 마라.**
  전: 리포트가 **결제 뒤에만** 열렸다(그리고 KR 은 `premiumEnabled:false` 라 **아예 안 열렸다**) ⇒ 표본 = **돈 낸 사람**(사실상 0).
  후: **누구나** 2클릭으로 연다 ⇒ 표본 = **본 사람 전부**.
  ⇒ 같은 이벤트 이름이지만 **모집단이 바뀌었다**. 0202 이전 수치와 이후 수치를 **한 시계열로 그리면 안 된다**
  (완독률이 떨어져 보이는 것은 이탈이 아니라 **분모가 열린 것**일 수 있다). 비교하려면 **날짜로 잘라** 따로 본다.
  ⚠️같은 이유로 `report_purchase` 는 `0202` 이후 **발화 0** 이다(퍼널 자체가 없다 · `tools/release-gate.mjs` 등재).
  ★14장(텔레메트리 · 지표 경계선)이 이 부류의 정본이다 — 감독 자리.

### GA4 User Property (이벤트 아님)

| 속성 | 값(버킷) | 설정 지점 | 비고 |
|---|---|---|---|
| `saved_count` | `0`·`1`·`2-3`·`4-7`·`8-15`·`16+` | `analytics.js:195 setSavedCountProperty` / `bucketSavedCount` | 북극성 KPI 유일 계측 속성. 세션 시작 시 1회 `gtag('set','user_properties',…)`. 카디널리티 억제 버킷. |

---

## 3. Live 이벤트 — `EVENTS` 상수 미등재 (raw `track()` · 4) ⚠️ D1

명명 규약은 준수하나 `EVENTS` 상수를 우회. **후속 O2에서 상수 승격 권장.**

| # | 이벤트 | 파라미터 | 의미 | 발화 지점 |
|---|---|---|---|---|
| 19 | `teaser_unlock_tap` | `{situation}` | W5-4 리포트 티저 잠금해제 탭 → 결제 퍼널 유도 | `app.js:2445` |
| 20 | `report_reopen` | `{}` | 구매 리포트 재열람 — **홈 재열람 링크 탭에서만 발화**(2026-07-29 `#/report` 승격 후에도 조건 불변). `#/report` 직접·딥링크 진입은 미발화 = 마운트 발화로 바꾸면 링크 탭과 이중 집계 | `app.js:4657` |
| 21 | `person_detail_view` | `{relation}` | 사람 상세(관계 대시보드) 진입. PII 0(relation만) | `app.js:3586` |
| 22 | `person_invite_create` | `{relation}` | 저장된 사람 초대 링크 발급. PII 0(relation만) | `app.js:3726` |

**Live 총계: 22개 이벤트**(EVENTS 상수 18 + raw 4) + user property 1(`saved_count`).

---

## 4. Planned 이벤트 (v3 · forward-declare) 🔜

아직 코드 미반입. 등재만 선행(신규 이벤트 게이트 규약). W6/W7에서 배선 예정.

| 이벤트 | 예상 파라미터 | 의미 | 도입 예정 |
|---|---|---|---|
| `onboarding_complete` | `{country?, locale?}` | 최초 온보딩 완료(13+ 게이트·언어/국가 확정 이후) | v3 W6/W7 (planned) |
| `pair_room_full` | `{pair_key?}` | 2인 소프트잠금 방에 상대 합류 → 풀버전 해금(양측 co-present) | v3 W6/W7 (planned) |
| `exception` | `{description, fatal}` | `window.onerror`/`unhandledrejection` → GA4 exception(웹판 crash 리포트) | W9 릴리스 준비 (planned) |

---

## 5. Future Push Trigger 후보 (v4 통합 기록)

> `lumi-workorder-v4.md` 결정: **Notification Layer 별도 문서 기각 → O2 딕셔너리에 통합.** 아래는 미래 푸시(네이티브 단계 expo-notifications) 트리거 후보. 현재 웹 검증기 단계에서는 **미발화·미배선**(광고/푸시는 네이티브 단계). 대응 이벤트가 있으면 트리거 신호로 재사용 예정.

| 푸시 트리거 후보 | 대응 이벤트/신호 | 푸시 시나리오(예시) | 상태 |
|---|---|---|---|
| `person_saved` | `person_save`(#6)·`party_to_save`(#11) | 저장 지인의 "오늘의 흐름"/궁합 리마인드 | future (네이티브) |
| `party_completed` | `board_generate`(#3)·`history_view`(#13) | 모임 종료 후 재소집/좌석 공유 넛지 | future (네이티브) |
| `report_purchased` | `report_purchase step=completed`(#9) | 리포트 주간/월간 forecast 갱신 알림 | future (네이티브) |

---

## 6. 유지보수 규칙

1. 이벤트를 추가/변경/삭제하면 **이 문서를 같은 커밋에서 갱신**한다(코드 ↔ 딕셔너리 동시).
2. 발화 지점 file:line은 리팩터로 이동할 수 있으므로, 대조 시 이벤트명 기준으로 재-grep: `rg "track\(|EVENTS\." web/`.
3. D1(raw track 승격)·D2(step 주석 정합)·D3(country/locale/premium 공통 파라미터 완전 부착)은 O2 후속 배선 항목으로 추적한다.
4. 향후 `lumi-qa` 훅: `analytics.js EVENTS` 값 + `app.js`/`join.js` raw `track('…')` 리터럴 ⊆ 본 문서 §2/§3 이벤트 집합(위반 시 WARN).

---

## ★미계측 등재 — Context 칩 선택 (2026-08-07) · **붙이라는 항목이 아니다**

| 항목 | 상태 |
|---|---|
| Context 칩(C-3 `meet`/`alone`/`busy`) 선택 | **계측 이벤트 없음 · 영구 미상** |

**왜 등재하는가.** 이 칩은 이제 **근거 축까지 바꾼다** — `soloReasonSource()` 에서 `hasContext` 가
셀 역인덱스보다 우선한다(2026-08-07). **계측 없이 동작을 바꾼 것**이고, 그 사실이 어딘가에
적혀 있지 않으면 다음 사람이 "발동률 데이터"를 찾다가 없다는 걸 다시 발견한다.

**왜 자동으로 붙이지 않는가.** **사용자가 어떤 맥락을 골랐는지는 이 제품의 프라이버시 계약에서
민감한 축이다** — 리추얼·저널 계열은 전부 **로컬 전용 · 서버/GA4 값 미유입**이 계약이고
(DW-2R 실행 전 계약 6), 발화는 **여부 이벤트만** 허용한다. 맥락 **선택값**을 보내면 그 선을 넘는다.

> ⛔ **"수치가 없으니 계측을 붙이자"로 흘러가지 않게 한다.**
> 계측 추가는 **프라이버시 계약 검토가 선행**이며 **자동 승인 대상이 아니다.**
> 붙인다면 최대치는 `context_pick` **여부 이벤트**(선택값 미포함)까지다 — 그것도 검토 후.

**현재 구조(실측):** `contextChip` = `renderToday` 지역 `let` · 영속 저장 0 · 기본값 `null`
→ **첫 렌더에서 항상 `false`**, 칩 탭 이후 재렌더에서만 참, 화면을 떠나면 소멸.
