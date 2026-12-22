// P1/P2 exact reversal. Old 0541/0540 digests remain unchanged; no visual coverage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

export const groupPairHash = source => createHash('sha256').update(source).digest('hex');
export const groupPairRows = JSON.parse(readFileSync(new URL('./fixtures/0542-group-pair.json', import.meta.url), 'utf8'));

// Strings reworded after these layers (today chat, 378a19bb): [current, before]. A parsed
// copy gets the old string back only when it holds exactly the registered current one.
const REWORDED = Object.freeze({
  'i18n/ko.json': {
    title: ['오늘의 카드', '오늘의 운을 함께 살펴봐요'],
    shuffleQuestion: ['카드 더미를 눌러서 섞어 주세요. 마음이 내키는 만큼 여러 번 눌러도 돼요.', '이제 카드를 섞고 세 장을 골라 볼게요.'],
    shuffle: ['카드 더미를 눌러 섞어요', '카드를 섞을게요'],
    // Plain-wording pass (2026-12-22).
    sizeSkipReply: ['이 질문은 건너뛸게요.', '걱정 크기는 고르지 않을게요.'],
    skipSize: ['이 질문은 건너뛸래요', '크기는 고르지 않을래요'],
    obstacle: ['조심하면 좋은 점이에요', '함께 살펴볼 걸림돌이에요'],
  },
  'i18n/vi.json': {
    title: ['Lá bài hôm nay', 'Cùng xem vận trình hôm nay'],
    shuffleQuestion: ['Bạn hãy nhấn vào xấp bài để xáo. Nhấn bao nhiêu lần tùy bạn thích.', 'Hãy xáo bài rồi chọn ba lá.'],
    shuffle: ['Nhấn vào xấp bài để xáo', 'Xáo bài'],
  },
});

export function beforeGroupPair(file, source, { ifCurrent = false } = {}) {
  const row = groupPairRows[file];
  if (row && typeof source !== 'string' && /^i18n\//.test(file)) {
    // Older copy ledgers compare parsed JSON: drop the keys added after them and
    // restore the strings reworded after them.
    const reworded = Object.entries(REWORDED[file] ?? {}).filter(([key, [now]]) => source?.v2talk?.[key] === now);
    if (source?.people?.editTitle === undefined && source?.people?.editDuplicate === undefined
      && source?.board?.replay?.emptyStart === undefined && source?.settings?.whereUsed === undefined
      && source?.party?.closeFriendsLocked === undefined && source?.signal?.invite?.copyFailed === undefined
      && !reworded.length) return source;
    const copy = structuredClone(source);
    delete copy.signal?.invite?.copyFailed;
    for (const [key, [, before]] of reworded) copy.v2talk[key] = before;
    delete copy.people?.editTitle;
    delete copy.people?.editDuplicate;
    delete copy.board?.replay?.emptyStart;
    delete copy.party?.closeFriendsLocked;
    for (const key of ['whereUsed', 'clearAnswers', 'clearAnswersAgain', 'clearAnswersDone']) delete copy.settings?.[key];
    return copy;
  }
  if (!row || typeof source !== 'string') return source;
  const text = source.replaceAll('\r\n', '\n'), digest = groupPairHash(text);
  if (digest === row.beforeSha256) return source;
  if (ifCurrent) {
    let probe = text;
    for (const [next, old] of row.reverse) {
      if (probe.split(next).length !== 2) return source;
      probe = probe.replace(next, () => old);
    }
  }
  if (!ifCurrent) assert.equal(digest, row.afterSha256, '0542 registered file: ' + file);
  let before = text;
  for (const [next, old] of row.reverse) {
    assert.equal(before.split(next).length, 2, '0542 registered hunk: ' + file);
    before = before.replace(next, () => old);
  }
  if (digest === row.afterSha256) assert.equal(groupPairHash(before), row.beforeSha256, '0542 restored file: ' + file);
  return before;
}
