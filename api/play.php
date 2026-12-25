<?php
/**
 * LUMI — several phones playing one game (balloon). One POST, body only:
 *   {roomId, memberId, key, game, since, start?, open?, move?}
 * A sealed log of rounds and random numbers per room (rooms.play). No game rules here: each phone replays the log
 * in web/play/rules/. The contract is the mock (tools/mock-api.mjs, "play.php"); tools/play-php.test.mjs
 * compares the two. Hidden from other phones: the moves of an open round and random numbers not drawn yet.
 * A member claims its seat with a secret on first use; only the SHA-256 is stored and the key is never logged.
 * Deadlines are read and written with the database clock. The log and the hashes go away with the room.
 */

declare(strict_types=1);

require_once __DIR__ . '/cors.php';
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/ratelimit.php';
require_once __DIR__ . '/../cron/cleanup.php';

const PLAY_BODY_MAX = 2048;
const PLAY_ROUNDS_MAX = 400;
const PLAY_POLL_MS = 2000;
const PLAY_KEY_RE = '/^[0-9a-f]{32}$/D';
/* Per address and hour. Eight phones on one Wi-Fi asking every 2 seconds make 14,400. The window stays at one hour:
 * the clean-up in rate_limit() removes rows of every action older than two windows of the caller. */
const PLAY_RATE_LIMIT = 30000;
const PLAY_RATE_WINDOW = 3600;

play_request();

/** A JSON number with no fraction inside [low, high] → int, anything else → null (JS Number.isInteger). */
function play_int($v, int $low, int $high): ?int
{
    if (is_float($v) && is_finite($v) && floor($v) === $v && $v >= $low && $v <= $high) {
        return (int) $v;
    }
    return is_int($v) && $v >= $low && $v <= $high ? $v : null;
}

function play_draws(): array
{
    return [random_int(0, 999999999), random_int(0, 999999999), random_int(0, 999999999), random_int(0, 999999999)];
}

function play_closed(array $round): array
{
    $round['closed'] = true;
    $round['draws'] = play_draws();
    unset($round['until']);
    return $round;
}

