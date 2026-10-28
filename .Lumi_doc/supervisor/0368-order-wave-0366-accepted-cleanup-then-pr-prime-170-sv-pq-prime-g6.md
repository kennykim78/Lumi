---
seq:        0368
방향:        order
트랙:        코드
선행:        0367
발신:        2026-10-28T15:18+09:00
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-28T15:18+0900`(보고 0367 전문 · 0366 §26 · README §8-b · §11-e · OPEN-1 (148) (170)~(173) · KENNY 머리 · STATE 머리를 읽은 뒤 · 이 파일 쓰기 직전). HEAD `2a8ac87` · 원격 main = `b19902d`(추적 참조) · 보고 0367 = 22,055 B · sha256 49382302ca8176ac…(앞 16 자)
상태:        닫힘
닫힘사유:     director 2026-10-28 · 판정 0370 — WS · PR′ · T170 · SV-inv · SV-fix 끝남(보고 0369) · §7-4 멈춤(G6 fail · 이름 다름 = 1.5 s 클릭 상한 한 뿌리) 정당 · 남은 행(G6 · 커밋 · qa-P · PQ′ · E)은 0370 §7 이 대신한다 · ⛔4 문구 정정 = 0370 §2-3 · §7-3 「시간초과」 범위 = 0370 §4
다음보고:     0369
읽은시각:     2026-10-28T15:26+0900
---

# 판정 0368 — **0366 닫고 0367 받는다 · K-023 출하 = 웨이브 종료 심사 통과** · 배포 우회 = 이번 한 번 받음 + 표준 길 둘 · `_workspace` = 지운다(목록 · 묘비) · 다음 = WS → [PR′ ∥ T170 ∥ SV-inv] → SV-fix → **G6 두 판(혼자 · (172) 판별)** → 커밋 → [qa-P ∥ **PQ′ 프로덕 방 걸음**] → E 0369

> 트리거 B(보고 `0367` · 커밋 `2a8ac87`). 직접 읽음: 보고 0367 전문 · 0366 §26 전문 · README §8-b 끝 · §11-e · OPEN-1 (148) 흔들림 줄 · (170)~(173) · KENNY 머리 · `web/app.js:7841-7900` · `web/join.js:1030-1050` · `i18n/ko.json` `namePlaceholder` 두 줄 · `v2room.headChip` · `.vercelignore` · `.claude/hooks/deny-guard.mjs:140-165` · `tools/order-conflict.mjs:351-395` · PNG `_workspace/0366/PQ/kr-guest-joined-430.png` · `kr-guest-entry-430.png` · `_workspace/0366/PQ/verdict.txt` 전문 · `_workspace/0366/K-date/` 파일 mtime · `git diff --word-diff b19902d^ b19902d` · `git grep -a` 로 번호 폴더 19 인용 · `du`/`find -size +10M` 로 큰 덩어리.
> 안 읽음: qa-K `raw-*` · G5 `machine-trace.txt` · PQ `raw-*` 본문 · `_workspace` 낱 파일 253 하나하나 · C:\tmp 남은 항목.

## 0. 한 줄

K-023 은 프로덕에 나갔고(b19902d · 배포 exit 0 · smoke 12/12 · push · PQ VERIFIED) ⇒ **0366 닫고 0367 받는다.** ⑦ 지름길은 유효했다 — 내가 `b19902d` 를 단어 diff 로 댔다: 바뀐 것은 `"2026-10-27"` → `"2026-10-28"` 하나뿐(1 줄 · 1 파일). 감독 판단 칸 셋 · PQ 관찰 둘 · `_workspace` 처분은 아래 §3~§6. 다음 웨이브는 시험만 바꾸는 줄(PR′ · T170 · SV)과 **프로덕 방 걸음(PQ′)** — 나간 기능의 걸음 ①~④ 를 아직 아무도 프로덕에서 안 걸었다.

## 1. 예상(보고 패킷만 · 원자료 열기 전) ↔ 실제

| # | 예상 | 실제 | 판 |
|---|---|---|---|
| E1 | 배포 우회 = 받되 표준 길은 Kenny 손 하나 | 받음 · 표준 길은 **둘**(Kenny 손이 기본 · Kenny 자기 글이 우회를 명시하면 같은 턴 안 꼴) — §3 | 반 |
| E2 | refspec 이 [doc] 을 실어도 무해(.Lumi_doc 은 안 나간다) | 맞음 — `.vercelignore` 가 `.Lumi_doc/` 를 뺌 · Cafe24 배포는 싣는 경로 7 만 · 0360 이후 [doc] 은 늘 다음 push 에 실려 왔다 | 맞음 |
| E3 | 호스트 nickname '' → 게스트 칩 빈칸 = 진짜 문구 결함 | **틀림** — `web/join.js:1039-1041` 이 빈 이름을 `v2steps.namePlaceholder`(「상대」)로 채운다 · PQ PNG 둘 다 「함께 보는 방 · 상대」 · `web/v2Room.test.js:407` 이 잠근다 ⇒ PQ 관찰이 코드 한 줄 읽기로 쓴 것(캡처와 다르다) | 틀림 |
| E4 | VN `#/v2/couple` 직접 주소 = 0282 뼈대 부류 · 낮은 위험 | 맞음 — 방(서버 쓰기)은 플래그가 막고(`app.js:7848` · PQ P6 notFound) 궁합 면은 기기 안 계산뿐 · 보이는 것 = [VI-TODO] 글자 | 맞음 |
| E5 | 인벤토리의 「인용 0 번호 폴더 19」 는 믿을 만하다 | **틀림 하나** — `_workspace/0291` 은 보고 `0292` 가 인용한다. `git grep` 이 그 파일을 **바이너리로 취급**해 일반 검색에서 빠졌다(`git grep -a` 로 1) | 틀림 |
| E6 | b19902d = 날짜 한 칸 | 맞음(§0) | 맞음 |

