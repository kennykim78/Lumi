---
name: lumi-screens
description: Capture every key Lumi screen at a mobile viewport for design.md UI/UX review, using the Playwright MCP browser against the locally-served web app. Use when asked to screenshot the app, do a design/UI review, verify redesigned screens, or compare layout against design.md. Pairs with lumi-run (the web must be serving locally).
---

# Lumi screen capture & design.md review (웹)

실행 중인 Lumi 웹앱을 폰 뷰포트로 핵심 화면마다 몰아가며 스크린샷하고, **`.Lumi_doc/design.md` 대비** 레이아웃 리뷰 요약을 낸다. Lumi는 진짜 웹앱이라 **Playwright MCP가 실제 페이지를 그대로 구동**한다(네이티브 시뮬레이터 불필요 — 웹-우선의 이점). 성능/콘솔/접근성이 목적이면 Chrome DevTools MCP.

## 0. 전제
- 웹 서빙 중: `lumi-run`(`php -S localhost:8000 -t .` 또는 `npx serve .`). 솔로/궁합 화면은 PHP 없이도 뜬다(클라 engine). 파티 화면은 `api/` 필요.
- Playwright MCP 도구(`browser_navigate`·`browser_take_screenshot`·`browser_resize`·`browser_evaluate`·`browser_click`·`browser_type`). 없으면 IDE 리로드로 `.mcp.json` 서버 연결·승인.

## 1. 폰 뷰포트
```
browser_resize  width=390 height=844      # iPhone 12/13/14 logical px
```

## 2. 온보딩 우회 — 게이트 라우트 도달
라우트는 완료된 user를 가정. baseURL 이동 후 `browser_evaluate`로 localStorage 시드(실제 키는 `web/app.js`/userStore 모듈에서 확인 — 아래는 플레이스홀더):
```js
() => localStorage.setItem('lumi_user', JSON.stringify({
  id:'screens-demo', country:'KR', language:'ko', mode:'general',
  birth:'1995-03-01', ageVerified13plus:true, createdAt:'2026-07-01T00:00:00Z' }));
```

## 3. 캡처 목록 — 각 화면 navigate + screenshot
| 화면 | URL / action | filename |
|---|---|---|
| 상황 홈 | `/public/index.html#/` | `01-home.png` |
| 오늘(운세·케미·대화거리) | `#/today` | `02-today.png` |
| 2인 궁합 | `#/couple` | `03-couple.png` |
| 파티 보드 | `#/party/<roomId>` | `04-board.png` |
| 공유카드(9:16) | `#/share` | `05-share.png` |
| 무설치 합류 | `/public/join.html?room=demo` | `06-join.png` |

## 4. 각 샷을 design.md 대비 점검
- **단일 CTA 색:** 인터랙티브는 `--color-primary #5A6BC4`만 — 다른 액센트 금지.
- **band 토큰:** good/mid/caution §2.2 파스텔(원색·형광 ❌), 경계 67/34.
- **타입:** 본문 16/1.6, 점수 크고 얇게, 숫자 `tabular-nums`. 감성: 그림자 대신 1px hairline + surface 톤차이(`elevation.soft` 화면당 1곳).
- **i18n:** 한국어 라벨이 `t()`로 렌더·줄바꿈 정상(하드코딩 의심 시 `lumi-contract`).
- **접근성:** 본문 대비 AA 4.5:1, 터치 ≥48px, 의미는 색+기호(band 색+숫자).
- (광고는 검증기 생략 — 네이티브 단계.)

## 5. 보고
압축 테이블: 화면 → pass/issue → 한 줄 노트 + 파일명 + 알려진 `file:line`. **실제로 캡처해 보지 않고 맞다고 주장하지 않는다**(반-할루시네이션 요점).

## Notes
- 모든 샷 390×844 고정. 웹 레이어 — 네이티브 표면은 마이그레이션 단계.
