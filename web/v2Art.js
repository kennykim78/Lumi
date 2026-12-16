// Approved motion: _workspace/design_1215b/motion.html. Loaded only by the v2Art gate.
const fade = [{opacity:0},{opacity:1}];
const reduced = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
export async function moveArt(element, frames, duration, delay = 0) {
  let animation;
  let timer;
  const deadline = new Promise(resolve => { timer = setTimeout(resolve, duration + delay); });
  try {
    animation = element?.animate?.(frames,{duration,delay,easing:'cubic-bezier(.22,.68,.2,1)',fill:'both'});
    // The clock owns completion: rejected, missing and never-resolving WAAPI all reveal the result.
    if (animation?.finished) Promise.resolve(animation.finished).catch(() => {});
    await deadline;
  } catch { await deadline; }
  finally { clearTimeout(timer); try { animation?.cancel(); } catch { /* Optional visual effect. */ } }
}
export async function playArt(target, kind, options = {}) {
  const short = reduced();
  if (short) { await moveArt(target,kind === 'fadeOut' ? [...fade].reverse() : fade,140); return; }
  if (kind === 'dice') {
    const pips = [...target.querySelectorAll('.v2-art-pip')];
    const patterns = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
    const timers = [2,5,1,6,3,4,2,5].map((face,i)=>setTimeout(()=>{
      pips.forEach((pip,n)=>{ pip.style.visibility=patterns[face].includes(n)?'visible':'hidden'; });
    },i*100));
    try { await moveArt(target,[
      {transform:'translateX(-30px) rotate(-140deg)',offset:0},
      {transform:'translate(18px,-18px) rotate(110deg)',offset:.35},
      {transform:'translate(-8px,-4px) rotate(280deg)',offset:.7},
      {transform:'translateX(0) rotate(360deg)',offset:1},
    ],800); } finally { timers.forEach(clearTimeout); }
    return;
  }
  if (kind === 'stamp') {
    await moveArt(target,[{transform:'translateY(0)',offset:0},{transform:'translateY(-9px)',offset:.18},
      {transform:'translateY(29px) scaleY(.97)',offset:.48},{transform:'translateY(19px)',offset:.64},
      {transform:'translateY(24px)',offset:.76},{transform:'translateY(0)',offset:1}],700);
    return;
  }
  if (kind === 'drawer') {
    const front=target.querySelector('.v2-art-drawer-front'), note=target.querySelector('.v2-art-drawer-note');
    const closedFront={transform:'translateY(0) scale(1)'}, openFront={transform:'translateY(30px) scale(1.04)'};
    const closedNote={transform:'translateY(20px)',opacity:0},openNote={transform:'translateY(-35px)',opacity:1};
    await Promise.all([
      moveArt(front,options.open?[closedFront,openFront]:[openFront,closedFront],480),
      moveArt(note,options.open?[closedNote,openNote]:[openNote,closedNote],360,options.open?140:0),
    ]);
    return;
  }
  if (kind === 'pendulum') { await moveArt(target,[0,8,-8,5,-5,0].map(n=>({transform:'rotate('+n+'deg)',transformOrigin:'top center'})),600); return; }
  if (kind === 'crystal') { await moveArt(target,[{filter:'brightness(1)'},{filter:'brightness(1.3)'},{filter:'brightness(1)'}],options.duration||600); return; }
  if (kind === 'almanac') { await moveArt(target,[{transform:'scaleX(.94)'},{transform:'scaleX(1)'}],400); return; }
  if (kind === 'pick') { await moveArt(target,[{transform:'translateY(0)'},{transform:'translateY(-6px)'}],180); return; }
  await moveArt(target,kind === 'fadeOut' ? [...fade].reverse() : fade,options.duration||160);
}
