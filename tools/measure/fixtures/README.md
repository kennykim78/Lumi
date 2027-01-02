# `tools/measure/fixtures/` — **재는 자들의 고정 입력**

> 신설 2026-09-21 · 판정 `0267` 2 — ★**그릇은 여기 하나다.**
> 앞 회차(`0265` 2)는 「고정 입력은 하나뿐이니 축을 안 연다」로 판정했는데, **셋이었고 그릇은 이미 서 있었다.**
> 아무도 **세지 않아서** 안 보였을 뿐이다. ⇒ 이 파일이 **등재 자리**이고, `tools/check-inventory.test.mjs` 가 **안팎을 센다.**

## 행

| 파일 | 주인 자 | 무엇 | 손/생성 | 지키는 잠금 |
|---|---|---|---|---|
| `0494-meet-calendar-source.json` | `tools/measure/0494-meet-calendar-copy.mjs` | 달력 추가 전 소스 SHA-256 | 0494 구현 전 기준선 유지 | `0494-meet-calendar-copy.test.mjs` 원본 해시·뮤테이션 거부 |
| `0494-meet-calendar-wiring.json` | `tools/measure/0494-meet-calendar-copy.mjs` | 달력 라우트·결과 연결의 [새, 옛] 소스 쌍 | 12/17 지연 로드 반영, 옛 소스 불변 | `0494-meet-calendar-copy.test.mjs` 엄격 역변환·멱등성 |
| `0451-copy-plain-required.json` | `tools/copy-plain.mjs` | W9 독립 필수 strict 주소·대상 파일 하한. 필수 ⊆ 현재이며 기준선에서 함께 삭제해도 FAIL | W9 시작 기준선에서 1회 동결, 자동 재생성 금지 | `0451-copy-plain-gate.test.mjs` G8/G10/G13 |
| `0451-copy-plain-ceilings.json` | `tools/copy-plain.mjs` | W9 파일·키·규칙별 허용 횟수 잠금 상한. 현재 ≤ 상한, 미등재 상한 0 | W9 시작 기준선에서 1회 동결, 자동 재생성 금지 | `0451-copy-plain-gate.test.mjs` G9/G11/G12/G13 |
| `0451-couple-before.json` | `tools/measure/0451-couple-copy.test.mjs` | W2 정정 전 키/타입과 범위 밖 값의 해시 및 이전 상태 자료 | 병행 작업 산출(생성 경위 미확인) | `0451-couple-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-couple-copy.json` | `tools/measure/0451-couple-copy.test.mjs` | W2 독립 전후표와 W1 보호 여부. couple-copy-expectations가 함께 읽는다 | 병행 작업 산출(생성 경위 미확인) | `0451-couple-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-today-before.json` | `tools/measure/0451-today-copy.test.mjs` | W1 정정 전 키/타입과 범위 밖 값의 해시 및 이전 상태 자료 | 병행 작업 산출(생성 경위 미확인) | `0451-today-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-today-copy.json` | `tools/measure/0451-today-copy.test.mjs` | W1 독립 문구 전후표. today-copy-expectations가 함께 읽는다 | 병행 작업 산출(생성 경위 미확인) | `0451-today-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-w3-before.json` | `tools/measure/0451-w3-copy.test.mjs` | W3 정정 전 제품 JSON과 버전 대조 자료 | 병행 작업 산출(생성 경위 미확인) | `0451-w3-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-w3-copy.json` | `tools/measure/0451-w3-copy.test.mjs` | W3 독립 문구 전후표. w3-copy-expectations가 함께 읽는다 | 병행 작업 산출(생성 경위 미확인) | `0451-w3-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-w3-source-hashes.json` | `tools/measure/0451-couple-copy.test.mjs` | W3 화면 JS/CSS 정정 전후 소스 해시. W2 원본 보호 시험이 후속 변경을 구분할 때 읽는다 | 병행 작업 산출(생성 경위 미확인) | `0451-couple-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-w4-baseline-reductions.json` | `tools/measure/0451-w4-copy.test.mjs` | W4 기준선 감소 목록: 파일/키/규칙별 이전 횟수와 이후 횟수 | 병행 작업 산출(생성 경위 미확인) | `0451-w4-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0488-vi-fill.json` | `tools/measure/0488-vi-fill-copy.mjs` | i18n/vi.json 번역 전후표 | 0488 번역 회차 | 역변환 |
| `0488-vi-fill-lock.json` | `tools/measure/0488-vi-fill-copy.test.mjs` | i18n/vi.json 미번역 키 번역 전후 잠금 | 0488 번역 회차 · 검토 반영 때 갱신 | 범위 밖 값·자리표시자 보존 |
| `0489-vi-content-lock.json` | `tools/measure/0489-vi-content-copy.mjs` | content/vi 번역 파일 해시 잠금 | 0489 번역 회차 | 법률 칸·범위 밖 값 보존 |
| `0489-vi-content-fill.json` | `tools/measure/0489-vi-content-copy.mjs` | content/vi 1225칸 번역 전후표 | 0489 번역 회차 | 역변환 |
| `0489-vi-content-translations.json` | `tools/measure/0489-vi-content-work.mjs` | 번역 자료 | 0489 번역 회차 | 생성 재현 |
| `0596-open-language.json` | `tools/measure/0596-open-language.mjs` | 22 added vi UI entries (53 keys) | 12/30 open languages | exact reversal |
| `0597-business-name.json` | `tools/measure/0597-business-name.mjs` | exact [current, before, count] blocks for the business-name-only legal text and its copy exception | K-042 | exact reversal |
| `0598-push-on.json` | `tools/measure/0598-push-on.mjs` | exact [current, before, count] blocks for the kr push flag, its privacy text and the copy exceptions | K-043 | exact reversal |
| `0599-ko-gate.json` | `tools/measure/0599-ko-gate.mjs` | exact [current, before, count] blocks for the plays opened in every language | ko-gated plan batches A, B, C, E, F0 | exact reversal |
| `0600-legal-translation.json` | `tools/measure/0600-legal-translation.mjs` | exact [current, before, count] blocks for the translated vi legal text, its cache version and register, and the legal page language | Kenny 12/31 approved translations | exact reversal |
| `0601-vn-screens.json` | `tools/measure/0601-vn-screens.mjs` | exact [current, before, count] blocks for the vn feature flags turned on | Kenny 2027-01-01 VN screens | exact reversal |
| `0602-vi-join-lines.json` | `tools/measure/0602-vi-join-lines.mjs` | exact [current, before, count] lines for the two vi join lines | 2027-01-01 verify: vi omitted that input goes to the server | exact reversal |
| `0603-help-lines.json` | `tools/measure/0603-help-lines.mjs` | exact [current, before, count] helpline lines | Kenny 2027-01-01 country of each number | exact reversal |
| `0604-ko-age-name.json` | `tools/measure/0604-ko-age-name.mjs` | exact [current, before, count] lines for the two Korean age lines and the name-only save in savedPeople.js | Kenny 2027-01-02 error check | exact reversal |
| `0605-play-test.json` | `tools/measure/0605-play-test.mjs` | exact [current, before, count] lines for the play-test fixes | play-test rows A8.1, A8.2, A8.5, A13 | exact reversal |
| `0490-vi-v2-lock.json` | `tools/measure/0490-vi-v2.test.mjs` | Korean source and Vietnamese v2 pack hashes and counts | 0490 Vietnamese v2 pack | Preserve the reviewed content bytes |
| `0451-w10-source-lock.json` | `tools/measure/0451-w10-copy.test.mjs` | UI 설명 추가 역변환·행동 원본 해시 | 시작 해시와 검토된 변경 조각 | 계산·시드·전송·환영 동작 불변 |
| `0451-w10-before.json` | `tools/measure/0451-w10-copy.test.mjs` | W10 직전 i18n·버전 | 시작 파일 복사 | 범위 밖·버전 보존 |
| `0451-w10-copy.json` | `tools/measure/0451-w10-copy.test.mjs` | 환영/P1-3 독립 전후표 | R8·R12와 현 파일 대조 | 확정본·변조 검출 |
| `0451-w10-baseline-reductions.json` | `tools/measure/0451-w10-copy.test.mjs` | 기준선 감소 사슬 | 이전 허용과 현 검출 대조 | 허용 증가 0 |
| `0451-w8-before.json` | `tools/measure/0451-w8-copy.test.mjs` | W8 직전 6파일·버전 | 시작 파일 복사 | 범위 밖·배열·버전 보존 |
| `0451-w8-copy.json` | `tools/measure/0451-w8-copy.test.mjs` | P0-1/R9 독립 전후표 | 제안 원문과 현 파일 대조 | 확정본·생성·변조 검출 |
| `0451-w8-baseline-reductions.json` | `tools/measure/0451-w8-copy.test.mjs` | 기준선 감소 사슬 | 이전 허용과 현 검출 대조 | 허용 증가 0 |
| `0451-w6-before.json` | `tools/measure/0451-w6-copy.test.mjs` | R8 반영 전 한국어 전체 사전과 팩 버전 | W6 시작 상태 파일 복사 | W6 범위 밖·버전 불변 |
| `0451-w6-copy.json` | `tools/measure/0451-w6-copy.test.mjs` | R8 선택 묶음 독립 전후표 | R8 ②와 이전 파일을 대조 | W6 원본·생성·변조 거부 |
| `0451-w6-baseline-reductions.json` | `tools/measure/0451-w6-copy.test.mjs` | W6 기준선 감소 사슬 | 이전 위반과 현재 검출 대조 | W2/W4 기준선 수 보존 |
| `0451-w4-before.json` | `tools/measure/0451-w4-copy.test.mjs` | W4 정정 전 제품 JSON과 버전 대조 자료 | 병행 작업 산출(생성 경위 미확인) | `0451-w4-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-w4-copy.json` | `tools/measure/0451-w4-copy.test.mjs` | W4 독립 문구 전후표와 주소/JSON Pointer. w4-copy가 함께 읽는다 | 병행 작업 산출(생성 경위 미확인) | `0451-w4-copy.test.mjs` — W5는 등재만 확인, 해당 문구 시험 미실행 |
| `0451-copy-plain-gate.json` | `tools/measure/0451-copy-plain-gate.test.mjs` | 합성 한국어 2파일과 기준선. 정상/기준선 초과/기준선 안 strict 위반/손상 입력을 실제 검사기 사본과 실제 게이트 블록으로 비교한다. 제품 문구나 실제 기준선의 사본이 아니다 | **손** | G1~G4 — 종료 코드 0/1/2와 PASS/FAIL, 검사기 부재 FAIL |
| ⚠️`0301-plain-words-pin.json` | `tools/measure/0301-plain-words.mjs`(`PIN`) | ★**톱니의 핀** — 금지어가 든 v2 팩 문장 수 하나(+ 오늘 면 몫). ⛔**면제 목록이 아니다** — 「이 셀은 봐준다」가 없고 **줄어드는 수 하나**뿐이다(늘면 빨강 · 줄면 내리라고 말한다) | **생성**(`--pin`) | `0301-plain-words`(qa 게이트 `plain words` 채널) |
| ⚠️`0305-plain-words-v1-pin.json` | `tools/measure/0301-plain-words.mjs`(`V1_PIN`) | ★**v1 팩 톱니의 핀** — 금지어가 든 `content/ko/*.json` 문장 수 하나(`0305 §2` 1 · `0303 §1-ⓓ`). ⛔**이 축은 글자를 안 고친다** — v1 라우트를 v2 로 바꾸는 회차에 고치고, 그때까지는 **늘지만 않게** 한다 · ⛔면제 목록 0 | **생성**(`--v1 --pin`) | `0301-plain-words --v1`(qa 게이트 `plain words v1` 채널) |
| ⚠️`0297-today-glyphs-before.json` | `tools/measure/0297-today-glyphs.mjs`(`BASELINE`) | ★**옷 입히기 전** 오늘 면 화면 글자 — 도구 넷 × 걸음마다 **보이는 글자**를 모아 이은 sha256. 「옷만 입혔다」를 값으로 말하는 **대조군**이다 · ⛔`_workspace/` 가 아니라 여기 둔다(거긴 **지우는 손**이 지나간다) | **생성**(`--save` · 브라우저가 걸어서 뜬다) | `0297-today-glyphs`(인자 없이 돌리면 전후를 댄다) |
| `0356-node-test-timeout.fixture.txt` | `tools/qa-tests-verdict.test.mjs`(T11 · T15) | ★**실제 `node --test` 원문**(Node 24 · spec 리포터 · 비TTY) — 시험 단위 `timeout` 이 요약에서 `cancelled` 로 세이고 ✖ 목록엔 찍히는 꼴(fail 2 · cancelled 1 → 이름 3). 0356 T3 qa(`_workspace/0356/T3/qa/`)가 떠 왔다 | **손**(실행 원문 바이트 그대로 · 정규화 없음 — ms 값·`file:///C:/tmp/t3qa` 경로가 남아 있다) | T11 — 기대 = fail + cancelled · INVALID 아님 · T15 — 이름이 상세 텍스트에 실린다 |
| `0356-node-test-hook-cancel.fixture.txt` | `tools/qa-tests-verdict.test.mjs`(T12) | 실제 원문 — 부모(before 훅) 실패로 취소된 시험이 `(ms)` 없이 찍히는 꼴 · suite 훅 실패는 요약 어느 칸에도 안 세인다 | **손**(실행 원문) | T12 — 이름 3/3 · 의도된 INVALID(「안 보는 것」 문장) |
| `0356-node-test-loop-dup.fixture.txt` | `tools/qa-tests-verdict.test.mjs`(T13) | 실제 원문 — 같은 줄·같은 이름으로 반복 생성된 실패 셋 | **손**(실행 원문) | T13 — 접지 않고 ×3 · 집계 3 |
| `0356-node-test-subtest.fixture.txt` | `tools/qa-tests-verdict.test.mjs`(T14) | 실제 원문 — 하위 시험(t.test) 섞인 판 · 잎은 열 0 에 찍히고 요약 fail 은 부모까지 센다 | **손**(실행 원문) | T14 — 의도된 INVALID(「안 보는 것」 문장) |
| `0372-workspace-prune-tree.json` | `tools/measure/0372-workspace-prune.test.mjs`(`SPEC`) — 자는 `tools/workspace-prune.mjs` | ★**픽스처 나무 명세** — 판정서 상태 · 추적 파일(인용 문서 · 이름 부르는 코드) · `_workspace`/`tmp` 파일과 크기(`BIG` = 10 MB 경계) · 기대(지울 것 · keep 경로). 바이너리 추적 파일(NUL)의 인용 · 정션 둘 · 폴더 없는 닫힌 판정(`9027`) · 인용 0 폴더의 코드 호출 10 MB 를 든다. 시험이 저장소 **밖**에 git 저장소로 세운다. 번호 `9xxx` = 실저장소에 없는 회차(이 파일이 실폴더를 「인용」하지 않게) | **손** | `0372-workspace-prune.test` W0~W5 · W10 · W11 · W13(수락 뮤턴트 셋 = W1 · W2 · W3) |
| `0246-probe.fixture.txt` | `tools/measure/0246-first-bucket.mjs`(`PROBE_FIXTURE`) | `hits()` grep 의 **알려진 양성 한 줄**. ⛔제품 생존이 아니라 **자가 볼 수 있는가**를 잰다 | **손** | `0246-first-bucket.test.mjs` `B4` — 파일·양성 줄이 사라지면 운다(뮤테이션으로 쟀다 · `0267` 2-① 재확인) |
| `0248-judgepair-caller.fixture.txt` | `tools/measure/0248-self-is-a.mjs`(`FIXTURE`) | `judgePair` **호출을 세는 자**가 실제로 무는지 보이는 합성 표본(제품 코드 아님 · 주석 한 줄은 **음성**) | **손** | `0248-self-is-a.test.mjs` — 아래 「잠금 확인」 참조 |
| ⚠️`0253-chapter09-before.md` | `tools/measure/0253-chapter-pin.mjs`(`fixture`) | 09장 **개정 전 스냅샷** — 장이 움직였는지 대는 기준값 | **손**(장에서 떠 온 사본) | `0253-chapter-pin` 의 핀 — 아래 「잠금 확인」 참조 |
| ⚠️`0286-chapter09-before.md` | `tools/measure/0286-chapter-pin.mjs`(`fixture`) | ★**팩이 서 있는 09장**(`0286` 개정 **직전** · 걸음 키 **229**) — `{signal}`·`{interp}` 가 94 → 84 로 접히자 그 식구의 **가운데 열 칸이 빠져** 뒤 이름이 당겨졌다(**뜻이 바뀐 키 96** · 고아 **10**). 팩은 아직 옛 주소이므로 **화면 키 잠금의 짝은 이 판본**이다 | **손**(장에서 떠 온 사본 · `2efde08`) | `0286-chapter-pin.verify()` + 화면 키 지도 잠금 다섯(`v2StepKeys`·`v2TodaySteps`·`v2CoupleKeys`·`v2CuriousSteps`·`v2BoardLenses`) |
| ⚠️`0332-chapter09-before.md` | `tools/measure/0332-chapter-pin.mjs`(`fixture`) | ★**팩이 지금(`0332` 개정 **직전**) 서 있는 09장**(걸음 키 **221**) — `0332` 가 궁합 ②③④ 의 `{signal}` 15 칸을 내리자 `step.signal-interp` 식구가 또 당겨졌다 | **손**(장에서 떠 온 사본 · 도착 커밋 `aa4f390` 의 부모) | `0332-chapter-pin.verify()` + `0253-pack-seat.mjs` `DISK_PINS`·`translateKeyAmendAddr()` |
| ⚠️`0332-step-before.json` | `tools/measure/0332-chapter-pin.mjs`(`STEP_BEFORE_0332`) | ★**글자 값 사본** — `--write` 가 디스크를 덮기 **직전**의 `content/ko/_v2/step.json` 바이트 그대로(재료표는 구조만 들고 문장은 안 든다 · `retiredRows()` 가 이번 회차에 내려가는 갈래의 **실제 문장**을 여기서 집는다) | **손**(디스크에서 떠 온 사본) | `0332-chapter-pin.verify()`(sha256) + `web/v2CoupleInterpMigration.test.js` L0~L1 |
| ⚠️`0288-retired-at-retirement.json` | `tools/measure/0253-seat.test.mjs`(`Z8`) | ★**보존 파일 30 줄의 「내려가기 직전」 팩 글자** — `0253`(`9d8e4f3` = `ff4be98^` · 옛키) 5 · `0288`(`4da9652` = `361efe4^` · 디스크키) 10 · `0332`(`aa4f390` = `0d368f6^` · 디스크키) 15. 보존 파일과 생성기(`retiredRows`)가 이 값과 **바이트 같아야** 한다(`0332 §3` B3 qa M2c — 앞 판은 보존 글자를 **아무도 안 물었다**) | **손**(`git show <rev>:content/ko/_v2/step.json` 에서 뜬 사본 · 뜬 스크립트 `_workspace/0332/b3-fix/freeze-retired.mjs`) | `0253-seat.test` `Z8`(sha256 · git 이 있으면 커밋 블롭과 대조 · 생성기·디스크 보존 파일 30/30) |
| `0212-cell-map-discovery.json` | `tools/measure/0218-discovery-axes.mjs`(`CELLS_FIXTURE`) | ★**`0336 §3 B4`(결정 7 (A))** — `_workspace/0212/cell-map.json`(1,276,477 B · sha256 `7f80a6f5…ec08f` · gitignore) 3,684 행 중 `rule === 'a-discovery-why-traced'` **69 행**만, 칸은 `cellId`·`shape`·`rule` 셋(자가 읽는 칸은 `shape` 하나). 사본 sha256 `d7d07c8198fb281c497cec27b7cfe40d2c9e14debc90b6579ec708b89226aed1` · 8,898 B | **생성**(행 거르기 · 뜬 스크립트 출력 `_workspace/0336/b4/extract.txt`) | `0218-axes.test` D3·D4·D6 — 깨끗한 사본에서 입력 없음으로 빨갰던 셋 |
| `0216-migrate-run.md` | `tools/measure/0228-tarot-material.mjs`(`TBD_SOURCE`) | ★**`0336 §3 B4`(결정 7 (A))** — `0216` 회차 산출 `_workspace/0216/migrate-run.md` 의 **바이트 그대로 사본**(닫힌 회차라 원본이 다시 안 바뀐다). sha256 `69ec5e8c594f555e3d6e2feb0657df2e39b425e06d62b9359522e8ec9e459e9f` · `TBD-ⓑ` 줄 3 을 `tbdCells()` 가 읽는다 | **손**(바이트 사본) | `0228-material.test` M7·M8 |
| `0234-qa-arrival.txt` | `tools/measure/0234-denominator.test.mjs`(`QA`) | ★**`0336 §3 B4`(결정 7 (A))** — `0234` 회차 qa-gate 출력 `_workspace/0234/qa-arrival.txt` 의 **바이트 그대로 사본**(옛 자·새 자가 읽는 **고정된 원자료**다 — 지금 qa 출력으로 바꾸면 대조군이 움직인다). sha256 `fabdd39020c4ddaf0f1ee674364e6375a01ca1afcb32947f1f8f81f3332b0b65` | **손**(바이트 사본) | `0234-denominator.test` D5·D6·D7 · D9(전에는 파일이 없으면 **조용히 통과** — 지금은 없으면 운다) |

