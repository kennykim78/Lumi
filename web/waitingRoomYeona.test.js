/** Waiting rooms: Yeona says one line at a time; a room check keeps focus and the line is not a live region. Real Chrome, files only. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ko = JSON.parse(readFileSync(resolve(ROOT, 'i18n/ko.json'), 'utf8'));
let SKIP = false, chromium;
try { ({ chromium } = await import('playwright')); } catch { SKIP = 'playwright missing'; }

async function withPage(run) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 700 }, serviceWorkers: 'block' });
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === '/__wait') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><main id="app" aria-live="polite"></main><script type="module">
        import { initI18n } from '/web/i18nClient.js';
        import * as host from '/web/screens/room-waiting.js';
        import * as guest from '/web/screens/join-waiting.js';
        await initI18n('ko'); window.room = { ...host, ...guest };
      </script>` });
      const type = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }[extname(url.pathname)];
      try { return route.fulfill({ body: readFileSync(resolve(ROOT, '.' + url.pathname)), contentType: type }); }
      catch { return route.fulfill({ status: 404, body: '' }); }
    });
    await page.clock.install();
    await page.goto('http://yeona.test/__wait');
    await page.waitForFunction(() => window.room);
    await run(page);
  } finally { await browser.close(); }
}

const lineState = () => {
  const lines = document.querySelectorAll('[data-role="yeonaLine"]');
  return { count: lines.length, live: lines[0]?.getAttribute('aria-live'), roles: lines[0]?.querySelectorAll('[role]').length, text: lines[0]?.textContent.replace(/\s+/g, ' ').trim() };
};
const one = (text) => ({ count: 1, live: 'off', roles: 0, text: `${ko.v2talk.yeona} ${text}` });

test('guest: one Yeona line; a room check keeps the focused heading and the same nodes', { skip: SKIP }, () => withPage(async (page) => {
  await page.evaluate(() => {
    window.host = document.querySelector('#app');
    window.draw = (names, waiting = true) => room.mountJoinWaiting(host, { members: names.map((name) => ({ name, initial: name[0] })), waiting, canOpenBoard: names.length >= 2 }, {});
    draw(['가']);
    const h1 = host.querySelector('h1'); h1.tabIndex = -1; h1.focus();
    window.kept = [h1, host.querySelector('[data-role="yeonaLine"]'), host.querySelector('[data-act="openBoard"]')];
  });
  assert.deepEqual(await page.evaluate(lineState), one(ko.join.tauntLine));
  const after = await page.evaluate(() => {
    draw(['가', '나']);
    return {
      same: kept.every((node) => node?.isConnected), focus: document.activeElement === kept[0],
      rows: host.querySelectorAll('.party-roster__list > :not([data-role="waitingRow"])').length,
      open: kept[2].disabled, count: host.querySelector('[data-role="rosterCount"]').textContent,
    };
  });
  assert.deepEqual(after, { same: true, focus: true, rows: 2, open: false, count: ko.party.rosterCount.replace('{count}', '2') });
  await page.evaluate(() => draw(['가', '나'], false));
  assert.deepEqual(await page.evaluate(lineState), one(ko.join.readyHelp));
  assert.equal(await page.evaluate(() => kept.every((node) => node.isConnected)), true);
}));

test('guest: the heading keeps focus when the first room check replaces the loading line', { skip: SKIP }, () => withPage(async (page) => {
  const focused = await page.evaluate(() => {
    const host = document.querySelector('#app');
    room.mountJoinWaiting(host, { members: [], loading: true }, {});
    const h1 = host.querySelector('h1'); h1.tabIndex = -1; h1.focus();
    room.mountJoinWaiting(host, { members: [{ name: '가', initial: '가' }] }, {});
    return document.activeElement === host.querySelector('h1');
  });
  assert.equal(focused, true);
}));

test('guest: the line changes every 8 s without moving focus', { skip: SKIP }, () => withPage(async (page) => {
  await page.evaluate(() => {
    const host = document.querySelector('#app');
    room.mountJoinWaiting(host, { members: [{ name: '가', initial: '가' }, { name: '나', initial: '나' }], canOpenBoard: true }, {});
    host.querySelector('[data-act="openBoard"]').focus();
  });
  await page.clock.runFor(8100);
  assert.deepEqual(await page.evaluate(lineState), one(ko.party.waitingMembers));
  assert.equal(await page.evaluate(() => document.activeElement?.dataset.act), 'openBoard');
  await page.evaluate(() => room.mountJoinWaiting(document.querySelector('#app'), { members: [{ name: '가', initial: '가' }, { name: '나', initial: '나' }, { name: '다', initial: '다' }], canOpenBoard: true }, {}));
  assert.deepEqual(await page.evaluate(lineState), one(ko.party.waitingMembers));
  await page.clock.runFor(8000);
  assert.deepEqual(await page.evaluate(lineState), one(ko.join.tauntLine));
}));

test('guest: one button and the 6-hour notice (mock 167)', { skip: SKIP }, () => withPage(async (page) => {
  const seen = await page.evaluate(() => {
    const host = document.querySelector('#app');
    room.mountJoinWaiting(host, { members: [{ name: '가', initial: '가' }], canOpenBoard: true }, {});
    return { buttons: [...host.querySelectorAll('button')].map((b) => b.dataset.act), text: host.textContent };
  });
  assert.deepEqual(seen.buttons, ['back', 'openBoard']);
  assert.ok(seen.text.includes(ko.join.ttlGeneral));
}));

test('host: heading, code, seats, switch, play, then the invite link last (mock 168)', { skip: SKIP }, () => withPage(async (page) => {
  const seen = await page.evaluate(() => {
    const host = document.querySelector('#app');
    room.mountRoomWaiting(host, { code: '123456', members: [{ name: '가', initial: '가', isHost: true }] }, { onPlay() {} });
    const order = ['h2', '[data-role="roomCode"]', '[data-role="roster"]', '[data-act="toggleSpicy"]', '[data-act="play"]', '[data-act="shareInvite"]'];
    const nodes = order.map((sel) => host.querySelector(sel));
    const buttons = [...host.querySelectorAll('button')];
    return {
      missing: order.filter((sel, i) => !nodes[i]),
      inOrder: nodes.every((n, i) => i === 0 || (nodes[i - 1]?.compareDocumentPosition(n) & 4) > 0),
      last: buttons.at(-1)?.dataset.act, heading: nodes[0]?.textContent, lines: host.querySelectorAll('[data-role="yeonaLine"]').length,
      text: host.textContent,
    };
  });
  assert.deepEqual([seen.missing, seen.inOrder, seen.last, seen.heading, seen.lines], [[], true, 'shareInvite', ko.party.inviteTitle, 0]);
  assert.ok(seen.text.includes(ko.party.ttlNotice));
}));

test('host: no summon box, even when the caller still passes one', { skip: SKIP }, () => withPage(async (page) => {
  const found = await page.evaluate(() => {
    const host = document.querySelector('#app');
    const members = [{ name: '가', initial: '가', isHost: true }];
    window.api = room.mountRoomWaiting(host, { code: '123456', members, summon: { zodiac: '용', element: '목' } }, {});
    api.update({ members: [...members, { name: '나', initial: '나' }], summon: { zodiac: '뱀', element: '화' } });
    return host.querySelectorAll('[data-act="summon"], [data-region="summon"]').length;
  });
  assert.equal(found, 0);
}));

test('mock 167/168: back and count on top, faces in the seats, host badge and hints off screen', { skip: SKIP }, () => withPage(async (page) => {
  await page.addStyleTag({ url: '/public/assets/base.css' });
  const seen = await page.evaluate(() => {
    const host = document.querySelector('#app');
    const members = [{ name: 'A', initial: 'A', isHost: true }, { name: 'B', initial: 'B' }];
    const shown = (node) => !!node && node.getBoundingClientRect().width > 1;
    const read = () => ({
      back: host.querySelector('[data-act="back"]')?.getAttribute('aria-label'),
      count: host.querySelector('[data-role="rosterCount"]')?.textContent,
      countInCard: !!host.querySelector('[data-role="roster"] [data-role="rosterCount"]'),
      faces: host.querySelectorAll('.party-roster__avatar svg').length,
      badge: shown(host.querySelector('[data-role="hostBadge"]')),
      waiting: shown(host.querySelector('[data-role="waitingRow"] span')),
      names: [...host.querySelectorAll('[data-role="memberName"]')].map((n) => n.textContent),
    });
    let backs = 0;
    room.mountJoinWaiting(host, { members: [members[0], { ...members[1], isMe: true }] }, { onBack: () => { backs++; } });
    host.querySelector('[data-act="back"]')?.click();
    const guest = read();
    const other = document.body.appendChild(document.createElement('div'));
    const api = room.mountRoomWaiting(other, { code: '123456', members }, { onBack: () => { backs++; } });
    other.querySelector('[data-act="back"]')?.click();
    const hint = other.querySelector('[data-role="hint"]');
    const hintBefore = shown(hint);
    api.lockSpicy();
    return { guest, backs, hostNames: [...other.querySelectorAll('[data-role="memberName"]')].map((n) => n.textContent), hintBefore, hintLocked: shown(hint) };
  });
  const guest = { back: ko.common.back, count: ko.party.rosterCount.replace('{count}', '2'), countInCard: false, faces: 2, badge: false, waiting: true, names: ['A', `B (${ko.me})`] };
  assert.deepEqual(seen, { guest, backs: 2, hostNames: [`A (${ko.me})`, 'B'], hintBefore: false, hintLocked: true });
}));

/* Frames 167/168 do not draw these words; the app still says them (REC_BUILD_1224 B4 keeps the open button), so each has its own check. */
for (const [name, sel, attr, want] of [
  ['code label', '.room-waiting__codes .sr-only', null, ko.party.codeLabel],
  ['roster label', '[data-role="roster"]', 'aria-label', ko.party.rosterTitle],
  ['host badge', '[data-role="hostBadge"]', null, ko.party.hostBadge],
  ['spicy hint', '[data-act="toggleSpicy"] [data-role="hint"]', null, ko.party.closeFriendsHint],
  ['open button', '[data-act="openBoard"]', null, '함께노는 궁합 열기'],
]) {
  test(`host: the ${name} text is there`, { skip: SKIP }, () => withPage(async (page) => {
    const seen = await page.evaluate(([sel, attr]) => {
      const host = document.querySelector('#app');
      room.mountRoomWaiting(host, { code: '123456', members: [{ name: '가', initial: '가', isHost: true }] }, {});
      const node = host.querySelector(sel);
      return (attr ? node?.getAttribute(attr) : node?.textContent) ?? null;
    }, [sel, attr]);
    assert.equal(seen, want);
  }));
}