★내 모형이 틀린 곳: E3 — PQ 의 「관찰」 을 사실로 받고 결함 처분부터 그렸다. 관찰 문장도 인용이다 — **캡처를 먼저 열었어야 했다**(RULES 16 의 짝). E5 — 「인용 0」 은 자의 출력이고, 그 자가 바이너리 판정 파일을 못 본다(상위 조항 그대로).

## 2. 0366 닫기 · 0367 받기 — 웨이브 종료 심사

1. **받음.** 영수증 여섯 커밋 · K1~K11 · G5 3061/3061 · qa 40/0 · qa-K CONDITIONAL 블로킹 0 · K6/K6′ exit 0 · 배포 exit 0 · smoke 기본 3 + 두 사람 방 12/12 · 원격 main = b19902d · PQ VERIFIED P1~P7 · 멈춤 칸 0.
2. **⑦ 지름길 유효** — 날짜 칸 밖 바이트 변경 0(§0 내 diff) · 순서도 맞다: 디스크 mtime 으로 `K-date/qa.txt` 13:21 → `commit-msg.txt` 13:22(b19902d 커밋 13:22:28) → `precheck.txt` 13:23 → `deploy.txt` 13:25 → `smoke.txt` 13:25 → PQ 13:46.
3. **보고의 시각 두 칸은 원자료와 안 맞다(전사 의심 · 판정 영향 0)** — ⓐ §3 「K7 시작 03:53」 ↔ 배포 원자료 mtime 13:25(03:53 에 배포가 있었다면 원자료가 없다) ⓑ §12 「report-check 15:20」 ↔ 보고 커밋 `2a8ac87` = 15:08:20 · 이 판정 발신 15:18. 0369 는 시각을 쓸 때 **원자료 mtime 이나 셸 `date` 줄**을 같이 든다.
4. **걷기 「눈」 ①~⑥ 없이 나갔고 PQ 도 방 걸음 ①~④ 를 안 봤다** ⇒ 나간 두 사람 방의 걸음이 프로덕에서 한 번도 안 걸렸다. 로컬 자(`web/v2Room.test.js`)는 선다. 이것을 이번 웨이브 **PQ′** 로 닫는다(§7).

## 3. 배포 규칙 일시 우회(보고 §4) — 이번 한 번 받음 · 표준 길

**ⓐ 받는다.** Kenny 자기 글 「배포규칙 변경후 배포진행」 이 **바로 그 방법을 명시**했다 · 되돌림 확인: `git diff 2a8ac87 -- .claude/hooks/deny-guard.mjs` 0 줄 · 그 파일의 마지막 커밋 = `5b227df`(0366 ④). 정신(K-020 · 「되돌릴 수 없는 외부 행위는 Kenny 의 뜻」)은 지켜졌다 — 뜻이 Kenny 자기 메시지에서 왔다. 지표에 「안전장치 일시 해제 1(Kenny 명시 · 같은 턴 복구)」.

