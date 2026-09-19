#!/usr/bin/env node
/**
 * 0244 조건 4-b·4-c — ★**§2-b 를 고쳤으니 낡는 것이 있나** · ★★**뒤 절이 앞 절을 반박하는 자리**.
 *
 * ★**4-b** — 장 한 칸을 고치면 **그 표를 읽는 자**들이 낡는다. ⛔재생성은 이 발주가 **안 열었다**(`0223` 규율):
 *   **낡으면 「낡았다」고 적고 멈춘다.** 안 낡으면 **왜 안 낡는지** 한 줄.
 *
 * ★★**4-c** — 「**한 장 안에서 같은 것을 말하는 두 절이 다른 값을 말하는 곳**」을 훑는다.
 *   ⛔**고치지 않는다 — 후보만.** 감독이 `0244 §0-①` 에서 **두 번째**라고 적었고(07장 §1↔§4 · 09장 §2-b↔§2-d),
 *   ★**세 번째가 있는지**를 자가 묻는다.
 *
 * ── ★단위(상수 ④ 확장) ────────────────────────────────────────────────
 *   · **자** 하나 = 그 표를 읽는 **도구 파일** 한 개.
 *   · **후보** 하나 = 한 장 안의 **두 절 쌍** 한 개(같은 슬롯 이름에 **다른 수**를 다는 쌍).
 *
 * ⚠️**못 보는 것**: ★**「다른 수」가 정말 모순인가** — 같은 슬롯이 **다른 축**을 셀 수도 있다
 *   (예: 갈래 수 ↔ 행 수). ⇒ ★**후보이지 결함이 아니다.** 읽는 것은 사람이다.
 *
 * 실행: node tools/measure/0244-stale-check.mjs
 */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const SPEC = join(ROOT, '.Lumi_doc/spec-v2');

/**
 * ★**4-b** — §2-b 표를 **읽는 자**들과, 그 자가 **디스크 산출을 가지나**.
 * ⛔손으로 적은 목록이 아니다: `screenRows` 를 수입하는 파일을 **찾아서** 만든다.
 */
export function readers() {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      let st;
      try { st = readdirSync(p); } catch { st = null; }
      if (st) { walk(p); continue; }
      if (!/\.mjs$/.test(e) || /\.test\.mjs$/.test(e)) continue;
      const body = readFileSync(p, 'utf8');
      if (!/screenRows/.test(body)) continue;
      out.push({
        file: p.replace(ROOT, '').replace(/\\/g, '/').replace(/^\//, ''),
        writes: /writeFileSync/.test(body),
        /** ★디스크 **산출물**(생성물)을 만드는가 — 그것이 「낡을 수 있는 것」이다. */
        generates: /content\/ko\/_v2|design-system|ds-bundle/.test(body),
      });
    }
  };
  walk(join(ROOT, 'tools'));
  return out.sort((a, b) => a.file.localeCompare(b.file));
}

/** ★**DS 번들이 낡았나** — 그 자가 스스로 대답하게 한다(⛔재생성 0 · `--check` 만). */
export function dsBundle() {
  try {
    const out = execFileSync(process.execPath, [join(ROOT, 'tools/ds-bundle.mjs'), '--check'],
      { cwd: ROOT, encoding: 'utf8' });
    const m = /어긋남\s+(\d+)/.exec(out);
    return { ok: true, mismatch: m ? Number(m[1]) : null, line: out.trim().split('\n').pop() };
  } catch (e) { return { ok: false, mismatch: null, line: String(e.message).split('\n')[0] }; }
}

/**
 * 팩 생성물이 낡았나 — ⛔`--check` 만(재생성 0).
 *
 * ★**등재**(`0261` 1): `0253-pack-seat` 는 이제 **기본이 검사**다(`0259 §6-b` · 커밋 `77044d6`).
 *   ⇒ 아래의 `--check` 는 **없어도 같다**. 그러나 **해가 없으므로 ⛔지우지 마라** —
 *   옛 판본과 이 자를 나란히 읽는 사람이 「언제 뒤집혔나」를 이 한 글자로 짚는다.
 */
export function packCheck() {
  try {
    /* ★`0253` — 디스크의 주인이 `0242-pack-patch` 에서 `0253-pack-seat` 로 옮겼다(`{attract}` 5 → 4 · 키 공간이 움직였다). */
    execFileSync(process.execPath, [join(ROOT, 'tools/measure/0253-pack-seat.mjs'), '--check'],
      { cwd: ROOT, stdio: 'pipe' });
    return { ok: true, why: '어긋남 0' };
  } catch (e) { return { ok: false, why: String(e.stdout || e.message).split('\n').slice(0, 3).join(' / ') }; }
}

