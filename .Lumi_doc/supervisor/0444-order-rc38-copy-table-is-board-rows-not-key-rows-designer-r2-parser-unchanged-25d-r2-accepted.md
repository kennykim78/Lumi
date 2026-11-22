---
seq:        0444
방향:        order
트랙:        코드 · 디자인
선행:        0443 §3-3 · §4 행 3(R-38a) · 행 4(R-38b) · 작업 트랙 질의(`comp-block-coverage` FAIL 「data-old 6 인데 data-artboard 행 0 — 꼴을 모른다」 · 처분 (a)/(b))
발신:        2026-11-23T08:00+0900
              ↳ 잰 방법: director 셸 `date '+%Y-%m-%dT%H:%M%z'` · main `git rev-parse --short HEAD` = `ff1d1ce` · 작업 트리 = R-38a 미커밋(`_listing.json` · `tools/_comp-incoming.mjs` · `tools/comp-coverage-matrix*.mjs` 수정 · `RC38-UX-copy` · `RC38-UX-today-end` 새 파일) · 손 0
상태:        열림
닫힘사유:     —
다음보고:     0445
읽은시각:     —
자리:        .Lumi_doc/supervisor/
---

# 판정 0444 — RC38-UX 글자 표는 **(a) 판마다 한 줄(`data-artboard`)로 디자이너 r2** · 파서 손 0 · R-38a 를 **today-end 먼저 / copy 뒤**로 쪼갠다 · 25d r2 수락

## 0. 예상(먼저 적은 것) ↔ 실제

파서 · 표를 열기 전에 0443 §3-3 과 질의만 읽고 적었다.

| # | 예상 | 실제 | 맞음/틀림 |
|---|---|---|---|
| E1 | (a). 교정 표 문법이 두 벌이 되면 한쪽만 넓어진다(`0078`) — 파서를 넓히는 쪽은 비용이 크다 | (a). 그러나 이유는 그보다 강하다 — §1 ①: 소비 규칙이 **(판, 구 문장)** 쌍이라 `data-key` 줄은 원리적으로 판이 없다 | 맞음(근거 보강) |
| E2 | 디자이너가 판 id 를 모를 수 있다 | 맞다 — 표 넷째 칸이 「작업 트랙이 판 id 를 찾아 넘긴다」 이고 **0443 §1-5 가 내 손으로 그걸 수락했다**. 내 결함: 0443 §3-3 에 「RC28-R 과 같은 교정 표 경로」라고 쓰면서 그 경로가 **판 id 를 요구한다**는 걸 표 꼴(키 줄)과 대조하지 않았다 | 맞음(+ 내 결함 1) |
| E3 | 새 키 셋(`data-new` 만 있는 줄)은 문제없을 것 | 틀림 — 두 파서 모두 걸린다(§1 ③) | 틀림 |

## 1. 판정 — (a)

근거 셋.

1. **(b) 는 판을 지어낼 수밖에 없다.** `comp-block-coverage` 의 소비 = `r.art === art && r.old === anchor`(`tools/comp-block-coverage.mjs:434`) · `_comp-incoming` 의 `rowTargetStatus` = 줄마다 **대상 판 파일에서 구 글자를 댄다**(`tools/_comp-incoming.mjs:1108~`). `data-key` 줄에는 판이 없으니 파서가 읽으려면 (i) 구 문장으로 **모든 판**을 맞추거나 (ii) 키→판 대응을 다른 데서 가져와야 한다. (i) 은 「다음」(타로 자리 이름 `step.position-cardName.3` ↔ 버튼 「다음」) · 「모름」(두 키가 같은 글자 · 디자이너 각주가 스스로 「가르지 못한다」) 에서 **문법은 성공하고 뜻은 틀린다**(CLAUDE.md 「문자열을 구조로」 규율 그 자리). (ii) 은 두 번째 문법 = `0078` 사본 사고 꼴. ⇒ 파서 손 0.
2. **판 id 는 이미 작업 트랙 몫으로 정해져 있다**(0443 §1-5 · §7 「grep 이 이긴다」). 빠진 건 그 결과를 **디자이너 표에 옮기는 한 단계**뿐이다 — 코드가 표를 쓰면 「코드는 디자인을 만들지 않는다」 위반이라 디자이너가 옮긴다. 되돌리기 = 로컬 파일 한 장.
3. **v1 앵커 넷이 실제로 이 표를 기다린다** — `tools/comp-block-manifest.mjs` `5a`·`4b` 「부를 이름」(:99 · :371) · `8a` 「이 방에서 부를 이름」(:309) · `7c` nudgeOne(:233). C-7 이 i18n 을 바꾸는 순간 이 넷은 `(5a,부를 이름)` 꼴 줄이 없으면 빨강이다. 키 줄로는 영원히 소비되지 않는다.

