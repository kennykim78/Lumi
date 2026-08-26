/**
 * ★★**컴프 문자열의 「틀」과 「값」을 가른다** (2026-08-24 · 지시 `0082` 조건 1).
 *
 * ★**왜** — 디자인이 `14c`·`14g` 에 **「다섯 중 셋이 자정을 넘겨요」**를 그렸다. 우리는 그것을
 *   **고정 문안**으로 읽고 니들·인용·커버리지에 **리터럴로 못 박았다.** 그런데 그 문장은
 *   **`N`·`전체` 로 만들어지는 자리**다(회신 원문: 「생성 규칙은 N/전체가 2~3일 때만」).
 *   ⇒ ★**컴프는 문장을 그린 게 아니라 문장이 만들어지는 자리를 그렸다.**
 *
 * ★★**「문자열을 구조로 해석하는 코드」의 거울**(`CLAUDE.md` 규율 · 조건 1ⓓ):
 *   그 규율은 **구조를 문자열로 읽어** 조용히 틀리는 것을 막는다. 이번은 **반대 방향**이다 —
 *   **틀을 값으로 읽었다.** 둘 다 **문법적으로는 성공하고 의미적으로 틀린다**(예외도 안 나고
 *   게이트도 통과한다). 같은 병의 **두 얼굴**이라 처방도 같다: **뮤테이션 · 절대수 · 모르면 터진다.**
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것**:
 *   - **본다**: 우리가 리터럴로 잠근 컴프 문구 중 **수사(數詞)·숫자·순번을 담은 것**.
 *   - **안 본다**: 그 수가 **실제로 방 상태에서 나오는지**(디자인 의도) — 그건 **읽어서 등재**한다.
 *   ★**「목록에 없다」는 「틀이 없다」가 아니다.**
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { artboardIds, extractArtboard } from './comp-mirror-diff.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const LIVE = join(ROOT, '_comp-import', 'live-Yeona-Redesign.dc.html');

/**
 * ★**수를 담은 조각** — 아라비아 숫자와 **한글 수사**를 같이 본다.
 *   ⚠️ 한글 수사를 빼면 **바로 이번 사고를 못 본다**(「다섯 중 셋」에는 아라비아 숫자가 없다).
 */
/**
 * ★★**수사는 한 곳에서 판다**(2026-08-24 · 이 회차의 축이 이 파일에 그대로 적용됐다).
 *
 * 첫 판은 이 목록을 **세 번 손으로 적었다**(`NUMERIC_RE` · `SLOT` 의 전체 자리 · `SLOT` 의 개수 자리).
 * 그리고 **한 군데에만 `넷` 을 빠뜨려** 「넷 중 둘이」가 정규화되지 않았다 — `T1` 이 잡았다.
 * ★**같은 목록을 세 번 적으면 두 번은 틀린다.** `0080` 이 연 축이 **내가 방금 쓴 파일**에 나왔다.
 */
export const KO_NUM = Object.freeze({
  /** 관형사형 — 단위 앞에 온다(`한 명`·`세 번째`). */
  det: ['한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'],
  /** 명사형 — 홀로 선다(`하나`·`둘`·`셋`). ★`넷` 을 빠뜨린 것이 첫 판의 결함이다. */
  noun: ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'],
  /** 수사 뒤에 오는 단위. */
  unit: ['명', '번째', '번', '중', '개', '시', '가지'],
});
const alt = (xs) => xs.join('|');
/** 전체·부분 어느 자리에나 올 수 있는 수사(관형사형 + 명사형). */
const ANY_NUM = alt([...new Set([...KO_NUM.det, ...KO_NUM.noun])]);

export const NUMERIC_RE = new RegExp(
  `\\d|(?:${alt(KO_NUM.det)})\\s*(?:${alt(KO_NUM.unit)})|(?:${alt(KO_NUM.noun)})(?![가-힣])`);
/* ⚠️★**첫 판은 너무 넓었다** — `[하둘셋넷]` 이 **「하기」의 「하」**를 물어 「질문하기」가 수사로 잡혔다.
 *   `copy-census` 1판(주석 오검출)·`narrow-grammar` 1판(145건)과 **같은 실패**다 —
 *   ★**좁아서 못 보는 것과 넓어서 묻히는 것은 대칭**이고, 나는 이 회차까지 **세 번째** 그랬다.
 *   ⇒ 한글 수사는 **단위와 함께** 오거나 **한 낱말로 끝날 때**만 센다. */

