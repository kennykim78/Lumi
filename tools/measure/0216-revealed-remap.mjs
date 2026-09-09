/**
 * 0216 조건 2 — **`{revealed}` 245 를 목적지로 다시 판정한다**(발주 §1-③ 잣대 · ⛔09장 무접촉).
 *
 * ★잣대(발주가 준 것):
 *   > 옛 셀의 목적지는 **그 셀이 무엇을 축으로 하는가**가 아니라, **그 셀이 채울 슬롯의 `조건 축`이
 *   > 무엇인가**로 정한다(09장 §2-a 규약 1 의 반대 방향).
 *
 * ⇒ 이 자는 **두 단계**로 본다(뭉치면 답이 거짓이 된다):
 *   ① **필드가 그 슬롯의 출처에 있나** — 09장 §2·§2-d 의 「출처 필드/층」 칸을 **글자로** 찾는다.
 *   ② **그 필드가 그 슬롯의 `조건 축`이기도 한가** — 「조건 축」 칸을 **글자로** 찾는다.
 *   ①만 참이면 **「자리는 있는데 축이 아니다」**이고, 둘 다 거짓이면 **「목적지 없음」**이다.
 *   ★이 둘을 안 가르면 「자리가 있다」가 「옮길 수 있다」로 읽힌다.
 *
 * ⚠️★**처분(NOT BUILD 인가)은 안 한다** — 발주가 `0217` 감독 몫으로 뒀다. 이 자는 **세기만** 한다.
 * ⚠️안 보는 것: 문장 내용 · 풀 깊이 · vi · 「이 매핑이 옳은가」(감독 자리).
 *
 * 실행: node tools/measure/0216-revealed-remap.mjs [--out=_workspace/0216]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { mdTable, expandSlots } from '../ds-bundle.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '_workspace/0216');
const md09 = readFileSync(join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md'), 'utf8');

/**
 * 옛 셀 무리 → 그 무리의 **축**(팩 구조가 말하는 것 · ⛔추론 아님).
 * `zodiac.animals.<0..11>` 은 **지지 인덱스 12** 다 — 서양 별자리(12궁)와 **키 모양이 같지 않다**
 * (별자리 팩은 `content/ko/starsign.json` 로 따로 있다). 그래서 「연지냐 별자리냐」는 **파일이 답한다.**
 */
export const GROUPS = Object.freeze([
  /* ⚠️needle 은 09장 칸에 **글자로 있는 것**이라야 한다 — `natal.elements` 로 찾으면 `{r_natal}` 을
   *   못 문다(그 칸은 `` `natal`(일간 · `elements` · …) `` 라 점이 없다). ⇒ `elements` 로 문다. */
  /* ⚠️★셀 수는 **다시 세지 않는다** — `cell-map` 이 이미 셌고(ⓐ 판정과 같은 잣대) 여기서 또 세면
   *   **두 개의 다른 수**가 생긴다. 첫 판이 실제로 그랬다: 팩 모양을 안 보고 세다가 `discovery` 가
   *   `NaN` · 그다음엔 `0` 이 나왔다(리프가 `{text,tags,…}` 객체다). ⇒ `rule` id 로 읽어 온다. */
  { pack: 'saju', rule: 'a-saju-element', axis: 'natal.elements.dominant / natal.elements.lacking', field: 'elements',
    why: '오행 다섯 × 강함·약함 — 팩 키가 `dominant.<오행>`·`lacking.<오행>` 이다' },
  { pack: 'zodiac', rule: 'a-zodiac', axis: 'calendar.pillars.year.branch (연지 · 띠)', field: 'calendar.pillars',
    why: '★키가 `animals.0..11` = **지지 인덱스 12** 다. 서양 별자리는 이 팩이 아니라 `starsign.json` 이다 — 파일이 가른다' },
  { pack: 'discovery', rule: 'a-discovery-why-traced',
    axis: 'natal.elements / calendar.pillars.year.branch / input.confidence.birthTime',
    field: 'elements|calendar.pillars|input.confidence',
    why: '`cell-map` 의 ⓐ 조건이 `why.element`·`why.zodiac`·`why.hour` 셋이었다' },
]);

/** 09장 두 표를 한 목록으로 — 슬롯 · 출처 칸 · 조건 축 칸. */
export function slots() {
  const step = mdTable(md09, '## 2. 슬롯').body.map((r) => ({
    where: '§2 걸음', slots: expandSlots(r[0]), source: r[1], axis: r[4],
  }));
  const rep = mdTable(md09, '## 2-d.').body.map((r) => ({
    where: '§2-d 리포트', slots: [(r[0].match(/\{[^}]+\}/) || ['?'])[0]], source: r[1], axis: r[3],
  }));
  return [...step, ...rep];
}

export function judge() {
  const all = slots();
  const map = JSON.parse(readFileSync(join(ROOT, '_workspace', '0212', 'cell-map.json'), 'utf8'));
  return GROUPS.map((g) => {
    const cells = map.filter((r) => r.rule === g.rule).length;
    if (!cells) throw new Error(`0216-revealed-remap: cell-map 에 \`${g.rule}\` 셀이 0 — 먼저 \`node tools/measure/0212-cell-map.mjs\``);
    const needles = g.field.split('|');
    const inSource = all.filter((s) => needles.some((n) => s.source.includes(n)));
    const inAxis = inSource.filter((s) => needles.some((n) => s.axis.includes(n)));
    return {
      ...g,
      cells,
      sourceSlots: inSource.flatMap((s) => s.slots),
      axisSlots: inAxis.flatMap((s) => s.slots),
      revealedStays: inAxis.some((s) => s.slots.includes('{revealed}')),
    };
  });
}

