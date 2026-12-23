// P1/P2 exact reversal. Old 0541/0540 digests remain unchanged; no visual coverage.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { beforeNewHome } from './0546-new-home.mjs';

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
    sizeSkipReply: ['이건 넘어갈게요.', '걱정 크기는 고르지 않을게요.'],
    skipSize: ['넘어갈게요', '크기는 고르지 않을래요'],
    obstacle: ['조심할 점', '함께 살펴볼 걸림돌이에요'],
    // Approved today mock (2026-12-23).
    whenQuestion: ['하루 중 언제 가장 신경 쓰이나요? 아래에서 시간을 눌러 주세요.', '하루 중 언제인가요?'],
    sizeQuestion: ['얼마나 신경 쓰이는지도 알려 주세요. 막대를 밀어서 정하면 되고, 넘어가셔도 괜찮아요.', '얼마나 마음이 쓰이나요? 1부터 5까지 골라 주세요.'],
    sizeReply: ['다섯 칸 가운데 {size}칸만큼 신경 쓰여요.', '다섯 단계 중에서 {size}단계예요.'],
    continue: ['이만큼이에요', '이 정도로 정할게요'],
    pickQuestion: ['일곱 장을 펼쳐 놓았어요. 마음이 가는 세 장을 차례로 골라 주세요. 처음 고른 카드는 「지금」, 두 번째는 「걸림돌」 자리에 놓여요. 세 번째는 「해 볼 일」 자리예요.', '일곱 장 가운데 세 장을 골라 주세요.'],
    openForMe: ['손으로 고르지 않고 바로 열기', '대신 골라 주세요'],
    reason: ['왜 그런가요', '이렇게 읽은 이유예요'],
    sizeTitle: ['걱정 크기에 맞는 한마디', '마음이 쓰이는 정도에 맞춰 말씀드릴게요'],
    why: ['왜 이걸 먼저 보여 드렸는지', '이 내용을 먼저 보여 드린 이유예요'],
    unchanged: ['바뀌지 않은 것', '바뀌지 않은 것도 알려 드릴게요'],
  },
  'i18n/vi.json': {
    title: ['Lá bài hôm nay', 'Cùng xem vận trình hôm nay'],
    shuffleQuestion: ['Bạn hãy nhấn vào xấp bài để xáo. Nhấn bao nhiêu lần tùy bạn thích.', 'Hãy xáo bài rồi chọn ba lá.'],
    shuffle: ['Nhấn vào xấp bài để xáo', 'Xáo bài'],
  },
});

// Report archive points to the person screen (307fbe43): [current, before] under report.archive.
const ARCHIVE = Object.freeze({
  emptyHint: ['사람 화면에서 상대를 고르고 궁합 리포트를 열면 여기서 다시 볼 수 있어요. 기기를 바꾸면 이전 기록은 따라오지 않아요.', '사람을 고르고 궁합에서 관계 리포트를 열면 여기서 다시 볼 수 있어요. 기기를 바꾸면 이전 기록은 따라오지 않아요.'],
  notKept: ['이 리포트는 처음 연 모습 그대로 보관되지 않았어요. 사람 화면에서 상대를 고르고 리포트를 다시 열면 그때부터 그대로 보관해요.', '이 리포트는 처음 연 모습 그대로 보관되지 않았어요. 궁합에서 리포트를 다시 열면 그때부터 그대로 보관해요.'],
});

export function beforeGroupPair(file, source, { ifCurrent = false } = {}) {
  source = beforeNewHome(file, source);
  const row = groupPairRows[file];
  if (row && typeof source !== 'string' && /^i18n\//.test(file)) {
    // Older copy ledgers compare parsed JSON: drop the keys added after them and
    // restore the strings reworded after them.
    const reworded = Object.entries(REWORDED[file] ?? {}).filter(([key, [now]]) => source?.v2talk?.[key] === now);
    const moved = file === 'i18n/ko.json'
      ? Object.entries(ARCHIVE).filter(([key, [now]]) => source?.report?.archive?.[key] === now) : [];
    if (source?.people?.editTitle === undefined && source?.people?.editDuplicate === undefined
      && source?.board?.replay?.emptyStart === undefined && source?.settings?.whereUsed === undefined
      && source?.party?.closeFriendsLocked === undefined && source?.signal?.invite?.copyFailed === undefined
      && source?.v2friendtalk?.axisZodiac === undefined && source?.v2talk?.restart === undefined
      && !reworded.length && !moved.length) return source;
    const copy = structuredClone(source);
    delete copy.v2talk?.restart; // today chat restart link, added after these layers
    // Result chart words added after these layers (friend talk).
    for (const key of ['axisZodiac', 'axisElement', 'axisSaju', 'axisStar', 'fitGood', 'fitFill', 'fitMid', 'fitAdjust']) delete copy.v2friendtalk?.[key];
    delete copy.signal?.invite?.copyFailed;
    for (const [key, [, before]] of reworded) copy.v2talk[key] = before;
    for (const [key, [, before]] of moved) copy.report.archive[key] = before;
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