⚠️★**`0253-chapter09-before.md` 는 `.md` 지만 고정 입력이다.**
`0265` 2 의 실측이 이 한 줄 때문에 틀렸다 — 「`.md` 는 문서」로 걸러서 **고정 입력 하나를 통째로 못 봤다.**
⇒ ★**확장자는 역할의 증거가 아니다.** 이 그릇 안에 있으면 고정 입력이고, 이 표에 행이 있어야 한다.

## 세는 자 — `tools/check-inventory.test.mjs`

| | 무엇을 센다 | 어기면 |
|---|---|---|
| **ⓐ 안** | `fixtures/` 안의 모든 파일(⛔`README.md` 제외)이 **위 표에 행이 있다** | 운다 — 등재 안 된 고정 입력 |
| **ⓑ 밖** | `tools/measure/` 안에 **`.mjs`·`.js`·`README.md` 가 아닌 파일 = 0** | 운다 — 그릇 밖에 놓인 고정 입력 |

★**ⓑ 의 범위는 `tools/measure/`(재귀 · `fixtures/` 제외) 한 줄이다**(상수 ③ — 범위를 적는다).
⛔`tools/deploy.sh`·`tools/smoke.sh` 는 `tools/` 직하라 **범위 밖**이다(스크립트이고 고정 입력이 아니다).
⛔`tests/fixtures/external/`·`derived/` 는 **다른 그릇**이다 — 자기 `README.md` 로 따로 등재한다(이 자는 안 본다).

