# 6c·6d 선행 점검 3문항 — 실측 보고 (2026-07-29)

> 근거: R3 6g·6h 회신 3번 · `lumi-workorder-v6.md` "R3 다음 묶음(6c·6d) 선행 점검"
> 하네스: `tools/funnel-proof-6cd.mjs`(room.php create/join/get 계측 + back 어포던스 계수)
> 어포던스 축 = **`[data-act="back"]` ∪ `.result-view__back` 가시 개수** — `tools/retap-audit.mjs` 와 동일.
> (축이 갈리면 두 보고를 비교할 수 없다. `h1` 개수는 `friend.js` 에 h1 이 없어 오탐이 났던 축이라 폐기.)
>
> **이 문서는 코드 변경 0.** 정적 이식은 아래 결함 처분이 정해진 뒤 착수한다.

---

## ① 동의 없는 화면 전환 — **date 분기에서 스크롤 소실 확인 · 포커스는 양 분기 소실**

| 분기 | 전환 전 scrollY | 전환 후 scrollY | 전환 전 focus | 전환 후 focus | 사용자 탭 |
|---|---|---|---|---|---|
| bond | 0 | 0 | `BUTTON[data-act=shareInvite]` | `BODY` | **0회(자동)** |
| date | **272** | **0** | `BUTTON[data-act=shareInvite]` | `BODY` | **0회(자동)** |

- **스크롤**: date 는 6c 반쪽 화면이 길어(초대 링크·QR·티저) 스크롤이 생기고, 폴러 해금이 그 위치를
  **0 으로 되돌린다.** bond 는 화면이 짧아 애초에 스크롤이 0이라 소실이 관측되지 않는다 —
  **"bond 는 안전"이 아니라 "bond 는 스크롤이 없어서 드러나지 않는다"** 로 읽어야 한다.
- **포커스**: 양 분기 모두 사용자가 쥐고 있던 포커스가 `BODY` 로 떨어진다(`activeElement` 소실).
  `resultSlot.replaceChildren` 이 포커스 보유 노드를 DOM 에서 떼기 때문이다.
- **위양성 가드**: 6c 의 `‹` back 은 `<span data-act="back">` 이라 `tabIndex` 가 없어 `focus()` 가
  조용히 실패한다. 그걸 시드로 쓰면 "포커스 소실 없음"이 거짓으로 통과한다 → 하네스는 실제
  포커스 가능한 요소(`button/input/a[href]/[tabindex]`)만 시드로 잡는다. 실측 시드 = `BUTTON`.
  (부수 발견: **6c 의 back 은 키보드 포커스 불가** — bond·date 모두 `false`. a11y 별건.)

## ② 분기 대칭 — **비대칭 1건(host bond) · guest 는 별도 문서라 축이 다름**

| 분기 | host 반쪽 back | host 해금 back | host 자동전환 | guest 진입 back | guest 제출후 back | guest join 호출 |
|---|---|---|---|---|---|---|
| bond | 1 | **0** | 예 | 0 | 0 | 1 |
| date | 1 | 1 | 예 | 0 | 0 | 1 |

- **host 자동 전환은 양 분기 대칭**(둘 다 폴러가 사용자 조작 0회로 뷰를 교체) — 이 축은 문제없다.
- **해금 후 복귀 어포던스가 비대칭**: date 1 / bond **0**. → ③ 결함과 같은 뿌리.
- **guest(무설치 합류)는 `join.html` 별도 문서**라 앱 내 back 개념이 없다(진입·제출 후 모두 0).
  뒤로 갈 곳이 앱이 아니라 브라우저 히스토리다 → **비대칭이 아니라 축이 다른 표면**으로 판정.
  단 guest 는 `join+1` 만 발화하고 create 는 0 — 호스트만 방을 만드는 계약이 유지된다.

## ③ 되돌릴 수 있는가 — **★확정 결함(실측) · host bond 해금 후 복귀 수단 0**

| 분기 | 반쪽(6c) | 해금(6d) | 판정 |
|---|---|---|---|
| bond | 1 | **0** | **FAIL — 화면 내 복귀 수단 0** |
| date | 1 | 1 | PASS |

`tools/retap-audit.mjs`(전수 감사)와 **독립적으로 같은 결과**가 나왔다 — 두 하네스, 같은 축, 같은 판정.

