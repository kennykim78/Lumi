import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installEnv } from '../tools/measure/0278-walk.mjs';
import { initI18n, t } from './i18nClient.js';
import { clearPackCache, loadFortunePack } from './contentClient.js';
import { _resetFlags, loadFlags, flag } from './flags.js';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';
import { generateDaily } from '../engine/fortune.js';
import { coworkerIndex, bossForecast } from '../engine/scenario.js';
import { toBand } from '../engine/score.js';
import { workDetailContext } from './workResult.js';
import { pickWorkFocusContent } from './workFocus.js';
import { workDetailView, mountWork, workHtml } from './screens/work.js';
import { workEntryHtml, mountWorkEntry } from './screens/work-entry.js';

const disk = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const person = { id: 'self', birth: '1990-05-17', mode: 'general' };
const date = '2026-12-17';
const hasClass = (n, cls) => n.className?.split(' ').includes(cls);
const one = (root, cls) => root.find(n => hasClass(n, cls));
const all = (root, cls) => root.all(n => hasClass(n, cls));

async function env(language = 'ko') {
  installEnv();
  _resetFlags(); clearPackCache();
  await initI18n(language);
  // The old vn screens stay covered: the flags as they were before 0601.
  if (language === 'vi') {
    // No storage in this environment: a stub only until the flag module has read the override (it keeps it).
    const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => JSON.stringify(OLD_VN_FLAGS) } });
    flag('v2Art');
    if (before) Object.defineProperty(globalThis, 'localStorage', before); else delete globalThis.localStorage;
  }
  await loadFlags(language === 'vi' ? 'VN' : 'KR');
  const pack = await loadFortunePack(language);
  const scenarioPack = disk(`content/${language}/scenario.json`);
  const daily = generateDaily(person, date, pack, undefined, 'work');
  return { pack, fortunePack: pack, daily, scenarioPack };
}

function context(data, mode = 'work', focus = '') {
  const picked = pickWorkFocusContent(person, date, data.scenarioPack, focus);
  const bosses = data.scenarioPack.work?.boss || [];
  return {
    ...picked, ment: picked.mentCell?.copy || '',
    boss: bosses[bossForecast(person, date, bosses.length).index] || '',
    ...workDetailContext({ ...data, person, date, mode }),
  };
}

test('work result order and all numeric values come from self engine output', async () => {
  const data = await env();
  const before = JSON.stringify(data);
  const ctx = context(data);
  const root = workDetailView(ctx);
  const headings = root.all(n => n.tag === 'h1' || n.tag === 'h2').map(n => n.textContent);
  assert.deepEqual(headings, [t('result.work.title'), t('result.work.score'), t('result.work.time'),
    t('result.work.colleague'), t('result.work.bossLabel'), t('scenario.drawer.doLabel'),
    t('scenario.drawer.avoidLabel'), t('today.lucky'), t('today.action')]);
  const co = coworkerIndex(person, date);
  assert.deepEqual(root.all(n => n.getAttribute('role') === 'meter').map(n => Number(n.getAttribute('aria-valuenow'))),
    [data.daily.scores.work, ...data.daily.timeline.map(s => s.score), co]);
  assert.ok(data.scenarioPack.work.coworkerLine[toBand(co)].includes(ctx.colleagueLine));
  assert.ok(data.scenarioPack.work.boss.includes(ctx.boss));
  const month = Array.from({ length: 30 }, (_, i) => workDetailContext({ ...data, person, date: `2026-07-${String(i + 1).padStart(2, '0')}` }));
  month.slice(1).forEach((next, i) => {
    assert.notEqual(next.boss, month[i].boss, `boss day ${i + 2}`);
    assert.notEqual(next.colleagueLine, month[i].colleagueLine, `colleague day ${i + 2}`);
  });
  assert.ok(root.textContent.includes(data.daily.fragments.work));
  assert.deepEqual(all(root, 'v2-today-result__slot').map(n => n.getAttribute('data-slot')), ['morning', 'afternoon', 'evening', 'night']);
  assert.deepEqual(all(root, 'v2-today-result__lucky-tile').map(n => n.getAttribute('data-lucky')), ['color', 'time', 'number', 'menu']);
  assert.equal(JSON.stringify(data), before);
  assert.equal(root.getAttribute('data-subject'), 'self');
  assert.equal(root.all(n => n.getAttribute('data-subject') === 'link').length, 0);
  assert.equal(one(root, 'v2-work-result__why').getAttribute('open'), null);
});

