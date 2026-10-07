#!/usr/bin/env node
/**
 * 0301 ② — ★**`tokens-v2.css` 를 컴프 `7i`·`7j` 표에서 기계로 만든다**(⛔손 0 · `0301 §2-2`).
 *
 * ★**왜 v2 층이 따로인가**(`0299 §1-ⓐ`): `tokens.css` 는 v1 시대의 정본이고 v2 면의 시각 정본은 **컴프**다.
 *   ⛔`tokens.css` 에 끼워 넣으면 v1 이 흔들린다 ⇒ **`public/assets/tokens-v2.css`**(v2 면에서만 읽힘).
 *
 * ★**표는 격자다**(`<tr>` 이 아니다) — 머리 **다섯**(`역할`·`값`·**`CSS 값`**·`쓰는 자리 · 요소`·`모음 · 비고`)
 *   뒤로 `grid-column:1/-1` 셀이 **구획 머리**이고 나머지는 **다섯 칸씩** 한 줄이다.
 *   ⛔자리로 어림하지 않는다 — **머리 글자를 확인**하고, 칸 수가 다섯의 배수가 아니면 **던진다**.
 *
 * ★★★**2026-09-26 — 정본이 「값」에서 「CSS 값」으로 옮겨갔다**(`0303 ①` 끼움 · 디자인이 열을 더했다).
 *   앞 판은 `값` 칸(`26px · 600 · 1.4`)을 **꼴로 읽어** 토큰을 **지어냈고**, 읽을 수 없는 것은
 *   「합성」으로 미뤘다(26 자리). 이제 디자인이 **CSS 한 줄을 직접 적는다**(105 행 · 새 값 0) ⇒
 *   ★**읽지 말고 그대로 옮긴다.** 갈래 나누기(`classify`)는 **대조용으로만** 남는다
 *   (내 26 ↔ 표의 47 이 어디서 갈리는지 보려고 · ⛔어느 쪽이 맞다고 고치지 않는다).
 *
 * ★**CSS 값 칸을 뜯는 규칙** — ⛔추측 0:
 *   · 머리 `합성 ` = **디자인이 합성이라 표시한 줄**(그 표시를 그대로 센다).
 *   · 마지막 `;` 뒤의 `(…)` = **주석**이라 뗀다.
 *   · 선언이 `--이름: 값;` 이면 **그대로**(앞에 `--v2-` 를 붙인다).
 *   · 선언이 `font-size: …;` 처럼 **맨 속성**이면 **묶음**이다 —
 *     글자 넷(`font-size`·`font-weight`·`line-height`·`letter-spacing`)뿐이면 `-size`·`-weight`·`-line`·`-tracking`
 *     토큰으로 펴고, 그 밖의 속성이 섞이면 **컴포넌트**라 ⛔토큰으로 안 짓고 **목록**으로 낸다.
 *   · 선언 몸통에 **한글**이 남아 있으면(`배지일 때 font-weight: 700` · `점 background: …`) 그건
 *     **조건부**라 ⛔기계가 못 가른다 ⇒ 목록으로 내고 **수를 찍는다**.
 *
 * ★**잠금**: 표에 적힌 **모든 hex 가 컴프에 실제로 있는가**(디자인이 7b~7d 를 「기억으로 확인」했다 —
 *   파일로 세운다). 없으면 목록으로 낸다(⛔조용히 넘어가지 않는다).
 *
 * ⚠️**안 보는 것**: 역할 이름이 **맞는 이름인지**(디자인 자리) · 그 토큰을 **어디에 쓸지**(⑤의 일) ·
 *   합성 값의 CSS 꼴(사람이 정한다) · `7j`(궁합·보드·리포트)는 **이 회차 밖 면**이라 만들되 쓰지 않는다.
 *
 * ★★**2026-09-28 — 7i 가 `incoming/` 으로 이어진다**(`0309 §9-4 (b)` · 아래 `CONTINUATIONS`). 정본 7i 73 + 이어 `8c` 4 = **77**.
 *   ★그 넷은 `0309 §9-4 (c)` 에서 `--write` 로 디스크에 섰다(`--check` exit 0 · 잠금 = 시험 T5 · ⛔손으로 맞추지 않는다).
 *
 * 실행: node tools/measure/0301-tokens-v2-gen.mjs [--write]
 *   ⛔기본은 **검사**다(`0259 §6-b`).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';
import { incomingPath } from '../_comp-incoming.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const COMP = join(ROOT, '_comp-import/live-Lumi-v2.dc.html');
export const OUT = join(ROOT, 'public/assets/tokens-v2.css');
const die = (m) => { throw new Error(`0301-tokens-v2-gen: ${m}`); };

/** 표가 있는 아트보드 — `7i` 오늘 면 · `7j` 그 밖의 면. */
export const BOARDS = Object.freeze([
  { id: '7i', face: '오늘' },
  { id: '7j', face: '궁합 · 보드 · 리포트' },
]);

