/**
 * 0234 조건 1 — ★★**걸음 230 의 쓰기 재료표**(감독이 다음 회차에 쓸 **입력** · `0228` 62 때와 같은 꼴).
 *
 * ★**왜** — 62 때 배운 그대로다: **키 이름만으로는 못 쓴다.** 한 자리에 무슨 말이 필요한지는
 *   ⓐ 그 갈래를 **무엇이 여는가**(트레이스 필드와 값) · ⓑ **어느 걸음·어느 화면**에 서는가 ·
 *   ⓒ **옆에 무엇이 같이 뜨는가**(목소리가 섞이면 거기서 보인다) · ⓓ **무엇을 하는 자리인가**
 *   (질문인가 · 신호인가 · 해석인가 · 미지인가)가 정한다.
 *
 * ⛔**문장 0** — 이 자는 **문구를 만들지 않는다**. 자리의 **성질**만 낸다.
 * ⛔**손으로 적지 않는다** — 갈래의 수와 꼴은 **09장 §1·§2·§2-a·§2-b·§3 문면**에서 읽고,
 *   갈래의 **값 이름**은 ⓐ 그 칸이 스스로 괄호에 적은 이름 · ⓑ **트레이스 실측**(`0218` 코퍼스) ·
 *   ⓒ 엔진 상수(`engine/tarot2/spread.js`) 에서만 온다. **어림·폴백 0** — 못 얻으면 던진다.
 * ⛔**09장 무접촉 · 팩 무접촉** — 읽기만 한다.
 *
 * ★★**자가 09장을 의심하는 자리**(모든 칸마다): 펼친 갈래 수가 그 칸의 선언 `= **N**` 과
 *   **다르면 던진다**. ⇒ 이 표의 230 은 **09장이 선언한 230 과 같다는 것이 기계로 확인된 수**다.
 *
 * ── 걸음을 어떻게 붙이나 (★규칙 순서 · 어느 규칙이 붙였는지 행마다 적는다) ──
 *   **R1 이름** — §1 표의 어느 칸이 그 **슬롯 이름을 글자로** 적었다(`{signal0}`·`{flow_couple}`·
 *                `{understand}`·`{story}`). ★가장 센 근거 — 09장이 직접 말한 것이다.
 *   **R2 경로** — 그 슬롯의 `출처 필드` 경로를 §1 의 `여는 층` 경로가 **전부 덮는가**(같은 면 안에서).
 *                덮는 행이 여럿이면 **군더더기가 가장 적은 행**. 그래도 여럿이면 **안 붙인다**.
 *   **R3 문면** — `조건 축` 칸이 갈래마다 **걸음을 스스로 적었다**(`{signal}{interp}` 의 「오늘 ①4 ②5 ④3」).
 *   **R4 비고** — `비고` 칸이 **걸음 번호**(「걸음 ②」)나 **도구 이름**(주사위·펜듈럼·수정구·만세력)이나
 *                「렌즈」를 적었다 ⇒ §1 에서 그 말이 있는 행.
 *   **미기재** — 위 넷이 다 안 붙는다. ⛔**추정해서 채우지 않는다** — ★**그 자리가 몇인지가 값이다**
 *                (감독이 230 을 쓸 때 「09장이 이 자리의 걸음을 말하지 않는다」를 알아야 한다).
 *
 * ⚠️**안 보는 것**: 문장 품질·내용 · 이 갈래가 **옳은가**(09장이 정본) · 풀 깊이 · `vi` ·
 *   타로 162(별도 축 · §2-a 규약 4) · 리포트 `{r_*}` 36(§2-d — **걸음이 없다**).
 *
 * 원자료: `_workspace/0234/step-230.md`. stdout 은 요약이다 — 재현성은 **산출 파일**로 본다.
 *
 * 실행: node tools/measure/0234-step-material.mjs [--n=4000] [--out=_workspace/0234]
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { mdTable, expandSlots, slotSection } from '../ds-bundle.mjs';
import { corpus } from './0218-report-golden.mjs';
import { leafIndex } from './0220-branch-audit.mjs';
import { TODAY_POSITIONS, PAIR_POSITIONS } from '../../engine/tarot2/spread.js';
import { BRANCH_EL } from '../../engine/saju.js';
import { FAVOR_BANDS } from '../../engine/yongshin.js';
import { CURRENT_REASONS } from '../../engine/luck.js';
import { ATTRACT_BRANCHES } from './0253-attract-rule.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const CHAPTER = join(ROOT, '.Lumi_doc', 'spec-v2', '09-domain-experience-projection.md');
export const md09 = () => readFileSync(CHAPTER, 'utf8');

const die = (msg) => { throw new Error(`0234-step-material: ${msg}`); };

/**
 * ★★**이름을 둘로 못 박는다**(지시 `0238` §1-ⓔ · 조건 3-b).
 *   13 과 16 은 **다른 것을 센다** — 한 수로 고정하면 다음 맥락에서 또 섞인다.
 *   ⇒ **수가 아니라 이름**을 못 박는다: `질문 슬롯`(자리 13) · `질문 갈래`(쓸 것 16).
 */
export const Q_NAMES = Object.freeze({ slot: '질문 슬롯', branch: '질문 갈래' });

/**
 * ⛔★**금지어** — 어느 쪽인지 **안 말하는 말**이다.
 *   ⚠️발주 `0234` 의 **17** 이 바로 이 말을 쓴 자리에서 나왔다(셈법이 없는 수).
 *   `0234-material.test M17` 이 **코드가 가진 파일**에서 이 말이 0 인지 든다.
 */
export const BANNED_COUNT_PHRASE = '질문 슬롯 수';

/* ══ 1. 09장 문면 읽기 ═══════════════════════════════════════════════════ */

/** 칸 끝의 마지막 `= **N**` — 그 칸의 선언 갈래(`0220 declaredOf` 와 **같은 규칙**). */
export function declaredOf(cell) {
  const eq = [...String(cell).matchAll(/=\s*\*\*(\d+)\*\*/g)].map((m) => Number(m[1]));
  if (!eq.length) die(`선언 수를 못 읽었다 — ${String(cell).slice(0, 50)}`);
  return eq[eq.length - 1];
}

/**
 * §2 — 슬롯 표. ★제목을 **수까지 통째로** 찾지 않는다(`0329` — 44 → 45 개정에 `절을 못 찾았다` 로 터졌다).
 *   `slotSection` 이 `## 2.` + `↔ 트레이스 필드` 한 줄만 고르고(0·2+ 이면 던진다)
 *   **표를 센 슬롯 = 제목의 수** 를 단언한다. 옛 `17 행 · 44 슬롯` 고정 수는 **제목의 수**로 옮겼다
 *   (행 수는 장이 선언하지 않는다 — 대신 슬롯 0 인 행을 파싱 실패로 던진다).
 */
export function stepRows(md = md09()) {
  const t = slotSection(md);
  const rows = t.body.map((r) => ({
    slots: expandSlots(r[0]), source: r[1], kind: r[2], faceCell: r[3], axis: r[4], note: r[5],
    declared: declaredOf(r[4]),
  }));
  const empty = rows.filter((r) => r.slots.length === 0);
  if (empty.length) die(`§2 에 슬롯 0 인 행이 ${empty.length} — 첫 칸 파싱 실패`);
  const slots = rows.flatMap((r) => r.slots);
  if (slots.length !== t.declared) die(`§2 슬롯이 제목(${t.declared})과 다르다 — ${slots.length}`);
  return rows;
}

/** §1 — 걸음 뼈대. 면 칸은 **빈 칸이 이어짐**이라 앞으로 채운다. */
export function frameRows(md = md09()) {
  const t = mdTable(md, '## 1. 걸음 뼈대');
  let face = '';
  const rows = t.body.map((r) => {
    if (r[0]) face = r[0].replace(/\*/g, '').trim();
    return { face, step: r[1], layer: r[2], instrument: r[3], text: r.join(' ') };
  });
  const faces = [...new Set(rows.map((r) => r.face))];
  if (faces.length !== 3) die(`§1 면이 셋이 아니다 — ${faces.join(' / ')}`);
  return rows;
}

