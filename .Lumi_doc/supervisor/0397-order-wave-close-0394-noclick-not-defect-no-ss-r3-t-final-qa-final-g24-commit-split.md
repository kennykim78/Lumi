---
seq:        0397
방향:        order
트랙:        코드
선행:        0396
발신:        2026-11-02T22:28+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-02T22:28+0900`(판정서 0395 · 0396 · STATE 지금 · OPEN-1 (194)~(200) · `_workspace/0394/qa-SS2/verdict.txt` · `raw-probe-noclick-base.json` · `raw-probe-noclick-mx-noclick.json` · `raw-mut2-MX-NOCLICK.txt` · `qa-T/verdict.txt` · `EN-B/raw-enb-r1.json`(21a · 21b · 4d · 다크) · `EN-B/raw-probe-r1.json`(21c 이름 셋) · `EN-B/raw-t5-run-r1.txt` · `raw-t5-parent/now-otherRows.txt` diff · `web/screens/v2-couple-steps.js:469~479` · `web/settingsBirthInput.test.js:289~300` · `content/ko/legal.json:10` · `git worktree list` · `ls C:/tmp/lumi*`(44) · `git rev-list origin/main..HEAD`(14) 를 본 뒤 · 이 파일 쓰기 직전). HEAD `5100726` · 작업 트리 = 0394 웨이브 미커밋(수정 61 · 새 파일 12)
상태:        열림
닫힘사유:     —
다음보고:     0398
읽은시각:    2026-11-02 22:32
---

# 판정 0397 — 0394~0396 기능 웨이브 종료 심사 · **조건부 통과** · MX-NOCLICK = **코드 결함 아님**(본판은 음력 클릭에 값이 걷힌다 · 시험 구멍) ⇒ **SS-r3 없음** · 시험 구멍 = **T-final 두 행**(노드 · 브라우저) · T5 = **기준선 갱신(관측 유지 · 예외 1 을 센다)** · EN-B px · 21c 이름 · 꺾쇠 대비 · 값 줄 상자 = **이름 붙은 차이 넷** · 온보딩 값 = **도달 불가를 잠근다** · qa-EN′(MU-EN7) 미실행 = qa-final 로 · 다음 = T-final → qa-final → **G24′ 하나** → 커밋 일곱(로컬) → 0398(push 문안 · 실행은 `[KENNY-아침]`)

> 트리거 = B(웨이브 종료 심사) · 야간 자율 모드(Kenny 질문 0 · push · 배포 · 서버 · 법무 · 제품 취향 = `[KENNY-아침]`). 0395 · 0396 의 행 · 금지는 아래에서 고친 것 말고 그대로 산다. ★번호: 0396 이 예약한 「0397 = push 문안」은 **0398** 로 민다(내용 = 이 판정 §5).

## 1. 예상(원자료를 열기 전 · 메인 요약만 보고 적은 것) ↔ 실제

| # | 물음 | 예상 | 실제 | 내 모형의 어디가 |
|---|---|---|---|---|
| E1 | MX-NOCLICK — 사용자에게 닿는 낡은 값인가 | 뮤턴트 판에서만 낡는다(본판은 음력 클릭 리스너가 걷는다) · 결함 아님 · 시험 구멍 | **맞음** — `raw-probe-noclick-base.json` 음력 뒤 `name=` · `hour=`(빈 값) · 뮤턴트 판만 `SY` · `9시` 남음 · 시험 중 이 축을 직접 보는 것 0(SE2 는 우연) | — |
| E2 | T5 실패 = 측정기 변경인가 대상 변경인가 | 대상 변경(EN ⓓ 성별 행 추가 · 의도) · 다른 행 바이트는 그대로 | **맞음** — parent ↔ now diff = **정확히 +1 줄**(`data-row="gender"`) · 나머지 4 행 바이트 동일 · 편집기 `others` 는 실패 전 단언 통과 | — |
| E3 | 21c 이름 불일치 | 궁합 `?p=` 주입과 같은 손(`partnerFromSaved`)이라 도착 면과는 같고 4d 머리와만 다르다 | **맞음** — pp3 머리 「서연」 · 줄 「별명이의 오늘 보기 ›」 · 도착 머리 「별명이의 오늘」 · pp2 머리 9자 · 줄 · 도착 6자 | — |
| E4 | EN-B px | y 는 판의 앞 내용(표본 자료)에 달려 틀마다 다르다 · 자기 상자(높이)만 비교 가능 | **맞음** — 21c 차가 틀마다 18~60 으로 **흩어진다** = 앞 내용 지문 · 21a h 52 ↔ 53(1) | — |
| E5 | qa-EN′(EN-r1 · MU-EN7) | 돌았다 | **틀림** — `_workspace/0394/qa-EN/` 최종 시각 19:05(0395 발신 21:08 앞) · MU-EN7 흔적 0 · 0395 §3 단 3 의 반쪽이 빠졌다 | 메인 요약의 「qa-EN 수락」을 0395 뒤 판으로 읽었다 — 시각을 대 보고 알았다 |
| E6 | 온보딩 접힌 값 | 살아 있는 길 | **틀림** — qa-T: 온보딩 prefill `''` 하드코딩(`web/app.js:7772`) · 접힘은 다시 안 닫힌다 ⇒ `onbFoldValue` 는 지금 제품에서 늘 null(N5 · N9 생존 이유) | 0396 §2-3 에서 「두 화면」 을 같은 무게로 놓았다 — 온보딩엔 다시 채움이 없다 |

## 2. 처분

### 2-1. (A) 시험 구멍 — **전부 T-final** · 코드 손 0(SS-r3 없음)

| 구멍 | 판정 | 잠금(행 · 아래 §3) |
|---|---|---|
| MX-NOCLICK | **코드 결함 아님**(E1) · 시험 구멍 | T-N ① 다시 채움(SY · 9시)이 **접힌 채** 행 값에 선 뒤 「음력」 클릭 → 두 행 값 빈 글자 · 「양력」 으로 돌아가도 빈 채(값이 되살아나지 않음 — 칸이 비었으니) |
| 다시 채움 네 길이 OPEN_FOLD 로 먼저 연다 | 구멍 | T-N ② NameRefill · HourRefill 두 길을 **OPEN_FOLD 없이**(접힌 채) 돌려 행 값 글자 = 저장 값 · T-B ① 같은 것을 진짜 DOM(`textContent` of 행)에서 1 판 |
| MX-THRESH0 | 구멍(문턱 상수 잠금 0) | T-B ② 360×640 · `#onb-name` 포커스 · 창 640→**584**(주소창 접힘 56) = 묶음 **보임** · 640→380 = 숨김 · 상수 이름 · 값 · 사유 주석이 있음을 같이 단언(값은 정의(「판 키보드 약 260」 근거 문턱)대로 다시 적어 비교 · 구현 베끼기 0) |
| N1 이스케이프 | 우연한 사망(가짜 DOM 에 파서 0) | T-N ③ 구조 스캔: `web/ui/OptionalFold.js` 에서 문자열 · 주석을 지운 뒤 `innerHTML` · `outerHTML` · `insertAdjacentHTML` = 0(절대수 출력) · T-B ① 에 이름 값 `<b>1` → 행 `textContent` 에 글자 그대로 · 행 안 `b` 요소 0 |
| N3 마운트 시 refresh | 생존 | T-N ④ **먼저 길을 찾는다**: 값이 든 채 화면이 다시 서는 실제 길(궁합 걸음 ② → ‹ → ①) · 있으면 그 길로 행 값 = 저장 값 · 없으면 직접 마운트 주입 + 머리 「실제 길 0 — 장래 대비 잠금」 한 줄 |
| N4 값 칸 aria-hidden | 생존 | T-N ⑤ 값 칸 `aria-hidden` 없음 ∧ 행 버튼 접근 이름(텍스트 합)에 값 포함 — 값은 정보다(꺾쇠만 장식) |
| N5 · N9 온보딩 값 배선 | 생존 · **도달 불가**(E6) | T-N ⑥ 두 겹: ⓐ 온보딩 값 함수를 칸 채운 주입으로 직접 불러 이름 = 이름 칸 · 시 = 시 칸(N5 · N9 죽임) ⓑ **도달 불가 잠금**: 온보딩 prefill 이 이름 · 시 둘 다 `''` 임을 단언 · 메시지 「이게 바뀌면 온보딩 시 값 표기(`saju.hourOptions` ≠ 판 「9시」) 결정이 다시 선다 — 0397 §2-6」 |
| N6 resize 리스너 누수 | 생존 | T-B ③ 온보딩 마운트 → 다른 면 → 온보딩 ×3 · `resize`(와 `visualViewport` 쓰면 그것) 등록 − 해제 = 상수(첫 마운트 뒤 값과 같음) · 절대수 출력 |

