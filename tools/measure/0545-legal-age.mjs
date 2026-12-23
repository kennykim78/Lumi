// Korean minimum age 13 -> 15 in the legal text (Kenny 12/23). Test-only exact reversal; older ledgers stay unchanged.
import { beforeKennyCopy } from './0548-kenny-copy.mjs';

const TEXT = 'content/ko/legal.json';
const VERSIONS = 'content/ko/_versions.json';
// 0548 (newer layer: the together-play name, legal version 11) is reversed first.
// [current, before] in the raw legal file.
const LINES = [
  ['"version": 10,', '"version": 9,'],
  ['"updatedAt": "2026-12-23",\n    "reviewNotice": "본 초안', '"updatedAt": "2026-11-25",\n    "reviewNotice": "본 초안'],
  ['"updatedAt": "2026-12-23",\n    "reviewNotice": "본 이용약관', '"updatedAt": "2026-11-01",\n    "reviewNotice": "본 이용약관'],
  ['만 15세 이상 이용할 수 있습니다.', '만 13세 이상 이용할 수 있습니다.'],
  ['만 15세 이상 이용할 수 있으며', '만 13세 이상 이용할 수 있으며'],
];
const DATES = { privacy: '2026-11-25', terms: '2026-11-01' };

export function beforeLegalAge(file, value) {
  value = beforeKennyCopy(file, value);
  if (file === VERSIONS) return value?.legal === 11 ? { ...value, legal: 10 } : value;
  if (file !== TEXT || value?.version !== 10) return value;
  const copy = structuredClone(value);
  copy.version = 9;
  for (const [part, date] of Object.entries(DATES)) {
    if (!copy[part]) continue;
    copy[part].updatedAt = date;
    for (const section of copy[part].sections ?? []) section.body = section.body.replace('만 15세 이상', '만 13세 이상');
  }
  return copy;
}

// Raw-text form for the byte locks: line endings stay as they were.
export function beforeLegalAgeSource(file, source) {
  if (file !== TEXT && file !== VERSIONS) return source;
  const crlf = source.includes('\r\n');
  let text = beforeKennyCopy(file, source.replaceAll('\r\n', '\n'));
  if (file === VERSIONS) {
    text = text.replace('"legal": 11,', '"legal": 10,');
    return crlf ? text.replaceAll('\n', '\r\n') : text;
  }
  for (const [next, old] of LINES) text = text.replace(next, () => old);
  return crlf ? text.replaceAll('\n', '\r\n') : text;
}
