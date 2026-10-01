# `_comp-import/` — 디자인 **정본**이 사는 자리

> 신설 2026-09-06 · 지시 `0186` 조건 5 (사고 하나가 이 파일을 만들게 했다)

## 정본은 **둘**이다

| 파일 | 무엇 | 추적 |
|---|---|---|
| `live-Yeona-Redesign.dc.html` | Yeona 리디자인 컴프(turn-1~16 · 아트보드 70+) | ✅ `.gitignore` 예외 |
| ★`live-Lumi-v2.dc.html` | **v2 경험 형식**(turn-1~4 · `Lumi v2 구조.dc.html` · `0184` 도착) | ✅ `.gitignore` 예외 |

둘 다 Claude Design 프로젝트 `931f4ef6-e9e0-46d0-9b23-8d3294cd9707` 에서 온다.
v2 를 볼 때는 **`--canon` 을 준다**: `node tools/comp-reimport.mjs --canon=live-Lumi-v2.dc.html`.

## ★**언제 내보낸 판인가** (2026-09-17 · 지시 `0257 §2`)

> ⚠️★**충실성과 최신성은 다른 축이다.** 동봉 대조군은 「이 내보내기가 **충실하다**」를 증명하지만
> 「이것이 **최신이다**」는 증명하지 않는다 — **내보낸 뒤 디자이너가 한 번 더 손대면 정본은 그 순간 낡는다.**
> ⇒ 정본마다 **아는 만큼** 적는다. ⛔**모르는 칸은 「모른다」로 적는다**(빈칸·추측 금지).

| 정본 | 바이트 · sha256 | 내보낸 시각 | 받은 시각(교체) | 그때의 라이브 상태 | 무엇으로 검증했나 |
|---|---|---|---|---|---|
| `live-Lumi-v2.dc.html` | **437,547** · `2088e003205fd5fee4be2c50ae8efdc1…` | ⚠️**모른다** — 핸드오프 폴더 mtime **2026-09-17 10:38**(내보낸 시각이 아니라 **받아 쓴 시각**이다) | **2026-09-17 10:41**(`comp-reimport` 교체 · 백업 `live-Lumi-v2.0917-backup.dc.html`) | ⚠️**모른다** — `DesignSync list_files` 가 **경로만** 준다(size·etag **0**) · `get_file` 은 256 KiB 에서 자른다 | ★**동봉 대조군** — 같은 폴더의 `Yeona Redesign.dc.html`(456,840 B · `5dd4de91…`)이 현 Yeona 정본과 **바이트 동일**(`cmp`) ⇒ **내보내는 기계**가 검증됐다(`0257 §2` 승격) |
| `live-Yeona-Redesign.dc.html` | **456,840** · `5dd4de91912a14d6e109e4d8f6673aab` | ⚠️**모른다** | ⚠️**모른다**(이 회차 이전 · 백업 이름으로는 `0908` 까지 보인다) | ⚠️**모른다** | 〃 같은 대조군의 **기준값 쪽**이다(이 파일이 일치했기 때문에 옆 파일을 믿었다) |

★**다음 도착 때 채울 것**: 내보내기 화면에 시각이 보이면 **그 값을 그대로** 적는다. 안 보이면 **계속 「모른다」**로 둔다 —
⛔`mtime` 을 「내보낸 시각」으로 적지 마라(그건 **내 디스크에 쓰인 시각**이다).

⚠️`_comp-import/*` 는 `.gitignore` 로 **전부 무시**되고 위 둘과 이 README 만 예외다.
⇒ ★**여기 놓인 다른 `.dc.html` 은 추적 밖이다** — 그리고 그것이 아래 사고의 재료였다.

## ⛔사고 하나 — **정본이 서로를 덮는다** (2026-09-06 · `0184` 회차)

`live-Lumi-v2.dc.html` 을 이 폴더에 놓자 `comp-reimport` 가 그것을
**Yeona 정본의 「새 export」**로 뽑았고(판정 기준이 「정본보다 **나중에 놓인** `.dc.html`」이다),
교체 경로가 **Yeona 정본을 v2 내용으로 덮었다.** git 에서 복원했다(sha256 = HEAD blob 일치).

막은 자리 셋 — 셋 다 잠금이 있다:

| # | 무엇 | 잠금 |
|---|---|---|
| ① | 등재된 정본은 서로의 export 후보에서 뺀다(`KNOWN_CANONS`) | `comp-reimport.test.mjs` **R12** |
| ② | 백업 이름이 **활성 정본**을 따른다(전엔 `live-Yeona-Redesign` 이 박혀 있었다) | **R13** |
| ③ | `qa` 의 `comp snapshot` 이 **정본 둘 다** 본다(`snapshotDriftAll`) | **R14**(뮤테이션) |

★**정본을 늘릴 때는 `tools/comp-reimport.mjs` 의 `KNOWN_CANONS` 에 먼저 넣는다.**
안 넣으면 그 파일이 다시 「새 export」가 된다.

★**새 정본은 커밋해야 감시된다** — `comp snapshot` 은 HEAD blob 과 작업 트리를 대조하므로,
추적 안 되는 정본은 **원리적으로 못 본다**(비교할 상대가 없다).

## ★`incoming/` — 정본 **밖**으로 온 판 (2026-09-28 · 지시 `0309 §9-4 (b)`)

designer 는 정본(`Lumi v2 구조.dc.html`)을 **다시 못 쓴다**(256 KiB 캡) → 새 판은 라이브 `incoming/<REQ>-*.dc.html` 로 따로 온다.
**병합 전까지는 정본 ①의 일부**다(`lumi-design-studio` §수락 뒤). 로컬 자리는 `_comp-import/incoming/`(✅ 추적).

