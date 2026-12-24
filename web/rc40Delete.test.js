/** RC40 QA2-DELETE-9c-R1: 실제 DOM + 격리 context + 파일/목 API만(서버/DB 0).
 * 원자료 = delete/{before-result,phase,result,render}.json + PNG 16장(360/390×light/dark×4).
 * 날짜/anonId/사람/locale 고정. 렌더 원자료 N3 전체 비교, PNG는 개수/치수만 확인한다
 * (폰트 래스터 차이 때문에 픽셀 바이트 비교 제외). OS 키보드/낭독기/원어민은 관측 밖.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fixedContextOptions, fixClock } from '../tools/harness-clock.mjs';
import { stillPage } from './stillHarness.js';

const ROOT = new URL('../', import.meta.url);
const OUT = new URL('_workspace/design/RC40/delete/', ROOT);
const BEFORE = process.env.RC40_DELETE_BEFORE === '1';
const dict = Object.fromEntries(await Promise.all(['ko', 'vi'].map(async lang => [lang, JSON.parse(await readFile(new URL(`i18n/${lang}.json`, ROOT), 'utf8'))])));
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.woff2':'font/woff2' };
const old = { '/web/app.js':'app.js.txt', '/public/assets/base.css':'base.css.txt', '/web/ui/feedback/confirmDialog.js':'confirmDialog.js.txt' };
const LONG = '아주긴이름으로저장한친구민아와함께한기록';
const people = name => [{id:'p1', nickname:name, birth:'1991-03-02', relation:'friend'}, {id:'p2', nickname:'서연', birth:'1990-05-17', relation:'work'}];
await mkdir(OUT, {recursive:true});
async function save(name, value) { await writeFile(new URL(name + '.json', OUT), JSON.stringify(value, null, 2) + '\n'); }
async function launch() {
  const tmp = fileURLToPath(new URL('tmp/', OUT)); await mkdir(tmp, {recursive:true});
  const prev = {TEMP:process.env.TEMP, TMP:process.env.TMP};
  process.env.TEMP = tmp; process.env.TMP = tmp;
  try { return await chromium.launch({downloadsPath:tmp}); }
  finally { for (const [k,v] of Object.entries(prev)) { if(v===undefined) delete process.env[k]; else process.env[k]=v; } }
}
async function session(browser, scope, {width=390, height=844, theme='light', lang='ko', name='민아'}={}) {
  const context = await browser.newContext(fixedContextOptions({viewport:{width,height}, colorScheme:theme, serviceWorkers:'block'}));
  await stillPage(context);
  await fixClock(context);
  const api = [], errors = [];
  await context.route('**/*', async route => {
    const u = new URL(route.request().url());
    if(u.origin !== 'http://delete.test') return route.abort();
    if(u.pathname === '/public/config.js') return route.fulfill({contentType:MIME['.js'], body:'window.LUMI_CONFIG = {};'});
    if(u.pathname.startsWith('/api/')) {
      api.push({path:u.pathname, action:u.searchParams.get('action'), method:route.request().method(), body:route.request().postData()});
      return route.fulfill({json:{ok:true,people:[]}});
    }
    assert.match(u.pathname, /^\/(?:public|web|engine|i18n|locale|content)\/[\w./-]+$/);
    assert.ok(!u.pathname.split('/').includes('..'));
    const source = BEFORE && old[u.pathname] ? new URL('before/' + old[u.pathname], OUT) : new URL(u.pathname.slice(1), ROOT);
    try {
      let body = await readFile(source);
      const hooks = u.pathname === '/web/savedPeople.js' ? ['export function savePerson(input = {}, opts = {}) {', 'export function deletePerson(id) {'] : u.pathname === '/web/app.js' ? ['function clearAllLocal() {'] : [];
      for(const hook of hooks) {
        const src=body.toString(), at=src.indexOf(hook), brace=at+hook.length-1;
        assert.ok(at>=0 && src.indexOf(hook,at+1)<0,`계측 선언 1/1: ${hook}`);
        body=Buffer.from(src.slice(0,brace+1)+` globalThis.__deleteCalls.push(${JSON.stringify(hook)});`+src.slice(brace+1));
      }
      return route.fulfill({body, contentType:MIME[extname(u.pathname)] || 'application/octet-stream'});
    }
    catch(e) { if(e.code !== 'ENOENT') throw e; return route.fulfill({status:404,body:''}); }
  });
  await context.addInitScript(({lang, rows}) => {
    // This test locks the confirm wording without the card collection; v2Keep has its own wording and test.
    const seed = {'lumi:flagOverrides':'{"v2Keep":false,"ageOneTap":false}','lumi:lang':lang,'lumi:anonId':'rc40-delete-fixed', 'lumi:ageConfirmed':'1', 'lumi:selfBirth':'1985-03-02', 'lumi:selfName':'미영', 'lumi:selfHour':'0', 'lumi:selfGender':'F', 'lumi:people':JSON.stringify(rows), 'other:keep':'untouched', 'lumiOther:keep':'untouched'};
    // 각 저장 가족 + 아직 모르는 lumi 키도 전체 삭제 범위에 속한다.
    for(const family of ['report','ritual','journal','history','pin','action','plan','partnerHour','callName','cache','unknown']) seed[`lumi:${family}:rc40-fixture`] = 'fixture';
    for(const [k,v] of Object.entries(seed)) localStorage.setItem(k,v);
    globalThis.__storageCalls = [];
    globalThis.__deleteCalls = [];
    for(const method of ['setItem','removeItem','clear']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function(...args) {
        if(this === localStorage) globalThis.__storageCalls.push([method,...args]);
        return original.apply(this,args);
      };
    }
  }, {lang, rows:people(name)});
  const page = await context.newPage();
  page.setDefaultTimeout(30000); page.setDefaultNavigationTimeout(45000);
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://delete.test/public/index.html#/people');
  await page.locator('nav a[href="#/settings"]').waitFor();
  if(scope === 'all') await page.locator('nav a[href="#/settings"]').click();
  else await page.evaluate(() => {location.hash = '#/people/p1';});
  const entry = page.locator(scope === 'all' ? '[data-row="delete"]' : '.person-delete-btn');
  await entry.waitFor();
  await page.waitForLoadState('networkidle'); // 초기 팩 캐시 쓰기를 삭제 행동과 분리해 끝까지 기다린다.
  await page.evaluate(() => {globalThis.__storageCalls = []; globalThis.__deleteCalls = [];}); api.length = 0;
  return {context,page,api,errors,entry,lang,scope};
}
async function storage(page) { return page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k,localStorage.getItem(k)]))); }
async function enter(s) {
  await s.entry.click();
  if(BEFORE && s.scope === 'all') await s.page.locator('[data-slot="delete"] button').click();
  assert.equal(await s.page.locator('[role="dialog"]').count(), 1, '행 1회 → 확인창 바로 진입');
}
async function clean(s) { await s.context.close(); assert.deepEqual(s.errors, [], 'pageerror 0'); }

