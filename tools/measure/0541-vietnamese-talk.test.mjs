import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeVietnameseTalk, vietnameseTalkRows, vietnameseTalkHash } from './0541-vietnamese-talk.mjs';
import { beforeGroupPair } from './0542-group-pair.mjs';
import { beforeNewHome } from './0546-new-home.mjs';
import { _resetV2Cache, loadFriendTalkPack, loadGroupTalkPack } from '../../web/v2Pack.js';
const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');

test('0541 restores each registered source exactly, preserves LF and rejects unregistered changes', () => {
  for (const [file, row] of Object.entries(vietnameseTalkRows)) {
    const source = read(file), previous = beforeVietnameseTalk(file, source);
    assert.ok(!source.includes('\r'), file);
    assert.equal(vietnameseTalkHash(previous), row.beforeSha256, file);
    assert.equal(beforeVietnameseTalk(file, previous), previous, file);
    assert.equal(beforeVietnameseTalk(file, source, { ifCurrent: true }), previous, file);
    assert.equal(beforeVietnameseTalk(file, 'unrelated', { ifCurrent: true }), 'unrelated');
    assert.throws(() => beforeVietnameseTalk(file, source + ' '), /0541 registered/, file);
    // A later layer (0542) may have rewritten this layer's lines, so mutate the text this layer actually sees.
    const layer = beforeGroupPair(file, source, { ifCurrent: true });
    assert.notEqual(layer.replace(row.reverse[0][0], 'unregistered hunk'), layer, file);
    assert.throws(() => beforeVietnameseTalk(file, layer.replace(row.reverse[0][0], 'unregistered hunk')), /0541 registered/, file);
  }
  assert.equal(beforeVietnameseTalk('unregistered.js', 'untouched'), 'untouched');
});

test('0541 reverses only the two Vietnamese i18n subtrees without mutation', () => {
  const source = read('i18n/vi.json'), current = JSON.parse(source), snapshot = structuredClone(current);
  const previous = beforeVietnameseTalk('i18n/vi.json', current);
  assert.deepEqual(previous, JSON.parse(beforeVietnameseTalk('i18n/vi.json', source)));
  assert.deepEqual(current, snapshot);
  // Keys added after this layer are dropped by the 0542 layer before it.
  const expected = structuredClone(beforeNewHome('i18n/vi.json', current));
  delete expected.people.editTitle;
  delete expected.people.editDuplicate;
  delete expected.board.replay.emptyStart;
  delete expected.party.closeFriendsLocked;
  delete expected.signal.invite.copyFailed;
  for (const key of ['whereUsed', 'clearAnswers', 'clearAnswersAgain', 'clearAnswersDone']) delete expected.settings[key];
  delete expected.v2talk.restart;
  // Strings reworded after this layer (today chat) come back as they were.
  Object.assign(expected.v2talk, { title: 'Cùng xem vận trình hôm nay', shuffleQuestion: 'Hãy xáo bài rồi chọn ba lá.', shuffle: 'Xáo bài' });
  for (const key of Object.keys(expected).filter(key => !['v2friendtalk', 'v2grouptalk'].includes(key))) assert.deepEqual(previous[key], expected[key], key);
});

test('0541 both loaders isolate Vietnamese and Korean packs and retain Korean fallback', async () => {
  const originalFetch = globalThis.fetch, requests = [];
  globalThis.fetch = async url => {
    requests.push(String(url));
    return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) };
  };
  _resetV2Cache();
  try {
    for (const [load, name] of [[loadFriendTalkPack, 'friend-talk'], [loadGroupTalkPack, 'group-talk']]) {
      const vi = await load('vi'), ko = await load('ko');
      // Since d90580d5 the friend pack also carries the chart words of the result; its own words win.
      const extra = locale => name === 'friend-talk' ? JSON.parse(read(`content/${locale}/_talk/friend-result.json`)) : {};
      assert.deepEqual(vi, { ...extra('vi'), ...JSON.parse(read(`content/vi/_talk/${name}.json`)) });
      assert.deepEqual(ko, { ...extra('ko'), ...JSON.parse(read(`content/ko/_talk/${name}.json`)) });
      assert.notDeepEqual(vi, ko);
      // The friend pack is merged on each call, so compare every value by identity: all come from the cache.
      const same = (again, first) => {
        if (name !== 'friend-talk') { assert.equal(again, first); return; }
        assert.deepEqual(Object.keys(again), Object.keys(first));
        for (const key of Object.keys(first)) assert.equal(again[key], first[key], key);
      };
      same(await load('vi'), vi);
      for (const again of [await load(), await load('unsupported')]) same(again, ko);
    }
    assert.equal(requests.length, 6);
    for (const request of requests) { const url = new URL(request); assert.equal(url.protocol, 'file:'); assert.equal(url.search, ''); }
  } finally { globalThis.fetch = originalFetch; _resetV2Cache(); }
});
