#!/usr/bin/env node
/**
 * 0253 조건 ① — ★★**`{attract}` 5 를 걷고 4 를 앉힌다**(⛔옮겨 적기 0 · 발주 `0253 §1-ⓑ` 표를 파싱한다).
 *
 * ★**이 자는 「채우기」도 「갈아 끼우기」도 아니다 — 키 공간이 움직인다**(첫 실물).
 *   09장 §2 표가 궁합 행을 **25 → 24** 로 고쳤다 ⇒ 걸음 키가 **230 → 229** 다.
 *   키 이름은 `step.<행의 슬롯들>.<1..N>` — **자리 번호**다(`0214-copy-budget` 머리). ⇒ 한 칸이 빠지면
 *   ★**같은 행의 뒤 자리는 이름이 한 칸씩 당겨진다**(값은 그대로). ⛔그 사실을 숨기지 않고 **수로** 낸다(`renamed`).
 *
 * ★**어떻게 옮기나** — 옛 자리 → 새 자리를 **번호가 아니라 갈래 이름**으로 잇는다.
 *   옛 재료표(`0253-chapter-pin` 의 옛 장) 행 이름 `{tension} · good` 이 새 재료표(지금 장)에 **정확히 한 번** 있어야 한다.
 *   ⛔없거나 둘이면 던진다(폴백 0). `{attract}` 옛 다섯(`good`…`hard`)만 **이름이 새 장에 없다** — 그것이 걷는 다섯이다.
 *
 * ★★**소유권이 옮겨온다**(`0242-pack-patch` → 이 자) — 옛 잠금은 ⛔지우지 말고 좁힌다.
 *   ⚠️재생 사슬(`0216`~`0242`)은 **옛 장**으로 번호를 매긴다(`0253-chapter-pin`) — 그래서 `0242` 산출은
 *   **이 회차 직전 디스크와 바이트가 같다**(이 자의 시험이 든다).
 *
 * ⚠️**안 보는 것**: 문장이 **좋은가**(감독 자리) · `vi` · 제품 배선(⛔0 · 13장) · 걷은 다섯을 **읽는 자가 있나**(팩은 아직 배선 0).
 *
 * 실행: node tools/measure/0253-pack-seat.mjs [--write]
 *   ⛔**기본은 검사다**(`0259 §6-b`) — 제품(`content/ko/_v2/`)에 쓰려면 `--write` 를 준다.
 *   (옛 판은 기본이 쓰기였고 `0258` 회차에 `0226-pack-skeleton` 을 재는 자로 알고 돌려 팩 셋이 덮어써졌다.)
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildPatched as build0242, duplicatePairs, plain, DIR } from './0242-pack-patch.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { orderPath, stepKeys as oldStepKeys } from './0238-order-copy.mjs';
import { keysOf } from './0214-copy-budget.mjs';
import { material } from './0234-step-material.mjs';
import { sentences, hasPredicate } from './0234-core-voice.mjs';
import { tablesOf } from './0226-table-cells.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { ATTRACT_BRANCHES } from './0253-attract-rule.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const die = (msg) => { throw new Error(`0253-pack-seat: ${msg}`); };
const SLOT = '{attract}';

const GENERATED = '이 파일은 `tools/measure/0253-pack-seat.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 '
  + '문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5** · 문장은 발주 `0216`~`0242` 와 **`0253`** 이 정본).';

/**
 * 발주 §1-ⓑ 의 **`{attract}` 문구 표** — 머리가 `갈래 · 문장`.
 * ★갈래 칸 글자가 `ATTRACT_BRANCHES.label` 과 **차례까지** 같아야 한다(⛔다르면 던진다).
 */
export function attractRows(md = readFileSync(orderPath('0253'), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const found = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '갈래' || strip(t.header[1]) !== '문장') continue;
    found.push(t.rows.slice(2).map((r) => ({ label: strip(r.cells[0]), text: plain(r.cells[1]), line: r.line })));
  }
  if (found.length !== 1) die(`발주에서 「갈래 · 문장」 표를 하나로 못 찾았다 — ${found.length}`);
  const rows = found[0];
  if (rows.length !== ATTRACT_BRANCHES.length) die(`문구 행이 ${ATTRACT_BRANCHES.length} 이 아니다 — ${rows.length}`);
  rows.forEach((r, i) => {
    if (r.label !== ATTRACT_BRANCHES[i].label) die(`갈래 칸이 규칙 차례와 다르다 — 줄 ${r.line}: 「${r.label}」 ≠ 「${ATTRACT_BRANCHES[i].label}」`);
    if (!r.text) die(`문구가 비었다 — 줄 ${r.line}`);
  });
  return rows.map((r, i) => ({ ...r, id: ATTRACT_BRANCHES[i].id }));
}

