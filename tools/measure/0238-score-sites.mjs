/**
 * 0238 조건 3-a — ★**`{score}` 가 실제로 어디에 그려지는지 전수**(⛔고치지 않는다 · **재기만**).
 *
 * ★**왜** — 09장 §2-a 규약 8 이 `{score}` 를 **ⓑ**(붙는 걸음이 있는데 이 장이 안 적음)로 두고
 *   「`{final}` 뒤 배지」까지만 말한다. ⛔**코드가 추정해서 채우지 않는다** —
 *   ⚠️`{final}` 은 `today ④` 인데 `{score}` 의 다섯 갈래는 **궁합 면**이라 **그대로 옮기면 틀린다**.
 *   ⇒ ★**코드가 사실을 재고, 그 값을 보고 감독이 09장에 적는다**(발주 §1-ⓓ).
 *
 * ★**무엇을 재나**(발주가 정한 그대로):
 *   · **어느 화면** — 09장 §2-b 가 그 면에 붙인 화면 이름.
 *   · **어느 슬롯 뒤** — §2 의 `비고` 가 글자로 말한 것(「`{final}` 뒤 배지」).
 *   · **어느 걸음 뒤** — ★**읽히면 적고 안 읽히면 「못 읽었다」**로 적는다.
 *   · **자리 수** 와 ★**그중 걸음이 정해지는 수**를 **따로** 적는다.
 *
 * ⚠️★**이 자가 못 보는 것**: 09장 문면 밖은 안 본다 — **제품 화면 코드는 이 회차의 범위가 아니다**
 *   (`web/` 는 `recentMemory.test.js` 한 파일만 열렸다 · 그 사실을 출력에 적는다).
 *
 * 실행: node tools/measure/0238-score-sites.mjs [--out=_workspace/0238]
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  stepRows, frameRows, screenRows, faceNames, faceTokens, screenFor, rule8, md09, material,
} from './0234-step-material.mjs';
import { CHAPTER09_BEFORE_0253 } from './0253-chapter-pin.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

const die = (msg) => { throw new Error(`0238-score-sites: ${msg}`); };

export const SLOT = '{score}';

/** ★`비고`·`조건 축` 이 **글자로 말한** 「뒤에 서는 슬롯」. ⛔없으면 「못 읽었다」. */
export function behindOf(row) {
  const m = `${row.note} ${row.axis}`.match(/`(\{[a-zA-Z_0-9]+\})`\s*뒤/);
  return m ? m[1] : null;
}

/** ★`md` — 이 자의 전역 번호는 `0238` 이 읽은 장의 차례다 ⇒ 기본은 **옛 장**(`0253-chapter-pin`). */
export function sites(md = CHAPTER09_BEFORE_0253) {
  const rows = stepRows(md);
  const frames = frameRows(md);
  const screens = screenRows(md);
  const names = faceNames(frames);
  const row = rows.find((r) => r.slots.includes(SLOT)) || die(`§2 에 \`${SLOT}\` 이 없다`);
  const table = material(400, md).table;

  const mine = table.map((r, i) => ({ ...r, g: i + 1 })).filter((r) => r.slot === SLOT);
  if (!mine.length) die(`재료표에 \`${SLOT}\` 행이 없다`);

  const behind = behindOf(row);
  const behindRow = behind ? rows.find((r) => r.slots.includes(behind)) : null;
  /* ★뒤에 서는 슬롯의 **걸음**이 정해져 있나 — 재료표가 그 슬롯에 붙인 걸음을 본다. */
  const behindSeats = behind
    ? [...new Set(table.filter((r) => r.slot === behind).flatMap((r) => r.seats.map((s) => `${s.face}: ${s.step || '★미기재'}`)))]
    : [];

  const faces = faceTokens(row.faceCell);
  const kinds = rule8(md);
  const mark = kinds.find((k) => k.slots.includes(SLOT));

  return {
    row,
    rows: mine,
    faces,
    screen: faces.map((f) => screenFor(f, screens)).join(' / '),
    behind,
    behindRow,
    behindFaces: behindRow ? faceTokens(behindRow.faceCell) : [],
    behindSeats,
    mark,
    names,
    /* ★**걸음이 정해지는 수** — 재료표가 이 슬롯에 걸음을 붙인 행. */
    seated: mine.filter((r) => r.seated).length,
  };
}

