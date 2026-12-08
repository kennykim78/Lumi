// RC41 public-input walk. Mini DOM observes handlers/text; browser additionally observes visibility.
// No action-store injection, skipped state, or timeout treated as success.
import assert from 'node:assert/strict';

export const TODAY_SLOTS = Object.freeze([0, 1, 2]);
const has = (node, cls) => node.className?.split(' ').includes(cls);
export function miniTodayDriver(root) {
  const nodes = cls => root.all(node => has(node, cls));
  const visible = node => {
    for (let n = node; n; n = n.parentNode || n.parent) if (n.hidden) return false;
    return true;
  };
  const wait = async predicate => {
    const end = performance.now() + 12000;
    while (!predicate()) {
      assert.ok(performance.now() < end, 'RC41 readiness timeout');
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  };
  return {
    count: async cls => nodes(cls).filter(visible).length,
    click: async (cls, slot) => {
      const find = () => nodes(cls).find(n => visible(n) && !n.disabled && (slot === undefined || n.getAttribute('data-slot') === String(slot)));
      await wait(find); find().click();
    },
    ready: async index => wait(() => nodes('rc41-reader').some(n => visible(n) && n.getAttribute('data-index') === String(index) && n.getAttribute('aria-busy') !== 'true')),
  };
}
export function browserTodayDriver(page) {
  return {
    count: cls => page.locator(`.${cls}:visible`).count(),
    click: (cls, slot) => page.locator(`.${cls}${slot === undefined ? '' : `[data-slot="${slot}"]`}:visible`).click(),
    ready: index => page.waitForFunction(index => {
      const reader = document.querySelector('.rc41-reader');
      return reader?.dataset.index === String(index) && reader.getAttribute('aria-busy') !== 'true';
    }, index),
  };
}
export async function enterTodayCards(driver) {
  await driver.click('v2-step__next');
  await driver.click('v2-step__act');
  await driver.click('v2-step__to3');
  assert.equal(await driver.count('rc41-pick'), 7, 'RC41 starts with seven choices');
}
export async function walkTodayCards(driver, { slots = TODAY_SLOTS, onRead, onPick } = {}) {
  assert.equal(slots.length, 3);
  assert.equal(new Set(slots).size, 3);
  assert.ok(slots.every(n => Number.isInteger(n) && n >= 0 && n < 7));
  assert.equal(await driver.count('rc41-pick'), 7);
  for (const [index, slot] of slots.entries()) {
    await driver.click('rc41-pick', slot);
    if (index < 2) {
      assert.equal(await driver.count('rc41-pick'), 6 - index);
      assert.equal(await driver.count('rc41-chosen-back'), index + 1);
      assert.equal(await driver.count('rc41-card-image'), 0, 'identities remain hidden until selection completes');
    }
    await onPick?.(index);
  }
  for (let index = 0; index < 3; index++) {
    await driver.ready(index);
    assert.equal(await driver.count('rc41-reader'), 1);
    assert.equal(await driver.count('rc41-pick'), 0);
    await onRead?.(index);
    if (index < 2) await driver.click('rc41-next-card');
  }
}