### 2-2. (B) EN-B 입구 행 px = **이름 붙은 차이 D-EN-px · 코드 조정 없음**

- y(위 끝)는 판의 앞 내용(표본 사람 · 표본 행 수)에 달린다 — 21c 가 틀마다 18~60 으로 흩어진 것이 그 지문(E4). 0364 §17-4 ⑤(판 산물을 코드에 옮기지 않는다)와 같은 줄.
- 받는 기준 = **행 자기 상자**: 높이 ±2 · 글자색 토큰 · 꺾쇠 자리. 21a h 52 ↔ 판 53 = 1 · 안. 21b · 21c 높이는 EN-B 원자료 그대로 G24′ 보고에 한 줄(판 값 옆).
- D-EN-px = 「21a · 21b · 21c 행의 세로 위치는 판의 표본 내용에 따라 다르다 · 비교 대상 아님 · 행 높이 ±2 만 기준」.

### 2-3. (C) T5 `settingsBirthInput` = **기준선 갱신 · 관측은 넓힌 채**

- 성별 행을 T5 에서 **빼지 않는다** — 빼면 그 행의 바이트를 보는 자가 0 이 된다(관측 좁힘). 기준선 `web/settingsBirthInput.parent-rows.json` 의 `otherRows` 를 `B7_DUMP` 로 다시 뜬다.
- 같은 커밋에 **예외를 센다**(실행 규칙 5): T5 가 옛 기준선 대비 차 = **정확히 1 행 · `data-row="gender"`** 를 단언하는 한 줄(옛 4 행 문자열을 시험 안 상수로 들고 새 기준선이 그 넷 + 성별 하나인지) · 출력 `기준선 행 5 = 옛 4 + 의도 1(EN ⓓ · 0394)`. 시험 이름에 「성별」 을 넣는다.
- `others`(편집기 outerHTML) 기준선은 손 0 — 바뀌면 멈춤(→ 나).
- 커밋: EN 커밋(§4 커밋 3)에 기준선과 같이(그 스냅숏에서 T5 초록).

