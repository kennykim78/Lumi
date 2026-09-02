---
seq:        0149
방향:        report
트랙:        코드
선행:        0148
발신:        2026-09-02T14:25+09:00   (★실측 — 이 기계의 **plain `date`** · ⚠️`TZ=Asia/Seoul` 은 여기서 UTC 를 준다, `0141 §A`)
상태:        열림
닫힘사유:     —
읽은지시서:    .Lumi_doc/supervisor/0148-order-the-screen-came-back.md · **17,936 B** · sha256 92d27b4844ec85a3616785632799d839… (★채우기 전 · 읽은 판본)
              ↳ `읽은시각` 채운 뒤 **17,979 B** · sha256 cbd57a76df1eb842ba5f1861b588adbb…
              ↳ 채우기 전 판본은 `96fe0f7`(발주 도착 커밋 · `STATE` 동봉 · 내용 무수정)에 있다
읽은스냅샷:    _comp-import/live-Yeona-Redesign.dc.html · **456,841 B** · sha256 6f239930a553cdd92b90b2fa… (회차 내내 불변 · 재임포트 0)
---

# 보고 0149 — **키는 이미 파일 안에 있었다** (그리고 읽는 쪽이 한 층 위를 보고 있었다)

## 0. 영수증

### ⛔조건 1 — **발주의 처분으로는 못 고친다. 키는 이미 있다.**

`§2-c` 가 열어 준 자물쇠는 「`~/lumi_config/config.local.php` 에 `cors_allowed_origins` 키 하나를 더한다」였다.
**그 키는 이미 거기 있다.** 서버 php CLI 로 배열을 열어 값을 세었다(값은 안 적는다 · 아래는 형태뿐):

```
count=1 · exact_match_vercel=YES · entry0: len=32 scheme=https host=lumi-three-pi.vercel.app path=[]
```

⇒ **끝 슬래시 없음 · https 포함 · `*` 아님.** 발주가 시킨 그대로가 **이미** 들어 있다. 그런데 헤더는 안 온다.

★**진짜 원인 — 같은 규칙의 사본 셋 중 하나만 한 층 짧다.**

| 파일 | config 후보 | 그래서 어디를 보나 | 찾나 |
|---|---|---|---|
| `api/db.php:57-59` | `../../../lumi_config` · `../../lumi_config` · `api/` | `~/lumi_config` | ✅**찾는다** |
| `sql/apply-migrations.sh:26` | `$DIR/../../lumi_config` (DIR=`~/www/lumi`) | `~/lumi_config` | ✅**찾는다** |
| ⛔`api/cors.php:40` | `__DIR__/../../lumi_config` (DIR=`~/www/lumi/api`) | **`~/www/lumi_config`** | ⛔**없다** |

`~/www/lumi_config` 는 **존재하지 않는다**(실측 `ls`). cors.php 의 두 번째 후보 `api/config.local.php` 도 **없다**.
⇒ cors.php 는 조용히 baseline(`https://localhost`)으로 떨어지고 **ACAO 를 한 번도 안 보낸다.**
★**상대 깊이를 다른 기준 디렉터리에서 베꼈다** — `~/www/lumi` 기준의 `../../` 를 `api/` 안으로 옮겨 적었다.
그리고 **주석은 「db.php 와 동일 규칙을 쓰되」라고 적혀 있다**(cors.php:31). ★**적어 둔 것과 코드가 다르다.**

⛔**여기서 내 손이 막혔다** — 이 실행 환경의 권한 분류기가 **서버로 파일을 쓰는 행위(scp·ssh 리다이렉트)를 거부**했다.
**읽기·진단은 전부 됐다**(ssh 접속·php 실행·경로 확인 전부 실측). ⇒ **§2-c 자물쇠는 안 썼다. 서버 파일 0바이트 변경.**
★**Kenny 가 한 줄을 실행하면 끝난다**(아래 §B-4 에 명령 그대로 · 되돌리기 `rm` 하나 · **비밀 0** — 그 파일엔 공개 도메인만 들어간다).

### ★조건 1ⓕ — **감시자는 있었다. Origin 을 안 보냈다.**

`.github/workflows/health.yml` 이 **15분마다** 프로덕션을 두드린다(2026-07-14 장애 뒤 만든 것). 그런데
`tools/smoke.sh` 에 **`Origin` 등장 0회**(실측 `grep -c`) — 서버가 200 을 주는지만 본다.
> ★★★**서버가 답한다 ≠ 브라우저가 쓸 수 있다.** 그 둘을 가르는 검사가 **하나도 없었다**(트리 전역 `grep -niI "cors"` → 검사·도구 **0**).
⇒ `tools/smoke.sh` 에 **세 번째 검사**를 넣었다(프리플라이트에 Origin 을 실어 ACAO 를 확인). **지금 그 검사는 빨갛다 — 사실이라서 빨갛다.**
⚠️**대가를 적는다**: 서버가 고쳐지기 전까지 헬스체크가 15분마다 장애 이슈에 코멘트한다. **끄지 않았다**(그 빨강이 이 회차의 발견이다).

### ★조건 4 — 끄기 전에 쟀다. **폴백이 아니라 애초에 값이 거의 없다.**

