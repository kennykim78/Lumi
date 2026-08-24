/**
 * 표면별 **reason 소스 선언 맵**(2026-08-07 신설 · 2026-08-10 라벨 정직화 · DW-2R R1 C6).
 *
 * ★★ 이 파일이 등재하는 조항
 *
 *   **선언을 세는 검사에 `도달`·`사용`·`연결` 같은 이름을 붙이면 읽는 사람은 실측으로 읽는다.
 *     이름이 세는 대상과 다르면 그 자체가 결함이다.**
 *
 *   실물이 이 파일이었다 — 출력이 `1d 오늘 7/10` 이고 이름이 `도달 맵`·`도달` 이었다. 그 수의 실제 뜻은
 *   **"일곱이 도달한다고 적혀 있다"**(호출부 인자 모양 + 팩 셀의 `reason` 선언)인데, 이름은
 *   **"일곱이 도달한다"**를 약속했다. 실측 축이 생기기 전까지 그 수는 계속 오독된다.
 *   → 선언을 세는 열은 전부 **`선언 N/10`** 으로 적는다. 실측인 열만 실측 어휘를 쓴다.
 *
 * ★ 왜 이 도구가 있나 — `REASON_SOURCES` 10종을 `golden-lint REASONS_10` 이 지키는데, 어느 표면도
 *   10종을 다 선언하지 않는다. 합집합이 10 미만이면 **아무 표면도 못 내는 소스**를 유효한 것처럼
 *   지키고 있다는 뜻이다. 반대쪽(신규 선언)도 위험이다 — §신규 선언 절 참조.
 *
 * ⚠️ 이 도구가 **보는 것 / 안 보는 것** — 열마다 다르다.
 *   · `선언` 열 = 호출부가 넘기는 **인자 모양** + 팩 셀의 `reason` 선언(정적 유도).
 *     실행 시 어느 분기가 타는지 · 그 문장이 화면에 **렌더되는지**는 안 본다(3b 주 참조).
 *   · `배선` 열 = `web/app.js`·`web/join.js` 소스의 `whyFoldFor(` 호출을 중괄호 균형으로 잘라
 *     표면에 **귀속시킨 실측**이다. 인자 **유무**까지이고 **값·분기·런타임 발동은 안 본다.**
 *   · 발동 빈도(행동 의존)는 계측 부재로 **수치 없음**.
 *   · 스캐너는 정규식 리터럴 안의 중괄호를 안 본다(현행 호출부에 없음 · 생기면 예외로 터진다).
 *
 *   node tools/reason-reach.mjs [--strict]
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, isAbsolute } from 'node:path';
import { REASON_SOURCES, LEAD_REASON } from '../web/reasonSource.js';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** fortune 팩 셀이 선언한 reason 종류(= 1d/3b 공용 경로의 `fromCell` 이 낼 수 있는 것). */
export function cellReasons(locale = 'ko') {
  const d = JSON.parse(readFileSync(join(ROOT, 'content', locale, 'fortune.json'), 'utf8'));
  const out = new Map();
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== 'object') return;
    if (o.reason) out.set(o.reason, (out.get(o.reason) || 0) + 1);
    for (const v of Object.values(o)) walk(v);
  };
  walk(d);
  return out;
}

/**
 * R1 W3 배선 실물 — 1d 히어로 소스 = `lead.json hero` 4엔진(`web/leadBlock.js:66 leadHeroCells`).
 *
 * ★★**사본이었다**(2026-08-23 · 지시 0080 조건 1ⓑ). `['numerology','hour','zodiac','element']` 를
 *   손으로 적어 뒀는데 이것은 **`LEAD_REASON` 의 값들**이다(`Object.values`) — 그리고 이 파일은
 *   그 모듈을 **이미 수입하고 있었다**. 베낄 이유가 없었다.
 * ⚠️ **이름이 실물과 어긋난다** — 담긴 값은 **엔진 이름**(`saju`·`starsign`)이 아니라
 *   **reason 소스**(`hour`·`zodiac`)다. ★**이름이 다른 사본이 가장 안 보인다**(grep 으로도 안 걸린다).
 *   이름을 바꾸면 부르는 쪽이 전부 흔들리므로 **지금은 사실을 여기 적어 두고 값만 파생**한다.
 */
