/**
 * 0226 조건 2-a — **뼈대 재생성**: 타로 뜻 키를 **모양 176 → 자리 106** 으로 줄인다.
 *
 * ★**왜** — `0225` 가 ⓑ 132 중 **70** 이 원리적으로 안 열린다는 것을 연역으로 냈고,
 *   감독이 **ⓐ 채택**(죽은 70 은 **키 공간에서 뺀다**)을 판정했다(08장 §1·§5 개정 · `0226 §1-③`).
 *   ⇒ 「자리는 있는데 아무도 안 읽는 문장」을 **70 개 만들지 않는다**.
 *
 * ★**자리는 연역으로 정한다**(표본 0) — `themeFor(card, face)` 를 면 전부에 돌려 그 카드가 **낼 수 있는 축**을 모은다.
 *   ⛔`0224-tarot-branches` 의 전수 뽑기를 다시 돌리지 않는다(정·역은 `0225` 가 **둘 다 난다**를 이미 실증했다).
 *
 * ⇒ 키 **486 → 416** · 예산 **428 → 358** · 타로 팩 키 = 뜻 **106** + 표시 **44** = **150**.
 * ★항등: `416 = 값 124 + 빈 292` · `값 124 = 리포트 36 + core 44 + display 44` · `빈 292 = 걸음 230 + ⓑ 62`.
 *
 * ⛔문장 0 · 값 바꾸기 0 · 더하기 0(**빼기만** 한다).
 *
 * 실행: node tools/measure/0226-pack-skeleton.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { MAJORS, MAJOR_IDS, MEANING_AXES, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { buildSkeleton as build0222, DIR } from './0222-pack-skeleton.mjs';
import { namesFromTrace } from './0220-pack-skeleton.mjs';
import { axesOf, FACES } from './0224-tarot-branches.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const GENERATED = '이 파일은 `tools/measure/0226-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5**(자리 106) · 문장은 발주 `0216`·`0220`·`0222` 가 정본).';

/** ★**살아 있는 뜻 키** — 카드가 **낼 수 있는 축** × 정·역. 08장 §5 의 순서 규칙이 그대로 적용된다. */
export function liveMeaningKeys() {
  const out = [];
  for (const c of MAJORS) {
    const axes = [...axesOf(c).keys()];
    for (const o of ORIENTATIONS) for (const ax of MEANING_AXES) {
      if (axes.includes(ax)) out.push(`tarot.${c.id}.${o}.${ax}`);
    }
  }
  return out;
}

/** 모양 176 중 **죽은 것** — 키 공간에서 뺀다. */
export function deadMeaningKeys() {
  const live = new Set(liveMeaningKeys());
  const all = [];
  for (const id of MAJOR_IDS) for (const o of ORIENTATIONS) for (const ax of MEANING_AXES) all.push(`tarot.${id}.${o}.${ax}`);
  return all.filter((k) => !live.has(k));
}

export function buildSkeleton(stage = 'full', names = namesFromTrace()) {
  const base = build0222(stage, names);
  const tarotFile = base.files.find((f) => f.path === 'tarot.json');
  const tarot = JSON.parse(tarotFile.body);

  const dead = deadMeaningKeys();
  for (const k of dead) {
    if (!(k in tarot)) throw new Error(`0226-pack-skeleton: 뺄 자리가 없다 — ${k}`);
    if (tarot[k] !== '') throw new Error(`0226-pack-skeleton: **값이 든 자리를 빼려 한다** — ${k}(죽은 키에 문장이 있다)`);
    delete tarot[k];
  }

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'tarot.json') return f;
    const body = `${JSON.stringify(sorted(tarot), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(tarot).length, filled: Object.values(tarot).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  /** ⛔**조용히 읽지 않는다** — 파일 이름이 바뀌면 `undefined` 가 항등에 흘러든다. `Map` + 던지기. */
  const byFile = new Map(files.map((f) => [f.path, f.count]));
  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${keys - filled}**\n`
      + `- ★**타로 뜻 키는 모양 176 이 아니라 자리 ${liveMeaningKeys().length}** 입니다(08장 §5 · 죽은 ${dead.length} 은 **키 공간에서 뺐다**).\n`
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length + 0}**(타로) — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage, names, dead, byFile };
}

if (isMain(import.meta.url)) {
  const stage = (process.argv.find((a) => a.startsWith('--stage=')) || '--stage=full').split('=')[1];
  const { files, keys, filled, dead, byFile } = buildSkeleton(stage);
  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);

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

  const live = liveMeaningKeys().length;
  say('걸음', stage);
  say('키', keys);
  for (const f of files) if (f.count) say(`  ${f.path}`, f.count);
  say('★뺀 자리(죽은 뜻 키)', dead.length);
  say('★타로 뜻 자리', `${live} (모양 176 − 죽음 ${dead.length})`);
  say('★예산(키 − ⓐ58)', keys - 58);
  console.log('');
  /* ★항등을 자가 든다(발주 2-b) — 안 닫히면 그 자체가 결함이다. */
  const need = (name) => {
    if (!byFile.has(name)) throw new Error(`0226-pack-skeleton: 뼈대에 \`${name}\` 이 없다 — 항등을 셀 수 없다`);
    return byFile.get(name);
  };
  const report = need('report.json');
  const step = need('step.json');
  const tarotKeys = need('tarot.json');
  const core = MAJOR_IDS.length * ORIENTATIONS.length;             // 44
  const display = MAJOR_IDS.length * 2;                            // 44
  const b = live - core;                                           // ⓑ 62
  const value = report + core + display;
  const empty = step + b;
  say('★항등 ① 키', `${keys} = 값 ${value} + 빈 ${empty} → ${value + empty === keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('★항등 ② 값', `${value} = 리포트 ${report} + core ${core} + display ${display}`);
  say('★항등 ③ 빈', `${empty} = 걸음 ${step} + 타로 ⓑ ${b}`);
  say('★항등 ④ 타로', `${tarotKeys} = 뜻 ${live} + 표시 ${display} → ${live + display === tarotKeys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('값이 든 자리', filled);
  say('산출', 'content/ko/_v2/');
}