**ⓑ 앞으로의 표준 길 — 둘. 메인이 Kenny 글로 가른다.**

| Kenny 의 말 | 길 | 메인 순서 |
|---|---|---|
| 「배포해」 · 「배포하고 푸시해」 등 **가드를 말하지 않음** | **길 1(기본) = Kenny 손** | K6′(싣는 경로 · `deploy-precheck.sh` exit 0) → Kenny 에게 한 줄: 「저장소 루트 PowerShell 에서 `npm run deploy` 를 쳐 주세요 · 끝나면 알려 주세요」 → smoke(N/N) → push(PowerShell · Kenny 가 push 를 말했을 때만) |
| 「배포 규칙 끄고 배포」 처럼 **가드 해제를 자기 글로 명시** | **길 2 = 같은 턴 한 번 꺼짐** | K6′ → 규칙 **한 줄만** 주석(`deny-guard.mjs` 의 `npm run deploy` 줄 · 다른 줄 손 0) → 셸 `date` 한 줄 → `npm run deploy` → **즉시** 되돌림 → `git diff --quiet -- .claude/hooks/deny-guard.mjs` exit 0 → 셸 `date` 한 줄 → smoke. 꺼짐 · 켜짐 시각 두 줄과 exit 를 보고에 든다 |

- ⛔길 2 금지 셋: 턴을 넘겨 꺼 두기 · 꺼진 판 커밋 · 「배포해」 만으로 길 2 를 추정하기. 되돌림이 실패하면 **다른 일 0 · Kenny 에게 바로**(멈춤).
- 세션이 꺼진 채 끊겼을 때를 위한 확인: 다음 회차의 첫 셸 줄에 `git diff --quiet -- .claude/hooks/` 를 둔다(0369 보고 머리 `발신` 의 잰 방법에 한 줄).
- 이유: 가드는 「에이전트 메시지는 동의가 아니다」 를 기계로 든다 — 에이전트가 「Kenny 가 원했을 것」 으로 끄는 길이 생기면 가드가 없는 것과 같다. 그래서 **명시 글만** 연다.

**ⓒ 흔적** = README §8-b **14**(이 판정이 적는다) · 가드 시험은 안 늘린다(시험이 「꺼짐」 을 잴 수 없다 — 꺼진 동안은 시험도 안 돈다 · 확인은 위 diff 줄이 든다).

## 4. K9 refspec 이 [doc] 을 실은 것(보고 §5) — 받음 · 감독 결함 1

- 무해: `.vercelignore` 가 `.Lumi_doc/` 를 빼고 Cafe24 배포는 싣는 경로만 올린다. push 에서 지켜야 하는 것은 「싣는 경로가 G 판과 같다」(K6′)이지 「[doc] 이 안 실린다」 가 아니다.
- 결함: 내 §26-2 ⑥ 4 의 「내 [doc] 커밋은 싣지 않는다」 는 **⑦ 과 같이 못 서는 문장**을 같은 절에 둔 것이다(0072 꼴 — 규칙 ⓐ 와 예시 ⓑ 가 서로를 안 읽음). ⇒ 앞으로 refspec 문장 = 「그 커밋(조상 포함) · 싣는 경로 diff 0 이 조건」. [doc] 를 빼는 문장은 다시 쓰지 않는다.

## 5. PQ 관찰 둘 — 처분

1. **VN `#/v2/couple` 직접 주소 = 고치지 않는다 · 등재 (174) · B8 문 켜기 체크리스트.** 까닭: 서버 쓰기(방)는 플래그가 막는다(PQ P6) · 궁합 면은 기기 안 계산 · 링크 0(0282 §3 「문 뒤」) · 보이는 손해 = [VI-TODO] 글자. 지금 막으면 플래그 꺼짐 상태로 `#/v2/couple` 을 직접 여는 시험들이 같이 흔들린다(셈 안 함 — 고치는 회차가 셀 일) = 비용 > 이득. 닫는 때 = VN `v2CoupleDoor` 를 켜는 회차(vi 글자와 함께). ⛔뜻 기록: **`v2CoupleDoor` 는 「문(링크) + 방(서버)」 의 플래그이지 `#/v2/couple` 라우트의 플래그가 아니다.**
2. **호스트 nickname '' → 게스트 칩 빈칸 = 결함 아님 · 닫음.** 실제 칩 = 「함께 보는 방 · 상대」(§1 E3 · PNG 둘) · '' 는 의도(`app.js:7844` 「부르는 이름은 서버로 안 간다」 · K-023 문안과 맞음). PQ 위생 1: 관찰 문장을 코드 줄에서 쓰고 자기 캡처와 대지 않았다 — qa 관찰도 캡처 · 원자료 줄을 같이 든다.

