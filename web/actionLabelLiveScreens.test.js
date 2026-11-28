/**
 * DS-2a 라이브 화면 둘(2a 홈 「방 만들기」 · 7e 「걸음 시작」) — ② 큰 글자 잠금. 22d · 22f(플래그 꺼진 면)는 web/actionLabelLarge.test.js.
 * 관측 범위(적는다): home.js · v2-couple.css 소스 텍스트를 읽는 정적 시험 — 렌더 · 줄바꿈은 안 본다(실렌더 = _workspace/0432/ds2a/ds2a.mjs).
 * ★대상 절대수 5 = 22d · 22f · 2a · 7e · 8a-r1 (D8 · 8a-r1 = RC39 ROOM-STATE 「만들기」). 대상 밖(15/600 유지) 둘은 actionLabelLarge D3 가 든다.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize } from 'node:path';

const ROOT = normalize(join(dirname(fileURLToPath(import.meta.url)), '..'));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const BASE = strip(read('public/assets/base.css'));
const V2C = strip(read('public/assets/v2-couple.css'));
const HOME = read('web/screens/home.js');
const BIG_SIZE = 'var(--action-label-on-pastel-size)';
const BIG_WEIGHT = 'var(--action-label-on-pastel-weight)';

const cascade = (css, sel) => {
  const out = new Map();
  let rules = 0;
  for (const m of css.matchAll(/([^{}@][^{}]*)\{([^{}]*)\}/g)) {
    if (!m[1].split(',').map((s) => s.trim()).includes(sel)) continue;
    rules++;
    for (const d of m[2].matchAll(/(?<![\w-])([a-z-]+)\s*:\s*([^;]+);?/g)) out.set(d[1], d[2].trim());
  }
  return { decl: out, rules };
};

test('D6 2a 「방 만들기」(home.js · 라이브) = 큰 글자 토큰 · 인라인 15/600 0', () => {
  const m = /<button[^>]*data-act="createRoom"[^>]*style="([^"]*)"/.exec(HOME);
  assert.ok(m, 'createRoom 버튼 style 을 못 찾았다');
  assert.ok(m[1].includes(`font-size:${BIG_SIZE}`), m[1]);
  assert.ok(m[1].includes(`font-weight:${BIG_WEIGHT}`), m[1]);
  assert.ok(!/font-size:15px|font-weight:600/.test(m[1]), m[1]);
  // 흰 면 보조 「enterCode」 는 대상 밖 — 그대로 14/600
  const e = /<button[^>]*data-act="enterCode"[^>]*style="([^"]*)"/.exec(HOME);
  assert.ok(e && /font-size:14px/.test(e[1]) && /font-weight:600/.test(e[1]), 'enterCode 는 건드리지 않는다');
});

test('D7 7e 「걸음 시작」(.v2-steps__face-start · 라이브) = 큰 글자 토큰', () => {
  const { decl, rules } = cascade(V2C, '.v2-steps__face-start');
  assert.ok(rules >= 1);
  assert.equal(decl.get('font-size'), BIG_SIZE);
  assert.equal(decl.get('font-weight'), BIG_WEIGHT);
});

test('D8 대상 절대수 — 큰 글자 소비처 5(22d · 22f · 2a · 7e · 8a-r1) · 대상 밖 흰 버튼 2', () => {
  const uses = [
    ...BASE.matchAll(/([^{}@][^{}]*)\{[^{}]*var\(--action-label-on-pastel-size\)[^{}]*\}/g),
    ...V2C.matchAll(/([^{}@][^{}]*)\{[^{}]*var\(--action-label-on-pastel-size\)[^{}]*\}/g),
  ].map((m) => m[1].trim());
  const inl = (HOME.match(/var\(--action-label-on-pastel-size\)/g) || []).length;
  assert.deepEqual(uses.sort(), ['.board-event__continue', '.board-replay__save', '.room-create__submit', '.v2-steps__face-start']);
  assert.equal(inl, 1);
  assert.equal(uses.length + inl, 5);
});