test('RC40 삭제 진입·취소·ESC·dim·뒤로: 저장 변화/호출/API 쓰기 0, 초점 복원', async () => {
  const browser = await launch(), results = [];
  try {
    for(const scope of ['person','all']) for(const action of ['entry','cancel','escape','dim','back']) {
      const s = await session(browser, scope);
      try {
        const before = await storage(s.page), hash = await s.page.evaluate(() => location.hash);
        await enter(s);
        assert.deepEqual(await storage(s.page), before, '진입만으로 값/키 변화 0');
        const text = await s.page.locator('[role="dialog"]').innerText(), d = dict[s.lang];
        assert.ok(text.includes(scope === 'all' ? d.settings.deleteConfirm : d.personDetail.deleteConfirm.replace('{name}', '민아')));
        if(action !== 'entry') {
          if(action === 'cancel') await s.page.locator('.feedback-dialog__cancel').click();
          if(action === 'escape') await s.page.keyboard.press('Escape');
          if(action === 'dim') await s.page.locator('.feedback-scrim').click({position:{x:2,y:2}});
          if(action === 'back') await s.page.goBack();
          await s.page.locator('[role="dialog"]').waitFor({state:'detached'});
          assert.equal(await s.entry.evaluate(e => e === document.activeElement), true, '진입행 초점 복원');
          assert.equal(await s.page.evaluate(() => location.hash), hash, '라우트 유지');
          assert.equal(await s.page.evaluate(() => document.body.style.overflow), '', '스크롤 잠금 해제');
        }
        assert.deepEqual(await storage(s.page), before);
        const calls=await s.page.evaluate(() => globalThis.__storageCalls);
        // safeStorage 가 매번 수행하는 기존 임시 가용성 probe 1종만 별도 기록. 저장 데이터는 제외 0.
        assert.deepEqual(calls.filter(c => c[1] !== '__lumi_probe__'), [], '데이터 쓰기/삭제 시도 0');
        assert.deepEqual(await s.page.evaluate(() => globalThis.__deleteCalls), [], '저장/삭제 함수 진입 0');
        assert.deepEqual(s.api.filter(r => ['create','delete','upgrade'].includes(r.action)), [], '저장/삭제 API 0');
        results.push({scope,action,before,after:await storage(s.page),calls,api:s.api});
      } finally { await clean(s); }
    }
    await save('phase',results);
  } finally { await browser.close(); }
});