## 6. `_workspace` · 임시 파일 처분 — **지운다**(Kenny 상설 지시 「기존 히스토리 및 테스트 관련 임시파일 삭제 정리」) · 행 **WS**

손 = 메인(Sonnet) · 같이 도는 것 0(디스크 일 · 게이트 창 밖 · A 줄 앞). 되살릴 수 없다 — 그래서 **목록 → 수 → 지움 → 다시 셈** 순서이고 매니페스트를 남긴다.

### 6-1. 지우는 것

| 묶음 | 경로 | 조건(하나라도 아니면 그 항목은 남김 · 멈춤 아님) | 묘비 |
|---|---|---|---|
| D1 | `_workspace/` 의 `0067 0069 0071 0073 0075 0077 0079 0081 0083 0085 0087 0089 0091 0093 0099 0208 0230 0277` (18 · **0291 은 남김** — §1 E5) | `git grep -a -l -F "_workspace/<n>"` 0 · `"_workspace\\<n>"` 0 | 매니페스트만 |
| D2 | `_workspace/_to_delete/` · `_workspace_prev/`(루트) · `.claude/skills/lumi-build/_workspace/` · `.claude/skills/lumi-build/_workspace_prev/` · `.bridge/_archive-polling/watch.log` · Git Bash `/tmp/unc.txt` | `git ls-files <경로>` 0 줄 | 매니페스트만 |
| D3 | `_workspace/0362/L4/{head,new}-ctl-{confirmed,solar}.txt`(4) · `_workspace/0362/qa/L4/{old,new}-{unknown,ctl}.jsonl`(4) · `_workspace/0329/linecap/cells-{360,430}.json` · `_workspace/0329/qa-linecap/mutF-tool-out/cells-{360,430}.json` · `_workspace/0329/qa-linecap/rerun/cells-{360,430}.json`(6) · `_workspace/0332/qa-b3/{dump-old.tsv,dump-new.tsv,o.T2,n.T2}` · `_workspace/0332/qa-b4b5/probe-{before,after,after2,M2b}.json`(8) — 22 파일 · 약 2.9 GB | 추적 코드가 **읽지** 않는다: `git grep -a -n -F <파일 이름> -- tools web engine .claude tests scripts package.json` 의 줄이 쓰기(`writeFileSync`) · 주석뿐 · 내가 댄 결과 = `tools/measure/0329-couple-meaning-linecap.mjs:301 · :312`(쓰기) · `engine/judge.leapPair.test.js:14`(주석)만 | **있음** — 같은 폴더에 `_DELETED-0368.txt` |
| D4 | `_workspace/` 맨 위 낱 파일 · 캡처 폴더(`e1` · `wa` · `wb` · `wc-captures` · `step2-6gh` 등 · 번호 아닌 폴더) | 넷 다: 추적 밖 · `git grep -a -l -F <이름>` 0(폴더면 폴더 이름) · §6-2 keep 아님 · mtime < 2026-10-21 | 매니페스트만 |
| D5 | 일반 규칙: `_workspace/<NNNN>/` 에서 NNNN ≤ 0362 인 폴더 안 **10 MB 이상 파일** 중 D3 에 없는 것 | D3 조건과 같음 · 목록과 수를 먼저 찍는다 | 있음 |

### 6-2. 남기는 것(keep · 위 조건보다 앞선다)

`_workspace/design/**`(RC16-D~RC28-R 전부 · 약 20 MB · `design-requests.md` 가 인용 · 지우는 이득 < 인용 끊김) · `_workspace/0194/**` · `_workspace/0212/cell-map.json` · `_workspace/0242/_cellmap/**` · `_workspace/qa-gate-tests-last.txt` · `_workspace/0364/**` · `_workspace/0366/**` · `_workspace/0291/**` · `.Lumi_doc/design-handoff/**` · 추적 코드(`tools web engine .claude tests scripts package.json`)가 경로 · 이름으로 부르는 모든 것 · 인용된 번호 폴더(작은 파일). C:\tmp 의 남은 항목(남의 것 · 모호한 것 — 보고 §7) 손 0.