⚠️★**ⓑ 의 제외는 딱 하나 — `README.md`(이 파일과 `tools/measure/README.md`, 합 2개).** 목록으로 적고 세어 둔다.
늘리려면 **여기에 적고 나서** 늘린다.

### ★이 셋이 **우는 것을 봤다**(`0267` 2-③ · 2026-09-21)

⛔**초록은 잠금이 아니다** — 세우자마자 **나쁜 나무**에 대 보고 빨간 것을 확인했다.

| 뮤테이션 | 결과 |
|---|---|
| `fixtures/` 에 README 행 없는 파일 하나 | **ⓐ 빨강** — 「등재 없는 고정 입력: `ZZ-unregistered.fixture.txt`」 |
| `tools/measure/` 직하에 `.txt` 하나 | **ⓑ 빨강** — 「그릇 밖의 고정 입력 … `measure/ZZ-stray.txt`」 |
| 하위에 `README.md` 하나 더 | **제외 수 빨강** — 「면제된 README 가 3」 |

**다시 재는 법** — 저장소 **밖**(스크래치)에 `measure/` · `measure/fixtures/` 를 흉내 낸 나무를 만들고
위 셋을 심은 뒤, `walk(…, base)` 의 **셋째 인자**에 그 나무 뿌리를 넘긴다
(그 인자가 있는 이유가 이것이다 — ⛔단언을 베껴 다시 쓰면 **같은 코드로 같은 답**이라 0 을 잠근다).
⛔**저장소 안에 심지 말 것**(이 회차 금지: 지우기 0 — 심으면 치울 수 없다).
⛔**환경변수 우회로는 남기지 않았다** — 게이트 안에 살아 있는 우회로는 「자를 넓혀 초록」의 자리가 된다.

