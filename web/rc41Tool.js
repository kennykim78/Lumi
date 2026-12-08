import { t } from './i18nClient.js';

export function diceFaceSequence(branch) {
  if (!Number.isInteger(branch) || branch < 0 || branch > 11) throw new TypeError('RC41: branch must be 0..11');
  return [...Array.from({length:12},(_,i)=>i),branch];
}

/** Pointer gestures supplement the native button. A pointer-generated click cannot repeat a release. */
export function bindToolGesture(surface, { allowDrag = false, onAction, onState }) {
  let press = null;
  const reset = () => {
    if (press && typeof surface.releasePointerCapture === 'function') {
      try { surface.releasePointerCapture(press.id); } catch { /* capture already released */ }
    }
    press = null; surface.setAttribute('data-held','false'); surface.style.transform=''; onState(false);
  };
  surface.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.isPrimary === false || surface.disabled || press) return;
    press={id:event.pointerId,at:event.timeStamp,x:event.clientX,y:event.clientY,moved:false};
    if(typeof surface.setPointerCapture === 'function')surface.setPointerCapture(event.pointerId);
    surface.setAttribute('data-held','true'); onState(true);
  });
  surface.addEventListener('pointermove', event => {
    if(!press || press.id !== event.pointerId || !allowDrag)return;
    const x=event.clientX-press.x,y=event.clientY-press.y;
    press.moved ||= Math.hypot(x,y)>=16;
    if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)surface.style.transform=`translate(${x}px,${y}px)`;
  });
  surface.addEventListener('pointerup', event => {
    if(!press || press.id !== event.pointerId)return;
    const run=event.timeStamp-press.at>=600 || (allowDrag && press.moved);
    reset(); if(run && !surface.disabled)onAction();
  });
  surface.addEventListener('pointercancel',reset);
  surface.addEventListener('lostpointercapture',()=>{if(press)reset();});
  surface.addEventListener('keydown',event=>{if(event.key==='Escape')reset();});
  surface.addEventListener('click',event=>{if(!event.detail && !surface.disabled && !press)onAction();});
}

/** The approved projected geometry, with words for faces; no new illustration or sound. */
export function diceShape() {
  const die=document.createElement('div'); die.className='rc41-die';
  const svgNode=tag=>typeof document.createElementNS==='function' ? document.createElementNS('http://www.w3.org/2000/svg',tag) : document.createElement(tag);
  const svg=svgNode('svg'); svg.setAttribute('viewBox','0 0 100 100'); svg.setAttribute('aria-hidden','true');
  for(const [d,cls] of [
    ['M50 0 L80 10 L100 38 L100 68 L80 90 L50 100 L20 90 L0 68 L0 38 L20 10 Z',''],
    ['M50 23 L50 0 M76 42 L100 38 M66 72 L80 90 M34 72 L20 90 M24 42 L0 38',''],
    ['M50 23 L76 42 L66 72 L34 72 L24 42 Z','rc41-die-center'],
  ]){const path=svgNode('path');path.setAttribute('d',d);if(cls)path.setAttribute('class',cls);svg.appendChild(path);}
  die.appendChild(svg);
  const face=document.createElement('span'); face.className='rc41-die-face'; face.textContent=t('v2steps.rc41.dieLabel'); die.appendChild(face);
  return {die,face};
}
