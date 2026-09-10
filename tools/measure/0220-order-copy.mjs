/**
 * 0220 — **발주 §2 의 문구 8 을 파싱한다**(⛔손으로 옮겨 적지 않는다).
 *
 * ★왜 파싱인가 — 발주가 「**한 글자도 고치지 마라**」라고 했다. 손으로 옮기면 **옮기다 틀린다**.
 *   ⇒ 감독 파일을 **읽어서** 값으로 쓴다. 그러면 「고쳤나」는 물을 필요가 없고
 *   **「같은 바이트인가」**만 물으면 된다(`0216-order-copy` 와 같은 걸음).
 *
 * 파싱 대상 셋:
 *   §2-a 고침 2 — `| \`갈래\` | 새 문장 |`  → `report.r_judgment.<갈래>` **덮어쓴다**
 *   §2-b 신설 1 — 인용 블록 한 줄        → `report.r_today.<트레이스 상태 이름>` **신설**
 *   §2-c 교체 5 — 번호 목록 다섯          → `report.r_relation.<엔진 밴드 id>` (**3 을 지우고 5 를 넣는다**)
 *
 * ★★**접미(갈래 이름)는 이 파일이 정하지 않는다** — 발주가 출처를 못 박았다:
 *   · §2-b: 「트레이스의 **상태 이름**」 ⇒ `today.favor === null` 인 판의 `judgment.strength.band`.
 *     ⛔여기서 `'uncertain'` 이라고 **적어 두지 않는다** — 트레이스에서 읽는다(`branchNameForTodayNull`).
 *   · §2-c: 「07장·엔진의 **실제 밴드 id 다섯**」 ⇒ `engine/yongshin.js` 의 `FAVOR_BANDS` **배열 순서**.
 *     ⚠️05장 산문은 반대 방향(점수 오름차순)이다 — 자리 번호로 붙이면 다섯이 전부 뒤집힌다(`0219 §4-1`).
 *
 * ⚠️★**안 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(보이면 값으로 묻는다 · 고치지 않는다) ·
 *   문장 안의 마크업(`**…**`)을 **떼지 않는다** — 떼는 것도 「글자를 고치는 것」이다.
 *   (옛 팩에 이미 같은 부류가 셋 있다: `r_precision.3·4·5` 의 백틱.)
 *
 * @module tools/measure/0220-order-copy
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { FAVOR_BANDS } from '../../engine/yongshin.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const ORDER = join(ROOT, '.Lumi_doc', 'supervisor',
  '0220-order-verify-the-branches-before-i-write-one-hundred-ninety-eight.md');

const src = () => readFileSync(ORDER, 'utf8');

/** `### 2-x.` 절 하나를 잘라 낸다. 없으면 **던진다**(폴백 0). */
function section(md, head) {
  const i = md.indexOf(head);
  if (i < 0) throw new Error(`0220-order-copy: 절을 못 찾았다 — ${head}`);
  const rest = md.slice(i + head.length);
  const j = rest.search(/\n### |\n## |\n---/);
  return j < 0 ? rest : rest.slice(0, j);
}
const rows = (sec) => sec.split('\n').filter((l) => /^\|/.test(l)).slice(2)
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

/** §2-a — `{r_judgment}` 덮어쓰기 둘. */
export function judgmentFixes(md = src()) {
  const out = new Map();
  for (const r of rows(section(md, '### 2-a.'))) {
    const name = (r[0].match(/`([^`]+)`/) || [])[1];
    if (!name) throw new Error(`0220-order-copy: §2-a 갈래를 못 읽었다 — ${r[0]}`);
    out.set(`report.r_judgment.${name}`, r[1]);
  }
  if (out.size !== 2) throw new Error(`0220-order-copy: §2-a 는 둘이어야 한다 — ${out.size}`);
  return out;
}

/** §2-b — `{r_today}` 여섯째. **문장만** 낸다(접미는 트레이스가 준다). */
export function todayNullSentence(md = src()) {
  const sec = section(md, '### 2-b.');
  const quoted = sec.split('\n').filter((l) => /^>\s+\S/.test(l)).map((l) => l.replace(/^>\s+/, '').trim());
  if (quoted.length !== 1) throw new Error(`0220-order-copy: §2-b 인용 줄이 하나가 아니다 — ${quoted.length}`);
  return quoted[0];
}

/**
 * §2-c — `{r_relation}` 다섯. **좋음→걸림 순서**로 오고, 접미는 `FAVOR_BANDS` 배열 순서다.
 * ⛔번호를 이름으로 쓰지 않는다(자리 번호는 05장 산문 순서와 반대라 뒤집힌다).
 */
export function relationLines(md = src()) {
  const sec = section(md, '### 2-c.');
  const items = sec.split('\n').map((l) => l.match(/^(\d+)\.\s+(.*\S)\s*$/)).filter(Boolean);
  if (items.length !== FAVOR_BANDS.length) {
    throw new Error(`0220-order-copy: §2-c 는 ${FAVOR_BANDS.length} 줄이어야 한다 — ${items.length}`);
  }
  const out = new Map();
  items.forEach((m, i) => {
    if (Number(m[1]) !== i + 1) throw new Error(`0220-order-copy: §2-c 번호가 어긋난다 — ${m[1]}`);
    out.set(`report.r_relation.${FAVOR_BANDS[i].band}`, m[2]);
  });
  return out;
}

/**
 * ★**여섯째 갈래의 이름은 트레이스가 준다.** `today.favor === null` 인 판 하나를 받아
 * 그 판이 스스로 말하는 상태 이름을 돌려준다. ⛔없으면 **던진다**(추측으로 채우지 않는다).
 *
 * @param {object[]} traces 트레이스 여럿
 */
export function branchNameForTodayNull(traces) {
  const names = new Set();
  for (const t of traces) if (t.today.favor === null) names.add(t.judgment.strength.band);
  if (names.size === 0) throw new Error('0220-order-copy: `today.favor === null` 인 판이 표본에 없다 — 이름을 못 얻는다');
  if (names.size > 1) throw new Error(`0220-order-copy: 상태 이름이 하나가 아니다 — ${[...names].join(',')}`);
  return [...names][0];
}

/** ★`0216` 이 더 이상 소유하지 않는 자리 — 이 회차가 **덮어쓰거나 지운** 키. */
export function superseded(md = src()) {
  return {
    overwritten: [...judgmentFixes(md).keys()],                 // 덮어쓴 둘
    removed: ['report.r_relation.1', 'report.r_relation.2', 'report.r_relation.3'],  // 지운 셋
  };
}

/** 셋을 한 번에. `todayNullBranch` 는 호출부가 트레이스에서 얻어 넣는다. */
export function orderCopy0220(md = src()) {
  return { judgment: judgmentFixes(md), todayNull: todayNullSentence(md), relation: relationLines(md), superseded: superseded(md) };
}

if (process.argv[1] && process.argv[1].endsWith('0220-order-copy.mjs')) {
  const c = orderCopy0220();
  const say = (k, v) => console.log(`${String(k).padEnd(26)} ${v}`);
  say('§2-a 덮어쓰기', c.judgment.size);
  for (const [k, v] of c.judgment) console.log(`   ${k.padEnd(32)} ${v}`);
  say('§2-b 신설', 1);
  console.log(`   report.r_today.<트레이스 상태>   ${c.todayNull}`);
  say('§2-c 교체', c.relation.size);
  for (const [k, v] of c.relation) console.log(`   ${k.padEnd(32)} ${v}`);
  say('합', c.judgment.size + 1 + c.relation.size);
  say('지우는 자리', c.superseded.removed.join(' · '));
}
