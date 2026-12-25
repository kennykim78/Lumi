# LUMI — 디자인 & UI/UX 가이드라인 (`design.md`)

> **상위 문서:** `lumi-plan-v1.md`, `fortune-app-spec.md`
> **목적:** Claude Code가 UI 컴포넌트를 구현하고 디자인 에셋을 생성/배치할 때 준수해야 할 **시각적 원칙과 토큰 스펙**을 정의한다. 단순 화면 배치를 넘어, 서비스의 감성과 에셋 제작 규칙까지 통제한다.

---

## 1. 핵심 디자인 철학 (Design Philosophy)

LUMI는 전통적인 "신비롭고 복잡한 운세앱"의 외형을 **철저히 배제**한다. 대신 **Forest · Finch · Gentler Streak · MochiMochi** 같은 웰니스·멘탈케어·명상 앱의 UX를 지향한다.

근거(검증 데이터): 베트남 유저들은 기존 달력/운세 앱의 **무거운 용량과 광고 배너에 피로감**을 느끼며, **"광고 없고 가벼운" 경험을 압도적으로 선호**한다. 이 차별점을 시각적으로도 체감하게 만들어야 한다.

> 운세앱을 참고하면 결국 기존 운세앱처럼 보인다. "신비롭고 화려한 운세앱"보다 **"매일 열고 싶은 라이프스타일 앱"**을 만드는 것이 리텐션과 브랜드 확장에 유리하다.

### 비주얼 배합률 — "MUJI × Apple × Finch" Formula

- **60% Apple & MUJI (미니멀리즘):** 넓은 여백(white space), 둥근 모서리, 시스템 기본에 충실한 얇고 깔끔한 타이포그래피. 시각적 노이즈 제로.
- **30% Finch (따뜻함 & 친근함):** 플랫하고 부드러운 일러스트, 둥글둥글한 UI 요소, 유저를 응원하는 마이크로 인터랙션, 파스텔 톤 색감.
- **10% Oriental (은은한 동양적 무드):** 부적·점성술 기호를 **대놓고 쓰지 않는다.** 배경의 구름 패턴, 아이콘에 곁들인 작은 달·별, 절기/계절감을 나타내는 부드러운 그래픽으로만 정체성을 표현한다.

---

## 2. 글로벌 디자인 토큰 (Global Design Tokens)

> ⚠️ 아래 값이 **단일 진실**이다. 형용사가 아니라 이 표의 hex/숫자를 그대로 쓴다. 임의 색 생성 금지. 모든 값은 `src/theme/tokens.ts`에 정의하고 전 컴포넌트가 import.
> **v1 범위:** **라이트 모드 고정**(§2.5). 다크 값은 참고용으로 함께 기재하되 v1에서는 토글을 노출하지 않는다.
> **개정2(컴프 충실 복제·2026-07-08):** `Yeona Redesign.dc.html` 컴프가 시각 가드레일을 정의한다 — 타입 스케일(body 15·caption 13)·radius/elevation seam(frame·cardShare·float)·border-strong 을 컴프 실측으로 정렬. **색 역할 3분할 유지: `situation`=공간(배경/보더/무드)·`band`=데이터(게이지·차트·수치)·`mascot`=일러스트 전용(§9).**

### 2.1 Color — Surface & Text

| 토큰 | Light | Dark(참고) | 용도 |
|------|-------|-----------|------|
| `color.bg` | `#FBFAF7` | `#15171A` | 앱 배경 (따뜻한 오프화이트) |
| `color.surface` | `#FFFFFF` | `#1E2125` | 카드/시트 표면 |
| `color.surfaceAlt` | `#F3F1EC` | `#262A2F` | 보조 박스(행동 팁 등) |
| `color.border` | `#ECE8E1` | `#2E333A` | 1px 구분선/카드 외곽 |
| `color.borderStrong` | `#DED9D0` | `= color.border`(seam) | 프레임/강조 외곽(카드 hairline 보다 진함·개정2 컴프 폰 프레임) |
| `color.text` | `#2B2A28` | `#ECEAE6` | 본문(고대비 보장) |
| `color.textMuted` | `#6E6A63` | `#9A958C` | 보조/캡션 |
| `color.textFaint` | `#A6A199` | `#6C6962` | 비활성/플레이스홀더 |
| `color.primary` | `#5A6BC4` | `#9AA8F0` | CTA/포커스 (은은한 인디고-라벤더, 흰 텍스트 AA 충족) |
| `color.onPrimary` | `#FFFFFF` | `#15171A` | primary 위 텍스트 |
| `color.accentWarm` | `#B0803F` | `= token.mid.fg`(seam) | 따뜻한 앰버 텍스트 액센트(개정2 컴프 케미보드 eyebrow·피치 카드 위) |

### 2.2 Color — Band (점수 구간) ★

좌측이 `*.fg`(텍스트/아이콘), `*.bg`는 배경/그라데이션 시작색. 모두 채도 낮춤·명도 높임. 원색·형광 금지.

| 토큰 | 점수 | `*.fg` (Light) | `*.bg` (Light) | Dark fg(참고) | 정서 |
|------|------|------|------|------|------|
| `token.good` | 67~100 | `#4F9A86` | `#E3F1EC` | `#7FC9B3` | 맑은 하늘·숲 (파스텔 민트) |
| `token.mid` | 34~66 | `#C9A14B` | `#F6EFDD` | `#E3C57E` | 부드러운 햇살 (크림 옐로우) |
| `token.caution` | 1~33 | `#B98BB0` | `#F2E8F0` | `#D8AFD0` | '보호'의 뮤트 라일락 |

> 경계: `s≥67 good · 34≤s≤66 mid · s≤33 caution` (엔진 `toBand`와 일치).

### 2.3 Spacing — 4pt 베이스 스케일

| 토큰 | px | 용도 |
|------|----|----|
| `space.xs` | 4 | 아이콘-텍스트 간격 |
| `space.sm` | 8 | 인접 요소 |
| `space.md` | 12 | 카드 내부 기본 |
| `space.lg` | 16 | 카드 내부 여백·요소 그룹 |
| `space.xl` | 24 | 섹션 간 |
| `space.2xl` | 32 | 화면 상하 여백 |
| `space.3xl` | 48 | 히어로/빈 화면 중앙 여백 |

화면 좌우 기본 거터(gutter) = `space.xl`(24).

### 2.4 Radius / Border / Elevation

| 토큰 | 값 | 용도 |
|------|----|----|
| `radius.sm` | 8 | 작은 배지·태그 |
| `radius.md` | 16 | 입력 필드·보조 박스 |
| `radius.row` | 18 | 리스트 행·보조 카드 (충실재현 F3·컴프 실측) |
| `radius.lg` | 20 | **카드 기본** |
| `radius.cardShare` | 26 | 9:16 공유카드 (개정2 컴프 실측) |
| `radius.xl` | 28 | 시트/모달 상단 |
| `radius.frame` | 34 | 폰 프레임/최상위 컨테이너 (개정2 컴프 430px 프레임 seam) |
| `radius.pill` | 999 | 버튼·칩·둥근 점 |
| `border.hairline` | 1px `color.border` | 카드 외곽(섀도우 대신) |
| `elevation.flat` | shadow 없음 | **기본값** — 평면 감성 |
| `elevation.soft` | y2 blur8 opacity 0.06 | 떠 있는 CTA·미생성 카드 한정 |
| `elevation.float` | y14 blur34 opacity 0.10(웜틴트) | "떠 있는" 카드/CTA(개정2 컴프·리포트 TL;DR 등)·soft 보다 깊음. 다크=그림자 약화 seam |

> 원칙: 그림자 대신 **1px hairline + surface 톤 차이**로 위계 표현. `elevation.soft`/`elevation.float`는 화면당 1곳까지만.

