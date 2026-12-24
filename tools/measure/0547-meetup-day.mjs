// A reopened meetup keeps its first day (c8d5c4f5, web/history.js). Test-only exact removal of those
// two added lines, so the older byte ledgers stay unchanged. Any other edit still reaches them.
// The newest layer (0569) is undone first: web/history.js reaches no other chain that does it.
import { beforePlayAlmanac } from './0569-play-almanac.mjs';

const FILE = 'web/history.js';
const ADDED = /  \/\/ The meetup keeps the day it was first held: reopening the board after midnight must not move it\.\r?\n  if \(prev && prev\.date\) snapshot = \{ \.\.\.snapshot, date: prev\.date \};\r?\n/;

export function beforeMeetupDay(file, source) {
  return file === FILE && typeof source === 'string' ? beforePlayAlmanac(file, source).replace(ADDED, '') : source;
}
