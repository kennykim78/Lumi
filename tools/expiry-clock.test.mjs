/**
 * ★★**만료 판정은 두 시계를 섞지 않는다** — 잠금 (2026-08-30 · 지시 `0126` 조건 1).
 *
 * 실측이 시켰다(`_workspace/0126/clock-sites.before.txt`): `expires_at` 은 **MySQL 벽시계**로 적히는데
 * `strtotime` 은 **PHP 시간대**로 읽었다. 로컬(PHP `Europe/Berlin` ↔ MariaDB `Asia/Seoul`)에서
 * **7시간(25,200초)** 어긋났고, 만료 **1분·2시간·6시간** 지난 방에 **합류가 됐다**.
 * 「이 방은 6시간 뒤 자동으로 사라져요」는 **화면 약속이자 방침 3-b 의 문장**이라 이건 **약속 위반**이다.
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다 — 상위 조항):
 *   · **본다** — `api/*.php` **소스의 모양**: ① 만료 게이트가 **SQL 안에서** 비교하나
 *     ② **DB 시각을 PHP 시계로 읽는 자리가 몇 개나 남았나**(등재부와 대조) ③ 탐지기가
 *     **옛 형태를 실제로 잡나**(양성 대조).
 *   · ⛔**안 본다** — **실행**이다. 이 파일은 PHP 도 MySQL 도 안 띄운다.
 *     ⇒ 「만료 1분 지난 방이 410 으로 막힌다」의 근거는 이 초록이 아니라
 *        `_workspace/0126/clock-sites.after.txt`(실 PHP + MariaDB · 시계를 옮겨서)다.
 *        **초록을 그 근거로 오독하지 마라.**
 *   · ⛔**안 본다** — **실서버의 시간대 설정**. 로컬 XAMPP 에서 7시간이었다는 것이
 *     Cafe24 에서도 그렇다는 뜻은 아니다(`0127` 보고 §A-5).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/**
 * ★**주석을 먼저 걷어낸다.** 이 잠금이 찾는 옛 형태(`strtotime(...) < time()`)는
 * **바로 그 고친 자리의 주석에 인용돼 있다**(무엇을 고쳤는지 적어 뒀으니까).
 * 주석을 안 걷으면 **고쳐 놓고도 빨간불**이고, 그러면 다음 사람이 주석을 지운다 —
 * ★**검사가 기록을 지우게 만드는 것**이 이 회차가 피하려는 바로 그 형태다.
 * ⚠️ 문자열 리터럴 안의 `//` 는 안 본다(이 파일들에는 URL 리터럴이 없다 — `EC0` 가 그걸 든다).
 * @param {string} src
 * @returns {string} 주석을 공백으로 바꾼 소스(줄 수·오프셋 보존)
 */
export function stripPhpComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|\n)([^\n]*?)(\/\/[^\n]*)/g, (m, a, b, c) => a + b + c.replace(/[^\n]/g, ' '))
    .replace(/(^|\n)([^\n]*?)(#[^\n]*)/g, (m, a, b, c) => (b.includes("'") || b.includes('"') ? m : a + b + c.replace(/[^\n]/g, ' ')));
}

/** `api/` 의 php 파일 전부(손으로 안 적는다). */
function apiFiles() {
  return readdirSync(join(ROOT, 'api')).filter((f) => /\.php$/.test(f)).map((f) => `api/${f}`);
}
const SRC = new Map(apiFiles().map((f) => [f, stripPhpComments(readFileSync(join(ROOT, f), 'utf8'))]));

/** ★**두 시계를 섞는 형태** — DB 시각 문자열을 PHP 시계(`strtotime`)로 읽는 자리. */
const MIXES = /strtotime\s*\(/g;
/** ★**옛 만료 게이트의 형태** — PHP 시계끼리 비교해 만료를 판정한다. */
const OLD_GATE = /strtotime\s*\([^)]*expires_at[^)]*\)\s*[<>]\s*time\s*\(\s*\)/;

