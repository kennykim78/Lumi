/**
 * **컴프 재임포트** — ★**Claude Code 가 라이브에서 가져온다. 사람은 확인만 한다.**
 *   (2026-08-20 신설 · 지시 0062 조건 2 → **전제 정정** · 지시 0064 조건 3)
 *
 * ★**왜** — 재임포트는 지금까지 **사람 손의 절차**였다: 백업 뜨고 · 이름 바꾸고 · 바이트 적고 ·
 *   예측과 대조하고 · 니들 다시 재고 · 게이트 돌리고. **순서가 여섯이면 사람은 언젠가 하나를 뺀다**
 *   (`0059` 의 「해시 먼저」가 그렇게 샜다). ★**사람의 순서로 지키는 절차는 게이트로 옮긴다.**
 *
 * ⚠️⚠️ **1판의 전제가 틀렸다**(2026-08-20 · 사용자 정정 · 실측으로 뒤집혔다):
 *   1판은 「**사람은 파일만 놓는다**」였다. 그런데 **라이브 재임포트는 늘 Claude Code 가 해 왔고**,
 *   실제로 **가져올 수 있었다.** 그날 그 자리에서 이렇게 돌았다:
 *     ① `mcp__claude_design__list_files` → 라이브 `Yeona Redesign.dc.html` **437,246 B** · etag 확인
 *     ② `mcp__claude_design__read_file` **4창**(offset/limit · 256 KiB 캡) → 도구 결과가 디스크에 저장됨
 *     ③ 창을 이어 붙이고 **엔티티 되돌리기**(`&lt;`·`&gt;` → `&amp;` **마지막**)
 *     ④ ★**바이트가 라이브 값과 일치하는지 검증** — 안 맞으면 **쓰지 않는다**(`verifyAssembly`)
 *     ⑤ 그 파일을 이 도구에 넘긴다 → 백업·교체·회계·예측 대조·니들·게이트
 *   ★**「사람 몫」이라고 적어 둔 자리는 도구가 늘면 다시 확인한다** — 그 미확인이 재임포트를 며칠 묶었다.
 *
 * **사람이 하는 일** — ①이 가리키는 프로젝트가 맞는지 확인 · 결과를 읽는 것. **파일을 놓지 않아도 된다.**
 *
 * ⓐ 입력 — `_comp-import/` 의 **정본보다 새로 놓인 `.dc.html`**(인자 우선 · 없으면 자동 탐색).
 *    ★**없으면 조용히 성공하지 않는다** — `exit 1` + 「새 export 없음」. 이 회차 주제의 사촌이다
 *    (아무 일도 안 하고 초록이면 「했다」와 구별이 안 된다).
 * ⓑ 정본을 `live-Yeona-Redesign.<MMDD>-backup.dc.html` 로 **먼저** 뜬다(같은 이름이면 덮지 않고 접미 `-2`…).
 * ⓒ 회계 — 바이트·sha256 **전후** · 아트보드 수 · 텍스트 노드 수.
 * ⓓ **도착 전 예측 7자리와 대조** → **맞은 것 · 틀린 것 · 예상 밖 변화** 셋으로 가른다.
 * ⓔ 니들 7건 **전후** · `node --test`·`npm run qa` **전후**(`--no-verify` 로 끌 수 있다 · 끄면 그렇게 찍힌다).
 * ⓕ **되돌리기 한 줄**을 스스로 찍는다.
 *
 * ⚠️ **이 도구가 안 보는 것**: 그림·색·배치(텍스트 노드만) · 아트보드 **안**에서 어디가 바뀌었는지
 *   (장 단위로만 본다) · 예측 목록 **밖**의 의도(예측이 틀린 것과 예측을 안 한 것은 갈라 찍는다).
 *
 *   node tools/comp-reimport.mjs [새파일.dc.html] [--no-verify] [--dry]
 */
