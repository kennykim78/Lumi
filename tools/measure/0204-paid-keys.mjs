#!/usr/bin/env node
/**
 * **결제 문구 키 13 처분** — 살아 있는 참조가 있는 키만 문구를 바꾼다. (지시 `0204` 조건 2)
 *
 * ── ★「살아 있다」를 어떻게 재나 ────────────────────────────────────────
 *   grep 으로 「참조가 있다」를 세면 **죽은 모듈 안의 참조도 같이 잡힌다**(`report-preview.js` 는
 *   `0202` 에서 import 가 끊겼지만 파일은 남아 있다 — 해제 ≠ 삭제).
 *   ⇒ **진입점에서 import 그래프를 타서 「도달 가능한 파일」을 먼저 구한다.**
 *      그 안의 참조만 **살아 있는 참조**다.
 *
 * ── ⚠️이 자가 안 보는 것 ────────────────────────────────────────────────
 *   · 동적 import·문자열 조립 키(`t('report.' + x)`) — 정적으로 못 본다(있으면 아래에 찍는다).
 *   · 「그 화면이 실제로 렌더되나」(라우트 도달성) — 파일 도달성까지만 본다.
 *   · vi 문장 품질.
 *
 * 사용: `node tools/measure/0204-paid-keys.mjs [--out=_workspace/0204]`
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const arg = (k, d) => { const m = process.argv.find((a) => a.startsWith(`--${k}=`)); return m ? m.slice(k.length + 3) : d; };
const OUT = arg('out', '_workspace/0204');

/** 진입점 — 손으로 적는다(좁힘을 눈에 보이게). */
const ENTRIES = ['web/app.js', 'web/join.js'].filter((f) => existsSync(f));

/* ── import 그래프 ─────────────────────────────────────────────────── */
const norm = (p) => p.replace(/\\/g, '/');
const reachable = new Set();
const walkImports = (file) => {
  const f = norm(file);
  if (reachable.has(f) || !existsSync(f)) return;
  reachable.add(f);
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/(?:^|\n)\s*(?:import[\s\S]*?from|export[\s\S]*?from)\s*['"](\.[^'"]+)['"]/g)) {
    walkImports(norm(resolve(dirname(f), m[1])).replace(`${norm(process.cwd())}/`, ''));
  }
  for (const m of src.matchAll(/import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) {
    walkImports(norm(resolve(dirname(f), m[1])).replace(`${norm(process.cwd())}/`, ''));
  }
};
for (const e of ENTRIES) walkImports(e);

const allJs = [];
(function collect(dir) {
  for (const f of readdirSync(dir)) {
    const p = norm(join(dir, f));
    if (statSync(p).isDirectory()) collect(p);
    else if (p.endsWith('.js')) allJs.push(p);
  }
})('web');
const dead = allJs.filter((f) => !reachable.has(f) && !/\.test\./.test(f) && !/\.static\./.test(f));

/* ── 결제 키 13 (0202 인벤토리) ────────────────────────────────────── */
const KEYS = [
  'report.price', 'report.pending', 'report.paid', 'report.locked', 'report.error',
  'report.restore', 'report.preview.lockedTeaser', 'report.review.title',
];
const rows = [];
for (const key of KEYS) {
  const hits = allJs
    .filter((f) => !/\.test\./.test(f))
    .flatMap((f) => readFileSync(f, 'utf8').split('\n')
      .map((line, i) => ({ f, n: i + 1, line: line.trim() }))
      .filter((r) => r.line.includes(`'${key}'`) || r.line.includes(`"${key}"`)));
  const inLiveFile = hits.filter((h) => reachable.has(h.f) && !/\.static\./.test(h.f));
  /* ★★한 칸 더 좁힌다 — **살아 있는 파일 안의 죽은 함수**가 있다.
   *   실측: `web/app.js:5240 reportPreview()` 는 `0202` 로 호출부가 0 이 됐는데 파일은 살아 있다.
   *   ⇒ 파일 도달성만 보면 그 안의 키가 「살아 있다」로 잡힌다. **감싸는 함수의 호출부**까지 센다. */
  const live = inLiveFile.filter((h) => {
    const src = readFileSync(h.f, 'utf8').split('\n');
    let fn = null;
    for (let i = h.n - 1; i >= 0; i--) {
      const m = src[i].match(/^(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/);
      if (m) { fn = m[1]; break; }
    }
    if (!fn) return true;                                   // 최상위 코드 — 살아 있다
    const whole = allJs.filter((f) => !/\.test\./.test(f) && !/\.static\./.test(f) && reachable.has(f))
      .map((f) => readFileSync(f, 'utf8')).join('\n');
    const calls = (whole.match(new RegExp(`\\b${fn}\\s*\\(`, 'g')) || []).length;
    const defs = (whole.match(new RegExp(`function\\s+${fn}\\s*\\(`, 'g')) || []).length;
    return calls - defs > 0;                                // 정의 말고 **부르는 자리**가 있나
  });
  const deadHits = hits.filter((h) => !live.includes(h));
  rows.push({ key, live, deadHits, inLiveFile });
}

/* ── i18n 실재 확인(키 삭제 0 을 값으로) ───────────────────────────── */
const val = (loc, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), JSON.parse(readFileSync(`i18n/${loc}.json`, 'utf8')));

