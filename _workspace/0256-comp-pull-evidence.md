# ④ 컴프 당기기 — 명령과 출력 (0255 §3-a ⓐ~ⓓ · 2026-09-17)

> ⛔문장이 아니라 **명령과 출력**이다. `0255` 가 「세션 재시작 전에 파일로 적어라」라고 했다 — 재시작하면 이 실측이 날아간다.
> ★결론 먼저: **창(window)이 되는 도구는 이 세션에 없다.** `comp-reimport.mjs` 머리글의 2026-08-20 절차는 **맞고**,
> 그 절차가 부르는 도구(`mcp__claude_design__read_file`)가 **안 붙었다**. 내가 쓴 것은 **다른 도구**(`DesignSync`)다.

## ⓐ 내가 쓴 도구 — `DesignSync` 의 `get_file`

`mcp__claude_design__read_file` **아니다.** 그 서버는 이 세션에서 **붙지 않았다**. 확인 명령과 출력:

```
ToolSearch(query: "select:mcp__claude_design__list_files,mcp__claude_design__read_file")
→ No matching deferred tools found. Note: these configured MCP servers failed to connect,
  so their tools are unavailable for this session:
  claude_design (FIRST_PARTY_AUTH_REJECTED): "api.anthropic.com rejected your claude.ai login for
  Claude Design (HTTP 403), most likely because a /login token carries no Claude Design access.
  Run /design-login and retry…"
```

★`/design-login` 뒤에 다시 찾아도 **여전히 없다**(2026-09-17 · 넓은 질의 `claude design read_file list_files comp canvas` ·
결과에 `mcp__claude_ai_Figma__*` · `DesignSync` · Google Drive 만 나왔다). ⇒ **MCP 는 세션 시작 때 붙는다** — 로그인은 그 세션에 소급되지 않는다.

## ⓑ 그 도구에 offset/limit 이 있나 — **없다**(스키마 + 실행 둘 다)

도구 설명 원문: 「`get_file` — read one remote file's content. **Capped at 256 KiB.**」
스키마 인자 전부: `method` · `projectId` · `path` · `name` · `paths` · `files` · `writes` · `deletes` · `localDir` · `planId` · `assets` · `counts`
(`additionalProperties: false` · **offset · limit · range 없음**).

말이 아니라 **돌려서** 확인했다:

```
DesignSync(method:"get_file", projectId:"931f4ef6-e9e0-46d0-9b23-8d3294cd9707",
           path:"Lumi v2 구조.dc.html", offset:262144)
→ InputValidationError: DesignSync failed due to the following issue:
  An unexpected parameter `offset` was provided
```

⇒ ★**창이 하나뿐이고 언제나 맨 앞 256 KiB 다.** 두 번 불러도 같은 앞부분이 온다.

## ⓒ 무엇을 읽었나 · 라이브 총 바이트

- projectId **`931f4ef6-e9e0-46d0-9b23-8d3294cd9707`** · path **`Lumi v2 구조.dc.html`**
- ★**감독 셸과 안 맞은 이유** — `list_projects` 는 **쓰기 가능한 「디자인 시스템」 프로젝트만** 낸다(도구 설명: 「Filtered to writable projects only」).
  그래서 감독 셸에도, 내 셸에도 **컴프 캔버스는 목록에 없다**:
  ```
  DesignSync(list_projects) → [{"projectId":"dba33a4b-1a42-41d2-9366-863063cb5683","name":"Lumi v2 Design System"},
                               {"projectId":"9d23991b-a21e-46e3-a856-325d39420317","name":"Hevoca Design System"}]
  ```
  ⇒ ★**나는 목록을 거치지 않고 `projectId` 를 직접 줬다**(그 id 는 메모리에 있었다). **직접 주소는 안 걸러진다**:
  ```
  DesignSync(list_files, projectId:"931f4ef6-…")
  → ".Lumi_doc/design-requests.md", ".thumbnail", "Lumi v2 구조.dc.html", "Yeona Redesign.dc.html",
    "support.js", "uploads/…"(png·md 다수)
  ```
  ⚠️**감독 셸에서도 같은 방법이면 닿는다** — 「감독 셸로는 못 당긴다」는 `list_projects` 만 본 판정이다.
- ⚠️★**라이브 총 바이트는 모른다** — `list_files` 가 **경로만** 준다(size·etag 없음). ⇒ 「라이브와 바이트 일치」 검증(`comp-reimport` ④)의
  **대조값이 이 경로에는 없다**. 279,036 B 는 **로컬 정본**(09-06)이지 라이브 수가 아니다.
