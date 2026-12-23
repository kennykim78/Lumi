/** 묶음 나 2차. 원자료=node:test stdout + fix-b2-browser JSON.
 * 실제 Chromium/앱 모듈, 요청은 파일·목 응답으로만 처리(서버/외부 접속 0).
 * 고정: 날짜, anonId, 사람, 방, 언어, viewport. CSS·실서버·실기기 공유는 판정하지 않는다.
 * B2_BEFORE=1은 편집 전 파일 사본을 같은 측정기로 실행한다. 소스 파싱/함수 추출 없음.
 */
import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const BEFORE = process.env.B2_BEFORE === '1';
const OUT = resolve(ROOT, '_workspace/qa2-1127/fix-b2-browser', BEFORE ? 'before' : 'after');
mkdirSync(OUT, { recursive: true });
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css', '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2' };
const ROOM = { id:'b2-room', code:'123456', hostId:'host', kind:'party', country:'KR', locale:'ko', createdAt:1795748400, ttl:21600, opened:true, closeFriends:false,
  members:[{ id:'host', nickname:'지수', birth:'1985-05-20' }, { id:'guest', nickname:'민아', birth:'1991-03-02' }] };
async function session(t, lang = 'ko') {
  const prior = { TEMP:process.env.TEMP, TMP:process.env.TMP };
  process.env.TEMP = OUT; process.env.TMP = OUT;
  let browser;
  try { browser = await chromium.launch({ channel:'chrome', headless:true }); }
  finally { for(const [k,v] of Object.entries(prior)) { if(v === undefined) delete process.env[k]; else process.env[k] = v; } }
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport:{width:360,height:800}, locale:lang === 'ko' ? 'ko-KR' : 'vi-VN', timezoneId:'Asia/Seoul', serviceWorkers:'block', reducedMotion:'reduce' });
  const control = { offline:false, calls:[], errors:[] };
  await context.route('**/*', async route => {
    const u = new URL(route.request().url());
    if (u.origin !== 'http://yeona.test') return route.abort();
    if (u.pathname === '/public/config.js') return route.fulfill({contentType:MIME['.js'],body:'window.LUMI_CONFIG = {};'});
    if (u.pathname.startsWith('/api/')) {
      control.calls.push(u.pathname + u.search);
      if(control.offline) return route.abort('internetdisconnected');
      const action = u.searchParams.get('action');
      return route.fulfill({json:u.pathname.endsWith('room.php') ? (action === 'get' ? ROOM : {roomId:ROOM.id,code:ROOM.code,memberId:'guest',ok:true}) : {people:[]}});
    }
    const file = resolve(ROOT, '.' + decodeURIComponent(u.pathname));
    if(!file.startsWith(ROOT) || !['public','web','engine','i18n','content','locale'].includes(file.slice(ROOT.length).split(sep)[0])) return route.abort();
    const old = resolve(ROOT, '_workspace/qa2-1127/fix-b2-before', u.pathname.slice(1) + '.txt');
    try {
      let body = readFileSync(BEFORE && existsSync(old) ? old : file);
      // 테스트 표면만 노출. 앱 동작·의존성은 실제 모듈을 쓴다.
      if(u.pathname === '/web/app.js') body = body.toString() + '\nglobalThis.__B2 = { renderHistory, renderBoardRoute, renderReportArchive, personHourUpgrade, mountHostRoom, setActiveParty, shareInviteLink, mountInviteLink };';
      return route.fulfill({body:earlierTodayConfig(file,body),contentType:MIME[extname(file)] || 'application/octet-stream'});
    } catch { return route.fulfill({status:404,body:''}); }
  });
  await context.addInitScript(({lang}) => {
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    const RealDate = Date;
    globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : ['2026-11-27T03:00:00Z'])); } static now(){ return +new RealDate('2026-11-27T03:00:00Z'); } };
    for(const [k,v] of Object.entries({'lumi:lang':lang,'lumi:anonId':'anon_fix_b2','lumi:selfBirth':'1985-05-20','lumi:selfName':'지수','lumi:ageConfirmed':'1','lumi:people':'[]'})) localStorage.setItem(k,v);
  }, {lang});
  const page = await context.newPage();
  page.on('pageerror', e => control.errors.push(e.message));
  page.setDefaultTimeout(10000);
  await page.goto('http://yeona.test/public/index.html#/settings');
  await page.waitForFunction(() => !!globalThis.__B2);
  await page.locator('[data-row="name"]').waitFor();
  return {page,control};
}
async function mount(page, fn, args=[]) {
  await page.evaluate(({fn,args}) => {
    const old = document.getElementById('b2-fixture'); if(old) old.remove();
    const root = document.createElement('section'); root.id='b2-fixture'; document.body.prepend(root);
    root.appendChild(globalThis.__B2[fn](...args));
  }, {fn,args});
  return page.locator('#b2-fixture');
}
async function evidence(page, name) {
  const state = await page.evaluate(() => ({hash:location.hash,text:document.body.innerText,buttons:[...document.querySelectorAll('button')].map(b=>({text:b.textContent,disabled:b.disabled})),links:[...document.querySelectorAll('a')].map(a=>({text:a.textContent,href:a.getAttribute('href')}))}));
  writeFileSync(resolve(OUT,name+'.json'),JSON.stringify(state,null,2)+'\n');
  if(process.env.B2_CAPTURE === '1') await page.screenshot({path:resolve(OUT,name+'.png'),fullPage:true});
  return state;
}

