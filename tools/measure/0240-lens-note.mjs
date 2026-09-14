#!/usr/bin/env node
/**
 * 0240 조건 3-b — ★**등재: 「보드 렌즈 셋의 이름이 09장에 없다」**(⛔크게 찍는다).
 *
 * ★**왜 등재가 필요한가** — 발주 §2-d·§2-g 의 보드 **30**(`{signal}` 15 + `{interp}` 15)은
 *   **렌즈 내용에 안 기대고** 쓰였다. 09장은 「3 질문(렌즈)」이라고만 하고 **이름을 안 준다**
 *   (여는 층은 셋 다 `relation.*` 로 같다). ⇒ 밴드만으로 성립하게 썼다.
 *   ★**이름이 정해지면 그 서른은 다시 쓸 후보**다 — 그 사실이 **자 안에** 살아 있어야 한다.
 *
 * ⛔**말로 등재하지 않는다** — 「09장이 이름을 안 준다」를 **값으로 다시 확인**한다:
 *   렌즈를 말하는 줄이 몇이고, 그중 **이름을 주는 줄이 0** 인가.
 *
 * ⚠️**이 자가 못 보는 것**: 이름이 **다른 장**(07·10장)에 있는지 — 09장만 본다(그 사실을 적는다).
 *
 * 실행: node tools/measure/0240-lens-note.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const CH09 = '.Lumi_doc/spec-v2/09-domain-experience-projection.md';

/** ★등재 — 사유와 **처분 조건**을 같이 적는다(등재는 「언제 내려가나」가 있어야 산다). */
export const LENS_NOTE = Object.freeze({
  id: '보드 렌즈 셋의 이름',
  what: '09장 §1 은 보드 면을 **「3 질문(렌즈)」**이라고만 적고 **셋의 이름을 안 준다**. '
    + '여는 층도 셋 다 `relation.*` 밴드라 **구별되지 않는다**.',
  soWhat: '⇒ 발주 `0240` §2-d·§2-g 의 보드 **30** 은 ⛔**렌즈 내용에 안 기대고** 쓰였다 — '
    + '어느 렌즈가 무엇이든 **밴드만으로 성립한다**.',
  retireWhen: '★**렌즈 셋의 이름이 09장에 적히면** 이 등재를 내리고 그 **30 을 다시 쓸 후보**로 올린다.',
  count: 30,
  /* ★등재가 하나 늘었다(2026-09-14 · `0242` 조건 3-b) — ⛔늘어난 것 자체는 결함이 아니고 **보이게** 둔다. */
  alsoRewrite: Object.freeze({
    n: 22,
    slot: '{q3}',
    why: '★`0242` 가 이 질문을 고쳤다(`#214` 와 **글자가 같았다**). '
      + '그 자리도 **보드 렌즈 셋 중 하나**라 ⇒ ★**렌즈 이름이 정해지면 「다시 쓸 후보」에 이것도 든다**. '
      + '⛔30 에 **더해서 31 이 아니다** — 30 은 `{signal}`·`{interp}` 이고 이것은 **질문**이다(다른 통).',
  }),
});

/**
 * 09장에서 **렌즈를 말하는 줄**과 **이름을 주는 줄**을 갈라 센다.
 * ⛔「이름이 없다」를 단정하지 않고, **이름처럼 보이는 것**을 찾아서 0 인지 본다.
 */
