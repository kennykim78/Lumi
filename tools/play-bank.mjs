#!/usr/bin/env node
// Content banks (markdown) -> content/ko/_play/<game>.json. Safe to run again after the banks grow.
//
//   node tools/play-bank.mjs <bankDir> [outDir]
//
// An item keeps its number for good: it is matched by bucket + text, a new text gets the bucket's
// `next`, and a number is never used twice. Editing a text therefore makes a new item. Top-level keys
// other than `game` and `buckets` (hand-written screen copy) are left as they are. Close-friend
// sections go to <game>.close.json, which the app does not load.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** Section heading (without its note in parentheses) -> bucket. A heading not listed here stops the build. */
const BUCKETS = {
  bomb: {
    '이름 대기': 'naming', '글자 놀이': 'letters', '우리 모임': 'us', '상상': 'imagine', '소리와 흉내': 'sound',
    '반대와 순발력': 'opposite', '몸으로': 'body', '셋을 빠르게': 'three', '바로 고르기': 'pick', '가벼운 설렘': 'romance',
    '친한친구': 'close', '라운드 규칙': 'rule', '긴장 표시': 'pace', '터지는 순간': 'boom', '끝난 뒤 붙는 이름': 'title', '슬롯 틀': 'slot',
  },
  'how-alike': {
    '생활': 'life', '먹는 것': 'food', '마음과 사이': 'heart', '취향': 'taste', '만약에': 'if', '가벼운 설렘': 'romance',
    '친한친구': 'close', '결과 한 줄': 'result', '끝난 뒤 붙는 이름': 'title',
  },
  'ideal-type': {
    '장점': 'strength', '귀여운 단점': 'flaw', '버릇': 'habit', '연락하는 방식': 'contact', '친구로서 나': 'friend',
    '좋아하는 음식': 'food', '닮은 동물': 'animal', '취미': 'hobby', '쉬는 날': 'dayoff', '가 보고 싶은 곳': 'place',
    '작은 행복': 'joy', '계절과 날씨': 'season', '음악': 'music', '설레는 순간': 'flutter', '둘 중 하나': 'either',
    '친한친구: 겉모습과 몸': 'close-look', '친한친구: 돈': 'close-money', '친한친구: 건강': 'close-health',
    '순위 이름': null, '순위 이름/1위': 'rank-first', '순위 이름/가운데': 'rank-middle', '순위 이름/마지막이거나 0표': 'rank-last',
    '대결 화면 한 줄': 'duel',
  },
  mafia: {
    '밤의 속마음 질문: 믿음': 'trust', '밤의 속마음 질문: 같이 하고 싶은 일': 'together', '밤의 속마음 질문: 고마움과 칭찬': 'thanks',
    '밤의 속마음 질문: 상상': 'imagine', '밤의 속마음 질문: 오늘 밤': 'tonight', '무대': 'stage', '첫날 밤 한 줄': 'first-night',
    '아침: 아무도 안 나갔을 때': 'morning-safe', '아침: 누군가 나갔을 때': 'morning-out', '낮 투표로 나갔을 때': 'day-out',
    '투표가 같을 때': 'tie', '나간 사람에게': 'to-out', '끝: 시민이 이겼을 때': 'town-wins', '끝: 마피아가 이겼을 때': 'mafia-wins',
    '끝난 뒤 붙는 이름': 'title',
  },
  penalty: {
    '몸으로': 'body', '표정과 연기': 'act', '소리와 노래': 'sound', '서로에게': 'each-other', '다음 놀이까지': 'until-next',
    '그리기와 보여 주기': 'draw', '상상과 말': 'talk', '운 좋은 칸': 'lucky', '별명': null, '별명/앞말': 'nickname-head',
    '별명/뒷말': 'nickname-tail', '뽑힌 순간': 'picked',
  },
  'guess-my-mind': {
    '속마음': 'inner', '보이는 나': 'seen', '만약에': 'if', '좋아하는 것': 'likes', '가벼운 설렘': 'romance', '숫자로': 'number',
    '친한친구': 'close', '맞혔을 때와 틀렸을 때': 'result', '끝난 뒤 붙는 이름': 'title',
  },
  together: {
    '지금 바로': 'now', '먹으러': 'eat', '밖으로': 'outside', '안에서': 'inside', '다음 모임 약속': 'next-time',
    '작은 내기': 'bet', '마음 나누기': 'share', '정해진 뒤 한 줄': 'decided', '장소': 'where', '모습': 'how', '행동': 'what',
  },
};
export const GAMES = Object.keys(BUCKETS);
const PACE = { '느리게': 'slow', '보통': 'normal', '빠르게': 'fast', '속임수': 'trick' };

/** Short stable mark for "these filled sentences come from one frame". */
function frameMark(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return (h >>> 0).toString(36);
}

/** `frame | name: a, b | other: c, d` -> every filled sentence. */
function fill(line, fail) {
  const [frame, ...lists] = line.split(' | ');
  let out = [frame];
  for (const list of lists) {
    const colon = list.indexOf(':');
    const slot = `{${list.slice(0, colon).trim()}}`;
    const values = list.slice(colon + 1).split(',').map(v => v.trim()).filter(Boolean);
    if (colon < 1 || !frame.includes(slot) || !values.length) fail('bad slot list: ' + list);
    out = out.flatMap(sentence => values.map(value => sentence.replaceAll(slot, value)));
  }
  if (out.some(sentence => /\{[^{}]*\}/.test(sentence))) fail('slot left empty: ' + line);
  const g = frameMark(frame);
  return out.map(text => ({ text, g }));
}