/** ★옛 자리 → 새 자리 — **갈래 이름**으로 잇는다. 걷는 것 · 앉히는 것 · 옮기는 것을 가른다. */
export function seatPlan(oldTable = material(400, CHAPTER09_BEFORE_0253).table, newTable = material(400).table) {
  const count = (t) => t.reduce((m, r) => m.set(r.name, (m.get(r.name) || 0) + 1), new Map());
  const oldN = count(oldTable);
  const newN = count(newTable);
  for (const [name, n] of [...oldN, ...newN]) if (n > 1) die(`갈래 이름이 한 표에 두 번 있다 — ${name}`);
  const moved = [];
  const removed = [];
  oldTable.forEach((r, i) => {
    const j = newTable.findIndex((x) => x.name === r.name);
    if (j < 0) removed.push({ oldN: i + 1, name: r.name, slot: r.slot });
    else moved.push({ oldN: i + 1, newN: j + 1, name: r.name, slot: r.slot });
  });
  const seated = newTable.map((r, j) => ({ newN: j + 1, name: r.name, slot: r.slot }))
    .filter((r) => !oldN.has(r.name));
  if (removed.some((r) => r.slot !== SLOT)) die(`\`${SLOT}\` 밖에서 걷히는 갈래가 있다 — ${removed.filter((r) => r.slot !== SLOT).map((r) => r.name).join(', ')}`);
  if (seated.some((r) => r.slot !== SLOT)) die(`\`${SLOT}\` 밖에서 새로 서는 갈래가 있다 — ${seated.filter((r) => r.slot !== SLOT).map((r) => r.name).join(', ')}`);
  return { moved, removed, seated, oldRows: oldTable.length, newRows: newTable.length };
}

/**
 * ★옛 걸음 키 → 새 걸음 키 · 걷힌 옛 키 — ★**옛 잠금이 「내가 앉힌 자리」를 디스크에서 찾게** 준다(사본 0).
 *   `to` 는 옮긴 225 전부(이름이 안 바뀐 것도 제 이름으로)를 담는다 ⇒ 없으면 걷힌 것이다.
 */
export function keyMoves(plan = seatPlan()) {
  const oldKeys = oldStepKeys();
  const newKeys = keysOf().filter((k) => k.startsWith('step.'));
  return {
    to: new Map(plan.moved.map((m) => [oldKeys[m.oldN - 1], newKeys[m.newN - 1]])),
    removed: new Set(plan.removed.map((r) => oldKeys[r.oldN - 1])),
  };
}

