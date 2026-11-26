<!-- 하네스·감독·디자인·변경 이력 · 2026-11-27 옛 CLAUDE.md(CLAUDE.md.bak_1126)에서 줄 범위 61~72, 200~203 를 그대로 옮김. 본문의 상대 경로는 저장소 루트 기준. -->

## 하네스: Lumi 빌드/검증 팀

**목표:** 기획(`lumi-plan-v2.md`·`lumi-architecture-v4.md`) + 디자인(`design.md`)에 맞춰 구현하고, 모든 "done"을 실제 빌드/테스트 증거로 적대적으로 입증한다. **불변 6원칙**을 모든 변경에서 강제한다.

**트리거:** Lumi의 기능 구현·수정·리팩터·화면 디자인·출시 작업, "다시/재실행/업데이트/보완/이번엔 엔진만" 등 후속 요청 시 **`lumi-build`** 스킬을 사용하라. 단순 질문·단일 자명 편집·읽기 전용 조회는 직접 응답 가능.

**BMAD = 기획 전용** (`docs/bmad/`): PRD/아키텍처/에픽·스토리는 `bmad-*` 스킬로. 구현·QA 게이트는 이 하네스가 담당(BMAD `bmad-dev-story`/`bmad-quick-dev`로 코딩 금지).

**파이프라인:** idea → `superpowers:brainstorming` → BMAD plan(`docs/bmad/`) → 스토리별 구현(`lumi-build`) → 완료 전 검증.

**감독·디자인 (2026-09-28 · Cowork 폐지):** 갈림길(`.Lumi_doc/supervisor/README.md §10-b`)·웨이브 종료·디자인 필요/도착 시 **`lumi-direct`** 스킬로 코드 안 감독 `lumi-director` 를 부른다. 시안은 `lumi-designer` 가 **`lumi-design-studio`** 절차로 클로드 디자인 MCP 에 직접 쓴다. **Kenny 에게는 `lumi-direct` §4 Kenny 게이트(K1~K6)만 묻고**, 판정이 나오면 멈추지 않고 이어서 실행한다. **모델 배정(2026-09-30):** 감독·디자이너·qa-verifier·설계가 필요한 구현 = Opus / 보고서·캡처·게이트 실행·반입·작은 이월·이어받기 = Sonnet(Sonnet 코드 커밋은 Opus qa-verifier 가 반드시 검증) — 표는 `lumi-build`.


**변경 이력:** 2026-06-30~09-28 41행은 [_archive/202610/CLAUDE_변경이력.md](_archive/202610/CLAUDE_변경이력.md)로 옮겼다. 새 행은 거기에 추가한다.

- 2026-09-28 · 감독(Cowork) → 코드 안 감독(`lumi-director` 「케빈」 + `lumi-designer`, 스킬 `lumi-direct`·`lumi-design-studio`) · 디자인 MCP 직결 · Kenny 프롬프트 릴레이 0 · `deny-guard` 감독 소유 파일은 `lumi-director` 에게만 열림 · Kenny 게이트 K1~K6. 전문은 보관 파일 마지막 행.
