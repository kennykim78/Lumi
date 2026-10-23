#!/usr/bin/env node
/**
 * 0253 조건 ④ — ★★**v2 컴프 바인딩의 분모**(⛔짓지 마라 · **재기만**).
 *
 * ★**왜** — 감독 `0253 §1-ⓒ`: 궁합 걸음이 제품에 없는 것은 **디자인이 없어서가 아니라 v2 컴프가 제품에 바인딩되지 않아서**다.
 *   바인딩은 코드 일이고 `§10-b` 7(큰 범위 구조 변경)이라 **짓기 전에 분모를 올린다**.
 *
 * ── 무엇을 세나 ─────────────────────────────────────────────────────
 *   ⓐ 컴프 `live-Lumi-v2` — **보드**(turn 안 `<div id="4a">` · `<span id="C1">` 배지) · 보드마다 **폰 프레임**(= 상태 한 장) · **슬롯**(글자 `{name}`).
 *      슬롯은 **09장 이름만** 센다(§2 걸음 · §2-d 리포트 12 · 수는 장에서) — 컴프 안 다른 중괄호는 슬롯이 아니다.
 *   ⓐ' ★**`incoming/` 판**(2026-10-01 · 지시 `0330 §2-4` CB4 (b) 1 단계) — 정본 밖으로 온 디자인 파일도 병합 전까지
 *      **정본 ①의 일부**다(`tools/_comp-incoming.mjs` 머리). 옛 판은 정본 한 파일만 봐서 RC20-H 가 들고 온 `{cardMeaning}` 을
 *      「컴프에 자리 없음」으로 셌다(관측 대상이 좁았다). ⇒ **걸음 슬롯 축**(`stepPresent`/`stepMissing`)만 정본 + `INCOMING_KNOWN`
 *      의 `role:'boards'` 파일 **전부**에서 센다(파일 목록·경로는 그 모듈에서만 · 사본 0 · 판 열쇠 `${req}:${art}` —
 *      RC19-G `11a` 가 v1 정본 `11a` 와 글자가 같다). 판 문법은 `v2Boards`/`v2BoardSpan`(그 모듈 정본) — `boardsOf` 는
 *      `<div id="12a"`(두 자리 수)를 못 문다.
 *      ⚠️**라우트 축(`BOARD_ROUTE` · 폰 · 옛 셀 통 · 리포트 슬롯)은 정본 파일만 본다** — 좁힘을 출력에 적고 수로 잠근다
 *      (`routeAxis.line` 「라우트 축 = 정본 파일 판 N · incoming 판 16 안 봄」 · 2 단계 = `OPEN-1` 백로그).
 *   ⓑ 제품 v1 — `web/app.js resolve()` 의 **라우트 갈래**(`case '…'` + 홈).
 *   ⓒ ★**대응**(`BOARD_ROUTE`) — 보드 → v1 라우트. ⛔**판단이 든 선언**이라 행마다 **근거 등급**을 단다:
 *      **V** = 코드·장이 말한다 · **G** = 보드 제목으로 짐작했다. ⛔모르는 보드가 오면 **던진다**(대응을 지어내지 않는다).
 *   ⓓ **옛 셀이 어디로 가나** — `0198-cell-map` 의 셀(판정 X 제외)을 **슬롯**으로 보드에 잇고 · 보드의 라우트로 모은다.
 *      통 넷: v1 라우트로 가는 셀 · **새 화면**(v1 에 라우트 없는 보드)에만 서는 셀 · **컴프에 자리 없음**(그 슬롯이 어느 화면 보드에도 없다) · 슬롯 없음.
 *
 * ── ★단위 ─────────────────────────────────────────────────────────────
 *   · **보드** = 배지 id 하나(turn 을 붙인 `turn-4:4a` — ★v2 의 `4a`~`4f` 는 v1 컴프 id 와 **글자가 같다** · 다른 것이다).
 *   · **화면 보드** = 폰 프레임이 1 이상 · **상태** = 폰 프레임 한 장.
 *
 * ⚠️**못 보는 것**: 컴프가 **옳은가**(디자인 · 감독) · 폰 **안의** 배치 · 대응이 G 인 행의 참(짓는 회차가 화면으로 확인한다) ·
 *   `vi` · ★**라이브 컴프**(이 자는 디스크 사본을 읽는다 — `--comp=` · 재임포트 전후로 다시 돌린다).
 *
 * 실행: node tools/measure/0253-comp-binding.mjs [--comp=_comp-import/live-Lumi-v2.dc.html]
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { INCOMING_KNOWN, incomingPath, v2Boards, v2BoardSpan } from '../_comp-incoming.mjs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { stepRows } from './0234-step-material.mjs';
import { rowsOf } from './0214-copy-budget.mjs';
import { rows as oldCells } from './0198-cell-map.mjs';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const die = (msg) => { throw new Error(`0253-comp-binding: ${msg}`); };
const arg = (k, d) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');

export const COMP = '_comp-import/live-Lumi-v2.dc.html';

const strip = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
const SLOT_RE = /\{([a-zA-Z_][a-zA-Z0-9_*]*)\}/g;
/** 폰 프레임 — 폭 430·382·520 이고 둥근 모서리 30~49 또는 넘침 숨김(컴프가 폰을 그리는 꼴). */
export const isPhone = (style) => /(^|;)\s*width:(430|382|520)px/.test(style)
  && (/border-radius:(3[0-9]|4[0-9])px/.test(style) || /overflow:hidden/.test(style));

