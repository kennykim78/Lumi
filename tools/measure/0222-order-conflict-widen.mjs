/**
 * 0222 조건 3 — ★★**`order-conflict` 를 산문 발주도 읽게 넓혔다** · 넓힌 값을 **셋으로 가른다**.
 *
 * ★**왜** — `0221` 이 「지적 0」을 냈는데 그건 **「없다」가 아니라 「못 본다」**였다.
 *   그 자는 **파이프 조건 표**만 읽었고, 발주는 어느 회차부턴가 **산문 절**로 쓰였다.
 *   ⇒ `0201` 부터 서 있던 감독 규율(**발주 전에 돌린다**)이 **산문 발주에서 내내 공허했다.**
 *   그리고 하필 그 자가 못 본 것이 `0220` 의 자기충돌(원본을 고치며 파생 산출 재생성 금지)이었다.
 *
 * ★출력은 **셋으로 가른다**(⛔「0 이 됐다」로 적지 않는다 — 이 회차가 가르친 것이 **0 은 둘**이라는 것이다):
 *   **ⓐ 새로 보이는 실물** · **ⓑ 오탐**(산문은 표보다 시끄럽다 · 사유를 붙인다) · **ⓒ 여전히 못 봄**(이유).
 *
 * ⚠️안 보는 것: 뜻으로만 어긋나는 것(문장 해석) · 지목어 없는 대상 · 예외 단서의 정확한 범위(어림).
 * ⛔넓히다 오탐이 나면 **끄지 않는다** — 사유와 함께 등재한다(`ignore-audit` 규율).
 *
 * 실행: node tools/measure/0222-order-conflict-widen.mjs
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import {
  parseOrder, parseProse, conflicts, sweep, BLIND, DERIVED, editedChapters, forbidsRegen, ROW_RE,
} from '../order-conflict.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const DIR = join(ROOT, '.Lumi_doc', 'supervisor');

/** 표만 읽던 **옛 자** — 넓히기 전 값을 재현한다(대조군 · ⛔지우지 않는다). */
export function parseTableOnly(text) {
  const rows = [];
  for (const line of String(text).split('\n')) {
    const m = ROW_RE.exec(line);
    if (!m) continue;
    rows.push({ n: Number(m[1]), cell: m[3].trim() });
  }
  const ban = rows.filter((r) => /금지\s*유지|^⛔|금지 절/.test(r.cell));
  return { conditions: rows.filter((r) => !ban.includes(r)), prohibition: ban };
}

/**
 * ★**오탐 등재** — 넓히면 산문이 시끄럽다. 읽어서 확인한 것만 여기 적는다.
 * ⛔목록이 늘면 **잣대를 의심**한다(등재로 푸는 것은 마지막 수단이다).
 */
export const WIDEN_FALSE = Object.freeze([
  {
    seq: 218, kind: 'derived',
    why: '★**첫 판의 오탐** — `0218` 은 **16장 신설**(+05·10·11·13장 인용)이라 「같은 도착」이 있었지만, '
      + 'DS 번들·팩 뼈대의 **원본이 아닌 장**이었다. ⇒ 자를 **고친 장 ↔ 산출의 원본**을 맞춰 보게 좁혔고 사라졌다. '
      + '★**등재로 안 풀고 잣대로 풀었다**(등재는 마지막 수단이다)',
    resolved: true,
  },
]);

export function widenReport() {
  const files = readdirSync(DIR).filter((x) => /^\d{4}-order-.*\.md$/.test(x)).sort();
  const rows = files.map((f) => {
    const text = readFileSync(join(DIR, f), 'utf8');
    const seq = Number(f.slice(0, 4));
    const now = parseOrder(text);
    const old = parseTableOnly(text);
    const prose = parseProse(text);
    return {
      seq,
      file: f,
      shape: now.shape,
      oldCond: old.conditions.length,
      oldBan: old.prohibition.length,
      nowCond: now.conditions.length,
      nowBan: now.prohibition.length,
      proseCond: prose.conditions.length,
      proseBan: prose.prohibition.length,
      edited: editedChapters(text),
      regen: forbidsRegen(now.prohibition.map((p) => p.cell).join('\n')).map((d) => d.what),
    };
  });
  return rows;
}