/**
 * ★**아직 PHP 시계로 읽는 자리** — 등재부. 고칠 수 없거나 이 회차 범위 밖인 것을 **세어서 남긴다**.
 * ⚠️ 전부 **밖으로 나가는 epoch 변환**이다(만료 **판정**은 아니다) — 그래서 방이 더 살지는 않는다.
 *    그러나 클라가 제 시계와 맞대면 **어긋난 시각**을 본다. 실측 어긋남 **25,200초**.
 */
export const CLOCK_DEBT = Object.freeze([
  { file: 'api/room.php', what: 'createdAt(ms epoch) — 클라 approxMeetTime 이 쓸 값', count: 1,
    ifWrong: '모임 시각이 어긋난 시각으로 뜬다. ★지금은 **소비처 0**(grep) 이라 안 보이는데, 배선되면'
      + ' `days < 0` 이라 **조용히 null**(모임 시각이 아예 안 뜬다)' },
  { file: 'api/room.php', what: 'ttl(남은 초) — 소비처 grep 0', count: 1,
    ifWrong: '서버가 **13시간 남았다**고 답한다(실측 46,800초 · 약속은 6시간). 와이어에는 있고 읽는 쪽이 0' },
  { file: 'api/room.php', what: 'openedAt(get) — 게스트 추종은 truthy 만 본다', count: 1,
    ifWrong: '**지금은 무해**하다(값이 아니라 있고 없음만 본다). 시각으로 비교하는 날 게스트가 안 따라온다' },
  { file: 'api/room.php', what: 'openedAt(update) — 위와 같은 값', count: 1,
    ifWrong: '위와 같다' },
  { file: 'api/report.php', what: 'paidAt(ms epoch)', count: 1,
    ifWrong: '구매 시각이 어긋난다. ★과금은 **1차 오픈 범위 밖**이라 어긋남을 안 쟀다' },
]);

test('EC0 ★자를 먼저 잠근다 — 주석을 걷어도 코드는 안 줄어든다', () => {
  for (const [f, stripped] of SRC) {
    const raw = readFileSync(join(ROOT, f), 'utf8');
    assert.equal(stripped.split('\n').length, raw.split('\n').length,
      `${f}: 주석을 걷다가 줄 수가 바뀌었다 — 줄 번호가 안 맞으면 이 잠금의 좌표가 깨진다`);
    /* 코드 토큰이 살아 있나 — 주석 제거기가 너무 많이 먹으면 **아무것도 못 찾고 초록**이 된다. */
    if (/function\s+\w+/.test(raw)) {
      assert.match(stripped, /function\s+\w+/,
        `${f}: 주석을 걷었더니 함수 선언도 사라졌다 — 자가 너무 많이 먹는다(공허한 초록)`);
    }
  }
});

test('EC1 ★★만료 게이트가 PHP 시계로 판정하지 않는다(코드에서 · 주석은 뺀다)', () => {
  for (const [f, src] of SRC) {
    assert.ok(!OLD_GATE.test(src),
      `${f}: 만료를 \`strtotime(expires_at) < time()\` 으로 판정한다 — **두 시계를 섞는다**.`
      + ' `expires_at` 은 DB 벽시계다. 비교를 SQL 안에서 해라(`(expires_at < NOW()) AS is_expired`).'
      + ' 실측: 로컬에서 방이 **7시간 더 살았다**(지시 `0126`).');
  }
});

