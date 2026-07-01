/**
 * Roster — 파티 대기 로스터(합류 인원 표시).
 * Wave-2a: 최초 get 1회의 현재 인원 스냅샷. 2~3초 폴링 갱신은 Wave-2b(B3-7).
 * 불변 #2: 노출 문자열 전부 t() 값 주입. 제3자 최소노출 — 닉네임/없으면 익명 라벨만.
 *
 * @param {object} opts
 * @param {Array<{id:string, nickname?:string}>} [opts.members=[]]  Room.members
 * @param {string} opts.title  t('party.rosterTitle')
 * @param {(count:number) => string} opts.countLabel  n → t('party.rosterCount',{count})
 * @param {string} [opts.anonymous]  닉네임 없는 멤버 대체 표기(t() 값)
 * @param {string} [opts.waiting]  0명/대기 안내(t('party.waitingMembers'))
 * @returns {HTMLElement}
 */
export function Roster({ members = [], title, countLabel, anonymous = '', waiting = '' }) {
  const el = document.createElement('div');
  el.className = 'roster';

  const head = document.createElement('div');
  head.className = 'stack--tight stack';
  const heading = document.createElement('span');
  heading.className = 't-h2';
  heading.textContent = title;
  const count = document.createElement('span');
  count.className = 'room-code__label num';
  count.textContent = typeof countLabel === 'function' ? countLabel(members.length) : '';
  head.append(heading, count);
  el.appendChild(head);

  if (members.length === 0) {
    const wait = document.createElement('p');
    wait.className = 'roster__waiting';
    wait.textContent = waiting;
    el.appendChild(wait);
    return el;
  }

  const list = document.createElement('ul');
  list.className = 'roster__list';
  for (const m of members) {
    const chip = document.createElement('li');
    chip.className = 'roster__chip';
    chip.textContent = (m && m.nickname) ? m.nickname : anonymous;
    list.appendChild(chip);
  }
  el.appendChild(list);

  return el;
}
