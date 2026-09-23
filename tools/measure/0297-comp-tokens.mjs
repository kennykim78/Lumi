#!/usr/bin/env node
/**
 * 0297 §2-1 — ★**컴프의 오늘 면 값이 토큰에 있나**(⛔없으면 **짓지 않고 목록으로**).
 *
 * ★**무엇을 훑나**: 컴프(`_comp-import/live-Lumi-v2.dc.html`)의 **오늘 면 프레임**만 —
 *   `4a`~`4d`(걸음 ② 도구 넷) · `5a`(걸음 ③ 타로) · `5e`(걸음 ④ 합류). 그 안의 **430px 폰 프레임**이
 *   제품 화면이고, 그 **바깥**(배지 · 캡션 · 설명 카드)은 **디자인 보드의 주석 층**이다.
 *
 * ⚠️★**주석 층을 섞으면 목록이 거짓이 된다** — 보드 배지(`#96835F`)나 프레임 이름표(`#8C877F`)가
 *   「토큰에 없는 컴프 값」으로 올라오면, 감독은 **제품이 안 쓰는 색**을 토큰에 더할지 고민하게 된다.
 *   ⇒ 프레임 **안쪽만** 본다. 그리고 프레임 안에도 주석이 하나 있다 — **자리표시 칩**
 *     (`{q_pend}` 을 보이는 점선 보라 칩). 그건 **글자가 올 자리**지 제품 스타일이 아니다
 *     ⇒ `ANNOTATION` 에 **사유와 함께 등재하고 센다**(⛔조용히 빼지 않는다 · 규율 「예외는 세고 적는다」).
 *
 * ★**무엇과 대나**: `public/assets/tokens.css` 의 `--*` 선언 전부(라이트·다크 둘 다).
 *   값은 **정규화**해서 댄다(대소문자 · `#fff` → `#FFFFFF` · 공백).
 *
 * ⚠️★**이 자가 못 보는 것**: 값이 **있다**와 **그 토큰이 맞는 토큰이다**는 다른 축이다
 *   (`#C9843F` 가 토큰에 있어도 그것이 「오늘 면 CTA」로 쓰라는 뜻인지는 **사람이 읽는다**).
 *   그리고 **타이포·간격의 뜻**(어느 토큰이 어느 자리인지)도 안 본다 — 값만 댄다.
 *
 * 실행: node tools/measure/0297-comp-tokens.mjs
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';
import { isMain } from '../_is-main.mjs';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '../..'));
const COMP = join(ROOT, '_comp-import/live-Lumi-v2.dc.html');
const TOKENS = join(ROOT, 'public/assets/tokens.css');

const die = (msg) => { throw new Error(`0297-comp-tokens: ${msg}`); };

/** 오늘 면 아트보드 — ⛔다른 면은 이 회차 밖이다(`0297 §2-5`). */
export const TODAY_BOARDS = Object.freeze(['4a', '4b', '4c', '4d', '5a', '5e']);

/**
 * ★**프레임 안의 주석** — 등재하고 센다(⛔조용히 빼지 않는다).
 * 자리표시 칩은 컴프가 「여기에 글자가 온다」를 보이려고 그린 것이지 제품 스타일이 아니다.
 */
export const ANNOTATION = Object.freeze([
  { value: '#7C74A8', why: '자리표시 칩 **글자색**(점선 보라) — 제품에서는 그 자리에 **팩 글자**가 온다' },
  { value: '#F1EFF7', why: '자리표시 칩 **배경** — 〃' },
  { value: '#CFC8E4', why: '자리표시 칩 **점선 테두리** — 〃(`border:1px dashed`)' },
  { value: 'ui-monospace,Menlo,monospace', why: '자리표시 칩 **고정폭 글꼴** — 슬롯 이름을 코드처럼 보이려는 주석' },
]);
/**
 * ★**`rgba(…)` 의 알맹이는 hex 다**(2026-09-23 실측 — 첫 판이 여기서 좁았다).
 *   `rgba(124,116,168,.35)` 는 **주석 칩 색 `#7C74A8` 의 투명도 변형**인데 「토큰에 없는 새 색」으로 셌다.
 *   ⇒ 색은 **알파를 벗겨** 대고, 알파가 붙은 것은 **따로 센다**(⛔같은 통에 넣으면 목록이 부푼다).
 */
