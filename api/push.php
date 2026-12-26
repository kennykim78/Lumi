<?php
/**
 * LUMI — push messages for the Android app. Two jobs in one file:
 *   1. Requested directly: POST, body only, keeps this phone's push token. Replies {ok}.
 *        {roomId, memberId, key, token}   a seat of a room; key = the seat secret of play.php
 *        {ownerId, personId, token}       a saved person this owner invited
 *   2. Included by room.php and save.php: push_later() sends one message after the reply is out.
 *
 * Off unless config.local.php has 'push' => ['key_file' => '<service account JSON, outside the web root>'].
 * ('send_url' there replaces Google's address; only the local check uses it.)
 * The words are in the app (i18n/ko.json push.*); a message carries only the name of the sentence.
 * Tokens are in no reply and no log. They go away with the room, the saved person, or when Google calls them dead.
 * A failed push never changes the reply, and all calls to Google together take 2 seconds at most.
 */

declare(strict_types=1);

require_once __DIR__ . '/db.php';

const PUSH_BODY_MAX = 2048;
const PUSH_TOKEN_RE = '/^[A-Za-z0-9_:\-]{20,512}$/D';
const PUSH_KEY_RE = '/^[0-9a-f]{32}$/D';
const PUSH_LIMIT_MS = 2000;
const PUSH_SEND_URL = 'https://fcm.googleapis.com/v1/projects/%s/messages:send';
const PUSH_SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';

