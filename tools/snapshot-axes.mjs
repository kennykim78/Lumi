/**
 * **스냅샷 의존 축 등록부** — 컴프 정본이 바뀌면 **다시 세야 하는 것들** (2026-08-20 신설 · 지시 0064 조건 2ⓑ).
 *
 * ★**왜 코드가 들어야 하나** — `0063 §3` 에서 같은 표를 **보고서에** 적었다. 보고서에 적은 판정은
 *   **그 회차에만 산다**(`README §6-b`). 그리고 내가 그 절 끝에 이렇게 적었다:
 *   「**이 목록 자체가 재계측 대상이다 — 새 축이 생기면 여기 한 줄이 늘어야 한다. 안 늘면
 *   「안 본 것」이 조용히 생긴다.**」 ★**그 문장을 지키는 방법은 사람의 기억이 아니라 이 파일이다.**
 *
 * ⚠️ **이 등록부가 못 하는 것**(먼저 적는다):
 *   · **축이 옳은지는 모른다** — 「이 축을 다시 세야 한다」는 우리 선언이다. 선언이 틀리면 여기도 틀린다.
 *   · **값의 의미는 모른다** — 수가 바뀐 것이 좋은지 나쁜지는 사람이 읽는다.
 *   · 다만 ★**「스냅샷을 읽는데 등록 안 된 도구」는 기계가 찾는다**(`unregisteredReaders`) —
 *     그게 「조용히 안 보게 되는」 유일한 경로이기 때문이다.
 *
 *   node tools/snapshot-axes.mjs
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from './_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
export const SNAPSHOT = '_comp-import/live-Yeona-Redesign.dc.html';

/** 정본을 읽는 것으로 **등록된** 축. `tools` 는 그 축이 기대는 파일들(미등록 탐지의 분모). */
export const AXES = Object.freeze([
  {
    id: '인용', what: '아트보드끼리 같은 문자열을 공유하는 자리(표지·쌍·웨이브 가로지름)',
    tools: ['tools/citation-deps.mjs', 'tools/_comp-names.mjs'],
    async measure() {
      const cd = await import('./citation-deps.mjs');
      const a = cd.audit();
      const ps = cd.pairs(a.markers);
      return { 표지: a.markers.length, 쌍: ps.length, 가로지름: ps.filter((p) => p.crossWave).length,
        이름후보: a.names.length };
    },
  },
  {
    id: '도착', what: '합류 산출물(캐릭터명·방 코드·소스 배지)이 어느 장에 도착했나',
    tools: ['tools/citation-deps.mjs'],
    async measure() {
      const cd = await import('./citation-deps.mjs');
      const v = cd.arrivalSweep();
      return { R4도착: v.r4Arrival ? '있다' : '없다', 산출처: v.makers.length, 도착: v.arrived.length,
        이름만: v.nameOnly.length };
    },
  },
  {
    id: '니들', what: '디자인 요청 확인 문자열의 반영 여부',
    tools: ['tools/request-probe.mjs'],
    async measure() {
      const rp = await import('./request-probe.mjs');
      const all = rp.activeOf(rp.probe(readFileSync(join(ROOT, SNAPSHOT), 'utf8')));
      /* ★★2026-09-28(0309 §9-4 (a)) — 이 축은 **이 스냅샷의 재임포트 뒤 값**이다. 대장에 **정본 밖 원천**(`source` · incoming)
       *   행이 들어왔다 — 그 행은 이 스냅샷 교체로 안 뒤집힌다. 섞으면 「스냅샷 재임포트 대기 0」이 원천 대기로 흐려진다.
       *   ⇒ **스냅샷 행만** 옛 칸에 세고, 원천 행은 **따로 한 칸**(`원천대기`)으로 든다(⛔빼고 안 세는 것이 아니다). */
      const rows = all.filter((r) => !r.source);
      const kc = rp.kindCounts(rows);
      const src = all.filter((r) => r.source);
      return { 요청: rows.length, 미반영: rows.filter((r) => !r.met).length,
        재임포트대기: kc.재임포트대기, 무회신부채: kc.무회신부채,
        원천: src.length, 원천대기: rp.kindCounts(src).재임포트대기 };
    },
  },
  {
    id: '컴프 커버리지', what: '아트보드 상태·검토·충돌 회계',
    tools: ['tools/comp-coverage-matrix.mjs', 'tools/comp-block-coverage.mjs'],
    async measure() {
      const m = await import('./comp-coverage-matrix.mjs');
      const live = readFileSync(join(ROOT, SNAPSHOT), 'utf8');
      const { rows } = m.matrix(live);
      const cc = m.conflictCounts(rows);
      const cw = m.closeWhenAudit(rows, live);
      return { 아트보드: rows.length, 충돌이력: cc.total, 열림: cc.open, 닫힘: cc.closed,
        소멸충족: cw.satisfied.length };
    },
  },
  {
    id: '회계', what: '정본 자체의 크기·아트보드·텍스트 노드',
    tools: ['tools/comp-reimport.mjs', 'tools/comp-arrival.mjs'],
    async measure() {
      const r = await import('./comp-reimport.mjs');
      const m = r.measure(readFileSync(join(ROOT, SNAPSHOT), 'utf8'));
      return { 바이트: m.bytes, 아트보드: m.arts, 텍스트노드: m.nodes, sha: m.sha.slice(0, 12) };
    },
  },
  {
    id: '예측', what: '도착 전에 적어 둔 변경 예측이 맞았나',
    tools: ['tools/comp-reimport.mjs'],
    async measure() {
      /* ★**산문 상태 칸이 썩었다**(2026-08-21) — 「직전 재임포트에서 7/7 맞음(2026-08-20)」이 하드코딩이라
       *   그 뒤에 재임포트가 한 번 더 일어나도 **그대로 2026-08-20 을 말했다.**
       *   ⇒ 사람이 쓴 문장을 두지 말고 **은퇴 사유에서 세어 만든다**(이력이 자기를 말하게 한다). */
      const r = await import('./comp-reimport.mjs');
      const retired = r.PREDICTIONS.filter((p) => p.retired);
      const days = [...new Set(retired.map((p) => (String(p.retired).match(/\d{4}-\d{2}-\d{2}/) || ['?'])[0]))].sort();
      return { 등재: r.PREDICTIONS.length, 활성: r.activePredictions().length,
        은퇴: retired.length, 은퇴일자: days.join('·') || '없음' };
    },
  },
  /* ★아래 둘은 **탐지기가 찾아서 추가된 축**이다(2026-08-20) — 등록부를 세우자마자
   *   「스냅샷을 읽는데 아무 축에도 안 적힌 도구」로 떴다. **그게 이 탐지기의 값이다.** */
  {
    id: '미러', what: '컴프 ↔ 우리 미러의 문구 결손·유사도(컴프가 바뀌면 미러가 낡는다)',
    tools: ['tools/comp-mirror-diff.mjs', 'tools/comp-computed-diff.mjs'],
    async measure() {
      const d = await import('./comp-mirror-diff.mjs');
      const live = readFileSync(join(ROOT, SNAPSHOT), 'utf8');
      const rows = d.mapRows ? d.mapRows(live) : [];
      return { 미러쌍: d.PAIRS.length, 매핑행: rows.length, 예외: (d.PAIR_EXCEPTIONS || []).length };
    },
  },
  {
    id: '값 슬롯', what: '컴프가 값을 말한 자리 ↔ 우리 코드의 값',
    tools: ['tools/value-slots.mjs'],
    async measure() {
      const v = await import('./value-slots.mjs');
      const a = v.slotAudit(v.observe());
      return { 슬롯: v.VALUE_SLOTS.length, 문제: (a.problems || []).length,
        일치: (a.matched || []).length || '—' };
    },
  },
  {
    /* ★★2026-08-24(지시 0082 조건 1) — **틀 ↔ 값**. `값 슬롯` 축과 **뿌리는 같고 방향이 반대**다:
     *   저쪽은 「컴프가 말한 값 ↔ 우리 코드의 값」을 맞춰 보고,
     *   여기는 「우리가 **값으로 읽은 것 중 실은 틀인 것**」을 센다.
     *   ★핵심 수는 **잠근 것 중 수가 든 것**(`잠근틀`)이다 — 나머지는 아직 안 건드린 것이다. */
    id: '틀 ↔ 값', what: '컴프 문자열의 틀과 값 · 우리가 리터럴로 잠근 것 중 틀',
    tools: ['tools/template-literal.mjs'],
    async measure() {
      const t = await import('./template-literal.mjs');
      const live = readFileSync(join(ROOT, SNAPSHOT), 'utf8');
      // ★분류 어휘를 여기 다시 적지 않는다 — 저쪽이 정본이고 여기서 **만들어 받는다**
      //   (`silent-read S6` 가 「수입한 파일의 어휘를 키로 읽는다」로 이 자리를 잡았다).
      const kinds = t.emptyKindCounts();
      for (const c of t.COMP_STRINGS) kinds[c.kind] += 1;
      return { 등재: t.COMP_STRINGS.length, ...kinds,
        수담은문자열: t.numericStrings(live).length, 잠근틀: t.lockedTemplates(live).length };
    },
  },
]);