## ⚠️이 등재가 **못 보는 것**

1. ★**행이 참인지는 안 본다** — 「주인 자」 칸이 틀린 자를 가리켜도 ⓐ는 초록이다. 세는 것은 **행의 유무**다.
2. ★**잠금 확인** — `0246` 행의 잠금만 뮤테이션으로 재 봤다(`0267` 2-①: 옛 경로로 되돌리자 `B4` 가 울었다).
   나머지 둘의 「지키는 잠금」 칸은 **자의 이름을 옮겨 적은 것**이고 **울리는 것을 본 적은 없다** —
   ⛔「안 울면 그건 잠금이 아니다」(CLAUDE.md 규율)에 따라 **미확인으로 남긴다.**
3. **`fixtures/` 밖·`tools/measure/` 밖**의 고정 입력은 원리적으로 안 본다(위 범위 한 줄).

## W12 R8 P2-1·P2-2

| 파일 | 범위 | 검증 | 출처 | 관련 시험 |
|---|---|---|---|---|
| `0451-w12-before.json` | W12 R8 P2-1·P2-2 | 승인 전후 사슬·문구·360px 화면·행동 보존 | 손·시작 상태 대조 | `0451-w12-copy.test.mjs` / `0451-w12-render.test.mjs` |
| `0451-r8-steps.md` | W12 R8 확정 문구(P2-1·P2-2) | `_workspace/`(무시 경로)의 R8 확정문 사본 — CI 에서도 읽히게 | 손으로 고친 정본 아님 · 문구 변경은 승인 사슬로 | `0451-w12-copy.test.mjs` |
| `0451-w12-copy.json` | W12 R8 P2-1·P2-2 | 승인 전후 사슬·문구·360px 화면·행동 보존 | 손·시작 상태 대조 | `0451-w12-copy.test.mjs` / `0451-w12-render.test.mjs` |
| `0451-w12-source-lock.json` | W12 R8 P2-1·P2-2 | 승인 전후 사슬·문구·360px 화면·행동 보존 | 손·시작 상태 대조 | `0451-w12-copy.test.mjs` / `0451-w12-render.test.mjs` |
| `0451-w12-baseline-reductions.json` | W12 R8 P2-1·P2-2 | 승인 전후 사슬·문구·360px 화면·행동 보존 | 손·시작 상태 대조 | `0451-w12-copy.test.mjs` / `0451-w12-render.test.mjs` |

## W13 R13 표시 수정

| 파일 | 범위 | 검증 | 출처 | 관련 시험 |
|---|---|---|---|---|
| `0451-w13-before.json` | W13 공통 안내·저장 상태·마무리·빈 카드 | 전후 사슬·360px·행동 불변 | R13·시작 상태 | `0451-w13-copy.test.mjs` / `0451-w13-render.test.mjs` |
| `0451-w13-copy.json` | W13 공통 안내·저장 상태·마무리·빈 카드 | 전후 사슬·360px·행동 불변 | R13·시작 상태 | `0451-w13-copy.test.mjs` / `0451-w13-render.test.mjs` |
| `0451-w13-source-lock.json` | W13 공통 안내·저장 상태·마무리·빈 카드 | 전후 사슬·360px·행동 불변 | R13·시작 상태 | `0451-w13-copy.test.mjs` / `0451-w13-render.test.mjs` |
| `0451-w13-baseline-reductions.json` | W13 공통 안내·저장 상태·마무리·빈 카드 | 전후 사슬·360px·행동 불변 | R13·시작 상태 | `0451-w13-copy.test.mjs` / `0451-w13-render.test.mjs` |

## W14 R14 지적·v2 리포트 설명

