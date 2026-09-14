/**
 * 0232 조건 1 — ★**`today` 면 읽기표**(감독이 `flow` 를 판단할 입력 · ⛔문장 0 · ⛔고치지 않는다).
 *
 * ★**왜** — 08장 §5 ⚠️미지는 「`today` 면이 22 중 12 장에서 `core` 를 쓰는 것이 **얼마나 밋밋한가**」이고
 *   그건 **읽어 봐야 안다**. `0230` 이 62 를 앉혀 뜻 자리 106 이 다 찼으니 **이제 읽을 수 있다**.
 *
 * ★**표 열**(발주가 정한 그대로): 번호 · id · `display.name` · `theme` 주/부 · ★뜻 축 · ★`weight` ·
 *   ★`up` 문장 전문 · ★`rev` 문장 전문 · ★**그 문장이 어디서 왔나**(ⓐ 이식 / ⓒ 수리 `0216` / 집필 `0230`).
 *
 * ★**밋밋함의 값 하나**(발주가 시킨 그것): `core` 12 장의 문장이 **「면 무관」인가** —
 *   면을 가리키는 낱말이 든 문장 **몇** · 든 것과 안 든 것의 **목록**.
 *   ⛔**뜻을 판정하지 않는다.** ★**잣대는 낱말이지만 판정은 아니다** — 낱말 잣대는 **후보**를 낼 뿐이다
 *   (`0225` 4-b 가 가르친 그것). 감독이 **문장을 읽고** 정한다.
 *
 * ⚠️★**이 자가 못 보는 것**(먼저 적는다):
 *   · **문장이 좋은가 · 뜻이 겹치나** — 낱말로는 못 본다(감독 자리).
 *   · 낱말 잣대는 **조사·활용**에 약하다(`일`·`사이` 는 짧아 다른 낱말 안에 든다) ⇒ **경계를 붙이고 목록을 적는다**.
 *   · `vi` · 다른 면(`lover`·`work`·`friend`·`couple`)의 문장은 **이 표 밖**이다.
 *
 * 실행: node tools/measure/0232-today-face.mjs [--out=_workspace/0232]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { MAJORS, ORIENTATIONS } from '../../engine/tarot2/ontology.js';
import { themeFor } from '../../engine/tarot2/spread.js';
import { copy as order0230 } from './0230-order-copy.mjs';
import { CONFIRMED_C } from './0210-tarot-keymap.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const PACK = join(ROOT, 'content', 'ko', '_v2', 'tarot.json');

/**
 * ★**면을 가리키는 낱말** — ⛔**판정이 아니라 후보 잣대**다.
 *   `lover`·`friend`·`couple` 면은 **둘 사이**를, `work` 면은 **일**을 가리킨다(08장 §5 `FACE_AXES`).
 *   ⚠️짧은 낱말은 다른 낱말 안에 든다(`일`←「일찍」·「하루 일과」 · `사이`←「사이다」) ⇒ **경계를 붙인다**.
 */
export const FACE_WORDS = Object.freeze([
  /* ⚠️★`사이` 는 **사이클·사이다** 안에 그대로 든다(실측: `world.up` 의 「한 **사이**클」이 걸렸다).
   *   이 저장소가 같은 형태를 여러 번 겪었다(`결`↔`연결` · `날`↔`만날지`) ⇒ **뒤에 글자가 이어지면 낱말이 아니다**.
   *   ⛔손 목록(`다`·`클`)로 막지 않는다 — 다음 낱말이 또 온다. **경계로** 막는다(조사는 허용). */
  { word: '사이', re: /사이(?![가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z]|$)|사이(?=[에의가를는와])/ },
  { word: '둘', re: /(?<![가-힣])둘(?![레])/ },
  { word: '상대', re: /상대/ },
  { word: '관계', re: /관계/ },
  { word: '서로', re: /서로/ },
  { word: '일', re: /(?<![가-힣])일(?:을|이|에|은|의|로|과|도)(?![가-힣])/ },
  { word: '직장', re: /직장/ },
  { word: '맡', re: /맡(?:으|아|기)/ },
  { word: '동료', re: /동료/ },
  { word: '결과', re: /결과/ },
]);

/** 그 문장에 든 면 낱말(없으면 빈 배열). */
export function faceWordsIn(text) {
  return FACE_WORDS.filter((w) => w.re.test(String(text))).map((w) => w.word);
}