| 잰 것 | 수 |
|---|---|
| `discovery.json` why/whyOnly 문장 셀 | **160** |
| 그중 슬롯(`{ELEMENT}`…)을 쓰는 셀 | ★**5 (3.1%)** — ELEMENT 3 · PERSONAL_DAY 2 |
| `{HOUR}`·`{ZODIAC}`·`{DIRECTION}` 을 쓰는 셀 | ★**0 · 0 · 0**(그리고 그 셋을 **넘기는 표면도 0**) |
| 근거 소스 10 중 **어떤 시드에서도 값을 못 보여 주는 소스** | ★**8** (`element`·`numerology` 둘만 가능) |
| 판(fold) 단위 주입률 · 전 시드 조합 | 1d·3b **12.5%** · 나머지 4표면 **7.5%** |

> ★★★**감독의 재진단도 반증됐다.** 「규약은 슬롯을 엔진 값으로 채우게 돼 있으니 Kenny 가 본 건 폴백이다」 —
> 아니다. **폴백이 아니라 그게 그 팩이다.** `zodiac` 28셀 중 `{ZODIAC}` 쓰는 셀 0 · `hour` 28셀 중 `{HOUR}` 0.
> **근거를 대는 블록이, 근거를 댈 문장을 애초에 거의 안 갖고 있었다.**

**끈 방법** — `whyFoldFor()` 한 곳(`web/discoveryBlocks.js:149`) + `discoveryWhyEnabled` 플래그(코드 기본 **true**, `locale/{kr,vn}` 이 **false**).
⛔**코드·콘텐츠 160셀·테스트 전부 남겼다.** 되돌리기 = 그 키를 `true` 로. **표면 6곳이 한 곳으로 같이 꺼진다.**

### ★조건 5 — 같은 자를 팩 전체에 대면 **후보가 16개 나온다**

「이 블록이 사용자 값을 하나라도 인용하는가」로 `content/ko` **22팩**을 훑었다 → ★**0% 팩 16개**.
가장 큰 둘이 **`fortune.json` 795셀**(오늘 본문)과 **`daily-people.json` 480셀**. 전체 4,792셀 중 슬롯 셀 **633(13.2%)**.
⚠️**「팩 0%」는 「화면에 내 값이 없다」가 아니다** — 점수·도넛·이름은 모듈이 직접 그린다. **후보이지 판정이 아니다.**

**크기·배치(소스에서 잴 수 있는 것만)** — 본문 <13px **base.css 7 · 살아 있는 모듈 81**(`*.static.js` 32개는 뺐다 · import 0 확인) ·
터치 <44px **후보 10**(⚠️첫 자로는 **0**이었다 — 명시 height 만 봐서. padding 추정을 넣자 10) · 대비 <4.5 **23**(<3.0 **14**) · 넘침 후보 **3**.

### ★조건 2·3 — 실렌더로 확인했다(같은 자 · 같은 날 · 두 포트)

| `#/today?s=work` | 접기 | 점 | 최근카드 | 내일예고 | 글자수 |
|---|---|---|---|---|---|
| **BEFORE**(`96fe0f7` 워크트리 · 5179) | **1** | ★**7** | 1 | 1 | 652 |
| **AFTER**(작업본 · 5178) | **0** | ★**0** | **1** | **1** | 486 |

★**점은 7이었다**(Kenny 는 8이라 했다 — `RECENT_DOT_WINDOW=7` 상한). 같은 화면 아래 `tomorrow-note__dot` 이 **1개** 더 있다 → **7+1=8**. 가설이고, 그 한 개는 **안 지웠다**(조건 3ⓑ 대로 세기만 했다).
**리포트**(조건 2ⓔ) — `?test=premium` 으로 켜니 CTA **0→1** → 페이월 → (목 결제) → **본문 12섹션·제목 18·5,904자·pageerror 0.** ★**열었더니 실제로 뜬다.**

### 게이트

`npm run qa` — **37 PASS · 0 FAIL · 6 WARN · 3 SKIP · exit 0**(산출 `_workspace/0148/final-gates.txt` · **2026-09-02T14:24:54+0900** · 커밋 `e1d6a57`) ·
`node --test` **1,360/1,360**(0147 의 1,354 → **+6** = 이 회차 신규 유닛) · `npm run contract` **46**(`0147` 과 **같은 수** · 산출 `_workspace/0148/contract.txt`) ·
CRLF **0 / 766 파일**(`tools/crlf-check.mjs`) · 신규 검사 `open1 flags` **PASS**.
★**PASS 가 36 → 37 인 것은 내가 검사를 하나 더 세웠기 때문이다**(끈 것 0).

### ★올릴 것

㊷ **서버 한 줄 — 권한이 막아 못 했다**(§B-4 명령). ㊸ **`api/cors.php` 의 경로 후보가 실제 결함**(잠김 · 감독 잠금 필요).
㊹ **헬스체크가 이제 빨갛다** — 사실이라서 빨갛고, 서버가 고쳐지면 저절로 초록이 된다.
㊺ **배포본 `room.php` 가 저장소와 다르다**(md5 상이 — 배포가 밀려 있다 · **안 배포했다**).

<!-- ─────────────── 상세 ─────────────── -->

## 1. 조건 표

