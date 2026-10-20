/**
 * 0222 — **발주 §2-a 의 고침 넷을 파싱한다**(마크다운을 뗀 문장 · ⛔손으로 옮겨 적지 않는다).
 *
 * ★**왜 이 회차에 이 일이 생겼나** — `0216 §2-d` 가 갈래 이름을 `` `백틱` `` 으로 감싸 썼고,
 *   `0220 §2-a` 가 문장 안에 `**강조**` 를 썼다. 그 **서식이 팩 값에 그대로 새어 들어갔다** —
 *   팩 값은 **화면에 그대로 나가는 문자열**인데. ⇒ 감독이 넷을 다시 써 줬다(뜻 무변경).
 *
 * ★★**키의 접미는 감독이 안 준다** — 발주가 `<calendar 윤달 갈래>` 처럼 **자리 표시**로 적었고
 *   「지금 팩에 있는 그것을 그대로 쓰라」고 했다. ⇒ 접미를 **팩에서 찾아 붙인다**:
 *     ① 자리 표시가 **접미 그 자체**면 그대로(`<eokbu>` → `eokbu`)
 *     ② 아니면 **지금 팩 값의 머리 라벨**로 잇는다(`` `calendar 윤달` — … `` 가 그 갈래라고 말한다)
 *   ⛔둘 다 아니면 **던진다**(발주: 「값이 안 붙으면 멈추고 물어라」). 자가 이름을 짓지 않는다.
 *
 * ⚠️안 보는 것: 문장이 **좋은가**(감독 자리) · 뜻이 정말 안 바뀌었나(사람이 읽을 일 — 자는 **글자만** 본다).
 *
 * @module tools/measure/0222-order-copy
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
/* ★④(`0364 §11-5`) — 키 표 사슬. ⚠️순환 import(`0295` → 이 파일 `markupIn`)다: 두 쪽 다 **함수 안에서만** 서로를 부른다(모듈 평가 때 0). */
import { keyAmendRows } from './0295-pack-amend.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
export const ORDER = join(ROOT, '.Lumi_doc', 'supervisor',
  '0222-order-my-denominator-was-wrong-and-my-ruler-could-not-see.md');
export const PACK_PATH = join(ROOT, 'content', 'ko', '_v2', 'report.json');

const src = () => readFileSync(ORDER, 'utf8');