/** Changes $play as the request asks. Returns [status, error] when refused; what changed before that stays. */
function play_act(?array &$play, array $memberIds, string $memberId, object $in, int $nowMs, bool &$changed): ?array
{
    if ($play !== null && $play['rounds'] !== []) {
        $i = count($play['rounds']) - 1;
        if (!$play['rounds'][$i]['closed'] && $nowMs >= $play['rounds'][$i]['until']) {
            $play['rounds'][$i] = play_closed($play['rounds'][$i]);
            $changed = true;
        }
    }
    $game = play_int($in->game ?? null, 0, PHP_INT_MAX);

    if (property_exists($in, 'start')) {
        $seats = $in->start->seats ?? null;
        $rules = play_int($in->start->rules ?? null, 1, 1000);
        $ok = is_array($seats) && count($seats) >= 2 && count($seats) <= 8 && $rules !== null;
        if ($ok) {
            foreach ($seats as $id) {
                $ok = $ok && is_string($id) && in_array($id, $memberIds, true);
            }
            $ok = $ok && count(array_unique($seats)) === count($seats);
        }
        if (!$ok) {
            return [400, 'invalid_start'];
        }
        if ($game === ($play['game'] ?? 0) + 1) {
            /* While a round is open (an expired one was closed above) only a seat of that game may replace it. */
            $last = $play === null || $play['rounds'] === [] ? null : $play['rounds'][count($play['rounds']) - 1];
            if ($last !== null && !$last['closed'] && !in_array($memberId, $play['seats'], true)) {
                return [409, 'game_running'];
            }
            $play =['game' => $game, 'rules' => $rules, 'seats' => $seats, 'draws' => play_draws(), 'rounds' => []];
            $changed = true;
            return null;
        }
    }
    /* A phone that is behind sent its moves for another game. */
    if ($play === null || $game !== $play['game']) {
        return null;
    }
    $found = array_search($memberId, $play['seats'], true);
    $seat = $found === false ? -1 : $found;

    if (property_exists($in, 'open')) {
        if ($seat < 0) {
            return [403, 'no_seat'];
        }
        $n = play_int($in->open->n ?? null, 0, PLAY_ROUNDS_MAX - 1);
        $secs = play_int($in->open->secs ?? null, 10, 60);
        $raw = $in->open->wait ?? null;
        $wait = [];
        if (is_array($raw)) {
            foreach ($raw as $x) {
                $wait[] = play_int($x, 0, count($play['seats']) - 1);
            }
        }
        $need = play_int($in->open->need ?? null, 1, max(1, count($wait)));
        if ($n === null || $wait === [] || in_array(null, $wait, true) || count(array_unique($wait)) !== count($wait)
            || $need === null || $secs === null) {
            return [400, 'invalid_open'];
        }
        $rounds = count($play['rounds']);
        if ($n < $rounds) {
            if ($play['rounds'][$n]['need'] !== $need || $play['rounds'][$n]['wait'] !== $wait) {
                return [409, 'round_differs'];
            }
        } else {
            if ($n !== $rounds || ($rounds > 0 && !$play['rounds'][$rounds - 1]['closed'])) {
                return [409, 'round_differs'];
            }
            $play['rounds'][] = ['n' => $n, 'wait' => $wait, 'need' => $need, 'moves' => [], 'closed' => false,
                'until' => $nowMs + $secs * 1000];
            $changed = true;
        }
    }

    if (property_exists($in, 'move')) {
        if ($seat < 0) {
            return [403, 'no_seat'];
        }
        $n = play_int($in->move->n ?? null, 0, PLAY_ROUNDS_MAX - 1);
        $value = $in->move->value ?? null;
        /* 1..8 as the client counts them (UTF-16 units). */
        $length = is_string($value) ? intdiv(strlen(mb_convert_encoding($value, 'UTF-16LE', 'UTF-8')), 2) : 0;
        if ($n === null || $length < 1 || $length > 8) {
            return [400, 'invalid_move'];
        }
        if ($n >= count($play['rounds']) || $play['rounds'][$n]['closed']) {
            return [409, 'round_closed'];
        }
        $round = $play['rounds'][$n];
        if (!in_array($seat, $round['wait'], true)) {
            return [409, 'not_waiting'];
        }
        if (!in_array($seat, array_column($round['moves'], 0), true)) {
            $round['moves'][] = [$seat, $value];
            $changed = true;
        }
        if (count($round['moves']) >= $round['need']) {
            $round = play_closed($round);
            $changed = true;
        }
        $play['rounds'][$n] = $round;
    }
    return null;
}

/** What this phone may see: closed rounds, the number of the open one and its own move in it. */
function play_view(?array $play, string $memberId, object $in): array
{
    if ($play === null) {
        return ['game' => 0, 'rules' => null, 'seats' => [], 'draws' => [], 'rounds' => [], 'open' => null,
            'mine' => null, 'nextPollMs' => PLAY_POLL_MS];
    }
    $since = play_int($in->game ?? null, 0, PHP_INT_MAX) === $play['game']
        ? (play_int($in->since ?? null, 0, PLAY_ROUNDS_MAX) ?? 0) : 0;
    $rounds = [];
    $open = null;
    $mine = null;
    $found = array_search($memberId, $play['seats'], true);
    foreach ($play['rounds'] as $round) {
        if ($round['closed']) {
            if ($round['n'] >= $since) {
                $rounds[] = $round;
            }
            continue;
        }
        $open = $round['n'];
        foreach ($round['moves'] as [$who, $value]) {
            if ($who === $found) {
                $mine = $value;
            }
        }
    }
    return ['game' => $play['game'], 'rules' => $play['rules'], 'seats' => $play['seats'], 'draws' => $play['draws'],
        'rounds' => $rounds, 'open' => $open, 'mine' => $mine, 'nextPollMs' => PLAY_POLL_MS];
}

