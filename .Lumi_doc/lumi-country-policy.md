# LUMI — Country Policy (국가별 정책 1페이지)

> 작성: 2026-07-06 · 지위: **국가별 결정 SSOT(요약)** — 각 문서에 흩어진 국가 결정을 한 장으로 통합. 세부 근거는 원 문서 참조.
> 근거: [lumi-brand-bible.md](lumi-brand-bible.md) §4 · [lumi-architecture-v4.md](lumi-architecture-v4.md) §4~4.5 · [lumi-workorder-v2.md](lumi-workorder-v2.md) · [lumi-workorder-v3.md](lumi-workorder-v3.md) · [lumi-workorder-v4.md](lumi-workorder-v4.md) O1 · [../CLAUDE.md](../CLAUDE.md)
> 실행 지위: 문서(코드 미변경). **B8(베트남) 착수 시 첫 입력 문서.** 가드레일: **KO/VI만 빌드** — JP/TW/TH는 행만 예약(§7).

---

## 0. 원칙 (막힐 때 이 문서를 본다)

1. **엔진은 국가 무관.** 국가 분기는 콘텐츠·플래그·로케일 레이어에서만. 화면 코드에 `country === 'VN'` 직접 분기 **금지**(§6·불변 #1·v4 O1).
2. **KR = QA·안정화 시장, VN = 첫 성장 시장.** 개발은 완성도(MLP), 대규모 유입은 VN에서(architecture §3).
3. **띠·달력·민감속성은 반드시 현지화.** "순수 한국식 강요"가 아니라 **공유 엔진 + 용어/문화 현지화**(architecture §4 ③④).

---

## 1. 국가별 운세 배합 (brand-bible §4)

| | **KR (한국)** | **VN (베트남)** |
|---|---|---|
| **관계 프레임** | **강하게** (케미·시그널·타이밍 전면) | **강하게** |
| **운세 풍미** | **은은하게** (각주=오행·띠·사주 정통 어휘, 표면은 신호 어휘) | **강하게** — tử vi(사주)·thần số học(수비학)·lịch âm(음력)은 **후크다. 지우지 않는다** |
| **문화 톤 2층** (architecture §4.5) | — | **무료·바이럴 = 한류 풍미 적극**("한국식 케미/궁합") · **유료·진지 = 현지 정통성**(xem tuổi hợp·tử vi·고양이띠·현지 용어). *한국 브랜드가 설치를 가져오고, 현지 정통성이 결제를 만든다.* |

- 어휘 3층(유입/제목/각주)은 brand-bible §4 공통. **국가 배합은 각주(운세)의 세기만 다르다** — KR 은은, VN 강함.

## 2. 법 게이트 (규제)

| 항목 | KR | VN | 근거 |
|---|---|---|---|
| **연령 게이트** | 13세+ | **16세+** | VN Decree 342/356. `locale/{country}/config.json minAge`(kr 13 / vn 16) |
| **강제 로그인** | 익명·무로그인 | **강제 로그인 금지** (PDPL) | VN PDPL — `regFlags.forceLoginBanned`(vn true) |
| **데이터 최소화** | 기본 | **강화** | `regFlags.dataMinimization`(vn true) · 제3자(저장된 사람) 데이터 최소·결과 비공개 기본 |
| **공통(KR·VN)** | 익명·무로그인·방 TTL 정리·매운맛 카드 친한친구 한정·민감속성(성별 등) 로컬 전용·엔진/서버 미유입 | ← 좌동 | CLAUDE.md 법적/정책 |

## 3. 결제 (수익화 = 유료 관계 리포트)

| | KR | VN |
|---|---|---|
| **PG** | Cafe24 PG | VND 가격/PG **(B8 결정)** |
| **통화·가격** | **KRW 4,900** (`REPORT_PRICE_KRW`, `report.php` 서버 authoritative SSOT) | **VND 가격 미정 (B8)** — 현지 구매력 반영, 서버 SSOT 동일 패턴 |
| **노출 플래그** | `premiumEnabled=true` | 초기 **`premiumEnabled=false`**(리포트 CTA·티저 잠금 미노출) → 정통성 신뢰 확보 후 on (v4 O1) |

- 가격은 클라 상수 금지 — 서버(`report.php`) 정본. 국가 가격은 config 서빙(v4 O1 Remote Config 통합)으로.

## 4. 공유 채널 (바이럴)

| | KR | VN |
|---|---|---|
| **주 채널** | **카카오 공유**(JS SDK·**로그인 불필요**·카카오톡 미설치 폴백) — B7 공유 퍼널 후보(v3 발견 사항 승격) | **Zalo**(인앱 브라우저 전제) |
| **공통** | 9:16 결과 카드·좌석맵·소환·재소집·방 QR 5종 공유 표면(lumi-share-system, O8). OG/트위터 카드·favicon = W9 | |

- 카카오 친구목록·연락처 API = **네이티브 단계 보류**(로그인+검수 필요, 익명 원칙 충돌 — v3 원칙 2-b). 카카오 **공유**만 별개(로그인 불필요).

## 5. 금기 · 현지화 (틀리면 즉시 신뢰 붕괴)

| 항목 | KR | VN | 비고 |
|---|---|---|---|
| **띠(zodiac)** | 토끼(3) · 소 | **고양이 Mèo(3)** · **물소 buffalo** | `locale/{country}/zodiac.json`. Mèo띠 유저에게 "토끼띠"라 하면 즉시 신뢰 붕괴(architecture §4 ⚠️) |
| **달력** | 양력 기본(`calendarDefault: solar`) | **음력 lịch âm 필수**(`calendarDefault: lunar`) — `calendar/{country}` 변환·길흉일 모듈 | ASO 후크가 음력이므로 기능 구현이 전제(brand-bible §4) |
| **타임존** | Asia/Seoul | Asia/Ho_Chi_Minh | `config.json timezone` |
| **민감속성** | 성별 등 로컬 전용·옵트아웃 | 동일 + PDPL 데이터 최소화 강화 | 엔진·서버·GA4 미유입 |

## 6. 플래그 매핑 (직접 country 분기 금지 — v4 O1)

**원칙:** 화면·기능 코드의 모든 국가 분기는 `locale/{country}/config.json` + `web/flags.js` 리더 경유. `country === 'VN'` 직접 분기 금지.

**현행 config.json 필드** (`locale/kr/`·`locale/vn/`):

| 필드 | kr | vn | 의미 |
|---|---|---|---|
| `timezone` | Asia/Seoul | Asia/Ho_Chi_Minh | §5 |
| `calendarDefault` | solar | lunar | §5 |
| `minAge` | 13 | 16 | §2 |
| `regFlags.forceLoginBanned` | false | true | §2 PDPL |
| `regFlags.skip5s` | false | true | 가입 마찰 최소 |
| `regFlags.dataMinimization` | false | true | §2 |

**O1에서 신설 예정 `features` 블록** (지금 실제로 갈리는 것만 — 선제 플래그 남발 금지):

| 플래그 | kr | vn | 매핑 대상 |
|---|---|---|---|
| `premiumEnabled` | true | false→후 on | §3 리포트 CTA·티저 잠금 노출 |
| `lunarCalendar` | false | true | §5 음력 UI — ★뜻을 좁혔다(판정 `0360` §9 Q-1): **「나」 생일 칸에서 처음 골라져 있는 칸**이 음력인가뿐이다. 음력 칸이 **보이는** 조건은 그 나라 음력 표(`locale/<c>/lunarTable.js`)가 있느냐다 — VN 은 표가 없어 true 여도 칸 없음 · 양력(효과 0 · `web/lunarCalendar.test.js` C7) |
| `installPrompt` | (PWA) | Zalo 인앱 전제 재결정 | §4 |
| `spicyDefault` | — | — | 매운맛 카드 기본값 |

> ⚠️ **디렉터리 이원화 주의:** config·zodiac은 `locale/{country}`(kr/vn), nameMap·particles는 `locale/{language}`(ko/vi). country(규제·달력·분석) ≠ language(콘텐츠 로케일) — 라우팅 축이 다르다(architecture §1.1). B8에서 혼동 금지.

## 7. 예약(빌드 금지) — 가드레일 KO/VI만

KO↔VI는 공통 기반(오행 Ngũ Hành·간지 Can-Chi·60갑자·음력)이라 결정론 엔진이 그대로 전이. 아래는 **체계 자체가 달라 "엔진 그대로, 문장만 교체"가 성립 안 함** → 북극성/seam만, **빌드 금지**(architecture §4 ③).

| 국가 | 상태 | 비고(예약 사유) |
|---|---|---|
| JP (일본) | 예약(행만) | 별도 검증 필요 — 엔진 일반화 가정 재검증 대상 |
| TW (대만) | 예약(행만) | 〃 |
| TH (태국) | 예약(행만) | 인도계 점성 — 체계 상이, 엔진 무손실 전이 불성립 |

> (참고) 인니(Primbon/자바 점성)도 동급 — 빌드 금지 대상. 확장 전 현지인 5~10명 검증 게이트(architecture §4 ④) 필수.

---

## 부록: B8(베트남) 착수 체크 (이 문서 → 실행 진입점)

1. 현지인 5~10명 검증 인터뷰(architecture §4 ④) 통과 — 무비용, 건너뛰지 말 것.
2. `content/vi/*` 실번역(현행 다수 [VI-TODO] 스텁 해소) + `calendar/vn`·`theme/vn` 추가.
3. `locale/vn/config.json features` 블록 확정(§6) — `premiumEnabled` on 타이밍 결정.
4. VND 가격·PG(§3) · Zalo 공유(§4) 배선.
5. 엔진 **0 수정** 확인(불변 #1) — 국가 추가 = 콘텐츠 교체 수준(architecture §5 ROI).