function section(md, head) {
  const i = md.indexOf(head);
  if (i < 0) throw new Error(`0222-order-copy: 절을 못 찾았다 — ${head}`);
  const rest = md.slice(i + head.length);
  const j = rest.search(/\n### |\n## |\n---/);
  return j < 0 ? rest : rest.slice(0, j);
}
const rows = (sec) => sec.split('\n').filter((l) => /^\|/.test(l)).slice(2)
  .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

/** 자리 표시 `report.r_x.<이름>` 을 **지금 팩의 실제 키**로 잇는다. ⛔못 이으면 던진다. */
export function bindKey(placeholder, pack, newText = null) {
  const m = placeholder.match(/^`?(report\.[a-z_]+)\.<(.+?)>`?$/);
  if (!m) throw new Error(`0222-order-copy: 자리 표시를 못 읽었다 — ${placeholder}`);
  const [, prefix, nameRaw] = m;
  const name = nameRaw.replace(/\s*갈래$/, '').trim();
  const mine = Object.keys(pack).filter((k) => k.startsWith(`${prefix}.`));

  // ① 자리 표시가 접미 그 자체인가(`<eokbu>`)
  if (`${prefix}.${name}` in pack) return `${prefix}.${name}`;

  // ② 지금 팩 값의 **머리 라벨**로 잇는다 — 값이 스스로 「나는 이 갈래다」라고 말한다
  const byLabel = mine.filter((k) => new RegExp(`^\`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\``).test(pack[k]));
  if (byLabel.length === 1) return byLabel[0];

  /* ③ ★**이미 고쳐진 팩**에서도 이어야 한다 — ②가 잇는 단서(머리 라벨)를 **이 고침이 지우기 때문**이다.
   *   ⇒ 한 번 돌면 ②가 죽는다(첫 판 실측: 두 번째 실행부터 「키를 못 이었다」로 터졌다).
   *   ★**잇는 단서를 그 일이 없애면, 그 이음은 멱등이 아니다.** 새 값과 **바이트로 같은** 자리로 잇는다. */
  if (newText) {
    const byValue = mine.filter((k) => pack[k] === newText);
    if (byValue.length === 1) return byValue[0];
  }

  /* ④ ★★**잇는 단서를 뒤 키 표가 지웠으면 그 키 표의 「지금」 칸으로 잇는다**(2026-10-20 · `0364 §11-5`).
   *   ③ 은 「이 고침이 단서를 지운」 경우다 — 그 뒤 **다른 발주의 키 표**(`0295-pack-amend` `KEY_AMEND_ORDERS`)가
   *   같은 자리를 다시 갈면 팩 값이 새 값과도 달라져 ②·③ 둘 다 죽는다(`0364 §11-3` 이 `report.r_precision.3` 을 갈았다).
   *   ⇒ 키 표 줄 가운데 **「지금」 칸이 이 고침의 새 값과 바이트로 같은** 줄이 그 자리다(③ 멱등의 같은 원리 — 사슬의 다음 고리).
   *   ⛔정확히 하나여야 한다 — 둘 이상이면 던진다(어느 자리인지 모르는 채 고르지 않는다) · 0 이면 아래로(던진다). */
  if (newText) {
    const chained = keyAmendRows().filter((r) => r.was === newText && r.key.startsWith(`${prefix}.`));
    if (chained.length > 1) {
      throw new Error(`0222-order-copy: 키 표 「지금」 칸이 이 새 값과 같은 줄이 ${chained.length} 개다 — ${chained.map((r) => `${r.order} ${r.key}`).join(' · ')}`);
    }
    if (chained.length === 1 && chained[0].key in pack) return chained[0].key;
  }

  throw new Error(`0222-order-copy: 키를 못 이었다 — ${placeholder}`
    + ` (라벨 후보 ${byLabel.length}). ★멈추고 물어라 — 자가 이름을 짓지 않는다`);
}

/** §2-a — 고침 넷. `Map(실제 키 → 새 값)`. */
export function markdownFixes(md = src(), pack = JSON.parse(readFileSync(PACK_PATH, 'utf8'))) {
  const out = new Map();
  for (const r of rows(section(md, '### 2-a.'))) {
    const key = bindKey(r[0], pack, r[1]);
    if (out.has(key)) throw new Error(`0222-order-copy: 같은 키가 두 번 — ${key}`);
    out.set(key, r[1]);
  }
  if (out.size !== 4) throw new Error(`0222-order-copy: §2-a 는 넷이어야 한다 — ${out.size}`);
  return out;
}

/**
 * ★**앞 회차가 더 이상 소유하지 않는 자리** — `0222` 가 덮어쓴 키.
 * ⛔목록을 앞 회차 시험에 **손으로 베끼지 않는다**(사본이 썩는다 · `VERDICTS` 사고) — 여기서 받아 간다.
 */
export const superseded = (pack = JSON.parse(readFileSync(PACK_PATH, 'utf8'))) => [...markdownFixes(src(), pack).keys()];

/** ★값에 **서식이 남아 있나** — 팩 값 전수를 보는 잣대(조건 2-a 잠금이 이것을 든다). */
export const MARKUP_RE = /[*_`★⛔]/;
export const markupIn = (pack) => Object.entries(pack)
  .filter(([, v]) => typeof v === 'string' && MARKUP_RE.test(v))
  .map(([k, v]) => ({ key: k, text: v, marks: [...new Set(v.match(new RegExp(MARKUP_RE, 'g')) || [])] }));

if (process.argv[1] && process.argv[1].endsWith('0222-order-copy.mjs')) {
  const pack = JSON.parse(readFileSync(PACK_PATH, 'utf8'));
  const fixes = markdownFixes(src(), pack);
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  say('§2-a 고침', fixes.size);
  for (const [k, v] of fixes) {
    console.log(`   ${k}`);
    console.log(`     전: ${pack[k]}`);
    console.log(`     후: ${v}`);
  }
  console.log('');
  say('지금 팩에 서식 든 자리', markupIn(pack).length);
}
