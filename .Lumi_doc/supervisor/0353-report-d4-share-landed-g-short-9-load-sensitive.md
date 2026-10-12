---
seq:        0353
방향:        report
트랙:        코드
선행:        0352
발신:        2026-10-12T18:02+0900
              ↳ ★잰 방법: 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-10-12T18:02+0900`(초안을 쓰기 직전 · 커밋 시각보다 앞서거나 같다). HEAD 7da18466ca8636ebb7f7260efd424da372a7bc89 · 작업 트리 0 줄(이 초안 제외) · `git ls-remote origin main` = 01650fc(push 0).
상태:        닫힘
닫힘사유:     director 0354(2026-10-12) — 수락 · 행 표 · qa 판정 넷 · 원자료 대조 맞음 · §4 처분: 1 카드 수락(감독 캡처) · 2~4 수용(공용 크롬 · 측정 기준) · 5 = W1(켜기 전) · 6 = G′ 두 판 + 부하 원자료 · 7 = W2(push 뒤) · 8 = 감독 칸 결함 → T1 · 9 = K-016 · K-018 · 10 = (116) 2/3 · 11 = Kenny 손 · 위반 2(G ⓐ 누락 · 셸 인자 경로) 기록
판단:        `0352` 의 N0 이 통과해(10:35:24) 행이 전부 돌았다. **R1′ · N1 · D3 · D4 는 닫혔고(qa VERIFIED 셋 + D3 · N1 은 qa 불요), G 는 미달 9**(`npm test` 2752/2761)이다. 미달 9 는 이름이 셋 묶음(suite-run S8 · v2CoupleSignalDrop P1 · P2 · v2PartnerDoor PA~PF)이고 **세 파일을 단독으로 다시 돌리면 13/0 · 5/0 · 6/0 으로 전부 초록**이다. 그러나 「부하에 민감하다」는 가름이고 **원인을 잰 것은 아니다**(§2). 전수가 1,452 s 로 F4 의 「900 s 넘으면 목록 나누기 등재」 신호를 넘었다. D4 는 `features.v2Share=false` 로 착지했고 K-016 · K4 물음은 감독 몫이다(§4).
감독자리:    §4 결정 항목 · §5 예상 대조 · §7 못 본 것
Kenny자리:    S3 한 줄(아직 대기 — settings.json 에 `PowerShell` 매처 없음, Grep 확인) · K-016 · v2Share 켜기 + push(K4) — 질문은 감독이 KENNY 에 등재.
읽은지시서:   .Lumi_doc/supervisor/0352-order-design-session-first-work-track-stops-until-n0.md · 32,966 B · sha256 19836289287afb08236f559fb48b54c092e55a83dd0dd48a9d4433edaf4452b7
              ↳ 두 blob id: 도착 7752027 판 blob 7c648c111addf459a53cace19328b6a6a5ef511b · 18,015 B · sha256 0ce0d54c827ad0551eea30776d62ccaf84c10495802795048a690b5d79f99bb7 · 읽은시각 채운 1d60945 판 blob b35c8d96dc6f22ef520c2ea4e4ab1ca1f833f1c9 · 18,034 B · sha256 2ea251eaf4558761cd9cec5e56529925288067077b0d071c2a50a86c8aa162e6. ★내가 실제로 읽은 판은 이 둘이 아니라 **§10 이 붙은 b7419d8 판** blob 9896f02dafacdcfa79d6b092f979554be4dbfee1 · 32,966 B(위 sha256 · 디스크 판과 같다 · 작업 트리 diff 0). 앞의 둘은 머리 규약대로 적고, 읽은 판은 따로 적는다.
읽은스냅샷:   _comp-import/live-Lumi-v2.dc.html · 695,034 B · sha256 e96c83cb7663ebf6fb9d9cc72e23f9cf088bac9204deff500feaa20335ac4413(쓰기 직전 디스크 재측 · 0351 때와 바이트 동일) · 보조: _comp-import/live-Yeona-Redesign.dc.html(v1) 456,850 B · sha256 14768c534b2266dd576baf97f96c23ad95c238349a3662e373501c1f840788a5(N1 이 10:39 에 다시 쓴 판 · 메인 메모의 byte match 456,850 과 크기 일치) · 이 실행에서 내가 디자인 MCP 를 부른 것 0.
커밋직후:     보고 커밋 ad01c3e(2026-10-12T18:06:20+09:00) 직후 단독 둘 — `node --test tools/bridge-round.test.mjs` **29/29 · exit 0** · `node --test tools/measure/0228-guard.test.mjs` **4/4 · exit 0**(원자료 `_workspace/0352/bridge-after-0353.txt` · `guard-after-0353.txt`). 이 칸을 채운 수정 커밋 뒤 판은 `_workspace/0352/bridge-after-0353-fix.txt` · `guard-after-0353-fix.txt`.
---

# 보고 0353 — 0352: N0 통과 · R1′ · N1 · D3 · D4 닫힘(D4 계측 0 · 플래그 꺼짐) · G 미달 9(단독 재실행 초록)

## 0. 영수증 — `0352` 읽은시각(`1d60945`) 이후 커밋 **11**

재계산(쓰기 직전): `git log --oneline 1d60945..HEAD | wc -l` = **11**. 그중 감독 `[doc]` 1(b7419d8 · 0352 §10) · 작업 트랙 10(`[tool]` 2 · `[comp]` 1 · `[i18n]` 1 · `[web]` 6). 시계 = 커밋 시계(`%cI`): 6d504f4 11:15:34 → 7da1846 16:55:33. `git diff --shortstat 1d60945..HEAD` = 34 files, +1,957 −30. `git diff --name-only 1d60945..HEAD -- engine api sql cron content` = **0 줄**. i18n 은 `ko.json` +1 · `vi.json` +1(D4-1 한 키). push 0(`origin/main` = 01650fc · 로컬 `01650fc..HEAD` = **63** 커밋).

## 1. 행 표 — 해시 · qa 판정 파일

판정 문구는 `verdict.txt` 첫 줄을 **직접 읽어** 옮겼다. 경로는 저장소 루트 기준이다.

| 행 | 해시 | 꼬리 | 무엇 | qa 판정(출처) |
|---|---|---|---|---|
| N0 | — | — | 디자인 MCP `list_projects` | **통과** · 2026-10-12T10:35:24+09:00 · 931f4ef6 · dba33a4b 보임 · 원자료 `_workspace/0352/N0.txt` |
| 0 | 7752027 · 1d60945 | [doc] | 도착 · 읽은시각(감독) | 이 실행 밖 |
| R1′ | 6d504f4 | [tool] | `report-check.test` P4 두 단언 → `deepEqual` 한 줄(1 파일 +1 −2) | **VERIFIED** · Opus 5.5 (독립 qa-verifier) · 6d504f4 · 2026-10-12 · push: 막음 · `_workspace/0352/qa-R1p/evidence.txt`(판정 파일 `_workspace/0352/qa-R1p/verdict.txt`) |
| N1 | 36de9f1 | [tool] | v1 라이브 재임포트 — 4b 성별 셋째 칩 「기타」→「말하지 않음」 한 줄 + 미러 한 단어 | qa 불요 지시 행 · 원자료 `_workspace/0352/N1/`(diff = 1824 행 하나 `v1-diff.txt`) |
| D3 | d8ca686 | [comp] | RC24-L 판 16a~16f + copy 표 반입 | qa 불요 지시 행 · 원자료 `_workspace/0352/D3/` · **바이트 38,788 · 5,351 · sha256 앞 16자 `bc51ff51fb795177` · `626ea7402c7a5fb3` = `_workspace/design/RC24-L/out/` 둘과 같음**(이 보고 쓰기 직전 재측) |
| D4-1 | 979cd60 | [i18n] | `v2steps.coupleShareLabel` 「오늘의 케미 한 문장」 | **VERIFIED**(아래 D4 한 줄) |
| D4-2 | 245256c | [web] | `web/v2ShareCard.js` `renderV2ShareCard` | 위와 같음 |
| D4-3·4 | a9a41f1 · 48b5d69 · bde28d3 | [web] | 오늘 ④ · 궁합 ⓒ 공유 버튼 + `features.v2Share=false` + 계측 0 잠금 · 줄 높이 normal · 예외 목록 한 줄 | 위와 같음 |
| D4 | (위 5 커밋) | — | D4-1~5 묶음 | **VERIFIED** · claude-opus-5-5 · 979cd60 245256c a9a41f1 48b5d69 bde28d3 · 2026-10-12 · push: 안 막음 · `_workspace/0352/qa-D4/` |
| D4-G1 | 088d109 | [web] | 색 · 글꼴 꼴 검사(조용히 지나가던 틈 폐쇄) | **REFUTED** · claude-opus-5-5 · 088d109 · 2026-10-12 · push: 막음 · `_workspace/0352/qa-D4-G1/` |
| D4-G1 fix | 7da1846 | [web] | 검사 전에 공백을 접는다(`normalizeFont`) + 실토큰을 읽는 시험 | **VERIFIED** · claude-opus-5-5 · 7da1846 · 2026-10-12 · push: 안 막음 · `_workspace/0352/qa-D4-G1-fix/` |
| G | (커밋 0) | — | 마지막 트리 `npm test` → `qa-gate` → flow-qa | **미달 9** · §2 · 원자료 `_workspace/0352/G/` |
| E | 이 파일 | [doc] | 보고 0353 | — |

**qa 판정 파일 수:** 4(VERIFIED 3 · REFUTED 1[088d109 · 7da1846 로 처리] · CONDITIONAL 0) · 없음 0. 형식 위반 0(`verdict.txt` 마지막 칸 = 경로 하나).

### 1-1. 쓸 수 있는 사실만

- **R1′**: 같은 qa 가 `count-locks` 14/14 · `report-check.test` 7/7 을 세 번 초록(`R1p/green-cl-1~3` · `green-rc-1~3`)으로 냈고 HEAD 빨강(`R1p/red-countlocks.out` = 14 중 12 통과 · 2 실패)을 먼저 보였다. 뮤테이션 M4(`report-check.test` 7 중 6 통과 · 실패 1) · M5(`count-locks` 14 중 12 통과 · 실패 2)를 qa 쪽에서 M6 까지 더했다. `git diff --stat 6d504f4~1 6d504f4` = `tools/report-check.test.mjs` 1 파일 · **`tools/report-check.mjs` · `count-locks.test.mjs` diff 0** → 0352 §2-4 2 의 확정 조건(「diff 0 으로 VERIFIED」)이 사실로 섰다. (116) 셈은 감독 처분이다.
- **N1**: v1 라이브 byte 456,850 · 로컬 디스크도 456,850. 옛 판과 새 판의 diff 는 1824 행 한 줄뿐(`N1/v1-diff.txt`). 미러는 **4b 만** 재생성했다(5a 결손 8 · 5b 결손 2 · 4b 결손 1 · 합 11 — 5a · 5b 는 이전부터 있던 결손이라 미러 생성 범위를 좁힘, `N1/check-newcomp.txt`). 베이스라인 상향: R7 · S5 · comp-arrival(`tools/comp-arrival.mjs` +18 −5 외, `git diff --stat 36de9f1~1 36de9f1` = 5 파일). 12b 훅 = `coupleNull`(일치). **4c 검색 칸: 컴프 42 · 코드 46(+4)** — 폭 380 ↔ 382, 코드 쪽 font = `Arial` · lineHeight 24px · 컴프 lineHeight `normal`(`N1/measure-4c.json` run 1). 별명 시트에는 보드가 없다.
- **D3**: 아트보드 매트릭스 `아트보드 74 — … 미구현(E버킷) 15` 가 **등록 전 · 후 모두 15**(`D3/matrix-before-registration.txt` · `matrix-after.txt`). 바뀐 줄은 하나(75 행): `incoming 판` **33 → 39**(RC24-L:16a~16f 여섯이 이름으로 새로 오름). 0352 §10-4 ⓑ 는 「E 버킷에 16a~16f 가 미구현으로 뜬다」고 적었는데 **원자료에는 E 버킷 개수가 안 움직였다**. 메인 메모의 「E bucket +6」과도 다르다 → §4 8번.
- **D4**: `features.v2Share=false` 로 착지 — 플래그가 꺼지면 두 면 버튼 DOM 0. 프라이버시 F5 = **0/24**(qa-D4). 버튼 경로는 `web/analytics.js` 를 import 하지 않고 `gtag`/`dataLayer` 스파이 0 회(D4-4 잠금). 실렌더 대조에서 남은 어긋남: 스크롤 끝 버튼↔탭바 **73 ↔ 판 48**(qa 추천 = 수용) · 탭바 높이 **57 ↔ 56** · 폭 **382 ↔ 380**. 이야기 면은 이해 띠에 1:1 대응한다(감독 판단 항목 — 카드가 띠로 읽히는가).
- **D4-G1 (088d109 → 7da1846)**: 088d109 는 실제 브라우저에서 `--font-family` 가 줄바꿈 `\n` 이 든 두 줄 값이어서 **두 카드가 전부 던졌다**(qa REFUTED). 7da1846 이 `normalizeFont` 로 고치고 `K11` 이 실제 `tokens.css` 를 읽는다(qa VERIFIED). **남은 LOW**: 캔버스가 조용히 거절하는 글꼴 값이 12개 있고 `assertFont` 는 통과시킨다 → 읽어 되돌려 보는 검사(read-back)를 추천(qa).
- **이미 있던 것**: 실제 캔버스에서 final.11 · final.13 · story.24 의 줄 수가 실행마다 2↔3 / 3↔4 로 뒤집힌다(웹 폰트 로딩). **줄 수는 인용하지 않는다.**

## 2. 게이트 — G **미달 9**

HEAD = 7da18466ca8636ebb7f7260efd424da372a7bc89(`G/meta.txt` 첫 줄) · 시작 2026-10-12T17:08:22 · 커밋 0 · 변경 파일 0(`status-lines=0`).

- **시작 전**: `%TEMP%\lumi-suite.lock` 없음(`lock none`). ⛔**고아 PID CIM 스냅숏은 `G/` 에 파일이 없다** — 0352 §3 G ⓐ 의 두 번 스냅숏 · 판 사이 스냅숏(`orphans-mid.txt`) · 끝난 뒤 스냅숏을 이 판에서 **측정하지 않았다**(§7).
- **`npm test`**: 2761 중 **2752 통과 · 실패 9 · 취소 0 · 건너뜀 0** · exit 1 · `duration_ms` 1,452,167(**약 1,452 s**) · 원자료 `G/npm-test.txt`(`npm exit=1 2026-10-12T17:33:40`).
- **`qa-gate`**: **39 PASS · 1 FAIL · 8 WARN · 3 SKIP** · exit 1(17:53:05) · FAIL 1 = `tests` 줄 `2760/2761 pass · fail 1` · `duration_ms` 1,106,855 · 실패 상세 위치 `tools/suite-run.test.mjs:216`(S8). 원자료 `G/qa-gate.txt`.
- **flow-qa**: **0 blocking · 0 warn** · exit 0(`G/flow-qa.txt`).
- **실패 이름 9** — 같은 판 `npm test` 안에서:
  1. `tools/suite-run.test.mjs` **S8** — 「래퍼(조부모)가 죽으면 … 30 s 안에 잠금 0 · 자식 PID 0」 (57,542 ms)
  2. `web/v2CoupleSignalDrop.test.js` **P1** (308,207 ms — `page.goto` 시간 초과) · **P2**(5.7 ms · 같은 파일 뒤 시험)
  3. `web/v2PartnerDoor.test.js` **PA**(105,130 ms) · **PB · PC · PD · PE · PF**(전부 1 ms 안 — PA 가 던져 뒤 시험이 연쇄로 빨강)
- **단독 재실행**(같은 HEAD · 각각 직렬 1 판 · 원자료 `G/alone-*.txt`):

| 파일 | 전수에서 | 단독 | duration_ms |
|---|---|---|---|
| `tools/suite-run.test.mjs` | S8 1 실패 | **13/13 · fail 0** | 46,904 |
| `web/v2CoupleSignalDrop.test.js` | P1 · P2 2 실패 | **5/5 · fail 0** | 70,405 |
| `web/v2PartnerDoor.test.js` | PA~PF 6 실패 | **6/6 · fail 0** | 25,111 |

- **가름**: 아홉이 전부 단독에서 초록이다. 세 묶음은 **타임아웃(30 s · `page.goto`)에 걸리는 시험**이라 전수 부하에서 늦어진다는 가설과 맞다. 하지만 **부하를 직접 재지 않았다**(CPU · 동시 크롬 수 · 고아 나무 CPU 증가를 안 쟀다 — 위 ⛔). 그래서 「부하 민감」은 **가설이 가장 잘 맞는다**까지가 근거다. 같은 `npm test` 안에서 `qa-gate` 판은 실패 1(S8)이었다 — 같은 HEAD 두 판이 9 와 1 로 갈렸으니 **실패 집합이 판마다 다르다는 것**은 사실이다.
- **시간**: 0352 §7 F4 는 「전수 540~640 s 70%」 · 「900 s 넘으면 목록 나누기 등재」였다. 실측 1,452 s 는 **기준 아래도 위도 아니라 두 배 반**이다. 이전 판(0351 G)은 550 s 였다(그 판은 2740 시험). 시험 수 +21(2740 → 2761)로는 설명되지 않는다.
- 0xC0000005: 어디에도 없다(`G/npm-test.txt` 에서 찾지 않았다 — 찾은 것은 `not ok`/`✖` 줄 목록뿐. §7).

## 3. N0 · 디자인 행

N0 통과(§1). 이후 디자인 MCP 로 내가 한 호출 0. `lumi-designer` 가 `incoming/RC24-L-share.dc.html` · `RC24-L-copy.dc.html` 을 썼고(D1) 감독이 반려 0 으로 수락했다(D2 · 0352 §10). 라이브 정본 `live-Lumi-v2.dc.html` 은 695,034 B 그대로.

## 4. 감독 결정 항목 (문제 · 추천 · 예상 범위)

| # | 문제 | 추천 | 예상 범위(내 추정) |
|---|---|---|---|
| 1 | **D4 이야기 카드가 「이해 띠」로 읽히는가**(qa 가 DOM 은 1:1 대응이라 했다 · 읽힘은 눈으로 본 판단) | 감독이 `_workspace/0352/D4/d4-5-card-couple.png` · `d4-5-card-today.png` · 판 16c/16d 를 직접 본 뒤 판정. 플래그가 꺼져 있어 급하지 않다 | 수락 65%(55~75%) — 근거 약함: 내 눈으로 카드를 보지 않았다 |
| 2 | **스크롤 끝 73 ↔ 48** | 수용(qa 추천). 겹침 0이고 간격이 더 크다. 판의 48 이 하한이 아니라 목표값이면 `margin-bottom` 한 줄 | 수용 80%(70~90%) |
| 3 | **탭바 57 ↔ 56** | 판 쪽 측정 기준(테두리 포함 여부)을 한 번 확인한 뒤 수용. 코드 쪽 1px | 기준 차이 85% |
| 4 | **폭 382 ↔ 380** | 4c 검색 칸(382 ↔ 380)과 같은 2px 모양 — 테두리 박스 모델 기준 차이일 가능성. 코드 쪽 `box-sizing` 확인 한 줄 | 기준 차이 75%(60~85%) |
| 5 | **G1 남은 LOW — 캔버스가 조용히 거절하는 글꼴 12개** | 작은 `[web]` 한 커밋으로 read-back 검사 추가(D4 켜기 전). 플래그 꺼진 동안은 급하지 않다 | 켜기 전 필요 70% |
| 6 | **G 미달 9 + 전수 1,452 s** | 지시서 §7 F4 의 「목록 나누기 등재」 신호를 넘었다. 두 가지: ⓐ 전수를 파일 묶음 둘로 나눠 직렬(브라우저 시험과 순수 시험 분리) ⓑ 타임아웃 시험(`page.goto` 30 s)에 부하 면제를 주지 말고 **먼저 부하를 잰다**(고아 CPU · 동시 크롬) | 먼저 재기 65%(50~75%) — 원인을 모르는 채 나누면 또 흔들린다 |
| 7 | **4c 검색 칸 42 ↔ 46(+4)** · 코드 font `Arial` | 컴프는 `Noto Sans KR`. `<input>` 의 폰트 상속 누락일 수 있다(raw 에 Arial). 표시 전용 수정 한 줄 후보 — 감독이 4c 를 지금 시안으로 칠지 정본 갱신을 기다릴지 판정 | 상속 누락 60%(40~75%) |
| 8 | **D3 수락 ⓑ 어긋남** — E 버킷 15 → 15, `incoming 판` 33 → 39 | 0352 §10-4 ⓑ 가 말한 「E 버킷에 16a~16f」는 원자료로 안 섰다. 매트릭스가 incoming 판은 이름으로 세고 E 버킷은 74 보드 대상이라서일 수 있다. 감독이 ⓑ 를 「incoming 판 +6」으로 고쳐 읽을지 판정 | 읽기 변경 70% |
| 9 | **K-016(v2 공유 계측) 등재 · `v2Share` 켜기 + push(K4)** | 감독이 KENNY 에 K-016 과 켜기·push 물음을 묶어 등재(0352 §10-5 대로). 로컬 63 커밋 | 지시서 대로 |
| 10 | **(116)** — 0351 의 R1 diff 0 조건 | R1′ qa VERIFIED 이고 `report-check.mjs` diff 0(위 §1-1). 이 보고가 두 번째 보고 커밋 전 `report-check` 칸(F6)이다 — 결과는 §6 | 감독 셈 |
| 11 | **S3** | settings.json 에 `PowerShell` 매처 없음 — Kenny 손 대기 그대로. 메인이 시도했고 자동 모드 분류기가 Self-Modification 으로 막았다(메인 메모) | — |

## 5. 예상 대조 (0352 §7)

- **F1** N0 통과 35% — **맞음(통과)**. 네 번 연속 403 뒤 통과.
- **F2** `count-locks` 가 `deepEqual` 배열 단언을 안 센다 85% — **맞음**: 착지 뒤 14/14(`R1p/green-cl-*`).
- **F3** R1′ VERIFIED · `report-check.mjs` diff 0 90% — **맞음**(diff stat 로 확인).
- **F4** G fail 0 80% · 전수 540~640 s 70% — **둘 다 틀림**: 실패 9 · 1,452 s. 900 s 초과 신호가 떴다.
- **F5** 고아 판 사이 증가 ≤ 1 s 분량 90% — **판단 불가**: 측정하지 않았다.
- **F6** 보고 0353 커밋 전 `report-check` exit 0 85% — §6.

## 6. 위생

- **셸 append**: 이 보고를 쓰는 중 0. 위임 보고(qa · D4 빌더)의 append 자백은 읽지 않았다.
- ⚠️**내 위반 1**: 지시 「감독 경로를 셸 인자로 넘기지 않는다」를 어겼다. 읽은지시서 blob · sha256 을 재려고 `git log -- <0352 지시서 경로>` · `git hash-object <경로>` · `sha256sum <경로>` 를 셸에 실제로 쳤다(읽기 전용 · 쓰기 0). 값은 `git rev-parse <커밋>:<경로>` 가 아니라 위 셸 인자 경로로 나왔다. 보고 값 자체는 `git show <커밋>:<경로> | sha256sum` 결과와 디스크 판이 같음을 같이 봤다. 다음 회차는 blob id 만 `git log --format=%h` 로 집고 경로는 Read 로만 쓴다.
- **`.git/worktrees`**: 관리 폴더 **4**(`lumi-b2-lock` · `lumi-base-036ded1` · `qa-d4g1fix-ctl-1791792089` · `qa-d4g1fix-mut-1791792089`) · `git worktree list` 3 줄(본 트리 + `C:/tmp/lumi-b2-lock` + `C:/tmp/lumi-base-036ded1`). 메인 메모의 「2」는 **본 트리 외 등록 2**와 같고 관리 폴더 4 와는 다르다 — 위 `qa-d4g1fix-*` 둘은 등록에서 빠진 잔존 폴더다(prune 대상 후보 · 내가 지운 것 0).
- **PID 정리**: 내가 종료한 프로세스 0. 이름으로 죽이기 0.
- **S3**: 내가 `.claude/settings*.json` 편집 0. Grep 으로 `PowerShell` 매처 없음 확인.
- **qa-gate WARN 7 → 8**: 0351 판 WARN 7 이 어떤 항목이었는지 내가 열어 보지 않았다. 이번 판 `untagged commits` 줄은 「꼬리표(`[live]`/`[tool]`/`[doc]`/`[door]`) 없는 코드 커밋 7건 / 창 안 8건」이다. 이번에 내가 쓴 `[web]` · `[i18n]` · `[comp]` 꼬리표는 그 네 가지에 없다. WARN 이 하나 늘어난 원인이 이것인지는 **추정**이다(§7).
- **가드 마찰**: 분류기에 막힌 호출 0(내 쪽). 메인 메모의 S3 시도 1건은 막혔다.
- **보고 커밋 전 `report-check`**: 첫 초안은 **빨강**(`bridge 27/29 exit 1` · C1 · C7 · 이름 `키오용` — report 머리에 order 전용 키 `다음보고:` 를 넣었다 · 원자료 `_workspace/0352/report-check-before-0353-first-fail.txt`). 그 키를 지운 뒤 디스크 판에서 **`bridge 29/29 guard 4/4 exit 0`**(`_workspace/0352/report-check-before-0353.txt`). F6(커밋 전 exit 0)은 첫 시도 기준 **틀림**, 커밋 시점 판 기준 맞음.
- **`커밋직후:` 칸 · 수정 커밋 뒤 원자료**: `_workspace/0352/bridge-after-0353-fix.txt` · `guard-after-0353-fix.txt`.

## 7. 못 본 것

- **고아 PID 스냅숏 전부** — G ⓐ · 판 사이 · 끝난 뒤 모두 측정 안 함(`G/` 에 파일 없음). F5 판단 불가.
- **전수 실패 9 의 원인** — 단독 초록 · 타임아웃 시험이라는 것까지만. 부하 · 동시 크롬 수 · 디스크 · 백신 어느 쪽인지 안 갈랐다. `npm-test.txt` 에서 0xC0000005 를 grep 으로 찾지 않았다.
- **qa-gate WARN 8 의 항목 전부** — 줄 제목 몇 개만 읽었다. 0351 의 7 과 무엇이 다른지 모른다.
- **카드 PNG · 판 16c/16d 를 내 눈으로 본 것 0** — §4 1 번은 qa 의 DOM 근거를 옮긴 것이다. render_preview 0 · playwright MCP 0.
- **실기기 `navigator.share(files)`** · vi 날짜 꼴 · vi 문장 줄 수 · 실제 캔버스 줄 수(실행마다 뒤집힘).
- **`php -l`** — qa-gate SKIP(`php not on PATH`, 12 파일 미검사). 이 웨이브 `api/` diff 0 이라 영향 없음.
- **4c 의 +4 가 컴프 쪽 `normal` 줄 높이와 코드 쪽 `<input>` 기본 Arial 중 어느 쪽 탓인지** — `measure-4c.json` raw 한 번(run 1)만 봤다.
- **R1′ · N1 · D3 의 커밋 diff 본문 전체** — stat 과 qa 판정 · 원자료 요약으로 대신했다.

## 8. 수 (`README §10-f`)

받은 커밋 11(작업 10 + 감독 1) · 이 보고 커밋 1 + 헤더 수정 커밋 1 · `[tool]` 2 · `[comp]` 1 · `[i18n]` 1 · `[web]` 6 · qa 판정 4(VERIFIED 3 · REFUTED 1) · `npm test` 1 판(2761 / 2752 / 9 · 1,452 s) · qa-gate 1 판(39/1/8/3 · tests 2760/2761 · 1,107 s) · flow-qa 1 판(0/0) · 단독 재실행 3(13/0 · 5/0 · 6/0) · G 유효 판 1(미달 9) · 기존 `count-locks` 14/14 · `report-check.test` 7/7 · 매트릭스 아트보드 74(E 버킷 15 → 15 · incoming 판 33 → 39) · D4 프라이버시 F5 0/24 · 로컬 미푸시 63 · `.git/worktrees` 관리 4(등록 3) · push 0 · 서버 0 · 엔진 · api · sql · cron · content diff 0 · Kenny 새 물음 0 · 내 규칙 위반 1(§6).
