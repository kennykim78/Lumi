/**
 * ★**절차서가 낡는지 본다**(2026-08-28 · 지시 `0108` 조건 3ⓔ).
 *
 * ★**왜** — 우리 조항: 「보관과 삭제를 가르는 것은 **되살리는 법이 같이 적혀 있는가**」(`2-0-c`).
 *   그런데 ★**되살리는 절차 자체가 낡는다.** 파일 이름이 바뀌거나 컬럼 이름이 바뀌면
 *   절차서는 **그대로 그럴듯하게** 남아 있고, 사람은 그걸 그대로 따라 하다 실패한다.
 *   ⇒ 절차서가 **가리키는 것들이 실재하는지** 기계가 문다.
 *
 * ⚠️★**이 검사가 보는 것 / 안 보는 것**:
 *   · **본다** — 절차서가 이름 대는 **파일이 있나** · **SQL 문이 실제 파일과 같나** ·
 *     확인 명령의 **컬럼 이름이 코드와 같나** · 되돌리는 법이 **적혀 있나**.
 *   · ⛔**안 본다** — 그 절차가 **실서버에서 통하는가**(안 돌려 봤다 · 배포 0) ·
 *     문장이 사람에게 **읽히는가**. ★그건 사람이 읽어야 한다.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = join(ROOT, 'docs', 'RUNBOOK-opened_at.md');

test('RB1 절차서가 실재한다 — 그리고 다섯 절을 다 든다', () => {
  assert.ok(existsSync(DOC), '★절차서가 사라졌다 — 사람이 손으로 돌릴 일에 문서가 없다');
  const md = readFileSync(DOC, 'utf8');
  for (const [what, re] of [
    ['순서', /## 1\. 순서/],
    ['명령', /## 2\. 명령/],
    ['확인하는 법', /## 3\. 확인하는 법/],
    ['★되돌리는 법', /## 4\. ★?되돌리는 법/],
    ['안 돌렸을 때', /안 돌려도 아무것도 안 망가진다|안 돌림/],
    ['실측 기록', /## 5\. 실측 기록/],
  ]) assert.match(md, re, `절차서에 「${what}」 절이 없다`);
});

test('RB2 ★가리키는 파일이 실재한다 — 이름이 바뀌면 여기서 운다', () => {
  const md = readFileSync(DOC, 'utf8');
  /* 절차서 본문에서 저장소 경로처럼 생긴 것을 뽑아 **실재를 확인**한다.
   * ⚠️`_workspace/` 는 산출물이라 지워질 수 있다 — **증거 인용**이지 절차의 일부가 아니므로 뺀다. */
  const paths = [...new Set((md.match(/\b(?:sql|api|web|tools|docs)\/[\w./-]+/g) || []))]
    .filter((p) => !p.startsWith('_workspace'));
  assert.ok(paths.length >= 3, `절차서가 파일을 ${paths.length}개만 가리킨다 — 너무 얇다`);
  /* ★서버 전용(gitignored 비밀) 경로는 clean checkout 에 원리적으로 없다(0336 §10-7).
   *   존재를 보지 않고, 대신 **추적되는 `.example` 짝**이 있는지 본다. 목록은 명시 · 모르는 경로는 아래서 운다. */
  const SERVER_ONLY = new Map([['api/config.local.php', 'api/config.local.example.php']]);
  const serverOnly = paths.filter((p) => SERVER_ONLY.has(p));
  const tracked = paths.filter((p) => !SERVER_ONLY.has(p));
  /* (a) 면제 키는 전부 절차서가 실제로 가리킨다 — 안 가리키는 면제는 낡은 면제다. */
  const unreferenced = [...SERVER_ONLY.keys()].filter((k) => !paths.includes(k));
  assert.deepEqual(unreferenced, [], '★SERVER_ONLY 면제가 절차서에 없다 — 낡은 면제(지우거나 절차서를 고쳐라)');
  /* (b) 면제 키는 진짜 gitignored 다 — 추적되는 파일을 면제로 숨기지 못한다. */
  const gitOk = (args) => spawnSync('git', args, { cwd: ROOT }).status === 0;
  const notIgnored = [...SERVER_ONLY.keys()].filter((k) => !gitOk(['check-ignore', '-q', k]));
  assert.deepEqual(notIgnored, [], '★SERVER_ONLY 면제인데 gitignored 가 아니다');
  const twinMissing = serverOnly.map((p) => SERVER_ONLY.get(p)).filter((t) => !existsSync(join(ROOT, t)));
  assert.deepEqual(twinMissing, [], '★서버 전용 경로의 .example 짝이 없다');
  /* 「추적」은 실제 추적(git ls-files) — gitignored 파일이 로컬에 있다고 추적으로 세지 않는다. */
  const missing = tracked.filter((p) => !existsSync(join(ROOT, p)) || !gitOk(['ls-files', '--error-unmatch', p]));
  assert.deepEqual(missing, [], '★절차서가 추적되지 않는(없거나 gitignored) 파일을 가리킨다 — clean checkout 에서 따라 하면 실패한다');
  console.log(`# RB2 추적 경로 ${tracked.length}개 실재 확인 · gitignored server-only path ${serverOnly.length}개는 존재를 안 본다`
    + ` (.example 짝 ${serverOnly.length}개만 확인)`);
});