const L = [];
L.push('# 결제 문구 키 처분 (`0204` 조건 2)');
L.push('');
L.push('자 `tools/measure/0204-paid-keys.mjs` · ★**살아 있음 = 진입점에서 import 로 도달하는 파일 안의 참조**.');
L.push(`진입점 ${ENTRIES.join(' · ')} · 도달 파일 **${reachable.size}** · 도달 못 하는 제품 파일 **${dead.length}**`);
L.push('');
L.push(`⛔**도달 못 하는 파일**(해제 ≠ 삭제로 남긴 것): ${dead.map((d) => `\`${d}\``).join(' · ') || '없음'}`);
L.push('');
L.push('| 키 | ko | 살아 있는 참조 | 죽은 참조 | 처분 |');
L.push('|---|---|---|---|---|');
for (const r of rows) {
  const ko = val('ko', r.key);
  const disp = r.live.length ? '★**문구 교체**' : '**값 그대로**(13장 §과금 보류 키)';
  L.push(`| \`${r.key}\` | ${ko ? String(ko).slice(0, 26) : '⛔없음'} | ${r.live.length ? r.live.map((h) => `\`${h.f}:${h.n}\``).join(' · ') : '**0**'} | ${r.deadHits.length} | ${disp} |`);
}
L.push('');
const liveKeys = rows.filter((r) => r.live.length).map((r) => r.key);
L.push(`★**살아 있는 키 ${liveKeys.length}**: ${liveKeys.map((k) => `\`${k}\``).join(' · ') || '없음'}`);
L.push(`★**죽은 키 ${rows.length - liveKeys.length}** — 값 그대로 두고 13장에 등재(키 삭제 **0**).`);
/* ★「살아 있는 파일 안의 죽은 함수」를 따로 찍는다 — 이 구분이 없으면 키 하나를 잘못 바꾼다. */
const zombie = rows.filter((r) => r.inLiveFile.length > r.live.length);
if (zombie.length) {
  L.push('');
  L.push('⚠️★**살아 있는 파일 안의 죽은 함수**(파일 도달성만 보면 「살아 있다」로 잡힌다):');
  for (const r of zombie) {
    const gone = r.inLiveFile.filter((h) => !r.live.includes(h));
    L.push(`- \`${r.key}\` — ${gone.map((h) => `\`${h.f}:${h.n}\``).join(' · ')} (감싸는 함수의 **호출부 0**)`);
  }
}
L.push('');
L.push('## vi 쪽');
L.push('');
L.push('| 키 | vi |');
L.push('|---|---|');
for (const r of rows) {
  const vi = val('vi', r.key);
  L.push(`| \`${r.key}\` | ${vi ? String(vi).slice(0, 34) : '⛔없음'} |`);
}
L.push('');
L.push('⚠️★**동적 키 조립을 못 본다** — `t(\'report.\' + x)` 같은 자리가 있으면 이 표가 놓친다.');
const dyn = allJs.filter((f) => !/\.test\./.test(f))
  .flatMap((f) => readFileSync(f, 'utf8').split('\n')
    .map((line, i) => ({ f, n: i + 1, line: line.trim() }))
    .filter((r) => /t\(\s*['"`]report\.[^'"`]*['"`]\s*\+/.test(r.line)));
L.push(`   실측: 그런 자리 **${dyn.length}** ${dyn.map((d) => `\`${d.f}:${d.n}\``).join(' · ')}`);

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/paid-keys.md`, `${L.join('\n')}\n`, 'utf8');
console.log(L.join('\n'));
