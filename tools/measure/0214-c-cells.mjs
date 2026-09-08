/**
 * 0214 조건 2 — **고칠 문장 33 의 원문**(타로 ⓒ 8 + 리추얼 ⓒ 25 · 감독 문구 재료 · ⛔코드 0 · 고치지 않는다).
 *
 * ★출력은 표 하나다: `키 · 원문 · 왜 ⓒ 인가(날을 정하는 구절에 **표시**) · 새 키 후보`.
 *   판정은 이미 읽어서 확정했다(`0210-tarot-keymap.CONFIRMED_C` · `0212-ritual-read.CONFIRMED_C`) —
 *   이 자는 그 목록을 **원문과 붙여** 내놓는다.
 *
 * ⚠️★**vi 는 안 센다** — `[VI-TODO]` 스텁이라 원문이 없다(리추얼 vi 팩도 스텁). ko 만이다.
 * ⚠️★**구절 표시는 기계가 한다** — 「날/하루」가 든 **마지막 문장 조각**을 굵게 싼다.
 *   그 조각이 그 셀의 판단부라는 것은 사람이 읽어 확정한 것이고(위 두 목록의 `why`),
 *   여기 표시는 **읽기 편하라고** 붙이는 것이지 판정이 아니다.
 *
 * 실행: node tools/measure/0214-c-cells.mjs [--out=_workspace/0214]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { CONFIRMED_C as TAROT_C, CARRY, loadOld } from './0210-tarot-keymap.mjs';
import { CONFIRMED_C as RITUAL_C, audit as ritualAudit } from './0212-ritual-read.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0214');

/**
 * ★**날 구절 세기** — `날` 은 **앞이 한글이면 낱말 속**이다(`벗어날`·`만날지`).
 *
 * ⚠️★**세 번째다.** `golden-lint` L7 이 `결`/`연결` 에서, `0212` 리추얼이 `만날지` 에서,
 *   그리고 이 자가 첫 판에서 `devil` 의 「**벗어날** 용기가 생기는 **날**이에요」를 **2 로** 셌다
 *   (감독 예상 「한 문장에 하나」를 반증할 뻔했다 — 실제로는 하나다).
 *   ⇒ 한글 경계 lookbehind 로 좁힌다. `하루` 는 그런 충돌이 없어 그대로 센다.
 */
export const dayClauses = (text) => (String(text).match(/(?<![가-힣])날|하루/g) || []).length;

/** 「날/하루」가 든 **마지막 문장 조각**을 굵게. 문장 경계는 `.`·`·`·문장부호 없음까지. */
export function markDay(text) {
  const parts = String(text).split(/(?<=[.!?])\s+/);
  for (let i = parts.length - 1; i >= 0; i--) {
    if (/(날|하루)/.test(parts[i])) {
      parts[i] = `**${parts[i]}**`;
      break;
    }
  }
  return parts.join(' ');
}