- 받은 것: `truncated: **true**` · 내용 **262,144 B**(= 256 KiB 정확히) · 끝이 `</html>` 아님 · `turn-6 · turn-5 · turn-4 · turn-3`
  (**turn-2 · turn-1 이 잘렸다**). 대조군으로 같은 프로젝트의 작은 파일(`.Lumi_doc/design-requests.md`)은 `truncated: **false**`
  ⇒ 그 깃발은 **진짜 캡**이지 잡음이 아니다.

## ⓓ 창 둘이면 닿는가 — **도구에 창이 없으니 못 닿는다**

- 로컬 정본 `_comp-import/live-Lumi-v2.dc.html` = **279,036 B** · 캡 **262,144 B** · 차 **16,892 B**.
- 수만 보면 「창 둘」이지만 ⓑ 가 답이다: **offset 이 거부된다** ⇒ 둘째 창을 **요청할 방법이 없다**.
- ⚠️게다가 라이브는 **더 크다**(새 turn 둘이 들어왔다) — 차 16,892 B 는 **옛 로컬 기준**이라 실제 부족분은 그보다 크다.

## 이어 붙이기는 왜 안 했나 — **겹침창이 반박했다**

```
node scratch/seam-check.mjs  (당김본 ↔ 로컬 정본)
turn-4 자리  당김본 150094 · 정본 917
겹침창 길이  100,580 chars
겹침창 같은가 false
  첫 어긋난 자리 35579 "min-width:0;height:118px;…" vs "height:118px;…"
```
⇒ ★**옛 turn 도 디자인이 고쳤다.** 잘린 앞부분 + 옛 정본을 이으면 **지어낸 정본**이 된다(메모리 ⑦ 규율). ⛔안 했다.
잘린 판본은 `_comp-import/` **밖**(스크래치)에 뒀다 — `findNewExport` 가 그걸 새 export 로 먹고 정본을 덮는다.

## 그래도 건진 것 (라이브 · 잘린 앞부분에서 **완전히** 읽힌 새 turn 둘)

`turn-6` · `turn-5` 는 `turn-4` **위**에 있어 **온전히** 들어왔다 ⇒ 이 수는 라이브 실측이다.

| 보드 | 폰 | 무엇 |
|---|---|---|
| `turn-6:6a`·`6b`·`6c` | 1·1·1 | 리포트 면 full · partial · 궁합 |
| `turn-6:6d` | 3 | 오늘 ② 대운 한 줄(`{daeun}` · 3 상태) |
| `turn-6:6e` | 0 | 층 12 규칙표 |
| `turn-5:5a`~`5g` | 2·2·2·1·0·2·0 | 타로 걸음 · 궁합 카드 2장 · 만세력 한 줄 · 상대 보기(`{signal0}`) · 합류 배지 · B-3 리포트 면 · 대조표 행 |

보드 **12** · 폰 **15** · `{r_*}` **12 / 12** · `{daeun}` **있다**.
★**로컬 정본은 두 판 뒤졌다** — `turn-5` 는 로컬에 **아예 없다**(B-3 회신 전의 판).

## 예상(`b38dfaf`) 대비 — ★**두 칸이 폭 밖**

| 축 | 예상 폭 | 실측(잘린 판 · 하한) | 판정 |
|---|---|---|---|
| 새 turn | **1 개** | **2 개**(turn-6 · turn-5) | ⛔폭 밖 |
| 새 보드 | +4 ~ +10 | **+12 이상** | ⛔폭 밖(위로) |
| 리포트 슬롯 | 10 ~ 12 / 12 | **12 / 12** | ✅안 |
| `{daeun}` | 44 / 44 | **있다** | ✅안 |

⇒ `§10-b` **8**(자기 예상 폭을 벗어남) 신호 — `0256` 에 든다. ⚠️둘 다 **잘린 판**이라 실제 수는 더 클 수 있다(한쪽 방향 하한이다).

## 지금 막힌 자리 · 푸는 길

1. **세션 재시작** — `claude_design` MCP 가 **세션 시작 때** 붙으므로, 다시 열면 `read_file`(offset/limit)이 산다 ⇒ 4창으로 당기고
   바이트 검증 뒤 `comp-reimport.mjs` 로 넣는다. ⛔이 파일을 **먼저 커밋했다**(실측 보존).
2. **Kenny 가 `.dc.html` 를 `_comp-import/` 에 놓는다** — `comp-reimport.mjs` ⓐ 가 그 경로를 이미 받는다.
3. (대안) 디자인이 컴프를 **256 KiB 미만 둘로** 저장하면 `DesignSync` 로도 읽힌다 — 이음매는 겹침창으로 검증한다.
