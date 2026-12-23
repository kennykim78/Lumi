/**
 * ★★**문법이 좁은 자리 전수** (2026-08-22 · 지시 `0078` 조건 2).
 *
 * ★**왜** — 아트보드 id 문법이 **두 번** 좁았다:
 *   ① `8c2`(끝자리 숫자) ② `5b-2`·`14c-2`(하이픈 파생). 두 번 다 **도착한 것을 못 봤고**,
 *   두 번 다 **「없다」로 보고**했다. 세 번째를 막으려면 **발현을 기다리지 말고 목록을 먼저 만든다**
 *   (`CLAUDE.md` 실행 규칙 4 — 「비결정 소스는 전수 목록을 먼저 만든다」의 문법 판본).
 *
 * ⚠️ **이 도구가 보는 것 / 안 보는 것** — 관측 대상을 적는다(상위 조항):
 *   - **본다**: 소스에 리터럴로 쓰인 정규식 중 **식별자를 무는 문자 클래스**가
 *     하이픈·두 자리 숫자·대문자·밑줄·유니코드를 **무는지**를 **실제로 대 봐서** 판정한다.
 *   - **안 본다**: 런타임에 조립되는 정규식(`new RegExp(변수)`) · 문자열 `includes`/`split` 파싱 ·
 *     그 문법이 **실제로 무엇을 만나는지**(만날 일 없는 좁음은 결함이 아니다 — 그래서 **위험도를 안 매긴다**).
 *   ★**「목록에 없다」와 「안전하다」는 다르다.** 이 파일은 **목록**이지 **판정**이 아니다.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, relative } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));

/** 훑는 곳 — 발주가 지목한 셋(`tools/`·`.claude/`·`web/`). */
export const SCAN_DIRS = Object.freeze(['tools', '.claude', 'web']);

/**
 * ★★**식별자 종류를 등재한다 — 「아무 정규식」이 아니라 「이 이름을 무는 정규식」을 찾는다.**
 *
 * ⚠️ 첫 판은 **너무 넓었다**: 「수량자 붙은 문자 클래스」를 전부 식별자 문법으로 봐서
 *   `\d{4}`(회차 번호)·`[0-9a-f]{8,}`(sha)·날짜까지 **145건**이 걸렸다. 그것들은
 *   **하이픈을 못 무는 게 맞다**(고정 형식이라 새 형태가 안 생긴다).
 *   ★**목록이 넓어도 쓸모를 잃는다** — 좁아서 못 보는 것과 **대칭인 실패**다.
 *
 * ⇒ **종류를 이름으로 등재하고 표본을 붙인다.** 판정은 「그 정규식이 **쉬운 표본은 물면서
 *   까다로운 표본을 못 무는가**」다 — 그러면 **그 종류를 다루려던 문법**이라는 근거가 생긴다.
 * ★**표본은 실물이다** — 상상한 형태가 아니라 **실제로 존재하거나 도착한 것**만 적는다.
 */
export const ID_KINDS = Object.freeze([
  {
    id: 'artboard', what: '아트보드 id',
    easy: ['3d', '8a'],
    hard: [
      { v: '8c2', why: '끝자리 숫자 — **2026-08 첫 번째 좁음**' },
      { v: '5b-2', why: '하이픈 파생 — **두 번째 좁음**(RC13 도착)' },
      { v: '14c-2', why: '두 자리 + 하이픈(예측 밖 도착)' },
    ],
  },
  {
    id: 'i18nKey', what: 'i18n 키 경로',
    easy: ['board', 'title'],
    hard: [
      { v: 'board.emptySlot.title', why: '중첩 — 점을 못 물면 최상위만 본다' },
      { v: 'card.moodMaker', why: '카멜케이스 — 대문자를 못 물면 잘린다' },
    ],
  },
  {
    id: 'contentId', what: '콘텐츠 셀 id',
    easy: ['c_best'],
    hard: [
      { v: 'c_moodMaker_pos_01', why: '밑줄 + 대문자 + 두 자리' },
      { v: 'c_villain_spicy_10', why: '두 자리 끝번호' },
    ],
  },
  {
    id: 'needle', what: '니들/요청 id',
    easy: ['RC1'],
    hard: [
      { v: 'RC8-3', why: '하이픈 파생 — 아트보드와 **같은 형태의 좁음**' },
      { v: 'RC14', why: '두 자리 — 니들이 10 을 넘긴 뒤로 실물이다' },
      { v: 'D0001', why: '접두 문자 + 네 자리(감독 발급)' },
    ],
  },
  {
    id: 'cardKind', what: '보드 카드 kind',
    easy: ['mvp', 'game'],
    hard: [
      { v: 'moodMaker', why: '카멜케이스 — 소문자만 무는 문법이 `mood` 까지만 문다' },
      { v: 'missionPair', why: '카멜케이스 — 같은 형태(P8 미션 카드)' },
    ],
  },
]);

