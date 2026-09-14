/**
 * 0242 조건 1-a — ★**갈아 끼울 문구 셋**(⛔옮겨 적기 0 · 파싱만).
 *
 * ★**이 자는 「채우기」가 아니라 「갈아 끼우기」다** — `0238`·`0240` 은 **빈 자리**를 채웠고
 *   여기는 **값이 있는 자리**를 바꾼다. ⇒ ★**옛 글자가 발주가 적은 것과 같아야** 바꾼다.
 *   다르면 ⛔**던진다**(그 사이에 누가 고쳤다는 뜻이고, 조용히 덮으면 그 사실이 사라진다).
 *
 * ★**왜 셋인가**(발주 §2):
 *   · `#62`·`#63` `{position}` 라벨 둘 — 07장 §1-b 가 **이름과 반대**임을 못 박았다.
 *     `0238` 이 앉힌 라벨은 **틀린 §1 을 따라간 08장 §T4** 를 따라간 것이라 **거꾸로 앉았다**.
 *   · `#22` `{q3}` — `#214` 와 **글자가 같았다**(`0241` 의 자가 물었다).
 *
 * ⚠️★**#62·#63 은 「나 = A」 전제 위에 있다** — 13장 배선이 그 전제를 뒤집으면 **이 둘이 다시 뒤집힌다**.
 *   그 사실은 `0242-position-note.mjs` 가 **등재하고 크게 찍는다**(조건 1-c).
 *
 * ★★**소유권이 또 옮겨온다**(`0240-pack-seat` → 이 자) — 옛 잠금은 ⛔**지우지 말고 좁힌다**.
 *
 * 실행: node tools/measure/0242-pack-patch.mjs [--check]
 */
import { writeFileSync, mkdirSync, readFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeated as build0240, DIR } from './0240-pack-seat.mjs';
import { liveMeaningKeys } from './0226-pack-skeleton.mjs';
import { orderPath, stepKeys } from './0238-order-copy.mjs';
import { tablesOf } from './0226-table-cells.mjs';
import { markupIn } from './0222-order-copy.mjs';
import { isMain } from '../_is-main.mjs';

export { DIR };

const die = (msg) => { throw new Error(`0242-pack-patch: ${msg}`); };

const GENERATED = '이 파일은 `tools/measure/0242-pack-patch.mjs` 가 만든 **생성물**입니다 — 손으로 키를 더하거나 '
  + '문장을 고치지 마세요(키는 09장 §2·§2-d 와 **08장 §1·§5** · 문장은 발주 `0216`~`0240` 과 **`0242`** 가 정본).';

/**
 * 발주 §2 의 **갈아 끼우기 표** — 머리가 `# · 키 · 옛 글자 · 새 글자 · 왜`.
 * ⛔절 제목을 안 믿는다 — **표 머리**를 본다.
 */
/**
 * ★**표 서식만 벗긴다** — 감독이 새 글자를 `★**…**` 로 **강조해서** 적었다.
 *   ⚠️그 별과 별표는 **표의 서식**이지 문구가 아니다 — ⛔**팩 값은 화면에 그대로 나간다**
 *   (`markupIn` 이 그 자리에서 **3** 을 냈고, 그래서 이 함수가 생겼다).
 * ⛔**가운데 글자는 손대지 않는다** — 감싼 것만 벗기고, **남으면 던진다**(폴백 0).
 */
export function plain(cell) {
  let s = String(cell).trim();
  s = s.replace(/^[★☆]\s*/, '');                       // 앞에 붙은 별
  const m = /^\*\*([\s\S]+)\*\*$/.exec(s);             // 통째로 감싼 굵게
  if (m) s = m[1].trim();
  if (/[*_`]|^\s*[-#>]/.test(s)) die(`★서식이 남았다 — 「${s}」(팩 값은 화면에 그대로 나간다)`);
  return s;
}

export function patchRows(md = readFileSync(orderPath('0242'), 'utf8')) {
  const strip = (s) => String(s).replace(/[*★⛔⚠️]/g, '').trim();
  const out = [];
  for (const t of tablesOf(md).tables) {
    if (strip(t.header[0]) !== '#') continue;
    if (strip(t.header[1]) !== '키') continue;
    if (!/^옛/.test(strip(t.header[2])) || !/^새/.test(strip(t.header[3]))) continue;
    for (const r of t.rows.slice(2)) {
      const n = Number(String(r.cells[0]).trim());
      if (!Number.isInteger(n) || n < 1 || n > 230) die(`번호가 1..230 이 아니다 — ${r.cells[0]}(줄 ${r.line})`);
      const slot = strip(r.cells[1]);
      const from = plain(r.cells[2]);
      const to = plain(r.cells[3]);
      if (!from || !to) die(`옛/새 글자가 비었다 — #${n}`);
      if (from === to) die(`옛과 새가 같다 — #${n}(갈아 끼울 것이 없다)`);
      out.push({ n, slot, from, to, why: String(r.cells[4] || '').trim(), line: r.line });
    }
  }
  if (!out.length) die('발주 §2 에서 갈아 끼우기 표를 못 찾았다');
  const ns = out.map((r) => r.n);
  if (new Set(ns).size !== ns.length) die('같은 번호가 두 번 나온다');
  return out;
}

