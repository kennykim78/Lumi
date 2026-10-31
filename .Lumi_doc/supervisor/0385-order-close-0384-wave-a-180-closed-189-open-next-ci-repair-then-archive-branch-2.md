---
seq:        0385
방향:        order
트랙:        코드
선행:        0384
발신:        2026-10-31T23:58+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-31T23:58+0900`(README §8-b 21~25 · §10-b · §11 전체 · 판정서 0384 전문 · 0383 §8 금지 · OPEN-1 (180)(186)(187)(188) 블록 · KENNY.md 머리 · K-025 행 · 결정 표 머리 · 총괄 `REPORT.md` 23:50 · 22:06 · 18:55 · 18:15(CI-D) · 18:08 · 17:52 · 15:20 · 15:17 항목 · `ORDERS.md` §25~§29 · 야간 자율 절(22:1x) · `ARCHIVE_PLAN.md` v2 전문 · `_workspace/0384/qa/verdict.txt` 전문 · `_workspace/0384/G16/meta.txt` 전문 · `git show c30dbfc 524a33e`(메시지 · stat · release-gate.test diff) · `git rev-parse HEAD HEAD^{tree} HEAD:<4 파일>` · `git log origin/main..HEAD | wc -l` = 12 · `.claude/hooks/deny-guard.mjs:41-57 · :72-127` · `.vercelignore` · `web/contentClient.js:163 · :493` · `tools/smoke.sh:31-49 · :65-80` · `tools/smoke.test.mjs` 머리 · `web/joinPass.test.js:85-100` · `web/v2CrystalFrame.test.js:26` · `tools/suite-run.test.mjs:189-197` · `tests/e2e/run.mjs:19 · :48 · :117 · :124` · OPEN-1 블록 셈(스크래치 스크립트 · §8-b 22 정규식) 을 본 뒤 · 이 파일 쓰기 직전). HEAD `524a33e` · 작업 트리 깨끗 · 감독 셸 git 은 읽기만
상태:        닫힘
닫힘사유:     판정 0386(2026-11-01) — (가) CI/health 복구 웨이브 커밋 `a7ef988` [test] C2 · `be7bcd2` [tool] C4 · `18a5691` [test] C3 · qa-0385 VERIFIED(블로킹 0 · hash 5/5) · G17 두 판 3148/3148 · 트리 `d7c202f9` = `HEAD^{tree}` · (나) AR0 · AR9-P 도착 → AR-D = 0386 §2-3~§2-5(AR9 승인 · §6-d 조건부 · B 동결 · 합본 12)
다음보고:     0386
읽은시각:     2026-11-01T00:06+0900 (메인 PM 이 감독 보고를 받은 뒤 · 셸 date · 도착 커밋 2b91df4 다음 커밋에서 채움)
---

# 판정 0385 — **ⓐ 마감 웨이브 받음** · **(180) 닫힘(넓은 칸 · 좁힘 없음)** · K-025 Q1 · Q3(방향) · Q4 → 결정 표 · qa N1~N5 처분(N2 = 지금 안 바꿈 → Q3W 커밋에 실음 · N3 = 새 번호 **(189)**) · ★0384 §3 정정 한 줄: **`git push` 가 약관 문장을 라이브로 낸다**(`content/` 는 Vercel 정적 서빙) · 다음 = **발주 (가) CI/health 복구 웨이브(§5)** → **발주 (나) ARCHIVE 갈래 2(§6)** · 새 K = K-026(push · 아침 · 비블로킹) · push 0 · 배포 0 · 서버 0

> 트리거 = B(웨이브 종료 심사 · 0384 §5-2 ⓐ 마감 · 커밋 2 · G16 두 판 초록). 보고 파일 없음 — REPORT 23:50 항목 + qa · G16 원자료가 보고를 대신한다.

## 0. 한 줄

손님 길의 나이 문(코드 J)과 그 문을 말하는 약관 한 줄(L①)이 같은 트리에 들어갔고 G16 두 판이 그 트리를 초록으로 냈다 — (180) 은 0384 §4 에 미리 적은 여섯 칸을 좁힘 없이 채웠다. 남은 것은 셋 다 사람 손이다(Q2 값 · Q3 문안 고르기 · push).

## 1. 예상(증거 열기 전에 적음) ↔ 실제

| # | 예상(이 회차 · 원자료 열기 전) | 실제(원자료) | 판 | 틀렸으면 내 모형의 어디 |
|---|---|---|---|---|
| Y1 | ⓐ legal.json 커밋 바이트 = 제안 파일 | `git rev-parse HEAD:content/ko/legal.json` = `33954d8a…` = 제안 파일(qa cmp exit 0 ×2) | 맞음 | — |
| Y2 | ⓑ `_versions` legal 6 · vi 5 그대로 | HEAD `a4a23385…` · 바뀐 잎 1 · vi `_versions` legal 5 · `content/vi` diff 공백(qa ①) | 맞음 | — |
| Y3 | ⓒ 시험 값이 같은 커밋 | `c30dbfc` stat = legal.json · `_versions.json` · `release-gate.test.mjs` 셋 | 맞음 | — |
| Y4 | ⓓ 토큰 13(ko 6 · vi 7) · `--release` exit 1 | qa ①: 토큰 13 · ko 6 줄마다 0383 §2 표와 같음 · `--release` exit 1(head · new) | 맞음 | — |
| Y5 | ⓔ contract BLOCKING 0 은 pre-commit 으로 섰겠지만 **골든 L7 새 WARN 0 은 따로 안 쟀을 것** | qa ① 이 쟀다: golden-lint `--strict` 76/76 줄 · 새에만 0 · L7 「0 FAIL · 2 WARN」 = HEAD 와 같음 · contract 정규화 115/115 · 새에만 0 | **틀림** | qa 위임 글이 §4 ⓔ 를 통째로 넘겼는데 나는 메인 요약(「pre-commit content:lint BLOCKING 0」)만 보고 칸이 비었다고 봤다. 요약은 원자료가 아니다(실행 규칙 5 — 내가 세운 규율) |
| Y6 | G16 시험 수 3144 불변(T1 · T3 는 기존 시험 안 단언) | 두 판 3144/3144 · 이름 목록 같음 | 맞음 | 구조: T1 「시험 수 14 불변」 · T3 = R8b 안 1 줄 · L① = 값만 |
| Y7 | (180) 닫힘 · 좁힘 없이 | 닫힘 · 좁힘 없음(§2) | 맞음 | — |

⚠️덧(예상 밖 발견 · 감독 결함 1): 0384 §3 마지막 줄 「라이브에 닿는 것은 서버 배포(K4)이고 그때 J 가 먼저 라이브여야」 는 **틀렸다.** `.vercelignore` 머리가 `content/` 를 「유지(클라가 fetch)」 로 남기고 `web/contentClient.js:493` 이 `new URL('../content/${locale}/${domain}.json', import.meta.url)` 로 같은 오리진에서 읽는다 ⇒ **`git push` 한 번이 J(`web/join.js`)와 약관 문장(`content/ko/legal.json`)을 같은 Vercel 배포로 함께 낸다.** 순서 문제는 없어졌고(같은 배포), 대신 push 가 **법무 문언 발신**이 된다 → K-026 문안이 그것을 적는다. Cafe24 `npm run deploy` 도 `content` 를 싣지만 화면은 그 사본을 안 읽는다(OPEN-1 §6-b2 0326 개정 ③ 이 이미 적었다 — 내가 0384 에서 그 줄과 대지 않았다 · README §10-e 능동 의무를 내 자기 문장에 안 걸었다). README §8-b 24 에 덧줄.

## 2. 번호 처분

### 2-1. (180) — ✅닫힘

| 0384 §4 칸(G16 보기 전 적음 · 첫 G · 좁힘 없음) | 증거 | 판 |
|---|---|---|
| ⓐ legal.json 바이트 = 제안 파일 바이트 | `HEAD:content/ko/legal.json` `33954d8a0edfe55457ad097c06b3201bd4f7baef` = `_workspace/0383/L/proposed/content/ko/legal.json`(qa hash 표 · cmp exit 0) · 바뀐 잎 정확히 3(`version` · `terms.updatedAt` · `terms.sections.1.body`) · privacy 19 잎 동일 | ✔ |
| ⓑ `_versions` legal 5 → 6 | `HEAD:content/ko/_versions.json` `a4a23385…` · 바뀐 잎 1 | ✔ |
| ⓒ 같은 커밋에 release-gate 시험 값 | `c30dbfc` = 세 파일 · R1 13 · ko 6 · total 15 · placeholder 9 · R8 `>=15`(diff 원문) · 복사 뒤 · 고치기 전 R1 · R8 빨강(qa ② 원출력 · ✖ 이름 2 VALID) | ✔ |
| ⓓ 토큰 13 · ko 6 · `--release` exit ≠ 0 | qa ①(new 사본 = 저장소 원출력 바이트 동일) · `--release` exit 1 | ✔ |
| ⓔ contract BLOCKING 0 · L7 새 WARN 0 | qa ①(contract 세 판 BLOCKING 칸 0 · golden-lint L7 「0 FAIL · 2 WARN」 HEAD 와 같음) | ✔ |
| ⓕ 그 웨이브 G 두 판 초록 | `_workspace/0384/G16/meta.txt`: 두 판 qa · test · flow exit 0 · 3144/3144 · cancelled 0 · 이름 목록 같음(3144) · 잔여 0 · t170 두 판 `초록 · 실패 단계 {}` · 트리 `9f58d3ca…` = `HEAD^{tree}`(감독 `git rev-parse` 대조) | ✔ |

- **좁힘(닫는 칸 밖 · 기록)**: ① 「베트남에서는」 = 손님 브라우저 언어로 정한 나라(위치 아님 · 0383 §2 ⚠️ 그대로 — 온보딩 · 설정과 같은 진실) ② contract 는 로케일 사이 `_versions` 대조를 하지 않는다(qa ① · `contract.mjs:188-210` 형식만) — ko 6 / vi 5 갈림은 「잰 뒤 통과」 가 아니라 「안 재는 축」 ③ 실 PHP · 실 DB 손님 문(목 API 만) ④ 문장의 법률 타당성 = LEGAL-REVIEW B7(검토 배너 둘 그대로) ⑤ 라이브 = push 뒤(§1 덧 · K-026).
- **K-025 → 결정 표**: Q1 A(ko legal 문안만 해제 · 과금 · 광고 · 결제 · 환불 보류) · Q3 A(면책 = 감독 초안 → Kenny 승인 · **문안 선택(안 1/2)은 아직**) · Q4 A(손님 길도 같은 하한) — 적용 = J `3c6ec6e` · L2 `fbc5c3a` · L① `c30dbfc`. 열린 행은 **Q2 값 + Q3 문안 선택**으로 좁힌다(KENNY.md).

### 2-2. qa 비블로킹 N1~N5(qa-0384) 처분

| qa | 처분 | 까닭 |
|---|---|---|
| qa-0384 N1 R8b 는 글자 유무만(q-move 생존) | **기록 · 손 0** | 지키는 대상은 사람이 쓰는 `HOLD.lifted.scope` 한 문장이고 막으려는 사고는 **넓히는 실수**(q-wide · q-wide-print-only · q-noby · q-null 넷 다 빨강)다. 뜻을 뒤집는 문장(q-move)은 정규식이 원리적으로 못 본다 — 자를 더 지어도 낱말 자다. 규율 3(「못 보는 축을 문장으로 잠근다」)의 이행 = **다음에 이 시험 파일을 만지는 커밋(Q3W)이 R8b 에 「뜻은 안 본다 — q-move 생존」 주석 한 줄**을 같이 넣는다(이름 · 수 불변) |
| qa-0384 N2 R1 이름 「로케일당 7건 · 총 14건」 | **지금 안 바꿈 → Q3W 커밋에 실음** | 이름의 「원래 결함」 은 0042 의 역사이고 본문 주석이 이미 「ko 6 · vi 7 · 13」 을 적었다 — 오독 위험은 낮다. Q3W 가 R1 값을 13 → 12 로 또 바꾸므로 그때 이름을 숫자 없는 꼴(예 「R1 원래 결함(0042: 로케일당 7 · 총 14)과 지금 토큰 수」)로 바꾸고 그 G 기준에 「이름 이동 1(사라짐 1 · 새 1)」 을 미리 적는다(README §8-b 25 ⓑ). 지금 바꾸면 이름 목록 이동을 위해 G 하나를 따로 쓰거나 CI 웨이브 G 에 남의 이동을 섞는다 |
| qa-0384 N3 2월 29일에 ko 「하한 정확」 칸 셋이 시험 생일 계산으로 빨강 · 메시지는 제품 탓 | **새 번호 (189)** · 열림 · 다음 `web/joinAgeGate.test.js` 손 회차 | 날짜 = 다섯째 미고정 상태 변수(CLAUDE.md 규율 5). 다음 발현 = 2028-02-29 의 전수 G — 그날 이름은 「과잉 차단」 이라 **제품 회귀로 오귀속**된다(원인 줄이 거짓 = 0384 §1 C 행과 같은 꼴). 지금 발현 0 · 손 0 · 억지 웨이브 아님 |
| qa-0384 N4 실제 자정 넘김 못 봄 | **기록 · 못 본 것** | qa 자체 공격 S2 가 자정 전에 끝났다(약한 공격) — 칸이 자정을 넘기는 판은 관측 0. (189) 를 고치는 회차가 같은 Date 고정 장치로 「자정 넘김」 칸을 같이 본다(고정 시각 23:59:59.900 출발) |
| qa-0384 N5 통과 칸이 page 기본 20 s 에 묶임 | **받음 · 의도** | 전에는 무상한 await(멈춤 → 40 분 뒤 이름 없는 cancelled)이었다. 지금은 「생일 없는 요청만 오고 노트도 없다」 가 20 s TimeoutError 빨강 = 이름은 없지만 **상한 있는 빨강** — 0384 N1 처분의 목적(G 하나를 통째로 먹지 않는다)을 채웠다. 이름 붙이기는 비용 대비 값 낮음 |

### 2-3. 그대로인 것

(186)(187)(188) 열림 그대로 · (133) 열림(`/design-login` 대기) · (183) = 다음 서버 배포 K4 체크 줄. (188) 에 사실 한 줄 보탬(OPEN-1): 같은 꼴의 기기 카드 기록 저장은 K-023-a ①(10-27)이 개인정보 안내 문장으로 이미 고지했다 — 측정 회차가 그 문장과 실제 키(호스트 생일 포함 여부)를 같이 댄다.

**장부 셈**(README §8-b 22 정규식 `✅[^\n]*(닫힘|닫음)` · 블록 머리 `/^## \d+(?:-b)?\. .*?\((\d+)\)/`): 이 판정 전 블록 87 · 닫힘 35 · 열림 52 → 뒤 블록 88 · 닫힘 36 · 열림 52((180) 닫힘 · (189) 신설).