/** 컴프 → 보드 목록. ⛔turn 밖 보드 · 같은 키 둘 → 던진다. */
export function boardsOf(html) {
  const lines = String(html).split('\n');
  const out = [];
  let turn = null;
  let cur = null;
  lines.forEach((line, i) => {
    const sec = /<section id="(turn-\d+)"/.exec(line);
    if (sec) { turn = sec[1]; cur = null; }
    const m = /<div id="(\d[a-z])"/.exec(line) || /<span id="([A-Z][A-Z0-9])"/.exec(line);
    if (m) {
      if (!turn) die(`보드 \`${m[1]}\` 가 turn 밖에 있다 — 줄 ${i + 1}`);
      cur = { turn, id: m[1], key: `${turn}:${m[1]}`, line: i + 1, body: [] };
      out.push(cur);
    }
    if (cur) cur.body.push(line);
  });
  const keys = out.map((b) => b.key);
  if (new Set(keys).size !== keys.length) die(`같은 보드 키가 둘이다 — ${keys.filter((k, i) => keys.indexOf(k) !== i).join(', ')}`);
  return out.map((b) => {
    const text = b.body.join('\n');
    return {
      turn: b.turn, id: b.id, key: b.key, line: b.line,
      title: b.body.slice(0, 5).map(strip).filter(Boolean)[0] || '',
      phones: [...text.matchAll(/<div style="([^"]*)"/g)].filter((x) => isPhone(x[1])).length,
      slots: [...new Set([...text.matchAll(SLOT_RE)].map((s) => `{${s[1]}}`))].sort(),
    };
  });
}

/**
 * ★★대응 — 보드 → v1 라우트(⛔판단이 든 선언 · 행마다 근거 등급).
 *   `route: null` = v1 에 라우트가 없다(새 화면이거나 화면 아닌 보드). `v1` = v1 컴프 id(화면 모듈 머리가 적은 것).
 */