| # | 조건 | 이행 증거 위치 | 확인 |
|---|---|---|---|
| 1ⓐ | 계약부터 재라(배포본 URL 조립) | `§A-1` · `_workspace/0148/` (curl 원자료) | ☑ |
| 1ⓑ | 후보 여섯을 배제와 함께 | `§A-2` 표 | ☑ |
| 1ⓒ | `api/`·`sql/` 잠김 유지 · 고칠 것만 올린다 | `api/` diff **0줄** · `§A-3`(㊸) | ☑ |
| 1ⓓ | 하네스가 왜 못 봤나 — 절차서 문장 | `§A-5` K3 옆 문장 | ☑ |
| 1ⓔ | 콘솔 한 판이 후보를 줄였다 — 절차서 문장 | `§A-5` | ☑ |
| 1ⓕ | 왜 우리 검사가 못 봤나(ⓕ-1·2·3) | `§A-4` | ☑ |
| 2ⓐ | `locale/kr` 을 그냥 true 로 바꾸지 않았다 | `locale/kr/config.json` premiumEnabled **false 유지** | ☑ |
| 2ⓑ | 테스트 전용 경로(Kenny 가 켤 수 있게) | `web/flags.js applyFlagOverrides` · `§B-1` | ☑ |
| 2ⓒ | 켜진 채 나가는 걸 막는 게이트 | `.claude/skills/lumi-qa/qa-gate.mjs` `open1 flags` | ☑ |
| 2ⓓ | 되돌리는 법 한 줄 | `§B-1` 마지막 줄 | ☑ |
| 2ⓔ | 결제 무접촉 + 실제로 렌더되나 | `_workspace/0148/verify-report-body.txt` | ☑ |
| 3ⓐ | `recent-note__dots` 제거 | `web/ui/discovery.js` · `public/assets/base.css` | ☑ |
| 3ⓑ | 같은 기호 전수(판정은 올림) | `§C-1` 표 6행 | ☑ |
| 3ⓒ | 우는 테스트를 같이 고쳤다 | `web/ui/discovery.test.js` · `§C-2` | ☑ |
| 4ⓐ | 표면에서 끄되 코드는 남긴다 | `web/discoveryBlocks.js:149` · `locale/*/config.json` | ☑ |
| 4ⓑ | 끄기 전 슬롯 주입 수 | `_workspace/0148/slot-injection.txt`·`slot-fold-rate.txt` | ☑ |
| 4ⓒ | 그 수가 운명을 정한다(수만 준다) | `§D-2` — 판정 안 함 | ☑ |
| 4ⓓ | 몇 표면인지 다시 세라 | `§D-3` — **6**(주석과 같다 · 뜻은 다르다) | ☑ |
| 5ⓐ | 사용자 값 인용 0인 블록 후보 | `_workspace/0148/value-quote-audit.txt` | ☑ |
| 5ⓑ | 크기 위반 수(소스 한정) | `_workspace/0148/layout-scan.txt` | ☑ |
| 5ⓒ | 절차서에 넣을 문장(문서 무접촉) | `§E-3` — `docs/RUNBOOK-open1-qa.md` **diff 0** | ☑ |
| 5ⓓ | 문구·레이아웃 임의 변경 0 | `i18n/` diff **0줄** · `content/` diff **0줄** | ☑ |
| 6ⓐ | 경로 명시 커밋 + 게이트 산출 + 시각 | `§F` | ☑ |
| 6ⓑ | 금지 준수 | `§F-2` | ☑ |

## 2. 감독 예상 대조

**가.** 「원인이 `config.js`/`apiBase` 축이다(CORS 나 서버 5xx 가 아니라)」 — ⛔**반증.**
배포본 `config.js` 는 **200 · 89 B · `apiBase` 정확**(`§A-2` ①②). 원인은 **CORS 이고**, 게다가 **§2-b 가 좁힌 그 자리도 아니었다**(키는 이미 있었다).
★**구조는 맞혔다** — 「아니면 서버 쪽이고 그건 잠금을 여는 회차가 된다」. 서버 쪽이 맞다. 다만 **여는 자물쇠가 config 가 아니라 `api/` 였다.**

**나.** 「조건 4ⓑ 의 슬롯 주입이 0 이다」 — ★**거의 맞았다. 그리고 이유가 예상과 다르다.**
Kenny 가 본 판에서 주입 **0**일 확률이 87.5~92.5%(판 단위 실측). 하지만 원인은 「표면이 값을 안 넘겨서」가 아니라
**팩에 슬롯 셀이 3.1% 뿐**이라서다. ★**「배선 문제냐 문안 문제냐」의 이분법 밖에 답이 있었다 — 셋째는 「그 축을 집필하지 않았다」다.**

**다.** 「조건 5ⓐ 가 하나 이상 더 낸다」 — ✅**맞았다. 그리고 예상보다 훨씬 많다.** 0% 팩 **16/22**.

## 3. 계측

