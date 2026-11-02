---
seq:        0392
방향:        order
트랙:        코드
선행:        0391
발신:        2026-11-02T11:40+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-02T11:40+0900`(`_workspace/0391/qa/verdict.txt` 전문 · `_workspace/0391/qa-input-sha.txt` · 판정서 0391 전문 · `tools/tmp-rm.test.mjs` 1~80 · 252~291 행 · `tools/tmp-rm.mjs` 80~189 행 · README §8-b 27 · OPEN-1 (189)(190) 블록 · `.github/workflows/ci.yml` runs-on · node-version 줄 · `git status --short` 를 본 뒤 · 이 파일 쓰기 직전). HEAD `727909b` · 작업 트리 = 미커밋 6 파일(qa 입력과 같은 목록)
상태:        열림
닫힘사유:     —
다음보고:     0393
읽은시각:     2026-11-02T12:05+0900
---

# 판정 0392 — **qa-0391 B1 = 시험 결함 · 고친다**(T9 의 디스크 폴더 이름이 posix 에서 `/tmp/lumi-` 접두 밖이었다 = README §8-b 27 「`lumi-` 아래만」 을 시험 자신이 어겼다) · 꼴 = **디스크 이름을 `lumi-` + 대문자 꼬리로**(접두는 그대로 두고 대소문자 차이를 접두 **뒤**에 둔다) · posix 단언 = `realpath-outside` → **`PASSED`**(이제 posix 갈래가 재는 것이 **접두 검사가 아니라 대소문자 비교 그 자체**다) · N6 같이 고침 · N1~N3 = (190) 덧 등재 · N5 = (189) 덧 · N4 · N7 = 처분 없음 · **SM · LY 바이트 동결 · RM2′ 만 재qa · G23 은 셋 함께 한 번**

> 트리거 = A(멈춤 칸 · 0391 §3 qa 행 「블로킹 ≥ 1」 · 메인 요청). 0391 은 열린 채 둔다(이 판정이 0391 의 RM2 · qa · G23 행만 갈아 끼운다 · 나머지 행 · 금지 그대로).

## 1. 받은 사실 · 예상 ↔ 실제

- **받음**: qa-0391(Opus · 혼자) 블로킹 1 = **B1** · 비블로킹 N1~N7 · SHA-SAME(입력 6 파일 시작 = 끝) · 저장소 쓰기 0 · SM · LY 「반드시 볼 것」 통과 · RM2 는 B1 외 통과(MN1 → T8 · MQ12 → T9 그 이름으로 · 옛 0390 뮤턴트 전부 HIT).
- **B1 원자료**: `_workspace/0391/qa/raw-rm-wsl-posix.txt` — WSL node v18.19.1 · 사본 단독 tests 9 · pass 8 · fail 1 · `not ok 9 - T9` · `outside-prefix — 접두 밖 · /tmp/LUMI-TMPRM-92CD52A3275F-PROT` · stack `tmpRm (tmp-rm.mjs:184)` ← `tmp-rm.test.mjs:289`(finally) · 진단 줄 「linux 사유 = realpath-outside」 는 찍힘 = 본 단언 통과 · 정리 실패.
- **예상 표**(qa verdict 와 패킷만 읽고 · 시험 · 도구 줄을 보기 전에 적은 것 → 실제):

| # | 물음 | 예상 | 실제 | 내 모형의 어디가 |
|---|---|---|---|---|
| E1 | B1 은 도구 결함인가 시험 결함인가 | 시험 결함(도구는 posix 에서 대소문자를 가리는 것이 옳다 · 0391 §2-2 가 그렇게 시켰다) | **맞음.** `tmp-rm.mjs:98` posix = `s.startsWith(pre)` 대소문자 구분 · 시험 `:272` 이 `prot.toUpperCase()` 로 **접두 `lumi-` 까지** 대문자로 만들었다 → `/tmp/LUMI-…` 는 접두 밖 | — |
| E2 | 0391 §2-2 의 내 글자가 이 꼴을 불렀나 | 아마 그렇다 | **그렇다.** 내가 「디스크 폴더는 **대문자** `LUMI-TMPRM-<R>-PROT`」 · 「posix = `realpath-outside` 또는 접두 밖」 이라고 적었다 — **접두까지 대문자인 이름을 내가 지정했다.** 그리고 「posix = 접두 밖」 을 단언 후보로 적은 순간, 그 폴더가 §8-b 27 의 유일한 삭제 길로는 못 지우는 폴더라는 것을 못 봤다 | ★감독 결함 1. 내 칸이 **본 단언만** 설계하고 **정리 경로**(같은 규칙 아래서 돌아오는 길)를 설계하지 않았다. 「만들 수 있다」 와 「규칙대로 치울 수 있다」 는 다른 칸이다 |
| E3 | posix `realpath-outside` 단언은 무엇을 쟀나 | 대소문자 fold 를 잰다고 봤다 | **아니다.** `realpath-outside` 는 `:147` 접두 검사에서 서고 `:150` 보호 이름 비교(fold 자리)에 **닿지도 않는다** — posix 갈래는 MQ12 축을 원리적으로 못 봤다. 「posix 는 가린다」 라는 시험 이름이 거짓 진술이었다 | 단언 값이 맞는 것과 단언이 그 축을 지나는 것은 다르다(상위 조항 — 관측 대상이 좁았다) |
| E4 | 리눅스 관측이 RM2 원자료에 있었나 | 없을 것 | **없다**(qa: RM2 run1~3 = win32 뿐) | — |

## 2. 처분

### 2-1. ① B1 = **디스크 이름을 `lumi-` + 대문자 꼬리로 · posix 단언 = `PASSED`**(행 RM2′)

후보 셋을 규칙에 댄 결과:

| 후보 | §8-b 27 · ⛔104 대조 | 판정 |
|---|---|---|
| (가) posix 정리를 비재귀 `rmdirSync` + 접두 단언으로 | 지울 폴더 `/tmp/LUMI-…` 는 **접두 밖** — 「접두 단언」 을 걸면 그 단언이 실패하고, 안 걸면 §8-b 27 「`lumi-` 아래만 · 도구 또는 단언 넷 뒤 `rmSync` 만」 밖 삭제 길을 시험이 새로 연다(ⓓ 의 `/s` 없는 `rmdir` 허용은 **정션 풀기**에 한한다) | ❌ |
| (나) posix 에서 대문자 폴더를 아예 안 만듦(정확히는 접두 밖 폴더를 안 만듦) | 픽스처 전부 `lumi-` 아래 · 정리 = `tmpRm` 그대로 · 시험 파일 머리 `:4-5` 의 약속(「전부 `lumi-tmprm-` 아래 · 치울 때도 이 도구로만」)과 맞음 | ✔ — 아래 꼴 |
| (다) T9 posix 분기 skip + 사유 | 0391 §2-2 「posix … skip 0」 · README §8-b 28 ⓑ(돈 적 없는 시험은 아무것도 안 보장한다) · CI 가 리눅스라 **CI 에서 T9 가 영영 안 도는 꼴** | ❌ |

**꼴(못 박는 글자)** — `tools/tmp-rm.test.mjs` T9 블록만. `tools/tmp-rm.mjs` **바이트 0**(sha256 앞 16 `24dc9cd60edd062d` 그대로).

1. 디스크 이름 = `'lumi-' + prot.slice('lumi-'.length).toUpperCase()` → `lumi-TMPRM-<HEX>-PROT`. 시험 안에서 세 줄 단언: `startsWith('lumi-')` · `!== prot` · `.toLowerCase() === prot`(접두는 같고 꼬리만 대소문자가 다르다는 것을 시험이 들게 한다). 변수 이름 `upperDisk` → `caseDisk`(이름이 거짓말을 안 하게).
2. 단언: **윈도 = `recover-protected`**(그대로 · realpath 첫 마디 `lumi-TMPRM-…-PROT` 를 fold 해야 보호 이름과 같다) · **posix = `PASSED`**(접두 검사는 통과하고 · 보호 이름 비교에 **닿은 뒤** 대소문자가 달라 보호에 안 걸린다 = 「posix 는 가린다」 가 비로소 그 자리를 지난다 · `validate` 는 지우지 않는다). `:283` 주석을 이 뜻으로.
3. 정리 = **N6 같이**: `mkdirSync` · `mkLink` 를 `try` 안으로. `finally` = 별칭이 `lstat` 으로 있고 링크면 `unlinkLink` · `caseDisk` 가 있으면 `tmpRm(caseDisk, { cwd: '' })`(posix 에서도 이제 접두 안이라 도구가 지운다). 없는 것을 풀려다 던져서 원래 실패를 가리지 않게(존재 확인 뒤만).
4. 파일 머리 「못 보는 것」 에 한 줄: 「T9 posix 갈래는 `/tmp` 가 링크가 아닌 리눅스를 전제한다(macOS `/tmp → /private/tmp` 면 `realpath-outside` 로 다른 자리에서 선다 · 이 저장소 CI = ubuntu)」.
5. 선언 수 = 그대로(T9 하나 · 0391 기준 +2 유지).

**수락 뮤턴트(RM2′ 와 qa 둘 다 · `C:\tmp\lumi-…` 사본에서만 · 저장소 파일 0)**:
- **MQ12**(realpath 첫 마디 비교의 fold 지움 · `tmp-rm.mjs:150`) → **윈도**에서 T9 그 이름으로 빨강(0391 그대로).
- ★**MP1(새 · posix 축)** = `tmp-rm.mjs:130` 의 `fold` 를 플랫폼 무관 `toLowerCase()` 로 → **리눅스**에서 T9 그 이름으로 빨강(`recover-protected` 가 나와 `PASSED` 단언이 운다). 이 뮤턴트가 안 울면 posix 갈래는 여전히 그 축을 안 지나는 것이다 = 멈춤.
- MN1 → T8 그대로(시험 바이트 안 바뀜 · 재확인만).

### 2-2. ② N1~N7

| N | 처분 | 근거 |
|---|---|---|
| N1 중복 ACAO 줄(첫 줄만 봄) | **등재만** — OPEN-1 (190) 덧 ⓘ(다음 웨이브 후보) | 퇴행 아님(옛 코드도 같음). SM 은 health 를 **처음** 엄격하게 바꾸는 push 다 — 같은 판에 「다중 ACAO = ✗」 까지 더하면 프로덕이 실제로 두 줄을 내는 경우(Apache · PHP 이중 헤더) health 빨강의 원인이 둘로 갈린다(한 번에 한 변수 · (190) 「왜 지금 안 고치나」 와 같은 이유). P0 은 값만 봤고 **줄 수는 안 셌다** — 다음 웨이브 P0 이 OPTIONS 3 회의 ACAO **줄 수**를 먼저 잰다 |
| N2 뒤 공백 제거 잠금 0(QS5 생존) | **등재만** — (190) 덧 ⓘ 같은 묶음 | 동작은 탐침으로 맞다 · 지금 SM 바이트를 열면 SM 재qa 가 붙는다(이 판정은 재qa 를 RM2′ 하나로 좁힌다) · 다음 smoke 웨이브의 수락 뮤턴트로 QS5 를 그대로 쓴다 |
| N3 `…-Origin-X` 만 있으면 문구가 「다른 Origin」 | **등재만** — (190) 덧 ⓘ 같은 묶음 | ✗ 판정은 맞음 · 문구만 |
| N4 T-S6f-lowercase 가 S6f · S6g 둘 다 운다 | **처분 없음** | 「그 이름으로」 충족(S6g 포함) · SM 원자료와 같음 |
| N5 LY 「하루 전」 칸 = +1 일 한 점 | **등재만** — OPEN-1 (189) 덧(닫는 블록의 「못 보는 것」 한 줄) | 경계 정확성은 통과 칸 + 제품 판정(`selfBirthVerdict`) 단언이 함께 든다 · LYM2 가 「제품 함수를 실제로 부른다」 를 관측했다 · 한 점 더 넣으려고 LY 바이트를 여는 비용 > 이득 |
| N6 T9 `mkLink` 실패 시 폴더 잔존 | **이번에 고침** — §2-1 꼴 3 | 같은 블록 · 같은 커밋 · B1 과 같은 정리 경로 문제 |
| N7 comp-reimport skip 3 | **처분 없음** | 0390 §2-2 닫힌 집합의 일부 · 이 변경과 무관 |

- ⚠️**WSL 에 남은 폴더** `/tmp/LUMI-TMPRM-92CD52A3275F-PROT`(child 1 · qa-0391 이 남김 · 옳게 남김): §8-b 27 「`lumi-` 아래만」 밖이라 **손 0**. WSL `/tmp` 는 배포판 재시작에 비워진다 — 기록만. RM2′ · qa 의 WSL 관측은 이 하나를 **기준 잔여 1** 로 세고 시작한다.

### 2-3. ③ 재검증 범위

**RM2′(Sonnet · `tools/tmp-rm.test.mjs` 만)** 받는 기준:
- `tools/tmp-rm.mjs` sha256 앞 16 = `24dc9cd60edd062d`(바뀌면 멈춤) · SM · LY 네 파일 sha 앞 16 = `_workspace/0391/qa-input-sha.txt` 와 같음.
- `git diff --stat tools/tmp-rm.test.mjs` 의 HEAD 대비 덩어리 중 **0391 RM2 이후 새로 바뀐 줄이 T9 블록 · 머리 「못 보는 것」 안에만**(0391 입력 바이트 대비 diff 를 `_workspace/0392/RM2/t9.diff` 로 — 입력 바이트는 sha `436ffe49eef0d111` 판을 qa 사본에서 · 없으면 RM2′ 시작 전에 `_workspace/0392/RM2/test-before.mjs` 로 복사해 둔다).
- **윈도**: 단독 `node --test tools/tmp-rm.test.mjs` 3 판 — tests 9 · pass 9 · 원자료 3 개 동일(진단 줄 「win32 사유 = recover-protected」 포함).
- ★**리눅스 관측(WSL · 허용 범위를 못 박는다)**:
  - 허용 = **WSL 의 `node` 한 줄 · 파일 하나**: 사본 `C:\tmp\lumi-0392-rm2w\tools\`(Windows node 의 `fs.copyFileSync` 로 `tmp-rm.mjs` · `tmp-rm.test.mjs` 두 파일만 복사 · 저장소 경로를 WSL 이 직접 읽지 않는다) → `wsl -e bash -lc 'cd /mnt/c/tmp/lumi-0392-rm2w && node --version && node --test tools/tmp-rm.test.mjs'` **3 판** · 원자료 3 개 동일(진단 줄 「linux 사유 = PASSED」 포함) · 앞뒤로 `ls -d /tmp/lumi-tmprm-* /tmp/LUMI-TMPRM-* 2>/dev/null | wc -l`(읽기만) = **1 → 1**(기준 잔여만 · 늘면 FAIL).
  - WSL 에 node 20 이 있으면 20(CI = `ubuntu-latest` · `node-version: '20'`) · 없으면 18 로 돌리고 판을 원자료 머리에 적는다(CI 판 아님 = 못 본 것).
  - ⛔ WSL 에서 `git` · `npm` · 전수(`node --test` 경로 없이 · 디렉터리 인자) · 저장소 경로(`/mnt/c/kenny_work/…`) 접근 0.
  - MP1 = 같은 사본에서 `tmp-rm.mjs` 를 고친 판으로 한 판 → T9 `not ok` 그 이름 → 사본 파일을 원본으로 되돌리고 sha 대조.
- 사본 정리 = Windows 에서 `tools/tmp-rm.mjs` 로(§8-b 27 · 위임 글이면 0390 §2-1 상자 바이트 그대로 · 0391 §2-3 꼴 `box.txt`↔`delegation.txt` `cmp` 0).

**qa′(Opus · 혼자 · RM2′ 만)**:
- 범위 = `tools/tmp-rm.test.mjs` 의 T9 diff + 위 받는 기준을 **독립으로** 다시(윈도 3 판 · WSL 3 판 · 잔여 1 → 1) + 수락 MQ12(윈도) · MP1(리눅스) · MN1(윈도 재확인) + 자체 뮤턴트 ≥ 1(후보: 정리 `finally` 에서 `tmpRm` 을 지워 폴더가 남는지 잔여 수가 잡는가 · 디스크 이름 접두까지 대문자로 되돌린 판이 리눅스에서 다시 B1 꼴로 우는가).
- **안 다시 하는 것(사유)**: SM · LY 「반드시 볼 것」 · 훑는 자 65 파일 — 바이트 동결(sha 대조로 갈음 · 바뀌었으면 그 행 전체 재qa) · 옛 0390 뮤턴트 — `tmp-rm.mjs` 바이트 0 이고 T1~T8 줄 바이트 0(diff 로 확인)이면 결과가 바뀔 길이 없다. ⚠️diff 가 T9 밖에 하나라도 닿으면 이 생략은 무효 → 옛 뮤턴트 전부 재실행.
- 원자료 `_workspace/0392/qa/`.

### 2-4. ④ SM · LY 는 **기다렸다가 G23 은 셋 함께 한 번**

- SM · LY 는 qa 통과 · 바이트 **동결**(손 0). 지금 G23 을 SM+LY 로 따로 돌리면 RM2′ 뒤 G 를 또 돌려야 한다(전수 두 판 × 2) — RM2′ 는 시험 한 블록이라 짧다. ⇒ **G23 = RM2′ qa′ 통과 뒤 한 번 · 셋 함께**(0391 §3 G23 행 그대로 · 기준 = 3169 + 2 + n₄ + n₅ · skip = 0390 §2-2 다섯).
- **갈래(qa′ 가 다시 블로킹 ≥ 1 이면)**: 재시도하지 말고 RM2 를 이 웨이브에서 뺀다 — RM2 두 파일의 현재 바이트를 `_workspace/0392/RM2/hold/` 에 복사(sha 기록) → 그 두 파일만 HEAD 바이트로 되돌림(`git show HEAD:<path>` 로 쓰기 · ⛔`git stash`) → G23 기준 = 3169 + n₄ + n₅ · 커밋은 LY189 · SM190 둘 → 감독. 이 갈래에서도 0391 N1(합집합) 은 열린 채 남는다(OPEN-1 에 덧 한 줄 · 감독이 다음 판정에서).
- 커밋 순서 · 메시지 · K-029 · push 뒤 관측 = 0391 §3 그대로. RM2 커밋 메시지에 「qa-0391 B1 → 0392 T9 디스크 이름 `lumi-` 접두 유지 · 리눅스 관측 = WSL node <판> 3/3 · MP1 HIT」 한 줄.

## 3. 순서 · 병렬 · 모델

| 행 | 누구 · 모델 | 받는 기준 | 멈춤 칸 |
|---|---|---|---|
| **Y0′** | 메인 Sonnet · 도착 커밋(0392 · OPEN-1 (189)(190) 덧 · STATE 한 줄 · `읽은시각` 공란) → 채움 [doc] 커밋 · ⚠️작업 트리의 미커밋 6 파일을 이 커밋에 섞지 않는다(경로 지정 add · ⛔`git add -A`) | `report-check` · `0224-guard` · `0228-guard` · `bridge-round` exit 0 | 빨강 |
| **RM2′** | Sonnet · `tools/tmp-rm.test.mjs` 만 | §2-1 · §2-3 RM2′ | `tmp-rm.mjs` 바이트 변경이 필요해짐 · MP1 이 안 욺 · WSL 잔여 증가 · 기존 T1~T8 빨강 |
| **qa′** | **Opus** · 혼자 | §2-3 qa′ · 블로킹 0 · hash 일치 | 블로킹 ≥ 1 → §2-4 갈래 |
| **G23** | 메인 Sonnet · 혼자 | 0391 §3 그대로 | 0391 §3 그대로 |
| 커밋 · K-029 · push 뒤 | 0391 §3 그대로 | | |

- **병렬**: 없음(RM2′ 한 줄기 · Opus 동시 1 · 브라우저 0). RM2′ 동안 SM · LY 파일 손 0.
- 예상: RM2′ 짧음(한 블록) · WSL 3 판 × 9 시험 = 초 단위.

## 4. 디자인 · Kenny

- 디자인: 없음(화면 바이트 0).
- Kenny: **없음**(K-029 는 0391 그대로 G23 뒤 한 번 · 블로킹 0). 이 판정은 Kenny 에게 묻지 않는다 — 시험 꼴과 순서뿐이다.

## 5. 금지

| ⛔ | 무엇 |
|---|---|
| 109 | `tools/tmp-rm.mjs` 바이트 변경(B1 은 시험 결함 · posix 대소문자 구분은 옳다) · posix 접두를 대소문자 무시로 바꾸기 · `PROTECTED` 값 손(0391 ⛔104 그대로) |
| 110 | 시험이 `/tmp/lumi-` · `C:\tmp\lumi-` 접두 **밖**에 폴더를 만들기 · 접두 밖 폴더를 `rmdirSync` · `rmSync` 등 어떤 길로든 지우기 · WSL 기준 잔여 `/tmp/LUMI-TMPRM-92CD52A3275F-PROT` 손 |
| 111 | T9 posix 분기 skip · `t.skip` · 플랫폼 조건으로 단언 생략 |
| 112 | WSL 에서 `git` · `npm` · 전수 · 디렉터리 인자 `node --test` · 저장소 경로 접근 |
| 113 | SM(`tools/mock-api.mjs` · `smoke.sh` · `smoke.test.mjs`) · LY(`web/joinAgeGate.test.js`) 바이트 손 · N1~N3 · N5 를 이 웨이브에서 고치기 |
| 114 | qa′ 블로킹 뒤 RM2 재시도(§2-4 갈래로) · `git stash` · `git checkout` 으로 되돌리기 · `git add -A` · push(K-029 전) |
| (그대로) | 0391 ⛔103~108 전부 |

## 6. 못 본 것 · 지표

- 못 본 것: 새 T9 의 실제 실행(이 판정은 줄을 읽고 설계했다 — posix `PASSED` 경로는 `:134`~`:160` 을 손으로 따라간 것 · RM2′ 원자료가 첫 관측) · WSL node 20 유무 · CI 러너의 `/tmp` 파일 시스템(ext4 가정 · 대소문자 구분) · ubuntu 의 `/tmp` 가 링크인지(아니라고 가정 · 맞으면 posix 단언이 `realpath-outside` 로 다른 자리에서 섰다가 MP1 이 안 울어 멈춤 칸이 잡는다) · SM P0 의 ACAO 줄 수 · smoke.test · joinAgeGate 의 리눅스 판(qa-0391 도 안 봄 · push 뒤 CI 가 첫 관측).
- 지표: 트리거 A · 닫음 0 · 새 번호 0 · 덧 2((189) N5 · (190) N1~N3 = ⓘ) · K 새 0 · 블로킹 처분 1(B1 = 시험 결함) · ★감독 결함 1(E2 — 0391 §2-2 가 접두까지 대문자인 이름을 지정했고 정리 경로를 설계하지 않았다) · 예상 4 중 맞음 3(E1 · E2 · E4) · 틀림 1(E3 — posix 단언이 fold 축을 지난다고 봤다) · 결정 바꿈 1(0391 §2-2 posix 단언 `realpath-outside` → `PASSED` · 바뀐 것 = 자료(qa-0391 의 리눅스 첫 관측) · 내 0391 글자가 그 축을 못 지나는 단언을 지정했다).