const R = (route, v1, how, why) => Object.freeze({ route, v1, how, why });
const TODAY = R('#/today', '1d', 'V', '09장 §1 오늘 면 걸음 · v1 은 결과 **한 장**(걸음으로 안 나뉜다)');
const COUPLE = R('#/couple', '3a · 3c · 3b', 'V', '09장 §1 궁합 면(친구·연인·직장) · v1 은 친목 3a·소개팅 3c 결과 한 장 · ⚠️회사 3b 는 v1 에서 `#/today?s=work`');
const TABLE = (why) => R(null, null, 'V', why);
export const BOARD_ROUTE = Object.freeze({
  'turn-1:SM': TABLE('상태 전이도 — 폰 0'),
  'turn-1:T1': TODAY, 'turn-1:T2': TODAY, 'turn-1:T3': TODAY, 'turn-1:T4': TODAY,
  /* ⚠️`PR`(「결과 · precision: partial」)은 보드 배지가 아니라 **IN 보드 안 폰 캡션의 id** 다(`<div … id="PR">` · 1705 줄) —
   *   첫 판 대응이 보드로 적었고 이 자가 「컴프에 없는 보드」로 물었다 ⇒ IN 의 한 상태로 센다. */
  'turn-1:IN': R('#/today', '8b · 8c · 8d · 8e · 4b · 1d', 'G', '제목 「입력 — 모름은 정식 상태」 · `{fillLater}` · v1 진입 폼·온보딩 + 결과 정밀도 부분(캡션 `PR`)'),

  /* ══ `0256` 재임포트로 온 두 턴(2026-09-17) ═══════════════════════════════
   * ★★**행은 새 정본에서 다시 뽑았다**(`0255` 뒤 감독 조건 ⓐ) — 잘린 pull 의 기억으로 안 쓴다.
   *   제목·폰·슬롯은 `boardsOf(live-Lumi-v2.dc.html)` 실측이다(보드 40 · 폰 71 · 걸음 44/44 · 리포트 12/12). */
  /* turn-6 = RC16-B3 회신(리포트 면 + 대운 한 줄) */
  'turn-6:6a': R('#/report', '6h · 6g · 1e', 'V', '09장 §2-d 리포트 12 층 · v1 `resolve()` 에 `case \'report\'` 가 있다 — 층 전부(`{r_*}` 12)를 든 full 판'),
  'turn-6:6b': R('#/report', '6h · 6g · 1e', 'V', '〃 partial — 시주 없음 · 판단 모르겠음 · 타로 없음이 **섹션째 사라지는** 상태(09장 규약 7 과 같은 꼴)'),
  'turn-6:6c': R('#/report', '6h · 6g · 1e', 'V', '〃 궁합 리포트 — `{r_relation}` 이 사는 판(09장 §2-d 「궁합 리포트에만」)'),
  'turn-6:6d': R(null, null, 'G', '오늘 면 ② **도구 걸음** 안의 `{daeun}` 한 줄 — v1 에 도구 걸음이 없다(4b~4d 와 같은 통 · 새 화면)'),
  'turn-6:6e': TABLE('층 12 · 상태 규칙 표 — 폰 0'),
  /* turn-5 = 그 앞 판(로컬 정본에 아예 없던 턴) */
  'turn-5:5a': R('#/today', '1d', 'V', '09장 §1 오늘 면 **걸음 ③ 타로** — v1 은 결과 한 장에 타로가 들어간다(`{cardName}`·`{position}`)'),
  'turn-5:5b': R('#/couple', '3a · 3c · 3b', 'V', '09장 §1 궁합 면 걸음 ②③ 의 카드 2장(`{tension}`·`{flow_couple}` · 방향 A→B / B→A)'),
  'turn-5:5c': R(null, null, 'G', '만세력 프레임 안 「지금 흐름」 한 줄 — 도구 걸음 안이라 v1 에 자리가 없다(6d 와 같은 통)'),
  'turn-5:5d': R('#/curious', '6f', 'V', '`{signal0}` **상대 보기** — 09장 §2-b 가 「그 사람, 궁금해」를 궁합 면 **안**으로 적었다 · v1 은 별도 라우트'),
  'turn-5:5e': TABLE('합류 걸음 ④ 배지 상태 3 — 폰 0(컴포넌트 상태)'),
  'turn-5:5f': R('#/report', '6h · 6g · 1e', 'G', '제목 「B-3 최종 리포트 면 — 「내 리포트」에서 들어감 · 걸음 0」 — 걸음 슬롯을 **다시 보여 주는** 면이라 리포트 라우트로 본다'),
  'turn-5:5g': TABLE('3판 대조표에 붙일 행 · 미지 목록 — 폰 0'),
  'turn-2:C1': COUPLE, 'turn-2:C2': COUPLE, 'turn-2:C3': COUPLE, 'turn-2:C4': COUPLE,
  'turn-2:FC': R('#/couple', '3a · 3c · 3b', 'V', '09장 §1 ★ 면은 파라미터 — 같은 걸음에 질문만 갈린다'),
  'turn-2:BD': R('#/board', '3d', 'G', '제목 「보드 n인 · 질문 3」 · v1 모임 보드'),
  'turn-2:SL': TABLE('슬롯 목록 표 — 폰 0'),
  'turn-3:K1': TABLE('컴포넌트 — DS 번들(`ds-bundle.extractComponents`)'), 'turn-3:K2': TABLE('컴포넌트'),
  'turn-3:K3': TABLE('컴포넌트'), 'turn-3:K4': TABLE('컴포넌트'), 'turn-3:K5': TABLE('컴포넌트'),
  'turn-3:K6': TABLE('컴포넌트'), 'turn-3:K7': TABLE('컴포넌트'), 'turn-3:K8': TABLE('컴포넌트'),
  'turn-3:KT': TABLE('컴포넌트 × 상태 × 슬롯 대조표'),
  'turn-4:4a': R(null, null, 'G', '초대 프레임(걸음 ①과 ② 사이) — v1 에 걸음 사이 화면이 없다'),
  'turn-4:4b': R(null, null, 'G', '도구 걸음 ② 펜듈럼 — v1 에 도구 걸음 없음(`{instrument}` 읽는 코드 0)'),
  'turn-4:4c': R(null, null, 'G', '도구 걸음 ② 수정구 — 〃'),
  'turn-4:4d': R(null, null, 'G', '도구 걸음 ② 만세력 — 〃 · `{daeun}` 한 줄이 들어갈 자리(09장 §2)'),
  'turn-4:4e': R('#/couple', '3a · 3c', 'G', '궁합 걸음 4 이해의 수정구 형식 대안'),
  'turn-4:4f': TABLE('슬롯 합본 갱신 표 — 폰 0'),

  /* ══ `0291` 재임포트로 온 7판(2026-09-23 · `0293` §1-ⓖ 「읽고 등재해라」) ═══════════════
   * ★**보드 제목을 읽고 적었다**(⛔짐작으로 채우지 않았다) — 이 판은 **뼈대가 드러낸 자리**의 글자다.
   * ⚠️등급 **V** 는 09장 §2-e·7h 가 **그 자리를 값으로 적었을 때**만 준다. */
  'turn-7:7a': TABLE('0번 답 — 이미 그린 것 / 새로 그린 것(판 자체를 설명하는 표 · 폰 0)'),
  'turn-7:7b': R(null, null, 'V', '오늘 걸음 ② **신호 라벨이 층을 말한다**(09장 §2-e 「층 이름」) — v1 에 도구 걸음이 없다(4b~4d 와 같은 통)'),
  'turn-7:7c': R(null, null, 'V', '도구 걸음 ② **펜듈럼** — 09장 §2-e 가 `{q_pend}`·배지 두 낱말을 값으로 적었다 · v1 에 자리 없음'),
  'turn-7:7d': R(null, null, 'V', '도구 걸음 ② **수정구** — §2-e 「겉/속 두 줄 · 구 안 글자 0」 · v1 에 자리 없음'),
  'turn-7:7e': R('#/couple', '3a · 3c · 3b', 'V', '궁합 — 상대 입력 → **면 고르기** → 걸음 ①(§2-e 「면은 셋 + 고르지 않는 길」) · v1 은 결과 한 장'),
  'turn-7:7f': R('#/curious', '6f', 'V', '궁합 안 **「상대 보기」** — §2-e 「이동이지 걸음 행동이 아니다」 · v1 은 별도 라우트(5d 와 같은 자리)'),
  'turn-7:7g': R('#/board', '3d', 'V', 'n인 보드 — §2-e 「렌즈 ② 버튼 · 쌍은 이름 둘」 · 03장 부르는 이름 · v1 모임 보드'),
  'turn-7:7h': TABLE('글자 목록 표 — 감독 도장(폰 0 · 이 판의 **정본**이라 화면에 안 선다)'),
  /* ★**읽고 등재했다**(2026-09-24 · `0301` ① 재임포트 · 감독이 `0299 §1-ⓐ` 로 의뢰한 두 판).
     ⛔지어내지 않았다 — 판 머리 글자를 그대로 읽었다: 「v2 토큰 표 — 오늘 면(걸음 ①~④ · 도구 …」 ·
     「v2 토큰 표 ② — 궁합 · 보드 · 리포트 면」. 둘 다 **표**라 화면에 안 선다(`7h` 와 같은 갈래). */
  'turn-7:7i': TABLE('v2 토큰 표 ① — 오늘 면(역할 · 값 · 쓰는 자리) · `tokens-v2.css` 의 **정본**'),
  'turn-7:7j': TABLE('v2 토큰 표 ② — 궁합 · 보드 · 리포트 면(같은 규칙)'),
});

