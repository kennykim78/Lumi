# LUMI — 접근성 감사 (A11y Audit) · O4

> 근거: [lumi-workorder-v4.md](lumi-workorder-v4.md) §O4 · 체크리스트 SSOT: [design.md §7.5](design.md) (A1~A7).
> 스코프: `public/assets/*.css` · `web/**/*.js`(렌더) · `web/ui/*` 컴포넌트. **engine/·api/·sql/ 미변경.**
> 최초 감사: 2026-07-06. 도구: 정적 코드 감사(Lighthouse CLI 부재 — §Lighthouse 참조).

## 체크 항목 (design.md §7.5)

A1 터치≥44px · A2 대비(토큰) · A3 폰트 rem · A4 포커스 가시성 · A5 차트/캔버스 aria · A6 reduced-motion · A7 색+숫자/기호 병기

범례: ✅ 통과 · ⚠️ 권고/경미 · ❌ 위반(수정 대상)

---

## 1. 전역 기반 (base.css / tokens.css)

| 항목 | 결과 | 근거 |
|------|------|------|
| A1 공용 사이즈 | ✅ | `.btn min-height:48`(base.css:170) · `.tap 48×48`(base.css:1120) · `.tabbar__item min-height:56`(base.css:1185) · `.self-chip min-height:48`(base.css:1406) · `.report-toc__link min-height:44`(base.css:480) |
| A2 대비 | ✅ | 전 색 `var(--…)` — tokens.css SSOT, 인라인 hex 0. `color.text #2B2A28` on `bg #FBFAF7` AA 충족(§7.4). band `*.bg` 위 텍스트=`--color-text`(base.css:205-215) |
| A3 폰트 단위 | ⚠️ | `--type-*-size/line` 전부 px(tokens.css:58-65) → OS 글자 크기 미반영. **권고(미적용)** — 후술 §폰트 rem |
| **A8 키보드 조작 가능성** (2026-07-29 신설) | ⚠️ | **이 축이 감사에 없었다.** A4 는 "포커스가 갔을 때 보이는가"만 봤고 **애초에 포커스가 가는가**를 재지 않았다. 전수 결과 `web/screens/*.js` 의 `<span data-act="back">` **17곳** · `<span data-act="share">` **4곳**이 `cursor:pointer` 만 있고 `tabindex`·`role` 0 → **WCAG 2.1.1(Keyboard)·4.1.2(Name/Role/Value) 실패**. **21곳 `<button type="button">` 전환 완료**(back 은 `‹` 글리프뿐이라 `aria-label=t('common.back')` 병행 · share 는 이미 `t('result.share')` 텍스트라 이름 있음). **잔존 22곳은 `qa-gate` `data-act keyboard` 린트 베이스라인**(신규는 FAIL · 번다운은 해당 화면 웨이브에서) · `share-sheet scrim` 은 영구 면제(ESC 담당) |
| A4 포커스 | ✅ | 전역 `:focus-visible{outline:2px solid var(--color-primary)}`(base.css:1137) — button·링크·칩·input 공통. `.input:focus-visible`(271)·`.tabbar__item:focus-visible`(1209) 보강. **`outline:none/0` grep 0** |
| A6 reduced-motion | ✅ | 스켈레톤 shimmer 가드(base.css:1336) · splash fade는 `no-preference`에서만(1447). 마이크로 트랜지션(scale 0.98·fill 240ms)은 §7.5 A6 허용 범위 |

---

## 2. 화면·컴포넌트별

