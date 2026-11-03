---
seq:        0404
방향:        order
트랙:        코드
선행:        0403
발신:        2026-11-03T09:24+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-03T09:23+0900` · `git rev-parse HEAD` = `b0ee3f66293b4aaf307cc0ee0fc56f5570528e71` · `HEAD^{tree}` = `d094145241b254dfda3d9e0c832c82147a1750de` · `origin/main` = `5b059ad…` · `git rev-list --count origin/main..HEAD` = **42**(= `0c3670b` 까지 40 + 도착 `[doc]` 2) · `git status --short` = ` M web/flags.test.js` · `?? web/guestTooYoungBranch.test.js` 둘뿐 · `git diff --stat` = flags.test.js +49 −0 · `grep -cE "^\s*test\("` = flags.test.js HEAD 16 → 작업 사본 18 · guestTooYoungBranch.test.js 5(GT0~GT4) · `web/flags.js:257` `_flags = { ...DEFAULT_FLAGS };`(`git blame` = `74af5d98` 2026-07-06 · `git show 0c3670b:web/flags.js` 257 행 같음) · `_workspace/0403/Q2-QA3/red-before.txt`(probe HEAD **pass 1 · fail 0**) · `_workspace/0403/qa-Q3/verdict.txt` 전문 · `_workspace/0403/Q2-TMP/raw.txt` 머리 · 꼬리(`ALLDONE 15`) · `ls /c/tmp | grep '^lumi'` = 폴더 `lumi-recover` 1 + 파일 18 · `_workspace/0402/G27p/run1/names.txt` 3302 줄 · `flow-qa-report.md` 6~7 행(329 · 139) · OPEN-1 (191) · (206)~(208) 블록 · KENNY.md K-029 행
상태:        열림
닫힘사유:     —
다음보고:     0405
읽은시각:     2026-11-03 09:28
---

# 판정 0404 — Q2 중간 · **qa-Q4 한 행 필요**(Q2-LK 는 qa-Q3 뒤에 두 파일을 바꿨다 + 새 스캐너) · **G28 돌린다**(시험만이어도 · 받는 수 = **3309**) · CM `[test]` 둘 · **push 2 문안 그대로 `0c3670b:main`**(시험 커밋은 다음 push · Kenny 에게 새로 안 묻는다) · Q2-WT ∥ qa-Q4 → CM → G28 → Q2-RW · (208) 문면 정정(코드는 이미 비운다 = 잠금이 없었던 것) · TMP2′ 닫힘 · 그 뒤 = 「Kenny 답 대기」

## 1. 예상(패킷 글만 읽고 적은 것 · 원자료 · git 은 그 뒤) ↔ 실제

| # | 예상 | 실제 |
|---|---|---|
| E1 | 새 시험 = flags 2 + GT 5 = 7 · 사라진 이름 0(수정 파일은 더하기만) | **맞음.** flags 16 → 18 · GT 5 · diff +49 −0 |
| E2 | 0403 §3-3 「`_resetFlags` 가 `_flags` 를 안 비운다」 는 뮤턴트 설명을 현재 상태로 옮겨 적은 것일 수 있다 | **맞음 — 내 전사 오류.** `flags.js:257` 은 07-06 부터 비운다 · qa-Q2 verdict 12 행 「QA3 _resetFlags 가 _flags 안 비움」 = 「그 줄을 지운 뮤턴트가 산다」 는 뜻이었다 · 그래서 0403 §6 멈춤 칸 「HEAD 에서 빨강 안 남」 이 **실제로 섰고**(`red-before.txt` pass 1) 행은 멈추지 않고 뮤턴트로 울림을 보였다 = 받음(§3-1) |
| E3 | 시험만 바뀐 커밋이라도 `npm run qa` 의 스캐너(좁은 문법 · 문자열 지우기 · 인벤토리)가 `web/*.test.js` 를 읽는다 → G 를 빼면 관측 대상 < 바뀐 것 | **맞음**(근거 = 메모리 「새 measure 자 … 하네스 다섯이 문다」 · flow-qa 가 `web/` 파일 수를 센다 = G27 에서 +3 으로 실측) |

## 2. 처분

### 2-1. (1) Q2-LK qa — **필요 · 행 qa-Q4(Opus 1)**

이유 셋: ① qa-Q3 VERIFIED 의 관측 대상은 **Q2-LK 이전 두 파일**이다 — 그 뒤 두 파일 다 바뀌었다(상위 조항: 본 것 < 커밋할 것) ② GT0 은 **문자열을 구조로 해석하는 새 코드**(`stripJs`)다 → 규율(뮤테이션 대조 · 절대수 · 모르면 터진다)의 qa 몫 ③ Sonnet 시험 커밋 → Opus qa(모델 배정).

받는 기준(전부 · 원자료 `_workspace/0404/qa-Q4/`):

| # | 칸 | 기준 |
|---|---|---|
| Q4-1 | 두 파일 단독 | `node --test web/flags.test.js web/guestTooYoungBranch.test.js` **3/3 rc=0 · 23 이름 집합 동일**(flags 18 + GT 5) · 집합 해시 적음 |
| Q4-2 | 뮤턴트 다시 전부 | qa-Q3 목록 11 + 새 몫을 **현 파일로** 다시: QA3 · QA3-L · **QA3-O** · QA3-C · **QA3-LS** · MU-TL2b · MU-N1 · MU-N2 · **X-SHADOW** · X-MINAGE → 전부 KILLED 이고 **죽인 시험 이름**이 적힌다(기대: QA3-O · QA3-LS = `_resetFlags 가 저장소 오버라이드…` · X-SHADOW = GT0 · GT1 은 주석 제거 소스라 그림자를 안 집음) · X-NOOP 은 「시끄러운 오탐」 이름 붙은 예외 1 그대로 · 집계 == 이름 수(INVALID 0) · 사본 복원 바이트 동일 |
| Q4-3 | ★스캐너 대조(`stripJs`) | ⓐ **절대수**: `web/join.js` 의 주석 · 문자열 · 정규식 리터럴 수를 `stripJs` 와 **다른 방법**으로(예: `node --check` 는 못 세니 손 목록 + 정규식 리터럴 줄 전수 grep) 세어 나란히 · 정규식 리터럴 안에 `'` `"` `` ` `` `/*` `//` 가 든 줄 수(지금 값) ⓑ 뮤턴트 셋 = RX-Q(함수 앞에 `const r = /'/;`) · RX-C(함수 앞에 `const r = /[/*]/;`) · TPL(함수 앞에 `` `${a ? `x` : 'y'}` ``) → 각각 **시끄럽게(던짐 · GT0~GT2 빨강) / 조용히 초록** 으로 분류 ⓒ 조합 RX-Q + X-SHADOW 처럼 **오판 + 실결함**이 겹친 판이 조용히 초록인지 |
| Q4-4 | 창 | GT1 은 실시계(`new Date().getFullYear()`)를 쓴다 — `ageOf` 장치 단언이 있어 해 경계에서 틀리면 **시끄럽다**는 것을 한 줄로 확인(시계 고정 판 1 회면 족함) |
| Q4-5 | 고아 | 3 회 전후 `chrome-headless-shell` · `guestTooYoungBranch` node 프로세스 수 · 새로 남은 것 **0**(qa-Q3 새 발견 3 의 구판 고아는 이름만 적고 qa 가 죽이지 않는다 — 남의 PID) |
| Q4-6 | 영향 | qa-Q3 영향 6(flags · configReadOnce · discoveryBlocks · selfBirthAge · v2CoupleDoor · v2ShareButton) rc=0 |

- **VERIFIED** = Q4-1 · Q4-2 · Q4-5 · Q4-6 충족 ∧ Q4-3 에 「하나짜리(조합 아닌) 뮤턴트가 조용히 초록」 0. 조합만 조용하면 = **받음 · 알려진 한계** — CM 전에 GT 파일 머리 「못 보는 것」 줄에 그 조합 이름을 한 줄 더한다(Sonnet · qa 다시 안 거침 · 주석만).
- **멈춤(→ 나)**: 하나짜리 뮤턴트가 조용히 초록 · Q4-1 이름 집합이 회차마다 다름 · 새 고아 1 이상.

### 2-2. (2) G28 — **돌린다**

- 근거: 0403 §6 「Q2 **코드** 커밋이 있을 때만」 의 「코드」 를 내가 정의 안 했다(내 결함 · 같은 계열 = 기준 글에 관측 대상을 안 붙임). 지금 정한다: **G 의 대상 = 「실행되거나 `npm run qa` 가 읽는 파일」 의 커밋** — 시험 파일은 들어가고 `.Lumi_doc/` · `_workspace/` 만 빠진다. 0390 선례(G21 → G22 · 시험만 고친 뒤 전체 G)와 같다. CM 끝 조건 「`HEAD^{tree}` == G 트리」 도 G 없이는 못 선다.
- 대체(G 생략) 안 받는 이유: 영향 시험 단독 rc=0 · qa-Q3/Q4 가 보는 것 = 두 파일 + 영향 6 · **안 보는 것 = 전수 판의 자원 경합(브라우저 판 둘이 더해진다 · (169)(172) 시간초과 계열) · `npm run qa` 스캐너 · flow-qa 파일 셈 · skip 집합**. 그 넷이 G 만 보는 축이다.
- 받는 기준(두 판 · 혼자 · 원자료 `_workspace/0404/G28p/`):

| 칸 | 기준 |
|---|---|
| 트리 | worktree-tree == CM 뒤 `HEAD^{tree}` |
| tests | **3309** = 3302 + 7(`grep -cE "^\s*test\("` 셈: `web/flags.test.js` 16 → 18 = +2 · `web/guestTooYoungBranch.test.js` 새 5) · pass **3304** · fail 0 · skip **5** = `_workspace/0402/G27p/skip5-expected.txt` 와 같은 집합(GT3 · GT4 가 skip 이면 = 빨강 · playwright 있음) |
| 이름 | G27 `run1/names.txt` 대비 **더해짐 = 정확히 7**(`_resetFlags 가 캐시 플래그를 기본값으로 되돌린다` · `_resetFlags 가 저장소 오버라이드(lumi:flagOverrides)를 비워 기본값으로 되돌린다` · GT0 · GT1 · GT2 · GT3 · GT4 전체 이름) · **사라짐 0** = CM 개명 목록 「0」 과 1:1 |
| qa | ✖ 0 · PASS/WARN/SKIP 수가 G27(39/10/3)과 다르면 줄마다 이름 |
| flow-qa | `web/` 329 → **330** · 후보 139 → 139 또는 140(새 파일 1 · 어느 쪽이든 이름) |
| 두 판 동일 | names · flow 동일 · test.txt 시간 정규화 diff 의 ok/not ok 줄 0 |
| (206) 덤 | 두 판 `test.txt` 의 `cleanup.ok=false` 줄 0 ∧ `attempts=` 값 ≥ 3 줄 0(수를 적는다 · 1 이상이면 (206) 다시 엶) |
| 고아 | 판 뒤 새 `chrome-headless-shell` 0 |

### 2-3. (3) CM 몫 · push

| 커밋 | 파일 | 머리 |
|---|---|---|
| C1 | `web/flags.test.js` | `[test] _resetFlags 잠금 — 캐시 · 오버라이드 · 저장소 키(208 · QA3 · QA3-O · QA3-LS)` |
| C2 | `web/guestTooYoungBranch.test.js` | `[test] 손님 tooYoung 갈래 잠금(GT0~GT4 · MU-TL2b · X-SHADOW)` |

- 겹침 0(파일 단위) · 개명 목록 0 · qa-Q4 VERIFIED 뒤 · `git add` 는 파일 이름으로(⛔`-A`).
- **push: 문안 그대로 `git push origin 0c3670b:main`.** K-029 행 = 「대상 해시 고정 · 뒤 로컬 커밋 무관」 이고 Kenny 는 「커밋 40 개」 로 묻는 중이다 — 대상을 바꾸면 물은 것과 올리는 것이 달라진다. C1 · C2 는 **다음 push(push 3)** 로 미룬다(사이트 영향 0 · 급할 것 없음). `[KENNY-아침]` 새 줄 **없음**.
- ★K-031 ① 일 때만 갈림: `legal.json` 커밋은 HEAD 꼭대기에 얹히므로 그 push 는 도착 `[doc]` · C1 · C2 를 같이 싣는다(0403 §4 ⑦ 「②를 그 자리에서 다시 잰다 · 다시 묻지 않는다」 가 이미 덮는다 — 더해지는 것은 감독 문서와 시험 파일 = 사용자 화면 0 · 배포 표면 계산 불변(`legal.json` 1)). 순서: 답이 **G28 시작 전**이면 `legal.json` 커밋을 CM 뒤에 얹고 **G28 두 판이 RULES 17 판을 겸한다**(대상 = G28 트리) · **G28 뒤**면 0403 §4 ⑦ 그대로(전수 한 판 + qa 한 판). ⛔C1 · C2 를 미커밋으로 둔 채 `legal.json` 판을 돌리지 않는다(작업 사본 ≠ 커밋 트리).

### 2-4. (4) Q2-WT · Q2-RW 지시문 · 순서

상한 = Opus 동시 2 · 전체 3 · 브라우저 1 · G 혼자 · 행 프롬프트 첫 줄 = 0401 §5 그대로(임시 삭제는 `node tools/tmp-rm.mjs` 만).

| 단 | 행 | 모델 | 브라우저 | 지시(행 프롬프트에 그대로) |
|---|---|---|---|---|
| 0 | W0¹⁰ | 메인 | — | 도착 커밋(이 판정서 · 0403 머리 닫힘 · §3-3 정정 · STATE · OPEN-1) → `node --test tools/measure/0224-guard.test.mjs` 단독 · `npm run report-check` |
| 1 | **qa-Q4** | Opus | 1(GT3 · GT4) | §2-1 표 Q4-1~Q4-6 · 사본 `C:\tmp\lumi-qaq4-*` · 끝나면 `node tools/tmp-rm.mjs` · 원자료 `_workspace/0404/qa-Q4/` · `verdict.txt` 첫 줄 = VERIFIED / UNVERIFIED |
| 1 | **Q2-WT** | Opus | 0 | 「(206) 첫 칸 · **쓰기 0**(저장소 · `C:\tmp` 둘 다). `_workspace/0400/G26p/run{1,2}/test.txt` · `_workspace/0402/G27p/run{1,2}/test.txt` 네 파일에서 `cleanup.ok=` 줄 · `attempts=` 줄을 **파일마다 따로** 센다(grep 수 · 줄 원문 전부를 `_workspace/0404/Q2-WT/lines.txt` 에). 다시 여는 조건 = `cleanup.ok=false` 1 줄 이상 ∨ `attempts` 값 ≥ 3 1 줄 이상. ★잣대 대조 먼저: 0400 §4 의 원자료 세 줄(`_workspace/0390/G21/p2-test.txt:1327` 등)에 같은 grep 을 대어 **그 셋이 잡히는지** 보인다(안 잡히면 grep 이 죽은 것 → 멈춤). 결과: 네 파일 × (ok=true 수 · ok=false 수 · attempts 최댓값) 표. 조건 0 이면 「보류 그대로 · 설계만」 한 줄 · 조건 1 이상이면 진단 행 설계(실패 순간 `attrib` · 핸들 목록 한 줄)를 **적기만**(코드 0) 하고 멈춤.」 |
| 2 | CM | 메인 | — | §2-3 C1 · C2(qa-Q4 VERIFIED 뒤 · 조합 한계면 머리 주석 한 줄 먼저) |
| 3 | **G28** | 메인 | 혼자 | §2-2 표 · 두 판 |
| 4 | **Q2-RW** | Sonnet → 나 | 1 | 「RW+ 입구 셋 판 PNG. 화면 = ⓐ 설정 「내 리포트」 행 ⓑ 사람 탭 「오늘의 관계」 행 ⓒ 사람 상세 「{이름}의 오늘 보기」 · 뷰포트 360×640 · 390×844 = **6 장** · `npm run dev`(목 백엔드) · 상태 고정(`lumi:anonId` · 시계 · 저장된 사람 1 · `fixedContextOptions`) · 같은 6 장을 2 회 떠 **수 · 치수 · DOM 글자 목록**이 같음을 보인다(PNG 바이트는 비교 안 함 — 렌더 비결정) · 장마다 그 자리 컴프 아트보드 id(`node tools/comp-coverage-matrix.mjs` 로 찾음 · 못 찾으면 「판 없음」) 와 화면 글자 목록을 옆에 · 원자료 `_workspace/0404/RW/`. push 2 가 이 행 **시작 전** 실행됐으면 같은 6 장을 프로덕션(`/` → `#/…`)에서 한 벌 더(콘솔 오류 수 같이) · 아니면 로컬만 + 「프로덕션 0」 한 줄. 판정은 내가 한다(행은 수락 · 반려 말 0).」 |
| 5 | 0405 | 메인 → 나 | — | 패킷 = qa-Q4 · Q2-WT · G28 · RW 원자료 경로 + Kenny 답(있으면) |

- 왜 이 순서: 브라우저 1 이라 qa-Q4(GT 실렌더) · G28 · RW 가 겹칠 수 없다 · qa-Q4 → CM → G28 이 임계 경로라 먼저 · Q2-WT 는 브라우저 0 이라 qa-Q4 옆(Opus 2) · RW 는 화면 수락만이라 맨 뒤(push 2 가 그 사이 나가면 프로덕션 판을 같이 얻는다).
- 멈춤 칸(→ 나): §2-1 멈춤 셋 · Q2-WT 잣대 대조 실패 또는 다시 여는 조건 1 이상 · G28 이 §2-2 어느 칸이든 어긋남 · RW 가 화면 하나라도 못 엶.

### 2-5. (5) 문서 정정 · 상태 줄(이 판정에서 직접 씀)

- **0403 §3-3** 정정 줄 · 머리 `상태: 닫힘`(이 판정).
- **OPEN-1 (208)** 문면 정정 + 처분 줄 · **(206)** 상태 줄 · **(207)** 상태 줄 · **(191)** ⓔ TMP2′ 닫힘 줄. (204) · (205) 손 0.

### 2-6. (6) 다음 단 — 이 묶음 뒤 품질 잔여

- 0400~0403 에서 등재한 블록 기준 남은 것: (206) = Q2-WT 결과에 달림 · (207) = K-032 · (201) = deny-guard 답 · (197)(198)(202) = 1 차 오픈 정책 묶음 / design.md 개정 때(보류 · 이 묶음 몫 아님) · (200) = 감독 산문 대조(코드 0 · 내 몫) · (191) = ⓒ · ⓕ 처분 남음(내 몫 · 문서). ⇒ **코드 트랙 품질 잔여 = 0**(Q2 끝나면).
- 그래서 0405 는 **「Kenny 답 대기」 한 장**으로 정리한다: ① 답별 첫 작업 표(0403 §5 그대로 + push 3 에 C1 · C2 · Q2-207 이 묶인다는 줄) ② 대기 중 코드 트랙 행 0 · 감독 문서 몫 둘((200) 산문 대조 · (191) ⓒⓕ 처분)만 ③ (206) 이 다시 열리면 진단 행 하나가 예외.

## 3. 받음 · 이름 붙은 차이

### 3-1. Q2-QA3 가 멈춤 칸을 넘어 이어간 것 = 받음

- 0403 §6 멈춤 칸 「Q2-QA3 시험이 HEAD 에서 빨강 안 남」 이 섰는데 행이 멈추지 않았다. 멈췄다면 나는 「전제가 틀렸다(코드는 이미 비운다) → 뮤턴트로 울림을 보여라」 라고 했을 것이고 행이 한 것이 정확히 그것이다(qa-Q3 QA3 KILLED · 이름으로). 결과 받음 · ★뿌리는 내 전사 오류(E2)다 — **뮤턴트 이름의 설명(「X 를 안 하면 산다」)을 현재 결함(「X 를 안 한다」)으로 옮겨 적었다.** 다음 판정부터 생존 뮤턴트를 블록으로 올릴 때 제목 꼴 = 「<뮤턴트> 생존 — <그 줄>이 무잠금」.

## 4. 디자인 · Kenny

- **디자인**: 없음(RW 는 기존 화면 수락 심사 · 새 자리 · 새 글자 0).
- **Kenny `[KENNY-아침]`**: 새 줄 없음(0403 §5 넷 그대로 · 블로킹 0).
- **`[총괄 확인]`**: ① push 2 대상을 `0c3670b` 로 두고 C1 · C2 를 push 3 으로 미룬 것(§2-3) ② K-031 ① 이면 그 push 에 도착 문서 · C1 · C2 가 같이 실리는 것(사용자 화면 0 · 다시 안 묻는다) ③ 시험만 바뀐 커밋에도 G 를 돌린다는 정의(§2-2 · 앞으로의 기본값).

## 5. 금지

- ⛔push · 배포 · 서버 · 훅 변경(K 답 전) · `legal.json`(K-031 답 전) · 세 길 나이 문 로직(K-032 답 전).
- ⛔`web/flags.js` 손(이번 묶음은 시험만 · `_resetFlags` 는 이미 옳다) · `FLAGS_FETCH_TIMEOUT_MS` · 정상 판 상한 3,500.
- ⛔0393~0404 커밋 amend/rebase · `git stash` · `git add -A` · `C:\tmp` 를 `tools/tmp-rm.mjs` 밖으로 지우기 · `lumi-recover` 손.
- ⛔qa-Q3 새 발견 3 의 남의 고아 PID 를 행이 죽이기(메인이 출처 확인 뒤).

## 6. 못 본 것 · 지표

- 못 본 것: qa-Q3 `raw-*` 원문(verdict 만) · Q2-LK 의 23/23 · 3 회 · 사본 뮤턴트 원자료(패킷 글만 · 이 판정이 qa-Q4 를 시키는 이유) · `stripJs` 를 `web/join.js` 전문에 대어 본 것 0 · G26 · G27 `cleanup.ok` 줄 셈(Q2-WT 몫 · 일부러 안 셈 = 관측 위치 분리) · Q2-TMP `before.txt` · `after.txt` 원문(raw.txt 머리 · 꼬리만) · `C:\tmp` 남은 파일 18 의 처분(폴더만 셌다 · 파일은 TMP2′ 범위 밖으로 읽음) · OPEN-1 112 블록 전수 상태(§2-6 은 0400~0403 등재분 + 아는 보류만) · 화면 PNG 0 · 프로덕션 · 실기기.
- 지표: 트리거 A(중간 판정) 1 · 뒤집힘 0 · 새 K 0 · 디자인 0 · 내 결함 2(E2 전사 · §2-2 「코드」 미정의) · 예상 E1~E3 맞음 3.
