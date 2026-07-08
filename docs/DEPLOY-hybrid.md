# Lumi 하이브리드 배포 가이드 (Vercel 프론트 + Cafe24 PHP/DB 백)

edurun(hevoca)이 쓰는 동일 Cafe24 계정(`wemeetshop`, 뉴아우토반 일반형)에 **충돌 없이** 공존.
코드 seam은 구현·검증 완료(회귀 0). 아래는 **사용자가 콘솔에서 실행**하는 배포 절차.

## 확정 배치 (일반형 제약 반영)
일반형은 ① 도메인별 **연결폴더 지정 불가**(독립 docroot 불가) ② **MariaDB 1개**(=계정명)만 제공.
→ 이에 맞춘 확정안:

| 항목 | 값 |
|------|-----|
| **Lumi 위치** | 서브폴더 `~/www/lumi/` (edurun 루트 `~/www` 아래 공존) |
| **접속 URL** | `https://wemeetshop.mycafe24.com/lumi/` |
| **apiBase (Vercel)** | `https://wemeetshop.mycafe24.com/lumi` |
| **DB** | `wemeetshop` MariaDB **공유** (Lumi 테이블 rooms·members·saved_people·reports 는 edurun 과 이름 안 겹침 → 안전) |
| **config 위치** | `~/www/lumi/api/config.local.php` + Lumi `.htaccess` deny 로 보호 |
| **edurun** | **무접촉** (루트 그대로) |

> `lumi.wemeet.co.kr` 서브도메인은 지금 쓰지 않는다 — 연결폴더 지정이 안 돼 그 도메인은 edurun 루트만 가리킴(무의미). 예쁜 도메인은 검증 후 폴백(edurun 루트 .htaccess Host 기반 rewrite)으로 별도 추가.

## 구조 요약
- **Vercel(정적):** `public/` `web/` `engine/` `i18n/` `content/` `locale/` — git 연동 자동배포.
- **Cafe24(`~/www/lumi/`):** `api/` `content/` `.htaccess` `index.php` + 공유 `wemeetshop` DB.
- **연결:** Vercel `config.js` 의 `apiBase` → `roomClient`/`savedPeople`/`reportClient` 가 Cafe24로 fetch. `content`/`i18n` 은 Vercel same-origin 정적. PHP는 CORS 화이트리스트로 Vercel origin만 허용.

## 배포 순서 (체크리스트)

### A. Cafe24 (백엔드)
1. **[U3] DB** — Cafe24 **[나의서비스관리 → MySQL/DB 관리(웹어드민)]**.
   - 별도 DB 생성 버튼이 있으면 → `lumi` DB/유저 생성(더 깔끔). config `dbname`/`user`=`lumi`.
   - **일반형 기본(DB 1개뿐)** → `wemeetshop` DB **공유**. config `dbname`/`user`=`wemeetshop`, `pass`=edurun 과 동일한 계정 DB 비번. (테이블 미충돌로 안전)
2. **폴더 생성** — FTP로 `~/www/lumi/` 생성.
3. **config 작성** — `~/www/lumi/api/config.local.php`:
   ```php
   <?php return [
     'host'=>'localhost','port'=>3306,
     'dbname'=>'wemeetshop','user'=>'wemeetshop','pass'=>'<edurun DB 비번>',
     'charset'=>'utf8mb4',
     'cors_allowed_origins'=>['https://<Vercel 프로덕션 도메인>'],
     // app_env 미설정 = production (모의결제 차단)
   ];
   ```
   ※ `lumi_config/`(웹루트 밖) 폴더는 **만들지 않는다** — 서브폴더에선 그 경로가 edurun `~/www` 안이라 오히려 노출. `api/` 안 + `.htaccess` deny 가 정답.
