/**
 * `_workspace` 보존 규칙(README §8-b 15)의 도구 — **기본 = 목록만(지움 0)** · `--apply` 때만 지운다.
 * 판정 `0372` §7 WT · OPEN-1 (175) · 손 스크립트 선례 = `0368 §6-3` 이 적은 그 판의 prune.
 *
 * ★규칙(§8-b 15) — 트리거 B 가 웨이브를 닫을 때마다:
 *   **닫힌 판정 폴더 중 최근 둘을 뺀 나머지**에서
 *   ① 10 MB 이상 파일 → 묘비(`_DELETED-<판정>.txt` · 바이트 · mtime · sha256 · 재생성 도구)
 *      + 매니페스트(`_workspace/_DELETED-<판정>.tsv`)                               = 묶음 **B**
 *   ② 인용 0 번호 폴더(`git grep -a` — 바이너리 판정 파일도 본다) → 통째로 지움     = 묶음 **F**
 *   ③ 그 회차 `C:\tmp` 사본(`lumi-<NNNN>-*`) → 지움                                 = 묶음 **T**
 *   ⛔keep(위보다 앞선다) = `KEEP` 상수(`design/**` 등) · 추적 코드가 부르는 경로 · 추적 파일 ·
 *     인용된 작은 파일(인용된 폴더의 10 MB 미만은 손대지 않는다).
 *   ⛔인용 문서는 고치지 않는다 — 묘비가 「삭제됨」을 든다.
 *
 * 「판정 폴더」 = `_workspace/<NNNN>/` 이고 `<supervisor>/<NNNN>-order-*.md` 머리 `상태:` 가 있는 것.
 * 「닫힘」 = 그 줄이 `닫힘` 으로 시작. 「최근 둘」 = **존재하는** 닫힌 판정 폴더 중 번호가 큰 둘.
 * ③ 의 「그 회차」 = 닫힌 판정 번호(최근 둘 포함 — `0372 §7` WS 행이 0368 · 0370 사본을 지울 목록에 든다).
 *
 * ⚠️**이 도구가 안 보는 것 / 못 보는 것**(출력 끝에도 같은 `LIMITS` 를 찍는다):
 *   · **런타임에 조립되는 경로**(`join('_workspace', seq)`)는 인용으로 못 본다 — 글자로 적힌 경로만 본다.
 *   · 「추적 코드가 부르는가」는 **이름 글자 대조**다(10 MB 이상 파일의 basename · `CODE_SCOPE` 안).
 *     쓰는 줄인지 읽는 줄인지 안 가른다 — 걸리면 남긴다(보수 쪽).
 *   · 판정서 없는 번호 폴더(보고 번호 등) · 번호 아닌 맨 위 항목은 **범위 밖**(수만 센다).
 *   · 링크/정션이 든 대상은 지우지 않고 남긴다(§8-b 12 — `cmd /c rmdir` 손 몫) · 판정은 lstat 하나.
 *   · 추적 안 된 문서의 인용은 못 본다(git grep = 추적 파일만 · qa-WT G5).
 *   · plan 과 apply 사이 재확인 없음(TOCTOU) — 목록 뒤 생긴 링크는 rmSync recursive 가 처리한다(qa-WT G4).
 *   · 인용이 나중에 0 이 된 폴더의 이전 묘비(`_DELETED-*.txt`)는 F 가 지울 수 있었다(qa-WT G6) → 묘비가 든 폴더는 F 에서 남긴다.
 *   · `--apply` 실행기는 이 도구의 시험이 **실행하지 않는다**(판정 `0372` 금지) — 앞 조건(`applyGuard`) ·
 *     op 순서(`applyOps` — 묘비/매니페스트가 rm 앞 · B 는 sha256 필요) · 글자만 잰다.
 *
 *   node tools/workspace-prune.mjs                    # 목록만(쓰기 0)
 *   node tools/workspace-prune.mjs --apply --round NNNN
 *   [--root <저장소>] [--tmp-root <C:\tmp>] [--no-tmp]
 */