/**
 * ★**면제 — 스냅샷을 읽지만 「다시 세는 축」이 아닌 것.** 세고 적는다(눈감기가 되지 않게).
 * ⚠️ 면제는 **사유가 있어야** 한다. 사유 없이 목록에 넣으면 그건 면제가 아니라 은폐다.
 */
/**
 * ★★**같은 낱말이 두 자를 가리킨다 — 이름으로 고르지 못하게 등재한다**
 * (2026-08-26 · 지시 `0100` 조건 3ⓒ).
 *
 * ★**실물**: 감독이 「미러 결손」을 「제품에 없는 것」으로 **세 회차 연속** 인용했다
 *   (`0095`·`0097`·`0098`). 「결손」이 「제품에 없다」처럼 **들려서**다.
 *   ⇒ 다음 발주가 **수를 고를 때 여기를 본다.** 산문이 아니라 **표**로 둔다.
 *
 * ⚠️ **이건 새 축이 아니다**(조건 3ⓓ) — **기존 두 자에 이름표를 다는 것**이다.
 */
export const MEASURE_LABELS = Object.freeze([
  {
    question: '미러가 컴프를 베꼈나',
    tool: 'tools/comp-mirror-gen.mjs',
    命: 'node tools/comp-mirror-gen.mjs --check',
    reads: '컴프 아트보드 ↔ **미러 파일**(`missingTexts(artHtml, prior)`)',
    notFor: '★**제품 렌더가 아니다** — 제품에 그려도 이 수는 안 움직인다',
    /* ★★**수가 어디서 나오나**(2026-08-31 · 지시 `0134` 조건 1ⓐ).
     *   `tool` 은 **재는 자**이고, 오인용이 난 자리는 **그 수를 찍는 곳**이었다 —
     *   「구현됨 34」는 `comp-coverage-matrix` 가, 「미러 결손」은 `comp-mirror-diff` 가 찍는다.
     *   ⇒ 꼬리표는 **찍는 곳**에 붙어야 따라온다. 그 자리를 등재한다. */
    surfaces: ['tools/comp-coverage-matrix.mjs', 'tools/comp-mirror-diff.mjs'],
    misreadCount: 3,
    misreadWhere: '`0095`·`0097`·`0098` 발주가 「제품에 없는 것」으로 인용',
  },
  /* ★★**넷째 「자가 있는데 그것을 안 재던」 자**(2026-09-02 · 지시 `0152` 조건 1ⓓ).
   *   앞의 셋(`age-16-vn`·`purge-on-access`·`anon-generated`)은 **표에서만** 틀렸다.
   *   이건 **실제 장애를 냈다** — `copy-census` 가 `.php` 를 안 봐서 `api/cors.php` 의 사본이
   *   전수에 안 잡혔고, 그 사본이 CORS 를 죽여 배포본 전 기능이 멎었다(`0149`·`0151`).
   *   ⇒ 자를 넓혔고(`PHP_DIRS`), **넓힌 뒤에도 남는 사각을 이 꼬리표가 들고 다닌다.** */
  {
    question: '같은 값을 **두 번 적었나**',
    tool: 'tools/copy-census.mjs',
    命: 'node tools/copy-census.mjs',
    reads: 'JS 의 `export const` 배열 재선언 + **PHP 의 같은 이름 함수·`const` 배열**(`api/`·`cron/`)',
    notFor: '★**「사본 전수」가 아니다** — ⚠️★**PHP 축을 넓힌 뒤에도 「그 장애」는 못 잡는다**(실측: 고치기 전 트리에 '
      + '넓힌 자를 대도 `lumi_config_path` 사본 **미검출**). 사본이 **한쪽은 함수·다른 쪽은 인라인 코드**였기 때문이다 · '
      + '개념만 같고 이름·값이 다른 사본 · SQL·CSS·JSON·문서 산문도 안 본다',
    misreadCount: 1,
    misreadWhere: '`0151` 이 「사본 전수 도구」로 인용했는데 그 범위에 `api/` 가 통째로 빠져 있었다(그 사각에서 장애가 났다)',
  },
  {
    question: '제품이 컴프를 그리나',
    tool: 'tools/comp-block-coverage.mjs',
    命: 'node tools/comp-block-coverage.mjs',
    reads: '컴프 앵커 ↔ **제품 소스**(`web/**` · `renders()`)',
    notFor: '미러가 최신인지는 안 본다 — 그건 위 자의 몫이다',
    misreadCount: 0,
    misreadWhere: '',
  },
  {
    question: '그 화면에 **닿나**',
    tool: 'tools/reachability.mjs',
    命: 'node tools/reachability.mjs',
    reads: '진입 → import 그래프 → 호출부(정적)',
    notFor: '★**한 판이 끝까지 가는지는 안 본다** — 그건 `round-walk` 다',
    misreadCount: 0,
    misreadWhere: '',
  },
  {
    question: '한 판이 **끝까지 가나**',
    tool: 'tools/round-walk.mjs',
    命: 'node tools/round-walk.mjs',
    reads: '실제 걸음(헤드리스 · 목 백엔드) · **판 기준은 교차 판만**',
    notFor: '실브라우저·실서버·사람의 눈은 안 본다',
    misreadCount: 0,
    misreadWhere: '',
  },
  /* ★★**키로 재기 ↔ 텍스트로 재기 — 같은 물음의 두 자**(2026-08-27 · 지시 `0102` 조건 4ⓑ).
   *   ⚠️**새 축이 아니다.** 도구 한 자루가 아니라 **재는 방식 둘에 이름표를 다는 행**이다.
   *   ★실물: `0103` 이 「만료 방이 말을 하나」를 손으로 지은 정규식(`/만료|다시|코드/`)으로 쟀다.
   *     화면에 남아 있던 **다른 문구**(`party.ttlNotice`·「코드로 들어가기」)에 걸려
   *     **「말함」으로 초록이 떴다** — 실제로는 그 말을 안 하고 있었다.
   *     정본 i18n 값(`join.error.notFound`)으로 다시 재고서야 참값이 나왔다.
   *   ⇒ **부재/존재 주장은 「무엇으로 쟀나」를 달고 다닌다**(`RULES` 10-a). */
  {
    question: '그 말이 화면에 **있나**',
    tool: '(도구 아님 · 규율 행) RULES 10-a',
    命: 'node _workspace/0103/error-paths.mjs   ← 잣대는 i18n 정본 값(손으로 지은 정규식 금지)',
    reads: '**키로 재기** = 팩의 정본 문자열을 넣고 대조 / **텍스트로 재기** = 낱말·정규식으로 훑기',
    notFor: '★**텍스트로 재기는 「그 말인지」를 못 본다** — 옆 문구에 걸려 **가짜 초록**이 뜬다. '
      + '거꾸로 키로 재기는 **화면에 안 뜬 채 DOM 에만 있는 것**을 못 가른다(그건 실렌더가 본다)',
    misreadCount: 1,
    misreadWhere: '`0103` 조건 3ⓑ — 만료 방을 「말함」으로 잘못 찍음(같은 회차 안에서 잡아 정정)',
  },
  /* ★★★**세 번째 이름 축 — 같은 글자가 두 세계에서 다른 것을 가리킨다**
   *   (2026-08-28 · 지시 `0112` 조건 3ⓓ).
   *
   *   앞의 둘은 **틀↔값**(미러 결손 ↔ 제품 렌더)과 **키↔텍스트**였다. 이번 것은 다르다 —
   *   **글자가 똑같은데** 하나는 **보류 등재의 가닥**(`tension:13j`)이고 하나는
   *   **살아 있는 아트보드 id**(`13j`)다. 어느 세계의 이름인지 안 물으면 **같은 것으로 읽힌다.**
   *
   *   ★**실물**: `0110` 발주가 「닫힌표본 12 = 거짓 초록」이라 **단정**했고, 재 보니 **12건 다 살아 있었다**
   *     (뮤테이션 11건 울음 · `0111` §D). ★**안 재고 쳤으면 멀쩡한 잠금 12개를 흔들었다.**
   *   ⇒ 이름을 쓸 때는 **한정자**를 붙인다(`tension:13j`). 맨이름은 **세계를 안 말한다.** */
  /* ★★**틀 ↔ 렌더**(2026-08-28 · 지시 `0114` 조건 3ⓐ) — 「키↔텍스트」 옆자리.
   *   `0113` 이 정본 i18n 값으로 화면을 재려다 `{n}` 때문에 **떠 있는 것을 0 으로** 셌다.
   *   ★**잣대를 정본으로 고른 것만으로는 부족하다** — 정본이 **틀**이면 그것으로 값을 못 맞힌다. */
  {
    question: '그 문구가 **화면에** 떴나',
    tool: 'tools/render-match.mjs',
    命: "node -e \"import('./tools/render-match.mjs').then(m=>console.log(m.renderedHas(화면, 정본)))\"",
    reads: '**렌더된 평문** ↔ 정본 i18n 값 — 정본이 **틀**이면 자리표시로 쪼개 조각 전부를 본다',
    notFor: '★**소스에 그 키가 있나는 안 본다**(그건 키↔텍스트 축이다) · '
      + '조사·복수형처럼 **틀 밖이 값에 따라 바뀌는** 문구는 조각이 안 맞을 수 있다(그때는 못 맞힌다고 낸다)',
    misreadCount: 1,
    misreadWhere: '`0113` 조건 1 — `signal.bars.locked`(「남은 분석 {n}개」)가 화면에 떠 있는데 **0 으로** 셌다',
  },
  /* ★★**컴프 상수가 제품 값으로 굳었다**(2026-08-28 · 지시 `0116` 조건 3ⓐ).
   *   실물: `web/screens/dating.js` `LOCKED_AXES` — 블러 뒤 세 축이 **63·71·58 고정**이었다.
   *   컴프를 옮겨 심을 때 **그림값이 값으로** 굳었고, 블러가 그것을 **가려서 아무도 안 봤다.**
   *   ★**틀↔값 축의 또 다른 얼굴** — 이번엔 「틀」이 **컴프 그림**이고 「값」이 **계산 결과**다. */
  {
    question: '그 숫자는 **계산된 값**인가 컴프 그림값인가',
    tool: '(도구 아님 · 값 축) _workspace/0116/comp-constants.mjs 로 한 번 훑었다',
    命: 'node _workspace/0116/comp-constants.mjs   ← 그리고 화면에서 **상대를 바꿔 두 판**을 잰다',
    reads: '★**같은 화면을 입력만 바꿔 두 번** 연다 — 값이 그대로면 상수, 갈리면 계산값',
    notFor: '★**소스만 봐서는 못 가른다**(상수처럼 생긴 것이 장식일 수도, 계산이 우연히 같을 수도 있다) · '
      + '흩어진 한 개짜리 숫자는 훑기가 못 본다',
    misreadCount: 1,
    misreadWhere: '`0114` 발주가 「실제 문장이냐 자리표시냐」로 **이분법**으로 물었고, 답은 **그 사이**였다',
  },
  {
    question: '그 이름은 **어느 세계의** 것인가',
    tool: '(도구 아님 · 이름 축) tools/hollow-assert.mjs CLOSED_ITEMS',
    命: 'node _workspace/0110/closed-sample-triage.mjs   ← 이름을 바꿔 보고 우는지로 가른다',
    reads: '**한정 키**(`<종류>:<이름>`)로 닫힌 항목을 가린다 — 맨이름은 안 본다',
    notFor: '★**맨이름으로 죽은 표본은 원리적으로 못 본다**(한정자가 없으면 구별할 근거가 없다). '
      + '거꾸로 맨이름을 물면 **살아 있는 id 까지** 문다 — 실측 오탐 12건',
    misreadCount: 1,
    misreadWhere: '`0110` 발주가 「닫힌표본 12 = 거짓 초록」으로 단정 → `0111` 실측에서 12건 다 살아 있음',
  },
  /* ★★**아홉째·열째 — 도구는 알고 있는데 게이트 줄이 안 나른다**(2026-08-31 · 지시 `0134` 조건 3ⓑ).
   *   `0133` 이 못 본 표 넷을 이번에 봤고, 둘이 **「아닌 것」을 자기 헤더에만** 적고 있었다.
   *   ⇒ ★**등재는 찾아가야 하고 인용은 쓸 때 일어난다** — 그러니 여기 올려 **출력에 태운다.** */
  {
    question: '토큰을 **쓰고 있나**',
    tool: 'tools/token-usage.mjs',
    命: 'node tools/token-usage.mjs --list',
    reads: '`tokens.css` 선언 ↔ 소스에서 `var(--x)` **형태 훑기**',
    notFor: '★**주석 안의 `var(--x)` 도 소비로 센다**(그 도구 헤더가 스스로 적는다) — '
      /* ⚠️보간 문법을 **글자로 쓰지 않는다** — `silent-read` 가 「가짜 보간」으로 잡는다(이번에 걸렸다). */
      + '「소비 201」은 **상한**이다 · 동적 조립(`var(--element-<코드>)`)은 거꾸로 **미소비로** 잡힌다',
    surfaces: ['tools/token-usage.mjs'],
    misreadCount: 0,
    misreadWhere: '',
  },
  {
    question: '우리 검사가 **자기 사각을 적었나**',
    tool: 'tools/check-inventory.mjs',
    命: 'node tools/check-inventory.mjs',
    reads: '**손 등재 36행** ↔ 각 파일의 사각 선언(헤더/출력)',
    notFor: '★**「우리 검사 전부」가 아니다** — 분모가 **손 등재**라 `tools/` → 등재 방향 검사가 없다. '
      + '실측(`0134`): `tools/` 의 CLI 진입점 **37** 중 **24 가 등재 밖**(그중 무엇이 누락이고 무엇이 '
      + '정당한 제외인지는 이 표가 **못 가른다**)',
    surfaces: ['tools/check-inventory.mjs'],
    misreadCount: 0,
    misreadWhere: '',
  },
]);