③ 새 키 셋: 지금 표는 `data-new="1"` 9 · `data-old="1"` 6 → `parseCorrectionTable` 이 「구 6 ≠ 신 9」 로 던지고 · `parseCopyTable` 은 마지막 판 줄 구간이 파일 끝까지라 그 줄이 「구 1 · 신 4」 로 던진다. 새 키 글자는 **판 파일(25a · 25b · 25d)에 이미 그려져 있다** — 표에서는 설명 줄이다.

## 2. 디자이너 r2 — 글자 표 꼴(로컬만 · `_workspace/design/RC38-UX/src/RC38-UX-copy.dc.html`)

- 교정 줄 = **(키, 판) 마다 한 줄**: `<div data-artboard="5a" data-key="birth.nickname" style="display:contents;">` — ⚠️`data-artboard` 가 **여는 태그의 첫 속성**(`parseCorrectionTable` 이 `<div data-artboard="` 문자열로 가른다) · `data-key` 는 둘째로 남긴다(사람이 읽는 칸 · 파서는 안 본다). 줄 안 `data-old="1"` 하나 · `data-new="1"` 하나 · 칸 안 태그 · `>` · `"` 0.
- 판 값: v1 정본 판은 **id 그대로**(`5a` · `4b` · `8a` · `7c` — 앵커 소비 조건) · v2 정본 · 반입본 판도 id(예 `8b`). 같은 판 같은 구 글자에 두 키(「모름」)가 서면 두 줄(신이 같으니 모순 아님).
- 새 키 셋 = **`data-new` 를 쓰지 않는다** — `data-role="new-key"` 줄 · 글자 칸은 표지 없는 `class="c"`. 줄 수 = 교정 줄 수 + 0.
- 판 목록은 **작업 트랙이 넘긴다**(§3 1) · 디자이너는 옮기기만 · 원문 글자 변경 0 · 그리기 0 · 캡처 `copy-r2.png` · sha256 보고. 감독 수락 = 줄 수와 목록이 같고 원문이 0443 수락본과 같으면 다시 부르지 않고 닫는다(다르면 부른다).

## 3. 다음(작업 트랙 · 순서)