/** 자리표시로 정규화 — **틀은 틀로 대조한다**(조건 1ⓒ). */
export const SLOT = Object.freeze([
  [/\d+\s*\/\s*\d+/g, '{N}/{T}'],                                  // `3 / 5`
  [/\d+\s*번째/g, '{N}번째'],                                       // `3번째 카드`
  [/\d+\s*명/g, '{N}명'],                                           // `5명이 함께`
  // ★양쪽 다 **같은 목록**에서 만든다 — 한쪽만 손으로 적어 `넷` 을 빠뜨린 것이 첫 판의 결함이다.
  [new RegExp(`(?:${ANY_NUM})\\s*중\\s*(?:${ANY_NUM})`, 'g'), '{T} 중 {N}'],
  [/\d+/g, '{N}'],
]);

/** 문자열을 **틀**로 만든다(값을 자리표시로 바꾼다). */
export function toTemplate(s) {
  let out = String(s);
  for (const [re, rep] of SLOT) out = out.replace(re, rep);
  return out;
}

/** 두 문자열이 **같은 틀**인가 — 값이 달라도 참일 수 있다. */
export const sameTemplate = (a, b) => toTemplate(a) === toTemplate(b);

/**
 * ★**등재** — 읽어서 확인한 것만 올린다.
 *   `kind`: `'틀'`(값에서 생성된다) · `'값'`(진짜 고정 문안) · `'미판정'`(디자인에 물어야 안다).
 *   `locked`: 우리가 **리터럴로 못 박은 자리**(니들·인용·선언).
 */
/**
 * ★**분류 어휘 정본** — 읽는 쪽이 `by['틀']` 처럼 **손으로 적으면** 이름을 바꿀 때 조용히 깨진다
 *   (`silent-read` 의 `S6` 가 그 자리에서 울었다 · 2026-08-24). ⇒ **여기서 판다.**
 */
export const KINDS = Object.freeze(['틀', '값', '미판정']);
/** 분류별 빈 카운터 — 읽는 쪽이 키를 다시 적지 않게 **만들어 준다**. */
export const emptyKindCounts = () => Object.fromEntries(KINDS.map((k) => [k, 0]));

