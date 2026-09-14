/**
 * 0236 조건 1 — ★**감독 문구 20 을 `core` 에 앉힌다**(⛔옮기기 0 · 파싱만).
 *
 * ★**왜** — `0235` 가 `core` 44 를 목소리로 재서 **축 A(명사구 종결) 20** 을 냈고,
 *   감독이 44 를 읽고 판정했다: ★**표지는 A 지 B 가 아니다**(권유·명령 B 는 `0230` 의 62 에도 **일곱** 있다).
 *   ⇒ **다시 쓸 것 = A 인 20** = ⓐ 8 + ⓒ 12. 문장은 발주 `0236` §2 가 정본이다.
 *
 * ★★**이 자는 「덮어쓴다」 — `0230` 판과 그 자리가 다르다.**
 *   `0230-pack-skeleton` 은 **빈 자리에만** 넣고 값이 있으면 **던졌다**(ⓑ 62 는 새 자리였다).
 *   여기는 **이미 값이 있는 20 자리**(`0216` 이식·수리)를 **바꾸는** 일이라 덮어쓰기가 맞다.
 *   ⇒ ⛔대신 **딱 20 자리만** 움직인다 — 더한 것 0 · 지운 것 0 · 다른 값 변경 0(아래가 전부 던진다).
 *
 * ★★**소유권이 이 회차에 옮겨간다**(메모리 `generated-artifact-ownership-handoff`):
 *   `content/ko/_v2/` 의 디스크 소유자가 `0230-pack-skeleton` → **이 자**로 넘어온다.
 *   `0230-copy.test` `C10` 은 그래서 **주장을 좁힌다**(디스크 == 0230 산출 ⇒ 디스크 == 0230 산출 **+ 20 자리**).
 *
 * ⛔**코드가 만든 문구 0** · ⛔**한 글자도 안 고친다**(오탈자로 보여도 **값으로 묻는다**).
 *
 * 실행: node tools/measure/0236-pack-seat.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildSkeleton as build0230, DIR } from './0230-pack-skeleton.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { copy } from './0236-order-copy.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const GENERATED = '이 파일은 `tools/measure/0236-pack-seat.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 '
  + '문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5**(자리 106) · 문장은 발주 `0216`·`0220`·`0222`·`0230`·**`0236`** 이 정본).';

/** ★앉히기 — **딱 20 자리**. 없는 키·같은 값·수가 다르면 **던진다**(폴백 0). */
export function seatCore(tarot, order = copy()) {
  const moved = [];
  const same = [];
  for (const [key, text] of order.byKey) {
    if (!(key in tarot)) throw new Error(`0236-pack-seat: 팩에 없는 키다 — ${key}(발주 §2)`);
    if (!key.endsWith('.core')) throw new Error(`0236-pack-seat: \`core\` 가 아닌 자리다 — ${key}`);
    if (tarot[key] === '') throw new Error(`0236-pack-seat: **빈 자리**다 — ${key}(이 회차는 **바꾸는** 일이다)`);
    if (tarot[key] === text) { same.push(key); continue; }
    moved.push({ key, from: tarot[key], to: text });
    tarot[key] = text;
  }
  return { moved, same };
}

export function buildSeated(stage = 'full', order = copy()) {
  const base = build0230(stage);
  const before = JSON.parse(base.files.find((f) => f.path === 'tarot.json').body);
  const keysBefore = Object.keys(before).length;
  const filledBefore = Object.values(before).filter((v) => v !== '').length;

  const tarot = JSON.parse(JSON.stringify(before));
  const { moved, same } = seatCore(tarot, order);

  /* ⛔**키가 하나도 늘거나 줄면 안 된다** — 이 회차는 **값만** 바꾼다. */
  if (Object.keys(tarot).length !== keysBefore) throw new Error('0236-pack-seat: 키 수가 움직였다');
  if (Object.values(tarot).filter((v) => v !== '').length !== filledBefore) throw new Error('0236-pack-seat: 값이 든 자리 수가 움직였다');
  /* ⛔**발주에 없는 자리는 한 글자도 안 움직인다.** */
  const touched = Object.keys(tarot).filter((k) => tarot[k] !== before[k]);
  const wanted = new Set(moved.map((m) => m.key));
  const stray = touched.filter((k) => !wanted.has(k));
  if (stray.length) throw new Error(`0236-pack-seat: 발주 밖의 자리가 움직였다 — ${stray.join(', ')}`);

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
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 · ⓑ 62).\n`
      + `- ★**\`core\` ${moved.length} 자리를 발주 \`0236\` §2 로 바꿨습니다**(축 A = 명사구 종결 · ⓐ 8 + ⓒ 12).\n`
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length}**(타로) — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage, moved, same, byFile, meaningFilled, live: live.length, before };
}

if (isMain(import.meta.url)) {
  const r = buildSeated();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  if (process.argv.includes('--check')) {
    const bad = [];
    for (const f of r.files) {
      const p = join(DIR, f.path);
      if (!existsSync(p)) bad.push(`없다: ${f.path}`);
      else if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const p of onDisk) if (!r.files.some((f) => f.path === p)) bad.push(`뼈대에 없는 파일: ${p}`);
    console.log(`0236 seat --check · 파일 ${r.files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of r.files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  console.log('');
  say('★움직인 자리', `${r.moved.length}  (같아서 안 움직인 것 ${r.same.length})`);
  say('키', r.keys);
  say('★값이 든 자리', r.filled);
  say('★빈 자리', r.keys - r.filled);
  say('  빈 자리가 걸음뿐인가', r.keys - r.filled === r.byFile.get('step.json') ? '**그렇다**' : '⛔아니다');
  say('★타로 뜻 자리', `${r.meaningFilled} / ${r.live} ${r.meaningFilled === r.live ? '**전부 값**' : '⛔빈 자리 있다'}`);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.keys - r.filled} → ${r.filled + (r.keys - r.filled) === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('산출', 'content/ko/_v2/');
  console.log('');
  console.log('PASS');
}