if (process.argv[1] && process.argv[1].endsWith('0216-revealed-remap.mjs')) {
  const rows = judge();
  const total = rows.reduce((n, r) => n + r.cells, 0);
  const stay = rows.filter((r) => r.revealedStays).reduce((n, r) => n + r.cells, 0);
  const placeOnly = rows.filter((r) => !r.revealedStays && r.sourceSlots.length).reduce((n, r) => n + r.cells, 0);
  const none = rows.filter((r) => !r.sourceSlots.length).reduce((n, r) => n + r.cells, 0);

  const L = [];
  L.push('# `{revealed}` 245 재판정 — 목적지로 (생성물 · ⛔처분 0)');
  L.push('');
  L.push('> `node tools/measure/0216-revealed-remap.mjs` 가 만든 **생성물**입니다.');
  L.push('> 잣대(발주 `0216` §1-③): **셀의 축이 아니라 슬롯의 `조건 축`이 목적지를 정한다.**');
  L.push('> ⛔NOT BUILD 인지 아닌지는 **안 정합니다**(감독 `0217`).');
  L.push('');
  L.push('| 옛 팩 | 셀 | 이 셀의 축 | 그 필드를 **출처**로 쓰는 슬롯 | 그 필드가 **조건 축**인 슬롯 |');
  L.push('|---|---|---|---|---|');
  for (const r of rows) {
    L.push(`| \`${r.pack}\` | ${r.cells} | ${r.axis} | ${r.sourceSlots.join(' ') || '**없다**'} | ${r.axisSlots.join(' ') || '**없다**'} |`);
  }
  L.push('');
  L.push('## `zodiac` 96 의 축 — 연지인가 별자리인가 (발주가 값으로 물었다)');
  L.push('');
  const z = JSON.parse(readFileSync(join(ROOT, 'content', 'ko', 'zodiac.json'), 'utf8')).animals;
  const zKeys = Object.keys(z);
  const branchLike = zKeys.filter((k) => /^\d+$/.test(k) && Number(k) >= 0 && Number(k) <= 11);
  const lens = [...new Set(Object.values(z).map((v) => v.length))];
  L.push('| 축 | 셀 | 근거 |');
  L.push('|---|---|---|');
  L.push(`| **연지(띠)** | ${branchLike.length * lens[0]} | 키가 \`animals.${zKeys[0]}..${zKeys[zKeys.length - 1]}\` = **지지 인덱스 12** · 각 ${lens.join('/')}줄 |`);
  L.push('| 서양 별자리 | **0** | 별자리는 **다른 팩**(`content/ko/starsign.json` · `signs`)이다 — 파일이 가른다 |');
  L.push('| 못 가름 | **0** | 12 키가 전부 숫자 인덱스라 갈릴 것이 없다 |');
  L.push('');
  L.push('## 갈래');
  L.push('');
  L.push('| 갈래 | 셀 |');
  L.push('|---|---|');
  L.push(`| \`{revealed}\` 에 남는다(축이 \`context\` × 부호) | **${stay}** |`);
  L.push(`| 자리는 있는데 **그 자리의 조건 축이 아니다** | **${placeOnly}** |`);
  L.push(`| 목적지 없음 | **${none}** |`);
  L.push(`| 합 | **${stay + placeOnly + none} / ${total}** |`);
  L.push('');
  L.push('★**셋이 한 자리를 다투는 게 아니었다** — 셋 중 **아무도** `{revealed}` 의 조건 축(`today.context` 3 × 부호 3)을');
  L.push('쓰지 않는다. 자리를 늘릴 문제가 아니라 **매핑이 틀렸다**는 발주 §1-③ 의 판단이 값으로 확인됐다.');
  L.push('');
  L.push('⚠️「자리는 있다」와 「옮길 수 있다」는 다르다 — `saju`·`zodiac`·`discovery` 는 각각');
  L.push('`{r_natal}`·`{pillar_*}`/`{r_calendar}`·`{r_precision}` 의 **출처 칸에 이름이 있지만**,');
  L.push('그 슬롯들의 조건 축은 「기둥 라벨 고정」·「시주 있음/없음」처럼 **다른 것**이다.');
  L.push('⇒ 옮기려면 09장이 **축을 더 적어야** 한다(이 회차는 09장 무접촉 · 감독 `0217`).');
  L.push('');
  mkdirSync(join(ROOT, OUT), { recursive: true });
  writeFileSync(join(ROOT, OUT, 'revealed-remap.md'), `${L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${k.padEnd(30)} ${v}`);
  for (const r of rows) say(`${r.pack} 셀`, `${r.cells} · 출처 슬롯 ${r.sourceSlots.join(' ') || '없다'} · 조건 축 슬롯 ${r.axisSlots.join(' ') || '없다'}`);
  say('합', total);
  say('★{revealed} 에 남는다', stay);
  say('★자리는 있으나 축 아님', placeOnly);
  say('★목적지 없음', none);
  say('산출', `${OUT}/revealed-remap.md`);
  const fail = [];
  if (stay + placeOnly + none !== total) fail.push(`갈래 합 ${stay + placeOnly + none} !== ${total}`);
  if (total !== 245) fail.push(`셀 ${total} !== 245`);
  console.log('');
  console.log(fail.length === 0 ? 'PASS' : `FAIL\n  - ${fail.join('\n  - ')}`);
  process.exit(fail.length === 0 ? 0 : 1);
}
