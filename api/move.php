<?php
/**
 * LUMI — moving the records of a phone to a new one with an 8-digit code (flag v2Move, client web/moveData.js).
 * POST with a JSON body, ?action=
 *   put   {id, data, old?}  keeps locked records for 10 minutes. {seconds} | 409 taken
 *   take  {id}              gives them out once and empties the row. {data} | 404 not_found
 *   state {id}              was this row taken? {taken}. The old phone asks before it deletes people on the server.
 * The phone locks the records with a key made from the code. Neither the code nor that key comes here.
 *
 * Why the server locks them a second time: 8 digits can all be tried in advance, so a copy of the table alone would be
 * readable. The second key comes from the database password in the config file, which is not in the table.
 * Someone with both the config file and the table can still try all codes.
 */

declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/ratelimit.php';

const MOVE_BODY_MAX = 2000000;
const MOVE_SECONDS = 600;
const MOVE_TAKEN_DAYS = 30;
const MOVE_ROWS_MAX = 300; // locked records at one time, about 450 MB at the very most
const MOVE_ID_RE = '/^[0-9a-f]{32}$/D';
const MOVE_CIPHER = 'aes-256-gcm';

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    json_out(['error' => 'method_not_allowed'], 405);
}
$raw = (string) file_get_contents('php://input', false, null, 0, MOVE_BODY_MAX + 1);
if (strlen($raw) > MOVE_BODY_MAX) {
    json_out(['error' => 'too_big'], 413);
}
$in = json_decode($raw, true);
unset($raw);
$text = static fn (string $name): string => is_array($in) && is_string($in[$name] ?? null) ? $in[$name] : '';
$id = $text('id');
if (!preg_match(MOVE_ID_RE, $id)) {
    json_out(['error' => 'invalid_input'], 400);
}

switch ($_GET['action'] ?? '') {
    case 'put':
        rate_limit('move_put', 30, 3600);
        move_put($id, $text('data'), $text('old'));
        // no break: json_out() ends the request
    case 'take':
        rate_limit('move_take', 30, 3600);
        move_take($id);
    case 'state':
        rate_limit('move_state', 60, 3600);
        json_out(['taken' => q('SELECT 1 FROM lumi_moves WHERE id = ? AND data IS NULL AND expires_at > NOW()',
            [move_row($id)])->fetchColumn() !== false]);
    default:
        json_out(['error' => 'unknown_action'], 400);
}

/** A key of this server for one purpose. */
function move_key(string $purpose): string
{
    static $pass = null;
    $pass ??= (string) (require lumi_config_path())['pass'];
    return hash_hmac('sha256', 'yeona-move:' . $purpose, $pass, true);
}

/** The table does not hold the id itself: a list of all ids can be made in advance. */
function move_row(string $id): string
{
    return hash_hmac('sha256', $id, move_key('row'));
}

function move_put(string $id, string $data, string $old): void
{
    /* 12 bytes nonce + 16 bytes tag are the least a locked text can have. */
    $locked = base64_decode($data, true);
    if ($locked === false || strlen($locked) <= 28) {
        json_out(['error' => 'invalid_input'], 400);
    }
    q('DELETE FROM lumi_moves WHERE expires_at <= NOW()');
    if ((int) q('SELECT COUNT(*) FROM lumi_moves WHERE data IS NOT NULL')->fetchColumn() >= MOVE_ROWS_MAX) {
        json_out(['error' => 'rate_limited'], 429);
    }
    $row = move_row($id);
    $nonce = random_bytes(12);
    $sealed = openssl_encrypt($locked, MOVE_CIPHER, move_key('data'), OPENSSL_RAW_DATA, $nonce, $tag, $row);
    if ($sealed === false) {
        json_out(['error' => 'server_error'], 500);
    }
    $made = q('INSERT IGNORE INTO lumi_moves (id, data, expires_at) VALUES (?, ?, NOW() + INTERVAL ' . MOVE_SECONDS . ' SECOND)',
        [$row, $nonce . $tag . $sealed]);
    if ($made->rowCount() !== 1) {
        json_out(['error' => 'taken'], 409);
    }
    /* A new code ends the one before. A row that was taken stays, see state. */
    if (preg_match(MOVE_ID_RE, $old) && $old !== $id) {
        q('DELETE FROM lumi_moves WHERE id = ? AND data IS NOT NULL', [move_row($old)]);
    }
    json_out(['seconds' => MOVE_SECONDS]);
}

function move_take(string $id): void
{
    $row = move_row($id);
    $sealed = q('SELECT data FROM lumi_moves WHERE id = ? AND data IS NOT NULL AND expires_at > NOW()', [$row])->fetchColumn();
    /* Two phones at the same moment: only the one whose UPDATE empties the row gets the records. */
    if (!is_string($sealed) || q('UPDATE lumi_moves SET data = NULL, expires_at = NOW() + INTERVAL ' . MOVE_TAKEN_DAYS . ' DAY
            WHERE id = ? AND data IS NOT NULL', [$row])->rowCount() !== 1) {
        json_out(['error' => 'not_found'], 404);
    }
    $locked = openssl_decrypt(substr($sealed, 28), MOVE_CIPHER, move_key('data'), OPENSSL_RAW_DATA,
        substr($sealed, 0, 12), substr($sealed, 12, 16), $row);
    if ($locked === false) {
        json_out(['error' => 'not_found'], 404); // the database password was changed in these 10 minutes
    }
    json_out(['data' => base64_encode($locked)]);
}