test('school reuses work scores and existing copy, omits unsupported teacher and missing summary bands', async () => {
  const data = await env();
  const school = context(data, 'school', 'focus');
  assert.equal(school.daily, data.daily);
  const root = workDetailView(school);
  assert.equal(root.getAttribute('data-mode'), 'school');
  assert.ok(root.textContent.includes(t('result.school.title')));
  assert.ok(root.textContent.includes(t('result.school.preparation')));
  assert.ok(data.scenarioPack.work.workDoFocus.focus.includes(school.preparation));
  assert.ok(data.scenarioPack.work.workDoFocus.decide.includes(school.workDo));
  assert.ok(data.scenarioPack.work.workAvoidFocus.focus.includes(school.workAvoid));
  const matches = data.pack.fragments.filter(c => c.domain === 'work' && c.persona === 'student' && c.band === toBand(data.daily.scores.work));
  assert.equal(school.headline, matches.length === 1 ? matches[0].text : '');
  assert.equal(root.textContent.includes(t('result.school.teacher')), false);
  assert.equal(root.textContent.includes(t('result.work.bossLabel')), false);
  assert.equal(root.textContent.includes(t('result.work.colleague')), false);
  assert.equal(root.all(n => n.getAttribute('role') === 'meter').length, 5);
  assert.ok(root.textContent.includes(t('result.school.whyBody')));
});

test('school summary covers all three bands; advice never repeats on the next day', async () => {
  const data = await env();
  const good = data.pack.fragments.filter(c => c.domain === 'work' && c.persona === 'student' && c.band === 'good');
  assert.equal(good.length, 1);
  const found = new Set();
  let before = null;
  for (let day = 1; day <= 31; day++) {
    const when = `2026-12-${String(day).padStart(2, '0')}`;
    const daily = generateDaily(person, when, data.pack, undefined, 'work');
    const band = toBand(daily.scores.work);
    const ctx = workDetailContext({ ...data, daily, person, date: when, mode: 'school' });
    const pool = [...(band === 'good' ? [good[0].text] : []), ...data.scenarioPack.work.schoolLine[band]];
    assert.ok(pool.includes(ctx.headline));
    const shown = [ctx.headline, ctx.preparation, ctx.workDo, ctx.workAvoid];
    for (const focus of ['present', 'collab', 'decide', 'focus']) {
      const picked = pickWorkFocusContent(person, when, data.scenarioPack, focus);
      shown.push(`${focus} do ${picked.workDo}`, `${focus} avoid ${picked.workAvoid}`);
    }
    if (before) shown.forEach((text, n) => assert.notEqual(text, before[n], `${when} ${text}`));
    before = shown;
    found.add(band);
  }
  assert.deepEqual([...found].sort(), ['caution', 'good', 'mid']);
});

test('absent data omits panels and invalid numbers without office fallback in school', async () => {
  await env();
  const ctx = context({ daily: { scores: {}, fragments: {} }, scenarioPack: { work: { workDo: ['office'], workAvoid: ['office'] } } }, 'school');
  const root = workDetailView(ctx);
  assert.equal(root.all(n => n.getAttribute('role') === 'meter').length, 0);
  for (const cls of ['timeline', 'lucky', 'do', 'avoid', 'domain']) assert.equal(one(root, `v2-today-result__${cls}`), null);
  assert.equal(root.textContent.includes('office'), false);
  const invalid = workDetailView({ ...ctx, daily: { scores: { work: NaN }, fragments: {}, timeline: [{ slot: 'morning', score: 101 }, { slot: 'night', score: null }] } });
  assert.equal(invalid.all(n => n.getAttribute('role') === 'meter').length, 0);
});