### 2-4. (D) 21c 이름 둘 = **이름 붙은 차이 D-EN21c · 코드 손 0**

- 줄 이름 = 도착 면 머리 이름(둘 다 `partnerFromSaved` · 부르는 이름 먼저 · `NAME_MAX` 6) — **누르면 그 이름이 머리에 선다.** 4d 머리(저장 닉네임 전체)와 다른 것은 「부르는 이름」 이 사용자가 그 생일에 직접 붙인 호칭이기 때문 · 궁합 `?p=` 주입과 같은 손이라 21c 만 바꾸면 두 입구가 같은 사람을 다르게 부른다(더 나쁨).
- 6자 자르기 꼴(말줄임 없음)은 궁합 면 전체의 기존 규칙 — 21c 의 결함 아님 · **등재 (202)**(1차 오픈 뒤 이름 자르기 꼴 한 번에).
- 잠금 T-N ⑦: 21c 줄 이름 == 도착 면 머리 이름(정의대로 `callNameOf(birth) || nickname.trim().slice(0,6)` 를 시험 안에서 다시 계산해 비교) · pp3(호칭 ≠ 닉네임) · pp2(9자) 두 표본.

### 2-5. (E) 꺾쇠 `--v2-ink-muted` 대비 2.14 = **수락 · D-EN21b-chev**

- 꺾쇠는 `aria-hidden` 장식 · 행 뜻은 라벨(11.96 · 다크 · 라이트 같음)이 진다 · 판 의도 · v1 설정 행 꺾쇠와 같은 계열. 새 토큰 0.
- (196) 닫는 조건의 「다크 대비 ≥ 4.5」 는 라벨 11.96 으로 섬 · 남은 하나 = MU-EN7 빨강(qa-final).

