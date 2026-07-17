# design-handoff — 디자인 핸드오프 통합 디렉터리 (작업지시서 v5 §A)

클로드 디자인(claude.ai/design) ↔ 코드베이스 사이 **화면 단위 핸드오프 산출물**을 여기로 통일한다(§A-2).
"실화면과 다른 디자인" 문제를 ① 실캡처 첨부 ② brief(섹션·카피·금지사항 고정)로 방지한다.

## 표준 루프 (화면 1개 단위)

```
1. [Claude Code] 실캡처 + brief 스켈레톤 자동 생성:
     node tools/handoff.mjs '<screen>'           (진입 화면 = 폼 상태)
     node tools/handoff.mjs '<screen>' --reveal  (★결과 화면 = 폼 자동 기입·제출 후 캡처)
   ※ 컴프 결과 화면(3a·3c 등)은 반드시 --reveal — 없으면 진입 폼만 찍혀 요청과 무관한 시안이 나온다.
   ※ brief 는 [data-comp-pending] 블록을 최상단에 "요청 초점"으로 자동 명시한다.
   → .Lumi_doc/design-handoff/<screen>/current.png (430px 풀페이지)
   → .Lumi_doc/design-handoff/<screen>/brief.md    (실섹션 순서·실 t() 카피·금지사항)
2. [Kenny] 클로드 디자인에 붙여넣기 = 마스터 프롬프트(../yeona-claude-design-prompt.md)
     + current.png 첨부 + brief.md 본문. ★ 실화면 첨부가 "다른 내용 디자인" 방지 핵심.
3. [Kenny] 산출물(HTML/PNG)을 design-handoff/<screen>/comp.* 로 저장.
4. [Claude Code] comp 읽고 구현(토큰 SSOT 준수) → 같은 앵글 재캡처 → comp 와 나란히 검수.
```

### MCP 경로(정정 2026-07-08 · §A)
클로드 디자인은 **공식 MCP 서버**를 제공한다:
```
claude mcp add --scope user --transport http claude-design https://api.anthropic.com/v1/design/mcp
```
등록 후 **`/design-login` 필수**(미인식 최다 원인) · 확인 `claude mcp list` · `/design-sync` 로 tokens.css·
컴포넌트를 동기화하면 시안이 yeona 실토큰 위에서 생성된다. MCP 불안정 시 위 **파일 핸드오프가 폴백**
(P1~P4b 에서 검증된 경로).

## 디렉터리 구조

```
design-handoff/
  README.md                     ← 이 문서
  <screen>/                     ← 화면별(couple-s-date · today · curious · people …)
    current.png                 ← handoff.mjs 자동 캡처(구현 전 실화면)
    brief.md                    ← handoff.mjs 자동 생성(첨부용)
    comp.*                      ← 클로드 디자인 산출물(수기 저장 · HTML/PNG)
```

## 기존 산출물 위치(참고)
- P1~P4b 마스코트 리디자인 핸드오프 번들: `../Yeona Claude 디자인 제작-handoff/yeona-claude/`
  (Claude Design Export "Send to local coding agent" 경로 · 14화면 .dc.html). 신규 화면은 이 디렉터리로.

## 원칙(모든 comp 반영 시 · 리브랜딩 3대 가드)
- 토큰 SSOT(인라인 hex 0) · 색 역할 분리(§9 band=데이터·situation=배경·mascot=일러스트) ·
  표시 계층만(엔진·시드·`lumi:*`·GA4·기존 클래스 접두 무변경) · 시각화 전속(같은 시각화 3곳 금지).