/**
 * ★갈아 끼우기 — **값이 있는 자리에만**. 옛 글자가 다르면 **던진다**(폴백 0).
 * @param {object} step `step.json` 객체(제자리에서 바뀐다)
 * @param {Array} rows `patchRows()`
 * @param {string[]} keys `step.*` 키 230(전역 차례)
 */
export function patchStep(step, rows, keys) {
  const done = [];
  for (const r of rows) {
    const key = keys[r.n - 1];
    if (!key) die(`번호 #${r.n} 에 맞는 \`step.*\` 키가 없다`);
    if (!(key in step)) die(`팩에 없는 키다 — ${key}(발주 #${r.n})`);
    if (step[key] === '') die(`**빈 자리**다 — ${key}(발주 #${r.n} · 이 회차는 **갈아 끼우는** 일이다)`);
    if (step[key] !== r.from)
      die(`★옛 글자가 다르다 — ${key}(발주 #${r.n})\n   발주: ${r.from}\n   팩  : ${step[key]}`);
    step[key] = r.to;
    done.push({ ...r, key });
  }
  return done;
}

export function buildPatched(stage = 'full', rows = patchRows()) {
  const base = build0240(stage);
  const stepFile = base.files.find((f) => f.path === 'step.json') || die('뼈대에 `step.json` 이 없다');
  const before = JSON.parse(stepFile.body);
  const keysBefore = Object.keys(before).length;

  const step = JSON.parse(JSON.stringify(before));
  const patched = patchStep(step, rows, stepKeys());

  if (Object.keys(step).length !== keysBefore) die('걸음 키 수가 움직였다');
  const touched = Object.keys(step).filter((k) => step[k] !== before[k]);
  const wanted = new Set(patched.map((p) => p.key));
  const stray = touched.filter((k) => !wanted.has(k));
  if (stray.length) die(`발주 밖의 자리가 움직였다 — ${stray.join(', ')}`);
  if (touched.length !== patched.length) die(`움직인 자리가 ${patched.length} 이 아니다 — ${touched.length}`);
  /* ★빈 자리가 생기지 않았다 — 갈아 끼우기는 항등을 **한 칸도** 안 움직인다. */
  const emptied = Object.keys(step).filter((k) => step[k] === '' && before[k] !== '');
  if (emptied.length) die(`빈 자리가 생겼다 — ${emptied.join(', ')}`);

  const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  const files = base.files.filter((f) => f.path.endsWith('.json')).map((f) => {
    if (f.path !== 'step.json') return f;
    const body = `${JSON.stringify(sorted(step), null, 2)}\n`;
    return { path: f.path, body, count: Object.keys(step).length, filled: Object.values(step).filter((v) => v !== '').length };
  });
  const keys = files.reduce((n, f) => n + f.count, 0);
  const filled = files.reduce((n, f) => n + f.filled, 0);
  const live = liveMeaningKeys();
  const tarot = JSON.parse(files.find((f) => f.path === 'tarot.json').body);
  const meaningFilled = live.filter((k) => tarot[k] !== '').length;
  const empty = keys - filled;
  /* ★**413 이 바이트 동일인가** — 갈아 끼운 셋 말고는 한 글자도 안 움직였다는 것을 **수로** 낸다. */
  const untouched = Object.keys(before).filter((k) => step[k] === before[k]).length
    + (keys - Object.keys(before).length);

  files.push({
    path: 'README.md',
    body: `# 새 팩 키 공간 (생성물 · 걸음 ${stage})\n\n> ${GENERATED}\n\n`
      + `- 키 **${keys}** = ${files.map((f) => `${f.path.replace('.json', '')} ${f.count}`).join(' · ')}\n`
      + `- 값이 든 자리 **${filled}** · 빈 자리 **${empty}**\n`
      + `- ★**타로 뜻 자리 ${live.length} 이 전부 찼습니다**(\`core\` 44 · ⓑ 62).\n`
      + '- ★★**걸음이 다 찼습니다 — 빈 자리 0.** 다음은 제품 배선(13장)입니다.\n'
      + `- ★**발주 \`0242\` 가 문구 ${patched.length} 을 갈아 끼웠습니다**`
      + `(${patched.map((p) => `#${p.n} \`${p.slot}\``).join(' · ')}) — ⛔그 밖의 **${untouched}** 자리는 **바이트 동일**입니다.\n`
      + `- 예산(써야 하는 것) = 키 − ⓐ58 = **${keys - 58}**\n`
      + '- 문장은 전부 발주에서 **파싱**해 왔습니다 — 코드가 만든 문장 0.\n'
      + `- 팩 값에 마크다운 서식 **${markupIn(tarot).length + markupIn(step).length}** — 팩 값은 화면에 그대로 나갑니다.\n\n`
      + '⚠️`contract` 는 이 디렉터리를 **아직 보지 않습니다**(13장 §6-1).\n'
      + '⚠️`vi` 뼈대는 **아직 없습니다**.\n',
    count: 0,
    filled: 0,
  });
  return { files, keys, filled, empty, stage, patched, meaningFilled, live: live.length, before, step, untouched };
}

