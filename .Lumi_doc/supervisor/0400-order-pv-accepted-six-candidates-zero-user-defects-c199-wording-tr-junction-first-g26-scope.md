---
seq:        0400
방향:        order
트랙:        코드
선행:        0399
발신:        2026-11-03T03:04+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-03T03:04+0900`(`git rev-parse --short HEAD` = `8e7a40f` · `git rev-list --count origin/main..HEAD` = **27** · `git diff --name-only origin/main..HEAD | wc -l` = **103** · `git log --oneline 5915514..HEAD` = 2 줄(둘 다 `[doc]` 0399) · PV PNG **44 장 중 내가 연 것 24**(§2-0 목록) · `results.json` · `results2*.json` · `server.log` 6 줄 · `_workspace/0399/FL/fl-race.json` · 컴프 판 `_workspace/design/RC29-S/20a-board.png` · `20b-board.png` · `RC30-T/21b-board.png` · 코드 `web/ui/birthField.js:40-100` · `web/ui/BirthPicker.js:380-510` · `web/screens/v2-couple-steps.js:726-759` · `web/screens/v2-skeleton-bits.js:85-104` · `web/app.js:3039-3057` · `:8525-8527` · `web/flags.js:183` · `tools/round-walk.mjs:905-935` · `locale/kr/config.json:14-20` · `tools/tmp-rm.mjs:1-60` · `i18n/ko.json:488-498` · `i18n/vi.json:493` · ★내 재현 둘 = 스크래치패드 `repro4.mjs` · `repro2.mjs`(dev 서버 `--port 5391` · 저장소 쓰기 0 · 끝나고 그 서버 프로세스 하나 종료 · 아래 §2-1 ④ · ②) · `ls -d /c/tmp/lumi-*` = 35(폴더 21))
상태:        닫힘
닫힘사유:     0401(2026-11-03T05:10) — G26 VERIFIED(사라진 이름 2 = C199 개명 · flow-qa 델타 2 줄 = 의도) · TR · C199 · RWc 닫힘 · §9 push 문안은 0401 §6 으로 갈음(대상 `f13e0cb`)
다음보고:     0401
읽은시각:     2026-11-03 03:11
---

# 판정 0400 — **PV 화면 수락**(K-029 체크 ④-b 충족) · 깨짐 후보 6 = **사용자 결함 0**(④ 「2012」 = 하네스가 연도 select 의 6 번째 항목을 고른 것 · 내 재현 6/6 에서 실제 입력은 1995 로 선다) · 이 회차가 새로 본 것 2 = (204) 상대 생일 칸 자동 점 없음 · (205) 설정 응답이 느리면 빈 화면 — 둘 다 이미 라이브 · push 막지 않음 · FL = 경합 없음 · WT = R 재부착 해석 받음 · C199 글자 확정 · TR 지시 · G26 범위 = 파일 넷 묶음 + 커밋 셋

> 트리거 = C(디자인/화면 수락 · 0399 §5 단 1 PV) + A(FL · WT 처분) · 야간 자율 모드(총괄 §58: PV · FL · WT 즉시 · TR · C199 승인 · G26 잠금 조건). Kenny 질문 0 · push · 배포 · 서버 · 훅 = `[KENNY-아침]`.

## 1. 예상(패킷만 읽고 PNG · 코드를 열기 전에 적은 것) ↔ 실제

| # | 후보 | 예상 | 실제 | 내 모형의 어디가 |
|---|---|---|---|---|
| E1 | ① fullPage 탭바 중간 | 하네스 한계(고정 요소 + 전체 페이지 캡처) | **맞음** — 설정 · 사람 상세 · 리포트 셋 다 문서 높이 > 창 높이인 판에서만 · 창 크기 캡처(`*-viewport`) · 짧은 화면은 맨 아래 | — |
| E2 | ② 온보딩 첫 화면 달력 | 컴프에 있는 상태 · 스크롤로 닿으면 수락 | **맞음 · 단 원인을 틀리게 짐작했다** — 나는 「자동 포커스로 펼쳐진다」 고 봤는데 재현에서 `activeElement = BODY`(포커스 0) · 패널은 **처음부터 펼침**(빈 칸의 17 계열 판 그대로 · 높이 390 · y 272~662) · 이름 행은 3 틀 모두 첫 화면 묶음 뒤 · 끝까지 스크롤하면 두 행 + 방침 링크 + 묶음 위 여백이 다 보인다(`bottom-360x640.png`) | 「펼친 이유」 를 포커스로 단정했다 — 판 20b 는 **날을 고른 뒤** 판이고 빈 칸 판은 앞 판이다 |
| E3 | ③ 접힌 행 시 값 빈칸 | 하네스 | **맞음 · 근거가 바뀜** — 상대 칸 판은 하네스가 시 select 를 **아예 안 건드렸다**(아래 ④ 와 같은 뿌리 · 재현에서 상대 시 select `v=""`) · 온보딩 판은 qa-SS2 · FV2 실측(값이 선다)이 이긴다 | — |
| E4 | ④ `19950815` → `2012.08.15` | 50/50 — 하한 깎기나 마스킹 | **하네스** — 상대 칸의 **첫 `select` 는 시 select 가 아니라 달력 패널의 연도 select** 이고 그 옵션 `["", "2016", "2015", "2014", "2013", "2012", …]` 의 **index 5 = 2012**. 하네스가 「첫 select · index 5」 로 시를 고르려다 연도를 고른 것(→ `onSelectChange` → `commit()` 이 `2012.08.15` 를 쓰고 접는다 · 칸 포커스 고리 그대로 = PNG 와 같다). 실제 입력 재현 **6/6**(360×640 · 360×800 · 390×844 × 손으로 치기 · fill): 칸 글자 `19950815` · 연도 select `1995` · 월 `8` · 시 `""` | 코드가 깎는 길을 찾았는데 없었다 — `birthField.js` 순수 함수 `formatBirthDigits('19950815')` = `1995.08.15` · `digitsToISO` = `1995-08-15` |
| E5 | ⑤ 다크 밝은 라벤더 행 | 판에 다크가 없다 · 섬으로 받은 것 | **맞음** — (196) 블록 「v2 다크 디자인 = 1차 오픈 밖 · v1 화면에 선 v2 조각」 · EN-B 「섬」 · 라벨 대비 11.96 · 판 21b 는 라이트만 | — |
| E6 | ⑥ relation=date → 「친구」 | 시드 값 | **맞음** — 사람 관계 enum 은 `friend · partner · work · group` 넷(`web/app.js:3045`) · `date` 는 없는 값 → `personRelationLabel` 기본값 「친구」 · 「개」 = 띠 | — |
| E7 | 이 회차가 새로 볼 것 | 0 | **틀림 — 2** · §2-2 O1 · O7 | 후보 목록만 보면 후보만 본다 — PNG 를 직접 열어 판과 대니 나왔다 |

## 2. PV 화면 수락

### 2-0. 내가 연 PNG(24/44 · 나머지 20 은 같은 화면의 다른 틀)

`couple-partner-values-360/390` · `couple-fold-valued-360/390` · `couple-partner-folded-390` · `onboarding-fold-valued-360` · `onboarding-values-viewport-360` · `onboarding-folded-viewport-360/390` · `onboarding-folds-open-360` · `onboarding-lunar-360` · `people-390` · `people-dark-390` · `people-detail-390` · `settings-360` · `settings-gender-open-390` · `curious-from-4d-390` · `board-lens2-leapunknown-390` · `report-lunar-390` · `report-leapunknown-360` · `room-waiting-390` · `today-390` · `today-step3-tarot-360` + 내 재현 `load-*`/`bottom-*` 6 장(스크래치패드). 판 대조 = 20a · 20b · 21b 세 장.

### 2-1. 후보 6 처분

| # | 처분 | 근거 · 조건 |
|---|---|---|
| ① | **수락(하네스)** | 전체 페이지 캡처의 고정 탭바 위치 = 캡처 순간 창 아래 · 실화면 문제 아님 · 다음 PV 하네스는 전체 페이지 판에 `position:fixed` 를 `static` 으로 바꾸지 말고 **창 크기 판을 짝으로** 찍는다(이번에도 `*-viewport` 가 그 일을 했다) |
| ② | **수락 · 이름 붙은 차이 D-17-open**(새 · D-20d 와 같은 계열) | 빈 칸 첫 화면 = 달력 펼침(17 계열 판 · 0360 대 「안 B」 — 날을 고르면 접힌다 · 20b 는 그 뒤 판) · 360×640 · 360×800 · 390×844 셋 다 「부르는 이름 (선택)」 행이 묶음 뒤 · **스크롤로 닿음**(문서 높이 1033 · 묶음 위 여백으로 맨 아래 행이 안 가려짐 · 막다른 길 0) · 이름 · 시 둘 다 선택 칸이라 첫 화면 밖이어도 「시작하기」 는 막히지 않는다. 다시 여는 조건 = 「이름 칸이 있는 줄 몰랐다」 류 사용자 관찰 1 건 |
| ③ | **수락(하네스)** | 상대 판 = 하네스가 시 select 를 안 건드림(④ 와 같은 뿌리 · 재현 시 `v=""`) · 온보딩 판 = qa-SS2 · FV2 실측(시 값이 접힌 행에 선다)이 원자료 · 다음 PV 는 시를 **화면 손으로**(접힌 행 누름 → 시 select 를 클래스 `v2-couple__hour-select` · 온보딩 시 select 로 집어) 고른다 |
| ④ | **수락(하네스) · 사용자 결함 0** | §1 E4 — 고침 행 없음 · C199 와 묶을 것 없음 · ⚠️같이 본 것 하나는 결함 후보로 따로 연다 → (204)(§2-2 O1) |
| ⑤ | **수락 · 이름 붙은 차이 D-EN21b-dark**(새 · 「섬」 을 이름으로) | 다크 v1 화면 위 v2 조각 = 라이트 판 색 그대로 · 대비 11.96 · v2 다크 디자인은 1차 오픈 밖((196)) · 눈으로는 튀지만 읽힌다 · 다시 여는 조건 = v2 다크 토큰 블록을 여는 회차 |
| ⑥ | **수락(시드)** | §1 E6 — 없는 enum 값의 기본값 「친구」 는 설계대로 · 다음 PV 시드는 `partner` |

### 2-2. 후보 밖에서 본 것(이름 · 처분)

| # | 본 것 | 처분 |
|---|---|---|
| O1 | **상대 생일 칸에 자동 점 넣기가 없다** — `19950815` 를 치면 그대로 `19950815`(재현 6/6 · `v2-skeleton-bits.js:90-96` 은 `maxLength 10` 만 · `formatBirthDigits` 는 v1 화면 넷과 `BirthInput` 만 씀) · 판 20a 채운 판은 `1997.07.15` · 읽기는 맞다(`digitsToISO` 가 점을 무시) | **(204) 새 · 열림 · push 막지 않음**(7e 부터 라이브 · 이번 웨이브가 만든 것 아님 · 값은 옳게 읽힌다) · 고침 = 다음 기능 행(§9 밖 · 이번 G26 범위에 안 넣는다 — 넣으면 칸 글자를 보는 시험 전수가 흔들리고 G26 이 두 갈래가 된다) |
| O2 | 리포트 화면 머리에 뒤로 단추 · 제목이 없다(설정 21a 에서 들어옴) | **못 본 것으로 둠** — 판(11 장 리포트 아트보드)을 이번에 안 열었다 · 탭바 「설정」 으로 나갈 수 있어 막다른 길 0 · 다음 화면 회차 첫 물음 |
| O3 | `pv-room-waiting-360` 콘솔 400 1 건 | 받음 · 하네스 시계 2026-08-05 고정 ↔ 목 서버 방의 날 ±1 일 거름(`tools/round-walk.mjs:919-920` 주석이 같은 사실) · 화면은 코드 `209376` 까지 섰다 · 이번 웨이브 무관 |
| O4 | 사람 탭 거르기 칩 「동료 · 모임」 ↔ 판 21b 「회사 · 가족」 | 받음 · 어휘 정본 = i18n(정본 갈래 ③) · 판은 21b 행 한 줄이 대상 · 칩은 4c 그대로 |
| O5 | `board-lens2-leapunknown` ACT-FAIL(클릭 30 초) | 받음 · 캡처는 질문 고르기 화면 + 윤달 사유 줄(BD 대상)이 섰다 · 다음 걸음 화면은 못 봄(못 본 것에 적는다) |
| O6 | 사람 상세 「지난 7일 케미」 꺾은선 위 숫자 `1` · `53` | 받음 · 이번 웨이브 무관(7 일 곡선 기존) · 숫자 `1` 이 점수인지 축 표지인지 이번에 안 가렸다 → 못 본 것 |
| O7 | (FL 원자료에서) 설정 응답을 4 초 늦추면 그 4 초 동안 **본문이 빈 화면**(`fl-race.json` delay 4000 `early.body = ""`) · `web/flags.js:183` fetch 에 시간 제한 0 | **(205) 새 · 열림 · push 막지 않음**(기존 · 이번 push 와 무관) · 같은 블록에 「설정 fetch 실패 → 기본값 false → `#/couple` 이 v1 로 감」 을 적는다(경합 아님 · 실패 폴백) · 처분 = 1차 오픈 품질 묶음 |

