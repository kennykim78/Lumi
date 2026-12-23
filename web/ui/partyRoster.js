// RC39 B4 · party 표시 전용 투영. 원래 이름으로 무명/이니셜을 정하고 생일 필드는 넘기지 않는다.
import { t } from '../i18nClient.js';

/**
 * Display only: equal names in one room get numbers in member id order, so a person keeps one number on every screen.
 * A longer name takes its number in front, where an ellipsis cannot cut it off.
 * @param {{ id: string, name: string }[]} list everyone in the room
 * @returns {string[]} the names to show, in list order
 */
export function numberSameNames(list) {
  const names = list.map(({ name }) => name);
  const taken = new Set(names);
  const out = [...names];
  for (const name of taken) {
    const seats = names.flatMap((n, i) => (n && n === name ? [i] : []));
    if (seats.length < 2) continue;
    const numbered = n => (name.length > 3 ? `${n} ${name}` : `${name} ${n}`);
    let n = 0;
    for (const seat of seats.sort((a, b) => String(list[a].id).localeCompare(String(list[b].id)))) {
      do n++; while (taken.has(numbered(n)));
      out[seat] = numbered(n);
    }
  }
  return out;
}

export function toPartyRosterMembers(members, hostId, meId) {
  const list = Array.isArray(members) ? members : [];
  // Same rule as the board (boardView withDisplayNames): number unnamed members in id order, only when there are several.
  const unnamed = list.filter(m => !String(m?.nickname ?? '').trim()).map(m => m?.id).sort();
  const roster = list.map(m => {
    const nickname = String(m?.nickname ?? '');
    const anonymous = !nickname.trim();
    return {
      name: !anonymous ? nickname : unnamed.length > 1 ? `${t('party.anonymousMember')} ${unnamed.indexOf(m?.id) + 1}` : t('party.anonymousMember'),
      initial: anonymous ? '·' : Array.from(nickname.trim())[0],
      anonymous,
      isHost: !!hostId && m?.id === hostId,
      isMe: !!meId && m?.id === meId,
    };
  });
  const names = numberSameNames(roster.map(({ name }, i) => ({ id: list[i]?.id, name })));
  return roster.map((m, i) => ({ ...m, name: names[i] }));
}

const AVATARS = [
  ['var(--token-mid-bg)', 'var(--token-mid-fg)'],
  ['var(--palette-violet-tint)', 'var(--palette-violet)'],
  ['var(--palette-sage-tint)', 'var(--palette-sage)'],
  ['var(--palette-rose-tint)', 'var(--palette-rose)'],
];
const esc = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export function partyRosterRow(m, i, labels) {
  const anonymous = m?.anonymous === true || !String(m?.name ?? '').trim();
  const [bg, fg] = anonymous ? ['var(--color-surface-sunken)', 'var(--color-text-soft)'] : AVATARS[i % AVATARS.length];
  const badge = m?.isHost
    ? `<span class="party-roster__host" data-role="hostBadge">${esc(labels.host)}</span>`
    : m?.isMe && labels.me ? `<span class="party-roster__me">${esc(labels.me)}</span>` : '';
  return `<div class="party-roster__row" data-role="member"><span class="party-roster__avatar" aria-hidden="true" style="background:${bg};color:${fg};">${esc(anonymous ? '·' : m?.initial)}</span><span class="party-roster__name${anonymous ? ' party-roster__name--anonymous' : ''}" data-role="memberName">${esc(String(m?.name ?? '').trim() ? m.name : t('party.anonymousMember'))}</span>${badge}</div>`;
}
