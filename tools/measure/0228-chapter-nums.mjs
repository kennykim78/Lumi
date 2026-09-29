/**
 * 0228 조건 2 — ★**잠금이 장을 읽게 하는 공용 눈**.
 *
 * ★**왜** — 절대수를 잠그면 **장이 움직일 때 잠금이 썩는다**(`0221`→`0223`→`0225` 세 회차 자백 ·
 *   `0227` 이 전수로 셌다). 고치는 방향은 하나다: ★**수를 박지 말고 장에서 읽어라.**
 *
 * ⚠️★**「장을 읽는다」와 「내가 읽은 것을 다시 읽는다」는 다르다.** 자가 이미 판다면 그 값을 다시 비교하는 것은
 *   **순환**이다(같은 코드로 같은 답). ⇒ 여기서는 **원문을 따로 긁는다** — `declarations()` 파서와
 *   **다른 정규식**으로 같은 자리를 읽어, 두 길이 만나는지를 잠금이 볼 수 있게 한다.
 *
 * ⛔**모르면 던진다** — 못 찾으면 폴백으로 채우지 않는다(추측이 조용한 오답을 만든다).
 * ⛔장을 **고치지 않는다**(읽기만).
 *
 * ⚠️**이 자가 못 보는 것**: 장이 **옳은가**(감독 자리) · 산문으로만 적힌 수(굵은 표식이 없으면 못 문다) ·
 *   장이 **같은 수를 두 군데** 적었을 때 어느 쪽이 정본인가(첫 자리를 쓴다 — 그 사실을 적어 둔다).
 *
 * 실행: node tools/measure/0228-chapter-nums.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJOR_IDS, MEANING_AXES, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { chapterReach } from './0226-chapter-source.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const CH09 = join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md');

const read = (p) => readFileSync(p, 'utf8');

/** ⛔못 찾으면 던진다. `label` 은 터졌을 때 **어디를 고쳐야 하는지**를 말해 준다. */
export function pick(md, re, label) {
  const m = String(md).match(re);
  if (!m) throw new Error(`0228-chapter-nums: 09장에서 「${label}」를 못 읽었다 — 장의 문구가 바뀌었다(자를 맞춰라)`);
  return Number(m[1]);
}

/** ★09장이 **스스로 적은** 수. 파서와 다른 길로 긁는다. */
export function ch09(md = read(CH09)) {
  return {
    /** §2 슬롯 — 머리 표의 「§2 슬롯 **44**」 */
    stepSlots: pick(md, /§2 슬롯 \*\*(\d+)\*\*/, '§2 슬롯'),
    /** §2-d 리포트 면 슬롯 — 「리포트 면 슬롯 `{r_*}` — **12**」 */
    reportSlots: pick(md, /리포트 면 슬롯 `\{r_\*\}` — \*\*(\d+)\*\*/, '§2-d 리포트 슬롯'),
    /** §2-d 갈래 합 — 「갈래 합 **36**」 */
    reportBranches: pick(md, /갈래 합 \*\*(\d+)\*\*/, '§2-d 갈래 합'),
    /** §2 걸음 슬롯 예산 — 「걸음 슬롯 예산 230」 */
    stepBudget: pick(md, /걸음 슬롯 예산 (\d+)/, '걸음 슬롯 예산'),
  };
}

/**
 * ★`{final}` 칸의 **산수 세 토막** — 장이 자기 안에서 닫히는지까지 볼 수 있게 갈라 낸다.
 * 칸 원문: `` `agree` 3 × `favor` 5 = 15 **− 구조적 불가 2** = **13** ``
 */
export function finalCell(md = read(CH09)) {
  const line = String(md).split('\n').find((l) => /구조적 불가/.test(l) && /=\s*\*\*\d+\*\*/.test(l));
  if (!line) throw new Error('0228-chapter-nums: 09장에서 `{final}` 칸(구조적 불가)을 못 찾았다');
  return {
    grid: pick(line, /=\s*(\d+)\s*\*\*\s*−/, '{final} 곱(구조 빼기 전)'),
    impossible: pick(line, /구조적 불가\s*(\d+)/, '{final} 구조적 불가'),
    /** ★곱 밖 null 칸(`0317 §5 A` · 「+ (open × null) 1」) — favor null 이면 agree 는 언제나 open. 없으면 0(옛 장). */
    nulls: [...line.matchAll(/\((\w+) × null\) (\d+)/g)].reduce((n, m) => n + Number(m[2]), 0),
    /** ★**마지막** `= **N**` — 꼬리말이 붙어도 총계를 문다(`0222 §1` 의 그 규칙). */
    declared: Number([...line.matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => m[1]).pop()
      ?? (() => { throw new Error('0228-chapter-nums: `{final}` 선언(= **N**)을 못 읽었다'); })()),
    line,
  };
}

/** ★08장 §5 — 모양과 자리. 자리는 도달 표에서(`0226-chapter-source` 가 읽는다). */
export function ch08() {
  const seats = chapterReach().total;
  const shape = MAJOR_IDS.length * ORIENTATIONS.length * MEANING_AXES.length;
  return { shape, seats, dead: shape - seats, coreSeats: MAJOR_IDS.length * ORIENTATIONS.length };
}

if (isMain(import.meta.url)) {
  const a = ch09();
  const f = finalCell();
  const b = ch08();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('09장이 스스로 적은 수:');
  for (const [k, v] of Object.entries(a)) say(`  ${k}`, v);
  say('  슬롯 합(§2 + §2-d)', a.stepSlots + a.reportSlots);
  console.log('');
  console.log('`{final}` 칸의 산수:');
  say('  곱(구조 빼기 전)', f.grid);
  say('  구조적 불가', f.impossible);
  say('  곱 밖 null 칸', f.nulls);
  say('  ★선언', f.declared);
  say('  장이 자기 안에서 닫히나', f.grid - f.impossible + f.nulls === f.declared ? '닫힌다' : '⛔안 닫힌다');
  console.log('');
  console.log('08장 §5 — 모양과 자리:');
  say('  모양', b.shape);
  say('  ★자리', b.seats);
  say('  죽음', b.dead);
  say('  `core` 자리', b.coreSeats);
  console.log('');
  console.log('⚠️ 안 본 것: 장이 **옳은가**(감독 자리) · 산문으로만 적힌 수 · 같은 수가 두 군데일 때의 정본.');
  console.log('');
  console.log('PASS');
}
