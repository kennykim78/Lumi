/**
 * CRLF 잔존 검사 — **구조 차단(`.gitattributes`)의 확인 축** (2026-08-10 신설).
 *
 * ★왜 둘 다 하는가: `.gitattributes` 는 **못 들어오게** 하고, 이 검사는 **안 들어왔는지 확인**한다.
 *   구조 차단은 `git` 을 거치는 경로만 덮는다 — 도구가 파일을 직접 쓰면(이번 회차에 실제로 그랬다)
 *   작업 트리는 CRLF 가 되고 커밋 전까지 아무도 모른다. 그때 diff 가 거짓말을 한다.
 *
 * ⚠️ **이 검사가 보는 것과 안 보는 것**(상위 조항 — 관측 대상을 먼저 적는다):
 *   본다   git 이 추적하거나 추적 예정인 **텍스트 파일의 작업 트리 바이트**(`\r\n` 존재 여부).
 *          대상 수를 **항상** 찍는다 — `0 위반` 과 `0 대상` 은 다른 말이다.
 *   안 본다 ① `.gitignore` 된 파일 ② `EXT_BINARY` 확장자 ③ **index/HEAD 의 바이트**
 *          (작업 트리만 본다 — 커밋된 CRLF 는 `.gitattributes` 재정규화 소관)
 *          ④ **혼합 줄바꿈의 비율** — CR 이 하나라도 있으면 FAIL 이고 몇 줄인지는 세지 않는다
 *          ⑤ CR 단독(구 Mac `\r`) — `\r\n` 만 본다.
 *
 * ★리뷰 가능성은 게이트가 안 재던 축이다. 이 축의 첫 줄이 바로 이것 —
 *   **diff 수치가 리뷰 대상의 크기를 정확히 나타내는가.**
 *
 *   node tools/crlf-check.mjs          목록 + 개수
 *   node tools/crlf-check.mjs --fix    LF 로 정규화(단독 커밋으로 올릴 것)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 줄바꿈 변환 대상이 아닌 확장자 — **목록으로 적고 개수를 찍는다**(눈감지 않는다). */
export const EXT_BINARY = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf',
  '.woff', '.woff2', '.ttf', '.otf', '.zip', '.pem', '.mp4', '.mp3',
]);

/** 추적 + 미추적(무시 제외) 파일 목록. git 이 없거나 리포가 아니면 **터진다**("모르면 터진다"). */
export function listFiles(root = ROOT) {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024,
  });
  return out.split('\n').map((s) => s.trim()).filter(Boolean);
}

/** 순수 판정 — 파일 IO 와 분리해 **뮤테이션 대조가 가능**하게 한다(ritual-lint scanStrings 선례). */
export function hasCrlf(buf) {
  for (let i = 1; i < buf.length; i += 1) if (buf[i] === 0x0a && buf[i - 1] === 0x0d) return true;
  return false;
}

export function scan(root = ROOT, files = null) {
  const list = files || listFiles(root);
  const skipped = [];
  const checked = [];
  const offenders = [];
  for (const rel of list) {
    if (EXT_BINARY.has(extname(rel).toLowerCase())) { skipped.push(rel); continue; }
    let buf;
    try { buf = readFileSync(join(root, rel)); } catch { skipped.push(rel); continue; }
    checked.push(rel);
    if (hasCrlf(buf)) offenders.push(rel);
  }
  return { total: list.length, checked: checked.length, skipped: skipped.length, offenders };
}

export function fix(root = ROOT, offenders = []) {
  let bytes = 0;
  for (const rel of offenders) {
    const p = join(root, rel);
    const before = readFileSync(p);
    const after = Buffer.from(before.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
    if (after.length !== before.length) { writeFileSync(p, after); bytes += before.length - after.length; }
  }
  return bytes;
}

export function summarize(r) {
  return `대상 ${r.checked} 파일(바이너리 제외 ${r.skipped} · 전체 ${r.total}) · CRLF ${r.offenders.length}`;
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replace(/\\/g, '/')}`) {
  const r = scan();
  console.log(summarize(r));
  for (const f of r.offenders.slice(0, 40)) console.log(`  CRLF ${f}`);
  if (r.offenders.length > 40) console.log(`  …+${r.offenders.length - 40} more`);
  if (process.argv.includes('--fix') && r.offenders.length) {
    const bytes = fix(ROOT, r.offenders);
    console.log(`\n정규화 ${r.offenders.length} 파일 · CR ${bytes}B 제거 — **단독 커밋으로 올려라**`);
    process.exit(0);
  }
  console.log(r.offenders.length ? `\n${r.offenders.length} FAIL` : '\n위반 0 (단, 위 대상 수와 같이 읽어라)');
  process.exit(r.offenders.length ? 1 : 0);
}