/** 축 이름만 쓰는 곳을 위한 평면 목록. */
export const PROBES = Object.freeze(ID_KINDS.map((k) => ({ id: k.id, what: k.what })));

/**
 * 소스에서 **리터럴 정규식**을 뽑는다.
 * ⚠️ 이 추출기 자신이 **문자열을 구조로 해석하는 코드**다(`CLAUDE.md` 규율) —
 *   그래서 **완전 파싱을 시도하지 않고**, 못 읽은 것은 **세어서 보고**한다(추측으로 채우지 않는다).
 */
export function literalRegexes(src) {
  const out = [];
  let skipped = 0;
  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    // 주석 줄은 건너뛴다 — 설명 속 정규식은 코드가 아니다.
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue;
    for (const m of line.matchAll(/\/((?:[^/\\\n[]|\\.|\[(?:[^\]\\]|\\.)*\])+)\/([gimsuyd]*)/g)) {
      const body = m[1];
      // 나눗셈·URL 오검출을 최소로 — 문자 클래스나 수량자가 있어야 정규식으로 친다.
      if (!/[[\\+*{?]/.test(body)) { skipped += 1; continue; }
      out.push({ line: i + 1, body, flags: m[2] });
    }
  }
  return { out, skipped };
}

/**
 * ★**표본을 감싸는 맥락** — 정규식이 주변 문자를 요구하면 **맨 표본으로는 못 잰다.**
 *   실측: `request-probe.mjs` 의 `/id="(\d+[a-z]+\d*)"/` 는 `id="` 를 요구해서
 *   첫 판 인구조사가 **그 자리를 통째로 놓쳤다** — ★**재려는 대상보다 잣대가 좁았다**(같은 병).
 */
const CONTEXTS = Object.freeze([
  (s) => s,
  (s) => `id="${s}"`,
  (s) => `"${s}"`,
  (s) => `<span id="${s}">`,
  (s) => ` ${s} `,
]);

/** 정규식이 표본을 **어떤 맥락에서든** 무는가. 못 컴파일하면 `null`(모른다 — 추측 금지). */
export function bites(body, flags, sample) {
  let re;
  try { re = new RegExp(body, flags.replace(/[gy]/g, '')); } catch { return null; }
  for (const wrap of CONTEXTS) {
    const m = re.exec(wrap(sample));
    if (!m) continue;
    // ★**부분만 문 것을 「물었다」로 치지 않는다** — `5b-2` 에서 `5b` 만 무는 것이 정확히 그 결함이었다.
    //   캡처가 있으면 첫 캡처를, 없으면 매치 전체를 본다.
    const got = m[1] !== undefined ? m[1] : m[0];
    if (got === sample || got.includes(sample)) return true;
  }
  return false;
}

/**
 * 한 정규식이 **어떤 식별자 종류를 다루려던 것인지** 표본으로 추정하고,
 * 그 종류의 **까다로운 표본을 못 무는지** 본다.
 *
 * ★판정 규칙: **쉬운 표본을 하나라도 물면** 그 종류를 다루는 문법으로 본다.
 *   그중 **까다로운 표본을 못 무는 것**만 목록에 올린다.
 * ⚠️ 이 추정은 **틀릴 수 있다**(우연히 무는 정규식). 그래서 **위험도를 안 매기고 목록만** 낸다.
 */
export function classifyRegex(body, flags = '') {
  const hits = [];
  for (const kind of ID_KINDS) {
    const knowsEasy = kind.easy.some((s) => bites(body, flags, s) === true);
    if (!knowsEasy) continue;
    const missed = kind.hard.filter((h) => bites(body, flags, h.v) !== true);
    if (missed.length) hits.push({ kind: kind.id, what: kind.what, missed });
  }
  return hits.length ? hits : null;
}

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'worktrees') continue; // worktrees = other checkouts
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(mjs|js)$/.test(name) && !/\.static\.js$/.test(name)) out.push(p);
  }
  return out;
};

