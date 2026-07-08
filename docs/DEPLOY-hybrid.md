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

## 자동 배포 (GitHub Actions — main push 시 백엔드+DB 자동 반영)

프론트(Vercel)는 이미 git 연동 자동배포. **Cafe24 백엔드+DB 도 `.github/workflows/ci.yml` 의
`deploy` 잡이 main push → CI(unit·php-lint·e2e) 통과 후 자동 처리**한다:
1. 백엔드 파일(`api/`·`content/`·`cron/`·`.htaccess`·`index.php`)만 스테이징 → **FTP(FTPS) 업로드**
   (`config.local.php` 는 절대 안 올림 · 프론트 파일은 Vercel 담당이라 제외).
2. **`api/migrate.php` 호출** → 서버 안에서 **멱등 마이그레이션**(누락 컬럼 `ADD COLUMN IF NOT EXISTS`).
   Cafe24 MariaDB 는 localhost 전용(원격 SQL 불가)이라 마이그레이션은 서버측에서만 가능 →
   이 엔드포인트가 그 역할. 응답 `{ok:true,...}` 아니면 CI 빨강.

### 최초 1회 설정 (사용자)
**A. GitHub Secrets** (Settings → Secrets and variables → Actions → New repository secret):
| Secret | 값 |
|--------|-----|
| `CAFE24_FTP_HOST` | FTP 호스트(예: `wemeetshop.mycafe24.com`) |
| `CAFE24_FTP_USER` | FTP 계정 |
| `CAFE24_FTP_PASS` | FTP 비밀번호 |
| `CAFE24_FTP_DIR` | 원격 배포 경로(끝 `/` 포함 · 예: `/www/lumi/`) |
| `CAFE24_MIGRATE_URL` | `https://wemeetshop.mycafe24.com/lumi/api/migrate.php` |
| `CAFE24_MIGRATE_TOKEN` | 긴 랜덤값(`openssl rand -hex 24`) |

**B. 서버 config.local.php** — `~/www/lumi/api/config.local.php` 에 아래 한 줄 추가(값은 위 `CAFE24_MIGRATE_TOKEN` 과 **동일**):
```php
'migrate_token' => '<CAFE24_MIGRATE_TOKEN 과 동일한 값>',
```

> **FTPS 미지원 시**: `ci.yml` 의 `protocol: ftps` → **`sftp` 우선**(TLS/SSH 암호화), 그래도 안 되면
> `ftp`(평문 — 비권장). 평문 ftp 는 FTP 비번·백엔드 소스가 네트워크에 노출된다.
> **스키마 변경 추가 시**: `sql/migrate.sql` 과 `api/migrate.php` 의 `LUMI_MIGRATIONS` 배열 **양쪽**에
> 컬럼추가 문장(`ALTER TABLE <lumi표> ADD COLUMN IF NOT EXISTS ...`)을 append 하면 다음 push 때 자동 반영.

### 보안 (구현·검증)
- migrate.php 는 **토큰 게이트**(hash_equals 상수시간 · 미설정 시 fail-closed 403).
- **컬럼추가 전용 화이트리스트**: Lumi 테이블(rooms·members·saved_people·reports·lumi_rate_limits)에
  `ADD COLUMN IF NOT EXISTS` 만 허용 → edurun 공유 테이블·파괴적 DDL 은 구조적으로 실행 불가.
- **멱등**: 매 배포 재호출해도 no-op → 안전. 응답에 접속정보·스택 미노출.

## 로컬/단독 하위호환
`config.js`(또는 apiBase) 없으면 클라는 **기존 상대경로**로 동작(회귀 0). `lumi-run`/Docker 로컬 개발 그대로.

## 미해결 부채
- **D3:** `report.php` create 레이트리밋 — 유료 리포트 공개 전 필수.
- **D5:** 폴링(2~3초)×방원수 → Cafe24 커넥션 압박. 성장기 티어업/CDN 검토.
- **예쁜 도메인(선택):** 검증 후 `lumi.wemeet.co.kr` 를 원하면 edurun 루트 `.htaccess` 에 Host 기반 rewrite 추가(edurun 프로덕션 변경 → 백업+테스트 필수).