import { readdirSync, lstatSync, existsSync, readFileSync, rmSync, appendFileSync, writeFileSync, createReadStream } from 'node:fs';
import { join, dirname, basename, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { isMain } from './_is-main.mjs';

const REPO = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 10 MB — 「이상」(`>=`). */
export const BIG = 10 * 1024 * 1024;
/** 「최근 둘 뺌」. */
export const RECENT_SKIP = 2;
/** ⛔keep 상수 — 저장소 루트 기준 접두. 끝이 `/` 면 폴더 전체. 출처 = `0368 §6-2` · README §8-b 15. */
export const KEEP = Object.freeze([
  '_workspace/design/',
  '_workspace/0194/',
  '_workspace/0212/cell-map.json',
  '_workspace/0242/_cellmap/',
  '_workspace/0291/',
  '_workspace/qa-gate-tests-last.txt',
]);
/** 「추적 코드」 범위 — `0368 §6-1` D3 와 같은 일곱. */
export const CODE_SCOPE = Object.freeze(['tools', 'web', 'engine', '.claude', 'tests', 'scripts', 'package.json']);

export const LIMITS = Object.freeze([
  '런타임에 조립되는 경로(join(\'_workspace\', seq))는 인용으로 못 본다 — 글자로 적힌 경로만 본다',
  '「추적 코드가 부르는가」= 10 MB 이상 파일 basename 의 글자 대조(CODE_SCOPE) — 쓰기/읽기 안 가름 · 걸리면 남김',
  '판정서 없는 번호 폴더 · 번호 아닌 맨 위 항목 = 범위 밖(수만 센다)',
  '링크/정션이 든 대상은 남긴다(§8-b 12 손 몫)',
  '추적 안 된 문서(_workspace 안 메모 · 커밋 전 보고 초안 등)의 인용은 못 본다 — git grep 은 추적 파일만 본다(qa-WT G5)',
  'plan 과 apply 사이를 다시 확인하지 않는다(TOCTOU) — 목록을 낸 뒤 생긴 링크·파일은 apply 의 rmSync recursive 가 그대로 처리한다(qa-WT G4)',
  '나중에 인용이 0 이 된 폴더 안의 이전 회차 묘비(_DELETED-*.txt)는 F 가 폴더째 지울 수 있다(tsv 엔 남음) — 그래서 묘비가 든 폴더는 F 에서 남긴다(qa-WT G6 · 보호 한 줄)',
  '--apply 실행기(applyOps 를 디스크에 옮기는 고리)는 시험이 실행하지 않는다 — 앞 조건 · op 순서 · 묘비/매니페스트 글자만 잰다',
]);

const ROUND_DIR_RE = /^\d{4}$/;
const TMP_COPY_RE = /^lumi-(\d{4})(?:-|$)/;
const ORDER_FILE_RE = /^(\d{4})-order-.*\.md$/;
const STATUS_RE = /^상태:\s*(\S.*)$/m;
const TOMB_RE = /^_DELETED-/;

const toPosix = (p) => p.replace(/\\/g, '/');

function git(root, args) {
  try {
    return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 });
  } catch (e) {
    if (e.status === 1) return ''; // grep 매치 0
    throw e;
  }
}
const nonEmpty = (s) => s.split('\n').filter(Boolean);

/** 파일 목록 — lstat 로 걷는다(링크는 따라가지 않고 `links` 에 적는다). */
function walkTree(abs, rel) {
  const st = lstatSync(abs);
  if (st.isSymbolicLink()) return { files: [], links: [rel] };
  if (st.isFile()) return { files: [{ path: rel, bytes: st.size, mtime: st.mtimeMs }], links: [] };
  const acc = { files: [], links: [] };
  for (const name of readdirSync(abs)) {
    const sub = walkTree(join(abs, name), rel + '/' + name);
    acc.files.push(...sub.files);
    acc.links.push(...sub.links);
  }
  return acc;
}

/** `0368 §6-2` 꼴 접두 대조 — 폴더 접두면 그 폴더 자체도 keep. */
export function isKeep(rel) {
  return KEEP.some((k) => (k.endsWith('/') ? rel === k.slice(0, -1) || rel.startsWith(k) : rel === k));
}

/** 판정서 머리의 상태 — `{ '0370': '닫힘', '0372': '열림', … }`. */
export function readOrders(root, supervisor) {
  const dir = join(root, supervisor);
  const out = {};
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const m = ORDER_FILE_RE.exec(name);
    if (!m) continue;
    const head = readFileSync(join(dir, name), 'utf8').slice(0, 4000);
    const s = STATUS_RE.exec(head);
    out[m[1]] = s ? s[1].trim() : '(상태 없음)';
  }
  return out;
}
const isClosed = (status) => typeof status === 'string' && status.startsWith('닫힘');