/**
 * ★★**읽어서 뺀 것** — 잣대는 **후보**를 내고, **읽는 것은 사람**이다(`0225` 4-b · `0212` 선례).
 * ⛔여기 적힌 것은 **낱말이 맞지만 면을 가리키지 않는** 자리다. **사유를 적고 센다.**
 * ⚠️등재는 **근거를 확인**한다 — 그 문장에 실제로 그 낱말이 있어야 한다(없으면 던진다).
 */
export const READ_OUT = Object.freeze([
  {
    key: 'tarot.judgement.rev.core', word: '일',
    why: '「지난 **일**을 너무 자책하지 마세요」 — 「지난 사건」이지 **직무**가 아니다',
  },
]);

/**
 * ★★**등재에서 **내린** 자리 — 지우지 않고 **왜 내렸는지**를 남긴다**(`0233` 이 `E2`·`E4`·`X4` 에 한 그대로).
 * ⛔이 목록을 비우지 마라 — 비우면 **「그 자리가 후보였다」는 사실**이 사라진다.
 * ⚠️등재의 반대쪽도 **근거를 확인한다**: 그 키가 이제 **정말로 안 걸려야** 한다(`T6` 이 든다).
 */
export const RETIRED = Object.freeze([
  {
    key: 'tarot.justice.up.core', word: '결과', at: '0236',
    was: '「원인과 **결과**가 또렷하게 이어져요」 — 인과의 결과이지 **일의 성과**가 아니다',
    why: '★`0236` 조건 1 이 이 자리를 **다시 썼다**(「저울이 수평인 자리예요. 기울면 기운 만큼 보여요.」) '
      + '⇒ `결과` 라는 낱말이 **문장에서 사라져** 후보 자체가 안 된다. '
      + '★**잣대가 바뀐 것이 아니라 대상이 바뀌었다** — 그 둘을 가르려고 여기 남긴다',
  },
]);

/** 등재의 근거가 실재하나. ⛔없으면 던진다(손 등재가 썩는다). */
export function verifyReadOut(pack) {
  for (const r of READ_OUT) {
    const text = pack[r.key];
    if (text === undefined) throw new Error(`0232-today-face: 등재한 키가 없다 — ${r.key}`);
    if (!faceWordsIn(text).includes(r.word)) {
      throw new Error(`0232-today-face: 등재 근거가 없다 — ${r.key} 에 \`${r.word}\` 가 안 걸린다(잣대가 바뀌었나)`);
    }
  }
  /* ★**내린 자리도 근거를 확인한다** — 「이제 안 걸린다」가 참이어야 내린 것이 맞다.
   *   아직 걸리면 **내리면 안 되는 것을 내린 것**이다(⛔조용히 넘기지 않는다). */
  for (const r of RETIRED) {
    const text = pack[r.key];
    if (text === undefined) throw new Error(`0232-today-face: 내린 키가 팩에 없다 — ${r.key}`);
    if (faceWordsIn(text).includes(r.word)) {
      throw new Error(`0232-today-face: 내렸는데 아직 걸린다 — ${r.key} 의 \`${r.word}\`(등재로 되돌려라)`);
    }
  }
  return READ_OUT.length;
}

/** ★문장의 출처 — ⓐ 이식(`0216`) / ⓒ 수리(`0216 §2-a`) / 집필(`0230 §2`). ⛔손으로 안 적는다. */
export function originOf(key, order = order0230()) {
  if (order.byKey.has(key)) return '집필 `0230`';
  const cKeys = new Set(CONFIRMED_C.map(([id, axis]) => `tarot.${id}.${axis === 'upright' ? 'up' : 'rev'}.core`));
  if (cKeys.has(key)) return 'ⓒ 수리 `0216`';
  return 'ⓐ 이식 `0216`';
}

