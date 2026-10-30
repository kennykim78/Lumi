# REPORT_0028.detail — 재현용 원자료

**본문**: `.Lumi_doc/supervisor/0029-report-bytes-accounting.md` · **영수증**: `REPORT_0028.md`

---

## 1. 조건 1 — 바이트 회계 원자료

### 1-1. 명령과 출력

```
$ git diff --numstat 580ee3f^..580ee3f -- _comp-import/live-Yeona-Redesign.dc.html
3	3	_comp-import/live-Yeona-Redesign.dc.html
```

```
$ git diff -U0 580ee3f^..580ee3f -- <파일> | grep -E "^-" | grep -v "^---" | sed 's/^-//' | wc -c
652
$ git diff -U0 580ee3f^..580ee3f -- <파일> | grep -E "^\+" | grep -v "^+++" | sed 's/^+//' | wc -c
968
```

**`wc -c` 는 개행 포함**이라 각 3줄에 개행 3바이트씩 들어 있다(양쪽 동일 → Δ 불변).

### 1-2. 개행 제외 재계산(JS `Buffer.byteLength`)

```
제거 줄 3 · 추가 줄 3
--- 쌍 1 : 142 B → 210 B  (Δ 68)
    OLD: "두 장이 한꺼번에 뒤집혀요"
    NEW: "같은 순간에 열려요 — 내 카드는 앞면으로, 상대 카드 자리는 「열렸어요」로"
--- 쌍 2 : 285 B → 383 B  (Δ 98)
    OLD: "동시 플립은 두 장 동시 크로스페이드 200ms"
    NEW: "플립은 <b style=\"color:#2B2A28;\">내 카드만</b> 180ms 크로스페이드(13b와 동일), 상대 자리는 같은 순간 「열렸어요」로 전환"
--- 쌍 3 : 222 B → 372 B  (Δ 150)
    OLD: ""
    NEW: " · 상대 카드 앞면은 기기 밖으로 나가지 않음(고지 유지) — 지키려는 것은 \"같은 순간\", \"상대 카드 열람\"이 아님"
합계 제거 649 B · 추가 965 B · Δ 316
```

**공통 접두/접미 절단 방법** — 각 쌍에서 앞에서부터 같은 문자, 뒤에서부터 같은 문자를 세어
그 사이만 남겼다(그래서 「쌍 3 OLD 가 빈 문자열」 = **순수 추가**).

### 1-3. 대조

```
434,640 − 434,324 = +316
68 + 98 + 150     = +316
미설명 잔여        =  0
```

**중간 산출물**: `_workspace/0028-diff-lines.txt`(diff 6줄 원문).

---

## 2. 조건 2 — `turn-16` · 아트보드 수

```
$ grep -o "turn-16" <컴프> | wc -l
1
$ grep -n "turn-16" <컴프>
28:<section id="turn-16" style="padding:56px 64px 28px;min-width:max-content;">

$ grep -o "turn-[0-9]*" <컴프> | sort -u
turn-1 turn-10 turn-11 turn-12 turn-13 turn-14 turn-16 turn-2 turn-3 turn-4 turn-5 turn-6 turn-7 turn-8 turn-9
```

**15종 · `turn-15` 없음.**

### 아트보드 수

```
$ grep -oE 'id="[0-9]+[a-z]+[0-9]*"' <현재>       | sort -u | wc -l   → 71
$ git show 580ee3f^:<컴프> | grep -oE 'id="[0-9]+[a-z]+[0-9]*"' | sort -u | wc -l → 71
```

### 70 ↔ 71 의 원인

```
$ grep -oE 'id="[0-9]+[a-z]+[0-9]*"' <컴프> | sort -u | wc -l   → 71   (끝자리 숫자 포함)
$ grep -oE 'id="[0-9]+[a-z]+"'      <컴프> | sort -u | wc -l   → 70   (미포함)
$ comm -23 <포함> <미포함>
id="8c2"
```

**차 = `id="8c2"` 하나.** `comp-coverage-matrix.test.mjs` `M9` 가 이미 등재한 실사고 형태(표 ㉔).

---

## 3. 조건 4 — 출력 확인