export const COMP_STRINGS = Object.freeze([
  {
    art: '14c', text: '다섯 중 셋이 화(火)예요', kind: '틀',
    slots: ['N=셋', '전체=다섯', '근거=화(오행)'],
    locked: ['tools/comp-reimport.mjs PREDICTIONS S1.came', '.Lumi_doc/design-requests.md RC12·RC15 회신'],
    why: '★회신 원문이 **「생성 규칙은 N/전체가 2~3일 때만」**이라고 못 박았다 — 이 문장은 **집계 결과**다. '
      + '⚠️★**2026-08-25 RC15 로 근거가 바뀌었다**: 「자정을 넘겨요」(수면 시각 · **우리가 못 만든다**) → '
      + '「화(火)예요」(오행 · **만들 수 있다**). ★**틀은 그대로고 근거만 갈렸다**',
  },
  {
    art: '14g', text: '다섯 중 셋이', kind: '틀',
    slots: ['N=셋', '전체=다섯'],
    locked: ['tools/comp-reimport.mjs PREDICTIONS S2.came'],
    why: '같은 문장을 낭독 모드가 두 줄로 나눠 그린다 — **줄바꿈이 다를 뿐 같은 틀**이다. '
      + '⚠️★내 `S2` 니들이 **붙인 형태**를 써서 틀림으로 은퇴했다(도착은 맞았다)',
  },
  {
    art: '14g', text: '3 / 5', kind: '틀',
    slots: ['N=3', '전체=5'],
    locked: [],
    why: '★**같은 수를 숫자로도 그렸다** — 「다섯 중 셋」의 아라비아 판본이다. '
      + '⚠️ 니들에 안 잡혀 있었다(리터럴로 못 박은 적이 없다) — **못 박지 않아서 안 틀렸을 뿐**이다',
  },
  {
    art: '14c-2', text: '3번째 카드', kind: '틀',
    slots: ['N=3(스택 순번)'],
    locked: [],
    why: '카드 스택의 **순번**이다 — 몇 번째 카드인지는 방마다 다르다',
  },
  {
    art: '14c', text: '3번째 카드', kind: '틀',
    slots: ['N=3(스택 순번)'],
    locked: [],
    why: '`14c-2` 와 같은 자리 — **빈 자리 카드가 이 자리를 대신한다**(조건 2ⓒ)',
  },
  {
    art: '3d', text: '5명이 함께 보는 중', kind: '틀',
    slots: ['N=5(방 인원)'],
    locked: ['.Lumi_doc/lumi-comp-extraction-incidents.md(사고 기록의 인용)'],
    why: '방 인원이다. ★**이미 배선돼 있다** — `i18n board.viewingCount` 가 `{count}` 로 받는다',
  },
  {
    art: '14a', text: '3개 남았어요', kind: '틀',
    slots: ['N=3(남은 비밀 수)'],
    locked: ['tools/comp-reimport.mjs PREDICTIONS'],
    why: '★**전수가 찾아낸 새 자리**(등재를 손으로 쓸 때 못 봤다). 같은 장이 '
      + '「오늘 이 모임에 비밀이 **5개** 있어요」도 그린다 — **5개 중 3개 남음**이라 둘 다 값에서 나온다. '
      + '⚠️ 우리가 **리터럴로 잠갔다** — `14c`·`14g` 와 같은 위험이 이미 있었다',
  },
  {
    art: '14a', text: '하나 열기', kind: '값',
    slots: [],
    locked: ['tools/comp-reimport.mjs PREDICTIONS'],
    why: '★**수사가 들었지만 틀이 아니다** — 「하나」는 버튼이 하는 일(한 장을 연다)이지 '
      + '방 상태에서 나오는 수가 아니다. ⚠️**수가 있다고 다 틀은 아니다** — 그 반대 오독을 여기 못 박는다',
  },
  {
    art: '3d', text: '오늘의 케미 1위', kind: '값',
    slots: [],
    why: '★**1위는 고정이다** — 순위 이름이지 방 상태에서 나오는 수가 아니다(2위 카드는 없다). '
      + '⚠️ 이것을 틀로 읽으면 **반대 방향의 오독**이 된다',
  },
  {
    art: '14c', text: '불 기운이 몰려 있어요', kind: '틀',
    slots: ['성향=불(오행)'],
    /* ★★**RC15 회신 대기**(2026-08-24 · 지시 0084 조건 3ⓑⓒ). 발신은 **Kenny 자리**이고
     *   ⚠️ **니들 등재는 발신 뒤**다 — 안 보낸 것을 「물어봤다」로 적으면 그 자체가 거짓이 된다.
     *   ★그래서 여기에 **대기 표시만** 두고 `request-probe` 에는 **안 넣었다.** */
    why: '★★**RC15 가 답했다 — ① 성향 이름(틀)이다**(2026-08-25 · 미판정 해소). '
      + '그리고 디자인이 **「늦게 자는」은 채워 넣은 예시였고 우리가 만들 수 없는 입력이었다**며 '
      + '**오행으로 바꿔** 재업로드했다. ⇒ 성향은 `engine/aggregate.js TRAITS` 가 든다(오행 3 · 취향 2 · 띠 1). '
      + '★디자인 문장: **「지어낸 자리를 컴프에 남겨 두면 다음 회차에 또 근거를 찾게 된다」** — '
      + '`0083` 의 「지어내지 말고 자리만 남긴다」를 **반대편에서** 말한 것이다',
  },
  /* ══ 2026-08-26 RC16+RC17 — ★**내가 방금 잠근 셋**을 여기 등재한다 ═══════════════════════
   *
   * ★★**이 셋은 「도착이 만든 것」이 아니라 「내 예측이 만든 것」이다.** `T7`/`T8` 이 울린 이유가
   *   내가 `PREDICTIONS` 에 **틀을 리터럴로 적었기** 때문이다 — 감독이 `0082` 에서 지목한
   *   **「니들·인용 축이 틀을 리터럴로 잠갔다」가 이 회차에 다시 일어났다.**
   * ⇒ 니들을 지우지 않는다(예측 기록이다). **틀이라는 사실을 여기 적어** 다음 값 이동을
   *   「안 생겼다」로 오판하지 않게 한다 — `checkPredictions` 의 `toTemplate` 경로가 그때 일한다. */
  {
    art: '14d', text: '나무 기운이 4명이에요', kind: '틀',
    slots: ['N=4(그 성향인 사람 수)', '성향=나무(오행)'],
    locked: ['tools/comp-reimport.mjs PREDICTIONS T7.came'],
    why: '★★**RC17 이 확률 말투를 걷어내고 그 자리에 놓은 문장**이다(`이런 판은 12번 중 1번` → 이 문장). '
      + '방마다 수가 다르므로 **틀**이다. ⚠️**`14d` 주석도 같이 뒤집혔다** — 옛 주석이 '
      + '「희귀함은 "12번 중 1번" 같은 확률 말투로만」이라 **다음 사람이 옛 문구를 다시 그릴 근거**였는데 '
      + '지금은 「빈도·확률·모집단 표현 금지(R5 % 금지 린트) — 그 판의 구성만 서술」로 반대편에 선다. '
      + '★**문구를 고치고 그것을 정당화하던 주석을 남겨 두면 다음 사람이 그 주석을 근거로 되돌린다**',
  },
  {
    art: '6b', text: '482619', kind: '틀',
    slots: ['방 코드 6자리'],
    locked: ['tools/comp-reimport.mjs PREDICTIONS T4.came', 'tools/citation-deps.mjs ARRIVAL_MARKERS'],
    why: '★RC16 ② 로 컴프가 `4B2K` → `482619` 로 **6자리 통일**했다(`api/room.php` 와 일치). '
      + '**방마다 다른 값**이라 명백한 틀이다. ⚠️ 그런데 우리는 이 값을 **두 곳에 리터럴로** 들고 있었고 '
      + '(`ARRIVAL_MARKERS` + `codeIds` 하드코딩) **값이 바뀌자 한 곳만 고쳐서는 조용히 0 이 났다** — '
      + '2026-08-26 에 `codeIds` 를 등재 파생으로 바꿔 사본 하나를 없앴다. '
      + '★같은 값이 `14h`(로스터 머리)에도 있다 — 이 행은 전수가 `6b` 에서 잡은 판본이다',
  },
  {
    art: '5a-2', text: '(2번째 사람)', kind: '틀',
    slots: ['N=2(돌려 쓰기 순번)'],
    locked: ['tools/comp-reimport.mjs PREDICTIONS T2.came'],
    why: '★RC16 ① 신규 프레임의 이름 필드 부연 — **한 기기를 돌려 쓰는 순번**이라 3·4번째로 계속 간다. '
      + '⚠️ 니들을 `부를 이름 (2번째 사람)` 으로 **붙여** 쓰지 않고 두 조각으로 나눈 것은 '
      + '`5a` 가 이미 `부를 이름` / `(선택)` 로 나눠 그리기 때문이다 — **노드 경계 지식**을 썼다',
  },
]);

