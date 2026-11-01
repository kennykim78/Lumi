---
seq:        0389
방향:        order
트랙:        코드
선행:        0388
발신:        2026-11-01T09:56+0900
              ↳ ★잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` = `2026-11-01T09:56+0900`(총괄 `ORDERS.md` §35 전문 · 메인 요청 글 · `git log -3`(`20d181d` · `5ac5580` · `c3894fa`) · `_workspace/0383/q3-disclaimer-draft.md` 전문 · `content/ko/legal.json` `terms.sections[4]` · `version` · `terms.updatedAt`(node 로 읽음) · `_versions.json` `legal` = 6 · `HEAD:content/ko/legal.json` `33954d8a…` · `HEAD:content/ko/_versions.json` `a4a23385…` · `node tools/release-gate.mjs` 출력 머리(출시 차단 15 · 토큰 13 · ko 6 · vi 7 · 자리표시 9 · 배너 4 · 닿는 것 14) · `tools/release-gate.test.mjs:18-38 · 103-107` · OPEN-1 (183) 블록 · 판정서 0378 §5 표 · `sql/apply-migrations.sh` 전문 · `git grep -ln apply-migrations` 7 · `_workspace/0388/X2/findings.md` · `_workspace/0388/X1/` 목록 · `_workspace/0388/G19/meta.txt`(HEAD `5ac5580` · 두 판 3150/3150) 를 본 뒤 · 이 파일 쓰기 직전). HEAD `20d181d` · 로컬 = origin/main
상태:        열림
닫힘사유:     —
다음보고:     0390
읽은시각:     2026-11-01T10:01+0900 (메인 PM 이 감독 보고를 받은 뒤 · 셸 date · 원 도착 커밋 c2a5641 은 저장소 삭제 사고(ORDERS §36)로 소실 → 감독 트랜스크립트에서 재생한 도착 커밋 fccd284 다음 커밋에서 채움)
---

# 판정 0389 — 낮 웨이브: **Q3W(면책 안 1 · 글자 못 박음)** · **B183(덤프 백업 + 비번 인자 제거 · 코드 · 시험 · 커밋 · 서버 0)** · **X1 길 A** · **X2 정수 단언** · G20 한 번 · 새 K = **K-027**(이 웨이브 push · 법무 문언) · K-026 → 결정 표

> 트리거 = A(Kenny 결정 넷 · 총괄 §35 · 메인 요청). 0388 은 이 판정으로 닫는다.

## 1. 받은 사실 · 예상

- push 완료(`49ec673..20d181d` · 30 · 총괄 대행 · K-026 → 결정 표). G19 = `5ac5580` 두 판 3150/3150(합본 12 이동 `cdaa77a` 포함). `20d181d`(ci.yml)는 G 밖(워크플로 파일 — 로컬 전수가 안 읽는다 · 사실로 적음).
- **GitHub 첫 판 예상(지금 적음 · 메인이 대조)**: `ci` unit `not ok` **1**(S8n · `tools/suite-run.test.mjs:197`) — 0 이면 C5 추정이 틀렸거나 S8n 이 러너에서 안 남, 2 이상이면 0385 분류 18 이 틀림 → 이름 목록을 들고 감독. `health` = C4 가설이 맞으면 초록 · 빨강이면 걸러진 헤더 줄(`access-control-*` · `vary` · 상태 줄)을 원문 그대로 REPORT 에 → 감독((190) ⓕ 프리플라이트 상태 코드와 대조). 라이브 확인 = 손님 나이 문 · 약관 연령 문장(`#/legal/terms` 「2.」 절) 둘.

## 2. 행 · 못 박는 글자

### 2-1. Q3W — 면책 안 1 (Kenny 11-01 승인 · 글자는 감독 초안 그대로 · 새로 쓰지 않는다)

**`content/ko/legal.json` 에서 바뀌는 잎 = 정확히 셋** (vi · privacy · 그 밖 잎 바이트 불변 · 키 순서 · 들여쓰기 · 줄끝 그대로 · `version` 은 수 타입 그대로):

| 잎 | 지금 | 새 |
|---|---|---|
| `version` | `6` | `7` |
| `terms.updatedAt` | `"2026-10-31"` | `"2026-11-01"`(⚠️커밋이 11-02 이후로 넘어가면 그 날짜 · 메시지에 적음) |
| `terms.sections.4.body` | `서비스는 관련 법령이 허용하는 범위에서, 오락·참고 목적의 결과 이용으로 발생한 결정이나 손해에 대해 책임을 지지 않습니다. [LEGAL-REVIEW: 면책 범위 확정 필요]` | 아래 상자 글자 **그대로**(`_workspace/0383/q3-disclaimer-draft.md` 「안 1」 인용 줄의 `> ` 뒤 바이트와 같아야 한다 — 손으로 옮기지 말고 그 파일에서 기계로 뽑아 대조) |