/** v1 라우트 갈래 — `resolve()` 의 `case '…'` + 홈. ⛔못 찾으면 던진다. */
export function v1Routes(src = readFileSync(join(ROOT, 'web/app.js'), 'utf8')) {
  const i = src.indexOf('function resolve(');
  if (i < 0) die('`web/app.js` 에 `resolve(` 가 없다');
  const block = src.slice(i, src.indexOf('\nfunction ', i + 10));
  const cases = [...block.matchAll(/case '([a-z]+)':/g)].map((m) => m[1]);
  if (!cases.length) die('`resolve()` 에서 라우트 갈래를 하나도 못 읽었다');
  return ['', ...cases];
}

const slotsIn = (s) => String(s || '').split('/').map((x) => x.trim()).filter((x) => /^\{.+\}$/.test(x));

/**
 * ★★**글로브를 이름으로 편다**(2026-09-17 · `0256` 재임포트가 드러냈다).
 *   `0198-cell-map` 은 리포트 셀의 슬롯을 **`{r_*}` 한 글자**로 적는다(규칙 `d-report`). 컴프는 **열두 이름**을 쓴다
 *   (`{r_head}`…`{r_pin}` = 09장 §2-d 가 세운 그 열둘). ⇒ 글자로만 대면 **영영 안 맞는다**:
 *   재임포트로 `{r_*}` 가 **0/12 → 12/12** 가 됐는데도 그 셀 795 가 「컴프에 자리 없음」에 그대로 남았다.
 *   ★**자가 틀린 것이지 컴프가 틀린 것이 아니다.** ⛔손 목록 0 — **장에서 이름을 읽어** 편다(장이 움직이면 따라 움직인다).
 *   ⚠️`0253-comp-binding.test` 는 이 결함을 **못 봤다** — 통 넷의 **합**은 맞고 **갈래**만 틀렸기 때문이다(합만 닫는 검사의 한계).
 */