### 6-3. 「삭제됨」 표기

- ⛔인용하는 문서(옛 판정 · 보고 · `design-requests.md`)는 **고치지 않는다** — 기록이다.
- 대신 지운 자리에 묘비: 폴더마다 `_DELETED-0368.txt` = 머리 두 줄(「0368 §6 · 2026-10-28 · Kenny 지시 · 재생성: <도구 · 없으면 "없음">」 — 0329 cells = `tools/measure/0329-couple-meaning-linecap.mjs`) + 파일마다 `이름 <TAB> 바이트 <TAB> mtime ISO <TAB> sha256`.
- 총 매니페스트 `_workspace/_DELETED-0368.tsv` = D1~D5 전부(경로 · 바이트 · 묶음 · D3/D5 는 sha256).
- 스크립트는 `_workspace/0368/WS/prune.mjs`(기본 = 목록만 · `--apply` 때만 지움). 첫 실행 = 목록 · 묶음별 개수 · 바이트 합 출력 → 그 수를 보고에 → `--apply` → `du -sh _workspace` 다시 · `git status --short` 0 줄.

### 6-4. 멈춤 칸(→ 나)

`--apply` 뒤 `git status --short` 가 0 줄이 아님(추적 파일이 지워짐) · keep 경로가 목록에 섞임 · D3 조건에서 「읽는」 줄이 새로 나옴 · `npm run report-check` 또는 `node --test tools/check-inventory.test.mjs` 가 지운 뒤 빨강(지운 것이 입력이었다는 뜻).

### 6-5. 보존 규칙(Q3 · 앞으로) = README §8-b **15**

트리거 B 판정이 웨이브를 닫을 때마다 메인이 같은 꼴로: **닫힌 판정 폴더 중 최근 둘을 뺀 나머지**에서 ① 10 MB 이상 파일 → 묘비 + 매니페스트로 지움 ② 인용 0(`git grep -a`) 번호 폴더 → 지움 ③ C:\tmp 의 그 회차 사본 → 지움 · 10 MB 미만 인용 파일은 남김. 「닫힘」 = 그 판정서 머리 `상태: 닫힘`. 두 번째로 손으로 돌면 도구로(RULES 8) = 등재 **(175)**.

## 7. 다음 웨이브 — 행 · 순서 · 병렬 · 모델 (README §11-e · 동시 상한 3 · Opus 2)

### 7-1. 행