export const LEAD_ENGINES = Object.freeze([...new Set(Object.values(LEAD_REASON))]);

/**
 * 표면별 **선언** 집합 — 호출부 인자에서 정적으로 유도한다(실측 아님 · 위 조항).
 *
 * `leadEngines` 는 가정 플래그가 아니라 **배선 반영**이다(2026-08-10 C6):
 *   기본값 = 현행(R1 W3 착지 후 · 1d 만 리드) · `null` = R1 W3 이전(1d 와 3b 가 한 경로).
 */
export function surfaceMap({ leadEngines = LEAD_ENGINES } = {}) {
  const cells = new Set(cellReasons().keys());
  // 1d/3b 공용 경로 — soloReasonSource(`web/app.js:2440 discoverySource`).
  //   index·hasContext·recentTrend·personalDay·timelineSlot 전부 전달.
  const solo = new Set([...cells, 'context', 'recent', 'numerology', 'hour', 'element']);
  // 1d — 현행은 `todaySource`(`web/app.js:2528`)가 리드 인덱스로 갈아 끼운다.
  const oneD = leadEngines ? new Set([...leadEngines, 'context']) : new Set(solo);
  // 3b 회사 — **W3 무접촉**. 이전·현행 동일(`web/app.js:2483` 이 공용 discoverySource 를 그대로 쓴다).
  const work = new Set(solo);
  // 2인 3a/3c — web/app.js:3481 pairReasonSource. hasChapter→context · 축→zodiac/element/hour · 폴백 distance.
  const pair = new Set(['context', 'zodiac', 'element', 'hour', 'distance']);
  // 6f — web/app.js:4368. **index 미전달** → fromCell 구조적 null. timelineSlot→hour · 폴백 element.
  const curious = new Set(['hour', 'element']);
  // 3d 보드 — web/app.js:5866(host) · web/join.js:557(guest). BOARD_REASON_SOURCE 고정.
  const board = new Set(['combo']);
  return {
    '1d 오늘': oneD,
    '3b 회사': work,
    '3a·3c 2인': pair,
    '6f 그사람': curious,
    '3d 보드': board,
  };
}

/**
 * 표면 주석 — **수치만 늘리면 사라지는 사실**을 행에 붙여 둔다.
 * (숫자는 "무엇을 세었나"만 말하고 "그게 화면에 있나"는 말하지 않는다.)
 */
export const SURFACE_NOTES = Object.freeze({
  '1d 오늘':
    '히어로 소스 = lead.json hero(4엔진) · fromCell 항상 hit. '
    + '★이 표는 **팩 로드 성공 경로만** 센다 — lead 팩이 없으면(404) 1d 는 3b 경로로 폴백한다'
    + '(`web/app.js:2545` 삼항의 else). 그 폴백 상태는 이 열이 안 본다.',
  '3b 회사':
    '★**선언되지만 정직하지 않다** — heroText 로 넘기는 `daily.fragments.overall`(`web/app.js:2485`)은 '
    + '3b 화면에 **렌더되지 않는다**(회사 히어로 = `t("result.work.headline")`). 즉 date·biorhythm·recent 는 '
    + '"사용자가 본 적 없는 문장"의 근거다. **R1 이 만든 결함이 아니라 기존 상태**'
    + '(`_workspace/50_w3_plan.md` §7-2 · 처방은 별건 웨이브).',
});