/** 인용된 번호 — 저장소 추적 파일 전부를 `git grep -a` 한 번으로(슬래시 · 역슬래시 둘 다). */
export function citedRounds(root, ws) {
  const pat = ws.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[/\\\\]+[0-9]{4}';
  const out = new Set();
  for (const hit of nonEmpty(git(root, ['grep', '-a', '-h', '-o', '-E', '-e', pat]))) {
    const m = /(\d{4})$/.exec(hit);
    if (m) out.add(m[1]);
  }
  return out;
}

/** 추적 코드(`CODE_SCOPE`)에 글자로 나오는 이름 — 묶어서 부른다. */
export function codeCalledNames(root, names) {
  const hit = new Set();
  const uniq = [...new Set(names)];
  for (let i = 0; i < uniq.length; i += 100) {
    const batch = uniq.slice(i, i + 100);
    const args = ['grep', '-a', '-h', '-o', '-F'];
    for (const n of batch) args.push('-e', n);
    args.push('--', ...CODE_SCOPE);
    for (const line of nonEmpty(git(root, args))) hit.add(line);
  }
  return hit;
}

/**
 * 목록 — 쓰기 0. 반환 = { delete, keep, coverage, leak }.
 * delete 원소 = { group: 'F'|'B'|'T', round, target(표시 경로), abs, files, bytes }.
 */