test('EC2 ★만료 판정은 SQL 안에서 한다(room.php 가 그 모양을 든다)', () => {
  const src = SRC.get('api/room.php');
  assert.ok(src, 'api/room.php 를 못 읽었다 — 이 잠금의 좌표가 깨졌다');
  const sqlGate = (src.match(/expires_at\s*<\s*NOW\(\)\s*\)\s*AS\s+is_expired/g) || []).length;
  /* 12-S 의도된 갱신: 3 → 4 — 넷째 = `room_pick` 의 방 조회(roomId · SQL 시계 · join 과 같은 꼴). 제자리 확인은 아래 pickGate. */
  assert.equal(sqlGate, 4,
    `방을 코드·id 로 찾는 네 갈래(join code · join roomId · resolve code · pick roomId) 중 ${sqlGate}개만 SQL 로 만료를 판정한다 — `
    + '한쪽만 고치면 **그 갈래로 들어온 사람에게는 옛 버그 그대로**다');
  const pickAt = src.indexOf('function room_pick');
  assert.ok(pickAt >= 0, 'function room_pick 을 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const pickRest = src.slice(pickAt + 'function room_pick'.length);
  const pickBody = pickRest.slice(0, Math.max(0, pickRest.search(/\bfunction\s+\w+/)) || undefined);
  assert.equal((pickBody.match(/expires_at\s*<\s*NOW\(\)\s*\)\s*AS\s+is_expired/g) || []).length, 1, 'room_pick 몸 안 SQL 만료 판정이 1회가 아니다');
  assert.match(src, /\(int\)\s*\$room\['is_expired'\]\s*===\s*1/,
    '만료 컬럼을 읽어 판정하는 자리가 없다 — 컬럼만 뽑고 안 쓰면 게이트가 사라진 것이다');
  /* ⓑ 합이 맞는 것과 제자리에 담긴 것은 다른 축(0364 §20-3) — resolve 몸 안에 각 1 회.
     (개수만 맞고 resolve 가 빠진 채 다른 곳에 하나 더해지는 것을 막는다.) */
  const at = src.indexOf('function room_resolve');
  assert.ok(at >= 0, 'function room_resolve 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  const rest = src.slice(at + 'function room_resolve'.length);
  const nextFn = rest.search(/\bfunction\s+\w+/);
  const body = nextFn < 0 ? rest : rest.slice(0, nextFn);
  if (Buffer.byteLength(body.trim()) === 0) throw new Error('room_resolve 몸 자르기가 0 바이트다 — 모르면 터진다');
  const inBodyGate = (body.match(/expires_at\s*<\s*NOW\(\)\s*\)\s*AS\s+is_expired/g) || []).length;
  const inBodyUse = (body.match(/\(int\)\s*\$room\['is_expired'\]\s*===\s*1/g) || []).length;
  assert.equal(inBodyGate, 1, `room_resolve 몸 안 \`(expires_at < NOW()) AS is_expired\` 가 ${inBodyGate}회다(1 이어야)`);
  assert.equal(inBodyUse, 1, `room_resolve 몸 안 \`(int)$room['is_expired'] === 1\` 판정이 ${inBodyUse}회다(1 이어야)`);
});

test('EC3 ★★양성 대조 — 탐지기가 **옛 형태를 실제로 잡는다**', () => {
  /* 이게 없으면 `EC1` 은 「한 번도 울어 본 적 없는 초록」이다.
     고치기 **전** 코드를 그대로 먹여 본다(파일은 안 건드린다). */
  const before = "    if (strtotime($room['expires_at']) < time()) {\n        json_out([], 410);\n    }";
  assert.ok(OLD_GATE.test(before), '탐지기가 옛 형태를 못 잡는다 — 이 잠금은 아무것도 안 막는다');
  /* 그리고 **지금 코드**는 안 잡혀야 한다(거짓 양성 0). */
  assert.ok(!OLD_GATE.test(SRC.get('api/room.php')), '고친 코드가 옛 형태로 잡힌다 — 탐지기가 너무 넓다');
  /* ★주석 안의 인용에는 안 걸린다 — 원본에는 그 문장이 **있다**(무엇을 고쳤는지 적어 뒀다). */
  const raw = readFileSync(join(ROOT, 'api/room.php'), 'utf8');
  assert.ok(OLD_GATE.test(raw),
    '주석의 인용이 사라졌다 — 이 검사가 「주석을 걷어야 한다」를 드는 근거가 같이 사라진다');
});