| 파일 | 범위 | 검증 | 출처 | 관련 시험 |
|---|---|---|---|---|
| `0451-w14-before.json` | W14 저장·재열람·비교 조건 안내와 리포트 층 설명 | 전후 사슬·strict·소스 잠금 | R14·R8 P2-3·시작 상태 | `0451-w14-copy.test.mjs` |
| `0451-w14-copy.json` | W14 저장·재열람·비교 조건 안내와 리포트 층 설명 | 전후 사슬·strict·소스 잠금 | R14·R8 P2-3·시작 상태 | `0451-w14-copy.test.mjs` |
| `0451-w14-source-lock.json` | W14 저장·재열람·비교 조건 안내와 리포트 층 설명 | 전후 사슬·strict·소스 잠금 | R14·R8 P2-3·시작 상태 | `0451-w14-copy.test.mjs` |
| `0451-w14-baseline-reductions.json` | W14 저장·재열람·비교 조건 안내와 리포트 층 설명 | 전후 사슬·strict·소스 잠금 | R14·R8 P2-3·시작 상태 | `0451-w14-copy.test.mjs` |
| `0456-copy21.json` | 21번 — 화면 문구 13키 쉬운 설명체 전후(key·before·after) | 전후 사슬·키 13 고정 | Kenny 12/08 실화면 검토(K-040) | `0456-copy21-copy.test.mjs` |
| `0462-copy11.json` | 11번 첫 조각 — 상대 운세·사람 상세 문구 65칸 전후(file·key·before·after) + 버전 16→17 + 겹침 목록(빈 배열) | 전후 사슬·행 65 고정 | 0453 판정서 §4(감독 확정 문구) | `0462-copy11-copy.test.mjs` |
| `0463-copy112.json` | 11-2 — 이름 없는 상대 문장 주어: friend.mentWhen 6칸 + i18n 3키(새 키 before=null) 전후(file·key·before·after) + 버전 17→18 + 겹침 목록(빈 배열) | 전후 사슬·행 9 고정 | 11-2 판정서(Codex 12/11 0801) | `0463-copy112-copy.test.mjs` |
| `0464-copy113b.json` | 11-3b — 문구 51칸 전후(file·key·before·after; 컴프 앵커 2키 save.rowHint·signal.dateTemp.title 은 보류) + 팩 버전 4(daily-people 4→5·delta 1→2·discovery 7→8·scenario 18→19) + 겹침 목록(빈 배열) | 전후 사슬·행 51 고정 | 11-3b 판정서(261211_1328_judge113b) | `0464-copy113b-copy.test.mjs` |
| `0467-copy113de.json` | 11-3d/e — 문구 36행 전후(file·key·before·after; saju 13·numerology 2·relation-axes 8·chemistry 12·i18n share.placeholder 1) + 팩 버전 4(saju 4→5·numerology 6→7·relation-axes 5→6·chemistry 5→6) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 36 고정 | 11-3d/e 판정서(261211_1922_judge113de) | `0467-copy113de-copy.test.mjs` |
| `0468-copy113f.json` | 11-3f 첫 조각 — report.json 38칸 전후(file·key·before·after; 본문 14·weekAction 24) + 팩 버전 1(report 9→10) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 38 고정 | 11-3f 판정서(261211_2113_judge113f) | `0468-copy113f-copy.test.mjs` |
| `0469-copy113f2.json` | 11-3f 나머지 — report.json 121칸 전후(file·key·before·after; summary 9·strengths 10·frictions 11·advice 11·hero 49·breakdown 30·samhap[0] 1) + 팩 버전 1(report 10→11) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 121 고정 | 11-3f 나머지 판정서(261212_0058_judge113f2) | `0469-copy113f2-copy.test.mjs` |
| `0470-copy113g.json` | 11-3g — report.json 136칸 전후(file·key·before·after; reasons 62·hourHabit 74) + 팩 버전 1(report 11→12) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 136 고정 | 11-3g 판정서(261212_0115_judge113g) | `0470-copy113g-copy.test.mjs` |
| `0471-copy113h.json` | 11-3h — report.json 218칸 전후(file·key·before·after; phases 159·numPair 59) + 팩 버전 1(report 12→13) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 218 고정 | 11-3h 판정서(261212_0242_judge113h) | `0471-copy113h-copy.test.mjs` |
| `0472-copy113i.json` | 11-3i — report.json 148칸 전후(file·key·before·after; dialog 89·dialogWhen 59) + 팩 버전 1(report 13→14) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 148 고정 | 11-3i 판정서(261212_0259_judge113i) | `0472-copy113i-copy.test.mjs` |
| `0473-copy113j.json` | 11-3j — report.json 111칸 전후(file·key·before·after; forecast 71·lens 34·추가 잔여 6) + 팩 버전 1(report 14→15) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 111 고정 | 11-3j 판정서(261212_0311_judge113j) | `0473-copy113j-copy.test.mjs` |
| `0474-copy113k.json` | 11-3k — report.json 1칸 전후(file·key·before·after; numPair.resonance.intro[0]) + 팩 버전 1(report 15→16) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(0468 의 같은 칸 1건) | 전후 사슬·행 1 고정 | 11-3k 요청(총괄 지시) | `0474-copy113k-copy.test.mjs` |
| `0477-copy113l.json` | 11-3l — chemistry.json 144칸 전후(file·key·before·after) + 팩 버전 1(chemistry 6→7) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 144 고정 | 11-3l 판정서(261212_1747_judge-chemistry) | `0477-copy113l-copy.test.mjs` |
| `0478-copy113m.json` | 11-3m — 98칸 전후(file·key·before·after) + 팩 버전 3(daily-people 5→6 · scenario 19→20 · delta 2→3) + 대상 밖 값 보존 지문 + 겹침 5(0462) + strict 제외 5칸(사유 규칙) | 0478 층의 정본(되돌리기·현재 값 대조) | 판정서(261212_1747_judge-daily) | `0478-copy113m-copy.test.mjs` |
| `0479-copy113n.json` | 11-3n — chemistry.json 23칸 전후(file·key·before·after) + 팩 버전 1(chemistry 7→8) + 대상 밖 값 보존 지문 + 겹침 5(0467) | 0479 층의 정본(되돌리기·현재 값 대조) | 판정서(261212_2117_judge-chem30) | `0479-copy113n-copy.test.mjs` |
| `0480-copy113o.json` | 11-3o — report.r_input.1 전후 1행 + i18n 새 묶음(ko·vi) + 대상 밖 값 보존 지문 | 0480 층의 정본(되돌리기·현재 값 대조) | 판정서(261212_1747_judge-daily) | `0480-copy113o-copy.test.mjs` |
| `0481-meetupname.json` | 「모임 궁합」 이름 바꾸기 — 176칸 전후(file·path·before·after) + 팩 버전 7 + 대상 밖 값 보존 지문 | 0481 층의 정본(되돌리기·현재 값 대조) | Kenny 확정 이름 | `0481-meetupname-copy.test.mjs` |
| `0482-intro.json` | 첫 소개 3장이 더한 i18n 묶음 `intro`(ko·vi 13칸씩) 글자 | 0482 층의 정본(되돌리기·현재 값 대조) | 시안 design_1213b (a) | `0482-intro-copy.test.mjs` |
| `0466-copy113c.json` | 11-3c — 문구 7칸 전후(file·key·before·after; timeline 3·tarot 2·ritual 2) + 팩 버전 3(timeline 3→4·tarot 5→6·ritual 1→2) + 대상 밖 값 보존 지문(file·count·sha256) + 겹침 목록(빈 배열) | 전후 사슬·행 7 고정 | 11-3c 판정서(261211_1650_judge113c) | `0466-copy113c-copy.test.mjs` |
| `0487-v2-art-source.json` | `tools/measure/0487-v2-art.mjs` | v2Art 변경 전 소스와 승인 후 해시 | 12/16 구현 시작 파일 보존 + 승인 변경 해시 | `0487-v2-art.test.mjs` |
| `0487-today-result-reverse.json` | `tools/measure/0487-v2-art.mjs` | 오늘 결과 화면(4단계) 변경을 되돌리는 [새,옛] 글 쌍 | 12/17 `v2-today-steps.js` 를 main 과 비교한 diff 조각별 · 그 파일이 또 바뀌면 다시 만든다 | `0487-v2-art.test.mjs` |
| `0493-pair-group-source-reverse.json` | `tools/measure/0487-v2-art.mjs` | 1:1·모임 결과 화면 변경을 되돌리는 파일별 [새,옛] 글 쌍 | 12/17 `app.js`·`boardView.js`·`join.js`·`v2-couple-steps.js` 를 cfe03b6b 대비 -U0 조각으로 · 엄격(첫 조각의 새 글이 없으면 통과 · 있으면 모든 조각이 정확히 한 번) |
| `0492-work-school-source-reverse.json` | `tools/measure/0487-v2-art.mjs` | 회사·학교 결과 화면 변경을 되돌리는 파일별 [새,옛] 글 쌍 | 12/17 `app.js`·`v2-today-steps.js`·`work-entry.js` 를 e8f18ef7 과 비교한 -U0 조각별 · 그 파일이 또 바뀌면 다시 만든다 | `0487-v2-art.test.mjs` · `0451-w14-copy.test.mjs` |
| `0495-entry-screens-copy.json` | `0495-entry-screens-copy.mjs` | 05/06/07 ko·vi 신규 문구 각 17개 | design_1215 승인 시안, vi 초안 | `0495-entry-screens-copy.test.mjs` |
| `0495-entry-screens-wiring.json` | `0495-entry-screens-copy.mjs` | 기존 화면 세 모듈과 flags·kr/vn config의 [새,옛] 배선 쌍 | 작업 시작 사본과 현재 파일의 차이, LF | `0495-entry-screens-copy.test.mjs` |
| `0495-entry-screens-source.json` | `0495-entry-screens-copy.test.mjs` | 작업 시작 화면 세 모듈과 플래그 추가 전 flags·kr/vn config의 SHA-256 | 시작 사본, 기존 digest 교체 없음 | `0495-entry-screens-copy.test.mjs` |
| `0496-date-paging-copy.json` | `0496-date-paging-copy.mjs` | Job 5 ko/vi 신규 문구 각 12개 | 승인 안내 문구, vi 초안 | `0496-date-paging-copy.test.mjs` |
| `0496-date-paging-wiring.json` | `0496-date-paging-copy.mjs` | 오늘 화면과 앱, 플래그 및 국가 설정의 새 소스와 옛 소스 쌍 | 12/17 작업 시작 파일에서 정확히 치환한 조각 | `0496-date-paging-copy.test.mjs` |
| `0496-date-paging-source.json` | `0496-date-paging-copy.test.mjs` | 변경 전 다섯 파일 SHA-256 | 기존 0495 및 이전 digest 보존, 새 역변환 층 | `0496-date-paging-copy.test.mjs` |
| `0497-entry-fixes-copy.json` | `0497-entry-fixes.mjs` | 오늘 진입 머리와 카드 설명의 ko·vi 신규 키 | design_1215 승인 시안, vi 초안 | `0497-entry-fixes.test.mjs` |
| `0497-entry-fixes-wiring.json` | `0497-entry-fixes.mjs` | 오늘 면과 보드의 추가 배선 [새,옛] 쌍 | 커밋 aabaddde 와의 차이, LF | `0497-entry-fixes.test.mjs` |
| `0497-entry-fixes-source.json` | `0497-entry-fixes.test.mjs` | 위 두 모듈의 수정 전 SHA-256 | 커밋 c96b1110, 기존 digest 교체 없음 | `0497-entry-fixes.test.mjs` |
| `0504-vi-night.json` | `0504-vi-night.mjs` | 12/18 밤 변경 파일의 수정 전 바이트와 수정 후 SHA-256 | 커밋 86915129 와의 차이, LF | `0504-vi-night.test.mjs` |
| `0505-vi-chip-caption.json` | `0505-vi-chip-caption.mjs` | 좌석 이름·사람 띠 캡션의 전후 해시·역치환 조각 | 기존 0505 등록 자료 | `0505-vi-chip-caption.test.mjs` |
| `0506-vi-report-display.json` | `0506-vi-report-display.mjs` | 작업 33–37 전후 해시·역치환 조각·JSON 칸과 한국어/엔진 보존 해시 | 작업 시작 로컬 사본, Git 사용 없음, LF | `0506-vi-report-display.test.mjs` |
| `0510-ko-nameless-more.json` | `0510-ko-nameless-more.mjs` | 작업 55·58 app.js 전후 해시·역치환 조각 3 | HEAD f0986a04 와의 차이, LF | `0510-ko-nameless-more.test.mjs` |
| `0511-vi-nameless.json` | `0511-vi-nameless.mjs` | Job 60: app.js hashes before/after, 4 reverse hunks | diff against HEAD f67a5e21, LF | `0511-vi-nameless.test.mjs` |
| `0512-date-prefill.json` | `0512-date-prefill.mjs` | Job 65b: app.js hashes before/after, 1 reverse hunk | diff against HEAD 843c1c13, LF | `0512-date-prefill.test.mjs` |
| `0513-resume-fields.json` | `0513-resume-fields.mjs` | Job 72: app.js hashes before/after, 1 reverse hunk | diff against HEAD 371c2cd4, LF | `0513-resume-fields.test.mjs` |
| `0514-vi-axis-label.json` | `0514-vi-axis-label.mjs` | Job 80: base.css hashes before/after, 1 reverse hunk | diff against HEAD 2fda0218, LF | `0514-vi-axis-label.test.mjs` |
| `0515-vi-share-placeholder.json` | `0515-vi-share-placeholder.mjs` | Job 108: i18n/vi.json hashes before/after, 1 reverse hunk | diff against HEAD d90f9d8f, LF | `0515-vi-share-placeholder.test.mjs` |
| `0516-vi-report-placeholder.json` | `0516-vi-report-placeholder.mjs` | Job 109: i18n/vi.json hashes before/after, 1 reverse hunk | diff against HEAD e7ef0754, LF | `0516-vi-report-placeholder.test.mjs` |
| `0517-history-replay-wrap.json` | `0517-history-replay-wrap.mjs` | Job 113: history-detail.js hashes before/after, 1 reverse hunk | diff against HEAD 76f7edac, LF | `0517-history-replay-wrap.test.mjs` |
| `0518-history-pair-wrap.json` | `0518-history-pair-wrap.mjs` | Job 114: history-detail.js hashes before/after, 1 reverse hunk | diff against HEAD 850aec66, LF | `0518-history-pair-wrap.test.mjs` |
| `0519-ko-delete-all-copy.json` | `0519-ko-delete-all-copy.mjs` | Job 116: i18n/ko.json hashes before/after, 1 reverse hunk | diff against HEAD dde245ea, LF | `0519-ko-delete-all-copy.test.mjs` |
| `0520-history-replay-arrow.json` | `0520-history-replay-arrow.mjs` | Job 117: history-detail.js hashes before/after, 1 reverse hunk | diff against HEAD 9895d42c, LF | `0520-history-replay-arrow.test.mjs` |
| `0521-ko-empty-rank-copy.json` | `0521-ko-empty-rank-copy.mjs` | Job 127: i18n/ko.json hashes before/after, 3 reverse hunks | diff against HEAD e472d257, LF | `0521-ko-empty-rank-copy.test.mjs` |
| `0522-vi-empty-rank-copy.json` | `0522-vi-empty-rank-copy.mjs` | Job 128: i18n/vi.json hashes before/after, 1 reverse hunk | diff against HEAD 80225eba, LF | `0522-vi-empty-rank-copy.test.mjs` |
| `0523-ko-meetups-empty.json` | `0523-ko-meetups-empty.mjs` | Job 129: i18n/ko.json hashes before/after, 1 reverse hunk | diff against HEAD 4d4b5d75, LF | `0523-ko-meetups-empty.test.mjs` |
| `0524-ko-export-hint.json` | `0524-ko-export-hint.mjs` | Job 130: i18n/ko.json hashes before/after, 1 reverse hunk | diff against HEAD 76ceada2, LF | `0524-ko-export-hint.test.mjs` |
| `0525-device-notice.json` | `0525-device-notice.mjs` | Job 131: i18n/ko.json and vi.json hashes before/after, 1 reverse hunk each | diff against HEAD 9261cf08, LF | `0525-device-notice.test.mjs` |
| `0526-three-notices.json` | `0526-three-notices.mjs` | Job 132: i18n/ko.json and vi.json hashes before/after, 3 + 1 reverse hunks | diff against HEAD da3c4dc2, LF | `0526-three-notices.test.mjs` |
| `0527-seat-room-copy.json` | `0527-seat-room-copy.mjs` | Job 133: i18n/ko.json and vi.json hashes before/after, 1 + 2 reverse hunks | diff against HEAD af202a0d, LF | `0527-seat-room-copy.test.mjs` |
| `0528-vi-hints.json` | `0528-vi-hints.mjs` | Job 134: i18n/vi.json hashes before/after, 3 reverse hunks | diff against HEAD eaf91b90, LF | `0528-vi-hints.test.mjs` |
| `0529-ko-aria.json` | `0529-ko-aria.mjs` | Job 135: i18n/ko.json hashes before/after, 2 reverse hunks | diff against HEAD 6ba0df9e, LF | `0529-ko-aria.test.mjs` |
| `0530-ko-image-saved.json` | `0530-ko-image-saved.mjs` | Job 137: i18n/ko.json hashes before/after, 1 reverse hunk | diff against HEAD c65d9381, LF | `0530-ko-image-saved.test.mjs` |
| `0531-summon-line.json` | `0531-summon-line.mjs` | Job 140: i18n/ko.json and vi.json hashes before/after, 1 + 1 reverse hunks | diff against HEAD 4323cece, LF | `0531-summon-line.test.mjs` |
| `0532-weekday-short.json` | `0532-weekday-short.mjs` | Job 144: web/app.js hashes before/after, 1 reverse hunk | diff against HEAD e8330b1c, LF | `0532-weekday-short.test.mjs` |
| `0533-first-char.json` | `0533-first-char.mjs` | Job 150: web/app.js, home.js, SaveRowCard.js hashes before/after, 6 + 2 + 2 reverse hunks | diff against HEAD 71130907, LF | `0533-first-char.test.mjs` |
| `0537-plain-ui-copy.json` | `0537-plain-ui-copy.mjs` | Job 5 batch 1: i18n/ko.json (7 strings) hashes before/after | diff against HEAD 50107417, LF | `0537-plain-ui-copy.test.mjs` |
| `0538-plain-vi-ui-copy.json` | `0538-plain-vi-ui-copy.mjs` | Job 5 batch 2: i18n/vi.json (3 strings) hashes before/after | prior bytes match the existing 0531 afterSha256; current 200d262f strings, LF | `0538-plain-vi-ui-copy.test.mjs` |
| `0539-today-talk.json` | `0539-today-talk.mjs` | Today chat screen and KR flag-on: before/after hashes and reverse pairs | diff against 54f29454, LF | `0539-today-talk.test.mjs` |
| `0535-corrupt-storage-reads.json` | `0535-corrupt-storage-reads.mjs` | Job 171: web/history.js (1 reverse hunk) hashes before/after | diff against HEAD ec4610d1, LF | `0535-corrupt-storage-reads.test.mjs` |
| `0534-room-create-wrap.json` | `0534-room-create-wrap.mjs` | Job 160: web/screens/room-create.js (2 reverse hunks) and public/assets/base.css (2 reverse hunks) hashes before/after | diff against HEAD fcf8bef3, LF | `0534-room-create-wrap.test.mjs` |
| `0509-ko-nameless.json` | `0509-ko-nameless.mjs` | 작업 54 app.js 전후 해시·역치환 조각 3 | HEAD ec0dd3bf 와의 차이, LF | `0509-ko-nameless.test.mjs` |
| `0508-vi-roster-name.json` | `0508-vi-roster-name.mjs` | 작업 46 base.css 전후 해시·역치환 조각 1 | HEAD a089038f 와의 차이, LF | `0508-vi-roster-name.test.mjs` |
| `0507-vi-partner-sentences.json` | `0507-vi-partner-sentences.mjs` | 작업 38·39 전후 해시·역치환 조각 7·한국어/콘텐츠 보존 해시 | 작업 시작 로컬 사본, Git 사용 없음, LF | `0507-vi-partner-sentences.test.mjs` |

