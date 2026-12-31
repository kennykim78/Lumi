// Kenny 12/28: three approved yut sentences, ambiguous birth fallback, KR release.
// Reverse exact registered blocks before 0577; existing digests are never replaced.
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { beforeMoveDeleteHold } from './0579-move-delete-hold.mjs';
import { beforeSilentJudged } from './0582-silent-judged.mjs';
import { beforeCiStatic } from './0583-ci-static.mjs';
import { beforePrivacySentences } from './0584-privacy-sentences.mjs';
import { beforeLongNames } from './0585-long-names.mjs';
import { beforeAlmanacOn } from './0586-almanac-on.mjs';
import { beforeSeatTen } from './0587-seat10-ring.mjs';
import { beforeSeatSeven } from './0588-seat7-ring.mjs';
import { beforeLocaleList } from './0589-locale-list.mjs';
import { beforeEmptyCells } from './0590-empty-cells.mjs';
import { beforeDeviceCountry } from './0591-device-country.mjs';
import { beforeInviteLine } from './0592-invite-line.mjs';
import { beforeViGaps } from './0593-vi-gaps.mjs';
import { beforeDefaultLanguage } from './0594-default-language.mjs';
import { beforeLanguagePicker } from './0595-language-picker.mjs';
import { beforeOpenLanguage } from './0596-open-language.mjs';
import { beforeBusinessName } from './0597-business-name.mjs';
import { beforePushOn } from './0598-push-on.mjs';
import { beforeKoGate } from './0599-ko-gate.mjs';
import { beforeLegalTranslation } from './0600-legal-translation.mjs';
import { beforeVnScreens } from './0601-vn-screens.mjs';

export const yutReleaseLayer = JSON.parse(readFileSync(new URL('./fixtures/0578-yut-release.json', import.meta.url), 'utf8'));

export function beforeYutRelease(file, source) {
  source = beforeVnScreens(file, source); // 0601 (newest layer) comes first.
  source = beforeLegalTranslation(file, source); // 0600 comes next.
  source = beforeKoGate(file, source); // 0599 comes next.
  source = beforePushOn(file, source); // 0598 comes next.
  source = beforeBusinessName(file, source); // 0597 comes next.
  source = beforeOpenLanguage(file, source); // 0596 comes next.
  source = beforeLanguagePicker(file, source); // 0595 comes next.
  source = beforeDefaultLanguage(file, source); // 0594 comes next.
  source = beforeViGaps(file, source); // 0593 comes next.
  source = beforeInviteLine(file, source); // 0592 comes next.
  source = beforeDeviceCountry(file, source); // 0591 comes next.
  source = beforeEmptyCells(file, source); // 0590 comes next.
  source = beforeLocaleList(file, source); // 0589 comes next.
  source = beforeSeatSeven(file, source); // 0588 comes next.
  source = beforeSeatTen(file, source); // 0587 comes next.
  source = beforeAlmanacOn(file, source); // 0586 comes next.
  source = beforeLongNames(file, source); // 0585 (newest layer) comes first.
  source = beforePrivacySentences(file, source); // 0584 (newer) comes next.
  source = beforeSilentJudged(file, beforeMoveDeleteHold(file, beforeCiStatic(file, source))); // 0583, 0579 and 0582 (newer) come first.
  const row = yutReleaseLayer.rows[file];
  if (!row) return source;
  if (typeof source !== 'string') {
    if (!source || typeof source !== 'object' || Array.isArray(source)) return source;
    const result = structuredClone(source);
    const target = row.addedFeatures ? result.features : result;
    for (const [key, value] of Object.entries(row.addedFeatures || row.added || {})) {
      if (target && isDeepStrictEqual(target[key], value)) delete target[key];
    }
    return result;
  }
  let text = source.replaceAll('\r\n', '\n');
  for (const [now, old] of row.reverse) {
    if (text.split(now).length !== 2) return source;
    text = text.replace(now, () => old);
  }
  return text;
}