### 2-6. (F) 값 줄 상자 +4.5/+5.0 · 시 행 53↔52 = **수락 · D-20c-line**

- 분해(qa-SS2 §2): 행 위 +3(앞 내용) + 값 줄 상자 24 ↔ 21 의 반 1.5 = 4.5 · 글자 자리는 행 안 세로 가운데라 **행 안 차 ≈ 1.5 · ±2 안**. 20d 주입 판 +0.5/+1 이 같은 결론. 시 행 53↔52 = 1 · 안. 「다음」 아래 끝 680.69 값 있/없 동일 = 값이 높이를 안 바꿈(받는 기준 섬).
- (G) 온보딩 시 값 표기 = **지금은 판정 안 함** — 도달 불가(E6) · 0396 §2-3 멈춤 칸은 「두 화면이 다른 꼴을 **낸다면**」 이었고 온보딩은 내지 않는다. T-N ⑥ⓑ 가 그 전제를 잠근다 — prefill 이 생기는 날 표기 결정이 내 칸으로 돌아온다.

### 2-7. (H) 앞 보류 = 그대로

- D-RP1 수락 유지(0395) · vi `[VI-TODO]` 4 = 수락 유지(1차 오픈 ko · B8) · (197) `api/room.php` 나이 = 보류 유지 · config minAge == 폴백 = T-JG 로 잠김(qa-T 수락) — 닫음 표시는 OPEN-1 (해당 블록 없음 · 이 줄로 끝).
- ★법무 하나가 살아난다(0394 §4 예고): `content/ko/legal.json:10` 수집 항목이 **나열식**이다(생년월일 · 닉네임(선택) · 저장된 사람 …) ⇒ 「성별(선택)」 이 빠져 있다. 글자는 법무 = `[KENNY-아침]` K-031 후보(§6). 코드는 손 0 · qa-final 이 **성별이 기기 밖으로 안 나가는지**(요청 본문 0)를 실측해 문안의 사실 근거를 만든다.

### 2-8. (I) 임시 사본 = **TMP1 지금 · TMP2 커밋 뒤**

- 실측 `C:\tmp\lumi*` 44 항목(폴더 37 · 파일 7). 지우개 = `tools/tmp-rm.mjs` **폴더 하나씩 인자로**만(README §8-b 27) · 셸 삭제 · `rmSync` 직접 · 와일드카드 0.
- ⛔`lumi-recover` = 도구가 거부(상수) · 손 대지 마라. ⛔`lumi-bd-head-0394` = **git worktree** — 지우개 말고 메인이 W0 에서 `git worktree remove C:/tmp/lumi-bd-head-0394`(깨끗할 때만 · 아니면 멈춤) 뒤 `git worktree list` 1 줄.
- 파일 7(`lumi-dev-0393.log` · `lumi-qa-JG-raw-mut.txt` · `lumi-qa0389-cleanup.mjs` · `lumi-qaRP-mut.mjs` · `lumi-qaRP-mut2.mjs` · `lumi-qaRP-raw-mutants.txt` · `lumi-sv-patch.mjs` · `lumi-x2-run.cjs`)은 도구 밖(폴더만 지움) — **그대로 둔다** · 목록만 0398 에.
- TMP1 대상 = 위 둘 뺀 폴더 전부(0394 웨이브 · 그 이전 `lumi-ti-g17c` · `lumi-ssT-*` 포함) · 각 줄 출력(`지움 1 · 링크 n · 파일 m`) · 거부 사유 이름은 그대로 적고 넘어간다(재시도 0). TMP2 = qa-final · T 행이 새로 만든 것.

### 2-9. (J) qa 자진 신고(브라우저 시험 실수 실행 3 · 직접 삭제) = **판정 효과 없음 · 기록 · 처방 한 줄**

