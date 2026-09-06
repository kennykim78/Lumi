# `_comp-import/` — 디자인 **정본**이 사는 자리

> 신설 2026-09-06 · 지시 `0186` 조건 5 (사고 하나가 이 파일을 만들게 했다)

## 정본은 **둘**이다

| 파일 | 무엇 | 추적 |
|---|---|---|
| `live-Yeona-Redesign.dc.html` | Yeona 리디자인 컴프(turn-1~16 · 아트보드 70+) | ✅ `.gitignore` 예외 |
| ★`live-Lumi-v2.dc.html` | **v2 경험 형식**(turn-1~4 · `Lumi v2 구조.dc.html` · `0184` 도착) | ✅ `.gitignore` 예외 |

둘 다 Claude Design 프로젝트 `931f4ef6-e9e0-46d0-9b23-8d3294cd9707` 에서 온다.
v2 를 볼 때는 **`--canon` 을 준다**: `node tools/comp-reimport.mjs --canon=live-Lumi-v2.dc.html`.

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

## 나머지 파일

`*-backup.dc.html`(교체 이력) · `incoming-*.dc.html`(도착분) · `prev-live-baseline.dc.html`(옛 기준) ·
`segments/`(발췌) — 전부 추적 밖이고 도구가 후보에서 **이름으로** 뺀다(`백업` · `옛 기준 사본`).