/** 전수. 반환은 **목록**이다 — 위험도를 매기지 않는다(만날 일 없는 좁음은 결함이 아니다). */
export function census(dirs = SCAN_DIRS) {
  const rows = [];
  let files = 0, regexes = 0, unparsed = 0;
  for (const d of dirs) {
    let list = [];
    try { list = walk(join(ROOT, d)); } catch { continue; }
    for (const f of list) {
      files += 1;
      const { out, skipped } = literalRegexes(readFileSync(f, 'utf8'));
      unparsed += skipped;
      for (const r of out) {
        regexes += 1;
        const hits = classifyRegex(r.body, r.flags);
        if (hits) {
          rows.push({ file: relative(ROOT, f).replace(/\\/g, '/'), line: r.line, body: r.body, hits });
        }
      }
    }
  }
  return { rows, files, regexes, unparsed };
}

/**
 * ★**항등 짝**(조건 2ⓑ) — 문법을 넓히면 **두 수를 대조하는 축**이 같이 있어야 한다.
 *   `0077` 이 그 실물이다: `badgeIdentity` 가 **span id 73 ↔ 문법 71** 로 차이를 냈고,
 *   ★**단정한 축은 틀렸고 대조한 축은 틀려도 말해 줬다.**
 *   ⇒ 식별자 문법마다 **짝이 있는지**를 등재한다. 없으면 **없다고 적는다**(고치는 건 별건).
 */
export const IDENTITY_PAIRS = Object.freeze([
  {
    grammar: 'tools/comp-mirror-diff.mjs ARTBOARD_ID_RE',
    pair: 'badgeIdentity() — `<span id=` 개수 ↔ 문법 일치 개수',
    has: true,
    note: '★두 수가 갈리면 즉시 FAIL(`comp-coverage-matrix` 가 든다). 이 짝이 `5b-2` 를 잡았다',
  },
  {
    grammar: 'tools/request-probe.mjs ANCHOR_ID_RE (+ anchorSpan 배지 문법)',
    pair: 'anchorGrammarIdentity() — 같은 두 수를 이 파일에서도 낸다(유닛 `G4`)',
    has: true,
    note: '★앞 판엔 짝이 **없었고** 문법도 **사본**이었다 — `0077` 이 정본만 넓히자 '
      + '이쪽은 좁은 채 조용했다. 이제 `ARTBOARD_ID_BODY` 에서 **조립**한다(사본 0)',
  },
]);

/**
 * ★**오탐 등재** — 목록에 올랐지만 **다른 종류를 다루는 문법**으로 확인된 자리.
 *   ★**세고 적는다**(면제·예외는 전부 같은 계열이다 — `CLAUDE.md` 실행 규칙 5).
 *   ⚠️ 자동 추론은 「쉬운 표본을 문다」로 종류를 짐작하므로 **우연히 무는 것**을 못 가른다.
 *   그 한계를 숨기지 않고 **읽어서 확인한 것만** 여기 적는다.
 */
/* ★★**줄 번호로 못 박지 않는다**(2026-08-23 · 지시 0080 이 이 결함을 드러냈다).
 *   앞 판은 `at: 'file:line'` 이었는데, 같은 회차에 `qa-gate.mjs` 위쪽에 줄을 더하자
 *   `784` 가 **795 로 밀려** 면제가 통째로 빗나갔다(새 좁음으로 잡히고, 옛 면제는 미아가 됐다).
 *   ★**줄 번호는 그 파일이 소유한 것을 우리가 베낀 값**이다 — 정본이 움직이면 거짓이 된다.
 *   ⇒ **파일 + 문법 본문 조각**으로 못 박는다. 위아래로 줄이 밀려도 안 흔들린다. */