/* Frames 167/168 as they look: computed styles with the app's own sheets. */
const loadSheets = async (page) => {
  for (const name of ['tokens', 'base']) await page.addStyleTag({ url: `/public/assets/${name}.css` });
};
const css = (pairs) => pairs.map(([sel, ...props]) => {
  const node = document.querySelector(sel);
  return node ? [sel, ...props.map((p) => getComputedStyle(node).getPropertyValue(p))] : [sel, 'missing'];
});
const rgb = { border: 'rgb(236, 232, 225)', strong: 'rgb(222, 217, 208)', text: 'rgb(43, 42, 40)', muted: 'rgb(110, 106, 99)' };

test('frame 167 look: margins, heading, four seat columns and the ghost button', { skip: SKIP }, () => withPage(async (page) => {
  await loadSheets(page);
  await page.evaluate(() => room.mountJoinWaiting(document.querySelector('#app'), { members: [{ name: '가', initial: '가' }, { name: '나', initial: '나' }], canOpenBoard: true }, {}));
  const want = [
    ['.jw-head', 'padding-top', '22px', 'padding-left', '20px'],
    ['.jw-screen h1', 'font-size', '22px', 'line-height', '31px'],
    ['.jw-body', 'padding-left', '20px', 'row-gap', '18px', 'padding-bottom', '20px'],
    ['.jw-seats', 'border-top-left-radius', '22px'],
    ['.party-roster__waiting .party-roster__name', 'font-weight', '400'],
    ['.join-waiting__action', 'color', rgb.text, 'border-top-color', rgb.strong, 'font-weight', '500', 'font-size', '16px', 'min-height', '52px', 'padding-top', '12px'],
  ];
  const asked = want.map(([sel, ...rest]) => [sel, ...rest.filter((_, i) => i % 2 === 0)]);
  assert.deepEqual(await page.evaluate(css, asked), want.map(([sel, ...rest]) => [sel, ...rest.filter((_, i) => i % 2 === 1)]));
  // Three filled places and the open one still use a quarter of the row each.
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.party-roster__list')).gridTemplateColumns.split(' ').length), 4);
  // The talk line uses the body size, as in the frame.
  assert.deepEqual(await page.evaluate(css, [['.jw-talk .join-waiting__status', 'font-size', 'line-height']]), [['.jw-talk .join-waiting__status', '15px', '24px']]);
}));

