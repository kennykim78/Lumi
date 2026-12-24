import { t, getLanguage } from './i18nClient.js';
import { flag, V2_ART_ANIMALS, v2ArtImage, v2ArtRun } from './flags.js';
import { bindToolGesture, diceShape, diceFaceSequence } from './rc41Tool.js';
import { toolShape } from './screens/v2-shapes.js';
import { rc41Text } from './rc41Cards.js';
import { SEASON_ACTION_MS, SEASON_TOOLS, seasonScene } from './seasonTool.js';
import { SOUND_HZ, effect, unlockSound } from './sound.js';
import { YUT, YUT_ACTION_MS, showYut, yutScene } from './yutTool.js';

const TOOL_NAME_KEYS = Object.freeze({ dice: 'v2steps.instrumentName.dice', pendulum: 'v2steps.instrumentName.pendulum', crystal: 'v2steps.instrumentName.crystal', almanac: 'v2steps.instrumentName.almanac' });
export function todayToolName(id) {
  if (SEASON_TOOLS.includes(id)) return t(`season.name.${id}`);
  if (id === YUT) return t('yut.name');
  if (!TOOL_NAME_KEYS[id]) throw new TypeError(`Unknown today tool: ${id}`);
  return t(TOOL_NAME_KEYS[id]);
}
export function todayToolSignal(reaction) {
  return reaction.signal || (reaction.badge ? t(reaction.badge === 'yes' ? 'v2steps.badgeYes' : 'v2steps.badgeNo') : reaction.pillarValues?.day || reaction.interp);
}

const DICE_ANIMAL_KEYS = Object.freeze([
  'v2steps.rc41.animal.0','v2steps.rc41.animal.1','v2steps.rc41.animal.2','v2steps.rc41.animal.3',
  'v2steps.rc41.animal.4','v2steps.rc41.animal.5','v2steps.rc41.animal.6','v2steps.rc41.animal.7',
  'v2steps.rc41.animal.8','v2steps.rc41.animal.9','v2steps.rc41.animal.10','v2steps.rc41.animal.11',
]);
export function diceAnimal(branch) {
  if (!Number.isInteger(branch) || branch < 0 || branch > 11) throw new TypeError('RC41: branch must be 0..11');
  return t(DICE_ANIMAL_KEYS[branch]);
}
const TOOL_ACTION_KEYS = Object.freeze({
  bowl: 'season.act.bowl', moon: 'season.act.moon', yut: 'yut.act',
  pendulum: 'v2steps.rc41.toolAction.pendulum', crystal: 'v2steps.rc41.toolAction.crystal', almanac: 'v2steps.rc41.toolAction.almanac',
});

export const LAYER_KEY = Object.freeze({
  day: 'v2steps.layerToday', month: 'v2steps.layerMonth',
  year: 'v2steps.layerYear', daeun: 'v2steps.layerDaeun',
});
export const LAYER_TODAY = 'day';

/**
 * ★★수정구 반응 줄 — 틀 한 줄 + **라벨↔값 두 짝**(09장 §2-e 138 · 컴프 `10b` · 판정 `0313 §2` D2·D3).
 *   겉(오늘) = 「오늘 운」 ↔ 풀이(`interp`) · 속(고른 층) = 「{layer} 운」 ↔ 신호(`signal`).
 * @param {{revealedLayer:string, interp:string, signal:string}} r `stepTwoReaction` 의 수정구 결과
 * @returns {{cls:string, text:string}[]} 차례 그대로(⛔DOM 0 — 시험이 같은 함수를 읽는다)
 */
export function crystalReactionLines(r) {
  if (!LAYER_KEY[r.revealedLayer]) throw new Error(`v2-today-steps: crystal needs a known layer, got ${r.revealedLayer}`);
  const layer = t(LAYER_KEY[r.revealedLayer]);
  return [
    /* ★틀의 층 낱말 = 고른 층(D2) — ⛔「올해」 고정 금지(`daeun` 이면 「10년」). */
    { cls: 't-caption v2-step__signal-frame', text: t('v2steps.crystalFrame', { layer }) },
    /* 겉 줄 — 「오늘 운」 ↔ 값 **풀이**(D3 · ⛔그 사이 「풀이」 라벨 0 — 라벨 밑 라벨이었다). */
    { cls: 't-caption v2-step__signal-outer', text: t('v2steps.crystalOuter') },
    { cls: 't-body v2-step__interp', text: r.interp },
    /* 속 줄 — 드러난 층 · 값은 **신호**다. */
    { cls: 't-caption v2-step__signal-label', text: t('v2steps.crystalInner').replace('{layer}', layer) },
    { cls: 't-body v2-step__signal', text: r.signal },
  ];
}