export function report() {
  const s = sites();
  const L = [];
  L.push('# `{score}` 가 **어디에 그려지나** — 전수 (생성물 · `0238` 조건 3-a)');
  L.push('');
  L.push('> `node tools/measure/0238-score-sites.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**재기만 했습니다 — 하나도 안 고쳤고, 09장에 아무것도 안 적었습니다**(그것은 감독 자리).');
  L.push('');
  L.push('## 값');
  L.push('');
  /* ⚠️★**「자리」가 한 말이 아니다** — 셋으로 갈린다(상수 ①: 통이 부족하면 갈라서 적어라).
   *   발주 예상이 「1~3」이었는데 갈래 행으로 세면 5 다 ⇒ **무엇을 세는지부터 적는다**. */
  const screenNames = s.screen.split(' / ').filter(Boolean);
  L.push('| 무엇 | 값 | 무엇을 세나 |');
  L.push('|---|---|---|');
  L.push(`| ★**슬롯 자리** | **1** | 화면에 서는 **칸**은 하나다(\`${SLOT}\` · \`${s.behind || '?'}\` 뒤 배지) |`);
  L.push(`| ★**화면** | **${screenNames.length}** | §2-b 가 그 면에 붙인 화면 이름(${screenNames.join(' · ')}) |`);
  L.push(`| ★**갈래 행** | **${s.rows.length}** | 그 칸에 **쓸 것**의 수(favor 밴드) |`);
  L.push(`| ★**그중 걸음이 정해지는 수** | **${s.seated}** |  |`);
  L.push(`| 면(§2) | ${s.faces.join('·')} |  |`);
  L.push(`| 규약 8 갈래 | **${s.mark ? `${s.mark.mark} ${s.mark.name}` : '⛔규약에 없다'}** |  |`);
  L.push(`| 뒤에 서는 슬롯(문면) | ${s.behind ? `\`${s.behind}\`` : '⛔**못 읽었다**'} |  |`);
  L.push('');
  L.push('⚠️★**「자리」는 한 말이 아니다** — 셋을 **다 적었다**. 발주 예상 「1~3」은 **슬롯 자리·화면** 쪽이고,');
  L.push('**갈래 행**으로 세면 다섯이다(⛔한 수로 답하면 또 섞인다 — `질문 슬롯`/`질문 갈래` 와 같은 자리다).');
  L.push('');
  L.push('## ★★뒤에 서는 슬롯과 **면이 다르다** — 그래서 그대로 옮기면 틀린다');
  L.push('');
  if (!s.behind) {
    L.push('⛔**뒤에 서는 슬롯을 문면에서 못 읽었다** — 그러면 걸음도 못 적는다.');
  } else {
    L.push(`| | \`${SLOT}\` | \`${s.behind}\` |`);
    L.push('|---|---|---|');
    L.push(`| 면 | **${s.faces.join('·')}** | **${s.behindFaces.join('·')}** |`);
    L.push(`| 걸음 | ${s.rows[0].seats.map((x) => `${x.face}: ${x.step || '★미기재'}`).join(' · ')} | ${s.behindSeats.join(' · ')} |`);
    L.push('');
    const shared = s.faces.filter((f) => s.behindFaces.includes(f));
    L.push(`★**겹치는 면 ${shared.length}**${shared.length ? `(${shared.join('·')})` : ''} — `
      + `${shared.length ? '겹치는 면이 있다' : '⛔**겹치는 면이 없다**'}.`);
    L.push('');
    L.push(`⇒ ★**\`${s.behind}\` 의 걸음을 그대로 옮기면 틀린다** — `
      + `\`${s.behind}\` 는 **${s.behindFaces.join('·')}** 면의 걸음에 서고, \`${SLOT}\` 은 **${s.faces.join('·')}** 면이다.`);
    L.push('★09장이 말한 것은 「**뒤에 선다**」는 **순서**이지 「**어느 걸음**」이 아니다.');
  }
  L.push('');
  L.push('## 09장이 그 자리에 적은 것 (⛔글자 그대로)');
  L.push('');
  L.push('| 칸 | 문면 |');
  L.push('|---|---|');
  L.push(`| \`출처 필드\` | ${s.row.source.replace(/\|/g, '\\|')} |`);
  L.push(`| \`조건 축\` | ${s.row.axis.replace(/\|/g, '\\|')} |`);
  L.push(`| \`비고\` | ${s.row.note.replace(/\|/g, '\\|')} |`);
  L.push(`| §2-a 규약 8 | ${s.mark ? s.mark.seg.replace(/\|/g, '\\|') : '—'} |`);
  L.push('');
  L.push('## 갈래 다섯');
  L.push('');
  L.push('| # | 갈래 | 여는 트레이스 값 | 이웃 슬롯 |');
  L.push('|---|---|---|---|');
  for (const r of s.rows) {
    L.push(`| ${r.g} | ${r.name} | ${r.opens.join(' · ')} | ${r.neighbors.length ? r.neighbors.join(' ') : '—'} |`);
  }
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **제품 화면 코드** — 이 회차는 `web/` 가 `recentMemory.test.js` **한 파일만** 열렸다.');
  L.push('  ⇒ 「화면 어디」는 **09장 §2-b 가 말한 것**이지 실제 렌더가 아니다.');
  L.push('- **어느 걸음인가** — ⛔**추정하지 않았다**. 09장이 「뒤에 선다」까지만 말한다.');
  L.push('- `{score}` 가 **없을 때**(널 규약 §2-a 7: 「배지는 없으면 없다」) 화면이 어떻게 되는지.');
  return { L, s };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0238');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'score-sites.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  console.log('');
  say('★자리 — 슬롯', '1  (화면에 서는 칸)');
  say('★자리 — 화면', `${r.s.screen.split(' / ').filter(Boolean).length}  (${r.s.screen})`);
  say('★자리 — 갈래 행', `${r.s.rows.length}  (쓸 것)`);
  say('★걸음이 정해지는 수', r.s.seated);
  say('면', r.s.faces.join('·'));
  say('화면(§2-b)', r.s.screen);
  say('뒤에 서는 슬롯', r.s.behind || '⛔못 읽었다');
  say('  그 슬롯의 면', r.s.behindFaces.join('·') || '—');
  say('  그 슬롯의 걸음', r.s.behindSeats.join(' · ') || '—');
  say('규약 8 갈래', r.s.mark ? `${r.s.mark.mark} ${r.s.mark.name}` : '⛔규약에 없다');
  say('산출', `${out}/score-sites.md`);
  console.log('');
  console.log('⛔**재기만 했다 — 09장에 아무것도 안 적었다**(감독 자리).');
  console.log('');
  console.log('PASS');
}