export function plan({ root = REPO, ws = '_workspace', supervisor = '.Lumi_doc/supervisor', tmpRoot = null } = {}) {
  const orders = readOrders(root, supervisor);
  const wsAbs = join(root, ws);
  const top = existsSync(wsAbs) ? readdirSync(wsAbs).sort() : [];
  const roundDirs = top.filter((n) => ROUND_DIR_RE.test(n) && lstatSync(join(wsAbs, n)).isDirectory());
  const closedDirs = roundDirs.filter((n) => isClosed(orders[n]));
  const recent = closedDirs.slice().sort().slice(-RECENT_SKIP);
  const candidates = closedDirs.filter((n) => !recent.includes(n));
  const cited = citedRounds(root, ws);
  const tracked = new Set(nonEmpty(git(root, ['ls-files', '--', ws])).map(toPosix));

  const del = [];
  const keep = [];
  const coverage = {
    orders: Object.keys(orders).length,
    ordersClosed: Object.values(orders).filter(isClosed).length,
    wsTop: top.length,
    roundDirs: roundDirs.length,
    nonRoundTop: top.length - roundDirs.length,
    noOrder: roundDirs.filter((n) => !(n in orders)).length,
    notClosed: roundDirs.filter((n) => n in orders && !isClosed(orders[n])).length,
    closedDirs: closedDirs.length,
    recent,
    candidates: candidates.length,
    filesScanned: 0,
    bytesScanned: 0,
    bigFiles: 0,
    tmpEntries: 0,
    tmpRoundCopies: 0,
  };

  for (const n of roundDirs) {
    if (candidates.includes(n)) continue;
    const why = !(n in orders) ? '판정서 없음(범위 밖)' : !isClosed(orders[n]) ? `판정 ${orders[n].split(/\s/)[0]}` : '최근 둘';
    keep.push({ group: 'R', target: `${ws}/${n}`, why });
  }

  /* 1차: 후보 폴더를 걷고 10 MB 이상 파일을 모은다 — 「추적 코드가 부르는 이름」을 F · B 결정 **둘 다** 앞에 안다
   *   (qa-WT G1: 앞 판은 F 결정이 이 집합을 안 봐서 코드가 부르는 큰 파일이 든 인용 0 폴더를 통째로 지울 목록에 넣었다). */
  const trees = [];
  const bigQueue = [];
  for (const n of candidates) {
    const rel = `${ws}/${n}`;
    const tree = walkTree(join(wsAbs, n), rel);
    const files = tree.files.filter((f) => !TOMB_RE.test(basename(f.path)));
    coverage.filesScanned += files.length;
    coverage.bytesScanned += files.reduce((a, f) => a + f.bytes, 0);
    trees.push({ n, rel, tree, files });
    for (const f of files) if (f.bytes >= BIG) bigQueue.push({ round: n, f });
  }
  coverage.bigFiles = bigQueue.length;
  const called = codeCalledNames(root, bigQueue.map((b) => basename(b.f.path)));
  const isCalledBig = (f) => f.bytes >= BIG && called.has(basename(f.path));

  for (const { n, rel, tree, files } of trees) {
    const keepInside = files.filter((f) => isKeep(f.path) || tracked.has(f.path) || isCalledBig(f));
    const tombsInside = tree.files.filter((f) => TOMB_RE.test(basename(f.path)));
    const folderKept = isKeep(rel) || keepInside.length > 0 || tree.links.length > 0 || tombsInside.length > 0;
    if (!cited.has(n) && !folderKept) {
      del.push({ group: 'F', round: n, target: rel, abs: join(wsAbs, n), files, links: tree.links, bytes: files.reduce((a, f) => a + f.bytes, 0) });
      continue;
    }
    if (!cited.has(n)) {
      const why = isKeep(rel) ? 'keep 상수' : tree.links.length ? `링크/정션 ${tree.links.length}`
        : tombsInside.length ? `이전 묘비 ${tombsInside.length}` : `keep 파일 ${keepInside.length}(${keepInside.slice(0, 2).map((f) => f.path).join(' · ')})`;
      keep.push({ group: 'F', target: rel, why: `인용 0 이지만 ${why}` });
    }
  }

  for (const { round, f } of bigQueue) {
    if (del.some((d) => d.group === 'F' && d.round === round)) continue; // 폴더째 지움에 이미 든다
    const name = basename(f.path);
    if (isKeep(f.path)) { keep.push({ group: 'B', target: f.path, why: 'keep 상수' }); continue; }
    if (tracked.has(f.path)) { keep.push({ group: 'B', target: f.path, why: '추적 파일' }); continue; }
    if (called.has(name)) { keep.push({ group: 'B', target: f.path, why: '추적 코드가 이름을 부른다' }); continue; }
    del.push({ group: 'B', round, target: f.path, abs: join(root, f.path), files: [f], links: [], bytes: f.bytes });
  }

  if (tmpRoot && existsSync(tmpRoot)) {
    for (const name of readdirSync(tmpRoot).sort()) {
      const m = TMP_COPY_RE.exec(name);
      if (!m) continue;
      coverage.tmpEntries += 1;
      const n = m[1];
      const disp = toPosix(join(tmpRoot, name));
      if (!(n in orders)) { keep.push({ group: 'T', target: disp, why: '판정서 없음' }); continue; }
      if (!isClosed(orders[n])) { keep.push({ group: 'T', target: disp, why: `판정 ${orders[n].split(/\s/)[0]}` }); continue; }
      coverage.tmpRoundCopies += 1;
      const tree = walkTree(join(tmpRoot, name), disp);
      if (tree.links.length) { keep.push({ group: 'T', target: disp, why: `링크/정션 ${tree.links.length} — §8-b 12 손 몫` }); continue; }
      del.push({ group: 'T', round: n, target: disp, abs: join(tmpRoot, name), files: tree.files, links: tree.links, bytes: tree.files.reduce((a, f) => a + f.bytes, 0) });
    }
  }

  const leak = leaks(del, { recent, orders, tracked, called, cited, ws });
  return { delete: del, keep, coverage, leak };
}

/**
 * ⛔멈춤 검사 — 지울 것에 keep 이 섞였나(목록 결정과 **따로** 다시 본다).
 * 묶음마다: 링크/정션 0 · 닫힌 회차. F · B: 최근 둘 아님 · `ws` 안 · 파일마다 keep 상수 · 추적 파일 ·
 * 추적 코드가 부르는 10 MB 이상 이름. F: **인용 0**(qa-WT G2 — 앞 판은 F 의 인용 · 코드 호출을 다시 안 봤다).
 */
export function leaks(del, { recent, orders, tracked, called, cited, ws }) {
  const out = [];
  for (const d of del) {
    if ((d.links || []).length) out.push(`${d.target} — 링크/정션 ${d.links.length}`);
    if (d.group === 'T') { if (!isClosed(orders[d.round])) out.push(`${d.target} — 열린 회차`); continue; }
    if (recent.includes(d.round)) out.push(`${d.target} — 최근 둘`);
    if (!isClosed(orders[d.round])) out.push(`${d.target} — 닫히지 않은 회차`);
    if (!d.target.startsWith(`${ws}/`)) out.push(`${d.target} — ${ws} 밖`);
    if (d.group === 'F' && cited.has(d.round)) out.push(`${d.target} — 인용된 폴더`);
    for (const f of d.files) {
      if (isKeep(f.path)) out.push(`${f.path} — keep 상수`);
      if (tracked.has(f.path)) out.push(`${f.path} — 추적 파일`);
      if (f.bytes >= BIG && called.has(basename(f.path))) out.push(`${f.path} — 추적 코드가 부른다`);
    }
  }
  return out;
}

