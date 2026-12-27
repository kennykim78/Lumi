/** ROOM-STATE-01: 실제 Chrome + 파일 응답/목 API만. 서버/DB 접속 0.
 * 관측: 8a 생성 요청 전이, 6b 게이트/독, 5b 상태 줄, ko/vi 360/390/1280.
 * 날짜·anonId·멤버 고정, 레이아웃 원자료 3회 비교. 미관측: 실기기/스크린리더/실서버.
 */
import test from 'node:test';
import {beforeViFill} from '../tools/measure/0488-vi-fill-copy.mjs';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = resolve(ROOT, '_workspace/design/RC39', process.env.ROOM_PHASE === 'red' ? 'room-red' : 'room-green');
const dict = lang => JSON.parse(readFileSync(resolve(ROOT, `i18n/${lang}.json`), 'utf8'));
// Approved waiting room words (mock-group frames 167/168) are Korean only: Vietnam paused (Kenny 12/22).
// Exact keys, shown through the ko fallback; remove them on resume.
const KO_ONLY = ['join.tauntLine'];
const shown = (lang, path) => {
  const [group, name] = path.split('.');
  if (lang === 'ko' || !KO_ONLY.includes(path)) return dict(lang)[group][name];
  assert.ok(!(name in dict(lang)[group]), path + ': listed as ko only');
  return dict('ko')[group][name];
};
const app = readFileSync(resolve(ROOT, 'web/app.js'), 'utf8');
function functionSource(name) {
  const start = `function ${name}(`, at = app.indexOf(start);
  assert.ok(at >= 0 && app.indexOf(start, at + start.length) < 0, `unique ${name}`);
  const end = app.indexOf('\n}\n', at);
  assert.ok(end > at, `end ${name}`);
  return app.slice(at, end + 2);
}
mkdirSync(OUT, { recursive: true });
async function session(t, lang) {
  const previous = { TEMP: process.env.TEMP, TMP: process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ headless: true, downloadsPath: OUT }); }
  finally { for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext(fixedContextOptions({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: 'reduce' }));
  await fixClock(context);
  let count = 0, respond;
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://yeona.test') return route.abort();
    if (url.pathname === '/__room') return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/public/assets/tokens.css"><link rel="stylesheet" href="/public/assets/base.css"><link rel="stylesheet" href="/public/assets/fonts.css"></head><body class="has-tabbar"><main class="app"><div class="screen-bleed" id="surface"></div></main><nav class="tabbar" style="height:56px"></nav><script type="module">
      import { initI18n, t } from '/web/i18nClient.js';
      import * as create from '/web/screens/room-create.js';
      import * as host from '/web/screens/room-waiting.js';
      import * as guest from '/web/screens/join-waiting.js';
      import { createRoom, isError, recallFriendChoice, rememberFriendChoice } from '/web/roomClient.js';
      await initI18n('${lang}'); window.room = { ...create, ...host, ...guest, createRoom, isError, recallFriendChoice, rememberFriendChoice, t };
    </script></body></html>` });
    if (url.pathname === '/api/room.php') {
      assert.equal(url.searchParams.get('action'), 'create');
      count++;
      return new Promise(done => { respond = async json => { await route.fulfill({ json }); done(); }; });
    }
    const file = resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT) || !['public', 'web', 'engine', 'i18n', 'content', 'locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    const mime = { '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.woff2':'font/woff2' };
    try { return route.fulfill({ body: readFileSync(file), contentType: mime[extname(file)] || 'application/octet-stream' }); }
    catch { return route.fulfill({ status: 404, body: '' }); }
  });
  await context.addInitScript(lang => { localStorage.setItem('lumi:lang', lang); localStorage.setItem('lumi:anonId', 'room-fixed'); }, lang);
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, [], 'pageerror 0'));
  await page.goto('http://yeona.test/__room');
  await page.waitForFunction(() => window.room);
  await page.evaluate(() => document.fonts.ready);
  return { page, requests: () => count, respond: json => respond(json) };
}
const members = Array.from({ length: 8 }, (_, i) => ({ initial: String(i), name: ['민아','태호','예나','민수','지우','하린','도윤','이름 없는 친구'][i], isHost: i === 0 }));

test('ROOM-1 party.creating: 정본 ko/vi 값과 VI-TODO 보존', () => {
  assert.equal(dict('ko').party.creating, '방을 만들고 있어요');
  assert.equal(beforeViFill('i18n/vi.json', dict('vi')).party.creating, '[VI-TODO] Đang tạo phòng…');
});

test('ROOM-2 실제 생성 함수: 진행/중복 방지/실패/429/재시도/성공, 요청 증가 0', async t => {
  for (const lang of ['ko', 'vi']) {
    const s = await session(t, lang), { page } = s, d = dict(lang);
    await page.evaluate(src => {
      const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; };
      const deps = { el, ...room, firstChar: s => Array.from(String(s ?? ''))[0] || '', getSelfBirth: () => '1994-07-22', selfRealName: () => '민아', getCountry: () => 'KR', getLanguage: () => localStorage.getItem('lumi:lang'),
        setActiveParty: () => {}, trackRoomJoin: () => {}, pushForRoom: () => {}, partyTapRoute: () => {}, mountHostRoom: () => window.mounted = (window.mounted || 0) + 1, scrollToTop: () => {} };
      document.querySelector('#surface').className = '';
      document.querySelector('#surface').replaceChildren(new Function(...Object.keys(deps), `${src};return renderPartyCreateComp();`)(...Object.values(deps)));
    }, functionSource('renderPartyCreateComp'));
    const create = page.locator('[data-act="create"]'), join = page.locator('[data-act="joinCode"]');
    for (const error of ['network', 'rate_limited']) {
      const before = s.requests();
      await create.click();
      await page.waitForFunction(() => document.querySelector('[data-act="create"]').disabled);
      assert.equal(await create.getAttribute('aria-busy'), 'true');
      assert.equal(await create.textContent().then(s => s.trim()), d.party.creating);
      assert.equal(await join.isDisabled(), true);
      await create.evaluate(el => el.click());
      await page.waitForFunction(() => document.querySelector('[data-act="create"]').disabled);
      await new Promise(r => setTimeout(r, 50));
      assert.equal(s.requests(), before + 1);
      await s.respond({ error });
      await page.waitForFunction(() => !document.querySelector('[data-act="create"]').disabled);
      const note = page.locator('[data-role="createStatus"]');
      assert.equal(await note.getAttribute('role'), 'status');
      assert.equal(await note.textContent().then(s => s.trim()), '!' + (error === 'network' ? d.party.createFailed : d.error.rateLimited));
      assert.equal(await create.evaluate(el => el.nextElementSibling.dataset.role), 'createStatus');
      assert.equal(await join.isDisabled(), false);
      await page.screenshot({ path: resolve(OUT, `create-${error}-${lang}.png`) });
    }
    await create.click();
    await page.waitForFunction(() => document.querySelector('[data-act="create"]').disabled);
    assert.equal(await page.locator('[data-role="createStatus"]').isHidden(), true);
    await s.respond({ roomId: 'fixed-room', code: '482619' });
    await page.waitForFunction(() => window.mounted === 1);
    assert.equal(s.requests(), 3);
  }
});

test('ROOM-3 6b: 혼자 키보드/클릭 이동 0·설명 연결, 1→2→1 갱신·독·긴 로스터, 5b 상태 줄', async t => {
  const raw = [];
  for (const lang of ['ko', 'vi']) {
    const { page } = await session(t, lang), d = dict(lang), runs = [];
    for (let run = 0; run < 3; run++) {
      const rows = [];
      for (const width of [360, 390, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        for (const n of [1, 2, 8, 1]) {
          await page.evaluate(({ members, n }) => {
            const previous = document.querySelector('#surface'), surface = previous.cloneNode(false);
            previous.replaceWith(surface);
            window.host = room.mountRoomWaiting(surface, { code: '482619', members: members.slice(0, n), summon: { zodiac: '용', element: '목' } }, { onOpenBoard: () => window.opens = (window.opens || 0) + 1 });
            window.opens = 0;
            host.update({ members: members.slice(0, n), summon: { zodiac: '용', element: '목' } });
          }, { members, n });
          // The heading loads its own font subset; measure after that, so the three runs compare the same page.
          await page.evaluate(async () => { document.body.offsetHeight; await document.fonts.ready; scrollTo(0, document.documentElement.scrollHeight); });
          const button = page.locator('[data-act="openBoard"]');
          assert.equal(await button.isDisabled(), n < 2);
          assert.equal(await button.evaluate(el => el.disabled), false, 'native disabled 금지');
          if (n < 2) {
            await button.evaluate(el => el.click());
            await button.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Space');
            assert.equal(await page.evaluate(() => window.opens), 0);
            const id = await button.getAttribute('aria-describedby');
            assert.ok(id); assert.equal(await page.locator('#' + id).textContent(), d.party.needTwo);
          } else { await button.click(); assert.equal(await page.evaluate(() => window.opens), 1); }
          const row = await page.evaluate(() => {
            const b = document.querySelector('[data-act="openBoard"]'), dock = b.parentElement, r = dock.getBoundingClientRect();
            const controls = [...document.querySelectorAll('#surface button')].filter(el => el.getBoundingClientRect().height > 0);
            const toggle = document.querySelector('[data-act="toggleSpicy"]').getBoundingClientRect();
            return { overflow: document.documentElement.scrollWidth > innerWidth, dock: { x:r.x,y:r.y,w:r.width,h:r.height,b:r.bottom },
              lastBottom: toggle.bottom,buttonH:b.getBoundingClientRect().height, small:controls.filter(el=>el.getBoundingClientRect().height<48).map(el=>el.dataset.act),
              disabled:b.getAttribute('aria-disabled'), described:b.getAttribute('aria-describedby'), codeSize:getComputedStyle(document.querySelector('[data-role="roomCode"]')).fontSize };
          });
          rows.push({ width, n, ...row });
          assert.equal(row.overflow, false); assert.deepEqual(row.small, []);
          assert.equal(row.dock.b, 788); assert.ok(row.buttonH >= 56);
          assert.ok(row.lastBottom <= row.dock.y, '토글이 독에 덮이지 않는다');
          assert.equal(row.codeSize, width === 360 ? '36px' : '40px');
          if (run === 0) await page.screenshot({ path: resolve(OUT, `host-${lang}-${width}-${n}.png`) });
        }
        await page.evaluate(members => { host.update({ members: members.slice(0, 2) }); }, members);
        assert.equal(await page.locator('[data-act="openBoard"]').getAttribute('aria-disabled'), 'false');
        await page.evaluate(members => { host.update({ members: members.slice(0, 1) }); }, members);
        assert.equal(await page.locator('[data-act="openBoard"]').getAttribute('aria-disabled'), 'true');
        for (const waiting of [true, false]) {
          await page.evaluate(({ members, waiting }) => { document.querySelector('#surface').innerHTML = room.joinWaitingHtml({ members: members.slice(0, 2), waiting }); }, { members, waiting });
          const status = page.locator('[data-role="joinStatus"]');
          assert.equal(await status.count(), waiting ? 1 : 0);
          if (waiting) { assert.equal(await status.getAttribute('role'), null); assert.equal(await status.evaluate(el => el.closest('[aria-live]').getAttribute('aria-live')), 'off'); assert.equal(await status.textContent(), shown(lang, 'join.tauntLine')); }
          assert.ok((await page.locator('[data-act="openBoard"]').boundingBox()).height >= 52);
        }
      }
      runs.push(rows);
    }
    assert.deepEqual(runs[1], runs[0]); assert.deepEqual(runs[2], runs[0]);
    raw.push({ lang, runs });
  }
  writeFileSync(resolve(OUT, 'measurements.json'), JSON.stringify(raw, null, 2) + '\n');
});

test('ROOM-3b an unchanged room check keeps the roster rows; a join rebuilds them', async t => {
  const { page } = await session(t, 'ko');
  const out = await page.evaluate((members) => {
    const host = room.mountRoomWaiting(document.querySelector('#surface'), { code: '482619', members: members.slice(0, 2) });
    const list = document.querySelector('[data-region="roster"]');
    const count = document.querySelector('[data-region="count"]');
    const before = [...list.children], countText = count.firstChild;
    host.update({ members: members.slice(0, 2) });
    const same = before.every((row, i) => list.children[i] === row) && list.children.length === before.length && count.firstChild === countText;
    host.update({ members: members.slice(0, 3) });
    return { same, rows: list.children.length - before.length, newName: list.textContent.includes(members[2].name), count: count.textContent, want: room.t('party.rosterCount', { count: 3 }) };
  }, members);
  assert.equal(out.same, true);
  assert.equal(out.rows, 1);
  assert.equal(out.newName, true);
  assert.equal(out.count, out.want);
});

test('ROOM-4 실제 호스트 함수: 첫 로딩부터 aria 잠금, 기존 2500ms·최소 2명·복귀 경로 보존', async t => {
  const { page } = await session(t, 'ko');
  for (const source of [app, readFileSync(resolve(ROOT, 'web/join.js'), 'utf8')]) {
    assert.match(source, /const MIN_BOARD_MEMBERS = 2;/);
    assert.match(source, /const POLL_INTERVAL_MS = 2500;/);
  }
  await page.evaluate(src => {
    const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; };
    const deps = { el, ...room, _partyLiveRoom: null, isSpicyOptedOut: () => false, SPICY_INITIAL: false, flag: () => false,
      ConnectionBanner: () => ({ el: el('div'), hide() {}, show() {} }),
      setCleanup() {}, chainCleanup() {}, renderQrTo() {}, joinUrlFor: () => '', POLL_INTERVAL_MS: 2500, MIN_BOARD_MEMBERS: 2,
      friendJoinSound: () => () => {}, playSound: () => false, // 0574: no sound in this test
      OFFLINE_FAIL_THRESHOLD: 3, getRoom() {}, startPolling: (_fn, opts) => { window.pollOptions = opts; return { stop() {}, poke() {} }; },
      toPartyRosterMembers: (ms, hostId) => ms.map(m => ({ initial: m.nickname[0], name:m.nickname, isHost:m.id === hostId })),
    };
    const surface = document.querySelector('#surface'); surface.className = '';
    new Function(...Object.keys(deps), `${src};mountHostRoom(document.querySelector('#surface'), 'room-fixed', '482619');`)(...Object.values(deps));
  }, functionSource('mountHostRoom'));
  const button = page.locator('[data-act="openBoard"]');
  assert.equal(await button.evaluate(el => el.disabled), false);
  assert.equal(await button.getAttribute('aria-disabled'), 'true');
  await button.evaluate(el => el.click()); assert.equal(new URL(page.url()).hash, '');
  for (const n of [1, 2, 1, 2]) {
    await page.evaluate(n => pollOptions.onUpdate({ id:'room-fixed', hostId:'host', members: [{id:'host',nickname:'민아'}, {id:'guest',nickname:'태호'}].slice(0,n) }), n);
    assert.equal(await button.getAttribute('aria-disabled'), n < 2 ? 'true' : 'false');
    assert.equal(await page.locator('[data-role="needTwo"]').isHidden(), n >= 2);
  }
  assert.equal(await page.evaluate(() => pollOptions.intervalMs), 2500);
  await button.click(); assert.equal(new URL(page.url()).hash, '#/board');
});

test('ROOM-5 정본 CSS 대조: 8a 모든 상태의 색·글자·터치, ko/vi 360/390/1280', async t => {
  const canon = readFileSync(resolve(ROOT, 'tests/fixtures/design/RC39/RC39-room-states.dc.html'), 'utf8'), raw = [];
  for (const lang of ['ko', 'vi']) {
    const { page } = await session(t, lang), runs = [];
    await page.evaluate(canon => {
      const parsed = new DOMParser().parseFromString(canon, 'text/html'), frame = document.createElement('iframe');
      frame.id = 'canon'; frame.style.display = 'none'; document.body.append(frame);
      const d = frame.contentDocument; d.open(); d.write('<html><head></head><body></body></html>'); d.close();
      for (const style of parsed.querySelectorAll('style')) d.head.append(d.importNode(style, true));
    }, canon);
    for (let run = 0; run < 3; run++) {
      const rows = [];
      for (const width of [360, 390, 1280]) {
        await page.setViewportSize({ width, height:844 });
        for (const state of ['idle','busy','failed','rate']) {
          const row = await page.evaluate(({ state }) => {
            const c = { hostInitial:'민', hostName:'민아', hostBirth:'1994. 07. 22', creating:state === 'busy', error:state === 'failed' ? room.t('party.createFailed') : state === 'rate' ? room.t('error.rateLimited') : '' };
            document.querySelector('#surface').innerHTML = room.roomCreateHtml(c);
            const props = ['backgroundColor','color','fontSize','fontWeight','lineHeight','borderRadius','borderTopColor','borderTopWidth','minHeight','paddingTop','paddingRight','paddingBottom','paddingLeft','columnGap'];
            const css = el => Object.fromEntries(props.map(k => [k, getComputedStyle(el)[k]]));
            const canonical = (cls) => { const d = document.querySelector('#canon').contentDocument, e = d.createElement('div'); e.className = cls; d.body.append(e); const s = d.defaultView.getComputedStyle(e), r = Object.fromEntries(props.map(k => [k,s[k]])); e.remove(); return r; };
            return { state, hint:css(document.querySelector('.room-create__hint')), hintCanon:canonical('hnt'),
              create:css(document.querySelector('[data-act="create"]')), createCanon:canonical(state === 'busy' ? 'ctw off' : 'ctw'),
              note:css(document.querySelector('[data-role="createStatus"]')), noteCanon:canonical('stt'),
              overflow:document.documentElement.scrollWidth>innerWidth,
              small:[...document.querySelectorAll('#surface button')].filter(el=>{
                const r=el.getBoundingClientRect(), hit=getComputedStyle(el,'::after');
                return Math.max(r.height,parseFloat(hit.minHeight)||0)<48 || Math.max(r.width,parseFloat(hit.minWidth)||0)<48;
              }).map(el=>el.dataset.act),
              joinHeight:document.querySelector('[data-act="joinCode"]').getBoundingClientRect().height,
              headPadding:getComputedStyle(document.querySelector('.room-create__head')).paddingTop,
              bodyPadding:getComputedStyle(document.querySelector('.room-create__body')).paddingLeft };
          }, { state });
          rows.push({ width, ...row });
          assert.equal(row.overflow, false); assert.deepEqual(row.small, []); assert.ok(row.joinHeight >= 52);
          for (const key of ['color','fontSize','lineHeight']) assert.equal(row.hint[key], row.hintCanon[key], `hint ${key}`);
          for (const key of ['backgroundColor','color','fontSize','fontWeight','minHeight','borderRadius']) assert.equal(row.create[key], row.createCanon[key], `create ${state} ${key}`);
          for (const key of ['backgroundColor','color','fontSize','lineHeight','borderRadius','borderTopColor','borderTopWidth','paddingTop','paddingRight','paddingBottom','paddingLeft','columnGap']) assert.equal(row.note[key], row.noteCanon[key], `note ${key}`);
          assert.equal(row.bodyPadding, width === 360 ? '20px' : '24px');
          if (width === 360) assert.equal(row.headPadding, '22px');
          if (run === 0) await page.screenshot({ path:resolve(OUT, `create-${state}-${lang}-${width}.png`) });
        }
      }
      runs.push(rows);
    }
    assert.deepEqual(runs[1],runs[0]); assert.deepEqual(runs[2],runs[0]); raw.push({lang,runs});
  }
  writeFileSync(resolve(OUT, 'create-measurements.json'), JSON.stringify(raw,null,2)+'\n');
});

test('ROOM-6 6b·5b 정본 계산 스타일·PC 독 폭·생성 진행 status·판독기 관측', async t => {
  const { page } = await session(t, 'ko');
  const canon = readFileSync(resolve(ROOT, 'tests/fixtures/design/RC39/RC39-room-states.dc.html'), 'utf8');
  const { extractMarkupBlocks, findMismatches } = await import('../tools/markup-wellformed.mjs');
  for (const file of ['room-create','room-waiting','join-waiting']) {
    const blocks = extractMarkupBlocks(readFileSync(resolve(ROOT, `web/screens/${file}.js`), 'utf8'));
    assert.ok(blocks.length > 0, `${file}: 판독기 관측 0 금지`);
    for (const { body } of blocks) assert.deepEqual(findMismatches(body), [], file);
  }
  await page.evaluate(canon => {
    const styles = new DOMParser().parseFromString(canon, 'text/html').querySelectorAll('style'), f = document.createElement('iframe');
    f.style.display='none'; document.body.append(f); const d=f.contentDocument;
    for (const s of styles) d.head.append(d.importNode(s,true));
    window.canonCss = (cls, keys) => { const e=d.createElement('div');e.className=cls;d.body.append(e);const s=d.defaultView.getComputedStyle(e),r=Object.fromEntries(keys.map(k=>[k,s[k]]));e.remove();return r; };
  }, canon);
  for (const width of [360,390,1280]) for (const n of [1,2]) {
    await page.setViewportSize({width,height:844});
    const row = await page.evaluate(({members,n}) => {
      document.querySelector('#surface').innerHTML=room.roomWaitingHtml({code:'482619',members:members.slice(0,n)});
      const groups=[['.room-waiting__hint','hnt',['fontSize','lineHeight','color']],['.room-waiting__open',n===1?'cta off':'cta',['backgroundColor','color','borderTopWidth','borderTopColor','fontSize','fontWeight','minHeight']],['.room-waiting__dock','dock',['backgroundColor','borderTopWidth','borderTopColor','paddingTop','paddingBottom','rowGap']]];
      const measurements=groups.map(([sel,cls,keys])=>{const s=getComputedStyle(document.querySelector(sel));return {sel,actual:Object.fromEntries(keys.map(k=>[k,s[k]])),canonical:canonCss(cls,keys)};});
      return { measurements, dockWidth:document.querySelector('.room-waiting__dock').getBoundingClientRect().width, frameWidth:document.querySelector('.tabbar').getBoundingClientRect().width };
    },{members,n});
    assert.equal(row.dockWidth,row.frameWidth, '독과 탭바 폭 정합');
    for(const m of row.measurements) assert.deepEqual(m.actual,m.canonical,m.sel);
    // Mock 167 (newer than the old status pill): the line sits in Yeona's own bubble, with no box of its own.
    const guest = await page.evaluate(() => {
      document.querySelector('#surface').innerHTML=room.joinWaitingHtml({members:[],waiting:true});
      const bg = (sel) => getComputedStyle(document.querySelector(sel)).backgroundColor;
      return { status: bg('[data-role="joinStatus"]'), bubble: bg('.jw-talk') };
    });
    assert.equal(guest.status,'rgba(0, 0, 0, 0)');
    assert.notEqual(guest.bubble,'rgba(0, 0, 0, 0)');
  }
  await page.evaluate(()=>{document.querySelector('#surface').innerHTML=room.roomCreateHtml({creating:true});});
  assert.equal(await page.locator('[data-act="create"] [role="status"]').count(),1);
});
