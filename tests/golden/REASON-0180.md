# 골든이 움직인 이유 — 회차 `0180`

> **필자** 코드 트랙 · **날짜** 2026-09-05 · **커밋** `e68e01a`
> **근거 지시** `0180` 조건 3 · **spec-v2** `12-snapshot-golden.md` §「안 움직인 것도 FAIL」
> **원자료** `_workspace/0180/golden-cause-variants.txt` · `_workspace/0180/golden-oldgold-fails.txt`

⚠️★**먼저 적는다 — 「교정 전 골든을 `legacy/golden-pre-0180/` 에 통째로 보존」은 안 했다.**
지시 문구는 그 디렉터리였는데, 나는 **git 으로** 보존했다(`c7955be` = 교정 직전 커밋 · `_workspace/0180/pre/`).
사유: 테스트 파일을 **복제해 두면 러너가 두 벌을 다 돌린다**(옛 골든이 빨개진다).
⇒ ★**지시와 다른 방식을 골랐다** — 감독이 디렉터리 형태를 원했다면 되돌려야 한다.
아래 §3 의 대조는 **그 git 보존본으로 실제로 돌린 것**이다(복제본이 없어도 대조가 되는지가 관건이었고, 됐다).

---

## 1. 움직인 수

| 자 | 분모 | 움직임 | 안 움직임 |
|---|---|---|---|
| **셀**(축에 닿는 단언 값) | **14** | ★**13** | 1 |
| **테스트**(전 스위트) | **1,410** | ★**8** | 1,402 |
| **파일** | 골든 5 | 5 | — |

★**두 자를 같이 적는 이유** — 「8 / 1,410」만 적으면 「거의 안 움직였다」로 읽히고,
「13 / 14」만 적으면 「거의 다 움직였다」로 읽힌다. **분모가 뜻을 정한다.**
`8` 은 「그 파일들 안의 **테스트 함수** 수」고, `13` 은 「그 안의 **단언 값**」이다.

---

## 2. 이유를 셋으로 가른다

**어떻게 갈랐나** — 엔진을 **네 변형**으로 만들어 같은 셀을 찍었다(`_workspace/0180/probe-cells.mjs`).

| 변형 | 축 | 위상 | 뜻 |
|---|---|---|---|
| **A** | 연간 | +0 | 교정 전(= `c7955be`) |
| **B** | 연간 | +9 | **0단계만** |
| **C** | 일간 | +0 | **1단계만** |
| **D** | 일간 | +9 | 지금(`HEAD`) |

판정: `D≠A` 면 움직인 것 · `B≠A` 면 0단계가 민 것 · `C≠A` 면 1단계가 민 것 ·
★`C≠D` 면 **1단계만으로는 값이 안 맞는다**(위상이 최종값에 들어간다).

| 셀 | A | B | C | D | 이유 |
|---|---|---|---|---|---|
| `elementOf 1984-01-01` | wood | wood | wood | **wood** | ⛔**안 움직였다** — §4 |
| `elementOf 1986-06-06` | fire | fire | water | **metal** | ★**둘 다** |
| `elementOf 1999-03-15` | earth | earth | fire | **fire** | 1단계 |
| `elementOf 1990-01-01` | metal | metal | fire | **fire** | 1단계 |
| `elementOf 1992-12-31` | water | water | **water** | **metal** | ★**둘 다**(교호) |
| `person 1999 .element` | earth | earth | fire | **fire** | 1단계 |
| `person 1990 .element` | metal | metal | fire | **fire** | 1단계 |
| `pairwise.elementRelation` | generate | generate | control | **control** | 1단계 |
| `report.element.aToB` | generate | generate | control | **control** | 1단계 |
| `report.element.bToA` | generate | generate | control | **control** | 1단계 |
| `relationAxes el.key` | bFeedsA | bFeedsA | bControlsA | **aControlsB** | ★**둘 다** |
| `saju 1993-05-21 3주` | fire/wood | **water/wood** | fire/wood | water/wood | 0단계 |
| `saju 1993-05-21 +9시` | fire/wood | **wood/earth** | fire/wood | wood/earth | 0단계 |
| `saju 1980-11-20 3주` | earth/wood | **metal/wood** | earth/wood | metal/wood | 0단계 |

**합계 — 0단계 3 · 1단계 7 · 둘 다 3 · 안 움직임 1.**

### ★★이 표가 「한 커밋」을 정당화한다 — `elementOf 1992-12-31`

| 무엇을 했나 | 값 |
|---|---|
| 아무것도 안 함(A) | `water` |
| **0단계만**(B) | `water` — 안 바뀐다 |
| **1단계만**(C) | `water` — **안 바뀐다** |
| **둘 다**(D) | ★`metal` |

