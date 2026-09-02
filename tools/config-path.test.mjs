/**
 * ★★**경로 후보 목록은 한 곳에만 있다** — 잠금 (2026-09-02 · 지시 `0150` 조건 2ⓑ).
 *
 * ★**무엇이 이 잠금을 부르게 했나** — `api/cors.php` 가 `api/db.php` 의 후보 목록을 **베껴** 갖고 있었고,
 *   2026-07-14 장애 교훈(후보 1번을 docroot 밖으로)이 **정본에만** 반영됐다. 사본은 낡은 채 남아
 *   실제 config 를 못 찾았고 → `Access-Control-Allow-Origin` 이 안 나가 **배포본의 모든 api 호출이
 *   브라우저에서 차단**됐다. 그동안 `db.php` 주석은 「단일 진실원 … cors.php 가 모두 이걸 씀」이었다.
 *   ⇒ ★**「같은 규칙을 쓴다」는 주석은 규칙이 아니라 주장이다. 대조해야 참이 된다**(규율 ㉗).
 *
 * ⚠️★**이 검사가 보는 것 / 안 보는 것**(관측 대상을 먼저 적는다):
 *   · **본다** — `api/`·`cron/` 의 **PHP 코드**(주석 제거 후)에 `config.local.php` 문자열 리터럴이
 *     몇 파일에 있는지 · `db.php`·`cors.php` 가 정본을 실제로 require 하는지 ·
 *     셸(`sql/apply-migrations.sh`)의 후보가 **PHP 후보와 같은 경로로 풀리는지**.
 *   · ⛔**안 본다** — 런타임 동작(그건 `php -S` 로 따로 쟀다 · `_workspace/0150/fake-server-proof.txt`) ·
 *     동적으로 조립한 경로(문자열 리터럴이 아니면 원리적으로 못 본다) · `.htaccess`·문서.
 *
 * ★**셸은 왜 합치지 않았나** — `sh` 는 `php` 를 require 할 수 없다. **합칠 수 없으니 대조한다.**
 *   못 합치는 이유를 여기 적어 두는 것이 이 검사의 절반이다(안 적으면 다음 사람이 「또 사본이네」로 읽는다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, posix } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CANON = 'api/config_path.php';

/** PHP 주석 제거 — 주석 속 인용을 코드로 세지 않는다(그 오독이 이 저장소의 단골 결함이다). */
export function stripPhpComments(src) {
  return String(src).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
}

/** 주어진 소스에서 `config.local.php` 로 끝나는 **문자열 리터럴**을 뽑는다(작은/큰따옴표). */
export function candidateLiterals(src) {
  const code = stripPhpComments(src);
  return [
    ...[...code.matchAll(/'([^']*config\.local\.php)'/g)].map((m) => m[1]),
    ...[...code.matchAll(/"([^"]*config\.local\.php)"/g)].map((m) => m[1]),
  ];
}

/** 후보 목록을 든 PHP 파일 목록(저장소에서 파생 — 손으로 안 적는다). */
function phpFilesHoldingCandidates() {
  const files = [];
  for (const dir of ['api', 'cron']) {
    const abs = join(ROOT, dir);
    if (!existsSync(abs)) continue;
    for (const name of readdirSync(abs)) {
      if (!name.endsWith('.php')) continue;
      const rel = `${dir}/${name}`;
      if (candidateLiterals(readFileSync(join(ROOT, rel), 'utf8')).length) files.push(rel);
    }
  }
  return files.sort();
}

/** 가상 루트(`/H`)에 얹어 논리 경로로 편다 — 두 언어의 상대 깊이를 같은 축에서 본다. */
const resolveFrom = (base, rel) => posix.normalize(posix.join(base, rel));
const PHP_DIR = '/H/www/lumi/api'; // 서버 실제 배치와 같은 깊이
const SH_DIR = '/H/www/lumi';      // apply-migrations.sh 의 $DIR