### 2-3. 수락 판정

- 착지 화면(입구 셋 · 성별 칩 · 접힌 행 · 값 든 접힌 행 · BD 사유 줄 · 리포트 음력 · 윤달 몰라요)이 판(RC29-S · RC30-T · RC31-U 수락 판)과 자리 · 글자 · 위계에서 어긋난 곳 **0** · 이름 붙은 차이 +2(D-17-open · D-EN21b-dark) → **수락**. ⇒ K-029 체크 ④-b **충족**.
- ⚠️수락의 범위: 목 백엔드 · 하네스 시계 · Chromium · 360/390 두 폭 · 실기기 0 · 프로덕션 0.

## 3. FL — 처분

- **경합 없음 · 받음**: 냉시작 `#/couple` 지연 0 · 4 초 × N=3 · v1 그려진 적 0/12 · `app.js:8525-8527` boot 가 `await loadFlags` 뒤에 화면을 그린다. 이론상 틈 = 설정 fetch 실패/`!ok` → 기본값 false → v1 = **경합이 아니라 실패 폴백** → (205) 에 같이 적는다(v1 은 동작하는 화면 · 사용자 막힘 0).
- `tools/round-walk.mjs:915-916` 주석 = **낡음 확정** — 고침 = 주석만(행 RWc · §8). 오버라이드는 **지운다가 아니라 남긴다**: 설정 값과 무관하게 「켜진 뒤의 길」 을 고정하는 핀이라 측정과 대상을 가른다(설정이 다시 false 가 돼도 걷기 뜻이 안 바뀐다). 주석이 그 이유를 말하게 한다.
- 못 본 것(받음 · 다음 FL 이 필요하면): 완전 새 사용자의 온보딩 → `#/couple` 길 · 설정 실패 화면 PNG.