```
서비스가 보여 주는 운세·궁합·케미 결과는 오락과 참고를 위한 것입니다. 서비스는 관련 법령이 허용하는 범위에서, 이용자가 결과를 참고해 내린 결정과 그 결정으로 생긴 손해에 대해 책임을 지지 않습니다. 다만 서비스의 고의 또는 중대한 과실로 생긴 손해는 그렇지 않습니다.
```

- `terms.heading`(「5. 면책」) · `terms.reviewNotice`(검토 배너) · `privacy.*` · `terms.sections.3`(결제 · 환불) · `terms.sections.5`(사업자) **손 0**. `content/ko/_versions.json` `legal` `6 → 7`(잎 하나).
- **`tools/release-gate.test.mjs` 값 표**(같은 커밋 · 0384 L① 꼴):

| 칸 | 지금 | 새 |
|---|---|---|
| R1 `a.token` | 13 | **12** |
| R1 `a.byLocale.ko` | 6 | **5** |
| R1 `a.byLocale.vi` | 7 | 7 |
| R1 `a.total` | 15 | **14** |
| R1 `a.placeholder` | 9 | **8** |
| 배너 | 4 | 4 |
| R8 `a.total >= 15` | 15 | **14**(주석: 「보류가 지운 것이 아니라 ko 면책 문장이 해결됐다 · 0389 Q3W」) |
| R1 **이름** | 「R1 원래 결함 — `LEGAL-REVIEW` 가 로케일당 7건 · 총 14건」 | 「R1 원래 결함(0042: 로케일당 7 · 총 14)과 지금 토큰 수」 (qa-0384 N2 · 0385 §2-2) → **이름 이동 1**(사라짐 1 · 새 1 · 수 불변) |
| R8b | 단언 손 0 | 주석 한 줄 「뜻은 안 본다 — q-move 생존(0385 qa N1)」 (qa-0384 N1 · 0385 §2-2) |

- 출력 기대: `node tools/release-gate.mjs` 머리 = 「출시 차단 **14**건 — 토큰 **12** · Kenny 지목 2 (ko **5** · vi 7) · 자리표시 **8** · 검토중 배너 4」 · 닿는 것 **13** / 못 닿는 것 1 · `--release` exit **1**(Q2 · 결제 · vi 등 그대로 막힘).
- 길(README §8-b 24): 메인이 `_workspace/0389/Q3W/proposed/content/ko/{legal.json,_versions.json}` 를 **도구로** 만든다(JSON 파싱 → 잎 셋 교체 → 원문 서식으로 다시 쓰기가 바이트를 흔들면 문자열 치환 · 어느 쪽이든 「바뀐 잎 = 정확히 셋 · 그 밖 바이트 동일」 을 구조 diff 로 출력) → **총괄 복사**(복사 대기 칸) → 메인 = 시험 값 · qa · G20 · 커밋.
- 화면: 복사 뒤 `#/legal/terms` 430 · 360 캡처 각 1(「5. 면책」 절 · 줄바꿈 · 배너가 위에 남았나) → `_workspace/0389/Q3W/cap/` · 감독이 다음 판정에서 본다(초안 못 본 것 ③).

### 2-2. B183 — 덤프 백업 + 비번 인자 제거 (Kenny 11-01 승인 · 설계 정본 = 판정서 0378 §5 표 · 서버 0)

