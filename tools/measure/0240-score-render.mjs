#!/usr/bin/env node
/**
 * 0240 조건 3-a — ★**`{score}` 가 실제 렌더에서 어디에 그려지나**(⛔`web/` **읽기만** · 편집 0).
 *
 * ★**왜 이 자를 세우나** — 감독이 09장에 **「그 면의 합류 걸음 뒤」**라고 적었고,
 *   ⚠️**다시 열릴 조건**을 같이 달았다: 「렌더가 **합류가 아닌 걸음**에 그리면 그때는 **장이 틀렸다**」.
 *   ⇒ 이 자는 그 **반증 기회**다.
 *
 * ★★**그런데 반증하려면 나무가 있어야 한다.** 먼저 묻는 것은 「어디에 그리나」가 아니라
 *   ★**「그리기는 하나」**다 — ⛔**0 은 「없다」가 아니라 「못 봤다」일 수 있다**(상수 ③).
 *   그래서 **분모를 찍는다**: 훑은 파일 수 · `_v2` 팩을 읽는 곳 · `step.*` 키를 읽는 곳.
 *
 * ⚠️★**옛 스트림의 점수와 섞지 않는다** — 제품이 지금 그리는 궁합 점수는
 *   `generatePairwise().score` 의 **숫자**이고, 09장 `{score}` 는 ⛔**숫자 금지**(헌법)인 **낱말 배지**다.
 *   ⇒ **다른 것**이다. 옛 것을 반증 근거로 쓰면 **대상을 바꿔치기하는 것**이다.
 *
 * 실행: node tools/measure/0240-score-render.mjs
 */
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));

/**
 * ★★**다시 열릴 조건**(`0242` 조건 3-a) — 이 자는 지금 **분모 0** 이라 답을 못 낸다.
 *   ⇒ **배선 합이 0 에서 움직이는 순간** 이 자가 답을 낼 수 있다 — 그 사실을 **머리에 찍는다**.
 *   ⛔조용히 0 을 내고 끝내면 **다음 사람이 「없다」로 읽는다**.
 */
export const REOPEN_WHEN = '★**그리는 배선이 0 에서 움직이면 이 자가 답을 낼 수 있다** — '
  + '그때 「`{score}` 가 **그 면의 합류 걸음 뒤**에 그려지나」를 판정한다(감독이 09장에 적은 문장 · `0240 §1-ⓒ`). '
  + '⛔합류가 **아닌** 걸음에 그리면 **장이 아니라 코드가 맞다**.';

/**
 * ★**「그리는 배선」 — `wired` 와 다른 축이다**(2026-09-21 · `0273` ■1-④).
 *
 * `wired` 는 `packRead + stepRead + slotRead` 인데, `packRead` 는 **팩을 읽는 파일이 있기만 해도** 센다
 * (게다가 `hits('_v2')` 라 **주석 줄까지** 센다 — 실측: 로더 하나에 11 줄).
 * ⇒ 걸음 **C**(팩 로더 `web/v2Pack.js`)가 서자 `wired` 가 0 에서 움직였는데, ★**아무것도 안 그려졌다.**
 *
 * ★이 자가 묻는 것은 「`{score}` 가 **그려지나**」이므로 축은 **그리는 쪽**이어야 한다.
 * ⇒ `rendered = stepRead + slotRead`. ⛔`packRead`(나르기)는 여기 안 든다.
 * ⚠️**안 보는 것**: 키를 **조립해서** 그리는 코드(`'step.' + x`)는 `stepRead` 가 원리적으로 못 본다.
 */
export const RENDER_AXIS = 'rendered = stepRead + slotRead (⛔packRead 는 나르기라 빠진다)';

