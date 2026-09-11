/**
 * 0230 조건 1 — ★**감독 문구 62 를 앉힌다**. 타로 뜻 자리 **106 이 전부 찬다**.
 *
 * ★**왜** — `0226` 이 자리를 106 으로 세웠고(모양 176 − 죽음 70), `core` 44 는 `0216` 이 채웠다.
 *   남은 **ⓑ 62** 를 감독이 `0230 §2` 에 **써서 보냈다** ⇒ 이 자는 그것을 **파싱해 앉히기만** 한다.
 *
 * ⛔**코드가 만든 문구 0** — 62 는 전부 발주 §2 에서 온다(`0230-order-copy` 가 판다).
 * ⛔**한 글자도 안 고친다** — 오탈자로 보여도 **값으로 묻는다**(발주 1-d).
 * ⛔**빼기 0 · 다른 값 바꾸기 0** — 이 회차는 **ⓑ 62 자리에만** 값을 넣는다.
 *
 * ⇒ 값이 든 자리 **124 → 186** · 빈 자리 **292 → 230**(걸음만) · 항등 **416 = 186 + 230**.
 *
 * 실행: node tools/measure/0230-pack-skeleton.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { MAJOR_IDS, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { buildSkeleton as build0226, DIR, liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { copy } from './0230-order-copy.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const GENERATED = '이 파일은 `tools/measure/0230-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5**(자리 106) · 문장은 발주 `0216`·`0220`·`0222`·**`0230`** 이 정본).';

export function buildSkeleton(stage = 'full', order = copy()) {
  const base = build0226(stage);
  const tarotFile = base.files.find((f) => f.path === 'tarot.json');
  const tarot = JSON.parse(tarotFile.body);

  /* ★앉히기 — ⛔**빈 자리에만** 넣는다. 이미 값이 있으면 **던진다**(덮어쓰기 0). */
  let seated = 0;
  for (const [key, text] of order.byKey) {
    if (!(key in tarot)) throw new Error(`0230-pack-skeleton: 뼈대에 없는 키다 — ${key}(발주 §2)`);
    if (tarot[key] !== '') throw new Error(`0230-pack-skeleton: **이미 값이 있는 자리에 덮어쓰려 한다** — ${key}`);
    tarot[key] = text;
    seated += 1;
  }

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'tarot.json') return f;
    const body = `${JSON.stringify(sorted(tarot), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(tarot).length, filled: Object.values(tarot).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  const byFile = new Map(files.map((f) => [f.path, f.count]));
  const live = liveMeaningKeys();
  const meaningFilled = live.filter((k) => tarot[k] !== '').length;
  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${keys - filled}**\n`
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 는 \`0216\` · ⓑ ${seated} 는 **발주 \`0230\` §2**).\n`
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length}**(타로) — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage, seated, byFile, meaningFilled, live: live.length };
}

if (isMain(import.meta.url)) {
  const { files, keys, filled, seated, byFile, meaningFilled, live } = buildSkeleton();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  if (process.argv.includes('--check')) {
    const bad = [];
    for (const f of files) {
      const p = join(DIR, f.path);
      if (!existsSync(p)) bad.push(`없다: ${f.path}`);
      else if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const p of onDisk) if (!files.some((f) => f.path === p)) bad.push(`뼈대에 없는 파일: ${p}`);
    console.log(`skeleton --check · 파일 ${files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  const need = (n) => {
    if (!byFile.has(n)) throw new Error(`0230-pack-skeleton: 뼈대에 \`${n}\` 이 없다`);
    return byFile.get(n);
  };
  const core = MAJOR_IDS.length * ORIENTATIONS.length;
  const display = MAJOR_IDS.length * 2;
  say('키', keys);
  for (const f of files) if (f.count) say(`  ${f.path}`, f.count);
  say('★앉힌 자리(발주 §2)', seated);
  say('★값이 든 자리', filled);
  say('★빈 자리', keys - filled);
  say('  빈 자리가 걸음뿐인가', keys - filled === need('step.json') ? '**그렇다**' : '⛔아니다');
  console.log('');
  say('★타로 뜻 자리', `${meaningFilled} / ${live} ${meaningFilled === live ? '**전부 값**' : '⛔빈 자리 있다'}`);
  say('  그중 core', `${core}(0216)`);
  say('  그중 ⓑ', `${live - core}(0230)`);
  say('★항등 키', `${keys} = 값 ${filled} + 빈 ${keys - filled} → ${filled + (keys - filled) === keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('★항등 값', `${filled} = 리포트 ${need('report.json')} + 뜻 ${live} + 표시 ${display}`);
  say('예산(키 − ⓐ58)', keys - 58);
  say('산출', 'content/ko/_v2/');
}