## 3. 순서 · 겹침 — 정직하게

총괄 §28 순서 그대로: **ⓐ 마감(끝) → (가) CI/health 복구 → (나) ARCHIVE 갈래 2.** 두 웨이브는 쓰는 파일 집합이 겹치지 않는다((가) = `web/joinPass.test.js` · `web/v2CrystalFrame.test.js` · `tools/smoke.sh` · `tools/smoke.test.mjs` · `tests/e2e/run.mjs` / (나) = `.Lumi_doc/supervisor/**` · `_archive/INDEX.md`). 그래도 **G 를 하나로 합치지 않는다** — 까닭:

1. (나) 의 감독 손(AR9 승인 · AR-H 머리 닫기)은 저장소 안 쓰기라 **(가) 의 qa · G17 창 안에서는 못 한다**(README §8-b 11 — qa 도 게이트 창이다). 합치려면 (가) 커밋이 감독 회차를 기다려야 한다.
2. (나) 의 이동(AR5-6)은 총괄 손이라 도착 시각을 모른다. (가) 커밋을 그 뒤로 미룰 까닭이 없다.
⇒ **G17 = (가) 전용 · G18 = (나)(이동 뒤 한 번)**. 겹쳐 돌 수 있는 것은 **읽기 · `_workspace` 쓰기뿐**: AR0(측정)은 (가) 구현 동안 · AR9 제안 파일 만들기는 (가) qa 동안(저장소 추적 파일 손 0 · G17 창 밖).

