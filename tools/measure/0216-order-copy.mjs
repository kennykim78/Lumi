/**
 * 0216 — **발주 §2 의 문구 66 을 파싱한다**(⛔손으로 옮겨 적지 않는다).
 *
 * ★왜 파싱인가 — 발주가 「**한 글자도 고치지 마라**」라고 했다. 손으로 옮기면 **옮기다 틀린다**
 *   (이 저장소가 겪은 부류: 한글 인용·백틱·제어문자). ⇒ 감독 파일을 **읽어서** 값으로 쓴다.
 *   그러면 「고쳤나」는 물을 필요가 없고 **「같은 바이트인가」**만 물으면 된다(테스트가 그것을 든다).
 *
 * 파싱 대상 넷:
 *   §2-a 타로 ⓒ 8   — `| \`키\` | 수리본 |`
 *   §2-b `display.head` 22 — `| 번호 | 카드 | 문장 |`  (★번호 → id 는 **코드가 잇는다** · 못 이으면 던진다)
 *   §2-c 리추얼 `lines` 3 — `| \`키\` | 수리본 |`  (팩에 안 쓴다 · 이식 표에만)
 *   §2-d 리포트 33  — `**\`{슬롯}\` N**` 다음의 번호 목록
 *
 * ⚠️★**안 보는 것**: 문장이 **좋은가**(감독 자리) · 오탈자(보이면 값으로 묻는다 · 고치지 않는다) ·
 *   vi(없다) · 발주 §2 밖의 문장(있으면 안 가져온다 — 이 자는 네 자리만 안다).
 *
 * @module tools/measure/0216-order-copy
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJOR_IDS } from '../../engine/tarot2/ontology.js';
import { FAVOR_BANDS } from '../../engine/yongshin.js';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const ORDER = join(ROOT, '.Lumi_doc', 'supervisor', '0216-order-meaning-and-display-are-two-things.md');

const src = () => readFileSync(ORDER, 'utf8');
/** `## 2-x.` 절 하나를 잘라 낸다. 없으면 던진다(폴백 금지). */
function section(md, head) {
  const i = md.indexOf(head);
  if (i < 0) throw new Error(`0216-order-copy: 절을 못 찾았다 — ${head}`);
  const rest = md.slice(i + head.length);
  const j = rest.search(/\n### |\n## /);
  return j < 0 ? rest : rest.slice(0, j);
}
const rows = (sec) => sec.split('\n').filter((l) => /^\|/.test(l)).slice(2)
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

/** §2-a — 타로 ⓒ 8 수리본. */
export function tarotRepairs(md = src()) {
  const out = new Map();
  for (const r of rows(section(md, '### 2-a.'))) {
    const key = (r[0].match(/`([^`]+)`/) || [])[1];
    if (!key) throw new Error(`0216-order-copy: §2-a 키를 못 읽었다 — ${r[0]}`);
    out.set(key, r[1]);
  }
  return out;
}

/**
 * §2-b — `display.head` 22. ★번호 → 카드 id 는 **`MAJOR_IDS` 가 잇는다**(08장 순서).
 * ⛔못 이으면 **던진다**(발주: 「못 잇는 번호가 있으면 값으로 보고한다 · 멋대로 잇지 마라」).
 */
export function displayHeads(md = src()) {
  const out = new Map();
  const unmatched = [];
  for (const r of rows(section(md, '### 2-b.'))) {
    const n = Number(r[0]);
    if (!Number.isInteger(n) || n < 0 || n >= MAJOR_IDS.length) { unmatched.push(r[0]); continue; }
    out.set(`tarot.${MAJOR_IDS[n]}.display.head`, { text: r[2], number: n, label: r[1] });
  }
  return { heads: out, unmatched };
}

/** §2-c — 리추얼 `lines` 3 수리본(팩에 **안 쓴다** · 이식 표에만). */
export function ritualLineRepairs(md = src()) {
  const out = new Map();
  for (const r of rows(section(md, '### 2-c.'))) {
    const key = (r[0].match(/`([^`]+)`/) || [])[1];
    if (!key) throw new Error(`0216-order-copy: §2-c 키를 못 읽었다 — ${r[0]}`);
    out.set(key, r[1]);
  }
  return out;
}

/**
 * §2-d — 리포트 33. 머리 `**\`{슬롯}\` N**` 아래의 번호 목록.
 *
 * ★갈래 이름은 **줄이 스스로 말할 때만** 쓴다: 줄 앞의 백틱 토큰이 ASCII 식별자면 그것을,
 *   아니면 **자리 번호**를 쓴다. `{r_today}` 만 예외로 **엔진 밴드 id**(발주가 「05장 favor 5단의 실제
 *   밴드 id」라고 못박았다). ⇒ 지어낸 이름 0 · 자리 번호로 간 수를 센다.
 */
export function reportLines(md = src()) {
  const sec = section(md, '### 2-d.');
  const lines = sec.split('\n');
  const out = new Map();
  let positional = 0;
  let cur = null;
  let seen = 0;
  for (const l of lines) {
    const head = l.match(/^\*\*`\{(r_[a-z]+)\}`\s*(\d+)\*\*/);
    if (head) { cur = { slot: head[1], n: Number(head[2]) }; seen = 0; continue; }
    const item = l.match(/^(\d+)\.\s+(.*)$/);
    if (!item || !cur) continue;
    seen += 1;
    let body = item[2];
    let name = String(seen);
    const tok = body.match(/^`([^`]+)`\s*—\s*(.*)$/);
    if (tok && /^[A-Za-z][\w-]*$/.test(tok[1])) { name = tok[1]; body = tok[2]; }
    else if (cur.slot === 'r_today') name = FAVOR_BANDS[seen - 1].band;   // 발주가 지정한 예외
    else positional += 1;
    out.set(`report.${cur.slot}.${name}`, body);
  }
  return { lines: out, positional };
}

/** 네 자리를 한 번에. */
export function orderCopy(md = src()) {
  const { heads, unmatched } = displayHeads(md);
  const { lines, positional } = reportLines(md);
  return { tarot: tarotRepairs(md), heads, unmatched, ritual: ritualLineRepairs(md), report: lines, positional };
}

if (process.argv[1] && process.argv[1].endsWith('0216-order-copy.mjs')) {
  const c = orderCopy();
  const say = (k, v) => console.log(`${k.padEnd(26)} ${v}`);
  say('§2-a 타로 수리', c.tarot.size);
  say('§2-b display.head', `${c.heads.size} · 못 이은 번호 ${c.unmatched.length}`);
  say('§2-c 리추얼 lines', c.ritual.size);
  say('§2-d 리포트', `${c.report.size} · 자리 번호로 간 것 ${c.positional}`);
  say('합', c.tarot.size + c.heads.size + c.ritual.size + c.report.size);
  console.log('');
  for (const [k, v] of c.report) console.log(`  ${k.padEnd(34)} ${v.slice(0, 46)}`);
}
