---
seq:        0446
방향:        order
트랙:        코드(qa 등재)
선행:        0445 · K-035(legal v9 · 커밋 `82b166f` · Kenny 승인) · 작업 트랙 질의(qa-gate --fast `promise↔자` FAIL 「방침 문장 28 → 30」 · HEAD 에서도 난다)
발신:        2026-11-23T15:29+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` · main `git rev-parse --short HEAD` = `82b166f` · 작업 트리 = RC38-UX 미커밋(web/ · tools/ · i18n/ · content/ko/_v2/step.json · spec-v2 08장 · 이 판정은 안 건드림) · 손 = `.claude/skills/lumi-qa/policy-notices.mjs` 한 파일(+19 −1) · 도구 실행 = 스크래치 표식 뮤턴트 1 · `qa-gate.mjs --fast` 1
상태:        열림
닫힘사유:     —
다음보고:     0447
읽은시각:     —
자리:        .Lumi_doc/supervisor/
---

# 판정 0446 — K-035 legal v9 의 두 문장은 **잴 자가 이미 있다**(`tools/room-pair-cols.test.mjs` RP1~RP6 · 12-S) → 기준선 28 → 30 + 약속 둘 등재(「잰다」) · 「잴 자 없음」 으로 두지 않는다

## 0. 예상(먼저 적은 것) ↔ 실제

| # | 예상 | 실제 | 맞음/틀림 |
|---|---|---|---|
| E1 | 기준선만 올리면 「약속이 늘었는데 자를 안 붙였다」 가 된다 — `gender-device-only` 꼴(`instrument: null`) 로 갈 확률 반 | 틀림(좋은 쪽) — 비트는 12-S 에서 서버 **정적 잠금**이 이미 섰다: RP1(migrate `picked TINYINT(1) NOT NULL DEFAULT 0` 정확히 한 문장 · members ALTER 에 시각성 칸 · ON UPDATE · `picked_at` 0) · RP2(schema 같은 칸 · 시각 칸 = created_at 하나) · RP4(쓰기 SQL = `SET picked = 1` 리터럴 하나 · 바인딩 0) | 틀림 |
| E2 | 「6시간 동안」 은 그 자가 못 잰다 | 맞음 — RP 묶음은 TTL 을 안 본다. members 는 rooms 에 `ON DELETE CASCADE`(`sql/schema.sql`) · 시계는 `room-6h`(`tools/expiry-clock.test.mjs`) 의 몫 → note 에 좁힘으로 적었다 | 맞음 |
| E3 | 문장 수 +2 가 정확히 두 문장(합쳐진 덩어리 없음) | 맞음 — 두 문장 다 「…습니다.」 로 끝나 분할 정규식이 자른다 · 기계 수 30 | 맞음 |

## 1. 판정

- **기준선 28 → 30**(`PROMISE_SENTENCE_BASELINE`) + 이력 한 줄.
- **약속 둘을 「잰다」 로 등재**(`PROMISE_INSTRUMENTS` + `PROMISE_PROBES`):
  - `room-picked-bit` — 바늘 「카드를 골랐는지 여부(예/아니오)만 방 유효기간(6시간) 동안 서버에 남습니다」 · 자 `tools/room-pair-cols.test.mjs` · 표식 = `PICK_COL_LINE` 상수 … `SET picked = 1 리터럴 문장이 정확히 하나가 아니다`(RP1→RP4 순서).
  - `room-picked-no-card-no-time` — 바늘 「어떤 카드를 골랐는지는 남지 않으며, 고른 시각도 따로 저장하지 않습니다」 · 같은 자 · 표식 = `'picked_at 이 어딘가에 있다'` … `picked 를 바인딩으로 쓴다(값을 요청이 정한다)`. 클라 몸 `{roomId, memberId}` 정확히는 `web/v2RoomPick.test.js` CL2 — instrument 는 한 파일이라 note 병기(선례 `room-card-delete`).
- 표식은 「언급」 보다 좁게 **그 잠금의 단언 문장**을 박았다(공유 링크 `share-*` 꼴 — 잣대가 소스 글자 잠금일 때).
- ⛔안 본다(등재 칸 주석에 적음): PHP 실행 · DB · 실서버 · 「6시간」 시계(`room-6h` 빌림) · 비트가 서는 사건이 「카드를 골랐다」 와 같은 뜻인지(`0417` 덧 · 화면 글자 몫) · 접근 로그 · created_at(합류 시각)이 「고른 시각」 과 갈린다는 사실(RP2 는 칸 수만).
- 덧(읽기 좁힘): `room-card-no-send` 의 「고른 카드는 서버로 보내지 않고」 는 v9 부터 「카드 **내용**」 으로 읽힌다 — 비트는 위 두 줄이 든다. 바늘 · 자 그대로.

## 2. 증거

- 스크래치 대조(`checkPromiseInstruments`): fails 0 · 등재 40 · 자 있음 35 · 문장 30 = 기준선 30.
- 표식 뮤턴트: 두 표식 모두 현 자에 hit · 단언 문장 하나를 지운 사본에서 miss(빨강) — 표식이 공허하지 않다.
- `node .claude/skills/lumi-qa/qa-gate.mjs --fast` rc=0 · FAIL 0 · `promise↔자` = 「방침 문장 30 · 등재 약속 40 — 잰다 35 · 이름만 0 · 못 가름 0 · 자 없음 0 · 원리적으로 못 잼 5」. WARN 1 = golden lint(기존 advisory · 이 변경 무관).
- ⚠️「잰다」 수가 33 → 35 로 바뀐다 — 옛 인용(`0366 §26` · OPEN-1 (173) 「잰다 33」)은 그 시점 값이다(대상 변경 · 전사 오류 아님).

## 3. 다음

1. 메인: `.claude/skills/lumi-qa/policy-notices.mjs` 한 파일 + 이 판정서를 **RC38-UX 미커밋과 섞지 말고** 따로 커밋(`git add` 경로 지정 · `-A` 금지 · 판정서는 경로와 히어독을 한 호출에 섞지 마라).
2. RC38-UX 웨이브는 이 판정과 무관하게 이어 간다(게이트 빨강 원인 하나가 걷혔다).
3. vi `legal.json` 의 같은 두 문장은 `[VI-TODO]` 꼴 그대로 — 이 표는 ko 만 센다(좁힘 · 기존).

## 4. 금지

- ⛔`content/ko/legal.json` 문언 손 0(Kenny 승인본 · K-035).
- ⛔`tools/room-pair-cols.test.mjs` 의 단언 문장을 고칠 때 `PROMISE_PROBES` 두 표식을 같이 안 고치기 — 표식이 그 문장을 박는다(고치면 「이름만 붙은 자」 로 운다 · 그게 의도).
- ⛔기준선만 올리고 등재 안 하기 · 커밋 · push · 서버 배포(메인 몫).

## 5. 디자인 · Kenny

- 디자인: 없음.
- Kenny: 없음(문언은 이미 승인 · 이건 qa 등재 꼴).

## 6. 못 본 것

- `node tools/room-pair-cols.test.mjs` 는 한 번 돌렸다(rc=0 · tests 31 · pass 31 · fail 0 · RP1~RP6 초록) — 그 밖 전수 시험은 안 돌렸다. 표식 자체는 그 파일 **텍스트**만 대조한다(promise 축 문턱 = 언급).
- vi 방침 · 실서버 비트 실행 · 「6시간」 사슬(CASCADE)을 직접 잰 시험 유무.
- 게이트 --fast 밖 축(전수 `node --test`).