## 4. WT — 처분

- **해석 받음**: 원자료 셋(`_workspace/0390/G21/p2-test.txt:1327` · `0397/G24p/run2/test.txt:1335` · `0398/FX/diff86.txt:24`)이 모두 `cause=R-reattach rAtFail=1 attempts=1 cleanup.ok=true` = 첫 `attrib -R` + 지우기에 성공 → 핸들 잠금이 아니라 **읽기 전용 속성 재부착**. 정리 경로(`tools/_worktree-run.mjs:205-250`)는 이미 그걸 견딘다 — 누수 0 · 시험 영향 0.
- 원인 순위(받음): ①Drive 동기화 R 재부착 ②Defender ③전수 부하 중 자식 git · 파일 감시 ④`head` 류 = 수동/에이전트 worktree(자동 정리 밖).
- **재현 설계 실행 = 보류**(기능 · 저장소 안전에 영향 0 · 정리 경로가 흡수). 다시 여는 조건 = `cleanup.ok=false` 1 건 또는 `attempts ≥ 3`. 그때 할 것 = 실패 순간 `attrib` · 그 경로 핸들 목록을 정리 로그에 한 줄로 찍는 진단 추가(코드 손이라 그 회차 행).
- `head` 류(수동 worktree): 만드는 길이 자동 정리 밖이라는 사실만 (206) 에 적는다.

