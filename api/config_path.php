<?php
/**
 * LUMI — `config.local.php` 경로 해석 **단일 진실원** (2026-09-02 · 지시 0150 조건 2).
 *
 * ★★왜 파일이 따로 생겼나 — **사본이 정본보다 낡아서 장애가 났다.**
 *   `db.php` 는 2026-07-14 장애 뒤 후보 1번을 `~/www/lumi_config`(docroot 안) →
 *   **`~/lumi_config`(docroot 밖)** 으로 올렸는데, **`cors.php` 의 사본은 안 따라왔다.**
 *   그래서 `cors.php` 는 실제 config 를 못 찾고 baseline 만 써서
 *   `Access-Control-Allow-Origin` 을 한 번도 안 내보냈다 —
 *   **배포본의 모든 api 호출이 브라우저에서 차단**됐다(방 생성·저장·리포트).
 *   그동안 프로덕션 헬스체크는 **초록**이었다(`Origin` 을 안 보내서 그 축을 못 봤다).
 *
 *   ⚠️ 그때 `db.php` 주석은 이미 「단일 진실원 — db()·app_env()·**cors.php** 가 모두 이걸 씀」이라고
 *   적고 있었다. **적혀 있었을 뿐 사실이 아니었다.**
 *   ⇒ ★**「같은 규칙을 쓴다」는 주석은 규칙이 아니라 주장이다. 대조해야 참이 된다**(규율 ㉗).
 *   ⇒ 그래서 **목록을 맞추지 않고 목록을 하나로 만들었다.** 맞추는 것은 사본 셋째일 뿐이다.
 *
 * ★**왜 `cors.php` 가 `db.php` 를 require 하지 않나** — 로드 순서 때문이다.
 *   엔드포인트는 `cors.php` 를 **최상단**에서 부른다(출력·DB 이전 short-circuit). 그 시점에 `db.php` 는
 *   아직 없다. 옛 `cors.php` 는 `function_exists('lumi_config_path')` 로 재사용을 **시도**했지만
 *   **그 조건이 참인 적이 한 번도 없었다** — ★**옳은 길이 코드에 있는데 실행 순서 때문에 안 탔다.**
 *   ⇒ 그래서 **둘 다 이 파일을 require** 한다. 이 파일은 부작용·출력·상태가 0이라 어느 시점에도 안전하다.
 *
 * ★기계 잠금 — `tools/config-path.test.mjs`
 *   ① 후보 목록을 든 **PHP 파일이 이 파일 하나**인지(다른 데 다시 생기면 운다)
 *   ② 언어가 달라 합칠 수 없는 `sql/apply-migrations.sh` 의 목록이 **여기서 파생한 경로와 같은지**
 *      (셸은 php 를 require 할 수 없다 — 그래서 **합치는 대신 대조**한다. 못 합치는 이유를 여기 적어 둔다.)
 */

declare(strict_types=1);

if (!function_exists('lumi_config_path')) {
    /**
     * `config.local.php` 실경로(존재하는 첫 후보). 하이브리드(Cafe24) 배포에서
     * 접속정보를 webroot 밖에 두어 웹 노출을 차단한다.
     *
     * ★ 2026-07-14 장애 교훈: 후보 1번이 `__DIR__/../../lumi_config`(= `~/www/lumi_config`)였는데
     *   **여전히 docroot(`~/www`) 안**이라, `~/www` 가 통째로 로테이션되며 config 가 유실돼
     *   전 API 가 500 이 됐다. 그래서 **홈 직속 `~/lumi_config`**(docroot 밖·로테이션 무관·
     *   웹 접근 불가)를 1순위로 올린다.
     *
     * 후보 순서(존재하는 첫 경로):
     *  1) ~/lumi_config/config.local.php        = __DIR__/../../../lumi_config  ★ 권장(docroot 밖)
     *  2) ~/www/lumi_config/config.local.php    = __DIR__/../../lumi_config     (레거시 호환)
     *  3) api/config.local.php                  = __DIR__                       (로컬/Docker 개발)
     * 전부 없으면 3)을 반환(호출부가 `is_file` 로 판정 → 명확한 `config_missing` 500).
     *
     * ⚠️ 3) 은 로컬 개발 자리이자, 정본이 배포되기 전까지 **서버의 CORS 임시 파일** 자리이기도 하다
     *   (0150 §3ⓐ · CORS 키만 들고 DB 자격증명 없음). 서버에는 1) 이 실재하므로 `db()` 는 항상 1) 을
     *   잡는다(3) 까지 안 내려간다). ★**이 파일이 배포되면 그 임시 파일을 지운다**(0150 §3ⓒ).
     *
     * @return string 경로 문자열(존재 보장 아님 — 호출부가 판정한다)
     */
    function lumi_config_path(): string
    {
        $candidates = [
            __DIR__ . '/../../../lumi_config/config.local.php', // 홈 직속(docroot 밖) — 권장
            __DIR__ . '/../../lumi_config/config.local.php',    // 레거시(docroot 안) — 호환
            __DIR__ . '/config.local.php',                      // 로컬/Docker 개발
        ];
        foreach ($candidates as $path) {
            if (is_file($path)) {
                return $path;
            }
        }
        return __DIR__ . '/config.local.php';
    }
}