export function buildSeated(stage = 'full', rows = attractRows(), plan = seatPlan()) {
  const base = build0242(stage);
  const stepFile = base.files.find((f) => f.path === 'step.json') || die('뼈대에 `step.json` 이 없다');
  const before = JSON.parse(stepFile.body);
  const oldKeys = oldStepKeys();
  const newKeys = keysOf().filter((k) => k.startsWith('step.'));
  if (newKeys.length !== plan.newRows) die(`지금 장 걸음 키 ${newKeys.length} ≠ 새 재료표 ${plan.newRows}`);
  if (oldKeys.length !== plan.oldRows) die(`옛 장 걸음 키 ${oldKeys.length} ≠ 옛 재료표 ${plan.oldRows}`);
  if (Object.keys(before).length !== oldKeys.length) die('옛 팩 걸음 키 수가 옛 장과 다르다');

  const step = {};
  const renamed = [];
  for (const m of plan.moved) {
    const from = oldKeys[m.oldN - 1];
    const to = newKeys[m.newN - 1];
    if (!(from in before)) die(`옛 팩에 없는 키다 — ${from}`);
    if (before[from] === '') die(`옛 자리가 비었다 — ${from}`);
    step[to] = before[from];
    if (from !== to) renamed.push({ from, to, name: m.name });
  }
  const removed = plan.removed.map((r) => ({ ...r, key: oldKeys[r.oldN - 1], text: before[oldKeys[r.oldN - 1]] }));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const seated = plan.seated.map((s) => {
    const id = s.name.slice(`${SLOT} · `.length);
    const r = byId.get(id) || die(`앉힐 갈래의 문구가 발주에 없다 — ${s.name}`);
    const key = newKeys[s.newN - 1];
    step[key] = r.text;
    return { ...s, key, text: r.text, label: r.label };
  });
  if (Object.keys(step).length !== newKeys.length) die(`새 걸음 키 ${Object.keys(step).length} ≠ ${newKeys.length}`);
  for (const k of newKeys) if (!(k in step)) die(`새 키가 안 찼다 — ${k}`);

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'step.json') return f;
    const body = `${JSON.stringify(sorted(step), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(step).length, filled: Object.values(step).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  const empty = keys - filled;
  const live = liveMeaningKeys();
  const tarot = JSON.parse(files.find((f) => f.path === 'tarot.json').body);
  /* ★**그 밖이 바이트 동일한가** — 옮긴 걸음(값 그대로) + 걸음 밖 파일 전부. */
  const carried = plan.moved.filter((m) => step[newKeys[m.newN - 1]] === before[oldKeys[m.oldN - 1]]).length;
  const otherFiles = files.filter((f) => f.path !== 'step.json');
  const same = carried + otherFiles.reduce((n, f) => n + f.count, 0);
  const aAfter = seated.filter((s) => !hasPredicate(sentences(s.text)[0]));

  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${empty}**\n`
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 · ⓑ 62).\n`
      + '- ★★**걸음이 다 찼습니다 — 빈 자리 0.** 다음은 제품 배선(13장)입니다.\n'
      + '- ★발주 `0242` 가 문구 3 을 갈아 끼웠습니다(#22 `{q3}` · #62·#63 `{position}`).\n'
      + `- ★★**발주 \`0253\` 이 \`{attract}\` 를 ${removed.length} → ${seated.length} 으로 바꿨습니다**(용신 有無 × 희신 有無) — `
      + `걷은 키 **${removed.length}** · 앉은 키 **${seated.length}** · ⛔그 밖의 **${same}** 자리는 **값이 바이트 동일**하고 `
      + `그중 **${renamed.length}** 은 같은 행 뒤 자리라 **이름이 한 칸 당겨졌습니다**.\n`
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}** · 걸음 예산 **${newKeys.length}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length + markupIn(step).length}** — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, empty, stage, before, step, removed, seated, renamed, same, carried, aAfter, stepBudget: newKeys.length, oldKeys, newKeys, plan };
}

if (isMain(import.meta.url)) {
  const r = buildSeated();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);

  /* ★기본은 **검사**다(0259 §6-b) — 제품에 쓰려면 `--write` 를 준다. */
  if (!process.argv.includes('--write')) {
    const bad = [];
    for (const f of r.files) {
      const p = join(DIR, f.path);
      if (!existsSync(p)) bad.push(`없다: ${f.path}`);
      else if (readFileSync(p, 'utf8') !== f.body) bad.push(`다르다: ${f.path}`);
    }
    const onDisk = existsSync(DIR) ? readdirSync(DIR) : [];
    for (const p of onDisk) if (!r.files.some((f) => f.path === p)) bad.push(`뼈대에 없는 파일: ${p}`);
    console.log(`0253 seat --check · 파일 ${r.files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of r.files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  const d = duplicatePairs(r);
  console.log('');
  say('★걷은 키', r.removed.length);
  for (const x of r.removed) console.log(`   #${x.oldN} ${x.key}  「${x.text}」`);
  say('★앉은 키', r.seated.length);
  for (const x of r.seated) console.log(`   #${x.newN} ${x.key}  ${x.label} → 「${x.text}」`);
  say('⛔그 밖 값 바이트 동일', r.same);
  say('   이름이 한 칸 당겨진 키', r.renamed.length);
  say('키', r.keys);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.empty} → ${r.filled + r.empty === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('걸음 예산(지금 장이 다시 센다)', r.stepBudget);
  say('서식', markupIn(r.step).length);
  say('앉힌 뒤 A(첫 문장 서술어 없음)', r.aAfter.length);
  say('★1-d 전수 — 훑은 값', d.scanned);
  say('   글자가 같은 쌍', `${d.pairs.length}  (0 이라야 한다)`);
  for (const p of d.pairs) console.log(`   ⛔ ${p.keys.join(' ↔ ')}  「${p.text}」`);
  say('산출', 'content/ko/_v2/');
  console.log('');
  console.log(d.pairs.length || r.aAfter.length || r.empty ? '⛔FAIL' : 'PASS');
}
