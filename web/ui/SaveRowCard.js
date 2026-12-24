/**
 * SaveRowCard — 컴프 3a/3c 결과 하단 "저장 행" 카드(1행 = 상대만).
 *
 * 컴프 마크업(segments/3a.html L52~61 · 3c.html L38~47)을 픽셀 그대로 이식:
 *   [아바타(이름 첫 글자)] [이름 / "저장해두면 매일 흐름을 볼 수 있어요"]
 *   [관계 select]                                       [저장하기]
 * 3a/3c 차이는 **tone 뿐**(관계 기본값·아바타/버튼 색) — 마크업/동작은 공용.
 *
 * 불변 #5(사람 저장은 결과의 부산물): 선입력 폼 아님 — 결과가 이미 쓴 birth·표시명을 재사용해
 *   탭 1회로 저장. 저장 로직/스토리지는 호출부(savePerson) 소유 — 여기선 onSave(relation) 호출만.
 * 불변 #2: 노출 문자열 전부 주입(자체 리터럴 0). 인라인 hex 0(tokens.css var()만).
 * 프라이버시: 표시는 결과에 이미 노출된 표시명뿐(내부 id·생년 미노출).
 *
 * @param {object} opts
 * @param {{nickname?:string, birth:string}} opts.person 저장 대상(결과가 이미 쓴 값)
 * @param {'bond'|'date'} [opts.tone='bond'] 상황 톤(세이지/로즈) — 색만 분기
 * @param {string} opts.hint        "저장해두면 매일 흐름을 볼 수 있어요"(t('save.rowHint'))
 * @param {string} opts.saveLabel   t('save.person')
 * @param {string} opts.savedLabel  t('save.saved')
 * @param {string} opts.relationLabel t('save.relationLabel') — select aria-label
 * @param {Array<{value:string,label:string}>} opts.relationOptions relation 선택지
 * @param {string} [opts.defaultRelation] 기본 relation(bond=friend · date=partner)
 * @param {(relation:string)=>(boolean|void)} opts.onSave 저장 실행(호출부가 savePerson+trackPersonSave)
 * @returns {HTMLElement}
 */
const TONE = {
  bond: { avatarBg: 'var(--token-good-bg)', avatarFg: 'var(--token-good-fg)', btnBg: 'var(--token-good-fg)' },
  date: { avatarBg: 'var(--situation-date)', avatarFg: 'var(--save-date-accent)', btnBg: 'var(--save-date-accent)' },
};

import { firstChar } from '../firstChar.js';

export function SaveRowCard({
  person,
  tone = 'bond',
  hint,
  saveLabel,
  savedLabel,
  relationLabel,
  relationOptions = [],
  defaultRelation = 'friend',
  onSave,
}) {
  const c = TONE[tone] || TONE.bond;
  const name = (person && person.nickname) ? String(person.nickname) : '';

  const card = document.createElement('div');
  card.className = 'save-row-card';
  card.setAttribute('style',
    'background:var(--color-surface);border:1px solid var(--color-border);border-radius:20px;' +
    'padding:18px;display:flex;flex-direction:column;gap:14px;');

  // ── 헤더: 아바타 + 이름/힌트 ──
  const head = document.createElement('div');
  head.setAttribute('style', 'display:flex;align-items:center;gap:12px;');

  const avatar = document.createElement('span');
  avatar.setAttribute('aria-hidden', 'true');
  avatar.setAttribute('style',
    `width:40px;height:40px;border-radius:50%;background:${c.avatarBg};color:${c.avatarFg};` +
    'display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:600;flex:none;');
  avatar.textContent = firstChar(name.trim()); // 표시명 첫 글자(생년·id 미노출)
  head.appendChild(avatar);

  const texts = document.createElement('div');
  texts.setAttribute('style', 'flex:1;min-width:0;');
  const nameEl = document.createElement('div');
  nameEl.setAttribute('style', 'font-size:15px;font-weight:600;');
  nameEl.textContent = name;
  const hintEl = document.createElement('div');
  hintEl.setAttribute('style', 'font-size:12.5px;color:var(--color-text-faint);margin-top:1px;');
  hintEl.textContent = hint || '';
  texts.append(nameEl, hintEl);
  head.appendChild(texts);
  card.appendChild(head);

  // ── 컨트롤: 관계 select + 저장 버튼 ──
  const controls = document.createElement('div');
  controls.setAttribute('style', 'display:flex;gap:10px;');

  const select = document.createElement('select');
  select.className = 'save-row-card__select';
  select.setAttribute('aria-label', relationLabel || '');
  select.setAttribute('style',
    'flex:1;min-width:0;background:var(--color-surface);border:1px solid var(--color-border);' +
    'border-radius:14px;padding:12px 14px;font-size:var(--type-input-size);color:var(--color-text);' +
    'min-height:48px;-webkit-appearance:none;appearance:none;cursor:pointer;');
  for (const opt of relationOptions) {
    const o = document.createElement('option');
    o.value = opt.value;
    o.textContent = opt.label;
    if (opt.value === defaultRelation) o.selected = true;
    select.appendChild(o);
  }
  controls.appendChild(select);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'save-row-card__btn tap';
  btn.setAttribute('style',
    `flex:none;background:${c.btnBg};border:none;color:var(--color-on-primary);font-size:14px;` +
    'font-weight:600;padding:0 22px;min-height:48px;border-radius:14px;cursor:pointer;');
  btn.textContent = saveLabel;
  controls.appendChild(btn);

  card.appendChild(controls);

  let saved = false;
  btn.addEventListener('click', () => {
    if (saved) return;
    // false = 저장되지 않았다 → 버튼을 그대로 두어 다시 누를 수 있게 한다.
    if (typeof onSave === 'function' && onSave(select.value) === false) return;
    saved = true;
    btn.disabled = true;
    select.disabled = true;
    btn.textContent = savedLabel;
  });

  return card;
}