- 자리: `sql/apply-migrations.sh`(덤프 · `--defaults-extra-file` · 순서) + `tools/deploy.sh`(연아 표 목록을 인자로 넘김 — 로컬 `tools/sql-shared-db-lint.mjs` 의 연아 집합에서 · ⛔손 목록 · 서버에서 다시 만들기). **둘 다 에이전트가 못 쓴다** → `_workspace/0389/B183/proposed/{sql/apply-migrations.sh,tools/deploy.sh}` → 총괄 복사.
- 0378 §5 그대로: 순서 = precheck → 싣기 → **덤프** → 덤프 크기 > 0 · 표 수 = 인자 수 → `mysql < migrate.sql` · 덤프 실패 = migrate 0 · exit ≠ 0 · `umask 077` + `mktemp` `[client]` 파일 · mysqldump · mysql **둘 다** `--defaults-extra-file` · `-p` 인자 0 · `trap` 으로 지움 · 옵션 `--single-transaction --skip-lock-tables --no-tablespaces --default-character-set=utf8mb4` · gzip · `~/lumi_backup/<UTC>-<짧은 해시>.sql.gz` · 폴더 700 · 파일 600 · 최근 7 · docroot 밖. POSIX `sh`(Cafe24 셸에 `dirname` 없음 — 지금 스크립트 머리 주석 그대로 지킨다 · bash 전용 0). 지금 주석 「비번은 인자로만 전달(로그 미노출)」 은 거짓이므로 고친다.
- 새 시험 `tools/apply-migrations.test.mjs`(저장소 안 · 에이전트가 씀): 가짜 `mysql` · `mysqldump` · `gzip` 를 PATH 앞에 둔 임시 폴더에서 스크립트를 `sh` · `dash`(있으면)로 돌림 · 칸 = ⓐ 정적: 스크립트에 `-p"` · `-p$` · `--password` 0 · 두 명령에 `--defaults-extra-file` ⓑ 순서: 가짜 명령 호출 기록에 mysqldump 가 mysql 보다 먼저 ⓒ 덤프 실패(가짜 mysqldump exit 1 · 또는 0 바이트) → mysql 호출 0 · exit ≠ 0 ⓓ 표 수 ≠ 인자 수 → migrate 0 ⓔ 끝난 뒤 옵션 파일 없음(정상 · 실패 둘 다 — trap) · 실행 중 그 파일 모드 600 ⓕ 가짜 명령이 받은 argv 에 비번 글자 0(config 픽스처의 비번 문자열을 argv 전체에서 찾음) ⓖ 보존 7(8 번째 실행이 가장 옛 것을 지움). **울릴 것 먼저**: HEAD 스크립트에서 ⓐⓑⓒⓕ 빨강 원출력 → 제안 파일을 사본에 넣고 초록. 선언 수 n₁ 을 출력.
- 함께 볼 기존 독자 7(`git grep -ln apply-migrations`): `tools/config-path.test.mjs` · `tools/deny-guard.test.mjs` · `tools/round-walk.mjs` · `tools/runbook-fresh.test.mjs` · `tools/sql-shared-db-lint.mjs` · `tools/sql-shared-db-lint.test.mjs` · `web/guestFollow.test.js` — 제안 파일을 넣은 사본에서 전부 초록이어야 한다(줄 번호 · 글자를 단언하는 칸이 있으면 멈춤 칸).
- 복원 리허설(0378 §5 · (183) 닫는 칸) = **선택 행 R183**: 로컬 XAMPP MariaDB 가 이미 있으면(새로 깔지 않음) 일회용 DB 에 `sql/schema.sql` → 가짜 행 → 덤프 → 빈 DB 복원 → 표 수 · 행 수 · `CHECKSUM TABLE` 원자료. 없으면 「못 함」 으로 적고 넘어간다.
- (183) 은 **이 웨이브로 닫히지 않는다** — 닫는 칸의 「그 배포의 첫 실행 기록」 은 서버 배포(별도 K4) 뒤다. 다음 서버 배포 K4 문안 체크 줄에 `command -v mysqldump`(SSH 읽기)를 그대로 둔다.

### 2-3. X1 — 길 A (0388 §3-덧)

- `_workspace/0388/X1/scripts/split-open1.mjs` 사본에 규칙 한 줄: 「블록 머리 바로 아래 줄이 포인터 꼴(`- ✅닫힘(…) → 본문 …OPEN-1-closed.md`)이면 이미 옮긴 블록 — 건너뜀」 ⇒ ⛔92(규칙 손 금지)를 **이 한 줄에 한해** 푼다.
- 받는 기준: 옮김 = **(109)(116) 정확히 둘** · 보류 = **(113)(117) 정확히 둘** · 건너뜀 = 포인터 블록 수 절대수(지금 33 이 나와야 한다 — 32 가 아니라 33 · 0388 X1 이 다시 안 읽은 하나의 이름을 출력) · 뮤턴트 ⓐ 새 줄 지움 → 옮김 34 로 돌아옴(빨강) ⓑ 포인터 꼴 정규식을 한 글자 깨뜨림 → 같음 · 불변식(셈 89/36/53 · 옮긴 바이트 sha · 번호 집합 · 열린 블록 바이트 · 보관 파일 앞 84,934 B = 지금 바이트) · 독자 21 · **멱등**: 적용한 결과에 도구를 한 번 더 돌리면 옮김 0.

### 2-3-덧. X1 건너뜀 기대 정정(2026-11-01 · 메인 보고 · 원출력 `_workspace/0389/X1/`)