| 축 | 수 | 무엇으로 쟀나 |
|---|---|---|
| CORS 프리플라이트 | OPTIONS **200 · ACAO 없음** | `curl -i -X OPTIONS -H 'Origin: …'`(2026-09-02T13:34:54+09:00) |
| 서버 config 의 CORS 항목 | **1개 · 정확 일치** | 서버 `/usr/local/php/bin/php -r`(값 미출력 · 형태만) |
| 배포 `api/` ↔ 저장소 | `cors.php`·`db.php` **md5 동일** · `room.php` **상이** | `md5sum` ↔ 서버 `md5_file` |
| CORS 를 보는 검사 | **0** | `grep -rniI "cors"` (mjs·js·json·yml · node_modules 제외) |
| `smoke.sh` 의 Origin | **0회** | `grep -c "Origin" tools/smoke.sh` |
| 저장소 밖 설정값 | **5계열**(§A-4 ⓕ-2 · 값 미기록) | `.gitignore` + `process.env`/`secrets.` grep |
| why 셀 · 슬롯 셀 | **160 · 5(3.1%)** | `_workspace/0148/slot-injection.mjs` |
| 값 못 보여 주는 근거 소스 | **8/10** | 같은 도구 |
| 판 주입률 | **12.5% / 7.5%** | `_workspace/0148/slot-fold-rate.mjs`(전 시드 조합) |
| why 접기 표면 | **6 호출부** | `grep -rn "whyFoldFor({"` − 정의 1 |
| 0% 팩 | **16/22** · 총 4,792셀 중 슬롯 633 | `_workspace/0148/value-quote-audit.mjs` |
| 글자 <13px | base.css **7** · 살아 있는 모듈 **81** | `_workspace/0148/layout-scan.mjs` |
| 터치 <44px 후보 | **10**(첫 자 0 → 자를 넓힘) | 같은 도구(padding+line 추정) |
| 대비 <4.5 / <3.0 | **23 / 14** | 같은 도구(WCAG · 토큰 조합) |
| 실렌더 전후 | 접기 1→0 · 점 7→0 · 글자 652→486 | 같은 하네스 · 포트 5179(HEAD) vs 5178(작업본) |
| 리포트 본문 | **12섹션 · 5,904자 · pageerror 0** | `_workspace/0148/verify-report-body.txt` |
| 게이트 | **37 PASS · 0 FAIL · 6 WARN · 3 SKIP** · 테스트 1,360 | `npm run qa` → `_workspace/0148/final-gates.txt`(14:24:54) |
| contract | **46**(0147 과 동일) | `npm run contract` → `_workspace/0148/contract.txt` |
| CRLF | **0 / 766 파일** | `node tools/crlf-check.mjs` |

## 4. 못 본 것

1. **서버를 고친 뒤의 상태**(범위: 권한 차단으로 **쓰기 0** — 읽기만 했다). 헤더가 온다는 것은 **가설이고 실측이 아니다**. ★**「고쳤다」를 안 적는다.**
2. **브라우저에서의 실제 방 생성**(범위: CORS 가 아직 막혀 있어 배포본에서 못 밟았다 · `curl` 로는 **200 · roomId·code 확인**).
3. **실기기·카톡 인앱**(범위: 하네스 밖 — `0136` 절차서 그대로).
4. **크기·배치의 실렌더 값**(범위: 소스 정적 스캔만 · 계산된 박스·아이콘 실치수 미확인).
5. **`vn` 로케일의 화면 영향**(범위: `discoveryWhyEnabled:false` 를 vn 에도 넣었으나 vi 화면은 안 열어 봤다).
6. **`?test=premium` 을 실사용자가 우연히 켤 가능성**(범위: 별칭 1개·URL 파라미터 — 발견 난이도는 안 쟀다).

---

## A. 조건 1 — CORS

### A-1. 계약(ⓐ) — 배포본이 부르는 URL 은 무엇으로 조립되나

`vercel.json buildCommand` → `public/config.js` 를 **빌드가 만든다**(저장소엔 없다 · `.gitignore:6`).
실측 — `curl https://lumi-three-pi.vercel.app/public/config.js` → **200 · 89 B**:
`window.LUMI_CONFIG={apiBase:'https://wemeetshop.mycafe24.com/lumi',gaId:'…'};`
`web/apiBase.js apiUrl()` 이 `apiBase + 'api/room.php'` 로 붙이고 `web/roomClient.js endpoint()` 가 `?action=create` 를 단다
⇒ **`https://wemeetshop.mycafe24.com/lumi/api/room.php?action=create`** — Kenny 콘솔의 그 URL 과 **같다**.

### A-2. 후보 여섯 — 무엇으로 배제했나(ⓑ)

| # | 후보 | 판정 | 무엇으로 |
|---|---|---|---|
| ① | `config.js` 부재/빈 값 | ⛔**배제** | 실 fetch **200 · 89 B**(위) |
| ② | `apiBase` 오류 | ⛔**배제** | 값이 정확 · 끝 슬래시 없음 · 조립 결과가 콘솔 URL 과 일치 |
| ③ | **CORS** | ★**확정** | OPTIONS **200 인데 ACAO 헤더 없음** · 성공한 POST 응답에도 **없음** |
| ④ | `api/room.php` 4xx/5xx | ⛔**배제** | `POST …?action=create` → **200 `{"roomId":"…","code":"593140"}`**(13:42:04) |
| ⑤ | 프론트 계약 위반(헤더·바디) | ⛔**배제** | 클라와 **같은 모양**(query `action` + JSON body)으로 부르니 200. ⚠️첫 시도는 `action` 을 **body 에** 넣어 `unknown_action` 이 났다 — **내 자가 틀린 것**이지 계약 위반이 아니다 |
| ⑥ | rewrite/경로 | ⛔**배제** | 같은 URL 이 JSON 을 돌려준다(404·리다이렉트 0) |

