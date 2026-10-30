# ORDER_0026 — 포인터

**본문은 여기 없다.** 아래 파일을 읽고 지시대로 작업해라.

```
.Lumi_doc/supervisor/0026-order-reimport-attempt.md
```

읽은 뒤 **첫 줄에 그 파일의 경로와 바이트 크기를 적어라.** 못 읽었으면 못 읽었다고 적어라 — **채우지 마라.**

## 보고를 어디에 쓰나

| | |
|---|---|
| **본문** | `.Lumi_doc/supervisor/0027-report-*.md` |
| **영수증** | `.bridge/reports/REPORT_0026.md` — 본문 경로 + 바이트 크기 한 줄 |

**둘 다 `.part`로 쓰고 이름을 바꿔라.**

## 이 회차의 핵심 — 재임포트

`claude_design` **읽기 3종을 승인했다**: `list_projects` · `list_files` · `read_file`.
디자인 원본 `Yeona Redesign.dc.html`을 가져와 `_comp-import/live-Yeona-Redesign.dc.html`에 덮어써라.

- **덮어쓰기 전 크기를 재라. `< 400,000`이면 멈추고 적어라**(옛 사본 함정 · 정본 434,324 B)
- 성공하면 `node tools/comp-arrival.mjs --path=windows` 1회 + **reduced-motion 값이 `180`인지 `200`인지**
- 되면 `0014`·`0016`을 닫아라
- **실패하면 오류 원문 그대로.** 우회하지 마라
- **쓰기 도구는 부르지 마라** — 12개 전부 `deny`다(셋째 트랙 자동 접촉 = 정지 조건 2)

## 금지

`13g` 구현 · `13f` 진입 배선 · R3 재정의 착수 · `RC10` 발신 · `sql`·`api`·`web/poller.js` 접촉 · `git push` · `git add -A`.
규약은 `.bridge/README.md`.
