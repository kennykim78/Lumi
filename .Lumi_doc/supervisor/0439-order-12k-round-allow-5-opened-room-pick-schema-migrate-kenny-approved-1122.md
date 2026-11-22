---
seq:        0439
방향:        order
트랙:        코드
선행:        0417 §6 행 12-K · 12-S · 12-C · 0438 · 총괄 ORDERS `## ★[총괄] 11/22 09:0x` · `## ★[총괄] 11/22 09:3x`
발신:        2026-11-22T09:08+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-22T09:08+0900` · main `git rev-parse --short HEAD` = `a67c4ef`(status clean · 편집 전)
상태:        닫힘
닫힘사유:     director 2026-11-22 · 판정 0440 §1 — 12-S 9113fdc qa CONDITIONAL(조건 = PHP 런타임 · K4 앞 칸) · ROUND_ALLOW ⑤ 삭제 · 표본 셋 되돌림 · 가드 31/31
다음보고:     0440
읽은시각:     —
자리:        .Lumi_doc/supervisor/
---

# 판정 0439 — 12-K **연다**: `ROUND_ALLOW` ⑤(since `0438` · `api/room.php` · `sql/schema.sql` · `sql/migrate.sql` · 추가만) · 표본 셋 옮김(0364 선례) · 가드 시험 31/31 · Kenny 손 **필요 없음**

## 0. Kenny 승인 출처

- 총괄 ORDERS `C:/kenny_work/000_orchestra/projects/yeona/ORDERS.md` `## ★[총괄] 11/22 09:0x` — Kenny 승인 「서버배포」 = **12-S 서버 배포(K4) 사슬 전체**(`v2PairReveal` 켜기까지).
- 같은 파일 `## ★[총괄] 11/22 09:3x` — 「12-K 열기: **Kenny 승인됨** · 여는 손은 감독(lumi-director)」. 총괄이 ⑤ 를 직접 넣었다가 G8 빨강(`NEVER_OPEN` 에 `api/room.php` · `sql/schema.sql`)을 보고 시험을 약하게 하지 않고 되돌렸다(미커밋 0).
- 읽은 방법 = `node C:/kenny_work/000_orchestra/tools/rtop.mjs <ORDERS> --sec "11/22 09:3x"` · `--sec "11/22 09:0x"`(09:08 에 읽음).

## 1. 예상(먼저 적은 것) ↔ 실제

| # | 예상 | 실제 | 맞음/틀림 |
|---|---|---|---|
| E1 | ⑤ 만 넣으면 G8 하나가 운다(총괄 보고 그대로) | 훅만 고친 판 = **G1 · G8 둘** 빨강(`_workspace/0439/guard-stage0-hook-only.txt` · pass 29 fail 2) — G1 은 MUST_BLOCK `sql/ 편집` 표본(`sql/migrate.sql`)이 ⑤ 와 겹쳐서 | 틀림(G1) — 0366 주석이 이미 「④ 가 다시 열리면 G8 · MUST_BLOCK 이 운다」고 적어 뒀다. 내가 총괄 보고의 한 줄만 보고 그 주석을 안 읽었다 |
| E2 | 0364 선례의 표본 옮김 셋(NEVER_OPEN 둘 · MUST_BLOCK 하나)이면 초록 | 31/31 · MUST_BLOCK 33 · 막힘 33(`_workspace/0439/guard-after.txt`) | 맞음 |
| E3 | G9(`ALLOW_MAX_AGE` 2)는 이 판정서가 서도 운다 안 운다 → 안 운다(0439 − 0438 = 1) | 판정서 도착 뒤 재실행에서 확인(§3) | 맞음 |
| E4 | G27(④ 생애주기 양성)은 상태를 따라가니 그대로 초록 | 진단 줄 「열림 — sql/migrate.sql Edit 통과를 든다」 · 초록 | 맞음 |

## 2. 열린 범위 — 정확히

- 정규식 `/(^|[\\/])(api[\\/]room\.php|sql[\\/](schema|migrate)\.sql)$/` — ④ 와 **같은 꼴**(새 꼴 아님 · 넓힘 0).
- 실측(`_workspace/0439/probe.txt` · `decide('Edit', …)`):
  - 열림(3) = `api/room.php` · `sql/schema.sql` · `sql/migrate.sql`
  - 막힘 유지(대조 10) = `sql/apply-migrations.sh` · `sql/migrate-opened_at.sql` · `api/db.php` · `api/content.php` · `api/report.php` · `api/save.php` · `api/share.php` · `api/ratelimit.php` · `api/room.php.bak` · `web/poller.js`