/**
 * `--apply` 의 앞 조건 — 순수. 문제가 있으면 까닭 글자, 없으면 null.
 * (qa-WT X12 · X13: 앞 판은 이 둘이 `apply()` 안에만 있어 시험이 실행 없이 못 물었다.)
 */
export function applyGuard(p, round) {
  if (!/^\d{4}$/.test(String(round || ''))) return '--apply 는 --round NNNN 이 있어야 한다';
  if (p.leak.length) return `keep 섞임 ${p.leak.length} — 지우지 않는다`;
  return null;
}

/** CLI 의 갈림 — 순수. keep 섞임이면 exit 2 · 지움 0(qa-WT X11). */
export function decide(p, doApply) {
  if (p.leak.length) return { exit: 2, apply: false };
  return { exit: 0, apply: !!doApply };
}

/**
 * `--apply` 가 디스크에 옮길 일의 **순서 목록** — 순수(쓰기 0 · 읽기 0).
 * op = manifest-head | manifest(row · sha 필요 여부) | tomb-head | tomb(row · sha 필요) | rm.
 * ★묘비 · 매니페스트 줄은 **그 대상의 rm 앞**에 온다(qa-WT G3 — 앞 판은 지운 뒤에 묘비를 썼다).
 * B 는 sha256 이 **필요**로 표시된다(qa-WT X8) · B 마다 묘비 줄이 있다(X7).
 */
export function applyOps(p, { root = REPO, ws = '_workspace', round, when }) {
  const man = join(root, ws, `_DELETED-${round}.tsv`);
  const ops = [{ op: 'manifest-head', file: man, text: renderManifestHead(round, when) }];
  const tombHeads = new Set();
  for (const d of p.delete) {
    const isB = d.group === 'B';
    for (const f of d.files) ops.push({ op: 'manifest', file: man, row: { path: f.path, bytes: f.bytes, group: d.group }, needSha: isB, shaOf: isB ? d.abs : null });
    if (isB) {
      const tomb = join(dirname(d.abs), `_DELETED-${round}.txt`);
      if (!tombHeads.has(tomb)) { tombHeads.add(tomb); ops.push({ op: 'tomb-head', file: tomb, text: renderTomb(round, [], when) }); }
      ops.push({ op: 'tomb', file: tomb, row: d.files[0], needSha: true, shaOf: d.abs });
    }
    ops.push({ op: 'rm', abs: d.abs, target: d.target });
  }
  return ops;
}

/** 묘비 한 줄 — 순수. */
export function renderTombRow(r) {
  return `${basename(r.path)}\t${r.bytes}\t${new Date(r.mtime).toISOString()}\t${r.sha256}\n`;
}
/** 묘비 글자(묶음 B · 폴더마다) — 순수. */
export function renderTomb(round, rows, when) {
  const head = `${round} §8-b 15 · ${when} · 재생성: 없음(추적 코드 언급 0)\n이름\t바이트\tmtime\tsha256\n`;
  return head + rows.map(renderTombRow).join('');
}
/** 매니페스트 글자 — 순수. */
export function renderManifestHead(round, when) {
  return `# ${round} §8-b 15 · ${when} · 경로\t바이트\t묶음\tsha256(B)\n`;
}
export function renderManifestRow(path, bytes, group, sha256 = '') {
  return `${path}\t${bytes}\t${group}\t${sha256}\n`;
}

const MB = (b) => (b / 1048576).toFixed(1) + ' MB';

