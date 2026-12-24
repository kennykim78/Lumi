import { flag, v2ArtImage } from './flags.js';
import { t } from './i18nClient.js';
import { MAJOR_IDS } from '../engine/tarot2/ontology.js';
import { CARD_COPY_KEYS } from './rc41CopyKeys.js';
import { SOUND_HZ, effect, unlockSound } from './sound.js';

const POSITION_KEY_MAP = Object.freeze({
  now: 'v2steps.rc41.position.now', move: 'v2steps.rc41.position.move', next: 'v2steps.rc41.position.next',
});
export const RC41_POSITION_KEYS = Object.freeze(Object.values(POSITION_KEY_MAP));
const CHOOSE_KEY_MAP = Object.freeze({
  now: 'v2steps.rc41.chooseNow', move: 'v2steps.rc41.chooseMove', next: 'v2steps.rc41.chooseNext',
});
const CHOOSE_KEYS = Object.freeze(Object.values(CHOOSE_KEY_MAP));
export const rc41Text = (key, values = {}) => Object.entries(values).reduce((text,[name,value]) => text.replaceAll(`{${name}}`,String(value)),t(key));
export function rc41Line(cls, text, tag = 'p') {
  const el=document.createElement(tag); el.className=cls; el.textContent=text; return el;
}
function clear(el) { while(el.children.length) el.removeChild(el.children[0]); }
export function cardImage(id, name, reversed = false) {
  const number=MAJOR_IDS.indexOf(id);
  if(number<0)throw new TypeError(`RC41: unknown card '${id}'`);
  const img=document.createElement('img'); img.className='rc41-card-image';
  img.setAttribute('src',new URL(`../public/assets/cards/major-${String(number).padStart(2,'0')}.jpg`,import.meta.url).href);
  img.setAttribute('alt',name); img.setAttribute('width','200'); img.setAttribute('height','336');
  img.setAttribute('data-reversed',reversed ? 'true' : 'false'); return img;
}
export function cardBack(cls = '') {
  const back=document.createElement('div'); back.className=`v2-step__back ${cls}`;
  if (flag('v2Art')) {
    back.classList.add('v2-art-card'); back.appendChild(v2ArtImage('card-b.svg',159,'v2-art-card-image')); return back;
  }
  const inner=document.createElement('div'); inner.className='v2-step__back-inner'; back.appendChild(inner); return back;
}