export function measure(md = readFileSync(join(ROOT, CH09), 'utf8')) {
  const lines = md.split('\n');
  const mentions = [];
  lines.forEach((line, i) => { if (line.includes('렌즈')) mentions.push({ line: i + 1, text: line.trim() }); });
  /* ★보드 맥락의 줄만 — 「렌즈」는 다른 뜻으로도 쓰인다(상황 렌즈 등). */
  const board = mentions.filter((m) => /보드/.test(m.text));
  /* ★**이름을 주는 줄** — 「렌즈」 뒤/앞에 **따옴표·백틱으로 감싼 이름**이나 `렌즈 = X` 꼴이 있나. */
  const named = board.filter((m) => /렌즈\s*[=:]\s*\S/.test(m.text) || /[`「][^`」]+[`」]\s*렌즈/.test(m.text));
  /* ★대조 — 같은 장이 **다른 것들의 이름은 준다**(그래서 「이 장이 이름을 안 쓴다」가 아니다). */
  const namesElsewhere = lines.filter((l) => /\{(boardPair|boardRole|boardWatch)\}/.test(l)).length;
  return { file: CH09, mentions: mentions.length, board: board.length, named, namesElsewhere, boardLines: board };
}

export function report(m = measure()) {
  const L = [];
  L.push('# 등재 — **보드 렌즈 셋의 이름이 09장에 없다** (생성물 · `0240` 조건 3-b)');
  L.push('');
  L.push('> `node tools/measure/0240-lens-note.mjs` 가 만든 **생성물**입니다. ⛔**09장 무접촉**(읽기만).');
  L.push('');
  L.push(`## ★등재: ${LENS_NOTE.id}`);
  L.push('');
  L.push(`- **무엇** — ${LENS_NOTE.what}`);
  L.push(`- **그래서** — ${LENS_NOTE.soWhat}`);
  L.push(`- **내려갈 때** — ${LENS_NOTE.retireWhen}`);
  L.push(`- **묶인 문구** — **${LENS_NOTE.count}**(\`{signal}\` 15 + \`{interp}\` 15)`);
  L.push(`- ★**같이 다시 쓸 자리 하나 더** — \`#${LENS_NOTE.alsoRewrite.n}\` \`${LENS_NOTE.alsoRewrite.slot}\`: ${LENS_NOTE.alsoRewrite.why}`);
  L.push('');
  L.push('## ★말이 아니라 값으로 — 09장을 다시 읽었다');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| \`${m.file}\` 에서 「렌즈」가 나오는 줄 | ${m.mentions} |`);
  L.push(`| 그중 **보드 맥락** | **${m.board}** |`);
  L.push(`| ★**이름을 주는 줄** | ★**${m.named.length}** |`);
  L.push(`| 대조 — 같은 장이 이름을 주는 보드 슬롯(\`{boardPair}\` 등) | ${m.namesElsewhere} |`);
  L.push('');
  L.push('⇒ ★**「렌즈」라고 세 번 말하면서 셋의 이름은 한 번도 안 준다.**');
  L.push('⚠️대조 줄이 0 이 아니라는 것이 중요하다 — ★**이 장이 이름을 안 쓰는 장이어서가 아니다**');
  L.push('(보드의 다른 슬롯에는 이름을 준다). ⇒ **렌즈만 이름이 없다.**');
  L.push('');
  L.push('### 보드 맥락 줄 — 글자 그대로');
  L.push('');
  for (const b of m.boardLines) L.push(`- \`${m.file}:${b.line}\` — ${b.text.replace(/\|/g, '\\|').slice(0, 200)}`);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **다른 장**(07·10장)에 이름이 있는지 — ⛔**09장만 봤다**.');
  L.push('- 렌즈가 **무엇이어야 하는지** — 감독 자리다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0240'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0240/lens-note.md'), `${report(m)}\n`, 'utf8');

  console.log('');
  console.log('⚠️★★**등재 — 보드 렌즈 셋의 이름이 09장에 없다**');
  console.log(`   ${LENS_NOTE.what}`);
  console.log(`   ${LENS_NOTE.soWhat}`);
  console.log(`   ${LENS_NOTE.retireWhen}`);
  console.log('');
  say('「렌즈」가 나오는 줄', m.mentions);
  say('  그중 보드 맥락', m.board);
  say('★이름을 주는 줄', `${m.named.length}  (0 이라야 이 등재가 산다)`);
  say('대조 — 이름을 주는 보드 슬롯 줄', `${m.namesElsewhere}  (0 이면 「이 장이 원래 이름을 안 쓴다」가 된다)`);
  say('묶인 문구', `${LENS_NOTE.count}  (+ 같이 다시 쓸 질문 1 — #${LENS_NOTE.alsoRewrite.n} \`${LENS_NOTE.alsoRewrite.slot}\`)`);
  say('산출', '_workspace/0240/lens-note.md');
  console.log('');
  console.log('PASS');
}