import { readFileSync, writeFileSync, copyFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, basename, isAbsolute } from 'node:path';
import { isMain } from './_is-main.mjs';
import { slice } from './comp-artboard-slice.mjs';
import { artboardIds } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const IMPORT_DIR = join(ROOT, '_comp-import');
export const CANON = 'live-Yeona-Redesign.dc.html';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const mmdd = (d = new Date()) => `${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;

/**
 * ★**도착 전 예측 7자리**(`STATE` 「재임포트 예측 등록」 · 회신 원문 `design-requests.md §RC11`).
 * 각 항목은 **그 장 안에서** 문자열의 있고 없음으로 판정한다 — 「예측」이 검사 가능한 형태여야
 * 「맞았다」가 감상이 아니라 관측이 된다.
 */
export const PREDICTIONS = Object.freeze([
  { id: 'P1', art: '14b', what: '지목어 삭제 + 익명구',
    gone: ['민수님이'], came: ['이 중 한 명은'] },
  { id: 'P2', art: '14b', what: '크로스페이드 250ms → 180ms',
    gone: ['250ms 크로스페이드'], came: ['180ms 크로스페이드'] },
  { id: 'P3', art: '14c', what: '제목·부연·Echo 3곳',
    gone: ['한 명만 반박해 봐요', '새벽 2시'], came: ['이 중 한 명은', '누군지는', '이건 좀 뜻밖이었죠?'] },
  { id: 'P4', art: '14g', what: '라벨·부연·주석 3곳',
    gone: ['새벽 2시 넘어 자는 날이'], came: ['이 모임에 한 명', '누군지는'] },
  { id: 'P5', art: '14a', what: 'spicy 게이트 카드 신설',
    gone: [], came: ['친한 친구끼리만 열어요', '오늘은 넘길게요', '우리 그런 사이예요'] },
  { id: 'P6', art: '14a', what: 'L7 어휘 3곳',
    gone: ['한 장 뒤집기'], came: ['하나 열기', '3개 남았어요', '남은 개수'] },
  { id: 'P7', art: '14e', what: '★요청 밖 — 인용구 동기화',
    gone: ['민수님이 제일 늦게 자요'], came: ['이 중 한 명은 제일 늦게 자요'] },
]);

/**
 * ★**조립본 검증 — 바이트가 라이브 값과 다르면 쓰지 않는다**(2026-08-20 · 지시 0064 조건 3ⓑ).
 *
 * 창을 이어 붙이는 일은 「문자열을 구조로 해석하는 코드」다 — 래퍼 한 줄·엔티티 하나·끝 개행 하나가
 * 어긋나면 **결과는 나오고 바이트만 틀린다.** ★이 검증이 실제로 그 자리에서 일했다:
 * 「개행 없이」 437,245 · 「끝 개행 하나」 **437,246** → 뒤를 골랐다.
 *
 * @param {string} text 조립본
 * @param {number} expectBytes 라이브가 말한 바이트(`list_files` 의 `size`)
 * @param {number} [expectLines] 라이브가 말한 줄수(`read_file` 의 `total_lines`)
 * @returns {{ok:boolean, bytes:number, lines:number, why?:string}}
 */
export function verifyAssembly(text, expectBytes, expectLines = null) {
  const bytes = Buffer.byteLength(text, 'utf8');
  const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
  if (bytes !== expectBytes) {
    return { ok: false, bytes, lines, why: `바이트 불일치 — 조립 ${bytes.toLocaleString('en-US')} ≠ 라이브 ${expectBytes.toLocaleString('en-US')}` };
  }
  if (expectLines !== null && lines !== expectLines) {
    return { ok: false, bytes, lines, why: `줄수 불일치 — 조립 ${lines} ≠ 라이브 ${expectLines}` };
  }
  return { ok: true, bytes, lines };
}

/** MCP 창의 엔티티 되돌리기 — ★`&amp;` 를 **마지막에** 푼다(먼저 풀면 `&amp;lt;` 가 `<` 로 잘못 접힌다). */
export const decodeEntities = (s) => String(s)
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

/** 스냅샷 한 판본의 회계 — 아트보드별 텍스트를 들고 있어야 「예상 밖 변화」를 셀 수 있다. */
export function measure(src) {
  const ids = artboardIds(src);
  const byArt = new Map();
  let nodes = 0;
  for (const id of ids) {
    const s = slice(src, id);
    if (!s) continue;
    const lines = s.lines.filter((l) => l !== id);
    nodes += lines.length;
    byArt.set(id, lines.join('\n'));
  }
  return { bytes: Buffer.byteLength(src, 'utf8'), sha: sha(src), arts: ids.length, nodes, byArt };
}

/** 예측 판정 — `맞음` | `틀림`(사유와 함께) . 그 장이 아예 없으면 `장부재`. */
export function checkPredictions(before, after, preds = PREDICTIONS) {
  return preds.map((p) => {
    const b = before.byArt.get(p.art);
    const a = after.byArt.get(p.art);
    if (a === undefined) return { ...p, verdict: '장부재', detail: `\`${p.art}\` 가 새 스냅샷에 없다` };
    const missGone = p.gone.filter((s) => a.includes(s));
    const missCame = p.came.filter((s) => !a.includes(s));
    // ★「원래 없던 것이 여전히 없다」를 「사라졌다」로 세지 않는다 — 그건 관측이 아니다.
    const neverThere = p.gone.filter((s) => b !== undefined && !b.includes(s));
    const verdict = (missGone.length || missCame.length) ? '틀림' : '맞음';
    const detail = [
      missGone.length ? `안 사라진 것: ${missGone.join(' · ')}` : '',
      missCame.length ? `안 생긴 것: ${missCame.join(' · ')}` : '',
      neverThere.length ? `⚠️ 원래도 없던 것(판정 근거 약함): ${neverThere.join(' · ')}` : '',
    ].filter(Boolean).join(' / ');
    return { ...p, verdict, detail };
  });
}