test('mount preserves back, share and copy handlers; absent ment has no copy control', async () => {
  const data = await env();
  const host = document.createElement('div');
  host.replaceChildren = (...nodes) => { host.children = []; host.append(...nodes); };
  host.querySelector = selector => host.find(n => n.getAttribute('data-act') === selector.match(/"([^"]+)"/)[1]);
  const calls = [];
  mountWork(host, context(data), { onBack: () => calls.push('back'), onShare: () => calls.push('share'), onCopyMent: () => calls.push('copy') });
  for (const action of ['back', 'share', 'copy']) {
    const button = host.querySelector(`[data-act="${action}"]`);
    assert.equal(button.tag, 'button');
    button.click();
  }
  assert.deepEqual(calls, ['back', 'share', 'copy']);
  mountWork(host, { ...context(data), ment: '' });
  assert.equal(host.querySelector('[data-act="copy"]'), null);
});

test('school drawer opens and submits school mode while the work focus controls retain their contract', async () => {
  await env();
  // Use the real entry handlers with a small DOM seam; layout is checked separately.
  _resetFlags();
  const drawer = document.createElement('div');
  drawer.setAttribute('data-drawer', 'school');
  const face = document.createElement('button'); face.setAttribute('aria-expanded', 'false');
  const inside = document.createElement('div'); inside.hidden = true;
  const more = document.createElement('button');
  drawer.querySelector = selector => selector === '[data-role="face"]' ? face : selector === '[data-role="inside"]' ? inside : more;
  const host = { querySelector: () => null, querySelectorAll: selector => selector === '[data-drawer]' ? [drawer] : [] };
  const calls = [];
  mountWorkEntry(host, { drawers: [{ key: 'school', doText: '<unsafe>', avoidText: '' }] }, { onSubmit: (...args) => calls.push(args) });
  assert.ok(host.innerHTML.includes('data-drawer="school"'));
  assert.ok(host.innerHTML.includes('&lt;unsafe&gt;'));
  face.click(); assert.equal(inside.hidden, false); assert.equal(face.getAttribute('aria-expanded'), 'true');
  more.click(); assert.deepEqual(calls, [[['focus'], 'school']]);
  face.click(); assert.equal(inside.hidden, true);
  assert.equal((workEntryHtml({}).match(/data-focus=/g) || []).length, 4);
});

test('entry text-load failure keeps the frame and back button and offers one retry', async () => {
  await env();
  const html = workEntryHtml({ loadFailed: true, selfName: 'n' });
  assert.ok(html.includes('data-act="back"'));
  assert.ok(html.includes('role="alert"'));
  assert.ok(html.includes(t('v2steps.packMissing')));
  assert.ok(html.includes(t('scenario.drawer.title')));
  assert.equal(html.includes(t('scenario.drawer.help')), false);
  assert.equal(/data-focus=|data-drawer=|data-act="submit"/.test(html), false);
  const made = {};
  const host = {
    querySelector: selector => {
      const act = selector.match(/data-act="([^"]+)"/)?.[1];
      if (!act || !host.innerHTML.includes(`data-act="${act}"`)) return null;
      return (made[act] ??= Object.assign(document.createElement('button'), { focus() { made.focused = act; } }));
    },
    querySelectorAll: () => [],
  };
  const calls = [];
  mountWorkEntry(host, { loadFailed: true }, { onBack: () => calls.push('back'), onRetry: () => calls.push('retry') });
  assert.equal(made.focused, 'retry');
  made.back.click(); made.retry.click();
  assert.deepEqual(calls, ['back', 'retry']);
  assert.equal(made.retry.disabled, true);
});

test('narrow screens keep the drawer marker on its row', async () => {
  await env();
  await loadFlags('KR');
  const html = workEntryHtml({ drawers: [{ key: 'collab', doText: 'a', avoidText: 'b' }] });
  assert.ok(html.includes('column-gap:clamp(6px,3.2vw,12px)'));});

test('Vietnamese flags stay off, legacy entry/result remain available, new labels do not fall back to Korean', async () => {
  const data = await env('vi');
  assert.equal(flag('v2Category4'), false);
  assert.equal(flag('v2Art'), false);
  assert.equal(workEntryHtml({}).includes('data-drawer'), false);
  const host = { querySelector: () => null };
  mountWork(host, { ment: '' });
  assert.equal(host.innerHTML, workHtml({ ment: '' }));
  for (const mode of ['work', 'school']) {
    const root = workDetailView(context(data, mode));
    assert.equal(/[가-힣]/.test(root.textContent), false);
    assert.equal(/result\.(work|school)\./.test(root.textContent), false);
  }
});
