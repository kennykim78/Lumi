import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

// 브라우저 시험을 import하지 않는다. 표본기 경계를 못 읽으면 즉시 실패한다.
const source = readFileSync(new URL('../web/bootIntroRender.test.js', import.meta.url), 'utf8');
const bodies = [...source.matchAll(/^function sampler\([^]*?^\}/gm)];
assert.equal(bodies.length, 1, 'sampler 함수 경계가 하나가 아니다');
const samplerSource = bodies[0][0];

function fixture(captureCopy = false) {
  let observe, frame, now = 10, copyPresent = false, formPresent = false, rectReads = 0;
  const box = (x, y, width, height) => ({ x, y, width, height });
  const boxes = { moon: box(147, 284, 96, 96), logo: box(125, 392, 140, 44), tag: box(100, 448, 190, 24) };
  const node = (key) => ({ getBoundingClientRect: () => { rectReads++; return boxes[key]; } });
  const moon = node('moon'), logo = node('logo'), tag = { ...node('tag'), textContent: '태그라인' };
  const copy = { querySelector: (selector) => {
    if (selector === '.onboarding-splash__logo') return logo;
    if (selector === '.onboarding-splash__tagline') return tag;
    throw new Error('모르는 copy selector: ' + selector);
  } };
  const app = {
    firstElementChild: { classList: { contains: (name) => name === 'c1b-intro' } }, childElementCount: 1,
    querySelector: (selector) => { assert.equal(selector, '.mascot--moon'); return moon; },
  };
  const window = {};
  const document = {
    getElementById: (id) => { assert.equal(id, 'app'); return app; },
    querySelector: (selector) => {
      switch (selector) {
        case '.c1b-intro__copy': return copyPresent ? copy : null;
        case '.onboarding-profile': return formPresent ? {} : null;
        case '.onboarding-splash': return null;
        case '#app .mascot--moon': return moon;
        default: throw new Error('모르는 document selector: ' + selector);
      }
    },
    getAnimations: () => [],
  };
  const sampler = runInNewContext(`(${samplerSource})`, {
    window, document, performance: { now: () => now },
    MutationObserver: class { constructor(fn) { observe = fn; } observe() {} },
    PerformanceObserver: class { constructor(fn) { this.fn = fn; } observe() { this.fn({ getEntries: () => [{ name: 'first-contentful-paint', startTime: 5 }] }); } },
    requestAnimationFrame: (fn) => { frame = fn; },
  });
  sampler({ captureCopy });
  return {
    S: window.__c1b, boxes, tag, reads: () => rectReads,
    copy: () => { copyPresent = true; },
    form: () => { copyPresent = false; formPresent = true; now = 20; },
    observe: () => observe(), tick: () => frame(),
  };
}

test('P4 snapshot — observer가 글자 순간을 저장하고 폼 전환·후속 관측에도 덮지 않는다', () => {
  const f = fixture(true);
  f.copy(); f.observe();
  const original = JSON.stringify(f.S.copySnapshot);
  assert.deepEqual(JSON.parse(original), {
    moon: { x: 147, y: 284, w: 96, h: 96 }, logo: { x: 125, y: 392, w: 140, h: 44 },
    tag: { x: 100, y: 448, w: 190, h: 24 }, text: '태그라인',
  });
  f.boxes.moon.y = 999; f.tag.textContent = '변경'; f.observe();
  f.form(); f.observe();
  assert.equal(JSON.stringify(f.S.copySnapshot), original);
  assert.equal(f.reads(), 3, 'rect는 최초 한 번씩만 읽는다');
  assert.equal(f.S.copyAt, 10); assert.equal(f.S.formAt, 20); assert.equal(f.S.fcp, 5);
});

test('P4 snapshot — tick에서도 수집하고, copy가 없던 판은 snapshot 없이 관측 시각만 남는다', () => {
  const f = fixture(true);
  f.copy(); f.tick();
  assert.equal(f.S.copySnapshot.moon.y, 284);
  const absent = fixture(true);
  absent.form(); absent.observe();
  assert.equal(absent.S.copySnapshot, undefined); assert.equal(absent.S.copyAt, undefined);
  assert.equal(absent.S.formAt, 20); assert.equal(absent.S.fcp, 5);
});

test('다른 sampler 사용 시험 — 기본값은 snapshot·추가 rect 읽기 0, 기존 copy 관측 유지', () => {
  const f = fixture();
  f.copy(); f.observe();
  assert.equal(f.S.copySeen, true); assert.equal(f.S.copyAt, 10);
  assert.equal(f.S.copySnapshot, undefined); assert.equal(f.reads(), 0);
});