/** 컴프 전수에서 **수를 담은 문자열**을 뽑는다 — 등재가 빠뜨린 것이 있나. */
export function numericStrings(live = readFileSync(LIVE, 'utf8')) {
  const out = [];
  for (const art of artboardIds(live)) {
    const s = extractArtboard(live, art) || '';
    const lines = [...new Set(s.replace(/<[^>]+>/g, '\n').split('\n').map((x) => x.trim()))];
    for (const l of lines) {
      if (l.length < 2 || !NUMERIC_RE.test(l)) continue;
      out.push({ art, text: l, template: toTemplate(l) });
    }
  }
  return out;
}

/** 등재가 전수를 덮는가 — **덮지 못한 것을 수로 낸다**(0 이어도 찍는다). */
export function uncovered(live) {
  const reg = new Set(COMP_STRINGS.map((c) => `${c.art}|${c.text}`));
  return numericStrings(live).filter((r) => !reg.has(`${r.art}|${r.text}`));
}

/**
 * ★★**진짜 위험은 「틀인 것」이 아니라 「틀인데 우리가 리터럴로 잠근 것」이다**(조건 1ⓑ).
 *
 * 컴프에 수가 든 문자열은 많다(261건) — 대부분 **우리가 잠근 적이 없어서** 안 틀렸다.
 * ⚠️ 그건 **안전한 게 아니라 아직 안 건드린 것**이다.
 * ⇒ 우리가 **니들/예측으로 못 박은 문자열** ∩ **수를 담은 것** 을 낸다. 이게 **터질 수 있는 자리**다.
 */