test('CP1 ★후보 목록을 든 PHP 파일은 **한 곳뿐**이다', () => {
  const holders = phpFilesHoldingCandidates();
  assert.deepEqual(holders, [CANON],
    `후보 목록이 ${holders.length} 곳에 있다 → ${holders.join(', ')}. `
    + '★목록을 맞추지 말고 하나로 둬라 — 맞춘 사본은 정본이 움직이는 순간 거짓이 된다');
});

test('CP2 ★정본을 **실제로 부르는가** — 부르지 않으면 「한 곳」은 공허하다', () => {
  for (const f of ['api/db.php', 'api/cors.php']) {
    const code = stripPhpComments(readFileSync(join(ROOT, f), 'utf8'));
    assert.match(code, /require(_once)?\s+__DIR__\s*\.\s*['"]\/config_path\.php['"]/,
      `${f} 가 정본(${CANON})을 require 하지 않는다`);
  }
  // ★그리고 정본은 **재정의 안전**해야 한다 — 두 파일이 같은 요청에서 함께 로드된다.
  const canon = readFileSync(join(ROOT, CANON), 'utf8');
  assert.match(canon, /function_exists\('lumi_config_path'\)/,
    '정본이 function_exists 가드를 잃었다 — 같은 요청에 둘 다 로드되면 redeclare 로 죽는다');
});

test('CP3 ★★셸 후보와 **같은 경로로 풀리나**(합칠 수 없으니 대조한다)', () => {
  const php = [...new Set(candidateLiterals(readFileSync(join(ROOT, CANON), 'utf8')))]
    .map((rel) => resolveFrom(PHP_DIR, rel));
  const shSrc = readFileSync(join(ROOT, 'sql/apply-migrations.sh'), 'utf8');
  const sh = [...shSrc.matchAll(/"\$DIR(\/[^"]*config\.local\.php)"/g)]
    .map((m) => resolveFrom(SH_DIR, m[1]));

  assert.ok(php.length >= 2, 'PHP 후보가 둘 미만이다 — 이 대조가 공허해진다');
  assert.ok(sh.length >= 1, '셸 후보를 못 읽었다 — 정규식이 낡았다(자를 먼저 의심해라)');

  // ① 셸이 보는 자리는 전부 PHP 도 본다(셸은 로컬 개발 후보가 없어 부분집합이다).
  for (const p of sh) {
    assert.ok(php.includes(p), `셸만 보는 경로가 있다: ${p} (PHP 후보: ${php.join(' · ')})`);
  }
  // ② ★**1순위가 같아야 한다** — 2026-07-14 장애가 정확히 이 자리였다(docroot 안 ↔ 밖).
  assert.equal(sh[0], php[0],
    `1순위가 갈렸다 — 셸 ${sh[0]} ↔ PHP ${php[0]}. ★docroot 밖(~/lumi_config)이 먼저여야 한다`);
  // ③ 순서가 뒤집히지 않았나(부분집합이면서 순서 보존).
  const order = sh.map((p) => php.indexOf(p));
  assert.deepEqual(order, [...order].sort((a, b) => a - b), '셸의 후보 순서가 PHP 와 뒤집혀 있다');
});

test('CP4 ★뮤테이션 — 다른 파일에 목록이 다시 생기면 **탐지된다**(파일은 안 건드린다)', () => {
  // ⓐ 코드에 리터럴이 생기면 잡힌다
  assert.equal(candidateLiterals("<?php $p = __DIR__ . '/../../lumi_config/config.local.php';").length, 1);
  // ⓑ **주석 속 인용은 안 센다**(이 구별이 없으면 정본 자신의 설명이 사본으로 잡힌다)
  assert.equal(candidateLiterals("<?php /* '/../../lumi_config/config.local.php' 는 레거시 */").length, 0);
  assert.equal(candidateLiterals("<?php // '/config.local.php'\n$x = 1;").length, 0);
  // ⓒ 큰따옴표도 잡는다
  assert.equal(candidateLiterals('<?php $p = "/config.local.php";').length, 1);
  // ⓓ 관계없는 문자열은 안 잡는다
  assert.equal(candidateLiterals("<?php $p = '/config.example.php';").length, 0);
});
