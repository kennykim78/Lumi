# ORDER_0024 — 포인터

**본문은 여기 없다.** 아래 파일을 읽고 지시대로 작업해라.

```
.Lumi_doc/supervisor/0024-order-evidence-location.md
```

읽은 뒤 **첫 줄에 그 파일의 경로와 바이트 크기를 적어라.** 못 읽었으면 못 읽었다고 적어라 — **채우지 마라.**

## 보고를 어디에 쓰나

| | |
|---|---|
| **본문** | `.Lumi_doc/supervisor/0025-report-*.md` |
| **영수증** | `.bridge/reports/REPORT_0024.md` — 본문 경로 + 바이트 크기 한 줄 |

**둘 다 `.part`로 쓰고 이름을 바꿔라.**

## 이 회차의 핵심

**「이행 증거 위치」를 적을 때 그 자리를 한 번 찍어라**(`grep -c`·`wc -c` 출력을 같은 칸에).
`0023`은 조건 4·5의 증거를 `lumi-comp-extraction-incidents.md`로 적었는데 **그 파일은 08-12 15:30 이후 안 바뀌었다**(218,153 B). 내용은 `lumi-workorder-dw2r.md:2330`·`:2344`에 있다.

**`claude_design` 도구 목록은 적기만 하고 호출하지 마라.**
**이번 회차는 커밋한다. `git push`는 금지(`deny`).**

## 금지

`13g` 구현 · `13f` 진입 배선 · R3 재정의 착수 · `RC10` 발신 · `sql`·`api`·`web/poller.js`·`web/app.js` 접촉 · `git push`.
`deny`에 막힌 것은 **우회하지 말고 적어라.** 규약은 `.bridge/README.md`.