test('EC5 ★★「접속이 있을 때 함께 처리」가 참이다 — **전역 스윕**이고 접근 경로에 걸려 있다', () => {
  /* 방침 문장: 「파기는 서비스 접속이 있을 때 함께 처리되므로 …」(지시 `0128` 조건 3ⓑ).
     `0119` 가 실측으로 확인했고, 이 잠금은 그 문장이 **매번** 참인지를 든다.
     ⚠️★**안 보는 것** — 실서버에서 그 접근이 **실제로 오는지**(트래픽). 그건 `tools/true-for-now.mjs`
       의 `room-purge-on-traffic` 이 「트래픽이 없어서 참」으로 등재하고 있다. */
  const cron = readFileSync(join(ROOT, 'cron/cleanup.php'), 'utf8');
  const sweep = cron.match(/function cleanup_expired_rooms[\s\S]*?\n\}/);
  assert.ok(sweep, 'cleanup_expired_rooms 를 못 찾았다 — 이 잠금의 좌표가 깨졌다');
  /* ① **전역**이다 — 방 하나만 지우면 「접속이 있을 때 함께」가 거짓이 된다. */
  assert.match(sweep[0], /DELETE FROM rooms WHERE expires_at < NOW\(\)/,
    '스윕이 전역 DELETE 가 아니다 — 그러면 「접속이 있을 때 **함께**」가 거짓이다');
  assert.ok(!/WHERE[\s\S]*\bid\s*=\s*\?/.test(sweep[0]),
    '스윕에 방 id 조건이 붙었다 — 남의 만료 방은 안 지워진다');
  /* ② **접근 경로에 걸려 있다** — 주석이 아니라 코드에서. */
  const room = SRC.get('api/room.php');
  const calls = (room.match(/cleanup_expired_rooms\(\)/g) || []).length;
  assert.ok(calls >= 3,
    `접근 경로에서 스윕을 ${calls}곳에서만 부른다 — create·join·get 셋 다 걸려 있어야 「아무 접속이나」가 참이다`);
  /* ③ ★**크론은 우리가 안 건다** — 리포에 등록 명령이 없다는 사실을 **잠가 둔다**(그래야
       「cron 이 돈다」를 근거로 쓰는 다음 사람이 멈춘다). */
  assert.match(cron, /PHP_SAPI === 'cli'/,
    'cron 파일이 CLI 게이트를 잃었다 — include 만 해도 스윕이 도는 상태가 된다');
});

test('EC4 ★남은 빚을 **센다** — 늘면 울고, 줄면 등재를 지우라고 운다', () => {
  const want = CLOCK_DEBT.reduce((a, r) => a + r.count, 0);
  let found = 0;
  const perFile = new Map();
  for (const [f, src] of SRC) {
    const n = (src.match(MIXES) || []).length;
    if (n) perFile.set(f, n);
    found += n;
  }
  const registered = new Map();
  for (const r of CLOCK_DEBT) registered.set(r.file, (registered.get(r.file) || 0) + r.count);

  assert.equal(found, want,
    `DB 시각을 PHP 시계로 읽는 자리가 **${found}개**인데 등재는 **${want}개**다.\n`
    + `  파일별 실제: ${JSON.stringify([...perFile])}\n  등재: ${JSON.stringify([...registered])}\n`
    + '  ★늘었으면 **새 자리가 생겼다**(같은 뿌리의 다음 버그) · 줄었으면 **등재가 낡았다**(지워라).');
  for (const [f, n] of perFile) {
    assert.equal(registered.get(f) || 0, n, `${f}: 실제 ${n}개 ↔ 등재 ${registered.get(f) || 0}개`);
  }
});