/** 덩이를 **괄호 짝**으로 도려낸다(⛔어림 0). */
export function cutBoard(src, id) {
  const at = src.indexOf(`<div id="${id}"`);
  if (at < 0) die(`컴프에 아트보드 \`${id}\` 가 없다`);
  let depth = 0;
  let end = at;
  const tag = /<\/?div\b/g;
  tag.lastIndex = at;
  for (let t = tag.exec(src); t; t = tag.exec(src)) {
    depth += src[t.index + 1] === '/' ? -1 : 1;
    if (depth === 0) { end = t.index + 6; break; }
  }
  if (end === at) die(`\`${id}\` 의 닫는 자리를 못 찾았다`);
  return src.slice(at, end);
}

/** 최상위 `div` 자식들 — 괄호 짝으로 가른다. */
export function children(html) {
  const open = html.indexOf('>');
  const close = html.lastIndexOf('</div>');
  const inner = html.slice(open + 1, close);
  const out = [];
  let i = 0;
  for (;;) {
    const s = inner.indexOf('<div', i);
    if (s < 0) break;
    let depth = 0;
    let e = -1;
    const tag = /<\/?div\b/g;
    tag.lastIndex = s;
    for (let t = tag.exec(inner); t; t = tag.exec(inner)) {
      depth += inner[t.index + 1] === '/' ? -1 : 1;
      if (depth === 0) { e = t.index + 6; break; }
    }
    if (e < 0) die('닫히지 않은 `div` 가 있다');
    out.push(inner.slice(s, e));
    i = e;
  }
  return out;
}

const text = (h) => String(h).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const isFullRow = (cell) => /grid-column:1\/-1/.test(cell.slice(0, 260));

/** 표의 칸 수 — 머리가 다섯이다(2026-09-26 · `CSS 값` 열이 붙었다). */
export const COLS = 5;

/** 그 아트보드의 표 — `{section, role, value, css, where, note}[]`. */
export function tableOf(src, id) {
  const block = cutBoard(src, id);
  /* 격자 = `grid-column:1/-1` 셀을 가진 컨테이너. ⛔하나가 아니면 던진다(어느 것인지 몰라진다). */
  const grids = [];
  const stack = [block];
  while (stack.length) {
    const h = stack.pop();
    let kids = [];
    try { kids = children(h); } catch { kids = []; }
    if (kids.length >= 8 && kids.some(isFullRow)) grids.push(kids);
    for (const k of kids) if (k.length > 400) stack.push(k);
  }
  if (grids.length !== 1) die(`\`${id}\` 에서 표 격자를 하나로 못 찾았다 — ${grids.length}`);
  const cells = grids[0];
  /* ⛔머리를 **확인**한다(자리로 믿지 않는다). */
  const head = cells.slice(0, COLS).map(text);
  if (head[0] !== '역할' || head[1] !== '값' || head[2] !== 'CSS 값') {
    die(`\`${id}\` 머리가 「역할 · 값 · CSS 값 …」이 아니다 — ${head.join(' | ')}`);
  }
  const rows = [];
  let section = null;
  let buf = [];
  for (const c of cells.slice(COLS)) {
    if (isFullRow(c)) {
      if (buf.length) die(`\`${id}\` 구획 「${section}」 의 칸이 ${COLS} 의 배수가 아니다 — 남은 ${buf.length}`);
      section = text(c);
      continue;
    }
    buf.push(text(c));
    if (buf.length === COLS) {
      rows.push({ board: id, section, role: buf[0], value: buf[1], css: buf[2], where: buf[3], note: buf[4] });
      buf = [];
    }
  }
  if (buf.length) die(`\`${id}\` 마지막 구획의 칸이 ${COLS} 의 배수가 아니다 — 남은 ${buf.length}`);
  if (!rows.length) die(`\`${id}\` 에서 행을 하나도 못 읽었다`);
  return rows;
}

const HEX = /#[0-9A-Fa-f]{6}\b/g;
const norm = (h) => String(h).toUpperCase();

/**
 * ★값의 갈래 — ⛔못 가르는 것은 **짓지 않는다**.
 * @returns {{kind:'색'|'길이'|'글자'|'합성'|'비토큰', props?: Array<[string,string]>}}
 */
export function classify(role, value) {
  const v = String(value).trim();
  const hexes = v.match(HEX) || [];
  /* 홑 색 — hex 하나뿐이고 그 밖에 글자가 없다. */
  if (hexes.length === 1 && v.replace(HEX, '').trim() === '') return { kind: '색', props: [[role, norm(hexes[0])]] };
  /* 홑 길이 — `999px` · `26px`. */
  if (/^\d+(\.\d+)?px$/.test(v)) return { kind: '길이', props: [[role, v]] };
  /* 글자 — 가운뎃점으로 나눈 조각을 **꼴로** 가른다. */
  const parts = v.split('·').map((s) => s.trim()).filter(Boolean);
  if (parts.length && parts.every((p) => /^\d+(\.\d+)?px$|^[1-9]00$|^\d+(\.\d+)?$|^-?\d*\.?\d+em$/.test(p))) {
    const props = [];
    for (const p of parts) {
      if (/px$/.test(p)) props.push([`${role}-size`, p]);
      else if (/^[1-9]00$/.test(p)) props.push([`${role}-weight`, p]);
      else if (/em$/.test(p)) props.push([`${role}-tracking`, p]);
      else props.push([`${role}-line`, p]);
    }
    /* `500 · 600 · 700`(세 단계만 씀)처럼 **같은 갈래가 여럿**이면 값이 아니라 설명이다. */
    const names = props.map(([n]) => n);
    if (new Set(names).size !== names.length) return { kind: '비토큰' };
    return { kind: '글자', props };
  }
  return { kind: '합성' };
}