| 화면/컴포넌트 | A1 터치 | A2 대비 | A3 rem | A4 포커스 | A5 aria | A6 motion | A7 색+기호 |
|---|---|---|---|---|---|---|---|
| 홈/상황(SituationCard) | ✅ `.tap`(SituationCard.js:15) | ✅ | ⚠️ | ✅ 전역 | — | ✅ | ✅ `aria-label`(:19)+텍스트 |
| 오늘/솔로(renderToday·TodayCard) | ✅ 전 btn `.tap` | ✅ | ⚠️ | ✅ | ✅ ScoreGauge `ariaLabel`(app.js:1118·1292) · charts svgRoot role/aria | ✅ | ✅ band=색+숫자, trend=기호 |
| 궁합(renderCouple) | ✅ CTA/soft `.tap`(app.js:2072·2078) · 토글=`<label>`(min48, app.js:2022) · 저장지인 칩 `.tap`(2059) | ✅ | ⚠️ | ✅ | ✅ | ✅ | ✅ |
| 그 사람 궁금(curious) | ✅ `.tap`(app.js:2336·2411) | ✅ | ⚠️ | ✅ | ✅ | ✅ | ✅ |
| 파티 생성/대기(mountHostRoom) | ✅ create/join/openBoard/summon `.tap`(app.js:3375·3388·3502·3510) · RoomCode 공유 `.tap`(RoomCode.js:53) | ✅ | ⚠️ | ✅ | ✅ QR seam | ✅ | ✅ 코드 tabular(base.css:665) |
| 보드(boardView) | ✅ share `.tap`(boardView.js:215·302) · BoardCard `.tap`(BoardCard.js:63) | ✅ | ⚠️ | ✅ | ✅ seatingRing role/aria(charts.js:299) | ✅ | ✅ 좌석 번호 배지+표시명 |
| 합류(join.js) | ✅ submit/openBoard `.tap`(join.js:310·463·549) | ✅ | ⚠️ | ✅ | ✅ | ✅ | ✅ |
| People(목록/추가) | ✅ 추가 `.tap`+`aria-label`+`aria-expanded`(app.js:3753-3756) · 태그칩 `.tap`(3880) | ✅ | ⚠️ | ✅ | — | ✅ | ✅ 칩 선택=`aria-pressed`+보더(base.css:1113) |
| PersonCard | ✅ open `.tap`(PersonCard.js:37) · action `.tap`(:61) · delete `.tap`+`aria-label`(:71·73) | ✅ | ⚠️ | ✅ open 밑줄 병행(base.css:1086) | — | ✅ | ✅ |
| SavePersonRow | ❌→✅ **select 40→44 수정**(base.css) · btn `.tap`(SavePersonRow.js:65) | ✅ | ⚠️ | ✅ select `.input:focus-visible` | — | ✅ | ✅ relation 라벨 텍스트 |
| 리포트(ReportView/teaser) | ✅ CTA `.tap`(app.js:2600) · teaser locked `.tap`+🔒기호(app.js:2568·base.css:643) · TOC link 44(base.css:480) · group summary 48(569) | ✅ | ⚠️ | ✅ | ✅ ScoreGauge `ariaLabel`(ReportView.js:161) · elementDiagram role/aria | ✅ | ✅ breakdown 색+▲■▼+라벨(base.css:404·428) |
| 설정(Settings) | ✅ save/delete/confirm `.tap`(app.js:4418·4535·4543) · spicy 토글=`<label>`(4377) | ✅ | ⚠️ | ✅ | — | ✅ | ✅ |
| 온보딩 | ✅ CTA `.tap`(app.js:4707) · 성별/성향 `.tap`(1139·1156) | ✅ | ⚠️ | ✅ | — | ✅ splash fade 가드 | ✅ |
| ShareCard | ✅ share/download `.tap`(ShareCard.js:48·56) | ✅ 9:16 canvas | ⚠️ | ✅ | ✅ 버튼 접근명(t()) | ✅ | ✅ |
| ActionMentCard(복사) | ✅ copy `.tap`(ActionMentCard.js:76) | ✅ | ⚠️ | ✅ | — | ✅ | ✅ |
| 설치 배너(pwa.js) | ✅ dismiss/cta/close `.tap`(pwa.js:201·205·260) | ✅ | ⚠️ | ✅ | — | ✅ | ✅ |
| 연결 배너(ConnectionBanner) | ✅ retry `.tap`(ConnectionBanner.js:30) | ✅ caution 톤+문구 병행 | ⚠️ | ✅ | — | ✅ | ✅ 색만 아님(안내 문구 동반, base.css:1160) |

> ⚠️(A3)는 전 화면 공통 사유 1건(폰트 px) — 화면별 개별 결함 아님. 아래 §폰트 rem 단일 판단.

---

## 수정 내역 (이번 감사)

| # | 위반 | 위치 | 조치 |
|---|------|------|------|
| F1 | 터치 타깃 40px `.save-person-row__select` | base.css:1026 | `min-height 40→44px`(select는 `.tap` 미부착 → 실렌더 40 위반) |
| F2 | 40px 선언 `.save-person-row__btn`·`.person-card__delete`(실렌더 48=`.tap` 승) | base.css:1032·1073 | 잠재 회귀 방지 위해 선언 40→44 정합화(실렌더 무변) |

- 나머지 A1·A4·A5·A6·A7 **위반 0** — 이미 공용 토큰/`.tap`/전역 `:focus-visible`/svgRoot aria/모션 가드로 충족.

---

## 폰트 rem 판단 (A3) — 권고(미적용)

