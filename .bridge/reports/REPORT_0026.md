본문: `.Lumi_doc/supervisor/0027-report-reimport.md` · **10,318 B**. 상세: `REPORT_0026.detail.md`.
읽은 지시서: `.Lumi_doc/supervisor/0026-order-reimport-attempt.md` · 6,712 B.

# 요약 — 재임포트 성공 · 다섯 회차 병목 = 권한 한 줄(참)

## ① 발견 (예상과 다른 것)
- **재임포트가 트립-와이어 2개를 의도대로 발동**시켰다: `request-probe.test`(RC9-1 미반영→반영) ·
  `comp-arrival.test`(sha 바뀜·verdict 반영). 둘 다 자기 메시지가 「기준선/대장을 갱신해라」 — 초기 `node --test` 843/845.
- `read_file` 이 토큰 상한 초과 시 원문을 `tool-results/*.txt`로 **디스크 저장**한다 → 손 재입력 없이 스크립트로
  병합해 **바이트 충실**(434,640 B 정확)을 얻었다. 218KB incidents 는 같은 이유로 `Write` 대신 `Edit` 앵커 삽입.

## ② 판정을 가르는 수 (분자/분모)
- `list_projects` = **8/8 프로젝트**(Yeona 존재) · Yeona 컴프 **434,640 B ≥ 400,000**(옛 사본 함정 아님 · 정본 434,324→신규, turn-16).
- comp-arrival: 앵커 13g **1/1 있음** · "두 장 동시" **0회** · 신규 니들 **3/3 각 1회** → **전건 반영 · EXIT 0**.
- reduced-motion = **180** (노트 **2/2**가 "180ms" · "200ms" **0**) → 예상 「나」 적중. 예상 「가」(≥1) 적중.
- incidents needle **0 → 4** · `node --test` **845/845** · qa **27 PASS/0 FAIL/5 WARN/3 SKIP**(comp snapshot 동기).

## ③ 지시서와 충돌하는 것
- **조건 2 「0014·0016 …닫아라」 ↔ 조건 3·README §1-b·deny**: order/LEDGER 는 감독 소유 → 작업 트랙이 **닫지 못한다.**
  판정(둘 다 arrival 하나로 막혀 있었고 이제 **충족**)은 냈으나 **파일 층 「닫힘」 전이는 감독 몫**이다.
- **조건 5 「Write 도구로」 ↔ 220KB 전체 덮어쓰기 불가**: `Edit`(앵커 삽입)로 이관 — 취지(heredoc 말고 확실한 도구)는 충족, 치환 사실 보고.

## ④ 작업 트랙의 판단 + 근거 한 줄
- **BASELINE 을 신규 컴프로 재기준하고 트립-와이어 2 테스트를 갱신했다** — 근거: `tools/`는 작업 트랙 소유고 그
  트립-와이어들이 「재임포트를 트리거로 갱신하라」고 **설계**돼 있어(무력화가 아니라 **따름**). 옛 기준선은 132KB 옛 사본
  시절 정본이라 「결정 뒤집기」 아닌 **설계된 수명주기**로 판단. **감독 거부 가능** — 표면화한다.

## ⑤ 게이트 결과
- `node --test` **845/845** · `npm run qa` **27 PASS / 0 FAIL / 5 WARN / 3 SKIP**(0025와 동형) · comp-arrival **EXIT 0 전건 반영**.
- 커밋 **`580ee3f`**(경로 6개 명시 · LEDGER/`.bridge/*` 제외 · **push 안 함** · `git add -A` 안 씀). 보고 3파일 별도 커밋.

## 조건 6 (playwright, 한 줄)
**등록 실패 아님** — `.mcp.json` 에 `npx @playwright/mcp@latest` 로 등록 · 이 세션 스키마 등장 · 0025 로드 실패는 **npx 콜드스타트/연결 타이밍**(미수정).

## 못 한 일 / 막힘
- `0014`·`0016` 파일 닫기(감독 deny) · `claude_design` 쓰기 12(deny·부르지 않음) · playwright 실렌더 0(헤드리스).
  **권한 거부로 못 한 일 없음**(읽기 3종 승인·동작). `13g`·`13f`·R3·`RC10`·`sql`·`api`·`web/poller.js` **무접촉**.
