/**
 * 0220 조건 2 — **뼈대 재생성**(새 문장 8 을 앉힌다 · 키 **451 → 454** · 예산 **393 → 396**).
 *
 * ★`0216-pack-skeleton` 을 **고치지 않고 얹는다** — 그 자가 만든 세 파일을 받아
 *   리포트 자리에만 `0220 §2` 의 델타를 적용한다(덮기 2 · 신설 1 · 교체 5 = 지운 3 + 넣은 5).
 *   ⇒ 걸음 198 · 타로 220 은 **바이트가 안 움직인다**(테스트가 그것을 든다).
 *
 * ★★**갈래 이름의 출처**(⛔자가 짓지 않는다):
 *   · `{r_today}` 여섯째 — **트레이스**가 준다. `today.favor === null` 인 판의 `judgment.strength.band`.
 *     그런 판이 표본에 없으면 **던진다**(추측으로 채우면 조용한 오답이 된다).
 *   · `{r_relation}` 다섯 — **엔진** `FAVOR_BANDS` 배열 순서(`0220-order-copy`).
 *     그리고 그 다섯이 트레이스에서 **실제로 관측되는지** 확인한다 — 안 되면 던진다.
 *
 * ⚠️안 보는 것: 문장 품질 · vi · `contract`(이 디렉터리를 아직 안 본다 · 13장 §6-1).
 *
 * 실행: node tools/measure/0220-pack-skeleton.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { buildSkeleton as build0216, DIR } from './0216-pack-skeleton.mjs';
import { orderCopy0220, branchNameForTodayNull } from './0220-order-copy.mjs';
import { corpus } from './0218-report-golden.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const GENERATED = '이 파일은 `tools/measure/0220-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 문장을 고치지 마세요(키는 09장 §2·§2-d 와 08장 §1 · 문장은 발주 `0216` §2 와 `0220` §2 가 정본).';

/** 표본에서 **이름 둘**을 얻는다 — 여섯째 갈래 이름과 관계 밴드 다섯. ⛔못 얻으면 던진다. */
export function namesFromTrace(n = 400) {
  const rows = corpus(n);
  const traces = rows.map((r) => r.trace);
  const todayNullBranch = branchNameForTodayNull(traces);
  const bands = new Set();
  for (const t of traces) {
    if (!t.relation) continue;
    for (const x of [t.relation.directional.aToB, t.relation.directional.bToA, t.relation.current.a, t.relation.current.b]) {
      if (x) bands.add(x.band);
    }
  }
  const engine = FAVOR_BANDS.map((b) => b.band);
  const missing = engine.filter((b) => !bands.has(b));
  if (missing.length) {
    throw new Error(`0220-pack-skeleton: 관계 밴드가 표본에서 안 나왔다 — ${missing.join(',')}(문장을 앉힐 근거가 없다)`);
  }
  return { todayNullBranch, relationBands: [...bands] };
}

/**
 * 새 팩 = `0216` 뼈대 + `0220` 델타.
 * @param {string} stage `0216` 의 걸음(`copy`|`full`) — 타로 이식 여부. 리포트 델타는 걸음과 무관하다.
 */
export function buildSkeleton(stage = 'full', names = namesFromTrace()) {
  const base = build0216(stage);
  const c = orderCopy0220();

  const reportFile = base.files.find((f) => f.path === 'report.json');
  const report = JSON.parse(reportFile.body);

  /* ① 덮기 둘 — 키는 그대로, 문장만 `0220` 것으로. */
  for (const [k, v] of c.judgment) {
    if (!(k in report)) throw new Error(`0220-pack-skeleton: 덮어쓸 자리가 없다 — ${k}`);
    report[k] = v;
  }
  /* ② 신설 하나 — 접미는 **트레이스가 준 이름**. */
  const sixth = `report.r_today.${names.todayNullBranch}`;
  if (sixth in report) throw new Error(`0220-pack-skeleton: 여섯째 자리가 이미 있다 — ${sixth}`);
  report[sixth] = c.todayNull;
  /* ③ 교체 다섯 — 자리 번호 셋을 **지우고** 밴드 id 다섯을 넣는다. */
  for (const k of c.superseded.removed) {
    if (!(k in report)) throw new Error(`0220-pack-skeleton: 지울 자리가 없다 — ${k}`);
    delete report[k];
  }
  for (const [k, v] of c.relation) {
    if (k in report) throw new Error(`0220-pack-skeleton: 넣을 자리가 이미 있다 — ${k}`);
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
  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${keys - filled}**\n`
      + '- ★**키 수와 예산은 다른 분모**입니다: 예산(써야 하는 것) = 키 − ⓐ(옮겨 오는 자리).\n'
      + '- 문장은 전부 발주 `0216` §2 · `0220` §2 에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- \`{r_today}\` 여섯째 접미 **\`${names.todayNullBranch}\`** 는 **트레이스**가 준 이름입니다`
      + '(`today.favor === null` 인 판의 `judgment.strength.band`) — 자가 지은 이름이 아닙니다.\n'
      + `- \`{r_relation}\` 다섯 접미는 엔진 \`FAVOR_BANDS\` 배열 순서입니다(${FAVOR_BANDS.map((b) => b.band).join(' · ')}).\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage, names };
}

if (isMain(import.meta.url)) {
  const stage = (process.argv.find((a) => a.startsWith('--stage=')) || '--stage=full').split('=')[1];
  const { files, keys, filled, names } = buildSkeleton(stage);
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
  say('걸음', stage);
  say('키', keys);
  for (const f of files) if (f.count) say(`  ${f.path}`, `${f.count} (값 ${f.filled})`);
  say('★값이 든 자리', filled);
  say('★빈 자리', keys - filled);
  say('여섯째 접미(트레이스)', names.todayNullBranch);
  say('관계 접미(엔진)', FAVOR_BANDS.map((b) => b.band).join(' · '));
  say('산출', 'content/ko/_v2/');
}
