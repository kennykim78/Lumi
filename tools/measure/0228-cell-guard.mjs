/**
 * 0228 조건 3-c — ★**칸 가드**: `seq ≥ 228` 인 발주·보고의 표는 **칸 수가 맞아야 한다**.
 *
 * ★**왜 이 꼴인가** — `0227` 이 저장소 전수에서 어긋난 행 **28** 을 셌다. ⛔**지난 문서는 안 고친다**
 *   (읽힌 문서는 불변 · 앞 보고들이 인용한다). 그렇다고 0 으로 적을 수도 없다.
 *   ⇒ ★**잔여를 미래의 자로 바꾼다** — 옛것은 **등재**하고, **새로 오는 것만** 빨갛게 한다.
 *   `0224` 의 「행 0 가드(`seq ≥ 224`)」와 **같은 꼴**이다.
 *
 * ⚠️★**이 자가 못 보는 것**: 감독 장(`spec-v2`)은 **여기 없다** — 거긴 `0226-table-cells` 가
 *   **전부** 0 으로 든다(경계가 다르다 · 장은 옛것도 고친다). 그리고 `0226-table-cells` 가
 *   **못 보는 것은 여기서도 못 본다**(줄바꿈이 든 칸 · 코드 펜스).
 *
 * ⛔옛 문서를 **안 고친다** — 이 자는 **세고 가른다**.
 *
 * 실행: node tools/measure/0228-cell-guard.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { badRows } from './0226-table-cells.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const SUP_DIR = join(ROOT, '.Lumi_doc', 'supervisor');

/** ★가드가 서는 회차 — 이 발주부터 **새 문서는 깨끗해야 한다**. */
export const GUARD_FROM_SEQ = 228;

/** 파일 이름 앞 네 자리가 회차다. 이름이 그 꼴이 아니면 `null`(⛔어림하지 않는다). */
export function seqOf(name) {
  const m = String(name).match(/^(\d{4})-/);
  return m ? Number(m[1]) : null;
}

/**
 * 발주·보고를 훑어 **가드 안/밖**으로 가른다.
 * - `guarded` — `seq ≥ 228` · 어긋난 행이 있으면 **빨갛다**.
 * - `legacy`  — `seq < 228` · **등재**(⛔0 으로 적지 않는다).
 * - `unnumbered` — 회차 이름이 아닌 문서(`LEDGER.md`·`OPEN-1.md` 등) · 등재.
 */
export function scanSupervisor(dir = SUP_DIR) {
  const out = { guarded: [], legacy: [], unnumbered: [], files: 0, tables: 0 };
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    if (!f.endsWith('.md')) continue;
    out.files += 1;
    const r = badRows(readFileSync(join(dir, f), 'utf8'), `.Lumi_doc/supervisor/${f}`);
    out.tables += r.tables;
    const seq = seqOf(f);
    const rows = r.bad.map((b) => ({ ...b, seq }));
    if (seq === null) out.unnumbered.push(...rows);
    else if (seq >= GUARD_FROM_SEQ) out.guarded.push(...rows);
    else out.legacy.push(...rows);
  }
  return out;
}

if (isMain(import.meta.url)) {
  const r = scanSupervisor();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  say('훑은 발주·보고', r.files);
  say('표', r.tables);
  say(`★가드(seq ≥ ${GUARD_FROM_SEQ}) 어긋난 행`, `${r.guarded.length} (0 이라야 한다)`);
  say('옛 회차(등재 · 안 고친다)', r.legacy.length);
  say('회차 이름이 아닌 문서(등재)', r.unnumbered.length);
  console.log('');
  if (r.guarded.length) {
    console.log('| 파일:줄 | 칸 | 헤더 | 줄 |');
    console.log('|---|---|---|---|');
    for (const b of r.guarded) console.log(`| ${b.file}:${b.line} | **${b.got}** | ${b.want} | ${b.text.replace(/\|/g, '\\|')} |`);
    console.log('');
    console.log('⛔**새 문서의 표가 칸 수를 어겼다** — `|` 를 `\\|` 로 쓰거나 빠진 칸을 채워라.');
  } else {
    console.log('  ★**가드 안 어긋난 행 0** — 새 발주·보고의 표는 깨끗하다.');
  }
  console.log('');
  console.log(`⚠️ 옛 회차 **${r.legacy.length}** 는 ⛔**안 고친다**(읽힌 문서는 불변 · 앞 보고들이 인용한다).`);
  console.log('   ★0 으로 적지 않는다 — **등재하고 미래만 막는다**(`0224` 행 0 가드와 같은 꼴).');
  console.log('⚠️ 감독 장(`spec-v2`)은 여기 **없다** — 거긴 `0226-table-cells` 가 **전부 0** 으로 든다.');
  console.log('');
  console.log(r.guarded.length ? 'FAIL' : 'PASS');
  process.exit(r.guarded.length ? 1 : 0);
}