### 2.5 Type Scale — Noto Sans KR + 시스템 폴백

폰트 패밀리 = **Noto Sans KR 로드**(충실재현 F1·2026-07-08, 컴프 `Yeona Redesign.dc.html` 정렬) → 시스템 폴백(iOS SF Pro / Android Roboto). Google Fonts CDN link(`css2?family=Noto+Sans+KR:wght@300;400;500;600;700&display=swap`)로 `public/index.html`에서 로드, `--font-family`에 Noto 우선 배치. `font-display:swap` + 기존 시스템 스택 폴백 유지 → 로드 실패/지연 시 백지화 0(O5 오프라인 계약).
> 결정 이력: v6까지 "별도 폰트 번들 ❌(시스템 산세리프)"였으나, 사용자 "전면 충실 재현" 승인으로 컴프의 Noto Sans KR CDN 로드를 채택(뒤집음). 웹 검증기 단계 = 무자산 CDN link, 네이티브 전환 시 self-host woff2 재검토.

| 토큰 | size / line-height | weight | 용도 |
|------|------|------|------|
| `type.display` | 48 / 52 | 200 (Thin) | 도메인 상세 큰 점수 |
| `type.scoreHero` | 54 / 1 | 300 (Light) | 히어로 결과 점수 (충실재현 F3·컴프 54~66) |
| `type.score` | 34 / 38 | 300 (Light) | 홈 총운 게이지 숫자 |
| `type.h1` | 26 / 34 | 600 | 화면 타이틀 (F3: 24/30→26/34 컴프 정렬) |
| `type.h2` | 22 / 28 | 600 | 카드 제목 (F3: 20/26→22/28 컴프 정렬) |
| `type.body` | 15 / **24 (~1.6)** | 400 | 본문·운세 텍스트 (개정2 컴프 정렬·16→15) |
| `type.bodyRelaxed` | 15 / 26 (~1.73) | 400 | `FragmentBody` 시적 가독성 (body 종속) |
| `type.label` | 14 / 18 | 500 | 버튼·라벨 |
| `type.input` | 16 / 24 | 400 | 입력 칸만(input · select · textarea) — iOS 확대(16 미만) 밖 · `type.body` 15 를 빌리던 것을 대신(RC23-K 15a · 본문 15 그대로) |
| `type.caption` | 13 / 18 | 400 | 캡션·푸터 (개정2 컴프 정렬·12→13) |

- **숫자 표기:** 점수 등 수치는 `font-variant-numeric: tabular-nums`(iOS SF 자동, **Android는 명시 적용**)로 자릿수 고정 → 변동 시 떨림 방지. 별도 monospace 폰트는 쓰지 않는다.
- **UI 텍스트 하드코딩 절대 금지.** 모든 노출 텍스트는 `t()` 키 사용 (베트남 확장 필수 규칙).

### 2.6 Trend Tokens (흐름 기호)

- `up` (▲): 위를 향하는 부드러운 곡선 화살표 / 둥근 삼각형 — 색 `token.good.fg`
- `flat` (■): 모서리가 둥근 사각형 — 색 `color.textMuted`
- `down` (▼): 아래를 향하는 부드러운 곡선 화살표 — 색 `token.caution.fg`

### 2.7 Situation Accent — 상황 공간색 ★ W5-1

상황(카테고리) 정체성을 **공간**으로 표현하는 저채도 파스텔 5색. **역할은 §9(색 역할 분리)에 종속** — 화면/카드 **배경·보더·헤더 무드·9:16 공유카드 액센트에만** 쓴다. **게이지·차트·막대·수치 등 데이터 색으로는 절대 사용 금지**(데이터는 언제나 band). 검증 기준은 텍스트 대비(§7.4)가 아니라 **인접 배경과의 식별성**(배경 용도).

| 토큰 | 상황 | Light | Dark(참고) | 무드 |
|------|------|-------|-----------|------|
| `situation.bored` | 😊 심심/솔로 | `#EDEAF7` | `#23212E` | 라벤더 — 잔잔한 몽상 |
| `situation.bond` | 🤝 친목/우정 | `#E6F0E2` | `#1E2620` | 세이지 그린 — 따뜻한 성장 |
| `situation.party` | 🍺 모임 | `#F9E8D6` | `#2A2419` | 피치 앰버 — 들뜬 온기 |
| `situation.date` | ❤️ 소개팅 | `#F8E3EA` | `#2A1F26` | 로즈 핑크 — 설렘 |
| `situation.work` | 💼 회사 | `#E5E8F1` | `#202430` | 슬레이트 블루그레이 — 집중 |

> CSS 변수 `--situation-{bored,bond,party,date,work}`(`public/assets/tokens.css`). band `*.bg`(mint/cream/lilac)와 색상환에서 분리(blue·green·orange·pink·slate)해 한 화면 공존 시 혼동 최소화. 적용: ① 9:16 공유카드(`web/capture.js`) → ② 홈 상황 카드 5종(`.situation-card[data-situation]`) → ③ 결과 화면 헤더 무드(`.screen-header--mood`).

**행운의 색 동그라미(2026-12-25 확정 시안 `lucky-colours`):** 모임 결과의 동그라미는 색 이름에 맞춘다. 청록 `--ok` · 살구 `--mascot-sun-body` · 라벤더 `--illus-number-frame` · 연두 `--mascot-cloud-body` · 코랄 `--lucky-coral`(`#EE8A78`, 새 토큰) · 아이보리 `--v2-die-face`(1px `--border-strong` 테두리) · 머스타드 `--mascot-star` · 인디고 `--primary` · 로즈 `--mascot-heart-body` · 민트 `--share-mascot-partner-body`. 이 칸에 한해 마스코트·primary 토큰의 색 값을 색 이름 표시에 쓴다. 표에 없는 이름은 라벤더.

### 2.16 보드 큐 컴포넌트 토큰 (낭독 · 플립 · Echo) ★ LB

컴프에 값이 **글자로 있는** 토큰 없던 값을 추출 등재한다(「코드는 디자인을 만들지 않는다」 — 컴프에 없는 값은 여기 넣지 않는다). 정의 = `public/assets/tokens.css` `:root` 끝 블록. 소비 = `.board-recital*` · `.board-queue__item[data-flip]` · `.board-flip__dot` · `.board-echo*` 뿐(전역 토큰 값 변경 0).

**★테마 고정:** 이 표의 토큰은 `:root` 에만 선언하고 다크(`@media (prefers-color-scheme: dark)` · `[data-theme="dark"]`)에서 **재선언하지 않는다** → 낭독 면은 라이트 · 다크에서 같은 값(컴프 각주 「어두운 배경으로 술자리 조명 반사 감소」).

