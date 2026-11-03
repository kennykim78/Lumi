---
seq:        0403
방향:        order
트랙:        코드
선행:        0402
발신:        2026-11-03T08:09+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-03T08:09+0900` · `git rev-parse HEAD` = `0c3670ba07ffa232d2ad3d8381e4a11704bc0869` · `git rev-parse HEAD^{tree}` = `30975ae6adf4d668251f75c6ba082b627b504866` == `_workspace/0402/G27p/meta-tree.txt` · `git rev-parse origin/main` = `5b059ad439339c314f690d3ecc111120c273198f` · `git log --format=%s origin/main..HEAD` 머리 셈 = **40**(doc 27 · web 8 · test 3 · tools 1 · content 1) · `git diff --shortstat origin/main..HEAD` = **120 파일** · +8,756 −290 · `git diff --name-only origin/main..HEAD` 첫 칸 셈 = `web/` 73 · `.Lumi_doc/` 19 · `tools/` 16 · `_comp-import/` 4 · `_workspace/` 3 · `i18n/` 2 · `public/` 2 · `content/` 1 · 배포 표면 grep(`legal.json` · `^sql/` · `^api/` · `^engine/` · `^locale/` · `^cron/` · `vercel.json` · `deploy-precheck` · `index.php` · `.htaccess` · `package` · `^.github`) = **0** · `git rev-list --count f13e0cb..HEAD` = 7(코드 3 · doc 4) · `git diff --name-only f13e0cb..HEAD` = 16(`web/` 10 · `.Lumi_doc/supervisor/` 6) · `_workspace/0402/G27p/run{1,2}/{test,qa,flow}.exit` = 0 0 0 / 0 0 0 · `run{1,2}/test.txt` 꼬리 `tests 3302 · pass 3297 · fail 0 · skipped 5` 둘 다 · `_workspace/0402/qa-Q2/verdict.txt` 1~13 행 · OPEN-1 (204)~(207) 블록 · KENNY.md K-029 · K-031 · K-032 행 · `_workspace/0399/deny-guard-tmp-delete-proposal.md` 1~30 행 · `ls /c/tmp | grep -c '^lumi-'` = 33
상태:        닫힘
닫힘사유:     0404(11-03 09:24) — Q2 중간 판정 · §3-3 정정 · push 2 문안은 §4 그대로 산다
다음보고:     0404
읽은시각:     2026-11-03 08:15
---

# 판정 0403 — **G27 VERIFIED**(두 판 초록 · 사라진 이름 0 = CM 개명 목록 「0」 과 1:1) · Q1 품질 묶음 닫힘((204)(205) 닫힘 · (207) 은 K-032 답까지 열림) · qa-Q2 부하 판 A3 1/6 초과 = **받음 · 알려진 한계**(멈춤 칸 밖) · **push 2 = `git push origin 0c3670b:main`**(커밋 40 · 코드 13 · 파일 120 · 배포 표면 0) · `[KENNY-아침]` 선택창 넷 = K-031 → K-032 → K-029 → deny-guard `tmp-delete` · 새 블록 (208) QA3 · 다음 웨이브 = 품질 잔여 묶음 Q2(실행 전 총괄 보고)

## 1. 예상(패킷 글만 읽고 적은 것 · 원자료 · git 은 그 뒤) ↔ 실제

| # | 예상 | 실제 |
|---|---|---|
| E1 | 새 시험 셋(`configReadOnce` · `v2PartnerBirthDots` · `birthTooYoungRender`)이 늘린 수만큼 tests 가 늘고, 사라진 이름은 0 이어야 한다 — Q1-204 K3 는 기대값만 바꿨고 이름 변경 0(0402 §2 내가 직접 봄) | **맞음.** 3281 + 21 = 3302 · 사라짐 0 · ✖ 0 |
| E2 | 커밋 수 = 0402 의 35 + CM 셋 + 도착 `[doc]` 2 = **40** | **맞음**(40) |
| E3 | 배포 표면은 0 그대로 — Q1 이 쓴 파일은 `web/` 뿐 | **맞음.** `f13e0cb..HEAD` 코드 파일 10 전부 `web/` |
| E4 | qa-Q2 의 「부하 판 3,523」 은 0402 멈춤 칸(A3 · A4 > 3,500)에 걸리는 것처럼 보이지만, 수락 칸 A3 의 관측 창은 **정상 판 N=3** 이었다 — 부하 판은 qa 가 스스로 넓힌 창이다 | **맞음 · 단 내 멈춤 칸 글이 창을 안 적었다**(내 결함 1 · §3-2) |

## 2. 심사 — G27 받음

| 받는 기준(0402 §4 G27 행) | 실측 | 판 |
|---|---|---|
| worktree-tree == `HEAD^{tree}` | `30975ae6…` == `meta-tree.txt` | ✅ |
| tests = 3281 + 새 시험 절대수 | 3302 = 3281 + 21(`configReadOnce` · `v2PartnerBirthDots` · `birthTooYoungRender`) · 두 판 | ✅ |
| fail 0 · skip 5 같은 집합 | 0 / 5 · `skip5-expected.txt` 와 같은 집합(메인 대조) | ✅ |
| qa ✖ 0 | 39 PASS · 0 FAIL · 10 WARN · 3 SKIP · 두 판 | ✅ |
| ★사라진 이름 = CM 개명 목록과 1:1 | 사라짐 **0** ↔ CM 개명 목록 「0」 → 공집합끼리 1:1 | ✅ |
| flow-qa 델타 줄마다 이름 | 6~7 행 `web/` 326 → 329 · 후보 136 → 139 = 새 시험 파일 셋(+3 · +3) | ✅ |
| 두 판 동일 | names · flow · flow-qa 동일 · test.txt 시간 정규화 diff 42 줄 = 진단 줄뿐(ok/not ok 0) · qa.txt 2 줄 | ✅ |
| 혼자 | 기계 궤적 61 줄 중 2 줄(07:18 · 07:25)에 Lumi 밖 프로세스(`sleep.test.mjs --test` · `scripts/compliance-scan.mjs`)가 겹침 → **이름 붙은 예외 1**(판정 무영향 · 두 판 결과 동일 · 두 번째 판이 그 겹침 밖이었는지는 못 봤다) | ✅(예외 1 · 적음) |

- **Q1 품질 묶음 닫힘.** C1 `28bb508`(204) · C2 `92dbc11`(205+205b) · C3 `0c3670b`(TL · TL2) · qa-Q2 VERIFIED(뮤턴트 17 중 KILLED 16 · 집계 = 이름 일치) · G27.

## 3. 처분

### 3-1. OPEN-1

| 항목 | 처분 | 근거 |
|---|---|---|
| (204) 상대 생일 칸 점 | ✅**닫힘** | `28bb508` · D7(`v2cur-target`) 포함 · qa-Q2 회귀 0 · G27 |
| (205) 설정 읽기 시간 제한 | ✅**닫힘**(닫는 때 셋 = 제한 착지 · 빈 화면 상한 실측 · 실패 판 PNG) | `92dbc11` · A1 요청 1 · A2 0.5~1.2 ms · A3 최대 3,405 · A4 최대 3,324 · A5 3/3 · A6 · G27 |
| (207) 세 길 나라 하한 | **열림 그대로** — 조사(Q1-207)는 끝났지만 블록의 닫는 때 = 「K-032 답 → 그 결과 행」 | 0402 §3-5 · ⛔답 전 코드 0 |
| (206) worktree R 재부착 | 보류 그대로 · G27 에서 다시 여는 조건(`cleanup.ok=false` ∨ `attempts ≥ 3`)을 **세지 않았다**(못 본 것) → 다음 웨이브 Q2-WT 첫 칸이 센다 | 0400 §4 |
| **(208) 새** QA3 | 열림 · push 막지 않음 | §3-3 |

### 3-2. qa-Q2 사실 보고 — 부하 판 A3 3,523 ms(1/6) = **받음 · 알려진 한계**

- 0402 수락 칸 A3 의 창 = **정상 판 N=3**(실측 N=6 × 2 자 · 최대 3,405 · 여유 95). 부하 판(바쁜 node 1 개)은 qa 가 넓힌 창이다 — 그 창의 초과는 수락 판정을 바꾸지 않는다. 다만 0402 §4 멈춤 칸 「A3 · A4 > 3,500」 에 **창을 안 적은 것은 내 결함**이다(제한 값과 상한을 같은 수로 적은 0401 결함과 같은 계열 — 기준에 관측 창을 붙이지 않음).
- 왜 멈추지 않나: 시간 제한 3000 은 손대지 않았고(⛔), 초과 23 ms 는 「제한 + 그리기」 의 그리기 몫이 CPU 경합으로 늘어난 것이다(같은 부하 판 A4 는 여유 91). 사용자 쪽 결과는 「빈 화면이 23 ms 더 길다」 이고 v1 로 떨어진 판 0. 상한을 4,000 으로 고치지 않는다 — **정상 판 상한 3,500 은 그대로 두고 부하 판 값을 같이 적는다.**
- K-029 알려진 한계에 한 줄(§4).

### 3-3. (208) 새 — QA3 `_resetFlags` 가 `_flags` 를 안 비운다(무잠금 · 205b 이전부터)

- 무엇: qa-Q2 뮤턴트 QA3 생존(`_workspace/0402/qa-Q2/raw-mut-*.txt` 중 QA3). 시험용 초기화가 캐시된 플래그 값을 남겨도 어떤 시험도 안 운다 → 시험끼리 플래그 값이 샐 수 있는 길에 잣대가 없다. 사용자 영향 0(시험 전용 함수).
- 처분: 열림 · push 막지 않음 · 다음 웨이브 Q2-QA3(울릴 것 먼저: 지금 HEAD 에서 빨강이 나는 시험을 먼저 쓰고, 그 뒤 `_resetFlags` 가 `_flags` 를 비우게 · 비운 뒤 전수 영향 = `_resetFlags` 를 부르는 시험 전부).
- ★**정정(0404 · 11-03 09:24 · 감독 전사 오류)**: 위 제목 · 「무엇」 · 처분의 「`_resetFlags` 가 `_flags` 를 안 비운다」 는 **사실과 다르다** — `web/flags.js:257` `_flags = { ...DEFAULT_FLAGS };` 는 2026-07-06(`74af5d98`)부터 있다(`0c3670b` 도 같음). qa-Q2 의 「QA3 생존」 = **그 줄을 지운 뮤턴트를 어떤 시험도 못 잡는다(무잠금)** 였다. 그래서 「HEAD 빨강 → 고침」 처방도 틀렸다 — 맞는 처방 = 「HEAD 초록으로 들어가는 잠금 + 뮤턴트로 울림 증명」(Q2-QA3 가 실제로 한 것 · 0404 §3-1 받음). `web/flags.js` 손 0.

## 4. push 2 문안 — K-029 갱신(실행 = Kenny 답 뒤 메인 · 감독은 실행 0)

| # | 칸 | 값 |
|---|---|---|
| ① | §6-b2 | 해당 없음(서버 배포 아님) |
| ② | 대상 · 수 | **`git push origin 0c3670b:main`** · `origin/main(5b059ad)..0c3670b` = **커밋 40**(코드 13 · `[doc]` 27) · **파일 120**(`web/` 73 · `.Lumi_doc/` 19 · `tools/` 16 · `_comp-import/` 4 · `_workspace/` 3(브리프) · `i18n/` 2 · `public/assets` 2 · `content/ko/_v2/board.json` 1) · ★**배포 표면 0**(`content/*/legal.json` · `sql/` · `api/` · `cron/` · `engine/` · `locale/` · `vercel.json` · `tools/deploy-precheck.sh` · `index.php` · `.htaccess` · `package*.json` · `.github/` = 0 파일 · `i18n/` · `public/assets` · `board.json` 은 원래 실리는 정적 파일) · 0401 대상 `f13e0cb` 위로 7 커밋(코드 3 = `28bb508` · `92dbc11` · `0c3670b` · 전부 `web/`) |
| ③ | 사용자에게 보이는 변화(더해진 몫) | 상대 생일 칸에 숫자를 치면 점이 자동으로 들어감(온보딩과 같게 · 상대 보기 칸 포함) · 설정 파일이 늦으면 빈 화면이 최대 약 3.5 초(정상 기기 실측 3.3~3.4 초)로 줄고 그보다 늦거나 실패하면 옛 궁합 화면으로 엶 · 연령 문장 원인별(0401 몫 그대로) |
| ④ | 검증 | G27 두 판 VERIFIED(트리 `30975ae6…`) · qa-Q2 VERIFIED · qa-TC · qa-final egress(0397) · security-auditor 미실행(이름 붙은 갈음 그대로) |
| ⑤ | 되돌리기 | Vercel Promote 직전 배포 / `git revert --no-edit 0c3670b 92dbc11 28bb508 f13e0cb b3efd02 224bb4e 5915514 5452ae7 c1a6e03 8425b37 69aeab3 640a3c4 6efa47a`(코드 13 · 새 것부터) |
| ⑥ | push 뒤 확인(메인 · 순서대로 · 읽기만 · 0399 §3-3 꼴) | 1 `gh run list --branch main --limit 3` → `ci` 가 `0c3670b` 에서 초록(빨강이면 되돌리기를 Kenny 에게 · K4) 2 `gh api repos/{owner}/{repo}/deployments --jq '.[0] \| {sha, environment, created_at}'` sha == `0c3670b` · statuses 마지막 `success` 3 프로덕션 입구 둘(`/` → `/public/index.html` · `#/v2/couple`)을 브라우저 하나로 · 콘솔 오류 0 · `base.css` `Cache-Control: public, max-age=0, must-revalidate` · `locale/kr/config.json` 요청 1 · 상대 생일 칸 `19970715` → `1997.07.15` 4 `sh tools/smoke.sh` 한 번 = 3/3(서버 무접촉이라 달라지면 원인은 push 아님 · 그 말을 같이 적는다) · 원자료 `_workspace/0403/PQ/` |
| ⑦ | 실행 | 메인 · 지시 한 번 = push 한 번 · ★K-031 ① 이면 `content/ko/legal.json` 한 줄 커밋이 push 앞에 얹힌다 → 대상 해시 = 그 커밋 · 배포 표면 = **1**(`legal.json`) · 그 커밋은 데이터 파일 커밋이라 RULES 17 = `npm test` 전수 한 판 + `npm run qa` 한 판(3302 · 이름 동일 · `web/deleteData.test.js` · `tools/release-gate.test.mjs` · `tools/deny-guard.test.mjs` 가 `legal.json` 을 읽는다) 뒤 push · ②를 그 자리에서 다시 잰다(Kenny 에게 다시 묻지 않는다 — 문항이 이미 「그 한 줄도 같이 올라감」 을 말한다) |
| ⑧ | 알려진 한계 | 0401 넷 + 0402 하나(K-032 · 옛 동의 사용자 세 길 만 10 세) 그대로 + **더함 셋**: ⓐ CPU 가 바쁜 판에서 설정이 늦을 때 빈 화면이 3.5 초를 23 ms 넘은 판 1/6(정상 판 0/12) ⓑ (208) 시험 초기화 잠금 없음(사이트 영향 0) ⓒ G27 첫 판 중 2 줄 시점에 저장소 밖 프로세스 겹침(결과 두 판 동일) |

- ★K-031 을 K-029 와 묶는 이유: 성별(선택) 칸은 **이 push 로 처음 사이트에 나간다**(EN `69aeab3`). 안내 한 줄을 따로 늦게 올리면 칸이 안내 없이 사는 기간이 생긴다 → 같은 배포에 싣는다.

## 5. `[KENNY-아침]` 선택창 — 한 창 · 넷(총괄 §60 순서 · 블로킹 0)

| 순 | 번호 | 묻는 글(3 줄) | 선택지 | 추천 | 그 답이면 바로 할 첫 작업 |
|---|---|---|---|---|---|
| 1 | K-031 | 설정에 「성별(선택)」 칸이 이번 업데이트로 처음 나갑니다. 값은 이 기기에만 저장되고 서버로 보내지 않습니다(요청 본문 · 주소 실측 0). 개인정보처리방침 수집 항목에 「성별(선택) — 이 기기에만 저장되며 서버로 보내지 않습니다」 한 줄을 넣을까요? | ① 넣는다 ② 넣지 않는다 | ① | ① → 메인이 `content/ko/legal.json` 한 줄 커밋(vi = `[VI-TODO]` · 사람 손 셸 규칙 그대로) → 전수 한 판 → K-029 대상 해시를 그 커밋으로 다시 잰다 ② → K-029 대상 `0c3670b` 그대로 |
| 2 | K-032 | 옛 버전에서 나이 확인만 하고 생년월일은 안 넣은 사용자는 「오늘」 · 「혼자 궁금해요」 · 「방 만들기」 에서 처음 생일을 넣을 때 만 10 세부터 통과합니다(서비스 기준 만 13 세 · 베트남 16 세). 새로 오는 사용자는 첫 화면에서 이미 막힙니다. 세 곳에도 나라 기준을 똑같이 적용할까요(문장은 첫 화면과 같은 「만 13 세 이상만…」 · 새 문구 없음)? | ① 적용한다 ② 지금처럼 둔다 ③ 지금 정하지 않음 | ① | ① → 행 Q2-207(Opus · 세 길 `web/app.js` 의 「나」 칸 판정에 `getMinAge` 약속 + `selfBirthVerdict` · 울릴 것 먼저 · 이번 push 뒤 다음 push) ② → (207) 「받음」 으로 닫고 그 사실을 시험이 들게(하한 10 단언) ③ → 열림 그대로 · §44 법무 축과 묶음 |
| 3 | K-029 | 이번 묶음을 사이트에 올릴까요? 커밋 40 개(코드 13 · 나머지는 감독 문서와 시안 반입) · 사이트 화면이 바뀝니다 — 설정 「내 리포트」 · 「성별(선택)」, 사람 탭 「오늘의 관계」, 사람 상세 「{이름}의 오늘 보기」, 작은 화면 접힌 이름 · 시 칸, 생년월일 안내 원인별, 상대 생일 칸 자동 점, 설정이 늦을 때 빈 화면 단축(약 3.5 초 안 · 그 뒤 옛 궁합 화면). 오늘 · 궁합 점수는 그대로 · 서버(Cafe24) · 데이터베이스는 안 건드립니다(1 번에서 「넣는다」 면 약관 한 줄도 같이 올라갑니다) · 문제가 보이면 Vercel 에서 직전 배포로 바로 되돌립니다. | ① 올린다 ② 아직 올리지 않는다 | ① | ① → §4 ⑦(K-031 답에 따라 대상 해시) → push 한 번 → §4 ⑥ 확인 넷 → 0404 보고 ② → 로컬 그대로 · 다음 웨이브만 |
| 4 | deny-guard `tmp-delete` | 임시 폴더(`C:\tmp`)를 지우는 명령이 지금은 막히지 않아 11-01 저장소 삭제 사고 뒤에도 한 번 더 규칙 위반이 있었습니다(피해 0). 지우는 길을 안전 도구 `tools/tmp-rm.mjs` 하나만 남기고 나머지 삭제 명령은 훅이 막게 할까요? 설정(훅) 변경이라 여쭙니다. | ① 막는다 ② 지금처럼(규칙은 글로만) | ① | ① → 메인이 제안서 `_workspace/0399/deny-guard-tmp-delete-proposal.md` 대로 `.claude/hooks/deny-guard.mjs` + `tools/deny-guard.test.mjs`(D1~D7 각 빨강 먼저 · 통과 꼴 `node tools/tmp-rm.mjs` 초록) · 그 커밋은 이번 push 밖 ② → (201) 열림 그대로 |

- ★선택창 최대 4 = 딱 넷. §44 한 장(법무 값 K-025 Q2 · 서버 배포 K-006 · 광고 · 오픈 설정)은 **다음 창** — 0401 §7 의 「G27 + push 2 뒤 첫 아침 창」 은 push 2 가 **실행된 뒤**의 창으로 읽는다(이 창에서 push 를 묻는 중이므로).

## 6. 다음 웨이브 제안 — 품질 잔여 묶음 Q2(★실행 전 총괄 보고 · 기능 잔여 0)

상한 = Opus 동시 2 · 전체 3 · 브라우저 1 · G 혼자 · 행 프롬프트 첫 줄 = 0401 §5 그대로(임시 삭제는 `node tools/tmp-rm.mjs` 만).

| 단 | 행 | 일 | 모델 | 선행 |
|---|---|---|---|---|
| 0 | W0⁹ | 도착 커밋(이 판정서 · 0402 머리 닫힘 · STATE · OPEN-1 · KENNY) → `node --test tools/measure/0224-guard.test.mjs` 단독 · `npm run report-check` | 메인 | — |
| 1 | **Q2-QA3** | (208) — 울릴 것 먼저(HEAD 빨강) → `_resetFlags` 가 `_flags` 비움 → 부르는 시험 전부 | Sonnet(시험) · qa Opus | W0⁹ |
| 1 | **Q2-MU** | MU-TL2b 계열 생존 뮤턴트 잠금(0402 웨이브 원자료 `_workspace/0402/TL2/` 의 생존 이름 그대로 · 시험만) | Sonnet · qa Opus | W0⁹ |
| 1 | **Q2-TMP** | TMP2′ 남은 15 개(`ls /c/tmp \| grep -c '^lumi-'` 지금 33 · 09:00 뒤 · `node tools/tmp-rm.mjs` 만 · 지우기 전후 목록 원자료) | Sonnet | W0⁹ · 09:00 |
| 2 | **Q2-WT** | (206) 재현 설계 실행 — 첫 칸 = G26 · G27 원자료에서 `cleanup.ok` · `attempts` 줄 셈(쓰기 0) · 다시 여는 조건 0 이면 설계만 기록하고 닫지 않음 | Opus | 단 1 |
| 2 | **Q2-RW** | RW+ 입구 셋 판 PNG(설정 「내 리포트」 · 「오늘의 관계」 · 「{이름}의 오늘 보기」 · 360/390 · 브라우저 1) → 감독 화면 수락 | Sonnet → 나 | 단 1 · push 2 뒤면 프로덕션 판도 |
| 3 | **Q2-207** | K-032 ① 일 때만 | Opus | K-032 답 |
| 4 | **G28** | Q2 코드 커밋이 있을 때만 · 두 판 · 받는 기준 = 3302 + 새 시험 절대수 · 사라진 이름 = 개명 목록 1:1 | 메인 | CM |

- 멈춤 칸(→ 나): Q2-QA3 시험이 HEAD 에서 빨강 안 남 · TMP 가 저장소 경로를 대상으로 잡음(즉시 멈춤) · Q2-WT 에서 `cleanup.ok=false` 1 건.

## 7. 디자인 · Kenny

- **디자인**: 없음(새 자리 · 새 글자 0 · RW+ PNG 는 수락 심사만).
- **Kenny `[KENNY-아침]`**: §5 넷(블로킹 0 · 새 K 0).
- **`[총괄 확인]`**: ① 부하 판 A3 1/6 초과를 받음 · 알려진 한계로 둔 것(§3-2) ② §44 한 장을 push 2 실행 뒤 창으로 미룬 것 ③ Q2 웨이브를 push 답 전에 시작할지(Q2-QA3 · MU · TMP 는 push 와 무관 · 시작해도 push 대상 해시 고정이라 안 섞임 — 추천: 시작)

## 8. 금지

- ⛔push · 배포 · 서버 · 훅 변경(K 답 전) · `legal.json`(K-031 답 전) · 세 길 나이 문 로직(K-032 답 전).
- ⛔`FLAGS_FETCH_TIMEOUT_MS` 값 · 정상 판 상한 3,500 고쳐 쓰기.
- ⛔0393~0403 커밋 amend/rebase · `git stash` · `C:\tmp` 를 `tools/tmp-rm.mjs` 밖으로 지우기.

## 9. 못 본 것 · 지표

- 못 본 것: G27 `run{1,2}/names.txt` · `flow-qa-report.md` 원문(메인 대조 수 인용 · 감독은 exit 와 tests 꼬리만 직접) · `skip5-expected.txt` 집합 대조 · `machine-trace.txt` 겹침 두 줄이 run1 · run2 중 어느 판이었는지 · qa-Q2 `raw-ruler-*.json` 원문 · 뮤턴트 원자료 · `cleanup.ok` 줄 셈 · PNG 0 장(이 회차 화면 대조 없음 — 새 화면 0 · 화면 수락은 0400 PV 판 기준) · 프로덕션 · VN · 실기기.
- 지표: 트리거 B(웨이브 종료) 1 · 뒤집힘 0 · 새 K 0 · 디자인 0 · 예상 E1~E4 맞음 4(E4 는 내 결함 1 동반 · 멈춤 칸에 관측 창 없음).