if (realpath((string) ($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) {
    require_once __DIR__ . '/cors.php';
    require_once __DIR__ . '/ratelimit.php';
    push_request();
}

/** The 'push' part of the config, or null when push is off. */
function push_config(): ?array
{
    $path = lumi_config_path();
    $cfg = is_file($path) ? require $path : null;
    $push = is_array($cfg) ? ($cfg['push'] ?? null) : null;
    return is_array($push) && is_string($push['key_file'] ?? null) && is_file($push['key_file']) ? $push : null;
}

/** Same room or person, same tag: a new message replaces the one still on the screen. No id goes to Google. */
function push_tag(string $id): string
{
    return substr(hash('sha256', 'push:' . $id), 0, 16);
}

function push_request(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        json_out(['error' => 'method_not_allowed'], 405);
    }
    $raw = (string) file_get_contents('php://input', false, null, 0, PUSH_BODY_MAX + 1);
    if (strlen($raw) > PUSH_BODY_MAX) {
        json_out(['error' => 'too_big'], 413);
    }
    $in = json_decode($raw, true);
    $in = is_array($in) ? $in : [];
    $text = static fn (string $name): string => is_string($in[$name] ?? null) ? $in[$name] : '';
    $isRoom = $text('roomId') !== '' && $text('memberId') !== '' && preg_match(PUSH_KEY_RE, $text('key'));
    $isPerson = $text('ownerId') !== '' && $text('personId') !== '';
    if (!preg_match(PUSH_TOKEN_RE, $text('token')) || !($isRoom || $isPerson)) {
        json_out(['error' => 'invalid_input'], 400);
    }

    rate_limit('push_token', 60, 3600);

    if (push_config() === null) {
        json_out(['error' => 'not_found'], 404);
    }
    try {
        if ($isRoom) {
            push_keep_seat($text('roomId'), $text('memberId'), hash('sha256', $text('key')), $text('token'));
        } else {
            push_keep_person($text('ownerId'), $text('personId'), $text('token'));
        }
    } catch (PDOException $e) {
        /* 42S22: a database without the new columns answers like a server without push. */
        if ($e->getCode() === '42S22') {
            json_out(['error' => 'not_found'], 404);
        }
        throw $e;
    }
    json_out(['ok' => true]);
}

/** Everyone in the room can read memberId, so the seat secret decides; the first request of a seat claims it. */
function push_keep_seat(string $roomId, string $memberId, string $hash, string $token): void
{
    $st = db()->prepare('UPDATE members m JOIN rooms r ON r.id = m.room_id SET m.play_key = COALESCE(m.play_key, ?)
        WHERE m.id = ? AND m.room_id = ? AND r.expires_at >= NOW()');
    $st->execute([$hash, $memberId, $roomId]);
    $st = db()->prepare('SELECT m.play_key FROM members m JOIN rooms r ON r.id = m.room_id
        WHERE m.id = ? AND m.room_id = ? AND r.expires_at >= NOW()');
    $st->execute([$memberId, $roomId]);
    $kept = $st->fetchColumn();
    if (!is_string($kept) || !hash_equals($kept, $hash)) {
        json_out(['error' => 'forbidden'], 403);
    }
    db()->prepare('UPDATE members SET push_token = ? WHERE id = ? AND room_id = ?')->execute([$token, $memberId, $roomId]);
}

/** Only while the invite is open: the token has nothing to wait for otherwise. */
function push_keep_person(string $ownerId, string $personId, string $token): void
{
    $where = ' WHERE id = ? AND owner_id = ? AND upgrade_token IS NOT NULL';
    $st = db()->prepare('SELECT 1 FROM saved_people' . $where);
    $st->execute([$personId, $ownerId]);
    if ($st->fetchColumn() === false) {
        json_out(['error' => 'forbidden'], 403);
    }
    db()->prepare('UPDATE saved_people SET push_token = ?' . $where)->execute([$token, $personId, $ownerId]);
}

/**
 * Sends one message once the reply is out. $find runs then and returns [token or null, sentence, tag, seconds to live].
 * Call it just before json_out().
 */
function push_later(callable $find): void
{
    register_shutdown_function(static function () use ($find): void {
        try {
            $push = push_config();
            if ($push === null) {
                return;
            }
            while (ob_get_level() > 0) {
                ob_end_flush();
            }
            flush();
            if (function_exists('fastcgi_finish_request')) {
                fastcgi_finish_request();
            }
            $found = $find();
            if (is_string($found[0])) {
                push_send($push, ...$found);
            }
        } catch (\Throwable $e) {
            /* 42S22 = no push columns yet. The class name only: a message could hold a value. */
            if (!($e instanceof PDOException && $e->getCode() === '42S22')) {
                error_log('[lumi] push_failed: ' . get_class($e));
            }
        }
    });
}

/** The first column of the first row, or null. Never q(): it would write a second reply on an error. */
function push_value(string $sql, array $params): ?string
{
    $st = db()->prepare($sql);
    $st->execute($params);
    $value = $st->fetchColumn();
    return is_string($value) ? $value : null;
}

/** A friend joined: the host hears it. */
function push_joined(string $roomId): void
{
    push_later(static fn (): array => [
        push_value('SELECT m.push_token FROM rooms r JOIN members m ON m.id = r.host_id AND m.room_id = r.id WHERE r.id = ?', [$roomId]),
        'joined', push_tag($roomId), 21600,
    ]);
}

/** A card was picked for the first time in a two-person room: the other member hears it. */
function push_picked(string $roomId, string $memberId, bool $both): void
{
    push_later(static fn (): array => [
        push_value('SELECT push_token FROM members WHERE room_id = ? AND id <> ? AND push_token IS NOT NULL LIMIT 1', [$roomId, $memberId]),
        $both ? 'pickedBoth' : 'picked', push_tag($roomId), 21600,
    ]);
}

/** The invited friend entered a birthday: the sender hears it once, and the token is gone. */
function push_birthday(string $personId): void
{
    push_later(static function () use ($personId): array {
        $token = push_value('SELECT push_token FROM saved_people WHERE id = ?', [$personId]);
        db()->prepare('UPDATE saved_people SET push_token = NULL WHERE id = ?')->execute([$personId]);
        return [$token, 'birthday', push_tag($personId), 604800];
    });
}

/** The owner took the birthday back (save clear): the invite is over, so its token goes too. */
function push_forget(string $personId, string $ownerId): void
{
    try {
        db()->prepare('UPDATE saved_people SET push_token = NULL WHERE id = ? AND owner_id = ?')->execute([$personId, $ownerId]);
    } catch (PDOException $e) {
        if ($e->getCode() !== '42S22') {
            throw $e;
        }
    }
}

/** @return array{0:int,1:string} status (0 = no answer) and body */
function push_post(string $url, array $headers, string $body, float $deadline): array
{
    $left = (int) (($deadline - microtime(true)) * 1000);
    if ($left <= 0) {
        return [0, ''];
    }
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST => true, CURLOPT_POSTFIELDS => $body, CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT_MS => $left, CURLOPT_NOSIGNAL => true,
    ]);
    $answer = curl_exec($ch);
    return [(int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE), is_string($answer) ? $answer : ''];
}

/** Google's access token: kept in the database until 5 minutes before it ends. */
function push_access(array $account, float $deadline): ?string
{
    $kept = push_value('SELECT token FROM lumi_push_access WHERE id = 1 AND expires_at > NOW()', []);
    if ($kept !== null) {
        return $kept;
    }
    $url = static fn (string $s): string => rtrim(strtr(base64_encode($s), '+/', '-_'), '=');
    $now = time();
    $unsigned = $url('{"alg":"RS256","typ":"JWT"}') . '.' . $url((string) json_encode([
        'iss' => $account['client_email'], 'scope' => PUSH_SCOPE, 'aud' => $account['token_uri'],
        'iat' => $now, 'exp' => $now + 3600,
    ], JSON_UNESCAPED_SLASHES));
    if (!openssl_sign($unsigned, $signature, $account['private_key'], OPENSSL_ALGO_SHA256)) {
        error_log('[lumi] push_failed: sign');
        return null;
    }
    [$status, $body] = push_post($account['token_uri'], ['Content-Type: application/x-www-form-urlencoded'], http_build_query([
        'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer', 'assertion' => $unsigned . '.' . $url($signature),
    ]), $deadline);
    $reply = json_decode($body, true);
    if ($status !== 200 || !is_string($reply['access_token'] ?? null)) {
        error_log('[lumi] push_failed: access ' . $status);
        return null;
    }
    db()->prepare('REPLACE INTO lumi_push_access (id, token, expires_at) VALUES (1, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))')
        ->execute([$reply['access_token'], max(0, (int) ($reply['expires_in'] ?? 0) - 300)]);
    return $reply['access_token'];
}

function push_send(array $push, string $token, string $sentence, string $tag, int $seconds): void
{
    $deadline = microtime(true) + PUSH_LIMIT_MS / 1000;
    $account = json_decode((string) file_get_contents($push['key_file']), true, 8, JSON_THROW_ON_ERROR);
    $access = push_access($account, $deadline);
    if ($access === null) {
        return;
    }
    $message = ['message' => [
        'token' => $token,
        'data' => ['about' => $tag], // A tap hands it to the app, which finds its own room or person by it.
        'android' => [
            'priority' => 'HIGH', 'ttl' => $seconds . 's',
            'notification' => ['channel_id' => 'friend', 'tag' => $tag, 'body_loc_key' => 'push_' . $sentence],
        ],
    ]];
    [$status, $body] = push_post($push['send_url'] ?? sprintf(PUSH_SEND_URL, $account['project_id']),
        ['Content-Type: application/json', 'Authorization: Bearer ' . $access], (string) json_encode($message), $deadline);
    if ($status === 200) {
        return;
    }
    error_log('[lumi] push_failed: send ' . $status);
    if ($status === 401) {
        db()->prepare('DELETE FROM lumi_push_access WHERE id = 1')->execute();
    } elseif ($status === 404 && str_contains($body, 'UNREGISTERED')) {
        db()->prepare('UPDATE members SET push_token = NULL WHERE push_token = ?')->execute([$token]);
        db()->prepare('UPDATE saved_people SET push_token = NULL WHERE push_token = ?')->execute([$token]);
    }
}