function entry(game, bucket, line, fail) {
  if (game === 'bomb' && bucket === 'slot') return fill(line, fail);
  if (game === 'bomb' && bucket === 'pace') {
    const colon = line.indexOf(':');
    const pace = PACE[line.slice(0, colon)];
    if (!pace) fail('unknown pace: ' + line);
    return [{ text: line.slice(colon + 1).trim(), pace }];
  }
  const parts = line.split(' | ').map(part => part.trim());
  if (parts.length === 1) return [{ text: parts[0] }];
  if (parts.length === 2 && game === 'ideal-type') return [{ text: parts[0], glyph: parts[1] }];
  if (parts.length === 2) return [{ text: parts[0], options: parts[1].split(' / ').map(v => v.trim()) }];
  if (parts.length === 3 && game === 'mafia' && bucket === 'stage') return [{ text: parts[0], intro: parts[1], night: parts[2] }];
  return fail('too many | in: ' + line);
}

/** @returns {Record<string, object[]>} bucket -> entries without numbers */
function parseBank(game, markdown) {
  const map = BUCKETS[game];
  const buckets = {};
  let section = null, bucket = null;
  markdown.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    const fail = why => { throw new Error(`${game}.md line ${index + 1}: ${why}`); };
    const heading = /^(##|###) +(.*)$/.exec(line);
    if (heading) {
      const name = heading[2].replace(/\s*\([^()]*\)$/, '');
      if (heading[1] === '##') section = name;
      const full = heading[1] === '##' ? name : `${section}/${name}`;
      if (!Object.hasOwn(map, full)) fail('unknown heading: ' + full);
      bucket = map[full];
      if (bucket) buckets[bucket] ??= [];
      return;
    }
    if (section === null || !line) return; // the notes above the first section
    if (!line.startsWith('- ') || !bucket) fail('not an item line: ' + line);
    buckets[bucket].push(...entry(game, bucket, line.slice(2).trim(), fail));
  });
  return buckets;
}

/** Give numbers: an item already in `old` keeps its own, a new one takes the bucket's `next`. */
function number(game, parsed, old, repeated) {
  const out = {};
  for (const name of new Set([...Object.keys(parsed), ...Object.keys(old)])) {
    const known = new Map((old[name]?.items ?? []).map(item => [item.text, item.n]));
    let next = old[name]?.next ?? 1;
    const texts = new Set();
    const items = [];
    for (const item of parsed[name] ?? []) {
      if (texts.has(item.text)) { repeated.push(`${game}.${name}: ${item.text}`); continue; }
      texts.add(item.text);
      items.push({ n: known.get(item.text) ?? next++, ...item });
    }
    out[name] = { next, items };
  }
  return out;
}

/** One item a line, so a change in the bank reads as a change of lines. */
function print(pack) {
  const buckets = Object.entries(pack.buckets).map(([name, { next, items }]) =>
    `  ${JSON.stringify(name)}: { "next": ${next}, "items": [${items.map(i => '\n   ' + JSON.stringify(i)).join(',')}\n  ] }`);
  const rest = Object.entries(pack).filter(([key]) => key !== 'game' && key !== 'buckets')
    .map(([key, value]) => `,\n ${JSON.stringify(key)}: ${JSON.stringify(value, null, 1).replace(/\n/g, '\n ')}`);
  return `{\n "game": ${JSON.stringify(pack.game)},\n "buckets": {\n${buckets.join(',\n')}\n }${rest.join('')}\n}\n`;
}

/** Read every bank first and write only when all of them parse. */
export function build(bankDir, outDir, games = GAMES) {
  const repeated = [], files = [];
  for (const game of games) {
    const parsed = parseBank(game, readFileSync(join(bankDir, `${game}.md`), 'utf8'));
    for (const close of [false, true]) {
      const file = join(outDir, close ? `${game}.close.json` : `${game}.json`);
      const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
      const part = Object.fromEntries(Object.entries(parsed).filter(([name]) => name.startsWith('close') === close));
      if (!Object.keys(part).length && !old.buckets) continue;
      const pack = { ...old, game, buckets: number(game, part, old.buckets ?? {}, repeated) };
      files.push([file, print(pack), pack]);
    }
  }
  mkdirSync(outDir, { recursive: true });
  for (const [file, text] of files) writeFileSync(file, text);
  return { repeated, files: files.map(([file, , pack]) => [file, Object.values(pack.buckets).reduce((sum, b) => sum + b.items.length, 0)]) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [bankDir, outDir = fileURLToPath(new URL('../content/ko/_play', import.meta.url))] = process.argv.slice(2);
  if (!bankDir) {
    console.error('usage: node tools/play-bank.mjs <bankDir> [outDir]');
    process.exit(2);
  }
  const report = build(bankDir, outDir);
  for (const [file, count] of report.files) console.log(`${count}\t${file}`);
  for (const line of report.repeated) console.log('repeated, skipped: ' + line);
}
