/**
 * 0232 조건 3 — ★★**게이트 전수: `qa` 가 세는 것마다 「실제로 돌았나」.**
 *
 * ★**왜** — `render-coverage` **하나**가 **죽은 자를 세고 초록**이었다(`0232` 조건 2).
 *   같은 병이 또 있나 ⇒ ★**게이트 자신에게 같은 물음을 댄다.**
 *
 * ★**항목마다 셋을 묻는다**(발주 3):
 *   ⓐ **그 항목이 실제로 무엇을 돌리나** — 바깥 명령인가 · 불러온 자인가 · 제자리에서 파일만 읽나.
 *   ⓑ **그 자가 지금 도나** — 불러오는 자를 **사본에서** `node --check`(`0229` CLI 전수의 그 잣대).
 *   ⓒ **안 돌면 무엇을 근거로 초록인가** — ★그리고 **분모가 0 인 채로 초록**인 자리를 따로 센다.
 *
 * ★**셋으로 가른다**: ① **돈다** · ② ★**안 도는데 초록** · ③ **못 잼**(왜인지).
 *
 * ★★**「분모 0 초록」이 왜 ②인가** — 이 저장소가 여러 번 겪은 **「0 은 없다가 아니라 못 본다」**의 게이트 판본이다.
 *   아무것도 안 본 검사는 **통과가 아무것도 보장하지 않는다**(CLAUDE.md 상위 조항).
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **검사가 옳은가** — 무엇을 재는지는 안 본다(도는 것과 재는 것은 다르다).
 *   · 분모를 **출력에 안 찍는 항목**은 「분모 0」인지 **모른다** ⇒ ③(못 잼)으로 센다. ⛔0 으로 안 적는다.
 *   · `qa` 를 **한 번** 돌린 값이다(흔들리는 항목은 안 보인다).
 *   · ⓑ 는 **파싱**만 본다 — 불러오자마자 터지는 자는 못 본다(`0232` 2-a 와 같은 한계).
 *
 * ⛔**고치지 않는다 — 센다**(발주 3 · 고칠지는 감독이 목록을 보고 정한다).
 *
 * 실행: node tools/measure/0232-gate-audit.mjs [--qa=<이미 받아 둔 qa 출력>] [--wt=<사본 경로 · 없으면 실행마다 유일한 이름>]
 */
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { runInWorktree, cleanupNotice } from '../_worktree-run.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const GATE = join(ROOT, '.claude', 'skills', 'lumi-qa', 'qa-gate.mjs');

/**
 * ★★**이 자의 수는 「옛 잣대」의 값이다**(지시 `0236` 조건 2-b · 감독 판정 `0236 §1-ⓑ`).
 *
 * ⛔**수도 잣대도 안 고친다** — 이 자는 **대조군**이다(`0199 §6`: 옛 측정기를 남겨야
 *   「대상이 변했나 · 측정기가 변했나」를 가른다). ⚠️**그러나 「지금도 33 을 찍는다」가 인용되면 거짓이 된다**
 *   — `0235` 가 그 33 중 **26 이 측정기의 두 결함**임을 밝혔다(한국어 어순 「라우트 13」처럼 **단위가 앞** ·
 *   **자세히가 이름에 붙어 `detail` 이 빈 문자열**). ⇒ **자기가 무엇인지 스스로 말하게** 한다.
 */
export const STALE_NOTE = '⚠️★**이 수는 「옛 잣대」의 값입니다** — `수 + 단위` 한 어순만 보고 `자세히` 만 읽습니다. '
  + '**지금 값은 `tools/measure/0234-gate-denominator.mjs` 가 냅니다**(어순 둘 · 이름+자세히). '
  + '⛔여기 수를 **현재로 인용하지 마세요** — 이 자는 **대조군**으로 일부러 안 고쳤습니다(`0236 §1-ⓑ`).';

/** ★`qa` 가 **불러오는 자**(import) — 그 자가 죽으면 게이트가 **통째로** 못 뜬다. */
export function importedTools(src = readFileSync(GATE, 'utf8')) {
  const out = new Set();
  for (const m of src.matchAll(/from\s+"((?:\.\.\/)+[^"]+|\.\/[^"]+)"/g)) {
    const rel = m[1];
    const abs = normalize(join(dirname(GATE), rel));
    if (!abs.startsWith(ROOT)) continue;
    out.add(abs.slice(ROOT.length + 1).replace(/\\/g, '/'));
  }
  return [...out].sort();
}

