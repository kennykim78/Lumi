/** RC39 회복 경계 잠금: 생성된 실제 스크립트를 VM에서 실행(실제 칠은 브라우저 짝이 검증). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { generate } from '../tools/boot-guard-gen.mjs';

function guard() {
  const timers = new Map(), errors = new Set();
  let next = 0;
  const element = tag => ({ tagName: tag.toUpperCase(), children: [], setAttribute(k, v) { this[k] = v; }, appendChild(n) { this.children.push(n); }, addEventListener() {} });
  const box = element('div'); box.parentNode = { removeChild() {} };
  const document = { documentElement: element('html'), createElement: element, getElementById: () => box, addEventListener() {}, removeEventListener() {} };
  const window = { localStorage: { getItem: () => 'ko' }, navigator: { language: 'ko' }, performance: { now: () => 0 },
    setTimeout(fn, ms) { const id = ++next; timers.set(id, { fn, ms }); return id; }, clearTimeout(id) { timers.delete(id); },
    addEventListener(type, fn) { if (type === 'error') errors.add(fn); }, removeEventListener(type, fn) { errors.delete(fn); } };
  const scripts = [...generate().head.matchAll(/<script id="boot-guard-script">([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  runInNewContext(scripts[0][1], { window, document });
  return { window, document, box, errors, timers, expire() {
    for (const [id, timer] of [...timers].sort((a, b) => a[1].ms - b[1].ms)) { timers.delete(id); timer.fn(); }
  } };
}

test('L1 시간 실패 뒤 늦은 CSS 오류는 회복으로 오인하지 않는다', () => {
  const g = guard();
  g.expire(); assert.equal(g.box.role, 'alert'); assert.equal(g.timers.size, 0);
  for (const listener of [...g.errors]) listener({ target: { tagName: 'LINK', rel: 'stylesheet', href: 'http://yeona.test/public/assets/base.css' } });
  assert.equal(g.window.__boot.ready(), false, '20초 뒤에도 실제 CSS 오류는 끝 상태여야 한다');
  assert.equal(g.document.documentElement['data-boot'], 'fail');
  assert.equal(g.errors.size, 0);
});

test('L2 PC 안내 DOM도 ready 확인 뒤에만 마운트한다', () => {
  const source = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  const boot = source.slice(source.indexOf('export async function boot()'));
  const ready = boot.indexOf('!window.__boot.ready()');
  assert.ok(ready >= 0);
  assert.ok(boot.indexOf('mountViewportNotice();') > ready, '오류 상태에서는 앱 바깥 안내도 만들지 않는다');
});

test('L3 tokens.css 실패에도 안내 자체가 시스템 폰트를 가진다', () => {
  const head = generate().head;
  const body = head.match(/body\{[^}]*font-family:([^;}]+)/);
  const box = head.match(/\.bg-box\{([^}]+)\}/);
  assert.ok(body && box);
  assert.ok(box[1].includes(`font-family:${body[1]}`), 'base.css의 미정의 var(--font-family) 상속을 막는다');
});
