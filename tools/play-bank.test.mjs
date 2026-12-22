// tools/play-bank.mjs: bank markdown -> content/ko/_play/*.json with permanent item numbers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, GAMES } from './play-bank.mjs';

const BOMB = ['# bank', '- preamble line, not an item', '', '## 이름 대기', '- 가 하나', '- 가 둘', '', '## 가벼운 설렘', '- 설렘 하나',
  '## 친한친구', '- 가까운 하나', '## 긴장 표시 (pace labels)', '- 느리게: 조용해요.', '## 슬롯 틀 (each line multiplies)',
  '- 「{글자}」로 말해 주세요. | 글자: 나, 다', '- {사람}처럼 {엉뚱한 것} 말 | 사람: 왕, 아기 | 엉뚱한 것: 컵, 솔', ''].join('\n');

function workspace(files) {
  const root = mkdtempSync(join(tmpdir(), 'lumi-play-bank-'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, name), text);
  return root;
}
const read = (dir, name) => JSON.parse(readFileSync(join(dir, name), 'utf8'));
const ids = (pack) => Object.entries(pack.buckets)
  .flatMap(([bucket, { items }]) => items.map(item => `${bucket}|${item.text}|${item.n}`)).sort();

test('items get numbers per bucket; close-friend sections go to a separate file', () => {
  const dir = workspace({ 'bomb.md': BOMB });
  try {
    build(dir, dir, ['bomb']);
    const main = read(dir, 'bomb.json'), close = read(dir, 'bomb.close.json');
    assert.deepEqual(main.buckets.naming.items, [{ n: 1, text: '가 하나' }, { n: 2, text: '가 둘' }]);
    assert.equal(main.buckets.naming.next, 3);
    assert.deepEqual(main.buckets.romance.items.map(i => i.text), ['설렘 하나']);
    assert.deepEqual(main.buckets.pace.items[0], { n: 1, text: '조용해요.', pace: 'slow' });
    assert.equal(main.buckets.close, undefined);
    assert.deepEqual(close.buckets.close.items, [{ n: 1, text: '가까운 하나' }]);
    assert.ok(!JSON.stringify(main).includes('가까운'));
    assert.deepEqual(main.buckets.slot.items.map(i => i.text), [
      '「나」로 말해 주세요.', '「다」로 말해 주세요.', '왕처럼 컵 말', '왕처럼 솔 말', '아기처럼 컵 말', '아기처럼 솔 말']);
    const groups = main.buckets.slot.items.map(i => i.g);
    assert.equal(groups[0], groups[1]);
    assert.notEqual(groups[0], groups[2]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rerun: a new or removed item changes no old number, and hand-added keys stay', () => {
  const dir = workspace({ 'bomb.md': BOMB });
  try {
    build(dir, dir, ['bomb']);
    const before = ids(read(dir, 'bomb.json'));
    const first = readFileSync(join(dir, 'bomb.json'), 'utf8');
    build(dir, dir, ['bomb']);
    assert.equal(readFileSync(join(dir, 'bomb.json'), 'utf8'), first, 'same input, same bytes');

    writeFileSync(join(dir, 'bomb.json'), JSON.stringify({ ...read(dir, 'bomb.json'), ui: { title: '폭탄' } }));
    writeFileSync(join(dir, 'bomb.md'), BOMB.replace('- 가 하나', '- 가 새것\n- 가 하나'));
    build(dir, dir, ['bomb']);
    const after = read(dir, 'bomb.json');
    assert.deepEqual(after.ui, { title: '폭탄' });
    for (const id of before) assert.ok(ids(after).includes(id), 'old id changed: ' + id);
    assert.equal(after.buckets.naming.items.find(i => i.text === '가 새것').n, 3);

    writeFileSync(join(dir, 'bomb.md'), BOMB);
    build(dir, dir, ['bomb']);
    writeFileSync(join(dir, 'bomb.md'), BOMB.replace('- 가 둘', '- 가 둘\n- 가 셋'));
    build(dir, dir, ['bomb']);
    assert.equal(read(dir, 'bomb.json').buckets.naming.items.find(i => i.text === '가 셋').n, 4, 'a removed number is not used again');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('unknown heading, stray line or unfilled slot stops the build and writes nothing', () => {
  for (const bad of ['## 새 갈래\n- 하나', '## 이름 대기\n하나', '## 슬롯 틀\n- {없음} 말 | 글자: 나']) {
    const dir = workspace({ 'bomb.md': bad });
    try {
      assert.throws(() => build(dir, dir, ['bomb']), /bomb\.md/);
      assert.ok(!existsSync(join(dir, 'bomb.json')));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('line forms: choices, glyph chips, stages, sub-headings; a repeated line is skipped', () => {
  const dir = workspace({
    'how-alike.md': '## 생활\n- 물음? | 앞. / 뒤.\n- 물음? | 앞. / 뒤.\n',
    'ideal-type.md': '## 장점\n- 잘 들어요 | ear\n## 순위 이름 (x)\n### 1위\n- 최고\n## 친한친구: 돈\n- 돈 | coin\n',
    'mafia.md': '## 무대 (x)\n- 달빛 마을 | 밤이 왔어요. | 문을 잠가요.\n',
  });
  try {
    const report = build(dir, dir, ['how-alike', 'ideal-type', 'mafia']);
    assert.deepEqual(read(dir, 'how-alike.json').buckets.life.items, [{ n: 1, text: '물음?', options: ['앞.', '뒤.'] }]);
    assert.equal(report.repeated.length, 1);
    const ideal = read(dir, 'ideal-type.json');
    assert.deepEqual(ideal.buckets.strength.items, [{ n: 1, text: '잘 들어요', glyph: 'ear' }]);
    assert.deepEqual(ideal.buckets['rank-first'].items, [{ n: 1, text: '최고' }]);
    assert.deepEqual(read(dir, 'ideal-type.close.json').buckets['close-money'].items, [{ n: 1, text: '돈', glyph: 'coin' }]);
    assert.deepEqual(read(dir, 'mafia.json').buckets.stage.items, [{ n: 1, text: '달빛 마을', intro: '밤이 왔어요.', night: '문을 잠가요.' }]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the committed packs hold no close-friend bucket', () => {
  for (const game of GAMES) {
    const url = new URL(`../content/ko/_play/${game}.json`, import.meta.url);
    const pack = JSON.parse(readFileSync(url, 'utf8'));
    assert.equal(pack.game, game);
    for (const [bucket, { next, items }] of Object.entries(pack.buckets)) {
      assert.ok(!bucket.startsWith('close'), `${game}.${bucket}`);
      assert.equal(new Set(items.map(i => i.n)).size, items.length, `${game}.${bucket} repeats a number`);
      assert.ok(items.every(i => i.n < next), `${game}.${bucket} next is too low`);
    }
  }
});