- **정정: 건너뜀 기대 33 → 32.** 「33」 은 감독 오기(전사 오류 · 실행 규칙 6)다 — 0388 덧의 메인 보고 「포인터 줄 블록 33 개」 를 받아 적었는데 그 33 은 **`→ 본문 …/_archive/202610/` 꼴 줄 전체**를 센 수였고, 하나는 OPEN-1 490 행 §6-d 포인터(`OPEN-1-6d.md` · W3 · 번호 블록 아님)다. 감독 대조: `→ 본문 …/OPEN-1-closed.md` 줄 **32** · `…/_archive/202610/` 줄 33 · 보관 파일 `## ` 블록 32 · 산술 닫힘 36 = 옮김 2 + 보류 2 + 건너뜀 32. 그 줄은 번호 블록 머리 아래가 아니므로 건너뜀에 안 드는 것이 규칙 그대로 맞다.
- 이것은 G 를 본 뒤 칸을 고치는 것이 아니다(적용 전 · 원인이 전사로 서고 기계로 댐 · 다른 칸 전부 기대대로).
- 뮤턴트 ⓑ(정규식 한 글자 → 옮김 34 로 복귀 · 불변식은 안 움) = **받음 · 사실로 기록**: 판별식과 검사기가 같은 `isPtrBlock` 을 써서 검사기가 그 축을 못 본다(같은 코드로 같은 답). 받는 근거는 불변식이 아니라 「옮김 = 정확히 둘」 칸이다 — 그 칸이 ⓑ 를 잡았다(옮김 34 ≠ 2). 다음에 이 도구를 쓰는 회차가 독립 잣대(보관 파일 번호 집합에 이미 있는 번호는 옮김 0)를 검사기에 더한다 · 지금 손 0.
- **다음: 적용 단계로 간다** — clone 사본에서 독자 21/21 → 적용(제안 두 파일 바이트 = `d398d94ddf3e` · `e49379e44c42` · 보관 파일 앞 84,934 B = 지금 `c075be745e5c`) → 진짜 트리 21/21 → [doc] 커밋. 셈 89/36/53 불변을 커밋 메시지에.

### 2-4. X2 — 궁합 종합점수 정수 단언

- `engine/relationship.test.js` 의 범위 단언 세 자리(:51-56 · :122 · :218)에 `Number.isInteger(…score)` 를 **같은 시험 안에** 더한다(새 시험 0 · 이름 불변).
- 울릴 것: 엔진 사본에서 종합점수를 정수 아닌 값으로 만드는 뮤턴트(최종 반환에 `+ 0.5`) → 세 자리가 그 이름으로 빨강. 탐침(결과만 적음): `relationship.js:96` 의 `Math.round` 하나만 지운 뮤턴트 — `clamp` 가 이미 반올림하므로(`score.test.js` 50.4→50) **살아남을 것으로 예상**(살면 「이중 반올림 · 한 겹은 장식」 사실로 기록 · 고치지 않음).

## 3. 순서 · 병렬 · 모델 · G20

| 행 | 누구 · 모델 | 받는 기준 | 멈춤 칸 |
|---|---|---|---|
| **Y0** | 메인 Sonnet · 이 판정 도착 커밋(KENNY.md · STATE · LEDGER 포함 · `읽은시각` 공란) → 채움 [doc] | `report-check` · `0224-guard` · `0228-guard` exit 0 | 빨강 |
| **Q3W-P** | Sonnet · `_workspace/0389/Q3W/proposed/` + 구조 diff + 「안 1」 바이트 대조(초안 파일에서 기계로) | 바뀐 잎 3 + 1 · 그 밖 0 · 글자 sha = 초안 인용 줄 sha | 잎 수 다름 · 글자 다름 |
| **B183-P** | **Opus** · 제안 파일 둘 + 새 시험 + HEAD 빨강 원출력 + 사본 초록 + 독자 7 | §2-2 칸 ⓐ~ⓖ · `sh -n` · `dash -n` · bash 전용 0 · 선언 n₁ | 독자 7 빨강 · 0378 §5 표와 다른 설계가 필요 |
| **X1** | Sonnet · `_workspace` → 적용 [doc] 커밋 | §2-3 | 기대 목록과 다름 |
| **X2** | Sonnet · `engine/relationship.test.js` | §2-4 · 단독 3 판 · 시험 수 불변 | 진짜 엔진에서 빨강 |
| (총괄) | Q3W 둘 + B183 둘 **한 번에** 복사 · ORDERS 로 알림 | 복사 뒤 바이트 = 제안 바이트(`cmp` ×4) | — |
| **T-V** | Sonnet · 복사 뒤: release-gate 시험 값(§2-1 표) · release-gate 출력 기대 · B183 시험 진짜 트리 초록 · 캡처 2 | 원출력 | 기대와 다름 |
| **qa** | **Opus** · 혼자 · Q3W + B183 + X2 · 본 바이트 = 커밋 바이트 · 울림 재현 + 행마다 자체 뮤턴트 ≥ 1(B183 은 「trap 지움」 · 「덤프 실패해도 migrate」 · 「`-p` 되살림」 셋 이상) | 블로킹 0 · hash 일치 | 블로킹 ≥ 1 |
| **G20** | 메인 Sonnet · 혼자 · 출발판 = `_workspace/0388/G19/run.sh` 복사 · **기준 = G19 이름 3150 + n₁(B183) + 0(X2) + 0(Q3W · 이름 이동 1 = 사라짐 1 · 새 1) = 3150 + n₁** · 이름 대조는 「이동 1」 을 미리 적은 대로 | 두 판 fail 0 · cancelled 0 · 이름 = 기준(이동 1 정확히) · 잔여 0 · 트리 = `HEAD^{tree}` | fail ≥ 1(재실행 말고 감독) |
| 커밋 | `[content]` Q3W(legal 둘 + release-gate 시험) · `[ops]` B183(`sql/apply-migrations.sh` · `tools/deploy.sh` · 새 시험) · `[test]` X2 · 메시지에 「push 승인 밖(K-027)」 · 가드가 `git add sql/…` 를 막으면 그 커밋 하나만 총괄 · 메인(그 하나만 총괄) | 마지막 트리 = G20 트리 | 불일치 |