export function rows() {
  const out = [];
  const tarot = loadOld('ko');
  for (const [id, axis, why] of TAROT_C) {
    const text = tarot[id][axis];
    out.push({
      pack: 'tarot',
      key: `tarot.${id}.${CARRY[axis]}`,
      text,
      marked: markDay(text),
      why,
      candidate: `\`tarot.${id}.${CARRY[axis]}\` — **그 자리 그대로**(수리)`,
      candidateKind: '제자리 수리',
    });
  }
  const rit = ritualAudit('ko');
  for (const c of rit.name) {
    out.push({
      pack: 'ritual',
      key: `ritual.${c.id}.name`,
      text: c.text,
      marked: `**${c.text}**`,
      why: '`name` 칸의 규약 자체가 「오늘은 ~한 날」이다(카드가 날을 정한다)',
      candidate: `\`tarot.${c.id}.up.core\` — ⚠️**충돌**(타로 upright 이 이미 그 자리)`,
      candidateKind: '충돌',
    });
  }
  for (const [id, axis, why] of RITUAL_C.filter(([i]) => i !== '*')) {
    const cell = rit.lines.find((c) => c.id === id && c.axis === axis);
    out.push({
      pack: 'ritual',
      key: `ritual.${id}.${axis}`,
      text: cell.text,
      marked: markDay(cell.text),
      why,
      candidate: `\`tarot.${id}.{up,rev}.{love,work,self}\` 풀(ⓑ 132) — ⚠️**어느 축인지 미정**`,
      candidateKind: '축 미정',
    });
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('0214-c-cells.mjs')) {
  const r = rows();
  const L = [];
  L.push('# 고칠 문장 33 — 원문 (생성물 · ⛔고치지 않았다)');
  L.push('');
  L.push('> `node tools/measure/0214-c-cells.mjs` 가 만든 **생성물**입니다. 판정은 `0210`·`0212` 에서');
  L.push('> **읽어서 확정**한 것이고, 이 표는 그 목록을 **원문과 붙여** 놓은 것입니다.');
  L.push('> ⚠️**vi 는 없습니다** — `[VI-TODO]` 스텁이라 원문이 없습니다(ko 만).');
  L.push('');
  L.push('## 타로 ⓒ 8');
  L.push('');
  L.push('| 키 | 원문(날을 정하는 조각 굵게) | 왜 ⓒ 인가 | 새 키 후보 |');
  L.push('|---|---|---|---|');
  for (const x of r.filter((y) => y.pack === 'tarot')) L.push(`| \`${x.key}\` | ${x.marked} | ${x.why} | ${x.candidate} |`);
  L.push('');
  L.push('## 리추얼 ⓒ 25 — `name` 22');
  L.push('');
  L.push('| 키 | 원문 | 새 키 후보 |');
  L.push('|---|---|---|');
  for (const x of r.filter((y) => y.pack === 'ritual' && y.key.endsWith('.name'))) L.push(`| \`${x.key}\` | ${x.marked} | ${x.candidate} |`);
  L.push('');
  L.push('## 리추얼 ⓒ 25 — `lines` 3');
  L.push('');
  L.push('| 키 | 원문(조각 굵게) | 왜 ⓒ 인가 | 새 키 후보 |');
  L.push('|---|---|---|---|');
  for (const x of r.filter((y) => y.pack === 'ritual' && !y.key.endsWith('.name'))) L.push(`| \`${x.key}\` | ${x.marked} | ${x.why} | ${x.candidate} |`);
  L.push('');
  const kinds = r.reduce((m, x) => ({ ...m, [x.candidateKind]: (m[x.candidateKind] || 0) + 1 }), {});
  L.push('## 새 키 후보 — 갈래');
  L.push('');
  L.push('| 갈래 | 수 | 무엇 |');
  L.push('|---|---|---|');
  L.push(`| 제자리 수리 | ${kinds['제자리 수리']} | 타로 ⓒ — 키는 그대로, 문장만 고친다 |`);
  L.push(`| ⚠️충돌 | ${kinds['충돌']} | 리추얼 \`name\` — 갈 자리가 **타로 upright 과 같다**(옛 셀 둘 → 새 키 하나) |`);
  L.push(`| ⚠️축 미정 | ${kinds['축 미정']} | 리추얼 \`lines\` — 풀(ⓑ 132)은 있는데 **어느 면 축인지** 09/13장이 안 정했다 |`);
  L.push(`| 후보 없음 | 0 | — |`);
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'c-cells.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(24)} ${v}`);
  say('타로 ⓒ', r.filter((x) => x.pack === 'tarot').length);
  say('리추얼 ⓒ', r.filter((x) => x.pack === 'ritual').length);
  say('합', r.length);
  say('후보 갈래', Object.entries(kinds).map(([k, v]) => `${k} ${v}`).join(' · '));
  const multi = r.filter((x) => dayClauses(x.text) > 1);
  say('★날 구절 둘 이상', `${multi.length}${multi.length ? ` — ${multi.map((x) => x.key).join(' ')}` : ' (전부 한 문장에 하나 · 수리 가능)'}`);
  say('  ⚠️낱말 속 `날` 제외', `${r.filter((x) => (String(x.text).match(/(날|하루)/g) || []).length !== dayClauses(x.text)).length} 셀에서 걸렀다(벗어날·만날지 부류)`);
  say('산출', `${OUT}/c-cells.md`);
  const fail = [];
  if (r.length !== 33) fail.push(`합 ${r.length} !== 33`);
  console.log('');
  console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
  process.exit(fail.length === 0 ? 0 : 1);
}
