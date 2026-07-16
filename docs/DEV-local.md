# 로컬 개발 실행 (php/MySQL 불필요)

Cafe24 PHP 백엔드(`api/*.php`)는 로컬에 php+MySQL 설치·연동이 번거롭다. 방 생성/합류/폴링과
유료 리포트 퍼널을 로컬에서 확인하려면 **목(mock) 백엔드가 내장된 개발 서버**를 쓴다.

## 실행

```bash
npm run dev          # http://127.0.0.1:5178
npm run dev -- --port 3000   # 포트 변경
```

브라우저에서 `http://127.0.0.1:5178` 열기. 한 프로세스가:
- 정적 클라이언트(`public/`·`web/`·`engine/`·`content/`·`i18n/`·`locale/`)를 서빙하고
- `/api/*.php` 요청을 **인메모리 목 백엔드**(`tools/mock-api.mjs`)로 처리한다.

같은 출처라 `apiBase=''`(기본) 그대로 동작 — `public/config.js` 없어도 됨(서버가 빈 설정 주입).

## 무엇이 되나

| 흐름 | 로컬 목 동작 |
|---|---|
| 방 만들기 / 혼자 시작 (`room.php create`) | `{roomId, code}` 발급, 대기실·참여코드 노출 |
| 합류 (`room.php join`) | code/roomId 로 합류, 멱등 재합류, pair≤2·party≤12 상한 |
| 폴링 (`room.php get`) | 로스터·ttl·nextPollMs 반환 |
| **유료 리포트** (`report.php`) | **dev 규약상 항상 `paid`** → 결제 없이 유료 리포트 풀본문 확인 |
| 사람 저장 (`save.php`) | 관대한 성공 스텁 |

- 상태는 프로세스 인메모리(서버 재시작 시 초기화). 방 TTL 6h.
- 이건 **개발 도구** — 배포 산출물 아님. 프로덕션 백엔드 진실은 `api/*.php`(Cafe24, 불변).
  목은 화면 흐름 확인용이라 PHP 결정론·프라이버시·PG 서명 로직을 100% 복제하지 않는다.

## 배포된(Vercel) 환경에서 유료 리포트를 열려면

로컬이 아닌 **배포 프리뷰**에서 유료 리포트를 결제 없이 확인하려면, Cafe24 백엔드
`api/config.local.php` 에 `'app_env' => 'dev'` 를 설정하고 `npm run deploy` 한다. 그러면
`report.php` 의 mock 결제 승격 seam(`callback&mock=1`)이 활성화돼 기존 퍼널이 paid 로 완료된다.
**출시 전 반드시 제거**(무료 해금 방지 · `report.php` 주석의 dev 게이트 참조).