/** ★예측 목록 **밖**에서 바뀐 장 — 「예측이 틀린 것」과 「예측을 안 한 것」은 다르다. */
export function unexpectedChanges(before, after, preds = PREDICTIONS) {
  const predicted = new Set(preds.map((p) => p.art));
  const out = { changed: [], added: [], removed: [] };
  for (const [id, txt] of after.byArt) {
    if (!before.byArt.has(id)) { out.added.push(id); continue; }
    if (before.byArt.get(id) !== txt && !predicted.has(id)) out.changed.push(id);
  }
  for (const id of before.byArt.keys()) if (!after.byArt.has(id)) out.removed.push(id);
  return out;
}

/**
 * ★**예측표는 「내가 방금 요청한 것」이 아니라 「도착할 수 있는 것 전부」여야 한다**
 *   (2026-08-20 · 지시 0064 조건 3ⓓ · 실측이 시켰다).
 *
 * 2026-08-20 재임포트에서 **예상 밖 3장**(`13a`·`13f`·`3c`)이 나왔다. 셋 다 **§RC10 ①②③·RC8-1** 의
 * 산출물 — 즉 **재임포트 대기 목록에 있던 것**이었다. 내 예측표는 **직전 회신(R4)만** 덮고 있었다.
 * → **대기 목록의 모든 앵커가 예측표에 있는지** 기계가 본다. 없으면 「예측 미등재」로 찍는다.
 *
 * ⚠️ 이 검사는 **앵커(아트보드)** 단위다 — 「그 장이 바뀔 것」까지만 말하고 **무엇이 바뀔지는 모른다.**
 */
export async function predictionCoverage(preds = PREDICTIONS) {
  const rp = await import('./request-probe.mjs');
  const live = existsSync(join(IMPORT_DIR, CANON)) ? readFileSync(join(IMPORT_DIR, CANON), 'utf8') : '';
  const waiting = rp.awaitingReimport(rp.activeOf(rp.probe(live)));
  const covered = new Set(preds.map((p) => p.art));
  const rows = waiting.map((r) => {
    const m = String(r.anchor || '').match(/id="([^"]+)"/);
    const art = m ? m[1] : null;
    return { id: r.id, art, covered: art ? covered.has(art) : false };
  });
  return { waiting: rows.length, missing: rows.filter((r) => !r.covered), rows };
}

/** 니들 7건(R4 계열)의 판정 — 재임포트 전후로 나란히 든다. */
export async function needleSnapshot(src) {
  const rp = await import('./request-probe.mjs');
  return rp.probe(src).filter((r) => /^R4-/.test(r.id))
    .map((r) => ({ id: r.id, needle: r.needle, expect: r.expect, effective: r.effective, met: r.met }));
}

/**
 * ⓐ 새 export 찾기 — 정본·백업·옛 사본이 아닌 `.dc.html`.
 *
 * ⚠️ **1판은 「정본이 아니고 `-backup` 이 아니면 새 export」로 봤다.** 실측에서 바로 걸렸다:
 *   `Yeona Redesign.dc.html`(2026-07-08 · 132KB 옛 로컬 사본)과 `prev-live-baseline.dc.html`(07-09)이
 *   **새 export 후보 2개**로 잡혀 「사람이 정해라」로 멈췄다. **새 것이 하나도 없는데** 그렇게 말한 것이다.
 * → ★**「새」의 뜻을 이름이 아니라 시계로 정한다** — **정본보다 나중에 놓인 것**만 후보다.
 *   그리고 **뺀 것을 목록으로 찍는다**(제외는 세고 적는다 · 안 그러면 「없다」와 「걸러졌다」가 같아진다).
 */
