<?php
/**
 * 0366 DBM — `tools/room-pair-cols-harness.mjs` 의 **읽기 측정기**(npm test 밖 · 수동 하네스 전용 · api/ 와 무관).
 *
 * 한 판 = 이 프로세스 하나 = PDO 연결 하나. 하네스가 `<dir>/q-<n>.json` 을 놓으면 그 SELECT 를 prepared 로 돌려
 * `<dir>/r-<n>.json` 에 결과를 쓴다(임시 파일 → rename). stdout 은 판정에 안 쓴다 — 「빈 stdout」 이 뜻을 갖지 않게.
 *   결과 = {n, conn, ok, rows, rowCount} 또는 {n, conn, ok:false, error}. 값은 전부 문자열(NULL 은 null).
 *   SELECT 아닌 요청 · 꼴 밖 요청 = ok:false(이름으로) — 하네스가 INVALID 로 낸다.
 * 시작: `php room-pair-cols-reader.php <dir>` · 설정 = `<dir>/conf.json` {host, port, db, user, pass}.
 *   연결되면 `<dir>/ready.json` {conn} · `<dir>/stop` 이 생기면 끝난다.
 */
declare(strict_types=1);

$dir = $argv[1] ?? '';
if ($dir === '' || !is_dir($dir)) {
    fwrite(STDERR, "reader: dir 없음\n");
    exit(2);
}
$conf = json_decode((string) @file_get_contents($dir . '/conf.json'), true);
if (!is_array($conf)) {
    fwrite(STDERR, "reader: conf.json 없음\n");
    exit(2);
}

function put_atomic(string $path, string $text): void
{
    $tmp = $path . '.tmp';
    file_put_contents($tmp, $text);
    rename($tmp, $path);
}

$dsn = 'mysql:host=' . $conf['host'] . ';port=' . (int) $conf['port'] . ';dbname=' . $conf['db'] . ';charset=utf8mb4';
$pdo = new PDO($dsn, (string) $conf['user'], (string) $conf['pass'], [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_STRINGIFY_FETCHES => true,
]);
$conn = (string) $pdo->query('SELECT CONNECTION_ID()')->fetchColumn();
put_atomic($dir . '/ready.json', json_encode(['conn' => $conn]));

$seen = 0;
while (true) {
    if (is_file($dir . '/stop')) {
        break;
    }
    $next = $seen + 1;
    $q = $dir . '/q-' . $next . '.json';
    if (!is_file($q)) {
        usleep(1000);
        continue;
    }
    $req = json_decode((string) file_get_contents($q), true);
    $res = ['n' => $next, 'conn' => $conn];
    try {
        if (!is_array($req) || ($req['n'] ?? null) !== $next || !is_string($req['sql'] ?? null)) {
            throw new RuntimeException('요청 꼴 밖');
        }
        if (!preg_match('/^\s*SELECT\b/i', $req['sql'])) {
            throw new RuntimeException('SELECT 만 받는다');
        }
        $params = $req['params'] ?? [];
        if (!is_array($params)) {
            throw new RuntimeException('params 꼴 밖');
        }
        $st = $pdo->prepare($req['sql']);
        $st->execute(array_values($params));
        $rows = $st->fetchAll(PDO::FETCH_NUM);
        $st->closeCursor();
        $res += ['ok' => true, 'rows' => $rows, 'rowCount' => count($rows)];
    } catch (Throwable $e) {
        $res += ['ok' => false, 'error' => get_class($e) . ': ' . $e->getMessage()];
    }
    $text = json_encode($res, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    put_atomic($dir . '/r-' . $next . '.json', $text === false ? '' : $text);
    $seen = $next;
}
exit(0);