export function rows() {
  const pack = JSON.parse(readFileSync(PACK, 'utf8'));
  const order = order0230();
  const need = (k) => {
    if (!(k in pack)) throw new Error(`0232-today-face: 팩에 ${k} 이 없다`);
    if (pack[k] === '') throw new Error(`0232-today-face: ${k} 이 비었다 — 62 가 다 안 앉았다`);
    return pack[k];
  };
  return MAJORS.map((c) => {
    const t = themeFor(c, 'today');
    const keyOf = (o) => `tarot.${c.id}.${o}.${t.axis}`;
    const up = need(keyOf('up'));
    const rev = need(keyOf('rev'));
    return {
      number: c.number,
      id: c.id,
      name: need(`tarot.${c.id}.display.name`),
      primary: c.theme.primary,
      secondary: c.theme.secondary,
      axis: t.axis,
      weight: t.weight,
      up,
      rev,
      origin: originOf(keyOf('up'), order),
      originRev: originOf(keyOf('rev'), order),
      faceUp: faceWordsIn(up),
      faceRev: faceWordsIn(rev),
    };
  }).sort((a, b) => a.number - b.number);
}

export function report() {
  const pack = JSON.parse(readFileSync(PACK, 'utf8'));
  verifyReadOut(pack);
  const rs = rows();
  const core = rs.filter((r) => r.axis === 'core');
  const self = rs.filter((r) => r.axis === 'self');
  const withWords = core.filter((r) => r.faceUp.length || r.faceRev.length);
  const without = core.filter((r) => !r.faceUp.length && !r.faceRev.length);
  /** ★후보에서 **읽어서 뺀 것**을 걷어 낸 나머지 = 「면을 실제로 가리키는」 문장. */
  const readOutKeys = new Set(READ_OUT.map((r) => r.key));
  const surviving = withWords.filter((r) => {
    const keys = ORIENTATIONS.map((o) => `tarot.${r.id}.${o}.${r.axis}`);
    return keys.some((k, i) => (i === 0 ? r.faceUp.length : r.faceRev.length) && !readOutKeys.has(k));
  });
  const origins = new Map();
  for (const r of rs) for (const o of [r.origin, r.originRev]) origins.set(o, (origins.get(o) || 0) + 1);

  const L = [];
  L.push('# `today` 면 읽기표 (생성물 · `0232` 조건 1)');
  L.push('');
  L.push('> `node tools/measure/0232-today-face.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> ⛔**문장 0**: 문장은 전부 팩에서 **그대로 옮긴 것**이고 이 자는 **한 글자도 안 만듭니다**.');
  L.push('> ★감독이 **08장 §5 ⚠️미지**(`flow` 뜻 키를 열까)를 판단할 **입력**입니다.');
  L.push('');
  L.push('## 값');
  L.push('');
  L.push('| 무엇 | 수 |');
  L.push('|---|---|');
  L.push(`| \`today\` 면이 여는 카드 | **${rs.length}** |`);
  L.push(`| 뜻 축 \`core\` | **${core.length}** |`);
  L.push(`| 뜻 축 \`self\` | **${self.length}** |`);
  for (const [o, n] of [...origins].sort()) L.push(`| 문장 출처 — ${o} | **${n}** |`);
  L.push('');
  L.push('## ★밋밋함 — `core` 문장이 「면 무관」인가');
  L.push('');
  L.push('⛔**판정이 아니라 후보다.** 잣대는 **낱말**이고(면을 가리키는 말), 낱말 잣대는 **후보만** 낸다.');
  L.push('★**뜻이 겹치는지는 읽어야 안다** — 그것은 감독 자리다.');
  L.push('');
  L.push(`- \`core\` **${core.length}** 장 중 면 낱말이 **든 것 ${withWords.length}** · **안 든 것 ${without.length}**`);
  L.push('');
  if (withWords.length) {
    L.push('| 번호 | id | 든 낱말 | 어느 쪽 |');
    L.push('|---|---|---|---|');
    for (const r of withWords) {
      const w = [...new Set([...r.faceUp, ...r.faceRev])].join(' · ');
      const side = [r.faceUp.length ? 'up' : null, r.faceRev.length ? 'rev' : null].filter(Boolean).join('·');
      L.push(`| ${r.number} | \`${r.id}\` | ${w} | ${side} |`);
    }
    L.push('');
  }
  L.push(`★**면 낱말이 안 든 \`core\` ${without.length}**: ${without.map((r) => `${r.number} \`${r.id}\``).join(' · ')}`);
  L.push('');
  L.push('### ★읽어서 뺀 것 — **잣대는 후보를 내고, 읽는 것은 사람이다**');
  L.push('');
  L.push('| 키 | 낱말 | 왜 뺐나 |');
  L.push('|---|---|---|');
  for (const r of READ_OUT) L.push(`| \`${r.key}\` | ${r.word} | ${r.why} |`);
  L.push('');
  L.push(`⇒ ★**후보 ${withWords.length} 중 ${READ_OUT.length} 을 읽어서 뺐다 — 남은 것 ${surviving.length}.**`);
  L.push('');
  if (RETIRED.length) {
    L.push(`### ★등재에서 **내린 것 ${RETIRED.length}** — ⛔지우지 않고 **왜 내렸는지**를 남긴다`);
    L.push('');
    L.push('| 키 | 낱말 | 언제 | 무엇이었나 | 왜 내렸나 |');
    L.push('|---|---|---|---|---|');
    for (const r of RETIRED) L.push(`| \`${r.key}\` | ${r.word} | \`${r.at}\` | ${r.was} | ${r.why} |`);
    L.push('');
    L.push('★**잣대가 바뀐 것과 대상이 바뀐 것은 다르다** — 이 표가 그 둘을 가른다.');
    L.push('');
  }
  L.push('⚠️★**잣대 자체의 결함도 하나 고쳤다** — `사이` 가 **사이클** 안에 들어 `world.up` 이 걸렸다.');
  L.push('이 저장소가 같은 형태를 여러 번 겪었다(`결`↔`연결` · `날`↔`만날지`) ⇒ **손 목록이 아니라 경계로** 막았다.');
  L.push('');
  L.push('⚠️**이 수가 「밋밋하다」를 뜻하지 않는다** — 면 낱말이 없다는 것은 **그 낱말이 없다**는 것뿐이다.');
  L.push('★「같은 말을 하는 카드가 몇 장인가」는 **아래 표를 읽어야** 나온다 — 그것이 감독 자리다.');
  L.push('');
  L.push('## 22 행');
  L.push('');
  L.push('| 번호 | id | `display.name` | `theme` 주/부 | 뜻 축 | `weight` | `up` 문장 | `rev` 문장 | 출처 |');
  L.push('|---|---|---|---|---|---|---|---|---|');
  for (const r of rs) {
    const origin = r.origin === r.originRev ? r.origin : `${r.origin} / ${r.originRev}`;
    L.push(`| ${r.number} | \`${r.id}\` | ${r.name} | \`${r.primary}\`/\`${r.secondary}\` | \`${r.axis}\` `
      + `| ${r.weight} | ${r.up} | ${r.rev} | ${origin} |`);
  }
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **문장이 좋은가 · 뜻이 겹치나** — 낱말로는 못 본다(감독 자리).');
  L.push('- 낱말 잣대는 **조사·활용**에 약하다 — 경계를 붙였고 잣대 목록을 아래에 적는다.');
  L.push(`  잣대: ${FACE_WORDS.map((w) => `\`${w.word}\``).join(' · ')}`);
  L.push('- `vi` · 다른 면(`lover`·`work`·`friend`·`couple`)의 문장은 **이 표 밖**이다.');
  return { L, rs, core, self, withWords, without, origins, surviving };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0232');
  const r = report();
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'today-face.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  say('`today` 면 카드', r.rs.length);
  say('  뜻 축 `core`', r.core.length);
  say('  뜻 축 `self`', r.self.length);
  for (const [o, n] of [...r.origins].sort()) say(`  출처 ${o}`, n);
  console.log('');
  say('★면 낱말이 든 `core`(후보)', `${r.withWords.length} / ${r.core.length} ← **후보지 답이 아니다**`);
  say('  안 든 것', r.without.length);
  for (const x of r.withWords) console.log(`   ${x.number} ${x.id}: ${[...new Set([...x.faceUp, ...x.faceRev])].join(' · ')}`);
  console.log('');
  say('★읽어서 뺀 것', READ_OUT.length);
  for (const x of READ_OUT) console.log(`   ${x.key} — ${x.why}`);
  say('★남은 것', `${r.surviving.length} ← **면을 실제로 가리키는 \`core\` 문장**`);
  console.log('');
  say('산출', `${out}/today-face.md`);
  console.log('');
  console.log('⚠️ 안 본 것: 문장이 **좋은가·뜻이 겹치나**(감독 자리) · 낱말 잣대의 조사·활용 · `vi` · 다른 면.');
  console.log('');
  console.log('PASS');
}