- 브라우저 3: 결과 원자료가 모두 초록 · 다른 브라우저 행과 겹친 시각이 없으면 측정 오염 0(qa-T 는 단독 회차). 겹쳤는지 메인이 0398 에 시각으로 한 줄.
- 직접 삭제: 시작 · 끝 `git status` 동일 = 저장소 피해 0. 그러나 (191) 사고 규칙의 위반이다 — **등재 (201)**: 프롬프트 규칙으로는 두 번째 위반 · 기계 막기(deny-guard 가 `C:\tmp` 대상 `rm -r` · `Remove-Item` · `rd` · 직접 `rmSync` 명령 문자열을 막고 `tools/tmp-rm.mjs` 만 통과) 제안 = 설정 변경이라 `[총괄 확인]`.
- 처방: 이 판정의 모든 행 프롬프트 첫 줄에 「삭제 = `tools/tmp-rm.mjs` 폴더 인자만 · 브라우저 시험 = 브라우저 자리 가진 행만 · `node --test` 에 브라우저 시험 파일(`onbDockKeyboard` · `joinAgeGate` · `settingsBirthInput` · `v2SmallScreenFold`)을 섞지 마라」.

## 3. 다음 웨이브 — T-final → qa-final → G24′ → 커밋 → 0398

★상한 = **Opus 동시 2 · 전체 3 · 브라우저 1** · G 혼자 · 이 표 밖 저장소 쓰기 0 · 셋째 자리 = 저장소 쓰기 0 일 때만(README §11-e).

| 단 | 행 | 일 | 구현 모델 | qa 모델 | 같이 | 선행 |
|---|---|---|---|---|---|---|
| 0 | **W0⁗** | 도착 커밋(이 판정서 · STATE · OPEN-1) → `node --test tools/measure/0224-guard.test.mjs` 단독 · `npm run report-check` · §2-8 worktree remove | 메인 | — | — | — |
| 1 | **T-N** | §2-1 · §2-4 의 노드 몫 ①~⑦ · 쓰기 = **새 파일 `web/v2FoldValueFinal.test.js` 하나** + `web/v2Entries.test.js`(⑦ 덧붙임) · 각 시험 머리에 죽이는 뮤턴트 이름(MX-NOCLICK · N1s · N3 · N4 · N5 · N9 · MU-21C) · 코드 손 0 · 단독 exit 0 · 3 회 원자료 동일 | Sonnet | qa-final | T-B · TMP1 | W0⁗ |
| 1 | **T-B** | §2-1 브라우저 몫 ①②③ + §2-3 T5 · 쓰기 = `web/onbDockKeyboard.test.js`(②③) · `web/settingsBirthInput.test.js` + `.parent-rows.json`(T5) · **새 파일 `web/v2FoldValueBrowser.test.js`**(①) · **브라우저 자리 하나** · 각 시험 N=3 원자료 동일 | Sonnet | qa-final | T-N · TMP1 | W0⁗ |
| 1 | **TMP1** | §2-8 · 저장소 쓰기 0 · 출력 원자료 = `_workspace/0397/TMP1/raw.txt`(이 파일 하나는 `_workspace` 라 허용) | Sonnet | — | T-N · T-B | W0⁗ |
| 2 | **qa-final** | 뮤턴트(사본 `C:\tmp\lumi-qafin-*` · 바늘 수 1 단언 · 복원 해시 · 집계 실패 수 == 고유 이름 수 · 아니면 INVALID): **MX-NOCLICK · MX-THRESH0 · N1(진짜 DOM `textContent`→`innerHTML`) · N3 · N4 · N5 · N6 · N9 · MU-EN7(21b 글자색 물려받기 복귀) · MU-T5(성별 라벨 한 글자) · MU-21C(줄 이름 = 닉네임)** 전부 저장소 시험으로 빨강 + 옛 MU-SS5~8 · VAL-CALL 재확인 · 성별 요청 본문 실측(설정에서 성별 고름 → 모든 `fetch`/`sendBeacon` 본문 · 쿼리에 성별 값 0 · 절대수) · T5 기준선 diff = 1 행 · 원자료 `_workspace/0397/qa-final/` | — | **Opus**(하나 · 브라우저 하나) | — | T-N · T-B |
| 3 | **G24′** | 두 판 · 혼자 · **빈 메모리 3.5 GB 이상 확인 뒤** `HEAVY_TEST.lock` · G meta 트리 = 임시 인덱스 방법(README §8-b 18) · 원자료 비교(요약 줄 금지) | 메인 | — | **없음** | qa-final VERIFIED ∧ TMP1 끝 |
| 4 | **CM** | §4 커밋 일곱 · 로컬만 · push 0 | **Opus** | 메인 대조(끝 트리 == G24′ meta 트리) | 없음 | G24′ 초록 |
| 5 | **TMP2 · 0398** | TMP2(§2-8) · 0398 보고(§5 문안 + 아래 수) | Sonnet | — | — | CM |