export function expandGlob(slot, reportSlots) {
  if (slot !== '{r_*}') return [slot];
  if (!reportSlots.length) die('`{r_*}` 를 펼 이름을 09장 §2-d 에서 못 읽었다');
  return reportSlots;
}

/**
 * ★**`incoming/` 판을 읽는다**(`0330 §2-4` · 걸음 슬롯 축 전용) — `INCOMING_KNOWN` 의 `role:'boards'` 파일 **전부**.
 *   ⛔파일이 없거나 · 판 문법 문제가 있거나 · 읽은 판이 등재와 다르거나 · 판 구간을 못 자르면 **던진다**(조용히 0 이 아니다).
 *   판 열쇠 = `${req}:${art}`(RC19-G `11a` ↔ v1 정본 `11a` 글자 충돌 · 같은 열쇠 둘이면 던진다).
 * @returns {{files:string[], boards:{key:string, req:string, art:string, file:string, slots:string[]}[]}}
 */
export function incomingBoards(known = INCOMING_KNOWN, root = ROOT) {
  const files = known.filter((k) => k.role === 'boards');
  if (!files.length) die('`INCOMING_KNOWN` 에 role:\'boards\' 파일이 0 — 등재표를 못 읽었다');
  const boards = [];
  for (const k of files) {
    const p = incomingPath(k.file, root);
    if (!existsSync(p)) die(`incoming 판 파일 부재 \`${k.file}\` — 등재됐는데 디스크에 없다(조용히 0 으로 세지 않는다)`);
    const src = readFileSync(p, 'utf8');
    const v = v2Boards(src, k.refs || []);
    if (v.problems.length) die(`\`${k.file}\` 판 문법 — ${v.problems.join(' · ')}`);
    if (v.ids.join(',') !== k.boards.join(',')) die(`\`${k.file}\` 판 ${v.ids.join('·')} ≠ 등재 ${k.boards.join('·')}`);
    for (const art of v.ids) {
      const span = v2BoardSpan(src, art);
      if (!span) die(`\`${k.file}\` 판 ${art} 구간을 못 잘랐다`);
      const text = src.slice(span.start, span.end);
      boards.push({ key: `${k.req}:${art}`, req: k.req, art, file: k.file,
        slots: [...new Set([...text.matchAll(SLOT_RE)].map((s) => `{${s[1]}}`))].sort() });
    }
  }
  const keys = boards.map((b) => b.key);
  if (new Set(keys).size !== keys.length) die(`incoming 판 열쇠가 겹친다 — ${keys.filter((x, i) => keys.indexOf(x) !== i).join(', ')}`);
  return { files: files.map((k) => k.file), boards };
}