/**
 * **알려진 미선언** — 여기 없는 소스가 미선언으로 떨어지면 보고 대상이다(조용한 감소 방지).
 *
 * ★ 목록을 **줄이지 않는다.** `REASON_SOURCES`(허용 목록)와 이 맵(선언 실사용)은 **역할이 다르다** —
 *   허용이 실사용보다 큰 것은 결함이 아니고, 반대로 작으면 결함이다. 지금까지 `10` 이라는 수
 *   하나가 두 역할을 겸했고 그래서 "지울까"라는 질문이 나왔다. **두 목록으로 갈랐다.**
 *   지우면 안 되는 실무 근거 둘: ① 콘텐츠 셀에 그 값이 남아 있으면 즉시 FAIL(범위가 커진다)
 *   ② 미선언은 되돌릴 수 있다(R2~R6 새 표면이 생기면 다시 선언 · 지금 지우면 그때 다시 만든다).
 *
 * ★ 이름(`KNOWN_UNREACHABLE`)과 반환 키(`unreachable`)는 **일부러 그대로 둔다** — 이번 커밋은
 *   **라벨만 정직해지는 것**이고 등재의 의미(무엇이 등재 대상인가)는 바꾸지 않는다. 식별자를 바꾸면
 *   `qa-gate` 로직까지 손대야 하고, 그건 이 커밋의 범위가 아니다. **출력 어휘만 `선언` 으로 통일한다.**
 *
 * ★ R1 W3 실측 판정(2026-08-10): 워크오더는 date·biorhythm·recent 를 여기 올리라고 예고했지만
 *   **올리지 않았다.** 그 예고는 1d 와 3b 가 한 경로라는 전제 위에 있었고, W3 이 둘을 가르면서
 *   세 소스는 **3b 행**으로 살아 있다(위 3b 주 = "선언되지만 화면에 없는 문장의 근거"라는 단서 포함).
 *   등재하지 않은 이유를 여기 남긴다 — 빈 목록도 기록이다.
 */
export const KNOWN_UNREACHABLE = Object.freeze([
  // 현행 = 선언 합집합 10/10. 등재분 없음(위 판정 참조).
]);

export function report(map) {
  const union = new Set();
  for (const s of Object.values(map)) for (const r of s) union.add(r);
  const unreachable = REASON_SOURCES.filter((r) => !union.has(r));
  const unregistered = unreachable.filter((r) => !KNOWN_UNREACHABLE.includes(r));
  return { union, unreachable, unregistered };
}

/* ═══════════════════════════════════════════════════════════════════════
 * 신규 선언 축 (2026-08-10 · DW-2R R1 W3 C4)
 *
 * ★ 왜 — 여기까지 이 도구는 **"미선언"만 위험으로 셌다.** 그런데 반대쪽도 위험이다:
 *   **한 번도 안 쓰이던 셀이 어떤 표면에 처음 선언되는 것** = 그 표면에서 한 번도 검증된 적 없는
 *   카피의 첫 노출이다. 실물 — `why.zodiac` 8셀은 전량 2인 서술인데(`content/ko/discovery.json`),
 *   `zodiac` 은 지금까지 2인 표면(`pairReasonSource`)으로만 선언됐다. R1 W3 이 별자리 리드로
 *   1d(솔로)에 그 문을 처음 열면 혼자 보는 화면에 "두 사람의 띠가…" 가 뜬다.
 *   **감소만 관리하면 절반만 본다.**
 *
 * ⚠️ 이 축이 **못 보는 것**:
 *   · 판정 단위는 **표면×소스 쌍**이지 셀이 아니다 — 같은 소스 안에서 풀이 증량돼 새 셀이 처음
 *     뽑히는 것(A1 형태)은 여기 안 잡힌다.
 *   · **호출부가 넘기는 `variant` 값·분기**는 못 본다. 배선 관측은 "인자 유무"까지다.
 *   · 변형 풀이 있어도 **그 문장이 그 표면에서 참인지**는 기계가 모른다 — 사람의 전수 감사 소관
 *     (`_workspace/55_w3_c4.md` 판정표 · 회귀 방지는 `web/discoveryBlocks.test.js` 2인 지시어 린트).
 */

/**
 * **알려진 신규 선언** — 등재 = "그 표면에서 그 소스의 카피가 참인지 사람이 판정했다".
 * 등재는 지우지 않는다(선언은 되돌아올 수 있고, 판정 기록은 남아야 한다).
 */