/* ══════════════════════════════════════════════════════════════════════════
 * ★★★**수에 꼬리표를 붙여 내보낸다**(2026-08-31 · 지시 `0134` 조건 1).
 *
 * `0133` 실측이 발주 전제를 반증했다 — **병은 표에 있지 않았다.** 이 표는 축마다
 * 「아닌 것」을 이미 들고 있었고(오인용 합 7), 그런데도 `0095`·`0097`·`0098` 이 같은 오인용을 했고
 * `0133` 이 그 항목을 **재발견**했다.
 * > ★★★**등재는 찾아가야 하고, 인용은 쓸 때 일어난다.** 쓰는 순간에 아무도 이 표를 안 연다.
 * > ★★**등재는 찾아가야 하지만, 출력에 붙으면 따라온다.**
 *
 * ⇒ 수를 내는 **그 줄에** 「아닌 것」을 붙인다. 그러면 **복사할 때 꼬리표도 따라온다.**
 * ⚠️★**손으로 적지 않는다**(조건 1ⓑ) — 이 표가 정본이고 출력은 **읽어서 쓴다.**
 *   사본을 만들면 그 사본이 낡는다(우리가 여러 번 데였다).
 * ══════════════════════════════════════════════════════════════════════════ */

/**
 * 도구 경로로 등재 축을 찾는다. **부분 일치**(등재는 `tools/x.mjs`, 호출부는 파일명만 줄 수 있다).
 * @param {string} toolPath 예: 'tools/comp-block-coverage.mjs'
 * @returns {object|null}
 */