export function report(p, { apply = false, root = REPO, tmpRoot = null } = {}) {
  const c = p.coverage;
  const lines = [];
  const say = (s) => lines.push(s);
  say(`# workspace-prune · ${apply ? 'APPLY' : '목록만(쓰기 0)'} · root=${toPosix(root)} · tmp=${tmpRoot ? toPosix(tmpRoot) : '(안 봄)'}`);
  say('## 커버리지(절대수)');
  say(`판정서 ${c.orders} · 닫힘 ${c.ordersClosed}`);
  say(`_workspace 맨 위 ${c.wsTop} = 번호 폴더 ${c.roundDirs} + 번호 아닌 항목 ${c.nonRoundTop}(범위 밖)`);
  say(`번호 폴더 ${c.roundDirs} = 닫힘 ${c.closedDirs} + 닫히지 않음 ${c.notClosed} + 판정서 없음 ${c.noOrder}(범위 밖)`);
  say(`최근 둘(뺌) = ${c.recent.join(' · ') || '없음'} · 후보 폴더 ${c.candidates}`);
  say(`후보 폴더 안 훑은 파일 ${c.filesScanned} · ${MB(c.bytesScanned)} · 10 MB 이상 ${c.bigFiles}`);
  say(`tmp lumi-NNNN-* 항목 ${c.tmpEntries} · 닫힌 회차 사본 ${c.tmpRoundCopies}`);
  const groups = ['F', 'B', 'T'];
  const total = p.delete.reduce((a, d) => a + d.bytes, 0);
  say(`## 지울 것 ${p.delete.length} (${groups.map((g) => `${g} ${p.delete.filter((d) => d.group === g).length}`).join(' · ')}) · ${MB(total)} (${total} B)`);
  for (const d of p.delete) say(`  - [${d.group}] ${d.target} (${d.files.length} 파일 · ${MB(d.bytes)})`);
  say(`## 남김(keep) ${p.keep.length}`);
  for (const k of p.keep) say(`  · [${k.group}] ${k.target} — ${k.why}`);
  say(`## 멈춤 검사: keep 섞임 ${p.leak.length}`);
  for (const l of p.leak) say(`  ⛔ ${l}`);
  say('## 못 보는 것');
  for (const l of LIMITS) say(`  · ${l}`);
  return lines.join('\n');
}

async function sha256(abs) {
  return new Promise((res, rej) => {
    const h = createHash('sha256');
    createReadStream(abs).on('data', (d) => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej);
  });
}

// ── APPLY ── (이 구간 밖에는 쓰기 API 가 없다 — 시험 W6 이 잰다)
/* 실행기 — `applyOps()` 순서를 그대로 디스크에 옮긴다(순서 · 내용 판단 0). ⚠️이 고리는 시험이 안 돈다(LIMITS). */
export async function apply(p, { root = REPO, ws = '_workspace', round, when = new Date().toISOString() }) {
  const why = applyGuard(p, round);
  if (why) throw new Error(why);
  const ops = applyOps(p, { root, ws, round, when });
  let done = 0;
  let rms = 0;
  for (const o of ops) {
    if (o.op === 'manifest-head' || o.op === 'tomb-head') { if (!existsSync(o.file)) writeFileSync(o.file, o.text); continue; }
    if (o.op === 'manifest') { appendFileSync(o.file, renderManifestRow(o.row.path, o.row.bytes, o.row.group, o.needSha ? await sha256(o.shaOf) : '')); continue; }
    if (o.op === 'tomb') { appendFileSync(o.file, renderTombRow({ ...o.row, sha256: await sha256(o.shaOf) })); continue; }
    if (o.op === 'rm') {
      rms += 1;
      rmSync(o.abs, { recursive: true, force: true });
      if (existsSync(o.abs)) { process.exitCode = 3; continue; }
      done += 1;
    }
  }
  return { done, of: rms, manifest: join(root, ws, `_DELETED-${round}.tsv`) };
}
// ── /APPLY ──

function argValue(argv, name) {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

if (isMain(import.meta.url)) {
  const argv = process.argv.slice(2);
  const root = argValue(argv, '--root') || REPO;
  const tmpRoot = argv.includes('--no-tmp') ? null
    : argValue(argv, '--tmp-root') || (process.platform === 'win32' && existsSync('C:\\tmp') ? 'C:\\tmp' : null);
  const doApply = argv.includes('--apply');
  const p = plan({ root, tmpRoot });
  console.log(report(p, { apply: doApply, root, tmpRoot }));
  const go = decide(p, doApply);
  if (go.exit) { console.log('⛔ 멈춤 — keep 이 지울 것에 섞였다. 지우지 않는다'); process.exit(go.exit); }
  if (go.apply) {
    const r = await apply(p, { root, round: argValue(argv, '--round') });
    console.log(`지움: ${r.done}/${r.of} · 매니페스트 ${toPosix(r.manifest)}`);
  }
}