export const KNOWN_NEW_REACH = Object.freeze([
  {
    surface: '1d 오늘', source: 'zodiac', since: '2026-08-10 R1 W3',
    note: '별자리 리드(hero.starsign · reason=zodiac)가 문을 연다. base 8셀은 전량 2인 서술이라 '
      + '`why.zodiac.solo` 5+5 신설 · 호출부가 variant:"solo" 를 넘겨야 참이 된다.',
  },
]);

/**
 * ko discovery 팩의 `why.<source>.<variant>` 재고(변형 풀만 · 역할별 셀 수).
 *
 * ★ 2026-08-10 결함 수정(등재: 워크오더 §B) — 변형은 **`{saw,read}` 오브젝트**다.
 *   옛 판별은 `typeof val !== 'object'` 뿐이라 **`typeof [] === 'object'` 때문에 배열도 걸렸다.**
 *   `why.<source>` 아래에 배열 하나만 새로 생기면 재고표에 `<이름>(saw 0·read 0)` 이라는
 *   **존재하지 않는 변형**이 뜨고 "변형 풀 준비됨" 판독이 거짓이 된다.
 *   → `Array.isArray` 로 배제한다.
 *
 * ★★ 이 결함이 실제로 남긴 자국 — 다른 작업자가 3층 "왜 오늘만" 풀을 `why.<source>.only` 가 아니라
 *   형제 최상위 `whyOnly` 로 뺐다(`web/discoveryBlocks.js:76` 주석이 사유를 도구 결함으로 적어 뒀다).
 *   **도구는 안 고치고 자료를 피한 것**이다. 도구를 고친 뒤 자리를 다시 판정했고, 결론은
 *   「형제 유지」인데 **사유가 바뀌었다**(도구 결함 → 설계상 층 구분 · `content/ko/discovery.json`
 *   `_comment` ⑨ 참조). 자료 이동은 하지 않았다.
 *
 * ⚠️ 안 보는 것: 변형 풀 **안의 셀 내용**(그 표면에서 참인지)은 기계가 모른다 · `vi` 등 다른 로케일은
 *   인자로 줘야 본다 · `saw`/`read` 가 배열이 아닐 때는 길이 0으로 센다.
 */
export function whyVariantPools(locale = 'ko') {
  const p = join(ROOT, 'content', locale, 'discovery.json');
  if (!existsSync(p)) return {};
  return variantPools((JSON.parse(readFileSync(p, 'utf8')) || {}).why);
}

/** 위의 순수 코어 — `why` 블록만 받는다(뮤테이션 주입 대상 · `tools/reason-reach.test.mjs`). */
export function variantPools(why) {
  const out = {};
  for (const [source, block] of Object.entries(why || {}))
    for (const [key, val] of Object.entries(block || {})) {
      // 변형 = 오브젝트만. 배열은 변형이 아니다(셀 풀이거나 새 계열 자료다).
      if (key === 'saw' || key === 'read' || !val || typeof val !== 'object' || Array.isArray(val)) continue;
      (out[source] ||= {})[key] = { saw: (val.saw || []).length, read: (val.read || []).length };
    }
  return out;
}

/* ═══════════════════════════════════════════════════════════════════════
 * 배선 관측(실측) — `whyFoldFor(` 호출을 **중괄호 균형**으로 잘라 표면에 귀속시킨다.
 *
 * ★ 2026-08-10 결함 수정(등재: 워크오더 「린트 결함 2건」 #2). 옛 구현은
 *     /whyFoldFor\(\{([\s\S]{0,400}?)\}\)/g
 *   비탐욕 매처라 **중첩 `})` 에서 인자를 잘라 먹었다** — 6f 호출(`web/app.js:4368`)은
 *   `source: soloReasonSource({ … })` 가 먼저 `})` 를 만들어 `seedKey`·`slots` 가 관측 밖이었고,
 *   400자를 넘는 호출은 **아예 안 잡혔다**(조용한 누락). 「문자열을 구조로 해석하는 코드」 계열이다.
 *   → 문자열·템플릿(`${}` 중첩)·주석을 건너뛰는 균형 스캐너로 교체하고, **못 찾으면 예외**를 던진다.
 *
 * ⚠️ 스캐너가 **안 보는 것**: 정규식 리터럴 안의 중괄호(현행 호출부에 없다 · 생기면 불일치로 터진다) ·
 *    동적 호출(`fns[k]({…})`) · 런타임 값.
 * ═══════════════════════════════════════════════════════════════════════ */