test('frame 168 look: code card, close-friends row and the quiet link', { skip: SKIP }, () => withPage(async (page) => {
  // Under 820px tall the host keeps its tighter spacing; the frame values apply above that.
  await page.setViewportSize({ width: 360, height: 844 });
  await loadSheets(page);
  await page.evaluate(() => {
    const api = room.mountRoomWaiting(document.querySelector('#app'), { code: '123456', members: [{ name: '가', initial: '가', isHost: true }, { name: '나', initial: '나' }] }, {});
    api.qrHost.replaceChildren(document.createElement('canvas'));
  });
  const want = [
    ['.jw-head', 'padding-top', '22px', 'padding-left', '20px'],
    ['.room-waiting__title', 'font-size', '22px', 'line-height', '31px'],
    ['.room-waiting__body', 'padding-left', '20px', 'row-gap', '18px'],
    ['.room-waiting__card', 'padding-top', '16px'],
    ['.room-waiting__entry', 'column-gap', '20px'],
    ['.room-waiting [data-region="qr"]', 'padding-top', '0px', 'border-top-width', '0px'],
    ['.room-waiting [data-region="qr"] canvas', 'width', '112px'],
    ['.room-waiting__code', 'font-size', '27px', 'font-weight', '600'],
    ['[data-act="toggleSpicy"]', 'padding-top', '6px', 'padding-left', '14px', 'column-gap', '10px'],
    ['[data-act="toggleSpicy"] > div > div', 'font-weight', '600'],
    ['[data-role="track"]', 'background-color', rgb.strong],
    ['.room-waiting__share', 'font-weight', '400', 'color', rgb.muted],
  ];
  const asked = want.map(([sel, ...rest]) => [sel, ...rest.filter((_, i) => i % 2 === 0)]);
  assert.deepEqual(await page.evaluate(css, asked), want.map(([sel, ...rest]) => [sel, ...rest.filter((_, i) => i % 2 === 1)]));
  assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('.room-waiting__code')).fontFamily), /Consolas/);
}));

