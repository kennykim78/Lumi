// RC39 B4 · party 표시 전용 투영. 원래 이름으로 무명/이니셜을 정하고 생일 필드는 넘기지 않는다.
import { t } from '../i18nClient.js';

export function toPartyRosterMembers(members, hostId, meId) {
  const list = Array.isArray(members) ? members : [];
  // Same rule as the board (boardView withDisplayNames): number unnamed members in id order, only when there are several.
  const unnamed = list.filter(m => !String(m?.nickname ?? '').trim()).map(m => m?.id).sort();
  return list.map(m => {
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