## 5. deny-guard — `C:\tmp` 직접 삭제 막기(제안)

- 문안 · 예외 · 시험 = `_workspace/0399/deny-guard-tmp-delete-proposal.md`(규칙 `tmp-delete` · 막는 꼴 D1~D7 · 통과 = `node tools/tmp-rm.mjs <절대경로>` 하나 + 스크래치패드 · 경로를 모르면 막음).
- 처분 = **`[KENNY-아침]`**(훅 = 설정 변경 · K2) · 선행 = TR VERIFIED(통과 길이 하나뿐이니 그 길이 안전해야 한다) · 총괄이 아침 보고에 넣는다.

## 6. C199 — 글자 확정(Brand Bible §4 직관성 · §5 금칙 대조)

| 키 | ko | 언제 |
|---|---|---|
| `birth.invalid`(값 바꿈) | **생년월일을 확인해 주세요** | 형식 틀림 · 없는 날(2월 30 일) · 연도 하한(1900 앞) |
| `birth.future`(새) | **오늘 이후 날짜는 넣을 수 없어요** | 미래 |
| `birth.underMin`(새) | **만 {age}세 이상만 넣을 수 있어요** | 위젯 하한(`DEFAULT_MIN_AGE` 10) 미달 — **상대 · 친구 · 소개팅 상대 칸만** |

- ★「나」 칸(온보딩 · 설정 · 손님 합류 본인)은 10 세 미달도 **그 경로의 기존 나이 문장이 이긴다**(`birth.tooYoung`「Yeona는 만 {age}세 이상만 이용할 수 있어요」 · 손님은 JG 나이 문) — 지금은 5 세 「나」 가 「미래 날짜」 를 본다(`selfBirthVerdict` 가 하한 10 미달을 `'invalid'` 로 돌림 · `birthField.js:92-95`). 고친 뒤 「나」 의 미래 = `birth.future`.
- vi: `birth.future` · `birth.underMin` = `[VI-TODO] …` · 기존 `birth.invalid` vi 값의 「(không dùng ngày trong tương lai)」 도 같은 거짓이라 `[VI-TODO] Hãy kiểm tra lại ngày sinh` 로(1차 오픈 = ko).
- 금칙 대조: 세 줄 모두 §5 금칙 0 · 공포 · 단정 어휘 0 · 「확인해 주세요」 는 기존 어휘.
- `content/ko/legal.json` = 「미래 날짜」 0 건(grep) → **손 0**. 손이 필요해지면 그 줄만 `[KENNY-아침]`.