4. **스키마 import** — `sql/schema.sql` 을 해당 DB에 import (`CREATE TABLE IF NOT EXISTS` — edurun 테이블 무접촉).
5. **파일 업로드** — `~/www/lumi/` 에 `api/` `content/` `cron/` `.htaccess` `index.php`. **`public/web/engine/i18n/locale/sql/docs/.Lumi_doc` 는 올리지 않음**(API-only).
   - ⚠️ **`cron/cleanup.php` 는 필수** — [api/room.php:16](../api/room.php#L16) 이 `require_once ../cron/cleanup.php`(lazy cleanup) 하므로 없으면 room.php 가 500. (`.htaccess` 가 웹 직접호출은 403 차단하지만 PHP require 는 파일시스템이라 정상 동작.)
   - ⚠️ **`api/config.local.php`(로컬 Docker용)는 올리지 않음** — 서버엔 3번에서 별도 작성.
6. **[U5] cron(선택)** — 여유 있으면 `php ~/www/lumi/cron/cleanup.php` 주기 등록. 없어도 됨(room.php lazy cleanup 주력).
7. **SSL** — `wemeetshop.mycafe24.com` 은 edurun이 이미 HTTPS 사용 중이라 인증서 있음(없으면 무료 SSL 발급). `.htaccess` 가 HTTP→HTTPS 301 강제.
8. **스모크**:
   - `https://wemeetshop.mycafe24.com/lumi/api/room.php` → JSON
   - `.../lumi/api/config.local.php` → **403**
   - `.../lumi/` → `{"ok":true,"service":"lumi-api"}`
   - **[M2]** `api/room.php` 가 소스 아닌 **실행 결과(JSON)** 반환 = PHP 핸들러 정상.

### B. Vercel (프론트)
9. **[D2] config.js 주입** — 빌드리스라 gitignored `public/config.js` 가 저장소에 없음. 프로덕션 apiBase 주입(택1):
    - **(권장)** Vercel env `LUMI_API_BASE=https://wemeetshop.mycafe24.com/lumi` + **Build Command**:
      `echo "window.LUMI_CONFIG={apiBase:'$LUMI_API_BASE'};" > public/config.js`
    - 또는 `public/config.js` 를 gitignore 예외로 커밋(apiBase 는 공개 URL, 비밀 아님). 단 로컬은 빈값 유지 필요 → env 방식이 깔끔.
10. **[U6] 라우팅** — `vercel.json` 구성 완료(catch-all rewrite 없음, `/`→`public/index.html`). 추가 작업 불필요.
11. **배포** — git push → 자동배포.
12. **CORS 확인** — 3번 config 의 `cors_allowed_origins` 에 **실제 Vercel 프로덕션 도메인** 반영 확인. (프리뷰 도메인은 매번 달라 화이트리스트 불가 → 프리뷰는 apiBase 빈값=로컬 테스트로.)

### C. E2E 검증
13. Vercel 프론트에서: 방 생성/합류(→Cafe24 `/lumi/api/room.php`, CORS 통과) · 사람 저장(save.php) · 리포트(report.php) · content/i18n 은 Vercel same-origin 로드(네트워크 탭 origin 확인).

## edurun 공존 안전장치 (구현·검증됨)
- **DB:** 공유하되 테이블명 **완전 무충돌**(users·balances… vs rooms·members…). `CREATE TABLE IF NOT EXISTS` + 각자 자기 테이블만 CRUD.
- **파일:** `~/www/lumi/` 폴더 분리. edurun 루트 `.htaccess` 는 실파일(`/lumi/api/*.php`)을 as-is 서빙 → Lumi 직접호출 정상. 없는 경로만 edurun 404로 흘러 무해(API-only).
- **시크릿:** `config.local.php` 를 Lumi `.htaccess` basename deny(재귀) 로 차단(security-auditor CLEAN).
- **CORS:** 정확매칭 화이트리스트, `*`/credentials 없음.

## 자동 배포 (GitHub Actions — main push 시 백엔드+DB 자동 반영 · SSH)

프론트(Vercel)는 이미 git 연동 자동배포. **Cafe24 백엔드+DB 도 `.github/workflows/ci.yml` 의
`deploy` 잡이 main push → CI(unit·php-lint·e2e) 통과 후 SSH 로 자동 처리**한다:
1. 백엔드(`api/`·`content/`·`cron/`·`.htaccess`·`index.php`) + `sql/migrate.sql`·`sql/apply-migrations.sh`
   만 스테이징 → **scp 업로드**(`config.local.php` 는 안 올림 · 서버 것 보존 · 프론트는 Vercel 담당).
2. **`sql/apply-migrations.sh` 를 SSH 로 실행** → 서버에서 `mysql < sql/migrate.sql`(멱등 ·
   `ADD COLUMN IF NOT EXISTS`). DB 접속정보는 서버 `api/config.local.php` 에서 읽어 CI 에 비번을 두지 않는다.

> **왜 SSH(scp+mysql)인가**: 배포 서버엔 **rsync·php CLI 가 없고 mysql 만 있다**. MariaDB 는 localhost
> 전용(원격 SQL 불가)이라 마이그레이션은 SSH 세션 안에서만 가능. 그래서 파일=scp, DB=mysql 직접.

### 최초 1회 설정 (사용자)
**GitHub Secret 1개만** (Settings → Secrets and variables → Actions → New repository secret):
| Secret | 값 |
|--------|-----|
| `CAFE24_SSH_KEY` | SSH 개인키 **전체 내용**(`~/.ssh/cafe24_hevoca.pem` = edurun 과 동일 키, `-----BEGIN … END-----` 포함) |

> 호스트·유저·포트·경로(`wemeetshop.mycafe24.com` / `wemeetshop` / `22` / `~/www/lumi`)는 비밀이 아니라
> `ci.yml` 의 `deploy.env` 에 **고정**돼 있다. 값이 바뀌면 거기만 수정. 키만 넣으면 다음 push 부터 자동 배포.

> **스키마 변경 추가 시**: `sql/migrate.sql` 에 컬럼추가 문장(`ALTER TABLE <lumi표> ADD COLUMN IF NOT EXISTS …`)
> 을 append 하면 다음 push 때 자동 반영(멱등). 별도 서버 작업 불요.

### 보안·안전
- **SSH 키 인증**(비번 평문 전송 없음). 키는 GitHub Secret 으로만·CI 로그 마스킹.
- **파괴적 변경 0**: `migrate.sql` 은 컬럼추가(`IF NOT EXISTS`)만 → 멱등·재실행 안전·edurun 테이블 무접촉.
- **scp 는 삭제 안 함**: 서버 `config.local.php`·기존 파일 보존(스테이징에 없어도 지워지지 않음).
- DB 비번은 **서버 config 에서만** 읽음(CI 에 미보관).

## 로컬/단독 하위호환
`config.js`(또는 apiBase) 없으면 클라는 **기존 상대경로**로 동작(회귀 0). `lumi-run`/Docker 로컬 개발 그대로.

## 미해결 부채
- **D3:** `report.php` create 레이트리밋 — 유료 리포트 공개 전 필수.
- **D5:** 폴링(2~3초)×방원수 → Cafe24 커넥션 압박. 성장기 티어업/CDN 검토.
- **예쁜 도메인(선택):** 검증 후 `lumi.wemeet.co.kr` 를 원하면 edurun 루트 `.htaccess` 에 Host 기반 rewrite 추가(edurun 프로덕션 변경 → 백업+테스트 필수).