export function findNewExport(arg) {
  if (arg) {
    // ⚠️ **절대 경로를 `join(ROOT, …)` 하면 안 된다** — 윈도에서 `C:\a` + `C:\b` 가 되어
    //   「지정한 파일이 없다」로 죽는다(자기 검사가 그 자리에서 잡았다).
    const p = isAbsolute(arg) ? normalize(arg)
      : (arg.includes('/') || arg.includes('\\') ? normalize(join(ROOT, arg)) : join(IMPORT_DIR, arg));
    if (!existsSync(p)) throw new Error(`지정한 파일이 없다: ${arg}`);
    return { path: p, skipped: [{ f: '(인자 지정)', why: '자동 탐색을 건너뛰었다' }] };
  }
  if (!existsSync(IMPORT_DIR)) return { path: null, skipped: [] };
  const canonMtime = existsSync(join(IMPORT_DIR, CANON)) ? statSync(join(IMPORT_DIR, CANON)).mtimeMs : 0;
  const skipped = [], cands = [];
  for (const f of readdirSync(IMPORT_DIR)) {
    if (!f.endsWith('.dc.html') || f === CANON) continue;
    if (/-backup/.test(f)) { skipped.push({ f, why: '백업' }); continue; }
    if (/^prev-|baseline/i.test(f)) { skipped.push({ f, why: '옛 기준 사본' }); continue; }
    const m = statSync(join(IMPORT_DIR, f)).mtimeMs;
    if (m <= canonMtime) { skipped.push({ f, why: `정본보다 오래됐다(${new Date(m).toISOString().slice(0, 10)})` }); continue; }
    cands.push(f);
  }
  if (cands.length === 0) return { path: null, skipped };
  if (cands.length > 1) throw new Error(`새 export 후보가 ${cands.length}개다(${cands.join(', ')}) — 어느 것인지 사람이 정해라`);
  return { path: join(IMPORT_DIR, cands[0]), skipped };
}

/** ⓑ 백업 이름 — 같은 이름이 있으면 **덮지 않고** 접미를 붙인다. */
export function backupName(dir = IMPORT_DIR, day = mmdd()) {
  const base = `live-Yeona-Redesign.${day}-backup.dc.html`;
  if (!existsSync(join(dir, base))) return base;
  for (let i = 2; i < 100; i += 1) {
    const n = `live-Yeona-Redesign.${day}-backup-${i}.dc.html`;
    if (!existsSync(join(dir, n))) return n;
  }
  throw new Error('백업 이름 후보를 다 썼다 — 사람이 정리해라');
}