**시간표(권고 · 야간 ~09:00)**: (가) 구현 00:10~01:30 ∥ AR0 → qa 01:30~02:30 ∥ AR9 제안 → G17 02:30~03:40 → (가) 커밋 → 감독 회차(AR9 승인 + AR-H) → [doc] 커밋 → AR5-6 이동 목록 → `[총괄 확인]` → 총괄 이동 → G18. 08:00 까지 이동이 안 오면 G18 은 AR9 · AR-H 트리로 돌고(아침 push 판단 대상 트리가 G 초록이게) 이동은 G19 로 미룬다. 다 못 하면 하는 데까지(§28).

## 4. 디자인 · Kenny · 총괄

- 디자인: 없음(새 브리프 0 · RC29-S 는 `/design-login` 뒤 그대로).
- Kenny: **새 K-026**(K4 · push · 비블로킹 · `[KENNY-아침]`) — 야간 웨이브가 끝난 판을 대상으로 아침에 한 번. 체크 일곱 중 ② 대상 수는 묻는 때 메인이 대고 채운다(KENNY.md). `ci.yml` 줄은 총괄 §27-4 가 이미 Kenny 에게 묻는 중 — 새 K 아님(C5 결과의 `npm` 설치 줄을 총괄 문안에 보탠다). K-025 열린 행 = Q2 + Q3 문안 선택. 블로킹 0.