export function measure(html = readFileSync(join(ROOT, COMP), 'utf8'), incoming = incomingBoards()) {
  const bs = boardsOf(html);
  const unmapped = bs.filter((b) => !(b.key in BOARD_ROUTE)).map((b) => `${b.key} 「${b.title.slice(0, 30)}」`);
  const stale = Object.keys(BOARD_ROUTE).filter((k) => !bs.some((b) => b.key === k));
  if (unmapped.length) die(`대응이 없는 보드 — ${unmapped.join(' · ')}(⛔지어내지 않는다 · 읽고 등재해라)`);
  if (stale.length) die(`컴프에 없는 보드를 대응에 적었다 — ${stale.join(' · ')}`);
  for (const b of bs) if (b.phones === 0 && BOARD_ROUTE[b.key].route) die(`폰 0 인 보드에 라우트를 걸었다 — ${b.key}`);

  const stepSlots = [...new Set(stepRows().flatMap((r) => r.slots))];
  const reportSlots = rowsOf().report.map((r) => r.slots[0]);
  const inComp = new Set(bs.flatMap((b) => b.slots));
  /* ★걸음 슬롯 축만 incoming 까지 — 정본 ① = 정본 파일 + incoming 판(병합 전). 리포트 슬롯·라우트·옛 셀 통은 정본 파일만. */
  const inIncoming = new Set(incoming.boards.flatMap((b) => b.slots));
  const seated = (s) => inComp.has(s) || inIncoming.has(s);
  const stepPresent = stepSlots.filter(seated);
  const stepPresentCanon = stepSlots.filter((s) => inComp.has(s));
  const stepIncomingOnly = stepSlots.filter((s) => !inComp.has(s) && inIncoming.has(s));
  const routeAxis = {
    canonBoards: bs.length, incomingUnseen: incoming.boards.length,
    line: `라우트 축 = 정본 파일 판 ${bs.length} · incoming 판 ${incoming.boards.length} 안 봄`,
  };
  const seatLine = `걸음 슬롯 앉음 ${stepPresent.length}/${stepSlots.length}(정본 파일 ${stepPresentCanon.length} · incoming ${stepIncomingOnly.length})`
    + ` · 읽은 파일 ${1 + incoming.files.length}(정본 1 · incoming ${incoming.files.length}) · incoming 판 ${incoming.boards.length}`;
  const screens = bs.filter((b) => b.phones > 0);
  const toV1 = screens.filter((b) => BOARD_ROUTE[b.key].route);
  const fresh = screens.filter((b) => !BOARD_ROUTE[b.key].route);
  const routes = v1Routes();
  const targets = [...new Set(toV1.map((b) => BOARD_ROUTE[b.key].route))].sort();
  const v1Screens = [...new Set(toV1.flatMap((b) => String(BOARD_ROUTE[b.key].v1).split(' · ')))].sort();
  const uncovered = routes.filter((c) => !targets.some((t) => t.split('?')[0] === `#/${c}`));

  /* ⓓ 옛 셀 → 보드 → 라우트. */
  const inScope = oldCells.filter((r) => r.verdict !== 'X');
  const bucket = { toRoute: 0, freshOnly: 0, noBoard: 0, noSlot: 0 };
  const byRoute = {};
  const noBoardBySlot = {};
  for (const c of inScope) {
    /* ★글로브(`{r_*}`)는 **09장 §2-d 의 이름 열둘**로 편다 — 글자로만 대면 컴프가 그 열둘을 다 그려도 「자리 없음」에 남는다. */
    const ss = slotsIn(c.slot).flatMap((s) => expandGlob(s, reportSlots));
    if (!ss.length) { bucket.noSlot += 1; continue; }
    const hold = screens.filter((b) => ss.some((s) => b.slots.includes(s)));
    if (!hold.length) { bucket.noBoard += 1; for (const s of ss) noBoardBySlot[s] = (noBoardBySlot[s] || 0) + 1; continue; }
    const rs = [...new Set(hold.map((b) => BOARD_ROUTE[b.key].route).filter(Boolean))];
    if (!rs.length) { bucket.freshOnly += 1; continue; }
    bucket.toRoute += 1;
    for (const r of rs) byRoute[r] = (byRoute[r] || 0) + 1;
  }
  return {
    comp: { path: COMP, bytes: Buffer.byteLength(html, 'utf8'), sha256: createHash('sha256').update(html).digest('hex') },
    boards: bs, screens: screens.length, phones: screens.reduce((n, b) => n + b.phones, 0),
    stepSlots: stepSlots.length, stepPresent, stepMissing: stepSlots.filter((s) => !seated(s)),
    stepPresentCanon, stepIncomingOnly, incoming: { files: incoming.files, boards: incoming.boards.map((b) => b.key) },
    routeAxis, seatLine,
    reportSlots: reportSlots.length, reportPresent: reportSlots.filter((s) => inComp.has(s)),
    toV1: toV1.length, fresh: fresh.map((b) => b.key), targets, v1Screens, routes, uncovered,
    guessed: bs.filter((b) => BOARD_ROUTE[b.key].how === 'G').map((b) => b.key),
    cells: inScope.length, bucket, byRoute, noBoardBySlot,
  };
}