export function baseHex(v) {
  const m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(String(v));
  if (!m) return /^#[0-9A-F]{6}$/.test(v) ? v : null;
  return `#${m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}
const hasAlpha = (v) => /^rgba\(/.test(String(v)) && !/,\s*1\s*\)$/.test(String(v));
const isAnnotation = (v) => {
  const up = String(v).toUpperCase();
  const base = baseHex(v);
  return ANNOTATION.some((a) => a.value.toUpperCase() === up || (base && a.value.toUpperCase() === base));
};

/**
 * ★**뜻은 같은데 값이 다른 것** — 등재하고 **따로 센다**(⛔「있다」로도 「없다」로도 뭉개지 않는다).
 * ⚠️이것을 「있다」에 넣으면 **자를 넓혀 초록으로 만드는 것**이고, 「없다」에 넣으면 목록이 부푼다.
 */
export const NEAR = Object.freeze([
  { value: '99px', token: '--radius-pill', tokenValue: '999px',
    why: '둘 다 **알약 모양**이다(반경이 높이를 넘으면 결과가 같다) — 값은 다르고 **뜻은 같다**. 감독이 정할 자리' },
]);
const nearOf = (v) => NEAR.find((n) => n.value === String(v)) || null;

/** `#fff` → `#FFFFFF` · 대문자 · 공백 정리. */
export function norm(v) {
  const s = String(v).trim().replace(/\s+/g, ' ');
  const m = /^#([0-9a-fA-F]{3})$/.exec(s);
  if (m) return `#${m[1].split('').map((c) => c + c).join('').toUpperCase()}`;
  return /^#[0-9a-fA-F]{6,8}$/.test(s) ? s.toUpperCase() : s;
}

/** 아트보드 한 덩이 — `id="<보드>"` 부터 다음 `<!-- ` 주석 또는 다음 보드 전까지. */
export function boardBlock(html, id) {
  const at = html.indexOf(`id="${id}"`);
  if (at < 0) die(`컴프에 아트보드 \`${id}\` 가 없다`);
  const rest = html.slice(at);
  const next = rest.slice(1).search(/<div id="[0-9][a-z]"/);
  return next < 0 ? rest : rest.slice(0, next + 1);
}

/**
 * ★**430px 폰 프레임만** — 그 안이 제품 화면이다.
 * ⛔여는 `div` 부터 **괄호 짝**으로 닫는 자리까지 센다(문자열을 구조로 읽는 자리라 어림하지 않는다).
 */
export function phoneFrames(block) {
  const out = [];
  const re = /<div style="([^"]*width:430px[^"]*)"/g;
  for (let m = re.exec(block); m; m = re.exec(block)) {
    /* 폰 프레임은 `min-height` 를 든다 — 설명 카드 열(`width:430px` 만)과 그걸로 가른다. */
    if (!/min-height:\s*\d/.test(m[1])) continue;
    let depth = 0;
    let i = m.index;
    const tag = /<\/?div\b/g;
    tag.lastIndex = m.index;
    for (let t = tag.exec(block); t; t = tag.exec(block)) {
      depth += block[t.index + 1] === '/' ? -1 : 1;
      if (depth === 0) { i = t.index + 6; break; }
    }
    out.push(block.slice(m.index, i));
  }
  return out;
}

/** 인라인 `style="…"` 선언 전부 — `{prop, value}`. */
export function declarations(frameHtml) {
  const out = [];
  const re = /style="([^"]*)"/g;
  for (let m = re.exec(frameHtml); m; m = re.exec(frameHtml)) {
    for (const part of m[1].split(';')) {
      const i = part.indexOf(':');
      if (i < 0) continue;
      const prop = part.slice(0, i).trim();
      const value = part.slice(i + 1).trim();
      if (prop && value) out.push({ prop, value });
    }
  }
  return out;
}