export function lockedTemplates(live = readFileSync(LIVE, 'utf8')) {
  const src = readFileSync(join(ROOT, 'tools', 'comp-reimport.mjs'), 'utf8');
  const probe = readFileSync(join(ROOT, 'tools', 'request-probe.mjs'), 'utf8');
  const locked = new Set();
  for (const text of [src, probe]) {
    for (const m of text.matchAll(/'([^'\r\n]{2,})'/g)) locked.add(m[1]);
  }
  return numericStrings(live)
    .filter((r) => locked.has(r.text))
    .map((r) => ({ ...r, where: src.includes(`'${r.text}'`) ? 'comp-reimport' : 'request-probe' }));
}

if (process.argv[1] && process.argv[1].endsWith('template-literal.mjs')) {
  const live = readFileSync(LIVE, 'utf8');
  // ★키를 다시 적지 않는다 — `KINDS` 에서 만든다(어휘가 바뀌면 여기가 저절로 따라간다).
  const by = Object.fromEntries(KINDS.map((k) => [k, []]));
  for (const c of COMP_STRINGS) by[c.kind].push(c);
  console.log('\n=== 컴프 문자열 — 틀 ↔ 값(지시 0082 조건 1) ===\n');
  // ★분류를 손으로 나열하지 않는다 — `KINDS` 순서를 그대로 찍는다(어휘가 늘면 여기가 따라간다).
  console.log(`  등재 ${COMP_STRINGS.length}건 — `
    + KINDS.map((k, i) => `${i === 0 ? '★**' : ''}${k} ${by[k].length}${i === 0 ? '**' : ''}`).join(' · ') + '\n');
  for (const k of KINDS) {
    console.log(`  ── ${k === '틀' ? '★' : ''}${k} (${by[k].length}건) ──`);
    for (const c of by[k]) {
      console.log(`   ${c.art}  「${c.text}」`);
      if (c.slots.length) console.log(`      틀: 「${toTemplate(c.text)}」  ${c.slots.join(' · ')}`);
      // ★무엇을 기다리는지 찍는다 — 「미판정」만 있으면 **언제 풀리는지** 모른다.
      if (c.pending) console.log(`      ⏳ **${c.pending} 회신 대기**(발신 = Kenny · 니들 등재는 발신 뒤)`);
      if (c.locked && c.locked.length) console.log(`      ⚠️ 리터럴로 못 박은 자리: ${c.locked.join(' · ')}`);
      console.log(`      ${c.why}`);
    }
    console.log('');
  }
  /* ★**이 줄이 이 도구의 산출**이다 — 「수가 든 문자열」이 아니라 「**잠근** 문자열 중 수가 든 것」. */
  const lt = lockedTemplates(live);
  console.log(`  ── ★★**터질 수 있는 자리** — 우리가 리터럴로 잠근 컴프 문구 중 **수를 담은 것 ${lt.length}건** ──`);
  for (const r of lt) console.log(`   ${r.art}  「${r.text}」  → 틀 「${r.template}」   [${r.where}]`);
  if (!lt.length) console.log('   (없음)');
  console.log('  ⚠️ **나머지는 안전한 게 아니라 아직 안 건드린 것**이다 — 잠그는 순간 같은 위험이 생긴다.\n');

  const all = numericStrings(live);
  const un = uncovered(live);
  console.log(`  ── 전수 — 수를 담은 컴프 문자열 **${all.length}건** 중 등재 밖 ${un.length} ──`);
  for (const r of un.slice(0, 12)) console.log(`   ${r.art}  「${r.text}」  → 틀 「${r.template}」`);
  if (un.length > 12) console.log(`   … 그리고 ${un.length - 12}건(전량은 \`--all\`)`);
  if (process.argv.includes('--all')) for (const r of un.slice(12)) console.log(`   ${r.art}  「${r.text}」`);
  console.log('\n★**컴프는 문장을 그린 게 아니라 문장이 만들어지는 자리를 그렸다.**');
  console.log('⚠️ 이 도구는 **수가 있는지**만 본다 — 그 수가 방 상태에서 나오는지는 **읽어서 등재**한다.\n');
}