/**
 * ★★**3-a 의 답**(2026-09-21 · `0280` · 이 자가 여섯 회차 기다린 판정).
 *
 * 물음(09장 §2-a 규약 8 · `REOPEN_WHEN`): 「`{score}` 가 **그 면의 합류 걸음 뒤**에 그려지나」.
 * ⇒ ★**그렇다.** `{score}` 는 **걸음 ④(결론 카드)** 에서 그려진다 — 09장 §1 이 걸음 ④ 를
 *   **「`today` + `tarot` 합류(제6조)」**로 정의한 바로 그 걸음이다. ⇒ **장과 코드가 맞다.**
 *
 * 근거(실측 · `0280`): `web/screens/v2-today-steps.js` `stepFourTexts()` 가 `trace.final.agree`
 *   (= 합류 결과)와 `today.favor.band` 로 `{final}`·`{score}` 를 고르고, 화면은 그것을
 *   **걸음 ④ 블록에서만** 그린다(걸음 ①②③ 에는 `{score}` 가 없다).
 * ⛔**합류가 아닌 걸음에 그렸다면 「장이 아니라 코드가 맞다」**였을 것이다 — 그 갈래는 **안 났다**.
 *
 * ⚠️이 판정은 **오늘 면**에 대한 것이다. 궁합 면(`{score}` 두 사람의 결)은 **아직 안 그린다**.
 */
/* ★★**거둔다**(2026-09-28 · `0309 §9-4 (c)`) — 오늘 면 걸음 ④ 는 이제 `{score}` 를 **안 그린다**:
   09장 §2 의 `{score}` 행은 면 = **couple** 이고 컴프 `8b`(오늘 걸음 ④)는 점수 0 이다. 이 판정은
   **당시(0280)에는 참**이었다(그때 코드가 그렸다) — 지우지 않고 `withdrawn` 으로 적는다(이력 보존). */
export const SCORE_VERDICT = Object.freeze({
  answeredAt: '0280',
  face: 'today',
  drawnAt: '걸음 ④(결론) = today + tarot 합류(09장 §1)',
  verdict: '합류 걸음 뒤에 그려진다 — 장과 코드가 맞다',
  pending: '궁합 면은 `0286` 에서 답했다 — `SCORE_VERDICT_COUPLE`(면마다 다시 판정한다)',
  withdrawn: '0309 §9-4 (c) — 오늘 면은 {score} 를 안 그린다(09장 §2 {score} 면 = couple · 컴프 8b 점수 0)',
});

/**
 * ★★**3-a 의 답 둘째 — 궁합 면**(2026-09-22 · `0286` §1-ⓕ · 앞 판정의 `pending` 이 가리킨 그 면).
 *
 * 물음(규약 8): 「`{score}` 가 **그 면의 합류 걸음 뒤**에 그려지나」. ⇒ ★**그렇다.**
 *   궁합의 합류 걸음은 **④ 이해**다 — 09장 §1 이 그 걸음을 「넷의 합류」로 적었고 밴드는
 *   **07장 §4-1-2**(두 방향 중 나쁜 쪽)로 고른다. 배지는 **그 걸음에만** 붙는다(①②③ 에는 없다).
 *
 * 근거(실측 · `0286`): `web/screens/v2-couple-steps.js` `coupleStepTexts()` 가
 *   `step === 'understand'` 일 때만 `{score}` 를 고르고, 값은 **A(나)의 오늘 favor**(09장 §2 48행)다.
 * ⚠️★**오늘 면과 다른 것**: 오늘 면의 배지는 **합류 결과**(`trace.final.agree`)로 고르고,
 *   궁합 면은 **나의 날**로 고른다 — 장이 그렇게 갈라 적었다(⛔코드가 고른 것이 아니다).
 * ⛔상대(B)의 날로 고르면 「내 배지」가 아니다 — 그 갈래는 `v2CoupleSteps.test.js` P6 이 문다.
 */
export const SCORE_VERDICT_COUPLE = Object.freeze({
  answeredAt: '0286',
  face: 'couple',
  drawnAt: '걸음 ④(이해) = 두 방향 합류(09장 §1 · 07장 §4-1-2 나쁜 쪽) 뒤',
  verdict: '합류 걸음 뒤에 그려진다 — 장과 코드가 맞다',
  source: '09장 §2 48행 = A(나)의 오늘 favor',
});