test('B2 2-9 손님 보드 주 버튼은 공유 동작을 설명', async t => {
  const {page} = await session(t);
  await page.goto('http://yeona.test/public/join.html?room=b2-room');
  await page.locator('[data-role="birth"]').fill('19910302');
  await page.locator('[data-act="join"]').click();
  await page.getByRole('button',{name:'기다리면서 함께노는 궁합 볼게요',exact:true}).click();
  await page.getByRole('button',{name:'결과 공유하기',exact:true}).waitFor().catch(async e => { await evidence(page,'guest-share-failed');throw e; });
  const s = await evidence(page,'guest-share');
  assert.ok(!s.buttons.some(x=>x.text==='우리도 해보기'));
});
test('B2 2-10 저장 후보는 호스트 제외 + 저장 전 제목', async t => {
  const {page} = await session(t);
  await page.evaluate(() => { __B2.setActiveParty('b2-room','123456'); });
  const root = await mount(page,'renderBoardRoute');
  await root.getByRole('heading',{name:'함께한 사람 저장하기'}).waitFor();
  const section = root.getByRole('heading',{name:'함께한 사람 저장하기'}).locator('..');
  const text = await section.innerText();
  assert.ok(text.includes('민아')); assert.ok(!text.includes('지수'));
  await evidence(page,'save-people');
});
test('B2 2-7 짝 합류 이름은 선택 표시와 자연스러운 예시', async t => {
  const {page} = await session(t);
  const r = await page.evaluate(async () => {
    const {guestJoinView} = await import('/web/screens/v2-room-view.js');
    const {birthErrorLabels} = await import('/web/ui/birthField.js');
    const {t} = await import('/web/i18nClient.js');
    const view = guestJoinView({hostName:'지수',today:'2026-11-27',pickerLabels:birthErrorLabels(t,{selfMinAge:()=>15}),onJoin(){}});
    return {label:view.el.querySelector('#v2r-guest-name').getAttribute('aria-label'),hint:view.el.querySelector('#v2r-guest-name').placeholder};
  });
  assert.match(r.label,/선택/); assert.equal(r.hint,'예) 민아');
});
test('B2 2-4 미달 입력은 disabled, 연 선택은 빈칸 아님, 고치면 활성', async t => {
  const {page} = await session(t);
  await page.goto('http://yeona.test/public/join.html?room=b2-room');
  const birth = page.locator('[data-role="birth"]'), go=page.locator('[data-act="join"]');
  await birth.fill('20190101');
  assert.equal(await go.isDisabled(),true);
  const selected=await page.locator('.birth-picker__year').evaluate(e=>e.selectedOptions[0]?.textContent);
  assert.equal(selected,'연');
  assert.equal(await page.locator('.birth-picker__year').inputValue(),'');
  assert.equal(await birth.inputValue(),'2019.01.01');
  await evidence(page,'under-age');
  await birth.fill('20140101'); assert.equal(await go.isDisabled(),true);
  assert.match(await page.locator('#app').innerText(),/15세/);
  await birth.fill('20111128'); assert.equal(await go.isDisabled(),true);
  await birth.fill('20111127'); assert.equal(await go.isDisabled(),false);
  await birth.fill('19910302'); assert.equal(await go.isDisabled(),false);
});
test('B2 1-1 6자리 입력 오류는 4자리 연도와 8자리 예시', async t => {
  const {page} = await session(t);
  await page.goto('http://yeona.test/public/join.html?room=b2-room');
  await page.locator('[data-role="birth"]').fill('680321');
  await page.locator('[data-act="join"]').click();
  const s=await evidence(page,'birth-short');
  assert.ok(s.text.includes("태어난 해는 4자리로, 월과 일은 2자리씩 넣어 주세요. 1968년 3월 21일은 1968.03.21로 넣어요."), '완전한 생년월일 안내와 예시를 보여요');
  assert.equal(await page.locator('[data-role="birth"]').inputValue(),'6803.21');
});
test('B2 3-4 없는 기록 주소는 기록 없음 안내와 목록 복귀', async t => {
  const {page} = await session(t);
  const root=await mount(page,'renderHistory',['gone123']);
  assert.match(await root.innerText(),/이 기기에.*모임 기록.*없어요/);
  assert.equal(await root.locator('a[href="#/history"]').count(),1);
  await evidence(page,'history-missing');
});
test('B2 3-9 빈 리포트와 보드에서 기존 경로로 이동', async t => {
  const {page} = await session(t);
  let root=await mount(page,'renderReportArchive');
  assert.match(await root.innerText(),/사람.*궁합/);
  assert.equal(await root.locator('a[href="#/people"]').count(),1);
  root=await mount(page,'renderBoardRoute');
  assert.equal(await root.locator('a[href="join.html"]').count(),1);
  assert.equal(await root.locator('a[href="#/history"]').count(),1);
  await evidence(page,'empty-board');
});
test('B2 3-12 태어난 시 미선택 저장은 비활성, 숫자 선택 후 저장', async t => {
  const {page} = await session(t);
  await page.evaluate(() => {
    const person={id:'p1',nickname:'민아',birth:'1991-03-02'};
    localStorage.setItem('lumi:people',JSON.stringify([person]));
    globalThis.b2HourDone=0;
    const r=__B2.personHourUpgrade(person,()=>{globalThis.b2HourDone++;}); r.id='b2-hour'; document.body.prepend(r);
  });
  const root=page.locator('#b2-hour'),btn=root.locator('button');
  assert.equal(await btn.isDisabled(),true);
  await root.locator('select').selectOption('unknown'); assert.equal(await btn.isDisabled(),true);
  await root.locator('select').selectOption('0'); assert.equal(await btn.isDisabled(),false);
  await btn.click();
  assert.deepEqual(await page.evaluate(()=>({hour:JSON.parse(localStorage.getItem('lumi:people'))[0].birthHour,done:globalThis.b2HourDone})),{hour:0,done:1});
  await evidence(page,'hour');
});
test('B2 3-12 만세력의 원문 다음에 기존 설정 링크 제공', async t => {
  const {page}=await session(t);
  await page.evaluate(async () => {
    const {renderV2TodaySteps}=await import('/web/screens/v2-today-steps.js');
    const root=renderV2TodaySteps({id:'b2-almanac',birth:'1960-01-06'},'2026-08-05');
    root.id='b2-almanac';document.body.prepend(root);
  });
  const root=page.locator('#b2-almanac');
  await root.locator('.v2-step__next:visible').first().click();
  await root.locator('.v2-step__act:visible').first().click();
  await root.locator('.v2-step__precision').waitFor();
  assert.match(await root.locator('.v2-step__precision').innerText(),/시각에 해당하는 칸은 비워 두었어요/); // 0451③ 설명체 문구(옛: 「때가 비어」)
  assert.equal(await root.getByRole('link',{name:'설정에서 태어난 시 넣기'}).getAttribute('href'),'#/settings');
  await evidence(page,'almanac-settings');
});
test('B2 새 안내 ko/vi 쌍, 번역 표지 없음', () => {
  const keys=['birth.fillAll','share.resultCta','board.savePeopleTitle','join.nameExample','join.nameOptional','people.todayEmptyWithBirth','history.notFound','report.archive.emptyHint','report.archive.peopleCta','saju.hourSettingsCta'];
  for(const lang of ['ko','vi']) {
    const f=resolve(ROOT,BEFORE ? `_workspace/qa2-1127/fix-b2-before/i18n/${lang}.json.txt` : `i18n/${lang}.json`);
    const dict=JSON.parse(readFileSync(f,'utf8'));
    for(const key of keys) {const value=key.split('.').reduce((o,k)=>o?.[k],dict);assert.equal(typeof value,'string',lang+':'+key);assert.ok(!value.includes('[VI-TODO]'));}
  }
});
test('B2 1-4 홈 안내는 저장된 내 생일을 다시 요구하지 않음', async t => {
  const {page} = await session(t);
  await page.evaluate(() => { location.hash='#/'; });
  await page.waitForFunction(() => !document.querySelector('[data-row="name"]'));
  const s=await evidence(page,'home');
  assert.ok(!s.text.includes('내 생일을 넣고')); assert.match(s.text,/2명 이상/);
});
test('B2 4-10 대기실 통신 실패 12초 뒤에도 유지, 복구 뒤 폴링', async t => {
  const {page,control} = await session(t);
  await page.evaluate(() => { const r=document.createElement('section');r.id='b2-wait';document.body.prepend(r);__B2.setActiveParty('b2-room','123456');__B2.mountHostRoom(r,'b2-room','123456'); });
  await page.locator('#b2-wait').getByText('123456',{exact:true}).waitFor();
  control.offline=true;
  await page.waitForTimeout(12500);
  assert.equal(await page.locator('#b2-wait').getByText('123456',{exact:true}).count(),1);
  assert.ok(!(await page.locator('#b2-wait').innerText()).includes('이어서 할까요'));
  const before=control.calls.length;control.offline=false;
  await page.waitForTimeout(3500);assert.ok(control.calls.length>before);
  await evidence(page,'offline-wait');
});

