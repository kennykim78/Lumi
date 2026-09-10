/**
 * 0222 조건 2-a — **뼈대 재생성**(마크다운 뗀 넷을 덮어쓴다 · 키 **488** · 예산 **430**).
 *
 * ★`0220-pack-skeleton` 위에 얹는다(그 자를 고치지 않는다) — 리포트 자리 **넷만** 덮어쓴다.
 *   걸음·타로는 바이트가 안 움직인다(테스트가 그것을 든다).
 *   ⚠️걸음 키는 **232** 다 — 09장 §2 개정이 `0214-copy-budget.declaredN` 을 통해 흘러 들어온다
 *   (그 자의 「칸 끝 `= **N**`」 규칙이 꼬리말에 깨져 있었고 `0222` 가 고쳤다).
 *
 * ⛔새 문장 0 — §2-a 의 넷은 **감독이 쓴 것**이고 이 자는 파싱만 한다.
 *
 * 실행: node tools/measure/0222-pack-skeleton.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { buildSkeleton as build0220, DIR } from './0220-pack-skeleton.mjs';
import { namesFromTrace } from './0220-pack-skeleton.mjs';
import { markdownFixes, markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const GENERATED = '이 파일은 `tools/measure/0222-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 문장을 고치지 마세요(키는 09장 §2·§2-d 와 08장 §1 · 문장은 발주 `0216`·`0220`·`0222` 가 정본).';

export function buildSkeleton(stage = 'full', names = namesFromTrace()) {
  const base = build0220(stage, names);
  const reportFile = base.files.find((f) => f.path === 'report.json');
  const report = JSON.parse(reportFile.body);

  /* ★고침 넷 — 키는 **지금 팩에서** 잇는다(자리 표시가 아니라 실제 접미). */
  const fixes = markdownFixes(undefined, report);
  for (const [k, v] of fixes) {
    if (!(k in report)) throw new Error(`0222-pack-skeleton: 덮어쓸 자리가 없다 — ${k}`);
    report[k] = v;
  }

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'report.json') return f;
    const body = `${JSON.stringify(sorted(report), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(report).length, filled: Object.values(report).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  const marks = markupIn(report);
  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${keys - filled}**\n`
      + '- ★**키 수와 예산은 다른 분모**입니다: 예산(써야 하는 것) = 키 − ⓐ(옮겨 오는 자리) = '
      + `${keys} − 58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- ★**팩 값에 마크다운 서식 ${marks.length}**(\`*\`·\`_\`·백틱·★·⛔) — 팩 값은 **화면에 그대로 나가는 문자열**입니다.\n`
      + `- \`{r_today}\` 여섯째 접미 **\`${names.todayNullBranch}\`** 는 트레이스가 준 이름입니다.\n`
      + `- \`{r_relation}\` 다섯 접미는 엔진 \`FAVOR_BANDS\` 순서입니다(${FAVOR_BANDS.map((b) => b.band).join(' · ')}).\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage, names, fixes };
}

if (isMain(import.meta.url)) {
  const stage = (process.argv.find((a) => a.startsWith('--stage=')) || '--stage=full').split('=')[1];
  const { files, keys, filled, fixes } = buildSkeleton(stage);
  const say = (k, v) => console.log(`${String(k).padEnd(26)} ${v}`);

  if (process.argv.includes('--check')) {
    const bad = [];
    for (const f of files) {
      const p = join(DIR, f.path);
      if (!existsSync(p)) bad.push(`없다: ${f.path}`);
      else if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const p of onDisk) if (!files.some((f) => f.path === p)) bad.push(`뼈대에 없는 파일: ${p}`);
    console.log(`skeleton --check(stage=${stage}) · 파일 ${files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of files) writeFileSync(join(DIR, f.path), f.body, 'utf8');
  const report = JSON.parse(files.find((f) => f.path === 'report.json').body);
  say('걸음', stage);
  say('키', keys);
  for (const f of files) if (f.count) say(`  ${f.path}`, `${f.count} (값 ${f.filled})`);
  say('★예산(키 − ⓐ58)', keys - 58);
  say('★값이 든 자리', filled);
  say('덮어쓴 자리', `${fixes.size} — ${[...fixes.keys()].join(' · ')}`);
  say('★팩 값에 서식 남음', markupIn(report).length);
  say('산출', 'content/ko/_v2/');
}