test('RC40 삭제 결과: 확정에서만 기존과 같은 키 집합·값·대상 API', async () => {
  const browser = await launch(), results = [];
  try {
    for(const scope of ['person','all']) {
      const s = await session(browser,scope);
      try {
        const before = await storage(s.page); await enter(s);
        await s.page.locator('.feedback-dialog__confirm').click();
        await s.page.locator('[role="dialog"]').waitFor({state:'detached'});
        await s.page.locator(scope === 'all' ? '.onboarding-profile' : '.people-header').waitFor();
        const after = await storage(s.page);
        if(scope === 'all') assert.deepEqual(after, Object.fromEntries(Object.entries(before).filter(([k]) => !k.startsWith('lumi:'))));
        else assert.deepEqual(after, {...before, 'lumi:people':JSON.stringify(people('민아').slice(1))});
        const writes = s.api.filter(r => r.action === 'delete');
        assert.deepEqual(writes.map(r => JSON.parse(r.body).id).sort(), scope === 'all' ? ['p1','p2'] : ['p1']);
        assert.ok(writes.every(r => r.action === 'delete' && JSON.parse(r.body).ownerId === 'rc40-delete-fixed'));
        results.push({scope,before,after,removed:Object.keys(before).filter(k => !(k in after)),added:Object.keys(after).filter(k => !(k in before)),changed:Object.keys(after).filter(k => k in before && after[k] !== before[k]),writes});
      } finally { await clean(s); }
    }
    await save(BEFORE ? 'before-result' : 'result', results);
    if(process.env.RC40_DELETE_COMPARE === '1') assert.deepEqual(results, JSON.parse(await readFile(new URL('before-result.json',OUT),'utf8')), '수정 전 실제 DOM 삭제 결과와 전후 키/값/API 일치');
  } finally { await browser.close(); }
});

test('RC40 짧은 화면 내부 스크롤·초점 트랩, 기본 확인창 모양/해제 보존', async () => {
  const browser=await launch();
  try {
    const s=await session(browser,'person',{width:360,height:430,name:LONG.repeat(12)});
    try {
      const before=await storage(s.page); await enter(s);
      let m=await measure(s.page);
      assert.ok(m.card.height<=430*.8 && m.scrollHeight>m.clientHeight, '80% 상한 + 실제 내부 넘침');
      await s.page.locator('.feedback-dialog__confirm').focus(); await s.page.keyboard.press('Tab');
      assert.equal(await s.page.locator('.feedback-dialog__cancel').evaluate(e => e===document.activeElement),true);
      await s.page.keyboard.press('Shift+Tab');
      assert.equal(await s.page.locator('.feedback-dialog__confirm').evaluate(e => e===document.activeElement),true);
      await s.page.locator('.feedback-dialog__cancel').click();
      await s.page.locator('[role="dialog"]').waitFor({state:'detached'});
      assert.deepEqual(await storage(s.page),before);
      for(const destructive of [false,true]) {
        await s.entry.focus();
        await s.page.evaluate(async destructive => {
          const {confirmDialog}=await import('/web/ui/feedback/confirmDialog.js');
          const {t:translate}=await import('/web/i18nClient.js');
          globalThis.__defaultDialog=confirmDialog({title:translate('people.delete'),body:translate('settings.deleteConfirm'),cancelLabel:translate('common.cancel'),confirmLabel:translate('settings.deleteConfirmYes'),destructive});
        },destructive);
        m=await measure(s.page);
        assert.equal(await s.page.locator('.feedback-dialog--delete').count(),0);
        assert.equal(m.card.overflow,'visible'); assert.equal(m.maxHeight,'none'); assert.equal(m.actions.gap,'12px');
        assert.equal(await s.page.locator('.feedback-dialog__confirm').evaluate((e,d) => e.classList.contains(d?'feedback-dialog__confirm--destructive':'btn--primary'),destructive),true);
        await s.page.keyboard.press('Escape');
        await s.page.locator('[role="dialog"]').waitFor({state:'detached'});
        assert.equal(await s.page.evaluate(() => globalThis.__defaultDialog),false);
        assert.equal(await s.entry.evaluate(e => e===document.activeElement),true);
      }
      await save('scroll-default',{before,after:await storage(s.page),defaultAppearance:m});
    } finally {await clean(s);}
  } finally {await browser.close();}
});

