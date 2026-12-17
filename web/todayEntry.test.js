import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FakeNode, walk, byClass, serialize } from './boardQueueHarness.js';
import { SAMPLES } from '../tools/measure/0278-walk.mjs';
import { initI18n } from './i18nClient.js';
import { _setFlagsForTest, _resetFlags } from './flags.js';
import { _resetV2Cache } from './v2Pack.js';
import { clearPackCache } from './contentClient.js';
import { _resetMemory, readAction } from './actionStore.js';
import { stampOf } from './selfStamp.js';
import { renderV2TodaySteps } from './screens/v2-today-steps.js';
import { beforeEntryScreensSource } from '../tools/measure/0495-entry-screens-copy.mjs';

// DOM handlers and result data only; no browser, layout or server.
class Node extends FakeNode {
  removeChild(child) {
    const index = this.children.indexOf(child);
    assert.ok(index >= 0); this.children.splice(index, 1); child.parentNode = null; return child;
  }
  querySelector(selector) {
    return walk(this).slice(1).find(node => selector.startsWith('.')
      ? node.className.split(' ').includes(selector.slice(1)) : node.tag === selector) || null;
  }
}
const one = (root, cls) => { const nodes = byClass(root, cls); assert.equal(nodes.length, 1, cls); return nodes[0]; };
const visible = node => !node.hidden && (!node.parentNode || visible(node.parentNode));
const flush = async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); };
const rootURL = new URL('../', import.meta.url);
async function env(on, locale = 'ko', blocked = false) {
  _resetFlags(); _resetV2Cache(); _resetMemory(); clearPackCache();
  _setFlagsForTest({ v2Category4: true, v2EntryScreens: on });
  const storage = new Map();
  globalThis.localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => { if (blocked) throw Error('blocked'); storage.set(key, String(value)); },
    removeItem: key => storage.delete(key),
  };
  globalThis.document = { createElement: tag => new Node(tag) };
  globalThis.matchMedia = () => ({ matches: true });
  globalThis.fetch = async url => {
    const file = new URL(url); assert.equal(file.protocol, 'file:');
    return { ok: true, json: async () => JSON.parse(readFileSync(file, 'utf8')) };
  };
  await initI18n(locale);
  return storage;
}
async function mount(sample, render = renderV2TodaySteps) {
  const root = render({ birth: sample.birth, hour: sample.hour }, sample.when);
  await flush(); return root;
}
async function tick(ctx, time) { ctx.mock.timers.tick(time); await flush(); }
async function pick(root, ctx, slots = [4, 1, 6]) {
  for (const slot of slots) byClass(root, 'rc41-pick').find(node => node.getAttribute('data-slot') === String(slot)).click();
  await tick(ctx, 500);
}
async function oldResult(sample, ctx, render = renderV2TodaySteps) {
  const root = await mount(sample, render);
  one(root, 'v2-step__next').click();
  one(root, 'v2-step__act').click(); await tick(ctx, 2000);
  one(root, 'v2-step__to3').click();
  await pick(root, ctx);
  await tick(ctx, 3000);
  one(root, 'rc41-next-card').click(); await tick(ctx, 3000);
  one(root, 'rc41-next-card').click(); await tick(ctx, 3000);
  one(root, 'v2-step__to4').click();
  return root;
}
const source = readFileSync(new URL('./screens/v2-today-steps.js', import.meta.url), 'utf8');
let before = beforeEntryScreensSource('web/screens/v2-today-steps.js', source);
// Three explicit relative import roots; no files written and no network imported.
for (const prefix of ['../../', '../', './']) {
  before = before.replaceAll(`from '${prefix}`, `from '${new URL(prefix, new URL('./screens/v2-today-steps.js', import.meta.url)).href}`);
}
const original = await import('data:text/javascript;base64,' + Buffer.from(before).toString('base64'));

test('05 flag off: original full DOM and all four tool flows remain byte-identical', async ctx => {
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  for (const sample of SAMPLES) {
    await env(false);
    const oldRoot = await mount(sample, original.renderV2TodaySteps);
    const oldDOM = serialize(oldRoot);
    await env(false);
    assert.deepEqual(serialize(await mount(sample)), oldDOM);
    await env(false);
    const expected = serialize(await oldResult(sample, ctx, original.renderV2TodaySteps));
    await env(false);
    assert.deepEqual(serialize(await oldResult(sample, ctx)), expected);
  }
});

test('05 ko/vi: card and planned tool share entry; chosen inputs give the exact old result', async ctx => {
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  for (const locale of ['ko', 'vi']) for (const sample of SAMPLES) {
    await env(false, locale);
    const old = await oldResult(sample, ctx);
    const expected = serialize(one(old, 'v2-step--4'));
    const person = { birth: sample.birth, hour: sample.hour };
    const oldPicks = readAction('today', sample.when, null, stampOf(person)).picks;
    await env(true, locale);
    const root = await mount(sample);
    const entry = one(root, 'entry-today');
    assert.ok(visible(one(entry, 'entry-today__card')));
    assert.ok(visible(one(entry, 'rc41-tool-surface')));
    assert.ok(!visible(one(root, 'v2-step__next')));
    const view = one(entry, 'entry-today__view');
    assert.equal(view.disabled, true);
    one(entry, 'entry-today__card').click();
    assert.ok(visible(one(entry, 'rc41-pick-area')));
    await pick(root, ctx);
    assert.equal(view.disabled, true, 'cards alone cannot bypass the tool');
    assert.equal(document.activeElement, one(entry, 'rc41-tool-surface'));
    assert.ok(visible(document.activeElement), 'completion must not focus the hidden legacy reader');
    one(entry, 'rc41-tool-surface').click(); await tick(ctx, 2000);
    assert.equal(view.disabled, false);
    assert.equal(document.activeElement, view);
    assert.deepEqual(readAction('today', sample.when, null, stampOf(person)).picks, oldPicks);
    view.click();
    assert.ok(!visible(entry));
    assert.ok(visible(one(root, 'v2-step--4')));
    assert.deepEqual(serialize(one(root, 'v2-step--4')), expected);
  }
});

test('05 partial choices restore; blocked storage and tool-first order remain usable', async ctx => {
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  for (const blocked of [false, true]) {
    await env(true, 'ko', blocked);
    const sample = SAMPLES[1];
    let root = await mount(sample);
    one(root, 'rc41-tool-surface').click();
    one(root, 'entry-today__card').click();
    byClass(root, 'rc41-pick').find(node => node.getAttribute('data-slot') === '4').click();
    root = await mount(sample);
    one(root, 'entry-today__card').click();
    assert.equal(byClass(root, 'rc41-chosen-back').length, 1);
    await pick(root, ctx, [1, 6]);
    assert.equal(one(root, 'entry-today__view').disabled, false);
    one(root, 'entry-today__view').click();
    assert.ok(visible(one(root, 'v2-step--4')));
    const restored = await mount(sample);
    assert.ok(visible(one(restored, 'v2-step--4')));
  }
});


test('05 category flag off prevents entry even when the entry flag is on', async () => {
  await env(true);
  _setFlagsForTest({ v2Category4: false, v2EntryScreens: true });
  const root = await mount(SAMPLES[0]);
  assert.equal(byClass(root, 'entry-today').length, 0);
  assert.ok(visible(one(root, 'v2-step__next')));
});