export function axisByTool(toolPath) {
  if (!toolPath) return null;
  const key = String(toolPath).replace(/\\/g, '/');
  return MEASURE_LABELS.find((m) => (m.tool && (m.tool.includes(key) || key.includes(m.tool)))
    || (Array.isArray(m.surfaces) && m.surfaces.some((s) => s === key))) || null;
}

/**
 * ★**수 옆에 붙일 한 줄** — 「이 수가 **아닌 것**」 + 오인용 횟수.
 *   ⚠️**모르면 터진다**(`0130` 규율) — 등재에 없는 도구를 물으면 `null` 이 아니라 **예외**다.
 *   그래야 「꼬리표가 조용히 안 붙는」 상태가 안 생긴다.
 * @param {string} toolPath 등재된 도구 경로
 * @returns {string} 출력에 그대로 이어 붙일 문자열
 */
export function axisTag(toolPath) {
  const a = axisByTool(toolPath);
  if (!a) throw new Error(`axisTag: 등재에 없는 도구다 — ${toolPath} (MEASURE_LABELS 에 올리거나 호출을 지워라)`);
  const mis = a.misreadCount > 0 ? ` · ⚠️**오인용 ${a.misreadCount}회**(${a.misreadWhere})` : '';
  /* ★물음에 이미 강조가 박힌 축이 있다(`그 화면에 **닿나**`). 그대로 감싸면 **강조가 중첩**되고
     `output hygiene` 이 **빈 강조**로 잡는다(이번에 2건 걸렸다 · 재현 3/3).
     ⇒ 감싸기 전에 안쪽 강조를 걷는다 — 뜻은 그대로고 겉만 한 겹이다. */
  const plain = String(a.question).replace(/\*\*/g, '');
  return ` · 🏷️ 이 수는 **${plain}** — ${a.notFor}${mis}`;
}

