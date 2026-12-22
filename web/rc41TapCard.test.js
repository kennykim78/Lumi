// Today chat card turn (approved mock 2026-12-21): tap to flip, one Yeona sentence per card. DOM and timing only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { readingView } from './rc41Cards.js';
import { CARD_COPY_KEYS } from './rc41CopyKeys.js';

const has = (n, cls) => n.className?.split(' ').includes(cls);
const one = (root, cls) => root.find(n => has(n, cls));
const pack = JSON.parse(readFileSync(new URL('../content/ko/_talk/today-talk.json', import.meta.url), 'utf8'));
const copy = (key, values = {}) => {
  assert.equal(typeof pack[key], 'string', key);
  return Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), pack[key]);
};
const cards = [{ cardId: 'star', cardName: 'STAR', reversed: false, meaning: 'MINE' }];

async function setup(ctx, { animate = true, reduced = false } = {}) {
  installEnv(); globalThis.matchMedia = () => ({ matches: reduced });
  await initI18n('ko');
  ctx.mock.timers.enable({ apis: ['setTimeout'] });
  const said = [], calls = { ready: 0, next: 0 };
  const say = (text, parent) => {
    const node = document.createElement('div'); node.className = 'bubble'; node.textContent = text;
    parent.appendChild(node); said.push(node); return node;
  };
  const root = readingView(cards, 0, {
    animate, onNext: () => calls.next++, onReady: () => calls.ready++, tap: { say, copy, position: 'NOW' },
  });
  return { root, said, calls };
}

test('the card waits face down for a tap, then Yeona says one thing and an outline button follows', async ctx => {
  const { root, said, calls } = await setup(ctx);
  ctx.mock.timers.tick(10000);
  const flip = one(root, 'rc41-flip'), image = one(root, 'rc41-card-image'), back = one(root, 'rc41-large-back');
  const next = one(root, 'rc41-next-card');
  assert.equal(flip.tag, 'button'); assert.equal(image.hidden, true); assert.equal(back.hidden, false);
  assert.equal(one(root, 'rc41-name').hidden, true);
  assert.deepEqual(said.map(n => n.textContent), ['NOW 자리의 카드예요. 눌러서 뒤집어 주세요.']);
  assert.ok(has(said[0], 'rc41-prompt'));
  assert.equal(next.hidden, true); assert.equal(calls.ready, 0);
  assert.equal(one(root, 'rc41-read-part'), null, 'no three boxes');
  assert.ok(!root.textContent.includes('1/3'));

  flip.click(); flip.click();
  assert.equal(image.hidden, false); assert.equal(back.hidden, true);
  assert.equal(one(root, 'rc41-name').hidden, false);
  assert.ok(flip.getAttribute('aria-label').includes('STAR'));
  ctx.mock.timers.tick(699); assert.equal(said.length, 1);
  ctx.mock.timers.tick(1);
  assert.equal(said.length, 2, 'one sentence bubble, even after a double tap');
  const keys = CARD_COPY_KEYS.star;
  for (const part of ['STAR', t(keys.picture), t(keys.upright), 'MINE']) assert.ok(said[1].textContent.includes(part), part);
  assert.equal(calls.ready, 1);
  assert.equal(next.hidden, false); assert.equal(next.disabled, false);
  assert.ok(has(next, 'btn--line') && !has(next, 'btn--primary'));
  assert.equal(next.textContent, t('v2steps.rc41.nextCard'));
  next.click(); assert.equal(calls.next, 1);
});

test('an already opened card is shown face up with both sentences and no waiting', async ctx => {
  const { root, said, calls } = await setup(ctx, { animate: false });
  assert.equal(one(root, 'rc41-card-image').hidden, false);
  assert.equal(one(root, 'rc41-large-back').hidden, true);
  assert.equal(said.length, 2); assert.equal(calls.ready, 1);
});

test('the all-open closing sentence is in the pack', () => {
  assert.equal(pack['card.allOpen'].startsWith('세 장을 다 열었어요.'), true);
});