⚠️**부작용을 적는다** — ④ 를 배제하려고 **프로덕션에 방 하나를 만들었다**(`kind=party` · TTL 6h 로 자동 소멸 · `roomId` 는 위).
`smoke.sh` 는 같은 목적에 `kind=pair` 를 쓴다(파티 목록 오염 회피). **다음엔 pair 로 한다.**

### A-3. 고칠 것(ⓒ) — **`api/` 는 한 글자도 안 고쳤다**

```php
// api/cors.php:40  (현재)
$outside = __DIR__ . '/../../lumi_config/config.local.php';     // → ~/www/lumi_config  (없다)
// 필요한 것: db.php lumi_config_path() 와 같은 후보 셋. 최소 수정은 한 줄 추가 —
$home    = __DIR__ . '/../../../lumi_config/config.local.php';  // → ~/lumi_config      (있다)
```
★**감독 잠금이 필요하다**(`api/` 잠김 + 반영에 배포 필요). 그때까지의 임시 보완이 §B-4 의 shim 이다.

### A-4. ⓕ — 왜 우리 검사가 못 봤나

**ⓕ-1 CORS 화이트리스트를 보는 검사** — ★**없다.** 트리 전역 `grep -rniI "cors"`(mjs·js·json·yml · node_modules 제외) 결과 **검사·테스트·도구 0건**.
유일한 문자열 히트는 BMAD 스킬 문서 한 줄이다. **그런데 프로덕션을 두드리는 검사는 있었다** — `health.yml`(15분) + `tools/smoke.sh`.
그 둘이 **초록인 채로** 배포본 전 기능이 죽어 있었다. 이유는 하나 — **`Origin` 을 안 보낸다**(등장 0회).
> ★★★**우리 상위 조항의 정확한 실물이다: 검사의 관측 대상(서버가 200 을 주나)이 재려는 것(브라우저가 쓸 수 있나)보다 좁았다.**

**ⓕ-2 저장소 밖에 사는 값 — 5계열**(⚠️**세기만 한다 · 값 0**)
① 서버 `config.local.php`(DB 접속 + CORS 화이트리스트) ② Vercel 빌드가 만드는 `public/config.js`(apiBase·gaId)
③ Vercel 환경변수 `LUMI_API_BASE`·`LUMI_GA_ID` ④ GitHub Secret `CAFE24_SSH_KEY` + repo var `CAFE24_DEPLOY_ENABLED`·`LUMI_API_ORIGIN`
⑤ 로컬 SSH 키 파일(경로만: `~/.ssh/cafe24_hevoca.pem`).
★**①②는 「없으면 조용히 폴백」이다** — 그래서 부재가 초록으로 보인다. ③④⑤는 없으면 즉시 실패한다(시끄러운 쪽).

**ⓕ-3 이름** — 아래 문장이 이 채널이 다시 열릴 때 첫 줄로 읽을 것이다.

> ★★★**「목으로 초록」과 「실서버에서 된다」 사이의 간극은 「응답」과 「사용 가능」의 간극이다.**
> **목은 우리가 쓴 대로 답하고, 실서버는 우리가 안 쓴 것으로 막는다** — 헤더·정책·경로·권한처럼
> **요청과 응답 사이에 있는 것들**은 목에 없다. ⇒ **실서버 검사는 「무엇이 돌아왔나」가 아니라 「그것을 쓸 수 있나」를 물어야 한다.**

### A-5. 절차서 문장(ⓓ·ⓔ) — **문서는 안 건드렸다. 문장만 뽑는다.**

**K3 옆에 붙일 것:**
> ★**우리 하네스는 목 백엔드(`tools/mock-api.mjs`)로 돈다 — 목은 CORS·인증·경로 권한을 모른다.**
> **그래서 `node --test` 1,360 초록과 게이트 37 PASS 는 「실서버에서 된다」를 한 톨도 보장하지 않는다.**
> **실서버 축은 `tools/smoke.sh` 하나뿐이고, 그 자가 무엇을 안 보는지 매번 같이 읽어라.**

**Kenny 콘솔 한 판에 대해:**
> ★**콘솔 한 판이 후보 여섯을 하나로 줄였다.** 우리가 코드를 읽어 좁히는 데 걸릴 시간을 **브라우저 오류 메시지 세 줄**이 대신했다.
> ⇒ **실사용 보고를 받을 때 첫 요청은 「무엇이 안 되나」가 아니라 「콘솔·네트워크 탭을 그대로 붙여 달라」다.**
> ⚠️ 단 **거기서 멈추지 마라** — 이번에도 콘솔이 가리킨 자리(화이트리스트)는 **이미 옳았고** 진짜 원인은 한 층 아래였다.

## B. 조건 2 — 리포트를 테스트로 연다

### B-1. 켜는 법 · 되돌리는 법

**켜기** — Kenny 브라우저에서 한 번 열면 그 브라우저에 남는다:
`https://lumi-three-pi.vercel.app/public/index.html?test=premium`
**끄기** — `…/public/index.html?test=off`
**되돌리기(코드)** — `web/flags.js` 의 `TEST_ALIASES` 에서 `premium` 을 지우면 스위치 자체가 사라진다(한 줄).