if (isMain(import.meta.url)) {
  const rows = widenReport();
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  const oldBlind = rows.filter((r) => r.oldCond === 0 && r.oldBan === 0);
  const nowBlind = rows.filter((r) => r.nowCond === 0 && r.nowBan === 0);
  const oldNoBan = rows.filter((r) => r.oldBan === 0);
  const nowNoBan = rows.filter((r) => r.nowBan === 0);

  console.log('## `order-conflict` 넓히기 — 표만 → 표 + 산문\n');
  say('발주', rows.length);
  say('★행 0(아무것도 못 읽음) 전 → 후', `${oldBlind.length} → **${nowBlind.length}**`);
  say('금지 절 못 읽음 전 → 후', `${oldNoBan.length} → **${nowNoBan.length}**`);
  say('읽은 방식', [...new Set(rows.map((r) => r.shape))].map((s) => `${s} ${rows.filter((r) => r.shape === s).length}`).join(' · '));
  console.log('');

  /* 넓히기가 실제로 문 것 — 새 축 포함 전수. */
  const { WAVE_ARTBOARDS } = await import('../comp-coverage-matrix.mjs');
  const sw = sweep(WAVE_ARTBOARDS);
  const hits = sw.filter((r) => r.rows.length);
  const derivedHits = sw.flatMap((r) => r.derived.map((d) => ({ seq: r.seq, file: r.file, ...d })));

  console.log('### ⓐ 새로 보이는 실물\n');
  console.log('| 회차 | 축 | 무엇 |');
  console.log('|---|---|---|');
  for (const d of derivedHits) console.log(`| \`${String(d.seq).padStart(4, '0')}\` | 파생 산출 | ${d.why} |`);
  if (!derivedHits.length) console.log('| — | — | 없음 |');
  console.log('');
  const caught220 = derivedHits.some((d) => d.seq === 220);
  const caught222 = derivedHits.some((d) => d.seq === 222);
  console.log(`★**\`0220\` 이 잡히나**: ${caught220 ? '**잡힌다**' : '★안 잡힌다 — 축이 아직 좁다(그것이 값이다)'}`);
  console.log(`★**\`0222\`(예외를 적은 발주)가 안 잡히나**: ${caught222 ? '★잡힌다 — 예외를 못 읽는다' : '**안 잡힌다**(예외를 읽는다)'}`);
  console.log('');

  console.log('### ⓑ 오탐 — 읽어서 확인 · ⛔끄지 않고 등재\n');
  console.log('| 회차 | 축 | 사유 | 지금 |');
  console.log('|---|---|---|---|');
  for (const f of WIDEN_FALSE) {
    console.log(`| \`${String(f.seq).padStart(4, '0')}\` | ${f.kind} | ${f.why} | ${f.resolved ? '**잣대로 해소**' : '남음' } |`);
  }
  console.log('');

  console.log('### ⓒ 여전히 못 봄 — 그 이유\n');
  for (const b of BLIND) console.log(`- ${b}`);
  console.log('');
  console.log(`- ★**행 0 인 발주 ${nowBlind.length}** — 조건도 금지도 못 읽는다`
    + `(${nowBlind.slice(0, 8).map((r) => String(r.seq).padStart(4, '0')).join(' · ')}${nowBlind.length > 8 ? ' …' : ''}).`);
  console.log('- ★**「같은 도착」 창은 어림이다**(앞뒤 200자) — 장 이름이 그 밖에 있으면 못 문다.');
  console.log('- ★**예외 단서의 범위도 어림이다**(이름 앞뒤 창) — 넓게 적힌 예외는 놓칠 수 있다.');
  console.log('');
  say('충돌 있는 회차', hits.length);
  say('★파생 산출 축이 문 것', derivedHits.length);
  say('등재된 오탐', `${WIDEN_FALSE.length}(해소 ${WIDEN_FALSE.filter((f) => f.resolved).length})`);
  say('아는 파생 산출', DERIVED.map((d) => d.what).join(' · '));
}
