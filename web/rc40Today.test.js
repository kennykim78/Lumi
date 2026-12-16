/** QA2-TODAY-02: 실제 앱 + 파일 응답 목. 네 도구 × ko/vi × 360/390.
 * 원자료 = 선택 결과/DOM 텍스트/치수/계산 CSS/저장 장면. 행동 직후·reload·홈 재진입 N=3 비교.
 * PNG는 픽셀 대신 개수/치수와 원자료를 비교(글꼴 래스터화 차이). 실기기/낭독기/다크는 관측 밖.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { SAMPLES } from '../tools/measure/0278-walk.mjs';
import { judgeToday } from '../engine/judge.js';
import { stepTwoReaction } from './screens/v2-today-steps.js';
import { openToday, ready, BASE } from './rc40TodayHarness.js';
const OUT=process.env.RC40_TODAY_OUT;
const json=async p=>JSON.parse(await readFile(new URL(`../${p}`,import.meta.url),'utf8'));
// The v2 packs follow the UI language, so expected strings come from the same language's pack.
const packs={ko:await json('content/ko/_v2/step.json'),vi:await json('content/vi/_v2/step.json')};
const ganjis={ko:await json('content/ko/_v2/ganji.json'),vi:await json('content/vi/_v2/ganji.json')};
const dict={ko:await json('i18n/ko.json'),vi:await json('i18n/vi.json')};
async function artifact(page,name,raw) {
  if(!OUT)return;
  await mkdir(OUT,{recursive:true});
  await page.screenshot({path:`${OUT}/${name}.png`,fullPage:!name.endsWith('-short-bottom')});
  await writeFile(`${OUT}/${name}.json`,JSON.stringify(raw,null,2));
}
const measure=()=>{
  const step=document.querySelector('.v2-step:not([hidden])'), q=s=>step.querySelector(s);
  const css=e=>{const s=getComputedStyle(e);return {size:s.fontSize,line:s.lineHeight,color:s.color,radius:s.borderRadius,padding:s.padding,gap:s.gap,position:s.position,white:s.whiteSpace,overflow:s.overflow,clamp:s.webkitLineClamp};};
  const summary=q('.v2-step__summary'), reaction=q('.v2-step__reaction');
  let sum=null;
  if(summary){const r=document.createRange();r.selectNodeContents(summary);const rects=[...r.getClientRects()].filter(b=>b.width);const box=summary.getBoundingClientRect();sum={text:summary.textContent,lines:new Set(rects.map(b=>b.top)).size,css:css(summary),fits:rects.every(b=>b.right<=box.right+.5&&b.bottom<=box.bottom+.5),width:summary.clientWidth,height:box.height};}
  const buttons=[...step.querySelectorAll('button,a')].filter(e=>e.getClientRects().length).map(e=>{const b=e.getBoundingClientRect();return {text:e.textContent,tool:e.classList.contains('rc41-tool-surface'),width:b.width,height:b.height,css:css(e)};});
  const next=q('.v2-step__to3');
  return {viewport:{width:innerWidth,height:innerHeight},at:step.dataset.step,instrument:document.querySelector('[data-instrument]').dataset.instrument,shapes:step.querySelectorAll('.v2-shape').length,dice:step.querySelectorAll('.rc41-die').length,dieFace:q('.rc41-die-face')?.textContent??null,aux:[...step.querySelectorAll('.v2-step__head > .v2-step__label,.v2-step__count')].map(css),
    overflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),head:css(q('.v2-step__head')),root:css(document.querySelector('.v2-steps')),step:css(step),sum,buttons,
    reaction:reaction?{text:reaction.textContent,css:css(reaction),children:[...reaction.children].map(e=>[e.className,e.textContent,css(e)]),pillars:[...reaction.querySelectorAll('.v2-step__pillar')].map(e=>e.textContent),grid:reaction.querySelector('.v2-step__pillars')?getComputedStyle(reaction.querySelector('.v2-step__pillars')).display:null}:null,
    nextAfter:next?reaction.nextElementSibling===next:null,scene:Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('lumi:action:today:')||k.startsWith('lumi:plan:today:')).sort().map(k=>[k,JSON.parse(localStorage.getItem(k))]))};
};
test('T1 RC41 주사위 결과 면 유지 · 나머지 장식 DOM 0 · 결과 보존 · 복원 N=3 · 48px/타입/치수/스크롤 · 요약 전체',async()=>{
  const browser=await chromium.launch();
  const rows=[];
  try {for(const sample of SAMPLES)for(const width of [390,360])for(const lang of ['ko','vi']){
    const {context,page,errors}=await openToday(browser,sample,width,lang);
    try {
      await page.locator('.v2-step__next').click();await ready(page,2);
      const before=await page.evaluate(measure);
      assert.equal(before.shapes,sample.instrument==='dice'?0:1);assert.equal(before.dice,sample.instrument==='dice'?1:0);assert.equal(before.instrument,sample.instrument);
      await artifact(page,`${sample.instrument}-${lang}-${width}-before`,before);
      await page.locator('.v2-step__act').click();
      // RC41's dice result appears after the roll and staged copy reveal.
      await page.locator('.v2-step__to3').waitFor({state:'visible'});
      const after=await page.evaluate(measure);
      await artifact(page,`${sample.instrument}-${lang}-${width}-after`,after);
      assert.equal(after.shapes,0,'행동 뒤 장식은 DOM에서 제거');
      assert.equal(after.dice,sample.instrument==='dice'?1:0,'RC41 주사위 결과 면은 남는다');
      assert.equal(after.nextAfter,true,'반응 카드 다음에 같은 흐름의 다음');
      const expected=stepTwoReaction(packs[lang],judgeToday({birth:sample.birth,hour:sample.hour,when:sample.when},{}),sample.instrument,ganjis[lang]);
      if(sample.instrument==='dice')assert.equal(after.dieFace,dict[lang].v2steps.rc41.animal[judgeToday({birth:sample.birth,hour:sample.hour,when:sample.when},{}).flow.day.pillar.branch]);
      assert.ok(after.reaction.text.includes(expected.interp));
      if(expected.signal)assert.ok(after.reaction.text.includes(expected.signal));
      if(expected.badge)assert.ok(after.reaction.text.includes(dict[lang].v2steps[expected.badge==='yes'?'badgeYes':'badgeNo']));
      if(expected.pillars){assert.equal(after.reaction.grid,'grid');assert.equal(after.reaction.pillars.length,4);for(const v of Object.values(expected.pillarValues).filter(Boolean))assert.ok(after.reaction.text.includes(v));for(const v of expected.precisionNotes||[])assert.ok(after.reaction.text.includes(v));}
      const rounds=[after];
      await page.reload();await ready(page,2);rounds.push(await page.evaluate(measure));
      await page.goto(`${BASE}/public/index.html#/`);await page.locator('nav.tabbar').waitFor();
      await page.goto(`${BASE}/public/index.html#/today`);await ready(page,2);rounds.push(await page.evaluate(measure));
      assert.deepEqual(rounds[1],rounds[0]);assert.deepEqual(rounds[2],rounds[0]);
      for(const m of [before,after]){
        assert.equal(m.overflow,0);assert.equal(m.head.radius,'18px');assert.equal(m.head.padding,'12px 16px');assert.equal(m.root.padding,'24px');assert.equal(m.step.gap,'16px');
        for(const c of m.aux){assert.equal(c.size,'13px');assert.equal(c.line,'18px');}
        for(const b of m.buttons){assert.ok(b.width>=48&&b.height>=48,JSON.stringify(b));if(!b.tool){assert.equal(b.css.size,'14px');assert.equal(b.css.line,'18px');assert.equal(b.css.position,'static');}}
      }
      assert.equal(after.reaction.css.radius,'18px');assert.equal(after.reaction.css.padding,'16px');
      const muted=await page.locator('.v2-step__count').first().evaluate(e=>getComputedStyle(e).color);
      for(const [cls,,css]of after.reaction.children){
        if(/__(?:interp|signal|badge)$/.test(cls)){assert.equal(css.size,'15px');assert.equal(css.line,'24px');}
        if(/__(?:signal-label|signal-frame|signal-outer|badge-frame|interp-label|precision)$/.test(cls)){assert.equal(css.size,'13px');assert.equal(css.line,'18px');assert.equal(css.color,muted);}
      }
      await page.setViewportSize({width,height:360});
      await page.locator('.v2-step__to3').scrollIntoViewIfNeeded();
      assert.equal(await page.locator('.v2-step__to3').evaluate(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),true);
      if(sample.instrument==='almanac'&&lang==='ko')await artifact(page,`${sample.instrument}-${lang}-${width}-short-bottom`,await page.evaluate(measure));
      await page.locator('.v2-step__to3').click();await ready(page,3);
      await page.setViewportSize({width,height:844});
      const summary=await page.evaluate(measure);
      assert.ok(summary.sum.text.includes(expected.interp));
      if(expected.signal)assert.ok(summary.sum.text.includes(expected.signal));
      if(expected.pillarValues?.day)assert.ok(summary.sum.text.includes(expected.pillarValues.day));
      assert.equal(summary.sum.css.white,'pre-line');assert.equal(summary.sum.css.overflow,'visible');assert.equal(summary.sum.css.clamp,'none');assert.equal(summary.sum.fits,true);assert.equal(summary.overflow,0);assert.equal(summary.sum.css.size,'15px');assert.equal(summary.sum.css.line,'24px');
      await artifact(page,`${sample.instrument}-${lang}-${width}-long`,summary);
      await page.reload();await ready(page,3);assert.equal((await page.evaluate(measure)).sum.text,summary.sum.text);
      rows.push({sample,width,lang,rounds,summary});assert.deepEqual(errors,[]);
    }finally{await context.close();}
  }}finally{await browser.close();if(OUT)await writeFile(`${OUT}/raw.json`,JSON.stringify(rows,null,2));}
  assert.equal(rows.length,16);console.log(`관측 ${rows.length}/16 · 행동 후 복원 ${rows.length*3}/48 · 요약 줄 수 ${rows.map(r=>`${r.sample.instrument}/${r.width}/${r.lang}:${r.summary.sum.lines}`).join(', ')}`);
});

test('T2 360 긴 요약 상한 0 · 오늘 외 공용 부품 계산 CSS 불변 · 궁합 그림 유지',async()=>{
  const browser=await chromium.launch();
  try {
    const {context,page}=await openToday(browser,SAMPLES[0],360);
    try {
      await page.locator('.v2-step__next').click();await ready(page,2);
      await page.locator('.v2-step__act').click();await page.locator('.v2-step__to3').click();await ready(page,3);
      const raw=await page.evaluate(async()=>{
        const summary=document.querySelector('.v2-step--3 .v2-step__summary');
        // 실제 결과 문자열 반복 스트레스: 제품/팩/키 변경 0. 줄 수의 고정 상한을 잡는다.
        const text=summary.textContent.repeat(8);summary.textContent=text;
        const range=document.createRange();range.selectNodeContents(summary);
        const rects=[...range.getClientRects()].filter(r=>r.width), box=summary.getBoundingClientRect();
        const lines=new Set(rects.map(r=>r.top)).size;
        const overflow=Math.max(0,document.documentElement.scrollWidth-innerWidth);
        const uncut=rects.every(r=>r.bottom<=box.bottom+.5&&r.right<=box.right+.5);
        const root=document.querySelector('.v2-steps--today');
        const clones=['couple','curious','board','home'].map(face=>{
          const clone=root.cloneNode(true);clone.className=`v2-steps v2-steps--${face}`;
          document.body.appendChild(clone);return clone;
        });
        const {coupleDiceShape}=await import('/web/screens/v2-shapes.js');
        const couple=clones[0],shape=coupleDiceShape('acted');couple.appendChild(shape);
        const props=['display','padding','gap','borderRadius','fontSize','lineHeight','color','background','whiteSpace','overflow','height','width','minHeight','transform'];
        const snap=()=>clones.map(c=>[c,...c.querySelectorAll('*')].map(e=>{const s=getComputedStyle(e);return [e.className,Object.fromEntries(props.map(p=>[p,s[p]]))];}));
        const before=snap(),sheet=document.querySelector('link[data-v2-style="v2-today.css"]').sheet;
        const indexes=[...sheet.cssRules].flatMap((r,i)=>r.selectorText?.includes('.v2-steps--today')?[i]:[]);
        for(const i of indexes.reverse())sheet.deleteRule(i);
        const after=snap(),couplePips=shape.querySelectorAll('.v2-shape__pip, .v2-art-pip.on').length;
        clones.forEach(c=>c.remove());
        return {text,lines,uncut,overflow,before,after,rules:indexes.length,couplePips};
      });
      assert.ok(raw.lines>4);assert.equal(raw.uncut,true);assert.equal(raw.overflow,0);assert.ok(raw.rules>0);assert.deepEqual(raw.before,raw.after);assert.equal(raw.couplePips,5);
      if(OUT)await writeFile(`${OUT}/scope-and-long.json`,JSON.stringify(raw,null,2));
      console.log(`오늘 외 공용 DOM 표본 4/4 계산 CSS 동일 · 궁합 acted 눈 ${raw.couplePips} 유지 · 스트레스 요약 ${raw.lines}줄 전부 표시`);
    }finally{await context.close();}
  }finally{await browser.close();}
});