| 토큰 | 값 | 출처(판 · 줄) | 테마 |
|---|---|---|---|
| `--board-recital-bg` | `#2B2A28` | RC32-V `22c` :152 | 고정 |
| `--board-recital-ink` | `#FBFAF7` | `22c` :152 | 고정 |
| `--board-recital-accent` | `#E8B77E` | `22c` :158 · :166 | 고정 |
| `--board-recital-soft` | `#C4BFB6` | `22c` :154 · :160 | 고정 |
| `--board-recital-muted` | `#8C877F` | `22c` :170 | 고정 |
| `--board-recital-seg-done` | `#5E5A54` | `22c` :164 | 고정 |
| `--board-recital-seg-todo` | `#413F3B` | `22c` :167 | 고정 |
| `--board-recital-label-size` / `-title-size` / `-line-size` | 20 / 46 / 24px | `22c` :158 · :159 · :160 · 각주 :173 | 고정 |
| `--board-flip-scale` · `--board-flip-turn` | 1.06 · 62deg | live `14b` :166 · :174 | — |
| `--board-flip-fade` | 180ms | RC32-V `22a` :118 | — |
| `--board-flip-confetti-yellow` · `-red` | `#E4C55E` · `#D9564C` | `22a` :101 · :102 | 고정 |
| `--board-flip-back-from` · `-back-to` · `-back-border` | `#FBF3E7` · `#F6E6CF` · `#E9D6B9` | RC36-Z r3 `14b`(back-glow) 뒷면 면 `linear-gradient(160deg, from, to)` + 1px 외곽 | 고정 |
| `--board-flip-ring` · `--board-flip-glow` | `0 0 0 8px rgba(201,132,63,.10)` · `0 10px 20px rgba(201,132,63,.18)` | r3 `14b` 링 글로우(그림자 값 전체가 토큰) | 고정 |
| `--board-echo-dot` | `#D8D3C9` | `22b` :44 | — |
| `--board-echo-hint-size` | 12px | `22b` :46 | — |

통 B(컴프에 없음 · 디자인 필요): Echo 지연 3/4/5s 이산값(컴프는 「3~5초」 범위). ~~링 글로우 · 카드 뒷면 일러스트~~ → **DS-1 에서 닫힘**(아래). 원자료 = `_workspace/0430/lb/sources.txt` · `sources-notes.txt`.

**DS-1 개정(0432 §4 · 2026-11-15 · 정본 = RC36-Z r3):**
- **22c 낭독 = 한 장.** 쪽 번호 · 진행 막대 · 「화면 아무 데나 탭 → 다음 카드」 · 전면 탭 면을 **없앴다**. 입구 = 열린 집계 카드 안 실제 `<button>`(책 아이콘 `aria-hidden` · 접근 이름 「모임 성향, 큰 글씨로 함께 읽기」) · 낭독 안 = 위 「작게 보기」 · 아래 끝 안내 「함께 읽을 이야기는 여기까지예요」(`--board-recital-soft` · 17px = 컴프 `.recital-end` 값, 토큰 없음) + 「보드로 돌아가기」. 카드 탭 입구는 컴프에 없던 지어낸 입구라 지웠다.
- **소비 0 이 된 토큰 셋(값 변경 0):** `--board-recital-muted`(하단 안내 줄 삭제) · `--board-recital-seg-done` · `--board-recital-seg-todo`(진행 막대 삭제). 컴프 원문에 값이 남아 있어 지우지 않는다 — `web/boardQueueTokens.test.js` LB-5 가 「소비 0 인 `--board-*` = 이 셋뿐」을 잠근다(`tools/token-usage.mjs` 는 첫 `@media` 앞 `:root` 만 읽어 `--board-*` 를 못 본다).
- **14b 정본 값(0432 §4 ⑥).** 긴장 박자의 카드 뒷면 = r3 `14b` back-glow: 그라데이션 면(160deg `#FBF3E7` → `#F6E6CF`) · 1px 외곽 `#E9D6B9`(안쪽 선) · 링 글로우(위 두 토큰) · 뒷면 일러스트 = 해 마스코트 얼굴(원 `--mascot-sun-body` · 눈 둘 · 웃음 `--mascot-sun-ink` — 컴프 얼굴 색과 값이 같아 새 토큰 0). **색종이 = 3 알**: 컴프 캡션은 「6알」이지만 그림의 좌표는 3 개뿐이다 — 그림이 이긴다(4~6 번 자리는 컴프에 없어 만들지 않는다). 다크에서도 같은 값(고정 · 안 읽히는 글자 없음 — 이 면 위에는 글자가 없다).
- **22h 개봉 둘 상태.** 안 연 상태 = 22h 봉인 카드의 점선 틀(`.board-seal__face`) 재사용 + 「지난 모임에서 안 연 카드가 있어요」 + 「지금 열어 보기」 · 연 뒤 = 그 방 기록의 집계 근거로 그린 기존 집계 카드 글자 그대로(새 글 0 · 「봉인」 낱말은 화면에 안 쓴다). 새 색 0.

### 2.17 글자 역할 토큰 — 행동 안내 · 삭제 진입 ★ CT-1 (2026-11-14)