## 7. 다음 웨이브(실행 · 상한 = Opus 동시 2 · 전체 3 · 브라우저 1 · G 혼자)

★모든 행 프롬프트 첫 줄: 「임시 폴더 삭제는 `node tools/tmp-rm.mjs <절대경로>` 만(cwd = `C:\tmp`) · `rm -r` · `rd` · `Remove-Item` · 인라인 `rmSync` 금지(README §8-b 27 · (201))」.

| 단 | 행 | 일 | 모델 | qa | 같이 | 선행 |
|---|---|---|---|---|---|---|
| 0 | **W0⁶** | 도착 커밋(이 판정서 · 0399 머리 닫힘 · STATE · OPEN-1 · KENNY · `_workspace/0399/deny-guard-tmp-delete-proposal.md`) → `node --test tools/measure/0224-guard.test.mjs` 단독 · `npm run report-check` | 메인 | — | — | — |
| 1 | **TR** | §7-1 | Opus | — | C199 · RWc | W0⁶ |
| 1 | **C199** | §7-2 | Opus | — | TR · RWc | W0⁶ |
| 1 | **RWc** | `tools/round-walk.mjs:915-916` 주석만: 「`locale/kr/config.json` 은 `v2Share` · `v2CoupleDoor` 둘 다 true(`db5658e` 부터) · 오버라이드는 **설정 값과 무관하게 켜진 뒤의 길을 고정하는 핀**으로 남긴다(설정이 바뀌어도 걷기 뜻 불변) · 판정 0400 §3」 · 코드 줄 손 0 · `node --test tools/round-walk.test.mjs`(있으면) 초록 · diff = 주석 줄뿐임을 `git diff --stat` 로 | Sonnet | (G26 이 본다) | TR · C199 | W0⁶ |
| 2 | **qa-TC** | TR + C199 한 qa(§7-1 · §7-2 의 뮤턴트 전부 이름으로 빨강 · INVALID 0 · 집계와 이름 따로 뽑아 대조) | Opus | — | — | TR · C199 끝 |
| 3 | **CM** | 커밋 셋(§8) · 몫표 = 파일 → 커밋 · 중간 스냅숏 각각 `node --test` 영향 파일 초록(0399 §2-4 재발 막기 — 이번엔 중간 빨강 0 을 조건으로) | Sonnet | — | TMP2 | qa-TC VERIFIED |
| 3 | **TMP2** | §7-3 | Sonnet | — | CM | qa-TC VERIFIED(TR 몫) |
| 4 | **G26** | 두 판 · 혼자 · worktree-tree == `HEAD^{tree}` · 기대 = tests 3260 + 새 시험 수(CM 이 적은 절대수) · fail 0 · skip 5 같은 집합 · qa ✖ 0 · flow exit 0 · run1 ↔ run2 이름 diff 0 · ★측정기 주의(0399 E2): 이름 줄 수는 빨강 판이면 요약을 품는다 — 비교는 「시험 이름 집합」 으로 | 메인 | — | 없음 | CM · TMP2 끝 |
| 5 | **PT** | push 문안 다시 재기(§9) · KENNY K-029 대상 해시 칸 | 메인(Sonnet 가능) | — | — | G26 VERIFIED |

- 멈춤 칸(→ 나): TR 측정에서 **어떤 API 도 정션만 지우지 못함**(→ 도구 설계가 바뀐다) · TR 고치기 전 판에서 sentinel 이 지워짐(→ 지금 도구가 위험 · 모든 임시 삭제 즉시 멈춤 · 총괄 보고) · TMP2 단언 하나라도 어긋남(§55) · C199 호출부가 9 파일 밖에서 나옴(★덧 11-03: 주석 줄만 바뀐 파일은 호출부가 아니다 — `web/screens/v2-skeleton-bits.js:124` 주석 1 줄은 §8 커밋 2 에 등재 · 로직 줄이 9 파일 밖에서 바뀌면 여전히 멈춤) · G26 빨강.
- **이월(이번 G26 밖)**: 0399 RW+ 의 입구 셋 걷기 판 + PNG(PV 가 PNG 몫을 했다 · 걷기 자 추가는 다음 기능 묶음) · (204) 칸 점 넣기 · (205) 설정 시간 제한 · O2 리포트 머리 판 대조.

