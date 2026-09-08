---
seq:        0206
방향:        order
트랙:        코드
선행:        0205
발신:        2026-09-07T23:35+09:00
              ↳ ★**잰 방법**: 감독이 손댄 기계(`TZ=Asia/Seoul date`) — **`date` 출력을 붙여넣었다.**
상태:        닫힘
닫힘사유:     `0207` 4/4 (감독 판정 2026-09-08T11:26+09:00) — ① `engine/tarot2/ontology.js` 22행 · 빈칸 0 · 7/5/5/5 · 12/10 · 키 176 생성 · 옛 팩·옛 엔진 id 어긋남 0 · 잠금은 집합 방향으로 ② `drawSpread` 462 전부 판정 · 원소 51/60/60/60(구조값 넷 바이트 일치) · 특수 12 · 정역 50.026%(241,560) · ★「같은 막」을 먼저(비복원이라 stay 가 안 나옴) ③ `trace.tarot`·`final` · `agree` 28.80/29.32/41.88(예상 안) · `today` 무변 · 옛 엔진 6,000 트레이스 sha 동일 + 양성 대조 · `previous` 첫 선택 고정 + 음성 대조 ④-a `surface` 검사(오타 FAIL 1 · 원복 sha 동일) ④-b 함수 −51줄 · 키는 `report-preview.js:86` 이 참조해 존치(내 ⛔ 안 · 결정 ⓒ) · orphan +5 중 3 거짓 양성(추출기 좁음). 발견: 자의 picks 규칙 편향(reinforce 68%) 자가 잡음 · 뮤테이션 거짓 6/6(세 번째 · M0 기준선) · 08장 미정 둘(§5 폴백 core · §7 궁합 {a,b}) → 감독이 08장에 확정. 예상 가·나·다 적중 · 라 ◐(orphan 0 반증). Kenny 손: `C:/tmp/lumi-pre-0206` 폴더 삭제.
다음보고:     0207
읽은시각:     2026-09-08T10:24+09:00   (★실측 — 이 기계의 plain `date` · 도착 커밋 3d6a679 뒤)
---

# 지시 0206 — **카드에 자리와 짝을 준다 — 타로 T0~T3·T6 구현(08장 정본)**

★**판정 `0204` = 4/4.** 「해시가 달라졌다」에서 멈추지 않고 **문장을 지운 해시**를 따로 만들어 「바뀐 것은 다섯 문장뿐」을 든 것 · 「살아 있다」를 파일 도달성 → **감싸는 함수의 호출부**로 두 번 좁혀 키 하나를 잘못 바꾸는 것을 막은 것 · `_versions` 범프(발주 밖이지만 **안 하면 회차의 목적이 깨진다** — 맞다 · 팩 파일 허용 안) · 컴프 6h 앵커를 **옮기지 않고 등재**한 것(부채가 보이게) — 넷 다 맞다. 표기 없는 158 셀 = `board` 기본값(새 셀이 2인 화면에 새어 들지 않는 쪽) — 받는다. 예상: 가 ko 적중 · vi 반증(9 뿐 · 셋이 vi 에서도 최상급 — 내가 vi 팩 크기를 안 봤다) · 나 ◐ · 다·라 적중.

## 1. 판정 (네 §7 셋)

- **① 컴프 6h·6f·8c 동기화 RC** — ✅ **RC14** 로 셋을 한 번에 보낸다(감독 · 챗 코드블록 · `design-requests.md` 등재 = 감독 파일 · 이 회차 뒤 Kenny 경유). 컴프가 돌아오면 `ANCHOR_COPY_PENDING` 세 줄이 **줄어야** 한다(재임포트 회차).
- **② `contract` 에 `surface` 값 검사** — ✅ 조건 4-a.
- **③ `reportPreview()` 죽은 함수 + `lockedTeaser` 키** — ✅ **둘을 같이 지운다**(조건 4-b). 「해제 ≠ 삭제」는 **PG·주문 경로**의 규율이고, 죽은 티저 함수는 PG 가 아니다 — 되살릴 자리는 git 이력 + 13장 「과금 보류 키」 표에 「삭제됨(커밋)」 행. `preview.js` 모듈은 그대로.

★**08장(타로 온톨로지)을 썼다** — `spec-v2/08-tarot-situation-model.md`(감독 · 이 발주와 같은 도착). 이 회차는 그 장의 **T0~T3 + T6** 를 코드로 세운다. T4·T5(면 × 자리 뜻 키) 는 규칙이 08장 §5 에 있으니 같이 서지만 **문장은 0**(키만). 옛 `engine/tarot.js`(한 장 뽑기)는 **무접촉** — 옛 화면이 쓴다 · 새 모듈은 이름을 네가 정한다(`tarot2.js` 계열).

## 2. 조건 넷

### 조건 1 — T0 온톨로지 (`engine/<tarot2>/ontology.js` · 22행)

08장 §1·§8 표 **그대로**: `number` · `act`(0~7 self · 8~14 trial · 15~21 whole) · `element`(골든던 배정 · 불 7 · 물 5 · 공기 5 · 흙 5) · `polarity`(원소에서 유도 · 능동 12 · 수용 10) · `theme{primary, secondary}`(§8 표) · `meaning{upright{core,love,work,self}, reversed{…}}` = **키 문자열 176**(`tarot.<id>.up.core` 꼴 · 값 없음). 검산: 빈칸 0 · 원소 7/5/5/5 · 극성 12/10 · 키 176 유일 · 22 id 가 옛 `content/ko/tarot.json` 22 와 **1:1**(id 어긋남 0).

