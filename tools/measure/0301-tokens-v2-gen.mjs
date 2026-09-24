#!/usr/bin/env node
/**
 * 0301 ② — ★**`tokens-v2.css` 를 컴프 `7i`·`7j` 표에서 기계로 만든다**(⛔손 0 · `0301 §2-2`).
 *
 * ★**왜 v2 층이 따로인가**(`0299 §1-ⓐ`): `tokens.css` 는 v1 시대의 정본이고 v2 면의 시각 정본은 **컴프**다.
 *   ⛔`tokens.css` 에 끼워 넣으면 v1 이 흔들린다 ⇒ **`public/assets/tokens-v2.css`**(v2 면에서만 읽힘).
 *
 * ★**표는 격자다**(`<tr>` 이 아니다) — 머리 넷(`역할`·`값`·`쓰는 자리 · 요소`·`모음 · 비고`) 뒤로
 *   `grid-column:1/-1` 셀이 **구획 머리**이고 나머지는 **네 칸씩** 한 줄이다.
 *   ⛔자리로 어림하지 않는다 — **머리 글자를 확인**하고, 칸 수가 넷의 배수가 아니면 **던진다**.
 *
 * ★★**값은 갈래로 가른다 — 못 가르는 것은 짓지 않는다**:
 *   · `색` — 홑 hex 하나뿐이면 그대로 쓴다.
 *   · `길이` — `999px` 처럼 홑 길이.
 *   · `글자` — `26px · 600 · 1.4 · -0.03em` 를 **꼴로** 나눠 `-size`·`-weight`·`-line`·`-tracking` 으로.
 *   · ★`합성` — 그라데이션 · 투명도 · 여러 값(`#A → #B (160deg)` · `#A + 투명도 .35`)은
 *     CSS 한 줄로 **옮기려면 해석이 든다** ⇒ ⛔**짓지 않고 목록으로** 낸다(`0301 §7` 「새 토큰 값 짓기 0」).
 *   · `비토큰` — `500 · 600 · 700` 처럼 **쓰는 값이 아니라 설명**인 줄.
 *
 * ★**잠금**: 표에 적힌 **모든 hex 가 컴프에 실제로 있는가**(디자인이 7b~7d 를 「기억으로 확인」했다 —
 *   파일로 세운다). 없으면 목록으로 낸다(⛔조용히 넘어가지 않는다).
 *
 * ⚠️**안 보는 것**: 역할 이름이 **맞는 이름인지**(디자인 자리) · 그 토큰을 **어디에 쓸지**(⑤의 일) ·
 *   합성 값의 CSS 꼴(사람이 정한다) · `7j`(궁합·보드·리포트)는 **이 회차 밖 면**이라 만들되 쓰지 않는다.
 *
 * 실행: node tools/measure/0301-tokens-v2-gen.mjs [--write]
 *   ⛔기본은 **검사**다(`0259 §6-b`).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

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

/** 그 아트보드의 표 — `{section, role, value, where, note}[]`. */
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
  const head = cells.slice(0, 4).map(text);
  if (head[0] !== '역할' || head[1] !== '값') die(`\`${id}\` 머리가 「역할 · 값 …」이 아니다 — ${head.join(' | ')}`);
  const rows = [];
  let section = null;
  let buf = [];
  for (const c of cells.slice(4)) {
    if (isFullRow(c)) {
      if (buf.length) die(`\`${id}\` 구획 「${section}」 의 칸이 넷의 배수가 아니다 — 남은 ${buf.length}`);
      section = text(c);
      continue;
    }
    buf.push(text(c));
    if (buf.length === 4) {
      rows.push({ board: id, section, role: buf[0], value: buf[1], where: buf[2], note: buf[3] });
      buf = [];
    }
  }
  if (buf.length) die(`\`${id}\` 마지막 구획의 칸이 넷의 배수가 아니다 — 남은 ${buf.length}`);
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

export function build(src = readFileSync(COMP, 'utf8')) {
  const rows = BOARDS.flatMap((b) => tableOf(src, b.id));
  const seen = new Map();
  const out = [];
  const composite = [];
  const nonToken = [];
  for (const r of rows) {
    const c = classify(r.role, r.value);
    if (c.kind === '합성') { composite.push(r); continue; }
    if (c.kind === '비토큰') { nonToken.push(r); continue; }
    for (const [name, val] of c.props) {
      const key = `--v2-${name}`;
      /* ⛔같은 이름이 두 값을 들면 던진다 — 조용히 덮으면 표가 거짓이 된다. */
      if (seen.has(key) && seen.get(key) !== val) die(`같은 토큰이 두 값이다 — ${key}: ${seen.get(key)} ≠ ${val}`);
      if (seen.has(key)) continue;
      seen.set(key, val);
      out.push({ ...r, name: key, val, kind: c.kind });
    }
  }
  return { rows, out, composite, nonToken, audit: hexAudit(rows, src) };
}

const GENERATED = '이 파일은 `tools/measure/0301-tokens-v2-gen.mjs` 가 컴프 `7i`·`7j` 표에서 만든 **생성물**입니다'
  + ' — ⛔손으로 값을 더하거나 고치지 마세요(정본은 컴프 표입니다).';

export function css(b = build()) {
  const L = [`/**\n * LUMI v2 — Design Tokens (v2 면 전용)\n *\n * ${GENERATED}\n *`];
  L.push(' * ⛔`tokens.css`(v1) 를 안 건드립니다 — v2 면의 시각 정본은 **컴프**입니다(`0299 §1-ⓐ`).');
  L.push(` * ⚠️**합성 값 ${b.composite.length}**(그라데이션 · 투명도)은 CSS 로 옮기려면 해석이 들어 **안 지었습니다** — 아래 목록.`);
  L.push(' */', '', ':root {');
  let section = null;
  for (const t of b.out) {
    const tag = `${t.board} · ${t.section}`;
    if (tag !== section) { L.push(`  /* ── ${tag} ── */`); section = tag; }
    L.push(`  ${t.name}: ${t.val};${t.where ? `   /* ${t.where} */` : ''}`);
  }
  L.push('}', '');
  L.push('/* ★안 지은 합성 값 — 컴프 표의 글자 그대로(사람이 정할 자리) */');
  for (const r of b.composite) L.push(`/*   ${r.board} · ${r.role} = ${r.value}   (${r.where}) */`);
  if (b.nonToken.length) {
    L.push('/* ★값이 아니라 설명인 줄 */');
    for (const r of b.nonToken) L.push(`/*   ${r.board} · ${r.role} = ${r.value} */`);
  }
  return `${L.join('\n')}\n`;
}

if (isMain(import.meta.url)) {
  const b = build();
  const body = css(b);
  const say = (k, v) => console.log(`${String(k).padEnd(28)} ${v}`);
  console.log('');
  say('표 행(7i + 7j)', b.rows.length);
  say('★만든 토큰', b.out.length);
  say('  갈래', `색 ${b.out.filter((t) => t.kind === '색').length} · 길이 ${b.out.filter((t) => t.kind === '길이').length} · 글자 ${b.out.filter((t) => t.kind === '글자').length}`);
  say('⛔안 지은 합성 값', b.composite.length);
  for (const r of b.composite) console.log(`   · ${r.board} ${r.role} = ${r.value}`);
  say('값이 아닌 줄', b.nonToken.length);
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