### 7-1. TR 지시문(Opus 구현 · 총괄 조건 그대로)

1. **먼저 잰다(고치기 전 · 코드 손 0)** — 가짜 대상만 쓴다(⛔진짜 저장소 · `node_modules` 를 가리키는 정션 금지):
   - `C:\tmp\lumi-tr-<날짜시각>-target\` 에 파일 5 개(이름 · 크기 고정) · `C:\tmp\lumi-tr-<…>-victim\` 안에 `fs.symlinkSync(target, victim\link, 'junction')`.
   - API 넷을 **각각 새 판**(판마다 대상 · 정션을 새로 만든다)에서: ⓐ `fs.unlinkSync(link)` ⓑ `fs.rmdirSync(link)` ⓒ `fs.rmSync(link)`(재귀 없음) ⓓ `fs.rmSync(victim, {recursive:true, force:false})`(지금 도구의 길). 각 판 출력 = API · 던짐 여부(코드) · 링크 남음 · **대상 파일 수 전 → 후** · Node 판(`process.version`).
   - 원자료 `_workspace/0400/TR/api-probe.txt`(판마다 한 줄 · 요약 줄 따로). ★「대상 파일 수가 줄어든 판」 이 하나라도 있으면 그 사실이 첫 발견 — 바로 멈춤 칸으로.
2. **고친다** — `tools/tmp-rm.mjs` 지우기 앞 단:
   - `lstat` 훑기(링크 안으로 안 내려감)로 안쪽 링크 목록 · 정션마다 ① `readlinkSync` 대상 경로 기록 ② 1. 에서 **링크만 지운다고 잰 API** 로 링크만 제거 ③ 그 대상의 파일 수(같은 훑기 · 링크 안 따라감)가 전 == 후 ④ 모두 끊은 뒤 다시 훑어 **링크 0** — 넷 다 맞을 때만 `rmSync`. 어긋나면 지우지 않고 종료 1 + 사유 이름(`link-target-changed` · `link-remains` · `link-unlink-failed`).
   - 대상이 접두 밖(저장소 등)이어도 **링크만** 끊고 대상은 세기만 한다(대상 쪽 쓰기 0).
   - 출력 = `끊음 n · 대상 보존 n/n · 지움 1 · 안쪽 링크 n · 파일 m`(절대수).
   - `:24-26` 「보증하지 않는다」 문장 → 지금 사실로(「안쪽 링크는 `rmSync` 전에 끊는다 · 끊는 API = 측정값 · 대상 파일 수 불변을 단언한다 · 못 보는 것 = 훑기와 지우기 사이 경합」).
3. **시험**(`tools/tmp-rm.test.mjs` · 가짜 대상만): sentinel 대상(파일 5) + 정션 든 사본 → 도구 실행 → sentinel 파일 5 그대로 · 사본 없음 · 출력 `끊음 1`. 뮤턴트(사본에서 · 원본 바이트 0 변경 · 돌린 뒤 지움): MU-TR1 끊기 단계 삭제 · MU-TR2 끊는 API 를 `rmSync(link,{recursive:true})` 로 · MU-TR3 ③ 단언 삭제 · MU-TR4 ④ 재훑기 삭제 — 각 **이름으로 빨강**. ★MU-TR1 이 sentinel 로는 안 울면(= 이 Node 판 `rmSync` 가 정션을 안 따라감) 그 사실을 시험 문장으로 들고, 울림은 「`끊음 n` 출력 · 링크 0 재확인 호출」 단언이 맡는다(규율: 안 울면 그건 잠금이 아니다 · 그 사실이 첫 발견).
4. 시험이 만든 `C:\tmp\lumi-tr-*` 는 시험 끝에 **도구 자신으로** 지우고, 남은 것 목록을 출력에 찍는다(0 이 수락).

### 7-2. C199 지시문(Opus 구현)

- `web/ui/birthField.js` 에 순수 함수 `birthReason(iso, {minAge, asOf})` → `'ok'|'invalid'|'future'|'underMin'`(판정 순서 = 지금 `isEligibleBirth` 순서 그대로 · `isEligibleBirth` 는 `birthReason(...)==='ok'` 로 다시 쓰되 **반환값 바이트 동일**을 시험으로) · `selfBirthVerdict` → `'ok'|'invalid'|'future'|'tooYoung'`(10 미달도 `tooYoung`).
- 사유 → 키 매핑은 **한 곳**(`birthErrorKey(reason)` · `invalid → birth.invalid` · `future → birth.future` · `underMin → birth.underMin`) · 호출부 9 파일(`web/app.js` · `join.js` · `screens/dating-entry.js` · `friend-entry.js` · `join-form.js` · `onboarding.js` · `v2-couple-steps.js` · `v2-curious-steps.js` · `v2-room-view.js`)이 그것만 부른다 · `BirthPicker` 는 `labels.invalid` 와 함께 `labels.future` · `labels.underMin` 을 받고, `invalid` 만 주고 둘이 없으면 **생성 때 던진다**(모르면 터진다).
- 「나」 경로 셋은 `underMin` 대신 기존 나이 문장 · 호출부별 처분 표(파일 · 줄 · 경로 종류 · 쓰는 키)를 `_workspace/0400/C199/callsites.txt` 에 절대수로.
- i18n = §6 표 · `{age}` = `DEFAULT_MIN_AGE`(상수에서 · 글자 `10` 하드코딩 0).
- 시험: 사유 넷 × 대표 날(미래 1 · 2023 생 상대 1 · 2월 30 일 1 · 1899 1 · 정상 1) · 「나」 5 세 → `tooYoung` 문장 · 상대 2023 → `underMin` 문장(「미래」 글자 0) · 뮤턴트 MU-C1 `future→invalid` · MU-C2 `underMin→invalid` · MU-C3 「나」 경로가 `underMin` 을 씀 · MU-C4 `isEligibleBirth` 순서 바꿈 — 각 이름으로 빨강.
- ⚠️영향 시험 찾기 = `birth.invalid` · `미래 날짜` · `isEligibleBirth` · `selfBirthVerdict` 를 **저장소 전체**(`web/` · `tools/` · `.claude/skills/`)에서 — (203) 처방.

### 7-3. TMP2 지시문(Sonnet · qa-TC VERIFIED 뒤에만)

- 대상 = `ls -d /c/tmp/lumi-*` 시작 목록 전수를 `_workspace/0400/TMP2/before.txt` 에 · 빼는 것 = `lumi-recover`(보호) · G · qa 원자료로 인용된 것(`_workspace/039*/` 에서 경로 grep 으로 확인 · 인용 0 인 것만) · 나머지 = 폴더 약 21(정션 든 14 포함) + 파일.
- 한 호출에 하나: `cd /c/tmp && node C:/kenny_work/260630_Lumi/tools/tmp-rm.mjs <절대경로>` · 각 줄 원문(종료 코드 포함)을 `_workspace/0400/TMP2/raw.txt` 에 · ★종료 코드 0 아님 · `대상 보존 n/n` 에서 n ≠ n · 저장소 `git status --short` 가 시작과 다름 — **하나라도 → 그 자리에서 멈춤**(§55 · 다음 항목 손 0 · 나에게).
- 끝 = `after.txt` · 지운 수 · 남긴 수(사유별) 절대수.

## 8. G26 범위 · 커밋 분할

| 커밋 | 꼬리 | 파일 |
|---|---|---|
| 1 `[tools] tmp-rm 정션 먼저 끊기` | TR | `tools/tmp-rm.mjs` · `tools/tmp-rm.test.mjs` |
| 2 `[web] 생년월일 오류를 원인별로(C199)` | C199 | `web/ui/birthField.js` · `web/ui/BirthPicker.js` · 호출부 ≤ 9 + 주석 1(`web/screens/v2-skeleton-bits.js:124` · 키 이름 정정 · 주석 외 변경 0) · `i18n/ko.json` · `i18n/vi.json` · 새/바뀐 시험 |
| 3 `[test] round-walk · flags 플래그 주석 정정` | RWc | `tools/round-walk.mjs`(주석만) · `web/flags.js:63`(주석만 · `v2CoupleDoor` kr = true · `locale/kr/config.json:17` · `db5658e` 2026-10-27) |

- ④ 고침 = **없음**(사용자 결함 0). 이 표 밖 파일이 diff 에 나오면 CM 멈춤.
- ★덧(2026-11-03 · CM §55 멈춤 처분): 표 밖 두 파일 = 주석 한 줄씩(qa-TC 확인 · 케빈 `git diff -U0` 재확인 · 주석 외 변경 0) → `v2-skeleton-bits.js` 는 커밋 2(C199 가 가른 키 이름) · `flags.js` 는 커밋 3(RWc 와 같은 사실 · 커밋 3 은 `web/` 를 건드리므로 꼬리 `[test]` 그대로 두되 본문에 `web/flags.js 주석` 명시). G26 트리 · 기능 영향 0 · 기대 시험 수 불변. 새 판정서 번호 없음.
- 꼬리말 모델명 = 그 행 실제 모델(0399 §2-4 오기 재발 막기 · Opus 행 = Opus).
- 커밋 순서 = 1 → 2 → 3 · 각 스냅숏 영향 시험 초록(중간 빨강 0 이 조건).

## 9. push 문안 갱신(K-029 · `[KENNY-아침]` · 실행 금지)

- ★**대상 해시 규칙**: 묻는 때 **G26 두 판 VERIFIED 면 대상 = 커밋 3 의 해시**(C199 = 사용자에게 거짓 문장을 고치는 고침이라 싣는 쪽이 낫다 · 뒤 `[doc]` 커밋은 실어도 무해하나 해시는 코드 끝으로 고정) · 아니면 **`5915514`**(0399 §3 그대로 · PV 수락으로 ④-b 충족).
- 지금 잰 값(03:04): `origin/main..HEAD` = **27 커밋 · 103 파일**(HEAD `8e7a40f` · 0399 의 25 + `[doc]` 2). 대상이 커밋 3 이면 = 27 + W0⁶ 도착 커밋 수 + 3 + 그 사이 `[doc]` — **묻는 때 `git rev-list --count origin/main..<대상>` · `git diff --name-only origin/main..<대상> | wc -l` 로 다시 재서** 문안의 「커밋 25 개(코드 7 …)」 를 바꾼다(코드 = 7 + 3 = 10 · 배포 표면 = `i18n/` 는 원래 실리는 정적 파일 · `api/` `sql/` `engine/` `locale/` `legal.json` 0 을 다시 grep).
- 사용자에게 보이는 변화 한 줄 더(대상이 커밋 3 일 때): 「생년월일이 틀렸을 때 나오는 안내가 원인별로 나뉩니다(미래 날짜 · 만 10세 미만 · 그 밖).」
- 되돌리기 ⑥ⓑ = `git revert --no-edit` 를 코드 커밋 10 개 해시로(범위 표기 대신 해시 목록 · 문서 커밋 섞임 방지).
- 위험 줄 그대로 + 「TR 은 개발 도구라 사이트 영향 0」.
- 0399 §3 은 이 절로 갈음된다(0399 머리에 한 줄 · 이번 도착 커밋).

## 10. 디자인 · Kenny

- **디자인**: 없음(새 브리프 0 · 이름 붙은 차이 +2 는 판 재의뢰 불필요 · O2 리포트 머리는 다음 화면 회차에서 판부터 연다).
- **Kenny**(`[KENNY-아침]` · 한 창 · 블로킹 0): **K-029** push(④-b 충족 · 대상 해시 = §9 규칙) · **K-031** 법무(그대로) · **deny-guard `tmp-delete`**(§5 · 새 K 번호는 총괄이 아침 보고에 올리기로 하면 그때 등재 — 지금은 KENNY.md 에 번호를 내지 않는다 · 올릴지 말지가 총괄 몫이라서).
- `[총괄 확인]`: (201) 을 deny-guard 로 닫을지 · (205) 를 1차 오픈 품질 묶음에 넣을지.

## 11. 금지

- ⛔push · 배포 · 서버 · 훅 변경 · `legal.json` 손.
- ⛔TR 측정 · 시험에서 진짜 저장소 · `node_modules` 를 가리키는 정션.
- ⛔qa-TC VERIFIED 전 `C:\tmp\lumi-*` 폴더 삭제(어떤 도구로도).
- ⛔(204)(205) 를 이번 G26 에 끼우기 · 0393~0398 커밋 amend/rebase.

## 12. 못 본 것 · 지표

- 못 본 것: PNG 20 장(같은 화면 다른 틀 · §2-0 밖) · 리포트 판(O2) · 보드 다음 걸음 화면(O5) · 7 일 곡선 숫자 뜻(O6) · 실기기 · 프로덕션 · 430 폭(PV 는 390 · 360 · 0399 §5 의 430×932 는 390×844 로 갈음됐다 — 판 값은 430 까지 있다) · PV 하네스 스크립트 원문(저장소 · `C:\tmp` 에 없음 — 그래서 ④ 원인을 하네스 코드가 아니라 **옵션 목록 index 일치 + 재현**으로 갈랐다 · 직접 증거는 아님) · 온보딩 판의 시 select 조작 길 · `C:\tmp` 35 항목의 원자료 인용 여부.
- 지표: 트리거 C 1 + A 1 · 뒤집힘 0 · Kenny 0(아침 2 + 제안 1) · 디자인 요청 0 · 예상 E1~E7 맞음 5(E2 원인 틀림 포함) · 틀림 1(E7) · 반 1(E4 50/50) · 사용자 결함 0 · 새 블록 3((204)(205)(206)) · 이름 붙은 차이 +2 · 감독 재현 2(6 판 + 3 판 · 저장소 쓰기 0).
