/**
 * 0216 — **뼈대 재생성 + 값 채우기**(08장 `display` 44 반영 · 타로 자리 **220**).
 *
 * ★자리(키)와 예산(써야 하는 것)은 **다른 분모**다 — 발주 §4 가 그렇게 적었고 이 자가 둘 다 낸다:
 *   · **키 451** = 걸음 198 + 리포트 33 + 타로 **220**(뜻 176 + 표시 44) — ⓐ 자리도 **키는 있다**
 *   · **예산 393** = 451 − ⓐ **58**(타로 core ⓐ 36 + `display.name` 22)
 *
 * ── 두 걸음(발주 조건 1 · 조건 3) ─────────────────────────────────────
 *   `--stage=copy` — **§2 문구만**(2-a 8 · 2-b 22 · 2-d 33 = **63**). 조건 1.
 *   `--stage=full` — 위 + **이식**(타로 core ⓐ 36 ← 옛 팩 · `display.name` 22 ← 옛 `ritual.orthodox`). 조건 3.
 *   ⛔`--stage=copy` 로 만든 뒤 `full` 로 다시 만들면 **63 자리는 바이트가 안 바뀐다**(두 번 쓰지 않는다).
 *
 * ⛔문구는 **전부 발주 §2 에서 파싱해 온다**(`0216-order-copy.mjs`) — 코드가 문장을 만들지 않는다.
 * ⛔옛 `content/` 는 **읽기만** 한다.
 *
 * ⚠️안 보는 것: 문장 품질 · vi · `contract`(이 디렉터리를 아직 안 본다 · 13장 §6-1).
 *
 * 실행: node tools/measure/0216-pack-skeleton.mjs [--stage=copy|full] [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MEANING_AXES } from '../../engine/tarot2/ontology.js';
import { rowsOf } from './0214-copy-budget.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
import { orderCopy } from './0216-order-copy.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const DIR = join(ROOT, 'content', 'ko', '_v2');
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

const GENERATED = '이 파일은 `tools/measure/0216-pack-skeleton.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 문장을 고치지 마세요(키는 09장 §2·§2-d 와 08장 §1 · 문장은 발주 `0216` §2 가 정본).';

/** ⓒ 여덟의 키(= `tarot.<id>.<up|rev>.core`). */
const cKeys = new Set(CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`));
const slug = (names) => names.map((n) => n.replace(/[{}]/g, '')).join('-');

export function buildSkeleton(stage = 'full') {
  const copy = orderCopy();
  if (copy.unmatched.length) throw new Error(`0216-pack-skeleton: 번호를 못 이었다 — ${copy.unmatched.join(', ')}`);

  const step = {};
  /* ★★`0253` — 사슬은 **옛 장**으로 자리를 편다(`0253-chapter-pin`). 지금 장의 걸음 229 는 `0253-pack-seat` 가 편다. */
  for (const r of rowsOf(CHAPTER09_BEFORE_0253).step) {
    if (!r.n) continue;
    for (let i = 1; i <= r.n; i++) step[`step.${slug(r.slots)}.${i}`] = '';
  }

  /* 리포트 — 키 이름이 발주 §2-d 에서 온다(갈래 이름 또는 자리 번호). */
  const report = {};
  for (const [k, v] of copy.report) report[k] = v;

  /* 타로 220 — 뜻 176(core 44 + 면 축 132) + 표시 44. */
  const tarot = {};
  const old = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'tarot.json'), 'utf8')).cards;
  const ritual = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'ritual.json'), 'utf8')).cards;
  const orthodox = new Map(ritual.map((c) => [c.id, c.orthodox]));
  for (const card of MAJORS) {
    for (const side of ['up', 'rev']) {
      for (const ax of MEANING_AXES) {
        const key = `tarot.${card.id}.${side}.${ax}`;
        if (ax !== 'core') { tarot[key] = ''; continue; }
        if (cKeys.has(key)) { tarot[key] = copy.tarot.get(key) ?? ''; continue; }   // ⓒ 8 — 수리본
        // ⓐ 36 — 옛 팩 그대로(이식은 `full` 에서만)
        tarot[key] = stage === 'full' ? old[card.id][side === 'up' ? 'upright' : 'reversed'] : '';
      }
    }
    tarot[`tarot.${card.id}.display.name`] = stage === 'full' ? (orthodox.get(card.id) ?? '') : '';
    tarot[`tarot.${card.id}.display.head`] = copy.heads.get(`tarot.${card.id}.display.head`)?.text ?? '';
  }

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = [['step', step], ['report', report], ['tarot', tarot]].map(([name, obj]) => ({
    path: `${name}.json`,
    body: `${JSON.stringify(sorted(obj), null, 2)}\n`,
    count: Object.keys(obj).length,
    filled: Object.values(obj).filter((v) => v !== '').length,
  }));
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${keys - filled}**\n`
      + '- ★**키 수와 예산은 다른 분모**입니다: 예산(써야 하는 것) = 키 − ⓐ(옮겨 오는 자리).\n'
      + '- 문장은 전부 발주 `0216` §2 에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n\n'
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage };
}

if (process.argv[1] && process.argv[1].endsWith('0216-pack-skeleton.mjs')) {
  const stage = arg('stage', 'full');
  const { files, keys, filled } = buildSkeleton(stage);
  const say = (k, v) => console.log(`${k.padEnd(24)} ${v}`);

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
  say('산출', 'content/ko/_v2/');
}