**총괄 `REPORT.md` 맨 위에 올릴 문장(머리 시각 = 셸 `date`)**

```
(제목 줄 · 앞에 샵 둘) 2026-10-31 <셸 date> · 판정 0385 · ⓐ 마감 받음 · (180) 닫힘 · 다음 = CI/health 복구 → ARCHIVE 갈래 2
- 약관 연령 문장(c30dbfc)과 손님 나이 문(J)이 한 트리에 들어갔고 G16 두 판 3144/3144 초록 — (180) 을 미리 적은 여섯 칸 그대로 닫았다(좁힘 없음). K-025 Q1·Q3(방향)·Q4 는 결정 표로 옮겼고, 열린 것은 Q2 값과 Q3 문안 고르기뿐.
- 감독 정정 한 줄: push 가 약관 문장을 라이브로 낸다(content/ 는 Vercel 정적 서빙). 그래서 아침 push 질문(K-026)은 법무 문언 발신을 포함한다고 적는다.
- 다음(총괄 §28 순서): (가) CI/health 복구 = 판정 0385 §5(시험 두 파일 fetch 스텁 · e2e 시나리오 C · smoke.sh 헤더 대소문자 + 실패 줄 · playwright·S8n 은 측정만 · ci.yml 손 0) → G17 → (나) ARCHIVE 갈래 2 = §6(AR0 측정 · AR9 OPEN-1 합본 · AR-H 옛 머리 닫기 · AR5-6 이동 목록 → [총괄 확인] AR5-6 이동 준비) → 이동 뒤 G18.
- [KENNY-아침] 보탬: K-026 push(야간 웨이브 끝난 판 · 그때 대상 수를 대고 묻는다). 그 밖 누적은 22:06 항목 그대로.
- 이 판정은 push · 배포 · 서버 0.
```

## 5. 발주 (가) — CI/health 복구 웨이브(총괄 §27-4 승인 ②~⑤ · ① `ci.yml` 은 손 0)

> **위임 글 머리에 넣는 줄 다섯**: ⓐ README §8-b 12 + 총괄 §29(정션 = `cmd /c rmdir` 먼저 · `fsutil reparsepoint query` 로 0 확인 뒤 폴더 삭제 · 순서를 바꾸면 `content/` 가 지워진다) ⓑ 스크립트 · 탐침 = `_workspace/0385/<행>/scripts/` 에 남긴다 · `cmds.txt` = 출력 전문 ⓒ 야간 규칙 — push · 배포 · 서버 · 훅 · `.github/workflows/*` 손 0 · 무거운 시험은 `HEAVY_TEST.lock` · 빈 메모리 3 GB 미만이면 브라우저 시험 시작 0 ⓓ 「울릴 것 먼저」 의 빨강 원자료 = **이 회차 실행의 원출력**(CI-D 로그를 잘라 쓰지 않는다 · §8-b 13 ⓓ) ⓔ 커밋 메시지 = `git commit -F <스크래치 파일>`.