/** ★`qa` 가 **바깥에서 돌리는 명령**. */
export function externalCommands(src = readFileSync(GATE, 'utf8')) {
  return [...new Set([...src.matchAll(/run\(\s*[`"]([^`"]+)[`"]/g)].map((m) => m[1]))].sort();
}

/**
 * `qa` 출력 한 줄 → 항목. `[PASS] ✓ 이름  자세히` 꼴.
 * ⛔이름과 자세히를 **공백 둘**로 가른다(자세히 안의 공백에 안 속게).
 */
export function parseGate(out) {
  const rows = [];
  for (const line of String(out).split('\n')) {
    const m = line.match(/^\[(PASS|FAIL|WARN|SKIP)\]\s+[✓!✗·]?\s*(.+)$/);
    if (!m) continue;
    const rest = m[2];
    const cut = rest.indexOf('  ');
    rows.push({
      status: m[1],
      name: (cut > 0 ? rest.slice(0, cut) : rest).trim(),
      detail: (cut > 0 ? rest.slice(cut) : '').trim(),
    });
  }
  return rows;
}

/**
 * ★**분모** — 그 항목이 **몇을 봤나**.
 *
 * ⚠️★**첫 판은 「자세히의 첫 수」를 읽었고 오탐 셋을 냈다**(2026-09-12 실측):
 *   `comp map` 은 「마진 **0**.2」의 0 을, `ritual lint` 는 「등재 슬롯 **0**」을 분모로 집었다.
 *   ⇒ ★**수 하나를 아무 데서나 집으면 그건 분모가 아니다.**
 *
 * ⇒ **세는 단위가 붙은 수**만 분모로 본다(`파일`·`셀`·`줄`·`문자열`·`항목`·`키`·`풀`…).
 *   그런 수가 여럿이면 **가장 큰 것**(그 항목이 훑은 모집단).
 * ⛔단위가 붙은 수가 없으면 `null` — **「0」이 아니라 「모른다」**다.
 */
export const COUNT_UNITS = '개|건|줄|파일|셀|칸|항목|행|키|쌍|곳|문자열|풀|그룹|슬롯|라우트|표면|자';

export function denominatorOf(detail) {
  const s = String(detail).replace(/\*\*/g, '');
  const hits = [...s.matchAll(new RegExp(`(\\d[\\d,]*)\\s*(?:${COUNT_UNITS})`, 'g'))]
    .map((m) => Number(m[1].replace(/,/g, '')))
    .filter((n) => Number.isFinite(n));
  if (!hits.length) return null;
  return Math.max(...hits);
}

/** ⓑ **사본에서** 자가 파싱되나(`0229` 잣대). ⛔진짜 나무에서 안 돌린다. */
export function healthInCopy(files, wt) {
  const out = new Map();
  for (const f of files) {
    const p = join(wt, f);
    if (!existsSync(p)) { out.set(f, { ok: false, why: '사본에 없다' }); continue; }
    try {
      execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });
      out.set(f, { ok: true, why: '' });
    } catch (e) {
      const msg = `${e.stderr || ''}`.split('\n').find((l) => /Error/.test(l)) || '파싱 실패';
      out.set(f, { ok: false, why: msg.trim().slice(0, 70) });
    }
  }
  return out;
}

/**
 * ⚠️★**③을 하나로 두면 안 된다** — 「환경이 없어 건너뛴다」와 「자기가 몇을 봤는지 안 찍는다」는
 *   **다른 사건**이다(`0227` 의 「통의 수는 축의 수가 정한다」). ⇒ ③-a · ③-b 로 가른다.
 */
export function classify(row, health) {
  if (row.status === 'SKIP') return { bucket: '③-a 환경 없음(SKIP)', why: row.detail.slice(0, 60) };
  const dead = [...health].filter(([, h]) => !h.ok);
  if (dead.length) return { bucket: '② 안 도는데 초록', why: `불러오는 자가 못 돈다 — ${dead.map(([f]) => f).join(', ')}` };
  const n = denominatorOf(row.detail);
  if (n === null) return { bucket: '③-b 분모 미기재', why: '자세히에 **세는 단위가 붙은 수가 없다** — 몇을 봤는지 모른다(⛔0 으로 안 적는다)' };
  if (n === 0) return { bucket: '② 안 도는데 초록', why: '★**분모 0** — 아무것도 안 보고 초록이다' };
  return { bucket: '① 돈다', why: `분모 ${n}` };
}

export const BUCKETS = Object.freeze(['① 돈다', '② 안 도는데 초록', '③-a 환경 없음(SKIP)', '③-b 분모 미기재']);

export function audit(qaOut, wt) {
  const rows = parseGate(qaOut);
  if (!rows.length) throw new Error('0232-gate-audit: `qa` 출력에서 항목을 하나도 못 읽었다 — 꼴이 바뀌었나');
  const tools = importedTools();
  const health = healthInCopy(tools, wt);
  /* ★게이트가 **불러오는 자**는 전 항목의 공통 전제다 — 하나라도 죽으면 게이트가 통째로 못 뜬다.
   *   ⇒ 항목별로 나눌 수 없으므로 **공통 판정**으로 든다. */
  const dead = [...health].filter(([, h]) => !h.ok);
  return {
    rows: rows.map((r) => ({ ...r, ...classify(r, dead.length ? health : new Map()) })),
    tools,
    health,
    dead,
    commands: externalCommands(),
  };
}