export function report(m = measure()) {
  const L = [];
  L.push('# v2 컴프 바인딩 분모 (생성물 · `0253` 조건 ④)');
  L.push('');
  L.push(`> \`node tools/measure/0253-comp-binding.mjs\` 가 만든 **생성물**입니다. ⛔짓지 않았습니다 — 쟀습니다. 컴프 \`${m.comp.path}\` · ${m.comp.bytes.toLocaleString('en-US')} B · sha256 ${m.comp.sha256.slice(0, 16)}…`);
  L.push('');
  L.push(`보드 **${m.boards.length}** · 화면 보드 **${m.screens}** · 상태(폰) **${m.phones}** · 걸음 슬롯 **${m.stepPresent.length} / ${m.stepSlots}**(없음: ${m.stepMissing.join(' · ') || '—'}) · 리포트 슬롯 **${m.reportPresent.length} / ${m.reportSlots}**`);
  L.push('');
  L.push(`★${m.seatLine}(${m.incoming.files.join(' · ')})`);
  L.push(`⚠️${m.routeAxis.line} — 아래 표·통은 정본 파일 판만(2 단계 = \`OPEN-1\`)`);
  L.push('');
  L.push('| 보드 | 제목 | 폰 | 슬롯 | → v1 라우트 | v1 컴프 | 근거 |');
  L.push('|---|---|---|---|---|---|---|');
  for (const b of m.boards) {
    const r = BOARD_ROUTE[b.key];
    L.push(`| \`${b.key}\` | ${b.title.slice(0, 40).replace(/\|/g, '/')} | ${b.phones} | ${b.slots.length} | ${r.route ? `\`${r.route}\`` : '—'} | ${r.v1 || '—'} | ${r.how} · ${r.why} |`);
  }
  L.push('');
  L.push(`★화면 보드 ${m.screens} = v1 라우트로 가는 **${m.toV1}** + **새 화면 ${m.fresh.length}**(${m.fresh.join(' · ') || '—'})`);
  L.push(`★갈아 끼울 v1 라우트 **${m.targets.length}**(${m.targets.join(' · ')}) · v1 컴프 화면 **${m.v1Screens.length}**(${m.v1Screens.join(' · ')})`);
  L.push(`v1 라우트 갈래 **${m.routes.length}** 중 v2 보드가 없는 것 **${m.uncovered.length}**(${m.uncovered.map((c) => `\`#/${c}\``).join(' · ')})`);
  L.push(`⚠️근거 G(제목 짐작) 보드 **${m.guessed.length}** — ${m.guessed.join(' · ')}`);
  L.push('');
  L.push(`## 옛 셀 ${m.cells}(판정 X 제외)이 어디로 가나`);
  L.push('');
  L.push(`| 통 | 셀 |`);
  L.push('|---|---|');
  L.push(`| v1 라우트로 | **${m.bucket.toRoute}** — ${Object.entries(m.byRoute).map(([r, n]) => `\`${r}\` ${n}`).join(' · ')}(한 셀이 두 라우트에 서면 둘 다 센다) |`);
  L.push(`| 새 화면에만 | **${m.bucket.freshOnly}** |`);
  L.push(`| ⚠️컴프에 자리 없음 | **${m.bucket.noBoard}** — ${Object.entries(m.noBoardBySlot).sort((a, b) => b[1] - a[1]).map(([s, n]) => `\`${s}\` ${n}`).join(' · ')} |`);
  L.push(`| 슬롯 없음(걷어낼 것) | **${m.bucket.noSlot}** |`);
  return L.join('\n');
}

if (isMain(import.meta.url)) {
  const comp = arg('comp', COMP);
  const m = measure(readFileSync(join(ROOT, comp), 'utf8'));
  const say = (k, v) => console.log(`${String(k).padEnd(34)} ${v}`);
  mkdirSync(join(ROOT, '_workspace/0253'), { recursive: true });
  writeFileSync(join(ROOT, '_workspace/0253/comp-binding.md'), `${report(m)}\n`, 'utf8');
  console.log('');
  say('컴프', `${comp} · ${m.comp.bytes} B · sha256 ${m.comp.sha256.slice(0, 16)}…`);
  say('보드 · 화면 보드 · 상태(폰)', `${m.boards.length} · ${m.screens} · ${m.phones}`);
  say('걸음 슬롯 · 리포트 슬롯', `${m.stepPresent.length}/${m.stepSlots} (없음 ${m.stepMissing.join(' ') || '—'}) · ${m.reportPresent.length}/${m.reportSlots}`);
  say('걸음 슬롯 축(정본 ① = 정본 + incoming)', m.seatLine);
  say('⚠️좁힘', m.routeAxis.line);
  say('화면 보드 → v1 · 새 화면', `${m.toV1} · ${m.fresh.length} (${m.fresh.join(' ')})`);
  say('갈아 끼울 v1 라우트 · v1 화면', `${m.targets.length} (${m.targets.join(' ')}) · ${m.v1Screens.length}`);
  say('v1 라우트 갈래 · v2 보드 없음', `${m.routes.length} · ${m.uncovered.length} (${m.uncovered.map((c) => `#/${c}`).join(' ')})`);
  say('근거 G 보드', `${m.guessed.length}`);
  say(`옛 셀 ${m.cells} → 라우트 · 새 화면 · 자리 없음 · 슬롯 없음`, `${m.bucket.toRoute} · ${m.bucket.freshOnly} · ${m.bucket.noBoard} · ${m.bucket.noSlot}`);
  say('산출', '_workspace/0253/comp-binding.md');
  console.log('');
  console.log('PASS(측정)');
}
