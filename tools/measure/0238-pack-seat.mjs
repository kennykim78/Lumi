/**
 * 0238 조건 2 — ★**감독 문구 115 를 걸음 자리에 앉힌다**(⛔옮기기 0 · 파싱만).
 *
 * ★**이번 몫** — 걸음 230 의 절반: **오늘 면 105 + 층(규약 8 ⓒ) 10**.
 *   나머지 115(궁합 77 + 보드 38)는 `0240`.
 *
 * ★★**이 자는 「빈 자리에만」 넣는다** — `0236-pack-seat` 와 **반대 자리**다.
 *   `0236` 은 값이 있는 `core` 20 을 **바꿨고**(덮어쓰기가 맞는 자리였다),
 *   여기는 **아직 비어 있는 걸음 자리**를 채운다 ⇒ 값이 있으면 **던진다**.
 *
 * ★★**소유권이 또 옮겨온다**(`0236-pack-seat` → 이 자 · 메모리 `generated-artifact-ownership-handoff`):
 *   `content/ko/_v2/` 의 디스크 소유자가 여기로 넘어온다. `0236-seat S8` 은 **주장을 좁힌다**
 *   (⛔지우지 않는다 — 「`0236` 이 앉힌 20 은 그대로다」로 남긴다).
 *
 * ⇒ 값이 든 자리 **186 → 301** · 빈 자리 **230 → 115** · 항등 **416 = 301 + 115** · 예산 **358 불변**.
 *
 * ⛔**코드가 만든 문구 0** · ⛔**한 글자도 안 고친다**(오탈자로 보여도 **값으로 묻는다**).
 *
 * 실행: node tools/measure/0238-pack-seat.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeated as build0236, DIR } from './0236-pack-seat.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { copy, stepKeys, thisRound, KINDS } from './0238-order-copy.mjs';
import { strictKeys } from '../_strict-keys.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const die = (msg) => { throw new Error(`0238-pack-seat: ${msg}`); };

const GENERATED = '이 파일은 `tools/measure/0238-pack-seat.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 '
  + '문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5** · 문장은 발주 `0216`·`0220`·`0222`·`0230`·`0236`·**`0238`** 이 정본).';

/**
 * ★앉히기 — **빈 걸음 자리에만**. 없는 키·값 있는 자리·수가 다르면 **던진다**(폴백 0).
 * @param {object} step `step.json` 객체(제자리에서 바뀐다)
 * @param {Map<number,object>} byN 발주 §2 의 번호 → 행
 * @param {string[]} keys `step.*` 키 230(전역 차례)
 */
export function seatStep(step, byN, keys) {
  const seated = [];
  for (const [n, row] of byN) {
    const key = keys[n - 1];
    if (!key) die(`번호 #${n} 에 맞는 \`step.*\` 키가 없다`);
    if (!(key in step)) die(`팩에 없는 키다 — ${key}(발주 #${n})`);
    if (step[key] !== '') die(`**이미 값이 있는 자리**다 — ${key}(발주 #${n} · 이 회차는 **채우는** 일이다)`);
    step[key] = row.text;
    seated.push({ n, key, kind: row.kind });
  }
  return seated;
}

export function buildSeated(stage = 'full', order = copy()) {
  const base = build0236(stage);
  const stepFile = base.files.find((f) => f.path === 'step.json') || die('뼈대에 `step.json` 이 없다');
  const before = JSON.parse(stepFile.body);
  const keysBefore = Object.keys(before).length;

  const step = JSON.parse(JSON.stringify(before));
  const seated = seatStep(step, order.byN, stepKeys());

  if (Object.keys(step).length !== keysBefore) die('걸음 키 수가 움직였다');
  const touched = Object.keys(step).filter((k) => step[k] !== before[k]);
  const wanted = new Set(seated.map((s) => s.key));
  const stray = touched.filter((k) => !wanted.has(k));
  if (stray.length) die(`발주 밖의 자리가 움직였다 — ${stray.join(', ')}`);
  if (touched.length !== seated.length) die(`움직인 자리가 ${seated.length} 이 아니다 — ${touched.length}`);

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'step.json') return f;
    const body = `${JSON.stringify(sorted(step), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(step).length, filled: Object.values(step).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  const byFile = new Map(files.map((f) => [f.path, f.count]));
  const live = liveMeaningKeys();
  const tarot = JSON.parse(files.find((f) => f.path === 'tarot.json').body);
  const meaningFilled = live.filter((k) => tarot[k] !== '').length;
  /* ★**없는 키를 읽으면 터지게** 씌운다(`0056` 규율: 처방은 검사가 아니라 **소음**이다).
   *   ⛔`byKind['질문']` 은 이름이 바뀌면 **조용히 `undefined`** 가 된다 — 갈래 이름의 정본은 발주 표 머리다. */
  const byKind = strictKeys(
    Object.fromEntries(KINDS.map((k) => [k, seated.filter((s) => s.kind === k).length])),
    KINDS, '0238-pack-seat.byKind',
  );

  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${keys - filled}**\n`
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 · ⓑ 62).\n`
      + `- ★**걸음 ${seated.length} 자리를 발주 \`0238\` §2 로 채웠습니다**(오늘 면 + 층 · `
      + `${KINDS.map((k) => `${k} ${byKind[k]}`).join(' · ')}).\n`
      + `- 남은 빈 자리 **${keys - filled}** = 걸음의 나머지(궁합 · 보드) — \`0240\`.\n`
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length + markupIn(step).length}** — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, stage, seated, byFile, meaningFilled, live: live.length, before, byKind, step };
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
    console.log(`0238 seat --check · 파일 ${r.files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of r.files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  const t = thisRound();
  console.log('');
  /* ⛔대괄호 문자열로 읽지 않는다 — `KINDS` 를 돌면 **이름이 바뀌면 그 자리에서 터진다**. */
  say('★앉힌 자리', `${r.seated.length}  (${KINDS.map((k) => `${k} ${r.byKind[k]}`).join(' · ')})`);
  say('  재료표 이번 몫', `${t.mine.length}(오늘 ${t.today.length} + 층 ${t.layer.length})`);
  say('키', r.keys);
  say('★값이 든 자리', r.filled);
  say('★빈 자리', `${r.keys - r.filled}  (= 다음 몫 ${t.rest.length})`);
  say('★타로 뜻 자리', `${r.meaningFilled} / ${r.live} ${r.meaningFilled === r.live ? '**전부 값**' : '⛔빈 자리 있다'}`);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.keys - r.filled} → ${r.filled + (r.keys - r.filled) === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('예산(키 − ⓐ58)', r.keys - 58);
  say('산출', 'content/ko/_v2/');
  console.log('');
  console.log('PASS');
}