| 행 | 무엇 | 구현 · 자리 · 같이 도는 것 | 울릴 것 먼저 | 받는 기준 | 멈춤 칸 |
|---|---|---|---|---|---|
| **C2** (②) | `web/joinPass.test.js:94` · `web/v2CrystalFrame.test.js:26` 의 fetch 스텁을 `readFileSync(fileURLToPath(url))` 꼴로(`decodeURIComponent` 도 빠진다 — `fileURLToPath` 가 푼다). 전수 목록 먼저: `git grep -n "replace(/^file:"` = 2(감독 셈) + 테스트에서 `new URL(…).pathname` 을 fs 에 넣는 자리 · 손 변환 꼴 전수(절대수 · 파일:줄) — **고치는 것은 둘뿐**, 나머지는 목록에만(실행 규칙 5) | **Sonnet** · 저장소 안 · C4 와 같은 에이전트(파일 겹침 0) | 탐침 `_workspace/0385/C2/scripts/probe.mjs`: 입력 셋(`file:///home/runner/work/Lumi/Lumi/i18n/ko.json` · 퍼센트 인코딩 한글/공백 경로 · `file:///C:/kenny_work/260630_Lumi/i18n/ko.json`) → HEAD 식(두 파일의 줄을 **읽어서** 평가 · 파일:줄 · hash 찍음 · 손으로 베끼지 않는다) vs `fileURLToPath(u, { windows: false })` · `{ windows: true }`(Node 24 · 감독 `node -v` v24.7.0). HEAD POSIX 입력 = 앞 `/` 잃음(빨강 원출력) · 새 = 같음 | 탐침 POSIX 3/3 같음 · 윈도 입력은 HEAD = 새(같은 파일 `existsSync` true) · 두 시험 단독 3 판 초록 · 시험 수 · 이름 HEAD = 새(절대수) | 시험 수 · 이름이 바뀜 · 윈도 단독 빨강 |
| **C2-L** (선택) | 리눅스 재현 — **이미 떠 있는** WSL 배포판이 있을 때만(`wsl -l --running` · 새로 띄우지 않는다 · 빈 메모리 ≥ 3 GB): 저장소를 WSL `/tmp` 로 `git clone`(정션 금지) → 두 시험 HEAD(빨강 6 = P2 · P2c · P3 · P4 · C1 · C2 기대) · 새(초록) | C2 와 같은 에이전트 · 저장소 쓰기 0 | — | 원출력 두 판 | WSL 없음 = 「리눅스 미재현 · 첫 관측 = push 뒤 CI」 로 적고 넘어간다(멈춤 아님) |
| **C4** (④) | `tools/smoke.sh` 헤더 **이름** 대조를 대소문자 무시로(매칭용 소문자 사본 · Origin 값도 소문자로 비교) + CORS 실패 시 응답 헤더를 **걸러서** 찍는다: 상태 줄 · `access-control-*` · `vary` 만(`set-cookie` 등은 안 찍는다 — health 로그는 GitHub 에 남는다). 전수 먼저: smoke.sh 안 **헤더 이름**을 글자로 대는 자리 전수(절대수 · 줄) — 같은 결함 꼴이면 같이 · 본문(`has`/`lacks` 의 JSON 본문) 대조는 손 0. POSIX `sh` 유지(`npm run deploy` 가 Git Bash `sh` 로 부른다) | **Sonnet** · C2 와 같은 에이전트 | `tools/smoke.test.mjs` 에 **S6**(목 앞 프록시가 ACAO 헤더 이름을 소문자로 바꿔 보냄 = h2 꼴) → HEAD smoke.sh = 「CORS ACAO 없음」 ✗ 원출력 | S6 새 판 ✓ · **S6b**(소문자 + 다른 Origin) = 여전히 ✗ 「다른 Origin」 · **S6c**(ACAO 없음 + 프록시가 `set-cookie` 주입) = ✗ + 출력에 걸러진 헤더 줄 있음 + `set-cookie` 글자 0 · 기존 S1~S5 그대로 · smoke.test 단독 3 판 · 새 시험 수 = 선언 수(G17 기준에 씀) | HEAD 에서 S6 이 안 울림(흉내가 틀림 → 가설 시험 무효 · 감독) · 고치려면 `health.yml` 손이 필요 |
| **C3** (③) | `tests/e2e/run.mjs` 시나리오 C 를 KR 기본 길(`#/couple` → `#/v2/couple` 갈음 · `web/app.js:8353` 부근)에 맞춘다 — 셀렉터는 **제품에 이미 있는** 것만(`web/` 손 0 · 새 data-role 0). C 가 서면 B 가 처음 닿는다 — B 가 같은 까닭(낡은 스크립트)이면 같이, **제품 결함이면 멈춤** | **Sonnet** · 저장소 안(`tests/e2e/` 만) · C2/C4 와 동시(파일 겹침 0 · 포트 4173 · 메모리 3 GB 미만이면 직렬) | 이 회차 `npm run test:e2e` HEAD 원출력(A 통과 · C 멈춤 · B 미도달 기대) | 로컬 3 판 A · B · C 전부 통과 · 시나리오 수 절대수 출력 · `HEAVY_TEST.lock` 안에서 | `web/` 손이 필요 · B/C 실패가 제품 쪽 · v1 길을 지워야만 섬(VN 은 v1 이 산다 — 지우지 않는다) |
| **C5** (⑤ · 측정만) | ⓐ playwright 4건(`0248-seat-census` · `0250-dark-cells` · `0252-dark-axes` · `round-walk`): import 꼴 · 브라우저 실제 기동 여부(`launch(` 유무) · unit 잡 설치 줄 유무(`ci.yml` **읽기**) → 「워크플로 몫(`npm ci` · 필요 시 `npx playwright install chromium`)」 줄 수 초안 텍스트 ⓑ S8n(`tools/suite-run.test.mjs:197` · `LUMI_PROC_TABLE_TIMEOUT_MS=1`): 리눅스 표 읽기 갈래(`ps` spawnSync)와 윈도 갈래를 **코드로** 가르고, 다시 읽기가 같은 손잡이 상한을 물려받는지 · `ETIMEDOUT` 이 첫 읽기인지 다시 읽기인지 — C2-L 이 섰으면 WSL 에서 그 시험 하나 단독 | C2/C4 에이전트가 이어서 · 저장소 쓰기 0 · `_workspace/0385/C5/` | — | 분류 절대수(ⓐ 4 = 워크플로 몫 n + 그 밖 n · ⓑ 원인 = 확정/추정/모름 중 하나 · 근거 줄) · 고침 0 | — |
| **qa** | C2 + C4 + C3 · 본 바이트 = 커밋 바이트 · 위 울림 전부 재현 + 행마다 자체 뮤턴트 ≥ 1(예: C4 = 대소문자 무시를 상태 줄까지 넓혀 `HTTP/2 200` 을 ACAO 로 오인하게 하는 뮤턴트 · C2 = `fileURLToPath` 를 `url.pathname` 으로 바꾼 뮤턴트가 윈도 사본에서 우는가) · e2e 3 판 재현 | **Opus** · 혼자(게이트 창) · `C:\tmp\lumi-qa0385` · 정리 = 줄 ⓐ | — | 블로킹 0 · hash 일치 · `verdict.txt` 형식(README §10-d) | 블로킹 ≥ 1 |
| **G17** | 전수 두 판 · 혼자 · 출발판 = `_workspace/0384/G16/run.sh` 복사 · 시험 수 기준 = **G16 이름 목록 3144 + C4 새 시험 선언 수**(C2 · C3 = 0 · e2e 는 전수 밖) · 감독 파일 쓰기 0 | 메인 **Sonnet** | — | 두 판 fail 0 · cancelled 0 · 이름 = 기준 · 잔여 0 · t170 두 판 줄 | fail ≥ 1(재실행 말고 감독) |
| 커밋 | `[test]` C2 → `[tool]` C4 → `[test]` C3 · 메시지에 「push 승인 밖」 · C5 는 커밋 0(측정 원자료만) | 메인 | — | 마지막 `HEAD^{tree}` = G17 임시 인덱스 트리 | 불일치 |