| 무엇 | 어디 |
|---|---|
| 등재표(모르는 파일이면 터진다) | `tools/_comp-incoming.mjs` `INCOMING_KNOWN` |
| 라이브 영수증(크기·etag) | `incoming/_listing.json` — `list_files` 결과를 받은 쪽이 적는다 |
| 가져오기 회계 | `node tools/comp-reimport.mjs --incoming` |
| 읽는 자 | `request-probe`(니들 원천) · `comp-coverage-matrix`(incoming 축) · `measure/0301-tokens-v2-gen`(7i 이어 `8c`) · `measure/0301-comp-text-diff`(카피 예외) |

⚠️`incoming/` 은 정본의 「새 export」가 **아니다** — `findNewExport` 가 디렉터리째 빼고 사유를 적는다(`comp-reimport.test` R15).
첫 실물 **RC16-D**(2026-09-28): `RC16-D-today-steps.dc.html` 72,417 B(판 8a~8f) · `RC16-D-copy.dc.html` 12,089 B(교정 표 20) · etag `1790567911550401`.
⚠️그 회차의 바이트는 **로컬 동일본**(`_workspace/design/RC16-D/out/` · 원격 serve 원문과 sha256 일치)에서 왔다 — 가져온 에이전트에게 MCP 가 없었다(영수증 `fetchedVia` 에 적혀 있다).
둘째 **RC17-E**(2026-09-28 · 수락 `0311 §12`): `RC17-E-steps.dc.html` 26,093 B(판 9a~9d · etag `1790586460432787`) · `RC17-E-copy.dc.html` 5,904 B(교정 표 7 · etag `1790585393510494`).
같은 경로(로컬 동일본 `_workspace/design/RC17-E/out/` · 원격 serve 원문과 IDENTICAL = `verify-r3.raw.txt`) — 이번엔 영수증이 파일별 `sha256` 도 들어 **가져오기 회계가 그것까지 댄다**(크기 자는 같은 크기 다른 글자를 못 본다).
셋째 **RC18-F**(2026-09-28 · 수락 `0313 §12`): `RC18-F-steps.dc.html` 22,628 B(판 10a~10c) · `RC18-F-copy.dc.html` 9,955 B(**10d = 7j 이어 토큰 표** · 카피 교정 행 0) · etag 둘 `1790602824224955`.
같은 경로(로컬 동일본 `_workspace/design/RC18-F/out/` · 원격 serve 원문과 IDENTICAL = `verify-r2.raw.txt` · sha256 영수증 대조 ✔ 2).
넷째 **RC19-G**(2026-09-29 · 수락 `0315 §11`): `RC19-G-steps.dc.html` 9,714 B(판 11a = 10a 이어 · ⚠️v1 정본 11a 와 다른 판) · `RC19-G-copy.dc.html` 4,658 B(**10d 교정 표 한 행** · band-soft 쓰는 자리 칸) · etag 둘 `1790611830046146`.
같은 경로(로컬 동일본 `_workspace/design/RC19-G/out/` · 원격 serve 원문과 IDENTICAL = `verify.raw.txt` · sha256 영수증 대조 ✔ 2).
다섯째 **RC20-H**(2026-09-30 · 수락 `0328 §15` · 반려 1): `RC20-H-couple.dc.html` 48,205 B **한 파일**(판 12a = 5b 이어 궁합 카드 틀 · 12b = 궁합 널 안내 · copy 파일 없음 ⇒ 교정 줄 0) · etag `1790746097737722`.
같은 경로(로컬 동일본 `_workspace/design/RC20-H/out/` · 원격 serve 원문과 IDENTICAL = `verify2.raw.txt` · sha256 영수증 대조 ✔ 1).
여섯째 **RC21-I**(2026-10-01 · 수락 `0332 §9`·`§10` · 반려 1 · r2): `RC21-I-couple.dc.html` 52,814 B(판 13a~13f — 레일·걸음①·라벨·드러내기·태어난 시·입력 글자 크기 표) · `RC21-I-copy.dc.html` 11,679 B(교정 표 20) · etag 둘 `1790836509998146`.
같은 경로(바이트 = 디자이너 로컬 r2 사본 `_workspace/design/RC21-I/r2/` · sha256 = `check-r2.json` r2 값 · 영수증 대조 ✔ 2). 크기·etag 는 director MCP `list_files` 실측(`0332 §10-1`)이고, MCP `read_file` 로 sha256 을 교차 대조한 것은 **couple 파일 하나뿐**이다(copy 파일은 MCP 교차 대조 0 — 2026-10-01 qa G1 정정).
copy 교정 표 C1~C4 줄은 정본의 turn-2 스펙 배지 `<span id>` 를 가리킨다 — 판이 아니라 **스펙 섹션**(배지 조부모 div)에서 잰다(`idShape:'span'` · span 줄 8). ⚠️첫 판의 「같은 라벨은 5b·4e·12a 가 잰다」는 반만 참이었다(C1 「발견 · 끌림」·C2 「발견 · 긴장」·C3 「발견 · 요즘 관계」·C1 해석→「」 넷은 짝 줄이 없다).

## 나머지 파일

`*-backup.dc.html`(교체 이력) · `incoming-*.dc.html`(도착분) · `prev-live-baseline.dc.html`(옛 기준) ·
`segments/`(발췌) — 전부 추적 밖이고 도구가 후보에서 **이름으로** 뺀다(`백업` · `옛 기준 사본`).