⇒ ★**어느 한 단계만 해도 이 셀은 안 운다.** 「한 단계씩 안전하게」 갔다면
이 셀은 **두 번 다 초록**이었고, 두 번째 단계에서 **아무 경고 없이** 값이 바뀌었을 것이다.
★그것이 「따로 하면 98.7%, 같이 하면 56.7%」(`0177`)의 셀 수준 얼굴이다.

---

## 3. ★안 움직인 골든 중 **움직였어야 할 것 = 0**

**측정 방식**(spec-v2 12장 「안 움직인 것도 FAIL」):
`c7955be` 의 **테스트 파일 전부**(`*.test.js`·`*.test.mjs`)를 **새 엔진 위에** 되돌려 놓고 전 스위트를 돌린다.
거기서 우는 것이 **「움직였어야 했던 것」의 전집합**이다. 그것이 내가 손댄 것과 같으면 누락이 없다.

```
워크트리  C:/tmp/lumi-0180-oldgold  (git worktree · HEAD 1114d23)
  git checkout c7955be -- <모든 테스트 파일>     → 6 파일이 옛 판으로 돌아감
  node --test                                   2026-09-05 15:18:59
```

| | 결과 |
|---|---|
| 옛 골든 + 새 엔진 | **13 실패** |
| ★같은 워크트리 · **HEAD 골든**(대조군) | **5 실패** |
| ⇒ 골든 때문에 운 것 | ★**13 − 5 = 8** |

★**대조군을 왜 돌렸나** — 워크트리에는 **추적 안 되는 파일이 없다**(`api/config.local.php`·컴프 임포트 등).
그래서 `C12`·`R1`·`R2`·`R6`·`RB2` **5개는 골든과 무관하게** 운다. 그 5개가 **두 판 모두 같은 이름으로** 울었다
⇒ 바닥(floor)이 상수임을 보였다. **빼기가 정당해졌다.**

**운 8개 = 내가 고친 5 파일 안의 8 테스트, 그 밖 0.**

| 파일 | 운 테스트 |
|---|---|
| `element.test.js` | `elementOf: heavenly stem -> element (by year)` |
| `person.test.js` | `fills zodiac + element` · `keeps nickname` · `peopleFromRaw: maps a list` |
| `relationAxes.test.js` | `element direction reflects sorted A/B` |
| `relationship.test.js` | `element relation reflected` · `generateReport: element relations both directions` |
| `saju.export.test.js` | `X4 behaviour unchanged` |

⇒ ★**내가 안 건드린 골든 중 움직였어야 할 것은 0 이다.**

### ★그 0 이 「자가 없어서」가 아님 — 물게 해 봤다

변형 **C**(축만 옮기고 위상은 안 고친 · **한 번도 존재한 적 없는 조합**)로 돌리자
★`E4 ★★팩 부재는 빈 자리 카드를 만들지 않는다`(`0172` 잠금)가 **울었다.**
그 테스트는 내가 **안 건드린** 골든이고, D 에서는 초록이다.
⇒ ★**「안 움직인 골든」은 눈을 감고 있던 게 아니라 실제로 오행을 보고 있었고, 값이 안 바뀐 것뿐이다.**

---

## 4. ⚠️안 움직인 셀 하나 — `elementOf('1984-01-01')` = `wood`

네 변형 전부 `wood` 다. **우연이다** — 1984 년의 **연간**도 갑(甲)이고, 1984-01-01 의 **일간**도 갑이다.

★**값은 그대로인데 뜻이 바뀌었다.** 옛 주석은 `// 1984 = jia (wood)` 로 **연**을 가리켰고
지금 주석은 `// day stem 갑` 으로 **날**을 가리킨다.
⚠️**값만 diff 하는 사람에게는 이 줄이 「안 바뀐 줄」로 보인다** — 그래서 여기 적어 둔다.
같은 성질의 셀이 팩·화면에 더 있을 수 있다(축이 옮겨졌는데 **우연히 같은 값**).
그 전수는 **안 셌다**(§5).

---

## 5. 이 문서가 안 본 것

| 안 본 것 | 왜 |
|---|---|
| 골든 **밖** 표면(문구 픽·보드 카드) | 여기는 **잠금 파일**만 다룬다. 이동량은 `0177`·`_workspace/0180/budget-check.txt` |
| 「우연히 같은 값」 셀의 **전수** | §4 는 한 건을 이름으로 들었을 뿐 세지 않았다 |
| `web/`·`content/` 안의 스냅샷류 | 이 회차 diff 0 · 되돌린 파일 목록에도 없었다(테스트 파일만 되돌렸다) |
| 변형 B·C 의 **전 스위트 결과 상세** | 실패 이름만 봤다. 값 대조는 §2 의 14 셀로 한정 |