- **현황:** `tokens.css --type-*-size/line` 8종 전부 px → 브라우저/OS **글자 크기 설정** 미반영(브라우저 확대/줌은 px로도 동작 → 하한은 충족).
- **미적용 사유(회귀 위험):** 고정 px 컨테이너 다수와 결합 — `.board-card{width:240px}`·`.today-card__slot{max-width:220px}`·`.tabbar{min-height:56px}`·`.self-chip{min-height:48px}`·charts.js SVG 고정 폭(240/280/200) 등. type만 rem 전환 시 컨테이너 미추종 → **텍스트 오버플로/절단 회귀**. 안전 전환은 컨테이너 동반 감사가 필요(스코프 초과·"대량 수정 지양" 지침).
- **권고 경로(후속 P):** (a) `html` 16px 기준 유지 → `--type-*-size`·`--type-*-line`을 rem/unitless 동시 전환, (b) 고정 px 컨테이너를 `rem`+`min()/max()`로 유연화하며 480px 프레임 회귀 테스트, (c) charts.js는 viewBox 스케일이라 상대적 안전(폰트 속성은 SVG 좌표계 = 확대에 함께 스케일).
- **결론:** 이번 스코프 **미적용**, design.md §7.5 A3에 권고로 명문화. 브라우저 줌으로 확대 접근성은 이미 보장.

---

## Lighthouse a11y (≥90)

- **상태: 배포 검증으로 연기(도구 부재).** 로컬 환경에 lighthouse CLI 미설치 · `npx lighthouse`는 오프라인 설치 차단(no YES option)으로 실행 불가.
- **대체:** 본 문서 A1~A7 매뉴얼 체크리스트로 대체(위반 0/수정 완료). Lighthouse가 실측하는 항목(버튼 접근명·`lang`·대비·aria)은 코드 감사로 커버:
  - `<html lang="ko">`(index.html·join.html:2) ✅
  - 아이콘 전용 버튼 `aria-label`(people-add-btn·delete·SituationCard) ✅
  - 모든 차트 `role="img"`+`aria-label`(charts.js svgRoot) ✅
  - 대비: tokens.css SSOT(§7.4) ✅
- **W9 승계:** 배포(정적 서버 + Chrome) 시 `lighthouse <url> --only-categories=accessibility` 실행하여 ≥90 실측·기록 → [lumi-release-checklist.md] 품질 게이트.

---

## 하네스 계수축 — 왜 이 축이 안 잡혔나 (2026-07-29)

이 누락은 문서 누락이 아니라 **측정축 누락**이었다. `tools/retap-audit.mjs`·`tools/funnel-proof-6cd.mjs`
의 복귀 어포던스 계수가 **가시 개수** 한 축이라, `<span data-act="back">` 화면은 "back 1 · PASS" 로
통과했다. 마우스로는 도달 가능하니 그 판정은 그 축에서는 옳았고, **키보드 축은 아예 재지 않았다.**

→ 두 하네스의 계수를 **2축**으로 바꿨다: `visible`(가시) · `focusable`(가시 ∧ 포커스 가능).
뮤테이션 대조로 축이 실제로 구분됨을 실증했다 — 전환 전 코드에 새 하네스를 돌리면 같은 행이
`가시 1 / 키보드 0` 으로 나오고 **4행이 PASS → FAIL 로 뒤집힌다.**

부수로 판정 누수 1건도 이때 드러나 고쳤다: 일반 라우트 행의 `|| actionable > 0` 폴백이 무조건 OR 라
**가시 1 · 키보드 0** 화면을 통과시켰다 → back 이 보이는데 포커스 불가면 FAIL, 폴백은 **back 자체가
0**일 때만(복구 CTA 로 막다른 길 아님을 인정) 적용하도록 좁혔다.

**터치 타깃 크기 — 해소(2026-07-29 · 히트 어리어 확장):** `.tap`(min-width/height 48)을 글리프
버튼에 그대로 붙이면 flex 박스가 커져 **헤더 행 높이가 컴프와 달라진다**. `padding`+음수 `margin`
도 박스를 건드려 같은 문제다. → **`.tap-hit`** 신설: `::after` 를 중앙 기준 48×48 로 펼쳐
**포인터 타깃만** 키우고 박스·글리프·행 높이는 손대지 않는다.

실측(4화면): back 박스 **7×24 불변** · 헤더 높이 **24px 불변**(교정 전과 동일) · 히트 48×48 **확보**
(`elementFromPoint` 로 중앙 ±23px 4방향이 모두 back 을 가리킴) · **이웃 침범 0**(제목·공유 여전히 클릭 가능).

**숫자 단일화:** `report-archive.js` 가 `class="tap"`(48) 과 인라인 `min-height:44px` 를 함께 써서
인라인이 이겨 44px 였다(주석에도 "44px"). 인라인을 지우고 **48px 단일 기준**으로 통일했다 —
텍스트 버튼은 `.tap`, 글리프 단독은 `.tap-hit`.

## 회귀/검증

- engine/·api/·sql/ **미변경**. i18n 신규 문자열 **0**(기존 키만 참조). 인라인 hex **0**(base.css 토큰만).
- 변경 파일: `public/assets/base.css`(터치 3줄)·`.Lumi_doc/design.md`(§7.5 신설)·본 문서.