/** Face identities stay out of the DOM until all three choices are final. */
export function selectionView(initial, onPick, onComplete = () => {}) {
  const root=document.createElement('div'); root.className='rc41-selection';
  let selection=initial || {slots:[],cards:[]};
  let completing=false;
  const slots=document.createElement('div'); slots.className='rc41-seats'; root.appendChild(slots);
  const help=rc41Line('t-body rc41-choose',''); root.appendChild(help);
  root.appendChild(rc41Line('t-caption',t('v2steps.rc41.fixedHelp')));
  const deck=document.createElement('div'); deck.className='rc41-seven'; deck.setAttribute('role','group');
  deck.setAttribute('aria-label',t('v2steps.rc41.deckLabel')); root.appendChild(deck);
  const live=rc41Line('t-caption rc41-pick-live',''); live.setAttribute('role','status'); live.setAttribute('aria-live','polite'); root.appendChild(live);
  const paint=(focusAfter = null, origin = null)=>{
    root.setAttribute('data-selected',String(selection.cards.length));
    clear(slots); clear(deck);
    for(let i=0;i<3;i++){
      const seat=document.createElement('div'); seat.className='rc41-seat';
      slots.appendChild(seat);
      const position=t(RC41_POSITION_KEYS[i]); seat.appendChild(rc41Line('t-caption',position));
      if(i<selection.cards.length){
        const back=cardBack('rc41-chosen-back'); back.setAttribute('role','img');
        back.setAttribute('aria-label',rc41Text('v2steps.rc41.chosenBack',{position})); seat.appendChild(back);
        if (origin && i === selection.cards.length - 1 && typeof back.animate === 'function') {
          const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          const destination = back.getBoundingClientRect();
          if (destination.width > 0 && origin.width > 0) back.animate(reduced ? [{opacity:0},{opacity:1}] : [
            {transformOrigin:'top left',transform:`translate(${origin.x-destination.x}px, ${origin.y-destination.y}px) scale(${origin.width/destination.width})`},
            {transform:'none'},
          ],{duration:reduced ? 180 : 400,easing:'ease'});
        }
      }else seat.appendChild(rc41Line('t-caption rc41-empty',t('v2steps.rc41.empty')));
    }
    help.textContent=t(selection.cards.length===3 ? 'v2steps.rc41.pickedAll' : CHOOSE_KEYS[selection.cards.length]);
    for(let i=0;i<7;i++){
      if(selection.slots.includes(i)){
        const used=document.createElement('div'); used.className='rc41-used';
        used.setAttribute('aria-hidden','true'); deck.appendChild(used); continue;
      }
      const button=document.createElement('button'); button.type='button'; button.className='rc41-pick';
      button.setAttribute('data-slot',String(i)); button.setAttribute('aria-label',rc41Text('v2steps.rc41.back',{n:i+1}));
      const back=cardBack(); back.setAttribute('aria-hidden','true');
      back.appendChild(rc41Line('rc41-back-number',String(i+1),'span')); button.appendChild(back);
      button.addEventListener('click',()=>{
        if(completing)return;
        const origin=typeof button.getBoundingClientRect === 'function' ? button.getBoundingClientRect() : null;
        const state=onPick(i); selection=state.selection || selection;
        live.textContent=rc41Text('v2steps.rc41.pickLive',{position:t(RC41_POSITION_KEYS[selection.cards.length-1]),n:selection.cards.length});
        paint(i,origin);
        if(state.picks){
          completing=true; root.setAttribute('aria-busy','true');
          deck.setAttribute('data-clearing','true');
          for(const child of deck.children)if(child.type==='button')child.disabled=true;
          const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          setTimeout(()=>onComplete(state.picks),reduced ? 180 : 500);
        }
      }); deck.appendChild(button);
    }
    if(focusAfter !== null){
      const choices=[...deck.children].filter(el=>el.type==='button');
      const next=choices.find(el=>Number(el.getAttribute('data-slot'))>focusAfter) || choices[0];
      if(next)next.focus({preventScroll:true});
    }
  };
  paint(); return root;
}

/**
 * Chat card turn: face down until tapped, then one sentence from the talk's speaker.
 * `say(text, parent)` adds a speaker bubble and returns it; `copy` reads the talk pack.
 */
function tapView(c, keys, index, { animate, onNext, onReady, tap: { say, copy, position } }) {
  const root=document.createElement('div'); root.className='rc41-reader rc41-reader--tap'; root.setAttribute('data-index',String(index));
  say(copy('card.prompt',{position}),root).className+=' rc41-prompt';
  root.appendChild(rc41Line('t-h2 rc41-read-title',position,'h2'));
  const flip=document.createElement('button'); flip.type='button'; flip.className='rc41-flip';
  const back=cardBack('rc41-large-back'); back.setAttribute('aria-hidden','true'); flip.appendChild(back);
  const image=cardImage(c.cardId,t(keys.picture),c.reversed); flip.appendChild(image); root.appendChild(flip);
  // The caller may move the name onto the card frame.
  const name=rc41Line('rc41-name',c.reversed ? `${c.cardName} ${t('v2steps.rc41.reversed')}` : c.cardName,'span'); root.appendChild(name);
  const next=document.createElement('button'); next.type='button'; next.className='btn btn--line rc41-next-card';
  next.textContent=t('v2steps.rc41.nextCard'); next.hidden=true; next.disabled=true;
  next.addEventListener('click',()=>{if(!next.disabled)onNext();});
  let opened=false;
  const open=()=>{
    opened=true; back.hidden=true; image.hidden=false; name.hidden=false; flip.setAttribute('data-open','true');
    flip.setAttribute('aria-disabled','true'); flip.setAttribute('aria-label',copy('card.openedLabel',{position,name:c.cardName}));
  };
  const tell=(live=false)=>{
    const bubble=say(copy('card.reading',{name:c.cardName,picture:t(keys.picture),meaning:t(c.reversed ? keys.reversed : keys.upright),forMe:c.meaning}),root);
    bubble.className+=' rc41-said';bubble.setAttribute('role','status');
    // The sentence goes above the button that was waiting for it.
    root.removeChild(next); root.appendChild(next); next.hidden=index===2; next.disabled=false;
    root.setAttribute('aria-busy','false'); onReady();
    // After a tap, bring the way forward into view; on the last card that is the caller's button after this reader.
    if(live)(index===2 ? root.parentNode?.lastElementChild : next)?.scrollIntoView?.({block:'nearest'});
  };
  root.appendChild(next);
  if(animate){
    image.hidden=true; name.hidden=true; flip.setAttribute('aria-label',copy('card.flipLabel',{position}));
    flip.addEventListener('click',()=>{
      if(opened)return;
      open(); flip.setAttribute('data-turned','true'); root.setAttribute('aria-busy','true');
      unlockSound(); effect(SOUND_HZ.card);
      setTimeout(()=>tell(true),globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 180 : 700);
    });
  }else{open(); tell();}
  return root;
}