/**
 * ★★**§2-a 규약 8 — 걸음은 세 꼴이다**(`0236` 조건 3-a · 감독이 `0235 §1` 의 「미기재 28」에 답했다).
 *
 * ⛔**미기재가 「걸음이 없다」는 뜻이 아니다.** 셋으로 갈린다:
 *   **ⓐ 걸음이 갈래 자체** — 그 슬롯이 **걸음마다 하나씩** 선다(걸음은 값이지 고정 자리가 아니다).
 *   **ⓑ 붙는 걸음이 있는데 이 장이 안 적음** — 문면에서 읽히면 적고 **안 읽히면 추정 금지**.
 *   **ⓒ 걸음이 없는 것이 맞음** — **층에 붙는다**(03장 §4).
 *
 * ⛔**손으로 슬롯을 적지 않는다** — 규약 8 이 **이름으로 적은 슬롯**을 그대로 판다.
 *   규약에 안 적힌 칸은 **넷째 통(「규약도 안 적었다」)**으로 남는다 — ★그것이 값이다.
 */
export function rule8(md = md09()) {
  const line = md.split('\n').findIndex((l) => /^8\.\s*★\*\*걸음은 세 꼴이다\*\*/.test(l));
  if (line < 0) die('§2-a 규약 8 을 못 찾았다 — 장이 바뀌었나');
  const text = md.split('\n')[line];
  const marks = [...text.matchAll(/\*\*(ⓐ|ⓑ|ⓒ)\s*([^*]+)\*\*/g)];
  if (marks.length !== 3) die(`규약 8 의 갈래가 셋이 아니다 — ${marks.length}`);
  const out = marks.map((m, i) => {
    const from = m.index;
    const to = i + 1 < marks.length ? marks[i + 1].index : text.length;
    const seg = text.slice(from, to);
    return {
      mark: m[1],
      name: m[2].trim(),
      slots: expandSlots(seg),
      /* ★근거 문구는 **슬롯을 가리키는 인용**만 쓴다 — 「걸음」 같은 맨낱말은 근거가 아니다. */
      quote: ([...seg.matchAll(/「[^」]*`[^」]*」/g)].map((x) => x[0])[0] || ''),
      line: line + 1,
      seg,
    };
  });
  for (const k of out) if (!k.slots.length) die(`규약 8 ${k.mark} 가 슬롯을 하나도 안 적었다`);
  return out;
}

/** §2-b — 화면 → 슬롯. 「슬롯 있나」가 ✅ 인 행만 **화면 이름**이 된다. */
export function screenRows(md = md09()) {
  const t = mdTable(md, '## 2-b.');
  return t.body.map((r) => ({ screen: r[0], cells: r[1], has: r[2], disposal: r[3] }));
}

/** §3 — 도구 id 넷. ⛔손으로 적지 않는다. */
export function instruments(md = md09()) {
  const i = md.indexOf('## 3. 도구 선택');
  if (i < 0) die('§3 을 못 찾았다');
  const sec = md.slice(i).split('\n## ')[0];
  /* ★★**선언 줄만 본다**(2026-09-21 · `0280`) — 앞 판은 §3 **전체**에서 `` **`id`**(설명) `` 꼴을 긁었다.
     ⇒ `0280` 이 §3 에 `{revealed}` 규칙을 더하면서 그 문장 안의 **`daeun`**(…) 이 같은 꼴이라
     도구가 **5** 로 읽혀 자가 터졌다. ⛔자를 넓히지 않았다 — **좁혔다**:
     도구 id 를 선언하는 줄은 「도구 id 넷」을 든 그 한 줄이다(`0259-plan-fixture` 도 같은 줄을 읽는다).
     ★같은 꼴이 §3 어디에 또 나와도 이제 안 샌다. */
  const line = sec.split('\n').find((l) => l.includes('도구 id 넷'));
  if (!line) die('§3 에서 「도구 id 넷」 줄을 못 찾았다');
  const out = [...line.matchAll(/\*\*`([a-z]+)`\*\*\(([^)]+)\)/g)].map((m) => ({ id: m[1], ko: m[2] }));
  if (out.length !== 4) die(`§3 도구가 넷이 아니다 — ${out.length}`);
  return out;
}

/**
 * 백틱 안의 **트레이스 경로꼴** 토큰만(`today.favor` · `relation.natal.aToB`). 그 밖은 버린다.
 * ★꼬리 `.*` 는 **그 아래 전부**를 뜻하는 글롭이라 떼고 본다(`calendar.pillars.*` → `calendar.pillars`).
 *   ⚠️이것은 어림이 아니라 **표기 해제**다 — 09장이 그 자리에 자식 이름을 넷 다 적는 대신 쓴 기호다.
 */
export function pathsIn(cell) {
  return [...String(cell).matchAll(/`([^`]+)`/g)]
    .map((m) => m[1].trim().replace(/\.\*$/, ''))
    .filter((s) => /^[a-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)*$/.test(s));
}

/** §2 면 칸 → 면 토큰. `all` = 오늘·궁합·보드 **이름 셋**(§2-a 규약 3). */
export function faceTokens(cell) {
  if (/\ball\b/.test(cell)) return ['today', 'couple', 'board'];
  const out = ['today', 'couple', 'board'].filter((f) => cell.includes(f));
  if (!out.length) die(`면을 못 읽었다 — ${cell}`);
  return out;
}

/** 면 토큰 → §1 면 이름. §1 면 셋을 **순서로** 묶는다(오늘 · 궁합 계열 · 보드). */
export function faceNames(frames) {
  const faces = [...new Set(frames.map((r) => r.face))];
  const pick = (kw) => faces.find((f) => f.includes(kw)) || die(`§1 면에 \`${kw}\` 이 없다`);
  return { today: pick('오늘'), couple: pick('궁합'), board: pick('보드') };
}

/* ══ 2. 트레이스 실측 값 (⛔이름을 지어내지 않는다) ═════════════════════════ */

const un = (v) => JSON.parse(v);

/**
 * ★**있는지는 트레이스가 · 순서는 엔진이** 정한다.
 *   실측만 쓰면 값 **차례가 표본 수에 따라 흔들린다**(같은 230 인데 산출 md5 가 달라진다).
 *   ⇒ 엔진이 차례를 선언한 축(`FAVOR_BANDS`·`CURRENT_REASONS`)은 **그 차례로**,
 *   아닌 축은 **사전순**으로 고정한다. 집합이 다르면 던진다(⛔조용히 맞추지 않는다).
 */
export function orderBy(vals, canon, what) {
  const set = new Set(vals);
  const out = canon.filter((c) => set.has(c));
  if (out.length !== vals.length) die(`${what} 이 엔진 차례와 집합이 다르다 — 실측 ${[...set].join(',')} / 엔진 ${canon.join(',')}`);
  return out;
}

export function vocab(n) {
  const idx = leafIndex(corpus(n));
  const at = (p) => {
    const s = idx.get(p);
    if (!s) die(`트레이스에 \`${p}\` 가 없다 — 어림하지 않는다`);
    return [...s].map(un).filter((v) => v !== null);
  };
  const union = (paths) => {
    const out = new Set();
    for (const p of paths) for (const v of at(p)) out.add(v);
    return [...out];
  };
  const favorCanon = FAVOR_BANDS.map((b) => b.band);
  return {
    favor: orderBy(at('today.favor.band'), favorCanon, '`today.favor.band`'),
    strength: at('judgment.strength.band').sort(),
    agree: at('final.agree').sort(),
    branch: at('flow.day.pillar.branch').sort((a, b) => a - b),
    daeunFavor: orderBy(at('flow.daeun.current.favor.band'), favorCanon, '`flow.daeun.current.favor.band`'),
    daeunReason: orderBy(at('flow.daeun.currentReason'), CURRENT_REASONS, '`flow.daeun.currentReason`'),
    relation: orderBy(union(['relation.directional.aToB.band', 'relation.directional.bToA.band',
      'relation.current.a.band', 'relation.current.b.band']), favorCanon, '관계 방향 밴드'),
    position: at('tarot.positions[].id'),
  };
}

/* ══ 3. 칸마다 갈래를 편다 ═══════════════════════════════════════════════ */

/** 칸 문면에서 괄호 목록을 뽑는다. 못 뽑으면 던진다. */
function listIn(cell, re, split = '·') {
  const m = String(cell).match(re);
  if (!m) die(`문면에서 목록을 못 뽑았다 — ${String(cell).slice(0, 60)}`);
  return m[1].split(split).map((s) => s.trim()).filter(Boolean);
}

const T = (path, value) => `\`${path}\` = ${value}`;

/**
 * ★**걸음 이름은 §1 에서 가져온다** — 「오늘 ①」로 따로 적으면 같은 걸음이 **두 자리로 갈라져**
 *   1-b(한 걸음에 몇 자리) 가 거짓이 된다(첫 판이 실제로 그랬다 · `0234-material.test` M12 가 든다).
 * ⚠️★**모듈 바깥에 둔 이유**: `branchesOf` 안에 두면 `0224-name-mismatch` 의 함수 어림 자르기가
 *   **이 뒤의 칸 전부를 한 함수로 묶어** 「만든 키 ↔ 읽는 키」를 뒤섞는다(실측: `todayRow.slot` 오탐).
 */
export function todayFrameFor(frames, names, mark) {
  return frames.find((f) => f.face === names.today && f.step.includes(mark))
    || die(`§1 오늘 면에 걸음 ${mark} 이 없다`);
}

/**
 * 칸 → 갈래 목록. 갈래 하나 = 표 한 행.
 *   `{slot, name, opens[], face?, step?, stepWhy?}`
 * ⛔모든 칸이 **선언 N 과 같은 수**를 내야 한다(안 그러면 던진다 · 호출부가 검산한다).
 */
export function branchesOf(row, ctx) {
  const { vocab: V, inst, frames, names } = ctx;
  const key = row.slots.join('');
  const one = row.slots[0];
  const out = [];

  switch (key) {
    /* ① `{signal0}` — 곱이 안 선다. 비uncertain 3 × favor 5 + (uncertain × null) 1 */
    case '{signal0}': {
      const m = row.axis.match(/비([a-z]+) (\d+) × favor (\d+)/) || die('`{signal0}` 문면을 못 읽었다');
      const skip = m[1];
      const rest = V.strength.filter((s) => s !== skip);
      if (rest.length !== Number(m[2])) die(`\`{signal0}\` 비${skip} 가 ${m[2]} 가 아니다 — ${rest.length}`);
      if (V.favor.length !== Number(m[3])) die('`{signal0}` favor 가 5 가 아니다');
      for (const s of rest) {
        for (const f of V.favor) {
          out.push({ slot: one, name: `${s} × ${f}`,
            opens: [T('judgment.strength.band', s), T('today.favor.band', f)] });
        }
      }
      out.push({ slot: one, name: `${skip} × null`,
        opens: [T('judgment.strength.band', skip), T('today.favor', 'null')] });
      break;
    }

    /* ② `{q1..3}` — 슬롯 3 × 면 2 */
    case '{q1}{q2}{q3}': {
      const faces = listIn(row.axis, /면 \d+\(([a-z·]+)/);
      for (const s of row.slots) for (const f of faces) {
        out.push({ slot: s, name: `${s} · ${f}`, face: f,
          opens: ['⛔트레이스 아님 — 걸음 번호 + 면(문구 키)'] });
      }
      break;
    }

    /* ③ `{invite}{instrument}` — 슬롯 2 × 도구 4(§3) */
    case '{invite}{instrument}': {
      for (const s of row.slots) for (const d of inst) {
        out.push({ slot: s, name: `${s} · ${d.id}`,
          opens: [`\`plan.instrument.id\` = ${d.id}(${d.ko}) — ⚠️트레이스 밖(§3 로테이션 결과)`] });
      }
      break;
    }

    /* ④ `{flow}` — 일진 지지 12 */
    case '{flow}': {
      for (const b of V.branch) {
        out.push({ slot: one, name: `지지 ${b}`,
          opens: [T('flow.day.pillar.branch', `${b}`), `\`BRANCH_EL[${b}]\` = ${BRANCH_EL[b]}`] });
      }
      break;
    }

    /* ⑤ `{q_pend}{q_crystal}{q_almanac}` — 슬롯 3 × 1 */
    case '{q_pend}{q_crystal}{q_almanac}': {
      for (const s of row.slots) out.push({ slot: s, name: s, opens: ['⛔트레이스 아님 — 도구별 질문 문구 키'] });
      break;
    }

    /* ⑥ `{revealed}` — context 3 × 부호 3 */
    case '{revealed}': {
      const layers = listIn(row.axis, /`context` \d+\(([a-z·]+)\)/);
      const signs = listIn(row.axis, /부호 \d+\(([^)]+)\)/);
      for (const l of layers) for (const g of signs) {
        out.push({ slot: one, name: `${l} · ${g}`,
          opens: [T('today.context[].layer', l), T('today.context[].favor.value 부호', g)] });
      }
      break;
    }

    /* ⑦ `{pillar_*}` — 슬롯 4 × 1 */
    case '{pillar_y}{pillar_m}{pillar_d}{pillar_h}': {
      for (const s of row.slots) out.push({ slot: s, name: s, opens: [T('calendar.pillars.*', '기둥 라벨 고정')] });
      break;
    }

    /* ⑧ `{position}{cardName}` — 자리 5(`{cardName}` 은 타로 갈래에서 센다 · §2-a 규약 4) */
    case '{position}{cardName}': {
      const named = listIn(row.axis, /자리 \d+\(([A-Za-z·]+)\)/);
      const engine = [...TODAY_POSITIONS, ...PAIR_POSITIONS];
      if (named.join(',') !== engine.join(',')) die(`자리 이름이 엔진과 다르다 — 장 ${named} / 엔진 ${engine}`);
      if (V.position.slice().sort().join(',') !== engine.slice().sort().join(',')) {
        die('자리 이름이 트레이스 실측과 다르다');
      }
      for (const p of named) out.push({ slot: '{position}', name: p, opens: [T('tarot.positions[].id', p)] });
      break;
    }

    /* ⑨ `{signal}{interp}` — 걸음 여는 층의 밴드 갈래 합 47 × 슬롯 2 */
    case '{signal}{interp}': {
      const t = row.axis.match(/오늘 ①(\d+) ②(\d+) ④(\d+)/) || die('`{signal}{interp}` 오늘 문면을 못 읽었다');
      /* ★★**궁합은 걸음 **일부**만 선다**(2026-09-22 · `0286` §1-ⓐ · 09장 §2 46행 개정).
         앞 판은 `궁합 ①②③④ 각 **5**` 였고 이제 `궁합 **②③④** 각 **5**` 다 — ★**①끌림은 0**
         (여는 층 `natal.aToB` 에 밴드가 없다 · 규약 5 꼬리). ⇒ ⛔넷을 세지 않고 **문면이 든 걸음만** 센다.
         ⚠️이 자는 개정 직후 **던졌다**(「궁합 문면을 못 읽었다」) — 「모르면 터진다」가 제 일을 했다. */
      /* ⚠️★**두 판본을 다 읽는다** — 이 저장소는 **옛 장을 고정해 두고** 쓴다
         (`0253-chapter-pin` · `fixtures/0253-chapter09-before.md`). 옛 문면은 별표가 없다
         (`궁합 ①②③④ 각 **5**`) ⇒ 별표를 **선택**으로 둔다. ⛔둘 중 하나만 읽으면 다른 판이 조용히 던진다. */
      const c = row.axis.match(/궁합 \*{0,2}([①②③④]+)\*{0,2} 각 \*\*(\d+)\*\*/)
        || die('`{signal}{interp}` 궁합 문면을 못 읽었다');
      const b = row.axis.match(/보드 (\d+)렌즈 각 \*\*(\d+)\*\*/) || die('`{signal}{interp}` 보드 문면을 못 읽었다');
      const todaySteps = [
        { mark: '①', n: Number(t[1]), vals: V.strength, path: 'judgment.strength.band' },
        { mark: '②', n: Number(t[2]), vals: V.favor, path: 'today.favor.band' },
        { mark: '④', n: Number(t[3]), vals: V.agree, path: 'final.agree' },
      ];
      const coupleSteps = frames.filter((f) => f.face === names.couple);
      if (coupleSteps.length !== 4) die(`§1 궁합 걸음이 넷이 아니다 — ${coupleSteps.length}`);
      const parts = [];
      for (const s of todaySteps) {
        if (s.vals.length !== s.n) die(`오늘 ${s.mark} 밴드가 ${s.n} 이 아니다 — ${s.vals.length}`);
        const fr = todayFrameFor(frames, names, s.mark);
        for (const v of s.vals) parts.push({ face: 'today', step: fr.step, name: `오늘 ${s.mark} · ${v}`, opens: [T(s.path, v)] });
      }
      /* 걸음 표(①②③④) → §1 궁합 행의 자리. ⛔이름으로 안 찾는다(장이 이름을 바꿔도 자리는 차례다). */
      const MARK_AT = { '①': 0, '②': 1, '③': 2, '④': 3 };
      const standing = [...c[1]].map((mark) => {
        const idx = MARK_AT[mark];
        return coupleSteps[idx] || die(`궁합 걸음 ${mark} 이 §1 에 없다`);
      });
      for (const st of standing) {
        if (V.relation.length !== Number(c[2])) die(`관계 밴드가 ${c[2]} 이 아니다 — ${V.relation.length}`);
        for (const v of V.relation) {
          parts.push({ face: 'couple', step: st.step, name: `궁합 ${st.step} · ${v}`,
            opens: [T('relation.*.band', v), `여는 층 ${st.layer}`] });
        }
      }
      /* ★보드는 §1 에 **걸음 한 행**(「3 질문(렌즈)」)이다 — 렌즈 셋은 그 안의 자리다.
       *   ⇒ 걸음 이름은 §1 행 그대로 두고, **렌즈 번호는 갈래 이름에** 남긴다. */
      const boardRow = frames.find((f) => f.face === names.board) || die('§1 보드 걸음이 없다');
      for (let i = 1; i <= Number(b[1]); i += 1) {
        if (V.relation.length !== Number(b[2])) die(`보드 밴드가 ${b[2]} 가 아니다`);
        for (const v of V.relation) {
          parts.push({ face: 'board', step: boardRow.step, name: `보드 렌즈 ${i} · ${v}`, opens: [T('relation.*.band', v)] });
        }
      }
      const declared47 = Number((row.axis.match(/합 \*\*(\d+)\*\*/) || [])[1]);
      if (parts.length !== declared47) die(`걸음 밴드 합이 ${declared47} 이 아니다 — ${parts.length}`);
      /* ★★**`{signal}` 은 궁합 걸음에서 화면에 안 선다**(2026-10-01 · `0332 §3-a` · 09장 §2 49행 개정).
         ⚠️★**두 판본을 다 읽는다**(위 ①②③④ 선택과 같은 규율) — 옛 문면은 슬롯별 갈래 수를 **안 적는다**
         (`× 슬롯 2 = **N**` 한 수를 양쪽에 똑같이 쓴다) ⇒ 그 글자가 없으면 **옛 꼴**로 양쪽 다 `parts` 전부.
         새 문면은 `` `{interp}` **42** + `{signal}` **27**(…) `` 처럼 **슬롯마다 다른 수**를 적는다 ⇒
         그 글자가 있으면 **`{signal}` 에서 궁합 파트를 뺀다**(09장 글자가 「화면에 안 선다」라고 직접 말한 것).
         ⛔추정 0 — 양쪽 수가 안 맞으면 던진다. */
      const perSlot = {
        interp: row.axis.match(/`\{interp\}`\s*\*\*(\d+)\*\*/),
        signal: row.axis.match(/`\{signal\}`\s*\*\*(\d+)\*\*/),
      };
      if (perSlot.interp && perSlot.signal) {
        const interpN = Number(perSlot.interp[1]);
        const signalN = Number(perSlot.signal[1]);
        const signalParts = parts.filter((p) => p.face !== 'couple');
        if (parts.length !== interpN) die(`\`{interp}\` 갈래가 ${interpN} 이 아니다 — ${parts.length}`);
        if (signalParts.length !== signalN) die(`\`{signal}\` 갈래가 ${signalN} 이 아니다 — ${signalParts.length}`);
        const byPartsSlot = { '{interp}': parts, '{signal}': signalParts };
        for (const s of row.slots) {
          const mine = byPartsSlot[s] || die(`\`{signal}{interp}\` 슬롯 이름을 못 읽었다 — ${s}`);
          for (const p of mine) {
            out.push({ slot: s, name: `${s} · ${p.name}`, face: p.face, step: p.step, stepWhy: 'R3 문면', opens: p.opens });
          }
        }
      } else {
        /* ★옛 꼴 — 슬롯 둘이 **같은 parts** 를 그대로 든다(`0332` 전 장 · `0253-chapter-pin`·`0286-chapter-pin` 재생). */
        for (const s of row.slots) {
          for (const p of parts) {
            out.push({ slot: s, name: `${s} · ${p.name}`, face: p.face, step: p.step, stepWhy: 'R3 문면', opens: p.opens });
          }
        }
      }
      /* ★★**한 슬롯만 서는 null 칸**(2026-09-29 · `0317 §5 A` · 09장 §2 46행 꼬리 `+ `{interp}` 오늘 ② (uncertain × null) 1`).
         `{signal0}` 행과 같은 꼴 — uncertain 날은 `today.favor` 가 null 이라 밴드가 없다(규약 7 · 값이 「모름」).
         `{signal}` 은 서지 않는다 ⇒ **슬롯 곱 밖**의 한 칸이다. ★키 공간은 **행 끝에 붙는다**(⛔기존 키 번호 이동 0).
         ⛔모르면 터진다: 슬롯이 이 행에 없거나 · 걸음이 오늘 ② 가 아니거나 · 강약 값이 트레이스에 없거나 · 수가 1 이 아니면. */
      for (const x of row.axis.matchAll(/`(\{\w+\})` 오늘 ([①②③④]) \((\w+) × null\) (\d+)/g)) {
        const [, xs, mark, strength, n] = x;
        if (!row.slots.includes(xs)) die(`null 칸의 슬롯 ${xs} 가 이 행에 없다`);
        if (mark !== '②') die(`null 칸이 오늘 ② 가 아니다 — ${mark}(favor null 은 ② 여는 층)`);
        if (!V.strength.includes(strength)) die(`null 칸의 강약 ${strength} 이 트레이스에 없다`);
        if (Number(n) !== 1) die(`null 칸 수가 1 이 아니다 — ${n}`);
        const fr = todayFrameFor(frames, names, mark);
        out.push({ slot: xs, name: `${xs} · 오늘 ${mark} · null`, face: 'today', step: fr.step, stepWhy: 'R3 문면',
          opens: [T('judgment.strength.band', strength), T('today.favor', 'null')] });
      }
      break;
    }

    /* ⑩ `{final}` — agree 3 × favor 5 − 구조적 불가 2 */
    case '{final}': {
      /* ★**구조적 불가 둘은 `조건 축` 이 아니라 `비고` 가 이름으로 적었다**(「… 은 **언제나 `open`**」).
       *   ⚠️같은 비고 뒤쪽에 **표본에만 없던 넷**이 같은 꼴(`a × b`)로 또 적혀 있다 —
       *   그 넷은 **선언에 남는 갈래**이므로 빼면 안 된다. ⇒ 「언제나」 **앞**만 읽는다.
       *   그리고 검산(15 − 2 = 13)이 어긋나면 던진다 — 잘못 집으면 조용히 안 넘어간다. */
      const cut = row.note.indexOf('언제나');
      if (cut < 0) die('`{final}` 비고의 「언제나」를 못 찾았다 — 구조적 불가를 못 읽는다');
      const banned = [...row.note.slice(0, cut).matchAll(/`([a-z]+) × ([a-z]+)`/g)].map((m) => [m[1], m[2]]);
      /* ★★**null 칸**(2026-09-29 · `0317 §5 A` · 조건 축 꼬리 `+ (open × null) 1`) — favor 가 null 이면
         `agree` 는 언제나 `open`(08장 §7) ⇒ 한 칸뿐이다. ★행 **끝에** 붙는다(⛔기존 키 번호 이동 0). */
      const nulls = [...row.axis.matchAll(/\((\w+) × null\) (\d+)/g)].map((m) => ({ agree: m[1], n: Number(m[2]) }));
      for (const x of nulls) {
        if (!V.agree.includes(x.agree)) die(`\`{final}\` null 칸의 agree ${x.agree} 가 트레이스에 없다`);
        if (x.n !== 1) die(`\`{final}\` null 칸 수가 1 이 아니다 — ${x.n}`);
      }
      const total = V.agree.length * V.favor.length;
      if (total - banned.length + nulls.length !== row.declared) {
        die(`\`{final}\` 검산 실패 — ${V.agree.length}×${V.favor.length}−${banned.length}+${nulls.length} ≠ ${row.declared}`);
      }
      for (const a of V.agree) for (const f of V.favor) {
        if (banned.some(([x, y]) => x === a && y === f)) continue;
        out.push({ slot: one, name: `${a} × ${f}`, opens: [T('final.agree', a), T('today.favor.band', f)] });
      }
      for (const x of nulls) {
        out.push({ slot: one, name: `${x.agree} × null`, opens: [T('final.agree', x.agree), T('today.favor', 'null')] });
      }
      break;
    }

    /* ⑪ `{score}` — favor 밴드 5 */
    case '{score}': {
      for (const f of V.favor) out.push({ slot: one, name: f, opens: [T('today.favor.value → band', f)] });
      break;
    }

    /* ⑫ `{precisionNote}{fillLater}` — 미지 5 × 슬롯 2 */
    case '{precisionNote}{fillLater}': {
      const unknowns = listIn(row.axis, /미지 \d+\(([^)]+)\)/, '·');
      for (const s of row.slots) for (const u of unknowns) {
        out.push({ slot: s, name: `${s} · ${u}`, opens: [`\`input.confidence\`/\`precision\` — ${u}`] });
      }
      break;
    }

    /* ⑬ `{attract}{tension}{flow_couple}{understand}{story}` — 슬롯 5 × 관계 밴드 5(옛 장)
     *   ★★`0253` 뒤: `{attract}` **4**(용신 有無 × 희신 有無 · 밴드 아님) + 슬롯 4 × 관계 밴드 5 = 24.
     *   ⛔어느 판인지 **칸 글자로** 가른다 — 둘 다 아니면 던진다(폴백 0). */
    case '{attract}{tension}{flow_couple}{understand}{story}': {
      const srcParts = row.source.split(' · ');
      if (srcParts.length !== row.slots.length) die('궁합 5 슬롯의 출처가 슬롯 수와 안 맞는다');
      const presence = /`\{attract\}`\s*\*\*(\d+)\*\*\(용신 有無 × 희신 有無/.exec(row.axis);
      const banded = /슬롯 5 × \*\*관계 밴드 5\*\*/.test(row.axis);
      if (!presence && !banded) die('궁합 칸이 옛 꼴(슬롯 5 × 관계 밴드 5)도 새 꼴(`{attract}` 용신 有無 × 희신 有無)도 아니다');
      if (presence && Number(presence[1]) !== ATTRACT_BRANCHES.length) {
        die(`\`{attract}\` 갈래 선언 ${presence[1]} ≠ 규칙 ${ATTRACT_BRANCHES.length}`);
      }
      row.slots.forEach((s, i) => {
        if (presence && s === '{attract}') {
          for (const b of ATTRACT_BRANCHES) {
            out.push({ slot: s, name: `${s} · ${b.id}`, opens: [`${srcParts[i]} — 용신 ${b.yong ? '> 0' : '= 0'} · 희신 ${b.hee ? '> 0' : '= 0'}`] });
          }
          return;
        }
        for (const v of V.relation) {
          out.push({ slot: s, name: `${s} · ${v}`, opens: [`${srcParts[i]} — band = ${v}`] });
        }
      });
      break;
    }

    /* ⑭ 궁합 질문 7 */
    case '{q_couple1}{q_couple2}{q_couple3}{q_couple4}{q_friend1}{q_lover1}{q_work1}': {
      for (const s of row.slots) out.push({ slot: s, name: s, opens: ['⛔트레이스 아님 — 면 × 걸음 문구 키'] });
      break;
    }

    /* ⑮ 보드 3 슬롯 — 1 · 2 · 2 */
    case '{boardPair}{boardRole}{boardWatch}': {
      const spec = [...row.axis.matchAll(/`\{(\w+)\}` (\d+)(?:\(([^)]+)\))?/g)]
        .map((m) => ({ slot: `{${m[1]}}`, n: Number(m[2]), vals: m[3] ? m[3].split('·').map((x) => x.trim()) : null }));
      if (spec.length !== row.slots.length) die('보드 슬롯 문면을 못 읽었다');
      /* ⚠️★**루프 변수 이름을 위 칸과 겹치지 않게 쓴다**(`sp`) — 같은 `s` 를 재사용하면
       *   `0224-name-mismatch` 의 어림 자르기가 **다른 리터럴의 키로 읽어** 오탐을 낸다(실측). */
      for (const sp of spec) {
        const vals = sp.vals || [sp.slot];
        if (vals.length !== sp.n) die(`\`${sp.slot}\` 갈래 이름이 ${sp.n} 이 아니다`);
        for (const v of vals) out.push({ slot: sp.slot, name: v, opens: ['⚠️트레이스 밖 — §4 보드 순위 규칙의 산출'] });
      }
      break;
    }

    /* ⑯ `{p1..5}` — 0(자리값은 문구가 아니다 · §2-a 규약 6) */
    case '{p1}{p2}{p3}{p4}{p5}':
      break;

    /* ⑰ `{daeun}` — current.favor.band 5 + currentReason 3 (곱이 아니라 **합**) */
    case '{daeun}': {
      const spec = [...row.axis.matchAll(/`([\w.]+)` (\d+)/g)].map((m) => ({ path: m[1], n: Number(m[2]) }));
      if (spec.length !== 2) die('`{daeun}` 문면을 못 읽었다');
      const pick = { 'current.favor.band': V.daeunFavor, currentReason: V.daeunReason };
      for (const s of spec) {
        let vals = pick[s.path] || die(`\`${s.path}\` 값을 못 얻었다`);
        /* ★명시 예외 1(코드가 더하는 하나 — 출력에 목록·개수를 내지 않는다 · 0364 §10): 넷째 이유 `leap-unknown`(09장 `{daeun}` 갈래 9 · 0360 §11-4)은
         *   **음력 입력에서만** 난다 — 이 코퍼스는 양력 표본이라 트레이스에 안 서고, 엔진 `CURRENT_REASONS`(luck.js)도 셋이다(엔진 0).
         *   장이 `currentReason` 을 어휘보다 **정확히 하나 더** 선언했을 때만 그 하나를 더한다(옛 장 판본 = 더하지 않는다 ·
         *   하나 이상 어긋나면 아래 die 가 그대로 문다). */
        if (s.path === 'currentReason' && s.n === vals.length + 1 && !vals.includes('leap-unknown')) vals = [...vals, 'leap-unknown'];
        if (vals.length !== s.n) die(`\`${s.path}\` 가 ${s.n} 이 아니다 — ${vals.length}`);
        for (const v of vals) {
          out.push({ slot: one, name: `${s.path} = ${v}`, opens: [T(`flow.daeun.${s.path}`, v)] });
        }
      }
      break;
    }

    /* ⑪ `{cardMeaning}` — ★갈래 **0**(09장 §2 47행 조건 축 「갈래는 타로 쪽에서 이미 셈 … = **0**」 ·
     *   §2-e 151행 `0328 §4-4`). `{cardName}` 과 같은 꼴(규약 4) — 이 칸에서 펼 갈래가 없다.
     *   ⛔「0 이니까 아무거나」가 아니다: 아래 `out.length !== row.declared` 가 **선언 0** 과 맞대 본다. */
    case '{cardMeaning}':
      break;

    default:
      die(`펴는 법을 모르는 칸 — ${key}`);
  }

  if (out.length !== row.declared) die(`\`${key}\` 갈래가 선언 ${row.declared} 과 다르다 — ${out.length}`);
  return out;
}

/* ══ 4. 걸음 붙이기 (R1 → R2 → R4 · 못 붙이면 미기재) ═══════════════════════ */

const STEP_MARKS = ['①', '②', '③', '④'];

export function stepFor(slot, row, face, ctx) {
  const { frames, names } = ctx;
  const mine = frames.filter((f) => f.face === names[face]);

  // R1 이름 — §1 이 그 슬롯 이름을 글자로 적었다.
  const byName = mine.filter((f) => f.text.includes(slot));
  if (byName.length === 1) return { step: byName[0].step, layer: byName[0].layer, how: 'R1 이름' };

  // R2 경로 — 출처 경로를 여는 층 경로가 전부 덮는가(군더더기 최소).
  const srcParts = row.source.split(' · ');
  const idx = row.slots.indexOf(slot);
  const srcCell = srcParts.length === row.slots.length ? srcParts[idx] : row.source;
  const src = pathsIn(srcCell);
  if (src.length) {
    const scored = [];
    for (const f of mine) {
      const ps = pathsIn(f.layer);
      if (!ps.length) continue;
      const covers = src.every((s) => ps.some((p) => s === p || s.startsWith(`${p}.`)));
      if (covers) scored.push({ f, extra: ps.length - src.length });
    }
    if (scored.length) {
      scored.sort((a, b) => a.extra - b.extra);
      if (scored.length === 1 || scored[0].extra < scored[1].extra) {
        return { step: scored[0].f.step, layer: scored[0].f.layer, how: 'R2 경로' };
      }
    }
  }

  // R4 비고 — 걸음 번호 · 도구 이름 · 렌즈.
  const note = `${row.note} ${row.axis}`;
  const mark = (note.match(/걸음 ([①②③④])/) || [])[1];
  if (mark) {
    const hit = mine.filter((f) => f.step.includes(mark));
    if (hit.length === 1) return { step: hit[0].step, layer: hit[0].layer, how: 'R4 비고(걸음 번호)' };
  }
  for (const d of ctx.inst) {
    if (!note.includes(d.ko)) continue;
    const hit = mine.filter((f) => f.text.includes(d.ko));
    if (hit.length === 1) return { step: hit[0].step, layer: hit[0].layer, how: `R4 비고(도구 ${d.ko})` };
  }
  for (const kw of ['렌즈', '도구']) {
    if (!note.includes(kw)) continue;
    const hit = mine.filter((f) => f.step.includes(kw));
    if (hit.length === 1) return { step: hit[0].step, layer: hit[0].layer, how: `R4 비고(${kw})` };
  }
  return { step: null, layer: null, how: '미기재' };
}

/**
 * ★**질문 슬롯이 무엇을 묻는 자리인가**(`0236` 조건 3-c · ⛔**문구 0** — **묻는 대상**만).
 *
 * ⛔**지어내지 않는다.** 셋 중 하나에서만 온다:
 *   ① 슬롯 이름이 **도구**를 가리키면(`q_pend`·`q_crystal`·`q_almanac`) → §1 ② 의 **그 도구가 여는 층**.
 *   ② 그 밖의 질문 슬롯 → **그 면의 걸음들이 여는 층**(⛔어느 걸음인지는 09장이 안 적었다 ·
 *      규약 8 ⓐ 가 「걸음은 **값**이다」라고 말한 그 자리다 — **후보를 다 적는다**).
 *   ③ 아무것도 안 읽히면 **「09장이 안 말한다」**가 답이다.
 */
export function asksOf(slot, row, m, faces = faceTokens(row.faceCell)) {
  /* ⚠️★**면 칸의 `all` 을 그대로 믿으면 안 된다** — `{q1..3}` 의 조건 축은 「면 2(today·board ·
   *   **궁합은 `{q_couple*}`**)」라고 **글자로 빼 놓았다**. ⇒ 호출부가 **그 슬롯의 갈래가 실제로 선 면**을
   *   넘겨 주면 그것을 쓴다(첫 판은 `all` 을 믿어 궁합 걸음까지 후보로 실었다). */
  const mine = m.frames.filter((f) => faces.some((x) => f.face === m.names[x]));
  /* ① 도구 — 슬롯 이름 안의 도구 조각을 §3 의 id·한국어 이름과 맞춘다. */
  const short = { pend: 'pendulum', crystal: 'crystal', almanac: 'almanac', dice: 'dice' };
  const tag = Object.keys(short).find((k) => slot.includes(`q_${k}`));
  if (tag) {
    const d = m.inst.find((x) => x.id === short[tag]);
    if (!d) die(`§3 에 도구 \`${short[tag]}\` 가 없다`);
    const fr = mine.find((f) => f.layer.includes(d.ko));
    if (!fr) return { what: `도구 \`${d.id}\`(${d.ko}) — §1 이 그 도구의 여는 층을 안 적었다`, from: '§3 도구 id' };
    const seg = fr.layer.split('·').find((s) => s.includes(d.ko)) || fr.layer;
    return { what: `\`${d.id}\`(${d.ko})가 여는 층 — ${seg.trim()}`, from: `§1 ${fr.step}` };
  }
  /* ② ★**「면별 첫 질문」은 장이 글자로 적었다** — 그 면의 **첫 걸음**이다(⛔추정이 아니라 인용). */
  if (/면별 첫 질문/.test(row.axis) && /^\{q_[a-z]+1\}$/.test(slot) && !/couple/.test(slot)) {
    const first = mine[0];
    if (first) {
      return {
        what: `그 면의 **첫 걸음**이 여는 층 — ${first.step} → ${first.layer}`,
        from: '§2 조건 축 「면별 첫 질문」 + §1 첫 행',
        candidates: [`${first.step} → ${first.layer}`],
      };
    }
  }
  /* ③ 그 면의 걸음들이 여는 층 — ⛔짝은 안 짓는다(규약 8 ⓐ: 걸음이 **값**이다). */
  if (!mine.length) return { what: '09장이 안 말한다', from: '—', candidates: [] };
  const layers = [...new Set(mine.map((f) => `${f.step} → ${f.layer}`))];
  return {
    what: `그 걸음의 여는 층 — **후보 ${layers.length}**(아래 범례)`,
    from: `§1 ${faces.map((f) => m.names[f]).join('·')} · ⛔짝은 09장 미기재(규약 8 ⓐ)`,
    candidates: layers,
  };
}

/** 면 토큰 → §2-b 화면 이름(슬롯 있다 ✅ 인 행만). 없으면 「§2-b 미기재」. */
export function screenFor(face, screens) {
  const kw = { today: '오늘', couple: '궁합', board: '보드' }[face];
  const hit = screens.filter((s) => s.has.includes('✅') && s.screen.includes(kw));
  return hit.length ? hit.map((s) => s.screen).join(' / ') : '§2-b 미기재';
}

/* ══ 5. 표 ═════════════════════════════════════════════════════════════ */

/** @param {string} [md] 읽을 09장 — 기본은 지금 장 · ★`0253` 부터 재생 사슬이 **옛 장**을 넘긴다(`0253-chapter-pin`). */
export function material(n = 4000, md = md09()) {
  const rows = stepRows(md);
  const frames = frameRows(md);
  const screens = screenRows(md);
  const inst = instruments(md);
  const names = faceNames(frames);
  const ctx = { vocab: vocab(n), inst, frames, names };

  const table = [];
  for (const row of rows) {
    const rowFaces = faceTokens(row.faceCell);
    for (const br of branchesOf(row, ctx)) {
      /* ★**면은 갈래가 아니다**(§2-a 규약 2) — 한 갈래가 여러 면에 **같이 뜬다**.
       *   ⇒ 행을 면마다 복제하지 않고(그러면 230 이 깨진다) **면마다 걸음을 따로 붙인다**. */
      const faces = br.face ? [br.face] : rowFaces;
      const seats = faces.map((f) => (br.step
        ? { face: f, step: br.step, layer: (frames.find((x) => x.step === br.step) || {}).layer || '', how: br.stepWhy }
        : { face: f, ...stepFor(br.slot, row, f, ctx) }));
      table.push({
        slot: br.slot, name: br.name, opens: br.opens,
        faces, seats,
        screen: faces.map((f) => screenFor(f, screens)).join(' / '),
        kind: row.kind, note: row.note, cell: row.slots.join(''),
      });
    }
  }

  /* 이웃 — 같은 (면, 걸음) 에 서는 다른 슬롯. */
  const by = new Map();
  for (const r of table) {
    for (const s of r.seats) {
      if (!s.step) continue;
      const k = `${s.face}|${s.step}`;
      if (!by.has(k)) by.set(k, new Set());
      by.get(k).add(r.slot);
    }
  }
  for (const r of table) {
    const n = new Set();
    for (const s of r.seats) {
      if (!s.step) continue;
      for (const x of by.get(`${s.face}|${s.step}`)) if (x !== r.slot) n.add(x);
    }
    r.neighbors = [...n];
    r.seated = r.seats.some((s) => s.step);
  }

  /* ★★**규약 8 — 걸음이 안 붙은 자리를 셋으로 가른다**(`0236` 조건 3-a).
   *   ⛔「미기재」 한 통으로 두지 않는다 — 그 셋은 **뜻이 다르다**. */
  const kinds = rule8(md);
  for (const r of table) {
    if (r.seated) { r.rule8 = null; continue; }
    const mine = rows.find((x) => x.slots.join('') === r.cell).slots;
    const hit = kinds.filter((k) => mine.some((s) => k.slots.includes(s)));
    if (hit.length > 1) die(`규약 8 의 갈래가 둘 이상 걸린다 — ${r.cell}(${hit.map((k) => k.mark).join(',')})`);
    r.rule8 = hit[0] || null;                    // ⛔없으면 **규약도 안 적은 것** — 그것이 넷째 통이다
  }
  return { table, rows, frames, screens, inst, names, by, kinds };
}

/* ══ 6. 보고 ═══════════════════════════════════════════════════════════ */

export function report(n = 4000) {
  const m = material(n);
  const { table, rows } = m;
  const declaredSum = rows.reduce((a, r) => a + r.declared, 0);
  const slots = rows.flatMap((r) => r.slots);
  const zeroRows = rows.filter((r) => r.declared === 0);
  const zeroSlots = zeroRows.flatMap((r) => r.slots);
  const inTable = new Set(table.map((r) => r.slot));

  const questionSlots = slots.filter((s) => /^\{q/.test(s));
  const qRows = table.filter((r) => /^\{q/.test(r.slot));
  const kindsRaw = [...new Set(rows.map((r) => r.kind))];
  const norm = (k) => k.replace(/★/g, '').replace(/\([^)]*\)/g, '').replace(/\s+/g, '').trim();
  const kindsNorm = [...new Set(rows.map((r) => norm(r.kind)))];
  const esc = (s) => String(s).replace(/\|/g, '\\|');
  const hows = [...new Set(table.flatMap((r) => r.seats.map((s) => s.how)))];
  const howCount = (h) => table.reduce((a, r) => a + r.seats.filter((s) => s.how === h).length, 0);
  const unseated = table.filter((r) => !r.seated);
  const partial = table.filter((r) => r.seated && r.seats.some((s) => !s.step));

  const L = [];
  L.push('# 걸음 **230** — 쓰기 재료표 (생성물 · `0234` 조건 1)');
  L.push('');
  L.push('> `node tools/measure/0234-step-material.mjs` 가 만든 **생성물**입니다 — 손으로 고치지 마세요.');
  L.push('> ⛔**문장 0**: 이 표는 자리의 **성질**만 냅니다(문구는 감독이 씁니다).');
  L.push('> 갈래의 **수와 꼴**은 09장 §1·§2·§2-a·§2-b·§3 문면에서, **값 이름**은 그 칸의 괄호 ·');
  L.push(`> 트레이스 실측(\`0218\` 코퍼스 n=${n}) · 엔진 상수에서만 왔습니다. **어림·폴백 0**.`);
  L.push('');
  L.push('## 값');
  L.push('');
  L.push('| 무엇 | 수 | 어디서 |');
  L.push('|---|---|---|');
  L.push(`| **표 행(갈래)** | **${table.length}** | 09장 §2 열일곱 칸의 선언 합 **${declaredSum}** 과 **같다**(칸마다 검산) |`);
  /* ★**항등이 서야 한다** — 44 = 표에 실린 것 + 갈래 0 인 것 + **다른 축에서 세는 것**.
   *   ⚠️첫 판은 앞의 둘만 적어 **43** 이 됐다(⛔합이 안 서는 값을 적지 않는다). */
  const elsewhere = slots.filter((s) => !inTable.has(s) && !zeroSlots.includes(s));
  L.push(`| 슬롯(§2) | **${slots.length}** | 표에 실린 것 **${inTable.size}** + 갈래 0 **${zeroSlots.length}**`
    + ` + 다른 축에서 셈 **${elsewhere.length}**(${elsewhere.map((s) => `\`${s}\``).join(' ')} · §2-a 규약 4)`
    + ` = **${inTable.size + zeroSlots.length + elsewhere.length}** |`);
  L.push(`| 걸음이 붙은 행 | **${table.length - unseated.length}** | R1/R2/R3/R4 · 적어도 한 면에서 |`);
  L.push(`| ★**걸음이 안 붙은 행** | **${unseated.length}** | ★**규약 8 의 세 꼴로 갈랐다**(아래) — ⛔「걸음이 없다」가 아니다 |`);
  L.push(`| 면이 여럿인데 일부만 붙은 행 | **${partial.length}** | 한 면은 붙고 다른 면은 미기재 |`);
  L.push(`| 「무엇을 하는 자리인가」 갈래 | 원문 **${kindsRaw.length}** · 묶으면 **${kindsNorm.length}** | 09장 §2 「종류」 칸 |`);
  L.push('');
  L.push(`★**붙인 규칙별**(면×행): ${hows.map((h) => `${h} ${howCount(h)}`).join(' · ')}`);
  L.push('');
  L.push('## 1-b — ★**같은 걸음에 몇 자리가 같이 뜨나**(목소리가 섞이면 여기서 보인다)');
  L.push('');
  L.push('| 면 | 걸음 | 슬롯 수 | 슬롯 | 갈래 행 |');
  L.push('|---|---|---|---|---|');
  const seats = [...m.by.entries()].sort();
  for (const [k, set] of seats) {
    const [face, step] = k.split('|');
    const cnt = table.filter((r) => r.seats.some((s) => s.face === face && s.step === step)).length;
    L.push(`| ${face} | ${step} | **${set.size}** | ${[...set].map((s) => `\`${s}\``).join(' ')} | ${cnt} |`);
  }
  const sizes = seats.map(([, s]) => s.size);
  L.push('');
  L.push(`★한 걸음에 같이 서는 슬롯 — **${Math.min(...sizes)} ~ ${Math.max(...sizes)}**`
    + `(걸음 ${seats.length} 자리 · 평균 ${(sizes.reduce((a, b) => a + b, 0) / seats.length).toFixed(1)}).`);
  L.push(`⚠️**걸음이 안 붙은 ${unseated.length} 행은 이 표에 없다** — 그만큼 이 수는 **아래로 치우친다**.`);
  L.push('★다만 그 셋 중 **ⓒ(층에 붙는다)는 원래 이 표에 설 자리가 아니고**, ⓐ(걸음이 값)는 **걸음마다 하나씩**');
  L.push('서므로 **어느 걸음이든 +1** 이다 — ⇒ ★**치우침의 크기는 갈래마다 다르다**(규약 8).');
  /* ★**갈래가 0 인데 자리는 있는 곳** — 이 표는 갈래 행으로 세므로 원리적으로 안 보인다.
   *   09장이 비고에 글자로 적어 둔 것을 그대로 옮긴다(⛔내가 판단하지 않는다). */
  const siRow = rows.find((r) => r.slots.join('') === '{signal}{interp}');
  const si3 = (siRow.note.match(/★걸음 ③[^·]*·[^·]*/) || [])[0];
  if (si3) {
    L.push('');
    L.push(`⚠️★**걸음 ③ 에는 이 표에 없는 이웃이 둘 더 선다** — 09장 비고가 글자로 적었다: 「${si3.trim()}」.`);
    L.push('그 둘의 갈래는 **타로 162** 에서 세므로(§2-a 규약 4) **이 표에 행이 없다** —');
    L.push('★**행이 없다는 것이 자리가 없다는 뜻이 아니다.**');
  }
  L.push('');
  L.push('## 1-c — ★**질문 슬롯은 답이 아니라 질문이다**(쓰는 법이 다르다)');
  L.push('');
  L.push(`### ★★이름을 **둘로 못 박는다** — \`${Q_NAMES.slot}\` / \`${Q_NAMES.branch}\`(\`0238\` 조건 3-b)`);
  L.push('');
  L.push('| 이름 | 수 | 무엇을 세나 | 언제 이 이름을 쓰나 |');
  L.push('|---|---|---|---|');
  L.push(`| **${Q_NAMES.slot}** | **${questionSlots.length}** | 09장 §2 의 슬롯 이름 중 \`q\` 로 시작하는 것(전수) | 「**자리**가 몇인가」 — 화면에 서는 질문 칸 |`);
  L.push(`| **${Q_NAMES.branch}** | **${qRows.length}** | 그 슬롯들의 갈래(= **쓸 것**의 수) | 「**쓸 것**이 몇인가」 — 집필 분량 |`);
  L.push('');
  L.push(`⇒ ★**둘은 다른 것을 센다.** ⛔**「${BANNED_COUNT_PHRASE}」는 금지어**다(\`0238 §1-ⓔ\`) —`);
  L.push('★**그 말은 어느 쪽인지 안 말한다.** 수를 하나로 못 박는 대신 **이름을 둘로** 못 박았다.');
  L.push('');
  L.push(`⚠️★**발주 \`0234\` 1-c 가 적은 「17」은 어느 쪽으로도 안 나온다** — ${Q_NAMES.slot} ${questionSlots.length} 도, `
    + `${Q_NAMES.branch} ${qRows.length} 도 아니다. 감독이 \`0236 §0-①\` 에서 **셈법이 없는 수였다**고 적었다.`);
  L.push('★이름이 `q` 로 시작하는 슬롯은 §2 에 **그 열셋뿐**이다(전수).');
  L.push('');
  L.push('### ★그 자리가 **무엇을 묻는 자리인가** (⛔문장 0 · **묻는 대상**만)');
  L.push('');
  L.push('| 슬롯 | 칸 | 면 | 갈래 행 | ★묻는 대상 | 어디서 읽었나 |');
  L.push('|---|---|---|---|---|---|');
  const legend = new Map();
  for (const s of questionSlots) {
    const rs = table.filter((r) => r.slot === s);
    const row = rows.find((r) => r.slots.includes(s));
    /* ★그 슬롯의 갈래가 **실제로 선 면**을 넘긴다(면 칸의 `all` 이 아니라 · `asksOf` 머리 주석). */
    const seen = [...new Set(rs.flatMap((r) => r.faces))];
    const ask = asksOf(s, row, m, seen.length ? seen : undefined);
    if (ask.candidates && ask.candidates.length > 1) legend.set(ask.candidates.join('|'), ask.candidates);
    L.push(`| \`${s}\` | \`${row.slots.join('')}\` | ${row.faceCell.replace(/\|/g, '\\|')} | ${rs.length} `
      + `| ${esc(ask.what)} | ${esc(ask.from)} |`);
  }
  L.push('');
  if (legend.size) {
    L.push('**범례 — 후보 걸음의 여는 층**(§1 그대로)');
    L.push('');
    let i = 0;
    for (const cands of legend.values()) {
      i += 1;
      L.push(`- **후보 ${cands.length}**(${i}): ${cands.map((c) => esc(c)).join(' · ')}`);
    }
    L.push('');
  }
  L.push('⛔**문구를 안 지었다** — 이 칸은 「그 자리가 **무엇에 대해** 묻나」이고, 전부 09장 §1·§2 문면에서 왔다.');
  L.push('');
  L.push('## 1-d — ★**갈래 0 인 슬롯은 이 표에 없다**(자리값은 문구가 아니다 · §2-a 규약 6)');
  L.push('');
  L.push(`갈래 0 인 칸 **${zeroRows.length}** · 그 슬롯 **${zeroSlots.length}** — ${zeroSlots.map((s) => `\`${s}\``).join(' ')}`);
  L.push(`표에 있나 — **${zeroSlots.filter((s) => inTable.has(s)).length ? '★있다(결함)' : '없다 ✅'}**`);
  L.push('');
  if (unseated.length) {
    L.push('## ★★걸음이 안 붙은 자리 — **세 꼴로 갈랐다**(09장 §2-a 규약 8 · `0236` 조건 3-a)');
    L.push('');
    L.push('⛔**「미기재」 한 통으로 두지 않는다** — 셋은 **뜻이 다르다**. 갈래는 **규약 8 이 이름으로 적은 슬롯**에서 왔다.');
    L.push('');
    L.push('| 갈래 | 뜻 | 갈래 행 | 칸 |');
    L.push('|---|---|---|---|');
    for (const k of m.kinds) {
      const rs = unseated.filter((r) => r.rule8 && r.rule8.mark === k.mark);
      const cs = [...new Set(rs.map((r) => r.cell))];
      L.push(`| **${k.mark}** ${k.name} | ${k.mark === 'ⓐ' ? '걸음이 **값**이다(걸음마다 하나씩 선다)' : k.mark === 'ⓑ' ? '붙는 걸음이 있는데 **이 장이 안 적었다**' : '**층에 붙는다**(걸음에 안 붙는다 · 03장 §4)'} `
        + `| **${rs.length}** | ${cs.map((c) => `\`${c}\``).join(' ') || '—'} |`);
    }
    const noRule = unseated.filter((r) => !r.rule8);
    L.push(`| ★**규약도 안 적음** | 규약 8 의 셋 중 어디에도 안 걸린다 | **${noRule.length}** | ${[...new Set(noRule.map((r) => `\`${r.cell}\``))].join(' ') || '—'} |`);
    L.push(`| **합** | | **${unseated.length}** | |`);
    L.push('');
    const bRows = unseated.filter((r) => r.rule8 && r.rule8.mark === 'ⓑ');
    if (bRows.length) {
      L.push('### ⓑ — ★**어느 줄에서 읽었나**(⛔추정이 아니라 인용)');
      L.push('');
      L.push('| 칸 | 갈래 행 | 09장 줄 | 읽은 문면 | §2 비고가 적은 것 |');
      L.push('|---|---|---|---|---|');
      for (const c of [...new Set(bRows.map((r) => r.cell))]) {
        const rs = bRows.filter((r) => r.cell === c);
        const row = rows.find((r) => r.slots.join('') === c);
        L.push(`| \`${c}\` | **${rs.length}** | §2-a 규약 8(L${rs[0].rule8.line}) | ${rs[0].rule8.quote || '—'} `
          + `| ${row.note.replace(/\|/g, '\\|').slice(0, 60)} |`);
      }
      L.push('');
      L.push('⛔**그래도 걸음 이름은 안 적었다** — 규약 8 이 「합류 뒤」라고만 말하고 **어느 걸음인지는 안 말한다**.');
      L.push('★읽히는 만큼만 적는다(규약 8 의 「문면에서 읽히면 적고, 안 읽히면 추정 금지」).');
      L.push('');
    }
    L.push('⛔**추정해서 채우지 않았다** — 채우면 그것이 09장에 없는 말을 표로 만드는 것이다.');
    L.push('');
  }
  L.push('## 230 행');
  L.push('');
  L.push('| # | 슬롯 | 갈래 이름 | ★여는 트레이스 값(필드와 값) | 면 | 걸음 | 여는 층(§1) | 화면(§2-b) | 이웃 슬롯 | ★무엇을 하는 자리인가 | 붙인 규칙 |');
  L.push('|---|---|---|---|---|---|---|---|---|---|---|');
  table.forEach((r, i) => {
    /* ★걸음이 안 붙은 자리는 **규약 8 의 갈래 이름**으로 적는다(⛔「미기재」로 뭉치지 않는다). */
    const noStep = r.rule8 ? `★${r.rule8.mark} ${r.rule8.name}` : '★규약도 안 적음';
    const seatTxt = r.seats.map((s) => `${s.face}: ${s.step || noStep}`).join(' · ');
    const layerTxt = [...new Set(r.seats.map((s) => s.layer).filter(Boolean))].join(' · ') || '—';
    L.push(`| ${i + 1} | \`${r.slot}\` | ${esc(r.name)} | ${esc(r.opens.join(' · '))} | ${r.faces.join('·')} `
      + `| ${esc(seatTxt)} | ${esc(layerTxt)} | ${esc(r.screen)} `
      + `| ${r.neighbors.length ? r.neighbors.map((s) => `\`${s}\``).join(' ') : '—'} | ${esc(r.kind)} `
      + `| ${[...new Set(r.seats.map((s) => s.how))].join(' · ')} |`);
  });
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **문장 품질·내용** — 이 자는 글자를 안 만들고 안 읽는다.');
  L.push('- **이 갈래가 옳은가** — 09장이 정본이다(자는 읽고 검산만 한다).');
  L.push('- **풀 깊이**(한 자리에 몇 벌) · `vi` · 타로 **162**(§2-a 규약 4 · 별도 축) · 리포트 `{r_*}` **36**(걸음이 없다).');
  L.push('- 걸음이 **미기재**인 자리의 실제 걸음 — ★**추정하지 않았다**(감독 자리).');
  return { L, m, table, unseated, questionSlots, qRows, zeroSlots, kindsRaw, kindsNorm, seats, declaredSum };
}

if (isMain(import.meta.url)) {
  const out = arg('out', '_workspace/0234');
  const n = Number(arg('n', '4000'));
  const r = report(n);
  mkdirSync(join(ROOT, out), { recursive: true });
  writeFileSync(join(ROOT, out, 'step-230.md'), `${r.L.join('\n')}\n`, 'utf8');

  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  console.log('');
  say('표 행(갈래)', `${r.table.length}  (09장 선언 합 ${r.declaredSum})`);
  say('슬롯', `${r.m.rows.flatMap((x) => x.slots).length}  (표에 실린 것 ${new Set(r.table.map((x) => x.slot)).size})`);
  say('★걸음 안 붙은 행', `${r.unseated.length}  (규약 8: ${r.m.kinds.map((k) => `${k.mark} ${r.unseated.filter((x) => x.rule8 && x.rule8.mark === k.mark).length}`).join(' · ')}`
    + ` · 규약도 안 적음 ${r.unseated.filter((x) => !x.rule8).length})`);
  say('1-b 한 걸음의 슬롯', `${Math.min(...r.seats.map(([, s]) => s.size))} ~ ${Math.max(...r.seats.map(([, s]) => s.size))} (걸음 자리 ${r.seats.length})`);
  say('1-c 질문 슬롯', `${r.questionSlots.length}  (갈래 행 ${r.qRows.length})`);
  say('1-d 갈래 0 슬롯', `${r.zeroSlots.length}  (표에 ${r.zeroSlots.filter((s) => r.table.some((x) => x.slot === s)).length})`);
  say('「무엇을 하는 자리」 갈래', `원문 ${r.kindsRaw.length} · 묶으면 ${r.kindsNorm.length}`);
  say('산출', `${out}/step-230.md`);
  console.log('');
  console.log('PASS');
}