/** 글자 묶음에서 토큰 이름으로 펼 수 있는 속성 — ⛔이 넷 밖이 섞이면 **컴포넌트**다. */
export const TEXT_PROPS = Object.freeze({
  'font-size': 'size', 'font-weight': 'weight', 'line-height': 'line', 'letter-spacing': 'tracking',
});

const HANGUL = /[가-힣]/;

/**
 * ★**`CSS 값` 칸을 뜯는다** — ⛔추측 0 · 모르면 갈래를 **모른다고** 돌려준다.
 * @returns {{composite:boolean, kind:'선언'|'묶음'|'컴포넌트'|'조건부'|'없음', decls:Array<[string,string]>, note:string}}
 */
export function parseCss(cell) {
  const raw = String(cell).trim();
  const composite = /^합성(\s|$)/.test(raw);
  let body = raw.replace(/^합성\s*/, '').trim();
  /* 마지막 `;` 뒤의 `(…)` = 주석. 선언이 하나도 없으면 칸 전체가 주석일 수 있다. */
  let note = '';
  const tail = body.match(/\(([^()]*)\)\s*$/);
  if (tail && (body.lastIndexOf(';') < body.lastIndexOf('(') || !body.includes(';'))) {
    note = tail[1];
    body = body.slice(0, tail.index).trim();
  }
  if (!body) return { composite, kind: '없음', decls: [], note };
  /* ★★**한글이 섞인 줄은 「앞은 무조건 · 뒤는 조건부」로 가른다**(2026-09-26 실측).
     ⚠️앞 판은 통째로 「조건부」로 미뤘는데, 그러면 `text-final` 의 **무조건 두 줄**
     (`font-size: 15px; line-height: 1.7;`)까지 사라져 **이미 쓰이는 토큰 둘이 없어졌다**.
     ⇒ 첫 한글 **앞**까지를 선언으로 읽고, 한글부터 끝까지는 **꼬리로 적어** 목록에 남긴다.
     ⛔꼬리를 해석하지 않는다(사람이 읽는다) · ⛔꼬리가 있다는 사실을 숨기지 않는다. */
  let tailNote = '';
  const hangulAt = body.search(HANGUL);
  if (hangulAt >= 0) {
    const cut = body.lastIndexOf(';', hangulAt);
    tailNote = body.slice(cut + 1).trim();
    body = cut < 0 ? '' : body.slice(0, cut + 1);
    if (!body) return { composite, kind: '조건부', decls: [], note, tailNote };
  }
  const decls = [...body.matchAll(/(--[A-Za-z0-9-]+|[a-z-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]);
  if (!decls.length) die(`\`CSS 값\` 칸에서 선언을 하나도 못 읽었다 — 「${raw.slice(0, 60)}」`);
  /* 뜯고 남은 글자가 있으면 **조용히 반만 읽은 것**이다 ⇒ 던진다(폴백 0). */
  const eaten = decls.reduce((n, [k, v]) => n + k.length + v.length, 0);
  if (eaten < body.replace(/[\s:;]/g, '').length - 2) die(`\`CSS 값\` 칸을 반만 읽었다 — 「${raw.slice(0, 60)}」`);
  if (decls.every(([k]) => k.startsWith('--'))) return { composite, kind: '선언', decls, note, tailNote };
  if (decls.some(([k]) => k.startsWith('--'))) die(`한 칸에 커스텀 속성과 맨 속성이 섞였다 — 「${raw.slice(0, 60)}」`);
  const kind = decls.every(([k]) => k in TEXT_PROPS) ? '묶음' : '컴포넌트';
  return { composite, kind, decls, note, tailNote };
}

/** 표의 hex 가 컴프에 **실제로 있는가**(디자인의 「기억으로 확인」을 파일로 세운다). */
export function hexAudit(rows, src) {
  const inComp = new Set((src.match(HEX) || []).map(norm));
  const missing = [];
  let checked = 0;
  for (const r of rows) {
    for (const h of (r.value.match(HEX) || []).map(norm)) {
      checked += 1;
      if (!inComp.has(h)) missing.push({ role: r.role, hex: h, board: r.board });
    }
  }
  return { checked, missing };
}

/**
 * ★★**이어 판** — 정본 표가 `incoming/` 으로 이어진다(2026-09-28 · `0309 §9-1` 기준 4 · `§9-4 (b)`).
 *   designer 는 정본을 못 다시 써서(256 KiB) 7i 의 새 행 넷을 **`8c`**(`incoming/RC16-D-today-steps.dc.html`)로 그렸다.
 *   ⇒ `8c` 는 **새 표가 아니라 7i 의 이어**다: 행의 `board` 는 `7i` · 출처는 `from` 에 남긴다.
 * ⛔**모르면 던진다** — 이어 판 파일이 없거나 · 격자를 못 찾거나(r2 판 = 구획 셀 0 · 감독 실측) ·
 *   **7i 에 없는 구획**이 오면(구획은 「7i 에 이미 있는 이름」이어야 한다 · `0309 §9-3` 3) 조용히 끝에 붙이지 않는다.
 */
export const CONTINUATIONS = Object.freeze([
  Object.freeze({ board: '7i', from: '8c', file: 'RC16-D-today-steps.dc.html' }),
  /* ★7j 이어 `10d`(2026-09-28 · `0313 §11-4`·`§12-3 3` · RC18-F-copy) — 새 이름 넷(band-soft · space-board-result ·
   *   space-board-result-solo · size-dot) · 7f → space-cta 모음(7i 것과 같은 값이라 새 줄 0). 잠금 = 시험 T6·T7. */
  Object.freeze({ board: '7j', from: '10d', file: 'RC18-F-copy.dc.html' }),
  /* ★★교정 `RC19G-copy`(2026-09-29 · `0315 §11-2 ③`·`§11-3 2` · RC19-G-copy) — 10d band-soft 「쓰는 자리 · 요소」 칸 교정.
   *   ⛔이어 붙이기가 **아니다**(`mode:'replace'`): 이어로 넣으면 같은 역할 행이 **둘**이 되고 `build` 의 `seen` 이 먼저 온
   *   옛 행만 남겨 옛 주석이 산다(예외 0 · 초록). 교정은 **글자 칸(쓰는 자리 · 비고)만** 갈아 끼운다 — 값·이름·CSS 값이
   *   옛 행과 바이트 다르면 던진다(새 값은 새 이어 판의 일). 잠금 = 시험 T8·T9. */
  Object.freeze({ board: '7j', from: 'RC19G-copy', file: 'RC19-G-copy.dc.html', mode: 'replace' }),
  /* ★★덮어쓰기 `13f`(2026-10-02 · `0332 §9-1 D6` · RC21-I) — 7j 표 꼴로 `text-input` 15 → 16(iOS 확대 사유) 을 제안하고
   *   날짜 두 행(text-input-date 30 · text-input-date-s 18)을 「그대로」 **다시 적었다**.
   *   ⛔이어 붙이기면 같은 이름 행이 둘 → `build` 의 `seen` 이 옛 행(15)만 남긴다(예외 0 · 초록) ⇒ `mode:'overwrite'`.
   *   ⛔교정(`replace`)도 아니다 — 값이 바뀐다. `changes` = 값을 바꾸는 행(지시 D6 · 이 밖의 행은 값·CSS 값·쓰는 자리가
   *   정본과 **바이트 같아야** 한다 = no-op · 다르면 던짐). 새 이름은 받지 않는다(13f 비고 「새 이름 0」 · 지시에 허용 없음).
   *   잠금 = 시험 T10~T15. */
  Object.freeze({ board: '7j', from: '13f', file: 'RC21-I-couple.dc.html', mode: 'overwrite', changes: Object.freeze(['text-input']) }),
  /* ★이어 `14a`·`14b`(2026-10-02 · `0334 §10-3` 4 · RC22-J r2 수락) — 7i 「간격」 구획에 새 행 둘:
   *   space-card-s(18px 20px · 라벨 카드 안쪽) · space-card-pair(16px 15px · 두 사람 나란한 카드 안쪽). 값 바꾼 행 0. */
  Object.freeze({ board: '7i', from: '14a', file: 'RC22-J-tokens.dc.html' }),
  Object.freeze({ board: '7i', from: '14b', file: 'RC22-J-tokens.dc.html' }),
  /* ★교정 `14c`(RC22-J) — 7i `text-body-s` 「쓰는 자리 · 요소」 칸에 용도 더함(입력 칸 라벨 · 궁합 걸음 이름 칸 라벨).
   *   값·CSS 값은 옛 행과 바이트 같다(교정은 글자 칸만 · `mode:'replace'`). */
  Object.freeze({ board: '7i', from: '14c', file: 'RC22-J-tokens.dc.html', mode: 'replace' }),
  /* ★이어 `14e`(RC22-J) — 7j 「세 면 공통 · 새 역할」 구획에 새 행 둘(14b·14c 결정을 옮겨 적음):
   *   control-h-min(44px · 누르는 자리 최소 높이) · text-input-choice(15px/400 · 입력 칸 옆 고르기 버튼). 값 바꾼 행 0. */
  Object.freeze({ board: '7j', from: '14e', file: 'RC22-J-tokens.dc.html' }),
  /* ★이어 `15c`(2026-10-07 · 0336 §9 · RC23-K r1 수락) — 7i 에 새 행 셋: 「반경」 radius-two-card 18px · 「간격」 space-two-card 10px ·
   *   「글자 크기 · 굵기 · 행간」 text-two-card-arrow 20px/600(카드 두 장 틀 · 사이 화살표). 값 바꾼 행 0 · 교정 0 · 판 고유값 0.
   *   radius-bar 18 · text-question-s 20 과 값만 같고 행은 따로다(T20). 15a·15e 는 v1 대상 · 15b·15d·15f 는 표가 아니다 — 등재 0. */
  Object.freeze({ board: '7i', from: '15c', file: 'RC23-K-values.dc.html' }),
  /* ★재임포트 대조 예외(`0334 §10-3` 4) — `14d` 는 표가 아니라 주석뿐(「7g 이름 칸 15 = 13f 16 이 대신한다」) ⇒
   *   이 생성기의 `CONTINUATIONS` 에는 **등재 0**. `_comp-incoming.mjs` `INCOMING_KNOWN` 쪽은 판 5개(14a~14e)를
   *   전부 들고 있다(파일 안 판 전수 대조용) — 둘의 등재 범위가 다른 것은 의도다(표 소비 축 ≠ 판 전수 축). */
  /* ★재임포트 대조 예외 둘(`0336 §9-4` R1 · RC23-K — 판 여섯 중 표로 읽는 것은 15c 하나뿐 · 등재 범위가 판 전수와 다르다):
   *   ① 「10b·10c 연/월 · 7b·4c 검색 글자 = 15a 16 이 대신」 — 이 판 자리 6(연/월 15→16 · 검색 14→16)은 v1 화면 글자 크기라
   *      v1 정본 판 자체는 고치지 않고 15a(type.input 16/24/400)가 대신한다(재임포트가 옛 15·14 를 되돌리지 않게 · R2 가 코드로 덮는다).
   *   ② 「10b 일 격자 기하 = 15e 가 대신」 — 10b 판의 7열 일 격자(셀 44×44 · 사이 6)는 폭 340 틀 안 258 에 안 들어가 넘친다 →
   *      15e(열 폭 = 안 폭 ÷ 7 · 가로 사이 0 · 행 48 · 세로 사이 6)가 기하를 대신한다. 15b·15d·15f 는 표가 아니라 등재 0. */
]);

/** 이어 판의 뜻 — 없으면 이어 붙이기. ⛔목록 밖이면 던진다(모르는 뜻을 이어 붙이기로 떨구지 않는다). */
export const CONTINUATION_MODES = Object.freeze(['append', 'replace', 'overwrite']);

/**
 * ★덮어쓰기 행의 **값 칸 ↔ CSS 값 칸** 이 같은 것을 말하는가 — ⛔하나라도 어긋나면 던진다(어느 쪽이 맞는지 기계는 모른다).
 *   값 칸은 `classify` 의 「글자」 꼴(`16px · 400`)이어야 하고 CSS 값 칸은 글자 묶음(`font-size` … 넷)이어야 한다 —
 *   그 밖의 꼴은 이 덮어쓰기가 **모르는** 입력이라 던진다(13f 세 행이 전부 글자 묶음이다 · 넓힐 때는 이 자리를 먼저 넓혀라).
 */
function checkOverwriteRow(from, r) {
  const v = classify(r.role, r.value);
  if (v.kind !== '글자') die(`덮어쓰기 판 \`${from}\` 의 「${r.role}」 값 칸 「${r.value}」 을 글자 꼴로 못 읽었다(${v.kind})`);
  const c = parseCss(r.css);
  if (c.kind !== '묶음' || c.tailNote) die(`덮어쓰기 판 \`${from}\` 의 「${r.role}」 CSS 값 칸이 글자 묶음이 아니다(${c.kind}) — 「${r.css}」`);
  const fromValue = v.props.map(([n, x]) => `${n}=${x}`).sort().join(' ');
  const fromCss = c.decls.map(([k, x]) => `${r.role}-${TEXT_PROPS[k]}=${x}`).sort().join(' ');
  if (fromValue !== fromCss) die(`덮어쓰기 판 \`${from}\` 의 「${r.role}」 값 칸과 CSS 값 칸이 다르다 — 「${fromValue}」 ≠ 「${fromCss}」`);
}

const readIncoming = (file) => (existsSync(incomingPath(file)) ? readFileSync(incomingPath(file), 'utf8') : null);

/**
 * 표 전부 — 정본 판 + 이어 판. 이어 행은 **자기 구획의 마지막 행 뒤**에 끼운다(구획 머리가 두 번 서지 않게).
 * ★`mode:'replace'`(교정) — 판의 행마다 대상 표에서 **같은 역할 행이 정확히 1** 이어야 하고(0 · 2 이상 던짐) ·
 *   구획·값·이름·CSS 값이 옛 행과 **바이트 같아야** 한다(아니면 던짐). 갈아 끼우는 것은 글자 칸(`where` · `note`)뿐 ·
 *   `from` 은 옛 것을 두고 `corrected` 에 교정 판 id 를 남긴다(언제 무엇이 바뀌었나가 행에 남는다).
 * @param {(file:string)=>string|null} read 이어 판 원문(시험이 뮤테이션 사본을 넣는다)
 * @param {ReadonlyArray<object>} conts 이어 등재(시험이 뮤테이션 사본을 넣는다)
 */
export function withContinuations(src, read = readIncoming, conts = CONTINUATIONS, stats = []) {
  const out = [];
  for (const b of BOARDS) {
    const rows = tableOf(src, b.id);
    const canonCount = rows.length;
    for (const c of conts.filter((x) => x.board === b.id)) {
      const inc = read(c.file);
      if (inc == null) die(`이어 판 \`${c.from}\` 의 파일이 없다 — \`_comp-import/incoming/${c.file}\`(가져오기: \`comp-reimport --incoming\`)`);
      const mode = c.mode || 'append';
      if (!CONTINUATION_MODES.includes(mode)) die(`이어 판 \`${c.from}\` 의 뜻 「${mode}」 는 목록 밖(${CONTINUATION_MODES.join('/')})`);
      if (mode === 'overwrite') {
        /* ★덮어쓰기 — ⛔모르면 던진다: 판 안 같은 이름 둘 · 대상에 없는 이름(새 이름 받지 않음) · 대상에 같은 이름 둘 이상 ·
           값 칸 ↔ CSS 값 칸 어긋남 · `changes` 행이 안 바뀜 · `changes` 밖 행이 한 바이트라도 바뀜 · `changes` 이름이 판에 없음.
           자리·구획은 정본 행 것을 지킨다(판의 구획 이름은 판 안 묶음 이름이라 **읽지 않는다** — `sectionsIgnored` 로 센다). */
        const changes = c.changes || [];
        const table = tableOf(inc, c.from);
        const names = new Map();
        for (const r of table) names.set(r.role, (names.get(r.role) || 0) + 1);
        for (const [n, k] of names) if (k > 1) die(`덮어쓰기 판 \`${c.from}\` 안에 같은 이름 행이 ${k} — 「${n}」`);
        for (const n of changes) if (!names.has(n)) die(`덮어쓰기 등재 \`${c.from}\` changes 의 「${n}」 이 판에 없다`);
        const st = { board: b.id, from: c.from, file: c.file, canon: canonCount, read: table.length,
          overwritten: [], noop: [], added: 0, sectionsIgnored: [...new Set(table.map((r) => r.section))] };
        for (const r of table) {
          const hits = [];
          rows.forEach((x, i) => { if (x.role === r.role) hits.push(i); });
          if (hits.length === 0) die(`덮어쓰기 판 \`${c.from}\` 의 「${r.role}」 — ${b.id} 에 없는 이름이다(새 이름은 받지 않는다 · 정본/이어 판의 일)`);
          if (hits.length > 1) die(`덮어쓰기 판 \`${c.from}\` 의 「${r.role}」 — ${b.id} 에 같은 이름 행이 ${hits.length}`);
          checkOverwriteRow(c.from, r);
          const o = rows[hits[0]];
          if (changes.includes(r.role)) {
            if (o.value === r.value && o.css === r.css) die(`덮어쓰기 판 \`${c.from}\` 의 「${r.role}」 — 바꾼다고 등재했는데 값이 정본과 같다`);
            rows[hits[0]] = { ...o, value: r.value, css: r.css, where: r.where, note: r.note, overwritten: c.from,
              was: Object.freeze({ value: o.value, css: o.css, where: o.where }) };
            st.overwritten.push(r.role);
            continue;
          }
          for (const [k, label] of [['value', '값'], ['css', 'CSS 값'], ['where', '쓰는 자리']]) {
            if (o[k] !== r[k]) die(`덮어쓰기 판 \`${c.from}\` 의 「${r.role}」 은 「그대로」 행인데 ${label} 이 정본과 다르다 — 「${o[k]}」 ≠ 「${r[k]}」(바꾸려면 changes 에 등재)`);
          }
          st.noop.push(r.role);
        }
        stats.push(st);
        continue;
      }
      if (mode === 'replace') {
        for (const r of tableOf(inc, c.from)) {
          const hits = [];
          rows.forEach((x, i) => { if (x.role === r.role) hits.push(i); });
          if (hits.length !== 1) die(`교정 판 \`${c.from}\` 의 역할 「${r.role}」 — ${b.id} 에 같은 역할 행이 ${hits.length} 이다(정확히 1 이어야 한다)`);
          const o = rows[hits[0]];
          for (const [k, label] of [['section', '구획'], ['role', '이름'], ['value', '값'], ['css', 'CSS 값']]) {
            if (o[k] !== r[k]) die(`교정 판 \`${c.from}\` 의 「${r.role}」 ${label} 이 옛 행과 다르다 — 「${o[k]}」 ≠ 「${r[k]}」(교정은 글자 칸만 · 새 값은 새 이어 판의 일)`);
          }
          rows[hits[0]] = { ...o, where: r.where, note: r.note, corrected: c.from };
        }
        continue;
      }
      const secs = new Set(rows.map((r) => r.section));
      for (const r of tableOf(inc, c.from)) {
        if (!secs.has(r.section)) die(`이어 판 \`${c.from}\` 의 구획 「${r.section}」 은 ${b.id} 에 없는 구획이다 — 새 구획은 정본에서만 선다`);
        let at = -1;
        rows.forEach((x, i) => { if (x.section === r.section) at = i; });
        rows.splice(at + 1, 0, { ...r, board: b.id, from: c.from });
      }
    }
    out.push(...rows);
  }
  return out;
}

export function build(src = readFileSync(COMP, 'utf8'), read = readIncoming, conts = CONTINUATIONS) {
  const overwrites = [];
  const rows = withContinuations(src, read, conts, overwrites);
  const seen = new Map();
  const out = [];
  const component = [];
  const conditional = [];
  const empty = [];
  for (const r of rows) {
    const c = parseCss(r.css);
    r.parsed = c;
    /* ★꼬리(조건부)가 있으면 **토큰을 펴면서도 목록에 올린다** — 둘은 배타가 아니다. */
    if (c.tailNote) conditional.push(r);
    if (c.kind === '없음') { empty.push(r); continue; }
    if (c.kind === '조건부') { continue; }
    if (c.kind === '컴포넌트') { component.push(r); continue; }
    const props = c.kind === '선언'
      ? c.decls.map(([k, v]) => [`--v2-${k.slice(2)}`, v])
      : c.decls.map(([k, v]) => [`--v2-${r.role}-${TEXT_PROPS[k]}`, v]);
    for (const [key, val] of props) {
      /* ⛔같은 이름이 두 값을 들면 던진다 — 조용히 덮으면 표가 거짓이 된다. */
      if (seen.has(key) && seen.get(key) !== val) die(`같은 토큰이 두 값이다 — ${key}: ${seen.get(key)} ≠ ${val}`);
      if (seen.has(key)) continue;
      seen.set(key, val);
      out.push({ ...r, name: key, val, kind: c.kind });
    }
  }
  /* ★**대조** — 내 갈래 나누기가 「합성」이라 한 줄 ↔ 표가 「합성」이라 표시한 줄.
     ⛔어느 쪽이 맞다고 고치지 않는다(`0303 ①` 끼움) — **다른 자리만** 낸다. */
  const mine = rows.filter((r) => classify(r.role, r.value).kind === '합성');
  const theirs = rows.filter((r) => r.parsed.composite);
  const key = (r) => `${r.board} ${r.role}`;
  const mineSet = new Set(mine.map(key));
  const theirsSet = new Set(theirs.map(key));
  const diff = {
    mine: mine.length,
    theirs: theirs.length,
    onlyTheirs: theirs.filter((r) => !mineSet.has(key(r))),
    onlyMine: mine.filter((r) => !theirsSet.has(key(r))),
  };
  /* ★hex 대조는 **정본 + 이어 판**에서 — 이어 행의 값은 이어 판에 적혀 있다. */
  const incText = conts.map((c) => read(c.file) || '').join('\n');
  return { rows, out, component, conditional, empty, diff, overwrites, audit: hexAudit(rows, src + '\n' + incText) };
}

const GENERATED = '이 파일은 `tools/measure/0301-tokens-v2-gen.mjs` 가 컴프 `7i`·`7j` 표에서 만든 **생성물**입니다'
  + ' — ⛔손으로 값을 더하거나 고치지 마세요(정본은 컴프 표입니다).';

export function css(b = build()) {
  const L = [`/**\n * LUMI v2 — Design Tokens (v2 면 전용)\n *\n * ${GENERATED}\n *`];
  L.push(' * ⛔`tokens.css`(v1) 를 안 건드립니다 — v2 면의 시각 정본은 **컴프**입니다(`0299 §1-ⓐ`).');
  L.push(` * ★값은 표의 **\`CSS 값\`** 열에서 **그대로** 옵니다(2026-09-26 · \`0303 ①\`) —`
    + ` 합성 ${b.diff.theirs} 자리도 **디자인이 적은 CSS** 입니다(⛔코드가 지은 값 0).`);
  L.push(` * ⚠️토큰으로 안 편 줄: 컴포넌트 ${b.component.length} · 조건부 ${b.conditional.length}`
    + ` · 선언 없음 ${b.empty.length} — 아래 목록(⛔짓지 않습니다).`);
  L.push(' */', '', ':root {');
  let section = null;
  for (const t of b.out) {
    const tag = `${t.board} · ${t.section}`;
    if (tag !== section) { L.push(`  /* ── ${tag} ── */`); section = tag; }
    L.push(`  ${t.name}: ${t.val};${t.where ? `   /* ${t.where} */` : ''}`);
  }
  L.push('}', '');
  if (b.component.length) {
    L.push('/* ★**컴포넌트 묶음** — 값이 아니라 **한 요소의 선언 묶음**입니다.');
    L.push(' *   ⛔토큰 이름을 지어 붙이지 않습니다(읽는 쪽이 0 인 이름을 만들지 않는다) —');
    L.push(' *   그 화면을 세우는 회차가 **클래스로** 옮깁니다. 글자는 표 그대로입니다. */');
    for (const r of b.component) L.push(`/*   ${r.board} · ${r.role} — ${r.css} */`);
  }
  if (b.conditional.length) {
    L.push('/* ★**조건부** — 선언 안에 「…일 때」가 섞여 기계가 못 가릅니다(사람이 읽습니다) */');
    for (const r of b.conditional) L.push(`/*   ${r.board} · ${r.role} — ${r.css} */`);
  }
  if (b.empty.length) {
    L.push('/* ★선언이 없는 줄(다른 자리에서 이미 만든 토큰) */');
    for (const r of b.empty) L.push(`/*   ${r.board} · ${r.role} — ${r.css} */`);
  }
  return `${L.join('\n')}\n`;
}

if (isMain(import.meta.url)) {
  const b = build();
  const body = css(b);
  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  console.log('');
  say('표 행(7i + 7j)', b.rows.length);
  /* ★이어 판 절대수 — 정본 몫과 이어 몫을 **갈라** 찍는다(합만 찍으면 어디서 늘었는지 안 보인다). */
  for (const c of CONTINUATIONS.filter((x) => (x.mode || 'append') === 'append')) {
    const all = b.rows.filter((r) => r.board === c.board);
    const cont = all.filter((r) => r.from === c.from).length;
    say(`  ${c.board} = 정본 + 이어 ${c.from}`, `${all.length - cont} + ${cont} = ${all.length}  (\`incoming/${c.file}\`)`);
  }
  /* ★교정 절대수 — 이어 수와 **따로**(교정은 행을 늘리지 않는다 · 합에 섞으면 안 보인다). */
  for (const c of CONTINUATIONS.filter((x) => x.mode === 'replace')) {
    const fixed = b.rows.filter((r) => r.corrected === c.from);
    say(`  ${c.board} 교정 ${c.from}`, `${fixed.length} 행 · 글자 칸만(${fixed.map((r) => r.role).join(' · ')})  (\`incoming/${c.file}\`)`);
  }
  say('★교정 합', `${b.rows.filter((r) => r.corrected).length} 행 (이어 합 ${b.rows.filter((r) => r.from).length} 과 따로)`);
  /* ★덮어쓰기 절대수 — 정본 행 · 판에서 읽은 행 · 덮음 · 같음(no-op) · 새 이름(받지 않음 = 0)을 **갈라** 찍는다. */
  for (const o of b.overwrites) {
    say(`  ${o.board} 덮어쓰기 ${o.from}`, `정본 ${o.canon} 행 · 판에서 읽음 ${o.read} · 덮음 ${o.overwritten.length} · 같음(no-op) ${o.noop.length} · 새 이름 ${o.added}  (\`incoming/${o.file}\`)`);
    for (const r of b.rows.filter((x) => x.overwritten === o.from)) console.log(`   · 덮음 ${r.role} — 「${r.was.value}」 → 「${r.value}」`);
    if (o.noop.length) console.log(`   · 같음 ${o.noop.join(' · ')}`);
    console.log(`   · 안 읽은 칸: 판의 구획 이름 ${o.sectionsIgnored.length}(${o.sectionsIgnored.join(' · ')}) — 자리·구획은 정본 행 것 · 비고 칸(생성물에 안 나감)`);
  }
  say('★만든 토큰', b.out.length);
  say('  갈래', `선언 그대로 ${b.out.filter((t) => t.kind === '선언').length} · 글자 묶음 편 것 ${b.out.filter((t) => t.kind === '묶음').length}`);
  say('⛔토큰으로 안 편 줄', `컴포넌트 ${b.component.length} · 조건부 ${b.conditional.length} · 선언 없음 ${b.empty.length}`);
  for (const r of [...b.component, ...b.conditional, ...b.empty]) console.log(`   · ${r.board} ${r.role} — ${r.css.slice(0, 96)}`);
  console.log('');
  /* ★**대조 — 목록만**(`0303 ①` 끼움: ⛔어느 쪽이 맞다고 고치지 말 것). */
  say('★합성 대조', `내 갈래 ${b.diff.mine} ↔ 표 표시 ${b.diff.theirs} · 차이 ${b.diff.onlyTheirs.length + b.diff.onlyMine.length}`);
  console.log(`   표만 합성이라 한 줄 ${b.diff.onlyTheirs.length}:`);
  for (const r of b.diff.onlyTheirs) console.log(`     · ${r.board} ${r.role} — 값 「${r.value}」`);
  console.log(`   나만 합성이라 본 줄 ${b.diff.onlyMine.length}:`);
  for (const r of b.diff.onlyMine) console.log(`     · ${r.board} ${r.role} — 값 「${r.value}」`);
  console.log('');
  say('★표의 hex ↔ 컴프', `훑은 ${b.audit.checked} · **없는 것 ${b.audit.missing.length}**`);
  for (const m of b.audit.missing) console.log(`   ⛔ ${m.board} ${m.role} ${m.hex} — 표에 있는데 컴프에 없다`);
  console.log('');
  if (process.argv.includes('--write')) {
    writeFileSync(OUT, body, 'utf8');
    say('산출', OUT.replace(ROOT, '').replace(/\\/g, '/'));
  } else {
    const same = existsSync(OUT) && readFileSync(OUT, 'utf8') === body;
    say('--check', same ? '디스크와 같다' : '⛔디스크와 다르다(`--write` 로 다시 만들어라)');
    process.exit(same && b.audit.missing.length === 0 ? 0 : 1);
  }
  console.log('');
  console.log('⚠️ 안 본 것: 역할 이름이 **맞는 이름인지**(디자인 자리) · 그 토큰을 **어디에 쓸지**(⑤) · 합성 값의 CSS 꼴.');
}