/** 제품 코드 — ⛔도구·시험은 뺀다(그건 제품이 아니다 · 뺀 것을 적는다). */
export const RENDER_ROOTS = Object.freeze(['web', 'engine', 'api', 'public']);

/** 훑는 파일 — `.js`·`.mjs`·`.php`. ⛔미러(`.static.js`)는 **제품 렌더가 아니다**(빼고 센다). */
export function renderFiles(roots = RENDER_ROOTS) {
  const out = [];
  const skipped = [];
  const walk = (d) => {
    for (const e of readdirSync(d)) {
      if (e === 'node_modules' || e === '.git') continue;
      const p = join(d, e);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (!/\.(js|mjs|php)$/.test(e)) continue;
      const rel = relative(ROOT, p).replace(/\\/g, '/');
      if (/\.static\.js$/.test(e) || /\.test\.(js|mjs)$/.test(e)) { skipped.push(rel); continue; }
      out.push(rel);
    }
  };
  for (const r of roots) {
    const p = join(ROOT, r);
    try { walk(p); } catch { /* 없는 뿌리는 건너뛴다 — 아래에서 분모로 드러난다 */ }
  }
  return { files: out.sort(), skipped: skipped.sort() };
}

/**
 * ★★**주석인 줄을 상태로 가른다**(2026-09-22 · `0286` 실측 — 「말하는 줄 ≠ 하는 줄」 **아홉째**).
 *
 * ⚠️앞 판의 잣대는 `^\s*(\/\/|\*|\/\*)` **한 줄 앞머리**였다. 그런데 블록 주석의 **이음줄**은
 *   `*` 로 안 시작할 수 있다(이 저장소의 주석 꼴이 그렇다: 여러 줄을 들여쓰기로 잇는다).
 *   ⇒ 실측: `web/skeletonTemp.js` 의 주석 이음줄 둘이 **「팩 경로를 만지는 줄」·「`{score}` 를 그리는 줄」**로
 *   세어졌다 — 자가 「등재 산문」을 제품 배선으로 읽었다.
 * ⇒ ★**여닫이를 세어 상태로 판정한다**(줄 앞머리가 아니라 **블록 안인지**).
 *   ⛔자를 넓힌 게 아니라 **주석을 주석으로 본 것**이다.
 * ⚠️★**여전히 못 보는 것**: 문자열·정규식 안의 **여닫이 두 글자**(그러면 상태가 어긋난다 ·
 *   ⛔그 두 글자를 여기 **타이핑하지 않는다** — 이 주석 자체가 닫혀 버린다 · 실측 2회) ·
 *   **코드 뒤에 붙은 꼬리 주석**(그 줄은 코드로 센다 · 그게 더 안전한 쪽이다).
 */
export function commentMask(lines) {
  const mask = [];
  let inBlock = false;
  for (const line of lines) {
    mask.push(inBlock || /^\s*(\/\/|\/\*|\*)/.test(line));
    let i = 0;
    let open = inBlock;
    for (;;) {
      if (open) {
        const c = line.indexOf('*/', i);
        if (c < 0) break;
        open = false; i = c + 2;
      } else {
        const o = line.indexOf('/*', i);
        if (o < 0) break;
        open = true; i = o + 2;
      }
    }
    inBlock = open;
  }
  return mask;
}

/** 한 낱말이 제품 코드에 몇 줄에 있나 — 파일:줄 로 낸다(★`comment` 로 **말하는 줄**을 표시한다). */
export function hits(needle, files) {
  const out = [];
  for (const f of files) {
    const body = readFileSync(join(ROOT, f), 'utf8');
    const lines = body.split('\n');
    const mask = commentMask(lines);
    lines.forEach((line, i) => {
      if (line.includes(needle)) out.push({ file: f, line: i + 1, text: line.trim(), comment: mask[i] });
    });
  }
  return out;
}

/**
 * ★★**등재된 오탐** — 첫 판이 `{score}` 로 세 줄을 집었고 **셋 다 09장 슬롯이 아니었다**.
 *   ⛔자를 조용히 좁히지 않는다 — **목록으로 적고 개수를 찍는다**(실행 규칙 5).
 *   ⚠️등재는 **살아 있어야 한다**: 그 줄이 사라지면 **썩은 등재**로 드러난다.
 */