- **병렬(README §11-e)**: Y0 → [Q3W-P Sonnet ∥ B183-P Opus ∥ X1 Sonnet] = 셋(Opus 1) → X2 는 X1 끝난 자리에 → 총괄 복사(한 번) → T-V → qa(Opus 혼자) → G20 혼자 → 커밋. X1 은 문서 커밋이라 G20 앞에 따로 커밋해도 된다(G20 이 같이 덮는다).
- 예상 시험 수: G20 = **3150 + n₁**(n₁ = B183 새 시험 선언 수 · 감독 예상 6~8 · ⓐ~ⓖ 칸당 하나 기준).

## 4. 디자인 · Kenny

- 디자인: 없음(`/design-login` 나중 · RC29-S 브리프만). Q3W 캡처는 감독 판정 몫(디자인 아님 · 문장 길이).
- Kenny: **새 K-027**(K4 · 이 웨이브 push = 면책 문장 라이브 · 비블로킹 · G20 뒤 한 번 · 문안 = KENNY.md). K-025 = **Q2 만** 남음. (183) 서버 배포 = 별도 K4(일정 없음 · 지금 묻지 않음). 블로킹 0.

## 5. 금지

| ⛔ | 무엇 |
|---|---|
| 94 | Q3W 에서 안 1 글자를 손으로 다시 치기 · 다듬기 · 잎 셋 밖 손 · `terms.reviewNotice` · vi · Q2 자리 손 · release-gate 의 R1/R8 밖 단언 손 |
| 95 | B183 에서 서버 · SSH · 실 DB · `npm run deploy` · 0378 §5 표 밖 설계(대상 목록 손으로 · 서버에서 목록 만들기 · docroot 안 저장) · bash 전용 문법 · 훅 손 |
| 96 | X1 에서 포인터 건너뜀 한 줄 밖 규칙 손 · (113)(117) 손 · 보관 파일 앞부분 바이트 |
| 97 | G20 빨강 재실행 · G 창 안 감독 파일 · 도착 커밋에 `읽은시각` 채우기 · `git add -A` · `git stash -u` · push(K-027 전) |
| (그대로) | 0388 ⛔93 중 (189)(190) 손(이 웨이브에도 안 넣음 · (190) 은 health 첫 판 뒤) · 0383 ⛔67~70 중 Q2 · 과금 · 광고 · 결제 · 환불 · vi legal |

## 6. 못 본 것 · 지표

- 못 본 것: GitHub 첫 판(진행 중) · Vercel 라이브(메인 확인 몫) · 안 1 의 법률 효력(초안 못 본 것 ① 그대로 · 배너 유지가 그 표시) · 서버 `mysqldump` 존재 · 공유 계정 권한(PROCESS · LOCK) · `tools/deploy.sh` 현재 본문(이 회차 안 읽음 — B183 이 읽는다).
- 지표: 트리거 A · 닫음 0 · 새 번호 0 · K 새 1(K-027) · K 결정 이동 4 · 블로킹 0.
