---
seq:        0447
방향:        order
트랙:        코드(키 표 · 팩 생성)
선행:        0445 §1(5a v2 줄 「자리 이름」) · 0443 · 0444(RC38-UX copy 표 수락) · 0440 §3-4(키 표 선례 · 842b3aa) · WIP 2b11fb7 · PM 질의(재개 전수 `C:/tmp/full-1124.txt` 빨강 5 중 3)
발신:        2026-11-24T23:34+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` · `git rev-parse --short HEAD` = `5bf7a46` · 작업 트리 = PM 25d 진행분(`web/screens/people-detail.js` M · `web/rc38uxPersonWeek.test.js` ??) · 이 판정은 안 건드림 · 읽은 것 = `C:/tmp/full-1124.txt` 1517 · 1573 · 1647 · 4412~4500 · `tools/measure/0244-denominator.test.mjs:155-160` · `tools/measure/0244-stale-check.mjs:74-81` · `tools/measure/0295-pack-amend.mjs:74 · :280-316` · `tools/measure/0253-pack-seat.mjs:55-61 · :315-337 · :348-400` · `git diff 2b11fb7~1 2b11fb7 -- content/` · `_comp-import/incoming/RC38-UX-copy.dc.html` `data-key` 전수 · 0440 §3-4 · 0445 §1 · 도구 실행 = `node tools/measure/0253-pack-seat.mjs --check`(rc=1 · 어긋남 1 · step.json) · `splitKeyAmendAddr` 탐침 1(스크래치 · 저장소 쓰기 0)
상태:        열림
닫힘사유:     —
다음보고:     0448
읽은시각:     2026-11-24T23:36+09:00
              ↳ 감독 소급 기입(2026-12-01 · 0449) — 작업 트랙이 비워 둔 칸. 값 = 도착 커밋 aab1edc 의 커밋 시각(2026-11-24 23:36:13 +0900 · `git log --diff-filter=A`) = 작업 트랙이 이 파일을 읽은 가장 이른 관측 · 이행 커밋 595de99(23:37:36) 직전 · 발신 23:34 이후. 지어낸 시각 아님 · 늦게 채움.
자리:        .Lumi_doc/supervisor/
---

# 판정 0447 — 타로 자리 3 「다음 → 앞으로」 는 **이미 정한 글자**다(0445 · RC38-UX copy 표 · 08장). 빠진 것은 **키 표 한 줄**이다 → 이 판정 §3 이 그 표 · `KEY_AMEND_ORDERS` 에 `'0447'` · 빨강 셋(T10 · Z6 · C12)은 한 칸에서 온다 · 시험 손 0

## 0. 예상(먼저 적은 것) ↔ 실제

| # | 예상 | 실제 | 맞음/틀림 |
|---|---|---|---|
| E1 | 글자 결정 자체는 이미 났다(0445 · copy 표) — 새로 정할 것은 없고 **길(키 표)만 빠졌다** | 맞음 — copy 표 `data-key="step.position-cardName.3"` 줄 **10** 개(5a 자리 이름 · 8b · 8d · 9b · 10c …) 가 전부 「다음 → 앞으로」. 감독 판정 0443~0446 어디에도 이 키의 키 표 줄 0(Grep 「키 표」·「step.json」 0 건) | 맞음 |
| E2 | C12 는 `0253-pack-seat --check` 를 부르는 자라서 같은 원인 | 맞음 — `packCheck()` = `0253-pack-seat.mjs --check`(`0244-stale-check.mjs:74-81`). 지금 실행: 「어긋남 1 · 다르다: step.json」 rc=1. `dsBundle()` 단언은 C12 에서 먼저 오는데 실패 줄은 `:159`(packCheck) — DS 번들은 통과 | 맞음 |
| E3 | 키 표 주소 공간(0332 핀)에서 이 키가 다른 이름으로 밀려 있을 수 있다(0440 의 `.53`/`.38` 사고) | 틀림(좋은 쪽) — `splitKeyAmendAddr([{key:'step.position-cardName.3'}])` → `kept` 그대로 · `dropped` 0. 핀 주소 = 디스크 키 | 틀림(좋은 쪽) |

## 1. 판정

1. **글자는 감독이 이미 정했다 — 바꾸지 않는다.** 근거 셋이 한 방향이다.
   - 0445 §1 · RC38-UX copy 표(수락 0443·0444): 타로 3칸의 셋째 자리 이름 「다음」 이 같은 화면 버튼 「다음」 과 겹친다 → 「앞으로」.
   - 08장 `.Lumi_doc/spec-v2/08-tarot-situation-model.md:59` 가 이미 그 자리를 「앞으로」 자리라고 부른다(「탑도 「앞으로」 자리에선 정리다」) — 장과 팩이 갈라져 있던 것을 장 쪽으로 맞추는 갈음이다.
   - 쉬운 말 목록(`plain-words.md`) 에 「앞으로」 옛 낱말 0 · 해요체 무관(명사) · 금칙어 0.
2. **빠진 것은 길이다.** 팩 `content/ko/_v2/step.json` 은 생성물이고(`0253-pack-seat` 소유 · `0253-seat` Z6 가 「디스크 == 생성물」을 문다) 화면 글자 갈음의 유일한 길은 감독 판정서의 키 표(`0295-pack-amend` `KEY_AMEND_ORDERS`)다. WIP 2b11fb7 은 팩을 **손으로** 고쳤다 — 값은 맞고 길이 틀렸다. ⇒ 이 판정 §3 이 그 표다.
3. **빨강 셋은 한 칸이다.**
   - `0238-seat` T10 — `keyAmendRows` 로 키 표가 덮은 자리를 넘긴다(`0238-seat.test.mjs:15`) · 표에 줄이 없으니 「0238 이 앉힌 자리가 움직였다」.
   - `0253-seat` Z6 — 디스크 step.json ≠ 생성물(같은 한 칸).
   - `0244-denominator` C12 — `packCheck()` 가 같은 `0253-pack-seat --check` 를 부른다(`0244-stale-check.mjs:74-81`) · 실측 「어긋남 1 · step.json」. **별 원인 아님.**
   ⇒ 키 표 등재 + 생성기 `--write` 로 셋이 같이 닫힐 것이 **예상**이다(§6 — 감독은 생성기를 안 돌렸다).
4. **시험은 옳게 울었다** — 손으로 고친 팩을 잡아낸 것이 이 잠금들의 일이다. 단언 · 기준선 손 0.

## 2. 증거

- `C:/tmp/full-1124.txt:4438` T10 · `:4459-4464` C12(`0244-denominator.test.mjs:159` 「새 팩이 낡았다」) · `:4480-4481` Z6(「디스크가 생성물과 다르다: step.json」).
- `node tools/measure/0253-pack-seat.mjs --check` → `파일 4 · 디스크 6 · 손으로 앉힌 팩 2 · 어긋남 1 · 다르다: step.json` rc=1(HEAD 5bf7a46 · 2026-11-24).
- `git diff 2b11fb7~1 2b11fb7 -- content/` = 한 줄(`step.position-cardName.3` 「다음」 → 「앞으로」) · content 의 다른 변화 0.
- `splitKeyAmendAddr` 탐침(스크래치 `split.mjs`): `{"kept":[{"key":"step.position-cardName.3"},{"key":"step.position-cardName.2"}],"dropped":[]}` — 핀 주소 = 디스크 키.
- 이 키를 잠그는 다른 자: `0240-direction`·`0242-position-note` 는 `.4`·`.5` 만 본다(`.3` 손 0).

## 3. 키 표(이 표가 정본 · `0295-pack-amend` 가 읽는다)

★**주소 공간 = `0332` 핀 공간(`CHAPTER09_BEFORE_0332`)** — 이 키는 핀 주소와 디스크 키가 같다(§2 탐침). 「지금」 칸 = 생성기 기준 값(WIP 손 편집 전 값)이다 — 디스크의 지금 값(「앞으로」)이 아니다.

| 키 | 지금 | 새 글자 |
|---|---|---|
| `step.position-cardName.3` | 다음 | **앞으로** |

근거 = 0445 §1 · RC38-UX copy 표 10줄 · 08장 :59 · 버튼 「다음」 과의 겹침 제거(3초 테스트) · 키 공간 · 인덱스 무변경 → 픽 이동 0 · vi 뼈대 없음(손 0).

## 4. 다음(작업 트랙 · 순서)

1. **이 판정 도착 커밋**(메인 · 경로 지정 · 감독 파일 한 개). 도착 뒤 `tools/measure/0224-guard.test.mjs` 단독 초록 확인(금지 절 = §5).
2. **CP — 키 표 한 줄(메인 · Sonnet 가능 · 선례 842b3aa 꼴 그대로)**:
   ```
   0447 §3 키 표 한 줄. ⛔step.json · content/ko/_v2/README.md 손 편집 0(생성기만).
   ★먼저: 0447 판정 파일에서 머리 첫 칸이 「키」 인 표 = §3 하나뿐인지(Grep 도구) · 아니면 멈추고 감독.
   tools/measure/0295-pack-amend.mjs KEY_AMEND_ORDERS 끝에 '0447' + 주석 한 줄(「0447 §3 · 표 하나 키 · 지금 · 새 글자 · step 한 셀 · 파서 무변경」)
   tools/measure/0253-pack-seat.mjs AMEND_SECTIONS 에 '0447': ['§3']
   ★step.json 을 먼저 생성기 기준으로 되돌리지 마라 — 「지금」 칸 대조는 생성기 기준 값(다음)과 하고, --write 가 디스크를 앞으로 로 다시 쓴다.
   node tools/measure/0253-pack-seat.mjs --write → node tools/measure/0253-pack-seat.mjs --check rc=0(어긋남 0).
   확인: git diff content/ko/_v2/step.json = 0 줄(이미 앞으로) · README diff = 생성 줄만(발주 열거에 0447 §3) ·
         0238-seat(T10) · 0253-seat(Z6 · R1) · 0244-denominator(C12) · 0295-amend · 0218-pack-source · 0234-material ·
         web/v2StepKeys.test.js · 0301-plain-words · golden-lint 단독 exit 0(절대수).
   ⛔빨강이 나면 시험을 고치지 말고 멈추고 감독.
   커밋 「[live] 0447 타로 자리 3 앞으로 — 키 표(0447 §3 · KEY_AMEND)」.
   ```
3. 그 뒤 PM 25d 구현(G1 `personDetail.sparkBasis` 는 거기서 풀린다 — 판정 불필요 · PM 말 그대로) · S7 은 5bf7a46 로 처분됐는지 전수에서 확인.
4. **전수 한 판**은 CP + 25d 가 다 들어간 최종 트리에서(RULES 17 · 중간 스냅숏 미게이트는 보고에 적는다). 2b11fb7 · d8054e0 의 「WIP·중지」 꼬리표를 거두는 것은 그 전수 rc=0 뒤다.

## 5. 금지

- ⛔`content/ko/_v2/step.json` · `content/ko/_v2/README.md` 손 편집(생성기 `--write` 만).
- ⛔잠금 시험 단언 · 기준선 · 검증기 완화(T10 · Z6 · C12 는 옳게 울었다).
- ⛔「지금」 칸을 「앞으로」 로 바꿔 적기(그러면 `applyKeyAmend` 가 생성기 값과 대조해 던진다 — 던지면 멈추고 감독).
- ⛔이 판정에 다른 키 줄 끼워 넣기 · copy 표의 i18n 키(`birth.nickname` 등)를 키 표로 옮기기(그건 i18n 이고 이 길이 아니다).
- ⛔push · 서버 0.

## 6. 디자인 · Kenny

- 디자인: 없음 — 컴프(RC38-UX copy 표)가 이미 「앞으로」 다. 팩이 컴프를 따라가는 갈음.
- Kenny: **없음** — 화면 글자는 감독 칸 · 이미 0445 에서 정한 것의 길 수리.

## 7. 못 본 것

- 생성기 `--write` 를 돌리지 않았다(감독 손 밖) — T10 · Z6 · C12 세 초록은 **예상**이다. CP 가 든다. 특히 `applyKeyAmend` 의 「지금」 대조가 WIP 이전 생성기 값 「다음」 과 맞는지는 생성기 `--check` 의 diff 방향(디스크 앞으로 ↔ 생성물 다음)에서 **추론**했다.
- 전수 다섯 빨강 중 S7(silent-read) · G1(sparkBasis) 은 이 판정 범위 밖 — S7 은 5bf7a46 이 다뤘다는 PM 말만 들었다(안 돌렸다).
- copy 표의 나머지 키(i18n 8종) 가 WIP 에서 바르게 반영됐는지 — 이 판정은 content 팩 한 칸만 봤다.
- 「앞으로」 의 390 폭 줄바꿈 · 세 자리 라벨 폭 균형 — 디자이너 r3 컴프가 그렸다는 것만 믿었다(캡처 안 봄).
