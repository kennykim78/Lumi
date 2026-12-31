import { earlierTodayConfig } from '../tests/helpers/earlier-today.mjs';
import { browserTodayDriver, walkTodayCards } from '../tools/_today-walk.mjs';
// RC40 검증 전용 전송 목. 실제 서버/DB/외부 요청 0. 앱 코드와 디스크 자산을 그대로 실행한다.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { stillPage } from './stillHarness.js';
import { OLD_VN_FLAGS } from '../tools/measure/0601-vn-screens.mjs';
import { chromium } from 'playwright';
const ROOT = new URL('../', import.meta.url);
const MIME = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.woff2':'font/woff2' };
export const BASE = 'http://today.test';
export async function fileRoutes(context, base = BASE) {
  await context.route('**/*', async route => {
    const u = new URL(route.request().url());
    assert.equal(u.origin, base, '외부 요청 금지');
    if (u.pathname === '/public/config.js') return route.fulfill({contentType:MIME['.js'],body:'window.LUMI_CONFIG = {};'});
    if (u.pathname.startsWith('/api/')) return route.fulfill({json:{ok:true,people:[]}});
    assert.match(u.pathname, /^\/(?:public|web|engine|i18n|locale|content)\/[\w./-]+$/);
    assert.ok(!u.pathname.split('/').includes('..'));
    try { return await route.fulfill({body:earlierTodayConfig(u.pathname,await readFile(new URL(u.pathname.slice(1),ROOT))),contentType:MIME[extname(u.pathname)]||'application/octet-stream'}); }
    catch(e) { if(e.code !== 'ENOENT') throw e; return route.fulfill({status:404,body:''}); }
  });
}
export async function ready(page, at=1) {
  await page.waitForFunction(at => {
    const steps = [...document.querySelectorAll('[data-instrument] > .v2-step')];
    return steps.length===4 && steps.every(e=>e.hidden===(e.dataset.step!==String(at)));
  },at);
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForFunction(()=>!!document.querySelector('link[data-v2-style="v2-today.css"]')?.sheet);
}
export async function openToday(browser, sample, width=390, lang='ko') {
  const context=await browser.newContext({viewport:{width,height:844},locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'});
  await stillPage(context);
  await context.clock.setFixedTime(new Date(`${sample.when}T09:00:00+09:00`));
  await context.addInitScript(({sample,lang,oldVn})=>{
    localStorage.setItem('lumi:flagOverrides', JSON.stringify({ ...(lang === 'vi' ? oldVn : {}), ...JSON.parse(localStorage.getItem('lumi:flagOverrides') || '{}'), v2EntryScreens: false }));
    if(!localStorage.getItem('lumi:selfBirth')) {
      localStorage.setItem('lumi:anonId','rc40-today-fixed');
      localStorage.setItem('lumi:selfBirth',sample.birth);
      if(Number.isInteger(sample.hour)) localStorage.setItem('lumi:selfBirthHour',String(sample.hour));
      localStorage.setItem('lumi:ageConfirmed','1');
      localStorage.setItem('lumi:lang',lang);
    }
  },{sample,lang,oldVn:OLD_VN_FLAGS});
  await fileRoutes(context);
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(`${BASE}/public/index.html#/today`,{waitUntil:'domcontentloaded'});
  await ready(page);
  return {context,page,errors};
}

// RC41: select explicit deck positions and wait for each real reading to finish.
// Browser verification remains a separate PM run; no fixed sleep approximates readiness.
export async function readTodayCards(page, slots = [4, 1, 6], onRead, onPick) {
  const cards = [];
  await walkTodayCards(browserTodayDriver(page), { slots, onPick, onRead: async () => {
    cards.push(await page.locator('.rc41-reader').evaluate(el => ({
      name: el.querySelector('.rc41-name').textContent,
      reversed: el.querySelector('.rc41-card-image').dataset.reversed === 'true',
      meaning: el.querySelector('.v2-step__mean').textContent,
    })));
    await onRead?.();
  } });
  assert.equal(cards.length, 3);
  return cards;
}

// 기존 F0~F5 잠금용: 저장 주입 없이 온보딩 입력부터 완주한다. 전송만 파일 응답 목으로 대체.
export async function browserWalk(samples, {onStep}={}) {
  const browser=await chromium.launch(), rows=[];
  try {for(const sample of samples){
    const context=await browser.newContext({viewport:{width:430,height:932},locale:'ko-KR',timezoneId:'Asia/Seoul',serviceWorkers:'block'});
    try {
      await fileRoutes(context);
      const page=await context.newPage();
      await page.clock.setFixedTime(new Date(`${sample.when}T09:00:00+09:00`));
      await page.goto(`${BASE}/public/index.html#/`,{waitUntil:'domcontentloaded'});
      await page.locator('#onb-birth').fill(sample.birth.replace(/-/g,''));
      if(Number.isInteger(sample.hour)){
        await page.locator('[data-act="optRow"][data-row="hour"]').click();
        await page.locator('#onb-hour').selectOption(String(sample.hour));
      }
      await page.locator('[data-act="start"]').click();
      await page.waitForFunction(()=>!!document.querySelector('nav.tabbar')&&!document.querySelector('#onb-birth,.onboarding-splash'));
      await page.goto(`${BASE}/public/index.html#/v2/today`,{waitUntil:'domcontentloaded'});await ready(page);
      await page.locator('.v2-step__next').click();await ready(page,2);await onStep?.(page,'2-step2');
      await page.locator('.v2-step__act').click();await page.locator('.v2-step__to3').waitFor({state:'visible'});await onStep?.(page,'3-step2-reaction');
      await page.locator('.v2-step__to3').click();await ready(page,3);await onStep?.(page,'3p-step3-pre');
      await readTodayCards(page);
      await onStep?.(page,'4-step3');
      await page.locator('.v2-step__to4').click();await ready(page,4);await onStep?.(page,'5-step4');
      await page.reload();await ready(page,4);
      rows.push({...sample,reached:4,stop:null,backTo:4});
    }finally{await context.close();}
  }}finally{await browser.close();}
  return rows;
}