/** One request inside one transaction, the room row locked. Returns [status, body]; the caller commits. */
function play_locked(PDO $pdo, string $roomId, string $memberId, string $hash, object $in): array
{
    $st = $pdo->prepare('SELECT id, (expires_at < NOW()) AS is_expired, play FROM rooms WHERE id = ? FOR UPDATE');
    $st->execute([$roomId]);
    $room = $st->fetch();
    /* The column compares ignoring case; ids are exact. */
    if (!$room || $room['id'] !== $roomId) {
        return [404, ['error' => 'room_not_found']];
    }
    if ((int) $room['is_expired'] === 1) {
        return [410, ['error' => 'room_expired']];
    }
    $st = $pdo->prepare('SELECT id, play_key FROM members WHERE room_id = ?');
    $st->execute([$roomId]);
    $keys = [];
    foreach ($st->fetchAll() as $row) {
        $keys[(string) $row['id']] = $row['play_key'];
    }
    if (!array_key_exists($memberId, $keys)) {
        return [403, ['error' => 'forbidden']];
    }
    /* get shows every memberId, so the first request of a member claims it with a secret. */
    if ($keys[$memberId] === null) {
        $pdo->prepare('UPDATE members SET play_key = ? WHERE id = ? AND room_id = ?')->execute([$hash, $memberId, $roomId]);
    } elseif (!hash_equals($keys[$memberId], $hash)) {
        return [403, ['error' => 'forbidden']];
    }

    /* Asked after the lock is held, so a request that waited sees the time it really runs. */
    $st = $pdo->prepare('SELECT FLOOR(UNIX_TIMESTAMP(NOW(3)) * 1000) AS now_ms');
    $st->execute();
    $nowMs = (int) $st->fetch()['now_ms'];

    $play = $room['play'] === null ? null : json_decode($room['play'], true, 16, JSON_THROW_ON_ERROR);
    $changed = false;
    $refused = play_act($play, array_map('strval', array_keys($keys)), $memberId, $in, $nowMs, $changed);
    if ($changed) {
        $pdo->prepare('UPDATE rooms SET play = ? WHERE id = ?')
            ->execute([json_encode($play, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $roomId]);
    }
    return $refused ? [$refused[0], ['error' => $refused[1]]] : [200, play_view($play, $memberId, $in)];
}

function play_request(): void
{
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        json_out(['error' => 'method_not_allowed'], 405);
    }
    $raw = (string) file_get_contents('php://input', false, null, 0, PLAY_BODY_MAX + 1);
    if (strlen($raw) > PLAY_BODY_MAX) {
        json_out(['error' => 'too_big'], 413);
    }
    $in = json_decode($raw);
    if (!is_object($in)) {
        $in = new stdClass();
    }
    $roomId = $in->roomId ?? null;
    $memberId = $in->memberId ?? null;
    $key = $in->key ?? null;
    if (!is_string($roomId) || !is_string($memberId) || !is_string($key) || !preg_match(PLAY_KEY_RE, $key)) {
        json_out(['error' => 'invalid_input'], 400);
    }

    rate_limit('room_play', PLAY_RATE_LIMIT, PLAY_RATE_WINDOW);

    $pdo = pdo();
    try {
        $pdo->beginTransaction();
        [$status, $body] = play_locked($pdo, $roomId, $memberId, hash('sha256', $key), $in);
        $pdo->commit();
    } catch (\Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        /* A database without the two columns answers like a server without this file: the game is not offered. */
        if ($e instanceof PDOException && ($e->getCode() === '42S22' || (int) ($e->errorInfo[1] ?? 0) === 1054)) {
            json_out(['error' => 'not_found'], 404);
        }
        throw $e;
    }
    if ($status === 410) {
        cleanup_expired_rooms();
    }
    json_out($body, $status);
}