test('RB3 ★SQL 이 실제 마이그레이션과 같다 — 컬럼 이름이 갈리면 운다', () => {
  const md = readFileSync(DOC, 'utf8');
  const sql = readFileSync(join(ROOT, 'sql', 'migrate-opened_at.sql'), 'utf8');
  const col = (sql.match(/ADD COLUMN IF NOT EXISTS (\w+)/) || [])[1];
  assert.equal(col, 'opened_at', '마이그레이션의 컬럼 이름이 바뀌었다');
  assert.ok(md.includes(col), `★절차서가 컬럼 \`${col}\` 을 안 말한다`);
  assert.match(md, new RegExp(`DROP COLUMN ${col}`), '되돌리는 명령이 없다');
  /* ★2026-08-28(지시 `0110` 조건 3ⓔ) — **확인 절차가 스모크로 옮겨졌다.**
   *   앞 판은 `SHOW COLUMNS …` 문장이 절차서에 **있는지**를 봤는데, 이제 그 확인은
   *   `tools/smoke-opened_at.mjs` 가 한다. ⚠️★**절차를 두 곳에 두지 않는다**(중복의 값은
   *   자리가 아니라 갱신 비용이다) ⇒ 문서는 **가리키고**, 도구가 **한다**. 그 이음매를 잠근다. */
  assert.match(md, /node tools\/smoke-opened_at\.mjs/, '★절차서가 스모크를 안 가리킨다');
  assert.ok(existsSync(join(ROOT, 'tools', 'smoke-opened_at.mjs')), '가리키는 스모크가 없다');
  // 셋(마이그레이션·서버·스모크)이 같은 이름을 쓰나 — 갈리면 절차서만 맞는 척한다.
  for (const p of [['api', 'room.php'], ['tools', 'smoke-opened_at.mjs']]) {
    assert.ok(readFileSync(join(ROOT, ...p), 'utf8').includes(col),
      `★\`${p.join('/')}\` 가 ${col} 을 안 쓴다 — 절차서가 유령을 가리킨다`);
  }
});

test('RB4 ★배포 명령을 절차서가 **묶지 않는다**(감독 판정 §2ⓐ)', () => {
  const md = readFileSync(DOC, 'utf8');
  const runner = readFileSync(join(ROOT, 'sql', 'apply-migrations.sh'), 'utf8');
  assert.ok(!/opened_at/.test(runner),
    '★배포 러너에 엮였다 — 되돌릴 수 없는 것 둘이 한 명령에 묶였다(0108 §2ⓐ 판정 위반)');
  /* 절차서는 둘을 **다른 절**에 둔다 — 같은 줄에 붙어 있으면 한 번에 하라는 뜻이 된다. */
  const lines = md.split('\n').filter((l) => /npm run deploy/.test(l));
  assert.ok(lines.length >= 1, '배포 명령이 절차서에 없다');
  for (const l of lines) {
    assert.ok(!/mysql|migrate/.test(l), `★배포와 마이그레이션이 한 줄에 있다: ${l.trim().slice(0, 60)}`);
  }
});

test('RB5 ★비밀을 안 적는다 — 절차서는 공개 파일이다', () => {
  const md = readFileSync(DOC, 'utf8');
  assert.ok(!/-p[A-Za-z0-9!@#$%^&*]{4,}/.test(md.replace(/<password>/g, '')),
    '★DB 비밀번호가 절차서에 적혀 있다');
  assert.match(md, /config\.local\.php/, '비밀을 어디서 읽는지 안 적혀 있다');
  assert.ok(!/BEGIN (RSA |OPENSSH )?PRIVATE KEY/.test(md), '키 본문이 붙어 있다');
  assert.match(md, /\.pem/, '키는 **경로만** 적는다 — 그 규약을 절차서가 따르는지 본다');
});