### 원인 (코드 확정)

`web/app.js` `softRevealFull` 의 두 분기가 갈린다.

```js
if (situation === 'bond') {
  resultSlot.replaceChildren(el('p', 't-body', t('couple.unlocked')), ...bondSections);
  //                         ↑ back 어포던스 없음. back 을 소유한 6c 모듈이 통째로 사라진다.
} else {
  mountRoomUnlock(unlockHost, {...}, { onBack: opts.onBack, ... });
  //                                   ↑ 컴프 6d 모듈이 data-act="back" 을 소유
}
```

date/기타는 컴프 6d 바인드 모듈(`room-unlock.js`)이 크롬을 소유하는데, bond 는 우정 섹션만
평문으로 replaceChildren 한다. 해금 뒤 사용자는 탭바로 화면을 떠나야만 빠져나올 수 있다
(= 결과 뷰 소실 · 재입력 필요). **6g/6h 의 date↔bond 비대칭과 같은 유형이고 방향만 반대다.**

---

## 처분안 — 채택은 Kenny

### A안: bond 해금도 컴프 6d 크롬으로 감싼다 (구조 대칭 회복)

`mountRoomUnlock` 계열 크롬(상단바 + `data-act="back"` + 공유)을 bond 도 쓰고, **본문 슬롯만**
우정 섹션(`bondFriendshipSections`)으로 채운다. date 는 5축·첫 문장, bond 는 성향 카드 2장 —
본문은 지금처럼 갈리고 **크롬만 공유**한다.

- 장점: 비대칭이 구조적으로 사라진다(한쪽만 크롬을 갖는 상태가 재발 불가). 6c·6d 정렬 웨이브가
  어차피 이 화면을 컴프 기준으로 재구성하므로 **두 번 손대지 않는다.**
- 단점: `room-unlock.js` 에 본문 슬롯을 여는 변경이 필요(모듈 시그니처 확장). 웨이브를 기다려야 한다.
- 검증: `funnel-proof-6cd.mjs` ③축이 bond 도 PASS · `retap-audit.mjs` FAIL 0 · date 경로 회귀 0.

### B안: bond 해금에 back 행 1줄만 추가 (최소 수정 · 지금 가능)

`resultSlot.replaceChildren(...)` 앞에 back 어포던스 1개를 넣는다(`opts.onBack` 재사용).

- 장점: 지금 바로 가능. diff 최소. 회귀면 작다.
- 단점: 대칭이 "있다/없다" 수준까지만 회복된다(크롬 구조는 여전히 두 갈래). 웨이브에서 A로 갈 때
  이 코드를 다시 걷어낸다 = **두 번 손댐.**

### 하네스 권고

**A안 · 6c·6d 웨이브에서.** 단 웨이브를 미룰 경우엔 **출시 전까지 남겨둘 종류가 아니므로 B를 먼저** 넣는다.

### ①(스크롤·포커스 소실) 처분은 별건 — 대안 같이 제시

①은 결함 판정을 내리지 않았다(해금의 의도된 동작이라 "동의 없는 전환"이 사양인지 결함인지는
제품 판단). 바꾼다면:

- **안 1 — 배너 + 사용자 탭**: "상대가 들어왔어요 · [결과 보기]" 배너만 띄우고 전환은 사용자 탭으로.
  스크롤·포커스 소실 0. 대신 해금의 "짜란" 순간이 한 단계 뒤로 밀린다.
- **안 2 — 전환은 유지, 위치·포커스만 보존**: `scrollY` 복원 + 해금 뷰 첫 헤딩에 포커스 이동
  (`tabindex="-1"` + `focus()`). 자동 전환 체험은 그대로.

**채택은 Kenny.** 하네스는 임의로 바꾸지 않는다.

---

## 부수 발견 (별건 등재)

1. **6c `‹` back 이 키보드 포커스 불가** — `<span data-act="back">` 에 `tabindex` 없음(bond·date 모두).
   `lumi-a11y-audit.md` A1(터치·포커스) 축. 6c·6d 웨이브에서 `<button>` 승격 후보.
2. **guest 표면은 앱 내 back 이 0** — `join.html` 별도 문서라 정상이나, 만료방·오류 시 복구 경로가
   브라우저 히스토리뿐인지는 `§D P1` 재입장 복구 화면과 함께 재확인 대상.