export const CONFIRMED_FALSE_POSITIVES = Object.freeze([
  { file: 'tools/citation-deps.mjs', has: '[가-힣A-Za-z]+$', why: '`isNumeric` — **낱말 토큰**이 숫자로 시작하나(`3명`). 아트보드 문법이 아니다' },
  { file: 'tools/_comp-names.mjs', has: '[가-힣]+|', why: '`tokenize` — 한글·영숫자 **낱말 쪼개기**. id 를 무는 자리가 아니다' },
  { file: 'tools/render-coverage.test.mjs', has: '[a-z][a-z0-9-]*$', why: '**라우트 이름** 문법(`#/people` 계열) — i18n 키·카드 kind 가 아니다' },
  { file: '.claude/skills/lumi-qa/qa-gate.mjs', has: "^['\"]([\\w-]+)['\"]$", why: '따옴표 리터럴 껍데기 문법 — 니들 id 를 무는 자리가 아니다' },
  { file: 'web/landing.js', has: 'jkmnp-tv-z', why: '**방 코드** 문법 — 혼동 문자(`i·l·o·u`)를 **일부러** 뺐다. 좁은 게 설계다' },
  { file: '.claude/skills/lumi-qa/golden-lint.mjs', has: '[A-Za-z][\\w]*(?:\\.[\\w]+)*', why: 'i18n 키 추출 — 니들 id(`RC8-3`)는 여기 올 일이 없다' },
  /* ★2026-09-10(지시 `0224` 조건 3-a) — **JS 객체 축약 키** 문법.
   *   `madeKeys` 가 `{ agree, band }`·`{ agree: 1 }` 에서 **만든 키 이름**을 뽑는 자리다.
   *   ★**축약 키에는 점이 원리적으로 못 들어간다**(`{a.b}` 는 문법 오류다) — 그래서 좁은 게 **맞다**.
   *   넓히면 `a.b` 를 키 이름으로 물어 **없는 키를 만들어 낸다**(이 자가 재려는 바로 그 병을 자가 앓는다).
   *   ⇒ i18n 키 경로 축은 여기 올 일이 없다. */
  { file: 'tools/measure/0224-name-mismatch.mjs', has: '[A-Za-z_$][\\w$]*',
    why: '`madeKeys` — **JS 객체 축약 키**. 점은 문법상 못 들어간다(넓히면 없는 키를 만든다)' },
  /* ★2026-09-17(발주 `0257` 조건 §6-b) — **합의 항에서 통 이름을 뽑는** 자리. 위 `madeKeys` 와 같은 뿌리다.
   *   `bucketOf('M.present')` 는 `['M','present']` 로 **일부러 쪼개서 꼬리**를 취한다 —
   *   ★**점을 물면 꼬리를 못 뽑는다**(`M.present` 통째로는 통 이름이 아니다).
   *   대문자는 `[A-Za-z]`·`\w` 로 이미 문다(인구조사가 「못 뭄」으로 읽은 것은 **점 하나 때문**이다).
   *   i18n 키 경로를 무는 자리가 아니다. */
  { file: 'tools/measure/0257-sum-locks.mjs', has: '[A-Za-z_$][\\w$]*',
    why: '`bucketOf` — 합의 항을 **식별자 토큰으로 쪼개 꼬리**를 취한다. 점을 무는 순간 꼬리를 못 뽑는다(설계)' },
  /* ★2026-08-26(지시 `0096` 조건 1) — 도달 가능성 축의 **JS 식별자** 문법.
   *   `export { h, i as j }` 에서 뽑은 이름이 **진짜 식별자인지** 거르는 자리다.
   *   ★**하이픈을 못 무는 것이 옳다** — JS 식별자에 하이픈은 못 들어간다.
   *   아트보드 id(`5b-2`)를 무는 자리가 아니다(그건 `implOf` 가 `ART_MIRROR` 키로 받는다). */
  { file: 'tools/reachability.mjs', has: '^[A-Za-z_$][\\w$]*$', why: '**JS 식별자** 판별 — '
      + 'export 이름이 식별자 형태인지 거른다. 하이픈을 못 무는 것이 **언어 규칙**이고 설계다' },
  /* ★2026-11-08(G28 qa 빨강 · 커밋 `26a1677` tmp-delete) — 훅의 `timeout 30s rm …` 같은 **감싸개 옵션 값(지속시간)** 판별.
   *   숫자+단위 한 토큰(`30`·`1.5m`)만 물어야 한다 — 아트보드 id(`5b-2`)·i18n 키를 무는 자리가 아니다.
   *   ★넓히면 `5b` 같은 낱말을 지속시간으로 오인해 **명령 인자를 삼킨다**(차단 판정이 빗나간다). 좁은 게 설계다. */
  { file: '.claude/hooks/deny-guard.mjs', has: '[smhd]?$',
    why: '감싸개(timeout 등) **옵션 값 = 지속시간 토큰** 판별 — 아트보드 id 를 무는 자리가 아니다. 넓히면 명령 인자를 삼킨다(설계)' },
  /* ★2026-10-02(`0332 D5 qa` 틈 2) — 분석 부름 **인자를 JS 식별자 토큰으로 쪼개는** 자리(속성 이름 포함 · `them.birth` → `them` · `birth`).
   *   ★점을 물면 `them.birth` 가 한 덩어리가 돼도 바늘은 여전히 걸리지만, 토큰 경계가 언어 규칙과 어긋난다 — 하이픈은 JS 식별자에 못 들어간다.
   *   i18n 키 경로 · 아트보드 id 를 무는 자리가 아니다(문자열은 이미 가렸다). */
  { file: 'web/v2CoupleHourGa4.test.js', has: '[A-Za-z_$][\\w$]*',
    why: '분석 부름 인자 **JS 식별자 토큰** 쪼개기 — 하이픈 · 점을 못 무는 것이 언어 규칙이고 설계다(문자열은 이미 가렸다)' },
  /* ★2026-09-23(`0293` §2-2) — 7판 배지가 **영어로 돌아갔나**를 묻는 자리. */
  { file: 'web/v2CompGlyphs.test.js', has: '^[A-Za-z]+$', why: '**영어 배지 판별** — 7h 가 스스로 「영어 배지 0」이라 '
      + '적었고 그 조건을 우리 쪽에서도 문다(`YES`/`NO` 가 돌아오면 펜듈럼 제4조가 다시 열린다). '
      + '한글·숫자를 못 무는 것이 **이 물음의 뜻**이다 — 넓히면 「영어인가」가 아니라 「글자인가」가 된다' },
  /* ★2026-09-09(발주 `0216` 조건 4 마감) — 발주 §2-d 목록의 **토큰 하나**를 거르는 자리.
   *   인구조사는 이걸 「i18n 키 문법인데 점을 못 문다」로 읽었지만, 여기서 무는 것은 **키 경로가 아니라
   *   키의 **마지막 마디**(`love`·`work` 같은 이름 한 조각)다 — 점이 들어오면 **거절하는 것이 옳다**
   *   (점 있는 토큰은 발주가 준 이름이 아니라 다른 것이고, 그때는 자리값으로 떨어져야 한다). */
  { file: 'tools/measure/0216-order-copy.mjs', has: '^[A-Za-z][\\w-]*$', why: '발주 §2-d **토큰 한 마디** 판별 — '
      + '키 경로가 아니라 **마지막 마디**를 거른다. 점을 못 무는 것이 설계다(점이 오면 자리값으로 떨어뜨린다)' },
  /* ★2026-09-09(발주 `0218` 조건 1-c) — 16장 역검산이 **한국어 항목에서 식별자만** 뽑는 자리.
   *   `` `money`·`health` 면 `` 같은 항목이 그 장 어디에 있나를 볼 때, 짧은 식별자는 LCS 덮음으로
   *   재면 긴 줄에 묻혀 늘 「없다」가 된다 — 그래서 **식별자만** 뽑아 장 전체에서 찾는다.
   *   i18n 키 경로(점 포함)·니들 id(하이픈 포함)를 물 자리가 **아니다**(점·하이픈은 항목 구분자다). */
  { file: 'tools/measure/0218-notbuild-crosscheck.mjs', has: '[A-Za-z][A-Za-z0-9_]{2,}', why: '**한국어 항목 속 식별자** 추출 — '
      + '`money`·`health`·`legacy` 를 뽑아 그 장 안에 있나 본다. 점·하이픈을 안 무는 것이 설계다' },
  /* ★2026-09-14(발주 `0234` 조건 1) — 09장 §2 의 백틱 토큰 중 **트레이스 경로꼴만** 거르는 자리.
   *   그 칸에는 경로 말고도 `{signal0}`·`plan.instrument{id, why}`·한국어가 백틱에 들어온다 —
   *   **경로가 아닌 것을 떨어뜨리는 것이 목적**이다. 하이픈·한글을 못 무는 것이 **설계**다
   *   (무는 순간 `§3 로테이션 결과` 같은 조각이 §1 여는 층과 대져 **걸음이 엉뚱하게 붙는다**). */
  { file: 'tools/measure/0234-step-material.mjs', has: '^[a-z][A-Za-z0-9_]*(\\.[A-Za-z0-9_]+)*$', why: '**트레이스 경로꼴** 판별 — '
      + '`today.favor.band` 는 무고 `{signal0}`·`plan.instrument{id, why}` 는 떨어뜨린다. '
      + '★좁은 것이 목적이다 — 넓히면 경로가 아닌 백틱이 §1 여는 층과 대져 **걸음이 엉뚱하게 붙는다**' },
  { file: 'tools/count-locks.mjs', has: '[A-Z][A-Z0-9_]{2,}', why: '**대문자 등재 이름** 판별 — '
      + '`GAPS`·`COMP_STRINGS` 같은 SCREAMING_CASE 만 무는 것이 **목적**이다. '
      + '★좁은 게 설계다(하이픈·소문자를 물면 판별이 무너진다 · `web/landing.js` 방 코드와 같은 계열)' },
  /* ★2026-10-30(판정 `0377` (181) SQ181) — **SQL 표 이름** 문법(공유 DB 린트 · fail-closed).
   *   따옴표 없는 MySQL 이름은 하이픈을 못 담는다(언어 규칙). 유니코드 이름은 MySQL 이 허용하지만
   *   **여기서 못 무는 것이 설계다** — 못 문 이름은 통과가 아니라 R3 FAIL 로 떨어진다(모르면 터진다 · ORDERS §20 ①).
   *   아트보드 id · i18n 키 · 니들 id 를 무는 자리가 아니다. */
  { file: 'tools/sql-shared-db-lint.mjs', has: '[A-Za-z0-9_$]+', why: '**SQL 표 이름** 판별 — 못 문 이름은 '
      + 'R3 FAIL 로 떨어진다(fail-closed). 하이픈은 따옴표 없는 SQL 이름에 못 들어가고, 유니코드를 안 무는 것은 일부러 닫은 쪽이다' },
  { file: 'web/play/ending.js', has: '^[^.!?]*[.!?]?', why: '`firstSentence` — **첫 문장** 자르기. 아트보드 id · i18n 키를 무는 자리가 아니다' },
  { file: 'web/play/pack.js', has: '^[a-z]+(-[a-z]+)*', why: '**놀이 팩 이름** 입력 검사 — 못 문 이름은 읽지 않고 `null` 이다(fail-closed). 좁은 게 설계다' },
]);