| 순 | 행 | 누가(모델) | 무엇 | 수락 칸 | 막는 것 |
|---|---|---|---|---|---|
| 1 | **R-38a-1** | 코드 Sonnet → qa Opus | today-end **만** 반입: `incoming/RC38-UX-copy.dc.html` 을 작업 트리에서 빼고(`_workspace` 원본은 그대로) `INCOMING_KNOWN` copy 항목 · `_listing.json` copy 행 제거 · 매트릭스 25a~25c 유지 | 도구 FAIL 0(`comp-block-coverage` 포함) · today-end sha `ed453aab…117c` · 50,260 B | 없음 · **지금** |
| 2 | **R-38b** | 코드 Sonnet | person-week r2(§4) 반입 · 25d 등재 · 1 과 같은 커밋이어도 된다 | sha `592bcea5…d21a` · 16,406 B · 도구 FAIL 0 | 없음 |
| 3 | **G-38** | 코드 Sonnet | 판 목록: 여섯 키 × 판(v1 정본 · v2 정본 · `incoming/` 전 판) — 그 키 글자가 **그 키 자리로** 선 판만(「다음」 은 자리 이름 칸 꼴 · 버튼 제외 · 「모름」 은 키 둘을 문맥으로 가른다 · 못 가르면 「못 가름」 으로 적어 넘긴다). 산출 = `_workspace/design/RC38-UX/board-list.md`(키 · 판 · 대상 파일 · 문맥 한 토막 · 절대수) | 매니페스트 넷(§1-3)이 목록에 있다 | 1 뒤 |
| 4 | **D-RC38c** | `lumi-designer`(Opus) | §2 꼴 r2 | §2 끝 | 3 |
| 5 | **R-38a-2** | 코드 Sonnet → qa Opus | copy r2 반입 · `INCOMING_KNOWN` `copyRows` = 실측 줄 수 · `rowTargets` 줄마다(대상 파일 · 글자 노드 아닌 줄은 `attr` · 못 댄 줄은 `absentWhy`) · `_listing.json` 행 | 도구 FAIL 0 · `rowTargetStatus` 문제 0 · `comp-block-coverage` 「비소비」 수를 보고에 적는다(v2 줄은 이 자가 v1 만 보므로 비소비가 정상) | 4 |
| 6 | C-7 · C-12 · C-6 | 0443 §4 그대로 | — | — | 5(글자 표 · i18n 바꾸기) · 2(C-6) |

⚠️`_comp-incoming.mjs:334` 주석 「RC24-L 꼴」 은 틀렸다 — RC24-L-copy 는 `data-key` 0 · `data-old` 0(실측). 5 에서 주석을 새 꼴로 다시 쓴다.

## 4. 25d r2 — 수락

`_workspace/design/RC38-UX/src/RC38-UX-person-week.dc.html` sha256 `592bcea53ebb4877673ee6e6b4a7bf80c979b728767feff3acb4215ae335d21a`(director 실측 08:00). 요일 줄 `.dys` = `font-size:var(--type-caption-size)` · `line-height:var(--type-caption-line)` · `--color-text-muted`(:57) · 각주 「크기 10 → 13 · 0443 §2」(:128) · 캡처 `25d-r2.png` 잰 값 상자 「요일 13px rgb(110,106,99)」 360 · 390 둘 다. 0443 §2 조건 충족.

## 5. 금지

- ⛔`parseCorrectionTable` · `parseCopyTable` 문법 손 0(이 판정 범위).
- ⛔작업 트랙이 copy 표를 직접 다시 쓰기 0 — 목록만 넘긴다.
- ⛔i18n · 팩 글자 바꾸기 0 — R-38a-2 커밋 뒤(0443 §4 그대로).
- ⛔반입 바이트 손 0 · 서버 배포 · push 0.

## 6. 디자인 · Kenny

- 디자인: `lumi-designer` 호출 요청 — §2(행 4 · 행 3 목록 뒤). 반려 아님 · 반려 횟수 0(꼴 결함은 내 0443 §3-3 이 표 꼴을 안 대 본 데서 왔다).
- Kenny: 없음(정본 갈래 · 꼴 문제 · 문서에 답 있음).

## 7. 못 본 것

- 25d r2 를 원본(`8e8a648d…`)과 **바이트 diff 하지 못했다** — 옛 바이트가 디스크에 없다(덮어씀). 바뀐 칸은 글자(:57 · :128)와 캡처로만 봤다 · 그 밖 칸 무변화는 확인 0. 잰 값 상자는 디자이너 측정.
- 판 목록 수(디자이너 각주 「다음」 v2 2 · RC24-L 4 …)를 직접 세지 않았다 — G-38 이 센다.
- `comp-block-coverage` 를 직접 돌리지 않았다 — FAIL 문구는 질의 전언 + 코드(:151) 대조.
- 25a~25c 매트릭스 91/91 은 질의 전언(재실행 0).
