/**
 * 0216 조건 3 — **이식 실행 1차의 기록**(무엇이 어디로 갔나 · ⛔옛 팩은 읽기만).
 *
 * ★쓰기는 `0216-pack-skeleton.mjs --stage=full` 이 한다. 이 자는 **그 결과를 되짚어** 표로 낸다 —
 *   쓰는 자와 재는 자를 갈라 둔다(같은 코드가 쓰고 재면 「썼다」와 「맞다」가 같은 초록이 된다).
 *
 * 세는 것: 옛 셀 → 새 키 1:1 · **충돌**(한 새 키에 옛 셀 둘) · **못 이은 번호** ·
 *          팩에 **안 쓴 것**(리추얼 `lines` 3 = `TBD-ⓑ`) · 값이 든 자리 / 빈 자리.
 *
 * ⚠️안 보는 것: 문장 품질 · vi · 걸음 198(이번 이식 대상이 아니다 · ⓐ 셀이 안 닿는다).
 *
 * 실행: node tools/measure/0216-migrate-run.mjs [--out=_workspace/0216]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
import { orderCopy } from './0216-order-copy.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0216');
const read = (...p) => JSON.parse(readFileSync(join(ROOT, ...p), 'utf8'));

export function record() {
  const pack = read('content', 'ko', '_v2', 'tarot.json');
  const old = read('content', 'ko', 'tarot.json').cards;
  const ritual = read('content', 'ko', 'ritual.json').cards;
  const copy = orderCopy();
  const cKeys = new Set(CONFIRMED_C.map(([id, ax]) => `tarot.${id}.${ax === 'upright' ? 'up' : 'rev'}.core`));

  const rows = [];
  const seen = new Map();      // 새 키 → [옛 셀]
  const note = (key, from) => { if (!seen.has(key)) seen.set(key, []); seen.get(key).push(from); };

  for (const card of MAJORS) {
    for (const [side, oldAxis] of [['up', 'upright'], ['rev', 'reversed']]) {
      const key = `tarot.${card.id}.${side}.core`;
      const repaired = cKeys.has(key);
      const from = repaired ? `발주 §2-a(수리본)` : `tarot.json:${card.id}.${oldAxis}`;
      note(key, from);
      rows.push({ from, key, kind: repaired ? 'ⓒ 수리' : 'ⓐ 그대로', ok: pack[key] === (repaired ? copy.tarot.get(key) : old[card.id][oldAxis]) });
    }
    const nameKey = `tarot.${card.id}.display.name`;
    note(nameKey, `ritual.json:${card.id}.orthodox`);
    const orth = ritual.find((c) => c.id === card.id);
    rows.push({ from: `ritual.json:${card.id}.orthodox`, key: nameKey, kind: 'ⓐ 그대로', ok: pack[nameKey] === orth?.orthodox });
    const headKey = `tarot.${card.id}.display.head`;
    note(headKey, '발주 §2-b');
    rows.push({ from: '발주 §2-b', key: headKey, kind: 'ⓒ 수리', ok: pack[headKey] === copy.heads.get(headKey)?.text });
  }

  const tbd = [...copy.ritual.entries()].map(([k, v]) => ({ from: k, key: 'TBD-ⓑ', text: v }));
  const conflicts = [...seen.entries()].filter(([, v]) => v.length > 1);
  const unmatched = copy.unmatched;
  const filled = Object.values(pack).filter((v) => v !== '').length;
  return { rows, tbd, conflicts, unmatched, filled, keys: Object.keys(pack).length, packWritten: pack };
}

if (process.argv[1] && process.argv[1].endsWith('0216-migrate-run.mjs')) {
  const r = record();
  const bad = r.rows.filter((x) => !x.ok);
  const L = [];
  L.push('# 이식 실행 1차 — 무엇이 어디로 갔나 (생성물)');
  L.push('');
  L.push('> `node tools/measure/0216-migrate-run.mjs` 가 만든 **생성물**입니다.');
  L.push('> 쓰기는 `0216-pack-skeleton.mjs --stage=full` 이 했고, 이 자는 **되짚어 잽니다**(쓰는 자와 재는 자를 갈랐습니다).');
  L.push('> ⛔옛 `content/` 는 읽기만 했습니다.');
  L.push('');
  L.push('| 옛 셀 | → 새 키 | 갈래 | 값이 맞나 |');
  L.push('|---|---|---|---|');
  for (const x of r.rows) L.push(`| \`${x.from}\` | \`${x.key}\` | ${x.kind} | ${x.ok ? '✔' : '✖'} |`);
  L.push('');
  L.push('## 팩에 **안 쓴 것** — 리추얼 `lines` 3 (발주 §2-c)');
  L.push('');
  L.push('| 옛 셀 | 목적지 | 수리본 |');
  L.push('|---|---|---|');
  for (const x of r.tbd) L.push(`| \`${x.from}\` | **${x.key}** | ${x.text} |`);
  L.push('');
  L.push('★자리는 ⓑ 132 풀 안이지만 **어느 면 축인지 09/13장이 아직 안 정했다** — 지어내지 않고 `TBD-ⓑ` 로 둔다.');
  L.push('');
  L.push('## 판정');
  L.push('');
  L.push(`- 옮긴 자리 **${r.rows.length}** · 값이 어긋난 자리 **${bad.length}**`);
  L.push(`- **충돌**(한 새 키에 옛 셀 둘) **${r.conflicts.length}** — ${r.conflicts.length ? r.conflicts.map(([k, v]) => `\`${k}\` ← ${v.join(' · ')}`).join(' / ') : '★없다(`display` 가 뜻과 표시를 갈랐다)'}`);
  L.push(`- **못 이은 번호** **${r.unmatched.length}**`);
  L.push(`- 타로 키 **${r.keys}** 중 값이 든 자리 **${r.filled}** · 빈 자리 **${r.keys - r.filled}**`);
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'migrate-run.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
  say('옮긴 자리', r.rows.length);
  say('값 어긋남', bad.length);
  say('★충돌', r.conflicts.length);
  say('★못 이은 번호', r.unmatched.length);
  say('타로 키', `${r.keys} · 값 ${r.filled} · 빈 ${r.keys - r.filled}`);
  say('TBD-ⓑ (팩에 안 씀)', r.tbd.length);
  say('산출', `${OUT}/migrate-run.md`);
  const fail = [];
  if (bad.length) fail.push(`값 어긋남 ${bad.length}`);
  if (r.conflicts.length) fail.push(`충돌 ${r.conflicts.length}`);
  if (r.unmatched.length) fail.push(`못 이은 번호 ${r.unmatched.length}`);
  if (MAJOR_IDS.length !== 22) fail.push('카드 수가 22 가 아니다');
  console.log('');
  console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
  process.exit(fail.length === 0 ? 0 : 1);
}
