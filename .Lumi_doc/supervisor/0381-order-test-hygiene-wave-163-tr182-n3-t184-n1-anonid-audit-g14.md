---
seq:        0381
방향:        order
트랙:        코드
선행:        0380
발신:        2026-10-31T01:20+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-31T01:20+0900`(총괄 `ORDERS.md` §23 · 야간 자율 절 · §22 · 판정서 0380 전문 · 0379 머리 · §5-1 · §7 · README §8-b 11 · 12 · 13 · 15 · 17 · 18 · 19 · 21 · §11-e · OPEN-1 (163)(182)(184) 블록 · STATE 머리 · `git grep -n -e '.catch(() => {})' -e 'catch {}' -- '*.test.*'`(6 줄) · `web/selfBirthField.test.js:108-140 · :185-205 · :350-402` · `web/v1InputFontSize.test.js:120-134 · :205-260` · `web/v2BirthNote.test.js:612-680 · :690-820` · `web/anonId.test.js` 전문 · `web/policyClaims.test.js:90-120` · `web/deleteSync.test.js:105-125` · `git grep -l anonId -- '*.test.*' | wc -l` = 52 · `git grep -n getAnonId -- '*.test.*'` · `git grep -ln getAnonId -- web/*.js ':!*.test.*'`(셋) · `_workspace/0379/G13/meta.txt` 전문 · `run.sh:63-64` · `tools/workspace-prune.mjs:1-36` · `deny-guard.mjs` `DENY_PATHS`(시험 파일 0) · `ls _workspace/0380/OA` 를 읽은 뒤 · 이 파일 쓰기 직전). HEAD `f46cc2c` · `HEAD^{tree}` `7e426d27…` · 작업 트리 깨끗(0 줄) · 감독 셸 git 은 읽기만
상태:        닫힘
닫힘사유:     판정 0382(2026-10-31) — 커밋 `31260b7` [test] H1 · `a27a5db` [test] H2 · qa VERIFIED(블로킹 0 · hash 4/4) · `a27a5db^{tree}` `7e966a0f` = G14 임시 인덱스 트리 · G14 두 판 3118/3118 · ⛔52 줄 두 판 「실패 단계 {}」 · (163) 은 열린 채(`:220` = 불요 삼킴 · 다음 코드 웨이브 곁가지) · (185) 새 관찰
다음보고:     0382
읽은시각:     2026-10-31T01:25+0900 (메인 PM 이 감독 보고를 받은 뒤 · 셸 date · 도착 커밋 다음 커밋에서 채움)
---

# 판정 0381 — **시험 위생 웨이브 발주**(총괄 §23 승인분 · 야간 자율) · (163) 남은 4 자리 = **셋 고침 + 하나 근거 유지** · TR182 qa N3 = 이름 `t170-control-predicate-miss` · T184 qa N1 = 상설 원복 시험 **AN6** · getAnonId 감사 = **범위를 셋 + 한 홉으로 좁혀 읽기** · 순서 = 구현 → qa(Opus) → WS → G14(혼자 · 시작 마감 07:20) → 커밋 · 시험 파일만 · 제품 코드 0 · push 0 · 배포 0 · 서버 0 · 실DB 0

> 트리거 = 총괄 회신(§23 · 0380 §5 의 안 C 를 총괄이 OA 와 **병행**으로 승인). 보고 파일 0381 은 없다 — 이 번호는 **발주**로 쓰인다.
> ★**번호 처리(감독 발급)**: 0380 §5-2 E 행이 「0381 = OA 수령」 이라 적었으나, 이 발주가 먼저 번호를 쓴다. ⇒ **OA 수령 = 0382**(OA 가 끝나면 메인이 감독을 부른다 · 이 웨이브와 독립) · **이 웨이브 종료 = 그다음 번호**(0382 가 이미 OA 로 쓰였으면 0383 · OA 와 이 웨이브가 같은 때 끝나면 한 번호로 합쳐도 된다). 0380 파일은 손대지 않는다(이 머리가 그 E 행을 대신 말한다).
> ★**OA 와의 관계**: OA(Sonnet · 0380 §5-2 · `_workspace/0380/OA/` 에만 씀)는 이 웨이브와 쓰는 파일이 겹치지 않는다. 다만 **0382 감독 회차의 [doc] 커밋(OPEN-1 쓰기)은 G14 창 밖**이어야 한다(§8-b 17 — G 시작 · 끝 `git status` 에 감독 파일 0).

## 0. 한 줄

밤에 할 코드 일은 바닥났다고 0380 이 적었고, 총괄은 그 남은 부스러기를 OA 옆에서 한 판으로 치우라고 했다. 넷 다 같은 꼴이다 — **시험이 실패를 삼키거나, 원복을 안 잠그거나, 무작위에 바늘을 댄다.** 고치는 법도 하나로 쓴다: 삼킨 결과를 **이름 붙은 값**으로 꺼내고, 그 값이 「안 기다렸다」 를 말하게 한다. 그리고 「52 파일 감사」 는 글자 분모였으니 실제 범위(부르는 셋 + 한 홉)로 좁혀 읽는다.

## 1. 예상(먼저 적음 · 증거 전) — 0382/0383 이 이 칸과 대조한다

★적은 시점: 위 머리 줄의 파일을 읽은 뒤 · 어떤 구현 · 실행 결과도 없을 때(이 웨이브는 아직 0 줄).

| # | 예상(구조 한 줄) | 그 수를 만들 구조 |
|---|---|---|
| Y1 | H1 의 세 HEAD 뮤턴트(m133 · m196 · m227)는 **HEAD 에서 셋 다 초록**(=눈먼 자리 실증) · 고친 판에서 셋 다 이름으로 빨강 | 세 자리 모두 기다림의 술어 · 셀렉터만 망가뜨리면 뒤의 `evaluate` 가 같은 값을 다시 읽어 단언이 통과한다(기다림 결과를 아무도 안 쓴다) |
| Y2 | `:220` 의 `catch {}` 는 **삼킴이 아니라 필요**하다 — 탐침 p220(try 걷기)에서 about:blank 등 불투명 원점 `localStorage` 가 `SecurityError` 를 던져 시나리오가 깨진다(빨강 또는 pageerror) | `addInitScript` 는 문서마다(빈 프레임 포함) 돈다 · 시험 쪽 단언 삼킴이 아니라 페이지 안 초기화 |
| Y3 | ⓙ 순수 몸에 새 단언 두 줄을 HEAD `joinCountMisses` 에 대면 **빨강**(HEAD 는 `joinsControl === 1` 이면 아무 이름도 안 낸다) | `:619` `if (raw.joinsControl !== 1)` 안에서만 `controlFail` 을 본다 |
| Y4 | m-pred(응답 술어 항상 거짓) = HEAD 에서 **exit 0 초록** · 진단 줄 `대조 실패 단계 {"request":24}` · 약 6 분(15 s × 24) · 고친 판 = `t170-control-predicate-miss` 24/24 빨강 | 0380 덧 2 · qa N3 그대로 |
| Y5 | AN6 은 m-nofinally · m-nodelete 둘 다 빨강 · 현행 5/5 → 6/6 | `crypto.randomUUID` 는 `Crypto.prototype` 의 것이라 own 서술자가 없다 → 원복 = `delete` 갈래 · 그 갈래를 지우면 own 스텁이 남는다 |
| Y6 | AU 감사 결함 **0** — 무작위 값에 대는 단언은 `web/policyClaims.test.js:101` `notEqual` 하나(충돌 ≈ 2⁻¹²² · 결함 아님) · `deleteSync` DS4 는 **같음** 단언이라 무작위와 무관 · 한 홉 간접 호출 시험은 대부분 `lumi:anonId` 를 상수로 심는다 | 0380 Y4 의 내 `git grep` 결과 |
| Y7 | 시험 수 3117 → **3118**(AN6 선언 +1 · H1 · N3 은 기존 시험 안 단언 · 수 불변) | 위 |
| Y8 | G14 두 판 초록 ≈ 80~90% | 새로 빨개질 수 있는 면 = predicate-miss(응답이 page 기본 15 s 를 넘는 판) — G12 · G13 네 판 `실패 단계 {}` = 관측 0 · H1 의 새 단언 = 기다림 상한 그대로라 판당 변화 거의 0 |

## 2. 판단 — 네 갈래의 처분

### 2-1. (163) 남은 4 자리 — 감독이 연 줄로 처분을 정한다

| 자리 | 꼴 | 뒤의 단언이 「안 기다림」 을 잡나 | 처분 |
|---|---|---|---|
| `web/selfBirthField.test.js:133` | `waitForFunction(lumi:selfBirth …).catch(() => {})` · `startAndLand` 안 · 양성 걸음 셋(`:159 · :175 · :191`)만 부른다(오류 갈래 `afterStart` 는 `state()` · `:221` 이라 무관) | 반쪽 — 저장이 늦으면 `stored.birth` 값 단언(`:305` 등)이 값으로 운다. 그러나 **기다림 자체가 망가져도**(술어 오타) 초록 | **고침** — `:138` `landed` 와 같은 꼴 `.then(() => true, () => false)` → 반환에 `saved` · 양성 단언 자리에 `assert.equal(x.land.saved, true, '★(163) … 저장 기다림이 안 풀렸다')` |
| `web/selfBirthField.test.js:196` | `.v2-step__pillars` `waitFor(visible).catch(() => {})` → 뒤 `evaluate` 가 `querySelector` 로 다시 읽음 | 반쪽 — 행이 **없으면** R9 `assert.ok(a, '만세력 걸음이 안 섰다')`(`:395`)가 운다 · 행이 **있는데 안 보이면** 초록 | **고침** — 같은 꼴 → `almanac` 옆에 `pillarsShown` · R9 에 `assert.equal(…, true, '★(163) 만세력 행이 안 보였다')` |
| `web/v1InputFontSize.test.js:227` | `waitForSelector('h1, h2, form, input').catch(() => {})` | 간접 — I5 절대수(`EXPECT_FIELDS`) · I0 의 몇 자리만 · 시나리오별 「섰다」 는 없음 | **고침** — 같은 꼴 → `out.push` 에 `rendered` · I0 에 `for (const r of R) assert.equal(r.rendered, true, \`★(163) ${r.id} 첫 머리가 안 섰다\`)` |
| `web/v1InputFontSize.test.js:220` | `addInitScript` **페이지 안** `try { localStorage… } catch {}` | 해당 없음 — 시험 쪽 로케이터 삼킴이 아니다 | **유지 · 손 0** · 근거 = 탐침 p220(§1 Y2 대조) · 0382/0383 이 그 원출력으로 (163) 꼬리에서 뺀다 |

- ⛔ 셋 모두 **상한 · 고정 대기 · 재시도 · 새 상수 0**(TR182 와 같은 조건 · 총괄 §22). 기다림의 상한 숫자(`5000` · `10000` · `8000`)는 글자 그대로.
- 이로써 (163) 은 「전수 꼴 6 = 주석 1 · 거부 경고 막이 1 · 고침 3 · 근거 유지 1」 로 끝난다. 닫는 칸은 §4.

### 2-2. TR182 qa N3 — 술어 선택성을 이름으로

- `joinCountMisses`(`web/v2BirthNote.test.js:616-627`)의 갈래를 **`controlFail` 이 있으면 셈과 무관하게 이름** 으로 바꾼다:
  `cf.step === 'request'` ∧ `joinsControl === 1` → **`t170-control-predicate-miss`**(새 · 괄호 = `셈 1 · ${err} ${ms}ms`) · `cf.step === 'request'` ∧ 셈 ≠ 1 → `t170-join-control-absent`(그대로) · `cf` 의 다른 단계 → `t170-control-step:<단계>`(**셈이 1 이어도** · 그대로의 글자) · `cf` 없음 → 지금 갈래(`count-race` · 옛 이름) 그대로.
- ⓙ(`:661-680`)에 단언 둘: `nm({ joinsInvalid: 0, joinsControl: 1, controlFail: cf('request') })` → `['t170-control-predicate-miss']` · `cf('click')` 셈 1 → `['t170-control-step:click']`. 기존 ⓙ 단언은 **한 줄도 안 바뀐다**(전부 셈 0 · 또는 cf 없음).
- 주석 한 줄: 「셈 1 인데 응답 사건을 못 봄 = 응답 술어가 대조를 못 알아봄(또는 응답이 상한을 넘김) — 0380 덧 2」.
- ★대가(적어 둔다): 응답이 page 기본 상한(15 s)을 넘었는데 push 는 된 판은 **지금까지 초록, 이제 빨강**이다. 관측 = G12 · G13 네 판 `실패 단계 {}` → 0. 빨개지면 그 판은 「이름이 생긴 관측」 이지 회귀가 아니다 — 재실행 말고 감독.

### 2-3. T184 qa N1 — 원복 상설 시험 AN6

- `web/anonId.test.js` 맨 끝에 **AN6**: ⓐ 파일 머리(시험 정의 전 · 모듈 import 뒤)에서 `crypto.randomUUID` · `Date.now` · `Math.random` 의 **own 서술자와 보이는 값(함수 참조)** 을 떠 둔다 → AN6 에서 지금 값과 같음(AN4 · AN5 가 남긴 누수를 본다 · 파일 끝 자리라 앞 시험 모두 뒤) ⓑ `withStubs` 에 셋을 스텁하고 **던지는 fn** 을 넣어 `assert.throws` → 던진 뒤에도 셋이 ⓐ 값과 같음(finally 갈래) ⓒ 같은 키를 두 번 스텁하는 판(`reverse` 순서 · 첫 서술자로 돌아와야)도 한 줄.
- ⛔`web/identity.js` 손 0 · `withStubs` 몸 손 0(시험만 더한다 · 몸을 고칠 이유가 생기면 멈춤).
- 시험 수 5 → 6(선언).

### 2-4. getAnonId 감사(AU) — 범위를 좁혀 **읽기만**

- 「52」 는 `anonId` **글자** 분모다(0380 Y4 · 내가 다시 잼: `git grep -l anonId -- '*.test.*' | wc -l` = 52). 실제 위험 = **무작위로 생기는 id 에 단언이 기대는 자리**. 그 자리는 두 곳에서만 생긴다:
  ① **직접 부름** — `getAnonId(` 를 부르는 시험 셋: `web/anonId.test.js`(T184 로 이미 정리 · 대조군) · `web/deleteSync.test.js` · `web/policyClaims.test.js`
  ② **한 홉 간접** — 시험 아닌 모듈 중 `getAnonId` 를 부르는 것 셋(`web/identity.js` · `web/savedPeople.js` · `web/app.js`) **과 그 셋을 import 하는 시험 아닌 모듈**(한 홉) → 그것들을 import 하는 시험 파일. 각 파일에서: `lumi:anonId` 를 상수로 심나 / `randomUUID` 를 스텁하나 / 둘 다 아니면 **id 파생 값**(주인 id · 사람 id · 시드 · 점수 · 스냅숏)에 `includes` · `match` · `notEqual` · 고정 글자 비교를 대는 단언이 있나.
- 결함 기준(셋 다): 단언의 참거짓이 무작위 값에 달림 ∧ 판당 실패 확률 ≥ 1e-9(계산 한 줄) ∧ 실패 문장에 그 값이 안 찍힘(찍히면 정도만 기록).
- 산출 = `_workspace/0381/AU/inventory.txt`(머리에 쓴 명령 · 정규식 · 절대수: ② 의 모듈 수 · 시험 파일 수 · 심음/스텁/둘 다 아님/결함 개수) + `cmds.txt`(명령과 출력 전문). ⚠️「한 홉」 밖(두 홉 이상) · 런타임 조립 import · 브라우저 시험의 페이지 안 `getAnonId` 는 **안 본다** — 그 줄을 inventory 머리에.
- 결함 ≥ 1 이면 행 **AUF**(같은 고정 스텁 꼴 · 그 시험 파일만) — 단 파일 ≥ 3 · 제품 경로 손 필요 · 고정 스텁으로 안 풀림 중 하나면 **멈춤 → 감독**.

## 3. 행 — 메인이 그대로 위임한다

★**모든 위임 글 머리에 넣는 줄 셋**: ⓐ README §8-b 12(정션은 `cmd /c rmdir` · 먼저 `fsutil reparsepoint query`) ⓑ ★**「생성기 · 요약기 · 걷기 도구 · preload 는 `_workspace/0381/<행>/scripts/` 에 남긴다(K-020 쓰기 자리 안 · `C:\tmp` 사본만 지운다)」**(0380 §2 관찰 · qa 만이 아니라 구현 행도) ⓒ 야간 자율 · 메모리 여유 3 GB 미만이면 브라우저 시험 시작 0 · 한 번에 하나로.

| 행 | 무엇 · 쓰는 파일 | 구현 모델 · 자리 | 울릴 것 먼저(이 회차 원출력) | 수락 뮤턴트(빨강이어야 받음 · `C:\tmp` 사본) · 탐침(결과만) | 받는 기준 | 멈춤 칸(→ 감독) |
|---|---|---|---|---|---|---|
| 0 | [doc] 0381 도착 커밋 — 이 파일(★`읽은시각` 빈 채) · OPEN-1 (163) 보탬 · (182)(184) 곁가지 줄 · STATE → **바로 다음 [doc] 커밋**에서 `읽은시각` 채움 · 총괄 `REPORT.md` 맨 위(§5-2 · 머리 시각 = 셸 `date`) | 메인 Sonnet | — | — | report-check · `0224-guard` · `0228-guard` exit 0 · 두 커밋 뒤 감독 파일 status 0 | 셋 중 빨강 |
| H1 | (163) §2-1 — `web/selfBirthField.test.js` · `web/v1InputFontSize.test.js` **둘만** | **Sonnet** · 저장소 안 | HEAD 사본에서 m133 · m196 · m227 를 각각 돌려 **초록**(=눈멂) 원출력 → 고친 판 같은 뮤턴트 **빨강** | m133 = `:133` 술어 키만 `lumi:selfBirthX` · m196 = `:196` 셀렉터만 `.v2-step__pillarsX` · m227 = `:227` 셀렉터만 `h9.none-0381` → 고친 판 셋 다 **`★(163)` 이름으로** 빨강 · 탐침 p220 = `:220` try 걷기(HEAD · 고친 판 둘 다 · 결과만) | 두 파일 단독 3 판 초록 · 시험 수 7 · 7 불변 · diffcheck(HEAD ↔ 새): `timeout: N` · `waitForTimeout(` · `setDefaultTimeout` 개수 같음 · retry 0 ↔ 0 · `.catch(() => {})` 3 → 0(두 파일) | 고친 판에서 뮤턴트가 초록 · 상한/대기 손이 필요해짐 · 단독 판 빨강 |
| H2 | §2-2 + §2-3 — `web/v2BirthNote.test.js` · `web/anonId.test.js` **둘만** | **Sonnet** · `C:\tmp\lumi-0381-H2` worktree → **패치 둘**(파일별) · 저장소 쓰기 0(README §11-e 셋째 자리) | ⓙ: 새 단언 두 줄만 더한 판을 HEAD `joinCountMisses` 로 → **빨강** 원출력 · m-pred HEAD = **초록** + 진단 `{"request":24}` 원출력(Y4) · AN6 를 HEAD 사본의 m-nofinally 로 → 빨강 | m-pred(`:748` 술어 `(rs) => false`) 고친 판 → `t170-control-predicate-miss` **24/24** · m-nofinally(`withStubs` finally 몸 비움) → AN6 빨강 · m-nodelete(`else delete obj[key]` 지움) → AN6 빨강 · ⓙ 순수 몸 전부 · 탐침: m-ctl · m-hidden 이름 그대로인지(결과만) | v2BirthNote 단독 3 판 초록(t170 줄 `대조 합 24 · 실패 단계 {}`) · anonId 단독 3 판 6/6 · diffcheck(v2BirthNote · HEAD ↔ 새): `timeout: N` 13 ↔ 13 · `waitForTimeout(` 14 ↔ 14 · `setDefaultTimeout` 1 ↔ 1 · retry 0 ↔ 0 · `withStubs` 몸 diff 0 | 기존 ⓙ 단언 한 줄이라도 바뀜 · `withStubs` 몸 손 필요 · m-pred 고친 판 < 24 |
| AU | §2-4 감사 — 쓰기 = `_workspace/0381/AU/` 만 | **Sonnet** · **OA 가 끝난 뒤 시작**(동시 셋 상한) · 읽기만 | — | — | inventory 절대수 · 명령 없는 수 0 · 빈 칸 0(모르면 「모름 — 까닭」) | 결함 ≥ 1(→ 행 AUF 조건 확인) · 범위가 한 홉으로 안 닫힘 |
| AUF | (조건부) AU 결함 자리 — 그 시험 파일만 · AN4 꼴 고정 스텁 | **Sonnet** · 저장소 안 · H1 과 파일 겹침 0 확인 뒤 | HEAD 를 「결함 값」 preload 로 빨강 → 고친 판 초록 | m-leak 꼴(그 id 에 입력 조각) 빨강 | 단독 3 판 · 시험 수 선언 | §2-4 멈춤 셋 |
| P | H2 패치 적용 — `git apply --check` → 적용 · H1 · AUF 끝난 뒤 · 게이트 창 밖 | 메인 | — | — | `git status --short` = 바뀐 시험 파일 넷(+AUF) 뿐 · 감독 파일 0 | check 실패 |
| qa | H1 + H2 + AU(+AUF) · ★본 바이트 = 커밋할 바이트(hash 칸 = 바뀐 파일 수) · `verdict.txt` 첫 줄 §10-d · 위 수락 뮤턴트 **전부 재현**(m-pred 고친 판 1 회 · 나머지 각 1) + 자체 뮤턴트 ≥ 1 · 탐침 p220 재현 · AU 는 inventory 의 표본 5 행 다시 대기 + 「한 홉」 목록을 독립으로 다시 세 절대수 대조 · ★생성기 · 요약기 · 걷기 도구 = `_workspace/0381/qa/scripts/`(0380 §2 관찰) · 원자료 = `_workspace/0381/qa/raw/` · 사본 정리 §8-b 12 | **Opus**(하나) · 이 동안 다른 줄 저장소 쓰기 0 | — | — | 블로킹 0 · 원자료 수 = 판정문 수 · hash 일치 · scripts 폴더 비어 있지 않음 | 블로킹 ≥ 1 · hash 불일치 |
| WS | §8-b 15 · `node tools/workspace-prune.mjs`(목록) → 지울 것 ≥ 1 이면 `--apply --round 0381` · 남김 = 0381 · 0380(열림 · OA) + 최근 닫힌 둘(도구가 셈 · 기대 0379 · 0378) · 손 한 줄 = 패턴 밖 `C:\tmp\lumi-*` n · 이름 · 각 `git grep -a -l` 수 | 메인 Sonnet · qa 뒤 · G14 전 | — | — | 매니페스트 · 묘비 둘(손 삭제 포함 §8-b 19) · 손 줄 | 인용된 것을 지우게 됨 |
| G14 | 전수 두 판 · **혼자**(`HEAVY_TEST.lock` what = "G14" · 위드스몰 §14 그대로 쉼) · 출발판 = `_workspace/0379/G13/run.sh` **복사** · §8-b 18 · 19 · 창마다 `.git/worktrees` · ★`run.sh` 고침 둘: ⓐ `:64` 새 이름 grep 에 `t170-control-predicate-miss` 더함 ⓑ **⛔52 한 줄** — 각 판 `test exit=0` 이고 t170 진단 줄의 `대조 실패 단계` 가 `{}` 가 아니면 meta 에 `P<n> t170 판: 초록 · 이름 없는 실패 <합>` (합 = 그 JSON 값의 합 · 못 읽으면 `파싱 실패`) · `{}` 면 `P<n> t170 판: 초록 · 실패 단계 {}` · ★**시작 마감 07:20**(G13 실측 57 분 · 08:30 여유) — 그 뒤면 시작 0 · 「야간 정리」 에 「G14 미시작 · 커밋 전 단계까지」 | 메인 Sonnet | — | — | 두 판 fail 0 · cancelled 0 · 이름 같음 · 잔여 0 · qa 칸 · 신선도 · **시험 수 3118**(+AUF 선언 수) · t170 두 판 줄 · ⛔52 줄 두 판 | fail ≥ 1(재실행 말고 감독 · 원줄 + §8-b 21 ⓐⓑⓒ — ★이 웨이브 번호 (163) 은 **첫 G 라 좁힘 없음**) · `파싱 실패` · 시험 수 다름 · 「이름 없는 실패 n」 ≥ 1(초록이어도 감독) |
| 커밋 | `[test]` H1 (163) · `[test]` N3 predicate-miss(v2BirthNote) · `[test]` N1 AN6(anonId) · (`[test]` AUF) — 메시지에 「제품 코드 0」 · 마지막 `HEAD^{tree}` = G14 임시 인덱스 트리 · 중간 미게이트 수 | 메인 · G14 뒤 | — | — | 글자대로 | 불일치 |
| E | 보고 = 메인 위임 글(보고 파일 없어도 됨) → 감독 0382(또는 0383) · 원자료 경로 · Y1~Y8 대조 재료 · m-pred 전후 · p220 · AU 절대수 · G14 t170 · ⛔52 줄 · 못 본 것 | 메인 Sonnet | — | — | report-check exit 0(파일이 있으면) | — |

```
0(지금 · [doc] 두 커밋)
→ H1(Sonnet · 저장소) ∥ H2(Sonnet · C:\tmp worktree → 패치)        ← OA(Sonnet · 0380) 와 셋 · Opus 0
→ [OA 끝] AU(Sonnet · 읽기 · _workspace/0381/AU)   (→ AUF 조건부)
→ P(패치 적용) → qa(Opus · 혼자) → WS → G14(혼자 · 시작 ≤ 07:20) → 커밋 → E → 감독
            ↘ 0382(OA 수령 · 감독)는 G14 창 밖 아무 때나 — [doc] 커밋도 창 밖
```

- **동시 · 모델(README §11-e)**: 최대 동시 = 셋(OA · H1 · H2) · Opus 0 → qa 때 Opus 1(혼자). 셋째 자리(H2)는 Sonnet · 저장소 쓰기 0 · 게이트 창 밖 = 조건 충족. AU 는 OA 자리를 이어받는다(셋 유지). 쓰는 파일 겹침 0: H1 = 두 시험 · H2 = 다른 두 시험 · AU = `_workspace/0381/AU/` · OA = `_workspace/0380/OA/`. 한도로 끊기면 그 회차부터 둘(판정서에 적음).
- 브라우저 시험이 겹친다(H1 · H2 단독 판) — 메모리 여유 3 GB 미만이면 H1 → H2 직렬. 단독 판 ms 는 이 웨이브가 인용하지 않는다(판정은 이름 · 수로만).
- 0382 감독 회차(OA)가 G14 창과 겹칠 것 같으면: 판정서만 쓰고 [doc] 커밋은 G14 끝 뒤.

## 4. 닫는 칸(★G14 를 보기 전에 적는다 · §8-b 21 첫 G = 좁힘 없음)

| 번호 · 꼬리 | 닫는 칸 |
|---|---|
| (163) | `[test]` H1 + m133 · m196 · m227 HEAD 초록 → 고친 판 `★(163)` 이름 빨강 원출력 + p220 원출력이 「유지」 근거를 듦(Y2 가 틀리면 = try 없어도 초록 → `:220` 은 「불요 삼킴」 으로 남기고 (163) 은 열린 채 0382/0383 이 처분) + G14 두 판 초록 |
| (182) 곁가지(N3) | 번호는 닫혀 있다 — 다시 열지 않는다 · 커밋 + m-pred 전후 원출력 + G14 두 판 초록이면 0380 좁힘 ③(술어 선택성 미측정)을 「측정함」 으로 바꿔 적는다 |
| (184) 곁가지(N1) | 같음 — 좁힘 ①(원복 잠금 상설 0)을 「AN6」 으로 · ③(52 파일)을 AU 절대수로 바꿔 적는다 |
| AU 결함 ≥ 1 | 새 번호(감독 발급) · AUF 가 이 웨이브에 들었으면 같은 G14 칸 |

## 5. 디자인 · Kenny · 총괄 문장

### 5-1. 디자인 · Kenny

- 디자인: 없음.
- Kenny: **없음**(K 게이트 해당 0 — 시험 파일만 · 되돌리기 쉬움 · 제품 결정 0). KENNY.md 손 0.

### 5-2. 총괄 `REPORT.md` 맨 위에 올릴 문장(행 0 이 옮긴다 · 머리 시각 = 셸 `date`)

```
(제목 줄 · 앞에 샵 둘) 2026-10-31 <셸 date> · 판정 0381 · 시험 위생 웨이브 발주(§23) · OA 와 병행 · OA 수령은 0382 로
- 행: H1 (163) 남은 4 자리(셋 고침 · 하나 근거 유지 · Sonnet) ∥ H2 TR182 qa N3 이름 t170-control-predicate-miss + T184 qa N1 상설 원복 시험 AN6(Sonnet · 밖 패치) → AU getAnonId 감사(OA 뒤 · Sonnet · 읽기 · 범위 = 부르는 시험 셋 + 한 홉 · 52 는 글자 분모) → qa(Opus) → WS → G14(혼자 · 시작 마감 07:20) → 커밋. 시험 파일만 · 제품 코드 0. 동시 최대 셋(OA 포함) · Opus 최대 1.
- 예상: 시험 수 3117→3118 · AU 결함 0 · G14 두 판 초록 ≈ 80~90%. G14 run.sh 에 ⛔52 줄(실패 단계 ≠ {} 면 「초록 · 이름 없는 실패 n」).
- push·배포·서버·실DB 0. [KENNY] 새 질문 없음.
```

## 6. 금지

| ⛔ | 무엇 |
|---|---|
| 55 | 제품 경로 손(시험 아닌 `web/` · `engine/` · `api/` · `i18n/` · `content/` · `public/` · `web/identity.js`) — 뮤턴트 · preload 는 `C:\tmp` 사본에서만 |
| 56 | 상한 숫자 바꾸기 · 고정 대기 · 재시도 고리 · 새 상수 · 대조 칸 빼기 · N=3 비교에 t170 넣기 · 기존 ⓙ 단언 수정 · `withStubs` 몸 수정 |
| 57 | AU 가 시험 · 도구 · 감독 파일 쓰기 · `npm test` · qa-gate 등 게이트 창 |
| 58 | G14 빨강을 재실행으로 덮기 · G14 를 본 뒤 닫는 칸(§4) 고치기 · 07:20 뒤 G14 시작 |
| 59 | G14 창 안에서 감독 파일 쓰기 · [doc] 커밋(0382 포함) |
| 60 | `sql/` · `tools/deploy.sh` · `.claude/hooks/` · `ROUND_ALLOW` 손 · (180)(183) 착수 · legal 문안 · push · 배포 · SSH · 실DB · ARCHIVE 갈래 2 |
| 61 | 도착 커밋에 `읽은시각` 채우기 · `git add -A` · `git stash -u` |

## 7. 못 본 것 · 지표

- 못 본 것: 네 자리 고친 뒤의 실렌더(이 웨이브가 처음 돈다) · `:220` 이 실제로 던지는지(Y2 = 예상 · p220 이 잰다) · `selfBirthField` · `v1InputFontSize` 단독 판 소요 · 두 홉 이상 간접 `getAnonId` · 브라우저 페이지 안 `getAnonId` 를 시험이 바늘로 대는 자리 · 넓은 삼킴 꼴(`.catch(() => null)` · `catch (e) {}` · `.then(…, () => {})`) 전수 — (163) 은 글자 그대로 꼴만 끝낸다 · OA 결과(0382 몫) · 리눅스 · 다른 날.
- 지표: 트리거 = 총괄 회신 1 · 뒤집힘 0 · 닫음 0(닫는 칸만 미리 적음) · 새 번호 0 · 보탬 1((163)) · 곁가지 줄 2((182)(184)) · 번호 이동 1(OA 수령 0381 → 0382 · 0380 E 행) · 행 = 구현 2(+조건부 1) · 읽기 감사 1 · qa 1 · Kenny 0 · 디자인 0 · 예상 8(Y1~Y8 · 전부 대조 전).