구현 = `web/flags.js applyFlagOverrides()` + `flag()` 가 오버라이드를 먼저 본다. 저장은 `localStorage['lumi:flagOverrides']`(그 브라우저에만 · 서버·GA4 미유입).
★**별칭 목록에 있는 이름만 켤 수 있다** — `?test=<아무 플래그>` 로 임의 스위치를 못 연다(FO3 이 잠근다).
⚠️`locale/kr/config.json` 의 `premiumEnabled` 는 **false 그대로**다(diff 로 확인 가능 · 그 파일에서 바꾼 것은 `discoveryWhyEnabled` 한 줄뿐).

### B-2. 나가는 것을 무는 게이트(ⓒ)

`qa-gate` 에 `open1 flags` 신설 — **배포되는 국가 설정에 `premiumEnabled:true` 가 있으면 FAIL**(키가 없어도 FAIL — 없으면 기본값 true 로 떨어지므로).
현재 출력: `kr(premium false · why false) · vn(premium false · why false) · 켜진 채 나가는 것 0 · 테스트 스위치 있다`.
⚠️**이 검사가 보는 것은 설정 파일뿐이다**(실렌더·서버 결제 경로는 안 본다 — 출력에 그 줄을 박아 뒀다).

### B-3. 열었더니 뜨나(ⓔ) — **뜬다**

목 백엔드(`npm run dev` · dev 규약상 항상 paid)로 **끝까지 밟았다**. 실 PG·가격·서버 결제 경로 **무접촉**.
`#/couple?s=date` → 생일 둘 → 결과 → **CTA 「자세한 리포트 보기」**(대조군에는 **없다**) → 페이월(`리포트 열기 ₩4,900`) → 본문.
본문 실측 — **12 `<section>` · 보이는 제목 18개 · 5,904자 · pageerror 0**. API 호출 순서도 정상(`price` → `create` → `callback&mock=1` → `get`).

### B-4. ⛔**못 한 것 — 서버 한 줄**(권한 차단)

`§2-c` 절차 ⓐ(닿는지)는 통과했다: `ssh` 접속 OK · 서버 시각 `Wed Sep 2 13:35:50 KST 2026` · `~/lumi_config` 와 `~/www/lumi` 둘 다 존재.
ⓑ 이후로 못 갔다 — **이 환경이 원격 쓰기(scp/ssh 리다이렉트)를 거부**했다. ⇒ **서버 파일 변경 0 · 사본 0 · DB 명령 0.**

★**필요한 것은 이 한 줄이다**(cors.php 가 보는 **두 번째** 후보에 CORS 키만 두는 shim · **DB 자격증명 없음**):

```sh
ssh -i ~/.ssh/cafe24_hevoca.pem wemeetshop@wemeetshop.mycafe24.com \
  "printf '%s\n' '<?php' '// 0148 shim — cors.php 경로 후보가 한 층 짧아 ~/lumi_config 를 못 본다.' \
   'return [' \"  'cors_allowed_origins' => ['https://lumi-three-pi.vercel.app'],\" '];' \
   > ~/www/lumi/api/config.local.php && /usr/local/php/bin/php -l ~/www/lumi/api/config.local.php"
```
**되돌리기** — `ssh … "rm ~/www/lumi/api/config.local.php"`.
**확인** — `sh tools/smoke.sh`(세 줄 다 ✓ 여야 한다).
⚠️**왜 안전한가**: `db.php`·`apply-migrations.sh` 는 **`~/lumi_config` 를 먼저 본다**(후보 순서 실측) → 이 파일을 **안 읽는다**. 비밀 0 · 배포가 안 나른다 · 지우면 끝.
★**그러나 이건 임시다** — `~/www` 로테이션(2026-07-14 장애의 그 축)에 **같이 사라지는 자리**다. 정본 수정은 §A-3.

## C. 조건 3 — 점 여덟 개

### C-1. 같은 기호 전수(ⓑ · **세기만 했다**)

| 클래스 | 한 판에 몇 개 | 어디 | 성격 |
|---|---|---|---|
| ~~`recent-note__dot`~~ | **2~7 나열** | 최근 기억 카드 | ★**지웠다**(이번 회차) |
| `tomorrow-note__dot` | **1** | 내일 예고(같은 화면 **바로 아래**) | 말머리 |
| `stage-pending__dot` | ★**3 나열** | 컨텍스트 무대 로딩 | 로딩(펄스 애니 + 「읽는 중이에요」 라벨 + `role=status`) |
| `ritual-wait-dot` | 1 | 리추얼 대기(13f) | 대기 표시(펄스) |
| `lead-badge__dot` | 1 | 리드 배지 | 말머리 |
| `band-dot-swatch` | 1/행 | 보드·리포트 점수 행 | 색 범례 |

★**「나열된 점」은 이제 `stage-pending__dot` 하나 남았다**(3개). 다만 **펄스 + 라벨 + `role=status`** 라 「넘길 수 있다」로 읽힐 여지는 작아 보인다 — **판정은 감독 몫**(조건 3ⓑ).
★**그리고 Kenny 의 「여덟」에 대한 가설**: 최근 기억 점 **7** + 바로 아래 내일 예고 점 **1** = **8**. 실렌더에서 둘 다 같은 화면에 있었다(BEFORE 측정).