test('host on a short phone: four people and the open place stay on one row at 390', { skip: SKIP }, () => withPage(async (page) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await loadSheets(page);
  const tops = await page.evaluate(() => {
    room.mountRoomWaiting(document.querySelector('#app'), { code: '123456', members: ['가', '나', '다', '라'].map((name, i) => ({ name, isHost: !i })) }, {});
    return new Set([...document.querySelector('.party-roster__list').children].map((el) => Math.round(el.getBoundingClientRect().top))).size;
  });
  assert.equal(tops, 1);
}));

test('mock 167/168 motion: each seat face sways on its own beat and the open place only fades', { skip: SKIP }, () => withPage(async (page) => {
  const seen = await page.evaluate(() => {
    const host = document.querySelector('#app');
    const read = () => ({
      faces: [...host.querySelectorAll('.party-roster__avatar .mv')].map((e) => {
        const c = getComputedStyle(e);
        return `${c.animationName} ${c.animationDuration} ${c.animationDelay} ${c.animationIterationCount}`;
      }),
      open: (({ animationName, animationDuration }) => `${animationName} ${animationDuration}`)(getComputedStyle(host.querySelector('.party-roster__waiting i'))),
    });
    room.mountJoinWaiting(host, { members: ['가', '나', '다'].map((name) => ({ name, initial: name })) }, {});
    const guest = read();
    room.mountRoomWaiting(host, { code: '123456', members: ['가', '나'].map((name) => ({ name, initial: name })) }, {});
    return { guest, host: read() };
  });
  const sway = (delay) => `jw-sway 3.8s -${delay}s infinite`;
  assert.deepEqual(seen.guest, { faces: ['2.77', '3.5', '4.23'].map(sway), open: 'jw-tw 1.8s' });
  assert.deepEqual(seen.host, { faces: ['0.69', '1.42'].map(sway), open: 'jw-tw 1.8s' });
}));