| `0540-friend-group-talk.json` | `0540-friend-group-talk.mjs` | F1/F2/F3 and G1/G2 source hashes and reverse hunks; group flag off in every locale | captured worktree files, LF; older digests preserved | `0540-friend-group-talk.test.mjs` |
| `0541-vietnamese-talk.json` | `0541-vietnamese-talk.mjs` | V1 friend/group locale selection and Vietnamese UI copy, with exact reverse hunks | captured worktree files, LF; older digests preserved | `0541-vietnamese-talk.test.mjs` |
| `0542-group-pair.json` | `0542-group-pair.mjs` | P1/P2 app date, default-off flag, pair screen and Korean copy reversal | captured worktree files before P1/P2, LF; older digests preserved | `0542-group-pair.test.mjs` |
| `0543-day-rotation.json` | `0543-day-rotation.mjs` | lines appended to work focus lists and the school headline block | captured from the scenario pack against 07319604~1 | older digests preserved | `0543-day-rotation.test.mjs` |
| `0544-band-core.json` | `0544-band-core.mjs` | friend report band core lines that named an unproven element/zodiac relation, with exact reverse lines | captured from report.json before eacda1f6, LF; older digests preserved | `0544-band-core.test.mjs` |
| `0546-new-home.json` | `0546-new-home.mjs` | base commit and before/after source hashes for the new home, one-tap age and birth-less today changes | captured worktree files, LF; old bytes come from git | `0546-new-home.test.mjs` |
| `0548-kenny-copy.json` | `0548-kenny-copy.mjs` | before/after source hashes and [current, before] blocks for the 12/23 14:3x copy and legal-name change | diff of worktree files against 18a46344, LF | `0548-kenny-copy.test.mjs` |
| `0549-mock-restore.json` | `0549-mock-restore.mjs` | before/after source hashes and [current, before] blocks for the 12/23 approved-mock restore | diff of worktree files against c161dce7, LF | `0549-mock-restore.test.mjs` |
| `0550-birthless-form.json` | `0550-birthless-form.mjs` | before/after source hashes and [current, before] blocks for the 12/23 birthless result and later birth form | diff of worktree files against a1a21974, LF | `0550-birthless-form.test.mjs` |
| `0551-zodiac-circle.json` | `0551-zodiac-circle.mjs` | before/after source hashes and [current, before] blocks for the 12/23 zodiac result circles | diff of worktree files against 21924837, LF | `0551-zodiac-circle.test.mjs` |
| `0552-merge-1223.json` | `0552-merge-1223.mjs` | before/after source hashes and [current, before] blocks for the 12/23 evening lane merge | diff of merged files (0551 reversed) against 3a23de93, LF | `0552-merge-1223.test.mjs` |
| `0553-late-1223.json` | `0553-late-1223.mjs` | before/after source hashes and [current, before] blocks for the 12/23 commits after the evening merge | diff of HEAD files against fac895a2, LF | `0553-late-1223.test.mjs` |
| `0554-wire-1224.json` | `0554-wire-1224.mjs` | before/after source hashes and [current, before] blocks for the decide/focus chat wiring | diff of the wiring commit, LF | `0554-wire-1224.test.mjs` |
| `0555-lanes-1224.json` | `0555-lanes-1224.mjs` | before/after source hashes and [current, before] blocks for the 12/24 lane commits, plus one loader gap | diff of the lane merges, LF | `0555-lanes-1224.test.mjs` |
| `0556-copy-mocks-1224.json` | `0556-copy-mocks-1224.mjs` | before/after hashes and the [current, before] exception-list block for sentences drawn in approved mocks | diff of `tools/copy-plain.baseline.json`, LF | `0556-copy-mocks-1224.test.mjs` |
| `0557-chat-wire-1224.json` | `0557-chat-wire-1224.mjs` | before/after hashes and exact [current, before] blocks for the five chat wirings and the school drawers | diff of the registered files against the commit before the wiring, LF | `0557-chat-wire-1224.test.mjs` |
| `0559-chart-motion.json` | `0559-chart-motion.mjs` | before/after hashes and exact [current, before] blocks for the chart motion marks and hooks | diff of the registered files against 09cd4618, LF | `0559-chart-motion.test.mjs` |
| `0560-tool-motion.json` | `0560-tool-motion.mjs` | before/after hashes and exact [current, before] blocks for the decide and presentation tool motion | diff of the registered files against c3919562, LF | `0560-tool-motion.test.mjs` |
| `0561-lanes-a-b.json` | `0561-lanes-a-b.mjs` | before/after hashes and exact [current, before] blocks for the lane A and lane B changes | diff of the registered files against 958a47a8, LF | `0561-lanes-a-b.test.mjs` |
| `0562-page1-decide-focus.json` | `0562-page1-decide-focus.mjs` | before/after hashes and exact [current, before] blocks for the page 1 and 1b changes | diff of the registered files against d4841b74, LF | `0562-page1-decide-focus.test.mjs` |
| `0563-lanes-1224b.json` | `0563-lanes-1224b.mjs` | before/after hashes and exact [current, before] blocks for the merged lane A and lane B changes of main 71a3760c | diff of the registered files against 8a2cc00a, LF | `0563-lanes-1224b.test.mjs` |
| `0564-season-sound.json` | `0564-season-sound.mjs` | before/after hashes and exact [current, before] blocks for the season day tools and the sound setting | diff of the registered files against a53efc6b, LF | `0564-season-sound.test.mjs` |
| `0565-tone-yut.json` | `0565-tone-yut.mjs` | before/after hashes and exact [current, before] blocks for the tone picker, school answers, tool sounds and yut day tool | diff of the registered files against b8e7c4af, LF | `0565-tone-yut.test.mjs` |
| `0566-motion-extras.json` | `0566-motion-extras.mjs` | before/after hashes and exact [current, before] blocks for the motion change, to-do tags, today additions, phone lines and P1 day tools | diff of the registered files against ebd980ea, LF | `0566-motion-extras.test.mjs` |
| `0567-result-class.json` | `0567-result-class.mjs` | before/after hashes and exact [current, before] blocks for the today result, company talk and class talk changes | diff of the registered files against 76e07df8, LF | `0567-result-class.test.mjs` |
| `0568-focus-clock.json` | `0568-focus-clock.mjs` | before/after hashes and exact [current, before] blocks for the card word, focus clock, P1 tool and group project changes | diff of the registered files against 740843f0, LF | `0568-focus-clock.test.mjs` |
| `0569-play-almanac.json` | `0569-play-almanac.mjs` | before/after hashes and exact [current, before] blocks for the group play and almanac changes | diff of the registered files against 937e9967, LF | `0569-play-almanac.test.mjs` |
| `0570-release-korean.json` | `0570-release-korean.mjs` | before/after hashes and exact [current, before] blocks for removing the Settings language row (Korean-first release) | diff of the registered files against c2d654bb, LF | `0570-release-korean.test.mjs` |
| `0571-music.json` | `0571-music.mjs` | before/after hashes and exact [current, before] blocks for the background music | diff of the registered files against 010ba1fc, LF | `0571-music.test.mjs` |
| `0572-home-line.json` | `0572-home-line.mjs` | before/after hashes and the exact [current, before] block for the home today line | diff of web/app.js against 393b9787, LF | `0572-home-line.test.mjs` |
| `0573-seat-faces.json` | `0573-seat-faces.mjs` | before/after hashes and the exact [current, before] blocks for the group play characters | diff of web/play against 59866a49, LF | `0573-seat-faces.test.mjs` |
| `0574-sound-pieces.json` | `0574-sound-pieces.mjs` | before/after hashes and the exact [current, before] blocks for the sound calls | diff of web against a276892c, LF | `0574-sound-pieces.test.mjs` |
| `0575-push-client.json` | `0575-push-client.mjs` | before/after hashes and the exact [current, before] blocks for the push client | diff of the registered files against f86ac6cc, LF | `0575-push-client.test.mjs` |
| `0582-silent-judged.json` | `0582-silent-judged.mjs` | the exact [current, before] blocks for the judged list case in the silent-read test | diff of tools/silent-read.test.mjs against 1b144dc5, LF | `0582-silent-judged.test.mjs` |
| `0583-ci-static.json` | `0583-ci-static.mjs` | the exact [current, before] blocks for the CI static checks (share sentence parser moved to web/share.js, two move promise assertions) | diff of the three registered files against b9e839ca, LF | `0583-ci-static.test.mjs` |
| `0584-privacy-sentences.json` | `0584-privacy-sentences.mjs` | the exact [current, before, count] blocks for the three approved privacy sentences, the date and the copy exception source | diff of the three registered files against fb656a00, LF | `0584-privacy-sentences.test.mjs` |
| `0590-empty-cells.json` | `0590-empty-cells.mjs` | the exact [current, before] blocks for accepting empty translated cells (join.subject, noun.end) | diff of web/screens/v2-friend-talk.js, web/screens/v2-lover-talk.js, web/play/screens/together.js against 6680b9a5, LF | `0590-empty-cells.test.mjs` |
| `0592-invite-line.json` | `0592-invite-line.mjs` | the exact [current, before, count] blocks for the invite-link privacy sentence and its copy exception | diff of 276ceab1 (content/ko/legal.json), LF | `0592-invite-line.test.mjs` |
| `0591-device-country.json` | `0591-device-country.mjs` | the exact [current, before] blocks for the device-region country and the zh room value | diff of web/i18nClient.js and web/roomClient.js against 1ae2d18c, LF | `0591-device-country.test.mjs` |
| `0589-locale-list.json` | `0589-locale-list.mjs` | the exact [current, before] blocks for the one locale list, the Korean pack fallback and Korean-only legal text | diff of web/app.js, web/i18nClient.js, web/v2Pack.js, web/play/pack.js, web/screens/v2-today-extras.js against dc56e1d1, LF | `0589-locale-list.test.mjs` |
| `0588-seat7-ring.json` | `0588-seat7-ring.mjs` | the exact [current, before] blocks for using the wide ring at 7 seats too | diff of web/ui/charts.js against 4ef65d19, LF | `0588-seat7-ring.test.mjs` |
| `0587-seat10-ring.json` | `0587-seat10-ring.mjs` | the exact [current, before] blocks for the 8-10 seat ring | diff of web/ui/charts.js against 0c1c8bbf, LF | `0587-seat10-ring.test.mjs` |
| `0586-almanac-on.json` | `0586-almanac-on.mjs` | the exact [current, before] block for the kr almanac switch | diff of locale/kr/config.json against 0d5faeff, LF | `0586-almanac-on.test.mjs` |
| `0585-long-names.json` | `0585-long-names.mjs` | the exact [current, before] blocks for the long-name changes | diff of the registered files against 29ffbbaf, LF | `0585-long-names.test.mjs` |
| `0581-preload-yut-baseline.json` | `0581-preload-yut-baseline.mjs` | the exact [current, before] block for the moveDeleteHold preload line and the parsed copy baseline keys of the yut sentences | diff of public/index.html against f5d4b81f and of the baseline against d064f4ce, LF | `0581-preload-yut-baseline.test.mjs` |
| `0580-seat-ring.json` | `0580-seat-ring.mjs` | the exact [current, before] block for the group board seat ring with 7 or more seats | diff of web/ui/charts.js against 944130c6, LF | `0580-seat-ring.test.mjs` |
| `0579-move-delete-hold.json` | `0579-move-delete-hold.mjs` | the exact [current, before] blocks for holding server people deletion when a phone move is uncertain | diff of the registered files against cf2f6803, LF | `0579-move-delete-hold.test.mjs` |
| `0578-yut-release.json` | `0578-yut-release.mjs` | the exact [current, before] blocks for turning yut on in Korea | diff of the registered files against d064f4ce, LF | `0578-yut-release.test.mjs` |
| `0577-chat-share.json` | `0577-chat-share.mjs` | before/after hashes and the exact [current, before] blocks for the share button on chat results | diff of the registered web files against fb0edca6, LF | `0577-chat-share.test.mjs` |
| `0576-move-phone.json` | `0576-move-phone.mjs` | before/after hashes and the exact [current, before] blocks for the move to a new phone | diff of the registered files against 7680f359, LF | `0576-move-phone.test.mjs` |
| `0558-lane-results-1224.json` | `0558-lane-results-1224.mjs` | before/after hashes and exact [current, before] blocks for the merged result lanes | diff of the registered files against 0af84bf2, LF | `0558-lane-results-1224.test.mjs` |
| `dayWordings-approved.json` | `web/dayWordings.test.js` | The 953 sentences Kenny approved on 12/25 (item 3), per talk, byte for byte; the page file name is the source | extracted once from the approved page 2026-12-25_repeat7-wordings.html, LF | `web/dayWordings.test.js` all 953 placed, 14-day no-repeat walk |