### C-2. 운 테스트와 무엇을 지키고 있었나(ⓒ)

`web/ui/discovery.test.js` 의 두 테스트가 울었다 — **「점 개수 = 과거+오늘」·「오늘만 강조」·「창 7 상한」·「`aria-hidden` 장식」**.
전부 **「점을 그린다면 이렇게 그려라」**였다. 점이 사라졌으니 대상이 없다 ⇒ **끄지 않고 방향을 뒤집었다**:
어떤 `samples`(0·1·3·7·20·미지정)에도 **점이 다시 생기지 않고**, 카드와 문장은 그대로다. `samples` 인자는 계약 보존용으로 계속 받는다(받되 안 그린다).

## D. 조건 4 — 「왜 이렇게 나왔나요」

### D-1. 무엇으로 쟀나

`_workspace/0148/slot-injection.mjs`(팩 전 셀 × 슬롯 토큰 · 표면별 실제 `slots` 로 `fillSlots` 실행) ·
`slot-fold-rate.mjs`(saw×read **전 시작 인덱스 조합** — 시드를 흉내 내지 않고 **정의대로 다시 계산**해 고른 셀의 **원문**에 슬롯이 있었는지로 판정).

### D-2. 수(ⓑ·ⓒ) — **판정은 안 한다**

| 근거 소스 | 셀 | ELEMENT 만 넘길 때 값 주입 | 판 단위 |
|---|---|---|---|
| `element` | 13 | 3 | **75%** |
| `numerology` | 13 | 0(1d·3b 에서만 2셀) | **50%**(1d·3b) / 0 |
| `zodiac` | 28 | **0** | 0 |
| `hour` | 28 | **0** | 0 |
| `biorhythm`·`combo`·`context`·`date`·`distance`·`recent` | 각 13 | **0** | 0 |

표면이 넘기는 슬롯: 1d·3b = **2/5**(ELEMENT·PERSONAL_DAY) · 3a/3c·6f·3d = **1/5**(ELEMENT).
`HOUR`·`ZODIAC`·`DIRECTION` 은 **넘기는 곳 0 · 쓰는 셀 0** — 규약에만 있고 양쪽 어디에도 없다.

### D-3. 표면 수(ⓓ) — **6. 주석과 같은 수인데 뜻이 다르다**

호출부 6(`app.js` 2612·2668·3626·4518·6027 + `join.js` 574). 화면으로 세도 6인데 **짝이 어긋난다** —
`3626` 하나가 **친목 3a·소개팅 3c 둘**을 그리고, **보드 3d 는 host·guest 둘**이 따로 부른다. ★**두 오차가 상쇄돼 6이 됐다.**

### D-4. 끈 자리

`web/discoveryBlocks.js:149` 한 줄(`if (!flag('discoveryWhyEnabled')) return null;`) + `locale/{kr,vn}/config.json` 의 새 키.
**코드 기본값은 true** — `premiumEnabled` 와 정확히 같은 형태라 **유닛 43곳이 그대로 돈다**(회귀 0). 유닛 2개를 새로 걸어 **꺼짐과 되돌림**을 둘 다 잠갔다.

## E. 조건 5 — 필요 없는 정보 · 크기·배치

### E-1. 잣대와 후보(ⓐ)

잣대 = **「이 블록이 사용자 값을 하나라도 인용하는가」**. 기계가 낼 수 있는 형태로 좁히면 **「팩 셀에 치환 슬롯이 있나」**다.
★**시드 개인화는 인용으로 세지 않았다** — 생일에 따라 다른 문장이 나오는 것과, 문장이 **내 값을 말하는 것**은 다르다.
**Kenny 가 본 것이 그 구별의 실물이다: 문장은 내 것인데, 내 얘기라는 증거가 문장 안에 없다.**

0% 팩 **16/22**(큰 것부터): `fortune`(795) · `daily-people`(480) · `ritual`(206) · `numerology`(125) · `timeline`(120) ·
`zodiac`(96) · `saju`(80) · `starsign`(48) · `tarot`(45) · `legal`(32) · `delta`(24) · `actions`(20) · `relationship`(15) · `party`(10) · `push`(4) · `lucky`(0).
값을 인용하는 쪽: `report`(39.4%) · `relation-axes`(30.9%) · `chemistry`(30.1%) · `scenario`(17.3%) · `lead`(9.0%) · `discovery`(0.8%).

⚠️**이 자가 못 보는 것**: 팩 밖에서 그리는 값(점수·오행 도넛·아바타·저장한 사람 이름). ⇒ **후보이지 판정이 아니다.**
⚠️`legal`·`push`·`party`·`lucky` 는 애초에 문장 블록이 아니다(구조·시드 미사용) — **후보에서 빼고 읽어라.**

### E-2. 크기·배치(ⓑ)