/** 「{layer}의 결」 한 줄 — ⛔자리표시를 코드가 채운다(문구는 통째로 i18n 에서 온다). */
export function layerLine(layer) {
  const key = LAYER_KEY[layer];
  if (!key) throw new Error(`v2-today-steps: unknown layer '${layer}'`);
  return t('v2steps.layerSignal').replace('{layer}', t(key));
}

function line(cls, value) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = value;
  return p;
}

/** Shared step-2 DOM. The caller supplies the fixed reaction and its persistence callback.
 * reaction.branch is the existing day branch used only to display the dice face.
 * Append toNext at the caller's original position to preserve the earlier screen's DOM.
 */
export function buildTodayTool({ host, instrument, reaction, onOpened = () => {}, restoring = false, saveTool = () => {} }) {
  const toNext = document.createElement('button');
  toNext.type = 'button'; toNext.className = 'btn btn--primary v2-step__to3';
  toNext.hidden = true; toNext.textContent = t('v2steps.rc41.toCards');
    const isDice = instrument === 'dice';
    const isSeason = SEASON_TOOLS.includes(instrument);
    const isYut = instrument === YUT;
    const die = isDice ? diceShape() : null;
    const shapeNow = isDice ? die.die : isSeason ? seasonScene(instrument) : isYut ? yutScene() : toolShape(instrument, 'idle');
    const surface = document.createElement('button');
    surface.type = 'button'; surface.className = 'rc41-tool-surface';
    surface.setAttribute('aria-label', isSeason ? todayToolName(instrument)
      : t(isDice ? 'v2steps.rc41.dieLabel' : isYut ? 'yut.label' : TOOL_ACTION_KEYS[instrument]));
    surface.setAttribute('data-drag', isDice ? 'true' : 'false');
    if (shapeNow) surface.appendChild(shapeNow);
    const toolHelp = line('t-body rc41-tool-help', t(isDice ? 'v2steps.rc41.diceHelp' : 'v2steps.rc41.toolHelp'));
    const toolLive = line('t-caption rc41-tool-status', '');
    toolLive.setAttribute('role', 'status'); toolLive.setAttribute('aria-live', 'polite');

    /* ★★**네 도구 모두 반응 뒤 손은 「다음」 하나다**(2026-09-28 · `0311 §5` 2-b · T2 · §3 8-2) — {q3}·뽑기는
       걸음 ③ 화면(따로 선 뽑기 전)에 선다. ⚠️앞 판은 주사위만 그랬고(컴프 8a) 셋은 걸음 표시 2/4 인 채로
       ② 화면에서 「뽑기」를 눌렀다(`0311 §2-1` T2). 넘김 손 = 8a 와 같은 부품(브리프 RC17-E `9a`).
       ⛔반응 카드는 건드리지 않는다(`0311 §10-1` — 펜듈럼 정본 = 7c ③ 배지 경로) — 그 **아래**에 「다음」만 단다. */
    if (shapeNow) host.appendChild(surface);
    host.appendChild(toolHelp);
    host.appendChild(toolLive);

    /* ★걸음 ② 행동 → 반응(0277 ■3 · 컴프 4b~4d 의 ②③). 글자는 컴프 · 값은 트레이스. */
    const react = document.createElement('div');
    react.className = 'v2-step__reaction';
    react.hidden = true;
    const act = document.createElement('button');
    act.type = 'button';
    act.className = 'btn btn--primary v2-step__act';
    act.textContent = t(isDice ? 'v2steps.rc41.roll' : TOOL_ACTION_KEYS[instrument]);
    let toolOpened = false;
    let toolBusy = false;
    const revealTool = (restoring = false, saved = false) => {
      if (toolOpened) return;
      toolOpened = true;
      const r = reaction;
      if (r.band) react.setAttribute('data-band', r.band);   // ⛔favor null 날은 밴드가 없다(문자열 「null」 금지)
      if (r.badge) {
        /* ★★펜듈럼(7판 7c · 09장 §2-e): **틀 한 줄 + 배지 한 낱말**.
           틀은 「오늘의 결」이고 배지는 「순조로운 쪽 / 살필 쪽」 — ⛔YES/NO 는 제4조에서 내려갔다.
           ⚠️배지는 **물음의 답이 아니라 오늘의 기울기**다(그래서 틀이 층을 말한다). */
        react.appendChild(line('t-caption v2-step__badge-frame', layerLine(LAYER_TODAY)));
        const b = line('v2-step__badge', r.badge === 'yes' ? t('v2steps.badgeYes') : t('v2steps.badgeNo'));
        b.setAttribute('data-tilt', r.badge);
        react.appendChild(b);
      }
      /* ★★**수정구는 라벨↔값을 짝지어 둔다**(2026-09-26 · `0305 §2` 3 · 09장 §2-e 138).
         ⚠️앞 판은 겉 줄 「오늘 운」 **아래가 비어 있었다** — 라벨 셋을 잇달아 세우고 값을 하나만 놨다.
         ⇒ 겉(오늘) = **풀이** · 속(그 층) = **신호**(장 138: 「값은 속 줄에 한 번」).
         ⛔새 글자 0 · 사라진 글자 0 — **자리만** 바꿨다. 그래서 수정구의 글자 **차례**가 바뀐다. */
      let paired = false;
      if (isDice) {
        const result = rc41Text('v2steps.rc41.diceResult', { animal: diceAnimal(reaction.branch) });
        const animalLine = line('t-body rc41-dice-result', result);
        const branch = reaction.branch;
        // Vietnamese index 3 is a cat (Mão), not a rabbit.
        if (flag('v2Art')) {
          const animal = getLanguage() === 'vi' && branch === 3 ? 'cat' : V2_ART_ANIMALS[branch];
          animalLine.appendChild(v2ArtImage('zodiac-'+animal+'.svg',32,'v2-art-zodiac'));
        }
        react.appendChild(animalLine);
        const meaning = document.createElement('div');
        meaning.appendChild(line('t-caption', t('v2steps.rc41.meaning')));
        meaning.appendChild(line('t-body v2-step__signal', r.signal));
        const action = document.createElement('div');
        action.appendChild(line('t-caption', t('v2steps.rc41.doToday')));
        action.appendChild(line('t-body v2-step__interp', r.interp));
        meaning.hidden = !restoring; action.hidden = !restoring;
        meaning.className = 'rc41-result-part'; action.className = 'rc41-result-part';
        react.appendChild(meaning); react.appendChild(action);
        if (!restoring) {
          setTimeout(() => { meaning.hidden = false; }, 400);
          setTimeout(() => { action.hidden = false; toNext.hidden = false; refocus(); }, 900);
        }
        paired = true;
        die.face.textContent = diceAnimal(reaction.branch);
        surface.setAttribute('aria-label', rc41Text('v2steps.rc41.dieResultLabel', { animal: diceAnimal(reaction.branch) }));
        /* 결과 문장은 카드에 한 번만 보인다 — 이 줄은 낭독용으로만 남긴다. */
        toolLive.className += ' sr-only';
        toolLive.textContent = restoring ? '' : result;
      } else if (r.signal) {
        if (r.revealedLayer) {
          for (const l of crystalReactionLines(r)) react.appendChild(line(l.cls, l.text));
          paired = true;
        } else {
          /* ★그 밖의 도구는 오늘 한 줄이다(7판 7b): 「{layer} 운」. */
          react.appendChild(line('t-caption v2-step__signal-label', layerLine(LAYER_TODAY)));
          react.appendChild(line('t-body v2-step__signal', r.signal));
        }
      }
      if (r.pillars) {
        /* ★★**기둥 카드 = 라벨 + 값 한 벌**(2026-09-28 · `0311 §5` 2-e · 컴프 4d ③ 네 칸 한 줄).
           ⚠️앞 판은 라벨 셋만 잇달아 세웠다(값 0 · T5). ⛔값이 없으면 라벨만 세우지 않는다 — 던진다(모르면 터진다).
           시주를 모르면 그 칸은 **빈 카드**(글자 0 · 장식 · aria-hidden)이고 뜻은 아래 `{precisionNote}` 한 줄이 든다. */
        const row = document.createElement('div');
        row.className = 'v2-step__pillars';
        for (const k of ['year', 'month', 'day', 'hour']) {
          const card = document.createElement('div');
          card.className = `v2-step__pillar v2-step__pillar--${k}`;
          if (!r.pillars[k]) {                        // 시주 없음 = 빈 자리(⛔잠그지 않는다)
            card.className += ' v2-step__pillar--empty';
            card.setAttribute('aria-hidden', 'true');
            row.appendChild(card);
            continue;
          }
          const value = r.pillarValues && r.pillarValues[k];
          if (typeof value !== 'string' || !value) throw new Error(`v2-today-steps: pillar '${k}' has a label but no value`);
          card.appendChild(line('t-caption v2-step__pillar-label', r.pillars[k]));
          card.appendChild(line('t-body v2-step__pillar-value', value));
          row.appendChild(card);
        }
        react.appendChild(row);
        for (const note of r.precisionNotes || []) react.appendChild(line('t-caption v2-step__precision', note));
        if (!r.pillars.hour) {
          const settings = document.createElement('a');
          settings.className = 'v2-step__home-link';
          settings.setAttribute('href', '#/settings');
          settings.textContent = t('saju.hourSettingsCta');
          react.appendChild(settings);
        }
      }
      /* ⛔수정구는 위에서 이미 짝지어 세웠다 — 두 번 세우면 같은 글자가 두 자리에 선다. */
      if (!paired) {
        react.appendChild(line('t-caption v2-step__interp-label', t('v2steps.interpLabel')));
        react.appendChild(line('t-body v2-step__interp', r.interp));
      }
      // RC40 QA2-TODAY-02: remove decoration only; restore uses this same handler.
      // The season picture stays, still moving, next to the result.
      if (isSeason) shapeNow.setAttribute('data-phase', 'end');
      else if (isYut) {
        showYut(shapeNow, r.face, 'end');
        surface.setAttribute('aria-label', rc41Text('yut.labelResult', { face: r.signal }));
      } else if (!isDice && surface.parentNode === host) host.removeChild(surface);
      surface.disabled = true;
      surface.setAttribute('aria-busy', 'false');
      surface.setAttribute('data-rolling', 'false');
      toolHelp.hidden = true;
      toolBusy = false;
      react.hidden = false;
      act.hidden = true;
      toNext.hidden = isDice && !restoring;                               // ★네 도구 모두 — 반응 카드 아래 「다음」 하나(8a 부품)
      /* ⚠️복원 경로는 카드를 **먼저** 열고 이 손을 누른다 — 이미 뽑았으면 뽑기를 되살리지 않는다. */
      // RC41: card seats are already mounted; tool actions never auto-pick.              // 걸음 ③ 뽑기 전 화면의 문(화면은 「다음」이 연다)
      /* ★도구 결과(ⓑ)를 남긴다 — 10장 §1 「이미 정해진 판단을 **여는 방식**」 ·
         저장하는 이유는 **「같은 날 다시 열었을 때 같은 장면」 하나뿐**이다(§1 ★). */
      if (!restoring && !saved) saveTool();
      onOpened(r, restoring);
      if (!toNext.hidden) refocus();
    };
    let keyboardRun = false;
    /* The control that ran the tool is hidden or removed, so focus moves to the next button. */
    const refocus = () => {
      if (!keyboardRun || typeof document === 'undefined' || document.activeElement !== document.body) return;
      toNext.focus?.({ preventScroll: true });
      // On short screens the reaction pushes the button out of view; center keeps it clear of the tab bar.
      const box = toNext.getBoundingClientRect?.();
      if (box && box.bottom > globalThis.innerHeight) toNext.scrollIntoView?.({ block: 'center' });
    };
    const runTool = () => {
      if (toolBusy || toolOpened) return;
      keyboardRun = typeof document !== 'undefined' && [act, surface].includes(document.activeElement);
      saveTool();
      // Pressed means used (saved above), so Skip goes off for the rest of the animation.
      const pass = Array.from(host.children ?? []).find(node => node.className?.includes('v2-talk__skip-tool'));
      if (pass) pass.disabled = true;
      if (isSeason || isYut) {
        toolBusy = true; act.disabled = true; surface.disabled = true;
        surface.setAttribute('aria-busy', 'true');
        if (isYut) showYut(shapeNow, reaction.face, 'go');
        else shapeNow.setAttribute('data-phase', 'go');
        setTimeout(() => { revealTool(false, true); }, isYut ? YUT_ACTION_MS : SEASON_ACTION_MS);
        return;
      }
      if (!isDice) {
        if (flag('v2Art')) {
          toolBusy=true; act.disabled=true; surface.disabled=true;
          v2ArtRun(surface,surface,instrument,()=>{
            revealTool(false, true); v2ArtRun(react,react,'fade',()=>{},{duration:140});
          });
        } else revealTool(false, true);
        return;
      }
      toolBusy = true; act.disabled = true; surface.disabled = true;
      surface.setAttribute('aria-busy', 'true'); surface.setAttribute('data-rolling', 'true');
      toolLive.textContent = t('v2steps.rc41.rolling');
      const sequence = diceFaceSequence(reaction.branch);
      const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reduced) sequence.slice(0,-1).forEach((face,i) => {
        setTimeout(() => { die.face.textContent = diceAnimal(face); }, i * (1000 / 12));
      });
      unlockSound(); // still inside the press
      setTimeout(() => { revealTool(false, true); if (host.isConnected !== false) effect(SOUND_HZ.die); }, 1000);
    };
    bindToolGesture(surface, {
      allowDrag: isDice, onAction: runTool,
      onState: held => { if (!toolBusy && !toolOpened) toolLive.textContent = held ? t(isDice ? 'v2steps.rc41.hold' : 'v2steps.rc41.toolHold') : ''; },
    });
    act.addEventListener('click', runTool);
    host.appendChild(act);
    host.appendChild(react);
  if (restoring) revealTool(true);
  return { surface, act, react, status: toolLive, toNext, revealTool, get opened() { return toolOpened; } };
}