async function measure(page) {
  return page.locator('.feedback-dialog').evaluate(card => {
    const style = e => {const s=getComputedStyle(e), r=e.getBoundingClientRect(); return {width:r.width,height:r.height,font:s.fontSize,line:s.lineHeight,color:s.color,bg:s.backgroundColor,border:s.borderTopWidth,padding:s.padding,gap:s.gap,radius:s.borderTopLeftRadius,overflow:s.overflowY,whiteSpace:s.whiteSpace,textOverflow:s.textOverflow};};
    return {card:style(card),title:style(card.querySelector('h2')),body:card.querySelector('p') && style(card.querySelector('p')),actions:style(card.querySelector('.feedback-dialog__actions')),cancel:style(card.querySelector('.feedback-dialog__cancel')),confirm:style(card.querySelector('.feedback-dialog__confirm')),maxHeight:getComputedStyle(card).maxHeight,scrollHeight:card.scrollHeight,clientHeight:card.clientHeight,overflowX:card.scrollWidth>card.clientWidth,text:card.innerText};
  });
}
test('RC40 삭제 시안 360/390 × light/dark × 사람/긴이름/전체/vi: N3 실측·캡처', async () => {
  const browser=await launch(), all=[];
  try {
    for(let repeat=0;repeat<3;repeat++) {
      const rows=[];
      for(const width of [360,390]) for(const theme of ['light','dark']) for(const sample of ['person','long','all','vi']) {
        const scope = ['all','vi'].includes(sample) ? 'all':'person';
        const s=await session(browser,scope,{width,theme,lang:sample==='vi'?'vi':'ko',name:sample==='long'?LONG:'민아'});
        try {
          await enter(s); await s.page.evaluate(() => document.fonts.ready);
          const m=await measure(s.page);
          assert.equal(await s.page.locator('.feedback-dialog__confirm').evaluate(e => e.classList.contains('btn--ghost')),true);
          assert.equal(m.card.width,280); assert.equal(m.card.radius,'28px'); assert.equal(m.card.padding,'24px 16px 16px'); assert.equal(m.card.gap,'12px');
          assert.equal(m.maxHeight,'80%'); assert.equal(m.card.overflow,'auto'); assert.ok(m.card.height<=844*.8);
          assert.equal(m.actions.gap,'8px');
          for(const b of [m.cancel,m.confirm]) { assert.ok(b.height>=48 && b.width>=48); assert.equal(b.font,'14px'); assert.equal(b.line,'18px'); assert.equal(b.whiteSpace,'normal'); }
          assert.equal(m.confirm.bg,m.card.bg); assert.notEqual(m.cancel.bg,m.card.bg);
          assert.equal(m.overflowX,false); assert.ok(!m.text.includes('…'));
          if(sample==='long') assert.ok(m.text.includes(LONG));
          rows.push({width,theme,sample,...m});
          if(repeat===0) await s.page.screenshot({path:fileURLToPath(new URL(`${sample}-${width}-${theme}.png`,OUT))});
        } finally { await clean(s); }
      }
      all.push(rows); await save('render',all);
      if(repeat) assert.deepEqual(rows,all[0],`원자료 전체 ${repeat+1}/3 동일`);
    }
  } finally { await browser.close(); }
});