- ★**도구로만 열린다** — 셸 쓰기(`sed -i` 등)로는 G8 이 들 듯 같은 대칭이다. 0417 §6 행 12-S 범위 밖(옆줄)은 열렸어도 고치지 않는다.
- 소멸: 12-S Opus qa VERIFIED → 12-C 에서 감독이 항목을 지우고 표본 셋을 되돌린다. ⚠️`since 0438` · `ALLOW_MAX_AGE 2` ⇒ **감독 폴더 최대 seq 가 0441 이 되는 순간 G9 가 운다.** 0440 이 12-S qa 수락이면 그 판정서에서 같이 닫거나, 12-C 를 0441 판정서와 **한 커밋**에 넣는다.

## 3. 바꾼 것(한 커밋)

| 파일 | 바꿈 |
|---|---|
| `.claude/hooks/deny-guard.mjs` | `ROUND_ALLOW` ⑤ 한 항목 추가 + 주석 3줄(승인 출처 · 닫힘 조건). 다른 줄 0 |
| `tools/deny-guard.test.mjs` | `NEVER_OPEN` `api/room.php` → `api/content.php` · `sql/schema.sql` → `api/db.php`(수 7 그대로) · MUST_BLOCK `sql/ 편집` `sql/migrate.sql` → `sql/apply-migrations.sh`(수 33 그대로) · 사유 주석 |
| 이 판정서 | — |

시험: `node --test tools/deny-guard.test.mjs` = 편집 전 31/31 → 훅만 31 중 fail 2(G1 · G8) → 표본 옮김 뒤 **31/31**. 이웃(`web/guestFollow.test.js` · `tools/hollow-assert.test.mjs`) 21/21. 원자료 = `_workspace/0439/`.

## 4. 내 앞 문장과 다른 결론 — 무엇이 바뀌었나

0417 §6 은 12-K 를 「사람(총괄이 커밋)」으로 두고 §금지에 「에이전트가 `deny-guard.mjs` 를 고치기 0」을 적었다. 이번에 감독 에이전트가 고친다. 바뀐 것 = **자료**(Kenny 승인 11/22 09:0x + 총괄이 여는 손을 감독으로 지정 09:3x). 원칙 「푸는 손 ≠ 막히는 손」은 그대로 선다 — 막히는 손은 12-S 작업 트랙이고 푸는 손은 감독이다(0364 ④ 와 같은 배치).

## 5. 다음

1. **12-S(작업 트랙 · PM)** — 0417 §6 행 12-S 범위 그대로. 열린 세 파일 밖은 손대지 않는다.
2. 12-S Opus qa VERIFIED → 감독 호출(12-C 닫기 + 이 판정서 닫힘).
3. 12-C → K-035 → 플래그 커밋 → [총괄 배포요청] K4 → push(0417 §6 순서).

### 수락 기준 · 금지

- 수락 = 가드 시험 31/31 · ⑤ 항목 하나(`ROUND_ALLOW.length === 1`) · 열린 셋 · 대조 10 막힘.
- ⛔ 작업 트랙이 `ROUND_ALLOW` 를 넓히거나 좁히기 0 · ⛔ 열린 세 파일 안에서 12-S 범위 밖 줄 고치기 0 · ⛔ `sql/apply-migrations.sh` · `api/` 다른 파일 0 · ⛔ 서버 · push 0(K4 는 총괄 배포요청으로).

## 6. 디자인 · Kenny · 총괄

- 디자인: 없음.
- Kenny: **없음** — 승인은 11/22 09:0x · 09:3x 에 이미 났고 이 단계에 사람 손이 꼭 필요한 칸이 없다(훅 편집이 이 세션에서 막히지 않았다).
- 총괄: 12-K 커밋 해시를 REPORT 표에 한 줄.

## 7. 못 본 것

- 전수 시험(`npm test`) 안 돌림 — 가드 시험과 그 이웃 둘만. 가드 꼴 이외 변화 0 이라 영향은 G 시험 안이라고 보지만 전수는 12-S qa 가 든다.
- 실제 훅 프로세스로 `api/room.php` Edit 을 흘려 보지 않았다(G3 꼴 프로세스 시험은 이 항목을 안 든다) — 판정은 `decide()` 순수 함수로만 쟀다.
- 12-S 의 SQL 이 「추가만」인지는 이 판정이 못 본다 — 12-S qa 가 든다.