export const SLOT_EXCLUDED = Object.freeze([
  /* ⚠️★**내린 등재 하나**(2026-09-21 · `0280`): `engine/relation-judgment.js` 의 「화면은 밴드로만 말한다」.
     사유가 **「★주석이다」**였는데, 이제 이 자가 **주석 줄을 구조적으로 뺀다**(위 `notComment`)
     ⇒ 그 등재는 **도로 대 보면 공허하다**(`slotStale` 이 그렇게 물었다) ⇒ 지웠다.
     ★**손 등재가 구조적 처방으로 바뀐 것**이지 자를 넓힌 것이 아니다. */
  Object.freeze({
    at: 'web/ui/ReportView.js',
    needle: 'progressAria',
    why: '★**다른 대상이다** — 유료 리포트 `aria-label` 의 i18n 자리표이고 채우는 값은 **옛 스트림의 숫자**(`report.score`)다. '
      + '09장 `{score}`(낱말 배지 · ⛔숫자 금지)와 **이름만 같다**',
  }),
  /* ⚠️★**내린 등재 둘째**(2026-09-22 · `0286`): `web/skeletonTemp.js` 의 임시 목록 산문.
     사유가 **「문자열 값이라 `notComment` 가 원리적으로 못 뺀다」**였는데 — ★실측은 달랐다.
     그 줄들은 **블록 주석의 이음줄**이었고(데이터가 아니었다) 이제 `commentMask` 가 **구조적으로** 뺀다.
     ⇒ 도로 대 보면 공허하다(`slotStale` 이 그렇게 물었다) ⇒ 지웠다.
     ★**손 등재가 구조적 처방으로 바뀐 것**이지 자를 넓힌 것이 아니다(첫째 등재와 같은 꼴).
     ⚠️그 산문이 다시 **`why` 문자열**로 `{score}` 를 말하면 여기가 **다시 운다** — 그때 다시 등재한다. */
  /* ★★**던지는 줄은 그리는 줄이 아니다**(2026-09-22 · `0286` §1-ⓕ) — 궁합 면 배선이 서면서
     `scoreKeyOf` 의 **오류 문구**에 자리 이름이 들어왔다. 「모르면 터진다」(제3조)의 그 문장이다. */
  Object.freeze({
    at: 'web/screens/v2-couple-steps.js',
    needle: 'no {score} for band',
    why: '★**던지는 줄이다** — 모르는 밴드에서 **터질 때** 쓰는 문구이고 화면에 그려지지 않는다. '
      + '그리는 줄은 같은 파일의 `pick(scoreKeyOf(band))` 이며 그것은 **팩 키 경로**(`step.score.`)로 세어진다',
  }),
  Object.freeze({
    at: 'web/ui/ScoreGauge.js',
    needle: 'fill.style.width',
    why: '★**보간이다** — 템플릿 안 `${score}` 를 자가 `{score}` 로 읽었다. ⛔**문법적으로 성공하고 의미가 틀린** 그 부류다',
  }),
]);

/** `{score}` 줄에서 **보간(`${score}`)** 은 애초에 뺀다 — 그것은 다른 문법이다. */
const isInterpolation = (text) => /\$\{score\}/.test(text) && !/[^$]\{score\}/.test(text);