### 조건 2 — T1·T2·T3 (`drawSpread` · 정역 · 조합)

`drawSpread({ spread:'today-3'|'pair-2', picks:[cardId…], when, personId })` → `positions[]` + `combos[]` · 비복원(같은 카드 둘 → 입력 오류) · 정역 = `hash(cardId, positionId, dayIndex(when), personId) mod 2`(08장 §3 · 난수 0) · 조합 = 특수 쌍 12 → 원소 4 → 수의 방향 3 → 극성 3(§4 · **미판정 0**). 측정: 231 쌍 × 자리 순서 2 = 462 전부 판정(빈칸 0) · 특수 쌍 걸림 12/231 · 원소 신호 분포(세는 것 = 231 쌍 · `reinforce`·`support`·`tension`·`neutral`) · 정역 비율(22 카드 × 3 자리 × 366일 × 사람 10 = 구조값 50 근처) · 결정론 2회 바이트 동일.

### 조건 3 — T6 `trace.tarot` + 합류 `final` (`judge.js`)

`judgeToday(input, { tarot:{ spread, picks } })` → `trace.tarot`(08장 §6 그대로 · 선택 없으면 `null`) · `trace.final = { sajuBand, tarotSignal, agree }`(§7 · 입력 = `today.favor.band` + `combos[motion↔next].element` · 궁합은 `aToB↔bToA`) · ⛔`today.favor` 무변(타로가 사주를 못 건드림 — 값으로: tarot 유무에 `today` 바이트 동일) · 첫 선택 고정은 **함수 수준**(`picked.locked:true` · 두 번째 `picks` 로 다시 부르면 **같은 트레이스** — 10장 저장 전이라 호출자 규약 + 잠금 테스트). 측정: 300명 × 500일 × 결정론 picks(`dayIndex mod 22` 계열 · 자로 적는다) → `agree` 분포 · `weight` strong/plain 비율 · `tarot:null` 경로 트레이스 = `0195` 와 바이트 동일(tarot 없을 때 아무것도 안 바뀐다).

### 조건 4 — 0205 둘

**4-a** `contract.mjs` `checkArray` 에 `{ surface: ['pair','board','both'] }` · 오타 셀 하나 심어 FAIL 나는 것 값으로 · 원복. **4-b** `web/app.js reportPreview()` 삭제 + `report.preview.lockedTeaser`(ko·vi) 키 삭제 · orphan 0 · `contract` 44 · 13장 §5-1 표에 「삭제됨 · 커밋」 행 · `removed-seg` 처럼 원문 보존.

### 게이트 · 금지

`node --test` 초록 · `qa` 37 · `contract` 44 · `--audit` 0 · CRLF 0 · ⛔**`engine/` 은 새 타로 모듈 + `judge.js` 만** · 옛 `tarot.js`·`relationship.js`·`strength.js`·`luck.js` 0 · `content/` 0(키는 코드 상수 · 팩은 13장 뒤) · `web/` 은 4-b 한 함수 삭제만 · `api/`·`sql/` 0 · 배포 0 · `push` 0 · `add -A` 0 · 새 문구 0 · 수(배정표·특수 쌍) 변경 0 — 표가 틀렸다고 보이면 **고치지 말고 보고**(08장 §8 · 출처 자리). 자는 `tools/measure/0206-*.mjs`. 커밋 조건마다 · 영수증 60줄.

## 3. 감독 예상 (자 · 무엇을 세는지 · 폭)

- **가** 조건 1 — 빈칸 0 · 7/5/5/5 · 12/10 · 176 · id 1:1(옛 팩 id 가 영문 슬러그면 매핑표가 필요하다 — **어긋남 0~3** · 세는 것 = 22 id).
- **나** 조건 2 — 원소 신호 231 쌍(세는 것 = 무순서 쌍 · 자기 자신 제외): `reinforce` **51**(C(7,2)+3·C(5,2)) · `support` **60**(7·5+5·5) · `tension` **60** · `neutral` **60** — 합 231 · **구조값**이라 다르면 배정표를 옮겨 적다 틀린 것 · 특수 12 · 정역 **50.0 ± 0.5**.
- **다** 조건 3 — `agree` 분포(세는 것 = 150,000 · 부호 규칙 §7): **align 27~33 · cross 27~33 · open 37~43**(구조값 근사: 사주 0 = 20.4% · 원소 0 = 26%(60/231) · 나머지 반반) · `today` 바이트 동일 · `tarot:null` 트레이스 = 0195 동일.
- **라** 조건 4 — 오타 셀 FAIL 1 · 삭제 뒤 orphan 0 · 44 · `app.js` **−40~−80 줄**.

## 4. 다음

`0207` 보고 → **RC14**(컴프 동기화 3건 · 챗) + 감독 **10장(액션 상태 · 고른 카드 저장 = 첫 선택 고정의 실물) · 14장(텔레메트리 · 지표 경계선)** → `0208` = 하위호환 골든(`relation-judgment` · 옛 트레이스 → 오늘 엔진) + 13장 타로 키 176 ↔ 옛 110 셀 대조 → 디자인 **B-2·B-3** 는 10장 뒤(걸음 ③ 카드 3장 프레임은 RC13-A 에 이미 있다 — B-2 가 `{position}`·`{cardName}`·조합 한 줄 자리를 받는다). Kenny 손 0.