- 멈춤 칸(→ 나 · 야간에도 커밋 전에): T-N ④ 실제 길에서 마운트 시 값이 **안 선다**(= 사용자 결함 · SS-r3 가 그때 열린다) · T-B ② 584 에서 묶음이 **숨는다**(같음) · T-B ① 진짜 DOM 에서 낡은 값 · 성별이 요청 본문에 1 이상 · T5 차 ≠ 정확히 성별 1 행 · `others` 기준선 변화 · qa-final 뮤턴트 하나라도 생존 · G24′ 빨강 또는 두 판 원자료 다름.
- ⛔T 행 · qa 가 `web/`·`engine/`·`content/`·`i18n/` 의 시험 아닌 파일 손 — 0.

## 4. 커밋 분할(CM · G24′ 초록 뒤 · 이 순서 · 로컬만)

규칙: 각 커밋 뒤 그 커밋이 닿는 시험 **단독 exit 0**(브라우저 시험은 하나씩) · 중간 스냅숏 G 미통과는 본문에 적는다 · 파일이 둘 이상 커밋에 걸치면 **판본을 만들어 `git hash-object -w` → `git update-index --cacheinfo`** 로 그 행 몫만(메모리 「조건별 커밋을 정확한 판본으로」) · 각 커밋 `git diff --cached` 를 「그 행 몫만」으로 읽고 넘어간다 · ⛔`git add -A` · `git add .` · 헤리독과 `git add .Lumi_doc/…` 한 호출에 섞기.

1. `[content]` `content/ko/_v2/board.json`(BD 사유 키) · `i18n/ko.json` · `i18n/vi.json`
2. `[web]` RP — `web/v2ReportPin.js` · `web/screens/v2-report-sections.js` 의 RP 몫 + `v2ReportCalendar.test.js` · `v2ReportLeapUnknown.test.js` · `v2ReportOpenPath.test.js` · T-RP. ★두 파일은 EN 성별 칸(`:gF/:gM`)과 겹친다 → 판본. 못 가르면(한 함수 안 섞임) 2 · 3 을 한 커밋 · 본문에 이유
3. `[web]` EN(+EN-r1) — `web/v2Entries.js` · `v2Entries.test.js` · `web/screens/settings.js` · `people-detail.js` · `people-list.js` · `web/settingsStore.js` · `web/identity.js` · `web/screens/v2-door.js` · `web/screens/v2-skeleton-bits.js` · `web/app.js` EN 몫 · `gender-removed.test.js` · `v2BoardEntryInk.test.js` · `v2Door.test.js` · T-EN · **`settingsBirthInput.test.js` + `.parent-rows.json`(§2-3)**
4. `[web]` BD — `web/screens/v2-board-lenses.js` · `web/v2BoardKeys.js` · `v2BoardLeapReason.test.js` · `v2BoardDress` · `v2BoardFaces` · `v2BoardLensPick` · `v2BoardLenses` 시험
5. `[web]` JG — `web/join.js` · `joinAgeFallback.test.js` · `joinConfigHang.test.js` · `joinAgeGate.test.js` · T-JG
6. `[web]` SS(+SS-r1 · r2) — `web/ui/OptionalFold.js` · `web/screens/onboarding.js` · `v2-couple-steps.js` · `v2-curious-steps.js` · `web/ui/BirthPicker.js` · `public/assets/base.css` · `public/assets/v2-couple.css` · `web/app.js` SS 몫 · `onbDockKeyboard.test.js` · `v2SmallScreenFold.test.js` · `v2SmallScreenStructure.test.js` · 영향 시험(`v2Couple*` · `v2PartnerDoor` · `v2CoupleDoor` · `v1InputFontSize` · `v2NameInputSize` · `v2Pack` · `v2ShareFlow` 중 SS 가 고친 것) · **`v2FoldValueFinal.test.js` · `v2FoldValueBrowser.test.js`**
7. `[test]` `tools/`(`round-walk` · `smoke.sh` · `tmp-rm` · `mock-api` · `measure/0282-*` 둘) + 짝 시험
- 위 목록에 없는 변경 파일 = 멈춤(→ 나 · 파일 이름 목록). 끝 조건 = `git status --porcelain` 에서 `_workspace/` 밖 0 줄 ∧ `HEAD^{tree}` == G24′ meta 트리(글자대로 · 다르면 멈춤).
- 커밋 뒤 `node --test tools/measure/0224-guard.test.mjs` 단독 · `npm run report-check`.