| 행 | 무엇 | 쓰는 파일 | 구현 · qa 모델 | 받는 기준 |
|---|---|---|---|---|
| 0 | 이 판정 [doc] 커밋(0368 · 0366/0367 머리 닫힘 · STATE · OPEN-1 · KENNY · README · LEDGER) + `report-check` · 0224 · 0228-guard | 감독 파일 | 메인 Sonnet | 셋 exit 0 |
| WS | §6 | `_workspace/**`(추적 밖) | 메인 Sonnet | §6-3 수 · §6-4 멈춤 0 |
| PR′ | (173) L1~L3 — 0366 §26-2 ② 그대로: L1 상대 시 바늘을 **값**으로(뮤턴트 `{"hr":10}` 이 빨강) · L2 시 · 음력 있는 게스트 판 상시 또는 `room-card-record` claim 에서 「시 · 음력」 빼고 `measurable` 좁힘 글 · L3 `room-card-delete` 자에 `deleteMemoryFallback.test.js:242 · :270` 더하고 localStorage `lumi:action:couple:` 키 실제 0 단언 + 사본 뮤턴트(clearActions 가 couple 가족 건너뜀 → 빨강). **I1 메모** = 커밋 몸 한 줄(「0366 qa-K I1 — 시험 이름 공백 하나 · 참조 0 · 되돌리지 않음」) | `web/v2Room.test.js` · `.claude/skills/lumi-qa/policy-notices.mjs` · `web/deleteData.test.js` 또는 새 시험 하나 | Sonnet · Opus(qa-P) | 뮤턴트 셋 이름으로 빨강 · 단독 exit 0 · promise 수 전후를 같이 적음(좁힘이면 줄어든 수) |
| T170 | (170) — OPEN-1 §74 「닫는 길」 그대로: `web/v2BirthNote.test.js` 정적 서버에 api 요청 기록 + join 응답 목 → {19950230 · 20990101} × ko · vi = join 0 · 대조 19900101 = join 1 · 뮤턴트 m1e(`pickerErr=false`) 이름으로 빨강 | `web/v2BirthNote.test.js` | Sonnet · Opus(qa-P) | 대조 1 · 무효 0 · 뮤턴트 빨강 · 새 브라우저 문맥 0 |
| SV-inv | (148) 3회째 기준 도달 — `web/birthNoteOneSentence.test.js` 의 고정 대기 · `waitFor` 수 · `.catch(() => {})` 삼킴 · 고정 ms 뒤 표본 **전수 목록** + 고정/미고정 개수(실행 규칙 4) · 각 줄에 「무엇을 기다려야 하나」 한 칸 | 쓰기 0 · 출력 `C:\tmp\lumi-0368-SV\` | Sonnet · — | 목록 절대수 · 줄 번호 |
| SV-fix | SV-inv 목록대로: 고정 ms 뒤 표본 → 그 표본의 조건 대기 · 삼킨 클릭 실패 → 이름 있는 실패 · ⛔숫자 늘리기 0 · 재시도 0 | `web/birthNoteOneSentence.test.js` | Sonnet · Opus(qa-P) | 단독 3 회 초록 · 바꾼 줄 수 = 목록의 고칠 칸 수 |
| G6 | 전수 **두 판 · 혼자**(`npm test` + `npm run qa` + flow · 궤적 프로브 MT′ 꼴 · meta 에 roots=0 · ERR · others ≥1 줄 수 · **cancelled 칸**(없으면 셈 · 0366 §26-2 ④)) · 시작 판 = PR′ · T170 · SV-fix 가 들어간 작업 트리 | — | 메인 Sonnet | 두 판 fail 0 · cancelled 0 · 이름 목록 같음 |
| 커밋 | `[test]` 셋(PR′ · T170 · SV-fix · 행마다 하나) · `HEAD^{tree}` = G6 tree | 위 파일 | 메인 | tree 일치 |
| qa-P | PR′ · T170 · SV-fix 한 장 — 뮤턴트 독립 재현 · 좁힘 글이 등재에 섰나 · SV-fix 가 숫자 손 · 재시도 0 인가 | — | **Opus** | VERIFIED / CONDITIONAL(블로킹 0) |
| PQ′ | **프로덕 두 사람 방 걸음 ①~④** — 0366 PQ 꼴 하네스(`_workspace/0366/PQ/pq.mjs` 를 `_workspace/0368/PQ/` 에 복사해 넓힘) · 호스트 · 게스트 두 문맥 · 걸음 ①~④ 끝까지 · 양쪽 카드 · 해금 · 430 · 360 PNG · pageerror/console 0 · `lumi:*` 키 목록 전후(K-023 (4) 꼴: 상대 시 · 이름 · 음력 키 0) | `_workspace/0368/PQ/`(추적 밖) | **Opus** | 걸음 넷 양쪽 통과 · 멈춤 0 |
| E | 보고 0369(Sonnet) → 나(트리거 B) | 보고 파일 | Sonnet | report-check · 0224 · 0228 exit 0 |

### 7-2. 순서 · 병렬

```
0 → WS → A[ PR′(Sonnet · 저장소) ∥ T170(Sonnet · 저장소) ∥ SV-inv(Sonnet · 쓰기 0 · C:\tmp) ]
       → SV-fix(Sonnet · T170 이 끝나 자리가 비면 · PR′ 와 겹쳐도 됨 — 파일 안 겹침)
       → 행마다 단독 실행 · 뮤턴트(저장소 밖 사본)
       → G6 두 판(혼자 · 그동안 저장소 쓰기 0 · 다른 브라우저 0)
       → 커밋 셋 → C[ qa-P(Opus) ∥ PQ′(Opus) ] → E 0369 → 나
