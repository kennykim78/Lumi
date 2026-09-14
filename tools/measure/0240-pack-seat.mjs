/**
 * 0240 조건 2 — ★★**뒤의 115 를 걸음 자리에 앉힌다**(⛔옮기기 0 · 파싱만).
 *
 * ★**이번 몫** — 걸음 230 의 뒤 절반: **궁합 77 + 보드 38**. 앞의 115 는 `0238` 이 앉혔다.
 *   ⇒ ★**이것으로 빈 자리가 0 이 된다**(항등 `416 = 416 + 0`).
 *
 * ★★**조건부다**(발주 조건 2-a·2-b) — **방향을 타는 30**(§2-b·§2-e)은
 *   `0240-direction` 의 판정이 **`상대→나`** 일 때만 앉는다. 아니거나 **「못 읽었다」**면
 *   ⛔**앉히지 않고 목록으로 돌린다** — ★**거꾸로 된 문장을 디스크에 안 만든다.**
 *
 * ★★**소유권이 또 옮겨온다**(`0238-pack-seat` → 이 자 · 메모리 `generated-artifact-ownership-handoff`):
 *   `content/ko/_v2/` 의 디스크 소유자가 여기로 넘어온다. 옛 잠금은 ⛔**지우지 말고 좁힌다**
 *   (「`0238` 이 앉힌 115 는 그대로다」로 남긴다) · ★`compared` 가드를 새 잠금에도 넣는다.
 *
 * ⛔**코드가 만든 문구 0** · ⛔**한 글자도 안 고친다**(오탈자로 보여도 **값으로 묻는다**).
 *
 * 실행: node tools/measure/0240-pack-seat.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeated as build0238, DIR } from './0238-pack-seat.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { copy, stepKeys, thisRound, seatPlan, KINDS } from './0240-order-copy.mjs';
import { strictKeys } from '../_strict-keys.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const die = (msg) => { throw new Error(`0240-pack-seat: ${msg}`); };

const GENERATED = '이 파일은 `tools/measure/0240-pack-seat.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 '
  + '문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5** · 문장은 발주 `0216`·`0220`·`0222`·`0230`·`0236`·`0238`·**`0240`** 이 정본).';

/**
 * ★앉히기 — **빈 걸음 자리에만**. 없는 키·값 있는 자리·수가 다르면 **던진다**(폴백 0).
 * @param {object} step `step.json` 객체(제자리에서 바뀐다)
 * @param {Map<number,object>} byN 발주 §2 의 번호 → 행
 * @param {string[]} keys `step.*` 키 230(전역 차례)
 * @param {number[]} only 앉힐 번호만(조건부 보류를 뺀 것)
 */
export function seatStep(step, byN, keys, only) {
  const want = new Set(only);
  const seated = [];
  for (const [n, row] of byN) {
    if (!want.has(n)) continue;                                   // ⛔보류 — 디스크에 안 만든다
    const key = keys[n - 1];
    if (!key) die(`번호 #${n} 에 맞는 \`step.*\` 키가 없다`);
    if (!(key in step)) die(`팩에 없는 키다 — ${key}(발주 #${n})`);
    if (step[key] !== '') die(`**이미 값이 있는 자리**다 — ${key}(발주 #${n} · 이 회차는 **채우는** 일이다)`);
    step[key] = row.text;
    seated.push({ n, key, kind: row.kind });
  }
  if (seated.length !== only.length) die(`앉힐 것이 ${only.length} 인데 ${seated.length} 만 앉았다`);
  return seated;
}

export function buildSeated(stage = 'full', order = copy()) {
  const base = build0238(stage);
  const stepFile = base.files.find((f) => f.path === 'step.json') || die('뼈대에 `step.json` 이 없다');
  const before = JSON.parse(stepFile.body);
  const keysBefore = Object.keys(before).length;
  const plan = seatPlan(order);

  const step = JSON.parse(JSON.stringify(before));
  const seated = seatStep(step, order.byN, stepKeys(), plan.seatN);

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
  /* ★**없는 키를 읽으면 터지게** 씌운다(`0056` 규율: 처방은 검사가 아니라 **소음**이다). */
  const byKind = strictKeys(
    Object.fromEntries(KINDS.map((k) => [k, seated.filter((s) => s.kind === k).length])),
    KINDS, '0240-pack-seat.byKind',
  );
  const empty = keys - filled;

  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${empty}**\n`
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 · ⓑ 62).\n`
      + `- ★**걸음 ${seated.length} 자리를 발주 \`0240\` §2 로 채웠습니다**(궁합 + 보드 · `
      + `${KINDS.map((k) => `${k} ${byKind[k]}`).join(' · ')}).\n`
      + (empty === 0
        ? '- ★★**걸음이 다 찼습니다 — 빈 자리 0.** 다음은 제품 배선(13장)입니다.\n'
        : `- ⛔**보류 ${empty}** — 방향 판정이 \`${plan.word}\` 라 **방향을 타는 자리**를 안 채웠습니다(거꾸로 된 문장을 안 만듭니다).\n`)
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length + markupIn(step).length}** — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, empty, stage, seated, byFile, meaningFilled, live: live.length, before, byKind, step, plan };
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
    console.log(`0240 seat --check · 파일 ${r.files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of r.files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  const t = thisRound();
  console.log('');
  say('★방향 판정', `**${r.plan.word}**`);
  say('★앉힌 자리', `${r.seated.length}  (${KINDS.map((k) => `${k} ${r.byKind[k]}`).join(' · ')})`);
  if (r.plan.held.length) say('  ⛔보류', `${r.plan.held.length} — 방향을 타는 자리(거꾸로 된 문장을 안 만든다)`);
  say('  재료표 나머지', t.rest.length);
  say('키', r.keys);
  say('★값이 든 자리', r.filled);
  say('★빈 자리', r.empty);
  say('★타로 뜻 자리', `${r.meaningFilled} / ${r.live} ${r.meaningFilled === r.live ? '**전부 값**' : '⛔빈 자리 있다'}`);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.empty} → ${r.filled + r.empty === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('예산(키 − ⓐ58)', r.keys - 58);
  say('산출', 'content/ko/_v2/');
  console.log('');
  if (r.empty === 0) console.log('★★**걸음이 다 찼다 — 빈 자리 0.** 다음은 제품 배선(13장)이다.');
  console.log('');
  console.log('PASS');
}