const CLOSER = { '(': ')', '{': '}', '[': ']' };

/** 따옴표 문자열 끝 다음 인덱스. 안 닫히면 예외(폴백 0). */
function skipQuoted(src, i, quote, label) {
  for (let j = i + 1; j < src.length; j += 1) {
    const c = src[j];
    if (c === '\\') { j += 1; continue; }
    if (c === quote) return j + 1;
    if (c === '\n') break;
  }
  throw new Error(`${label}: 문자열 리터럴이 닫히지 않는다(offset ${i})`);
}

/** 템플릿 리터럴 끝 다음 인덱스. `${…}` 는 균형 스캐너로 재귀 처리한다. */
function skipTemplate(src, i, label) {
  let j = i + 1;
  while (j < src.length) {
    const c = src[j];
    if (c === '\\') { j += 2; continue; }
    if (c === '`') return j + 1;
    if (c === '$' && src[j + 1] === '{') { j = scanBalanced(src, j + 1, label) + 1; continue; }
    j += 1;
  }
  throw new Error(`${label}: 템플릿 리터럴이 닫히지 않는다(offset ${i})`);
}

/** `src[start]` 의 여는 구분자에 대응하는 닫는 구분자 인덱스. 불일치·미닫힘은 **예외**. */
export function scanBalanced(src, start, label = '<src>') {
  if (!CLOSER[src[start]]) throw new Error(`${label}: offset ${start} 는 여는 구분자가 아니다`);
  const stack = [];
  let i = start;
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') {
      const nl = src.indexOf('\n', i);
      if (nl === -1) break;
      i = nl + 1; continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const e = src.indexOf('*/', i + 2);
      if (e === -1) throw new Error(`${label}: 블록 주석이 닫히지 않는다(offset ${i})`);
      i = e + 2; continue;
    }
    if (c === "'" || c === '"') { i = skipQuoted(src, i, c, label); continue; }
    if (c === '`') { i = skipTemplate(src, i, label); continue; }
    if (CLOSER[c]) { stack.push(CLOSER[c]); i += 1; continue; }
    if (c === ')' || c === '}' || c === ']') {
      const want = stack.pop();
      if (want !== c) throw new Error(`${label}: 구분자 불일치 — offset ${i} 에서 '${want || '없음'}' 를 기대했는데 '${c}'`);
      if (!stack.length) return i;
      i += 1; continue;
    }
    i += 1;
  }
  throw new Error(`${label}: offset ${start} 의 호출이 닫히지 않는다 — 폴백하지 않고 터진다`);
}

/** 소스 안의 `whyFoldFor(` 호출 전수. `{file,line,args,hasVariant}`. */
export function whyFoldCalls(src, label = '<src>') {
  const NEEDLE = 'whyFoldFor(';
  const out = [];
  let i = src.indexOf(NEEDLE);
  while (i !== -1) {
    const paren = i + NEEDLE.length - 1;
    const close = scanBalanced(src, paren, label);
    const args = src.slice(paren + 1, close);
    out.push({
      line: src.slice(0, i).split('\n').length,
      args,
      hasVariant: /\bvariant\s*:/.test(args),
    });
    i = src.indexOf(NEEDLE, close);
  }
  return out;
}

/**
 * 배선 관측 — `whyFoldFor(` 호출 수와 `variant` 인자를 넘기는 호출 수(값·분기는 못 본다).
 * 목록에 적힌 파일이 없으면 **예외** — 경로가 틀렸는데 "0곳"으로 조용히 통과하는 것이
 * 이 프로젝트에 이미 등재된 사고 유형이다(OWNER_SOURCE 추론 · 규율 ④).
 */