/**
 * 사본에서 `audit` 을 돌리고 정리 보고를 낸다 — `runner`(사본 만들기) · `write`(정리 보고 출력)를 주입받는다(기본값 = 실제).
 * ★qa-F177 후속: 출력 조건(`if (notice)`)을 시험이 **행동으로** 잡게 메인 블록에서 뺐다(소스 정규식은 M04d 를 못 봤다).
 * 선제 remove 없음 — 남의 실행 중인 사본을 지웠다. 정리 실패는 판정이 아니라 보고다.
 */
export function auditInWorktree(qaOut, wtArg, { runner = runInWorktree, write = (s) => console.error(s) } = {}) {
  const run = runner(ROOT, (wt) => audit(qaOut, wt), { tag: 'lumi-gate', ...(wtArg ? { wt: wtArg } : {}) });
  // ★F177(c) 대체 경로가 구한 성공 판도 말한다(`!ok ∨ cause≠none`).
  const notice = cleanupNotice(run.cleanup);
  if (notice) write(`⚠️ [0232-gate-audit] (감사 판정 아님) ${notice}`);
  return run;
}

if (isMain(import.meta.url)) {
  const qaFile = arg('qa', '');
  const wtArg = arg('wt', '');   // 비우면 실행마다 유일한 이름(`_worktree-run.mjs` · 0336 A7 결정 9)

  const qaOut = qaFile && existsSync(qaFile)
    ? readFileSync(qaFile, 'utf8')
    : (() => { throw new Error('0232-gate-audit: `--qa=<파일>` 로 `qa` 출력을 주라(게이트를 두 번 돌리지 않는다)'); })();

  const run = auditInWorktree(qaOut, wtArg);
  if (run.error) throw run.error;
  const r = run.value;

  const by = Object.fromEntries(BUCKETS.map((b) => [b, r.rows.filter((x) => x.bucket === b)]));
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  const L = [];
  L.push('# 게이트 전수 — `qa` 항목마다 「실제로 돌았나」 (생성물 · `0232` 조건 3)');
  L.push('');
  L.push('> `node tools/measure/0232-gate-audit.mjs --qa=<qa 출력>` 이 만든 **생성물**입니다.');
  L.push('> ⛔**세기만 합니다** — 하나도 안 고쳤습니다(고칠지는 감독이 정합니다).');
  L.push('>');
  L.push(`> ${STALE_NOTE}`);
  L.push('');
  L.push('| 갈래 | 항목 |');
  L.push('|---|---|');
  for (const b of BUCKETS) L.push(`| ${b} | **${by[b].length}** |`);
  L.push(`| **합** | **${r.rows.length}** |`);
  L.push('');
  L.push(`★게이트가 **불러오는 자** ${r.tools.length} · 그중 **못 도는 것 ${r.dead.length}**`);
  L.push(`★게이트가 **바깥에서 돌리는 명령** ${r.commands.length} — ${r.commands.map((c) => `\`${c}\``).join(' · ')}`);
  L.push('');
  for (const b of BUCKETS) {
    if (b === '① 돈다' || !by[b].length) continue;
    L.push(`## ${b} (${by[b].length})`);
    L.push('');
    L.push('| 상태 | 항목 | 왜 | 자세히 |');
    L.push('|---|---|---|---|');
    for (const x of by[b]) L.push(`| ${x.status} | ${x.name} | ${x.why} | ${x.detail.replace(/\|/g, '\\|').slice(0, 80)} |`);
    L.push('');
  }
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **검사가 옳은가** — 무엇을 재는지는 안 본다(★도는 것과 재는 것은 다르다).');
  L.push('- 분모를 **출력에 안 찍는 항목**은 「분모 0」인지 **모른다** ⇒ ③으로 셌다. ⛔0 으로 안 적었다.');
  L.push('- `qa` 를 **한 번** 돌린 값이다(흔들리는 항목은 안 보인다).');
  L.push('- ⓑ 는 **파싱**만 본다 — 불러오자마자 터지는 자는 못 본다.');
  mkdirSync(join(ROOT, '_workspace', '0232'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace', '0232', 'gate-audit.md'), `${L.join('\n')}\n`, 'utf8');

  console.log(STALE_NOTE.replace(/\*\*/g, ''));
  console.log('');
  say('`qa` 항목', r.rows.length);
  for (const b of BUCKETS) say(`  ${b}`, by[b].length);
  console.log('');
  say('불러오는 자', `${r.tools.length} (못 도는 것 ${r.dead.length})`);
  say('바깥 명령', r.commands.length);
  console.log('');
  for (const b of BUCKETS.slice(1)) {
    if (!by[b].length) { console.log(`★${b} — **0**`); continue; }
    console.log(`★${b} (${by[b].length}):`);
    for (const x of by[b]) console.log(`   [${x.status}] ${x.name} — ${x.why}`);
  }
  console.log('');
  say('산출', '_workspace/0232/gate-audit.md');
  console.log('');
  console.log('⛔**세기만 했다** — 하나도 안 고쳤다.');
  console.log('');
  console.log('PASS');
}