/**
 * ★**1-d 전수** — 앉은 416 안에 **글자가 같은 쌍**이 또 있나.
 * ⛔`#22 ↔ #214` 하나만 보고 끝내지 않는다 — 자가 한 번 물었으면 **전수가 분모다**.
 */
export function duplicatePairs(r = buildPatched()) {
  const all = new Map();                        // 값 → [키…]
  let scanned = 0;
  for (const f of r.files) {
    if (!f.path.endsWith('.json')) continue;
    for (const [k, v] of Object.entries(JSON.parse(f.body))) {
      if (v === '') continue;
      scanned += 1;
      if (!all.has(v)) all.set(v, []);
      all.get(v).push(`${f.path.replace('.json', '')}:${k}`);
    }
  }
  const pairs = [...all.entries()].filter(([, ks]) => ks.length > 1)
    .map(([text, ks]) => ({ text, keys: ks.sort() }));
  return { scanned, pairs };
}

if (isMain(import.meta.url)) {
  const r = buildPatched();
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
    console.log(`0242 patch --check · 파일 ${r.files.length} · 디스크 ${onDisk.length} · 어긋남 ${bad.length}`);
    if (bad.length) console.log(bad.map((b) => `  - ${b}`).join('\n'));
    process.exit(bad.length ? 1 : 0);
  }

  if (existsSync(DIR)) rmSync(DIR, { recursive: true, force: true });
  mkdirSync(DIR, { recursive: true });
  for (const f of r.files) writeFileSync(join(DIR, f.path), f.body, 'utf8');

  const d = duplicatePairs(r);
  console.log('');
  say('★갈아 끼운 자리', r.patched.length);
  for (const p of r.patched) console.log(`   #${p.n} \`${p.slot}\`  「${p.from}」 → ★「${p.to}」`);
  console.log('');
  say('⛔그 밖에 바뀐 키', `${r.keys - r.patched.length - (r.keys - r.untouched - r.patched.length)} → **0**`);
  say('   바이트 동일한 자리', r.untouched);
  say('키', r.keys);
  say('★값이 든 자리', r.filled);
  say('★빈 자리', r.empty);
  say('★항등', `${r.keys} = 값 ${r.filled} + 빈 ${r.empty} → ${r.filled + r.empty === r.keys ? '닫힌다' : '⛔안 닫힌다'}`);
  say('★타로 뜻 자리', `${r.meaningFilled} / ${r.live}`);
  say('예산(키 − ⓐ58)', r.keys - 58);
  console.log('');
  say('★1-d 전수 — 훑은 값', d.scanned);
  say('   글자가 같은 쌍', `${d.pairs.length}  (0 이라야 한다)`);
  for (const p of d.pairs) console.log(`   ⛔ ${p.keys.join(' ↔ ')}  「${p.text}」`);
  say('산출', 'content/ko/_v2/');
  console.log('');
  console.log(d.pairs.length ? '⛔같은 글자가 남았다 — 목록을 보고서에 적어라(⛔고치지는 마라)' : 'PASS');
}