export const EXEMPT_READERS = Object.freeze([
  { file: 'tools/comp-artboard-slice.mjs', why: '**잎 모듈** — 축들이 이걸로 자른다(자기 값이 없다)' },
  { file: 'tools/comp-mirror-gen.mjs', why: '**생성기** — 미러를 만든다(재는 것이 아니다)' },
  { file: 'tools/parity-capture.mjs', why: '**캡처 하네스** — 브라우저 스크린샷(수를 안 낸다)' },
  { file: 'tools/step2-capture-6gh.mjs', why: '캡처 하네스(1회성 · 6g·6h)' },
  { file: 'tools/etag-clock.mjs', why: '스냅샷의 **시계 이력** — 회계 축이 값을 들고, 여긴 이력이다' },
  { file: 'tools/path-traversal.mjs', why: '**경로 통과 이력** — 컴프를 입력으로 쓸 뿐 컴프를 재지 않는다' },
  { file: '.claude/skills/lumi-qa/qa-gate.mjs', why: '**게이트 자신** — 축들을 돌리는 쪽이다' },
  /* ★2026-08-24(지시 0084 조건 1) — **면제이지 축이 아니다.** 이 파일은 컴프를 읽지만
   *   **컴프를 재지 않는다** — 재는 것은 **우리 입력 스키마와의 갭**이고, 그 수는
   *   컴프가 그대로여도 **우리가 입력을 늘리면 움직인다.** ⇒ 스냅샷 축에 넣으면
   *   「스냅샷이 안 바뀌었는데 수가 변했다」로 읽혀 **엉뚱한 것을 의심하게 된다.**
   *   ⚠️ 대신 **자기 유닛**(`input-gap.test.mjs I6`)이 그 수를 절대수로 든다. */
  { file: 'tools/input-gap.mjs', why: '**입력 갭 등재** — 컴프를 읽지만 재는 것은 **우리 입력과의 갭**이다'
    + '(컴프 불변이어도 입력이 늘면 수가 바뀐다 · 절대수는 `input-gap.test.mjs I6` 이 든다)' },
  /* ★2026-08-26(지시 `0094` 조건 3) — `input-gap` 과 **같은 이유의 면제**다.
   *   컴프를 읽지만 **재는 것은 보류의 「완료」 후보**이고, 그 수는 **컴프가 그대로여도**
   *   웨이브 선언·보류 등재가 늘면 움직인다. 스냅샷 축에 넣으면
   *   ★「스냅샷이 안 바뀌었는데 수가 변했다」로 읽혀 **엉뚱한 것을 의심하게 된다.**
   *   ⚠️ 대신 **자기 유닛**(`hold-gate-material.test.mjs H7`)이 구조 절대수를 든다.
   *   ★**퍼센트는 일부러 안 잠근다** — 웨이브가 진행되면 매 회차 움직이는 것이 정상이고,
   *   그걸 잠그면 **일할 때마다 빨개지는 검사**가 된다(적색이 정보를 잃는 그 자리). */
  /* ★2026-08-26(지시 `0096` 조건 1) — **도달 가능성 축**. 컴프에서 아트보드 **목록**만 받고,
   *   재는 것은 **우리 코드의 경로**다. 컴프가 그대로여도 **배선이 바뀌면 수가 움직인다** —
   *   스냅샷 축에 넣으면 ★「스냅샷이 안 바뀌었는데 수가 변했다」로 읽혀 엉뚱한 것을 의심하게 된다.
   *   ⚠️ 대신 **자기 유닛**(`reachability.test.mjs` `Y3`~`Y5`)이 항등과 뮤테이션을 든다. */
  { file: 'tools/reachability.mjs', why: '**도달 가능성 축** — 컴프에서 아트보드 목록만 받고 '
    + '재는 것은 **우리 코드의 경로**다(컴프 불변이어도 배선이 바뀌면 수가 움직인다 · '
    + '항등·뮤테이션은 `reachability.test.mjs` Y3~Y5 가 든다)' },
  { file: 'tools/hold-gate-material.mjs', why: '**보류 「완료」 재료** — 컴프를 읽지만 재는 것은 '
    + '**보류 해제 후보의 현재값**이다(컴프 불변이어도 웨이브·보류 등재가 늘면 바뀐다 · '
    + '구조 절대수는 `hold-gate-material.test.mjs H7` 이 든다 · 퍼센트는 의도적으로 안 잠근다)' },
  /* ★2026-10-26(판정 `0366 §21` F3) — `input-gap` · `reachability` 와 **같은 이유의 면제**다.
   *   v1 정본은 교정 표 7b 대상 줄(idShape v1badge) 확인에만 읽고, 재는 것은 **반입 상태**다 —
   *   정본이 그대로여도 반입이 늘면 수가 움직인다(절대수 = `comp-reimport.test.mjs` · RX′ 4d6a846). */
  { file: 'tools/_comp-incoming.mjs', why: '**incoming 반입 잎 모듈** — comp-reimport --incoming 이 부른다 · '
    + 'v1 정본은 7b 대상 줄(idShape v1badge) 확인에만 읽고 재는 것은 반입 상태다(정본 불변이어도 반입이 늘면 '
    + '수가 움직인다 · 절대수 = comp-reimport.test · 0366 §21)' },
]);