/** 면제가 이 행을 덮는가 — **파일이 같고 문법 본문에 그 조각이 있으면** 같은 자리로 본다. */
export const covers = (entry, row) => row.file === entry.file && row.body.includes(entry.has);

/**
 * ★**일부러 좁은 자리** — 뮤테이션 대조군은 **옛 문법을 그대로 들고 있어야** 한다.
 *   ★**「좁다」와 「좁혀 두었다」를 가른다**(「없다」와 「못 봤다」를 가르는 것과 같은 계열).
 *   등재하지 않으면 다음 사람이 **대조군을 고쳐 버려** 뮤테이션이 죽는다.
 */
export const INTENTIONAL_NARROW = Object.freeze([
  { file: 'tools/comp-artboard-slice.test.mjs', has: '\\d+[a-z]+\\d*', why: '`oldSlice` — `0055 §A-3` 옛 규칙 재현(대조군). **되살리려는 게 아니라 대조하려는 것**' },
  { file: 'tools/request-probe.test.mjs', has: 'id="(\\d+[a-z]+\\d*)"', why: '`G3` 뮤테이션 — 옛 앵커 문법이 `5b-2` 를 **아예 못 문다**는 것을 보이는 대조군' },
]);

if (process.argv[1] && process.argv[1].endsWith('narrow-grammar.mjs')) {
  const { rows, files, regexes, unparsed } = census();
  console.log('\n=== 문법이 좁은 자리 — 전수 목록(지시 0078 조건 2ⓐ) ===\n');
  console.log(`  훑은 파일 ${files} · 리터럴 정규식 ${regexes} · **정규식으로 안 센 조각 ${unparsed}**`
    + '(수량자·클래스 없는 것 — 나눗셈/URL 오검출 회피)');
  console.log(`  식별자 문법 중 **하나 이상의 축을 못 무는 것 ${rows.length}건**\n`);
  const byKind = new Map(ID_KINDS.map((k) => [k.id, 0]));
  for (const r of rows) for (const h of r.hits) byKind.set(h.kind, byKind.get(h.kind) + 1);
  for (const k of ID_KINDS) {
    const n = byKind.get(k.id);
    console.log(`  ${k.what.padEnd(14)} 좁은 자리 ${String(n).padStart(2)}건`
      + `   (표본 쉬움 ${k.easy.length} · 까다로움 ${k.hard.length})`);
  }
  console.log('\n  ── 자리별(파일:줄) ──');
  for (const r of rows) {
    console.log(`   ${r.file}:${r.line}`);
    console.log(`      /${r.body.length > 76 ? `${r.body.slice(0, 76)}…` : r.body}/`);
    for (const h of r.hits) {
      console.log(`      ← ${h.what} — 못 뭄: ${h.missed.map((m) => `\`${m.v}\``).join(' · ')}`);
      for (const m of h.missed) console.log(`           ${m.v} — ${m.why}`);
    }
  }
  if (!rows.length) console.log('   (없음)');
  console.log('\n  ── ★항등 짝(조건 2ⓑ) ──');
  for (const p of IDENTITY_PAIRS) {
    console.log(`   ${p.has ? '✔' : '✘'} ${p.grammar}`);
    console.log(`      짝: ${p.pair}`);
    console.log(`      ${p.note}`);
  }
  const exempt = [...CONFIRMED_FALSE_POSITIVES, ...INTENTIONAL_NARROW];
  const real = rows.filter((r) => !exempt.some((e) => covers(e, r)));
  console.log(`\n  ── 오탐(읽어서 확인) ${CONFIRMED_FALSE_POSITIVES.length}건 ──`);
  for (const f of CONFIRMED_FALSE_POSITIVES) console.log(`   ${f.file} — ${f.why}`);
  console.log(`\n  ── ★일부러 좁은 자리(대조군) ${INTENTIONAL_NARROW.length}건 ──`);
  for (const f of INTENTIONAL_NARROW) console.log(`   ${f.file} — ${f.why}`);
  console.log(`\n  ⇒ **남는 진짜 좁음 ${real.length}건**: ${real.map((r) => `${r.file}:${r.line}`).join(' · ') || '없음'}`);
  console.log('\n⚠️ **이것은 목록이지 판정이 아니다** — 만날 일 없는 좁음은 결함이 아니다.');
  console.log('   ★그러나 **「목록에 없다」와 「안전하다」는 다르다.** 런타임 조립 정규식·문자열 파싱은 안 본다.\n');
}
