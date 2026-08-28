/**
 * ★★**새로 만드는 저장 키가 「내 데이터 삭제」에 걸리나**(2026-08-28 · 지시 `0116` 조건 3ⓑ).
 *
 * ★**왜** — `0106`·`0108` 에서 세션 키(`lumi:activeParty`·`lumi:activeRoom`)를 만들며
 *   **지우는 자리에 아무도 안 물었고**, `0115` 실측에서 삭제 뒤 그 키가 **남아 있었다**.
 * > ★★**기능을 더할 때, 그 기능이 남기는 것을 지우는 자리도 같이 더한다.**
 *
 * ★처방은 **목록이 아니라 규칙**이다 — 삭제는 `lumi:` **접두를 훑는다**.
 *   ⇒ 규칙이 도는 한 **새 키도 자동으로 걸린다.** 이 잠금이 지키는 것은 그 전제다:
 *     ★**우리가 쓰는 모든 저장 키가 그 접두를 쓴다.**
 * > ★**목록은 낡고 규칙은 안 낡는다** — 그래서 여기서도 키를 **열거하지 않고 규칙을 검사한다.**
 *
 * ⚠️★**이 잠금이 보는 것 / 안 보는 것**:
 *   · **본다** — `web/` 이 쓰는 `setItem` 키의 **모양**(리터럴·상수 모두).
 *   · ⛔**안 본다** — 동적으로 조립된 키의 **실제 값**(예: `lumi:room:${id}:member` 는 접두만 본다) ·
 *     IndexedDB·쿠키(우리가 안 쓴다 — `0115` 실측 0) · **서버에 남는 것**(다른 축이다).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join as pjoin } from 'node:path';

const ROOT = pjoin(dirname(fileURLToPath(import.meta.url)), '..');
export const DELETE_PREFIX = 'lumi:';

function jsFiles(dir, acc = []) {
  for (const name of readdirSync(pjoin(ROOT, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(pjoin(ROOT, rel)).isDirectory()) { jsFiles(rel, acc); continue; }
    if (/\.js$/.test(name) && !/\.test\.js$/.test(name)) acc.push(rel);
  }
  return acc;
}

/**
 * ★`setItem` 이 쓰는 **키 표현**을 거둔다 — 리터럴이면 값, 상수면 그 상수의 값을 찾아본다.
 * @returns {{file:string, line:number, expr:string, resolved:string|null}[]}
 */
export function storageWrites() {
  const out = [];
  for (const f of [...jsFiles('web'), ...jsFiles('public')]) {
    const src = readFileSync(pjoin(ROOT, f), 'utf8');
    const lines = src.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const m = lines[i].match(/(?:localStorage|sessionStorage|store|sess)\s*\.setItem\(\s*([^,]+),/);
      if (!m) continue;
      const expr = m[1].trim();
      let resolved = null;
      const lit = expr.match(/^['"`](.*?)['"`]$/);
      if (lit) resolved = lit[1];
      else {
        // 상수 이름이면 같은 파일에서 정의를 찾는다(`const X = 'lumi:…'` 또는 템플릿).
        const def = src.match(new RegExp(`${expr.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')}\\s*=\\s*['"\`]([^'"\`]+)`));
        if (def) resolved = def[1];
        // 함수형 키(`memberKey(roomId)`)는 그 함수의 반환 템플릿에서 찾는다.
        const fn = expr.match(/^(\w+)\(/);
        if (!resolved && fn) {
          const body = src.match(new RegExp(`function ${fn[1]}[^)]*\\)\\s*\\{[\\s\\S]*?return\\s+\`([^\`]+)\``));
          if (body) resolved = body[1];
        }
      }
      out.push({ file: f, line: i + 1, expr, resolved });
    }
  }
  return out;
}

/**
 * ★**가용성 탐침은 데이터가 아니다** — `__lumi_probe__` 처럼 **쓰고 바로 지우는** 키다
 * (저장소가 막혔는지 보는 자리 · `web/contentClient.js:48` 등 11곳).
 * ⚠️★**제외는 세고 적는다** — 아래 `SK2` 가 그 수를 든다.
 */
export const isProbeKey = (k) => typeof k === 'string' && /^__lumi_[a-z0-9_]*probe__$/.test(k);

test('SK1 ★우리가 쓰는 저장 키는 **전부** 삭제 접두를 쓴다(그래야 규칙이 잡는다)', () => {
  const writes = storageWrites();
  assert.ok(writes.length >= 5, `저장 쓰기를 ${writes.length}건만 찾았다 — 스캔이 좁아졌다`);
  const bad = writes.filter((w) => w.resolved !== null
    && !isProbeKey(w.resolved) && !w.resolved.startsWith(DELETE_PREFIX));
  assert.deepEqual(bad.map((w) => `${w.file}:${w.line} ${w.resolved}`), [],
    `★삭제가 못 잡는 키가 있다 — \`${DELETE_PREFIX}\` 접두를 쓰거나, 삭제 규칙을 같이 고쳐라`);
});

test('SK2 ★제외와 미판독을 **세어서 남긴다**(0 이라고 적지 않는다)', () => {
  const writes = storageWrites();
  const probes = writes.filter((w) => isProbeKey(w.resolved));
  /* ★탐침 제외는 **눈감기가 아니라 등재**다 — 수가 늘면 여기가 울고, 그때 「정말 탐침인가」를 다시 본다. */
  assert.ok(probes.length >= 5 && probes.length <= 14,
    `가용성 탐침 ${probes.length}곳 — 크게 변했으면 「정말 탐침인가」를 다시 읽어라`);
  const unresolved = writes.filter((w) => w.resolved === null);
  /* ★값을 못 읽은 것을 「괜찮다」로 넘기면 그게 눈감기다. 수를 들고, 늘면 운다. */
  assert.ok(unresolved.length <= 2,
    `키 값을 못 읽은 자리 ${unresolved.length} — ${unresolved.map((w) => `${w.file}:${w.line} ${w.expr}`).join(' · ')}`);
});

test('SK3 ★뮤테이션 — 접두 없는 키를 하나 넣으면 운다', () => {
  const fake = [
    { file: 'web/x.js', line: 1, expr: "'lumi:ok'", resolved: 'lumi:ok' },
    { file: 'web/x.js', line: 2, expr: "'yeona:new'", resolved: 'yeona:new' },
  ];
  const bad = fake.filter((w) => w.resolved !== null && !w.resolved.startsWith(DELETE_PREFIX));
  assert.equal(bad.length, 1, '★접두 없는 키를 안 잡으면 이 잠금은 아무것도 안 지킨다');
});

test('SK4 ★삭제 규칙이 **두 저장소**에서 그 접두를 쓴다(잠금과 규칙이 같은 글자를 본다)', () => {
  const app = readFileSync(pjoin(ROOT, 'web/app.js'), 'utf8');
  const from = app.indexOf('function clearAllLocal()');
  assert.ok(from > 0, '삭제 함수를 못 찾았다');
  const body = app.slice(from, app.indexOf('\n}', app.indexOf('sessionStorage', from)));
  const uses = (body.match(new RegExp(`indexOf\\('${DELETE_PREFIX}'\\)`, 'g')) || []).length;
  assert.ok(uses >= 2, `★삭제가 접두를 ${uses}곳에서만 본다 — 두 저장소 각각에 있어야 한다`);
});