```
$ node tools/comp-arrival.mjs --path=windows | tail -3
**전건 반영**
※ **이 도구는 한 파일의 도착만 본다** — 요청 대장 전체는 `request-probe` 소관이다.
※ **검증 상한** — 원격 `sha256` 을 못 얻으므로 「로컬 == 원격」은 **증명 불가**다. 여기서 증명되는 것은
   ①로컬 바이트가 기준선과 같은가(`sha256`) ②크기 하한 ③앵커 존재 ④니들 횟수 **까지**다.
   앵커가 있어도 **내용이 딴판인 경우**는 못 본다(앵커는 존재 증명이지 동일성 증명이 아니다).
```

`node --test tools/comp-arrival.test.mjs` → **6 pass / 0 fail**.

---

## 4. 조건 5 — playwright 호출 원문

**호출**: `mcp__playwright__browser_navigate({ url: 'about:blank' })`

**결과**:
```
### Ran Playwright code
await page.goto('about:blank');
### Page
- Page URL: about:blank
### Snapshot
- [Snapshot](.playwright-mcp\page-2026-08-17T14-14-15-041Z.yml)
```

**붙었다.** 이력: `0025` 실패 → `0027` 스키마 등장 → `0028` **연결**.
**가설(콜드스타트/연결 타이밍) 적중** · **실렌더 0**(`about:blank` 만).

---

## 5. 조건 6 — R3 게이트 원문

```
$ node tools/comp-coverage-matrix.mjs --wave R3
아트보드 71 — 구현됨 32 · 미이식 22 · 미구현(E버킷) 15 · superseded 1 · 비화면 1

통과 — 미등재 0
$ echo $?
0
```

---

## 6. 조건 7 — 금지 실증

```
$ git diff --stat sql/ api/ web/poller.js web/app.js engine/
(출력 없음)
```

**작업 트리 전체**(착수 시점부터 있던 것 포함):

```
 M .Lumi_doc/lumi-comp-extraction-incidents.md   ← 내가 이번에 편집(조건 2·3)
 M .Lumi_doc/supervisor/0027-report-reimport.md  ← 착수 전부터
 M .Lumi_doc/supervisor/LEDGER.md                ← 착수 전부터(감독 소유)
 M .bridge/KICKOFF.md / STATE.md / bridge.config.json / runs/0024.jsonl
 M .bridge/scripts/bridge-init.mjs / scripts/watch.mjs / watch.mjs   ← 착수 전부터
 M tools/comp-arrival.mjs                        ← 내가 이번에 편집(조건 4)
?? .Lumi_doc/supervisor/0028-order-bytes-accounting.md   ← 감독이 놓은 지시서
?? .bridge/ctx-compare.mjs / judge-settings.json / orders/ORDER_0028.md
?? _to_delete/HEAD.lock.* / HOLD.* / index.lock.* ×2
```

**내가 만든·고친 것은 2개**(+ 이 보고 3파일). 나머지는 **손대지 않았다.**

### 기계 ↔ 스스로

**수동 회차라 `--settings .bridge/bridge-settings.json` 이 안 붙었고 `deny` 가 하나도 서지 않았다.**
그래서 아래는 **전부 「스스로 안 함」**이다 — `deny` 로 막힌 것은 **0건**:

`13g` 구현 · `13f` 진입 배선 · R3 착수 · `RC10` 발신 · `sql/` · `api/` · `web/poller.js` ·
`git push` · `git add -A`/`npm run deploy`/`claude_design` 쓰기/감독 소유 편집.

---

## 7. 게이트 전문

```
node --test        → ℹ tests 845 · pass 845 · fail 0
qa-gate            → 27 PASS · 0 FAIL · 5 WARN · 3 SKIP
crlf-check         → exit 0
comp-arrival       → 전건 반영 · exit 0
comp-coverage R3   → 통과 — 미등재 0 · exit 0
```

**범위**: 로컬 win32 · node 24. **CI 는 안 봤다**(`git push` 금지).

---

## 8. 이 회차에 안 한 것

- **커밋** — 변경 2파일 + 보고 3파일. `git add -A` 금지라 **경로 명시 커밋**이 필요한데
  **커밋 자체가 조건에 없었다**(지시 대기).
- **실렌더**(표 ⑳) · **R3 착수** · **`RC10` 발신** — 전부 금지 유지.
- **`_to_delete/`·`.bridge/**` 정리** — 내가 만든 것이 아니고 **되돌리기 어려운 쪽**(README §6).