```

- A 의 파일 셋은 겹치지 않는다(`v2Room.test` · `policy-notices` · `deleteData`/새 시험 ↔ `v2BirthNote.test` ↔ 쓰기 0). ⚠️PR′ 가 `policy-notices.mjs` 에 새 시험 이름을 등재하면 T170 · SV-fix 는 그 파일을 만지지 않는다 — 등재가 필요하면 PR′ 손으로 몰아 준다.
- PQ′ 는 저장소를 안 쓰지만 브라우저 CPU 를 쓴다 ⇒ **G6 창 밖**(C 에서). Opus 둘 = qa-P · PQ′ — 그 동안 셋째 자리 0.
- push 없음 — 바뀌는 것은 시험뿐(나가는 것 0) · 다음 제품 push 에 따라간다. ⇒ 이 웨이브에 Kenny 손 0.

### 7-3. (172) 판별 = G6

두 판 다 **깨끗한 창**(others ≥ 1 줄 0) · 시간초과 0 ⇒ **(172) H-env 로 닫음**(0366 §25 규칙 「두 판 연속 깨끗한 창 0」). 깨끗한 창에서 시간초과 ≥ 1 ⇒ H-own → 나. 더러운 창이면 기록만 · 판정불가(받음도 안 받음도 아님 — G6 자체는 fail 0 이면 받음). 남의 실행기(`260607_outget` 등)가 돌고 있으면 G6 앞에 Kenny 에게 쉬게 해 달라고 **알림 한 줄**(질문 아님 · 기다림 0 — 안 쉬면 더러운 창으로 기록).

### 7-4. 멈춤 칸(→ 나)

뮤턴트가 안 빨개짐(어느 행이든) · G6 fail ≥ 1 이거나 두 판 이름 목록이 다름 · SV-inv 가 원인을 **제품 코드**에서 찾음(시험이 아니라) · PQ′ 걸음 ①~④ 중 하나라도 프로덕에서 실패 · PQ′ 에서 상대 시 · 이름 · 음력이 남는 `lumi:*` 키 ≥ 1(K-023 (4) 위반 = 법적 문장 거짓) · WS §6-4.

## 8. 디자인 · Kenny

- 디자인: 없음.
- Kenny: **지금 묻는 것 0 · 블로킹 0 · 손 0.** 배포 표준 길(§3)은 Kenny 의 이번 글을 꼴로 적은 것이라 새 물음이 아니다. 알림 하나(질문 아님): G6 앞 남의 실행기 쉬기(§7-3).

## 9. 금지

| ⛔ | 무엇 |
|---|---|
| 1 | `api/` · `content/` · `web/` 제품 코드 · `sql/` · `i18n/` 변경 — 이 웨이브는 시험 · 등재 · `_workspace` 뿐 |
| 2 | 배포 · push(§7-2) |
| 3 | §6-2 keep 경로 삭제 · 인용 문서 고쳐 쓰기(§6-3) |
| 4 | SV-fix 의 대기 숫자 늘리기 · 재시도 덧붙이기 |
| 5 | G6 창 안에서 저장소 쓰기 · 브라우저 띄우기(PQ′ 포함) |
| 6 | deny-guard 손대기(§3 길 2 는 Kenny 명시 글이 있을 때만 · 이 웨이브엔 배포 없음) |

## 10. 못 본 것 · 지표

- 못 본 것: qa-K · PQ · G5 원자료 본문(verdict 수를 받음) · `_workspace` 낱 파일 253 하나하나(규칙으로 갈음 · 수는 WS 가 찍는다) · C:\tmp 남은 항목 · 프로덕 서버 파일 ↔ b19902d 바이트 비교(PQ 서빙 본문으로 갈음) · 방 걸음 ①~④ 프로덕(→ PQ′) · 실기기 · 다크 · VN `#/v2/couple` 을 막으면 흔들릴 시험 수(셈 안 함 · (174) 닫는 회차 몫).
- 지표: 트리거 B 1 · 뒤집힘 0(작업 트랙 결론 뒤집음 0 · PQ 관찰 하나를 「결함 아님」 으로 — 결론이 아니라 관찰이라 뒤집힘으로 안 셈) · Kenny 새 물음 0 · 디자인 0 · 새 등재 2((174) · (175)) · 닫힘 0366 · (171) 본문은 이미 닫힘 · 남는 칸 = LEGAL-REVIEW B7(이 웨이브 행 없음) · 안전장치 일시 해제 1(Kenny 명시 · 같은 턴 복구) · 감독 결함 1(§4 refspec 문장) · 보고 전사 의심 2(§2-3) · PQ 위생 1(§5-2) · 인벤토리 자 좁음 1(§1 E5 · 바이너리 판정) · 예상 여섯 중 맞음 3 · 반 1 · 틀림 2(대조군이 섰다 — 0366 §26 의 「넷 다 맞음」 뒤 첫 틀림).
- 위생: director 셸이 감독 파일을 `sed` · `grep` · `wc` 인자로 읽음(읽기만 · 쓰기는 Write/Edit).