test('N3 closing the share sheet copies nothing; a failed copy says so', async t => {
  const {page} = await session(t);
  const run = (kind, shareError, copyFails) => page.evaluate(async ({kind,shareError,copyFails}) => {
    const copies = [];
    Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{ throw new DOMException('x',shareError); }});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>{ if(copyFails) throw new Error('no'); copies.push(v); }}});
    document.execCommand = () => false;
    document.querySelectorAll('.toast').forEach(e=>e.remove());
    let box = null;
    if (kind === 'room') await __B2.shareInviteLink('b2-room','title');
    else {
      document.getElementById('b2-fixture')?.remove();
      box = document.createElement('div'); box.id='b2-fixture'; document.body.prepend(box);
      __B2.mountInviteLink(box,'http://yeona.test/public/join.html?x=1');
      box.querySelector('button').click();
    }
    await new Promise(r=>setTimeout(r,100));
    return { copies: copies.length, failShown: kind === 'room' ? document.body.innerText.includes('복사하지 못했어요') : !box.querySelector('[role="alert"]').hidden, copiedShown: document.body.innerText.includes('복사됨') || document.body.innerText.includes('복사했') || document.body.innerText.includes('복사됐') };
  }, {kind,shareError,copyFails});
  for (const kind of ['room','link']) {
    assert.deepEqual(await run(kind,'AbortError',false), {copies:0,failShown:false,copiedShown:false});
    const failed = await run(kind,'NotAllowedError',true);
    assert.equal(failed.failShown,true); assert.equal(failed.copiedShown,false);
    assert.equal((await run(kind,'NotAllowedError',false)).copies,1);
  }
});
test('N3 past gathering Back returns to where it was opened from', async t => {
  const {page} = await session(t);
  await page.evaluate(() => localStorage.setItem('lumi:history', JSON.stringify([{roomId:'b2-room',date:'2026-11-26',memberNicknames:['지수','민아'],topPairs:[]}])));
  const back = page.locator('#app [data-act="back"], #app .history-back, #app button:has-text("‹")').first();
  for (const origin of ['#/settings','#/people']) {
    await page.evaluate(h => { location.hash = h; }, origin);
    await page.waitForTimeout(200);
    await page.evaluate(() => { location.hash = '#/history/b2-room'; });
    await back.click();
    await page.waitForFunction(h => location.hash === h, origin);
  }
  await page.goto('about:blank');
  await page.goto('http://yeona.test/public/index.html#/history/b2-room');
  await back.click();
  await page.waitForFunction(() => location.hash === '#/');
});

test("N2 saving birth hour or gender shows the plain saved message", async t => {
  const {page} = await session(t);
  for (const row of ["hour","gender"]) {
    await page.goto("http://yeona.test/public/index.html#/settings");
    await page.reload(); await page.locator("[data-row=name]").waitFor();
    await page.locator("[data-row=" + row + "]").click();
    const save = row === "gender" ? page.locator("[data-act=gender-save]") : page.locator("#app .btn--ghost:visible").last();
    await save.click();
    const note = page.locator("#app .form-note:visible").last();
    await note.waitFor();
    const text = await note.textContent();
    assert.ok(text.length > 0 && !text.includes("생년월일"), row + ": " + text);
  }
});
