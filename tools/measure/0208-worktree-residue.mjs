/**
 * 0208 조건 0 — **워크트리 잔여 목록**(지우기 **전에** 센다).
 *
 * ★세는 것 셋을 **따로** 센다 — 하나만 보면 딴 쪽이 안 보인다(관측 대상 명시):
 *   ① `git worktree list` 가 아는 것(등록됨)
 *   ② `.git/worktrees/` 디렉터리(메타 — 등록이 죽어도 남는다)
 *   ③ `C:/tmp/lumi-*` 실제 폴더(디스크 — 메타가 죽어도 남는다)
 *   ⇒ 세 목록의 **차집합**이 잔여다. 발주가 적은 넷(`wt-0192-pre`·`wt-pre0194b`·`wt-pre0200`·
 *      `wt-pre0202`)보다 **많을 수 있다** — 그 수를 그대로 낸다.
 *
 * ★안 보는 것: 폴더가 **왜** 남았는지(잠금 프로세스)는 여기서 안 본다 —
 *   지우다 실패했을 때만 그 자리에서 값으로 낸다.
 *
 * 실행: node tools/measure/0208-worktree-residue.mjs [--tmp=/c/tmp]
 */
import { readdirSync, existsSync, statSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TMP = (process.argv.find((a) => a.startsWith('--tmp=')) || '--tmp=C:/tmp').split('=')[1];

const sh = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });

/** ① 등록된 워크트리 — 뿌리 저장소 자신은 뺀다. */
const registered = sh(['worktree', 'list', '--porcelain'])
  .split('\n\n')
  .map((b) => (b.match(/^worktree (.+)$/m) || [])[1])
  .filter(Boolean)
  .map((p) => p.replace(/\\/g, '/'))
  .filter((p) => path.resolve(p) !== path.resolve(ROOT));

/** ② `.git/worktrees/` 메타 디렉터리. */
const metaDir = path.join(ROOT, '.git', 'worktrees');
const metas = existsSync(metaDir) ? readdirSync(metaDir).sort() : [];

/** 메타가 가리키는 실제 경로(`gitdir` 파일 안) — 등록 이름과 폴더를 잇는 유일한 끈이다. */
const metaTarget = (name) => {
  const f = path.join(metaDir, name, 'gitdir');
  if (!existsSync(f)) return null;
  return readFileSync(f, 'utf8').trim().replace(/\\/g, '/').replace(/\/\.git$/, '');
};

/** ③ 디스크의 `lumi-*` 폴더. */
const disk = existsSync(TMP)
  ? readdirSync(TMP).filter((f) => f.startsWith('lumi-'))
    .map((f) => `${TMP.replace(/\\/g, '/')}/${f}`)
    .filter((p) => statSync(p).isDirectory())
  : [];

const regSet = new Set(registered.map((p) => path.resolve(p)));
const say = (k, v) => console.log(`${k.padEnd(24)} ${v}`);

say('① 등록된 워크트리', registered.length);
for (const p of registered) console.log(`   ${p}`);
say('② 메타 디렉터리', metas.length);
const orphanMeta = [];
for (const m of metas) {
  const t = metaTarget(m);
  const alive = t && regSet.has(path.resolve(t));
  if (!alive) orphanMeta.push(m);
  console.log(`   ${m.padEnd(22)} → ${t || '(gitdir 없음)'}  ${alive ? '등록됨' : '★고아'}`);
}
say('③ 디스크 lumi-* 폴더', disk.length);
const orphanDir = [];
for (const p of disk) {
  const alive = regSet.has(path.resolve(p));
  if (!alive) orphanDir.push(p);
  console.log(`   ${p.padEnd(34)} ${alive ? '등록됨' : '★고아'}`);
}

console.log('');
say('★고아 메타', `${orphanMeta.length}  ${orphanMeta.join(' · ') || '-'}`);
say('★고아 폴더', `${orphanDir.length}  ${orphanDir.join(' · ') || '-'}`);
say('목록 일치', metas.length === registered.length && orphanMeta.length === 0 ? 'YES' : 'NO');
process.exit(orphanMeta.length === 0 && orphanDir.length === 0 ? 0 : 1);
