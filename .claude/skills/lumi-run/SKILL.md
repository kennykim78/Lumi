---
name: lumi-run
description: Launch the Lumi web app locally and confirm it serves — a static server for the client (public/ + web/ + engine/ ESM) and php -S for the PHP API (api/). Use when asked to run, start, serve, or smoke-test the Lumi app, or to verify a change in the running web. Native (React Native) is a later migration stage, not this.
---

# Running Lumi locally (웹 우선)

Lumi Phase 0/1은 **Cafe24 PHP 웹앱**이다: 정적 클라이언트(`public/`·`web/`·`engine/` ESM 모듈) + 얇은 PHP 백엔드(`api/`). 데일리·궁합·보드는 **클라이언트 engine JS가 계산**(백엔드 불필요), 파티만 PHP REST + 폴링.

## 정적 클라이언트 (engine/web/public — PHP 불필요)

`engine/`은 빌드리스 ESM이라 정적 서버 하나면 화면이 뜬다(데일리·궁합은 백엔드 없이 동작):

```bash
php -S localhost:8000 -t .      # php 있으면(아래 PHP API와 동시 서빙)
# 또는 php 없이:
npx serve .                     # 또는 python -m http.server 8000
```
- `http://localhost:8000/public/index.html`(상황 홈) · `/public/join.html`(무설치 합류).
- 노출 텍스트는 전부 `t()` 키 → `i18nClient`가 `i18n/{locale}.json` 로드.

## PHP API (api/ + cron + MySQL)

```bash
php -S localhost:8000 -t .      # api/*.php 동작(라우트: /api/room.php?action=create …)
mysql < sql/schema.sql          # 최초 1회 스키마(rooms·members·saved_people·reports)
```
- ⚠️ **이 개발 머신엔 php·mysql이 PATH에 없을 수 있음**(확인됨). 그 경우 api/ 트랙은 (a)PHP+MySQL 설치 (b)Docker(php:apache + mysql) (c)Cafe24 직배포 원격 검증 중 택1. **engine/·web/·public/ 트랙은 php 없이 전부 검증 가능.**
- `api/db.php` 접속정보는 `api/config.local.php`(gitignore) 또는 env. 절대 평문 커밋 금지.
- 파티는 **WebSocket 없음 → 폴링**: 호스트가 `api/room.php?action=get&roomId=...`를 2~3초 간격 호출. 전체 스캔 금지(방 1개만).

## 스모크 시퀀스

1. 서버 기동 → `public/index.html` 상황 홈 진입(😊심심 🤝친목 🍺모임 ❤️소개팅 💼회사).
2. 솔로: "오늘" → 클라 `engine.generateDaily`(백엔드 0). 2인: `couple` → `engine.generatePairwise`.
3. 파티: 호스트 `api/room.php?action=create` → code → 참가자 `public/join.html?room=` → `action=join` → 호스트 폴링 `action=get` → `engine.generateBoard`.
4. 같은 입력 재진입 → 캐시 동일(불변 #3).

## Notes

- dev 서버는 **별도 백그라운드 셸**(`&&` 체이닝 금지).
- "빌드/검증만"이면 서버 대신 `lumi-qa`(+ `php -l`) / 엔진은 `npm test`.
- 그린필드: `public/`·`api/`가 없으면 첫 일은 실행이 아니라 스캐폴딩(`lumi-build` B1).
- **네이티브(RN)는 마이그레이션 단계** — 그때 `engine/`·`content/`·`i18n/`·`api/` 재사용, `web/`만 RN UI로 교체(`npx expo`는 그 단계의 일).