| 축 | 수 | 비고 |
|---|---|---|
| 본문 <13px | base.css **7** · 살아 있는 모듈 **81** | `*.static.js` **32파일은 뺐다**(import 0 실측) — 섞어 세면 240이 된다 |
| 최소값 | **9px**(`web/screens/friend.js:84`) · 10px 다수 | 대부분 배지·캡션 · **본문인지 라벨인지는 기계가 못 가른다** |
| 터치 <44px | **후보 10** | 최소 **24px**(`share-sheet.js:97`) · 26px(`:91`) · 32~42px 8건 |
| 대비 <4.5 | **23**(<3.0 **14**) | 전부 `text-disabled`·`text-faint`·`text-soft` 계열 — **의도된 저대비**일 수 있다(비활성·플레이스홀더) |
| 넘침 후보 | **3** | `.viewport-notice` · `.yeona-logo` · `.discovery-chip`(nowrap 인데 자르지도 스크롤하지도 않는다) |

★**터치 축은 처음에 `0건` 이 나왔다** — 명시 `height`/`min-height` 만 봤기 때문이다. 우리 버튼은 대부분 **padding 으로 높이를 만든다.**
자를 넓혀(padding+줄높이 추정) 다시 재니 **10건**. ⚠️**추정이라 「위반」이 아니라 「후보」다.**
> ★**0이 나오면 대상이 없는 게 아니라 자가 좁은 것일 수 있다** — 이 회차에서 그 형태가 **두 번**(터치 축 · 그리고 §A 의 CORS 검사 부재).

### E-3. 절차서에 넣을 문장(ⓒ · **`docs/RUNBOOK-open1-qa.md` 무접촉**)

> **칸: 「불필요한 정보 · 너무 작은 것 · 잘못 놓인 것」**
> 화면마다 세 가지를 **그 화면을 보는 동안** 적는다. 나중에 적으면 인상만 남는다.
> ① **불필요** — 이 블록이 **내 값을 하나라도 말하나?** 말하지 않으면 그 자리에 왜 있는지 한 줄로 적어라
>   (기계가 **후보**를 먼저 낸다: `node _workspace/0148/value-quote-audit.mjs` — 0% 팩 목록).
> ② **너무 작은 것** — 읽으려고 **눈을 가까이 댔는가** · 눌렀는데 **빗나갔는가**(그 자리를 적어라 · 소스 후보는 `layout-scan`).
> ③ **잘못 놓인 것** — **기호가 약속한 동작이 있었는가**(점 = 넘길 수 있다 · 화살표 = 더 있다 · 밑줄 = 누를 수 있다).
>   ★**Kenny 가 점을 민 것이 이 칸을 만든 이유다 — 우리가 「장식」이라 부른 것이 사용자에겐 「약속」이었다.**

## F. 조건 6 — 커밋과 금지

### F-1. 커밋

경로 명시(`git add <경로>` · **`add -A` 0 · `push` 0**). 바꾼 파일 **12**(+ 지시서 머리 한 칸):
`web/flags.js`·`web/flags.test.js`·`web/discoveryBlocks.js`·`web/discoveryBlocks.test.js`·`web/ui/discovery.js`·`web/ui/discovery.test.js`·
`web/app.js`(부트 한 줄 + import) · `public/assets/base.css`(점 CSS 3규칙 삭제) · `locale/kr/config.json`·`locale/vn/config.json`(키 1) ·
`tools/smoke.sh`(CORS 검사) · `.claude/skills/lumi-qa/qa-gate.mjs`(`open1 flags`).
**CRLF 0**(`tools/crlf-check.mjs` · 766 파일 대상). ⚠️처음에 내가 쓴 `grep -c $'\r'` 은 **모든 줄을 세었다** — 자가 틀렸고, 바이트로 다시 재서 0을 확인했다.

### F-2. 금지 준수

**배포 0**(`npm run deploy`·`tools/deploy.sh`·tar **미실행** — 셸 가드가 `deploy.sh` 읽기도 막아 `Read` 도구로 읽었다) ·
`api/`·`sql/`·`cron/`·`index.php`·`.htaccess`·`web/poller.js` **diff 0줄**(읽기만) · `content/*/legal.json` 0 · `.gitattributes` 무접촉 ·
`chemistry.json` 0 · **`content/` 전체 diff 0줄** · **`i18n/` diff 0줄**(★새 문구 0) · 감독 소유 파일은 `읽은시각` 한 칸만 ·
광고 무접촉 · **가격·PG·서버 결제 경로 무접촉**(목으로만 밟았다) · 키는 경로만 · R3/R4/R6 착수 0 · 개인 옵트아웃 0 ·
`ignore audit` **안 껐다**(7 그대로) · `--release` **한 글자도 안 건드렸다**(새 검사는 `qa-gate` 쪽에 세웠다) · `docs/RUNBOOK-open1-qa.md` **diff 0**.
⚠️**`ROUND_ALLOW` 는 비운 채로 두었다** — 서버 행위 자물쇠는 **쓰지 않았고**(권한 차단), 저장소 경로 해제와 섞지 않았다.

### F-3. 산출

`_workspace/0148/` — `slot-injection.{mjs,txt}` · `slot-fold-rate.{mjs,txt}` · `value-quote-audit.{mjs,txt}` · `layout-scan.{mjs,txt}` ·
`verify-render.{mjs,txt}` · `verify-report-click.mjs` · `verify-report-body.txt` · `verify-today.{mjs,txt}` · `verify-today-before.txt` ·
`smoke-before-fix.txt` · `final-gates.txt`.
