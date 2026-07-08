<?php
/**
 * LUMI — PDO 커넥션 + prepared 헬퍼 (B1).
 * 원칙: 모든 쿼리는 prepared statement(문자열 보간 절대 금지). UTF-8(utf8mb4).
 * 접속정보는 api/config.local.php 에서 로드(없으면 명확한 에러).
 */

declare(strict_types=1);

// ── 부트스트랩: 어떤 미처리 예외/치명오류도 HTML 대신 JSON 500 으로 ─────────
// 스택트레이스·파일경로가 응답 바디에 절대 노출되지 않게(정보 유출 차단).
ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');

/** 미처리 예외 → JSON 500(상세는 서버 로그만). */
set_exception_handler(static function (\Throwable $e): void {
    error_log('[lumi] uncaught: ' . $e->getMessage() . ' @ ' . $e->getFile() . ':' . $e->getLine());
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
    }
    echo json_encode(['error' => 'internal_error'], JSON_UNESCAPED_UNICODE);
    exit;
});

/** 치명오류(fatal) → JSON 500(HTML 스택 차단). */
register_shutdown_function(static function (): void {
    $err = error_get_last();
    if ($err !== null && in_array($err['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) {
        error_log('[lumi] fatal: ' . $err['message'] . ' @ ' . $err['file'] . ':' . $err['line']);
        if (!headers_sent()) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['error' => 'internal_error'], JSON_UNESCAPED_UNICODE);
        }
    }
});

/**
 * config.local.php 실경로 해석(단일 진실원 — db()·app_env()·cors.php 가 모두 이걸 씀).
 * 하이브리드(Cafe24) 배포에서 접속정보를 webroot 밖에 두어 웹 노출을 차단한다.
 *  1) webroot 밖: __DIR__/../../lumi_config/config.local.php  (Cafe24 권장 — B-3)
 *  2) 폴백:       __DIR__/config.local.php                    (로컬/Docker 개발)
 * 존재하는 첫 경로를 반환. 둘 다 없으면 폴백 경로(inside)를 반환(호출부가 is_file 로 판정·명확 500).
 */
function lumi_config_path(): string
{
    $outside = __DIR__ . '/../../lumi_config/config.local.php';
    $inside  = __DIR__ . '/config.local.php';
    if (is_file($outside)) {
        return $outside;
    }
    return $inside;
}

/** 단일 PDO 인스턴스 반환(요청당 1회 연결). */
function db(): PDO
{
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }

    $configPath = lumi_config_path();
    if (!is_file($configPath)) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'error' => 'config_missing',
            'message' => 'api/config.local.php 가 없습니다. config.local.example.php 를 복사해 DB 접속정보를 채우세요.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $cfg = require $configPath;
    foreach (['host', 'dbname', 'user', 'pass'] as $key) {
        if (!array_key_exists($key, $cfg)) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode([
                'error' => 'config_invalid',
                'message' => "config.local.php 에 '$key' 키가 없습니다.",
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $charset = $cfg['charset'] ?? 'utf8mb4';
    $port = $cfg['port'] ?? 3306;
    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=%s',
        $cfg['host'],
        (int) $port,
        $cfg['dbname'],
        $charset
    );

    try {
        $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false, // 진짜 prepared statement
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode([
            'error' => 'db_connect_failed',
            'message' => 'DB 연결 실패. 접속정보를 확인하세요.',
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    return $pdo;
}

/**
 * prepared 쿼리 헬퍼. ★ 모든 SQL 은 이 함수를 통해 바인딩 실행.
 * @param string $sql    플레이스홀더(?) 만 사용. 값 보간 금지.
 * @param array  $params 바인딩 값 배열.
 */
function q(string $sql, array $params = []): PDOStatement
{
    try {
        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        return $stmt;
    } catch (PDOException $e) {
        // 내부 메시지/경로/스택은 절대 응답 바디에 노출하지 않는다. 서버 로그만.
        error_log('[lumi] db_error: ' . $e->getMessage());
        json_out(['error' => 'db_error'], 500);
    }
}

/** PDO 핸들 접근자(트랜잭션·행잠금이 필요한 얇은 흐름 전용). */
function pdo(): PDO
{
    return db();
}

/** JSON 응답 출력 후 종료(UTF-8 보존). */
function json_out($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

/** 익명 랜덤 식별자(hex). 식별정보 최소화. */
function gen_id(): string
{
    return bin2hex(random_bytes(12)); // 24 hex chars
}

/**
 * 앱 실행환경('production'|'dev'). config.local.php 의 'app_env' 로만 결정.
 * ★ 기본값 'production' — 설정이 없으면 프로덕션으로 간주(안전한 기본).
 *   dev seam(모의 결제 등)은 명시적으로 app_env='dev' 를 설정했을 때만 열린다.
 * config 로드는 db() 경로를 재사용하지 않는다(DB 미연결에도 판정 가능해야).
 */
function app_env(): string
{
    static $env = null;
    if ($env !== null) {
        return $env;
    }
    $env = 'production';
    $configPath = lumi_config_path();
    if (is_file($configPath)) {
        $cfg = require $configPath;
        if (is_array($cfg) && isset($cfg['app_env']) && $cfg['app_env'] === 'dev') {
            $env = 'dev';
        }
    }
    return $env;
}

/**
 * 배포 마이그레이션 토큰(api/migrate.php 게이트). config.local.php 의 'migrate_token'
 * (충분히 긴 랜덤 문자열)로만 설정된다 — 미설정/빈값이면 '' 반환 → migrate.php 는
 * fail-closed(403). 코드에 토큰 리터럴 없음(불변 #2: 배포 설정값은 config 에).
 * app_env()/poll_ms() 와 동일한 관용 로드(부재·타입불량 → '').
 */
function migrate_token(): string
{
    static $tok = null;
    if ($tok !== null) {
        return $tok;
    }
    $tok = '';
    $configPath = lumi_config_path();
    if (is_file($configPath)) {
        $cfg = require $configPath;
        if (is_array($cfg) && isset($cfg['migrate_token']) && is_string($cfg['migrate_token'])) {
            $tok = $cfg['migrate_token'];
        }
    }
    return $tok;
}

/** 서버 제어 폴링 간격 기본값(ms). 파티 폴링 스로틀 밸브. */
const ROOM_POLL_MS_DEFAULT = 2500;

/**
 * 서버가 지시하는 파티 폴링 간격(ms). room get 응답의 nextPollMs.
 * config.local.php 의 'poll_ms'(양의 정수) 로 오버라이드 — 긴급 스로틀 밸브.
 * 값이 없거나 부적절하면 ROOM_POLL_MS_DEFAULT. [1000, 60000] 로 클램프.
 * config 로드는 app_env() 와 동일한 관용 패턴(부재/파싱불가 → 기본값, fatal 없음).
 */
function poll_ms(): int
{
    static $ms = null;
    if ($ms !== null) {
        return $ms;
    }
    $ms = ROOM_POLL_MS_DEFAULT;
    $configPath = lumi_config_path();
    if (is_file($configPath)) {
        $cfg = require $configPath;
        if (is_array($cfg) && isset($cfg['poll_ms']) && is_int($cfg['poll_ms']) && $cfg['poll_ms'] > 0) {
            $ms = $cfg['poll_ms'];
        }
    }
    $ms = max(1000, min(60000, $ms)); // sane range 클램프
    return $ms;
}