/**
 * ★**등록 안 된 스냅샷 독자** — 정본 파일 이름을 읽는데 `AXES` 어디에도 안 적힌 파일.
 * 이것이 「축이 조용히 안 보이게 되는」 유일한 기계 탐지 경로다.
 * ⚠️ **이름으로 찾는다** — 경로를 상수로 조립해 읽는 코드는 못 본다(그 사실을 적어 둔다).
 */
export function unregisteredReaders() {
  const registered = new Set([...AXES.flatMap((a) => a.tools), ...EXEMPT_READERS.map((e) => e.file)]);
  const out = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      if (!/\.mjs$/.test(e.name) || /\.test\.mjs$|\.selftest\.mjs$/.test(e.name)) continue;
      const rel = p.slice(ROOT.length + 1).split('\\').join('/');
      if (registered.has(rel) || rel === 'tools/snapshot-axes.mjs') continue;
      if (readFileSync(p, 'utf8').includes('live-Yeona-Redesign')) out.push(rel);
    }
  };
  walk(join(ROOT, 'tools'));
  walk(join(ROOT, '.claude', 'skills'));
  return out;
}

export async function measureAll() {
  const rows = [];
  for (const a of AXES) {
    try { rows.push({ id: a.id, what: a.what, values: await a.measure() }); }
    catch (e) { rows.push({ id: a.id, what: a.what, error: e.message }); }
  }
  return rows;
}