- **동시 · 모델(README §11-e)**: Sonnet C2·C4(·C5) ∥ Sonnet C3 ∥ Sonnet AR0(§6 · 읽기) = 셋 · Opus 0 → qa(Opus) 혼자 ∥ AR9 제안(Sonnet · `_workspace` 만) = 둘 · G17 혼자.
- **이 웨이브가 닫지 못하는 것(정직하게)**: GitHub `ci` · `health` 가 실제로 초록이 되는지는 **push 뒤에만** 보인다(아침 K-026). 예상 = `ci` unit `not ok` 18 → 11(얕은 이력 7 은 ① 몫) → C2 로 5 → C5 결과대로 ①과 같은 워크플로 손이면 0 · `health` = C4 가설이 맞으면 초록 · 틀리면 걸러진 헤더 줄이 다음 가설을 준다. **(b)(c) 분류 18 의 몫이 이 웨이브로 바뀌는 수를 커밋 메시지에 절대수로 적는다**(「CI 고침」 으로 묶지 않는다).

## 6. 발주 (나) — ARCHIVE 갈래 2(총괄 §28 승인 · `ARCHIVE_PLAN.md` v2 결정 표 · ★ = 이 판정이 바꾼 것)

### 6-1. 훅 동작 — 감독 소유 파일을 옮길 때(이동 전에 AR0 이 실측으로 확정)

| 무엇 | 지금 가드(`deny-guard.mjs:41-46 · :470 · :498`) | 계획 |
|---|---|---|
| `NNNN-order-*.md` · `D0001-order-*` | `SUPERVISOR_OWNED` 정규식 `supervisor[\\/](?:_archive[\\/]\d{6}[\\/])?[0-9A-Za-z]+-order-[^\\/]*\.md$`(4f51bac) — 옮긴 뒤에도 감독 소유 · `lumi-director` 만 편집 | 이동 = **총괄 Windows git 한 번**(메인 Bash `git mv` 는 원본 · 대상 경로가 둘 다 정규식에 걸려 `:498` 이 막는다 · ⛔경로를 스크립트로 조립해 피하기 = README §11-c 「문자열 조립 금지」) |
| `NNNN-report-*.md` · 합본 `0030.md` 류 · `0236-*`(order 마디 없음) | 소유 정규식 밖 — 메인도 손이 닿는다 | 그래도 **같은 목록 · 같은 총괄 커밋**으로 옮긴다(둘로 쪼개면 order/report 짝이 한 커밋 동안 갈라진다) |
| `README` · `STATE` · `LEDGER` · `KENNY` | 정규식에 `_archive` 갈래 **없음** — 옮기면 보호를 잃는다 | ★**이동 0**(제외 목록에 이름으로 적는다) · KENNY 는 AR10 에서 제자리 포인터만 |
| `OPEN-1.md` · `RULES.md` · 새 `_archive/202610/OPEN-1-closed.md` | 소유 정규식 밖(가드는 이 파일을 안 지킨다 — `ARCHIVE_PLAN` §2-4 표 그대로) · 단 셸 히어독/`-e` 쓰기는 `editor-only` 규칙이 막는다(이 회차 감독 실측: 히어독과 OPEN-1 경로가 한 셸 명령 문자열에 같이 있자 쓰기 대상이 스크래치였는데도 막혔다 — 명령 꼴 규칙 · README §8-b 16) | 쓰기는 파일 도구 또는 `_workspace` 스크립트 · 소유는 README §1-b 대로 감독 |

### 6-2. 행