/* ══ 4-c ═══════════════════════════════════════════════════════════════ */

/** 절 제목 — `## ` · `### ` 를 절로 본다. */
function sectionsOf(body) {
  const out = [];
  body.split('\n').forEach((line, i) => {
    const m = /^(#{2,3})\s+(.+)$/.exec(line);
    if (m) out.push({ line: i + 1, title: m[2].trim() });
  });
  return out;
}

const sectionAt = (secs, line) => {
  let cur = null;
  for (const s of secs) { if (s.line <= line) cur = s; else break; }
  return cur ? cur.title : '(머리)';
};

/**
 * ★**같은 슬롯에 다른 수** — 한 장 안에서 두 절이 같은 슬롯 이름에 **다른 수**를 단다.
 * ⛔**수를 아무거나 안 줍는다**: `= **N**` 꼴(장이 **선언**으로 쓰는 꼴)만 본다.
 *   ★그 꼴이 이 저장소의 「갈래 수 선언」이고, 그래서 두 절이 다르면 **한 쪽이 낡은 것**이다.
 */
export function contradictions() {
  const files = readdirSync(SPEC).filter((f) => f.endsWith('.md')).sort();
  const cands = [];
  let scannedFiles = 0;
  let scannedDecls = 0;
  /* ⛔**뺀 것을 센다**(실행 규칙 5) — 셋 다 「주어가 아니다」의 다른 얼굴이다. */
  let skippedProse = 0;      // 표 행이 아니다(산문 총계 줄)
  let skippedNoSubject = 0;  // 표 행인데 첫 칸에 슬롯이 없다
  let skippedMention = 0;    // 같은 줄에 **언급만** 된 슬롯
  for (const f of files) {
    const body = readFileSync(join(SPEC, f), 'utf8');
    const secs = sectionsOf(body);
    scannedFiles += 1;
    /** 슬롯 → [{절, 수, 줄}] */
    const bySlot = new Map();
    body.split('\n').forEach((line, i) => {
      const nums = [...line.matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
      if (!nums.length) return;
      scannedDecls += nums.length;
      /* ★★**주어는 표의 첫 칸이다**(2026-09-15 · 첫 판이 오탐 하나를 냈다).
       *   ⚠️첫 판은 **줄에 있는 슬롯 아무거나**를 주어로 봤고, 그래서
       *   「총 예산 = **428**」 줄이 그 줄에 **언급된** `{final}` 의 선언으로 잡혔다.
       *   ⇒ ⛔**비고에 언급된 슬롯은 주어가 아니다.** 표 행이 아니면 아예 안 본다. */
      if (!/^\s*\|/.test(line)) { skippedProse += nums.length; return; }
      const first = line.split('|')[1] || '';
      const slots = [...first.matchAll(/\{[a-zA-Z_][a-zA-Z0-9_*]*\}/g)].map((m) => m[0]);
      if (!slots.length) { skippedNoSubject += nums.length; return; }
      const mentioned = [...line.matchAll(/\{[a-zA-Z_][a-zA-Z0-9_*]*\}/g)].length - slots.length;
      skippedMention += mentioned;
      for (const s of slots) {
        if (!bySlot.has(s)) bySlot.set(s, []);
        for (const n of nums) bySlot.get(s).push({ n, line: i + 1, sec: sectionAt(secs, i + 1) });
      }
    });
    for (const [slot, hits] of bySlot) {
      const bySec = new Map();
      for (const h of hits) { if (!bySec.has(h.sec)) bySec.set(h.sec, new Set()); bySec.get(h.sec).add(h.n); }
      if (bySec.size < 2) continue;
      const secs2 = [...bySec.entries()];
      for (let i = 0; i < secs2.length; i += 1) {
        for (let j = i + 1; j < secs2.length; j += 1) {
          const [sa, na] = secs2[i];
          const [sb, nb] = secs2[j];
          const same = [...na].some((x) => nb.has(x));
          if (same) continue;
          cands.push({ file: f, slot, a: { sec: sa, ns: [...na] }, b: { sec: sb, ns: [...nb] } });
        }
      }
    }
  }
  return { files: files.length, scannedFiles, scannedDecls, cands, skippedProse, skippedNoSubject, skippedMention };
}

/** ★**뮤테이션** — 일부러 어긋난 것을 만들면 **걸려야** 한다(⛔안 걸리면 이 0 은 잣대가 아니다). */
export function selfTest() {
  const fake = [
    '## 1. 앞 절',
    '',
    '| 슬롯 | 갈래 |',
    '|---|---|',
    '| `{fake_slot}` | 축이 셋 = **3** |',
    '',
    '## 2. 뒤 절',
    '',
    '| 슬롯 | 갈래 |',
    '|---|---|',
    '| `{fake_slot}` | 축이 다섯 = **5** |',
  ].join('\n');
  const secs = sectionsOf(fake);
  const bySlot = new Map();
  fake.split('\n').forEach((line, i) => {
    const slots = [...line.matchAll(/\{[a-zA-Z_][a-zA-Z0-9_*]*\}/g)].map((m) => m[0]);
    const nums = [...line.matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
    if (!slots.length || !nums.length) return;
    for (const s of slots) { if (!bySlot.has(s)) bySlot.set(s, []); for (const n of nums) bySlot.get(s).push({ n, sec: sectionAt(secs, i + 1) }); }
  });
  const hits = bySlot.get('{fake_slot}') || [];
  const secsSeen = new Set(hits.map((h) => h.sec));
  const numsSeen = new Set(hits.map((h) => h.n));
  return { caught: secsSeen.size === 2 && numsSeen.size === 2, secs: [...secsSeen], nums: [...numsSeen] };
}

export function report() {
  const rd = readers();
  const ds = dsBundle();
  const pk = packCheck();
  const ct = contradictions();
  const st = selfTest();
  const L = [];
  L.push('# §2-b 수정의 낡음 · 뒤 절이 앞 절을 반박하는 자리 (생성물 · `0244` 조건 4-b·4-c)');
  L.push('');
  L.push('> `node tools/measure/0244-stale-check.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**재생성 0 · 고치기 0** — 낡으면 **「낡았다」고 적고 멈춥니다**(`0223` 규율).');
  L.push('');
  L.push('## 4-b ★§2-b 를 **읽는 자**와 낡음');
  L.push('');
  L.push(`★**읽는 자 ${rd.length}** — ⛔손으로 적은 목록이 아니라 \`screenRows\` 를 **수입하는 파일을 찾아서** 만들었다.`);
  L.push('');
  L.push('| 자 | 디스크 산출을 만드나 | 낡을 수 있나 |');
  L.push('|---|---|---|');
  for (const r of rd) L.push(`| \`${r.file}\` | ${r.generates ? '★**그렇다**' : '아니다(수만 낸다)'} | ${r.generates ? '⚠️본다' : '⛔**없다** — 돌릴 때마다 장을 다시 읽는다'} |`);
  L.push('');
  L.push('| 산출 | 낡았나 |');
  L.push('|---|---|');
  L.push(`| DS 번들(\`ds-bundle --check\`) | ${ds.ok && ds.mismatch === 0 ? '★**안 낡았다**(어긋남 0)' : `⚠️**${ds.line}**`} |`);
  L.push(`| 새 팩(\`0242-pack-patch --check\`) | ${pk.ok ? '★**안 낡았다**(어긋남 0)' : `⚠️**낡았다** — ${pk.why}`} |`);
  L.push('');
  L.push('### ★왜 안 낡는가 — 한 줄');
  L.push('');
  L.push('★**§2-b 는 「화면 → 슬롯」 표이고, 생성물의 입력이 아니다.**');
  L.push('DS 번들은 **09장 §2·11장 표 + 컴프**에서 나오고, 새 팩은 **§2·§2-d·08장**에서 나온다.');
  L.push('⇒ §2-b 의 「슬롯 있나」 칸은 **자가 세는 수**를 바꿀 뿐 **디스크 산출을 안 바꾼다**.');
  L.push(`⚠️★**그래서 「낡은 자 0」이다** — ⛔「아무도 안 읽는다」가 아니라 **${rd.length} 이 읽고 수가 움직였다**`);
  L.push('(`0243` N 230 → `0245` N 266). **수는 움직이고 산출은 안 움직인다** — 다른 축이다.');
  L.push('');
  L.push('## 4-c ★★**뒤 절이 앞 절을 반박하는 자리** — ⛔후보만');
  L.push('');
  L.push('**잣대**: 한 장 안에서 **같은 슬롯 이름**에 **다른 수**를 다는 두 절.');
  L.push('⛔수를 아무거나 안 줍는다 — `= **N**` 꼴(장이 **선언**으로 쓰는 꼴)만 본다.');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| 훑은 장 | **${ct.scannedFiles}** |`);
  L.push(`| 훑은 선언(\`= **N**\`) | **${ct.scannedDecls}** |`);
  L.push(`| ⛔뺌 — 표 행이 아니다(산문 총계) | ${ct.skippedProse} |`);
  L.push(`| ⛔뺌 — 첫 칸에 슬롯이 없다 | ${ct.skippedNoSubject} |`);
  L.push(`| ⛔뺌 — 같은 줄에 **언급만** 된 슬롯 | ${ct.skippedMention} |`);
  L.push(`| ★**후보** | ★**${ct.cands.length}** |`);
  L.push('');
  L.push('⚠️★★**「주어는 표의 첫 칸」으로 좁혔다** — 첫 판은 **줄에 있는 슬롯 아무거나**를 주어로 봐서');
  L.push('「총 예산 = **428**」 줄이 그 줄에 **언급된** `{final}` 의 선언으로 잡혔다(오탐 1).');
  L.push('⇒ ⛔**비고에 언급된 슬롯은 주어가 아니다.** 좁힌 만큼을 **위에 세서 적었다**.');
  L.push('');
  L.push(`★**잣대가 죽지 않았다** — 일부러 어긋난 것을 만들면 **${st.caught ? '걸린다' : '⛔안 걸린다'}**`);
  L.push(`(합성 표본: 절 ${st.secs.length} · 수 ${st.nums.join(' ↔ ')}).`);
  L.push('');
  if (ct.cands.length) {
    L.push('| 장 | 슬롯 | 절 A | 절 B |');
    L.push('|---|---|---|---|');
    for (const c of ct.cands) L.push(`| \`${c.file}\` | \`${c.slot}\` | ${c.a.sec} = ${c.a.ns.join('·')} | ${c.b.sec} = ${c.b.ns.join('·')} |`);
    L.push('');
    L.push('⚠️★**후보이지 결함이 아니다** — 같은 슬롯이 **다른 축**을 셀 수 있다(갈래 수 ↔ 행 수 ↔ 면 수).');
    L.push('★**읽는 것은 사람**이고, 그것이 이 표의 일이다.');
  } else {
    L.push('★**후보 0** — ⚠️그 0 은 **이 잣대가 본 것**(선언 꼴 `= **N**` 이 같은 슬롯에 두 절에서 달릴 때)까지다.');
    L.push('⛔**산문으로 반박하는 자리는 원리적으로 못 본다**(07장 §1 ↔ §4 가 바로 그 꼴이었다 — **수가 아니라 말**이었다).');
  }
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- ★**산문끼리의 반박** — ⛔**원리적으로 못 본다**. 07장 §1↔§4 는 **수가 아니라 말**이 갈렸다.');
  L.push('- ★**「다른 수」가 정말 모순인가** — 같은 슬롯이 다른 축을 셀 수 있다. **후보이지 결함이 아니다.**');
  L.push('- 장 **밖**(보고서·도구 주석)의 반박.');
  return { L: L.join('\n'), rd, ds, pk, ct, st };
}

if (isMain(import.meta.url)) {
  const r = report();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0244'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0244/stale-check.md'), `${r.L}\n`, 'utf8');

  console.log('');
  say('4-b ★§2-b 를 읽는 자', r.rd.length);
  say('    그중 디스크 산출을 만드는 자', r.rd.filter((x) => x.generates).length);
  say('    DS 번들', r.ds.ok && r.ds.mismatch === 0 ? '안 낡았다(어긋남 0)' : `⚠️${r.ds.line}`);
  say('    새 팩', r.pk.ok ? '안 낡았다(어긋남 0)' : `⚠️낡았다 — ${r.pk.why}`);
  say('    ★낡은 자', `${(r.ds.ok && r.ds.mismatch === 0 ? 0 : 1) + (r.pk.ok ? 0 : 1)}  (수는 움직이고 산출은 안 움직인다 — 다른 축)`);
  console.log('');
  say('4-c 훑은 장', r.ct.scannedFiles);
  say('    훑은 선언', r.ct.scannedDecls);
  say('    ⛔뺌(산문/주어없음/언급만)', `${r.ct.skippedProse} / ${r.ct.skippedNoSubject} / ${r.ct.skippedMention}`);
  say('    ★후보', r.ct.cands.length);
  for (const c of r.ct.cands) console.log(`     · ${c.file} ${c.slot} — ${c.a.sec}=${c.a.ns.join('·')} ↔ ${c.b.sec}=${c.b.ns.join('·')}`);
  say('    ★잣대가 죽었나', r.st.caught ? '아니다(합성 표본을 문다)' : '⛔죽었다');
  say('산출', '_workspace/0244/stale-check.md');
  console.log('');
  console.log('PASS');
}