if (isMain(import.meta.url)) {
  (async () => {
    const rows = await measureAll();
    const un = unregisteredReaders();
    console.log(`스냅샷 의존 축 — **${AXES.length}개** · 정본 \`${SNAPSHOT}\``);
    for (const r of rows) {
      const v = r.error ? `⛔ ${r.error}`
        : Object.entries(r.values).map(([k, x]) => `${k} ${x}`).join(' · ');
      console.log(`    ◆ ${r.id.padEnd(8)} ${v}`);
      console.log(`      ${r.what}`);
    }
    console.log(`  ★**등록 안 된 스냅샷 독자 ${un.length}**${un.length ? `: ${un.join(' · ')}` : ' — 새 축이 생기면 여기 뜬다'}`
      + ` · **면제 ${EXEMPT_READERS.length}**(잎 모듈·생성기·캡처·게이트 — 사유 등재)`);
    console.log('  ⚠️ 이름으로 찾는다 — 경로를 조립해 읽는 코드는 **원리적으로 못 본다**(적어 두는 자리).');
    /* ★★**수를 고를 때 보는 표**(지시 `0100` 조건 3ⓒ) — 같은 낱말이 두 자를 가리켜
     *   감독이 세 회차 연속 잘못 인용했다. **이름으로 고르지 못하게** 매 실행 낸다. */
    console.log('\n  ── ★어느 자가 무엇을 재나(★이름으로 고르지 마라) ──');
    for (const m = MEASURE_LABELS, i = { v: 0 }; i.v < m.length; i.v += 1) {
      const x = m[i.v];
      console.log(`   · **${x.question}** → \`${x.命}\``);
      console.log(`       읽는 것: ${x.reads}`);
      console.log(`       아닌 것: ${x.notFor}${x.misreadCount ? `  ⚠️**오인용 ${x.misreadCount}회**(${x.misreadWhere})` : ''}`);
    }
    process.exit(un.length ? 1 : 0);
  })();
}