| 행 | 무엇 | 누구 · 모델 · 자리 | 검증 · 받는 기준 | 멈춤 칸 |
|---|---|---|---|---|
| **AR0** | 측정만 · 출력 = `_workspace/0385/AR0/`: ① **가드 정규식 실측** — `deny-guard.mjs` 를 import 해 `SUPERVISOR_OWNED` 로 표본 판정(`/` · `\` · 절대 `C:\…` 셋 꼴 × `_archive/202610/0001-order-x.md` 참 · `_archive/2026-10/…` 거짓 · `_archive/202610/sub/…` 거짓 · `_archive/202610/0001-report-x.md` 거짓 · `_archive/202610/README.md` 거짓 · `_archive/202610/D0001-order-x.md` 참) · 결정 함수가 export 돼 있으면 같은 표본을 `agent_type` 없음 / `lumi-director` × Edit · Bash(`git mv`) 로(표본 수 절대수 · 기대 ↔ 실제 표) ② `node tools/supervisor-readers.mjs` 전문 → A(합본 13) + B(0001~0099) 안에서 코드가 읽는 파일 = **남김 목록**(손 목록 금지 · 결정 3) + D 구간 남김 다섯(0216 · 0222 · 0224 · 0230 · 0236)이 도구 출력과 같은지 ③ A + B 머리 `상태` 분류(첫 줄) + 비닫힘마다 그 번호를 `선행:` 으로 받은 뒤 파일(사슬) — AR-H 표(파일 · 지금 상태 · 이은 번호) ④ ★**합본 재생성**: `C:\tmp\lumi-0385-ar0` worktree 에서 `node tools/bridge-round.mjs --merge NNNN` 13 개 → 추적 파일과 `cmp`(같음 n/13 · 결정 9) + `--merge` 가 **어디에 쓰는지**(이동 뒤 돌리면 옛 자리에 다시 생기는가) ⑤ 이동 전 기준선 = `bridge-round --audit` · `pending-audit` · `order-conflict` · `report-check` · `0224-guard` · `0228-guard` · `0218-pack-source` · `0334-untagged-commits` 출력 전문 + 각 도구가 **최상위만** 읽는지(코드 줄) → 이동 뒤 기대 차이를 **미리** 적은 표 ⑥ OPEN-1 · KENNY 를 읽는 도구 · 시험 전수 + 그중 **줄 번호 · 블록 수**를 단언하는 것 ⑦ 갈래 1 진행 상태(`_archive/INDEX.md` · `_archive/202610/` 는 있다 — 1~4 중 어디까지 커밋됐나 · `git log -- _archive`) | **Sonnet** · 읽기 · (가) 구현과 동시 · G17 창 밖 | 출력 전문 · 칸마다 절대수 · 「모름」 은 모름으로 셈 | 가드 표본 기대 ↔ 실제 하나라도 다름(= 4f51bac 가 안 덮음 → 이동 0 · 감독) · 합본 재생성이 다름 → 결정 9 그대로 「이동 · 삭제 아님」(멈춤 아님 · 적음) |
| **AR9-P** | ★OPEN-1 닫힌 블록 합본 **제안 파일**을 도구로: `_workspace/0385/AR9/scripts/split-open1.mjs`(파일 도구로 씀 · 히어독 금지) → `proposed/OPEN-1.md` + `proposed/OPEN-1-closed.md`. 규칙 = README §8-b 22 정규식으로 닫힌 블록만 옮기고 ★**블록 머리 줄은 OPEN-1 에 남긴다**(그 아래 한 줄 = 「✅닫힘(블록의 닫힘 줄 날짜 · 판정) → 본문 .Lumi_doc/supervisor/_archive/202610/OPEN-1-closed.md」) — 결정 10 의 「포인터 한 줄」 을 바꾼 까닭: 머리를 남기면 장부 셈 정규식의 블록 수 · 닫힘 수가 **이동 전후 같다**(불변식으로 쓴다) · 번호 grep 도 그대로 닿는다. 번호 없는 절(`## 1~7` · ★`## 6-d` 163,905 B = OPEN-1 의 44%)은 **손 0** | **Sonnet** · `_workspace` 만 · (가) qa 동안 가능 · G17 창 밖 | 도구 출력에 불변식 다섯: ⓐ 셈 전후 같음(이 판정 뒤 기준 블록 88 · 닫힘 36 · 열림 52) ⓑ 옮긴 블록 본문 바이트 연결 = 원문 그 블록들 바이트(sha256 같음) ⓒ `\((\d{3})\)` 번호 집합: OPEN-1 ∪ closed ⊇ 원문 ⓓ 열린 블록 바이트 불변 ⓔ 줄일 바이트(감독 실측 = 닫힌 번호 블록 94,479 B / 370,690 B · 이 판정 뒤 다시 잼) · 단독 = AR0 ⑥ 이 찾은 OPEN-1 독자 시험 초록(제안 파일을 사본에 넣고) | 불변식 하나라도 깨짐 · 독자 시험이 줄 번호를 단언함(→ 감독) |
| **AR-D** | ★감독 회차 하나(트리거 = AR0 + AR9-P 도착 · `lumi-direct`): ⓐ AR9-P 승인/반려(불변식 · 구조 diff 로 · 94 KB 를 손으로 다시 읽지 않는다) ⓑ **§6-d 처분 판정**(OPEN-1 바이트의 절반 · AR9 정의 밖 — 닫힌 서술인지 · 같은 꼴로 옮길지) ⓒ **AR-H** = AR0 ③ 표의 B 구간 비닫힘 머리를 감독이 닫음(`상태: 닫힘` · `닫힘사유: 후속 NNNN 이 이음 · 보관 전 정정` · 결정 6) — ★**합본 13 의 머리는 손 0**(생성물 — CLAUDE.md 규율 6 · 손으로 고치면 재생성이 지운다 · 생성물은 생성된 그대로 옮긴다) | **케빈(Opus)** · 감독 파일 쓰기 · G17 창 밖 · (가) 커밋 뒤 | 감독이 판정 줄을 다음 판정서에 · 적용 = ⓐ 승인 시 메인이 제안 파일 두 개를 제자리로 복사(바이트 = 감독 승인 바이트 · 소유 위반 아님 — 내용은 감독 판정 · 바이트는 도구) · 복사가 가드에 막히면 §8-b 24 길(총괄 복사) | — |
| **AR-V** | AR-D 적용 뒤 단독 검증: AR0 ⑤ 도구 전부 다시 → 차이가 AR0 기대표와 같음(머리 닫기로 「진행 중」 · 이월이 준 수 = AR-H 파일 수) · `report-check` · `0224-guard` · `0228-guard` 초록 · OPEN-1 독자 시험 초록 → `[doc]` 커밋(AR9 · AR-H 따로 둘) | 메인 **Sonnet** | 원출력 · 커밋 2 | 기대표와 다른 차이 → 감독 |
| **AR56** | 이동 목록만(실행 0): `_workspace/0385/AR56/move-list.tsv`(원본 → `.Lumi_doc/supervisor/_archive/202610/<같은 이름>` · A 13 + B 구간 전부 − AR0 ② 남김 목록 · order/report 둘 다 · `D0001` 제외 · `0010` 중복 둘 다 이름으로) + `git-mv.ps1`(총괄이 돌릴 명령 · 경로 고정 · 와일드카드 0) + `INDEX-rows.md`(`_archive/INDEX.md` 형식 `경로 \| 원위치 \| 사유 \| 날짜` · 갈래 1 형식 그대로) + `leave-list.txt`(남김 · 사유 · 도구 근거 줄) + 이동 뒤 검증 명령 목록 → REPORT `[총괄 확인] AR5-6 이동 준비` | 메인 **Sonnet** · `_workspace` 만 | 목록 수 절대수 = A 13 + B n − 남김 m · 남김 다섯(D 구간)이 목록에 0 | 남김 목록이 도구 출력이 아님 |
| (총괄) | `git-mv.ps1` 실행 · `INDEX.md` 행 · 한 커밋 · ORDERS 로 알림 | 총괄 | — | — |
| **G18** | 이동 커밋 뒤 전수 두 판 · 혼자 · 출발판 = G17 `run.sh` · 기준 = G17 이름 목록(이 웨이브 새 시험 0 기대) + 이동 뒤 AR0 ⑤ 도구 재측정 = 기대표 · `deny-guard.test` 단독 · ⛔이동 뒤 `bridge-round --merge` 실행 금지(AR0 ④ 가 옛 자리에 쓴다고 보이면) | 메인 **Sonnet** | 두 판 fail 0 · cancelled 0 · 이름 같음 · 잔여 0 | fail ≥ 1(재실행 말고 감독 · 되돌림은 총괄 `git revert` 한 번) |

- **AR7-8(C · D 구간) · AR10(KENNY)** = 이 웨이브 밖(결정 1 — A · B 이동 뒤 전수 초록을 본 **다음** 회차). AR10 때 K-023 · K-023-a 옛 행(이행 끝인데 열린 표에 남음)도 같이 결정 표로.
- **동시 · 모델**: AR0(Sonnet · 읽기)는 (가) 구현과 · AR9-P(Sonnet · `_workspace`)는 (가) qa 와 — 셋째 자리 규칙(§11-e) 안. AR-D 는 Opus(감독) · G17 뒤.

## 7. 금지

| ⛔ | 무엇 |
|---|---|
| 78 | (가) 에서 `.github/workflows/*` · `tools/health*` · `package.json` 의 의존성 줄 손 · `npm install` 실행 · 서버에 GET/OPTIONS 밖 요청 · smoke 를 프로덕 주소로 돌리기(smoke.test 는 목만) |
| 79 | C2 에서 두 파일 밖 `pathname` 꼴 고치기(목록만) · C3 에서 `web/` 손 · 새 `data-role` · v1 길 지우기 · 실패하는 시나리오를 빼서 초록 만들기 |
| 80 | C4 에서 실패 시 응답 헤더 전부 찍기(`set-cookie` 등 걸러지지 않은 줄) · 본문 대조 손 · `bash` 전용 문법 |
| 81 | (나) 의 어느 행이든 `git mv` · 이동 실행(총괄 몫) · 경로를 스크립트 · 변수로 조립해 가드를 피하기 · `README`/`STATE`/`LEDGER`/`KENNY` 이동 · 합본 머리 손 · OPEN-1 의 번호 없는 절 손(AR-D 판정 전) · 이동 뒤 `bridge-round --merge` |
| 82 | G17 · G18 빨강을 재실행으로 덮기 · G 를 본 뒤 이 판정서의 칸 고치기 · G 창 안 감독 파일 쓰기 · 도착 커밋에 `읽은시각` 채우기 · `git add -A` · `git stash -u` |
| 83 | qa-0384 N2 의 R1 이름을 Q3W 커밋 밖에서 바꾸기 · (189) 를 이번 두 웨이브에 끼워 넣기 |
| (그대로) | 0383 ⛔67~70(Q3 승인 전 `terms.sections.4` 손 · Q2 자리 · 과금 · 광고 · 결제 · 환불 · vi legal · 제3자 `minAge:10` · 시드 · `lumi:*`) · ⛔71(디자인 정본 파일) · ⛔72 중 `sql/` · `tools/deploy.sh` · `.claude/hooks/` · push · 배포 · SSH · 실DB(ARCHIVE 금지 줄은 §28 승인으로 이 판정 §6 범위만 풀림) · 0384 ⛔74(legal 파일 쓰기 · `ROUND_ALLOW` 추가) |

## 8. 못 본 것 · 지표

- 못 본 것: 라이브(push 0 — J · 약관 문장 둘 다 미발신) · 실 PHP · 실 DB 손님 문 · 2 월 29 일(qa 시계 공격 S1 만 · (189)) · 실제 자정 넘김(qa N4) · 리눅스(CI-D 코드 읽기 · C2-L 이 있으면 그때) · GitHub `ci` · `health` 의 실제 초록(push 뒤만) · health 러너가 h2 인지(가설 · C4 의 걸러진 헤더 줄이 가린다) · S8n 원인(C5 전 미확정) · `--merge` 재생성 바이트(AR0 ④ 전) · AR-H 대상 수(AR0 ③ 전 · 계획서 v2 의 0001~0099 비닫힘 44 는 첫 줄만 본 셈) · `ARCHIVE_PLAN` 갈래 1 의 커밋 상태(`_archive/INDEX.md` · `_archive/202610/` 가 있다는 것만 봄) · OPEN-1 §6-d 의 내용(크기만 잼) · 디자인 라이브(403).
- 지표: 트리거 1(B) · 닫음 1((180)) · 새 번호 1((189)) · 보탬 1((188)) · 뒤집힘 0 · **감독 결함 1**(0384 §3 라이브 경로 — 옛 개정 줄과 안 댐) · 예상 대조 Y1~Y7: 맞음 6 · 틀림 1(Y5 — 요약을 원자료로 읽음) · §10-b 8 해당 0 · 행 = 발주 둘((가) 7 행 · (나) 7 행 + 총괄 1) · Kenny 새 K 1(K-026 · 비블로킹) · 블로킹 0.