## 5. push 문안(0398 이 그대로 싣는다 · 실행 = `[KENNY-아침]`)

> **push 요청 — main → origin/main** · 커밋 = 지금 앞선 14 + 이번 일곱 내외(0398 이 `git rev-list --count origin/main..HEAD` 로 대고 적는다) · 내용 = 0394 웨이브(RP 리포트 달력 · EN 입구 셋(설정 「내 리포트」 · 사람 탭 「오늘의 관계」 · 4d 「{이름}의 오늘 보기」) + 설정 성별(선택) · BD 보드 윤달 사유 · JG 손님 나이 폴백 · SS 작은 화면 접힘 + 접힌 행 값 + 키보드 묶음 숨김) · 반입 RC29-S · RC30-T · RC31-U · G24′ 두 판 초록(해시) · qa-final 뮤턴트 전부 빨강.
> 묻는 것 둘: ① push 해도 되나(Vercel 이 main 을 배포하면 사용자 화면이 바뀐다 · 되돌리기 = `git revert <범위>` 한 번) ② **법무 K-031**: 개인정보처리방침 수집 항목에 「성별(선택) — 이 기기에만 저장되며 서버로 보내지 않습니다」 한 줄을 넣을지(qa-final 실측 근거 · 넣으면 `content/ko/legal.json` 한 줄 · vi 는 `[VI-TODO]`). ②가 「넣는다」면 push 앞에 그 한 줄 커밋 · 「안 넣는다」면 그대로.
> Cafe24 배포는 이 push 와 별개(K-006 · 직접 지시 때만).

## 6. 디자인 · Kenny

- **디자인**: 없음(재의뢰 0 · 이름 붙은 차이 넷은 판 그대로 받는 쪽).
- **Kenny**: 야간이라 지금 묻지 않음 · `[KENNY-아침]` = push(§5 ①) · 법무 K-031(§5 ② · KENNY.md 등재는 0398 과 같이 · 비블로킹 — 로컬 커밋까지는 진행).

## 7. 금지

- ⛔0395 §5 · 0396 §5 그대로.
- ⛔SS-r3 를 멈춤 칸 없이 열기 · T 행 · qa 의 코드 손 · T5 에서 성별 행 빼기 · 21c 이름 손 · `legal.json` 손(K-031 전) · push · 배포 · 서버.
- ⛔임시 삭제를 `tools/tmp-rm.mjs` 밖으로 · `lumi-recover` · worktree 를 지우개로.
- ⛔G24′ 와 다른 줄 동시 · 메모리 3.5 GB 미만에서 시작.

## 8. 못 본 것 · 지표

- 못 본 것: 판 HTML 본문으로 21a/21b/21c px 재측(EN-B 원자료 수만 봄 · 판 쪽 수는 메인 요약) · `render_preview` 0 · qa-SS2 · qa-T 의 뮤턴트 사본 본문 · EN-B `raw-enb-r2/r3` 와 r1 동일성(파일만 셈) · 23 영향 시험 diff 본문 · 작업 트리 파일별 RP/EN 몫(커밋 분할 안) · 실기기 인앱 웹뷰 · 주소창 접힘의 실제 높이(56 은 qa 가정 · 기기마다 다름 — T-B ② 는 그 한 값만 본다).
- 지표: 트리거 B 1 · 뒤집힘 0 · Kenny 0(아침 후보 2) · 디자인 요청 0 · 예상 E1~E6 맞음 4 · 틀림 2(E5 qa-EN′ 미실행을 못 봄 · E6 온보딩 도달 불가) · 이름 붙은 차이 +4(D-EN-px · D-EN21c · D-EN21b-chev · D-20c-line) · 등재 +2((201) 삭제 규칙 기계 막기 · (202) 이름 자르기 꼴) · 코드 결함 0.