export function variantWiring(files = ['web/app.js', 'web/join.js']) {
  const records = [];
  for (const f of files) {
    const p = isAbsolute(f) ? f : join(ROOT, f);
    if (!existsSync(p))
      throw new Error(`배선 관측 대상 파일이 없다: ${f} — 폴백 금지(0곳으로 조용히 통과시키지 않는다)`);
    for (const c of whyFoldCalls(readFileSync(p, 'utf8'), f)) records.push({ file: f, ...c });
  }
  return { calls: records.length, withVariant: records.filter((r) => r.hasVariant).length, records };
}

/**
 * 호출 → 표면 귀속 앵커. 인자 안에서 **그 표면에만 있는** 문자열로 잡는다.
 * 앵커가 0곳/2곳 이상 매치하거나 귀속 안 된 호출이 남으면 **예외**(조용한 통과 금지).
 */
export const WIRING_ANCHORS = Object.freeze([
  { surface: '1d 오늘', file: 'web/app.js', anchor: 'todaySource' },
  { surface: '3b 회사', file: 'web/app.js', anchor: 'discoverySource' },
  { surface: '3a·3c 2인', file: 'web/app.js', anchor: 'pairReasonSource' },
  { surface: '6f 그사람', file: 'web/app.js', anchor: 'curious:' },
  { surface: '3d 보드', file: 'web/app.js', anchor: 'BOARD_REASON_SOURCE' },
  { surface: '3d 보드', file: 'web/join.js', anchor: 'BOARD_REASON_SOURCE' },
]);

export function wiringBySurface(anchors = WIRING_ANCHORS, files = ['web/app.js', 'web/join.js']) {
  const { records } = variantWiring(files);
  const bySurface = {};
  const claimed = new Map();
  for (const a of anchors) {
    const hits = records.filter((r) => r.file === a.file && r.args.includes(a.anchor));
    if (hits.length !== 1)
      throw new Error(`배선 앵커 "${a.anchor}"(${a.file} · ${a.surface})가 ${hits.length}곳 매치 — 정확히 1곳이어야 한다`);
    const hit = hits[0];
    if (claimed.has(hit))
      throw new Error(`호출 ${a.file}:${hit.line} 이 표면 둘(${claimed.get(hit)} · ${a.surface})에 귀속됐다`);
    claimed.set(hit, a.surface);
    const b = (bySurface[a.surface] ||= { calls: 0, withVariant: 0, at: [] });
    b.calls += 1;
    if (hit.hasVariant) b.withVariant += 1;
    b.at.push(`${a.file}:${hit.line}`);
  }
  const orphan = records.filter((r) => !claimed.has(r));
  if (orphan.length)
    throw new Error(`표면에 귀속되지 않은 whyFoldFor 호출 ${orphan.length}곳: `
      + `${orphan.map((r) => `${r.file}:${r.line}`).join(' ')} — 표면 표에 행을 신설해라`);
  return { bySurface, total: records.length, attributed: claimed.size };
}

/**
 * 표면×소스 신규 선언 = after 에는 있고 before 에는 없는 쌍.
 * @returns {{pairs:Array<{surface:string,source:string}>, unregistered:Array}}
 */
export function newReach(before, after) {
  const pairs = [];
  for (const [surface, set] of Object.entries(after))
    for (const r of REASON_SOURCES)
      if (set.has(r) && !(before[surface] || new Set()).has(r)) pairs.push({ surface, source: r });
  const isKnown = (p) => KNOWN_NEW_REACH.some((k) => k.surface === p.surface && k.source === p.source);
  return { pairs, unregistered: pairs.filter((p) => !isKnown(p)) };
}

