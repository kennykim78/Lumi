// GA4 must not receive the code per couple, or any code/id carried in a page address (Kenny 12/25 decision 2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { EVENTS, track, trackReportPurchase, trackReportScrollDepth, trackSectionExpand } from './analytics.js';
import { reportError, _resetErrorReport } from './errorReport.js';

const PAGES = ['index', 'join', 'c'];
const html = (page) => readFileSync(new URL(`../public/${page}.html`, import.meta.url), 'utf8');

/** Runs the page's inline GA snippet and returns the params given to gtag('config'). */
function configOf(page, href, referrer = '') {
  const snippet = [...html(page).matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('googletagmanager'));
  const window = { LUMI_CONFIG: { gaId: 'G-TEST' } };
  const context = vm.createContext({
    window, URL, URLSearchParams, location: new URL(href),
    document: { referrer, createElement: () => ({}), head: { appendChild() {} } },
  });
  vm.runInContext(snippet, context);
  const call = window.dataLayer.map((a) => [...a]).find((a) => a[0] === 'config');
  return JSON.parse(JSON.stringify(call[2]));
}

for (const page of PAGES) {
  test(`${page}.html: page address and referrer carry no code, id or birth date`, () => {
    const cfg = configOf(page,
      'https://yeona.example/public/join.html?room=SECRET1&p=SECRET2&utm_source=kakao#/history/SECRET3',
      'https://yeona.example/public/index.html?room=SECRET4#/people/SECRET5');
    assert.equal(cfg.send_page_view, false);
    assert.equal(cfg.page_location, 'https://yeona.example/public/join.html?utm_source=kakao');
    assert.equal(cfg.page_referrer, 'https://yeona.example/public/index.html');
    assert.doesNotMatch(JSON.stringify(cfg), /SECRET/);
  });

  test(`${page}.html: the short share address drops its code`, () => {
    const cfg = configOf(page, 'https://yeona.example/c/SECRET1', 'https://yeona.example/c/SECRET2?x=1');
    assert.equal(cfg.page_location, 'https://yeona.example/c');
    assert.equal(cfg.page_referrer, 'https://yeona.example/c');
  });
}

function captured(run) {
  const sent = [];
  const before = globalThis.window;
  globalThis.window = { gtag: (...args) => sent.push(args) };
  try { run(); } finally { globalThis.window = before; }
  return sent;
}

test('no event carries the code per couple', () => {
  const sent = captured(() => {
    trackReportScrollDepth(25, { pair_key: 'abcd1234' });
    trackSectionExpand('overview', { pair_key: 'abcd1234' });
    trackReportPurchase('intent', { pair_key: 'abcd1234' });
    track('report_read_complete', { pair_key: 'abcd1234' });
  });
  assert.deepEqual(sent, [
    ['event', EVENTS.REPORT_SCROLL_DEPTH, { depth: 25 }],
    ['event', EVENTS.SECTION_EXPAND, { group: 'overview' }],
    ['event', EVENTS.REPORT_PURCHASE, { step: 'intent' }],
    ['event', 'report_read_complete', {}],
  ]);
});

test('an error report names the screen only, not the person or room in the address', () => {
  const before = globalThis.location;
  const routes = [['#/history/abcdef?x=1', '#/history'], ['#/people/abcdef', '#/people'], ['#/v2/couple?p=abc', '#/v/couple']];
  try {
    for (const [hash, route] of routes) {
      _resetErrorReport();
      globalThis.location = { hash };
      const sent = captured(() => reportError({ message: 'boom' }));
      assert.equal(sent[0][2].route, route);
    }
  } finally { globalThis.location = before; _resetErrorReport(); }
});