const runQuiet = (cmd) => {
  try { return { ok: true, out: execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 900000 }) }; }
  catch (e) { return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` }; }
};
const gateLine = (out) => {
  const t = out.match(/^ℹ\s+(?:tests|pass|fail)\s+\d+\s*$/gm) || [];
  const q = out.match(/^\d+ PASS · \d+ FAIL · \d+ WARN · \d+ SKIP$/m) || [];
  return [...t, ...q].join(' · ') || '(요약 줄 없음)';
};

if (isMain(import.meta.url)) {
  (async () => {
    const args = process.argv.slice(2);
    const noVerify = args.includes('--no-verify');
    const dry = args.includes('--dry');
    const target = args.find((a) => !a.startsWith('--'));

    const canonPath = join(IMPORT_DIR, CANON);
    if (!existsSync(canonPath)) { console.error(`⛔ 정본이 없다: ${CANON}`); process.exit(1); }

    let found;
    try { found = findNewExport(target); } catch (e) { console.error(`⛔ ${e.message}`); process.exit(1); }
    const fresh = found.path;
    if (found.skipped.length) {
      console.error(`   (뺀 후보 ${found.skipped.length}: ${found.skipped.map((x) => `${x.f}[${x.why}]`).join(' · ')})`);
    }
    if (!fresh) {
      // ★조용히 성공하지 않는다 — 「아무 일도 안 했다」와 「했다」가 같은 초록이면 안 된다.
      console.error('⛔ **새 export 없음** — `_comp-import/` 에 정본보다 새로 놓인 `.dc.html` 이 없다.');
      console.error('   ★**라이브에서 가져와라 — 사람이 놓기를 기다리지 마라**(2026-08-20 전제 정정):');
      console.error('     ① `mcp__claude_design__list_files` 로 라이브 크기·etag 확인');
      console.error('     ② `read_file` 창(offset/limit)으로 받아 이어 붙이고 엔티티 되돌리기(`&amp;` 는 마지막)');
      console.error(`     ③ ★\`verifyAssembly(text, size, lines)\` 로 **바이트 일치 확인** — 안 맞으면 쓰지 마라`);
      console.error(`     ④ \`_comp-import/\` 에 아무 이름으로 저장(\`${CANON}\` 만 피한다) → 이 도구를 다시 돌린다`);
      const pc = await predictionCoverage();
      console.error(`   ▸ 재임포트 대기 ${pc.waiting}건 · **예측 미등재 ${pc.missing.length}**`
        + `${pc.missing.length ? `(${pc.missing.map((r) => `${r.id}→${r.art || '앵커없음'}`).join(' · ')})` : ''}`
        + ' — ★예측표는 **도착할 수 있는 것 전부**여야 한다');
      process.exit(1);
    }

    const beforeSrc = readFileSync(canonPath, 'utf8');
    const afterSrc = readFileSync(fresh, 'utf8');
    const before = measure(beforeSrc), after = measure(afterSrc);
    const beforeNeedles = await needleSnapshot(beforeSrc);

    console.log(`재임포트 — 새 export \`${basename(fresh)}\``);
    console.log(`  회계(전 → 후) — 바이트 **${before.bytes.toLocaleString('en-US')} → ${after.bytes.toLocaleString('en-US')}**`
      + ` (${after.bytes - before.bytes >= 0 ? '+' : ''}${(after.bytes - before.bytes).toLocaleString('en-US')})`
      + ` · 아트보드 **${before.arts} → ${after.arts}** · 텍스트 노드 **${before.nodes} → ${after.nodes}**`);
    console.log(`  sha256 전 \`${before.sha.slice(0, 16)}…\` → 후 \`${after.sha.slice(0, 16)}…\``);

    // ⓓ 예측 대조 — **맞은 것 · 틀린 것 · 예상 밖 변화**
    const checks = checkPredictions(before, after);
    const ok = checks.filter((c) => c.verdict === '맞음');
    const bad = checks.filter((c) => c.verdict !== '맞음');
    const un = unexpectedChanges(before, after);
    console.log(`\n  예측 대조(7자리) — **맞음 ${ok.length} · 틀림 ${bad.length}**`);
    for (const c of checks) {
      console.log(`    ${c.verdict === '맞음' ? '✔' : '⛔'} ${c.id} ${c.art} ${c.what}${c.detail ? ` — ${c.detail}` : ''}`);
    }
    console.log(`  ★**예상 밖 변화** — 바뀐 장 ${un.changed.length}${un.changed.length ? `(${un.changed.join('·')})` : ''}`
      + ` · 새 장 ${un.added.length}${un.added.length ? `(${un.added.join('·')})` : ''}`
      + ` · 사라진 장 ${un.removed.length}${un.removed.length ? `(${un.removed.join('·')})` : ''}`
      + ' — ★**예측이 틀린 것과 예측을 안 한 것은 다르다**');

    if (dry) { console.log('\n  `--dry` — 교체하지 않았다(회계·대조만).'); process.exit(bad.length ? 1 : 0); }

    // ⓑ 백업 **먼저** — 교체는 그다음이다.
    const bname = backupName();
    copyFileSync(canonPath, join(IMPORT_DIR, bname));
    writeFileSync(canonPath, afterSrc);
    console.log(`\n  백업 \`_comp-import/${bname}\` · 정본 교체 완료`);
    // ⓕ 되돌리기 한 줄 — **도구가 스스로 찍는다**(사람이 기억하지 않게).
    console.log(`  ↩ 되돌리기: \`cp _comp-import/${bname} _comp-import/${CANON}\``);

    // ⓔ 니들 전후
    const afterNeedles = await needleSnapshot(readFileSync(canonPath, 'utf8'));
    console.log('\n  니들 7건(전 → 후)');
    for (const b of beforeNeedles) {
      const a = afterNeedles.find((x) => x.id === b.id) || {};
      const flip = b.met !== a.met ? (a.met ? '  ← ★**뒤집혔다**' : '  ← ⛔**되돌아갔다**') : '';
      console.log(`    ${a.met ? '✅' : '⬜'} ${b.id.padEnd(7)} "${b.needle}" ${b.expect} · 실측 ${b.effective} → ${a.effective}${flip}`);
    }

    if (noVerify) {
      console.log('\n  ⚠️ `--no-verify` — 게이트를 **안 돌렸다**(전후 비교 없음). 손으로 `npm test`·`npm run qa` 를 돌려라.');
      process.exit(0);
    }
    console.log('\n  게이트(교체 뒤) — 돌리는 중…');
    const t = runQuiet('npm test --silent');
    const q = runQuiet('npm run qa --silent');
    console.log(`    node --test: ${gateLine(t.out)}`);
    console.log(`    qa:          ${gateLine(q.out)}`);
    console.log('  ⚠️ **교체 전 게이트 값은 이 실행에 없다** — 직전 회차 보고의 수와 비교해라(같은 명령이어야 한다).');
    process.exit(t.ok && q.ok ? 0 : 1);
  })();
}