if (isMain(import.meta.url)) {
  const strict = process.argv.includes('--strict');
  const cells = cellReasons();
  console.log(`fortune 셀 reason 선언 — ${[...cells].map(([k, v]) => `${k} ${v}`).join(' · ')}\n`);
  console.log('★ 아래 `선언 N/10` 은 **선언을 센 수**다(정적 유도) — "N개가 실제로 도달한다"가 아니다.');
  console.log('  실측은 `배선` 열 하나뿐이고, 그것도 인자 유무까지다.\n');

  const MODELS = [
    ['R1 W3 이전(리드 배선 전 · 1d 와 3b 가 한 경로)', { leadEngines: null }, false],
    ['현행(R1 W3 배선 후 · 1d 만 리드)', {}, true],
  ];
  const maps = {};
  let wiring = null;
  for (const [label, opts, measured] of MODELS) {
    const map = surfaceMap(opts);
    maps[label] = map;
    if (measured) wiring = wiringBySurface();
    const { union, unreachable } = report(map);
    console.log(`── ${label}`);
    for (const [name, s] of Object.entries(map)) {
      const w = measured && wiring.bySurface[name];
      const wireCol = measured
        ? `  │ 배선 ${w ? `${w.calls}곳 · variant ${w.withVariant}곳` : '관측 없음'}`
        : '';
      console.log(`   ${name.padEnd(12)} 선언 ${String(s.size).padStart(2)}/10  `
        + `${REASON_SOURCES.filter((r) => s.has(r)).join(' ').padEnd(52)}${wireCol}`);
    }
    console.log(`   ${'합집합'.padEnd(12)} 선언 ${String(union.size).padStart(2)}/10`
      + (unreachable.length
        ? `  · **아무 표면도 선언하지 않음: ${unreachable.join(' ')}**`
        : '  · 전 소스가 어딘가에 선언돼 있다'));
    if (measured) {
      for (const [name, note] of Object.entries(SURFACE_NOTES))
        if (map[name]) console.log(`   주 ${name} — ${note}`);
      console.log(`   배선 커버리지(절대수): whyFoldFor 호출 ${wiring.total}곳 · 표면 귀속 ${wiring.attributed}/${wiring.total}`
        + ` · 위치 ${Object.entries(wiring.bySurface).map(([n, b]) => `${n}=${b.at.join(',')}`).join(' · ')}`);
    }
    console.log('');
  }

  // ── 신규 선언(표면×소스) — 감소만 관리하면 절반만 본다 ────────────────────
  const { pairs, unregistered } = newReach(maps[MODELS[0][0]], maps[MODELS[1][0]]);
  const variants = whyVariantPools();
  console.log('── 신규 선언 — 그 표면에서 처음 열리는 근거(검증된 적 없는 카피의 첫 노출)');
  if (!pairs.length) console.log('   없음');
  for (const p of pairs) {
    const known = KNOWN_NEW_REACH.find((k) => k.surface === p.surface && k.source === p.source);
    const v = variants[p.source] || {};
    const inv = Object.entries(v).map(([name, n]) => `${name}(saw ${n.saw}·read ${n.read})`).join(' ') || '변형 풀 없음';
    console.log(`   ${known ? '등재' : '**미등재**'}  ${p.surface} ← ${p.source}   변형: ${inv}`);
    if (known) console.log(`           ${known.since} — ${known.note}`);
  }
  console.log(`\n   변형 풀 재고(ko): ${Object.entries(variants).map(([s, v]) => `${s}.${Object.keys(v).join('/')}`).join(' · ') || '없음'}`);
  console.log(`   배선 관측(실측): whyFoldFor 호출 ${wiring.total}곳 중 variant 전달 `
    + `${Object.values(wiring.bySurface).reduce((a, b) => a + b.withVariant, 0)}곳`);
  console.log('');

  console.log('⚠️ `선언` 열은 정적 유도다 — 실제 발동 빈도(행동 의존)는 계측 부재로 수치 없음.');
  console.log('⚠️ `배선` 열만 실측이고 **인자 유무**까지다 — variant 값·분기·런타임 경로는 이 창 밖이다.');
  console.log('⚠️ 신규 선언 축은 **표면×소스 쌍**까지다 — 같은 소스 안의 풀 증량(새 셀 첫 노출 · A1 형태)은 안 본다.');
  if (strict && unregistered.length) {
    console.log(`\n✗ 미등재 신규 선언 ${unregistered.length}건 — KNOWN_NEW_REACH 에 판정과 함께 올려라: `
      + unregistered.map((p) => `${p.surface}←${p.source}`).join(' '));
    process.exit(1);
  }
}