/** 값에서 **색**을 뽑는다(선언 하나에 둘 이상 있을 수 있다 — 그라데이션). */
const colorsIn = (value) => (String(value).match(/#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)/g) || []).map(norm);

/** 토큰 파일의 `--name: value` 전부(라이트·다크 둘 다). */
export function tokenValues(css = readFileSync(TOKENS, 'utf8')) {
  const map = new Map();
  const re = /(--[\w-]+)\s*:\s*([^;]+);/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    for (const c of colorsIn(m[2])) if (!map.has(c)) map.set(c, m[1]);
    const v = norm(m[2]);
    if (!map.has(v)) map.set(v, m[1]);
  }
  if (map.size === 0) die('토큰을 하나도 못 읽었다 — 잣대가 죽었다');
  return map;
}

/** 어떤 축을 대나 — ⛔목록으로 적는다(안 적으면 「안 본 것」과 「없는 것」이 같아진다). */
export const AXES = Object.freeze({
  색: (d) => colorsIn(d.value),
  반경: (d) => (/^border-radius$/.test(d.prop) ? [norm(d.value)] : []),
  글자크기: (d) => (/^font-size$/.test(d.prop) ? [norm(d.value)] : []),
});

export function measure() {
  const html = readFileSync(COMP, 'utf8');
  const tokens = tokenValues();
  const rows = [];
  let frames = 0;
  for (const id of TODAY_BOARDS) {
    for (const frame of phoneFrames(boardBlock(html, id))) {
      frames += 1;
      for (const d of declarations(frame)) {
        for (const [axis, pick] of Object.entries(AXES)) {
          for (const v of pick(d)) {
            rows.push({ board: id, axis, prop: d.prop, value: v, token: tokens.get(v) || null });
          }
        }
      }
    }
  }
  if (!frames) die('오늘 면에서 430px 폰 프레임을 하나도 못 찾았다 — 잣대가 죽었다');
  const seen = new Map();
  for (const r of rows) {
    const k = `${r.axis} ${r.value}`;
    if (!seen.has(k)) seen.set(k, { ...r, boards: new Set(), n: 0 });
    const s = seen.get(k);
    s.boards.add(r.board);
    s.n += 1;
  }
  const all = [...seen.values()].map((s) => ({ ...s, boards: [...s.boards].sort() }));
  const annotation = all.filter((s) => isAnnotation(s.value));
  const real = all.filter((s) => !isAnnotation(s.value));
  /* ★**토큰 색의 투명도 변형**은 「없는 색」이 아니다 — 따로 센다(⛔같은 통에 넣으면 목록이 부푼다). */
  const alpha = real.filter((s) => !s.token && hasAlpha(s.value) && tokens.has(baseHex(s.value)));
  const isAlpha = new Set(alpha);
  const near = real.filter((s) => !s.token && !isAlpha.has(s) && nearOf(s.value));
  const isNear = new Set(near);
  return {
    frames,
    scanned: rows.length,
    distinct: all.length,
    annotation,
    alpha: alpha.map((s) => ({ ...s, base: baseHex(s.value), token: tokens.get(baseHex(s.value)) })),
    near: near.map((s) => ({ ...s, ...nearOf(s.value) })),
    matched: real.filter((s) => s.token),
    missing: real.filter((s) => !s.token && !isAlpha.has(s) && !isNear.has(s)),
  };
}

if (isMain(import.meta.url)) {
  const m = measure();
  const say = (k, v) => console.log(`${String(k).padEnd(30)} ${v}`);
  console.log('');
  console.log('  === 컴프 오늘 면 값 ↔ 토큰 (`0297 §2-1`) ===');
  console.log('');
  say('훑은 아트보드', TODAY_BOARDS.join(' · '));
  say('430px 폰 프레임', m.frames);
  say('훑은 선언 값', m.scanned);
  say('서로 다른 값', m.distinct);
  say('  주석 층(등재·뺀다)', m.annotation.length);
  say('  토큰 색의 투명도 변형', `${m.alpha.length}  (${[...new Set(m.alpha.map((s) => s.token))].join(' · ') || '—'})`);
  say('  뜻은 같고 값이 다르다', `${m.near.length}  (${m.near.map((s) => `${s.value} ~ ${s.token} ${s.tokenValue}`).join(' · ') || '—'})`);
  say('★토큰에 있다', m.matched.length);
  say('★★토큰에 없다', m.missing.length);
  console.log('');
  /* ★★**축을 갈라야 판단이 선다**(`0297 §3` 「틀리면 ③」) — 「대부분 안 맞는다」가
     **색**에서 나는 말인지 **눈금**(반경·글자크기)에서 나는 말인지는 처방이 다르다. */
  console.log('  | 축 | 토큰에 있다 | 없다 | 맞은 비율 |');
  console.log('  |---|---|---|---|');
  for (const axis of Object.keys(AXES)) {
    const yes = m.matched.filter((s) => s.axis === axis).length;
    const no = m.missing.filter((s) => s.axis === axis).length;
    const pct = yes + no ? Math.round((yes / (yes + no)) * 100) : 0;
    console.log(`  | ${axis} | ${yes} | **${no}** | ${pct}% |`);
  }
  console.log('');
  if (m.missing.length) {
    console.log('  | 축 | 값 | 어디 | 쓰인 수 |');
    console.log('  |---|---|---|---|');
    for (const s of m.missing.sort((a, b) => b.n - a.n)) {
      console.log(`  | ${s.axis} | \`${s.value}\` | ${s.boards.join('·')} | ${s.n} |`);
    }
    console.log('');
  }
  console.log('  ── 주석 층(프레임 안이지만 제품 스타일이 아니다) ──');
  for (const a of ANNOTATION) console.log(`   · \`${a.value}\` — ${a.why}`);
  console.log('');
  console.log('  ⚠️안 본 것: 값이 **있다** ≠ 그 토큰이 **맞는 토큰이다**(사람이 읽는다) · 타이포·간격의 **뜻** ·');
  console.log('     프레임 **바깥**(보드 배지·캡션·설명 카드 = 디자인 보드 주석) · 다른 면.');
  console.log('');
  console.log(m.frames > 0 ? 'PASS(측정)' : '⛔FAIL');
}