**원칙: 역할 분리.** `--color-text-faint`(#A6A199, 비활성·플레이스홀더용 2.46:1)와 `--token-caution-fg`(#B98BB0, band 데이터·장식용 2.84:1)는 **값을 바꾸지 않는다**(전역 변경은 장식·데이터 색까지 흔든다 — Codex 점검 3번). 읽어야 하는 글자에만 아래 별도 토큰을 쓴다. 결정: Kenny 2026-11-14 18:16 「안내·삭제 글자만」.

| 토큰 | Light | Dark | 적용 역할 | 대비(계산) |
|---|---|---|---|---|
| `--action-help-fg` | `#6E6A63` | `var(--color-text-muted)` = `#9A958C` | **행동 안내 글자** — 읽어야 하는 설명 한 줄(`.t-faint` 안내 캡션 · 궁합 「고른 관계에 따라 첫 질문이 달라져요」 `.v2-steps__face-note` · `.toggle-row__hint` · `.settings-row__hint` · `.room-code__hint` · `.date-temp__caption` · `.lead-pool__caption` · `.lead-badge-suffix`) | 5.15:1 (`#FBFAF7` 위) · 4.76:1 (`--color-surface-alt` 위) |
| `--action-destructive-fg` | `#795475` | `var(--token-caution-fg)` = `#D8AFD0` | **설정 「내 데이터 삭제」 진입 글자**(`.settings-row--danger .settings-row__label`). 확인 다이얼로그 fill `--color-destructive` 와 다른 역할 | 6.29:1 (`#FFFFFF` 위) |

- **제외(이 토큰을 쓰지 않는다):** 비활성·플레이스홀더·꺾쇠·탭바·그룹 제목·로딩 캡션(`.skeleton__caption`)·에이브로우(`.mood-header__eyebrow`)는 `--color-text-faint` 그대로. 사람 상세 삭제(`.person-delete-btn`)는 이번 결정 범위 밖(`--token-caution-fg` 그대로 · 후속 후보). band·게이지·막대의 `--token-caution-fg` 불변.
- **★버튼 배경 제외:** 앰버(`--v2-cta-bg` #C9843F · 흰 글자 3.06:1)·로즈(`--v2-compat-accent` #A9647A · 4.38:1) 버튼 **배경은 파스텔 그대로**다 — 이 절의 토큰으로 바꾸지 않는다(`--action-*-bg` 를 만들지 않는다). 버튼 글자 대비는 글자 굵기·크기·아이콘 등 다른 방법으로 별도 검토.
- **다크:** 새 색을 지어내지 않는다 — 두 다크 블록(`@media (prefers-color-scheme: dark)` · `[data-theme="dark"]`)이 같은 역할의 **기존 다크 토큰**으로 재선언한다. 대비: `#9A958C` 위 `#15171A` 6.0:1대 · `#D8AFD0` 위 `#15171A` 9:1대(시험 `web/actionHelpTokens.test.js` T3 이 ≥4.5 를 단언 · 정확값은 그 계산).
- **다크 없는 면 위 글자 = 라이트 고정(FX-C · D-C1):** v2 면(`.v2-steps` · `.v2-report`)은 바탕이 다크를 따르지 않는다(`tokens-v2.css` 다크 블록 0). 그 안에서는 `--action-help-fg` 를 `--action-help-fg-on-light`(`#6E6A63` · `:root` 에만 · 새 색 0)로 면 범위 재선언한다 — OS 다크에서도 5.15:1(안 하면 `#9A958C` 2.85:1). 바탕이 다크를 따르는 v1 면은 위 표 그대로. 잠금 = `web/actionHelpTokens.test.js` T8.
- **대비 계산(출처):** Codex 1회차(`_workspace/0430/codex-design/r1/NOTES.md` · `contrast.json`) + PM 재계산(상대휘도 정의: 채널 s≤0.04045 → s/12.92, 아니면 ((s+0.055)/1.055)^2.4 · L=0.2126R+0.7152G+0.0722B · (L밝+0.05)/(L어두+0.05)). 시안 = `_workspace/0430/codex-design/r1/ct.html`.
- 정의 = `public/assets/tokens.css` `:root` + 다크 두 블록. 잠금 = `web/actionHelpTokens.test.js`.
- **정렬 막대 채움 토큰:** `--chart-bar-good/mid/caution`(`charts.js` `sortedBars` 전속) = 라이트 `var(--token-*-bg)` · 다크 두 블록 `var(--token-*-fg)`(다크의 `*-bg` 는 `surface-alt` 폴백이라 막대가 안 보인다 · 새 색 0). 잠금 = `web/ui/chartBarTokens.test.js`.

### 2.18 Replay 카드 컴포넌트 토큰 ★ FX-D (0431 행 2 · 통 A)

컴프에 값이 **글자로 있는** 리터럴만 추출한다(§2.16 과 같은 규율 — 컴프에 없는 값은 여기 넣지 않는다). 이유: `.board-replay__save`(22d 「이 멤버 저장」)가 홈 히어로 CTA 토큰 `--home-hero-cta-bg` 를 **다른 역할에서 빌려** 쓰고 있었다(교차 역할 참조 — `tokens.css` §2.15 가 금지하는 꼴 · 다크에서 `--home-hero-cta-bg` 는 `--token-mid-fg` 로 갈린다). 값은 같고 이름만 역할로 갈랐다.

| 토큰 | 값 | 출처(판 · 줄) | 테마 | 소비 |
|---|---|---|---|---|
| `--replay-save-bg` | `#C9843F` | RC32-V `22d` :208 (`이 멤버 저장` 버튼 `background`) | 고정(다크 재선언 0) | `.board-replay__save`(`public/assets/base.css`) |

- 정의 = `public/assets/tokens.css` `:root` 끝 블록(다크 두 블록에 재선언 없음 — 앰버 면은 라이트 · 다크에서 같은 값). 원자료(grep 줄) = `_workspace/0431/fxd/sources.txt`. 잠금 = `web/boardReplayFxd.test.js` R22.
- 글자색은 기존 `--color-on-primary` 그대로(대비는 §2.17 「버튼 배경 제외」 항 · 별도 검토 대상 — 이 절은 건드리지 않는다).
- 22i 빈 상태 안내 · 행 메타 글자색은 §2.17 `--action-help-fg` 로 간다(CT-1 규칙이 22i 의 faint 지정보다 우선 — Kenny 2026-11-14 18:16 이 판보다 늦은 결정 · 판 개정은 Codex 2회차).

### 2.19 고정 바탕 위 글자 토큰 ★ FX-E (0432 행 4 · 통 A)

규칙 **「고정 바탕 위 글자는 같이 고정」**(§2.16 낭독 면 · §2.17 `--action-help-fg-on-light` 와 같은 원리): 바탕이 팔레트 tint · 흰색이라 다크에서 안 바뀌는 면 안의 글자 · 테두리 · 안쪽 버튼 면은 다크에서 뒤집히는 전역 토큰(`--color-text` · `--color-surface` · `--color-border` · `--color-on-primary` · `--party-muted-text`)을 쓰지 않는다. 면을 테마 추종으로 바꾸지 않는다(컴프에 다크 tint 가 없다 — 지어내지 않는다). 값 = 지금 라이트 값 그대로(새 색 0).

| 토큰 | 값 | 출처(판 · 줄 · 라이트 원 토큰) | 소비 |
|---|---|---|---|
| `--fixed-surface-ink` | `#2B2A28` | RC32-V `22f` :299 (= `--color-text`) | 14d 제목 · 안쪽 버튼 글자 · 22d 타일 글자 · 22h 제목 |
| `--fixed-surface-ink-muted` | `#6E6A63` | `22h` :347 (= `--color-text-muted`) | 14d 구성 수 · 22h 부연 |
| `--fixed-surface-paper` | `#FFFFFF` | `22f` :299 (= `--color-surface`) | 14d 안쪽 흰 버튼 면 |
| `--fixed-surface-line` | `#ECE8E1` | `22f` :299 (= `--color-border`) | 14d · 22d 타일 · 22h 면과 썸네일 외곽 |
| `--fixed-surface-on-accent` | `#FFFFFF` | `22f` :300 · `22d` :208 (= `--color-on-primary`) | 14d 「계속하기」 · 22d 「이 멤버 저장」 글자 |
| `--fixed-surface-label` | `#96835F` | `22d` :197 (= `--party-muted-text`) | 22d 타일 라벨 |

- 정의 = `public/assets/tokens.css` `:root` 끝 블록(두 다크 블록에 재선언 0). 소비 = `public/assets/base.css`. 원자료(grep 줄) = `_workspace/0432/fxe/sources.txt`. 잠금 = `web/boardFixedSurface.test.js` FE0~FE6(「뒤집히는 토큰」 은 두 다크 블록을 파싱해 구한다).
- **대상 밖**(바탕이 테마를 따른다): `.board-replay`(`--color-bg`) · `.board-seal__done`(`--color-surface`) · `.board-event-round`(`--color-surface`). 이 면의 비활성 · 안내 글자는 §2.17 `--action-help-fg` 로 간다. 흰 고정 면(14d 「이 결과 저장」) 위 완료 글자는 `--action-help-fg-on-light`.
- **범위 밖(고치지 않음):** 브랜드 색 라벨(「이번 모임 구성」 배지 · 「이벤트」 배지 · 14d 캡션 · 타일 라벨 「모임 성향」)의 AA 미달은 CT-1 범위 밖(Kenny 2026-11-14 18:16 「안내·삭제 글자만」) — 다크에서만 뒤집히던 병만 닫았다.

### 2.20 파스텔 행동 배경 위 큰 글자 + 두 버튼 행 규칙 ★ DS-2a (0432 §3-2 · 0431 §3-3)

파스텔 행동 배경(앰버 `#C9843F` · 로즈 `#A9647A` · 그린 `#5C8168`) 위 **흰 글자는 「큰 글자」로만** 쓴다 — WCAG 1.4.3 큰 글자(18.66px/700 이상) 3:1 충족(앰버 3.063 · 로즈 4.383 · 그린 4.380). 값은 반입본 `RC36-Z-codex-r3` 의 `:root` 가 글자로 가진 것(`--action-label-on-pastel-size:19px` · `--action-label-on-pastel-weight:700`).

| 토큰 | 값 | 소비(대상 4) |
|---|---|---|
| `--action-label-on-pastel-size` | `19px` | 22d 「이 멤버 저장」(`.board-replay__save`) · 22f 「계속하기」(`.board-event__continue`) · 2a 「방 만들기」(`[data-act="createRoom"]`) · 7e 「걸음 시작」(`.v2-steps__face-start`) |
| `--action-label-on-pastel-weight` | `700` | 동상 |

- **대상 밖(15/600 유지):** 흰 면 버튼 「지금은 괜찮아요」(`.board-replay__later`) · 「이 결과 저장」(`.board-event__save`) — 어두운 글자 흰 면이라 큰 글자 규칙의 대상이 아니다. 배경색 · 여백 축소 0 · 아이콘 추가 0 · 어두운 글자 0.
- **행 규칙(22d · 22f 두 버튼 행):** 버튼 안 글자 줄바꿈 0 · 두 버튼이 한 줄에 안 들어가면 행이 **세로 두 줄**(각 전폭 · DOM 순서 그대로 = 보조 위 · 주 아래). 구현 = 행 `flex-wrap: wrap` + 버튼 `flex: 1 1 calc((100% - 10px) / 2)` · `min-width: max-content`(Codex 22d · 22f 판 `.actions[data-button-pair]` 방식). 여백 · 자간 · 글자 크기 축소 0 · `nowrap` 으로 넘치게 두기 0 · 순서 바꾸기 0(초점 순서 = 보이는 순서).
- **앱 22d 치수 = 컴프 정본:** 카드 안쪽 좌우 20 · 버튼 간격 10(앱은 24 · 12 였다 — 미일치 결함). 22f 의 행 간격도 같은 규칙으로 10.
- 정의 = `public/assets/tokens.css` `:root`(다크 재선언 0). 잠금 = `web/actionLabelLarge.test.js`.

### 2.21 B-5 위계 · 숫자 · 순서 · 스위치 ★ DS-2b1 (0432 §3-2 · 0431 §3-2 · 정본 = 반입본 `RC36-Z` 2a · 4a · 4e · 7e)

새 토큰 0 · 새 색 0 — 이미 있는 글자 단계 토큰을 **소비처에만** 건다(공용 토큰 값 불변).

- **① 위계.** 오늘 첫 걸음의 **첫 해석**(걸음 ① 머리 요약 값 · 엔진·콘텐츠 팩이 주는 기존 문장) = `type.h1`(`--type-h1-*` 26/34 · 600) — 「걸음 1」 라벨이 그 위에 선다. 홈 사람 카드의 **조언 한 줄** = `type.body`(`--type-body-*` 15/24).
  공용 `--v2-text-summary-size`(12.5px · 다른 걸음 요약 줄)는 **불변** — 걸음 ① 요약 값 노드에 붙는 수식 클래스(`v2-step__summary--lead`)만 h1 로 건다. 오늘 4걸음 구조 · 첫 걸음 도구 액션 0 은 그대로.
- 잠금 = `web/b5Hierarchy.test.js`.
- **② 숫자.** 점수 숫자 옆에 **「오늘의 케미」 라벨만** 둔다 — 점수 묶음(홈 「오늘의 사람」 카드 묶음 · 사람 목록 묶음)마다 **공통 한 줄**(`type.caption` 13/18 · 안내 글자 토큰 `--action-help-fg` · 점수가 하나도 없으면 줄 0) + 각 점수 칸의 접근 이름 **「오늘의 케미 {score}」**(`role="img"` + `aria-label` · 키 `people.scoreLabel` · `people.scoreName`). 카드/행마다 긴 라벨 0.
  ⛔**반려(Codex 판의 분모 · 해명):** 「/ 100」 · 「오늘 기준 · 1–100」 · 「관계의 좋고 나쁨을 정하는 점수는 아니에요」 — 분모와 해명은 숫자를 성적표로 키운다(제품 철학 「엔터테인먼트 · 운세를 엔진으로」 · v2 슬롯 숫자 점수 금지 09장 §5). 엔진 값 불변 — 숫자 글자 = 엔진 score 그대로. 잠금 = `web/b5ScoreLabel.test.js`.
- **④ 궁합 순서(관계 고르기 · 7e ③).** **질문 → 설명 두 줄(기존 글자) → 선택지(줄 셋) → 「걸음 시작」 → 「고르지 않고 볼게요」** · 블록 사이 간격 16(`--v2-space-screen-gap`). 초점 순서 = 보이는 순서. 맥락 없는 진입 = 미선택 유지 · 기본 선택(`?face=`) · 줄 = 고르기만 · 건너뛰기 = 고르지 않는 길 — 의미 불변, 위치만.
  ⚠️**두 판의 갈림:** 라이브 컴프 7e ③(`live-Lumi-v2.dc.html`)은 옛 차례(질문 → 줄 → 링크 → 캡션 → 시작)다 — 라이브 컴프는 디자인 도구로만 개정한다(CLAUDE.md 정본 갈래 ①). 코드는 반입본 RC36-Z 7e 차례를 따르고 `web/v2CoupleFacePicker.test.js` F1 · F2 가 갈림을 **의도된 예외**(차례 1 · 차례 의존 틈 3)로 못박는다. 새 차례 잠금 = `web/b5CoupleOrder.test.js`.
- **⑤ 설정 스위치(4e).** 라벨 **「매운맛 카드 보기」**(켬 = 보임) · 부연 **「끄면 장난스러운 매운맛 카드가 어디서도 나오지 않아요」**(`aria-describedby` 로 스위치에 이어진다 · `role="switch"` · 접근 이름 = 라벨). 저장값 `lumi:spicyOptOut`(`'1'` = 거부 · 키 없음 = 허용)은 **그대로** — 표시만 반전한다(`checked = !spicyOptedOut` · 저장 `setSpicyOptOut(!checked)`). 기존 사용자 설정이 뒤집히면 안 된다 · 최초 렌더 쓰기 0. 옛 키 `settings.spicyOptOut` · `spicyOptOutHint` 는 소비 0 이 되어 ko · vi 에서 함께 지웠다(새 키 `settings.spicyShow` · `spicyShowHint`). 잠금 = `web/b5SpicySwitch.test.js`.

---

## 3. 에셋 및 일러스트 제작 가이드 (Asset Generation Rules)

AI/디자이너가 그래픽 에셋(아이콘·빈 화면 일러스트·카드 배경)을 생성할 때 반드시 적용하는 프롬프트/규칙.

- **스타일:** 2D 플랫 벡터. 3D 렌더링, 짙은 그림자의 스큐어모피즘, 실사 이미지 **엄격히 금지.**
- **선과 질감:** 선(stroke) 최소화, 면(fill) 위주. 선을 쓰면 두껍고 둥근 마감(round cap). 종이/천 같은 **아주 옅은 텍스처 노이즈 1~2%**로 따뜻함 부여.
- **색상 제한:** 일러스트 하나에 **3~4색 이내.** 채도 낮추고 명도 높인 파스텔 유지.
- **오브젝트 예시:**
  - 총운/행운 → 부드럽게 빛나는 둥근 별, 아침을 알리는 작은 새
  - 건강 → 따뜻한 차 한 잔, 자라나는 새싹
  - 도메인 아이콘 → 얇고 둥근 라인 아이콘 (**Material Symbols Rounded** 베이스 권장)

---

## 4. 핵심 컴포넌트 렌더링 규칙

### 4.1 `ScoreGauge` (점수 게이지)
- 딱딱한 막대그래프 ❌ → **물이 차오르는 둥근 프로그레스 바** 또는 5개의 둥근 점(`◍◍◍◍◍`)으로 레벨 표시.
- 점수 숫자는 **크고 얇게** 배치하여 우아함 강조.

### 4.2 `Timeline` (시간대별 흐름)
- 아침→점심→저녁을 잇는 **아주 부드러운 베지어 곡선**으로 표현.
- 각 노드에 `Trend Token`(▲■▼)을 작은 배지로 부착. **주식 차트처럼 보이지 않게** 부드럽게.

### 4.3 `DomainCard` (세부 도메인 카드)
- 홈(S1)에서 **가로 스와이프** 가능한 둥근 사각형 카드.
- 내부 여백 극대화, 좌상단에 작은 아이콘 · 우하단에 점수 텍스트만 → 미니멀리즘 유지.

---

## 5. 화면별 디자인 스펙 (Screen-Specific Rules)

### S0. 온보딩 `onboarding.tsx`
- **분위기:** 명상 앱의 첫 화면처럼 편안하게 맞이.
- **선택 카드(직장인/학생/공통):** 튀는 애니메이션 대신 **부드럽게 떠오르거나 테두리 색이 은은하게 변하는** 햅틱 피드백.
- **연령/권한 입력:** 위압적이지 않게, **크고 탭하기 쉬운 버튼(touch target ≥ 48pt)**을 중앙 배치.

### S1. 홈 `index.tsx`
- **미생성 상태:** 차분한 일러스트(눈 감은 작은 새 또는 구름)와 함께 CTA 버튼이 중앙에 떠 있음.
- **생성 완료 상태:** A/B(`cardOrder`)에 따라 카드 배치 순서가 바뀌므로, 각 카드는 **독립적이고 시각적 일관성(동일 섀도우·마진)**을 가져야 함.
- **배너 광고:** 하단 위치, 콘텐츠를 덮지 않고 네이티브 뷰에 스며들도록 패딩. 기존 앱의 과도 배너 불만을 반면교사 삼아 **깔끔히 분리.**

### S2. 도메인 상세 `domain/[key].tsx`
- 최상단에 큰 점수 + Band 색이 배경으로 은은히 퍼지는 **그라데이션(fade-out to bottom)**.
- 운세 텍스트(`FragmentBody`)는 **자간·행간 넓게(line-height ≥ 1.6)** → 시처럼 편안한 가독성.
- '오늘의 행동 팁'은 둥근 박스에 배치하되 배경 대비를 낮춰 눈의 피로 완화.

### S3. 공유 카드 `share.tsx`
- **변형 금지 구조.** 인스타 스토리·카카오톡·Zalo 공유에 최적인 **세로 9:16 비율** 권장.
- 내부 여백 넓게, 타이포 중앙 정렬 → **'다이어리 꾸미기' 같은 정갈한 감성.**

---

## 6. Claude Code 구현 착수 전 체크리스트

- [ ] UI 내 모든 노출 문자열이 `i18n/{locale}.json`과 매핑되는 `t()` 함수로 작성되었는가?
- [ ] Material 3 기반이되, **그림자(elevation) 최소화** + 플랫(flat) 감성을 유지했는가?
- [ ] 버튼/카드 탭 시 기본 리플 외에 **부드러운 스케일링(scale down 0.98)** 애니메이션이 적용되었는가?
- [ ] 무거운 라이브러리(거대 3D 차트 등)를 피하고 **렌더링 성능·용량 경량화**를 최우선으로 설계했는가?

---

## 7. 보완 규칙 (구현 필수 — Edge Rules)

### 7.1 다크모드 정책 — v1은 라이트 고정
- **v1(베타)은 라이트 모드 단일.** 시스템 다크 설정이 와도 앱은 라이트로 강제(`userInterfaceStyle: "light"`). 설정에 테마 토글 노출 ❌ → 베타 범위 축소·QA 비용 절감.
- §2 표의 Dark 값은 **참고용**(P2 이후 도입 대비). 단, 토큰은 처음부터 light/dark 두 세트로 구조화해 나중에 스위치만 켜면 되게 작성.
- 이유: caution 라일락/핑크는 다크 배경에서 탁해지기 쉬워 별도 튜닝 필요 → 베타에서 검증 대상이 아님.

### 7.2 광고 시각 격리 (Ad Containment) ★
외부 광고주의 원색·실사·고채도가 그대로 들어오므로, **광고는 우리 캔버스가 아니라 "창문"으로 취급**해 명확히 분리한다.
- 배너는 **전용 컨테이너**에 담는다: 위쪽 `border.hairline` 1px 구분선 + 컨테이너 배경 `color.surfaceAlt` + 상하 `space.sm` 패딩.
- 배너와 콘텐츠 사이 최소 간격 `space.lg`(16). 콘텐츠가 광고에 닿거나 겹치지 않게 한다.
- 라벨 표기: 컨테이너 좌상단에 `t('ad.label')`(예: "광고") `type.caption` `color.textFaint` — 정책 준수 + 사용자 신뢰.
- 전면광고 노출 중에는 **배너 컨테이너 자체를 unmount**(빈 공간 점프 방지: 자리 높이는 유지).
- 절대 금지: 콘텐츠 카드와 동일한 `radius.lg`/섀도우를 배너에 줘서 "네이티브인 척" 위장하는 것(오탭 유발·정책 위험).

### 7.3 수치 표기 일관성 (Tabular Numbers)
- 점수·숫자는 §2.5 규칙대로 `tabular-nums` 적용. **Android Roboto는 자동이 아니므로 명시**(`fontVariant={['tabular-nums']}` 또는 스타일 지정).
- 적용 대상: `ScoreGauge`, 도메인 상세 점수, 행운숫자, Timeline 노드 수치, StreakBadge 카운트.

### 7.4 접근성 — 대비 하한선 (Accessibility AA)
파스텔·저대비는 이 컨셉의 핵심이자 최대 리스크. "예뻤는데 안 읽힘"을 막는 하한선을 강제한다.
- **본문 텍스트(`type.body` 이상)는 배경 대비 WCAG AA 4.5:1 이상.** `color.text`(#2B2A28) on `color.bg`(#FBFAF7)는 충족.
- band `*.bg` 위에 텍스트를 올릴 땐 그 위 텍스트는 `color.text`(검정 계열)를 쓴다. `*.fg` 색을 본문 텍스트로 쓰지 않는다(대비 부족).
- 큰 텍스트(`type.h1`/score/display)는 3:1 이상 허용.
- 색만으로 의미 전달 ❌ → Trend는 색 + 기호(▲■▼) 병행(이미 충족), band는 색 + 점수 숫자 병행.
- 터치 타깃 최소 48×48pt(온보딩 외 전 화면 공통).

### 7.5 접근성 체크리스트 (A11y Checklist) ★ O4

> §7.4(대비 하한)를 확장한 **구현·감사 공통 체크리스트**. 모든 UI 작업(신규 화면·컴포넌트)은 아래 7항목을 통과해야 "done". 전 화면 감사 결과표는 [lumi-a11y-audit.md](lumi-a11y-audit.md)가 SSOT(위반·`file:line` 기록).

| # | 항목 | 하한/규칙 | 검증 방법 |
|---|------|-----------|-----------|
| A1 | **터치 타깃** | 인터랙티브 요소(버튼·칩·탭·셀렉트·토글·복사/재시도·링크) **≥44×44px**(design 지향 48). 공용 `.btn`(48)·`.tap`(48)·`.tabbar__item`(56)·`.self-chip`(48) 재사용으로 확보. 개별 `min-height`를 44 미만으로 낮추지 않는다.<br>**예외(RC23-K 15e)** — 7 열 일 격자(생일 피커)는 폭 360~430 에서 44×7 을 낼 수 없다 → 열 폭 = 패널 안 폭 ÷ 7(가로 사이 0 · 열 폭 전부가 누르는 자리) · 행 높이 48 로 보전 · 세로 사이 6. | CSS `min-height`/`.tap` 부착 여부 grep |
| A2 | **대비(§7.4)** | 본문 `type.body` 이상 AA **4.5:1**, 큰 텍스트 3:1. band `*.bg` 위 텍스트는 `color.text`. 값은 tokens.css SSOT에서만 파생(인라인 hex 0). | 토큰 대비 계산(§7.4 표) |
| A3 | **폰트 rem 스케일(OS 글자 크기 반영)** | 브라우저/OS 글자 크기 설정을 반영하려면 type 사이즈가 `rem` 기반이어야 한다(px는 미반영). **현행 tokens.css `--type-*`는 px** → 고정 픽셀 컨테이너(`board-card 240`·`tabbar 56`·차트 폭 등) 다수와 얽혀 **일괄 rem 전환은 오버플로 회귀 위험**. → **권고(미적용)**: rem 전환 시 (a) `html` 기준 16px 유지, (b) type 사이즈+line-height를 rem/unitless로 동시 전환, (c) 고정 px 컨테이너를 `min`/`max`+rem로 동반 감사. 브라우저 확대(Ctrl+/핀치 줌)는 px로도 동작하므로 하한은 충족. | 매뉴얼(브라우저 글자 크기 확대 테스트) |
| A4 | **포커스 가시성** | 모든 포커스 가능 요소에 `:focus-visible` 아웃라인. 전역 `:focus-visible{outline:2px solid var(--color-primary)}`(base.css)가 button·링크·칩·input 공통 커버. **`outline:none/0` 금지**(제거 시 대체 표시 필수). | grep `outline:none` = 0 확인 |
| A5 | **차트/캔버스 aria** | 모든 `<svg>` 차트(`charts.js`: sortedBars·elementWheel·sparkline·seatingRing·elementDiagram)에 `role="img"`+`aria-label`(호출자 t() 주입). `ScoreGauge`는 시각 숫자+band 라벨 텍스트 동반(가능 시 `ariaLabel`). 캔버스 공유카드는 다운로드/공유 버튼에 접근명. | svgRoot `role`/`aria-label` 존재 확인 |
| A6 | **reduced-motion** | 루핑/자동 애니메이션(스켈레톤 shimmer·splash fade)은 `@media (prefers-reduced-motion)` 가드 필수. 사용자 트리거 마이크로 트랜지션(≤240ms `scale 0.98`·게이지 fill)은 허용(비필수·단발). | `@media (prefers-reduced-motion)` 가드 확인 |
| A6-1 | **2026-12-24 Kenny 결정 (A6 대체)** | 앱 전체에 적용: 폰의 움직임 줄이기 설정과 무관하게 모든 화면이 움직인다. 줄임 판은 그리지도, 보여주지도, 검사하지도 않는다. `prefers-reduced-motion` 분기를 두지 않는다. | `web/motionAlways.test.js` |
| A7 | **색+숫자/기호 병기** | 색 단독 의미전달 금지 → band=색+숫자, trend=색+기호(▲■▼), 방향/상태는 텍스트 병기(§7.4·§8.1 라벨 병기). 아이콘 전용 버튼은 `aria-label`. | 시각 검수 + aria 확인 |

- **적용 범위:** 온보딩 포함 전 화면. 신규 문자열은 하드코딩 0(§2.5·불변 #2) — aria-label도 `t()` 경유.
- **도구:** Lighthouse a11y **≥90**(정적 서버 + Chrome 필요). CLI 부재 환경에서는 이 표를 매뉴얼 체크리스트로 대체하고 **배포 검증 항목**으로 승계(W9 품질 게이트).

---

## 8. 차트 스타일 가이드 (Chart Style Guide) ★ W0-3

> 관계 신호 시각화의 단일 규칙. `web/ui/charts.js`(W2-1, 라이브러리 0·순수 SVG)가 이 절만 따른다.
> 모든 색은 §2의 토큰 CSS 변수(`--token-*-fg/bg`·`--trend-*-color`·`--color-*`)를 참조 — 인라인 hex 금지.
> **시각화 전속 규칙(계약 3-②):** 같은 차트를 3개 카테고리 이상 쓰지 않는다 → 매핑은 [lumi-signal-map.md](lumi-signal-map.md).

### 8.1 공통 규율

- **선 굵기:** 데이터 선/곡선 `stroke-width: 2`(스파크라인) ~ `2.5`(강조). 축·그리드 `1`(`--color-border`). 굵은 주식차트 금지(§4.2 정신).
- **곡선:** 꺾은선 대신 **부드러운 베지어**(Catmull-Rom→cubic). 각진 정점 금지.
- **모서리:** 막대·노드 끝은 `rx`/`round cap`. 정점 노드 반경 `2.5~3`.
- **여백:** 차트 내부 패딩 `--space-md`(12) 이상. 라벨이 잘리지 않게.
- **라벨 병기(계약 5·접근성):** 색 단독 의미전달 금지 → **모든 값에 수치 또는 방향 기호(▲■▼)를 텍스트로 병기**. 범주형 축은 키 라벨(t()) + 방향 기호.
- **최소 크기:** 차트 최소 높이 `96px`, 정렬막대 1행 높이 `28px` 이상(터치·판독). 스파크라인 최소 `40×96`.
- **접근성 필수:** 모든 `<svg>`에 `role="img"` + `aria-label`(수치 요약). 애니메이션은 `@media (prefers-reduced-motion: reduce)` 가드(정적 렌더 폴백).
- **2026-12-24 Kenny 결정 (바로 윗줄의 reduced-motion 가드를 대체):** 앱 전체에서 폰의 움직임 줄이기 설정과 무관하게 애니메이션이 돈다. 가드를 새로 넣지 않는다.

### 8.2 band 색 매핑 (상태색)

차트의 데이터 색은 **band 토큰**에서만 온다(상태 = §9):

| 의미 | 토큰 CSS 변수 | 기호 |
|------|--------------|------|
| 좋음/상승 기여 | `--token-good-fg` (채움 `--token-good-bg`) | ▲ up |
| 중립/보통 | `--token-mid-fg` (채움 `--token-mid-bg`) 또는 `--trend-flat-color` | ■ flat |
| 주의/하락 기여 | `--token-caution-fg` (채움 `--token-caution-bg`) | ▼ down |
| 강조 값/현재점 | `--color-primary` | — |

방향(up/flat/down)은 `--trend-up-color`/`--trend-flat-color`/`--trend-down-color`와 일치(§2.6).

### 8.3 프리미티브별 규칙

- **정렬막대 (`sortedBars`)** — 소개팅·리포트 전속(레이더 대체·W0-1). 축마다 1행, **방향 강→약 정렬**(up→flat→down). 막대 색 = 방향 band 색, 우측에 방향 기호 + 축 라벨(t()) 병기. 범주형이므로 길이는 방향 강도(고정 3계단), 수치 아님 — "케미/보완/흐름/결/타이밍 신호"의 상대 강약을 한눈에.
- **오행 밸런스 휠 (`elementWheel`)** — 심심(솔로) 전속. 5분할 도넛(목·화·토·금·수), 각 분할 채도는 보유량. 근거층 라벨(오행)은 각주로, 제목은 신호 어휘.
- **스파크라인/타임라인 곡선 (`sparkline`)** — People 7일 추이·리포트 forecast·심심 대안. 부드러운 곡선 + 현재점 `--color-primary` 노드. 최고/최저점만 수치 라벨.
- **게이지 (`gauge`)** — 종합 케미 지수(단일 수치). §4.1 물 차오르는 둥근 프로그레스 또는 5점(`◍◍◍◍◍`). band 색으로 채움 + 숫자 병기. 전속 규칙 예외(단일 수치 형태).
- **좌석맵 (`seatingRing`)** — 모임 전속(기존 canvas 링 재사용, `web/ui/capture.js`). 원형 좌석·인접선.
- **관계 다이어그램 (`elementDiagram`)** — 리포트 전용. aToB/bToA 상생·상극 방향 화살표(2노드).

### 8.4 색 개수 상한

한 차트에 데이터 색 **3색 이내**(band 3색) + 강조 `--color-primary` 1색 + 축/그리드 중립. §3 일러스트 3~4색 규율과 동계열.

---

## 9. 색 역할 분리 규칙 (Color Role Separation) ★ W0-3

> band 3색(good/mid/caution)과 situation 5색(bored/bond/party/date/work)이 한 화면에 공존한다(feedback §5·§7.4). 역할을 코드 규칙으로 분리해 충돌을 **구조적으로** 차단한다.

| 색 계열 | 역할 | 허용 표면 | 금지 표면 |
|---------|------|-----------|-----------|
| **band** (`--token-*`·`--trend-*`) | **상태**(점수·기여 방향·추이) | 게이지·차트·막대·스파크라인·band 배지 | — |
| **situation** (`--situation-*`, W5-1 신설) | **공간**(카테고리 정체성·무드) | 화면/카드 **배경·보더·헤더 무드·9:16 공유카드 액센트** | **게이지·차트·데이터 색 금지** |
| **mascot** (`--mascot-*`, §2.8 신설) | **일러스트**(카테고리 캐릭터 · 제3 역할) | 마스코트 SVG 채색 **전용**(`web/ui/mascot.js`) | **데이터(band)·배경(situation) 색 금지** |

- **핵심 규칙:** situation 색은 데이터를 의미하지 않는다 → **차트·게이지·수치 표현에 situation 색 사용 금지.** 데이터의 좋고 나쁨은 언제나 band 색.
- **마스코트 규칙(§2.8):** `--mascot-*` 톤(달·구름·하트·블록·해 5종)은 **마스코트 일러스트를 채색하는 데만** 쓴다. band(데이터)·situation(배경) 역할에는 절대 쓰지 않으며, 반대로 band·situation·primary 토큰을 마스코트 본체 채색에 섞지 않는다(별·gold diamond만 기존 `--token-mid-fg`를 `--mascot-star`로 재사용). 이렇게 세 번째 "일러스트 전용" 역할을 격리해 §9 역할 분리를 유지한다.
- **오행 규칙(§2.9 · 2026-08-06 개정):** `--element-*` 는 **2단**이다 — **마크**(점·테두리·도넛 구간 = `--element-*`) ↔ **텍스트**(라벨 글자 = `--element-*-text`). 컴프가 한 칩 안에서 둘을 동시에 쓴다(`채우면 좋은 기운`: 글자 `#5C6684` + 테두리 `1px dashed #9AA3BD`). **글자에 마크 값을 쓰지 마라**(대비 미달). 제4 역할(오행 정체성)이라는 격리는 그대로다.
  - ⚠️ 현재 마크 층 **화·금·수** 값은 구세대 전사라 컴프와 어긋나 있고(정정 별도 회차), `--element-*-text` 는 **다크 값 미정**이다 — 소비처 배선 전 확인.
  - ⚠️ `--element-wood`(12건)·`--element-earth`(14건)는 제품 코드에서 **범용 액센트로 전용**돼 있다(의미 중복 등재). 오행 값을 바꿀 때는 이 자리들을 먼저 세라.
- situation 색은 "지금 어느 카테고리 공간에 있는가"의 배경 신호일 뿐(배경·보더·헤더 그라데이션·공유카드 테두리).
- `--situation-*` 토큰은 W5-1에서 신설한다(현재 미정의). 신설 시 이 표의 "공간" 역할만 부여하고, 대비 하한선(§7.4)은 배경 용도이므로 텍스트 대비가 아니라 **인접 배경과의 식별성**으로 검증한다.
- `--color-primary`(CTA)는 두 계열과 독립 — 행동 유도 전용, 상태·공간 의미 없음.
- **UI seam 토큰(§2.11):** 컴프 목업에 존재하나 위 3역할 어디에도 매핑되지 않는 미세 UI 값(칩·버튼 보더·톤온톤 노트)은 `§2.11 R3 결과화면 seam`에 컴프 hex 그대로 전사하고 발명하지 않는다. `--history-note-fg`(#8B84AB) = 5c 지난 모임 replay 푸터노트 — 라벤더 카드(situation-bored) 안 톤온톤 라벤더-그레이 안내문 색. 다크 컴프 미제공 → `var(--color-text-muted)` 폴백(발명 금지).

---

## 10. 피드백·인터랙션 계층 (Feedback & Interaction Layer) ★ (lumi-feedback-layer-spec §A)

> 에러 alert/confirm·입력 레이어 팝업·전환 피드백을 **정책으로 강제**한다. 결정 트리는 단 하나 — **"사용자의 흐름을 얼마나 끊어야 하는가."** 공용 구현 = `web/ui/feedback/`(toast·bottomSheet·confirmDialog·fieldError), 문구 키 = `feedback.*`(하드코딩 0).

| 계층 | 언제 | 형태 | 예 | 금지 |
|---|---|---|---|---|
| **1. 인라인** (`fieldError`) | 필드 검증·입력 힌트 — 흐름 절단 0 | 필드 바로 아래 캡션(라일락 톤·아이콘+문구)·입력 중 실시간 | 생년월일 형식/미래/13세 미만 안내 | 필드와 떨어진 위치의 에러 문구 |
| **2. 토스트** (`toast`) | 완료 확인·비차단 알림 — 행동 불필요 | 하단 자동 소멸(2.5s)·탭바 위·큐잉(중첩 금지)·`aria-live` | "복사됐어요"·"저장했어요"·"연결이 다시 안정됐어요" | 에러를 토스트로만 처리(놓침)·연속 남발 |
| **3. 바텀시트** (`bottomSheet`) | 선택·서브 입력 — 컨텍스트 유지한 채 잠시 집중 | 하단 슬라이드업(상단 `radius-xl`)·딤 배경·스와이프/딤 탭 닫기·포커스 트랩 | 저장 사람 빠른선택·관계 선택·생시 입력·공유 채널 선택·iOS PWA 설치 가이드 | **모바일에서 중앙 레이어 팝업(모달) 금지** — 시트가 표준 |
| **4. 확인 다이얼로그** (`confirmDialog`) | 파괴적·비가역 행동만 | 중앙 카드(제목+본문 1줄+[취소·주요])·주요 버튼이 파괴면 **라일락**·`role=dialog`·포커스 트랩 | 데이터 전체 삭제·사람 삭제·방 나가기(진행 중) | 그 외 용도(습관적 confirm)·3버튼 |

**전역 금지 3칙:**
1. **`alert()`/`confirm()`/`prompt()` 호출 금지** — 브랜드 톤 파괴·iOS 도메인 노출. **lumi-qa 린트로 강제**(BLOCKING). 단 `deferred.prompt()`(PWA 설치 API)는 네이티브 다이얼로그 아님 → 예외.
2. **에러는 반드시 복구 행동과 함께** — 재시도/돌아가기(막다른 문구 금지).
3. **모든 계층 문구는 `t()` 키 + Brand Bible 톤**(공포·단정 금지).

**기존 정합:** `ConnectionBanner`(오프라인) = 계층 2.5(지속 배너) 유지 · `form-note` = 계층 1로 흡수 · 429 안내 = 재시도 버튼이면 인라인.

**컴프 상태(COMP-PENDING):** 토스트·시트·다이얼로그 3종은 컴프에 시안 부재 → 컴프 어휘(radius·파스텔·마스코트 톤) 추론으로 1차 구현(`data-comp-pending="feedback-*"`), §D 요청 회신 시 정식화.

---

## 부록. 디자인 참고 대상 (Reference Apps)

운세앱은 참고하지 않는다. 대신 다음의 감성을 참고한다:

- **Forest** — 집중/습관, 차분한 색감
- **Finch** — 따뜻하고 귀여운 캐릭터·응원 인터랙션
- **Gentler Streak** — 부드러운 데이터 시각화, 비강압적 톤
- **MochiMochi** — 미니멀·둥근 UI

**컨셉 한 줄:** MUJI × Apple × Finch — 60% 미니멀 여백, 30% 따뜻한 감성, 10% 은은한 동양(달·별·구름·계절감). 한국에선 "세련된 신(新)운세 경험", 베트남에선 "복잡·광고 중심 레거시와의 차별화".