/** One reading surface; the caller controls the monotone index and final-step button. */
export function readingView(cards, index, options) {
  const { animate = true, onNext, onReady } = options;
  const c=cards[index]; const keys=CARD_COPY_KEYS[c.cardId];
  if(!keys)throw new TypeError(`RC41: missing card copy '${c.cardId}'`);
  if(options.tap)return tapView(c,keys,index,{...options,animate});
  const root=document.createElement('div'); root.className='rc41-reader'; root.setAttribute('data-index',String(index));
  root.appendChild(rc41Line('t-caption',rc41Text('v2steps.rc41.reading',{n:index+1})));
  const title=rc41Line('t-h2 rc41-read-title',t(RC41_POSITION_KEYS[index]),'h2'); root.appendChild(title);
  const stage=document.createElement('div'); stage.className='rc41-flip'; root.appendChild(stage);
  const back=cardBack('rc41-large-back'); stage.appendChild(back);
  const image=cardImage(c.cardId,t(keys.picture),c.reversed); image.hidden=animate; stage.appendChild(image); back.hidden=!animate;
  const sections=[
    rc41Line('t-body rc41-name',`${c.cardName} ${t(c.reversed ? 'v2steps.rc41.reversed' : 'v2steps.rc41.upright')}`,'h3'),
    document.createElement('div'),document.createElement('div'),document.createElement('div'),
  ];
  for(const [i,cls,label,text] of [
    [1,'rc41-picture','v2steps.rc41.pictureLabel',t(keys.picture)],
    [2,'rc41-ordinary','v2steps.rc41.cardMeaning',t(c.reversed ? keys.reversed : keys.upright)],
    [3,'v2-step__mean','v2steps.rc41.forMe',c.meaning],
  ]){
    sections[i].appendChild(rc41Line('t-caption',t(label),'h3'));
    sections[i].appendChild(rc41Line(`t-body ${cls}`,text));
  }
  for(const section of sections){section.hidden=animate; section.className+=' rc41-read-part'; root.appendChild(section);}
  const next=document.createElement('button'); next.type='button'; next.className='btn btn--primary rc41-next-card';
  next.textContent=t('v2steps.rc41.nextCard'); next.hidden=index===2; next.disabled=animate;
  next.addEventListener('click',()=>{if(!next.disabled)onNext();}); root.appendChild(next);
  if(animate){
    // The caller focuses the title; if that leaves it above the viewport (picker above it just removed), bring it back.
    queueMicrotask(()=>{ if(title.getBoundingClientRect?.().top<0 && globalThis.document?.activeElement===title)title.scrollIntoView?.({block:'start'}); });
    const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    root.setAttribute('aria-busy','true'); stage.setAttribute('data-phase','tension');
    unlockSound();
    setTimeout(()=>stage.setAttribute('data-phase','turn'),600);
    // Left or skipped before the card turned: no sound on the next screen.
    const turnSound=()=>{if(root.isConnected!==false)effect(SOUND_HZ.card);};
    if(!reduced)setTimeout(()=>{back.hidden=true; image.hidden=false; turnSound();},800);
    setTimeout(()=>{
      stage.setAttribute('data-phase','settle');
      if(reduced){ image.hidden=false; turnSound(); setTimeout(()=>{back.hidden=true;},180); }
    },1000);
    sections.forEach((section,i)=>setTimeout(()=>{section.hidden=false;},1500+[0,400,900,1400][i]));
    setTimeout(()=>{root.setAttribute('aria-busy','false'); next.disabled=false; onReady();},2900);
  }else{onReady();}
  return root;
}