export function measure() {
  const { files, skipped } = renderFiles();
  /* ① 새 팩(`content/ko/_v2/`)을 **읽는** 제품 코드가 있나.
     ★★**여덟 번째 얼굴**(2026-09-22 · `0284` 실측 — 「말하는 줄 ≠ 하는 줄」):
       앞 판은 글자 `_v2` 면 다 셌다. 실제로 훑어보니 **열넷 중 하나만 읽기**였고
       나머지는 **주석**(화면 머리말)과 **등재 산문**(`web/skeletonTemp.js` 의 `why`)이었다 ⇒
       ★「`_v2` 를 읽는 파일 집합」이라는 이름으로 **말하는 파일 집합**을 잠그고 있었다.
     ⇒ **둘로 가른다**:
       `packRead`      — 팩 **경로**를 만지는 줄(`_v2/` · 주석 제외) = 로더 하나여야 한다.
       `packConsumers` — 로더를 **부르는** 파일(`loadV2Pack(`) = ★이 축이 원래 물으려던 것.
     ⛔자를 넓힌 게 아니라 **한 이름이 둘을 가리키던 것**을 갈랐다. */
  /* ★주석 판정은 `commentMask` 가 **상태로** 한다(`hits` 머리) — 앞머리 잣대는 **이음줄**을 놓쳤다. */
  const notComment_ = (h) => !h.comment;
  const packRead = hits('_v2/', files).filter(notComment_);
  const packConsumers = hits('loadV2Pack(', files).filter(notComment_)
    .filter((h) => !/^\s*(export|import)\b/.test(h.text));   // 선언·수입은 부름이 아니다
  /* ② 09장 걸음 키(`step.`)를 읽는 제품 코드가 있나. */
  /* ★★**따옴표 안의 `step.` 만 센다**(2026-09-21 · `0282` §3 실측).
     앞 판은 글자 `step.` 이면 다 셌다 ⇒ `step.className`·`step.setAttribute` 처럼 **`step` 이라는
     변수**를 쓰는 화면이 「걸음 키를 읽는 곳」으로 잡혔다. 팩 키는 **언제나 따옴표 안**이다
     (`'step.q1-…'`). ⛔자를 넓힌 게 아니라 **식별자와 문자열을 가른 것**이다 —
     「말하는 줄 ≠ 하는 줄」이 이번엔 **변수 이름**으로 왔다.
     ⚠️여전히 못 보는 것: 키를 조립해서 그리는 코드(`'step.' + x`)는 이 축 밖이다(머리 참조). */
  const stepRead = hits('step.', files)
    .filter((h) => !h.comment)
    .filter((h) => /['"`]step\./.test(h.text));
  /* ③ 슬롯 이름 그대로 — ⛔**보간과 등재된 오탐을 갈라서** 센다(⛔한 통으로 0 을 만들지 않는다). */
  /* ★★**말하는 줄과 하는 줄을 가른다**(2026-09-21 · `0280`) — 앞 판은 `{score}` **글자**만 찾았고
     주석도 셌다. `0280` 에서 걸음 ④ 가 서자 **실제 렌더는 팩 키(`step.score.N`)로 가고**
     슬롯 글자는 **주석에만** 남아, 자가 「그려진다」를 **거꾸로** 읽을 뻔했다(주석 3 · 렌더 0).
     ⇒ ① 주석 줄을 뺀다(`stepRead` 와 같은 잣대) ② **팩 키 경로**를 같이 센다 —
     그래야 「`{score}` 가 그려지나」를 **실제로** 본다. ⛔자를 넓힌 것이 아니라 **대상에 맞춘 것**이다. */
  const notComment = (h) => !h.comment;
  const slotAll = [...hits('{score}', files), ...hits('step.score.', files)].filter(notComment);
  const interp = slotAll.filter((h) => isInterpolation(h.text));
  const named = slotAll.filter((h) => !isInterpolation(h.text));
  const isExcluded = (h) => SLOT_EXCLUDED.some((x) => x.at === h.file && h.text.includes(x.needle));
  const slotExcluded = named.filter(isExcluded);
  const slotRead = named.filter((h) => !isExcluded(h));
  const slotStale = SLOT_EXCLUDED.filter((x) => !slotAll.some((h) => h.file === x.at && h.text.includes(x.needle)));
  /* ④ 옛 스트림 — 지금 그려지는 궁합 **숫자** 점수(⚠️같은 것이 아니다). */
  const legacy = hits('generatePairwise', files);
  return {
    scanned: files.length,
    skipped: skipped.length,
    packRead,
    stepRead,
    slotAll,
    interp,
    slotExcluded,
    slotStale,
    slotRead,
    legacy,
    wired: packRead.length + stepRead.length + slotRead.length,
    /* ★**그리는 배선** — 나르기(`packRead`)를 뺀 축(`RENDER_AXIS`). 이 자의 물음은 여기에 걸린다. */
    rendered: stepRead.length + slotRead.length,
    /* `_v2` 를 읽는 **파일 집합** — ⛔줄 수로 안 본다(주석이 섞인다). */
    packConsumers,
    /** 팩 **경로**를 만지는 파일(= 로더). ⛔「소비자」가 아니다 — 그건 `consumerFiles` 다. */
    packFiles: [...new Set(packRead.map((h) => h.file))].sort(),
    /** ★**로더를 부르는 파일** — 「새 소비자가 생겼나」는 이 집합이 답한다. */
    consumerFiles: [...new Set(packConsumers.map((h) => h.file))].sort(),
  };
}

export function report(m = measure()) {
  const L = [];
  L.push('# `{score}` 는 렌더에서 어디에 그려지나 — 반증 기회 (생성물 · `0240` 조건 3-a)');
  L.push('');
  L.push('> `node tools/measure/0240-score-render.mjs` 가 만든 **생성물**입니다.');
  L.push('> ⛔**읽기만 했습니다 — `web/` 를 한 줄도 안 고쳤습니다.**');
  L.push('');
  L.push('## ★먼저 — **그리기는 하나**(⛔「어디에」보다 앞선 물음)');
  L.push('');
  L.push('| 무엇 | 값 |');
  L.push('|---|---|');
  L.push(`| 훑은 제품 파일 | **${m.scanned}** (\`${RENDER_ROOTS.join('\`·\`')}\` 의 \`.js\`·\`.mjs\`·\`.php\`) |`);
  L.push(`| 뺀 파일(미러·시험) | ${m.skipped} — ⛔**제품 렌더가 아니다**(빼고 센다) |`);
  L.push(`| 새 팩(\`_v2\`)을 읽는 곳 | **${m.packRead.length}** |`);
  L.push(`| 걸음 키(\`step.\`)를 읽는 곳 | **${m.stepRead.length}** |`);
  L.push(`| 슬롯 이름이 글자로 있는 줄 | ${m.slotAll.length} — 그중 보간(\`\${score}\`) ${m.interp.length} · ★**등재된 오탐 ${m.slotExcluded.length}** |`);
  L.push(`| ★**남은 진짜 읽기** | **${m.slotRead.length}** |`);
  L.push(`| ★**배선 합** | **${m.wired}** |`);
  L.push('');
  L.push('### ★등재된 오탐 — ⛔자를 조용히 좁히지 않고 **적고 센다**');
  L.push('');
  L.push('| 어디 | 왜 오탐인가 |');
  L.push('|---|---|');
  for (const x of SLOT_EXCLUDED) L.push(`| \`${x.at}\` | ${x.why} |`);
  L.push('');
  if (m.slotStale.length) {
    L.push(`⚠️★**썩은 등재 ${m.slotStale.length}** — ${m.slotStale.map((x) => `\`${x.at}\``).join(' · ')}(그 줄이 사라졌다 · 등재를 내려라)`);
    L.push('');
  }
  if (m.rendered === 0) {
    L.push(`⚠️★**나르기와 그리기를 가른다**(\`${RENDER_AXIS}\`) — \`_v2\` 를 읽는 파일 **${m.packFiles.length}**(\`${m.packFiles.join('`·`') || '없다'}\`)가 있어도 **그려진 것은 0** 이다.`);
    L.push('⇒ ★★**반증 기회가 원리적으로 없다.** 09장 걸음 팩은 **아직 화면에 안 붙었다**(13장 배선 전).');
    L.push('⛔**그러므로 「합류 걸음 뒤가 맞다」도 말할 수 없다** — 이 회차가 낸 것은 **0 이 아니라 「못 봤다」**다.');
    L.push(`★**다시 열릴 조건은 살아 있다** — ${REOPEN_WHEN}`);
  } else {
    L.push('⇒ ★**배선이 있다** — 아래 자리를 읽고 **합류 걸음 뒤인지** 판정해야 한다.');
    for (const h of [...m.packRead, ...m.stepRead, ...m.slotRead]) L.push(`- \`${h.file}:${h.line}\` — ${h.text}`);
  }
  L.push('');
  L.push('## ⚠️★옛 스트림의 점수와 **섞지 않는다**');
  L.push('');
  L.push(`제품이 지금 그리는 궁합 점수는 \`generatePairwise().score\` 의 **숫자**다(호출 **${m.legacy.length}** 곳).`);
  L.push('09장 `{score}` 는 ⛔**숫자 금지**(헌법)인 **낱말 배지** — ★**다른 것**이다.');
  L.push('⇒ 옛 렌더를 반증 근거로 쓰면 **대상을 바꿔치기하는 것**이다(측정과 대상을 분리해서 본다).');
  L.push('');
  for (const h of m.legacy.slice(0, 8)) L.push(`- \`${h.file}:${h.line}\``);
  L.push('');
  L.push('## ⚠️안 본 것');
  L.push('');
  L.push('- **브라우저에서 실제로 무엇이 보이나** — 이 자는 **소스 문자열**만 본다.');
  L.push('- **미러(`.static.js`)** — 제품 렌더가 아니라 뺐고, 뺀 수를 위에 적었다.');
  L.push('- **동적으로 조립된 키**(`step.${x}` 꼴) — ⛔원리적으로 못 본다.');
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(32)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0240'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0240/score-render.md'), `${report(m)}\n`, 'utf8');

  console.log('');
  say('훑은 제품 파일', m.scanned);
  say('  뺀 것(미러·시험)', m.skipped);
  say('`_v2` 를 읽는 곳', m.packRead.length);
  say('`step.` 을 읽는 곳', m.stepRead.length);
  say('슬롯 이름이 글자로', `${m.slotAll.length}  (보간 ${m.interp.length} · ★등재된 오탐 ${m.slotExcluded.length})`);
  for (const h of m.slotExcluded) console.log(`     ⚠️오탐 — ${h.file}:${h.line}`);
  if (m.slotStale.length) console.log(`     ⚠️★썩은 등재 ${m.slotStale.length} — ${m.slotStale.map((x) => x.at).join(' · ')}`);
  say('★남은 진짜 읽기', m.slotRead.length);
  say('★배선 합', m.wired);
  console.log('');
  if (m.rendered === 0) {
    console.log(`⇒ ⚠️★**나르기 ≠ 그리기**(${RENDER_AXIS}) — \`_v2\` 를 읽는 파일 ${m.packFiles.length}(${m.packFiles.join(' · ') || '없다'}) · **그려진 것 0**.`);
    console.log('⇒ ★★**반증 기회가 원리적으로 없다** — 걸음 팩이 아직 화면에 안 붙었다(13장 배선 전).');
    console.log('   ⛔**0 이 아니라 「못 봤다」다** — 「합류 걸음 뒤가 맞다」도 이 회차는 못 말한다.');
    console.log(`   ★★**다시 열릴 조건**: ${REOPEN_WHEN}`);
  } else {
    console.log('');
    console.log('  ⚠️★★★**배선이 0 에서 움직였다 — 반증 기회가 열렸다.**');
    console.log(`  ${REOPEN_WHEN}`);
    console.log('  ⇒ ★**아래 자리를 읽고 「그 면의 합류 걸음 뒤」가 맞는지 판정해라**(09장 §2-a 규약 8 · 감독 `0240 §1-ⓒ`).');
    for (const h of [...m.packRead, ...m.stepRead, ...m.slotRead]) console.log(`     · ${h.file}:${h.line}  ${h.text.slice(0, 110)}`);
  }
  console.log('');
  say('옛 스트림(숫자 점수) 호출', `${m.legacy.length}  ⚠️**같은 것이 아니다**(09장 슬롯은 낱말 배지다)`);
  say('산출', '_workspace/0240/score-render.md');
  console.log('');
  console.log('PASS');
}
